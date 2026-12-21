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
  let style = 'cards';
  try {
    const data = await loadJSON('content/timeline.json');
    items = data.items ?? [];
    style = data.style;
  } catch {
    list.closest('section')?.remove();
    return;
  }
  if (!items.length) {
    list.closest('section')?.remove();
    return;
  }
  // Style chosen in the CMS; ?try-timeline=track previews another one without saving.
  const STYLES = ['cards', 'track'];
  const trial = new URLSearchParams(location.search).get('try-timeline');
  style = STYLES.includes(trial) ? trial : STYLES.includes(style) ? style : 'cards';
  list.classList.add(`tl--${style}`);
  const accents = ['blue', 'teal', 'yellow', 'pink'];
  list.innerHTML = items
    .map((it, i) => {
      const type = TL_TYPES[it.type] ? it.type : 'other';
      const year = String(it.year ?? '').trim();
      const planned = it.planned === true;
      const body = it.details ? paragraphs(it.details) : '';
      return `
        <li class="tl-item tl-${accents[i % accents.length]}${planned ? ' is-planned' : ''}">
          ${year ? `<span class="tl-tag" aria-hidden="true"><span>${t(year)}</span></span>` : ''}
          <span class="tl-rail" aria-hidden="true"><span class="tl-num">${i + 1}</span></span>
          <div class="tl-card">
            ${year ? `<p class="tl-year">${t(year)}</p>` : ''}
            <h3 class="tl-title">${t(it.title)}</h3>
            <p class="tl-meta"><span>${esc(TL_TYPES[type] ?? 'Other')}</span>${it.org ? `<span aria-hidden="true"> · </span><span>${t(it.org)}</span>` : ''}</p>
            ${planned ? '<p><span class="tl-planned">Planned</span></p>' : ''}
            ${it.summary ? `<p class="tl-summary">${t(it.summary)}</p>` : ''}
            ${body ? `<details class="tl-details"><summary>More<span class="sr-only"> about ${esc(it.title ?? '')}</span>${icon('chevron-down')}</summary><div class="tl-body">${body}</div></details>` : ''}
            <span class="tl-art" aria-hidden="true">${icon(`tl-${type}`)}</span>
          </div>
        </li>`;
    })
    .join('');
}
timeline();
