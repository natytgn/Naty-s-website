// Keeps unpublished content out of the deployed site, so drafts are not just hidden
// but not uploaded at all. Uses only Node's built-in modules: no npm install.
//
// Removes:
//   - artifacts with "draft": true   (site/content/artifacts/<id>.json)
//   - posts not listed in Published posts (site/content/posts/<id>.md not in posts.json)
//
// On Netlify (netlify.toml: command = "node scripts/publish-filter.mjs") it deletes
// those files from Netlify's own fresh copy before publishing. Your repo is untouched.
// On your computer it never deletes anything: it copies site/ to publish/ without the
// drafts, for uploading to shared hosting.  Run: npm run publish-folder
import { readdir, readFile, rm, cp, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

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

const published = new Set(JSON.parse(await readFile(join(target, 'content', 'posts.json'), 'utf8').catch(() => '{}')).posts ?? []);
const postDir = join(target, 'content', 'posts');
for (const name of await readdir(postDir).catch(() => [])) {
  if (name.endsWith('.md') && !published.has(name.slice(0, -3))) {
    await rm(join(postDir, name));
    removed.push(`content/posts/${name}`);
  }
}

console.log(`${onNetlify ? 'Netlify' : 'publish/'}: left out ${removed.length} draft file(s)${removed.length ? ':\n  ' + removed.join('\n  ') : ''}`);
