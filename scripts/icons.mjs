// Copies the Lucide icon set (lucide-static, ISC licence) into the site and
// rebuilds the small UI sprite. Run after updating lucide-static:
//   npm run icons
//
// - site/assets/icons/lucide/<name>.svg  one file per icon. Each file holds a
//   <symbol id="i"> (so pages can use it with <use href="…#i">) and also draws
//   itself (so the CMS picker can show it as an <img>). Pages only download the
//   icons they actually use.
// - site/assets/icons/lucide/index.json  names and search tags for the CMS picker.
// - site/assets/img/icons.svg            sprite of the interface icons (arrows,
//   download, menu, sun/moon …). Brand logos (GitHub, LinkedIn, Telegram) are not
//   in Lucide, so those three stay from Bootstrap Icons (MIT).
import { readFile, writeFile, readdir, mkdir, copyFile } from 'node:fs/promises';

const SRC = new URL('../node_modules/lucide-static/', import.meta.url);
const OUT = new URL('../site/assets/icons/lucide/', import.meta.url);
const SPRITE = new URL('../site/assets/img/icons.svg', import.meta.url);
const ATTRS = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

// Sprite id used in the site's code → Lucide icon name.
const UI = {
  'arrow-counterclockwise': 'rotate-ccw',
  'arrow-left': 'arrow-left',
  'arrow-right': 'arrow-right',
  'arrow-up': 'arrow-up',
  'box-arrow-up-right': 'external-link',
  'chat-left-text': 'message-square-text',
  check2: 'check',
  download: 'download',
  envelope: 'mail',
  'file-earmark-person': 'file-user',
  funnel: 'funnel',
  'layout-sidebar-reverse': 'panel-right',
  'link-45deg': 'link',
  list: 'menu',
  printer: 'printer',
  'x-lg': 'x',
  sun: 'sun',
  moon: 'moon',
  'chevron-down': 'chevron-down',
  'circle-alert': 'circle-alert',
  house: 'house',
  'refresh-cw': 'refresh-cw',
  'wifi-off': 'wifi-off',
  // career timeline
  'tl-work': 'briefcase',
  'tl-project': 'rocket',
  'tl-certification': 'award',
  'tl-education': 'graduation-cap',
  'tl-other': 'circle-dot',
};
const BRANDS = ['github', 'linkedin', 'telegram'];

const inner = (svg) =>
  svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/\s*\n\s*/g, '')
    .trim();

const version = JSON.parse(await readFile(new URL('package.json', SRC), 'utf8')).version;
const tags = JSON.parse(await readFile(new URL('tags.json', SRC), 'utf8'));
await mkdir(OUT, { recursive: true });

const names = (await readdir(new URL('icons/', SRC))).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).sort();
const shapes = {};
for (const name of names) {
  const body = inner(await readFile(new URL(`icons/${name}.svg`, SRC), 'utf8'));
  shapes[name] = body;
  await writeFile(
    new URL(`${name}.svg`, OUT),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" ${ATTRS}><symbol id="i" viewBox="0 0 24 24">${body}</symbol><use href="#i"/></svg>\n`,
  );
}
await writeFile(new URL('index.json', OUT), JSON.stringify({ version, icons: names.map((n) => [n, (tags[n] ?? []).slice(0, 8)]) }));
await copyFile(new URL('LICENSE', SRC), new URL('LICENSE.txt', OUT));

// UI sprite: Lucide icons + the three brand logos kept from the old sprite.
const old = await readFile(SPRITE, 'utf8');
const brands = BRANDS.map((id) => old.match(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`))?.[0]).filter(Boolean);
const sprite = [
  '<svg xmlns="http://www.w3.org/2000/svg">',
  `<!-- Lucide v${version} (ISC), see assets/icons/lucide/LICENSE.txt. Brand logos: Bootstrap Icons (MIT). Rebuild with: npm run icons -->`,
  ...Object.entries(UI).map(([id, name]) => `<symbol id="${id}" viewBox="0 0 24 24" ${ATTRS}>${shapes[name]}</symbol>`),
  ...brands,
  '</svg>',
  '',
].join('\n');
await writeFile(SPRITE, sprite);
console.log(`Copied ${names.length} Lucide icons (v${version}); sprite has ${Object.keys(UI).length + brands.length} icons.`);
