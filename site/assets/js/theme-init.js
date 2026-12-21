// Runs before the page paints so there is no flash of the wrong theme.
// Order: the visitor's saved choice > system dark mode > the site default (set in the CMS).
(function () {
  var t = null;
  try { t = localStorage.getItem('theme'); } catch (e) {}
  if (!t && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) t = 'dark';
  if (!t) { try { t = localStorage.getItem('theme-default'); } catch (e) {} }
  if (t && t !== 'pop' && /^(dark|pastel|contrast)$/.test(t)) document.documentElement.setAttribute('data-theme', t);
})();
