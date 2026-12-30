import { SITE, company, groups, hubHref } from './site'; import { areas, familyList, page, pages, posts, text, type Page } from './content'; import { sheets } from './specs'; import { expand, kinds, md } from './grow';
const link = (p: Page) => `- [${p.h1}](${SITE}${p.path})${p.description ? `: ${p.description}` : ''}`;
const by = (slug: string) => page(slug);
export const intro = `# RAK LED Solutions

> ${company.about}

RAK LED Solutions supplies indoor, outdoor, transparent, creative, rental and floor LED screens, digital standees and facade lighting from its showroom in New Delhi, India. It has 8+ years of experience, 1000+ completed projects and work in 4+ countries.

## Contact

- Phone and WhatsApp: ${company.phone}
- Email: ${company.email}
- Showroom and sales office: ${company.address}, India
- Enquiry form: ${SITE}/contact-rak-led-solutions/
- Area served: all of India. Detailed pages for: ${[...new Set([...areas, ...kinds[3][2].slice(1).map(g => g.short)])].sort().join('; ')}
${Object.entries(company.social).map(([n, u]) => `- ${n}: ${u}`).join('\n')}
`;
export const short = () => `${intro}
## Main pages

${['about-us', 'services', 'products', 'blog', 'contact-rak-led-solutions'].map(s => link(by(s))).join('\n')}

## Products

${groups.map(g => `### ${g.name}\n\n${[...(g.hub ? [link(by(g.hub))] : [`- [${g.name} overview](${SITE}${hubHref(g)})`]), ...g.products.map(p => `- [${p.name}](${SITE}/${p.slug}/): ${by(p.slug).description}`)].join('\n')}`).join('\n\n')}

## Locations

${familyList.filter(f => f.pages.length).map(f => `- ${f.name}: ${f.pages.map(c => `[${c.place}](${SITE}/${c.slug}/)`).join(', ')}`).join('\n')}

${kinds.map(([, t, l]) => `## ${t}\n\n${l.map(g => `- [${g.h1}](${SITE}/${g.slug}/): ${g.description}`).join('\n')}`).join('\n\n')}

## Blog

${posts.map(link).join('\n')}

## More

- [Full text of the site](${SITE}/llms-full.txt)
- [Sitemap](${SITE}/sitemap_index.xml)
`;
const plain = (h: string) => text(h.replace(/<h([2-4])[^>]*>/g, (_, n) => ` @@${'#'.repeat(+n + 1)} `).replace(/<\/h[2-4]>|<\/p>|<\/tr>|<\/ul>|<\/ol>|<br\s*\/?>/g, ' @@').replace(/<li[^>]*>/g, ' @@- ').replace(/<\/t[dh]>/g, ' | ')).split('@@').map(s => s.trim()).filter(s => s && s !== '-').join('\n');
const block = (b: any): string => b.t === 'faq' ? `### ${b.title}\n${b.items.map((f: any) => `Q: ${f.q}\nA: ${plain(f.a)}`).join('\n')}` : b.html ? `${b.title ? `### ${b.title}\n` : ''}${plain(b.html)}` : '';
export const full = () => `${intro}\n${[...pages.filter(p => p.slug && p.slug !== 'blog'), ...posts].map(p => `---\n\n## ${p.h1}\n\nURL: ${SITE}${p.path}\n${p.description ? `Summary: ${p.description}\n` : ''}\n${p.blocks.map(block).filter(Boolean).join('\n\n')}`.trim()).join('\n\n')}

${kinds.flatMap(k => k[2]).map(g => `---\n\n## ${g.h1}\n\nURL: ${SITE}/${g.slug}/\nSummary: ${g.description}\n\n${plain(md(expand(g)))}\n\n${g.faqs.map(([q, a]) => `Q: ${q}\nA: ${plain(a)}`).join('\n')}`).join('\n\n')}

---

## LED module specifications

${Object.values(sheets).map(s => `### ${s.title}\n${s.rows.map(([g, l, v]) => `- ${g}, ${l}: ${Array.isArray(v) ? v.map(x => Array.isArray(x) ? x[0] : x).join(' / ') : v}`).join('\n')}`).join('\n\n')}
`;
