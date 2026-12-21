// Website metadata (tab titles, descriptions, favicon, sharing previews), edited in
// the CMS under Site settings → Homepage, About and contact → Website details.
// Used in two places, so both stay in step:
//   - in the browser (site.js), which updates the page head as it loads;
//   - by scripts/publish-filter.mjs, which writes the same tags into each HTML file
//     when Netlify publishes, so link previews (which don't run JavaScript) see them.
// No DOM or browser APIs here.

export const PAGES = {
  about: 'About',
  projects: 'Projects',
  blog: 'Blog',
  gallery: 'Gallery & artifacts',
  publications: 'Publications',
  cv: 'CV',
};

const DEFAULTS = {
  siteTitle: 'Natnael',
  homeTitle: 'Natnael · DevSecOps, AppSec and full-stack',
  description: 'DevSecOps, application security and full-stack development. Projects, blog and CV.',
  favicon: '/assets/img/favicon.svg',
};

const clean = (v) => String(v ?? '').replace(/\[TODO[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();

/** Site name shown after " · " in tab titles. */
export const siteTitle = (site) => clean(site?.meta?.siteTitle) || DEFAULTS.siteTitle;

/** Absolute https URL of the site, without a trailing slash, or ''. */
export const siteUrl = (site) => (/^https:\/\/[^\s"'<>]+$/.test(String(site?.meta?.siteUrl ?? '').trim()) ? String(site.meta.siteUrl).trim().replace(/\/+$/, '') : '');

function fileUrl(path, base) {
  const p = String(path ?? '').trim();
  if (!p || /^(javascript|data|vbscript):/i.test(p)) return '';
  if (/^https:\/\//.test(p)) return p;
  const rel = p.replace(/^\/+/, '');
  return base ? `${base}/${rel}` : `/${rel}`;
}

const typeOf = (path) =>
  ({ svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif' })[
    String(path).split('?')[0].split('.').pop().toLowerCase()
  ] ?? '';

/**
 * Everything the head needs for one page.
 * page: the body's data-page ("home", "about", …); path: the page's address path.
 */
export function metaFor(site, page, path = '/') {
  const m = site?.meta ?? {};
  const name = siteTitle(site);
  const base = siteUrl(site);
  const own = m.pages?.[page] ?? {};
  const title = page === 'home' ? clean(m.homeTitle) || DEFAULTS.homeTitle : PAGES[page] ? `${clean(own.title) || PAGES[page]} · ${name}` : '';
  const description = (page === 'home' ? clean(m.description) : clean(own.description)) || clean(m.description) || DEFAULTS.description;
  const favicon = fileUrl(m.favicon || DEFAULTS.favicon, '');
  const image = fileUrl(m.shareImage, base);
  return {
    title,
    description,
    siteName: name,
    favicon,
    faviconType: typeOf(favicon),
    image: image && (base || /^https:/.test(image)) ? image : '',
    imageAlt: clean(m.shareImageAlt),
    url: base ? `${base}${path === '/index.html' ? '/' : path}` : '',
    noindex: m.noindex === true,
  };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Sharing tags as HTML (for the publish script). Title is the page's own title. */
export function shareTags(meta, title) {
  const tags = [
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', meta.siteName],
    ['property', 'og:title', title],
    ['property', 'og:description', meta.description],
    meta.url && ['property', 'og:url', meta.url],
    meta.image && ['property', 'og:image', meta.image],
    meta.image && meta.imageAlt && ['property', 'og:image:alt', meta.imageAlt],
    ['name', 'twitter:card', meta.image ? 'summary_large_image' : 'summary'],
  ].filter(Boolean);
  return [
    ...tags.map(([k, n, v]) => `<meta ${k}="${n}" content="${esc(v)}">`),
    meta.url ? `<link rel="canonical" href="${esc(meta.url)}">` : '',
    meta.noindex ? '<meta name="robots" content="noindex">' : '',
  ]
    .filter(Boolean)
    .join('\n  ');
}

export { esc as escapeAttr };
