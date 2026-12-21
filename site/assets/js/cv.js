import { initPage, loadJSON, t, esc, safeUrl, isTodo, showError, loadPublications } from './site.js';

// The CV page. Content comes from content/cv.json (CMS: Site settings → CV), the
// name and contact links from content/site.json, and publications from
// the published publications (content/publications/*.md; entries marked "sample" are left out).
// Empty sections are hidden. The print style (styles/input.css, "CV sheet") is the
// same layout on cream paper, and cv.pdf is made from it (npm run cv:pdf).

const filled = (v) => v != null && String(v).trim() !== '';
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && Object.values(x).some((y) => (Array.isArray(y) ? y.length : filled(y) && y !== false))) : []);

// Short readable form of a link for the page and the printout.
function shortUrl(url) {
  return String(url).replace(/^mailto:/, '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

function contactLine(label, value, kind) {
  if (!filled(value)) return '';
  if (isTodo(value)) return `<li>${esc(label)} ${t(value)}</li>`;
  if (kind === 'text') return `<li>${t(value)}</li>`;
  const raw = kind === 'email' ? `mailto:${value}` : kind === 'tel' ? `tel:${String(value).replace(/[^\d+]/g, '')}` : value;
  const href = safeUrl(raw);
  if (!href) return `<li>${t(value)}</li>`;
  return `<li><a href="${esc(href)}"${href.startsWith('http') ? ' rel="me noopener"' : ''}><span class="sr-only">${esc(label)}: </span>${esc(shortUrl(value))}</a></li>`;
}

const side = (id, title, rows) =>
  rows ? `<section class="cv-side-section" aria-labelledby="cv-${id}"><h2 class="cv-h" id="cv-${id}">${title}</h2>${rows}</section>` : '';

const sideRows = (items, row) => (items.length ? `<ul class="cv-side-list">${items.map(row).join('')}</ul>` : '');

const sideRow = (when, title, sub, extra = '') =>
  `<li class="cv-side-row"><span class="cv-when">${t(when)}</span><div><p class="cv-side-title">${title}${extra}</p>${filled(sub) ? `<p class="cv-side-sub">${sub}</p>` : ''}</div></li>`;

function publications(pubs) {
  const real = (pubs ?? []).filter((p) => !p.sample && filled(p.title));
  if (!real.length) return '';
  real.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return `
    <section class="cv-pubs" aria-labelledby="cv-pubs">
      <h2 class="cv-label" id="cv-pubs">Publication${real.length > 1 ? 's' : ''}</h2>
      <ul>${real
        .map((p) => {
          const year = String(p.date ?? '').slice(0, 4);
          const doi = filled(p.doi) ? safeUrl(/^10\./.test(p.doi) ? `https://doi.org/${p.doi}` : p.doi) : '';
          return `<li>${(p.authors ?? []).map(t).join(', ')}${year ? ` (${esc(year)})` : ''}. ${t(p.title)}.${filled(p.venue) ? ` <em>${t(p.venue)}</em>.` : ''}${doi ? ` <a href="${esc(doi)}" rel="noopener">${esc(shortUrl(doi))}</a>` : ''}</li>`;
        })
        .join('')}</ul>
    </section>`;
}

async function main() {
  const mainEl = document.getElementById('main');
  try {
    const site = await initPage();
    const [cv, pubs] = await Promise.all([loadJSON('content/cv.json'), loadPublications().catch(() => [])]);
    document.getElementById('cv-download').setAttribute('href', safeUrl(site.cvPdf) || 'cv.pdf');
    document.getElementById('cv-print').addEventListener('click', () => window.print());

    const contact = site.contact ?? {};
    const roles = (Array.isArray(cv.roles) && cv.roles.filter(filled).length ? cv.roles.filter(filled) : String(site.role ?? '').split('·').map((s) => s.trim()).filter(Boolean));
    const work = list(cv.work);
    const education = list(cv.education);
    const certs = list(cv.certifications);
    const experience = list(cv.experience);
    const skills = list(cv.skills).filter((s) => (s.items ?? []).some(filled));
    const languages = list(cv.languages);

    const workHtml = work.length
      ? `<section class="cv-main" aria-labelledby="cv-work">
          <h2 class="cv-h" id="cv-work">Selected work</h2>
          <ul class="cv-work">${work
            .map((w) => {
              const link = filled(w.project) ? `project.html?id=${encodeURIComponent(w.project)}` : '';
              const title = link ? `<a href="${esc(link)}">${t(w.title)}</a>` : t(w.title);
              return `<li class="cv-work-row">
                <span class="cv-year">${t(w.year)}</span>
                <div>
                  <h3 class="cv-work-title">${title}</h3>
                  ${filled(w.description) ? `<p class="cv-desc">${t(w.description)}</p>` : ''}
                  ${filled(w.context) ? `<p class="cv-label">${t(w.context)}</p>` : ''}
                </div>
              </li>`;
            })
            .join('')}</ul>
        </section>`
      : '';

    const sideHtml = [
      side('education', 'Education', sideRows(education, (e) => sideRow(e.period, t(e.title), [e.school, e.note].filter(filled).map(t).join(' · '), e.planned ? ' <span class="cv-planned">Planned</span>' : ''))),
      side('certifications', 'Certifications', sideRows(certs, (c) => {
        const url = safeUrl(c.url);
        return sideRow(c.year, url ? `<a href="${esc(url)}" rel="noopener">${t(c.name)}</a>` : t(c.name), t(c.issuer));
      })),
      side('experience', 'Experience', sideRows(experience, (x) => sideRow(x.period, t(x.role), [x.organisation, x.note].filter(filled).map(t).join(' · ')))),
      side('skills', 'Skills', skills.length ? `<dl class="cv-skills">${skills.map((s) => `<div><dt>${t(s.group)}</dt><dd>${s.items.filter(filled).map(t).join(' · ')}</dd></div>`).join('')}</dl>` : ''),
      side('languages', 'Languages', languages.length ? `<p class="cv-side-text">${languages.map((l) => `${t(l.language)}${filled(l.level) ? ` (${t(l.level)})` : ''}`).join(', ')}.</p>` : ''),
    ].join('');

    const el = document.getElementById('cv');
    el.classList.remove('skeleton');
    el.innerHTML = `
      ${filled(cv.label) || filled(cv.website) ? `<div class="cv-meta"><span>${t(cv.label ?? '')}</span><span>${filled(cv.website) ? esc(shortUrl(cv.website)) : ''}</span></div>` : ''}
      <header class="cv-head">
        <div>
          <h1 class="cv-name">${t(site.name)}</h1>
          ${roles.length ? `<p class="cv-roles">${roles.map(t).join('<span aria-hidden="true"> · </span><span class="sr-only">, </span>')}</p>` : ''}
        </div>
        <ul class="cv-contact" aria-label="Contact">
          ${contactLine('Location', cv.location, 'text')}
          ${contactLine('Phone', cv.phone, 'tel')}
          ${contactLine('Email', contact.email, 'email')}
          ${contactLine('Website', cv.website, 'url')}
          ${contactLine('LinkedIn', contact.linkedin, 'url')}
          ${contactLine('GitHub', contact.github, 'url')}
        </ul>
      </header>
      ${filled(cv.summary) ? `<p class="cv-summary">${t(cv.summary)}</p>` : ''}
      <div class="cv-cols${workHtml ? '' : ' cv-cols-single'}">
        ${workHtml}
        ${sideHtml ? `<div class="cv-side">${sideHtml}</div>` : ''}
      </div>
      ${cv.showPublications === false ? '' : publications(pubs)}`;
  } catch (err) {
    showError(mainEl, err);
  }
}
main();
