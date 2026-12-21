// Quick content check before you push. Run: npm run check
// Finds broken JSON, bad project IDs, missing posts, client names that
// would be hidden, and counts the [TODO] placeholders left on the site.
import { readFile, readdir, access } from 'node:fs/promises';

const SITE = new URL('../site/', import.meta.url);
const read = (p) => readFile(new URL(p, SITE), 'utf8');
const exists = (p) => access(new URL(p, SITE)).then(() => true, () => false);
let errors = 0;
const err = (m) => { errors++; console.log(`✗ ${m}`); };
const warn = (m) => console.log(`! ${m}`);
const ok = (m) => console.log(`✓ ${m}`);

async function json(p) {
  try { return JSON.parse(await read(p)); } catch (e) { err(`${p} is not valid JSON: ${e.message}`); return null; }
}

const site = await json('content/site.json');
const cv = await json('content/cv.json');
const projects = (await json('content/projects.json'))?.projects ?? [];
const published = (await json('content/posts.json'))?.posts ?? [];
if (site && cv) ok('site.json and cv.json parse');

const ids = new Set();
for (const p of projects) {
  if (!/^[a-z0-9-]+$/.test(p.id ?? '')) err(`project "${p.title}" has an invalid id "${p.id}"`);
  if (ids.has(p.id)) err(`two projects share the id "${p.id}"`);
  ids.add(p.id);
  if (p.clientName && !p.clientPermission) warn(`project "${p.id}": client name is set but hidden (permission not ticked)`);
  for (const key of ['cover']) if (p[key] && !(await exists(p[key].replace(/^\//, '')))) err(`project "${p.id}": ${key} file not found: ${p[key]}`);
}
ok(`${projects.length} projects, ${projects.filter((p) => p.featured).length} featured`);

const files = (await readdir(new URL('content/posts/', SITE))).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
for (const id of published) if (!files.includes(id)) err(`posts.json lists "${id}" but content/posts/${id}.md does not exist`);
const drafts = files.filter((f) => !published.includes(f));
ok(`${published.length} published posts${drafts.length ? `, ${drafts.length} draft(s): ${drafts.join(', ')}` : ''}`);

const pdf = site?.cvPdf?.replace(/^\//, '') || 'cv.pdf';
if (!(await exists(pdf))) err(`CV PDF not found: ${pdf}`);

let todos = 0;
const all = [JSON.stringify(site), JSON.stringify(cv), JSON.stringify(projects), ...(await Promise.all(published.map((id) => read(`content/posts/${id}.md`).catch(() => ''))))];
for (const text of all) todos += (text.match(/\[TODO/g) ?? []).length;
todos ? warn(`${todos} [TODO] placeholders still in published content`) : ok('no [TODO] placeholders left');

if (errors) { console.log(`\n${errors} problem(s) to fix before pushing.`); process.exit(1); }
console.log('\nLooks good.');
