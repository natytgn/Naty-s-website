// Scatter chart template: benchmark scores over time or against compute,
// plus a leaderboard view. Loaded only on pages that use a "scatter" visual.
//
// Data lives in a JSON spec (see content/viz/sample-scatter.json). Points can be
// inline ("points": [...]) or in a CSV file next to it ("data": "file.csv") with
// the columns: name, org, category, date, compute, score, low, high.

import { esc, t, icon } from './site.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const SHAPES = ['circle', 'square', 'triangle'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const FIELDS = ['name', 'org', 'category', 'date', 'compute', 'score', 'low', 'high'];
let uid = 0;

// ---------------------------------------------------------------- data

// Small CSV reader: commas, double-quoted fields and "" escapes.
export function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head = [], ...body] = rows.filter((r) => r.some((v) => v.trim() !== ''));
  const keys = head.map((h) => h.trim().toLowerCase());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

const toNum = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));

function cleanPoint(p) {
  const d = /^\d{4}-\d{2}(-\d{2})?$/.test(p.date ?? '') ? p.date : null;
  return {
    name: String(p.name ?? '').slice(0, 80),
    org: String(p.org ?? '').slice(0, 80),
    category: String(p.category ?? ''),
    date: d,
    time: d ? Date.parse(d.length === 7 ? `${d}-01` : d) : null,
    compute: toNum(p.compute) > 0 ? toNum(p.compute) : null,
    score: toNum(p.score),
    low: toNum(p.low),
    high: toNum(p.high),
  };
}

// Loads the CSV (if any) and tidies the points. Call before rendering.
export async function prepareScatter(spec, specPath = '') {
  let raw = Array.isArray(spec.points) ? spec.points : [];
  if (typeof spec.data === 'string' && /^[\w./-]+\.csv$/i.test(spec.data) && !spec.data.includes('..')) {
    const dir = specPath.includes('/') ? specPath.slice(0, specPath.lastIndexOf('/') + 1) : '';
    spec.dataUrl = spec.data.includes('/') ? spec.data.replace(/^\//, '') : dir + spec.data;
    const res = await fetch(spec.dataUrl);
    if (!res.ok) throw new Error(`Could not load ${spec.dataUrl}`);
    raw = parseCSV(await res.text());
  }
  spec.points = raw.map(cleanPoint).filter((p) => p.name && p.score != null);
  spec.categories = (spec.categories ?? []).slice(0, 3);
  // Unknown categories are shown with the last one rather than dropped.
  const known = new Set(spec.categories.map((c) => c.id));
  for (const p of spec.points) if (!known.has(p.category)) p.category = spec.categories.at(-1)?.id ?? '';
  return spec;
}

// ---------------------------------------------------------------- formatting

const monthIdx = (time) => { const d = new Date(time); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
const monthLabel = (i) => `${MONTHS[i % 12]} ${Math.floor(i / 12)}`;
const monthStart = (i) => Date.UTC(Math.floor(i / 12), i % 12, 1);
const fmtDate = (time) => { const d = new Date(time); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');
function fmtSci(v) {
  if (v == null) return '–';
  const e = Math.floor(Math.log10(v));
  const m = v / 10 ** e;
  return `${m.toFixed(1)} × 10${sup(e)}`;
}
const fmtNum = (v) => (v == null ? '–' : Number(v).toLocaleString('en-GB', { maximumFractionDigits: 1 }));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const logit = (p) => Math.log(p / (100 - p));

// ---------------------------------------------------------------- markup

function shapeEl(shape, x, y, size = 5.5) {
  if (shape === 'square') return `<rect x="${x - size + 0.5}" y="${y - size + 0.5}" width="${2 * size - 1}" height="${2 * size - 1}" rx="2"`;
  if (shape === 'triangle') {
    const s = size * 1.25;
    return `<path d="M${x} ${y - s}L${x + s} ${y + s * 0.8}L${x - s} ${y + s * 0.8}Z"`;
  }
  return `<circle cx="${x}" cy="${y}" r="${size}"`;
}
const swatch = (shape, k) =>
  `<svg class="sc-swatch" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${shapeEl(shape, 8, 8, 5)} class="sc-pt cat-${k}"/></svg>`;

export function scatter(spec) {
  spec._uid ??= `sc${++uid}`;
  const id = spec._uid;
  const views = (spec.views?.length ? spec.views : [{ id: 'time', label: 'Score over time', x: 'date' }]).filter((v) =>
    ['date', 'compute'].includes(v.x) || v.id === 'leaderboard',
  );
  spec.views = views;
  const unit = spec.metric?.unit ?? '';
  const rows = [...spec.points].sort((a, b) => b.score - a.score);
  const catLabel = (c) => spec.categories.find((x) => x.id === c)?.label ?? c;

  const body = `
    <div class="sc" id="${id}">
      <div class="sc-tabs" role="tablist" aria-label="Chart views">
        ${views
          .map(
            (v, i) =>
              `<button type="button" role="tab" class="sc-tab" id="${id}-tab-${i}" data-view="${esc(v.id)}" aria-controls="${id}-panel" aria-selected="false" tabindex="-1">${esc(v.label)}</button>`,
          )
          .join('')}
      </div>
      <div class="sc-toolbar">
        <p class="sc-count text-sm text-muted" aria-live="polite"></p>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-sm sc-settings" aria-expanded="true" aria-controls="${id}-settings">${icon('layout-sidebar-reverse')}Settings</button>
          <button type="button" class="btn btn-sm sc-share">${icon('link-45deg')}Share</button>
          <button type="button" class="btn btn-sm sc-png">${icon('download')}PNG</button>
          <button type="button" class="btn btn-sm sc-csv">${icon('download')}CSV</button>
        </div>
      </div>
      <p class="sc-sharebox" hidden><label class="sr-only" for="${id}-url">Link to this view</label><input id="${id}-url" class="fb-input text-sm" readonly></p>
      <div class="sc-layout">
        <div class="sc-main" role="tabpanel" id="${id}-panel" aria-labelledby="${id}-tab-0">
          <div class="sc-legend" role="group" aria-label="Show or hide groups">
            ${spec.categories
              .map(
                (c, k) =>
                  `<button type="button" class="sc-key" data-cat="${esc(c.id)}" aria-pressed="true">${swatch(SHAPES[k], k + 1)}${esc(c.label)}</button>`,
              )
              .join('')}
          </div>
          <div class="sc-plot" tabindex="0" role="group" aria-roledescription="chart" aria-label="${esc(spec.title)}. Use the left and right arrow keys to move between points." aria-describedby="${id}-hint">
            <svg class="sc-svg" xmlns="${SVGNS}" aria-hidden="true" focusable="false"></svg>
            <div class="sc-tip" hidden></div>
          </div>
          <p class="sc-hint text-sm text-muted" id="${id}-hint">Hover or tap a point for details. On a keyboard, focus the chart and use the arrow keys.</p>
        </div>
        <aside class="sc-panel" id="${id}-settings" aria-label="Chart settings">
          <div class="flex items-center justify-between gap-2">
            <p class="font-extrabold">Settings</p>
            <button type="button" class="btn btn-sm sc-close" aria-label="Close settings">${icon('x-lg')}</button>
          </div>
          <label class="sc-field">Find a model
            <input type="search" class="fb-input sc-q" placeholder="e.g. Model A" autocomplete="off">
          </label>
          <fieldset class="sc-field sc-dates">
            <legend>Release dates</legend>
            <div class="sc-range">
              <input type="range" class="sc-from" aria-label="From">
              <input type="range" class="sc-to" aria-label="To">
            </div>
            <p class="text-sm"><output class="sc-dates-out"></output></p>
          </fieldset>
          <fieldset class="sc-field sc-scale">
            <legend>Score scale</legend>
            <label><input type="radio" name="${id}-scale" value="linear"> Linear</label>
            <label><input type="radio" name="${id}-scale" value="logit"> Logit (spreads out scores near 0% and 100%)</label>
          </fieldset>
          <fieldset class="sc-field">
            <legend>Show</legend>
            <label><input type="checkbox" class="sc-opt" data-opt="frontier"> Frontier (best score so far)</label>
            <label><input type="checkbox" class="sc-opt" data-opt="errorBars"> Error bars</label>
            <label><input type="checkbox" class="sc-opt" data-opt="labels"> Point labels</label>
          </fieldset>
          <button type="button" class="btn btn-sm sc-reset">${icon('arrow-counterclockwise')}Reset</button>
        </aside>
      </div>
      <p class="sr-only sc-status" role="status"></p>
      ${spec.dataUrl ? `<p class="text-sm mt-3"><a class="link" href="${esc(spec.dataUrl)}" download>Download all data (CSV)</a></p>` : ''}
    </div>`;

  const alt = `
    <details class="viz-alt">
      <summary>Show the data as text</summary>
      <div class="viz-table-wrap" tabindex="0" role="region" aria-label="Data table">
        <table class="viz-table">
          <caption class="sr-only">${t(spec.title)}</caption>
          <thead><tr><th scope="col">Model</th><th scope="col">Group</th><th scope="col">Released</th><th scope="col">Compute (FLOP)</th><th scope="col">${esc(spec.metric?.label ?? 'Score')}${unit ? ` (${esc(unit)})` : ''}</th><th scope="col">Interval</th></tr></thead>
          <tbody>${rows
            .map(
              (p) =>
                `<tr><th scope="row">${esc(p.name)}</th><td>${esc(catLabel(p.category))}</td><td>${p.time ? esc(fmtDate(p.time)) : '–'}</td><td>${esc(fmtSci(p.compute))}</td><td>${esc(fmtNum(p.score))}</td><td>${p.low != null && p.high != null ? `${esc(fmtNum(p.low))}–${esc(fmtNum(p.high))}` : '–'}</td></tr>`,
            )
            .join('')}</tbody>
        </table>
      </div>
    </details>`;

  return { body, alt, init: (fig) => initScatter(fig, spec) };
}

// ---------------------------------------------------------------- behaviour

function initScatter(fig, spec) {
  const root = fig.querySelector('.sc');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const svg = $('.sc-svg');
  const plot = $('.sc-plot');
  const tip = $('.sc-tip');
  const status = $('.sc-status');
  const panel = $('.sc-panel');
  const settingsBtn = $('.sc-settings');
  const from = $('.sc-from');
  const to = $('.sc-to');
  const q = $('.sc-q');
  const unit = spec.metric?.unit ?? '';
  const metric = spec.metric?.label ?? 'Score';
  const yMax = spec.metric?.max ?? 100;
  const cats = spec.categories;
  const catIndex = (c) => Math.max(0, cats.findIndex((x) => x.id === c));
  const catLabel = (c) => cats[catIndex(c)]?.label ?? c;
  const stateKey = spec.id && /^[\w-]+$/.test(spec.id) ? spec.id : 'chart';
  fig.id ||= `viz-${stateKey}`;

  const dated = spec.points.filter((p) => p.time != null);
  const mMin = dated.length ? Math.min(...dated.map((p) => monthIdx(p.time))) : 0;
  const mMax = dated.length ? Math.max(...dated.map((p) => monthIdx(p.time))) : 0;
  for (const r of [from, to]) { r.min = mMin; r.max = mMax; r.step = 1; }
  if (mMin === mMax) $('.sc-dates').hidden = true;

  const d = spec.defaults ?? {};
  const initial = () => ({
    view: spec.views.some((v) => v.id === d.view) ? d.view : spec.views[0].id,
    scale: d.scale === 'logit' ? 'logit' : 'linear',
    q: '',
    from: mMin,
    to: mMax,
    off: new Set(),
    frontier: d.frontier !== false,
    errorBars: d.errorBars !== false,
    labels: d.labels !== false,
  });
  let state = initial();
  let active = -1;
  let drawn = [];

  // Shared links keep the view in the address: ?sample-scatter=v:compute;s:logit;...
  function encode() {
    const parts = [`v:${state.view}`, `s:${state.scale}`];
    if (state.q) parts.push(`q:${state.q}`);
    if (state.from !== mMin || state.to !== mMax) parts.push(`d:${state.from}-${state.to}`);
    if (state.off.size) parts.push(`h:${[...state.off].join(',')}`);
    parts.push(`o:${['frontier', 'errorBars', 'labels'].map((k) => (state[k] ? 1 : 0)).join('')}`);
    return parts.join(';');
  }
  function decode(str) {
    for (const part of String(str).split(';')) {
      const i = part.indexOf(':');
      const k = part.slice(0, i);
      const v = part.slice(i + 1);
      if (k === 'v' && spec.views.some((x) => x.id === v)) state.view = v;
      if (k === 's') state.scale = v === 'logit' ? 'logit' : 'linear';
      if (k === 'q') state.q = v.slice(0, 60);
      if (k === 'd') {
        const [a, b] = v.split('-').map(Number);
        if (Number.isFinite(a) && Number.isFinite(b)) { state.from = clamp(Math.min(a, b), mMin, mMax); state.to = clamp(Math.max(a, b), mMin, mMax); }
      }
      if (k === 'h') state.off = new Set(v.split(',').filter((c) => cats.some((x) => x.id === c)));
      if (k === 'o' && /^[01]{3}$/.test(v)) ['frontier', 'errorBars', 'labels'].forEach((key, j) => (state[key] = v[j] === '1'));
    }
  }
  const shared = new URLSearchParams(location.search).get(stateKey);
  if (shared) decode(shared);

  const visible = () => {
    const needle = state.q.trim().toLowerCase();
    const lo = monthStart(state.from);
    const hi = monthStart(state.to + 1);
    return spec.points.filter(
      (p) =>
        !state.off.has(p.category) &&
        (!needle || p.name.toLowerCase().includes(needle) || p.org.toLowerCase().includes(needle)) &&
        (p.time == null || (p.time >= lo && p.time < hi)),
    );
  };

  function syncControls() {
    for (const b of $$('.sc-tab')) {
      const on = b.dataset.view === state.view;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) $('.sc-main').setAttribute('aria-labelledby', b.id);
    }
    for (const b of $$('.sc-key')) b.setAttribute('aria-pressed', String(!state.off.has(b.dataset.cat)));
    for (const r of $$(`input[name="${root.id}-scale"]`)) { r.checked = r.value === state.scale; r.disabled = state.view === 'leaderboard'; }
    for (const c of $$('.sc-opt')) {
      c.checked = state[c.dataset.opt];
      c.disabled = state.view === 'leaderboard' && c.dataset.opt !== 'errorBars';
    }
    q.value = state.q;
    from.value = state.from;
    to.value = state.to;
    $('.sc-dates-out').textContent = `${monthLabel(state.from)} to ${monthLabel(state.to)}`;
  }

  // -------------------------------------------------------------- drawing
  function draw() {
    const W = Math.max(280, Math.round(plot.clientWidth));
    const pts = visible();
    const view = spec.views.find((v) => v.id === state.view) ?? spec.views[0];
    $('.sc-count').textContent = `Showing ${pts.length} of ${spec.points.length} models`;
    tip.hidden = true;
    active = -1;
    if (view.id === 'leaderboard') drawLeaderboard(W, pts);
    else drawScatter(W, pts, view);
  }

  function drawScatter(W, all, view) {
    const byCompute = view.x === 'compute';
    const pts = all.filter((p) => (byCompute ? p.compute != null : p.time != null));
    const small = W < 520;
    const H = Math.round(clamp(W * 0.62, 300, 460));
    const m = { l: small ? 38 : 46, r: small ? 12 : 20, t: 28, b: 44 };
    const iw = W - m.l - m.r;
    const ih = H - m.t - m.b;

    // x scale
    let x0, x1, xs, xticks;
    if (byCompute) {
      const vals = pts.map((p) => Math.log10(p.compute));
      x0 = vals.length ? Math.floor(Math.min(...vals)) : 22;
      x1 = vals.length ? Math.ceil(Math.max(...vals)) : 26;
      if (x1 === x0) x1 += 1;
      xs = (p) => m.l + ((Math.log10(p.compute) - x0) / (x1 - x0)) * iw;
      const step = Math.ceil((x1 - x0) / (small ? 4 : 8));
      xticks = [];
      for (let e = x0; e <= x1; e += step) xticks.push([m.l + ((e - x0) / (x1 - x0)) * iw, `10<tspan dy="-0.5em" font-size="0.75em">${e}</tspan>`]);
    } else {
      x0 = monthStart(state.from);
      x1 = monthStart(state.to + 1);
      xs = (p) => m.l + ((p.time - x0) / (x1 - x0)) * iw;
      const months = state.to - state.from + 1;
      const every = months > 30 ? 12 : months > 12 ? 6 : months > 5 ? 3 : 1;
      const stride = small && every < 12 && months > 12 ? every * 2 : every;
      xticks = [];
      for (let i = Math.ceil(state.from / stride) * stride; i <= state.to + 1; i += stride) {
        const tx = m.l + ((monthStart(i) - x0) / (x1 - x0)) * iw;
        if (tx >= m.l - 1 && tx <= m.l + iw + 1) xticks.push([tx, i % 12 === 0 ? String(i / 12) : MONTHS[i % 12]]);
      }
    }

    // y scale
    const logitOn = state.scale === 'logit' && yMax === 100;
    const yv = (v) => (logitOn ? logit(clamp(v, 1, 99)) : v);
    const y0 = logitOn ? logit(1) : spec.metric?.min ?? 0;
    const y1 = logitOn ? logit(99) : yMax;
    const ys = (v) => m.t + ih - ((yv(v) - y0) / (y1 - y0)) * ih;
    const yticks = logitOn ? [1, 5, 10, 25, 50, 75, 90, 95, 99] : [0, 0.25, 0.5, 0.75, 1].map((f) => (spec.metric?.min ?? 0) + f * (yMax - (spec.metric?.min ?? 0)));

    let s = '';
    // grid + axes
    s += `<g class="sc-grid">${yticks.map((v) => `<line x1="${m.l}" x2="${m.l + iw}" y1="${ys(v)}" y2="${ys(v)}"/>`).join('')}</g>`;
    s += `<g class="sc-axis-text">${yticks.map((v) => `<text x="${m.l - 6}" y="${ys(v) + 4}" text-anchor="end">${fmtNum(v)}</text>`).join('')}</g>`;
    s += `<text class="sc-axis-title" x="${m.l - (small ? 34 : 40)}" y="14">${esc(metric)}${unit ? ` (${esc(unit)})` : ''}</text>`;
    s += `<line class="sc-baseline" x1="${m.l}" x2="${m.l + iw}" y1="${m.t + ih}" y2="${m.t + ih}"/>`;
    s += `<g class="sc-axis-text">${xticks.map(([tx, label]) => `<line class="sc-tick" x1="${tx}" x2="${tx}" y1="${m.t + ih}" y2="${m.t + ih + 5}"/><text x="${tx}" y="${m.t + ih + 19}" text-anchor="middle">${label}</text>`).join('')}</g>`;
    s += `<text class="sc-axis-title" x="${m.l + iw}" y="${H - 6}" text-anchor="end">${esc(view.xLabel ?? (byCompute ? 'Training compute (FLOP)' : 'Release date'))}</text>`;

    // reference lines: the label goes on whichever end has fewer points near it
    const refBoxes = [];
    const near = (ry, side) => pts.filter((p) => Math.abs(ys(p.score) - ry) < 24 && (side === 'left' ? xs(p) < m.l + iw / 2 : xs(p) >= m.l + iw / 2)).length;
    for (const r of spec.references ?? []) {
      const v = Number(r.value);
      if (!Number.isFinite(v)) continue;
      const ry = ys(v);
      const label = `${r.label} (${fmtNum(v)}${unit})`;
      const lw = label.length * 6 + 6;
      const left = near(ry, 'left') <= near(ry, 'right');
      const lx = left ? m.l + 6 : m.l + iw - 6;
      refBoxes.push(left ? [lx, ry - 17, lx + lw, ry - 2] : [lx - lw, ry - 17, lx, ry - 2]);
      s += `<g class="sc-ref"><line x1="${m.l}" x2="${m.l + iw}" y1="${ry}" y2="${ry}"/><text x="${lx}" y="${ry - 5}" text-anchor="${left ? 'start' : 'end'}">${esc(label)}</text></g>`;
    }

    // frontier: best score so far, left to right
    const sorted = [...pts].sort((a, b) => xs(a) - xs(b) || b.score - a.score);
    const front = [];
    for (const p of sorted) if (!front.length || p.score > front.at(-1).score) front.push(p);
    if (state.frontier && front.length > 1) {
      let dpath = `M${xs(front[0])} ${ys(front[0].score)}`;
      for (let i = 1; i < front.length; i++) {
        dpath += byCompute ? `L${xs(front[i])} ${ys(front[i].score)}` : `H${xs(front[i])}V${ys(front[i].score)}`;
      }
      if (!byCompute) dpath += `H${m.l + iw}`;
      s += `<path class="sc-frontier" d="${dpath}"/>`;
    }

    // error bars
    if (state.errorBars) {
      s += '<g class="sc-err">';
      for (const p of pts) {
        if (p.low == null || p.high == null) continue;
        const px = xs(p);
        const a = ys(p.low);
        const b = ys(p.high);
        s += `<path class="cat-${catIndex(p.category) + 1}" d="M${px} ${a}V${b}M${px - 3} ${a}H${px + 3}M${px - 3} ${b}H${px + 3}"/>`;
      }
      s += '</g>';
    }

    // points (drawn in date order so later models sit on top)
    drawn = sorted.map((p) => ({ p, x: xs(p), y: ys(p.score) }));
    s += '<g class="sc-points">';
    drawn.forEach((o, i) => {
      const k = catIndex(o.p.category);
      s += `${shapeEl(SHAPES[k], o.x, o.y)} class="sc-pt cat-${k + 1}" data-i="${i}"/>`;
    });
    s += '</g>';

    // labels: frontier points (or the top five), skipping any that would overlap
    if (state.labels) {
      const pick = state.frontier ? front : [...pts].sort((a, b) => b.score - a.score).slice(0, 5);
      const boxes = [...refBoxes, ...drawn.map((o) => [o.x - 7, o.y - 7, o.x + 7, o.y + 7])];
      const hits = (b, own) => boxes.some((c) => c !== own && b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]);
      s += '<g class="sc-labels">';
      for (const p of [...pick].reverse()) {
        const o = drawn.find((d2) => d2.p === p);
        const own = boxes[refBoxes.length + drawn.indexOf(o)];
        const w = p.name.length * 6.6 + 4;
        // Try above right, above left, below right, below left.
        const spots = [[o.x + 8, o.y - 9, 'start'], [o.x - 8, o.y - 9, 'end'], [o.x + 8, o.y + 19, 'start'], [o.x - 8, o.y + 19, 'end']];
        for (const [lx, ly, anchor] of spots) {
          const x0 = anchor === 'start' ? lx : lx - w;
          const box = [x0, ly - 11, x0 + w, ly + 2];
          if (box[0] < m.l || box[2] > m.l + iw + m.r || box[1] < 0 || box[3] > m.t + ih || hits(box, own)) continue;
          boxes.push(box);
          s += `<text x="${lx}" y="${ly}" text-anchor="${anchor}">${esc(p.name)}</text>`;
          break;
        }
      }
      s += '</g>';
    }

    if (!pts.length) s += `<text class="sc-empty" x="${m.l + iw / 2}" y="${m.t + ih / 2}" text-anchor="middle">No models match these filters.</text>`;
    s += `<g class="sc-hl"></g>`;
    setSVG(W, H, s);
  }

  function drawLeaderboard(W, all) {
    const rows = [...all].sort((a, b) => b.score - a.score).slice(0, 15);
    const small = W < 520;
    const m = { l: small ? 78 : 110, r: 44, t: 44, b: 36 };
    const band = 30;
    const H = m.t + m.b + Math.max(1, rows.length) * band;
    const iw = W - m.l - m.r;
    const lo = spec.metric?.min ?? 0;
    const xs = (v) => m.l + ((clamp(v, lo, yMax) - lo) / (yMax - lo)) * iw;
    let s = '';
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => lo + f * (yMax - lo));
    s += `<g class="sc-grid">${ticks.map((v) => `<line x1="${xs(v)}" x2="${xs(v)}" y1="${m.t - 4}" y2="${H - m.b}"/>`).join('')}</g>`;
    s += `<g class="sc-axis-text">${ticks.map((v) => `<text x="${xs(v)}" y="${H - m.b + 18}" text-anchor="middle">${fmtNum(v)}</text>`).join('')}</g>`;
    s += `<text class="sc-axis-title" x="${m.l + iw}" y="${H - 4}" text-anchor="end">${esc(metric)}${unit ? ` (${esc(unit)})` : ''}</text>`;
    s += `<text class="sc-axis-title" x="4" y="14">Top ${rows.length} shown</text>`;
    for (const r of spec.references ?? []) {
      const v = Number(r.value);
      if (!Number.isFinite(v)) continue;
      s += `<g class="sc-ref"><line x1="${xs(v)}" x2="${xs(v)}" y1="${m.t - 6}" y2="${H - m.b}"/><text x="${xs(v)}" y="${m.t - 10}" text-anchor="${xs(v) > m.l + iw * 0.7 ? 'end' : 'middle'}">${esc(r.label)}</text></g>`;
    }
    drawn = rows.map((p, i) => ({ p, x: xs(p.score), y: m.t + i * band + band / 2 }));
    s += '<g class="sc-bars">';
    drawn.forEach((o, i) => {
      const k = catIndex(o.p.category);
      const bw = Math.max(2, o.x - m.l);
      s += `<text class="sc-row-label" x="${m.l - 8}" y="${o.y + 4}" text-anchor="end">${esc(o.p.name)}</text>`;
      s += `<rect class="sc-bar cat-${k + 1}" data-i="${i}" x="${m.l}" y="${o.y - 6}" width="${bw}" height="12" rx="3"/>`;
      if (state.errorBars && o.p.low != null && o.p.high != null) {
        const a = xs(o.p.low);
        const b = xs(o.p.high);
        s += `<path class="sc-whisker" d="M${a} ${o.y}H${b}M${a} ${o.y - 5}V${o.y + 5}M${b} ${o.y - 5}V${o.y + 5}"/>`;
      }
      s += `<text class="sc-value" x="${Math.max(o.x, state.errorBars && o.p.high != null ? xs(o.p.high) : o.x) + 6}" y="${o.y + 4}">${fmtNum(o.p.score)}</text>`;
    });
    s += '</g>';
    if (!rows.length) s += `<text class="sc-empty" x="${m.l + iw / 2}" y="${m.t + 12}" text-anchor="middle">No models match these filters.</text>`;
    s += `<g class="sc-hl"></g>`;
    setSVG(W, H, s);
  }

  function setSVG(W, H, inner) {
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.innerHTML = inner;
  }

  // -------------------------------------------------------------- tooltip
  function describe(p) {
    const ci = p.low != null && p.high != null ? ` (interval ${fmtNum(p.low)} to ${fmtNum(p.high)})` : '';
    return `${p.name}${p.org ? `, ${p.org}` : ''}. ${catLabel(p.category)}. ${p.time ? `Released ${fmtDate(p.time)}. ` : ''}${p.compute ? `Compute ${fmtSci(p.compute)} FLOP. ` : ''}${metric} ${fmtNum(p.score)}${unit}${ci}.`;
  }
  function show(i, announce = false) {
    const hl = svg.querySelector('.sc-hl');
    if (i < 0 || !drawn[i]) {
      active = -1;
      tip.hidden = true;
      if (hl) hl.innerHTML = '';
      return;
    }
    active = i;
    const { p, x, y } = drawn[i];
    const k = catIndex(p.category);
    const lb = state.view === 'leaderboard';
    hl.innerHTML = lb ? '' : `${shapeEl(SHAPES[k], x, y, 8)} class="sc-pt sc-pt-active cat-${k + 1}"/>`;
    for (const r of svg.querySelectorAll('.sc-bar')) r.classList.toggle('is-active', Number(r.dataset.i) === i);
    tip.innerHTML = `
      <p class="font-extrabold">${esc(p.name)}${p.org ? ` <span class="text-muted font-normal">· ${esc(p.org)}</span>` : ''}</p>
      <p class="flex items-center gap-1">${swatch(SHAPES[k], k + 1)}${esc(catLabel(p.category))}</p>
      ${p.time ? `<p>Released ${esc(fmtDate(p.time))}</p>` : ''}
      ${p.compute ? `<p>Compute ${esc(fmtSci(p.compute))} FLOP</p>` : ''}
      <p><strong>${esc(metric)} ${esc(fmtNum(p.score))}${esc(unit)}</strong>${p.low != null && p.high != null ? ` <span class="text-muted">(${esc(fmtNum(p.low))}–${esc(fmtNum(p.high))})</span>` : ''}</p>`;
    tip.hidden = false;
    const pw = plot.clientWidth;
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let left = x + 14;
    if (left + tw > pw) left = x - 14 - tw;
    left = clamp(left, 0, Math.max(0, pw - tw));
    let top = y - th - 10;
    if (top < 0) top = y + 14;
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    if (announce) status.textContent = describe(p);
  }
  function nearest(ev) {
    const r = svg.getBoundingClientRect();
    const mx = ev.clientX - r.left;
    const my = ev.clientY - r.top;
    let best = -1;
    let bd = Infinity;
    drawn.forEach((o, i) => {
      const dd = state.view === 'leaderboard' ? Math.abs(o.y - my) : Math.hypot(o.x - mx, o.y - my);
      if (dd < bd) { bd = dd; best = i; }
    });
    return bd <= (state.view === 'leaderboard' ? 15 : 28) ? best : -1;
  }
  svg.addEventListener('pointermove', (e) => show(nearest(e)));
  svg.addEventListener('pointerdown', (e) => show(nearest(e), true));
  plot.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(-1); });
  plot.addEventListener('keydown', (e) => {
    if (!drawn.length) return;
    let i = active;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') i = active < 0 ? 0 : Math.min(drawn.length - 1, active + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') i = active < 0 ? 0 : Math.max(0, active - 1);
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = drawn.length - 1;
    else if (e.key === 'Escape') { show(-1); return; }
    else return;
    e.preventDefault();
    show(i, true);
  });
  plot.addEventListener('blur', () => show(-1));

  // -------------------------------------------------------------- controls
  const update = () => { syncControls(); draw(); };
  $('.sc-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.sc-tab');
    if (b) { state.view = b.dataset.view; update(); }
  });
  $('.sc-tabs').addEventListener('keydown', (e) => {
    const tabs = $$('.sc-tab');
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let j = i;
    if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = tabs.length - 1;
    else return;
    e.preventDefault();
    state.view = tabs[j].dataset.view;
    update();
    tabs[j].focus();
  });
  $('.sc-legend').addEventListener('click', (e) => {
    const b = e.target.closest('.sc-key');
    if (!b) return;
    const c = b.dataset.cat;
    if (state.off.has(c)) state.off.delete(c);
    else state.off.add(c);
    update();
  });
  q.addEventListener('input', () => { state.q = q.value.slice(0, 60); draw(); });
  const onRange = (which) => () => {
    let a = Number(from.value);
    let b = Number(to.value);
    if (a > b) { if (which === 'from') b = a; else a = b; }
    state.from = a;
    state.to = b;
    syncControls();
    draw();
  };
  from.addEventListener('input', onRange('from'));
  to.addEventListener('input', onRange('to'));
  for (const r of $$(`input[name="${root.id}-scale"]`)) r.addEventListener('change', () => { state.scale = r.value; draw(); });
  for (const c of $$('.sc-opt')) c.addEventListener('change', () => { state[c.dataset.opt] = c.checked; draw(); });
  $('.sc-reset').addEventListener('click', () => { state = initial(); update(); status.textContent = 'Chart reset.'; });

  const setPanel = (open) => {
    panel.hidden = !open;
    settingsBtn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('panel-open', open);
    draw();
  };
  settingsBtn.addEventListener('click', () => {
    const open = panel.hidden;
    setPanel(open);
    if (open) panel.querySelector('input')?.focus();
  });
  $('.sc-close').addEventListener('click', () => { setPanel(false); settingsBtn.focus(); });

  // Share: put the current view in the address and copy it.
  $('.sc-share').addEventListener('click', async () => {
    const url = new URL(location.href);
    url.searchParams.set(stateKey, encode());
    url.hash = fig.id;
    history.replaceState(null, '', url);
    const box = $('.sc-sharebox');
    const input = box.querySelector('input');
    input.value = url.href;
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = 'Link to this view copied.';
      box.hidden = true;
      flash($('.sc-share'), 'Link copied');
    } catch {
      box.hidden = false;
      input.focus();
      input.select();
      status.textContent = 'Copy the link from the box.';
    }
  });

  $('.sc-csv').addEventListener('click', () => {
    const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ''));
    const lines = [FIELDS.join(',')].concat(
      visible().map((p) => FIELDS.map((f) => cell(f === 'compute' && p.compute != null ? p.compute.toExponential(2) : p[f] ?? '')).join(',')),
    );
    download(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' }), `${stateKey}.csv`);
  });

  $('.sc-png').addEventListener('click', () => exportPNG(svg, fig, spec, stateKey, status));

  // Redraw when the width changes (rotating a phone, opening the panel).
  let lastW = 0;
  let raf = 0;
  new ResizeObserver(() => {
    const w = Math.round(plot.clientWidth);
    if (w === lastW) return;
    lastW = w;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  }).observe(plot);

  syncControls();
  // On narrow screens the panel starts closed so the chart comes first.
  setPanel(root.clientWidth >= 760 || !!shared);
  if (shared && location.hash === `#${fig.id}`) fig.scrollIntoView();
}

function flash(btn, text) {
  const old = btn.innerHTML;
  btn.innerHTML = `${icon('check2')}${text}`;
  setTimeout(() => (btn.innerHTML = old), 1800);
}

// Legend for the PNG, right-aligned: shape + label for each group still shown.
function legendSVG(fig, right, y, ink, font) {
  let x = right;
  let out = '';
  const keys = [...fig.querySelectorAll('.sc-key[aria-pressed="true"]')].reverse();
  for (const k of keys) {
    const label = k.textContent.trim();
    const shape = k.querySelector('.sc-swatch > *');
    const fill = getComputedStyle(shape).fill;
    x -= label.length * 6.4;
    out += `<text x="${x}" y="${y}" font-family="${esc(font)}" font-size="12" font-weight="800" fill="${ink}">${esc(label)}</text>`;
    x -= 16;
    const g = shape.cloneNode();
    g.removeAttribute('class');
    out += `<g transform="translate(${x} ${y - 11}) scale(0.85)" fill="${fill}">${new XMLSerializer().serializeToString(g)}</g>`;
    x -= 14;
  }
  return out;
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// Copies the chart with its current colours into a picture, with the title,
// "Sample data" note and source, so a downloaded PNG still explains itself.
function exportPNG(svg, fig, spec, name, status) {
  const W = Number(svg.getAttribute('width'));
  const H = Number(svg.getAttribute('height'));
  const css = getComputedStyle(fig);
  const card = css.backgroundColor;
  const ink = css.color;
  const font = css.fontFamily.replace(/"/g, "'");
  const clone = svg.cloneNode(true);
  const src = [svg, ...svg.querySelectorAll('*')];
  const dst = [clone, ...clone.querySelectorAll('*')];
  const props = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'font-family', 'paint-order'];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el);
    // Presentation attributes rather than style="", which the site's CSP blocks.
    for (const p of props) dst[i].setAttribute(p, cs.getPropertyValue(p));
  });
  const top = 64;
  const bottom = 34;
  const wrap = document.createElementNS(SVGNS, 'svg');
  wrap.setAttribute('xmlns', SVGNS);
  wrap.setAttribute('width', W + 32);
  wrap.setAttribute('height', H + top + bottom);
  const text = (x, y, str, size, weight, fill, anchor = 'start') =>
    `<text x="${x}" y="${y}" font-family="${esc(font)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(str)}</text>`;
  const title = String(spec.title ?? '').replace(/\[TODO[^\]]*\]/g, '');
  wrap.innerHTML =
    `<rect width="100%" height="100%" fill="${card}"/>` +
    text(16, 26, title.length > 90 ? `${title.slice(0, 88)}…` : title, 16, 800, ink) +
    (spec.sample ? text(16, 46, 'SAMPLE DATA · made-up numbers', 12, 800, ink) : '') +
    legendSVG(fig, W + 16, 46, ink, font) +
    text(16, H + top + 22, `Source: ${String(spec.source ?? '').slice(0, 110)}`, 11, 400, ink);
  const g = document.createElementNS(SVGNS, 'g');
  g.setAttribute('transform', `translate(16 ${top})`);
  g.append(...clone.childNodes);
  wrap.append(g);
  const markup = new XMLSerializer().serializeToString(wrap);
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = (W + 32) * scale;
    canvas.height = (H + top + bottom) * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);
    try {
      canvas.toBlob((b) => {
        if (b) download(b, `${name}.png`);
        status.textContent = 'Picture downloaded.';
      }, 'image/png');
    } catch {
      // Some browsers refuse to read back an SVG drawing; fall back to the SVG itself.
      download(new Blob([markup], { type: 'image/svg+xml' }), `${name}.svg`);
    }
  };
  img.src = url;
}
