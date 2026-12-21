# Natnael's portfolio

A small static site in plain HTML, CSS and JavaScript: home, projects, blog, gallery, publications, CV and about.
Text lives in JSON files, blog posts in Markdown, and the pages load them with JavaScript.
[Sveltia CMS](https://sveltiacms.app/) at `/admin/` edits the content. The only step at publish time is a small Node script (built-in modules only) that leaves drafts out and writes the website details into each page.

**New here?** Read **[GUIDELINES.md](GUIDELINES.md)** first: the everyday workflow, content rules, how to add charts, and the pre-publish security checklist. This README is the reference: where things are and how each feature works.

**Quick start**

```bash
python -m http.server 8000 --directory site   # then open http://localhost:8000 and /admin/
npm install                                   # once, only for the tools below
npm run check                                 # content check before you push
```

| Command | What it does |
| --- | --- |
| `npm run check` | Checks content: missing files, broken artifact links, drafts in posts, [TODO] count |
| `npm run css` | Rebuilds `site/assets/css/style.css` after design changes |
| `npm run icons` | Refreshes the Lucide icons and the UI icon sprite |
| `npm run cv:pdf` | Makes `site/cv.pdf` from the CV page (needs Playwright once) |
| `npm run publish-folder` | Makes `publish/` (site without drafts, with website details) for shared hosting |

## Contents

- [What gets published](#what-gets-published) · [Run it on your computer](#run-it-on-your-computer) · [Edit locally, then push once](#edit-locally-then-push-once-saves-netlify-credits) · [Signing in to the CMS](#signing-in-to-the-cms-on-the-live-site)
- Content: [posts](#add-a-blog-post) · [projects](#add-a-project) · [charts (artifacts)](#charts-and-interactive-figures-artifacts) · [career timeline](#career-timeline) · [CV](#the-cv-page) · [gallery](#gallery--artifacts) · [publications](#publications)
- Site: [website details](#website-details-titles-description-favicon-link-previews) · [404 and offline](#404-and-offline-pages) · [themes and dark mode](#colour-themes-and-dark-mode) · [decorations](#decorations-icons-and-placeholders) · [feedback](#feedback-button) · [pictures](#pictures)
- Running it: [design changes](#changing-the-design) · [hosting](#hosting) · [security](#security-notes) · [updating Sveltia](#updating-sveltia-cms) · [credits](#credits)

## What gets published

Only the `site/` folder is the website. Everything else in the repo is for you and is never published:

```
site/                     ← the website (this folder is what Netlify or your host serves)
  index.html, projects.html, project.html, blog.html, post.html, gallery.html, publications.html, cv.html, about.html, 404.html, offline.html
  sw.js                   service worker: shows offline.html when there's no connection
  cv.pdf                  CV download, made from the CV page (npm run cv:pdf)
  content/
    site.json             homepage text, About page, contact links, CV PDF path
    projects.json         all projects
    gallery.json          Gallery & artifacts items
    publications.json     papers, reports and talks
    artifacts/<id>.json   one file per chart or figure (sample-*.json are samples)
    decor.json            which placeholders and decorative icons show
    timeline.json         career timeline on the About page
    cv.json               CV page: roles, summary, selected work, education, skills…
    posts.json            the list of published posts
    posts/<id>.md         one Markdown file per post
  assets/
    css/style.css         compiled styles (don't edit; see "Changing the design")
    js/                   page scripts; meta.js (website details), viz.js + artifact-templates.js (charts),
                          js/vendor/markdown-it (the Markdown library)
    fonts/                Work Sans 400 + 800, Bangers (Comic headings)
    icons/lucide/         Lucide icons for the CMS icon picker
    img/                  stickers.svg (site artwork), icons.svg (UI icons from Lucide + 3 brand logos), favicon
    uploads/              pictures uploaded through the CMS
  admin/                  Sveltia CMS (self-hosted copy, version in admin/SVELTIA_VERSION)
    config.yml            what the CMS can edit
    cms.js, artifacts.js  custom CMS fields: icon picker, data table, artifact preview, Insert → Artifact
  artifact-frame.html     sandbox that runs custom-code artifacts
styles/input.css          source for style.css (Tailwind)
scripts/check.mjs         content check before you push
scripts/publish-filter.mjs  publish step: leaves drafts out, writes website details into each page
scripts/cv-pdf.mjs        makes site/cv.pdf from the CV page (npm run cv:pdf)
scripts/icons.mjs         copies Lucide icons into site/assets/icons (npm run icons)
netlify.toml              Netlify settings: publish "site", run the publish step, security headers
hosting/apache.htaccess   security headers for shared hosting
```

Netlify publishes `site/` because `netlify.toml` says `publish = "site"`. Before publishing, it runs one small script (`scripts/publish-filter.mjs`, Node's built-in modules only) that **removes draft artifacts and posts not in Published posts** from its copy, so drafts are never uploaded, not just hidden. Your repo keeps them. For shared hosting, run `npm run publish-folder` and upload the contents of the `publish/` folder it creates (it's `site/` without the drafts).

## Run it on your computer

You need a small local web server, because browsers block `fetch()` on pages opened straight from disk. Either of these works on Windows:

```bash
# Python (python.org, or the Microsoft Store)
python -m http.server 8000 --directory site

# or Node.js
npx serve site -l 8000
```

Then open http://localhost:8000.

## Edit locally, then push once (saves Netlify credits)

On Netlify's free plan, every production deploy costs credits: 15 per deploy out of 300 a month, so about 20 deploys. Every commit that reaches `main` is a deploy. So make all your changes locally and push them in one go:

1. Start the local server (above) and open **http://localhost:8000/admin/** in **Chrome or Edge**. The local mode needs one of those two browsers.
2. Click **Work with Local Repository** and choose the repo's root folder (the one that contains `site/`, not `site/` itself).
3. Edit posts, projects, the CV, homepage text, contact links and pictures. Each save writes straight to the files on your disk. Nothing is committed or deployed yet.
4. Check the result at http://localhost:8000, then run `npm run check` (optional, needs Node).
5. Commit and push everything once:

   ```bash
   git add -A
   git commit -m "Update content"
   git push
   ```

   That's one deploy.

Using the CMS on the live site (`https://<your-site>/admin/`, signed in with a token) works too. But each **Save** there is a commit to `main`, so each save is a deploy. Save once per batch of changes.

## Signing in to the CMS on the live site

The CMS uses a GitHub personal access token, so no extra server or OAuth app is needed.

1. Go to GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
2. Repository access: **Only select repositories** → `Naty-s-website`.
3. Permissions: **Contents: Read and write**. Metadata (read-only) is added automatically.
4. Set an expiry, for example 90 days, and generate the token.
5. Open `/admin/`, choose **Sign In Using Access Token** and paste it.

The token is kept in that browser's local storage, so only use it on your own devices, and sign out on shared computers. Ignore the **Sign In with GitHub** button: it needs an OAuth server, which this site doesn't use.

## Add a blog post

**In the CMS:** Blog posts → New → fill in the title, date, description, tags, an optional cover picture (with its description) and the post itself → Save.
New posts start as **drafts**. To publish one, open **Site settings → Published posts**, add the post, and save.

**By hand:** create `site/content/posts/my-post-id.md`:

```markdown
---
title: My post title
description: One sentence for the post list.
date: 2027-01-15
tags: [security, ci]
cover: /assets/uploads/my-picture.webp
coverAlt: What the picture shows
---

Write the post in Markdown. Code blocks use three backticks.
```

Then add `"my-post-id"` to the list in `site/content/posts.json`. The post's address is `post.html?id=my-post-id`.
Post IDs may only use lowercase letters, numbers and dashes.

## Add a project

**In the CMS:** Projects → Projects → add an item to the list → Save.

**By hand:** add an object to the `projects` list in `site/content/projects.json`. Copy an existing one and change the fields. The `id` becomes the address: `project.html?id=<id>`.

Rules the site follows:

- `status` is `todo` until you confirm it. The site then shows **[TODO: confirm status]**. Use `in-progress`, `shipped` or `archived` only when it's true.
- `clientLabel` is what's shown, for example "A non-profit". `clientName` is shown **only** if `clientPermission` is `true`.
- Keep the security and network details general: no configurations, addresses, topology or credentials.
- `featured: true` puts the project on the homepage (up to 3, ordered by `order`).

## Live site link for a project

Each project has an optional **Live site link** and a **Client approved showing the live site** checkbox, which is off by default.
The "Visit live site" button only appears when the box is ticked **and** the link starts with `https://`. It opens in a new tab.

## Charts and interactive figures (artifacts)

Each chart or figure is an **artifact**: one file in `site/content/artifacts/<id>.json` with an id, title, description, Draft switch, Sample switch, source note, and a **template** with its own data and settings. The templates (the code that draws them) live in `assets/js/viz.js` and `assets/js/artifact-templates.js`; you never edit those to add a chart.

| Template | What it shows | Data columns (for CSV or JSON import) |
| --- | --- | --- |
| Bar chart | Horizontal bars, one can be highlighted | `label, value, highlight` |
| Line chart | One or more lines over steps or dates | `series, x, y` |
| Comparison table | Yes/No or text cells, one highlighted option | `criterion, option, value` |
| Timeline | Milestones in order | `date, title, text` |
| Before / after | Two pictures with a drag slider | (two pictures, no table) |
| Architecture diagram | Clickable boxes and arrows | boxes: `id, label, kind, x, y, detail`; arrows: `from, to, label` |
| Benchmark scatter | Scores over time, against compute, and a leaderboard | `name, org, category, date, compute, score, low, high` |
| Custom code | Your own HTML, CSS and JavaScript | (code, no table) |

The starter files `sample-*.json` show every template and are marked **Sample**.

### Create one chart and add it to a post

1. In the CMS open **Artifacts → New**. Type an ID (lowercase, dashes, e.g. `findings-by-severity`), a title and a one-line description.
2. Under **Template**, pick a type (e.g. Bar chart). Only that template's fields appear.
3. Fill in the data table: type rows, use **+ Add row**, or **Import CSV or JSON…**. The import tells you exactly which column or row is wrong (for example "Missing column: value" or "Row 3: Value should be a number"), and **Undo** brings back the old rows. **Download as CSV** exports the table. The preview on the right draws the chart as you type, in the site's theme.
4. Leave **Draft** on while you work. Drafts are left out of the deployed site entirely (see "What gets published"), and the CMS preview still shows them. Switch it off when it's ready, then **Save**.
5. Open the post, put the cursor on an empty line, and choose **Insert → Artifact**, then pick it from the list. Or type `{{artifact:findings-by-severity}}` on a line of its own. You can add as many as you like, anywhere in the text.

**On a project page:** pick artifacts in the project's **Visuals** list. **In the gallery:** pick one in the item's **Chart or interactive figure** field.

**Duplicate:** open an artifact, use the menu (⋮) → Duplicate, and change the ID first (it must be unique, and the file is named after it). **Delete:** remove it from any post first; `npm run check` lists posts that point at a missing or draft artifact.

### Custom code artifacts

The **Custom code** template runs your HTML, CSS and JavaScript inside a locked-down frame (`artifact-frame.html`): it can't reach the network, the rest of the page, cookies or storage. Theme colours are available as CSS variables (`--ink`, `--bg`, `--card`, `--muted`, `--line`, `--c1`, `--c2`, `--c3`) and update when a visitor switches light/dark. Always fill in the **Text alternative** for screen readers. See `sample-custom.json`.

### The benchmark scatter chart

`category` must match one of the category ids (at most three, so the colours stay easy to tell apart; each also gets its own marker shape). `low` and `high` are the error bar ends and can be left empty. Dates are `YYYY-MM-DD`; compute is in FLOP (e.g. `1.5e24`). Settings: score label, unit and range, which tabs to show, reference lines (e.g. a human baseline), starting scale and whether the frontier, error bars and labels start on.

Visitors can switch tabs, hide groups, search, narrow the dates, switch to a logit scale, and toggle frontier, error bars and labels. **Share** copies a link to the same view, **PNG** downloads a picture with the title, sample note and source, and **CSV** downloads the points shown. The scatter code only loads on pages that use it.

### What Sveltia CMS can't do (and what's used instead)

- **Drafts with review:** Sveltia's editorial workflow only works with GitHub sign-in and opens pull requests, not with "Work with Local Repository". The **Draft** switch is used instead.
- **Spreadsheet editing and CSV checks:** not built in. The data table, import and error messages are a custom field in `admin/artifacts.js`.
- **Custom code:** runs only in the sandboxed frame, with no network.
- **Long icon lists:** a plain dropdown can't search 1,900 icons, so the icon picker is a custom field in `admin/cms.js`.
- The custom preview needs Immutable.js. A copy is in `admin/vendor/`, loaded through an import map in `admin/index.html`. If you change that import map, update its `sha256-…` hash in the page's Content Security Policy.

## Career timeline

The bottom of the About page shows your timeline in one of two styles, picked in the CMS under **Site settings → Career timeline (About page) → Timeline style** (like the site theme):
- **Cards:** numbered coloured cards in a row joined by dashed arrows, each with a big year, title, type, a short line and a large icon for its type.
- **Track:** year tags above a numbered track, with taped notes underneath.

Both use the order in the CMS, open details with **More**, scroll sideways when there are more items than fit, stack on phones, and follow every theme in light and dark. Mark future items **Planned** and they get a dashed outline and a "Planned" label. To preview a style before switching, add `?try-timeline=track` (or `cards`) to the About page address.

## The CV page

`cv.html` is laid out like a printed CV: a small top line, your name, roles in red, contact details on the right, a thick divider and a short summary, then a wide **Selected work** column (year, title, description, context) and a narrow column with education, certifications, experience, skills and languages. A publications strip appears at the bottom only when there are publications not marked **Sample**.

Edit it in the CMS under **Site settings → CV**. Your name, email, LinkedIn and GitHub come from **Homepage, About and contact**. A section with no entries is hidden; anything still missing shows as **[TODO]**. A work item can link to its project page.

On screen the CV follows the site theme in light and dark. Printing (or **Print** on the page) always uses cream paper, black text and one red accent, sized for one A4 page, and turns into one column on phones.

**Update the PDF download** after editing the CV, either:
- `npm run cv:pdf` (once: `npm install --no-save playwright && npx playwright install chromium`), which saves `site/cv.pdf`; or
- open the CV page in Chrome or Edge → **Print** → Save as PDF, paper A4, margins None, **Background graphics** on, and save it as `site/cv.pdf`.

If you upload your own PDF in the CMS (**CV PDF**), the download button uses that file instead.

## Gallery & artifacts

`gallery.html` shows cards you can filter by type (chart, interactive, image, artifact) and topic. Selecting a card opens a larger view: the picture, the live chart or demo, and an optional external link.
Edit the items in the CMS under **Gallery & artifacts**. The starter items are all marked **Sample**.

## Website details: titles, description, favicon, link previews

Edit them in the CMS under **Site settings → Homepage, About and contact → Website details**:
- **Site name** (after " · " in tab titles), **Homepage tab title** and **Site description**.
- **Favicon**: upload a square SVG or PNG (at least 512×512). Leave empty for the default.
- **Link preview picture** (1200×630) and its description, shown when the site is shared on LinkedIn, Telegram, X and others. It needs the **Website address** (e.g. `https://example.com`), which also sets the canonical address. Fill that in once your domain is live.
- **Hide the site from search engines** while it's still full of [TODO]s.
- **Page titles and descriptions** for About, Projects, Blog, Gallery, Publications and CV. Posts and projects use their own title and summary.

Browsers pick these up straight away. Link previews (which don't run JavaScript) get them because the publish step (`scripts/publish-filter.mjs`, the same one that leaves drafts out) writes them into each page's `<head>` on Netlify, and into `publish/` with `npm run publish-folder` for shared hosting. `npm run check` warns about a missing favicon or preview file.

## 404 and offline pages

`404.html` shows for any address that doesn't exist (Netlify does this automatically; on shared hosting `.htaccess` sets it). It shows the address that wasn't found, links home, and **Report this link** opens the Feedback form with the broken address filled in.

`offline.html` shows when a visitor has no connection. A small service worker (`sw.js`) keeps only that page and its styles on the visitor's device. It doesn't cache your pages or content, so people always get the latest version when online. The page reloads by itself when the connection returns. Its saved copy refreshes whenever those files load. If you add or rename a file the offline page uses, list it in `sw.js` and change `VERSION` there.

## Publications

`publications.html` lists papers, reports and talks, newest first, with filters for type and year (the filters also work as links, e.g. `publications.html?type=talk&year=2025`). Edit them in the CMS under **Publications**: title, authors, date, venue, type, summary, and optional PDF, code and DOI links. A DOI can be typed as `10.1234/abcd` and becomes a doi.org link. The three starter entries are marked **Sample**. Replace or delete them.

## Colour themes and dark mode

You choose the theme in the CMS: **Site settings → Homepage, About and contact → Site theme** (Pop, Pastel, High contrast or Comic). Visitors can't change the theme, but they get a sun/moon button for light and dark. On a first visit it follows their device setting, then it remembers their choice. Every theme has its own light and dark colours, charts included.

To try a theme before switching, add `?try-theme=comic` (or `pop`, `pastel`, `contrast`) to any page address. It isn't saved.

Comic uses thick outlines, halftone dots, speech-bubble cards and the Bangers heading font; body text stays in Work Sans, and reading pages (posts, projects, CV) skip the dots. Theme colours are in `styles/input.css` (`[data-theme="comic"]`, `[data-theme="comic"][data-mode="dark"]` and so on). Text meets WCAG AA contrast and chart colours stay at 3:1 or more in all eight combinations. Re-check if you change them.

### Blueprint grid background

Every page has a faint blueprint grid behind it (fine lines every 24px, stronger ones every 120px), mixed from the theme's blue and text colour so it matches each theme in light and dark. Posts, project pages and the CV use a lighter grid; Comic layers it under its halftone dots; printing leaves it out. To change it, edit `--grid-minor`, `--grid-major` and `--grid-size` near the top of `styles/input.css`, then `npm run css`.

## Decorations, icons and placeholders

In the CMS under **Site settings → Decorations and placeholders** you can:
- show or hide the photo placeholders, project cover placeholders and gallery thumbnail placeholders;
- show or hide each decorative icon (the hero stickers, page-title stickers and so on), or replace it with an icon picked from a searchable list.

The icons are Lucide (ISC licence), self-hosted in `site/assets/icons/lucide/`. Each page only downloads the icons it shows. To update the set: `npm install`, then `npm run icons`.

## Feedback button

Every page has **Back to top** and **Feedback** buttons in the corner (smaller, icon-only buttons on phones, which slide away while you scroll down). Feedback opens a small form (message, optional email) that is sent with **Netlify Forms**:

1. In Netlify, open the site → **Forms** → **Enable form detection**, then deploy once.
2. Messages appear under **Forms → feedback**. Set up email alerts under **Forms → Form notifications**.

Spam protection: a hidden honeypot field, a short time check, and Netlify's own spam filter. The form only works on Netlify. Locally, and on shared hosting, it shows "Sorry, that didn't send", and points people to the contact links.

## Homepage section links

The bar under the header on the homepage jumps to each section and highlights the one you're reading.

## Photos of you

The homepage hero and the About section (on the homepage and the About page) show a placeholder marked `[TODO photo]` until you add a photo.
In the CMS: **Site settings → Homepage, About and contact →** *Homepage photo of you* and *About page → Photo*. Fill in the description (alt text) for each. A portrait crop (4:5) works best.

## Pictures

Upload pictures in the CMS. They are converted to WebP (at most 2000px, 5 MB per upload) and saved in `site/assets/uploads/`. Always fill in the picture description (alt text).
By hand: put the file in `site/assets/uploads/` and refer to it as `/assets/uploads/name.webp`.

## [TODO] placeholders

Anything still missing shows on the site as a yellow **[TODO]** so it can't go live unnoticed. `npm run check` counts them.

## Changing the design

Colours, fonts, borders, shadows and component styles are in `styles/input.css`. The pages use Tailwind classes. After changing styles, or adding a Tailwind class in an HTML or JS file, rebuild the CSS (needs Node.js):

```bash
npm install        # once
npm run css        # or: npm run css:watch while you work
```

Commit the updated `site/assets/css/style.css`. Hosting never runs this. It's only for you, when the design changes.

## Hosting

**Netlify (free plan):** Add new site → Import an existing project → GitHub → allow Netlify to access only `Naty-s-website`. The build command (the draft filter) and the publish directory `site` are read from `netlify.toml`; leave those fields empty in Netlify's settings. Netlify reads private repos on the free plan. Every push to `main` deploys.

**Shared hosting:** run `npm run publish-folder`, then upload the *contents* of the new `publish/` folder (not `site/`, which still has your drafts) into `public_html` (or your web root) using FTP or the file manager. Upload `hosting/apache.htaccess` into the same folder and rename it to `.htaccess`. Shared hosting doesn't watch GitHub. After you edit, upload the changed files again (usually `content/` and `assets/uploads/`).

**Your domain:** add it in Netlify (Domain management) or point it at your shared hosting. Nothing in the code needs to change, because all links are relative.

## Security notes

See **GUIDELINES.md → Before you publish** for the full checklist.

- Every page has a strict Content Security Policy: scripts, styles, fonts and images load from this site only. Netlify adds `frame-ancestors 'self'` (only this site can frame its pages, needed for custom code artifacts), `nosniff`, HSTS and a referrer policy (`netlify.toml`).
- All content is escaped before it's shown, links are limited to `http(s)`, `mailto` and site paths, and Markdown is rendered with raw HTML switched off.
- `/admin/` has its own looser policy, because the CMS must reach the GitHub API and load its icon font. It is `noindex`, and is useless without a token for this repo.
- Custom-code artifacts run in a sandboxed frame without same-origin access: no cookies, storage (where the CMS keeps its token), page or network.
- The service worker (`sw.js`) caches only the offline page and its files, never content, and ignores `/admin/`.

## Updating Sveltia CMS

The CMS files in `site/admin/` come from the official release on npm (`@sveltia/cms`). To update:

```bash
npm pack @sveltia/cms@latest
tar xzf sveltia-cms-*.tgz
# copy package/dist/sveltia-cms.js and package/dist/chunks/ (without *.map files) into site/admin/
# update site/admin/SVELTIA_VERSION, then test /admin/ locally before pushing
```

## Credits

Work Sans and Bangers (SIL Open Font License), markdown-it (MIT), Lucide (ISC), Bootstrap Icons (MIT, the three brand logos), Immutable.js (MIT), Sveltia CMS (MIT). The sticker artwork and sample images are original to this site.
If you use stock images (for example from Freepik), check the licence: many free licences require a visible credit.
