import { mountVisuals } from './viz.js';
import { initPage, loadText, loadJSON, idFromUrl, parseFrontMatter, markdown, t, esc, safeUrl, icon, formatDate, setMeta, showError, siteTitle } from './site.js';

async function main() {
  const main = document.getElementById('main');
  const out = document.getElementById('post');
  try {
    const site = await initPage();
    const id = idFromUrl();
    const { posts = [] } = await loadJSON('content/posts.json');
    if (!id || !posts.includes(id)) {
      out.innerHTML = `<h1 class="text-h1">Post not found</h1><p class="mt-4"><a class="link" href="blog.html">See all posts</a></p>`;
      return;
    }
    const [{ data, body }, md] = await Promise.all([loadText(`content/posts/${id}.md`).then(parseFrontMatter), markdown()]);
    setMeta({ title: `${data.title} · ${siteTitle(site)}`, description: data.description });
    const cover = safeUrl(data.cover);
    out.innerHTML = `
      <a class="link inline-flex items-center gap-2 text-sm" href="blog.html">${icon('arrow-left')} All posts</a>
      <header class="mt-6 max-w-[68ch]">
        <p class="text-sm text-muted"><time datetime="${esc(data.date)}">${esc(formatDate(data.date))}</time>${(data.tags ?? []).length ? ` · ${data.tags.map(esc).join(', ')}` : ''}</p>
        <h1 class="text-h1 mt-2">${t(data.title)}</h1>
        ${data.description ? `<p class="mt-3 text-lg text-muted">${t(data.description)}</p>` : ''}
      </header>
      ${cover ? `<img src="${esc(cover)}" alt="${esc(data.coverAlt)}" class="mt-8 w-full max-w-[68ch] border-2 border-ink rounded-[10px]" decoding="async">` : ''}
      <div class="prose-calm mt-8">${md.render(body)}</div>`;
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
