const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const quote = $<HTMLDialogElement>('#quote')!, menu = $<HTMLDialogElement>('#menu')!, zoom = $<HTMLDialogElement>('#zoom')!;
const seen = () => { try { sessionStorage.setItem('rak-quote', '1'); } catch {} };
document.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  if (t.closest('[data-enquire]')) { menu.close(); quote.showModal(); seen(); }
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

// Enquiries go to both email inboxes and the Google Sheet, exactly like the old site
const { KEYS, SHEET } = (window as any).RAK as { KEYS: string[]; SHEET: string };
document.querySelectorAll<HTMLFormElement>('form[data-lead]').forEach(form => form.addEventListener('submit', async e => {
  e.preventDefault(); const btn = $<HTMLButtonElement>('button', form)!, status = $<HTMLElement>('[data-status]', form)!, label = btn.textContent; const d = new FormData(form); const g = (k: string) => String(d.get(k) ?? '');
  if (d.get('botcheck')) return; btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = '';
  const mail = async (key: string) => { const b = new FormData(form); b.set('access_key', key); const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: b, headers: { Accept: 'application/json' } }); const j = await r.json(); if (!r.ok || j.success !== true) throw new Error(j.message); };
  const row = form.dataset.lead === 'contact' ? Object.fromEntries(['first_name', 'last_name', 'company_name', 'contact_number', 'email_id', 'products_required', 'pincode', 'message'].map(k => [k, g(k)])) : { first_name: g('Full Name'), last_name: '', company_name: '', contact_number: g('Phone Number'), email_id: g('email'), products_required: g('LED Product'), pincode: '', message: g('Project Requirements') };
  const sent = await Promise.allSettled(KEYS.map(mail)); const ok = sent.some(r => r.status === 'fulfilled');
  if (ok) { await fetch(SHEET, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(row) }).catch(() => {}); form.reset(); status.textContent = 'Thank you. Your inquiry has been sent and our team will contact you.'; status.style.color = '#0b6b3a'; }
  else { status.textContent = 'Your inquiry could not be sent. Please try again, or call +91 7683059089.'; status.style.color = '#b42318'; }
  btn.disabled = false; btn.textContent = label;
}));
