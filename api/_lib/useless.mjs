import { neon } from '@neondatabase/serverless';
import Stripe from 'stripe';
import { renderEmail } from '../../public/useless/report.mjs';

const respond=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const denied=status=>respond({ok:false},status);
const validId=(id,prefix)=>typeof id==='string' && id.startsWith(prefix) && /^[a-zA-Z0-9_]+$/.test(id);
export function settings(env,test=false) {
  const sender=env.USELESS_FROM_EMAIL||env.PAYMENTS_FROM_EMAIL||env.NEWSLETTER_FROM_EMAIL||env.RESEND_FROM_EMAIL||'';
  const address=sender.match(/(?:^|<)([a-zA-Z0-9._+-]+@(?:[a-zA-Z0-9-]+\.)*(?:zachwright\.xyz|erynlasgalen\.com))>?$/i)?.[1];
  const from=address?'The Useless Subscription <'+address+'>':null;
  const db=env.USELESS_DATABASE_URL||env.NEWSLETTER_DATABASE_URL||env.DATABASE_URL||env.POSTGRES_URL;
  const token=env.USELESS_RESEND_KEY||env.RESEND_API_KEY;
  const prefix=test?'USELESS_TEST_':'USELESS_';
  const secret=env[prefix+'WEBHOOK_SECRET'];
  const price=env[prefix+'PRICE_ID'];
  const url=env[prefix+'PORTAL_URL']||'';
  const checkout=env.USELESS_PAYMENT_LINK||'';
  const portal=/^https:\/\/billing\.stripe\.com\/p\/login\/[a-zA-Z0-9_-]+$/.test(url) && url.includes('/test_')===test?url:null;
  const delivery=!!(db && from && token);
  const configured=!!(delivery && portal && validId(price,'price_') && secret?.startsWith('whsec_'));
  const open=!test && env.USELESS_ENABLED==='true' && configured &&
    /^https:\/\/buy\.stripe\.com\/(?!test_)[a-zA-Z0-9_-]+$/.test(checkout);
  return {secret,price,from,db,token,portal,checkout,delivery,configured,open,test,
    testRecipient:env.USELESS_TEST_RECIPIENT,testInvoice:env.USELESS_TEST_INVOICE};
}

export function subscriptionInvoice(invoice,config){
  if(!invoice || !validId(invoice.id,'in_') || invoice.livemode!==!config.test ||
    !['subscription_create','subscription_cycle'].includes(invoice.billing_reason) ||
    invoice.status!=='paid'||invoice.currency!=='usd'||invoice.amount_paid!==100||
    !invoice.parent?.subscription_details?.subscription||
    invoice.lines?.has_more || invoice.lines?.data?.length!==1)return false;
  const line=invoice.lines.data[0];
  const price=line.pricing?.price_details?.price;
  return (price?.id||price)===config.price && line.amount===100 && line.quantity===1;
}

// The delivery ledger is deliberately separate from the newsletter. No address
// or invoice body is persisted here. Stripe retries failed deliveries.
export function ledger(url) {
  const sql=neon(url);
  return {
    async claim(key){
      await sql`CREATE TABLE IF NOT EXISTS useless_delivery (
        invoice_id TEXT PRIMARY KEY, first_attempt TIMESTAMPTZ NOT NULL DEFAULT now(),
        lease_until TIMESTAMPTZ NOT NULL, accepted_at TIMESTAMPTZ)`;
      const claimed=await sql`INSERT INTO useless_delivery (invoice_id,lease_until)
        VALUES (${key},now()+interval '90 seconds')
        ON CONFLICT (invoice_id) DO UPDATE SET lease_until=EXCLUDED.lease_until
        WHERE useless_delivery.accepted_at IS NULL AND useless_delivery.lease_until<=now()
          AND useless_delivery.first_attempt>now()-interval '23 hours'
        RETURNING invoice_id`;
      if(claimed.length)return 'send';
      const rows=await sql`SELECT accepted_at FROM useless_delivery WHERE invoice_id=${key}`;
      return rows[0]?.accepted_at?'done':'pending';
    },
    async accept(key){
      await sql`UPDATE useless_delivery SET accepted_at=now() WHERE invoice_id=${key}`;
    }
  };
}

export async function handle(request,env,{database=ledger,send=fetch}={}){
  const test=new URL(request.url).searchParams.get('sandbox')==='1';
  const config=settings(env,test);
  if(request.method==='GET' && !test){
    // Only the two public Stripe-hosted links can ever reach the page.
    return respond({mode:config.open?'live':'preview',portal:config.portal,
      checkout:config.open?config.checkout:null,deliveryConfigured:config.delivery});
  }
  if(request.method!=='POST')return denied(405);
  const sig=request.headers.get('stripe-signature');
  if(!sig)return denied(400);
  if(!config.configured)return denied(503);
  let event;
  try{
    event=Stripe.webhooks.constructEvent(await request.text(),sig,config.secret);
  }catch{return denied(400)}
  if(event.livemode!==!test || event.account)return denied(400);
  if(event.type!=='invoice.paid')return respond({ignored:true});
  const invoice=event.data.object;
  if(!subscriptionInvoice(invoice,config))return respond({ignored:true});
  if(test && (!config.testRecipient || !config.testInvoice || invoice.id!==config.testInvoice))return respond({ignored:true});
  const address=test?config.testRecipient:invoice.customer_email;
  const paid=invoice.status_transitions?.paid_at;
  if(!address || !Number.isSafeInteger(paid) || paid<=0)return denied(503);
  const key=(test?'test/':'live/')+invoice.id;
  try {
    const db=database(config.db);
    const state=await db.claim(key);
    if(state==='done')return respond({ok:true});
    if(state!=='send')return denied(503);
    const email=renderEmail(paid,config.portal);
    if(test)email.subject='[TEST] '+email.subject;
    const result=await send('https://api.resend.com/emails',{
      method:'POST',signal:AbortSignal.timeout(9000),
      headers:{Authorization:'Bearer '+config.token,'Content-Type':'application/json',
        'Idempotency-Key':'useless/'+key},
      body:JSON.stringify({from:config.from,to:[address],reply_to:'zach@erynlasgalen.com',...email})
    });
    if(!result.ok || !(await result.json()).id)return denied(503);
    await db.accept(key);
    return respond({ok:true});
  }catch{return denied(503)}
}
