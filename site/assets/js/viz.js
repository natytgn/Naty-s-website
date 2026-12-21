// Artifact templates: the drawing code for charts and interactive figures.
// The content lives in content/artifacts/<id>.json (edited in the CMS under
// "Artifacts"); artifact-templates.js turns a file into the spec drawn here.
//
// Put one in a blog post or project text on a line of its own:  {{artifact:my-id}}
// (the CMS editor has an Insert → Artifact button that writes this for you).
//
// Templates: bar, line, table, timeline, beforeafter, architecture, scatter, custom.

import { loadJSON, esc, t, safeUrl } from './site.js';
import { toSpec } from './artifact-templates.js';

const KIND = {
  bar: 'Chart',
  line: 'Chart',
  table: 'Comparison',
  timeline: 'Timeline',
  beforeafter: 'Before and after',
  architecture: 'Architecture',
  scatter: 'Benchmark',
  custom: 'Interactive',
};

/**
 * Artifact ID from any way of referring to one: "my-id", "artifact:my-id", and the
 * older "my-id.json" or "/content/viz/my-id.json" (so existing pages keep working).
 */
export function artifactId(ref) {
  const r = String(ref ?? '').trim().replace(/^artifact:/, '').replace(/^\/+/, '').replace(/^content\/(viz|artifacts)\//, '').replace(/\.json$/, '');
  return /^[a-z0-9-]+$/.test(r) ? r : '';
}
export const artifactPath = (id) => `content/artifacts/${id}.json`;

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const fmt = (v, unit = '') => `${Number(v).toLocaleString('en-GB', { maximumFractionDigits: 2 })}${unit ? `${unit.startsWith('%') ? '' : ' '}${unit}` : ''}`;

function niceMax(max) {
  if (max <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(max));
  for (const step of [1, 2, 2.5, 5, 10]) if (step * pow >= max) return step * pow;
  return 10 * pow;
}

function dataTable(head, rows) {
  return `
    <details class="viz-data mt-4">
      <summary>Show the data as text</summary>
      <div class="overflow-x-auto mt-3">
        <table class="viz-table">
          <thead><tr>${head.map((h) => `<th scope="col">${t(h)}</th>`).join('')}</tr></thead>
          <tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${t(c)}</th>` : `<td>${t(c)}</td>`)).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    </details>`;
}

// ---------- Bar: horizontal, readable on phones ----------
function bar(spec) {
  const items = (spec.data ?? []).map((d) => ({ label: d.label, value: num(d.value), highlight: !!d.highlight }));
  const max = niceMax(Math.max(...items.map((d) => d.value), 0));
  const body = `
    <ul class="viz-bars" role="list">
      ${items
        .map(
          (d) => `
        <li class="viz-bar-row">
          <span class="viz-bar-label">${t(d.label)}</span>
          <span class="viz-bar-track" aria-hidden="true"><span class="viz-bar-fill ${d.highlight ? 'is-highlight' : ''}" data-w="${(d.value / max) * 100}"></span></span>
          <span class="viz-bar-value">${esc(fmt(d.value, spec.unit))}</span>
        </li>`,
        )
        .join('')}
    </ul>`;
  return { body, alt: dataTable([spec.labelHeading ?? 'Item', spec.valueHeading ?? `Value${spec.unit ? ` (${spec.unit})` : ''}`], items.map((d) => [d.label, fmt(d.value)])) };
}

// ---------- Line: SVG, scales to the container ----------
function line(spec) {
  const series = (spec.series ?? []).map((s, i) => ({ name: s.name, cls: `ser-${(i % 6) + 1}`, points: (s.points ?? []).map((p) => ({ x: String(p.x), y: num(p.y) })) }));
  const xs = [...new Set(series.flatMap((s) => s.points.map((p) => p.x)))];
  const max = niceMax(Math.max(...series.flatMap((s) => s.points.map((p) => p.y)), 0));
  const W = 640, H = 320, L = 48, R = 24, T = 16, B = 40;
  const x = (v) => L + (xs.length < 2 ? 0 : (xs.indexOf(v) / (xs.length - 1)) * (W - L - R));
  const y = (v) => T + (1 - v / max) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const everyX = Math.ceil(xs.length / 6);
  const label = `${spec.title ?? 'Line chart'}. ${spec.subtitle ?? ''}`.trim();
  const svg = `
    <svg viewBox="0 0 ${W} ${H}" class="viz-svg" role="img" aria-label="${esc(label)} Full data in the table below.">
      ${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="viz-grid"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="viz-axis">${esc(fmt(v))}</text>`).join('')}
      ${xs.map((v, i) => (i % everyX === 0 || i === xs.length - 1 ? `<text x="${x(v)}" y="${H - 14}" text-anchor="middle" class="viz-axis">${esc(v)}</text>` : '')).join('')}
      ${series
        .map(
          (s) => `
        <polyline fill="none" class="${s.cls} ser-line" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${s.points.map((p) => `${x(p.x)},${y(p.y)}`).join(' ')}"/>
        ${s.points.map((p) => `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="4.5" class="${s.cls} ser-dot" stroke-width="2.5"><title>${esc(s.name)}, ${esc(p.x)}: ${esc(fmt(p.y, spec.unit))}</title></circle>`).join('')}`,
        )
        .join('')}
    </svg>`;
  const legend = `<ul class="viz-legend" role="list">${series.map((s) => `<li><span class="viz-swatch ${s.cls} ser-bg"></span>${t(s.name)}</li>`).join('')}</ul>`;
  const rows = xs.map((xv) => [xv, ...series.map((s) => { const p = s.points.find((q) => q.x === xv); return p ? fmt(p.y) : '–'; })]);
  return { body: legend + svg + (spec.yLabel ? `<p class="viz-axis-note">${t(spec.yLabel)}${spec.unit ? ` (${esc(spec.unit)})` : ''}</p>` : ''), alt: dataTable([spec.xLabel ?? 'X', ...series.map((s) => s.name)], rows) };
}

// ---------- Comparison table ----------
function table(spec) {
  const cols = spec.columns ?? [];
  const hi = cols.indexOf(spec.highlight);
  const cell = (v) => (v === true ? '<span class="viz-yes">Yes</span>' : v === false ? '<span class="viz-no">No</span>' : t(v));
  const body = `
    <div class="overflow-x-auto" tabindex="0" role="region" aria-label="${esc(spec.title ?? 'Comparison')}">
      <table class="viz-table viz-compare">
        <thead><tr><th scope="col"><span class="sr-only">Criterion</span></th>${cols.map((c, i) => `<th scope="col" class="${i === hi ? 'is-highlight' : ''}">${t(c)}</th>`).join('')}</tr></thead>
        <tbody>${(spec.rows ?? []).map((r) => `<tr><th scope="row">${t(r.label)}</th>${(r.values ?? []).map((v, i) => `<td class="${i === hi ? 'is-highlight' : ''}">${cell(v)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>`;
  return { body, alt: '' }; // a real table is already its own text alternative
}

// ---------- Timeline ----------
function timeline(spec) {
  const body = `
    <ol class="viz-timeline">
      ${(spec.events ?? [])
        .map(
          (e) => `
        <li>
          <p class="viz-tl-date">${t(e.date)}</p>
          <p class="viz-tl-title">${t(e.title)}</p>
          ${e.text ? `<p class="viz-tl-text">${t(e.text)}</p>` : ''}
        </li>`,
        )
        .join('')}
    </ol>`;
  return { body, alt: '' }; // the list is already text
}

// ---------- Before / after slider ----------
let uid = 0;
function beforeafter(spec) {
  const id = `ba-${++uid}`;
  const b = spec.before ?? {}, a = spec.after ?? {};
  const body = `
    <div class="viz-ba" data-ba>
      <img src="${esc(safeUrl(a.src))}" alt="${esc(a.alt)}" class="viz-ba-img" loading="lazy" decoding="async">
      <div class="viz-ba-before" data-ba-before>
        <img src="${esc(safeUrl(b.src))}" alt="${esc(b.alt)}" class="viz-ba-img" loading="lazy" decoding="async">
      </div>
      <span class="viz-ba-handle" data-ba-handle aria-hidden="true"></span>
      <span class="viz-ba-tag viz-ba-tag-l">${t(b.label ?? 'Before')}</span>
      <span class="viz-ba-tag viz-ba-tag-r">${t(a.label ?? 'After')}</span>
    </div>
    <label for="${id}" class="viz-ba-label">Drag or use the arrow keys to compare</label>
    <input id="${id}" type="range" min="0" max="100" value="50" class="viz-ba-range" data-ba-range aria-valuetext="50% before">`;
  const alt = `
    <details class="viz-data mt-4"><summary>Describe both images</summary>
      <dl class="mt-3 grid gap-2"><div><dt class="font-extrabold">${t(b.label ?? 'Before')}</dt><dd>${t(b.alt)}</dd></div><div><dt class="font-extrabold">${t(a.label ?? 'After')}</dt><dd>${t(a.alt)}</dd></div></dl>
    </details>`;
  return { body, alt, init: initBeforeAfter };
}
function initBeforeAfter(fig) {
  const range = fig.querySelector('[data-ba-range]');
  const box = fig.querySelector('[data-ba]');
  const set = (v) => {
    box.style.setProperty('--pos', `${v}%`);
    range.setAttribute('aria-valuetext', `${v}% before`);
  };
  range.addEventListener('input', () => set(range.value));
  set(range.value);
}

// ---------- Clickable architecture diagram ----------
function architecture(spec) {
  const nodes = (spec.nodes ?? []).filter((n) => /^[a-z0-9-]+$/i.test(n.id ?? ''));
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const edges = (spec.edges ?? []).filter((e) => byId[e.from] && byId[e.to]);
  const W = spec.width ?? 800, H = spec.height ?? 440, NW = 150, NH = 58;
  const KINDS = ['user', 'edge', 'app', 'data', 'security', 'external'];
  // Clip an edge to the node rectangles so arrows touch the border.
  const clip = (from, to) => {
    const dx = to.x - from.x, dy = to.y - from.y;
    const s = Math.min(Math.abs((NW / 2 + 4) / (dx || 1e-6)), Math.abs((NH / 2 + 4) / (dy || 1e-6)));
    return [from.x + dx * s, from.y + dy * s];
  };
  const svg = `
    <svg viewBox="0 0 ${W} ${H}" class="viz-svg viz-arch" role="group" aria-label="${esc(spec.title ?? 'Architecture diagram')}. Select a component for details.">
      <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="viz-arrow"/></marker></defs>
      ${edges
        .map((e) => {
          const a = byId[e.from], b = byId[e.to];
          const [x1, y1] = clip(a, b), [x2, y2] = clip(b, a);
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="viz-edge" marker-end="url(#arrow)"${e.both ? ' marker-start="url(#arrow)"' : ''}/>${
            e.label
              ? Math.abs(x2 - x1) < 2
                ? `<text x="${x1 + 8}" y="${(y1 + y2) / 2 + 4}" text-anchor="start" class="viz-edge-label">${esc(e.label)}</text>`
                : `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 8}" text-anchor="middle" class="viz-edge-label">${esc(e.label)}</text>`
              : ''
          }`;
        })
        .join('')}
      ${nodes
        .map(
          (n) => `
        <g class="viz-node" data-kind="${KINDS.includes(n.kind) ? n.kind : 'user'}" data-node="${esc(n.id)}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(n.label)}">
          <rect x="${n.x - NW / 2 + 4}" y="${n.y - NH / 2 + 4}" width="${NW}" height="${NH}" rx="10" class="viz-node-shadow"/>
          <rect x="${n.x - NW / 2}" y="${n.y - NH / 2}" width="${NW}" height="${NH}" rx="10" stroke-width="2.5" class="viz-node-box node-${KINDS.includes(n.kind) ? n.kind : 'user'}"/>
          <text x="${n.x}" y="${n.y + 5}" text-anchor="middle" class="viz-node-text">${esc(n.label)}</text>
        </g>`,
        )
        .join('')}
    </svg>`;
  const list = `
    <ul class="viz-arch-list" role="list" aria-label="Components">
      ${nodes.map((n) => `<li><button type="button" class="chip" data-node="${esc(n.id)}" aria-pressed="false">${t(n.label)}</button></li>`).join('')}
    </ul>`;
  const body = `${svg}${list}<div class="viz-arch-panel" data-panel aria-live="polite"><p class="text-muted">Select a component to see what it does and how it connects.</p></div>`;
  const rows = edges.map((e) => [byId[e.from].label, e.label ?? '', byId[e.to].label]);
  const alt = `
    <details class="viz-data mt-4"><summary>Describe the diagram as text</summary>
      <ul class="mt-3 list-disc pl-5 space-y-1">${nodes.map((n) => `<li><strong>${t(n.label)}</strong>: ${t(n.detail ?? '')}</li>`).join('')}</ul>
      ${rows.length ? `<p class="mt-3 font-extrabold">Connections</p><ul class="list-disc pl-5 space-y-1">${rows.map(([a, l, b]) => `<li>${t(a)} → ${t(b)}${l ? ` (${t(l)})` : ''}</li>`).join('')}</ul>` : ''}
    </details>`;
  return {
    body,
    alt,
    init: (fig) => {
      const panel = fig.querySelector('[data-panel]');
      const select = (id) => {
        const n = byId[id];
        if (!n) return;
        for (const el of fig.querySelectorAll('[data-node]')) el.setAttribute('aria-pressed', String(el.dataset.node === id));
        const out = edges.filter((e) => e.from === id).map((e) => `${t(byId[e.to].label)}${e.label ? ` (${t(e.label)})` : ''}`);
        const inc = edges.filter((e) => e.to === id).map((e) => `${t(byId[e.from].label)}${e.label ? ` (${t(e.label)})` : ''}`);
        panel.innerHTML = `
          <p class="font-extrabold text-lg">${t(n.label)}</p>
          <p class="mt-1">${t(n.detail ?? '')}</p>
          ${inc.length ? `<p class="mt-2 text-sm"><span class="font-extrabold">Receives from:</span> ${inc.join(', ')}</p>` : ''}
          ${out.length ? `<p class="mt-1 text-sm"><span class="font-extrabold">Sends to:</span> ${out.join(', ')}</p>` : ''}`;
      };
      fig.addEventListener('click', (e) => {
        const el = e.target.closest('[data-node]');
        if (el) select(el.dataset.node);
      });
      fig.addEventListener('keydown', (e) => {
        const el = e.target.closest('g[data-node]');
        if (el && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          select(el.dataset.node);
        }
      });
    },
  };
}

const RENDER = { bar, line, table, timeline, beforeafter, architecture };

/** Render one spec object into a <figure>. */
export function renderSpec(spec, src = '') {
  const fn = RENDER[spec?.type];
  if (!fn) return `<figure class="viz card p-5"><p>Unknown visual type.</p></figure>`;
  const out = fn(spec);
  const source = [spec.source ? `Source: ${t(spec.source)}` : '', spec.note ? t(spec.note) : ''].filter(Boolean).join(' · ');
  return `
    <figure class="viz card" data-viz-type="${esc(spec.type)}">
      <div class="flex flex-wrap items-center gap-2">
        <span class="eyebrow">${esc(spec.kind ?? KIND[spec.type])}</span>
        ${spec.sample ? '<span class="pill viz-sample">Sample data</span>' : ''}
      </div>
      <p class="viz-title">${t(spec.title)}</p>
      ${spec.subtitle ? `<p class="viz-subtitle">${t(spec.subtitle)}</p>` : ''}
      <div class="viz-body">${out.body}</div>
      ${source || src ? `<figcaption class="viz-caption">${source}${src ? `${source ? ' · ' : ''}<a class="link" href="${esc(src)}" download>Download data (JSON)</a>` : ''}</figcaption>` : ''}
      ${out.alt}
    </figure>`;
}

const FRAME_URL = new URL('../../artifact-frame.html', import.meta.url).href;

// Custom HTML/CSS/JS runs in a sandboxed frame: no access to this page, its storage
// or cookies, and no network (see artifact-frame.html for its own security policy).
function custom(spec) {
  const h = Math.max(120, Math.min(1600, Number(spec.height) || 360));
  return {
    body: `<iframe class="viz-frame" src="${FRAME_URL}" sandbox="allow-scripts" title="${esc(spec.title ?? 'Interactive figure')}" loading="lazy" data-h="${h}"></iframe>`,
    alt: spec.textAlternative ? `<details class="viz-data mt-4"><summary>Describe this figure in words</summary><p>${t(spec.textAlternative)}</p></details>` : '',
    init(fig) {
      const frame = fig.querySelector('.viz-frame');
      frame.style.height = `${h}px`;
      // The theme's colours go along as CSS variables (--ink, --bg, --card, --muted, --accent),
      // so custom code can follow light and dark mode.
      const colours = () => {
        const cs = getComputedStyle(document.documentElement);
        const v = (k) => cs.getPropertyValue(`--color-${k}`).trim();
        return { ink: v('ink'), bg: v('bg'), card: v('card'), muted: v('muted'), accent: v('yellow'), line: v('line') };
      };
      const send = () => frame.contentWindow?.postMessage({ type: 'artifact', html: spec.html, css: spec.css, js: spec.js, colours: colours() }, '*');
      frame.addEventListener('load', send);
      document.addEventListener('themechange', () => frame.contentWindow?.postMessage({ type: 'artifact-colours', colours: colours() }, '*'));
      addEventListener('message', (e) => {
        if (e.source !== frame.contentWindow || e.data?.type !== 'artifact-height') return;
        const v = Number(e.data.height);
        if (Number.isFinite(v)) frame.style.height = `${Math.max(120, Math.min(2400, v))}px`;
      });
    },
  };
}
RENDER.custom = custom;

export function hydrate(fig, spec) {
  for (const el of fig.querySelectorAll('[data-w]')) el.style.width = `${Math.max(0, Math.min(100, Number(el.dataset.w)))}%`;
  RENDER[spec.type]?.(spec).init?.(fig);
}

/** Draws one artifact (already loaded) into `slot`. Used by the site and the CMS preview. */
export async function renderArtifact(slot, artifact, { src = '' } = {}) {
  const spec = toSpec(artifact);
  if (spec.type === 'scatter') {
    // The scatter template is bigger, so it only loads when a page uses it.
    const mod = await import('./viz-scatter.js');
    RENDER.scatter = mod.scatter;
    await mod.prepareScatter(spec, src);
  }
  slot.innerHTML = renderSpec(spec, src);
  hydrate(slot.querySelector('figure'), spec);
}

/** Replace every [data-viz] / [data-artifact] placeholder inside `root` with its figure. */
export async function mountVisuals(root = document) {
  const slots = [...root.querySelectorAll('[data-viz], [data-artifact]')];
  await Promise.all(
    slots.map(async (slot) => {
      const id = artifactId(slot.dataset.artifact ?? slot.dataset.viz);
      if (!id) {
        slot.innerHTML = `<p class="todo">[TODO] Not an artifact ID: ${esc(slot.dataset.artifact ?? slot.dataset.viz)}</p>`;
        return;
      }
      try {
        const artifact = await loadJSON(artifactPath(id));
        if (artifact.draft) {
          slot.remove(); // drafts stay off the live site
          return;
        }
        await renderArtifact(slot, artifact, { src: artifactPath(id) });
      } catch (err) {
        console.error(err);
        // On the live site a missing file is usually a draft that wasn't published
        // (scripts/publish-filter.mjs leaves drafts out), so show nothing there.
        // Locally, show a note so typos are easy to spot (npm run check lists them too).
        const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
        if (/\(404\)/.test(String(err?.message)) && !local) slot.remove();
        else slot.innerHTML = `<p class="todo">[TODO] Artifact "${esc(id)}" could not be loaded</p>`;
      }
    }),
  );
}
