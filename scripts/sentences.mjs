// Every 6-word run of the old copy must exist in the new page. usage: node scripts/sentences.mjs <crawl dir>
import { load } from 'cheerio'; import fs from 'node:fs'; const C = process.argv[2];
const w = h => { const $ = load(h, null, false); $('script,style,svg,form').remove(); return ($.root().text().normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]/gu) || []).join(''); };
let total = 0, lost = 0; for (const p of [...JSON.parse(fs.readFileSync(C + '/rest_pages.json')), ...JSON.parse(fs.readFileSync(C + '/rest_posts.json'))]) {
  const s = new URL(p.link).pathname; const f = `dist${s}index.html`; if (!fs.existsSync(f)) continue;
  const m = fs.readFileSync(f, 'utf8'); const N = w(m.slice(m.indexOf('<main'), m.indexOf('</main>'))); const $ = load(p.content.rendered, null, false); $('script,style,svg,form').remove();
  $('p,li,td,th,h1,h2,h3,h4,h5,h6').each((_, e) => { if ($(e).find('p,li,td').length) return; for (const part of $(e).html().split(/<br\s*\/?>/)) { const t = w(part).replace(/^q?\d{1,2}(?=\p{L})/u, ''); if (t.length < 12) continue; total++; if (!N.includes(t)) { lost++; console.log(s, '|', load(part).text().trim().slice(0, 110)); } } }); }
console.log({ passages: total, notFound: lost });
