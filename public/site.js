const toggle = document.querySelector('#toggle');
const mast = document.querySelector('.mast');
const menu = document.querySelector('#menu');
const compact = matchMedia('(max-width: 900px)');
compact.addEventListener('change', () => showMenu(false));
for (const link of menu.querySelectorAll('a')) {
  if (link.origin === location.origin && link.pathname !== '/' && link.pathname === location.pathname.replace(/\/$/, '')) {
    link.setAttribute('aria-current', link.pathname === location.pathname ? 'page' : 'location');
  }
}
function showMenu(show) {
  toggle.setAttribute('aria-expanded', String(show));
  toggle.setAttribute('aria-label', show ? 'Close menu' : 'Open menu');
  mast.classList.toggle('open', show);
}
toggle.addEventListener('click', () => showMenu(!mast.classList.contains('open')));
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mast.classList.contains('open')) { showMenu(false); toggle.focus(); }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.mast')) showMenu(false);
});

const copyEmail = document.querySelector('.copy-email');
if (navigator.clipboard?.writeText) {
  copyEmail.hidden = false;
  const status = document.querySelector('.copy-status');
  let reset;
  copyEmail.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.querySelector('.address').textContent);
      status.textContent = 'Email copied.';
    } catch {
      status.textContent = 'Select the email address to copy it.';
    }
    clearTimeout(reset);
    reset = setTimeout(() => { status.textContent = ''; }, 3500);
  });
}
