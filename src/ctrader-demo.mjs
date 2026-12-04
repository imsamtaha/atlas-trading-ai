import { randomUUID } from 'node:crypto';

const endpoint = 'wss://demo.ctraderapi.com:5036';
const timeoutMs = 6500;
const errorTypes = new Set([50,2142,2147,2148,2164]);

function connect(timeout, Socket) {
  return new Promise((resolve,reject) => {
    const ws = new Socket(endpoint);
    let pending;
    let opened = false;
    const timer = setTimeout(()=>fail('PROVIDER_TIMEOUT'),timeout);
    function fail(code) {
      const error = new Error(code);
      clearTimeout(timer);
      if (!opened) reject(error);
      else if (pending) { const { reject } = pending; pending = null; reject(error); }
      try { ws.close(); } catch {}
    }
    ws.addEventListener('error',()=>fail('PROVIDER_UNREACHABLE'));
    ws.addEventListener('close',()=>fail('PROVIDER_UNREACHABLE'));
    ws.addEventListener('message',event=>{
      if (!pending) return;
      if (typeof event.data !== 'string' || event.data.length > 262144) return fail('MALFORMED_PROVIDER_RESPONSE');
      let response;
      try {response=JSON.parse(event.data);} catch {return fail('MALFORMED_PROVIDER_RESPONSE');}
      if (!response || typeof response !== 'object') return fail('MALFORMED_PROVIDER_RESPONSE');
      if (response.clientMsgId !== pending.id) return;
      if (errorTypes.has(response.payloadType)) return fail('AUTH_OR_PROVIDER_REJECTED');
      if (response.payloadType !== pending.expected || !response.payload || typeof response.payload !== 'object' || Array.isArray(response.payload))
        return fail('MALFORMED_PROVIDER_RESPONSE');
      const { resolve } = pending;
      pending = null;
      resolve(response.payload);
    });
    ws.addEventListener('open',()=>{
      opened = true;
      resolve({
        request(type,expected,payload) {
          if (pending || ws.readyState !== 1) return Promise.reject(new Error('PROVIDER_UNREACHABLE'));
          return new Promise((resolve,reject)=>{
            const id = randomUUID();
            pending = { id, expected, resolve, reject };
            try {ws.send(JSON.stringify({clientMsgId:id,payloadType:type,payload}));} catch {fail('PROVIDER_UNREACHABLE');}
          });
        },
        close() {clearTimeout(timer);try {ws.close();} catch {}},
      });
    },{once:true});
  });
}
export function cTraderConfig(env) {
  const values = [env.ATLAS_CTRADER_CLIENT_ID,env.ATLAS_CTRADER_CLIENT_SECRET,env.ATLAS_CTRADER_ACCESS_TOKEN,env.ATLAS_CTRADER_DEMO_LOGIN];
  if (!values.some(Boolean)) return null;
  if (!values.every(v=>typeof v === 'string' && v.trim()) || !/^\d{1,18}$/.test(values[3].trim()))
    throw new Error('Configure all cTrader DEMO view-only variables together');
  return {clientId:values[0].trim(),clientSecret:values[1].trim(),accessToken:values[2].trim(),login:values[3].trim()};
}
export async function verifyDemo(credentials, { Socket = WebSocket, timeout = timeoutMs } = {}) {
  if (!credentials) return {status:'NOT_CONFIGURED'};
  let session;
  try {
    session = await connect(timeout,Socket);
    const {clientId,clientSecret,accessToken,login} = credentials;
    await session.request(2100,2101,{clientId,clientSecret});
    const accountList = await session.request(2149,2150,{accessToken});
    if (accountList.permissionScope !== 'SCOPE_VIEW' && accountList.permissionScope !== 0)
      return {status:'UNAVAILABLE',reason:'VIEW_ONLY_SCOPE_REQUIRED'};
    const rows = Array.isArray(accountList.ctidTraderAccount) ? accountList.ctidTraderAccount : [];
    const matches = rows.filter(row=>row && row.isLive===false && String(row.traderLogin)===login);
    if (matches.length !== 1) return {status:'UNAVAILABLE',reason:'DEMO_ACCOUNT_NOT_UNIQUE_OR_AUTHORIZED'};
    const id = matches[0].ctidTraderAccountId;
    if (!(typeof id === 'string' && /^[1-9]\d{0,19}$/.test(id)) && !(Number.isSafeInteger(id) && id>0))
      return {status:'UNAVAILABLE',reason:'INVALID_DEMO_ACCOUNT_ID'};
    const result = await session.request(2102,2103,{ctidTraderAccountId:id,accessToken});
    if (String(result.ctidTraderAccountId)!==String(id)) return {status:'UNAVAILABLE',reason:'DEMO_ACCOUNT_MISMATCH'};
    const observedAt = new Date().toISOString();
    return {status:'CONNECTED',environment:'DEMO',access:'VIEW_ONLY',brokerOrders:false,
      loginMasked:'***'+login.slice(-4),observedAt};
  } catch (error) {
    const allowed = ['PROVIDER_TIMEOUT','PROVIDER_UNREACHABLE','AUTH_OR_PROVIDER_REJECTED','MALFORMED_PROVIDER_RESPONSE'];
    return {status:'UNAVAILABLE',reason:allowed.includes(error.message)?error.message:'PROVIDER_UNREACHABLE'};
  } finally {session?.close();}
}

// Bounded correction for transient outages only. Never retries rejected credentials
// within one check, refreshes tokens, changes risk policy, or sends orders.
export function startDemoMonitor(config, publish, {verify = verifyDemo, intervalMs = 30000} = {}) {
  if (!config) return ()=>{};
  let stopped = false, timer, misses = 0;
  const transient = new Set(['PROVIDER_TIMEOUT','PROVIDER_UNREACHABLE']);
  async function tick() {
    try {
      let next = await verify(config);
      if (stopped) return;
      let retried = false;
      if (transient.has(next.reason)) { next = await verify(config); retried = true; }
      if (stopped) return;
      misses = next.status==='CONNECTED' ? 0 : Math.min(4,misses+1);
      await publish({...next,checkedAt:new Date().toISOString(),retried});
    } catch {
      misses = Math.min(4,misses+1);
      console.warn(JSON.stringify({event:'ctrader_demo_monitor_write_failed'}));
    } finally {
      if (!stopped) {
        timer=setTimeout(tick,Math.min(300000,intervalMs*2**misses));
        timer.unref?.();
      }
    }
  }
  void tick();
  return ()=>{stopped=true;clearTimeout(timer);};
}

