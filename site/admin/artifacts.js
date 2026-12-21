// CMS additions for artifacts (charts and interactive figures):
//  1. "datagrid" field: type data into a table, or import a CSV/JSON file, with clear
//     errors for missing or wrong columns. Saving is blocked until the data is fixed.
//  2. Live preview: the preview pane draws the artifact with the site's own code.
//  3. Insert → Artifact in the post editor: pick an artifact; it writes {{artifact:id}}.
// The template definitions (columns, checks) are shared with the site:
// see assets/js/artifact-templates.js.
/* global CMS, h, createClass */
import { TEMPLATES, checkRows, checkColumns, checkArtifact, parseCSV } from '../assets/js/artifact-templates.js';

const toJS = (v) => (v && typeof v.toJS === 'function' ? v.toJS() : v);
const gridOf = (field) => TEMPLATES[field.get('template')]?.grids?.[field.get('grid')];

// ---------------------------------------------------------------- 1. data grid

const C = {
  wrap: { display: 'grid', gap: '8px' },
  scroll: { overflowX: 'auto', border: '1px solid #c9c9c9', borderRadius: '6px', background: '#fff' },
  table: { borderCollapse: 'collapse', width: '100%', fontSize: '14px' },
  th: { textAlign: 'left', padding: '6px', borderBottom: '2px solid #232321', whiteSpace: 'nowrap', fontWeight: 700, background: '#f6f6f6' },
  td: { padding: '2px 4px', borderBottom: '1px solid #e3e3e3' },
  input: { width: '100%', minWidth: '90px', padding: '5px 6px', border: '1px solid transparent', borderRadius: '4px', font: 'inherit', background: 'transparent' },
  bar: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' },
  btn: { padding: '6px 10px', border: '1px solid #9a9a9a', borderRadius: '6px', background: '#f4f4f4', cursor: 'pointer', font: 'inherit' },
  del: { padding: '2px 8px', border: 0, background: 'none', cursor: 'pointer', fontSize: '16px' },
  errors: { margin: 0, padding: '8px 12px 8px 28px', background: '#fdecea', color: '#8a1c13', border: '1px solid #e7a29b', borderRadius: '6px' },
  ok: { margin: 0, color: '#1d6b3b' },
  hint: { margin: 0, fontSize: '13px', opacity: 0.8 },
};

function download(text, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const DataGrid = createClass({
  getInitialState() {
    return { importErrors: [], message: '', undo: null };
  },
  rows() {
    return Array.isArray(toJS(this.props.value)) ? toJS(this.props.value) : [];
  },
  componentDidUpdate(prev) {
    if (prev.value !== this.props.value) this.latest = undefined;
  },
  set(rows) {
    this.latest = rows;
    this.props.onChange(rows);
  },
  // Called by the CMS before saving.
  isValid() {
    const grid = gridOf(this.props.field);
    if (!grid) return true;
    // The CMS can validate before the new value reaches props, so prefer the rows we just sent.
    const { errors } = checkRows(this.latest ?? this.rows(), grid);
    return errors.length ? { error: { message: errors.slice(0, 3).join(' ') + (errors.length > 3 ? ` (+${errors.length - 3} more)` : '') } } : true;
  },
  edit(i, col, value) {
    const rows = this.rows().map((r) => ({ ...r }));
    rows[i][col.name] = col.type === 'boolean' ? value : value;
    this.set(rows);
  },
  add() {
    const grid = gridOf(this.props.field);
    const blank = Object.fromEntries(grid.columns.map((c) => [c.name, c.type === 'boolean' ? false : '']));
    this.set([...this.rows(), blank]);
  },
  remove(i) {
    const rows = this.rows();
    this.setState({ undo: rows, message: `Removed row ${i + 1}.` });
    this.set(rows.filter((_, j) => j !== i));
  },
  async importFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const grid = gridOf(this.props.field);
    const name = file.name.toLowerCase();
    let rows;
    let columns;
    try {
      const textIn = await file.text();
      if (name.endsWith('.json')) {
        const data = JSON.parse(textIn);
        rows = Array.isArray(data) ? data : Array.isArray(data?.rows) ? data.rows : Array.isArray(data?.data) ? data.data : null;
        if (!rows) throw new Error('The JSON file should hold a list of rows, like [{"label": "A", "value": 1}].');
        columns = [...new Set(rows.flatMap((r) => Object.keys(r ?? {})))];
      } else if (name.endsWith('.csv') || file.type === 'text/csv') {
        rows = parseCSV(textIn);
        columns = textIn.split(/\r?\n/)[0].replace(/^\uFEFF/, '').split(',').map((c) => c.replace(/^"|"$/g, '').trim());
      } else throw new Error('Pick a .csv or .json file.');
    } catch (err) {
      this.setState({ importErrors: [`Couldn't read ${file.name}: ${err.message}`], message: '' });
      return;
    }
    // Column names are matched without caring about upper/lower case.
    const map = Object.fromEntries(grid.columns.map((c) => [c.name.toLowerCase(), c.name]));
    rows = rows.map((r) => Object.fromEntries(Object.entries(r ?? {}).map(([k, v]) => [map[k.trim().toLowerCase()] ?? k, v])));
    const colErrors = checkColumns(columns, grid);
    const { rows: clean, errors } = checkRows(rows, grid);
    if (colErrors.length || errors.length) {
      this.setState({ importErrors: [`${file.name} was not imported.`, ...colErrors, ...errors.slice(0, 8), ...(errors.length > 8 ? [`…and ${errors.length - 8} more problems.`] : [])], message: '' });
      return;
    }
    this.setState({ importErrors: [], undo: this.rows(), message: `Imported ${clean.length} rows from ${file.name}.` });
    this.set(clean);
  },
  exportCSV() {
    const grid = gridOf(this.props.field);
    const cell = (v) => (/[",\n]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ''));
    const lines = [grid.columns.map((c) => c.name).join(','), ...this.rows().map((r) => grid.columns.map((c) => cell(r[c.name])).join(','))];
    download(`${lines.join('\n')}\n`, `${this.props.field.get('name')}.csv`, 'text/csv');
  },
  render() {
    const grid = gridOf(this.props.field);
    if (!grid) return h('p', { style: C.errors }, 'This field is set up wrongly: unknown template or table.');
    const rows = this.rows();
    const { errors } = checkRows(rows, grid);
    const id = this.props.forID;
    return h(
      'div',
      { style: C.wrap },
      h(
        'div',
        { style: C.scroll },
        h(
          'table',
          { style: C.table, id },
          h(
            'thead',
            {},
            h('tr', {}, h('th', { style: C.th }, '#'), ...grid.columns.map((c) => h('th', { key: c.name, style: C.th, scope: 'col' }, c.label + (c.required ? ' *' : ''))), h('th', { style: C.th }, h('span', { style: { position: 'absolute', left: '-9999px' } }, 'Remove'))),
          ),
          h(
            'tbody',
            {},
            rows.map((r, i) =>
              h(
                'tr',
                { key: i },
                h('td', { style: { ...C.td, opacity: 0.6 } }, String(i + 1)),
                ...grid.columns.map((c) =>
                  h(
                    'td',
                    { key: c.name, style: C.td },
                    c.type === 'boolean'
                      ? h('input', { type: 'checkbox', checked: !!r[c.name], 'aria-label': `${c.label}, row ${i + 1}`, onChange: (e) => this.edit(i, c, e.target.checked) })
                      : h('input', {
                          type: 'text',
                          inputMode: c.type === 'number' ? 'decimal' : undefined,
                          value: r[c.name] ?? '',
                          'aria-label': `${c.label}, row ${i + 1}`,
                          style: C.input,
                          onChange: (e) => this.edit(i, c, c.type === 'number' && e.target.value.trim() !== '' && Number.isFinite(Number(e.target.value)) ? Number(e.target.value) : e.target.value),
                        }),
                  ),
                ),
                h('td', { style: C.td }, h('button', { type: 'button', style: C.del, title: `Remove row ${i + 1}`, 'aria-label': `Remove row ${i + 1}`, onClick: () => this.remove(i) }, '×')),
              ),
            ),
          ),
        ),
      ),
      h(
        'div',
        { style: C.bar },
        h('button', { type: 'button', style: C.btn, onClick: () => this.add() }, '+ Add row'),
        h('label', { style: C.btn }, 'Import CSV or JSON…', h('input', { type: 'file', accept: '.csv,.json,text/csv,application/json', style: { position: 'absolute', left: '-9999px' }, onChange: (e) => this.importFile(e) })),
        h('button', { type: 'button', style: C.btn, onClick: () => this.exportCSV() }, 'Download as CSV'),
        this.state.undo ? h('button', { type: 'button', style: C.btn, onClick: () => { this.set(this.state.undo); this.setState({ undo: null, message: 'Undone.' }); } }, 'Undo') : null,
      ),
      h('p', { style: C.hint }, `Columns for a CSV/JSON file: ${grid.columns.map((c) => c.name + (c.required ? '' : ' (optional)')).join(', ')}. Importing replaces the rows above.`),
      this.state.message ? h('p', { style: C.ok, role: 'status' }, this.state.message) : null,
      this.state.importErrors.length ? h('ul', { style: C.errors, role: 'alert' }, this.state.importErrors.map((e, i) => h('li', { key: i }, e))) : null,
      !this.state.importErrors.length && errors.length && rows.length
        ? h('ul', { style: C.errors }, errors.slice(0, 6).map((e, i) => h('li', { key: i }, e)), errors.length > 6 ? h('li', {}, `…and ${errors.length - 6} more.`) : null)
        : null,
    );
  },
});

const DataGridPreview = createClass({
  render() {
    const rows = toJS(this.props.value);
    return h('span', {}, `${Array.isArray(rows) ? rows.length : 0} rows`);
  },
});

CMS.registerFieldType('datagrid', DataGrid, DataGridPreview);

// ---------------------------------------------------------------- 2. live preview

let viz = null;
const loadViz = () => (viz ??= import('../assets/js/viz.js'));

const ArtifactPreview = createClass({
  componentDidMount() {
    this.draw();
  },
  componentDidUpdate() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.draw(), 250);
  },
  async draw() {
    const el = this.el;
    if (!el) return;
    const a = toJS(this.props.entry.get('data')) ?? {};
    const doc = el.ownerDocument;
    // Show the preview in the site's chosen theme.
    try {
      const site = await fetch('../content/site.json').then((r) => r.json());
      if (site.theme) doc.documentElement.dataset.theme = site.theme;
    } catch { /* default theme */ }
    const notes = [];
    if (a.draft) notes.push('Draft: this artifact is hidden on the live site until you switch Draft off.');
    if (a.id) notes.push(`To show it in a post: Insert → Artifact, or type {{artifact:${a.id}}} on a line of its own.`);
    const errors = a.template?.type ? checkArtifact(a) : ['Pick a template to see the preview.'];
    this.notes.textContent = notes.join(' ');
    this.errors.textContent = errors.length ? `To fix: ${errors.slice(0, 4).join(' ')}` : '';
    this.errors.hidden = !errors.length;
    if (!a.template?.type || !TEMPLATES[a.template.type]) {
      el.innerHTML = '';
      return;
    }
    try {
      const { renderArtifact } = await loadViz();
      await renderArtifact(el, { ...a, id: a.id || 'preview' });
    } catch (err) {
      el.textContent = `The preview couldn't be drawn: ${err.message}`;
    }
  },
  render() {
    return h(
      'div',
      { className: 'artifact-preview' },
      h('p', { ref: (n) => (this.notes = n), style: { fontSize: '14px', opacity: 0.8 } }),
      h('p', { ref: (n) => (this.errors = n), hidden: true, style: { ...C.errors, listStyle: 'none', padding: '8px 12px' } }),
      h('div', { ref: (n) => (this.el = n) }),
    );
  },
});

CMS.registerPreviewTemplate('artifacts', ArtifactPreview);

// ---------------------------------------------------------------- 3. Insert → Artifact

CMS.registerEditorComponent({
  id: 'artifact',
  label: 'Artifact',
  icon: 'insert_chart',
  fields: [
    {
      name: 'id',
      label: 'Artifact',
      widget: 'relation',
      collection: 'artifacts',
      value_field: 'id',
      search_fields: ['title', 'id'],
      display_fields: ['title'],
    },
  ],
  pattern: /^\{\{\s*artifact:([a-z0-9-]+)\s*\}\}$/m,
  fromBlock: (m) => ({ id: m[1] }),
  toBlock: (d) => `{{artifact:${d.id ?? ''}}}`,
  toPreview: (d) => `<div class="viz-slot" data-artifact="${String(d.id ?? '').replace(/[^a-z0-9-]/g, '')}">Artifact: ${String(d.id ?? '').replace(/[^a-z0-9-]/g, '')}</div>`,
});
