// Offline page: try again on demand, and reload automatically when the connection returns.
// Kept separate from site.js because content files may not be available offline.
const status = document.getElementById('retry-status');
const retry = () => {
  if (navigator.onLine) location.reload();
  else if (status) status.textContent = 'Still offline. Waiting for a connection…';
};
document.getElementById('retry')?.addEventListener('click', retry);
addEventListener('online', () => location.reload());

// Light/dark button, same behaviour as the rest of the site.
const root = document.documentElement;
const btn = document.getElementById('mode-toggle');
function paint() {
  const dark = root.dataset.mode === 'dark';
  btn.setAttribute('aria-pressed', String(dark));
  btn.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  btn.innerHTML = `<span class="sr-only">Dark mode</span><svg class="icon" aria-hidden="true" focusable="false"><use href="assets/img/icons.svg#${dark ? 'sun' : 'moon'}"></use></svg>`;
}
if (btn) {
  paint();
  btn.addEventListener('click', () => {
    const dark = root.dataset.mode !== 'dark';
    if (dark) root.dataset.mode = 'dark';
    else delete root.dataset.mode;
    try {
      localStorage.setItem('mode', dark ? 'dark' : 'light');
    } catch {}
    paint();
  });
}
