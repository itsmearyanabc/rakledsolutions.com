import { arm, pass, renew } from './guard';
import { origin, sent, track } from './track';
const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const quote = $<HTMLDialogElement>('#quote')!, menu = $<HTMLDialogElement>('#menu')!, zoom = $<HTMLDialogElement>('#zoom')!;
const seen = () => { try { sessionStorage.setItem('rak-quote', '1'); } catch {} };
/** Buttons on calculators and product pages can fill in part of the quote form. */
const fill = (product?: string, note?: string) => { const f = $<HTMLFormElement>('form', quote)!; const p = f.elements.namedItem('LED Product') as HTMLSelectElement, m = f.elements.namedItem('Project Requirements') as HTMLTextAreaElement; if (product) p.value = product; if (note && (!m.value || m.dataset.auto === '1')) { m.value = note; m.dataset.auto = '1'; } };
document.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  if (t.closest('[data-enquire]')) { menu.close(); const b = t.closest<HTMLElement>('[data-enquire]')!; fill(b.dataset.product, b.dataset.note); quote.showModal(); seen(); track('form_open'); }
  if (t.closest('[data-menu-open]')) menu.showModal();
  if (t.closest('[data-close]') || (t instanceof HTMLDialogElement && t.id !== 'zoom')) t.closest('dialog')?.close();
  if (t.closest('#menu a')) menu.close();
});
// Enquiry popup: once per visit, after the visitor has had time to look around.
if (!/^\/(contact|led-screen-size-calculator)/.test(location.pathname)) setTimeout(() => { let s = null; try { s = sessionStorage.getItem('rak-quote'); } catch {} const typing = document.activeElement?.matches('input,select,textarea'); if (!s && !typing && !document.querySelector('dialog[open]')) { quote.showModal(); seen(); } }, 20000);

// Photo viewer
let set: HTMLAnchorElement[] = [], at = 0;
const view = () => { const a = set[at], i = $<HTMLImageElement>('img', zoom)!; i.src = a.href; i.alt = $('img', a)?.getAttribute('alt') ?? ''; $('[data-count]', zoom)!.textContent = `${at + 1} of ${set.length}`; };
document.querySelectorAll<HTMLElement>('[data-gallery]').forEach(g => { const l = [...g.querySelectorAll<HTMLAnchorElement>('[data-zoom]')]; l.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); set = l; at = i; view(); zoom.showModal(); })); });
const step = (n: number) => { at = (at + n + set.length) % set.length; view(); };
zoom.querySelectorAll<HTMLElement>('[data-step]').forEach(b => b.addEventListener('click', () => step(+b.dataset.step!)));
zoom.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });

// YouTube loads only when someone presses play
document.querySelectorAll<HTMLButtonElement>('[data-yt]').forEach(b => b.addEventListener('click', () => { const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`; f.title = b.dataset.title ?? 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.className = 'aspect-video w-full rounded-xl'; b.replaceWith(f); f.focus(); }));

// Every enquiry goes to our own database, which passes it to the Google Sheet, and to both email inboxes.
const { KEYS } = (window as any).RAK as { KEYS: string[] };
document.querySelectorAll<HTMLFormElement>('form[data-lead]').forEach(form => { form.addEventListener('focusin', () => arm(form), { once: true }); form.addEventListener('submit', async e => {
  e.preventDefault(); const btn = $<HTMLButtonElement>('button', form)!, status = $<HTMLElement>('[data-status]', form)!, label = btn.textContent; const d = new FormData(form); const g = (k: string) => String(d.get(k) ?? '').trim();
  if (d.get('botcheck') || btn.disabled) return; btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = '';
  const say = (t: string, ok: boolean) => { status.textContent = t; status.style.color = ok ? '#0b6b3a' : '#b42318'; };
  const row = form.dataset.lead === 'contact' ? { first_name: g('first_name'), last_name: g('last_name'), company: g('company_name'), phone: g('contact_number'), email: g('email_id'), product: g('products_required'), pincode: g('pincode'), message: g('message') } : { first_name: g('Full Name'), phone: g('Phone Number'), email: g('email'), product: g('LED Product'), message: g('Project Requirements') };
  const save = async () => { const r = await fetch('/api/enquiry', { method: 'POST', body: JSON.stringify({ ...row, guard: await pass(form), form: form.dataset.lead, page: location.pathname, ...origin }), signal: AbortSignal.timeout(20000) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error), { stop: r.status === 422 || r.status === 429 }); return !!j.mail; };
  const mail = async (key: string) => { const b = new FormData(form); b.set('access_key', key); const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: b, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }); const j = await r.json(); if (!r.ok || j.success !== true) throw new Error(j.message); };
  let alerted = false; const saved = await save().then(m => { alerted = m; return null; }, (x: any) => x); renew(form);
  if (saved?.stop) say(saved.message, false);
  else {
    // Web3Forms is the backup: used until our own email alerts work, and whenever our server cannot be reached.
    // The enquiry counts as sent if it reached the database or an inbox, so one service failing never loses a lead.
    const mails = await Promise.allSettled(alerted ? [] : KEYS.map(mail));
    if (!saved || mails.some(r => r.status === 'fulfilled')) { form.reset(); say('Thank you. Your inquiry has been sent and our team will contact you.', true); sent(form.dataset.lead!); thanks(form, row); }
    else say('Your inquiry could not be sent. Please try again, or call +91 7683059089.', false);
  }
  btn.disabled = false; btn.textContent = label;
}); });
/** After sending, offer WhatsApp so an interested visitor can keep talking straight away. */
function thanks(form: HTMLFormElement, r: { first_name: string; product: string }) {
  const wa = $<HTMLAnchorElement>('a[href^="https://wa.me/"]')?.href.split('?')[0]; const box = document.createElement('div'); box.className = 'sent'; box.setAttribute('role', 'status'); box.tabIndex = -1;
  box.innerHTML = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg><h3></h3><p>Your inquiry has been sent and our team will contact you.</p><div><a class="btn btn-royal" target="_blank" rel="noopener">Continue on WhatsApp</a><button type="button" class="btn btn-outline">Send another</button></div>';
  $('h3', box)!.textContent = `Thank you, ${r.first_name}`; const a = $<HTMLAnchorElement>('a', box)!; if (wa) a.href = `${wa}?text=${encodeURIComponent(`Hello, I am ${r.first_name}. I just sent an enquiry on your website${r.product ? ` about ${r.product}` : ''}.`)}`; else a.remove();
  form.hidden = true; form.after(box); box.focus(); $('button', box)!.addEventListener('click', () => { box.remove(); form.hidden = false; });
}

// ---- Motion. Everything is visible without JavaScript, and nothing moves for people who ask for less motion.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const items = document.querySelectorAll<HTMLElement>('main > section:not(:first-child) :is(h2, .prose, article, .card, li:has(> a.group), .table-wrap, .rows > *, details, .tool)');
  const show = (el: HTMLElement, wait = 0) => { io.unobserve(el); el.style.transitionDelay = `${wait}ms`; el.classList.add('in'); setTimeout(() => { el.classList.remove('reveal', 'in'); el.style.transitionDelay = ''; }, 700 + wait); };
  const io = new IntersectionObserver(l => { let n = 0; for (const e of l) if (e.isIntersecting) show(e.target as HTMLElement, Math.min(n++, 5) * 45); else if (e.boundingClientRect.top < 0) show(e.target as HTMLElement); }, { rootMargin: '0px 0px -4% 0px' });
  // Printing, or jumping down the page, must never leave anything hidden.
  const all = () => document.querySelectorAll<HTMLElement>('.reveal:not(.in)').forEach(el => el.classList.remove('reveal')); addEventListener('beforeprint', all);
  let still = 0; addEventListener('scroll', () => { clearTimeout(still); still = window.setTimeout(() => document.querySelectorAll<HTMLElement>('.reveal:not(.in)').forEach(el => { if (el.getBoundingClientRect().top < innerHeight) show(el); }), 120); }, { passive: true });
  // Only things below the first screen are hidden first, so nothing already on screen flickers.
  items.forEach(el => { if (el.getBoundingClientRect().top > innerHeight && !el.closest('dialog') && !el.parentElement!.closest('.reveal')) { el.classList.add('reveal'); io.observe(el); } });
  document.querySelectorAll<HTMLElement>('[data-count-to]').forEach(el => { const to = +el.dataset.countTo!; new IntersectionObserver((l, o) => { if (!l[0].isIntersecting) return; o.disconnect(); const t0 = performance.now(); const f = (t: number) => { const k = Math.min(1, (t - t0) / 1100); el.textContent = Math.round(to * (1 - (1 - k) ** 3)) + '+'; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }).observe(el); });
}
const bar = document.querySelector('header'); if (bar) { const f = () => bar.classList.toggle('scrolled', scrollY > 24); addEventListener('scroll', f, { passive: true }); f(); }
