import { mountVisuals } from './viz.js';
import { initPage, loadJSON, idFromUrl, t, esc, safeUrl, icon, statusPill, paragraphs, setMeta, showError, isTodo, siteTitle } from './site.js';

const SECTIONS = [
  ['problem', 'The problem'],
  ['role', 'My role'],
  ['approach', 'Approach'],
  ['security', 'Security measures'],
  ['result', 'Result'],
];

async function main() {
  const main = document.getElementById('main');
  const out = document.getElementById('project');
  try {
    const site = await initPage();
    const { projects = [] } = await loadJSON('content/projects.json');
    const id = idFromUrl();
    const p = projects.find((x) => x.id === id);
    if (!p) {
      out.innerHTML = `<h1 class="text-h1">Project not found</h1><p class="mt-4"><a class="link" href="projects.html">See all projects</a></p>`;
      return;
    }
    setMeta({ title: `${p.title} · ${siteTitle(site)}`, description: isTodo(p.summary) ? undefined : p.summary });

    // Client names are only shown when permission is confirmed.
    const client = p.clientPermission && p.clientName ? p.clientName : p.clientLabel;
    const cover = safeUrl(p.cover);
    const links = (p.links ?? [])
      .map((l) => [l.label, safeUrl(l.url)])
      .filter(([, u]) => u)
      .map(([label, u]) => `<a class="btn btn-sm" href="${esc(u)}" rel="noopener noreferrer">${esc(label)} ${icon('box-arrow-up-right')}</a>`)
      .join('');

    // "Live site" shows only when the client approved it AND a https link is set.
    const live = p.liveApproved === true && /^https:\/\//i.test(p.liveUrl ?? '') ? safeUrl(p.liveUrl) : '';
    const liveBtn = live
      ? `<a class="btn btn-yellow" href="${esc(live)}" target="_blank" rel="noopener noreferrer">Visit live site ${icon('box-arrow-up-right')}<span class="sr-only">(opens in a new tab)</span></a>`
      : '';
    const visuals = (p.visuals ?? []).filter(Boolean);

    out.innerHTML = `
      <a class="link inline-flex items-center gap-2 text-sm" href="projects.html">${icon('arrow-left')} All projects</a>
      <header class="mt-6 flex flex-col gap-4">
        <div class="flex flex-wrap gap-2">${statusPill(p.status)}${(p.tags ?? []).map((tag) => `<span class="pill">${esc(tag)}</span>`).join('')}</div>
        <h1 class="text-h1">${t(p.title)}</h1>
        <p class="text-lg">${t(p.summary)}</p>
        ${liveBtn ? `<div>${liveBtn}</div>` : ''}
      </header>
      ${cover ? `<img src="${esc(cover)}" alt="${esc(p.coverAlt)}" class="mt-8 w-full card object-cover" decoding="async">` : ''}
      <div class="mt-10 grid gap-10 lg:grid-cols-[1fr_280px]">
        <div class="prose-calm">
          ${SECTIONS.map(([key, label]) => `<section><h2>${label}</h2>${paragraphs(p[key]) || '<p><span class="todo">[TODO]</span></p>'}</section>`).join('')}
          ${visuals.length ? `<section><h2>Visuals</h2>${visuals.map((v) => `<div class="viz-slot" data-artifact="${esc(v)}"></div>`).join('')}</section>` : ''}
        </div>
        <aside class="lg:order-none order-first">
          <dl class="card p-5 grid gap-4 text-sm">
            <div><dt class="eyebrow">For</dt><dd class="mt-1">${t(client)}</dd></div>
            <div><dt class="eyebrow">When</dt><dd class="mt-1">${t(p.period)}</dd></div>
            <div><dt class="eyebrow">Stack</dt><dd class="mt-2 flex flex-wrap gap-2">${
              (p.stack ?? []).length ? p.stack.map((s) => `<span class="pill">${t(s)}</span>`).join('') : '<span class="todo">[TODO]</span>'
            }</dd></div>
            ${links ? `<div class="flex flex-wrap gap-2">${links}</div>` : ''}
          </dl>
        </aside>
      </div>`;
    await mountVisuals(out);
  } catch (err) {
    showError(main, err);
  }
}
main();
