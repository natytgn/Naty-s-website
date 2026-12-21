// Artifact templates: the code side of charts and interactive figures.
//
// An artifact (content/artifacts/<id>.json, edited in the CMS) is content: a title,
// description, source note, settings, and data typed into tables. This file says
// which data tables each template has, which columns they need, and how an artifact
// becomes the spec the drawing code in viz.js / viz-scatter.js understands.
// The CMS, the site and `npm run check` all use these same definitions.

const text = (name, label, required = false) => ({ name, label, type: 'text', required });
const num = (name, label, required = false) => ({ name, label, type: 'number', required });
const bool = (name, label) => ({ name, label, type: 'boolean', required: false });

export const TEMPLATES = {
  bar: {
    label: 'Bar chart',
    grids: {
      data: { label: 'Bars', min: 1, columns: [text('label', 'Label', true), num('value', 'Value', true), bool('highlight', 'Highlight')] },
    },
    toSpec: (s, g) => ({ unit: s.unit ?? '', labelHeading: s.labelHeading, valueHeading: s.valueHeading, data: g.data }),
  },
  line: {
    label: 'Line chart',
    grids: {
      data: { label: 'Points (one row per point)', min: 2, columns: [text('series', 'Line name', true), text('x', 'X (step or date)', true), num('y', 'Y value', true)] },
    },
    toSpec: (s, g) => {
      const series = [];
      for (const r of g.data) {
        let line = series.find((x) => x.name === r.series);
        if (!line) series.push((line = { name: r.series, points: [] }));
        line.points.push({ x: r.x, y: r.y });
      }
      return { xLabel: s.xLabel, yLabel: s.yLabel, unit: s.unit ?? '', series };
    },
  },
  table: {
    label: 'Comparison table',
    grids: {
      data: {
        label: 'Cells (one row per criterion and option)',
        min: 1,
        columns: [text('criterion', 'Criterion', true), text('option', 'Option', true), text('value', 'Value (yes, no or text)', true)],
      },
    },
    toSpec: (s, g) => {
      const columns = [...new Set(g.data.map((r) => r.option))];
      const labels = [...new Set(g.data.map((r) => r.criterion))];
      const val = (v) => (/^(yes|true|y)$/i.test(String(v)) ? true : /^(no|false|n)$/i.test(String(v)) ? false : v);
      const rows = labels.map((label) => ({
        label,
        values: columns.map((c) => val(g.data.find((r) => r.criterion === label && r.option === c)?.value ?? '')),
      }));
      return { kind: 'Comparison', columns, highlight: s.highlight, rows };
    },
  },
  timeline: {
    label: 'Timeline',
    grids: {
      data: { label: 'Milestones', min: 1, columns: [text('date', 'When', true), text('title', 'Title', true), text('text', 'Details')] },
    },
    toSpec: (s, g) => ({ events: g.data }),
  },
  beforeafter: {
    label: 'Before/after slider',
    grids: {},
    toSpec: (s) => ({
      before: { src: s.beforeImage, alt: s.beforeAlt, label: s.beforeLabel || 'Before' },
      after: { src: s.afterImage, alt: s.afterAlt, label: s.afterLabel || 'After' },
    }),
  },
  architecture: {
    label: 'Architecture diagram',
    grids: {
      nodes: {
        label: 'Boxes',
        min: 1,
        columns: [
          text('id', 'ID', true),
          text('label', 'Label', true),
          text('kind', 'Kind (user, edge, app, data, security, external)', true),
          num('x', 'X (0–800)', true),
          num('y', 'Y (0–440)', true),
          text('detail', 'Details'),
        ],
      },
      edges: { label: 'Arrows', min: 0, columns: [text('from', 'From (box ID)', true), text('to', 'To (box ID)', true), text('label', 'Label')] },
    },
    toSpec: (s, g) => ({ width: 800, height: 440, nodes: g.nodes, edges: g.edges }),
  },
  scatter: {
    label: 'Benchmark scatter',
    grids: {
      points: {
        label: 'Models',
        min: 1,
        columns: [
          text('name', 'Name', true),
          text('org', 'Organisation'),
          text('category', 'Group ID', true),
          text('date', 'Date (YYYY-MM-DD)'),
          num('compute', 'Compute (FLOP)'),
          num('score', 'Score', true),
          num('low', 'Low end'),
          num('high', 'High end'),
        ],
      },
      categories: { label: 'Groups (up to 3)', min: 1, max: 3, columns: [text('id', 'ID', true), text('label', 'Label', true)] },
      references: { label: 'Reference lines', min: 0, columns: [text('label', 'Label', true), num('value', 'Value', true)] },
    },
    toSpec: (s, g) => {
      const views = [];
      if (s.showTime !== false) views.push({ id: 'time', label: 'Score over time', x: 'date', xLabel: 'Release date' });
      if (s.showCompute !== false) views.push({ id: 'compute', label: 'Score vs compute', x: 'compute', xLabel: 'Training compute (FLOP, log scale)' });
      if (s.showLeaderboard !== false) views.push({ id: 'leaderboard', label: 'Leaderboard' });
      return {
        kind: 'Benchmark',
        metric: { label: s.metricLabel || 'Score', unit: s.metricUnit ?? '%', min: s.metricMin ?? 0, max: s.metricMax ?? 100 },
        points: g.points,
        categories: g.categories,
        references: g.references,
        views,
        defaults: { view: views[0]?.id, scale: s.scale || 'linear', frontier: s.frontier !== false, errorBars: s.errorBars !== false, labels: s.labels !== false },
      };
    },
  },
  custom: {
    label: 'Custom HTML/CSS/JS',
    grids: {},
    toSpec: (s) => ({ html: s.html ?? '', css: s.css ?? '', js: s.js ?? '', height: s.height, textAlternative: s.textAlternative ?? '' }),
  },
};

// ---------------------------------------------------------------- checking data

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


const isBlank = (v) => v === undefined || v === null || String(v).trim() === '';

/** Turns imported rows into clean values and lists every problem in plain words. */
export function checkRows(rows, grid) {
  const errors = [];
  if (rows == null || rows === '') rows = [];
  if (!Array.isArray(rows)) return { rows: [], errors: ['The data should be a list of rows.'] };
  const cols = grid.columns;
  const out = rows.map((row, i) => {
    const clean = {};
    for (const c of cols) {
      const v = row?.[c.name];
      if (isBlank(v)) {
        if (c.required) errors.push(`Row ${i + 1}: "${c.label}" is empty.`);
        if (c.type === 'boolean') clean[c.name] = false;
        continue;
      }
      if (c.type === 'number') {
        const n = Number(String(v).replace(/,/g, ''));
        if (!Number.isFinite(n)) errors.push(`Row ${i + 1}: "${c.label}" should be a number, not "${v}".`);
        else clean[c.name] = n;
      } else if (c.type === 'boolean') clean[c.name] = v === true || /^(true|yes|y|1|x)$/i.test(String(v).trim());
      else clean[c.name] = String(v);
    }
    return clean;
  });
  if (out.length < (grid.min ?? 0)) errors.push(`Add at least ${grid.min} row${grid.min === 1 ? '' : 's'}.`);
  if (grid.max && out.length > grid.max) errors.push(`Use at most ${grid.max} rows.`);
  return { rows: out, errors };
}

/** Checks the column names of an imported CSV/JSON table against a grid. */
export function checkColumns(names, grid) {
  const have = names.map((n) => String(n).trim().toLowerCase());
  const missing = grid.columns.filter((c) => c.required && !have.includes(c.name.toLowerCase())).map((c) => c.name);
  const known = grid.columns.map((c) => c.name.toLowerCase());
  const unknown = have.filter((n) => n && !known.includes(n));
  const errors = [];
  if (missing.length) errors.push(`Missing column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`);
  if (unknown.length) errors.push(`Unknown column${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. Expected: ${grid.columns.map((c) => c.name).join(', ')}.`);
  return errors;
}

/** Every problem with a whole artifact, for the CMS and `npm run check`. */
export function checkArtifact(a) {
  const errors = [];
  if (!/^[a-z0-9-]+$/.test(a?.id ?? '')) errors.push('The ID should use lowercase letters, numbers and dashes only.');
  const tpl = TEMPLATES[a?.template?.type];
  if (!tpl) return [...errors, `Unknown template "${a?.template?.type}".`];
  for (const [name, grid] of Object.entries(tpl.grids)) {
    for (const e of checkRows(a.template[name] ?? [], grid).errors) errors.push(`${grid.label}: ${e}`);
  }
  if (a.template.type === 'scatter') {
    const ids = (a.template.categories ?? []).map((c) => c.id);
    for (const p of a.template.points ?? []) if (p.category && !ids.includes(p.category)) errors.push(`Models: "${p.name}" uses group "${p.category}", which isn't in Groups.`);
  }
  if (a.template.type === 'architecture') {
    const ids = (a.template.nodes ?? []).map((n) => n.id);
    for (const e of a.template.edges ?? []) for (const end of [e.from, e.to]) if (end && !ids.includes(end)) errors.push(`Arrows: no box with the ID "${end}".`);
  }
  return errors;
}

/** Artifact file → the spec the drawing code takes. */
export function toSpec(a) {
  const tpl = TEMPLATES[a.template?.type];
  const grids = {};
  for (const [name, grid] of Object.entries(tpl.grids)) grids[name] = checkRows(a.template[name] ?? [], grid).rows;
  return {
    ...tpl.toSpec(a.template ?? {}, grids),
    type: a.template.type,
    id: a.id,
    title: a.title,
    subtitle: a.description,
    source: a.source,
    note: a.note,
    sample: !!a.sample,
  };
}
