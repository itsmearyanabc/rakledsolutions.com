// Cloudflare Turnstile: loads only when someone starts a form, and stays invisible unless Cloudflare is unsure.
let key: Promise<string> | null = null, api: Promise<any> | null = null;
const getKey = () => key ??= fetch('/api/guard').then(r => r.json()).then(j => j.key || '').catch(() => '');
const load = () => api ??= new Promise((ok, no) => { (window as any).rakGuard = () => ok((window as any).turnstile); const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=rakGuard'; s.async = true; s.onerror = () => { api = null; no(new Error('blocked')); }; document.head.append(s); });
type Slot = { token: string; id?: string; failed: boolean; ask: boolean; wait?: Promise<void> }; const slots = new WeakMap<HTMLElement, Slot>();
/** Prepares the check inside a form. Safe to call many times. */
export function arm(form: HTMLElement): Promise<void> {
  const had = slots.get(form); if (had) return had.wait!; const s: Slot = { token: '', failed: false, ask: false }; slots.set(form, s);
  return s.wait = (async () => { const k = await getKey(); if (!k) return; try { const t = await load(); const box = document.createElement('div'); (form.querySelector('[data-guard]') ?? form).append(box); s.id = t.render(box, { sitekey: k, appearance: 'interaction-only', theme: 'light', 'before-interactive-callback': () => { s.ask = true; }, callback: (v: string) => { s.token = v; s.ask = false; }, 'expired-callback': () => { s.token = ''; }, 'error-callback': () => { s.failed = true; return true; } }); } catch { s.failed = true; } })();
}
/** The one-time token for this form, or an empty string when the check is off or cannot load. If Cloudflare shows its box, the visitor is asked to tick it, so a real enquiry is never sent unchecked and filed as spam. */
export async function pass(form: HTMLElement): Promise<string> { await arm(form); if (!await getKey()) return ''; const s = slots.get(form)!; for (let i = 0; i < 100 && !s.token && !s.failed && !s.ask; i++) await new Promise(r => setTimeout(r, 100)); if (s.ask) { form.querySelector('[data-guard]')?.scrollIntoView({ block: 'center' }); throw Object.assign(new Error('Please tick the "Verify you are human" box, then press the button again.'), { stop: true }); } const t = s.token; s.token = ''; return t; }
export function renew(form: HTMLElement) { const s = slots.get(form); if (s?.id && !s.ask) (window as any).turnstile?.reset(s.id); }
