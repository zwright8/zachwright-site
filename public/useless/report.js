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
