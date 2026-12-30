# RAK LED Solutions website

Coded replacement for the WordPress site. Built with Astro and Tailwind CSS. The output is plain HTML.

## Commands

Run inside this folder. Astro 7 needs Node.js 22.23.4 or newer (`.node-version` sets it for Cloudflare). Node.js is installed at `~/.local/node/bin`.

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
| `src/data/grow/` | Guide pages: price, calculator, pixel pitch, uses and states |
| `src/lib/modules.ts` | LED module data behind the calculator and size tables |
| `public/_redirects`, `public/_headers` | Redirects, caching and security headers |
| `scripts/` | Extraction from WordPress, comparison checks, and `check-dist.mjs`, which checks every built page |

`npm run build` does not run the extraction. Running `scripts/extract.mjs` again overwrites `pages.json` and `posts.json`.

## Publishing

Cloudflare builds and publishes every push to `main` in about a minute. Before pushing, run `npm run build && node scripts/check-dist.mjs`.

## Add a guide page

Add an entry to `use.ts`, `pitch.ts`, `place.ts` or `main.ts` in `src/data/grow/`. Menus, footer, sitemap and `llms.txt` update themselves. Every page needs facts of its own. Do not copy a state page and change the name.

## Admin panel

`/admin/` (also `/admin-panel/`) shows visitors, page views, call and WhatsApp taps, enquiries, traffic sources, an SEO check and the Google Sheet connection.

- **Password:** the `ADMIN_PASSWORD` secret of the `rakledsolutions-com` Worker in Cloudflare (Settings > Variables and secrets). At least 12 characters. The panel stays locked until it is set. It can then be changed in the panel under Settings, or with "Forgot password". Setting a new `ADMIN_PASSWORD` in Cloudflare always takes over again. Never put it in this repository.
- **Code:** `worker/` holds the server (`index.ts` routes, `store.ts` database, statistics, sheet delivery and sign-in). `src/lib/admin.ts` and `src/styles/admin.css` are the screens. `src/lib/track.ts` counts visits on the public pages, without cookies.
- **Enquiries:** saved in the database first, then sent to the Google Sheet with up to 5 retries, and emailed to the addresses in Settings through Cloudflare Email Sending (`worker/mail.ts`). Web3Forms is the backup until those alerts work.
- **Human check:** Cloudflare Turnstile, on once `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are added as secrets.
- **Request limits:** set in `wrangler.jsonc`, with sign-in and form limits in `worker/store.ts`.
- **Local run:** put `ADMIN_PASSWORD=...` in `.dev.vars`, then `npm run build && npx wrangler dev`. Test forms with care: they reach the real sheet and inboxes.

## Search engines and AI

`robots.txt` lets every crawler in. `sitemap_index.xml` lists all pages with their pictures. `llms.txt` and `llms-full.txt` give AI assistants a summary and the full text. All are generated at build time, except `robots.txt`.
