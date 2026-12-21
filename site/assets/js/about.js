import { initPage, markdown, t, esc, safeUrl, sticker, contactLinks, showError } from './site.js';

async function main() {
  const main = document.getElementById('main');
  try {
    const site = await initPage();
    const md = await markdown();
    const a = site.about ?? {};
    const photo = safeUrl(a.photo);
    document.getElementById('about').innerHTML = `
      <div class="grid gap-10 md:grid-cols-[1fr_300px] items-start">
        <div>
          <h1 class="text-h1">${t(a.title)}</h1>
          <p class="mt-4 text-lg">${t(a.intro)}</p>
          <div class="prose-calm mt-6">${md.render(a.body ?? '')}</div>
          <ul class="mt-6 flex flex-wrap gap-2">${(site.credentials ?? []).map((c) => `<li class="pill">${sticker('shield', 'w-5 h-5 text-teal')}${t(c)}</li>`).join('')}</ul>
        </div>
        ${
          photo
            ? `<img src="${esc(photo)}" alt="${esc(a.photoAlt)}" class="card w-full aspect-square object-cover bg-pink" decoding="async">`
            : `<div class="card bg-pink aspect-square max-w-[280px] w-full mx-auto md:max-w-none flex items-center justify-center" aria-hidden="true">${sticker('lock', 'w-32 h-32 text-yellow rot-6')}</div>`
        }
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
