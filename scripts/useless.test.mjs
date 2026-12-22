import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/useless.mjs';
import { report } from '../public/useless/report.mjs';
const url='https://zachwright.xyz/api/useless';
const portal='https://billing.stripe.com/p/login/bJe6oGasYeo3gDqeZzdEs00';
const checkout='https://buy.stripe.com/00w3cugRm3Jpcna18JdEs01';
test('only approved production links pass through and credentials cannot reach the browser',async t=>{
  t.mock.method(globalThis,'fetch',async u=>{
    assert.equal(u,'https://erynlasgalen.com/api/useless/status');
    return Response.json({mode:'live',portal,checkout,internal:'do not forward'});
  });
  const res=await handler.fetch(new Request(url));
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.deepEqual(await res.json(),{mode:'live',portal,checkout});
});
test('keep cancellation on outages, wrong destinations, previews or sandbox links',async t=>{
  let config;
  t.mock.method(globalThis,'fetch',async()=>{if(!config)throw Error();return Response.json(config)});
  for(config of [null,{mode:'preview',checkout,portal},{mode:'live',portal,checkout:'https://buy.stripe.com/test_dummy'},{mode:'live',portal:'https://example.org',checkout}]){
    assert.deepEqual(await (await handler.fetch(new Request(url))).json(),{mode:'paused',portal,checkout:null});
  }
});
test('billing callbacks are not accepted by the public status proxy',async()=>{
 assert.equal((await handler.fetch(new Request(url,{method:'POST'}))).status,405);
});
test('12 monthly messages',()=>{
 assert.equal(new Set(Array.from({length:12},(_,i)=>report(Date.UTC(2026,i,1)/1000).body)).size,12);
});
