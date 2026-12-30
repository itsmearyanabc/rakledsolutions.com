# RAK LED Solutions website

Coded replacement for the WordPress site. Built with Astro and Tailwind CSS. The output is plain HTML.

## Commands

Run inside this folder. Node.js is installed at `~/.local/node/bin`.

| Command | What it does |
|---|---|
| `npm install` | Installs the packages (first time only) |
| `npm run dev` | Opens a live preview while editing |
| `npm run build` | Builds the finished site into `dist/` |

## Where things are

| Path | Contents |
|---|---|
| `src/lib/site.ts` | Phone, email, address, menu, product groups, form destinations |
| `src/data/pages.json` | Text, photos and videos of every page |
| `src/data/posts.json` | Blog posts |
| `src/lib/specs.ts` | Specification tables |
| `src/pages/` | Page templates |
| `public/.htaccess` | redirects, removed addresses (410), caching |
| `scripts/` | Extraction from WordPress and the old/new comparison checks |

`npm run build` does not run the extraction. Running `scripts/extract.mjs` again overwrites `pages.json` and `posts.json`.

## Launch on Hostinger

1. Back up the WordPress files and database, and download the backup.
2. Empty `public_html`. Do not leave any WordPress files behind.
3. Upload `rakled-website-upload.zip` to `public_html` and extract it there. It already includes the hidden `.htaccess` file. After any later edit, run the build and upload the new contents of `dist/`.
4. Open a few pages, send one test enquiry, then submit `sitemap_index.xml` in Google Search Console.

## Admin panel

`/admin/` (also `/admin-panel/`) shows visitors, page views, call and WhatsApp taps, enquiries, traffic sources, an SEO check and the Google Sheet connection.

- **Password:** the `ADMIN_PASSWORD` secret of the `rakledsolutions-com` Worker in Cloudflare (Settings > Variables and secrets). At least 12 characters. The panel stays locked until it is set, and changing it signs everyone out. Never put it in this repository.
- **Code:** `worker/` holds the server (`index.ts` routes, `store.ts` database, statistics, sheet delivery and sign-in). `src/lib/admin.ts` and `src/styles/admin.css` are the screens. `src/lib/track.ts` counts visits on the public pages, without cookies.
- **Enquiries:** saved in the database first, then sent to the Google Sheet with up to 5 retries, and emailed through Web3Forms.
- **Local run:** put `ADMIN_PASSWORD=...` in `.dev.vars`, then `npm run build && npx wrangler dev`. Test forms with care: they reach the real sheet and inboxes.

## Search engines and AI

`robots.txt` lets every crawler in. `sitemap_index.xml` lists all pages with their pictures. `llms.txt` and `llms-full.txt` give AI assistants a summary and the full text. All are generated at build time, except `robots.txt`.
