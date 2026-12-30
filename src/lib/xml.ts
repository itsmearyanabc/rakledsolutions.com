import { SITE } from './site'; import { pages, posts, upload, type Page } from './content'; import { UPDATED, grow } from './grow';
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const xml = (b: string, type = 'application/xml') => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${b}`, { headers: { 'Content-Type': `${type}; charset=utf-8` } });
/** Pictures shown on a page, so Google Images can find them. */
const shots = (p: Page) => [...new Set([p.image, ...p.blocks.flatMap(b => [b.media, ...(['gallery', 'cards'].includes(b.t) ? b.items ?? [] : [])]).filter(i => i && i.type !== 'video' && i.type !== 'youtube').map((i: any) => i.src)].filter(Boolean) as string[])].slice(0, 50);
export const urlset = (l: Page[]) => xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${l.map(p => `  <url><loc>${SITE}${p.path}</loc><lastmod>${p.modified}+00:00</lastmod>${shots(p).map(s => `<image:image><image:loc>${SITE}${esc(upload(s))}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>`);
/** New guide pages, for their own sitemap, so Search Console reports on them separately. */
export const guides = [{ path: '/guides/', pics: [] as string[] }, ...grow.map(g => ({ path: g.path, pics: [g.hero, g.image].filter(Boolean) as string[] }))];
export const guideset = () => xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${guides.map(g => `  <url><loc>${SITE}${g.path}</loc><lastmod>${UPDATED}+00:00</lastmod>${[...new Set(g.pics)].map(s => `<image:image><image:loc>${SITE}${esc(upload(s))}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>`);
export { pages, posts, SITE };
