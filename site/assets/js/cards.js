// Cards shared by the homepage, projects page and blog page.
import { t, esc, safeUrl, icon, sticker, statusPill, formatDate, placeholderOn } from './site.js';

export function projectCard(p, i = 0, level = 3) {
  const accents = ['bg-yellow', 'bg-blue', 'bg-pink'];
  const stickers = ['lock', 'shield', 'bug', 'terminal', 'key', 'braces'];
  const cover = safeUrl(p.cover);
  return `
    <li>
      <a class="card card-link h-full overflow-hidden flex flex-col" href="project.html?id=${esc(p.id)}">
        ${
          cover
            ? `<img src="${esc(cover)}" alt="${esc(p.coverAlt)}" class="w-full aspect-[16/9] object-cover border-b-2 border-ink" loading="lazy" decoding="async">`
            : !placeholderOn('projectCovers')
              ? ''
              : `<div class="${accents[i % 3]} aspect-[16/9] border-b-2 border-ink flex items-center justify-center">${sticker(stickers[i % stickers.length], 'w-20 h-20 text-bg wiggle', 'projectCovers')}</div>`
        }
        <div class="p-5 flex flex-col gap-3 flex-1">
          <div class="flex flex-wrap gap-2">${statusPill(p.status)}${(p.tags ?? []).map((tag) => `<span class="pill">${esc(tag)}</span>`).join('')}</div>
          <h${level} class="text-h3">${t(p.title)}</h${level}>
          <p class="text-muted">${t(p.summary)}</p>
          <span class="mt-auto inline-flex items-center gap-2 font-extrabold">Read case study ${icon('arrow-right')}</span>
        </div>
      </a>
    </li>`;
}

export function postItem(p, level = 3) {
  return `
    <li class="py-5 border-t-2 border-ink first:border-t-0">
      <a class="group block no-underline" href="post.html?id=${esc(p.id)}">
        <p class="text-sm text-muted"><time datetime="${esc(p.date)}">${esc(formatDate(p.date))}</time>${(p.tags ?? []).length ? ` · ${p.tags.map(esc).join(', ')}` : ''}</p>
        <h${level} class="text-h3 mt-1 group-hover:underline decoration-2 underline-offset-4">${t(p.title)}</h${level}>
        ${p.description ? `<p class="mt-1 text-muted">${t(p.description)}</p>` : ''}
      </a>
    </li>`;
}
