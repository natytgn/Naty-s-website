// One publication with its write-up: publication.html?id=<file name>.
// Only publications listed under Site settings → Published publications are shown.
import { mountVisuals } from './viz.js';
import { initPage, loadText, loadJSON, idFromUrl, parseFrontMatter, markdown, t, esc, formatDate, icon, setMeta, showError, siteTitle } from './site.js';
import { PUB_TYPES, pubLinks } from './pubs.js';

async function main() {
  const main = document.getElementById('main');
  const out = document.getElementById('pub');
  try {
    const site = await initPage();
    const id = idFromUrl();
    const { publications = [] } = await loadJSON('content/publications.json');
    if (!id || !publications.includes(id)) {
      out.innerHTML = `<h1 class="text-h1">Publication not found</h1><p class="mt-4"><a class="link" href="publications.html">See all publications</a></p>`;
      return;
    }
    const [{ data: p, body }, md] = await Promise.all([loadText(`content/publications/${id}.md`).then(parseFrontMatter), markdown()]);
    setMeta({ title: `${p.title} · ${siteTitle(site)}`, description: p.summary });
    const authors = Array.isArray(p.authors) ? p.authors : p.authors ? [p.authors] : [];
    const sample = p.sample === true || p.sample === 'true';
    const links = pubLinks(p);
    out.innerHTML = `
      <a class="link inline-flex items-center gap-2 text-sm" href="publications.html">${icon('arrow-left')} All publications</a>
      <header class="mt-6 max-w-[68ch]">
        <p class="flex flex-wrap items-center gap-2 text-sm">
          <span class="eyebrow">${esc(PUB_TYPES[p.type] ?? 'Publication')}</span>
          ${p.date ? `<span class="text-muted">· <time datetime="${esc(p.date)}">${esc(formatDate(p.date))}</time></span>` : ''}
          ${sample ? '<span class="pill viz-sample">Sample</span>' : ''}
        </p>
        <h1 class="text-h1 mt-2">${t(p.title)}</h1>
        ${authors.length ? `<p class="mt-3 text-lg">${authors.map(t).join(', ')}</p>` : ''}
        ${p.venue ? `<p class="mt-1 text-muted italic">${t(p.venue)}</p>` : ''}
        ${p.summary ? `<p class="mt-4 text-lg text-muted">${t(p.summary)}</p>` : ''}
        ${links ? `<div class="mt-5 flex flex-wrap gap-3">${links}</div>` : ''}
      </header>
      ${body.trim() ? `<div class="prose-calm mt-8">${md.render(body)}</div>` : ''}`;
    // Highlight [TODO] markers inside rendered Markdown text too.
    out.querySelectorAll('.prose-calm p, .prose-calm li').forEach((el) => {
      if (el.innerHTML.includes('[TODO')) el.innerHTML = el.innerHTML.replace(/\[TODO[^\]]*\]/g, (m) => `<span class="todo">${m}</span>`);
    });
    await mountVisuals(out);
  } catch (err) {
    showError(main, err);
  }
}
main();
