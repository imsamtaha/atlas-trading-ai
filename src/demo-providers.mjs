import { bridgeStatus } from './domain.mjs';

export const demoProviders = Object.freeze(['mt5_fxpro_demo','ctrader_demo']);
export function expectedMt5Account(value) {
  const login = value?.trim();
  if (!login) return null;
  if (!/^[1-9]\d{0,17}$/.test(login)) throw new Error('ATLAS_MT5_DEMO_LOGIN must be an exact numeric login');
  return login;
}

export function providerStatus(state, configuredLogin = null, now = Date.now()) {
  const selected = demoProviders.includes(state.demoProvider) ? state.demoProvider : 'mt5_fxpro_demo';
  const mt5 = state.bridge;
  const loginMasked = configuredLogin ? '***'+configuredLogin.slice(-4) : null;
  // Older bridge telemetry does not prove the configured account or investor access.
  const mt5Status = !configuredLogin ? 'NOT_CONFIGURED'
    : !mt5 || mt5.source !== 'FXPRO_MT5_INVESTOR' || !/^[a-f0-9]{64}$/.test(mt5.accountTag ?? '') ||
      mt5.accountTag !== mt5AccountTag(configuredLogin) ? 'UNVERIFIED'
    : !Number.isFinite(Date.parse(mt5.observedAt)) || Date.parse(mt5.observedAt)>now+10000 ? 'UNVERIFIED'
    : bridgeStatus(mt5,now).toUpperCase();
  const ct = state.ctraderDemo;
  const ctAge = now-Date.parse(ct?.checkedAt);
  const ctStatus = !ct || !Number.isFinite(ctAge) || ctAge < -10000 || ctAge > 90000 ? 'UNVERIFIED'
    : ct.status === 'CONNECTED' && ct.environment==='DEMO' && ct.access==='VIEW_ONLY' && ct.brokerOrders===false
      ? bridgeStatus(ct,now).toUpperCase()
      : ct.status==='UNAVAILABLE' ? 'UNAVAILABLE' : 'UNVERIFIED';
  const options = {
    mt5_fxpro_demo:{status:mt5Status,loginMasked,observedAt:mt5Status==='CONNECTED' ? mt5.observedAt : null},
    ctrader_demo:{status:ctStatus,observedAt:ctStatus==='CONNECTED' ? ct.observedAt : null},
  };
  return {selected,options,brokerOrders:false,liveExecution:false,
    trainingPrerequisite: options[selected].status==='CONNECTED' ? 'SETTLED_PAPER_JOURNAL_REQUIRED' : 'DEMO_CONNECTION_REQUIRED'};
}
import { createHash } from 'node:crypto';
// Internal deduplication tag; the raw login and tag are never returned to clients.
export function mt5AccountTag(login) {
  return createHash('sha256').update('atlas:fxpro-demo:'+login).digest('hex');
}

