import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { personalState, updateAssistant } from './assistant.mjs';
import { coreStatus, runCouncil } from './core.mjs';
import { demoProviders, expectedMt5Account, mt5AccountTag, providerStatus } from './demo-providers.mjs';
import { cTraderConfig, startDemoMonitor } from './ctrader-demo.mjs';
import { createAuth, safeEqual, workspacePattern } from './auth.mjs';
import { bridgeStatus, evaluateScenario, evaluation, limits, normalizeScenario, normalizeTelemetry } from './domain.mjs';
import { normalizeCouncilReport } from '../public/council-report.mjs';
import { mutate, sqliteStore, supabaseStore } from './store.mjs';

const staticFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/council-report.mjs', ['council-report.mjs', 'text/javascript; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/tiger.webp', ['tiger.webp', 'image/webp']],
]);
const publicDirectory = new URL('../public/', import.meta.url);
const maxBody = 12 * 1024;
const historyLimit = 250;

function fail(status, code) {
  return Object.assign(new Error(code), { status });
}

async function readJson(request, bodyLimit = maxBody) {
  if (request.headers['sec-fetch-site'] === 'cross-site') throw fail(403, 'cross_site');
  if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') throw fail(415, 'json_required');
  if (Number(request.headers['content-length']) > bodyLimit) throw fail(413, 'payload_too_large');
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > bodyLimit) throw fail(413, 'payload_too_large');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch { throw fail(400, 'invalid_json'); }
}

function json(response, status, body, headers = {}) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  response.end(JSON.stringify(body));
}

function record(state, entry) {
  return [entry, ...state.audit].slice(0, historyLimit);
}

export function createApp(config, store) {
  const auth = createAuth(config);
  const attempts = new Map();
  let aiWindowStart = 0;
  let aiCount = 0;
  function allowCloud() {
    const now = Date.now();
    if (now - aiWindowStart >= 60_000) { aiWindowStart = now; aiCount = 0; }
    return aiCount++ < 12;
  }
  const server = createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy',
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'self'; frame-ancestors 'self'; base-uri 'none'");
    try {
      const { pathname } = new URL(request.url, 'http://atlas.local');
      const { method } = request;
      if (method === 'GET' && staticFiles.has(pathname)) {
        const [file, contentType] = staticFiles.get(pathname);
        const data = await readFile(new URL(file, publicDirectory));
        response.writeHead(200, { 'content-type': contentType, 'cache-control': file === 'tiger.webp' ? 'public, max-age=3600' : 'no-cache' });
        response.end(data);
        return;
      }
      if (method === 'GET' && pathname === '/api/health') {
        return json(response, 200, { status: 'ok', mode: 'PAPER_READ_ONLY', brokerOrders: false });
      }
      if (method === 'GET' && pathname === '/api/session') {
        const user = auth.session(request);
        return json(response, 200, { authenticated: !!user, role: user?.role,
          workspace: user?.workspace ?? config.workspace, supabase: !!config.supabase, demo: config.demo });
      }
      if (method === 'POST' && pathname === '/api/session') {
        const now = Date.now();
        const ip = request.socket.remoteAddress;
        for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key);
        const entry = attempts.get(ip) ?? { count: 0, until: now + 60_000 };
        if (entry.count >= 12 || (attempts.size >= 5000 && !attempts.has(ip))) throw fail(429, 'login_rate');
        entry.count++;
        attempts.set(ip, entry);
        const user = await auth.login(await readJson(request));
        if (!user) throw fail(401, 'invalid_login');
        attempts.delete(ip);
        return json(response, 200, { role: user.role, workspace: user.workspace }, { 'set-cookie': auth.cookie(user) });
      }
      if (method === 'DELETE' && pathname === '/api/session') {
        if (request.headers['sec-fetch-site'] === 'cross-site') throw fail(403, 'cross_site');
        return json(response, 200, { signedOut: true }, { 'set-cookie': auth.cookie(null) });
      }
      if (method === 'POST' && pathname === '/api/bridge/heartbeat') {
        if (!config.bridgeToken || !safeEqual(request.headers.authorization, `Bearer ${config.bridgeToken}`)) {
          throw fail(401, 'bridge_auth');
        }
        const heartbeat = await readJson(request);
        const incoming = normalizeTelemetry(heartbeat);
        if (!incoming) throw fail(422, 'demo_telemetry_required');
        if (config.mt5DemoLogin) {
          if (!safeEqual(String(heartbeat.accountLogin ?? ''), config.mt5DemoLogin) ||
              heartbeat.provider !== 'FXPRO_MT5' || heartbeat.tradeAllowed !== false ||
              typeof heartbeat.brokerCompany !== 'string' || heartbeat.brokerCompany.length > 120 ||
              !/\bfxpro\b/i.test(heartbeat.brokerCompany) || heartbeat.terminalTradeAllowed !== false) {
            throw fail(422, 'verified_fxpro_demo_required');
          }
          incoming.source = 'FXPRO_MT5_INVESTOR';
          incoming.accountTag = mt5AccountTag(config.mt5DemoLogin);
        }
        const result = await mutate(store, config.workspace, state => {
          if (state.bridge && Date.parse(incoming.observedAt) <= Date.parse(state.bridge.observedAt)) {
            if (state.bridge.source === incoming.source && state.bridge.accountTag === incoming.accountTag)
              return { value: { duplicate: true } };
            if (Date.parse(state.bridge.observedAt) > Date.parse(incoming.observedAt))
              return { value: { duplicate: true } };
          }
          return { next: { ...state, bridge: incoming }, value: { duplicate: false } };
        });
        return json(response, 200, { accepted: true, ...result });
      }
      if (method === 'POST' && pathname === '/api/council/training') {
        const user = auth.session(request);
        const authHeader = request.headers.authorization;
        if (authHeader && (!config.trainingToken || !safeEqual(authHeader, `Bearer ${config.trainingToken}`))) {
          throw fail(401, 'training_auth');
        }
        if (!authHeader && !user) throw fail(401, 'login_required');
        if (!authHeader && user.role !== 'owner') throw fail(403, 'owner_required');
        const workspace = authHeader ? config.workspace : user.workspace;
        const report = normalizeCouncilReport(await readJson(request));
        if (!report) throw fail(422, 'invalid_training_report');

        const result = await mutate(store, workspace, state => {
          const sessions = state.trainingSessions ?? [];
          if (sessions.some(session => session.runId === report.runId)) return { value: { duplicate: true } };
          const trainingSessions = [...sessions, report]
            .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)).slice(0, historyLimit);
          if (!trainingSessions.includes(report)) throw fail(409, 'training_history_full');
          return { next: { ...state, trainingSessions }, value: { duplicate: false } };
        });
        return json(response, result.duplicate ? 200 : 201, result);
      }
      if (!['/api/dashboard', '/api/risk/evaluate', '/api/risk/resume', '/api/assistant', '/api/core', '/api/core/demo-provider', '/api/core/replay'].includes(pathname)) throw fail(404, 'not_found');
      const user = auth.session(request);
      if (!user) throw fail(401, 'login_required');

      if (pathname === '/api/core') {
        if (method !== 'GET') throw fail(405, 'method_not_allowed');
        const { payload } = await store.read(user.workspace);
        return json(response, 200, { ...coreStatus(payload), demoProviders: providerStatus(payload, config.mt5DemoLogin) });
      }
      if (pathname === '/api/core/demo-provider') {
        if (method !== 'POST') throw fail(405, 'method_not_allowed');
        if (user.role !== 'owner') throw fail(403, 'owner_required');
        const { provider } = await readJson(request);
        if (!demoProviders.includes(provider)) throw fail(422, 'demo_provider_required');
        const selected = await mutate(store, user.workspace, state => ({
          next: {...state, demoProvider: provider}, value: provider,
        }));
        return json(response, 200, {selected,brokerOrders:false});
      }
      if (pathname === '/api/core/replay') {
        if (method !== 'POST') throw fail(405, 'method_not_allowed');
        if (user.role !== 'owner') throw fail(403, 'owner_required');
        const replay = await readJson(request, 32 * 1024);
        const snapshotAt = Date.now();
        const result = await mutate(store, user.workspace, state => {
          const value = runCouncil(replay, state, snapshotAt);
          return { next: { ...state, councilRuns: [value, ...(state.councilRuns ?? [])].slice(0, 20) }, value };
        });
        return json(response, 201, result);
      }
      if (pathname === '/api/assistant') {
        const mode = config.ai ? 'claude' : 'local';
        if (method === 'GET') {
          const { payload } = await store.read(user.workspace);
          return json(response, 200, { ...personalState(payload, user.actor), mode });
        }
        if (method !== 'POST') throw fail(405, 'method_not_allowed');
        const updated = await updateAssistant(store, user, await readJson(request), config.ai, allowCloud);
        return json(response, 200, { ...updated, mode });
      }
      if (method === 'GET' && pathname === '/api/dashboard') {
        const { payload } = await store.read(user.workspace);
        const { bridge, paused, audit } = payload;
        const publicBridge = bridge ? {observedAt:bridge.observedAt,receivedAt:bridge.receivedAt,
          positions:bridge.positions,source:bridge.source} : null;
        return json(response, 200, {
          bridge: publicBridge, paused, audit, evaluation, limits, trainingSessions: payload.trainingSessions ?? [],
          core: {...coreStatus(payload),demoProviders:providerStatus(payload,config.mt5DemoLogin)}, bridgeStatus: bridgeStatus(payload.bridge), storage: config.supabase ? 'Supabase' : 'SQLite',
        });
      }
      if (method !== 'POST' || pathname === '/api/dashboard') throw fail(405, 'method_not_allowed');
      if (user.role !== 'owner') throw fail(403, 'owner_required');
      const input = await readJson(request);
      const id = randomUUID();
      const timestamp = new Date().toISOString();
      if (pathname === '/api/risk/resume') {
        const { drawdown } = input;
        if (!Number.isFinite(drawdown) || drawdown < 0 || drawdown >= limits.drawdown) throw fail(422, 'resume_drawdown');
        const result = await mutate(store, user.workspace, state => {
          if (!state.paused) throw fail(409, 'already_running');
          const audit = { id, timestamp, actor: user.actor, decision: 'RESUMED', drawdown, reasons: [] };
          return { next: { ...state, paused: false, audit: record(state, audit) }, value: audit };
        });
        return json(response, 200, result);
      }
      const scenario = normalizeScenario(input);
      if (!scenario) throw fail(422, 'invalid_scenario');
      const result = await mutate(store, user.workspace, state => {
        const verdict = evaluateScenario(state, scenario);
        const audit = { id, timestamp, actor: user.actor, ...scenario, decision: verdict.decision, reasons: verdict.reasons };
        return { next: { ...state, paused: verdict.paused, audit: record(state, audit) }, value: audit };
      });
      return json(response, 201, result);
    } catch (error) {
      if (!error.status) console.error('ATLAS request failed:', error.message);
      if (!response.headersSent && !response.destroyed) json(response, error.status ?? 503,
        { error: error.status ? error.message : 'backend_unavailable' });
    }
  });
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  return server;
}

function configFromEnv(demo) {
  const workspace = process.env.ATLAS_WORKSPACE || 'atlas';
  if (!workspacePattern.test(workspace)) throw new Error('Invalid ATLAS_WORKSPACE');
  const values = demo ? [] : [process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, process.env.SUPABASE_SECRET_KEY];
  const enabled = values.some(Boolean);
  if (enabled && !values.every(Boolean)) throw new Error('Set all three Supabase variables to enable Supabase');
  let supabase;
  if (enabled) {
    const url = new URL(values[0]);
    if (url.protocol !== 'https:' || url.pathname !== '/' || url.username || url.password || url.search || url.hash) {
      throw new Error('SUPABASE_URL must be an HTTPS project origin');
    }
    supabase = { url: url.origin, publishable: values[1], secret: values[2] };
  }
  const sessionSecret = demo ? randomBytes(32).toString('hex') : process.env.ATLAS_SESSION_SECRET;
  const ownerPassword = process.env.ATLAS_OWNER_PASSWORD;
  const bridgeToken = demo ? process.env.ATLAS_DEMO_BRIDGE_TOKEN : process.env.ATLAS_BRIDGE_TOKEN;
  if ((sessionSecret?.length ?? 0) < 32) throw new Error('ATLAS_SESSION_SECRET must contain at least 32 characters');
  if (!demo && !supabase && (ownerPassword?.length ?? 0) < 16) throw new Error('ATLAS_OWNER_PASSWORD must contain at least 16 characters');
  if (bridgeToken && bridgeToken.length < 32) throw new Error('Bridge token must contain at least 32 characters');
  const trainingToken = demo ? undefined : process.env.ATLAS_TRAINING_TOKEN;
  if (trainingToken && (trainingToken.length < 32 || trainingToken === bridgeToken)) {
    throw new Error('Training token must contain at least 32 characters and differ from the bridge token');
  }
  const aiEnabled = !demo && process.env.ATLAS_AI_PROVIDER === 'anthropic';
  const key = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL;
  if (aiEnabled && (!key || !model)) throw new Error('Set ANTHROPIC_API_KEY and ANTHROPIC_MODEL to enable Claude');
  const ai = aiEnabled ? { key, model } : undefined;
  return { workspace, sessionSecret, ownerPassword, bridgeToken, trainingToken, demo, supabase, ai, mt5DemoLogin: demo ? null : expectedMt5Account(process.env.ATLAS_MT5_DEMO_LOGIN),
    secureCookie: !demo && process.env.ATLAS_SECURE_COOKIE !== 'false' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = parseArgs({ options: {
    demo: { type: 'boolean' }, host: { type: 'string' }, port: { type: 'string' }, strictPort: { type: 'boolean' },
  } }).values;
  const config = configFromEnv(!!args.demo);
  const ctrader = args.demo ? null : cTraderConfig(process.env);
  const dbPath = config.demo ? '.atlas/demo.db' : process.env.ATLAS_DB_PATH || '.atlas/command-center.db';
  const store = config.supabase ? supabaseStore(config.supabase) : sqliteStore(dbPath);
  const server = createApp(config, store);
  const host = args.host || process.env.HOST || '127.0.0.1';
  const port = Number(args.port || process.env.PORT || 3000);
  const stopMonitor = startDemoMonitor(ctrader, snapshot =>
    mutate(store, config.workspace, state => ({next:{...state,ctraderDemo:snapshot},value:null})));
  server.once('close',stopMonitor);
  server.listen(port, host, () => {
    console.log(`ATLAS ${config.demo ? 'isolated demo' : 'private workspace'} on http://${host}:${server.address().port}`);
  });
}
