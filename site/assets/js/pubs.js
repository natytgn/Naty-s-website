// Shared by the publications list (publications.js) and a single publication (publication.js).
import { esc, safeUrl, icon } from './site.js';

export const PUB_TYPES = {
  journal: 'Journal article',
  conference: 'Conference paper',
  workshop: 'Workshop paper',
  preprint: 'Preprint',
  report: 'Report',
  thesis: 'Thesis',
  talk: 'Talk',
};

// A DOI can be entered as "10.xxxx/…" or as a full https://doi.org/… link.
function doiUrl(doi) {
  const d = String(doi ?? '').trim();
  if (!d) return '';
  if (/^10\.\d{4,9}\/\S+$/.test(d)) return `https://doi.org/${encodeURI(d)}`;
  return /^https:\/\//i.test(d) ? safeUrl(d) : '';
}

function linkBtn(href, label, iconName, external) {
  if (!href) return '';
  const ext = external ? ' target="_blank" rel="noopener noreferrer"' : '';
  return `<a class="btn btn-sm" href="${esc(href)}"${ext}>${icon(iconName)}${label}${external ? '<span class="sr-only"> (opens in a new tab)</span>' : ''}</a>`;
}

/** PDF, Code and DOI buttons for one publication ('' when it has none). */
export function pubLinks(p) {
  const pdf = safeUrl(p.pdf);
  const code = /^https:\/\//i.test(p.code ?? '') ? safeUrl(p.code) : '';
  return [
    linkBtn(pdf, 'PDF', 'download', /^https:/i.test(pdf)),
    linkBtn(code, 'Code', 'github', true),
    linkBtn(doiUrl(p.doi), 'DOI', 'link-45deg', true),
  ].join('');
}
