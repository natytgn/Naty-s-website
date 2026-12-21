# Natnael's portfolio

A small static site in plain HTML, CSS and JavaScript: home, projects, blog, CV and about.
Text lives in JSON files, blog posts in Markdown, and the pages load them with JavaScript.
There is no build step for the site itself. [Sveltia CMS](https://sveltiacms.app/) at `/admin/` edits the content.

## What gets published

Only the `site/` folder is the website. Everything else in the repo is for you and is never published:

```
site/                     ← the website (this folder is what Netlify or your host serves)
  index.html, projects.html, project.html, blog.html, post.html, gallery.html, publications.html, cv.html, about.html, 404.html
  cv.pdf                  CV download (replace with your own, or upload one in the CMS)
  content/
    site.json             homepage text, About page, contact links, CV PDF path
    projects.json         all projects
    gallery.json          Gallery & artifacts items
    publications.json     papers, reports and talks
    viz/<name>.json       data for charts and interactive figures (sample-*.json are templates)
    viz/<name>.csv        optional data table for the scatter chart
    cv.json               web CV
    posts.json            the list of published posts
    posts/<id>.md         one Markdown file per post
  assets/
    css/style.css         compiled styles (don't edit; see "Changing the design")
    js/                   page scripts; js/vendor/markdown-it (the Markdown library)
    fonts/                Work Sans 400 + 800
    img/                  stickers.svg (site artwork), icons.svg (Bootstrap Icons subset), favicon
    uploads/              pictures uploaded through the CMS
  admin/                  Sveltia CMS (self-hosted copy, version in admin/SVELTIA_VERSION)
    config.yml            what the CMS can edit
styles/input.css          source for style.css (Tailwind)
scripts/check.mjs         content check before you push
netlify.toml              Netlify settings: publish "site", no build, security headers
hosting/apache.htaccess   security headers for shared hosting
```

Netlify publishes `site/` because `netlify.toml` says `publish = "site"`. On shared hosting you upload the contents of `site/` only.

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

## Charts and interactive figures

There are seven templates, each driven by a small JSON file in `site/content/viz/`:

| Type | Template | What it shows |
| --- | --- | --- |
| `bar` | `sample-bar.json` | Horizontal bars, one can be highlighted |
| `line` | `sample-line.json` | One or more lines over steps or dates |
| `table` | `sample-table.json` | Comparison table, Yes/No cells, one highlighted column |
| `timeline` | `sample-timeline.json` | Milestones in order |
| `beforeafter` | `sample-beforeafter.json` | Two pictures with a drag slider |
| `architecture` | `sample-architecture.json` | Clickable boxes and arrows; select a box for details |
| `scatter` | `sample-scatter.json` + `sample-scatter.csv` | Benchmark scores over time, against compute, and as a leaderboard |

Every figure shows a type label, a title, a one-line subtitle, a source note, a "Download data" link and a text alternative ("Show the data as text"). On phones the architecture diagram turns into a list of buttons. Set `"sample": true` to show a **Sample data** badge.

**Make a new one:** copy a `sample-*.json` file, rename it (lowercase, dashes), change the title, data and source, and set `"sample": false`. On the architecture diagram, `x` and `y` are each box's centre on an 800 × 440 canvas, and `kind` sets the colour (`user`, `edge`, `app`, `data`, `security`, `external`).

**Use it in a blog post:** add a code block with the language `viz` and the file name:

````markdown
```viz
my-chart.json
```
````

**Use it on a project page:** add the file name to the project's **Visuals** list in the CMS.

**Use it in the gallery:** pick or upload the JSON file in the gallery item's **Chart or demo data** field.

`site/content/posts/sample-visuals.md` shows all seven. Delete it, and remove it from Published posts, once you have your own.

### The benchmark scatter chart

`sample-scatter.json` holds the settings and `sample-scatter.csv` holds the points. To use your own results, replace the CSV (same column names) or copy both files under a new name and point `"data"` at your CSV. You can also put the points straight into the JSON as `"points": [...]` instead of `"data"`.

CSV columns: `name, org, category, date (YYYY-MM-DD), compute (FLOP, e.g. 1.5e24), score, low, high`. `low` and `high` are the error bar ends and can be left empty. `category` must match one of the ids in `"categories"` (at most three, so the colours stay easy to tell apart; each also gets its own marker shape).

In the JSON you can set: `metric` (label, unit, min, max), `categories`, `views` (which tabs to show: `x: "date"`, `x: "compute"`, and `id: "leaderboard"`), `references` (dashed lines such as a human baseline), and `defaults` (starting view, `linear` or `logit` scale, and whether the frontier, error bars and labels start on).

Visitors can switch tabs, hide groups from the legend, search, narrow the dates, switch to a logit scale, and toggle the frontier, error bars and labels in **Settings** (beside the chart on wide screens, below it on phones). **Share** copies a link that reopens the same view, **PNG** downloads a picture with the title, sample note and source, and **CSV** downloads the points currently shown. The chart follows the colour theme.

The scatter code (`assets/js/viz-scatter.js`) only loads on pages that use it.

## Gallery & artifacts

`gallery.html` shows cards you can filter by type (chart, interactive, image, artifact) and topic. Selecting a card opens a larger view: the picture, the live chart or demo, and an optional external link.
Edit the items in the CMS under **Gallery & artifacts**. The starter items are all marked **Sample**.

## Publications

`publications.html` lists papers, reports and talks, newest first, with filters for type and year (the filters also work as links, e.g. `publications.html?type=talk&year=2025`). Edit them in the CMS under **Publications**: title, authors, date, venue, type, summary, and optional PDF, code and DOI links. A DOI can be typed as `10.1234/abcd` and becomes a doi.org link. The three starter entries are marked **Sample**. Replace or delete them.

## Colour themes

Visitors pick Pop, Dark, Pastel or High contrast from the menu. Their choice is remembered on that device. On a first visit the site uses Dark if their device is in dark mode, otherwise the default you set in the CMS under **Site settings → Homepage, About and contact → Default colour theme**. Theme colours are in `styles/input.css` (`[data-theme="dark"]` and so on). Text meets WCAG AA contrast and chart colours stay at 3:1 or more in every theme. Re-check if you change them.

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

**Netlify (free plan):** Add new site → Import an existing project → GitHub → allow Netlify to access only `Naty-s-website`. Leave the build command empty. The publish directory `site` is read from `netlify.toml`. Netlify reads private repos on the free plan. Every push to `main` deploys.

**Shared hosting:** upload the *contents* of `site/` into `public_html` (or your web root) using FTP or the file manager. Upload `hosting/apache.htaccess` into the same folder and rename it to `.htaccess`. Shared hosting doesn't watch GitHub. After you edit, upload the changed files again (usually `content/` and `assets/uploads/`).

**Your domain:** add it in Netlify (Domain management) or point it at your shared hosting. Nothing in the code needs to change, because all links are relative.

## Security notes

- Every page has a strict Content Security Policy: scripts, styles, fonts and images load from this site only. Netlify adds `frame-ancestors 'none'`, `nosniff`, HSTS and a referrer policy (`netlify.toml`).
- All content is escaped before it's shown, links are limited to `http(s)`, `mailto` and site paths, and Markdown is rendered with raw HTML switched off.
- `/admin/` has its own looser policy, because the CMS must reach the GitHub API and load its icon font. It is `noindex`, and is useless without a token for this repo.

## Updating Sveltia CMS

The CMS files in `site/admin/` come from the official release on npm (`@sveltia/cms`). To update:

```bash
npm pack @sveltia/cms@latest
tar xzf sveltia-cms-*.tgz
# copy package/dist/sveltia-cms.js and package/dist/chunks/ (without *.map files) into site/admin/
# update site/admin/SVELTIA_VERSION, then test /admin/ locally before pushing
```

## Credits

Work Sans (SIL Open Font License), markdown-it (MIT), Bootstrap Icons (MIT), Sveltia CMS (MIT). The sticker artwork and sample images are original to this site.
If you use stock images (for example from Freepik), check the licence: many free licences require a visible credit.
