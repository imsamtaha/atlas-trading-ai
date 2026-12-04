import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createAuth } from '../src/auth.mjs';
import { providerStatus } from '../src/demo-providers.mjs';
import { createApp } from '../src/server.mjs';
import { sqliteStore } from '../src/store.mjs';

test('MT5 defaults to unverified, and cTrader remains optional',()=>{
  assert.deepEqual(providerStatus({}).selected,'mt5_fxpro_demo');
  assert.equal(providerStatus({}).options.mt5_fxpro_demo.status,'NOT_CONFIGURED');
  assert.equal(providerStatus({bridge:{observedAt:new Date().toISOString()}},'123456789').options.mt5_fxpro_demo.status,'UNVERIFIED');
  assert.equal(providerStatus({demoProvider:'ctrader_demo'}).selected,'ctrader_demo');
});
test('owner can switch providers; only fresh exact-match investor MT5 heartbeat verifies the account',async t=>{
  const config={workspace:'atlas',demo:false,sessionSecret:'private-test-local',secureCookie:false,
    bridgeToken:'fake-token-xyz-fake-token-xyz-000',mt5DemoLogin:'123456789'};
  const store=sqliteStore(':memory:');
  const server=createApp(config,store).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(()=>{store.close();resolve();})));
  const base='http://127.0.0.1:'+server.address().port;
  const auth=createAuth(config);
  const cookie=(role,workspace='atlas')=>auth.cookie({workspace,role,actor:role}).split(';')[0];
  const post=(path, body, headers)=>fetch(base+path,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const provider='/api/core/demo-provider';
  const heartbeat='/api/bridge/heartbeat';
  const core=async (ws='atlas')=>(await (await fetch(base+'/api/core',{headers:{cookie:cookie('viewer',ws)}})).json()).demoProviders;
  assert.equal((await post(provider,{provider:'ctrader_demo'},{})).status,401);
  assert.equal((await post(provider,{provider:'ctrader_demo'},{cookie:cookie('viewer')})).status,403);
  assert.equal((await post(provider,{provider:'ctrader_demo'},{cookie:cookie('owner'),'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await post(provider,{provider:'live'},{cookie:cookie('owner')})).status,422);
  assert.equal((await post(provider,{provider:'ctrader_demo'},{cookie:cookie('owner')})).status,200);
  assert.equal((await core()).selected,'ctrader_demo');
  assert.equal((await core('other')).selected,'mt5_fxpro_demo');
  const headers={authorization:'Bearer '+config.bridgeToken};
  const beat={accountType:'DEMO',mode:'READ_ONLY',brokerOrders:false,observedAt:new Date().toISOString(),positions:0,
    provider:'FXPRO_MT5',accountLogin:config.mt5DemoLogin,brokerCompany:'FxPro Global Markets',tradeAllowed:false,terminalTradeAllowed:false};
  assert.equal((await post(heartbeat,beat,{})).status,401);
  assert.equal((await post(heartbeat,{...beat,accountLogin:'000006789'},headers)).status,422);
  assert.equal((await post(heartbeat,{...beat,tradeAllowed:true},headers)).status,422);
  assert.equal((await post(heartbeat,{...beat,accountType:'REAL'},headers)).status,422);
  assert.equal((await post(heartbeat,{...beat,brokerCompany:'Other Broker'},headers)).status,422);
  assert.equal((await post(heartbeat,{...beat,observedAt:'2020-01-01T00:00:00Z'},headers)).status,422);
  assert.equal((await post(heartbeat,beat,headers)).status,200);
  assert.equal((await core()).trainingPrerequisite,'DEMO_CONNECTION_REQUIRED');
  assert.equal((await post(provider,{provider:'mt5_fxpro_demo'},{cookie:cookie('owner')})).status,200);
  const readiness=await core();
  assert.equal(readiness.options.mt5_fxpro_demo.status,'CONNECTED');
  assert.equal(readiness.options.mt5_fxpro_demo.loginMasked,'***6789');
  assert.equal(readiness.trainingPrerequisite,'SETTLED_PAPER_JOURNAL_REQUIRED');
  assert.equal(readiness.brokerOrders,false);
  const payload=await (await fetch(base+'/api/dashboard',{headers:{cookie:cookie('viewer')}})).json();
  assert.ok(!Object.hasOwn(payload.bridge,'accountTag'));
  assert.ok(!JSON.stringify(payload).includes(config.mt5DemoLogin));
  assert.equal((await post('/api/orders',{}, {cookie:cookie('owner')})).status,404);
});

