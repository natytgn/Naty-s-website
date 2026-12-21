# Guidelines

How to work on this site day to day: what to do, in what order, and the rules the content follows.
For where things live and how each feature works, see [README.md](README.md).

## 1. The everyday workflow

Netlify's free plan gives about 20 deploys a month (15 credits each, 300 credits). Every push to `main` is a deploy, so batch your changes.

1. **Start the site locally:** `python -m http.server 8000 --directory site`, then open http://localhost:8000.
2. **Edit in the CMS locally:** open http://localhost:8000/admin/ in Chrome or Edge → **Work with Local Repository** → pick the repo root (the folder that contains `site/`). Saves go straight to your files; nothing is published.
3. **Check:** look through the pages you changed, in light and dark mode, on a narrow window too. Then run `npm run check`.
4. **If you changed the CV:** `npm run cv:pdf` (or Print → Save as PDF; see README).
5. **Publish once:** `git add -A`, `git commit -m "…"`, `git push`. That's one deploy.

Editing on the live site (`/admin/` with a token) also works, but each **Save** there is a commit and a deploy.

## 2. Content rules

These keep the site honest and keep clients safe. `npm run check` catches some of them; the rest are on you.

- **Never invent** metrics, clients, dates, results or testimonials. If you don't have it yet, write a clear `[TODO …]`. It shows up yellow on the site and is counted by the check.
- **Clients stay anonymous** for now. Use a label like "A city library system" or "A non-profit". Only fill in a real client name with written permission, and only tick **I have permission** then.
- **No security specifics:** no configurations, IP addresses, hostnames, network topology, credentials or tool versions that reveal a client's setup. Describe what you did in general terms.
- **Project status** stays `todo` until you confirm it. Only mark a project **shipped** when it really is.
- **Live site links** stay hidden until you tick **Client approved showing the live site**.
- **Pictures:** always fill in the description (alt text). Check stock licences; free Freepik images need a visible credit. Don't upload screenshots that show logos, hostnames or internal data.
- **Samples:** anything marked **Sample** is placeholder content. Replace or delete it before you rely on the site. Sample publications never show on the CV.

## 3. Adding things

| I want to… | Where | Notes |
| --- | --- | --- |
| Write a post | CMS → Blog posts → New | Then add it under **Site settings → Published posts**. Unlisted posts are never uploaded. |
| Add a project | CMS → Projects | `featured` puts it on the homepage (up to 3). |
| Add a chart or interactive figure | CMS → Artifacts → New | Leave **Draft** on until it's ready. See section 4. |
| Put a chart in a post | Post editor → **Insert → Artifact** | Or type `{{artifact:its-id}}` on its own line. |
| Update the CV | CMS → Site settings → CV | Then refresh the PDF. Empty sections hide themselves. |
| Add a career milestone | CMS → Site settings → Career timeline | Tick **Planned** for things not started. |
| Add a publication | CMS → Publications | Turn off **Sample** for real entries. |
| Change titles, description, favicon, link previews | CMS → Site settings → Homepage, About and contact → Website details | Fill in the website address once the domain is live. |
| Hide or swap a decorative icon | CMS → Site settings → Decorations and placeholders | Searchable Lucide list. |

## 4. Charts and figures (artifacts)

1. **Artifacts → New**: an ID (lowercase, dashes; it becomes the file name and can't clash), a title, a one-line description.
2. Pick a **template**. Only its fields appear.
3. Type the rows, or **Import CSV or JSON…**. If a column or value is wrong, it tells you which one. **Undo** restores the old rows.
4. Fill in **Source** honestly. Use **Sample** for made-up numbers so the site labels them.
5. Watch the preview, switch **Draft** off, save, and insert it into a post or project.

**Duplicating:** menu (⋮) → Duplicate, then change the ID first.
**Deleting:** remove it from posts first; `npm run check` lists posts pointing at missing or draft artifacts.
**Custom code:** runs sandboxed with no network, no storage and no access to the page. Always fill in the text alternative.

## 5. Look and feel

- **Theme** (Pop, Pastel, High contrast, Comic): CMS → Site settings → Homepage, About and contact → Site theme. Visitors only choose light or dark. Preview a theme with `?try-theme=comic` on any page.
- **Timeline style** (Cards or Track): CMS → Site settings → Career timeline. Preview with `?try-timeline=track` on the About page.
- **Design changes** (colours, spacing, components): edit `styles/input.css`, run `npm run css`, and commit the rebuilt `style.css`.
- **Accessibility:** text must stay at 4.5:1 contrast and chart colours at 3:1 in every theme and mode. If you change a colour, check it in all eight theme and mode combinations. Keep keyboard focus visible, and respect reduced motion.

## 6. Before you publish (security checklist)

Go through this before the first launch, and again after big changes.

**Accounts and the CMS**
- [ ] GitHub and Netlify both have two-factor sign-in turned on.
- [ ] The CMS token is **fine-grained**, for **Naty-s-website only**, with **Contents: Read and write** and nothing else, and it has an expiry (e.g. 90 days). No classic tokens.
- [ ] You sign out of `/admin/` on any computer that isn't yours (the token lives in that browser).
- [ ] The repo stays **private**. If you ever make it public, remember that everything ever committed becomes visible.

**Secrets and files**
- [ ] No tokens, keys or passwords in the repo (`.env` is ignored; a full history scan found none on 21 Dec 2026).
- [ ] Uploaded photos have no location data. CMS uploads are converted to WebP; for photos added by hand, strip metadata first.
- [ ] Uploaded SVGs come from a trusted source (an SVG opened on its own can run code).
- [ ] Stock images have the right licence and any required credit.

**Content**
- [ ] No real client names without written permission. Anonymous labels plus specific numbers (like machine counts) can still point to one organisation; decide if you're comfortable with that.
- [ ] No configurations, IPs, hostnames, topology or credentials in posts, projects, artifacts or screenshots.
- [ ] Remaining `[TODO]`s are acceptable, or **Hide the site from search engines** is on (Website details).
- [ ] `npm run check` says "Looks good."

**Hosting**
- [ ] Netlify: the build command and publish folder come from `netlify.toml` (leave them empty in the Netlify UI). Netlify → Forms: form detection on, spam filtering on, email notifications on.
- [ ] Shared hosting: upload `publish/` (not `site/`) and `hosting/apache.htaccess` renamed to `.htaccess`.
- [ ] After the first deploy, test the headers (e.g. Mozilla Observatory) and open a missing page to see the 404.
- [ ] HTTPS works on your domain before you share the link.

**The feedback form**
- [ ] It only asks for a message and an optional email. Never ask for anything sensitive there.

## 7. When something looks wrong

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| A page is blank locally | Opened from disk | Use the local server (section 1). |
| "Work with Local Repository" is missing | Not Chrome or Edge | Use Chrome or Edge. |
| A chart shows "[TODO] Artifact … could not be loaded" | Wrong ID, or a draft (shown locally only) | Fix the ID or switch Draft off. On the live site drafts show nothing. |
| Save is blocked in Artifacts | A row has an error | Read the message under the table, fix the row. |
| New CSS class has no effect | CSS not rebuilt | `npm run css`. |
| Link preview shows the old title | Social sites cache previews | Re-scrape with the platform's post inspector, or wait. |
| The offline page looks out of date | Its copy refreshes when you're online | Visit any page online once. |
| Feedback says "didn't send" locally | Netlify Forms only works on Netlify | Expected; it works once deployed. |

## 8. Who decides what

- **You decide:** themes, timeline style, what's published, client permissions, project status, live links, anything with a real name or number.
- **The site enforces:** escaping all content, safe links only, sandboxed custom code, drafts left out of the deploy, [TODO]s made visible.
- **Ask before:** adding outside scripts, fonts or trackers (the security policy blocks them on purpose), or loosening the security headers.
