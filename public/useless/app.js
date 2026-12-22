import {report} from './report.mjs';
const $ = selector => document.querySelector(selector);
const dialog = $('dialog'), panel = $('#panel');
const join = $('[data-action="join"]');
$('#year').textContent = new Date().getFullYear();
let checkout;
let clicks=0, sampleOffset=0;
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
function confirmPurchase() {
  if(!checkout)return;
  show('The Useless Subscription','One whole dollar.',
    '<p>One email after each payment. You pay $1 USD today, then $1 monthly until canceled. Cancel before the next renewal through Manage subscription.</p>'+
    action('checkout','Continue to Stripe')+action('close','Never mind','link'));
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
 if(id==='join')return confirmPurchase();
 if(id==='checkout' && checkout)location.assign(checkout);
});
async function configure(){
 try {
  const response=await fetch('/api/useless',{cache:'no-store',signal:AbortSignal.timeout(6500)});
  if(response.ok){
   const info=await response.json();
   if(info.mode==='live' && /^https:\/\/buy\.stripe\.com\/(?!test_)[A-Za-z0-9_-]+$/.test(info.checkout)){
    checkout=info.checkout;
    join.disabled=false;
    return;
   }
  }
 } catch { /* Keep the independent portal link available. */ }
 join.textContent='Subscriptions paused';
 $('.terms').textContent='Checkout is unavailable. You can still manage or cancel your subscription.';
}
configure();
