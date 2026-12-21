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

async function checkViz(ref, where) {
  const r = String(ref).replace(/^\//, '');
  const path = /^[a-z0-9-]+\.json$/.test(r) ? `content/viz/${r}` : r;
  if (!(await exists(path))) return err(`${where}: visual not found: ${ref}`);
  const spec = await json(path);
  if (spec?.type === 'scatter' && typeof spec.data === 'string' && !(await exists(path.replace(/[^/]*$/, '') + spec.data))) err(`${path}: data file not found: ${spec.data}`);
  if (spec && !['bar', 'line', 'table', 'timeline', 'beforeafter', 'architecture', 'scatter'].includes(spec.type)) err(`${path}: unknown type "${spec.type}"`);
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
  if (p.cover && !p.coverAlt) warn(`project "${p.id}": cover picture has no description (alt text)`);
  if (p.liveUrl && !/^https:\/\//.test(p.liveUrl)) err(`project "${p.id}": live site link must start with https://`);
  if (p.liveUrl && !p.liveApproved) warn(`project "${p.id}": live site link is hidden until "client approved" is ticked`);
  for (const v of p.visuals ?? []) await checkViz(v, `project "${p.id}"`);
}
ok(`${projects.length} projects, ${projects.filter((p) => p.featured).length} featured`);

const files = (await readdir(new URL('content/posts/', SITE))).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
for (const id of published) if (!files.includes(id)) err(`posts.json lists "${id}" but content/posts/${id}.md does not exist`);
const drafts = files.filter((f) => !published.includes(f));
ok(`${published.length} published posts${drafts.length ? `, ${drafts.length} draft(s): ${drafts.join(', ')}` : ''}`);

const gallery = (await json('content/gallery.json'))?.items ?? [];
const gids = new Set();
for (const g of gallery) {
  if (!/^[a-z0-9-]+$/.test(g.id ?? '')) err(`gallery item "${g.title}" has an invalid id`);
  if (gids.has(g.id)) err(`two gallery items share the id "${g.id}"`);
  gids.add(g.id);
  if (g.image && !g.imageAlt) warn(`gallery item "${g.id}": picture has no description (alt text)`);
  if (g.visual) await checkViz(g.visual, `gallery item "${g.id}"`);
}
ok(`${gallery.length} gallery items (${gallery.filter((g) => g.sample).length} marked sample)`);

const pubs = (await json('content/publications.json'))?.publications ?? [];
const pids = new Set();
for (const p of pubs) {
  if (!/^[a-z0-9-]+$/.test(p.id ?? '')) err(`publication "${p.title}" has an invalid id`);
  if (pids.has(p.id)) err(`two publications share the id "${p.id}"`);
  pids.add(p.id);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date ?? '')) warn(`publication "${p.id}": date should look like 2026-05-31`);
  if (p.pdf && !/^https:/.test(p.pdf) && !(await exists(p.pdf.replace(/^\//, '')))) err(`publication "${p.id}": PDF not found: ${p.pdf}`);
  if (p.code && !/^https:\/\//.test(p.code)) err(`publication "${p.id}": code link must start with https://`);
}
ok(`${pubs.length} publications (${pubs.filter((p) => p.sample).length} marked sample)`);
for (const [k, a] of [['heroPhoto', 'heroPhotoAlt']]) if (site?.[k] && !site?.[a]) warn('homepage photo has no description (alt text)');
if (site?.about?.photo && !site?.about?.photoAlt) warn('About photo has no description (alt text)');
for (const id of published) {
  const src = await read(`content/posts/${id}.md`).catch(() => '');
  for (const m of src.matchAll(/```viz\s*\n([^\n]+)\n```/g)) await checkViz(m[1].trim(), `post "${id}"`);
}

const pdf = site?.cvPdf?.replace(/^\//, '') || 'cv.pdf';
if (!(await exists(pdf))) err(`CV PDF not found: ${pdf}`);

let todos = 0;
const all = [JSON.stringify(site), JSON.stringify(cv), JSON.stringify(projects), ...(await Promise.all(published.map((id) => read(`content/posts/${id}.md`).catch(() => ''))))];
for (const text of all) todos += (text.match(/\[TODO/g) ?? []).length;
todos ? warn(`${todos} [TODO] placeholders still in published content`) : ok('no [TODO] placeholders left');

if (errors) { console.log(`\n${errors} problem(s) to fix before pushing.`); process.exit(1); }
console.log('\nLooks good.');
