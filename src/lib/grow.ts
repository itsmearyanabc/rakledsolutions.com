// Guide, pitch, use and place pages. The text lives in src/data/grow/*.ts as short markdown.
import { main } from '../data/grow/main'; import { pitches } from '../data/grow/pitch'; import { uses } from '../data/grow/use'; import { places, wind } from '../data/grow/place'; import { modules, fit, FT } from './modules';
export type Kind = 'main' | 'pitch' | 'use' | 'place';
export type Grow = { slug: string; short: string; title: string; description: string; h1: string; lead: string; hero: string; image?: string; alt?: string; md: string; faqs: [string, string][]; product?: string; service?: string; area?: string; towns?: string[]; sheet?: [string, number]; related?: string[] };
export const UPDATED = '2026-12-30T10:00:00';
const inline = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
/** Very small markdown: ## headings, - lists, 1. steps, | tables |, paragraphs. */
export const md = (s: string) => s.trim().split(/\n\s*\n/).map(b => {
  const l = b.split('\n').map(x => x.trim()); if (l[0].startsWith('## ')) return `<h2>${inline(l[0].slice(3))}</h2>${l.length > 1 ? md(l.slice(1).join('\n')) : ''}`;
  if (l.every(x => x.startsWith('- '))) return `<ul>${l.map(x => `<li>${inline(x.slice(2))}</li>`).join('')}</ul>`;
  if (l.every(x => /^\d+\. /.test(x))) return `<ol>${l.map(x => `<li>${inline(x.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
  if (l[0].startsWith('|')) { const [head, ...rows] = l.map(x => x.replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()))); return `<div class="table-wrap"><table><thead><tr>${head.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
  return `<p>${inline(l.join(' '))}</p>`;
}).join('\n');
const n = (x: number, d = 0) => x.toLocaleString('en-IN', { maximumFractionDigits: d });
/** {{sizes:indoor:2.5:8x4,10x6}} becomes a table worked out from the module data. */
const sizes = (place: string, pitch: string, list: string) => { const m = modules.find(x => x.place === place && x.pitch === +pitch)!; if (!m) throw new Error(`No module ${place} ${pitch}`); return `| Asked for (feet) | Built size (mm) | Area | Resolution | Average power | Maximum power |\n${list.split(',').map(s => { const [w, h] = s.split('x').map(Number), f = fit(m, w * FT, h * FT); return `| ${w} × ${h} | ${n(f.w)} × ${n(f.h)} | ${n(f.sqft, 1)} sq ft | ${f.px[0]} × ${f.px[1]} | ${n(f.avg / 1000, 2)} kW | ${n(f.max / 1000, 2)} kW |`; }).join('\n')}`; };
const windTable = (t: string[]) => `| City or town | Basic wind speed |\n${t.map(c => { if (!wind[c]) throw new Error('No wind speed for ' + c); return `| ${c} | ${wind[c]} m/s (about ${Math.round(wind[c] * 3.6)} km/h) |`; }).join('\n')}`;
export const expand = (g: Grow) => g.md.replace(/\{\{sizes:(\w+):([\d.]+):([\dx.,]+)\}\}/g, (_, a, b, c) => sizes(a, b, c)).replace(/\{\{wind\}\}/g, () => windTable(g.towns!));
export const kinds: [Kind, string, Grow[]][] = [['main', 'Guides and services', main], ['use', 'By use', uses], ['pitch', 'By pixel pitch', pitches], ['place', 'By state', places]];
export const grow: (Grow & { kind: Kind; path: string })[] = kinds.flatMap(([kind, , l]) => l.map(g => ({ ...g, kind, path: `/${g.slug}/` })));
export const growBy = (slug: string) => { const g = grow.find(x => x.slug === slug); if (!g) throw new Error('No page ' + slug); return g; };
