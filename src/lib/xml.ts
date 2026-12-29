import { SITE } from './site'; import { pages, posts, type Page } from './content';
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const xml = (b: string, type = 'application/xml') => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${b}`, { headers: { 'Content-Type': `${type}; charset=utf-8` } });
export const urlset = (l: Page[]) => xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${l.map(p => `  <url><loc>${SITE}${p.path}</loc><lastmod>${p.modified}+00:00</lastmod></url>`).join('\n')}\n</urlset>`);
export { pages, posts, SITE };
