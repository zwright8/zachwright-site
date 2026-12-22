import test from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import {handle,settings} from '../api/_lib/useless.mjs';
import {report} from '../public/useless/report.mjs';
const env=()=>({
  USELESS_ENABLED:'true', USELESS_PAYMENT_LINK:'https://buy.stripe.com/example',
  USELESS_PORTAL_URL:'https://billing.stripe.com/p/login/example',
  USELESS_WEBHOOK_SECRET:'whsec_'+crypto.randomUUID(), USELESS_PRICE_ID:'price_product',
  USELESS_TEST_PORTAL_URL:'https://billing.stripe.com/p/login/test_dummy',
  USELESS_TEST_WEBHOOK_SECRET:'whsec_'+crypto.randomUUID(), USELESS_TEST_PRICE_ID:'price_sandbox',
  USELESS_TEST_INVOICE:'in_sandbox', USELESS_TEST_RECIPIENT:'owner@example.invalid',
  USELESS_RESEND_KEY:'local-test', USELESS_FROM_EMAIL:'noreply@zachwright.xyz',
  USELESS_DATABASE_URL:'test'
});
function invoice(test=false){
 return {id:test?'in_sandbox':'in_first',livemode:!test,customer_email:'buyer@example.invalid',
 status:'paid',currency:'usd',amount_paid:100,billing_reason:'subscription_create',
 parent:{subscription_details:{subscription:'sub_test'}},status_transitions:{paid_at:1797811200},
 lines:{has_more:false,data:[{amount:100,quantity:1,pricing:{price_details:{price:test?'price_sandbox':'price_product'}}}]}};
}
function post(config,inv,{test=false,type='invoice.paid',tamper=false}={}){
 const payload=JSON.stringify({id:'evt_test',object:'event',type,livemode:inv.livemode,data:{object:inv}});
 const sig=Stripe.webhooks.generateTestHeaderString({payload,secret:settings(config,test).secret});
 return new Request('https://example.org/api/useless'+(test?'?sandbox=1':''),{
  method:'POST',headers:{'stripe-signature':sig},body:payload+(tamper?' ':'')});
}
function fake(){
 const sent=[],done=new Set();
 const database=()=>({claim:async id=>done.has(id)?'done':'send',accept:async id=>done.add(id)});
 const send=async(url,args)=>{
  assert.equal(url,'https://api.resend.com/emails');
  const email=JSON.parse(args.body);
  assert.ok(email.html.includes('Nothing happened.'));
  assert.ok(email.text.includes('billing.stripe.com/p/login'));
  sent.push({key:args.headers['Idempotency-Key'],...email});
  return Response.json({id:'accepted'});
 };
 return {database,send,sent};
}
test('the public page fails closed and never receives credentials',async()=>{
 const config=env();
 const read=async e=>(await handle(new Request('https://example.org/api/useless'),e)).json();
 const r=await read(config);assert.equal(r.mode,'live');
 assert.deepEqual(Object.keys(r).sort(),['mode','portal','checkout','deliveryConfigured'].sort());
 for(const key of Object.keys(config).filter(k=>!k.includes('_TEST_'))){
   assert.equal((await read({...config,[key]:''})).checkout,null,key);
 }
 assert.equal((await read({...config,USELESS_PAYMENT_LINK:'https://buy.stripe.com/test_example'})).mode,'preview');
 assert.equal((await read({...config,USELESS_PORTAL_URL:'https://billing.stripe.com.example/'})).portal,null);
});
test('verify raw signatures and isolate sandbox and live events',async()=>{
 const e=env(),f=fake();
 assert.equal((await handle(post(e,invoice(),{tamper:true}),e,f)).status,400);
 assert.equal((await handle(post(e,invoice(true)),e,f)).status,400);
 assert.equal((await handle(post(e,invoice(),{test:true}),e,f)).status,400);
 assert.equal(f.sent.length,0);
});
test('ignore unrelated, unpaid or non-recurring invoice events',async()=>{
 const e=env(),f=fake();
 for(const data of [{billing_reason:'manual'},{status:'open'},{amount_paid:0},{currency:'cad'},{parent:null},{lines:invoice(true).lines}]){
  await handle(post(e,{...invoice(),...data}),e,f);
 }
 await handle(post(e,invoice(),{type:'invoice.payment_failed'}),e,f);
 assert.equal(f.sent.length,0);
});
test('paid signup, duplicate event and subsequent renewal',async()=>{
 const e=env(),f=fake(),i=invoice();
 for(let n=0;n<2;n++)assert.equal((await handle(post(e,i),e,f)).status,200);
 i.billing_reason='subscription_cycle';i.id='in_second';i.status_transitions.paid_at+=31*86400;
 await handle(post(e,i),e,f);
 assert.equal(f.sent.length,2);
 assert.notEqual(f.sent[0].subject,f.sent[1].subject);
 assert.deepEqual(f.sent[0].to,['buyer@example.invalid']);
});
test('only the designated sandbox invoice can send one owner test',async()=>{
 const e=env(),f=fake(),i=invoice(true);
 await handle(post(e,{...i,id:'in_other'},{test:true}),e,f);
 for(let n=0;n<2;n++)await handle(post(e,i,{test:true}),e,f);
 assert.equal(f.sent.length,1);assert.deepEqual(f.sent[0].to,[e.USELESS_TEST_RECIPIENT]);
 assert.match(f.sent[0].subject,/^\[TEST\]/);
});
test('retry delivery failures with the same provider idempotency key',async()=>{
 const e=env(),f=fake(),i=invoice();let key;
 const fail=async(_,opts)=>{key=opts.headers['Idempotency-Key'];return new Response(null,{status:503})};
 assert.equal((await handle(post(e,i),e,{...f,send:fail})).status,503);
 await handle(post(e,i),e,f);assert.equal(f.sent[0].key,key);
});
test('a year of distinct messages',()=>{
 assert.equal(new Set(Array.from({length:12},(_,i)=>report(Date.UTC(2026,i,1)/1000).body)).size,12);
});
