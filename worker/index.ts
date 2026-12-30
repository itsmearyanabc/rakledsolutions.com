import { STATUSES, Store, type Lead } from './store'; import { clean, device, isBot, ist, source } from './util';
export { Store };
interface Env { ASSETS: Fetcher; STORE: DurableObjectNamespace<Store>; ADMIN_PASSWORD?: string }
const json = (b: unknown, status = 200, h: Record<string, string> = {}) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff', ...h } });
const HITS = ['view', 'missing', 'call', 'whatsapp', 'email', 'social', 'form_open', 'form_start'], COOKIE = '__Host-rak_admin', MIN = 12;
const path = (v: unknown) => { const p = clean(v, 160); return /^\/[\w\-/.%~+]*$/.test(p) ? p : '/'; };
const body = async (r: Request) => { if (+(r.headers.get('content-length') ?? 0) > 16_384) return null; const t = await r.text(); if (t.length > 16_384) return null; try { const j = JSON.parse(t); return j && typeof j === 'object' && !Array.isArray(j) ? j as Record<string, any> : null; } catch { return null; } };

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url), p = url.pathname; if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      const store = env.STORE.get(env.STORE.idFromName('main'), { locationHint: 'apac' });
      const ip = req.headers.get('cf-connecting-ip') ?? '', ua = clean(req.headers.get('user-agent'), 300), cf = (req.cf ?? {}) as any;
      const country = clean(cf.country, 2), city = clean(cf.city, 60), dev = device(ua);
      // Browsers send Origin on every POST, so another website cannot post here for a visitor.
      if (req.method === 'POST') { let h = ''; try { h = new URL(req.headers.get('origin') ?? '').host; } catch {} if (h !== url.host) return json({ error: 'Not allowed' }, 403); }

      if (p === '/api/hit' && req.method === 'POST') {
        const b = await body(req); if (!b || isBot(ua) || !HITS.includes(b.t)) return new Response(null, { status: 204 });
        ctx.waitUntil(store.hit({ type: b.t, path: path(b.p), ip, ua, ...source(clean(b.r, 300), clean(b.u, 40), !!b.a), landing: !!b.l, device: dev, country, city })); return new Response(null, { status: 204 });
      }
      if (p === '/api/enquiry' && req.method === 'POST') {
        const b = await body(req); if (!b) return json({ error: 'That did not work. Please try again.' }, 400); if (b.botcheck) return json({ ok: true });
        const l = lead(b); const bad = check(l); if (bad) return json({ error: bad }, 422);
        const links = (l.message.match(/https?:\/\/|www\.|\[url/gi) ?? []).length;
        const src = source(clean(b.ref, 300), clean(b.utm, 40), !!b.ad).source;
        const r = await store.enquiry({ ...l, form: b.form === 'contact' ? 'Contact page' : 'Quote form', page: path(b.page), landing: path(b.landing), source: src, country, city, device: dev, status: links > 2 ? 'Spam' : 'New' }, ip, ua);
        if (!r.ok) return json({ error: 'Too many enquiries were sent. Please call us instead.' }, 429);
        if (links <= 2 && !('twin' in r)) ctx.waitUntil(store.push(r.id)); return json({ ok: true, id: r.id });
      }
      if (!p.startsWith('/api/admin/')) return json({ error: 'Not found' }, 404);

      // ---- Admin panel
      const pw = env.ADMIN_PASSWORD ?? '', ready = pw.length >= MIN, tok = (req.headers.get('cookie') ?? '').match(new RegExp(`(?:^|; )${COOKIE}=([a-f0-9]{64})`))?.[1] ?? '', a = p.slice(11), post = req.method === 'POST';
      const cookie = (v: string, age: number) => ({ 'Set-Cookie': `${COOKIE}=${v}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict` });
      if (a === 'login' && post) {
        if (!ready) return json({ error: 'setup' }, 503); const b = await body(req);
        const r = await store.login(String(b?.password ?? '').slice(0, 200), pw, ip, dev, [city, country].filter(Boolean).join(', '), !!b?.keep);
        return r.ok ? json({ ok: true }, 200, cookie(r.token, r.age)) : json({ error: r.locked ? 'Too many wrong passwords. Wait 15 minutes and try again.' : 'That password is not correct.' }, r.locked ? 429 : 401);
      }
      const signedIn = ready && await store.session(tok, pw);
      if (a === 'me') return json({ ready, short: !!pw && !ready, signedIn });
      if (!signedIn) return json({ error: 'Please sign in.' }, 401);
      const q = url.searchParams, days = [1, 7, 30, 90, 365].includes(+q.get('days')!) ? +q.get('days')! : 7, id = Math.trunc(+(q.get('id') ?? 0)) || 0;
      if (!post) switch (a) {
        case 'overview': return json(await store.overview(days));
        case 'live': return json({ live: await store.live(), fresh: await store.fresh() });
        case 'leads': return json(await store.leads(clean(q.get('q'), 80), clean(q.get('status'), 20), Math.max(0, Math.trunc(+(q.get('offset') ?? 0)) || 0)));
        case 'lead': return json(await store.lead(id));
        case 'pages': return json(await store.pages(days));
        case 'sheet': return json(await store.sheetState());
        case 'security': return json(await store.security());
        case 'leads.csv': return csv((await store.leads(clean(q.get('q'), 80), clean(q.get('status'), 20), 0, 20_000)).leads);
      } else {
        const b = (await body(req)) ?? {};
        switch (a) {
          case 'logout': await store.logout(tok, !!b.all); return json({ ok: true }, 200, cookie('', 0));
          case 'edit': {
            const f: any = {}; if (b.status !== undefined) { if (!STATUSES.includes(b.status)) return json({ error: 'Unknown status' }, 400); f.status = b.status; }
            if (b.notes !== undefined) f.notes = clean(b.notes, 4000); if (b.followup !== undefined) { if (b.followup && !/^\d{4}-\d\d-\d\d$/.test(b.followup)) return json({ error: 'Unknown date' }, 400); f.followup = b.followup; }
            return json(await store.edit(id, f));
          }
          case 'add': {
            const l = lead(b); if (!l.first_name || l.phone.replace(/\D/g, '').length < 10) return json({ error: 'Add a name and a phone number with at least 10 digits.' }, 422);
            const n = await store.add({ ...l, form: 'Added by hand', page: '', landing: '', source: clean(b.source, 40) || 'Phone call', country: '', city: clean(b.city, 60), device: '', status: 'New' }); return json(await store.push(n));
          }
          case 'delete': await store.remove(id); return json({ ok: true });
          case 'resend': return json(await store.push(id, true));
          case 'resend-all': return json(await store.resendAll());
          case 'sheet-test': return json(await store.testSheet());
          case 'sheet': {
            const f: any = {}; if (b.on !== undefined) f.on = !!b.on;
            if (b.url !== undefined) { const u = clean(b.url, 400); if (u && !/^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/s\/[\w-]+\/exec$/.test(u)) return json({ error: 'Paste the web app link from Apps Script. It starts with https://script.google.com/macros/s/ and ends with /exec.' }, 422); f.url = u; }
            if (b.view !== undefined) { const u = clean(b.view, 400); if (u && !/^https:\/\/docs\.google\.com\/spreadsheets\//.test(u)) return json({ error: 'Paste the address of the Google Sheet. It starts with https://docs.google.com/spreadsheets/.' }, 422); f.view = u; }
            return json(await store.saveSheet(f));
          }
        }
      }
      return json({ error: 'Not found' }, 404);
    } catch (e) { console.error(e); return json({ error: 'Something went wrong. Please try again.' }, 500); }
  },
};
type Fields = Pick<Lead, 'first_name' | 'last_name' | 'company' | 'phone' | 'email' | 'product' | 'pincode' | 'message'>;
const lead = (b: Record<string, any>): Fields => ({ first_name: clean(b.first_name, 100), last_name: clean(b.last_name, 100), company: clean(b.company, 120), phone: clean(b.phone, 25), email: clean(b.email, 150), product: clean(b.product, 100), pincode: clean(b.pincode, 12), message: clean(b.message, 3000) });
const check = (l: Fields) => { const d = l.phone.replace(/\D/g, '').length; return !l.first_name ? 'Please enter your name.' : d < 10 || d > 15 ? 'Please enter a valid contact number.' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.email) ? 'Please enter a valid email address.' : ''; };
function csv(l: any[]) {
  const cols: [string, (r: any) => string][] = [['No', r => String(r.id)], ['Received', r => ist(r.ts).text], ['Status', r => r.status], ['First name', r => r.first_name], ['Last name', r => r.last_name], ['Company', r => r.company], ['Phone', r => r.phone], ['Email', r => r.email], ['Product', r => r.product], ['Pincode', r => r.pincode], ['Message', r => r.message], ['Notes', r => r.notes], ['Follow up', r => r.followup], ['Source', r => r.source], ['Page', r => r.page], ['City', r => r.city], ['Country', r => r.country], ['Form', r => r.form], ['Google Sheet', r => r.sheet]];
  const cell = (s: string) => { s = s ?? ''; if (/^[=@\t]/.test(s) || (/^[+-]/.test(s) && !/^\+?[\d ()-]+$/.test(s))) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  return new Response('\ufeff' + [cols.map(c => cell(c[0])), ...l.map(r => cols.map(c => cell(c[1](r))))].map(r => r.join(',')).join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="rak-led-enquiries-${ist().day}.csv"`, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
