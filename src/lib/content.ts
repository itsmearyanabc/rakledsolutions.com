import pagesJson from '../data/pages.json';
import postsJson from '../data/posts.json';
import mediaJson from '../data/media.json';
import { groups, type Group } from './site';
export type Item = { type: 'image' | 'video' | 'youtube'; src?: string; id?: string; alt?: string; title?: string; href?: string | null };
export type Block = { t: string; html?: string; title?: string; kicker?: string; href?: string | null; media?: Item; items?: any[] };
export type Page = { path: string; slug: string; title: string; description: string; ogImage: string | null; date: string; modified: string; name: string; h1: string; heroBg: string | null; bgs: string[]; blocks: Block[]; image?: string };
// WordPress had only the page name, or nothing useful, as the description of these pages.
const better: Record<string, string> = {
  'about-us': 'RAK LED Solutions supplies LED displays from New Delhi, with 8+ years of experience, 1000+ completed projects, ISO certificates and after-sales service.',
  'services': 'LED display services from RAK LED Solutions: screen design, installation, technical support, troubleshooting and after-sales service by trained engineers.',
  'products': 'All RAK LED Solutions products: indoor, outdoor, transparent, creative, rental and floor LED screens, digital standees and facade lighting.',
  'contact-rak-led-solutions': 'Contact RAK LED Solutions in Mansarover Garden, New Delhi. Call or WhatsApp +91 7683059089, visit the showroom, or send your LED screen requirement.',
  'blog': 'LED display guides from RAK LED Solutions: indoor and outdoor screens, pixel pitch, control rooms, broadcast studios, retail displays and maintenance.',
  'cabinet-type': 'Transparent LED screen in cabinet format from RAK LED Solutions, New Delhi. See project photos, then ask for size options, installation and a quote.',
  'mesh-types': 'Transparent mesh type LED screens from RAK LED Solutions, New Delhi. See project photos, then ask for size options, installation and a quote.',
  'cube-display-screen': 'Cube LED display screens made to order by RAK LED Solutions, New Delhi. See photos and get a quote for the size, location and purpose you need.',
  'dance-floor': 'Interactive LED dance floors from RAK LED Solutions, New Delhi. See floor photos and get a quote for your venue, event or stage, with technical support.',
  'video-dance-floor': 'LED video dance floors from RAK LED Solutions, New Delhi. See photos and get a quote for your venue, event or stage, with technical support.',
  'flexible-led-display-screen': 'Flexible LED display screens from RAK LED Solutions, New Delhi, for curved and custom commercial installations. See photos and get a price for your project.',
  'indoor-a-type-standee': 'Indoor A type digital standees with flat panel screens from RAK LED Solutions, New Delhi. See photos and get a quote for shops, lobbies and events.',
  'indoor-floor-mount': 'Indoor floor mount digital standees with flat panel screens from RAK LED Solutions, New Delhi. See photos and get a quote for shops, lobbies and events.',
  'indoor-floor-mount-standee': 'Indoor floor mount LED standees with active pixel screens from RAK LED Solutions, New Delhi. See photos and get a quote for shops, lobbies and events.',
  'outdoor-floor-mount': 'Outdoor floor mount LED standees with active pixel screens from RAK LED Solutions, New Delhi. See photos and get a quote for your outdoor site.',
  'normal-pixel-strip': 'Pixel LED strips for building facade lighting from RAK LED Solutions, New Delhi. See photos and get a quote for your building, with technical support.',
  'shelf-display': 'Shelf LED display screens for retail racks and product shelves from RAK LED Solutions, New Delhi. See photos and get a quote for your store.',
  'taxi-top-display': 'Taxi top LED display screens for moving outdoor advertising from RAK LED Solutions, New Delhi. See photos and get a quote for your vehicles.',
  '3d-display-technology-understand-the-inner-workings': 'How 3D display technology works: what 3D means, how the binocular effect creates depth, and how screens show lifelike images to each eye.',
  'major-differences-between-indoor-and-outdoor-led-displays': 'Indoor and outdoor LED displays compared: what each one is, where each is used, and how to tell which type of screen suits your location.',
};
const load = (l: unknown) => (l as Page[]).map(p => better[p.slug] ? { ...p, description: better[p.slug] } : p);
export const pages = load(pagesJson);
export const posts = load(postsJson);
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
export const areas = [...new Set(cityPages.map(c => c.place))].sort();
