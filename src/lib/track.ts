// First-party visit counting. No cookies and no personal details: see worker/store.ts for how visitors are counted.
const box = (s: () => Storage) => ({ get: (k: string) => { try { return s().getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { s().setItem(k, v); } catch {} } });
const visit = box(() => sessionStorage), device = box(() => localStorage);
const off = device.get('rak-skip') === '1' || (navigator as any).webdriver;
const send = (d: object) => { if (off) return; const b = JSON.stringify({ p: location.pathname, ...d }); if (!navigator.sendBeacon?.('/api/hit', b)) fetch('/api/hit', { method: 'POST', body: b, keepalive: true }).catch(() => {}); };
const q = new URLSearchParams(location.search); let ref = ''; try { if (document.referrer && new URL(document.referrer).host !== location.host) ref = document.referrer.slice(0, 300); } catch {}
/** Where this visit started, kept until the tab closes so an enquiry can say how the person found the site. */
type From = { ref: string; utm: string; ad: boolean; landing: string };
let from: From | null = null; try { from = JSON.parse(visit.get('rak-from') ?? 'null'); } catch {}
const landing = !from; if (!from) { from = { ref, utm: (q.get('utm_source') ?? '').slice(0, 40), ad: q.has('gclid') || q.has('gbraid') || q.has('wbraid'), landing: location.pathname }; visit.set('rak-from', JSON.stringify(from)); }
export const origin = from;
const ga = (name: string, d: object = {}) => (window as any).gtag?.('event', name, d);
export const track = (t: string) => send({ t });
export const sent = (form: string) => ga('generate_lead', { form });
send({ t: document.documentElement.dataset.missing !== undefined ? 'missing' : 'view', ...(landing ? { l: 1, r: from.ref, u: from.utm, a: from.ad } : {}) });

const wa = `Hello RAK LED Solutions, I am interested in: ${document.querySelector('h1')?.textContent?.trim() ?? 'LED displays'}`;
document.querySelectorAll<HTMLAnchorElement>('a[href^="https://wa.me/"]').forEach(a => { if (!a.search) a.href += '?text=' + encodeURIComponent(location.pathname === '/' ? 'Hello RAK LED Solutions, I would like to know more about your LED displays.' : wa); });
document.addEventListener('click', e => {
  const h = (e.target as HTMLElement).closest('a')?.getAttribute('href') ?? '';
  const t = h.startsWith('tel:') ? 'call' : h.startsWith('https://wa.me/') ? 'whatsapp' : h.startsWith('mailto:') ? 'email' : /^https:\/\/(www\.)?(facebook|instagram|linkedin|youtube)\.com\//.test(h) ? 'social' : '';
  if (t) { track(t); ga('contact', { method: t }); }
}, { capture: true });
const begun = new WeakSet<Element>();
document.addEventListener('input', e => { const f = (e.target as HTMLElement).closest('form[data-lead]'); if (f && !begun.has(f)) { begun.add(f); track('form_start'); } });
