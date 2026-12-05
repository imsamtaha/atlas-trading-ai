import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../src/server.mjs';
import { createAuth } from '../src/auth.mjs';
import { sqliteStore } from '../src/store.mjs';
import test from 'node:test';

const trainingToken = 'test-training-token-for-council-01234';
const bridgeToken = 'test-private-bridge-credential-0123456789';
const config = {
  workspace: 'atlas', demo: false, sessionSecret: 'test-session-key-01234567890123456789',
  ownerPassword: 'test-owner-password-0123456789', trainingToken, bridgeToken, secureCookie: false,
};
const sample = {
  schema_version: 1, generated_at: '2026-11-20T21:20:00.004532+00:00',
  agent: 'trend', run_id: '24ff54ebb91f424c9fdcd497a36ba3b0', model_version: '1', status: 'REJECTED',
  training_environment: 'OFFLINE_RESEARCH', illustrative_model: true, reviewers: ['STC-04', 'STC-09'],
  broker_execution_allowed: false, council_weight_activation: false,
  metrics: { oos_mean: 0.53, baseline_oos: 0.55, train_mean: 0.7, stability: 0.757, calibration_error: 0.12 },
};

test('imports offline scikit-learn reports once and scopes history to the workspace', async t => {
  const store = sqliteStore(':memory:');
  const server = createApp(config, store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { server.close(); await once(server, 'close'); store.close(); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const auth = createAuth(config);
  function cookie(workspace, role) {
    return auth.cookie({ workspace, role, actor: 'test-user' }).split(';')[0];
  }
  const owner = { cookie: cookie('atlas', 'owner') };
  const viewer = { cookie: cookie('atlas', 'viewer') };
  const worker = { authorization: 'Bearer ' + trainingToken };
  function post(headers, report = sample) {
    return fetch(origin + '/api/council/training', {
      method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(report),
    });
  }
  async function dashboard(headers) {
    return (await fetch(origin + '/api/dashboard', { headers })).json();
  }
  assert.equal((await post({})).status, 401);
  assert.equal((await post({ authorization: 'Bearer ' + bridgeToken })).status, 401);
  assert.equal((await post(viewer)).status, 403);
  assert.deepEqual((await dashboard(owner)).trainingSessions, []);
  assert.equal((await post(owner, { ...sample, broker_execution_allowed: true })).status, 422);
  assert.equal((await post(worker, { ...sample, metrics: { ...sample.metrics, baseline_oos: null } })).status, 422);

  const [first, second] = await Promise.all([post(owner), post(worker)]);
  assert.deepEqual([first.status, second.status].sort(), [200, 201]);
  const state = await dashboard(viewer);
  assert.deepEqual(state.trainingSessions, [{
    finishedAt: '2026-11-20T21:20:00.004Z', runId: sample.run_id, agent: 'trend',
    version: '1', status: 'REJECTED', accuracy: 0.53, baseline: 0.55, stability: 0.757, calibration: 0.12,
  }]);
  assert.ok(!state.evaluation.agents.some(agent => agent.id === 'binance'));
  assert.deepEqual((await dashboard({ cookie: cookie('other', 'owner') })).trainingSessions, []);
});

test('shows synthetic quant evidence separately and serves the checked PDF to workspace members', async t => {
  const store = sqliteStore(':memory:');
  const server = createApp(config, store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { server.close(); await once(server, 'close'); store.close(); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const auth = createAuth(config);
  const cookie = auth.cookie({ workspace: 'atlas', role: 'viewer', actor: 'test-user' }).split(';')[0];
  const state = await (await fetch(origin + '/api/dashboard', { headers: { cookie } })).json();
  assert.deepEqual(state.trainingSessions, []);
  assert.equal(state.quantResearch.source_kind, 'SYNTHETIC_OHLCV');
  assert.equal(state.quantResearch.disposition, 'NO_SIGNAL');
  assert.equal(state.quantResearch.best_classifier.accuracy, 0.512);
  assert.equal(state.quantResearch.live_trading_enabled, false);

  const pdfUrl = origin + state.quantResearch.pdfPath;
  assert.equal((await fetch(pdfUrl)).status, 401);
  assert.equal((await fetch(origin + '/research/ATLAS_scikit-learn_Report.pdf')).status, 404);
  const pdf = await fetch(pdfUrl, { headers: { cookie } });
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.equal(pdf.headers.get('cache-control'), 'private, no-store');
  const checksum = createHash('sha256').update(Buffer.from(await pdf.arrayBuffer())).digest('hex');
  assert.equal(checksum, state.quantResearch.document_sha256);
});
