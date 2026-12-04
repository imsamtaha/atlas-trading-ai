import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { normalizeScenario, normalizeTelemetry, bridgeStatus } from '../src/domain.mjs';
import { createApp } from '../src/server.mjs';
import { sqliteStore, mutate } from '../src/store.mjs';
import { updateAssistant } from '../src/assistant.mjs';

const scenario = { symbol: 'XAUUSD', date: '2026-11-21', drawdown: 0.2, leverage: 20, rewardRisk: 3 };
const bridgeToken = 'test-private-bridge-credential-0123456789';
const ownerPassword = 'test-owner-password-0123456789';
const appConfig = { workspace: 'atlas', demo: false, sessionSecret: 'test-session-key-01234567890123456789',
  ownerPassword, bridgeToken, secureCookie: false };

test('normalizes scenario boundary and refuses malformed timestamps', () => {
  assert.equal(normalizeScenario(scenario).weekend, true);
  assert.equal(normalizeScenario({ ...scenario, date: '2026-02-31' }), null);
  assert.equal(normalizeScenario({ ...scenario, leverage: '20' }), null);
  assert.equal(normalizeScenario({ ...scenario, drawdown: -0.1 }), null);
});

test('fresh demo heartbeat cannot be confused with live or stale telemetry', () => {
  const now = Date.now();
  const body = { observedAt: new Date(now).toISOString(), accountType: 'DEMO', mode: 'READ_ONLY', brokerOrders: false, positions: 0 };
  const clean = normalizeTelemetry(body, now);
  assert.equal(clean.positions, 0);
  assert.equal(bridgeStatus(clean, now + 90_001), 'stale');
  assert.equal(normalizeTelemetry({ ...body, accountType: 'REAL' }, now), null);
  assert.equal(normalizeTelemetry({ ...body, brokerOrders: true }, now), null);
  assert.equal(normalizeTelemetry({ ...body, positions: -1 }, now), null);
});

test('production flow protects auth, records veto and pause, and resumes only with valid evidence', async t => {
  const store = sqliteStore(':memory:');
  const server = createApp(appConfig, store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { server.close(); await once(server, 'close'); store.close(); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  let cookie;
  async function http(path, body, headers = {}, method = body ? 'POST' : 'GET') {
    return fetch(origin + path, { method, headers: { ...headers, ...(cookie ? { cookie } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  }
  assert.equal((await http('/api/dashboard')).status, 401);
  assert.equal((await http('/api/session', { workspace: 'foreign', password: ownerPassword })).status, 401);
  const login = await http('/api/session', { workspace: 'atlas', password: ownerPassword });
  assert.equal(login.status, 200);
  cookie = login.headers.get('set-cookie').split(';')[0];
  assert.equal((await http('/api/risk/evaluate', scenario, { 'sec-fetch-site': 'cross-site' })).status, 403);
  const evaluate = body => http('/api/risk/evaluate', body).then(res => res.json());
  assert.equal((await evaluate(scenario)).decision, 'PASS');
  assert.equal((await evaluate({ ...scenario, leverage: 21 })).decision, 'VETO');
  assert.equal((await evaluate({ ...scenario, rewardRisk: 4.1 })).decision, 'VETO');
  assert.equal((await evaluate({ ...scenario, drawdown: 0.7 })).decision, 'PAUSED');
  assert.deepEqual((await evaluate(scenario)).reasons, ['paused']);
  assert.equal((await http('/api/risk/resume', { drawdown: 0.7 })).status, 422);
  assert.equal((await http('/api/risk/resume', { drawdown: 0.69 })).status, 200);

  const telemetry = { observedAt: new Date().toISOString(), accountType: 'DEMO', mode: 'READ_ONLY', brokerOrders: false, positions: 2 };
  assert.equal((await http('/api/bridge/heartbeat', telemetry)).status, 401);
  const headers = { authorization: 'Bearer ' + bridgeToken };
  assert.equal((await http('/api/bridge/heartbeat', { ...telemetry, accountType: 'REAL' }, headers)).status, 422);
  assert.equal((await (await http('/api/bridge/heartbeat', telemetry, headers)).json()).duplicate, false);
  assert.equal((await (await http('/api/bridge/heartbeat', telemetry, headers)).json()).duplicate, true);

  const ask = await http('/api/assistant', { action: 'ask', topic: 'bridge', locale: 'en' });
  assert.equal(ask.status, 200);
  assert.match((await ask.json()).messages[1].text, /connected/);
  const data = await (await http('/api/dashboard')).json();
  assert.equal(data.bridgeStatus, 'connected');
  assert.equal(data.bridge.positions, 2);
  assert.equal(data.audit.length, 6);
  assert.equal(Object.hasOwn(data, 'assistant'), false);
  assert.equal((await http('/api/session', null, {}, 'DELETE')).status, 200);
  cookie = cookie + '_tampered';
  assert.equal((await http('/api/assistant')).status, 401);
});

test('assistant memory and follow-ups persist after restart and stay scoped to person and workspace', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'atlas-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, 'data.db');
  let store = sqliteStore(path);
  const user = { workspace: 'atlas', actor: 'first' };
  await updateAssistant(store, user, { action: 'remember', text: 'Review gold evaluation' });
  const task = await updateAssistant(store, user, { action: 'followup', title: 'Collect source table', due: '2026-11-25' });
  assert.equal(task.followups.length, 1);
  store.close();
  store = sqliteStore(path);
  try {
    const answer = await updateAssistant(store, user, { action: 'ask', question: 'What do you remember?', locale: 'en' });
    assert.match(answer.messages.at(-1).text, /Review gold evaluation/);
    assert.match(answer.messages.at(-1).text, /Collect source table/);
    const complete = await updateAssistant(store, user, { action: 'toggleFollowup', id: task.followups[0].id });
    assert.equal(complete.followups[0].completed, true);
    const other = await updateAssistant(store, { ...user, actor: 'second' }, { action: 'ask', topic: 'briefing', locale: 'en' });
    assert.equal(other.notes.length, 0);
    assert.equal(other.followups.length, 0);
    const workspace = await updateAssistant(store, { ...user, workspace: 'other' }, { action: 'ask', topic: 'briefing', locale: 'en' });
    assert.equal(workspace.notes.length, 0);
  } finally { store.close(); }
});

test('concurrent updates preserve both changes', async () => {
  const store = sqliteStore(':memory:');
  try {
    const append = value => mutate(store, 'atlas', state => ({
      next: { ...state, audit: [...state.audit, value] }, value,
    }));
    await Promise.all([append('a'), append('b')]);
    assert.deepEqual((await store.read('atlas')).payload.audit.sort(), ['a', 'b']);
  } finally { store.close(); }
});
