import pagesJson from '../data/pages.json';
import postsJson from '../data/posts.json';
import mediaJson from '../data/media.json';
import { groups, type Group } from './site';
export type Item = { type: 'image' | 'video' | 'youtube'; src?: string; id?: string; alt?: string; title?: string; href?: string | null };
export type Block = { t: string; html?: string; title?: string; kicker?: string; href?: string | null; media?: Item; items?: any[] };
export type Page = { path: string; slug: string; title: string; description: string; ogImage: string | null; date: string; modified: string; name: string; h1: string; heroBg: string | null; bgs: string[]; blocks: Block[]; image?: string };
export const pages = pagesJson as unknown as Page[];
export const posts = postsJson as unknown as Page[];
const media = mediaJson as unknown as Record<string, { w: number; h: number; widths: number[] }>;
export const page = (slug: string) => pages.find(p => p.slug === slug)!;

const slugify = (p: string) => p.replace(/\.\w+$/, '').normalize('NFKD').replace(/[^\w/-]+/g, '-').replace(/-+/g, '-').toLowerCase();
export const upload = (key: string) => '/wp-content/uploads/' + key.split('/').map(encodeURIComponent).join('/');
export function pic(key: string) {
  const m = media[key]; if (!m) throw new Error('Unknown image: ' + key);
  const url = (w: number) => `/media/${slugify(key)}-${w}.webp`;
  return { src: url(m.widths[Math.min(1, m.widths.length - 1)]), full: url(m.widths.at(-1)!), srcset: m.widths.map(w => `${url(w)} ${w}w`).join(', '), w: m.w, h: m.h };
}
export const poster = (key: string) => `/media/${key.replace(/\.mp4$/, '').toLowerCase().replace(/ /g, '-').replace(/[^a-z0-9_/-]+/g, '-')}-poster.webp`;
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
/** Swap image placeholders inside article text for responsive images; wrap tables so they scroll on phones. */
export function rich(html: string, alt: string) {
  let n = 0;
  return html.replace(/<img data-m="([^"]+)" alt="([^"]*)">/g, (_, k, a) => { const p = pic(k.replace(/&amp;/g, '&')); n++; return `<img src="${p.src}" srcset="${p.srcset}" sizes="(min-width: 1024px) 720px, 92vw" width="${p.w}" height="${p.h}" loading="lazy" decoding="async" alt="${attr(a || `${alt}, illustration ${n}`)}">`; })
    .replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, '</table></div>');
}

// City pages: every "<family>-in-<place>" address
const families: Record<string, string> = {
  'active-led-screen-manufacturer': 'Indoor LED Display, Aluminium Diecast', 'curved-led-screen-manufacturer': 'Curved & Circular LED Screen',
  'digital-billboard-manufacturer': 'Digital Billboard', 'interactive-led-floor-manufacturer': 'Interactive LED Floor',
  'large-format-display-manufacturer': 'Large Format & Immersive Display', 'pixel-led-screen-manufacturer': 'Pixel LED Screen', 'video-wall-supplier': 'LED Video Wall',
};
const places: Record<string, string> = { delhi: 'Delhi', 'jaipur-rajasthan': 'Jaipur, Rajasthan', rajasthan: 'Rajasthan', punjab: 'Punjab', 'himachal-pradesh': 'Himachal Pradesh', 'uttar-pradesh': 'Uttar Pradesh', uttrakhand: 'Uttarakhand', uttarakhand: 'Uttarakhand', jammu: 'Jammu', gurgaon: 'Gurgaon', lucknow: 'Lucknow', noida: 'Noida' };
export function cityOf(slug: string) {
  const m = slug.match(/^(.*?)-in-([a-z-]+)$/); if (!m || !families[m[1]]) return null;
  return { family: m[1], familyName: families[m[1]], place: places[m[2]] ?? m[2] };
}
export const cityPages = pages.map(p => ({ ...cityOf(p.slug)!, slug: p.slug })).filter(c => c.family);
export const familyList = Object.entries(families).map(([id, name]) => ({ id, name, pages: cityPages.filter(c => c.family === id).sort((a, b) => a.place.localeCompare(b.place)) }));
export function groupOf(slug: string): Group | undefined {
  const c = cityOf(slug); const s = c ? `${c.family}-in-delhi` : slug;
  return groups.find(g => g.hub === s || g.products.some(p => p.slug === s));
}
export const productName = (slug: string) => { const c = cityOf(slug); const s = c ? `${c.family}-in-delhi` : slug; for (const g of groups) { if (g.hub === s) return g.name; const p = g.products.find(p => p.slug === s); if (p) return p.name; } return page(slug)?.h1 ?? ''; };
/** First real picture of a page, for cards that link to it. */
export function cover(slug: string): string | null { const p = page(slug); if (!p) return null; for (const b of p.blocks) for (const i of (b.t === 'split' ? [b.media!] : ['gallery', 'cards'].includes(b.t) ? b.items! : [])) if (i.type === 'image') return i.src; return p.heroBg; }
export const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
