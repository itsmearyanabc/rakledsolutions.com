import { FT, fit, type Module } from './modules';
const form = document.querySelector<HTMLFormElement>('[data-calc]')!, all: Module[] = JSON.parse(form.dataset.modules!), $ = <T extends HTMLElement>(s: string) => form.querySelector<T>(s)!;
const f = form.elements as any, n = (x: number, d = 0) => x.toLocaleString('en-IN', { maximumFractionDigits: d }), name = (p: number) => 'P' + (p === 1.839 ? '1.8' : p === 1.538 ? '1.5' : p === 6.667 ? '6.67' : p);
let unit = 'ft', chosen = false;
const mm = () => unit === 'ft' ? FT : 1000;
/** Coarsest pitch that still suits the nearest viewer, using one metre per millimetre. */
const best = (l: Module[], metres: number) => [...l].reverse().find(m => m.pitch <= metres) ?? l[0];
function options() { const l = all.filter(m => m.place === f.place.value), b = best(l, (+f.d.value || 1) * mm() / 1000), keep = +f.pitch.value; f.pitch.innerHTML = l.map((m, i) => `<option value="${m.pitch}">${name(m.pitch)}${m === b ? ' (suggested)' : ''}</option>`).join(''); f.pitch.value = String(chosen && l.some(m => m.pitch === keep) ? keep : b.pitch); return l; }
function draw() {
  const l = options(), m = l.find(x => x.pitch === +f.pitch.value)!, w = +f.w.value * mm(), h = +f.h.value * mm(); if (!(w > 0 && h > 0)) return;
  const r = fit(m, w, h), hours = Math.min(24, Math.max(1, +f.hours.value || 8)), size = unit === "ft" ? `${n(r.w / FT, 1)} × ${n(r.h / FT, 1)} ft` : `${n(r.w / 1000, 2)} × ${n(r.h / 1000, 2)} m`, d = (+f.d.value || 0) * mm() / 1000;
  $('[data-head]').textContent = `${name(m.pitch)} ${m.place} screen, ${size}`;
  $('[data-out]').innerHTML = [['Built size', `${n(r.w)} × ${n(r.h)} mm`], ['Area', `${n(r.sqft, 1)} sq ft`], ['Diagonal', `${n(Math.hypot(r.w, r.h) / 25.4)} inches`], ['Resolution', `${r.px[0]} × ${r.px[1]}`], ['Modules', `${n(r.count)} (${r.c} × ${r.r})`], ['Average power', `${n(r.avg / 1000, 2)} kW`], ['Maximum power', `${n(r.max / 1000, 2)} kW`], ['Units a month', n(r.avg / 1000 * hours * 30)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  const s = $('[data-screen]'), k = Math.min(300 / r.w, 190 / r.h); s.style.width = r.w * k + 'px'; s.style.height = r.h * k + 'px'; s.style.setProperty('--dot', Math.max(3, Math.min(14, m.pitch * 1.6)) + 'px'); $('[data-label]').textContent = size;
  $('[data-tip]').textContent = d && d < m.pitch ? `At ${n(d, 1)} metres, the nearest viewer may notice the dots. A finer pitch would look smoother.` : r.px[0] < 320 ? 'This is a low resolution. Use large text and simple pictures, or choose a finer pitch.' : r.px[0] >= 1920 && r.px[1] >= 1080 ? 'This screen can show a full HD picture without scaling it down.' : 'Video will look smooth. Full HD content is scaled to fit this resolution.';
  const text = `${name(m.pitch)} ${m.place} LED screen, ${size} (${n(r.w)} × ${n(r.h)} mm), ${r.px[0]} × ${r.px[1]} pixels, ${n(r.sqft, 1)} sq ft. Nearest viewer ${f.d.value} ${unit === 'ft' ? 'feet' : 'metres'}.`;
  const q = $('[data-calc-quote]'); q.dataset.note = text; q.dataset.product = m.place === 'indoor' ? 'Indoor LED Screen' : 'Outdoor LED Screen'; $<HTMLAnchorElement>('[data-calc-wa]').href = $<HTMLAnchorElement>('[data-calc-wa]').href.split('?')[0] + '?text=' + encodeURIComponent('Hello, please send a price for: ' + text);
}
form.addEventListener('input', e => { const t = e.target as HTMLInputElement; if (t.name === 'pitch') chosen = true; if (t.name === 'place') chosen = false; if (t.name === 'unit') { const k = t.value === 'm' ? 0.3048 : 1 / 0.3048; for (const x of ['w', 'h', 'd']) f[x].value = String(+(+f[x].value * k).toFixed(2)); unit = t.value; $('[data-u]').textContent = unit === 'ft' ? 'feet' : 'metres'; } draw(); });
form.addEventListener('submit', e => e.preventDefault()); draw();
