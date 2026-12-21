// Style the CMS preview pane with the site's own fonts and colours,
// so posts and projects look close to the live page while you edit.
window.CMS?.registerPreviewStyle?.('../assets/css/style.css');
window.CMS?.registerPreviewStyle?.(`
  body { background: #FAF6F0; color: #232321; font-family: "Work Sans", system-ui, sans-serif; padding: 1.5rem; line-height: 1.65; }
  h1, h2, h3 { font-weight: 800; line-height: 1.15; }
  pre { border: 2px solid #232321; border-radius: 10px; padding: 1rem; background: #fff; overflow-x: auto; }
  img { max-width: 100%; border: 2px solid #232321; border-radius: 10px; }
  blockquote { border-left: 4px solid #232321; padding-left: 1rem; font-style: italic; }
`, { raw: true });
