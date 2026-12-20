const toggle = document.querySelector('#toggle');
const menu = document.querySelector('#menu');
function showMenu(show) {
  toggle.setAttribute('aria-expanded', String(show));
  toggle.setAttribute('aria-label', show ? 'Close menu' : 'Open menu');
  menu.hidden = !show;
  toggle.closest('header').classList.toggle('open', show);
}
toggle.addEventListener('click', () => showMenu(menu.hidden));
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !menu.hidden) { showMenu(false); toggle.focus(); }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.mast')) showMenu(false);
});

const notice = document.querySelector('#notice');
const hero = document.querySelector('.hero');
if (hero) {
  const mast = document.querySelector('.mast');
  const update = () => {
    const top = Math.max(0, notice.getBoundingClientRect().bottom);
    mast.style.top = top + 12 + 'px';
    mast.classList.toggle('over-film', hero.getBoundingClientRect().bottom > 92);
  };
  document.querySelector('#dismiss').onclick = () => {
    notice.hidden = true;
    hero.style.minHeight = '100svh';
    update();
  };
  update();
  addEventListener('scroll', update, {passive:true});
  addEventListener('resize', update);
  const film = document.querySelector('video');
  const play = document.querySelector('.play');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const label = () => play.setAttribute('aria-label', film.paused ? 'Play background video' : 'Pause background video');
  const start = () => {
    if (!film.src) film.src = film.dataset.src;
    film.play().catch(label);
  };
  play.hidden = false;
  let manualPause = motion.matches || navigator.connection?.saveData;
  play.onclick = () => {
    manualPause = !film.paused;
    if (manualPause) film.pause(); else start();
  };
  film.onplay = film.onpause = label;
  film.onerror = () => { play.hidden = true; };
  motion.onchange = () => { if (motion.matches) { manualPause = true; film.pause(); } };
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) film.pause();
    else if (!manualPause) start();
  }).observe(hero);
  if (location.hash === '#preflight') location.replace('/check');
  if (location.hash === '#work') location.replace('/work');
}
const search = document.querySelector('#filter');
if (search) search.addEventListener('input', () => {
  const term = search.value.trim().toLowerCase();
  let count = 0;
  document.querySelectorAll('.entry').forEach(row => {
    row.hidden = !row.textContent.toLowerCase().includes(term);
    if (!row.hidden) count++;
  });
  document.querySelector('#none').hidden = count > 0;
});
