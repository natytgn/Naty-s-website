import { initPage, markdown, t, esc, icon, sticker, contactLinks, showError, photoFrame, loadJSON, paragraphs } from './site.js';

async function main() {
  const main = document.getElementById('main');
  try {
    const site = await initPage();
    const md = await markdown();
    const a = site.about ?? {};
    document.getElementById('about').innerHTML = `
      <div class="grid gap-10 md:grid-cols-[1fr_300px] items-start">
        <div>
          <h1 class="text-h1">${t(a.title)}</h1>
          <p class="mt-4 text-lg">${t(a.intro)}</p>
          <div class="prose-calm mt-6">${md.render(a.body ?? '')}</div>
          <ul class="mt-6 flex flex-wrap gap-2">${(site.credentials ?? []).map((c) => `<li class="pill">${sticker('shield', 'w-5 h-5 text-teal', 'credentials')}${t(c)}</li>`).join('')}</ul>
        </div>
        ${photoFrame(a.photo, a.photoAlt, 'max-w-[320px] w-full mx-auto md:max-w-none')}
      </div>`;
    document.querySelectorAll('#about .prose-calm p').forEach((el) => {
      if (el.innerHTML.includes('[TODO')) el.innerHTML = el.innerHTML.replace(/\[TODO[^\]]*\]/g, (m) => `<span class="todo">${m}</span>`);
    });
    document.getElementById('contact-blurb').innerHTML = t(site.contact?.blurb);
    document.getElementById('contact-links').innerHTML = contactLinks(site.contact ?? {});
  } catch (err) {
    showError(main, err);
  }
}
main();

// ---------- Career timeline (content/timeline.json, edited in the CMS) ----------
const TL_TYPES = { work: 'Work', project: 'Project', certification: 'Certification', education: 'Education' };

async function timeline() {
  const list = document.getElementById('timeline-list');
  if (!list) return;
  let items = [];
  try {
    items = (await loadJSON('content/timeline.json')).items ?? [];
  } catch {
    list.closest('section')?.remove();
    return;
  }
  if (!items.length) {
    list.closest('section')?.remove();
    return;
  }
  let lastYear = null;
  list.innerHTML = items
    .map((it, i) => {
      const type = TL_TYPES[it.type] ? it.type : 'other';
      const year = String(it.year ?? '').trim();
      const marker = year && year !== lastYear ? `<li class="tl-year" aria-hidden="true"><span>${t(year)}</span></li>` : '';
      lastYear = year;
      const planned = it.planned === true;
      const head = `
        <span class="tl-icon" aria-hidden="true">${icon(`tl-${type}`)}</span>
        <span class="tl-head">
          <span class="tl-meta"><span class="eyebrow">${esc(TL_TYPES[type] ?? 'Other')}</span>${year ? `<span class="text-muted">· ${t(year)}</span>` : ''}${planned ? '<span class="pill tl-planned">Planned</span>' : ''}</span>
          <span class="tl-title">${t(it.title)}</span>
          ${it.org ? `<span class="text-muted">${t(it.org)}</span>` : ''}
          ${it.summary ? `<span class="tl-summary">${t(it.summary)}</span>` : ''}
        </span>`;
      const body = it.details ? paragraphs(it.details) : '';
      return `${marker}
        <li class="tl-item ${i % 2 ? 'tl-right' : 'tl-left'}${planned ? ' is-planned' : ''}">
          ${
            body
              ? `<details class="card tl-card"><summary>${head}<span class="tl-more" aria-hidden="true">${icon('chevron-down')}</span></summary><div class="tl-body">${body}</div></details>`
              : `<div class="card tl-card"><div class="tl-summary-row">${head}</div></div>`
          }
        </li>`;
    })
    .join('');
}
timeline();
