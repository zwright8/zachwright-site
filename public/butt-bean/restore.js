// Only read the URL fragment. Progress never goes to the server.
(() => {
  if (!location.hash.startsWith('#bring=')) return;
  const fragment = location.hash.slice(7);
  history.replaceState(null, '', location.pathname);
  try {
    const incoming = JSON.parse(decodeURIComponent(fragment));
    if (!Number.isSafeInteger(incoming.n) || incoming.n < 0 ||
        typeof incoming.mute !== 'boolean' || typeof incoming.name !== 'string' ||
        incoming.name.length > 16 || /[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(incoming.name)) return;
    const key = 'butt-bean-one';
    const previous = localStorage.getItem(key);
    const state = JSON.stringify({n: incoming.n, name: incoming.name, mute: incoming.mute});
    if (state === previous) return;
    const prompt = 'Bring over your bean with ' + incoming.n + ' farts?' +
      (previous ? ' This replaces the bean already on this device.' : '');
    if (confirm(prompt)) localStorage.setItem(key, state);
  } catch { /* With storage disabled, the game still opens. */ }
})();
