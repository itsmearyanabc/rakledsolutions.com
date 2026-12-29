// Compares the built site with the WordPress crawl. usage: node scripts/compare.mjs <crawl dir>
import { load } from 'cheerio'; import fs from 'node:fs';
const C = process.argv[2]; const J = f => JSON.parse(fs.readFileSync(`${C}/${f}`)); const map = J('mediamap.json');
const norm = s => s.normalize('NFKC').replace(/[\u200b\u00a0\s]+/g, ' ').trim();
const wp = Object.fromEntries([...J('rest_pages.json'), ...J('rest_posts.json')].map(p => [p.link, p])); const urls = fs.readFileSync(`${C}/urls.txt`, 'utf8').trim().split('\n');
const DUP = ['bolg', '3848-2', 'blog/outdoor-led-display-weatherproofing']; const media = JSON.parse(fs.readFileSync('src/data/media.json'));
const strip = $ => { $('script,style,noscript,svg').remove(); $('p,div,li,td,th,h1,h2,h3,h4,h5,h6,br,dt,dd,section,span.elementor-tab-title').append(' '); return $; };
const words = t => norm(t).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const sum = { pages: 0, title: 0, description: 0, canonical: 0, h1: 0, img: 0 }; const issues = [], links = {}; const alt = [];
for (const u of urls) { const s = new URL(u).pathname.slice(1, -1); if (DUP.includes(s)) continue; sum.pages++;
  const f = `dist/${s ? s + '/' : ''}index.html`; if (!fs.existsSync(f)) { issues.push([s, 'MISSING PAGE']); continue; }
  const N = load(fs.readFileSync(f, 'utf8')), O = load(fs.readFileSync(`${C}/html/${s.replace(/\//g, '__') || 'home'}.html`, 'utf8'));
  const g = ($, q, a) => norm($(q).first().attr(a) || ''); const bad = m => issues.push([s || 'home', m]);
  norm(N('title').text()) === norm(O('title').first().text()) ? sum.title++ : bad(`title: "${O('title').first().text()}" -> "${N('title').text()}"`);
  g(N, 'meta[name=description]', 'content') === g(O, 'meta[name=description]', 'content') ? sum.description++ : bad('description: was "' + g(O, 'meta[name=description]', 'content') + '"');
  g(N, 'link[rel=canonical]', 'href') === g(O, 'link[rel=canonical]', 'href') ? sum.canonical++ : bad('canonical');
  if (N('h1').length !== 1) bad('h1 count ' + N('h1').length);
  const oh = O('h1').toArray().map(e => norm(O(e).text())).filter(Boolean), nh = norm(N('h1').text()); (!oh.length || oh.some(x => x.toLowerCase() === nh.toLowerCase())) ? sum.h1++ : bad(`h1: ${JSON.stringify(oh)} -> ${nh}`);
  // every word of page copy must still be on the page
  const nw = {}; for (const w of words(strip(N)('main').text())) nw[w] = (nw[w] || 0) + 1; const src = strip(load(wp[u].content.rendered, null, false)); const ow = words(src.root().text()); const miss = {}; const c = { ...nw }; for (const w of ow) { if (c[w]) c[w]--; else if (!nw[w]) miss[w] = (miss[w] || 0) + 1; }
  const m = Object.keys(miss); if (m.length) bad(`words missing (${m.length} of ${ow.length}): ${m.slice(0, 14).join(' ')}`);
  // every working picture must still be on the page
  const html = fs.readFileSync(f, 'utf8'); const slug = p => p.replace(/\.\w+$/, '').normalize('NFKD').replace(/[^\w/-]+/g, '-').replace(/-+/g, '-').toLowerCase(); const lost = new Set();
  load(wp[u].content.rendered)('img').each((_, e) => { const k = map[e.attribs.src]?.split('/uploads/')[1]; if (k && media[decodeURIComponent(k)] && !html.includes(`/media/${slug(decodeURIComponent(k))}-`)) lost.add(k.split('/').pop()); }); lost.size ? bad('pictures not shown: ' + [...lost].join(', ')) : sum.img++;
  N('main img').each((_, e) => { if (e.attribs.alt === undefined) alt.push(s); });
  N('a[href^="/"]').each((_, e) => { (links[e.attribs.href] ??= new Set()).add(s); });
  N('img[src^="/"],video[src^="/"],source[src^="/"],[poster^="/"]').each((_, e) => { for (const a of ['src', 'poster']) if (e.attribs[a]?.startsWith('/')) (links[e.attribs[a]] ??= new Set()).add(s); for (const x of (e.attribs.srcset || '').split(',')) if (x.trim()) (links[x.trim().split(' ')[0]] ??= new Set()).add(s); });
}
const broken = Object.entries(links).filter(([h]) => { const p = 'dist' + decodeURIComponent(h.split('#')[0]); if (h.includes('#') && h.split('#')[1]) { const t = p + 'index.html'; if (!fs.existsSync(t) || !fs.readFileSync(t, 'utf8').includes(`id="${h.split('#')[1]}"`)) return true; } return !fs.existsSync(p.endsWith('/') ? p + (p.endsWith('/feed/') ? 'index.xml' : 'index.html') : p); });
console.log(sum); console.log('links and files checked', Object.keys(links).length, 'broken', broken.map(([h, s]) => [h, [...s].slice(0, 2)])); console.log('images without alt', alt.length); for (const [s, m] of issues) console.log(`- ${s}: ${m}`);
