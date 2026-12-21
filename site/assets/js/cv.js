import { initPage, loadJSON, t, esc, safeUrl, icon, contactLinks, showError } from './site.js';

const section = (title, inner) => `<section class="mt-10"><h2 class="text-h2 border-b-2 border-ink pb-2">${title}</h2>${inner}</section>`;

async function main() {
  const main = document.getElementById('main');
  try {
    const site = await initPage();
    const cv = await loadJSON('content/cv.json');
    document.getElementById('cv-download').setAttribute('href', safeUrl(site.cvPdf) || 'cv.pdf');
    document.getElementById('cv-print').addEventListener('click', () => window.print());
    document.getElementById('cv').innerHTML = `
      <header>
        <h1 class="text-h1">${t(site.name)}</h1>
        <p class="mt-2 text-lg">${t(cv.headline)}</p>
        <div class="mt-4 flex flex-wrap gap-2">${contactLinks(site.contact ?? {})}</div>
        <p class="mt-6">${t(cv.summary)}</p>
      </header>
      ${section(
        'Experience',
        (cv.experience ?? [])
          .map(
            (x) => `
          <article class="mt-6">
            <div class="flex flex-wrap justify-between gap-x-4">
              <h3 class="text-h3">${t(x.role)}</h3><p class="text-muted">${t(x.period)}</p>
            </div>
            <p class="font-extrabold text-muted">${t(x.organisation)}</p>
            <ul class="mt-2 list-disc pl-5 space-y-1">${(x.points ?? []).map((pt) => `<li>${t(pt)}</li>`).join('')}</ul>
          </article>`,
          )
          .join(''),
      )}
      ${section(
        'Certifications',
        `<ul class="mt-4 space-y-2">${(cv.certifications ?? [])
          .map((c) => {
            const url = safeUrl(c.url);
            const name = url ? `<a class="link" href="${esc(url)}" rel="noopener noreferrer">${t(c.name)}</a>` : t(c.name);
            return `<li><span class="font-extrabold">${name}</span> · ${t(c.issuer)} · ${t(c.year)}</li>`;
          })
          .join('')}</ul>`,
      )}
      ${section(
        'Education',
        (cv.education ?? [])
          .map((e) => `<div class="mt-4 flex flex-wrap justify-between gap-x-4"><p><span class="font-extrabold">${t(e.title)}</span> · ${t(e.school)}</p><p class="text-muted">${t(e.period)}</p></div>`)
          .join(''),
      )}
      ${section(
        'Skills',
        `<dl class="mt-4 grid gap-3">${(cv.skills ?? [])
          .map((s) => `<div class="grid sm:grid-cols-[160px_1fr] gap-1"><dt class="font-extrabold">${t(s.group)}</dt><dd>${(s.items ?? []).map(t).join(', ')}</dd></div>`)
          .join('')}</dl>`,
      )}`;
  } catch (err) {
    showError(main, err);
  }
}
main();
