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

export const sticker = (name, cls = '') =>
  `<svg class="sticker ${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="assets/img/stickers.svg#${name}"></use></svg>`;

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

/** Split plain text into paragraphs on blank lines. */
export const paragraphs = (text) =>
  String(text ?? '')
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => `<p>${t(p.trim())}</p>`)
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

/** Load the published posts (newest first) with their front matter. */
export async function loadPosts() {
  const { posts = [] } = await loadJSON('content/posts.json');
  const items = await Promise.all(
    posts
      .filter((id) => /^[a-z0-9-]{1,80}$/.test(id))
      .map(async (id) => {
        try {
          const { data, body } = parseFrontMatter(await loadText(`content/posts/${id}.md`));
          return { id, ...data, body };
        } catch {
          return null;
        }
      }),
  );
  return items.filter(Boolean).sort((a, b) => String(b.date).localeCompare(String(a.date)));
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
  return md;
}

export function setMeta({ title, description }) {
  if (title) document.title = title;
  if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
}

const NAV = [
  ['projects.html', 'Projects', 'projects'],
  ['blog.html', 'Blog', 'blog'],
  ['gallery.html', 'Gallery', 'gallery'],
  ['cv.html', 'CV', 'cv'],
  ['about.html', 'About', 'about'],
];

function renderHeader(site) {
  const page = document.body.dataset.page;
  const links = NAV.map(
    ([href, label, key]) =>
      `<li><a class="nav-link" href="${href}"${key === page || (page === 'project' && key === 'projects') || (page === 'post' && key === 'blog') ? ' aria-current="page"' : ''}>${label}</a></li>`,
  ).join('');
  const header = document.getElementById('site-header');
  header.innerHTML = `
    <div class="container-site flex items-center justify-between gap-4 py-4">
      <a href="./" class="flex items-center gap-2 no-underline font-extrabold text-lg" aria-label="${esc(site.name)}, home">
        ${sticker('terminal', 'w-9 h-9 text-yellow rot-n6 wiggle')}
        <span>${t(site.name)}</span>
      </a>
      <button type="button" class="btn btn-sm md:hidden" aria-expanded="false" aria-controls="site-nav" id="nav-toggle">
        ${icon('list')}<span>Menu</span>
      </button>
      <nav id="site-nav" aria-label="Main" class="hidden md:block absolute md:static left-0 right-0 top-full z-20 bg-bg md:bg-transparent border-b-2 md:border-0 border-ink">
        <ul class="container-site md:w-auto md:p-0 flex flex-col md:flex-row md:items-center gap-3 md:gap-6 py-4 md:py-0">
          ${links}
          <li><a class="btn btn-sm btn-yellow" href="${esc(safeUrl(site.cvPdf) || 'cv.pdf')}" download>${icon('download')}Download CV</a></li>
        </ul>
      </nav>
    </div>`;
  const toggle = header.querySelector('#nav-toggle');
  const nav = header.querySelector('#site-nav');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    toggle.innerHTML = open ? `${icon('list')}<span>Menu</span>` : `${icon('x-lg')}<span>Close</span>`;
    nav.classList.toggle('hidden', open);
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
export async function initPage() {
  const site = await loadJSON('content/site.json');
  renderHeader(site);
  renderFooter(site);
  return site;
}

/** A framed photo, or a clearly marked placeholder until a photo is uploaded in the CMS. */
export function photoFrame(src, alt, cls = '') {
  const url = safeUrl(src);
  if (url) return `<div class="photo-frame ${cls}"><img src="${esc(url)}" alt="${esc(alt)}" decoding="async"></div>`;
  return `
    <div class="photo-frame ${cls} flex items-end justify-center">
      ${sticker('person', 'w-[78%] h-[78%] text-yellow')}
      <span class="absolute top-3 left-3 pill bg-card text-xs"><span class="todo">[TODO photo]</span></span>
    </div>`;
}
