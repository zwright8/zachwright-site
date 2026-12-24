import { readActivity, lifetime } from './feed.js';

const byId = id => document.getElementById(id);
const bars = byId('bars');
const point = byId('point');
const switches = document.querySelectorAll('button[data-range]');
const format = n => n.toLocaleString();
const sum = values => values.reduce((a, b) => a + b, 0);
const time = seconds => new Date(seconds * 1000).toLocaleTimeString([], {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const stamp = seconds => new Date(seconds * 1000).toLocaleString([], {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
});
let data, received, range = 'hour', index, failed = false, loading = false;

function endOfWindow() {
  return Math.floor(data.sampled / 60) * 60;
}

function boundary(i) {
  const step = range === 'hour' ? 60 : 1800;
  return endOfWindow() - (data[range].length - i) * step;
}

// Keep short runs visible after they leave the active count. The feed's
// one-minute buckets end at the last complete minute, even in the day view.
function recentStarts() {
  const end = endOfWindow();
  const items = [];
  for (let i = data.hour.length - 1; i >= 0 && items.length < 4; i--) {
    const count = data.hour[i];
    if (!count) continue;
    const start = end - (data.hour.length - i) * 60;
    const item = document.createElement('li');
    const minute = document.createElement('time');
    minute.dateTime = new Date(start * 1000).toISOString();
    minute.textContent = time(start);
    minute.title = stamp(start);
    const label = document.createElement('span');
    label.textContent = format(count) + (count === 1 ? ' start' : ' starts');
    item.append(minute, label);
    items.push(item);
  }
  const list = byId('recent-list');
  list.replaceChildren(...items);
  list.hidden = !items.length;
  byId('recent-empty').hidden = !!items.length;
  document.querySelector('.recent').hidden = false;
}

byId('download').addEventListener('click', () => {
  if (!data) return;
  const iso = i => new Date(boundary(i) * 1000).toISOString();
  const rows = data[range].map((count, i) => [iso(i), iso(i + 1), count].join(','));
  const csv = ['start_utc,end_utc,agent_starts', ...rows].join('\r\n') + '\r\n';
  const link = document.createElement('a');
  link.download = 'agent-starts-' + range + '-' + data.sampled + '.csv';
  link.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

function inspect(i, visible = true) {
  if (!data) return;
  const values = data[range];
  bars.children[index]?.classList.remove('selected');
  index = Math.max(0, Math.min(values.length - 1, i));
  const value = values[index];
  const label = time(boundary(index)) + '–' + time(boundary(index + 1)) +
    ' · ' + format(value) + (value === 1 ? ' start' : ' starts');
  bars.setAttribute('aria-valuenow', index + 1);
  bars.setAttribute('aria-valuetext', label);
  point.hidden = !visible;
  if (visible) {
    point.textContent = label;
    const x = (index + 0.5) / values.length * bars.clientWidth;
    const half = point.offsetWidth / 2;
    point.style.left = Math.max(half, Math.min(bars.clientWidth - half, x)) + 'px';
    bars.children[index].classList.add('selected');
  }
}

function chart() {
  if (!data) return;
  const values = data[range];
  const total = sum(values);
  const step = Math.max(1, Math.ceil(Math.max(...values) / 4));
  byId('summary').textContent = format(total) + (total === 1 ? ' run started' : ' runs started');
  byId('interval').textContent = range === 'hour' ? 'One bar per minute' : 'One bar per 30 minutes';
  byId('empty').textContent = 'No starts in this period';
  byId('empty').hidden = total !== 0;
  for (const [id, label] of [['grid', i => format((4 - i) * step)], ['times', i => time(boundary(values.length * i / 4))]]) {
    byId(id).replaceChildren(...Array.from({length: 5}, (_, i) => {
      const span = document.createElement('span');
      span.textContent = label(i);
      return span;
    }));
  }
  if (bars.childElementCount !== values.length) {
    bars.replaceChildren(...values.map(() => document.createElement('span')));
    index = values.length - 1;
    point.hidden = true;
  }
  values.forEach((value, i) => {
    const bar = bars.children[i];
    bar.classList.toggle('zero', !value);
    bar.style.height = value ? value * 25 / step + '%' : '';
  });
  bars.tabIndex = 0;
  bars.setAttribute('aria-disabled','false');
  bars.setAttribute('aria-valuemax', values.length);
  inspect(index, !point.hidden);
}

switches.forEach(button => button.addEventListener('click', () => {
  range = button.dataset.range;
  switches.forEach(b => b.setAttribute('aria-pressed', b === button));
  chart();
}));
function selectAt(event) {
  if (!data) return;
  const box = bars.getBoundingClientRect();
  inspect(Math.floor((event.clientX - box.left) / box.width * data[range].length));
}
bars.addEventListener('pointermove', selectAt);
bars.addEventListener('pointerdown', selectAt);
bars.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') inspect(index, false); });
bars.addEventListener('focus', () => inspect(index));
bars.addEventListener('blur', () => inspect(index, false));
bars.addEventListener('keydown', event => {
  const next = {ArrowLeft:index-1, ArrowRight:index+1, ArrowUp:index+1, ArrowDown:index-1,
    Home:0, End:data[range].length-1, Escape:index}[event.key];
  if (next === undefined) return;
  event.preventDefault();
  inspect(next, event.key !== 'Escape');
});

function freshness() {
  const live = data && !failed && Date.now() - received < lifetime(data);
  byId('signal').parentElement.classList.toggle('live', !!live);
  byId('signal').textContent = live ? 'Live' : data ? 'Delayed' : 'Feed unavailable';
  byId('active').textContent = live ? format(data.active) : '—';
  if (data) {
    byId('recent-title').textContent = live ? 'Recent starts' : 'Last recorded starts';
    byId('recent-window').textContent = live ? 'Last hour · Local time' : 'Hour ending ' + stamp(endOfWindow());
  }
  byId('as-of').textContent = data ? 'Updated ' + stamp(data.sampled) : 'Retrying automatically';
  if (!data) byId('empty').textContent = 'No reading available';
}

async function refresh() {
  if (document.hidden || loading) return;
  loading = true;
  try {
    const next = await readActivity();
    data = next;
    received = Date.now();
    failed = false;
    for (const key of ['minutes','reports','proposals','closed']) byId(key).textContent = format(data[key]);
    byId('starts').textContent = format(sum(data.hour));
    byId('counted').textContent = 'All-time totals · ' + stamp(data.counted);
    byId('availability').textContent = data.total
      ? format(data.passed) + ' of ' + format(data.total) + ' passed (' +
        (100 * data.passed / data.total).toFixed(1) + '%) · Last 7 days · ' + stamp(data.checked)
      : 'Waiting for the first checks of Eryn’s home and hosting pages.';
    recentStarts();
    chart();
  } catch { failed = true; }
  finally { loading = false; freshness(); }
}

refresh();
setInterval(refresh, 30000);
setInterval(() => { if (data) freshness(); }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (data) freshness(); refresh(); } });
