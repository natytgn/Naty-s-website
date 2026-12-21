# Natnael's portfolio

A small static site in plain HTML, CSS and JavaScript: home, projects, blog, CV and about.
Text lives in JSON files, blog posts in Markdown, and the pages load them with JavaScript.
There is no build step for the site itself. [Sveltia CMS](https://sveltiacms.app/) at `/admin/` edits the content.

## What gets published

Only the `site/` folder is the website. Everything else in the repo is for you and is never published:

```
site/                     ← the website (this folder is what Netlify or your host serves)
  index.html, projects.html, project.html, blog.html, post.html, cv.html, about.html, 404.html
  cv.pdf                  CV download (replace with your own, or upload one in the CMS)
  content/
    site.json             homepage text, About page, contact links, CV PDF path
    projects.json         all projects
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

Work Sans (SIL Open Font License), markdown-it (MIT), Bootstrap Icons (MIT), Sveltia CMS (MIT). The sticker artwork is original to this site.
