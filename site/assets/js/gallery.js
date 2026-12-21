import { initPage, loadJSON, t, esc, safeUrl, icon, sticker, formatDate, showError, placeholderOn } from './site.js';
import { artifactId, mountVisuals } from './viz.js';

const TYPES = { chart: 'Chart', interactive: 'Interactive', image: 'Image', artifact: 'Artifact' };
const LOOK = {
  chart: ['bg-blue', 'braces'],
  interactive: ['bg-yellow', 'terminal'],
  image: ['bg-pink', 'star'],
  artifact: ['bg-teal', 'key'],
};

function card(item) {
  const img = safeUrl(item.image);
  const [bg, st] = LOOK[item.type] ?? LOOK.artifact;
  return `
    <li data-type="${esc(item.type)}" data-topics="${esc((item.topics ?? []).join('|'))}">
      <button type="button" class="card card-link w-full h-full text-left overflow-hidden flex flex-col cursor-pointer" data-open="${esc(item.id)}">
        ${
          img
            ? `<img src="${esc(img)}" alt="" class="w-full aspect-[16/10] object-cover border-b-2 border-ink" loading="lazy" decoding="async">`
            : !placeholderOn('galleryThumbs')
              ? ''
              : `<span class="${bg} aspect-[16/10] w-full border-b-2 border-ink flex items-center justify-center">${sticker(st, 'w-16 h-16 text-bg wiggle', 'galleryThumbs')}</span>`
        }
        <span class="p-5 flex flex-col gap-2 flex-1">
          <span class="flex flex-wrap items-center gap-2">
            <span class="eyebrow">${esc(TYPES[item.type] ?? 'Artifact')}</span>
            ${item.date ? `<span class="text-sm text-muted">· ${esc(formatDate(item.date))}</span>` : ''}
            ${item.sample ? '<span class="pill viz-sample">Sample</span>' : ''}
          </span>
          <span class="text-h3 font-extrabold leading-tight">${t(item.title)}</span>
          ${item.summary ? `<span class="text-muted">${t(item.summary)}</span>` : ''}
          <span class="mt-auto pt-2 inline-flex items-center gap-2 font-extrabold">${item.visual ? 'Open demo' : 'View larger'} ${icon('arrow-right')}</span>
        </span>
      </button>
    </li>`;
}

async function main() {
  const main = document.getElementById('main');
  try {
    await initPage();
    const { items = [] } = await loadJSON('content/gallery.json');
    const list = items.filter((i) => /^[a-z0-9-]+$/.test(i.id ?? ''));
    const grid = document.getElementById('gallery');
    const filters = document.getElementById('filters');
    const count = document.getElementById('count');
    const dialog = document.getElementById('viewer');
    const body = document.getElementById('viewer-body');

    const types = Object.keys(TYPES).filter((k) => list.some((i) => i.type === k));
    const topics = [...new Set(list.flatMap((i) => i.topics ?? []))];
    const options = [['all', 'All'], ...types.map((k) => [`type:${k}`, TYPES[k]]), ...topics.map((k) => [`topic:${k}`, k])];
    filters.innerHTML = options.map(([v, label]) => `<button type="button" class="chip" data-filter="${esc(v)}" aria-pressed="false">${esc(label)}</button>`).join('');

    const apply = (f) => {
      const shown = list.filter((i) => f === 'all' || (f.startsWith('type:') ? i.type === f.slice(5) : (i.topics ?? []).includes(f.slice(6))));
      grid.innerHTML = shown.map(card).join('');
      count.textContent = `Showing ${shown.length} of ${list.length}`;
      for (const b of filters.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.filter === f));
    };
    filters.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (b) apply(b.dataset.filter);
    });
    apply('all');

    let opener = null;
    const open = async (id) => {
      const item = list.find((i) => i.id === id);
      if (!item) return;
      const img = safeUrl(item.image);
      const link = /^https:\/\//i.test(item.link ?? '') ? safeUrl(item.link) : '';
      body.innerHTML = `
        <h2 id="viewer-title" class="text-h2 pr-12">${t(item.title)}</h2>
        ${item.summary ? `<p class="mt-2 text-muted">${t(item.summary)}</p>` : ''}
        <div class="mt-5">
          ${
            artifactId(item.visual)
              ? `<div data-artifact="${esc(artifactId(item.visual))}"></div>`
              : img
                ? `<img src="${esc(img)}" alt="${esc(item.imageAlt)}" class="w-full border-2 border-ink rounded-[10px] bg-card">${item.imageAlt ? `<p class="mt-2 text-sm text-muted">${t(item.imageAlt)}</p>` : ''}`
                : ''
          }
        </div>
        ${link ? `<p class="mt-5"><a class="btn btn-yellow" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Open ${icon('box-arrow-up-right')}<span class="sr-only">(opens in a new tab)</span></a></p>` : ''}`;
      dialog.showModal();
      history.replaceState(null, '', `?item=${encodeURIComponent(id)}`);
      await mountVisuals(body);
    };
    grid.addEventListener('click', (e) => {
      const b = e.target.closest('[data-open]');
      if (b) {
        opener = b;
        open(b.dataset.open);
      }
    });
    dialog.addEventListener('close', () => {
      body.innerHTML = '';
      history.replaceState(null, '', location.pathname);
      opener?.focus();
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close(); // click on the backdrop
    });
    document.getElementById('viewer-close').addEventListener('click', () => dialog.close());

    const initial = new URLSearchParams(location.search).get('item');
    if (initial && /^[a-z0-9-]+$/.test(initial)) open(initial);
  } catch (err) {
    showError(main, err);
  }
}
main();

