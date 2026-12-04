import { randomUUID } from 'node:crypto';
import { bridgeStatus, evaluateScenario, normalizeScenario } from './domain.mjs';

export const roles = Object.freeze([
  { id:'ATLAS-01',en:'Market Intelligence',ar:'ذكاء السوق' },
  { id:'ATLAS-02',en:'Quantitative Analyst',ar:'التحليل الكمي' },
  { id:'ATLAS-03',en:'Strategy Architect',ar:'هندسة الاستراتيجية' },
  { id:'ATLAS-04',en:'Risk Guardian',ar:'حارس المخاطر' },
  { id:'ATLAS-05',en:'Independent Auditor',ar:'المدقق المستقل' },
]);
const step = Object.freeze({ '1m':60000,'5m':300000,'15m':900000,'1h':3600000,'1d':86400000 });
const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const safe = (t) => Number.isFinite(t) && t > 0 && t <= 1e9;
function normalizeBars(rows, timeframe, now) {
  if (!Array.isArray(rows) || rows.length < 24 || rows.length > 100 || !Object.hasOwn(step,timeframe))
    return {error:'invalid_bar_count_or_interval'};
  const repairs = [];
  const bars = new Map();
  let last = -Infinity;
  let ordered = true;
  let duplicated = false;
  for (const row of rows) {
    if (!row || typeof row !== 'object' || ![row.open,row.high,row.low,row.close].every(safe) ||
      row.high < Math.max(row.open,row.close) || row.low > Math.min(row.open,row.close) || !iso.test(row.time))
      return {error:'invalid_ohlc'};
    const time = Date.parse(row.time);
    if (!Number.isFinite(time) || time + step[timeframe] > now ||
        new Date(time).toISOString() !== row.time.replace(/(?<!\.\d{3})Z$/,'.000Z')) return {error:'invalid_or_open_bar'};
    const bar = {time,open:row.open,high:row.high,low:row.low,close:row.close};
    if (time < last) ordered = false;
    last = time;
    if (bars.has(time)) {
      if (JSON.stringify(bars.get(time)) !== JSON.stringify(bar)) return {error:'conflicting_duplicate_bar'};
      duplicated = true;
      continue;
    }
    bars.set(time,bar);
  }
  if (!ordered) repairs.push('sorted_bars');
  if (duplicated) repairs.push('removed_exact_duplicates');
  const clean = [...bars.values()].sort((a,b)=>a.time-b.time);
  if (clean.length < 24 || clean.some((b,i)=>i && b.time-clean[i-1].time !== step[timeframe]))
    return {error:'insufficient_or_gapped_bars'};
  return {bars:clean,repairs};
}
const mean = (xs) => xs.reduce((s,x)=>s+x,0)/xs.length;
const ballot = (role, vote, code, metrics={}) => ({...role,vote,code,metrics});
const directional = (value, threshold) => value > threshold ? 'LONG' : value < -threshold ? 'SHORT' : 'ABSTAIN';

export function runCouncil(input, state, now = Date.now()) {
  const { timeframe } = input;
  const scenario = normalizeScenario(input.scenario);
  if (!scenario || input.provenance !== 'REPLAY_PAPER') throw Object.assign(new Error('paper_replay_required'),{status:422});
  const normalized = normalizeBars(input.bars,timeframe,now);
  const risk = evaluateScenario(state,scenario);
  const control = ballot(roles[3],risk.decision === 'PASS' ? 'PASS' : 'VETO',risk.decision,{reasons:risk.reasons});
  const meta = {id:randomUUID(),symbol:scenario.symbol,timeframe,mode:'PAPER_REPLAY',runtime:'deterministic',ranAt:new Date(now).toISOString(),
    brokerOrders:false,liveExecution:false,paused:risk.paused};
  if (normalized.error) {
    return {...meta,decision:'ABSTAIN',corrections:[],reasons:[normalized.error,...risk.reasons],
      members:[...roles.slice(0,3).map(r=>ballot(r,'SKIPPED','untrusted_data')),control,ballot(roles[4],'VETO',normalized.error)]};
  }
  const {bars,repairs} = normalized;
  const close = bars.map(b=>b.close);
  const last = close.at(-1);
  const short = mean(close.slice(-5)), trend = mean(close.slice(-20));
  const range = mean(bars.slice(-14).map((b,i,tail)=>i ? Math.max(b.high-b.low,Math.abs(b.high-tail[i-1].close),Math.abs(b.low-tail[i-1].close)) : b.high-b.low));
  const span = Math.max(range,last*0.0001);
  const old = close.at(-6);
  const market = ballot(roles[0],directional(short-trend,span*0.4),'moving_average_regime',{sma5:short,sma20:trend});
  const quant = ballot(roles[1],directional(last-old,span),'atr_scaled_momentum',{momentum:(last-old)/span,atr:range});
  const prior = bars.slice(-9,-1);
  const top = Math.max(...prior.map(b=>b.high)), bottom = Math.min(...prior.map(b=>b.low));
  const architecture = ballot(roles[2],last > top ? 'LONG' : last < bottom ? 'SHORT' : 'ABSTAIN','eight_bar_breakout',{top,bottom});
  const invalidDate = scenario.date !== new Date(bars.at(-1).time + step[timeframe]).toISOString().slice(0,10);
  const auditor = invalidDate ? ballot(roles[4],'VETO','scenario_date_mismatch')
    : ballot(roles[4],'PASS',repairs.length ? 'safe_repairs_applied' : 'chronology_verified');
  const members = [market,quant,architecture,control,auditor];
  const votes = members.slice(0,3).map(m=>m.vote);
  const majority = ['LONG','SHORT'].find(dir=>votes.filter(v=>v===dir).length>=2);
  const approved = control.vote==='PASS' && auditor.vote==='PASS';
  return {...meta,members,decision:approved && majority ? majority : 'ABSTAIN',corrections:repairs,
    reasons:[...risk.reasons,...(invalidDate?['scenario_date_mismatch']:[]),...(!majority?['no_directional_majority']:[])],
    lastCompletedBar:new Date(bars.at(-1).time+step[timeframe]).toISOString()};
}
export function coreStatus(state, now = Date.now()) {
  return {mode:'PAPER_REPLAY',liveExecution:false,brokerOrders:false,roles,paused:state.paused,
    cTraderDemoStatus: !state.ctraderDemo || !Number.isFinite(Date.parse(state.ctraderDemo.checkedAt))
      || now-Date.parse(state.ctraderDemo.checkedAt)>90000 ? 'UNVERIFIED'
      : state.ctraderDemo.status === 'CONNECTED' ? bridgeStatus(state.ctraderDemo,now).toUpperCase()
      : state.ctraderDemo.status,
    cTraderDemoReason: state.ctraderDemo?.reason ?? null,
    cTraderDemoCheckedAt: state.ctraderDemo?.checkedAt ?? null,
    lastRun:state.councilRuns?.[0] ?? null,
    runCount:(state.councilRuns ?? []).length};
}

