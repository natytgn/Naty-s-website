import { initPage, markdown, t, sticker, contactLinks, showError, photoFrame } from './site.js';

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
          <ul class="mt-6 flex flex-wrap gap-2">${(site.credentials ?? []).map((c) => `<li class="pill">${sticker('shield', 'w-5 h-5 text-teal')}${t(c)}</li>`).join('')}</ul>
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
