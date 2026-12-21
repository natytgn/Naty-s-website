import { initPage, loadJSON, loadPosts, t, safeUrl, sticker, contactLinks, showError, photoFrame } from './site.js';
import { projectCard, postItem } from './cards.js';

const ACCENT = { yellow: 'bg-yellow', blue: 'bg-blue', pink: 'bg-pink', teal: 'bg-teal' };
const SERVICE_STICKER = ['terminal', 'shield', 'braces'];

async function main() {
  const main = document.getElementById('main');
  try {
    const site = await initPage();
    const [{ projects = [] }, posts] = await Promise.all([loadJSON('content/projects.json'), loadPosts().catch(() => [])]);
    const featured = projects.filter((p) => p.featured).sort((a, b) => (a.order ?? 100) - (b.order ?? 100)).slice(0, 3);

    document.getElementById('hero-name').innerHTML = `Hi, I'm ${t(site.name)}`;
    document.getElementById('hero-headline').innerHTML = t(site.headline);
    document.getElementById('hero-intro').innerHTML = t(site.intro);
    document.getElementById('hero-role').innerHTML = t(site.role);
    document.getElementById('hero-cv').setAttribute('href', safeUrl(site.cvPdf) || 'cv.pdf');
    document.getElementById('hero-creds').innerHTML = (site.credentials ?? [])
      .map((c) => `<li class="pill bg-card">${sticker('shield', 'w-5 h-5 text-teal', 'credentials')}${t(c)}</li>`)
      .join('');

    document.getElementById('hero-photo').innerHTML = photoFrame(site.heroPhoto, site.heroPhotoAlt);
    const about = site.about ?? {};
    document.getElementById('home-about-photo').innerHTML = photoFrame(about.photo, about.photoAlt, 'max-w-[320px] w-full');
    document.getElementById('home-about-intro').innerHTML = t(about.intro);

    document.getElementById('services-list').innerHTML = (site.services ?? [])
      .map(
        (s, i) => `
        <li class="card ${ACCENT[s.accent] ?? 'bg-card'} p-6 flex flex-col gap-3">
          ${sticker(SERVICE_STICKER[i % 3], 'w-14 h-14 text-bg wiggle', `service${(i % 3) + 1}`)}
          <h3 class="text-h3">${t(s.title)}</h3>
          <p>${t(s.text)}</p>
        </li>`,
      )
      .join('');

    document.getElementById('featured').innerHTML = featured.map((p, i) => projectCard(p, i)).join('');
    document.getElementById('latest').innerHTML = posts.length
      ? posts.slice(0, 3).map((p) => postItem(p)).join('')
      : `<li class="py-5">No posts yet.</li>`;

    document.getElementById('contact-blurb').innerHTML = t(site.contact?.blurb);
    document.getElementById('contact-links').innerHTML = contactLinks(site.contact ?? {});
  } catch (err) {
    showError(main, err);
  }
}

main();

// Section links: highlight the section currently in view.
(() => {
  const links = [...document.querySelectorAll('.section-nav a')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const set = (id) => {
    for (const a of links) {
      const on = a.getAttribute('href') === `#${id}`;
      if (on) {
        a.setAttribute('aria-current', 'true');
        a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else a.removeAttribute('aria-current');
    }
  };
  const visible = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) visible.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
      const best = sections.find((s) => (visible.get(s.id) ?? 0) > 0);
      if (best) set(best.id);
    },
    { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.01] },
  );
  sections.forEach((s) => io.observe(s));
  set(sections[0]?.id);
})();
