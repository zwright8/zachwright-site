import { readActivity, lifetime } from './fleet-feed.js';

if (location.hash === '#preflight') location.replace('/check');
if (location.hash === '#work') location.replace('https://erynlasgalen.com/work');

const hero = document.querySelector('.hero');
const mast = document.querySelector('.mast');
const projectsLink = document.querySelector('#menu [href="/#projects"]');
const film = document.querySelector('#orbit');
const frame = document.querySelector('.film-frame');
const controls = document.querySelector('.film-controls');
const play = controls.querySelector('.play');
const seek = controls.querySelector('.seek');
const elapsed = controls.querySelector('.elapsed');
const duration = controls.querySelector('.duration');
const cinema = document.querySelector('.cinema');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let autoPlay = !motion.matches && !navigator.connection?.saveData;
let inView;

function playFilm() {
  if (!film.src) film.src = film.dataset.src;
  film.play().catch(updateLabel);
}

function updateLabel() {
  play.setAttribute('aria-label', film.paused ? 'Play background video' : 'Pause background video');
}

function syncPlayback() {
  if (cinema.open) return;
  if (autoPlay && inView && !document.hidden) playFilm();
  else film.pause();
}

function clock(seconds) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map(part => String(part).padStart(2, '0')).join(':');
}

function updateTime() {
  if (!Number.isFinite(film.duration)) return;
  const time = film.currentTime;
  seek.value = time;
  seek.style.setProperty('--progress', time / film.duration * 100 + '%');
  elapsed.textContent = clock(time);
  seek.setAttribute('aria-valuetext', clock(time) + ' of ' + clock(film.duration));
}

controls.hidden = false;
play.addEventListener('click', () => {
  autoPlay = film.paused;
  syncPlayback();
});
film.addEventListener('play', updateLabel);
film.addEventListener('pause', updateLabel);
film.addEventListener('loadedmetadata', () => {
  duration.textContent = clock(film.duration);
  seek.max = film.duration;
  seek.disabled = false;
  updateTime();
});
film.addEventListener('timeupdate', updateTime);
seek.addEventListener('input', () => { film.currentTime = Number(seek.value); updateTime(); });
film.addEventListener('error', () => {
  controls.hidden = true;
  autoPlay = false;
  if (cinema.open) cinema.close();
  film.removeAttribute('src');
  film.load();
});
motion.addEventListener('change', () => {
  if (motion.matches) {
    autoPlay = false;
    film.pause();
  }
});
document.addEventListener('visibilitychange', syncPlayback);
function updateViewport() {
  const visible = hero.getBoundingClientRect().bottom > mast.offsetHeight + 1;
  mast.classList.toggle('moving', window.scrollY > 12);
  if (visible === inView) return;
  inView = visible;
  mast.classList.toggle('scrolled', !visible);
  if (visible) projectsLink.removeAttribute('aria-current');
  else projectsLink.setAttribute('aria-current', 'location');
  syncPlayback();
}
updateViewport();
addEventListener('scroll', updateViewport, {passive: true});
addEventListener('resize', updateViewport);

// Move the same film into the player to retain its position and avoid a second download.
controls.querySelector('.expand').addEventListener('click', () => {
  cinema.showModal();
  cinema.append(film);
  film.removeAttribute('aria-hidden');
  film.controls = true;
  playFilm();
});
cinema.querySelector('.close').addEventListener('click', () => cinema.close());
cinema.addEventListener('close', () => {
  if (film.paused) autoPlay = false;
  film.controls = false;
  film.setAttribute('aria-hidden', 'true');
  frame.append(film);
  syncPlayback();
});

// Request only the public aggregate feed, and only while the project is in view.
const preview = document.querySelector('.fleet-preview');
const spark = preview.querySelector('.spark');
const runs = preview.querySelector('.run-total');
let timer, expiry, pending = false, visible = false;

async function refreshPreview() {
  if (pending || !visible || document.hidden) return;
  pending = true;
  try {
    const data = await readActivity();
    clearTimeout(expiry);
    if (!lifetime(data)) {
      preview.hidden = true;
      return;
    }
    const max = Math.max(1, ...data.hour);
    spark.replaceChildren(...data.hour.map(value => {
      const bar = document.createElement('span');
      bar.style.height = value / max * 100 + '%';
      return bar;
    }));
    const total = data.hour.reduce((sum, n) => sum + n, 0);
    runs.textContent = total.toLocaleString() + (total === 1 ? ' agent run' : ' agent runs');
    preview.hidden = false;
    expiry = setTimeout(() => { preview.hidden = true; }, lifetime(data));
  } catch {
    preview.hidden = true;
  } finally {
    pending = false;
  }
}

function watchPreview() {
  clearInterval(timer);
  if (!visible || document.hidden) return;
  refreshPreview();
  timer = setInterval(refreshPreview, 30000);
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  watchPreview();
}).observe(document.querySelector('.feature'));
document.addEventListener('visibilitychange', watchPreview);
