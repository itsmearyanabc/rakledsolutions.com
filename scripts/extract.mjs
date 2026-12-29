// Turns the WordPress/Elementor content into clean, structured JSON.
// usage: node scripts/extract.mjs <crawl dir>
import { load } from 'cheerio'; import fs from 'node:fs';
const C = process.argv[2]; const J = f => JSON.parse(fs.readFileSync(`${C}/${f}`));
const map = J('mediamap.json'), media = JSON.parse(fs.readFileSync('src/data/media.json'));
const urls = fs.readFileSync(`${C}/urls.txt`, 'utf8').trim().split('\n');
const all = [...J('rest_pages.json').map(p => ({ ...p, kind: 'page' })), ...J('rest_posts.json').map(p => ({ ...p, kind: 'post' }))];
const by = Object.fromEntries(all.map(p => [p.link, p]));
const byId = {}; for (let i = 1; i < 8; i++) for (const m of J(`media_${i}.json`)) byId[m.id] = m;
const paths = new Set(urls.map(u => new URL(u).pathname));
const CORRUPT = '2025/02/InShot_20250207_151606654.mp4'; // unplayable on the live site too
const dead = new Set(), badLinks = {}, warn = [];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const clean = s => (s || '').replace(/[\u00a0\s]+/g, ' ').trim();
const mkey = u => { if (!u) return null; u = u.replace(/#.*$/, '').replace(/_\d+x\d+q\d+\.avif$/, ''); const s = map[u] || map[u.replace(/^http:/, 'https:')] || map[decodeURIComponent(u)]; if (!s) { dead.add('nomap ' + u); return null; } const k = decodeURIComponent(s.split('/uploads/')[1]); if (k === CORRUPT) { dead.add(k); return null; } if (!/\.(mp4|pdf)$/.test(k) && !media[k]) { dead.add(k); return null; } return k; };
const DUP = { // old addresses still linked from content; first four already redirect on the live site
  '/aluminium-diecast/': '/active-led-screen-manufacturer-in-delhi/', '/immersive-room-concept/': '/large-format-display-manufacturer-in-delhi/', '/ms-frame/': '/indoor-led-display-screen-supplier/', '/indoor-led-screen-pitch-cob-god-alu-die/': '/video-wall-supplier-in-delhi/', '/indoor-led-screen-aluminium-diecast-fine-pitch-gob/': '/video-wall-supplier-in-delhi/', '/aluminium-diecast-ultra-fine-pitch-cob/': '/video-wall-supplier-in-delhi/', '/ms-cabinet-frontback-acces/': '/digital-billboard-manufacturer-in-delhi/',
  '/bolg/': '/outdoor-led-screen-vs-projector-which-is-better-for-an-outdoor-theater/', '/3848-2/': '/outdoor-led-screen-vs-projector-which-is-better-for-an-outdoor-theater/', '/blog/outdoor-led-display-weatherproofing/': '/outdoor-led-display-weatherproofing/' };
const href = (h, from) => { if (!h || h === '#') return null; h = h.trim(); const m = h.match(/^https?:\/\/(?:www\.)?rakledsolutions\.com(\/[^?#]*)?/i); let p = m ? (m[1] || '/') : h.startsWith('/') ? h.split(/[?#]/)[0] : null; if (p === null) return h; if (/\/uploads\//.test(p)) return p; if (!p.endsWith('/')) p += '/'; p = DUP[p] || p; if (!paths.has(p)) { (badLinks[p] ??= new Set()).add(from); return null; } return p; };
const OK = new Set(['p', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'br', 'img', 'blockquote', 'dl', 'dt', 'dd', 'hr']);
function rich(html, from, h1) { // -> clean html
  const $ = load(`<div id=r>${html}</div>`, null, false); const r = $('#r'); r.find('script,style,svg,button,meta,title,iframe,noscript').remove();
  r.find('*').contents().filter((_, n) => n.type === 'comment').remove();
  r.find('b').each((_, e) => { e.tagName = 'strong'; }); r.find('i').each((_, e) => { e.tagName = 'em'; }); r.find('h1').each((_, e) => { e.tagName = 'h2'; });
  r.find('img').each((_, e) => { const k = mkey($(e).attr('src')); if (!k) return void $(e).remove(); const alt = clean($(e).attr('alt')); e.attribs = { 'data-m': k, alt }; });
  r.find('a').each((_, e) => { const h = href($(e).attr('href'), from); if (h && clean($(e).text())) e.attribs = /^https?:/.test(h) ? { href: h, target: '_blank', rel: 'noopener' } : { href: h }; else $(e).replaceWith($(e).contents()); });
  for (let i = 0; i < 4; i++) r.find('*').each((_, e) => { if (!OK.has(e.tagName)) $(e).replaceWith($(e).contents()); });
  r.find('*').each((_, e) => { if (!['a', 'img'].includes(e.tagName)) { const k = {}; for (const a of ['colspan', 'rowspan']) if (e.attribs[a] > 1) k[a] = e.attribs[a]; e.attribs = k; } });
  r.find('li > p, td > p, th > p').each((_, e) => { if ($(e).siblings('p').length === 0) $(e).replaceWith($(e).contents()); });
  r.find('h2,h3,h4,h5,h6').each((_, e) => { $(e).find('strong,br').each((_, s) => { $(s).replaceWith(s.tagName === 'br' ? ' ' : $(s).contents()); }); });
  for (let i = 0; i < 3; i++) r.find('p,h2,h3,h4,h5,h6,li,strong,em,ul,ol,a').each((_, e) => { if (!clean($(e).text()) && !$(e).find('img').length) $(e).replaceWith(' '); });
  // loose text directly in the root becomes paragraphs
  let buf = '', body = ''; const flush = () => { if (clean(buf.replace(/<[^>]+>/g, ' '))) body += `<p>${buf.trim()}</p>`; buf = ''; };
  r.contents().toArray().forEach(n => { if (n.type === 'text' || ['strong', 'em', 'a', 'br'].includes(n.tagName)) buf += $.html(n); else { flush(); body += $.html(n); } }); flush(); r.html(body);
  r.find('p').each((_, e) => { if (clean($(e).text()) === 'Ask ChatGPT') $(e).remove(); });
  // sequential heading levels, starting at h2
  const lv = [...new Set(r.find('h2,h3,h4,h5,h6').toArray().map(e => +e.tagName[1]))].sort();
  r.find('h2,h3,h4,h5,h6').each((_, e) => { e.tagName = 'h' + Math.min(4, 2 + lv.indexOf(+e.tagName[1])); });
  return r.html().replace(/\u00a0/g, ' ').replace(/[ \t\n]+/g, ' ').replace(/> <(p|h\d|ul|ol|li|table|\/ul|\/ol)/g, '><$1').replace(/<br>\s*<\/(p|li)>/g, '</$1>').trim();
}
function splitFaq(html) { // pulls question/answer lists out of prose
  const $ = load(`<div id=r>${html}</div>`, null, false); const kids = $('#r').children().toArray(); const parts = []; let cur = [];
  const push = () => { if (cur.length) parts.push({ t: 'prose', html: cur.map(n => $.html(n)).join('') }); cur = []; };
  for (let i = 0; i < kids.length; i++) {
    const n = kids[i]; const tag = n.tagName;
    if (/^h[2-4]$/.test(tag) && /frequently asked|faq/i.test($(n).text())) {
      const items = []; let j = i + 1; const lvl = +tag[1];
      while (j < kids.length) {
        const k = kids[j], kt = k.tagName, tx = clean($(k).text());
        if (/^h[2-4]$/.test(kt)) { if (/\?$/.test(tx)) { let a = []; let q = tx; j++; while (j < kids.length && !/^h[2-4]$/.test(kids[j].tagName)) a.push($.html(kids[j++])); items.push({ q: q.replace(/^(q?\d+[.):]\s*|q[.:]\s*)/i, ''), a: a.join('') }); continue; } break; }
        const m = tx.match(/^(?:q?\d+[.):]\s*|q[.:]\s*)?([^?]{8,200}\?)\s*(.*)$/i);
        if (kt === 'p' && m) { let a = m[2] ? [`<p>${esc(m[2]).replace(/&quot;/g, '"')}</p>`] : []; const q = m[1]; j++; while (j < kids.length && !/^h[2-4]$/.test(kids[j].tagName) && !/^(?:q?\d+[.):]\s*)[^?]{8,200}\?/i.test(clean($(kids[j]).text())) && (!a.length || ['ul', 'ol'].includes(kids[j].tagName))) a.push($.html(kids[j++])); items.push({ q, a: a.join('') }); continue; }
        break;
      }
      if (items.length >= 2) { push(); parts.push({ t: 'faq', title: clean($(n).text()), items }); i = j - 1; continue; }
    }
    cur.push(n);
  }
  push(); return parts;
}
const yt = u => (u?.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];
function build(p) {
  const $ = load(p.content.rendered, null, false); const path = new URL(p.link).pathname;
  let css = ''; try { css = fs.readFileSync(`${C}/css/${p.id}.css`, 'utf8'); } catch {}
  const bg = {}; for (const m of css.matchAll(/([^{}]+)\{[^{}]*background-image:\s*url\(["']?([^"')]+)["']?\)/g)) for (const x of m[1].matchAll(/elementor-element-([0-9a-f]{6,8})\b/g)) if (!/elementor-element-[0-9a-f]+ [^,]*elementor-element-/.test(m[1].split(',')[0]) || true) bg[x[1]] ??= m[2];
  const idOf = e => (($(e).attr('class') || '').match(/elementor-element-([0-9a-f]{6,8})/) || [])[1];
  const W = e => { const t = ($(e).attr('data-widget_type') || '').split('.')[0], q = $(e);
    if (t === 'heading') { const h = q.find('h1,h2,h3,h4,h5,h6,.elementor-heading-title').first(); const x = clean(h.text()); return x ? [{ t: 'h', l: +(h[0]?.tagName?.[1]) || 2, text: x, href: href(h.find('a').attr('href') || h.closest('a').attr('href'), path) }] : []; }
    if (t === 'text-editor') { const h = rich(q.find('.elementor-widget-container').html() ?? q.html(), path); return h ? [{ t: 'html', html: h }] : []; }
    if (t === 'image') { const i = q.find('img').first(); const k = mkey(i.attr('src')); return k ? [{ t: 'img', src: k, alt: clean(i.attr('alt')), href: href(q.find('a').attr('href'), path) }] : []; }
    if (t === 'video') { const s = JSON.parse(q.attr('data-settings') || '{}'); const y = yt(s.youtube_url); if (y) return [{ t: 'yt', id: y }]; const k = mkey(q.find('video').attr('src') || s.hosted_url?.url); return k ? [{ t: 'vid', src: k }] : (warn.push('video? ' + path + JSON.stringify(s).slice(0, 150)), []); }
    if (/gallery|panel-slider|carousel/.test(t)) { const o = []; q.find('img').each((_, i) => { const k = mkey($(i).attr('src')); if (k) o.push({ t: 'img', src: k, alt: clean($(i).attr('alt')) }); }); q.find('[style*=background-image]').each((_, i) => { const u = $(i).attr('style').match(/url\(["']?([^"')]+)/)?.[1]; if (u && !/plugins/.test(u)) { const k = mkey(u); if (k) o.push({ t: 'img', src: k, alt: '' }); } }); const seen = new Set(); return o.filter(x => !seen.has(x.src) && seen.add(x.src)); }
    if (['divider', 'social-icons', 'google_maps', 'html', 'button', 'counter', 'tabs'].includes(t)) return []; warn.push('widget ' + t + ' ' + path); return []; };
  const blocks = []; const hero = { h1: '', bg: null, extra: [] };
  const media = x => ['img', 'vid', 'yt'].includes(x.t);
  const last = t => blocks.at(-1)?.t === t ? blocks.at(-1) : null;
  const strip = m => m.t === 'img' ? { type: 'image', src: m.src, alt: m.alt || '' } : m.t === 'vid' ? { type: 'video', src: m.src } : { type: 'youtube', id: m.id };
  const addMedia = ms => { const b = last('gallery') || (blocks.push({ t: 'gallery', items: [] }), blocks.at(-1)); for (const m of ms) if (!b.items.some(i => i.src && i.src === m.src || i.id && i.id === m.id)) b.items.push(strip(m)); };
  const addProse = h => { const b = last('prose'); if (b) b.html += h; else blocks.push({ t: 'prose', html: h }); };
  let first = true; const hasH1 = $('h1').length > 0 && !['/video-wall-supplier-in-rajasthan/'].includes(path);
  function row(cols, sec) {
    cols = cols.filter(c => c.length); const flat = cols.flat(); if (!flat.length) { const b = bg[idOf(sec)]; return; }
    if (first && !hasH1 && flat.length === 1 && flat[0].t === 'h') flat[0].l = 1; first = false;
    if (flat.some(w => w.t === 'h' && w.l === 1) && !hero.h1) { hero.h1 = flat.find(w => w.l === 1).text; hero.bg = mkey(bg[idOf(sec)]) || null; hero.extra = flat.filter(w => w.l !== 1 && !media(w)); const ms = flat.filter(media); if (ms.length) addMedia(ms); return; }
    if (flat.every(media)) return addMedia(flat);
    if (flat.some(w => w.t === 'h' && /^specifications?$/i.test(w.text)) && flat.every(w => media(w) || w.t === 'h')) { const it = flat.filter(media).map(strip); const b = last('specs'); if (b) b.items.push(...it); else blocks.push({ t: 'specs', items: it }); return; }
    if (cols.length > 1 && cols.every(c => c.length === 2 && c.some(media) && c.some(w => w.t === 'h'))) { const it = cols.map(c => { const m = c.find(media), h = c.find(w => w.t === 'h'); return { title: h.text, href: h.href || m.href || null, ...strip(m) }; }); const b = last('cards'); if (b) b.items.push(...it); else blocks.push({ t: 'cards', items: it }); return; }
    if (cols.length > 1 && cols.every(c => c.length === 1 && c[0].t === 'h')) { blocks.push({ t: 'labels', items: flat.map(w => w.text) }); return; }
    if (flat.some(media) && flat.some(w => w.t === 'html') && flat.filter(media).length === 1) { const hs = flat.filter(w => w.t === 'h'); const title = hs.at(-1); blocks.push({ t: 'split', kicker: hs.length > 1 ? hs[0].text : '', title: title?.text || '', href: title?.href || null, html: flat.filter(w => w.t === 'html').map(w => w.html).join(''), media: strip(flat.find(media)) }); return; }
    for (const w of flat) { if (media(w)) addMedia([w]); else if (w.t === 'h') addProse(`<h${Math.min(4, Math.max(2, w.l))}>${esc(w.text).replace(/&quot;/g, '"')}</h${Math.min(4, Math.max(2, w.l))}>`); else addProse(w.html); }
  }
  function sect(sec) { const cont = $(sec).children('.elementor-container'); let run = [];
    const cols = cont.children('.elementor-column').toArray().map(c => { const wrap = $(c).children('.elementor-widget-wrap').length ? $(c).children('.elementor-widget-wrap') : $(c); return wrap.children('.elementor-element').toArray(); });
    if (!cols.some(c => c.some(e => /elementor-(inner-)?section/.test($(e).attr('class')) || e.tagName === 'section'))) return row(cols.map(c => c.flatMap(W)), sec);
    for (const c of cols) { let g = []; for (const e of c) { if (e.tagName === 'section') { if (g.length) row([g], sec); g = []; sect(e); } else g.push(...W(e)); } if (g.length) row([g], sec); } }
  const pair = () => { if (!['/products/', '/services/'].includes(path)) return; for (let i = 0; i < blocks.length - 1; i++) { const [a, b] = [blocks[i], blocks[i + 1]]; const [g, x] = a.t === 'gallery' ? [a, b] : [b, a]; if (g.t === 'gallery' && x.t === 'prose' && g.items.length === 1) { const m = x.html.match(/^<h\d>(.*?)<\/h\d>([\s\S]*)$/); if (m) blocks.splice(i, 2, { t: 'split', kicker: '', title: m[1], href: null, html: m[2], media: g.items[0] }); } } };
  const root = $('[data-elementor-type]').first();
  if (root.length) root.children('section').each((_, s) => sect(s)); else blocks.push({ t: 'prose', html: rich(p.content.rendered, path) });
  pair(); const out = [];
  for (const b of blocks) if (b.t === 'prose') out.push(...splitFaq(b.html)); else out.push(b);
  const bgKeys = [...new Set(Object.values(bg).map(u => mkey(u)).filter(Boolean))];
  return { hero, blocks: out, bgs: bgKeys };
}
import { parse } from 'node:path';
const csv = fs.readFileSync(`${C}/seo.csv`, 'utf8'); // simple CSV reader
const rows = []; { let f = [], c = '', q = false; for (let i = 0; i < csv.length; i++) { const x = csv[i]; if (q) { if (x === '"') { if (csv[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === ',') { f.push(c); c = ''; } else if (x === '\n') { f.push(c.replace(/\r$/, '')); rows.push(f); f = []; c = ''; } else c += x; } }
const head = rows.shift(); const seo = Object.fromEntries(rows.map(r => [r[0], Object.fromEntries(head.map((h, i) => [h, r[i]]))]));
const pages = [], posts = [];
for (const u of urls) { const p = by[u], s = seo[u]; const path = new URL(u).pathname; if (DUP[path]) continue; const b = build(p);
  const o = { path, slug: path.slice(1, -1), title: s.title, description: s.description, ogImage: mkey(s.og_image) || null, date: p.date, modified: p.modified, name: clean(load(p.title.rendered, null, false).text()), h1: b.hero.h1 || (p.kind === 'post' ? s.h1.split(' || ')[0] : '') || clean(load(p.title.rendered, null, false).text()), heroBg: b.hero.bg, heroExtra: b.hero.extra, bgs: b.bgs, blocks: b.blocks };
  if (p.kind === 'post') { const m = byId[p.featured_media]; o.image = (m && mkey(m.source_url)) || o.ogImage; posts.push(o); } else pages.push(o); }
fs.writeFileSync('src/data/pages.json', JSON.stringify(pages, null, 1)); fs.writeFileSync('src/data/posts.json', JSON.stringify(posts.sort((a, b) => b.date.localeCompare(a.date)), null, 1));
console.log(pages.length, posts.length); console.log('dead media', [...dead]); console.log('links to missing pages', Object.fromEntries(Object.entries(badLinks).map(([k, v]) => [k, [...v]]))); console.log('warn', [...new Set(warn)]);
