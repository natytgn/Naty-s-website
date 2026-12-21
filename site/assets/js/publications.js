import { initPage, loadPublications, t, esc, icon, formatDate, showError } from './site.js';
import { PUB_TYPES, pubLinks } from './pubs.js';

const year = (p) => String(p.date ?? '').slice(0, 4);

function item(p) {
  const links = pubLinks(p);
  const href = `publication.html?id=${esc(p.id)}`;
  return `
    <li class="card p-5 md:p-6" id="${esc(p.id)}">
      <p class="flex flex-wrap items-center gap-2 text-sm">
        <span class="eyebrow">${esc(PUB_TYPES[p.type] ?? 'Publication')}</span>
        ${p.date ? `<span class="text-muted">· <time datetime="${esc(p.date)}">${esc(formatDate(p.date))}</time></span>` : ''}
        ${p.sample ? '<span class="pill viz-sample">Sample</span>' : ''}
      </p>
      <h2 class="mt-2 text-h3 font-extrabold leading-tight">${p.hasBody ? `<a class="link" href="${href}">${t(p.title)}</a>` : t(p.title)}</h2>
      ${p.authors?.length ? `<p class="mt-2">${p.authors.map(t).join(', ')}</p>` : ''}
      ${p.venue ? `<p class="mt-1 text-muted italic">${t(p.venue)}</p>` : ''}
      ${p.summary ? `<p class="mt-3 max-w-[68ch]">${t(p.summary)}</p>` : ''}
      ${links || p.hasBody ? `<div class="mt-4 flex flex-wrap gap-3">${p.hasBody ? `<a class="btn btn-sm btn-yellow" href="${href}">${icon('arrow-right')}Read more<span class="sr-only">: ${t(p.title)}</span></a>` : ''}${links}</div>` : ''}
    </li>`;
}

async function main() {
  try {
    await initPage();
    const list = await loadPublications();
    const ol = document.getElementById('pubs');
    const typesEl = document.getElementById('pub-types');
    const yearEl = document.getElementById('pub-year');
    const count = document.getElementById('count');

    const types = Object.keys(PUB_TYPES).filter((k) => list.some((p) => p.type === k));
    typesEl.innerHTML = [['all', 'All'], ...types.map((k) => [k, PUB_TYPES[k]])]
      .map(([v, l]) => `<button type="button" class="chip" data-type="${esc(v)}" aria-pressed="false">${esc(l)}</button>`)
      .join('');
    const years = [...new Set(list.map(year).filter(Boolean))].sort().reverse();
    yearEl.insertAdjacentHTML('beforeend', years.map((y) => `<option value="${esc(y)}">${esc(y)}</option>`).join(''));

    const params = new URLSearchParams(location.search);
    const state = {
      type: types.includes(params.get('type')) ? params.get('type') : 'all',
      year: years.includes(params.get('year')) ? params.get('year') : 'all',
    };

    const apply = () => {
      const shown = list.filter((p) => (state.type === 'all' || p.type === state.type) && (state.year === 'all' || year(p) === state.year));
      ol.innerHTML = shown.length ? shown.map(item).join('') : '<li class="text-muted">Nothing matches these filters.</li>';
      count.textContent = `Showing ${shown.length} of ${list.length}`;
      for (const b of typesEl.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.type === state.type));
      yearEl.value = state.year;
      const q = new URLSearchParams();
      if (state.type !== 'all') q.set('type', state.type);
      if (state.year !== 'all') q.set('year', state.year);
      history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
    };
    typesEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]');
      if (b) { state.type = b.dataset.type; apply(); }
    });
    yearEl.addEventListener('change', () => { state.year = yearEl.value; apply(); });
    apply();
  } catch (err) {
    showError(document.getElementById('main'), err);
  }
}
main();
