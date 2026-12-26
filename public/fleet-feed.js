const feed = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  ? '/api/activity'
  : 'https://erynlasgalen.com/api/activity';

// Use the server clock to avoid drift on a visitor’s device.
export function lifetime(data) {
  return Math.max(0, 120 - (data.now - data.sampled)) * 1000;
}

export async function readActivity() {
  const response = await fetch(feed, {
    cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(10000)
  });
  if (!response.ok) throw Error();
  const next = await response.json();
  const valid = n => Number.isSafeInteger(n) && n >= 0;
  if (!['now','sampled','active','minutes','reports','closed','proposals','counted','passed','total'].every(k => valid(next[k])) ||
      !Array.isArray(next.hour) || next.hour.length !== 60 || !next.hour.every(valid) ||
      !Array.isArray(next.day) || next.day.length !== 48 || !next.day.every(valid) ||
      next.passed > next.total || (next.total && !valid(next.checked)) || next.sampled > next.now + 15) throw Error();
  return next;
}
