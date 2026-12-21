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

// Artifacts: every file in content/artifacts/ is checked with the same rules as the CMS.
const { checkArtifact } = await import(new URL('assets/js/artifact-templates.js', SITE));
const artifactFiles = (await readdir(new URL('content/artifacts/', SITE))).filter((f) => f.endsWith('.json'));
const artifacts = new Map();
for (const f of artifactFiles) {
  const a = await json(`content/artifacts/${f}`);
  if (!a) continue;
  if (`${a.id}.json` !== f) err(`content/artifacts/${f}: the ID "${a.id}" should match the file name`);
  if (artifacts.has(a.id)) err(`two artifacts share the ID "${a.id}"`);
  artifacts.set(a.id, a);
  for (const e of checkArtifact(a)) err(`artifact "${a.id}": ${e}`);
  for (const key of ['beforeImage', 'afterImage']) {
    const src = a.template?.[key];
    if (src && !(await exists(src.replace(/^\//, '')))) err(`artifact "${a.id}": picture not found: ${src}`);
  }
}
const ref = (r) => String(r ?? '').trim().replace(/^artifact:/, '').replace(/^\/+/, '').replace(/^content\/(viz|artifacts)\//, '').replace(/\.json$/, '');
async function checkViz(r, where) {
  const id = ref(r);
  const a = artifacts.get(id);
  if (!a) return err(`${where}: no artifact with the ID "${id}"`);
  if (a.draft) warn(`${where}: artifact "${id}" is a draft, so it is hidden on the site`);
}
ok(`${artifacts.size} artifacts (${[...artifacts.values()].filter((a) => a.draft).length} draft, ${[...artifacts.values()].filter((a) => a.sample).length} sample)`);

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

const tl = (await json('content/timeline.json'))?.items ?? [];
for (const [i, it] of tl.entries()) {
  if (!['work', 'project', 'certification', 'education'].includes(it.type)) err(`timeline item ${i + 1} ("${it.title}"): unknown type "${it.type}"`);
  if (!it.title) err(`timeline item ${i + 1}: missing title`);
}
ok(`${tl.length} timeline items (${tl.filter((x) => x.planned).length} planned)`);

// Publications: one Markdown file each, listed in publications.json when published.
const pubList = (await json('content/publications.json'))?.publications;
if (pubList && !Array.isArray(pubList)) err('publications.json: "publications" should be a list of file names');
const pubIds = Array.isArray(pubList) ? pubList : [];
const pubFiles = (await readdir(new URL('content/publications/', SITE)).catch(() => [])).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
const front = (src) => Object.fromEntries([...(src.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '').matchAll(/^([A-Za-z0-9_]+):[ \t]*(.*)$/gm)].map(([, k, v]) => [k, v.trim().replace(/^(["'])(.*)\1$/, '$2')]));
const pubSrc = {};
for (const id of pubIds) {
  if (!pubFiles.includes(id)) { err(`publications.json lists "${id}" but content/publications/${id}.md does not exist`); continue; }
  const src = (pubSrc[id] = await read(`content/publications/${id}.md`));
  const p = front(src);
  if (!p.title) err(`publication "${id}": missing title`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date ?? '')) warn(`publication "${id}": date should look like 2026-05-31`);
  if (p.pdf && !/^https:/.test(p.pdf) && !(await exists(p.pdf.replace(/^\//, '')))) err(`publication "${id}": PDF not found: ${p.pdf}`);
  if (p.code && !/^https:\/\//.test(p.code)) err(`publication "${id}": code link must start with https://`);
  for (const m of src.matchAll(/^[ \t]*\{\{\s*artifact:([a-z0-9-]+)\s*\}\}[ \t]*$/gm)) await checkViz(m[1], `publication "${id}"`);
}
const pubDrafts = pubFiles.filter((f) => !pubIds.includes(f));
ok(`${pubIds.length} published publications (${Object.values(pubSrc).filter((s) => front(s).sample === 'true').length} marked sample)${pubDrafts.length ? `, ${pubDrafts.length} draft(s): ${pubDrafts.join(', ')}` : ''}`);
for (const [k, a] of [['heroPhoto', 'heroPhotoAlt']]) if (site?.[k] && !site?.[a]) warn('homepage photo has no description (alt text)');
if (site?.about?.photo && !site?.about?.photoAlt) warn('About photo has no description (alt text)');
for (const id of published) {
  const src = await read(`content/posts/${id}.md`).catch(() => '');
  for (const m of src.matchAll(/```viz\s*\n([^\n]+)\n```/g)) await checkViz(m[1].trim(), `post "${id}"`);
  for (const m of src.matchAll(/^[ \t]*\{\{\s*artifact:([a-z0-9-]+)\s*\}\}[ \t]*$/gm)) await checkViz(m[1], `post "${id}"`);
}

// CV: selected work items that link to a project must point at a real one.
for (const w of cv?.work ?? []) if (w.project && !ids.has(w.project)) err(`CV work "${w.title}": project "${w.project}" not found`);
if (cv && !Array.isArray(cv.work)) warn('cv.json has no "work" list (Selected work is hidden)');

// Website details
const meta = site?.meta ?? {};
for (const key of ['favicon', 'shareImage']) if (meta[key] && !/^https:/.test(meta[key]) && !(await exists(meta[key].replace(/^\//, '')))) err(`website details: ${key} file not found: ${meta[key]}`);
if (meta.siteUrl && !/^https:\/\//.test(meta.siteUrl)) err('website details: the website address must start with https://');
if (meta.shareImage && !meta.siteUrl) warn('website details: the link preview picture needs the website address to show up');
if (meta.noindex) warn('website details: the site is hidden from search engines');

const pdf = site?.cvPdf?.replace(/^\//, '') || 'cv.pdf';
if (!(await exists(pdf))) err(`CV PDF not found: ${pdf}`);

let todos = 0;
const all = [JSON.stringify(site), JSON.stringify(cv), JSON.stringify(projects), ...(await Promise.all(published.map((id) => read(`content/posts/${id}.md`).catch(() => '')))), ...Object.values(pubSrc)];
for (const text of all) todos += (text.match(/\[TODO/g) ?? []).length;
todos ? warn(`${todos} [TODO] placeholders still in published content`) : ok('no [TODO] placeholders left');

if (errors) { console.log(`\n${errors} problem(s) to fix before pushing.`); process.exit(1); }
console.log('\nLooks good.');
