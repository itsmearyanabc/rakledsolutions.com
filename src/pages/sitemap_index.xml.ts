import { SITE, pages, posts, xml } from '../lib/xml'; import { UPDATED } from '../lib/grow';
const last = (l: { modified: string }[]) => l.map(p => p.modified).sort().at(-1);
export const GET = () => xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap><loc>${SITE}/page-sitemap.xml</loc><lastmod>${last(pages)}+00:00</lastmod></sitemap>\n  <sitemap><loc>${SITE}/post-sitemap.xml</loc><lastmod>${last(posts)}+00:00</lastmod></sitemap>\n  <sitemap><loc>${SITE}/guide-sitemap.xml</loc><lastmod>${UPDATED}+00:00</lastmod></sitemap>\n</sitemapindex>`);
