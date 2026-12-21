import { metaFor, PAGES, siteTitle } from './meta.js';
export { siteTitle };
// Shared helpers for every page: loading content, safe rendering,
// header and footer. Every value from content files is escaped before
// it touches the page, and links are limited to safe protocols.

const cache = new Map();

/** Fetch a JSON file from /content (relative, so it works under a sub-path). */
export function loadJSON(path) {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(path, { cache: 'no-cache' }).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${path} (${r.status})`);
        return r.json();
      }),
    );
  }
  return cache.get(path);
}

export async function loadText(path) {
  const r = await fetch(path, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Could not load ${path} (${r.status})`);
  return r.text();
}

/** Escape text for HTML. */
export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Escape text and highlight any [TODO ...] placeholder so it can't be missed. */
export function t(value) {
  return esc(value).replace(/\[TODO[^\]]*\]/g, (m) => `<span class="todo">${m}</span>`);
}

export const isTodo = (value) => /\[TODO/.test(String(value ?? ''));

/**
 * Make a URL safe to put in href/src. Allows http(s), mailto, tel and
 * site-relative paths. CMS paths like "/assets/uploads/x.webp" become
 * relative ("assets/uploads/x.webp") so the site works on a GitHub Pages
 * sub-path as well as on a custom domain.
 */
export function safeUrl(url) {
  const u = String(url ?? '').trim();
  if (!u || isTodo(u)) return '';
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith('//')) return ''; // javascript:, data:, etc.
  return u.replace(/^\/+/, '');
}

/** Read and validate the ?id= parameter (lowercase letters, numbers, dashes). */
export function idFromUrl() {
  const id = new URLSearchParams(location.search).get('id') ?? '';
  return /^[a-z0-9-]{1,80}$/.test(id) ? id : '';
}

export const icon = (name, cls = '') =>
  `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="assets/img/icons.svg#${name}"></use></svg>`;

// ---------- Decorative icons and placeholders (content/decor.json, edited in the CMS) ----------
let DECOR = { placeholders: {}, icons: {} };
const LUCIDE_NAME = /^[a-z0-9-]{1,60}$/;
/** false when the CMS switched this placeholder off ('photos', 'projectCovers', 'galleryThumbs'). */
export const placeholderOn = (key) => DECOR.placeholders?.[key] !== false;

// A Lucide icon drawn as a round sticker, so it sits in the same spots as the artwork.
const lucideBadge = (icon, cls, key) =>
  `<svg class="sticker sticker-lucide ${cls}" data-decor="${esc(key)}" data-done="1" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="44" class="badge-bg"/><svg x="24" y="24" width="52" height="52" viewBox="0 0 24 24" class="badge-icon"><use href="assets/icons/lucide/${icon}.svg#i"></use></svg></svg>`;

/** Site artwork from stickers.svg. With a key, the CMS can hide it or swap in a Lucide icon. */
export function sticker(name, cls = '', key = '') {
  const cfg = key ? DECOR.icons?.[key] : null;
  if (cfg?.show === false) return '';
  if (cfg?.icon && LUCIDE_NAME.test(cfg.icon)) return lucideBadge(cfg.icon, cls, key);
  return `<svg class="sticker ${cls}"${key ? ` data-decor="${esc(key)}" data-done="1"` : ''} viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="assets/img/stickers.svg#${name}"></use></svg>`;
}

/** Applies the CMS settings to stickers written straight into the HTML pages. */
export function applyDecor(root = document) {
  for (const el of root.querySelectorAll('svg[data-decor]:not([data-done])')) {
    const key = el.dataset.decor;
    const cfg = DECOR.icons?.[key];
    el.dataset.done = '1';
    if (cfg?.show === false) el.remove();
    else if (cfg?.icon && LUCIDE_NAME.test(cfg.icon)) {
      const cls = [...el.classList].filter((c) => c !== 'sticker').join(' ');
      el.outerHTML = lucideBadge(cfg.icon, cls, key);
    }
  }
}

export function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export const STATUS = {
  'in-progress': 'In progress',
  shipped: 'Shipped',
  archived: 'Archived',
  todo: '[TODO: confirm status]',
};

export function statusPill(status) {
  const label = STATUS[status] ?? STATUS.todo;
  return `<span class="pill status status-${esc(status)}">${t(label)}</span>`;
}

// {{artifact:my-id}} on a line of its own places an artifact (chart, figure…).
const ARTIFACT_TAG = /^[ \t]*\{\{\s*artifact:([a-z0-9-]+)\s*\}\}[ \t]*$/gm;

/** Split plain text into paragraphs on blank lines. An artifact tag becomes a placeholder. */
export const paragraphs = (text) =>
  String(text ?? '')
    .replace(ARTIFACT_TAG, '\n\n{{artifact:$1}}\n\n')
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => {
      const m = p.trim().match(/^\{\{\s*artifact:([a-z0-9-]+)\s*\}\}$/);
      return m ? `<div class="viz-slot" data-artifact="${m[1]}"></div>` : `<p>${t(p.trim())}</p>`;
    })
    .join('');

/** Tiny front-matter reader for blog posts (key: value, quoted strings, [a, b] lists, "- item" lists). */
export function parseFrontMatter(src) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(src);
  if (!m) return { data: {}, body: src };
  const data = {};
  let listKey = null;
  const unquote = (s) => {
    s = s.trim();
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      return s.slice(1, -1).replace(/\\"/g, '"').replace(/''/g, "'");
    }
    return s;
  };
  let lastKey = null;
  let block = null; // { key, style: '>' | '|', lines: [] }
  const flush = () => {
    if (!block) return;
    const text = block.style === '|' ? block.lines.join('\n') : block.lines.join(' ').replace(/\s+/g, ' ');
    data[block.key] = text.trim();
    block = null;
  };
  for (const line of m[1].split(/\r?\n/)) {
    const indented = /^\s+\S/.test(line);
    if (block) {
      if (indented || line.trim() === '') {
        block.lines.push(line.trim());
        continue;
      }
      flush();
    }
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && listKey) {
      data[listKey].push(unquote(item[1]));
      continue;
    }
    if (indented && lastKey && typeof data[lastKey] === 'string') {
      data[lastKey] = `${data[lastKey]} ${unquote(line)}`; // folded long string
      continue;
    }
    const kv = /^([A-Za-z0-9_]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    const [, key, raw] = kv;
    listKey = null;
    lastKey = key;
    if (raw === '') {
      data[key] = [];
      listKey = key;
    } else if (/^[>|][-+]?$/.test(raw)) {
      block = { key, style: raw[0], lines: [] };
    } else if (raw.startsWith('[') && raw.endsWith(']')) {
      data[key] = raw.slice(1, -1).split(',').map(unquote).filter(Boolean);
    } else {
      data[key] = unquote(raw);
    }
  }
  flush();
  return { data, body: m[2] };
}

/** Load the Markdown entries listed in a "published" index file, newest first. */
async function loadListed(index, key, dir) {
  const ids = (await loadJSON(index))[key] ?? [];
  const items = await Promise.all(
    ids
      .filter((id) => typeof id === 'string' && /^[a-z0-9-]{1,80}$/.test(id))
      .map(async (id) => {
        try {
          const { data, body } = parseFrontMatter(await loadText(`${dir}/${id}.md`));
          return { id, ...data, body };
        } catch {
          return null;
        }
      }),
  );
  return items.filter(Boolean).sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

/** Load the published posts (newest first) with their front matter. */
export const loadPosts = () => loadListed('content/posts.json', 'posts', 'content/posts');

/** Load the published publications (newest first). Front matter values arrive as text. */
export async function loadPublications() {
  const items = await loadListed('content/publications.json', 'publications', 'content/publications');
  return items.map((p) => ({
    ...p,
    authors: Array.isArray(p.authors) ? p.authors : p.authors ? [p.authors] : [],
    sample: p.sample === true || p.sample === 'true',
    hasBody: String(p.body ?? '').trim() !== '',
  }));
}

/** Markdown renderer (loaded only on pages that need it). Raw HTML is escaped. */
export async function markdown() {
  const { default: markdownit } = await import('./vendor/markdown-it.min.mjs');
  const md = markdownit({ html: false, linkify: true, typographer: true });
  const img = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, i, opts, env, self) => {
    const token = tokens[i];
    token.attrSet('src', safeUrl(token.attrGet('src')));
    token.attrSet('loading', 'lazy');
    token.attrSet('decoding', 'async');
    return img(tokens, i, opts, env, self);
  };
  const fence = md.renderer.rules.fence;
  // Let keyboard users scroll wide code blocks.
  md.renderer.rules.fence = (tokens, i, ...rest) => {
    // ```viz blocks become chart / interactive placeholders (see viz.js).
    if (tokens[i].info.trim() === 'viz') return `<div class="viz-slot" data-viz="${esc(tokens[i].content.trim())}"></div>`;
    return fence(tokens, i, ...rest).replace('<pre>', '<pre tabindex="0">');
  };
  const linkOpen = md.renderer.rules.link_open ?? ((tokens, i, opts, env, self) => self.renderToken(tokens, i, opts));
  md.renderer.rules.link_open = (tokens, i, opts, env, self) => {
    const href = tokens[i].attrGet('href') ?? '';
    if (/^https?:/i.test(href)) tokens[i].attrSet('rel', 'noopener noreferrer');
    return linkOpen(tokens, i, opts, env, self);
  };
  const render = md.render.bind(md);
  md.render = (src, env) => render(String(src ?? '').replace(ARTIFACT_TAG, '\n```viz\nartifact:$1\n```\n'), env);
  return md;
}

export function setMeta({ title, description }) {
  if (title) {
    document.title = title;
    upsertMeta('property', 'og:title', title);
  }
  if (description) {
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    upsertMeta('property', 'og:description', description);
  }
}

function upsertMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!value) return el?.remove();
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.append(el);
  }
  el.setAttribute('content', value);
}

/** Title, description, favicon and sharing tags from the CMS (content/site.json "meta"). */
function applyMeta(site) {
  const page = document.body.dataset.page;
  const m = metaFor(site, page, location.pathname);
  if (m.title) document.title = m.title;
  if (page === 'home' || PAGES[page]) document.querySelector('meta[name="description"]')?.setAttribute('content', m.description);
  const icon = document.head.querySelector('link[rel="icon"]');
  const href = safeUrl(m.favicon);
  if (icon && href) {
    icon.setAttribute('href', href);
    if (m.faviconType) icon.setAttribute('type', m.faviconType);
    else icon.removeAttribute('type');
  }
  upsertMeta('property', 'og:site_name', m.siteName);
  upsertMeta('property', 'og:title', document.title);
  upsertMeta('property', 'og:description', document.querySelector('meta[name="description"]')?.getAttribute('content'));
  upsertMeta('property', 'og:image', m.image);
  if (m.noindex) upsertMeta('name', 'robots', 'noindex');
}

// Site theme: picked by the site owner in the CMS (site.json "theme").
// Light or dark: picked by each visitor with the sun/moon button, remembered on
// their device; on a first visit it follows their system setting.
export const THEMES = ['pop', 'pastel', 'contrast', 'comic'];
const THEME_COLORS = {
  pop: ['#FAF6F0', '#141416'],
  pastel: ['#F7F4FB', '#1C1924'],
  contrast: ['#FFFFFF', '#000000'],
  comic: ['#FFF8E7', '#17141F'],
};
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  del: (k) => { try { localStorage.removeItem(k); } catch { /* private mode */ } },
};
const root = document.documentElement;
export const currentTheme = () => root.dataset.theme || 'pop';
export const currentMode = () => (root.dataset.mode === 'dark' ? 'dark' : 'light');

function apply(theme, mode) {
  root.dataset.theme = theme;
  if (mode === 'dark') root.dataset.mode = 'dark';
  else delete root.dataset.mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme][mode === 'dark' ? 1 : 0]);
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme, mode } }));
}

function initTheme(site) {
  // ?try-theme=comic previews another theme without changing anything.
  const trial = new URLSearchParams(location.search).get('try-theme');
  const theme = THEMES.includes(trial) ? trial : THEMES.includes(site.theme) ? site.theme : 'pop';
  if (!trial) store.set('site-theme', theme); // lets theme-init.js paint the right theme before site.json loads
  store.del('theme'); store.del('theme-default'); // from the old theme menu
  const system = window.matchMedia?.('(prefers-color-scheme: dark)');
  const saved = store.get('mode');
  apply(theme, saved || (system?.matches ? 'dark' : 'light'));
  system?.addEventListener?.('change', (e) => { if (!store.get('mode')) apply(currentTheme(), e.matches ? 'dark' : 'light'); });
}

function modeButton(btn) {
  const sync = () => {
    const dark = currentMode() === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.innerHTML = `${icon(dark ? 'sun' : 'moon')}<span class="sr-only">Dark mode</span>`;
    btn.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  };
  btn.addEventListener('click', () => {
    const next = currentMode() === 'dark' ? 'light' : 'dark';
    store.set('mode', next);
    apply(currentTheme(), next);
  });
  document.addEventListener('themechange', sync);
  sync();
}

const NAV = [
  ['projects.html', 'Projects', 'projects'],
  ['blog.html', 'Blog', 'blog'],
  ['gallery.html', 'Gallery', 'gallery'],
  ['publications.html', 'Publications', 'publications'],
  ['cv.html', 'CV', 'cv'],
  ['about.html', 'About', 'about'],
];

function renderHeader(site) {
  const page = document.body.dataset.page;
  const links = NAV.map(
    ([href, label, key]) =>
      `<li><a class="nav-link" href="${href}"${key === page || (page === 'project' && key === 'projects') || (page === 'post' && key === 'blog') || (page === 'publication' && key === 'publications') ? ' aria-current="page"' : ''}>${label}</a></li>`,
  ).join('');
  const header = document.getElementById('site-header');
  header.innerHTML = `
    <div class="container-site flex items-center justify-between gap-4 py-4">
      <a href="./" class="flex items-center gap-2 no-underline font-extrabold text-lg" aria-label="${esc(site.name)}, home">
        ${sticker('terminal', 'w-9 h-9 text-yellow rot-n6 wiggle', 'logo')}
        <span class="xl:whitespace-nowrap">${t(site.name)}</span>
      </a>
      <nav id="site-nav" aria-label="Main" class="hidden xl:block absolute xl:static left-0 right-0 top-full z-20 bg-bg xl:bg-transparent border-b-2 xl:border-0 border-ink">
        <ul class="container-site xl:w-auto xl:p-0 flex flex-col xl:flex-row xl:items-center gap-3 xl:gap-4 py-4 xl:py-0">
          ${links}
          <li><a class="btn btn-sm btn-yellow" href="${esc(safeUrl(site.cvPdf) || 'cv.pdf')}" download>${icon('download')}<span class="whitespace-nowrap">Download CV</span></a></li>
        </ul>
      </nav>
      <div class="flex items-center gap-3">
        <button type="button" class="mode-toggle" id="mode-toggle" aria-pressed="false"></button>
        <button type="button" class="btn btn-sm xl:hidden" aria-expanded="false" aria-controls="site-nav" id="nav-toggle">
          ${icon('list')}<span>Menu</span>
        </button>
      </div>
    </div>`;
  modeButton(header.querySelector('#mode-toggle'));
  const toggle = header.querySelector('#nav-toggle');
  const nav = header.querySelector('#site-nav');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    toggle.innerHTML = open ? `${icon('list')}<span>Menu</span>` : `${icon('x-lg')}<span>Close</span>`;
    nav.classList.toggle('hidden', open);
    if (!open) nav.querySelector('a')?.focus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      toggle.click();
      toggle.focus();
    }
  });
}

export function contactLinks(contact, cls = '') {
  const items = [
    ['envelope', 'Email', contact.email && !isTodo(contact.email) ? `mailto:${contact.email}` : contact.email],
    ['github', 'GitHub', contact.github],
    ['linkedin', 'LinkedIn', contact.linkedin],
    ['telegram', 'Telegram', contact.telegram],
  ];
  return items
    .map(([ic, label, url]) => {
      const href = safeUrl(url);
      return href
        ? `<a class="btn btn-sm ${cls}" href="${esc(href)}"${href.startsWith('http') ? ' rel="me noopener"' : ''}>${icon(ic)}${label}</a>`
        : `<span class="pill">${icon(ic)}${label} <span class="todo">[TODO link]</span></span>`;
    })
    .join('');
}

function renderFooter(site) {
  document.getElementById('site-footer').innerHTML = `
    <div class="container-site flex flex-col md:flex-row gap-4 md:items-center justify-between py-8 text-sm">
      <p>© ${new Date().getFullYear()} ${t(site.name)}</p>
      <ul class="flex flex-wrap gap-x-5 gap-y-2">
        ${NAV.map(([href, label]) => `<li><a class="link" href="${href}">${label}</a></li>`).join('')}
      </ul>
    </div>`;
}

export function showError(el, err) {
  console.error(err);
  el.innerHTML = `<div class="card p-6 max-w-xl"><p class="font-extrabold">Something didn't load.</p><p>Please refresh the page. If it keeps happening, the content file may have a mistake in it.</p></div>`;
}

/** Call once per page: renders header + footer and returns site settings. */
// Offline page: a small service worker shows offline.html when there's no connection.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  addEventListener('load', () => navigator.serviceWorker.register(new URL('../../sw.js', import.meta.url)).catch(() => {}));
}

export async function initPage() {
  const [site, decor] = await Promise.all([loadJSON('content/site.json'), loadJSON('content/decor.json').catch(() => null)]);
  if (decor) DECOR = decor;
  applyMeta(site);
  applyDecor();
  initTheme(site);
  renderHeader(site);
  renderFooter(site);
  renderFloating();
  return site;
}

/** A framed photo, or a clearly marked placeholder until a photo is uploaded in the CMS. */
export function photoFrame(src, alt, cls = '') {
  const url = safeUrl(src);
  if (url) return `<div class="photo-frame ${cls}"><img src="${esc(url)}" alt="${esc(alt)}" decoding="async"></div>`;
  if (!placeholderOn('photos')) return '';
  return `
    <div class="photo-frame ${cls} flex items-end justify-center">
      ${sticker('person', 'w-[78%] h-[78%] text-yellow')}
      <span class="absolute top-3 left-3 pill bg-card text-xs"><span class="todo">[TODO photo]</span></span>
    </div>`;
}

// ---------- Floating "Back to top" + "Feedback" ----------
function renderFloating() {
  const wrap = document.createElement('div');
  wrap.className = 'float-actions';
  wrap.innerHTML = `
    <button type="button" class="fab" id="to-top" hidden>${icon('arrow-up')}<span class="fab-text">Back to top</span></button>
    <button type="button" class="fab" id="feedback-open" aria-haspopup="dialog">${icon('chat-left-text')}<span class="fab-text">Feedback</span></button>`;
  document.body.append(wrap);

  const dialog = document.createElement('dialog');
  dialog.className = 'feedback-dialog';
  dialog.setAttribute('aria-labelledby', 'fb-title');
  dialog.innerHTML = `
    <form name="feedback" method="POST" class="p-5 md:p-6 grid gap-4" novalidate>
      <div class="flex items-start justify-between gap-4">
        <h2 id="fb-title" class="text-h3">Send feedback</h2>
        <button type="button" class="btn btn-sm" data-close aria-label="Close">${icon('x-lg')}</button>
      </div>
      <input type="hidden" name="form-name" value="feedback">
      <input type="hidden" name="page" value="">
      <p class="fb-hp" aria-hidden="true"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
      <div class="grid gap-1">
        <label for="fb-message" class="font-extrabold">Message</label>
        <textarea id="fb-message" name="message" rows="4" maxlength="2000" required class="fb-input" aria-describedby="fb-message-err"></textarea>
        <p id="fb-message-err" class="fb-error" hidden>Please write a message.</p>
      </div>
      <div class="grid gap-1">
        <label for="fb-email" class="font-extrabold">Email <span class="font-normal text-muted">(optional, if you'd like a reply)</span></label>
        <input id="fb-email" name="email" type="email" maxlength="200" autocomplete="email" class="fb-input" aria-describedby="fb-email-err">
        <p id="fb-email-err" class="fb-error" hidden>That email address doesn't look right.</p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <button type="submit" class="btn btn-yellow">Send</button>
        <p class="fb-status" role="status" aria-live="polite"></p>
      </div>
    </form>`;
  document.body.append(dialog);

  // Back to top: appears after scrolling. On phones both buttons slide away while you
  // scroll down, and stay away while a chart, table or figure is under them.
  const top = wrap.querySelector('#to-top');
  let lastY = scrollY;
  let ticking = false;
  const overContent = () => {
    const h = innerHeight;
    const w = innerWidth;
    return [...document.querySelectorAll('.viz, .sc, figure, table, pre, .artifact, .cv-work-row, .cv-side-row, .cv-summary')].some((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > h - 130 && r.top < h - 8 && r.right > w - 72;
    });
  };
  const update = () => {
    ticking = false;
    top.hidden = scrollY < 600;
    const small = matchMedia('(max-width: 639px)').matches;
    const down = scrollY > lastY + 4 && scrollY > 200;
    const up = scrollY < lastY - 4;
    const tucked = wrap.classList.contains('is-tucked');
    wrap.classList.toggle('is-tucked', small && (overContent() || (down ? true : up ? false : tucked)));
    lastY = scrollY;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update, { passive: true });
  top.addEventListener('click', () => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    document.querySelector('#site-header a')?.focus({ preventScroll: true });
  });

  // Feedback form (Netlify Forms). Spam protection: honeypot field + Netlify's
  // built-in spam filter + a minimum time before sending.
  const form = dialog.querySelector('form');
  const status = form.querySelector('.fb-status');
  const msg = form.querySelector('#fb-message');
  const email = form.querySelector('#fb-email');
  let openedAt = 0;
  const opener = wrap.querySelector('#feedback-open');
  opener.addEventListener('click', () => {
    openedAt = Date.now();
    status.textContent = '';
    status.className = 'fb-status';
    form.elements.page.value = location.pathname + location.search;
    dialog.showModal();
    msg.focus();
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => opener.focus());

  const showErr = (input, on) => {
    input.setAttribute('aria-invalid', String(on));
    form.querySelector(`#${input.id}-err`).hidden = !on;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const badMsg = !msg.value.trim();
    const badEmail = email.value.trim() !== '' && !email.checkValidity();
    showErr(msg, badMsg);
    showErr(email, badEmail);
    if (badMsg) return msg.focus();
    if (badEmail) return email.focus();
    // Bots fill the honeypot or submit instantly: pretend it worked, send nothing.
    if (form.elements['bot-field'].value || Date.now() - openedAt < 2500) {
      status.textContent = 'Thanks! Your feedback was sent.';
      return;
    }
    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true;
    status.className = 'fb-status';
    status.textContent = 'Sending…';
    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      status.className = 'fb-status is-ok';
      status.textContent = 'Thanks! Your feedback was sent.';
    } catch {
      status.className = 'fb-status is-error';
      status.textContent = "Sorry, that didn't send. Please try again, or use the contact links on the About page.";
    } finally {
      btn.disabled = false;
    }
  });
}
