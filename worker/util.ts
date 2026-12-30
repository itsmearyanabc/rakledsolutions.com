const IST = 330 * 60_000;
export const DAY = 86_400_000;
/** Day and hour in India, where the business is. */
export const ist = (ts = Date.now()) => { const s = new Date(ts + IST).toISOString(); return { day: s.slice(0, 10), hour: +s.slice(11, 13), text: `${s.slice(0, 10)} ${s.slice(11, 16)}` }; };
export const dayStart = (day: string) => Date.parse(day + 'T00:00:00Z') - IST;
export const addDays = (day: string, n: number) => new Date(Date.parse(day + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const enc = new TextEncoder();
export const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const token = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
/** Compares fixed-length hashes without leaking where they differ. */
export const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
export const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
export const isBot = (ua: string) => !ua || /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|curl|wget|python|httpclient|axios|monitor|scan/i.test(ua);
export const device = (ua: string) => /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? 'Tablet' : /Mobi|iPhone|Android/i.test(ua) ? 'Mobile' : 'Desktop';

const known: [RegExp, string, string][] = [
  [/(^|\.)(chatgpt|openai)\.com$/, 'ChatGPT', 'AI'], [/(^|\.)perplexity\.ai$/, 'Perplexity', 'AI'], [/(^|\.)claude\.ai$/, 'Claude', 'AI'], [/^(gemini|bard)\.google\.com$/, 'Gemini', 'AI'], [/^copilot\.microsoft\.com$/, 'Copilot', 'AI'], [/(^|\.)(grok\.com|x\.ai)$/, 'Grok', 'AI'], [/(^|\.)deepseek\.com$/, 'DeepSeek', 'AI'], [/(^|\.)meta\.ai$/, 'Meta AI', 'AI'],
  [/(^|\.)google\.[a-z.]+$/, 'Google', 'Search'], [/(^|\.)bing\.com$/, 'Bing', 'Search'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo', 'Search'], [/(^|\.)yahoo\.[a-z.]+$/, 'Yahoo', 'Search'], [/(^|\.)yandex\.[a-z.]+$/, 'Yandex', 'Search'], [/(^|\.)ecosia\.org$/, 'Ecosia', 'Search'], [/^search\.brave\.com$/, 'Brave', 'Search'],
  [/(^|\.)(facebook\.com|fb\.me)$/, 'Facebook', 'Social'], [/(^|\.)instagram\.com$/, 'Instagram', 'Social'], [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'LinkedIn', 'Social'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube', 'Social'], [/(^|\.)(whatsapp\.com|wa\.me)$/, 'WhatsApp', 'Social'], [/^(t\.co|x\.com|twitter\.com)$/, 'X', 'Social'], [/(^|\.)pinterest\.[a-z.]+$/, 'Pinterest', 'Social'],
  [/(^|\.)(indiamart|tradeindia|justdial|exportersindia|sulekha)\.com$/, 'Business directory', 'Other'],
];
/** Turns a referrer or campaign tag into a readable source and channel. */
export function source(ref: string, utm: string, ad: boolean): { source: string; channel: string } {
  if (ad) return { source: 'Google Ads', channel: 'Ads' };
  const byHost = (h: string) => { for (const [r, s, c] of known) if (r.test(h)) return { source: s, channel: c }; return null; };
  if (utm) { const u = utm.toLowerCase(); return byHost(u) ?? byHost(u + '.com') ?? { source: utm.slice(0, 40), channel: 'Campaign' }; }
  if (!ref) return { source: 'Direct', channel: 'Direct' };
  let h = ''; try { h = new URL(ref).hostname.toLowerCase().replace(/^www\./, ''); } catch { return { source: 'Direct', channel: 'Direct' }; }
  return byHost(h) ?? { source: h.slice(0, 60), channel: 'Other' };
}

const unhex = (s: string) => new Uint8Array(s.match(/../g)!.map(x => parseInt(x, 16)));
/** Slow hash for passwords, so a stolen database would not reveal them. */
export async function slow(password: string, salt: string) { const k = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: 100_000 }, k, 256)); }
