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
