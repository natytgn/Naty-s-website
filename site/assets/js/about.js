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
  let walkerMode = 'here';
  try {
    const data = await loadJSON('content/timeline.json');
    items = data.items ?? [];
    style = data.style;
    walkerMode = data.walker;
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
  // Walking figure: stays on the marked card, strolls along the whole timeline, or is off.
  const here = items.findIndex((it) => it.here === true);
  if (walkerMode !== 'off') addWalker(list, walkerMode === 'stroll' || here < 0 ? -1 : here);
}

// A small figure that strolls along the timeline: above the cards in the Cards
// style, on the track in the Track style, and down the line when the list is stacked
// on phones. Decorative only; it stands still when reduced motion is preferred.
const WALKER = `<svg viewBox="0 0 32 48" focusable="false">
  <ellipse class="tw-shadow" cx="16" cy="46.5" rx="8" ry="1.6"/>
  <g class="tw-body">
    <line class="tw-limb tw-arm-b" x1="16" y1="18" x2="16" y2="28"/>
    <line class="tw-limb tw-leg-b" x1="16" y1="29" x2="16" y2="44"/>
    <line class="tw-limb tw-leg-a" x1="16" y1="29" x2="16" y2="44"/>
    <rect class="tw-shirt" x="10.5" y="15" width="11" height="16" rx="4.5"/>
    <line class="tw-limb tw-arm-a" x1="16" y1="18" x2="16" y2="28"/>
    <circle class="tw-head" cx="16" cy="8" r="6.5"/>
  </g>
</svg>`;

function addWalker(list, target = -1) {
  const scroller = list.closest('.tl-scroll');
  if (!scroller) return;
  scroller.querySelector('.tl-walker')?.remove();
  const walker = document.createElement('div');
  walker.className = 'tl-walker';
  walker.setAttribute('aria-hidden', 'true');
  walker.innerHTML = WALKER;
  scroller.append(walker);

  const place = () => {
    const items = [...list.querySelectorAll('.tl-item')];
    if (!items.length) return;
    const box = scroller.getBoundingClientRect();
    const at = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - box.left + scroller.scrollLeft, y: r.top - box.top + scroller.scrollTop, w: r.width, h: r.height };
    };
    const horizontal = items.length < 2 || at(items[items.length - 1]).x > at(items[0]).x + 10;
    // One card: pace across that card. Otherwise: the whole timeline.
    const pick = target >= 0 && target < items.length ? [items[target], items[target]] : [items[0], items[items.length - 1]];
    const first = at(pick[0]);
    const last = at(pick[1]);
    const w = walker.offsetWidth;
    const h = walker.offsetHeight;
    walker.classList.toggle('is-vertical', !horizontal);
    let x0, y0, dx, dy;
    if (horizontal) {
      const track = list.classList.contains('tl--track');
      const ref = at(track ? pick[0].querySelector('.tl-rail') : pick[0].querySelector('.tl-card'));
      // Stand on the track bar, or on top of the cards
      const feet = (h * 44) / 48; // where the shoes are in the drawing
      y0 = track ? ref.y + ref.h / 2 - 11 - feet : ref.y - feet + 1;
      x0 = first.x;
      dx = last.x + last.w - w - x0;
      dy = 0;
    } else {
      const num = at(pick[0].querySelector('.tl-num'));
      x0 = num.x + num.w / 2 - w / 2;
      y0 = Math.max(0, first.y);
      dx = 0;
      dy = last.y + last.h - h - y0;
    }
    walker.style.setProperty('--tw-x', `${Math.round(x0)}px`);
    walker.style.setProperty('--tw-y', `${Math.round(y0)}px`);
    walker.style.setProperty('--tw-dx', `${Math.round(dx)}px`);
    walker.style.setProperty('--tw-dy', `${Math.round(dy)}px`);
    // About 70px a second, there and back
    walker.style.setProperty('--tw-time', `${Math.max(6, (2 * Math.hypot(dx, dy)) / 70).toFixed(1)}s`);
  };
  place();
  new ResizeObserver(place).observe(list);
  list.addEventListener('toggle', place, true); // a card opened or closed
}

timeline();
