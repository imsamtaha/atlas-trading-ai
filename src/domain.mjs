export const limits = Object.freeze({ drawdown: 0.7, weekendLeverage: 20, minRewardRisk: 3, maxRewardRisk: 4 });
export const bridgeTtlMs = 90_000;

export const evaluation = {
  documents: ['Atlas Command Center.pdf', 'Atlas Command Center-1.pdf'],
  agents: [
    { id: 'web3', name: 'Web3 & Arbitrage', ar: 'ويب 3 · المراجحة', trades: 62, before: null, after: 99.1, gain: null, factor: 5.6, drawdown: null },
    { id: 'gold', name: 'Gold & Metals', ar: 'الذهب والمعادن', trades: null, before: 78, after: null, gain: null, factor: null, drawdown: null },
    { id: 'forex', name: 'Forex & Equities', ar: 'العملات والأسهم', trades: null, before: 70, after: 96.4, gain: 26.4, factor: 4.62, drawdown: 1 },
  ],
};

export function initialState() {
  return { bridge: null, paused: false, audit: [] };
}

export function bridgeStatus(bridge, now = Date.now()) {
  if (!bridge) return 'offline';
  return now - Date.parse(bridge.observedAt) <= bridgeTtlMs ? 'connected' : 'stale';
}

export function normalizeTelemetry(body, now = Date.now()) {
  const observedAt = Date.parse(body?.observedAt);
  if (body?.accountType !== 'DEMO' || body?.mode !== 'READ_ONLY' || body?.brokerOrders !== false ||
      !Number.isFinite(observedAt) || observedAt > now + 10_000 || now - observedAt > bridgeTtlMs) return null;

  const positions = body.positions;
  if (positions != null && (!Number.isInteger(positions) || positions < 0 || positions > 100_000)) return null;
  return { observedAt: new Date(observedAt).toISOString(), receivedAt: new Date(now).toISOString(),
    positions: positions ?? null, source: 'MT5_DEMO_BRIDGE' };
}

export function normalizeScenario(body) {
  if (!body || typeof body.symbol !== 'string' || typeof body.date !== 'string') return null;
  const symbol = body.symbol.trim().toUpperCase();
  const { drawdown, leverage, rewardRisk, date } = body;
  const utcDate = new Date(date);
  if (!/^[A-Z0-9._/-]{1,18}$/.test(symbol) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(utcDate.getTime()) || utcDate.toISOString().slice(0, 10) !== date ||
      !Number.isFinite(drawdown) || drawdown < 0 || drawdown > 100 ||
      !Number.isFinite(leverage) || leverage < 1 || leverage > 1000 ||
      !Number.isFinite(rewardRisk) || rewardRisk <= 0 || rewardRisk > 100) return null;
  return { symbol, drawdown, leverage, rewardRisk, date, weekend: [0, 6].includes(utcDate.getUTCDay()) };
}

export function evaluateScenario(state, scenario) {
  const reasons = [];
  if (scenario.drawdown >= limits.drawdown) reasons.push('drawdown');
  if (scenario.weekend && scenario.leverage > limits.weekendLeverage) reasons.push('leverage');
  if (scenario.rewardRisk < limits.minRewardRisk || scenario.rewardRisk > limits.maxRewardRisk) reasons.push('rewardRisk');
  if (state.paused) reasons.push('paused');

  const paused = state.paused || reasons.includes('drawdown');
  return { paused, reasons, decision: paused ? 'PAUSED' : reasons.length ? 'VETO' : 'PASS' };
}
