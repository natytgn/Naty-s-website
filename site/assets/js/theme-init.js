// Runs before the page paints so there is no flash of the wrong colours.
// Theme: the one picked in the CMS (remembered from the last visit until site.json loads).
// Light/dark: the visitor's saved choice, otherwise their system setting.
(function () {
  var d = document.documentElement, t = null, m = null;
  try { t = localStorage.getItem('site-theme'); m = localStorage.getItem('mode'); } catch (e) {}
  if (/^(pop|pastel|contrast|comic)$/.test(t || '')) d.setAttribute('data-theme', t);
  if (!m && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) m = 'dark';
  if (m === 'dark') d.setAttribute('data-mode', 'dark');
})();
