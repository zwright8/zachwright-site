// The preview and the paid email use the same copy.
const letters = [
  'We called an emergency meeting to discuss the situation. Nobody came.',
  'There was a brief scare on Tuesday. It turned out to be a chair.',
  'We asked for a second opinion. It was also nothing.',
  'We’ve attached a list of our accomplishments. Please see the absence of an attachment.',
  'The results are in. We’ve put them straight back out.',
  'We nearly launched a rewards program. Luckily, we caught it in time.',
  'A suggestion made it into the suggestion box. The box is under investigation.',
  'Our new intern has doubled our output. We’re still at zero.',
  'We considered raising the price. Then we remembered what we do.',
  'The printer ran out of paper. Production continues at full capacity.',
  'We found a loose end. It was attached to a sweater.',
  'We took inventory twice. Everything we don’t have is accounted for.'
];
export function report(seconds) {
  const d = new Date(seconds * 1000);
  const month = d.toLocaleString('en-US', {month:'long',year:'numeric',timeZone:'UTC'});
  return { month, subject:'Your monthly nothing · '+month, title:'Nothing happened.', body:letters[d.getUTCMonth()] };
}

// The issue copy is authored above. Only a validated Stripe portal URL is inserted.
export function renderEmail(seconds,portalUrl){
  const note=report(seconds);
  const text=[note.title,'',note.body,'','The Useless Department','',
    'The Useless Subscription · $1 USD monthly','Manage or cancel: '+portalUrl,
    'Eryn Lasgalen LLC · zach@erynlasgalen.com'].join('\n');
  const html=`<!doctype html><html lang="en"><body style="margin:0;background:#f9f8f2;color:#131416;font:17px/1.5 Arial,sans-serif">
    <div style="max-width:490px;padding:32px 22px;margin:auto">
     <div style="border:1px solid #cbc9c2;border-top:7px solid #2339e8;background:white;padding:28px">
      <div style="font:700 12px monospace;text-transform:uppercase;letter-spacing:1px;color:#2339e8">Useless · ${note.month}</div>
      <h1 style="font-size:32px;line-height:1.1;letter-spacing:-1.3px;margin:25px 0 14px">${note.title}</h1>
      <p>${note.body}</p><p style="font-weight:bold;margin:28px 0 0">The Useless Department</p>
     </div>
     <p style="font-size:13px;color:#54545c">The Useless Subscription · $1 USD monthly<br>
      <a href="${portalUrl}">Manage or cancel</a> · <a href="mailto:zach@erynlasgalen.com">Contact Eryn Lasgalen LLC</a></p>
    </div></body></html>`;
  return {subject:note.subject,text,html};
}
