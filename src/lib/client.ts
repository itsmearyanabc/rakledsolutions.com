import { origin, sent, track } from './track';
const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const quote = $<HTMLDialogElement>('#quote')!, menu = $<HTMLDialogElement>('#menu')!, zoom = $<HTMLDialogElement>('#zoom')!;
const seen = () => { try { sessionStorage.setItem('rak-quote', '1'); } catch {} };
document.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  if (t.closest('[data-enquire]')) { menu.close(); quote.showModal(); seen(); track('form_open'); }
  if (t.closest('[data-menu-open]')) menu.showModal();
  if (t.closest('[data-close]') || (t instanceof HTMLDialogElement && t.id !== 'zoom')) t.closest('dialog')?.close();
  if (t.closest('#menu a')) menu.close();
});
// Enquiry popup: once per visit, after the visitor has had time to look around.
if (!location.pathname.startsWith('/contact')) setTimeout(() => { let s = null; try { s = sessionStorage.getItem('rak-quote'); } catch {} const typing = document.activeElement?.matches('input,select,textarea'); if (!s && !typing && !document.querySelector('dialog[open]')) { quote.showModal(); seen(); } }, 20000);

// Photo viewer
let set: HTMLAnchorElement[] = [], at = 0;
const show = () => { const a = set[at], i = $<HTMLImageElement>('img', zoom)!; i.src = a.href; i.alt = $('img', a)?.getAttribute('alt') ?? ''; $('[data-count]', zoom)!.textContent = `${at + 1} of ${set.length}`; };
document.querySelectorAll<HTMLElement>('[data-gallery]').forEach(g => { const l = [...g.querySelectorAll<HTMLAnchorElement>('[data-zoom]')]; l.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); set = l; at = i; show(); zoom.showModal(); })); });
const step = (n: number) => { at = (at + n + set.length) % set.length; show(); };
zoom.querySelectorAll<HTMLElement>('[data-step]').forEach(b => b.addEventListener('click', () => step(+b.dataset.step!)));
zoom.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });

// YouTube loads only when someone presses play
document.querySelectorAll<HTMLButtonElement>('[data-yt]').forEach(b => b.addEventListener('click', () => { const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`; f.title = b.dataset.title ?? 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.className = 'aspect-video w-full rounded-xl'; b.replaceWith(f); f.focus(); }));

// Every enquiry goes to our own database, which passes it to the Google Sheet, and to both email inboxes.
const { KEYS } = (window as any).RAK as { KEYS: string[] };
document.querySelectorAll<HTMLFormElement>('form[data-lead]').forEach(form => form.addEventListener('submit', async e => {
  e.preventDefault(); const btn = $<HTMLButtonElement>('button', form)!, status = $<HTMLElement>('[data-status]', form)!, label = btn.textContent; const d = new FormData(form); const g = (k: string) => String(d.get(k) ?? '').trim();
  if (d.get('botcheck') || btn.disabled) return; btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = '';
  const say = (t: string, ok: boolean) => { status.textContent = t; status.style.color = ok ? '#0b6b3a' : '#b42318'; };
  const row = form.dataset.lead === 'contact' ? { first_name: g('first_name'), last_name: g('last_name'), company: g('company_name'), phone: g('contact_number'), email: g('email_id'), product: g('products_required'), pincode: g('pincode'), message: g('message') } : { first_name: g('Full Name'), phone: g('Phone Number'), email: g('email'), product: g('LED Product'), message: g('Project Requirements') };
  const save = async () => { const r = await fetch('/api/enquiry', { method: 'POST', body: JSON.stringify({ ...row, form: form.dataset.lead, page: location.pathname, ...origin }), signal: AbortSignal.timeout(20000) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error), { stop: r.status === 422 || r.status === 429 }); };
  const mail = async (key: string) => { const b = new FormData(form); b.set('access_key', key); const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: b, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }); const j = await r.json(); if (!r.ok || j.success !== true) throw new Error(j.message); };
  const saved = await save().then(() => null, (x: any) => x);
  if (saved?.stop) say(saved.message, false);
  else {
    // The enquiry counts as sent if it reached the database or an inbox, so one service failing never loses a lead.
    const mails = await Promise.allSettled(KEYS.map(mail));
    if (!saved || mails.some(r => r.status === 'fulfilled')) { form.reset(); say('Thank you. Your inquiry has been sent and our team will contact you.', true); sent(form.dataset.lead!); }
    else say('Your inquiry could not be sent. Please try again, or call +91 7683059089.', false);
  }
  btn.disabled = false; btn.textContent = label;
}));
