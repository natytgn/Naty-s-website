// Site-specific additions to Sveltia CMS. Loaded by admin/index.html after the CMS.
//  1. Preview pane uses the site's own styles.
//  2. "lucide" field: a searchable picker for Lucide icons.
// More (artifact fields, previews and the post editor button) is in admin/artifacts.js.
/* global CMS, h, createClass */

// ---------------------------------------------------------------- 1. preview styles
CMS.registerPreviewStyle('../assets/css/style.css');
CMS.registerPreviewStyle(
  `body { background: var(--color-bg); color: var(--color-ink); font-family: "Work Sans", system-ui, sans-serif; padding: 1.5rem; line-height: 1.65; }
  h1, h2, h3 { font-weight: 800; line-height: 1.15; }
  pre { border: 2px solid var(--color-ink); border-radius: 10px; padding: 1rem; background: var(--color-card); overflow-x: auto; }
  img { max-width: 100%; border: 2px solid var(--color-ink); border-radius: 10px; }
  blockquote { border-left: 4px solid var(--color-ink); padding-left: 1rem; font-style: italic; }`,
  { raw: true },
);

// ---------------------------------------------------------------- 2. Lucide icon picker
const ICON_DIR = '../assets/icons/lucide/';
let iconIndex = null;
const loadIcons = () =>
  (iconIndex ??= fetch(`${ICON_DIR}index.json`)
    .then((r) => r.json())
    .then((d) => d.icons));

const S = {
  wrap: { display: 'grid', gap: '8px' },
  row: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' },
  current: { display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 },
  img: { width: '24px', height: '24px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))', gap: '6px', maxHeight: '220px', overflowY: 'auto', padding: '4px' },
  cell: { display: 'grid', placeItems: 'center', height: '44px', border: '1px solid #c9c9c9', borderRadius: '6px', background: '#fff', cursor: 'pointer' },
  on: { outline: '3px solid #232321' },
  input: { flex: '1 1 200px', padding: '6px 8px', border: '1px solid #9a9a9a', borderRadius: '6px', font: 'inherit' },
  btn: { padding: '6px 10px', border: '1px solid #9a9a9a', borderRadius: '6px', background: '#f4f4f4', cursor: 'pointer', font: 'inherit' },
  note: { fontSize: '0.85em', opacity: 0.8 },
};

const LucidePicker = createClass({
  getInitialState() {
    return { q: '', icons: [], open: false };
  },
  componentDidMount() {
    loadIcons().then((icons) => this.setState({ icons }), () => this.setState({ icons: [] }));
  },
  pick(name) {
    this.props.onChange(name);
    this.setState({ open: false });
  },
  render() {
    const value = this.props.value || '';
    const q = this.state.q.trim().toLowerCase();
    const matches = q
      ? this.state.icons.filter(([n, tags]) => n.includes(q) || tags.some((t) => t.includes(q))).slice(0, 120)
      : this.state.icons.slice(0, 60);
    return h(
      'div',
      { style: S.wrap },
      h(
        'div',
        { style: S.row },
        h(
          'span',
          { style: S.current },
          value ? h('img', { src: `${ICON_DIR}${value}.svg`, alt: '', style: S.img }) : null,
          value ? value : 'Site artwork (no icon picked)',
        ),
        h('button', { type: 'button', style: S.btn, onClick: () => this.setState({ open: !this.state.open }) }, this.state.open ? 'Close list' : 'Choose icon'),
        value ? h('button', { type: 'button', style: S.btn, onClick: () => this.pick('') }, 'Use site artwork') : null,
      ),
      this.state.open
        ? h(
            'div',
            { style: S.wrap },
            h('input', {
              type: 'search',
              id: this.props.forID,
              style: S.input,
              placeholder: `Search ${this.state.icons.length || ''} icons, e.g. shield, lock, cloud`,
              value: this.state.q,
              onInput: (e) => this.setState({ q: e.target.value }),
              onChange: (e) => this.setState({ q: e.target.value }),
            }),
            h('p', { style: S.note }, q ? `${matches.length === 120 ? '120+' : matches.length} matches` : 'Type to search all icons.'),
            h(
              'div',
              { style: S.grid, role: 'listbox', 'aria-label': 'Icons' },
              matches.map(([n]) =>
                h(
                  'button',
                  { key: n, type: 'button', title: n, 'aria-label': n, role: 'option', 'aria-selected': n === value, style: n === value ? { ...S.cell, ...S.on } : S.cell, onClick: () => this.pick(n) },
                  h('img', { src: `${ICON_DIR}${n}.svg`, alt: '', loading: 'lazy', style: S.img }),
                ),
              ),
            ),
          )
        : null,
    );
  },
});

const LucidePreview = createClass({
  render() {
    const v = this.props.value;
    return v ? h('img', { src: `${ICON_DIR}${v}.svg`, alt: v, style: { width: '28px', height: '28px' } }) : h('span', {}, 'Site artwork');
  },
});

CMS.registerFieldType('lucide', LucidePicker, LucidePreview);
