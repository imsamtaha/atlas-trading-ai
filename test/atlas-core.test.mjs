import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createAuth } from '../src/auth.mjs';
import { coreStatus, runCouncil } from '../src/core.mjs';
import { cTraderConfig, startDemoMonitor, verifyDemo } from '../src/ctrader-demo.mjs';
import { createApp } from '../src/server.mjs';
import { sqliteStore, supabaseStore, mutate } from '../src/store.mjs';

const when = Date.parse('2026-12-04T12:00:00Z');
const seed = {provenance:'REPLAY_PAPER',timeframe:'15m',scenario:{symbol:'XAUUSD',date:'2026-12-04',
  drawdown:0.2,leverage:20,rewardRisk:3.5},bars:Array.from({length:30},(_,i)=>({
    time:new Date(when-(30-i)*900000).toISOString(),open:99+i,low:98.9+i,high:100.1+i,close:100+i,
  }))};
const state = {paused:false};
test('five distinct ballots and clear, auditable corrections',()=>{
  const replay = {...seed,bars:[...seed.bars].reverse().concat(seed.bars[0])};
  const result = runCouncil(replay,state,when);
  assert.equal(result.decision,'LONG');
  assert.equal(result.brokerOrders,false);
  assert.equal(result.liveExecution,false);
  assert.equal(new Set(result.members.map(member=>member.id)).size,5);
  assert.deepEqual(result.corrections,['sorted_bars','removed_exact_duplicates']);
  assert.equal(result.members[4].code,'safe_repairs_applied');
});
test('the risk guardian or auditor veto takes precedence over directional votes',()=>{
  assert.equal(runCouncil(seed,{paused:true},when).decision,'ABSTAIN');
  assert.equal(runCouncil({...seed,scenario:{...seed.scenario,drawdown:0.7}},state,when).decision,'ABSTAIN');
  assert.equal(runCouncil({...seed,scenario:{...seed.scenario,date:'2026-12-03'}},state,when).members[4].vote,'VETO');
  const conflict = {...seed.bars[0],close:99.5};
  assert.deepEqual(runCouncil({...seed,bars:[...seed.bars,conflict]},state,when).reasons,['conflicting_duplicate_bar']);
  assert.deepEqual(runCouncil({...seed,bars:seed.bars.filter((_,i)=>i!==8)},state,when).reasons,['insufficient_or_gapped_bars']);
  assert.deepEqual(runCouncil({...seed,bars:[...seed.bars,{...seed.bars.at(-1),time:new Date(when).toISOString()}]},state,when).reasons,['invalid_or_open_bar']);
  assert.throws(()=>runCouncil({...seed,provenance:'LIVE'},state,when),{message:'paper_replay_required'});
});

const creds = {clientId:'fake-app',clientSecret:'fake-secret',accessToken:'fake-token',login:'123456'};
function socketClass({scope='SCOPE_VIEW',isLive=false,ack=20,transport=false}={}) {
  const calls=[];
  class Socket extends EventTarget {
    readyState=0;
    constructor(url) {
      super();
      assert.equal(url,'wss://demo.ctraderapi.com:5036');
      queueMicrotask(()=>{
        this.readyState=1;
        this.dispatchEvent(new Event(transport?'error':'open'));
      });
    }
    send(raw) {
      const {payloadType,clientMsgId} = JSON.parse(raw);
      calls.push(payloadType);
      const replies={2100:[2101,{}],2149:[2150,{permissionScope:scope,ctidTraderAccount:[
        {ctidTraderAccountId:20,isLive,traderLogin:123456}]}],2102:[2103,{ctidTraderAccountId:ack}]};
      const [type,payload]=replies[payloadType];
      queueMicrotask(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({clientMsgId,payloadType:type,payload})})));
    }
    close() {this.readyState=3;}
  }
  return {Socket,calls};
}
test('cTrader uses DEMO only and sends only allowed read-only authentication messages',async()=>{
  const {Socket,calls}=socketClass();
  const out=await verifyDemo(creds,{Socket});
  assert.equal(out.status,'CONNECTED');
  assert.equal(out.loginMasked,'***3456');
  assert.equal(out.brokerOrders,false);
  assert.deepEqual(calls,[2100,2149,2102]);
  assert.equal(await verifyDemo(null).then(r=>r.status),'NOT_CONFIGURED');
  assert.equal(cTraderConfig({}),null);
  assert.throws(()=>cTraderConfig({ATLAS_CTRADER_CLIENT_ID:'foo'}));
});
test('cTrader fails closed for live account, trading scope, account mismatch, and socket errors',async()=>{
  for (const [config,expected] of [
    [{isLive:true},'DEMO_ACCOUNT_NOT_UNIQUE_OR_AUTHORIZED'],
    [{scope:'SCOPE_TRADE'},'VIEW_ONLY_SCOPE_REQUIRED'],
    [{ack:21},'DEMO_ACCOUNT_MISMATCH'],
    [{transport:true},'PROVIDER_UNREACHABLE'],
  ]) {
    const {Socket,calls}=socketClass(config);
    assert.equal((await verifyDemo(creds,{Socket})).reason,expected);
    if (config.scope || config.isLive) assert.ok(!calls.includes(2102));
  }
});
test('ATLAS CORE retries one transient failure, then reports recovery; no false stale connection',async()=>{
  let calls=0;
  const snapshot=await new Promise(resolve=>{
    const stop=startDemoMonitor(creds,(result)=>{stop();resolve(result);},{verify:async()=>{
      calls++;
      return calls===1 ? {status:'UNAVAILABLE',reason:'PROVIDER_TIMEOUT'} :
        {status:'CONNECTED',observedAt:new Date(when).toISOString()};
    }});
  });
  assert.equal(calls,2);
  assert.equal(snapshot.retried,true);
  assert.equal(coreStatus({ctraderDemo:{...snapshot,checkedAt:new Date(when).toISOString()}},when).cTraderDemoStatus,'CONNECTED');
  assert.equal(coreStatus({ctraderDemo:{...snapshot,checkedAt:new Date(when).toISOString()}},when+90001).cTraderDemoStatus,'UNVERIFIED');
});

test('CORE replay endpoint restricts writes to owner and persists the supervised run',async t=>{
  const config={workspace:'atlas',demo:false,sessionSecret:'local-test-only',secureCookie:false};
  const store=sqliteStore(':memory:');
  const server=createApp(config,store).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(()=>{store.close();resolve();})));
  const base='http://127.0.0.1:'+server.address().port;
  const auth=createAuth(config);
  const cookie=(role,workspace='atlas')=>auth.cookie({workspace,role,actor:role}).split(';')[0];
  const post=(headers)=>fetch(base+'/api/core/replay',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(seed)});
  assert.equal((await post({})).status,401);
  assert.equal((await post({cookie:cookie('viewer')})).status,403);
  assert.equal((await post({cookie:cookie('owner'),'sec-fetch-site':'cross-site'})).status,403);
  const run=await post({cookie:cookie('owner')});
  assert.equal(run.status,201);
  const {id}=await run.json();
  const status=async c=>(await fetch(base+'/api/core',{headers:{cookie:c}})).json();
  assert.equal((await status(cookie('viewer'))).lastRun.id,id);
  assert.equal((await status(cookie('viewer','other'))).lastRun,null);
  assert.equal((await fetch(base+'/api/orders',{method:'POST',headers:{cookie:cookie('owner')}})).status,404);
});
test('Supabase adapter preserves CORE fields and uses optimistic locking (mock PostgREST)',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async(url,opts)=>{
    assert.match(url,/atlas_cc_state\?id=eq\.atlas/);
    assert.equal(opts.headers.apikey,'sb_secret_fake_test');
    assert.equal(opts.headers.authorization,undefined);
    if (opts.method === 'PATCH') {
      assert.match(url,/revision=eq\.4/);
      const row=JSON.parse(opts.body);
      assert.equal(row.revision,5);
      assert.equal(row.payload.councilRuns[0].brokerOrders,false);
      return Response.json([{id:'atlas'}]);
    }
    return Response.json([{revision:4,payload:{paused:false}}]);
  });
  const store=supabaseStore({url:'https://project.example',secret:'sb_secret_fake_test'});
  const result=await mutate(store,'atlas',s=>{
    const run=runCouncil(seed,s,when);
    return {next:{...s,councilRuns:[run]},value:run};
  });
  assert.equal(result.decision,'LONG');
  assert.equal(mock.mock.calls.length,2);
});

