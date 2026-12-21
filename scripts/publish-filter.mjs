// Keeps unpublished content out of the deployed site, so drafts are not just hidden
// but not uploaded at all. Uses only Node's built-in modules: no npm install.
//
// Removes:
//   - artifacts with "draft": true   (site/content/artifacts/<id>.json)
//   - posts not listed in Published posts (site/content/posts/<id>.md not in posts.json)
//   - publications not listed in Published publications (site/content/publications/<id>.md
//     not in publications.json)
// And writes the website details from the CMS (tab titles, descriptions, favicon,
// link-preview tags; content/site.json "meta") into each page's <head>, so link
// previews, which don't run JavaScript, see them.
//
// On Netlify (netlify.toml: command = "node scripts/publish-filter.mjs") it deletes
// those files from Netlify's own fresh copy before publishing. Your repo is untouched.
// On your computer it never deletes anything: it copies site/ to publish/ without the
// drafts, for uploading to shared hosting.  Run: npm run publish-folder
import { readdir, readFile, writeFile, rm, cp, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const onNetlify = process.env.NETLIFY === 'true';
const target = onNetlify ? join(repo, 'site') : join(repo, 'publish');

if (!onNetlify) {
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  await cp(join(repo, 'site'), target, { recursive: true, filter: (src) => !/[\\/]admin[\\/](test\.html|test-config\.yml)$/.test(src) });
}

const removed = [];
const artDir = join(target, 'content', 'artifacts');
for (const name of await readdir(artDir).catch(() => [])) {
  if (!name.endsWith('.json')) continue;
  const file = join(artDir, name);
  let data;
  try {
    data = JSON.parse(await readFile(file, 'utf8'));
  } catch {
    continue;
  }
  if (data.draft === true) {
    await rm(file);
    removed.push(`content/artifacts/${name}`);
  }
}

// Markdown entries that aren't on their "published" list are drafts.
for (const [index, key, dir] of [['posts.json', 'posts', 'posts'], ['publications.json', 'publications', 'publications']]) {
  const listed = JSON.parse(await readFile(join(target, 'content', index), 'utf8').catch(() => '{}'))[key];
  const published = new Set(Array.isArray(listed) ? listed : []);
  const folder = join(target, 'content', dir);
  for (const name of await readdir(folder).catch(() => [])) {
    if (name.endsWith('.md') && !published.has(name.slice(0, -3))) {
      await rm(join(folder, name));
      removed.push(`content/${dir}/${name}`);
    }
  }
}

// Website details → each page's <head>
const { metaFor, shareTags, escapeAttr } = await import(pathToFileURL(join(target, 'assets', 'js', 'meta.js')).href);
const site = JSON.parse(await readFile(join(target, 'content', 'site.json'), 'utf8').catch(() => '{}'));
let headed = 0;
for (const name of await readdir(target)) {
  if (!name.endsWith('.html') || name === 'artifact-frame.html') continue;
  const file = join(target, name);
  let html = await readFile(file, 'utf8');
  const page = html.match(/<body[^>]*data-page="([a-z0-9-]+)"/)?.[1];
  if (!page) continue;
  const m = metaFor(site, page, name === 'index.html' ? '/' : `/${name}`);
  if (m.title) html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(m.title)}</title>`);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? m.siteName;
  if (page === 'home' || m.title) html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${escapeAttr(m.description)}$2`);
  if (m.favicon) {
    const type = m.faviconType ? ` type="${m.faviconType}"` : '';
    html = html.replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="${escapeAttr(m.favicon.replace(/^\//, ''))}"${type}>`);
  }
  const tags = page === '404' || page === 'offline' ? '' : shareTags(m, title.replace(/&amp;/g, '&'));
  html = html.replace(/\n  <!-- meta:start -->[\s\S]*?<!-- meta:end -->/, '');
  if (tags) html = html.replace('</head>', `  <!-- meta:start -->\n  ${tags}\n  <!-- meta:end -->\n</head>`);
  await writeFile(file, html);
  headed++;
}

console.log(`${onNetlify ? 'Netlify' : 'publish/'}: left out ${removed.length} draft file(s)${removed.length ? ':\n  ' + removed.join('\n  ') : ''}; website details written into ${headed} pages`);
