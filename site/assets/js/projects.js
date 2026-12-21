import { initPage, loadJSON, esc, showError } from './site.js';
import { projectCard } from './cards.js';

async function main() {
  const main = document.getElementById('main');
  try {
    await initPage();
    const { projects = [] } = await loadJSON('content/projects.json');
    projects.sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
    const tags = [...new Set(projects.flatMap((p) => p.tags ?? []))];
    const filters = document.getElementById('filters');
    const grid = document.getElementById('grid');
    const count = document.getElementById('count');

    filters.innerHTML = ['All', ...tags]
      .map((tag) => `<button type="button" class="chip" data-tag="${esc(tag)}" aria-pressed="false">${esc(tag)}</button>`)
      .join('');

    const show = (tag) => {
      const list = tag === 'All' ? projects : projects.filter((p) => (p.tags ?? []).includes(tag));
      grid.innerHTML = list.map((p, i) => projectCard(p, i, 2)).join('');
      count.textContent = `Showing ${list.length} of ${projects.length} projects`;
      for (const b of filters.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.tag === tag));
      const url = new URL(location.href);
      if (tag === 'All') url.searchParams.delete('tag');
      else url.searchParams.set('tag', tag);
      history.replaceState(null, '', url);
    };

    filters.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-tag]');
      if (b) show(b.dataset.tag);
    });
    const initial = new URLSearchParams(location.search).get('tag');
    show(tags.includes(initial) ? initial : 'All');
  } catch (err) {
    showError(main, err);
  }
}
main();
