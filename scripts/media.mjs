// Builds optimised images from the original WordPress uploads.
// usage: node scripts/media.mjs <originals dir> <mediamap.json> [shard] [shards]
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
const [,, SRC, MAP, sh='0', n='1'] = process.argv;
const map = JSON.parse(fs.readFileSync(MAP)); const rel = u => decodeURIComponent(u.split('/uploads/')[1]);
const refs = {}; for (const [u, s] of Object.entries(map)) (refs[rel(s)] ??= new Set()).add(rel(u));
export const slug = p => p.replace(/\.\w+$/, '').normalize('NFKD').replace(/[^\w/-]+/g, '-').replace(/-+/g, '-').toLowerCase();
const out = {}; const ens = f => fs.mkdirSync(path.dirname(f), { recursive: true });
const files = Object.keys(refs).sort().filter((_, i) => i % +n === +sh);
for (const f of files) {
  const file = path.join(SRC, f); if (!fs.existsSync(file) || !fs.statSync(file).size) { console.log('MISSING', f); continue; }
  if (f.endsWith('.pdf')) { const o = 'public/wp-content/uploads/' + f; ens(o); fs.copyFileSync(file, o); continue; }
  if (f.endsWith('.mp4')) continue;
  try {
    const { data, info } = await sharp(file).rotate().toBuffer({ resolveWithObject: true });
    const { width: w, height: h } = info; const widths = [480, 960, 1600].filter(x => x < w); if (widths.length < 3) widths.push(w);
    for (const x of widths) { const o = `public/media/${slug(f)}-${x}.webp`; ens(o); await sharp(data).resize({ width: x }).webp({ quality: 76 }).toFile(o); }
    out[f] = { w, h, widths };
    for (const v of new Set([f, ...refs[f]])) { // keep every old image address alive
      const o = 'public/wp-content/uploads/' + v; ens(o); const m = v !== f && v.match(/-(\d+)x(\d+)\.\w+$/);
      let s = sharp(data).resize(m ? { width: +m[1], height: +m[2], fit: 'cover' } : { width: 1920, withoutEnlargement: true });
      const e = path.extname(v).toLowerCase();
      s = e === '.png' ? s.png({ palette: true, quality: 85 }) : e === '.webp' ? s.webp({ quality: 80 }) : e === '.avif' ? s.avif({ quality: 55 }) : s.jpeg({ quality: 80, mozjpeg: true });
      await s.toFile(o);
    }
  } catch (e) { console.log('ERR', f, e.message); }
}
fs.writeFileSync(`src/data/media.${sh}.json`, JSON.stringify(out)); console.log('shard', sh, Object.keys(out).length);
