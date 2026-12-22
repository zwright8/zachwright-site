import {report} from './report.mjs';
const $ = selector => document.querySelector(selector);
const dialog = $('dialog'), panel = $('#panel');
const join = $('[data-action="join"]');
$('#year').textContent = new Date().getFullYear();
let checkout,portal;
let clicks=0, sampleOffset=0;
const key='useless-preview-month';
let demoMonth=null;
try {
  const saved=Number(localStorage.getItem(key));
  if (saved>0 && saved<5000000000) demoMonth=saved;
} catch {}
const current = () => Math.floor(Date.now()/1000);
function nextMonth(seconds) {
  const date=new Date(seconds*1000);
  return Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,1)/1000;
}
function saveMonth(month) {
  demoMonth=month;
  try {
    if (month) localStorage.setItem(key,String(month));
    else localStorage.removeItem(key);
  } catch {}
  join.textContent=month?'Open my nothing':'Try the $1 subscription';
}
function show(label,title,content) {
  panel.innerHTML='<p class="small">'+label+'</p><h2 id="dialog-title" tabindex="-1">'+title+'</h2>'+content;
  if(!dialog.open)dialog.showModal();
  $('#dialog-title').focus({preventScroll:true});
  dialog.scrollTop=0;
}
function action(id,label,css='primary') {
  return '<button class="'+css+'" data-action="'+id+'">'+label+'</button>';
}
function message(at) {
  const note=report(at);
  return '<div class="letter"><p class="small">Useless · '+note.month+'</p><strong>'+note.title+'</strong><p>'+note.body+'</p><img src="/useless/mark.svg" alt=""><span>The Useless Department</span></div>';
}
function openSample() {
  const d=new Date();
  const at=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+sampleOffset,1)/1000;
  show('Sample email','Your monthly nothing.',message(at)+action('sample-next','See next month','outline'));
}
function inbox() {
  show('Preview · No charge','Nothing delivered.',message(demoMonth)+action('renew','Simulate next month')+action('manage','Manage preview','link'));
}
function manage() {
  if(portal) return location.assign(portal);
  if (!demoMonth) return show('Preview mode','Nothing to manage.','<p>You have no preview subscription on this device.</p>'+action('join','Try the subscription'));
  show('Preview subscription','You have nothing.','<p>This is a free preview. No money or emails will change hands.</p>'+action('cancel','Cancel preview subscription','outline')+action('inbox','Back to my email','link'));
}
function confirm() {
  if(checkout) {
    return show('The Useless Subscription','One whole dollar.',
      '<p>Get one humorous email after each payment. You pay $1 USD today, then $1 monthly until canceled. Cancel through Manage subscription before the next renewal.</p>'+
      action('checkout','Continue to Stripe')+action('close','Never mind','link'));
  }
  if(demoMonth) return inbox();
  show('Preview checkout','One whole dollar.','<p>Try the monthly email and cancellation flow here. No card, no charge, no real subscription.</p>'+action('start','Simulate a $1 subscription')+action('close','Never mind','link'));
}
$('#close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
});
$('#pack').onclick=()=>{
  const replies=['Still empty.','Try shaking it harder.','You’ve displaced some air.','Please stop. It’s in mint condition.','Packaging also not included.'];
  $('#caption').textContent=replies[clicks++%replies.length];
  $('#pack').classList.remove('pop');
  void $('#pack').offsetWidth;
  $('#pack').classList.add('pop');
};
document.addEventListener('click',event=>{
 const id=event.target.closest('[data-action]')?.dataset.action;
 if(!id)return;
 if(id==='close')return dialog.close();
 if(id==='sample'){sampleOffset=0;return openSample()}
 if(id==='sample-next'){sampleOffset++;return openSample()}
 if(id==='manage')return manage();
 if(id==='join')return confirm();
 if(id==='checkout' && checkout)return location.assign(checkout);
 if(checkout)return;
 if(id==='start'){saveMonth(current());inbox()}
 if(id==='inbox' && demoMonth)inbox();
 if(id==='renew' && demoMonth){saveMonth(nextMonth(demoMonth));inbox()}
 if(id==='cancel'){
  saveMonth(null);
  show('Preview canceled','You still get nothing.','<p>Your preview subscription has ended. We’ll miss doing nothing for you.</p>'+action('close','Done'));
 }
});
async function configure(){
 try{
  const res=await fetch('/api/useless',{cache:'no-store',signal:AbortSignal.timeout(6000)});
  if(!res.ok)throw Error();
  const info=await res.json();
  if(/^https:\/\/billing\.stripe\.com\/p\/login\/(?!test_)[a-zA-Z0-9_-]+$/.test(info.portal)){
   portal=info.portal;
   document.querySelectorAll('[data-action="manage"]').forEach(b=>b.textContent='Manage subscription');
   $('#cancel-note').textContent='Open Manage subscription and enter the email address you used at checkout. Stripe will send you a sign-in link. Cancel before your next renewal to stop future payments.';
  }
  if(info.mode==='live' && portal && /^https:\/\/buy\.stripe\.com\/(?!test_)[a-zA-Z0-9_-]+$/.test(info.checkout)){
   if(dialog.open)dialog.close();
   checkout=info.checkout;
   join.textContent='Subscribe for $1/month';
   $('.terms').textContent='Billed monthly in USD until canceled. Cancel anytime.';
   $('#price-note').textContent='Yes. Stripe charges $1 USD today and $1 every month until you cancel. You’ll see the subscription terms before paying.';
   $('#data-note').textContent='Stripe handles payments. We use your billing email to send your monthly message through Resend and record the invoice ID and delivery status to prevent duplicates. No newsletter signup.';
  }else if(portal){
   join.textContent='Subscriptions paused';
   $('.terms').textContent='Existing subscribers can manage or cancel through Stripe.';
   $('#price-note').textContent='New subscriptions are paused. No new charges can start here.';
   return;
  }
 }catch{
  $('#cancel-note').textContent='If you already pay for the subscription, use the cancellation link in your latest email or contact us below.';
 }
 if(!checkout && demoMonth)join.textContent='Open my nothing';
 join.disabled=false;
}
configure();
