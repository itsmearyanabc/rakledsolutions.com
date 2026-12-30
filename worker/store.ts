import { DurableObject } from 'cloudflare:workers';
import { DAY, addDays, dayStart, ist, same, sha, slow, token } from './util'; import { isEmail, leadMail, noticeMail, resetMail, send, type Mailer } from './mail';

/** The sheet the old WordPress forms already wrote to. The admin panel can point to another one. */
export const DEFAULT_SHEET = 'https://script.google.com/macros/s/AKfycbynFLVy4a63cbpynXj7vpg7pKBQsODSYvXiKOMwFS49e9oWFwfD_FvdBNSeGlKFUT-N/exec';
export const STATUSES = ['New', 'Contacted', 'Quoted', 'Won', 'Lost', 'Spam'];
const KEEP_EVENTS = 120, RETRY = [1, 5, 30, 120, 720], CLICKS = ['call', 'whatsapp', 'email', 'social', 'form_open', 'form_start', 'form_sent'] as const;
export type Hit = { type: string; path: string; ip: string; ua: string; source: string; channel: string; landing: boolean; device: string; country: string; city: string };
export type Lead = { form: string; first_name: string; last_name: string; company: string; phone: string; email: string; product: string; pincode: string; message: string; page: string; landing: string; source: string; country: string; city: string; device: string; status: string };
type Count = Record<string, number>;
type Stats = { visitors: number; views: number; visits: number; c: Count; hv: number[]; hp: number[]; hc: number[]; hw: number[]; pages: Record<string, [number, number, number]>; sources: Count; channels: Count; devices: Count; countries: Count; cities: Count; missing: Count };
const blank = (): Stats => ({ visitors: 0, views: 0, visits: 0, c: {}, hv: Array(24).fill(0), hp: Array(24).fill(0), hc: Array(24).fill(0), hw: Array(24).fill(0), pages: {}, sources: {}, channels: {}, devices: {}, countries: {}, cities: {}, missing: {} });
const up = (o: Count, k: string, n = 1) => { if (k) o[k] = (o[k] ?? 0) + n; };
const top = (o: Count, n: number) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);

export class Store extends DurableObject<{ EMAIL?: Mailer }> {
  sql: SqlStorage; hits = new Map<string, number[]>(); busy = new Set<number>(); salt: { day: string; v: string } | null = null;
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never); this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, ts INTEGER, day TEXT, hour INTEGER, type TEXT, path TEXT, visitor TEXT, source TEXT, channel TEXT, landing INTEGER, device TEXT, country TEXT, city TEXT);
      CREATE INDEX IF NOT EXISTS events_day ON events(day); CREATE INDEX IF NOT EXISTS events_ts ON events(ts);
      CREATE TABLE IF NOT EXISTS days(day TEXT PRIMARY KEY, stats TEXT);
      CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, day TEXT, form TEXT, first_name TEXT, last_name TEXT, company TEXT, phone TEXT, email TEXT, product TEXT, pincode TEXT, message TEXT, page TEXT, landing TEXT, source TEXT, country TEXT, city TEXT, device TEXT, status TEXT, notes TEXT DEFAULT '', followup TEXT DEFAULT '', updated INTEGER, sheet TEXT DEFAULT 'waiting', sheet_note TEXT DEFAULT '', sheet_tries INTEGER DEFAULT 0, sheet_next INTEGER DEFAULT 0);
      CREATE INDEX IF NOT EXISTS leads_day ON leads(day); CREATE INDEX IF NOT EXISTS leads_sheet ON leads(sheet);
      CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
      CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, created INTEGER, expires INTEGER, pw TEXT, device TEXT, place TEXT);
      CREATE TABLE IF NOT EXISTS logins(id INTEGER PRIMARY KEY, ts INTEGER, ok INTEGER, ip TEXT, device TEXT, place TEXT);
      CREATE TABLE IF NOT EXISTS resets(hash TEXT PRIMARY KEY, created INTEGER, expires INTEGER);`);
    const have = new Set(this.rows('PRAGMA table_info(leads)').map(r => r.name));
    for (const [c, t] of [['mail', "TEXT DEFAULT 'off'"], ['mail_note', "TEXT DEFAULT ''"], ['mail_tries', 'INTEGER DEFAULT 0'], ['mail_next', 'INTEGER DEFAULT 0']]) if (!have.has(c)) this.sql.exec(`ALTER TABLE leads ADD COLUMN ${c} ${t}`);
  }
  rows<T = any>(q: string, ...a: any[]) { return this.sql.exec(q, ...a).toArray() as T[]; }
  get(key: string, d = '') { return (this.rows('SELECT value FROM settings WHERE key=?', key)[0]?.value as string) ?? d; }
  set(key: string, v: string) { this.sql.exec('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, v); }
  secret(key: string) { let v = this.get(key); if (!v) { v = token(); this.set(key, v); } return v; }

  // ---- Visitors. IP addresses are never stored: they are mixed with a random value that is thrown away each day.
  async visitor(ip: string, ua: string) {
    const { day } = ist();
    if (this.salt?.day !== day) { let v = this.get('salt:' + day); if (!v) { v = token(16); this.set('salt:' + day, v); this.sql.exec("DELETE FROM settings WHERE key LIKE 'salt:%' AND key<>?", 'salt:' + day); } this.salt = { day, v }; }
    return (await sha(`${this.salt.v}|${ip}|${ua}`)).slice(0, 16);
  }
  limited(key: string, max: number, ms: number) {
    const now = Date.now(); const l = (this.hits.get(key) ?? []).filter(t => t > now - ms); if (l.length >= max) return true;
    l.push(now); if (this.hits.size > 5000) this.hits.clear(); this.hits.set(key, l); return false;
  }
  async hit(h: Hit) {
    const v = await this.visitor(h.ip, h.ua); if (this.limited('h' + v, 60, 60_000)) return;
    const ts = Date.now(), t = ist(ts);
    this.sql.exec('INSERT INTO events(ts,day,hour,type,path,visitor,source,channel,landing,device,country,city) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', ts, t.day, t.hour, h.type, h.path, v, h.source, h.channel, h.landing ? 1 : 0, h.device, h.country, h.city);
    await this.schedule();
  }
  compute(day: string): Stats {
    const s = blank(), seen = new Set<string>(), seenPage = new Set<string>();
    for (const e of this.sql.exec('SELECT * FROM events WHERE day=? ORDER BY id', day) as Iterable<any>) {
      if (e.type === 'missing') { up(s.missing, e.path); continue; }
      if (e.type === 'view') {
        s.views++; s.hp[e.hour]++; const p = (s.pages[e.path] ??= [0, 0, 0]); p[0]++;
        if (!seenPage.has(e.visitor + e.path)) { seenPage.add(e.visitor + e.path); p[1]++; }
        if (!seen.has(e.visitor)) { seen.add(e.visitor); s.visitors++; s.hv[e.hour]++; up(s.devices, e.device); up(s.countries, e.country); up(s.cities, e.city); }
        if (e.landing) { s.visits++; up(s.sources, e.source); up(s.channels, e.channel); }
      } else { up(s.c, e.type); if (e.type === 'call') s.hc[e.hour]++; if (e.type === 'whatsapp') s.hw[e.hour]++; if (e.type === 'form_sent') (s.pages[e.path] ??= [0, 0, 0])[2]++; }
    }
    return s;
  }
  stats(day: string): Stats {
    if (day >= ist().day) return this.compute(day);
    const r = this.rows('SELECT stats FROM days WHERE day=?', day)[0]; if (r) return JSON.parse(r.stats);
    const s = this.compute(day); this.sql.exec('INSERT OR REPLACE INTO days VALUES(?,?)', day, JSON.stringify(s)); return s;
  }
  first() { return this.get('first_day') || (() => { const d = this.rows('SELECT MIN(day) d FROM events')[0]?.d as string; if (d) this.set('first_day', d); return d || ist().day; })(); }
  merge(from: string, to: string) {
    const first = this.first(), sum = blank(), list: { day: string; visitors: number; views: number; calls: number; whatsapp: number; enquiries: number }[] = [];
    const leads = Object.fromEntries(this.rows("SELECT day, COUNT(*) n FROM leads WHERE day>=? AND day<=? AND status<>'Spam' GROUP BY day", from, to).map(r => [r.day, r.n]));
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const s = d < first ? blank() : this.stats(d);
      list.push({ day: d, visitors: s.visitors, views: s.views, calls: s.c.call ?? 0, whatsapp: s.c.whatsapp ?? 0, enquiries: leads[d] ?? 0 });
      sum.visitors += s.visitors; sum.views += s.views; sum.visits += s.visits;
      for (const k of ['hv', 'hp', 'hc', 'hw'] as const) s[k].forEach((n, i) => sum[k][i] += n);
      for (const k of ['c', 'sources', 'channels', 'devices', 'countries', 'cities', 'missing'] as const) for (const [x, n] of Object.entries(s[k])) up(sum[k], x, n);
      for (const [p, v] of Object.entries(s.pages)) { const t = (sum.pages[p] ??= [0, 0, 0]); v.forEach((n, i) => t[i] += n); }
    }
    return { sum, list, enquiries: list.reduce((a, d) => a + d.enquiries, 0) };
  }
  live() { return this.rows("SELECT COUNT(DISTINCT visitor) n FROM events WHERE ts>? AND type='view'", Date.now() - 5 * 60_000)[0].n as number; }
  overview(n: number) {
    const now = ist(), from = addDays(now.day, 1 - n), cur = this.merge(from, now.day), pre = this.merge(addDays(from, -n), addDays(from, -1)); const s = cur.sum, p = pre.sum;
    const tot = (x: Stats, e: number) => ({ visitors: x.visitors, views: x.views, enquiries: e, calls: x.c.call ?? 0, whatsapp: x.c.whatsapp ?? 0 });
    const cut = (a: number[]) => a.slice(0, now.hour + 1).reduce((x, y) => x + y, 0);
    // Today is compared with yesterday up to the same hour, so a morning never looks like a drop.
    const before = n === 1 ? { visitors: cut(p.hv), views: cut(p.hp), calls: cut(p.hc), whatsapp: cut(p.hw), enquiries: this.rows("SELECT COUNT(*) n FROM leads WHERE ts>=? AND ts<=? AND status<>'Spam'", dayStart(from) - DAY, Date.now() - DAY)[0].n } : tot(p, pre.enquiries);
    return {
      n, today: now.day, hour: now.hour, since: this.first(), hasBefore: this.first() < from, live: this.live(), total: tot(s, cur.enquiries), before, days: cur.list, hours: { visitors: s.hv, views: s.hp, calls: s.hc, whatsapp: s.hw, enquiries: n === 1 ? this.rows("SELECT ts FROM leads WHERE day=? AND status<>'Spam'", now.day).reduce((a, r) => (a[ist(r.ts).hour]++, a), Array(24).fill(0)) : [] },
      funnel: [['Visitors', s.visitors], ['Started a form', s.c.form_start ?? 0], ['Sent an enquiry', s.c.form_sent ?? 0]],
      sources: top(s.sources, 8), channels: top(s.channels, 8), devices: top(s.devices, 3), countries: top(s.countries, 8), cities: top(s.cities, 8),
      pages: Object.entries(s.pages).sort((a, b) => b[1][0] - a[1][0]).slice(0, 8),
      recent: this.rows("SELECT id,ts,first_name,last_name,product,city,status FROM leads WHERE status<>'Spam' ORDER BY id DESC LIMIT 6"),
      due: this.rows("SELECT id,first_name,last_name,phone,followup,status FROM leads WHERE followup<>'' AND followup<=? AND status NOT IN ('Won','Lost','Spam') ORDER BY followup LIMIT 8", now.day),
      waiting: this.rows("SELECT COUNT(*) n FROM leads WHERE sheet IN ('failed','unclear')")[0].n, fresh: this.fresh(), setup: { alerts: this.mailReady(), recovery: !!this.get('recovery'), sheet: JSON.parse(this.get('sheet_test', 'null'))?.state === 'sent' || this.rows("SELECT 1 FROM leads WHERE sheet='sent' LIMIT 1").length > 0 },
    };
  }
  fresh() { return this.rows("SELECT COUNT(*) n FROM leads WHERE status='New'")[0].n as number; }
  pages(n: number) { const d = ist().day, m = this.merge(addDays(d, 1 - n), d).sum; return { pages: Object.entries(m.pages).map(([p, v]) => [p, ...v]), missing: top(m.missing, 30), channels: top(m.channels, 8), sources: top(m.sources, 30), visits: m.visits }; }

  // ---- Enquiries
  async enquiry(l: Lead, ip: string, ua: string) {
    const v = await this.visitor(ip, ua); if (this.limited('e' + v, 6, 10 * 60_000)) return { ok: false as const, limited: true };
    const ts = Date.now(); const twin = this.rows('SELECT id FROM leads WHERE phone=? AND message=? AND ts>?', l.phone, l.message, ts - 120_000)[0]; if (twin) return { ok: true as const, id: twin.id as number, twin: true };
    const id = this.add(l, ts); await this.hit({ type: 'form_sent', path: l.page || '/', ip, ua, source: l.source, channel: '', landing: false, device: l.device, country: l.country, city: l.city });
    return { ok: true as const, id };
  }
  add(l: Lead, ts = Date.now()) {
    const k = ['form', 'first_name', 'last_name', 'company', 'phone', 'email', 'product', 'pincode', 'message', 'page', 'landing', 'source', 'country', 'city', 'device', 'status'] as const;
    const off = l.status === 'Spam' || this.get('sheet_on', '1') !== '1';
    const quiet = l.status === 'Spam' || l.form === 'Added by hand' || !this.alertTo().length;
    return this.rows(`INSERT INTO leads(ts,day,updated,sheet,sheet_next,mail,mail_next,${k.join(',')}) VALUES(?,?,?,?,?,?,?,${k.map(() => '?').join(',')}) RETURNING id`, ts, ist(ts).day, ts, off ? 'off' : 'waiting', ts + 60_000, quiet ? 'off' : 'waiting', ts + 60_000, ...k.map(x => l[x] ?? ''))[0].id as number;
  }
  where(q: string, status: string) {
    const w: string[] = [], a: string[] = [];
    if (status === 'Follow up') { w.push("followup<>'' AND status NOT IN ('Won','Lost','Spam')"); } else if (STATUSES.includes(status)) { w.push('status=?'); a.push(status); } else w.push("status<>'Spam'");
    if (q) { const s = '%' + q.replace(/[\\%_]/g, c => '\\' + c) + '%'; const f = ["first_name||' '||last_name", 'company', 'phone', 'email', 'product', 'message', 'city', 'notes', 'source']; w.push('(' + f.map(x => `${x} LIKE ? ESCAPE '\\'`).join(' OR ') + ')'); a.push(...f.map(() => s)); }
    return { w: w.join(' AND '), a };
  }
  leads(q: string, status: string, offset: number, limit = 50) {
    const { w, a } = this.where(q, status); const order = status === 'Follow up' ? 'followup, id' : 'id DESC';
    return { total: this.rows(`SELECT COUNT(*) n FROM leads WHERE ${w}`, ...a)[0].n as number, leads: this.rows(`SELECT * FROM leads WHERE ${w} ORDER BY ${order} LIMIT ? OFFSET ?`, ...a, limit, offset), counts: Object.fromEntries(this.rows('SELECT status, COUNT(*) n FROM leads GROUP BY status').map(r => [r.status, r.n])), due: this.rows("SELECT COUNT(*) n FROM leads WHERE followup<>'' AND status NOT IN ('Won','Lost','Spam')")[0].n as number };
  }
  lead(id: number) { return this.rows('SELECT * FROM leads WHERE id=?', id)[0] ?? null; }
  edit(id: number, f: { status?: string; notes?: string; followup?: string }) {
    if (f.status !== undefined) this.sql.exec('UPDATE leads SET status=?, updated=? WHERE id=?', f.status, Date.now(), id);
    if (f.notes !== undefined) this.sql.exec('UPDATE leads SET notes=?, updated=? WHERE id=?', f.notes, Date.now(), id);
    if (f.followup !== undefined) this.sql.exec('UPDATE leads SET followup=?, updated=? WHERE id=?', f.followup, Date.now(), id);
    return this.lead(id);
  }
  remove(id: number) { this.sql.exec('DELETE FROM leads WHERE id=?', id); }

  // ---- Google Sheet
  sheetUrl() { return this.get('sheet_url') || DEFAULT_SHEET; }
  async post(l: any): Promise<{ state: 'sent' | 'failed' | 'unclear'; note: string }> {
    const url = this.sheetUrl(), own = url !== DEFAULT_SHEET;
    // A cell that starts with = or @ would run as a formula in the sheet.
    const safe = (s: string) => /^[=@]/.test(s) || (/^[+-]/.test(s) && !/^\+?[\d ()-]+$/.test(s)) ? "'" + s : s;
    const f: Record<string, string> = { first_name: l.first_name, last_name: l.last_name, company_name: l.company, contact_number: l.phone, email_id: l.email, products_required: l.product, pincode: l.pincode, message: l.message };
    if (own) Object.assign(f, { enquiry_no: String(l.id ?? ''), received: ist(l.ts).text, page: l.page, source: l.source, city: [l.city, l.country].filter(Boolean).join(', '), device: l.device });
    const body = new URLSearchParams(Object.entries(f).map(([k, v]) => [k, safe(v ?? '')]));
    let r: Response, t = '';
    try { r = await fetch(url, { method: 'POST', body, signal: AbortSignal.timeout(45_000) }); t = (await r.text()).slice(0, 20_000); }
    catch (e: any) { return e?.name === 'TimeoutError' ? { state: 'unclear', note: 'Google did not answer in time. Check the sheet before sending again.' } : { state: 'failed', note: 'Could not reach Google.' }; }
    if (/accounts\.google\.com/.test(r.url)) return { state: 'failed', note: 'The sheet asks for a Google sign-in. Set its access to "Anyone".' };
    if (!r.ok) return { state: 'failed', note: `Google answered with error ${r.status}.` };
    if (/<title>\s*Error|Script function not found|(Type|Reference|Range)Error|Exception:/i.test(t)) return { state: 'failed', note: 'The sheet script reported an error.' };
    try { const j = JSON.parse(t); if (String(j.result ?? j.status ?? '').toLowerCase().startsWith('err') || j.success === false || j.ok === false) return { state: 'failed', note: 'The sheet script reported an error.' }; } catch {}
    return { state: 'sent', note: '' };
  }
  async push(id: number, manual = false) {
    const l = this.lead(id); if (!l || this.busy.has(id) || (l.sheet === 'sent' && !manual)) return l;
    this.busy.add(id);
    try {
      const r = await this.post(l), tries = manual ? 1 : l.sheet_tries + 1, wait = RETRY[tries - 1];
      const state = r.state === 'failed' && wait ? 'waiting' : r.state;
      this.sql.exec('UPDATE leads SET sheet=?, sheet_note=?, sheet_tries=?, sheet_next=? WHERE id=?', state, r.note, tries, Date.now() + (wait ?? 0) * 60_000, id);
    } finally { this.busy.delete(id); }
    await this.schedule(); return this.lead(id);
  }
  async resendAll() { const l = this.rows("SELECT id FROM leads WHERE sheet IN ('failed','waiting') ORDER BY id LIMIT 25"); for (const { id } of l) await this.push(id, true); return this.sheetState(); }
  async testSheet() { const t = Date.now(); const r = await this.post({ id: 'TEST', ts: t, first_name: 'TEST ROW', last_name: '(please delete)', company: 'Sent from the admin panel', phone: '0000000000', email: 'test@example.com', product: 'Test', pincode: '', message: `Connection test, ${ist(t).text}`, page: '/admin/', source: 'Test', city: '', country: '', device: '' }); this.set('sheet_test', JSON.stringify({ ts: t, ...r })); return this.sheetState(); }
  sheetState() {
    return { on: this.get('sheet_on', '1') === '1', url: this.sheetUrl(), own: this.sheetUrl() !== DEFAULT_SHEET, view: this.get('sheet_view'), test: JSON.parse(this.get('sheet_test', 'null')), counts: Object.fromEntries(this.rows('SELECT sheet, COUNT(*) n FROM leads GROUP BY sheet').map(r => [r.sheet, r.n])),
      problems: this.rows("SELECT id,ts,first_name,last_name,sheet,sheet_note FROM leads WHERE sheet IN ('failed','unclear','waiting') ORDER BY id DESC LIMIT 25") };
  }
  saveSheet(f: { on?: boolean; url?: string; view?: string }) { if (f.on !== undefined) this.set('sheet_on', f.on ? '1' : '0'); if (f.url !== undefined) this.set('sheet_url', f.url === DEFAULT_SHEET ? '' : f.url); if (f.view !== undefined) this.set('sheet_view', f.view); return this.sheetState(); }

  // ---- Email alerts, sent by Cloudflare to addresses verified in the account
  alertTo() { return this.get('alert_to').split(',').filter(Boolean); }
  /** True once an alert has really been delivered. Until then the website also sends the enquiry through Web3Forms. */
  mailReady() { return this.alertTo().length > 0 && this.get('mail_ok') === '1'; }
  async alert(id: number) {
    const l = this.lead(id), key = -id; if (!l || l.mail !== 'waiting' || this.busy.has(key)) return; this.busy.add(key);
    try {
      const m = leadMail(l), to = this.alertTo(), notes = await Promise.all(to.map(a => send(this.env.EMAIL, a, m.subject, m.html, m.text, m.replyTo))), ok = notes.some(n => !n), tries = l.mail_tries + 1, wait = RETRY[tries - 1];
      const note = notes.map((n, i) => n && `${to[i]}: ${n}`).filter(Boolean).join(' '); this.set('mail_ok', ok ? '1' : '0');
      this.sql.exec('UPDATE leads SET mail=?, mail_note=?, mail_tries=?, mail_next=? WHERE id=?', ok ? 'sent' : wait ? 'waiting' : 'failed', note, tries, Date.now() + (wait ?? 0) * 60_000, id);
    } finally { this.busy.delete(key); }
    await this.schedule();
  }
  async deliver(id: number) { await Promise.all([this.push(id), this.alert(id)]); }
  mailState() { return { to: this.alertTo(), recovery: this.get('recovery'), ok: this.get('mail_ok') === '1', test: JSON.parse(this.get('mail_test', 'null')), custom: !!this.get('pw_hash') }; }
  saveMail(to: string[], recovery: string) { const l = [...new Set(to.map(s => s.trim().toLowerCase()).filter(Boolean))]; if (l.length > 5) return { error: 'Use up to 5 addresses.' }; const bad = [...l, recovery].find(a => a && !isEmail(a)); if (bad) return { error: `${bad} is not an email address.` }; if (l.join() !== this.get('alert_to')) this.set('mail_ok', '0'); this.set('alert_to', l.join()); this.set('recovery', recovery.toLowerCase()); return this.mailState(); }
  async testMail() {
    const to = [...new Set([...this.alertTo(), this.get('recovery')].filter(Boolean))]; const m = noticeMail('Test email from your website', 'Email alerts are working. You will get a message like this when someone sends an enquiry.');
    const r = await Promise.all(to.map(async a => ({ to: a, note: await send(this.env.EMAIL, a, m.subject, m.html, m.text) }))); const al = this.alertTo(); this.set('mail_ok', r.some(x => !x.note && al.includes(x.to)) ? '1' : '0'); this.set('mail_test', JSON.stringify({ ts: Date.now(), results: r })); return this.mailState();
  }
  async notice(title: string, body: string) { const a = this.get('recovery'); if (!a) return; const m = noticeMail(title, body); await send(this.env.EMAIL, a, m.subject, m.html, m.text); }

  // ---- Background jobs: sheet retries and a nightly tidy-up
  async schedule() {
    const next = this.rows("SELECT MIN(t) t FROM (SELECT MIN(sheet_next) t FROM leads WHERE sheet='waiting' UNION ALL SELECT MIN(mail_next) FROM leads WHERE mail='waiting')")[0]?.t as number | null; const night = dayStart(addDays(ist().day, 1)) + 20 * 60_000;
    const at = Math.max(Date.now() + 5_000, Math.min(next ?? Infinity, night)); const cur = await this.ctx.storage.getAlarm(); if (!cur || cur > at) await this.ctx.storage.setAlarm(at);
  }
  async alarm() {
    for (const { id } of this.rows("SELECT id FROM leads WHERE sheet='waiting' AND sheet_next<=? ORDER BY id LIMIT 10", Date.now())) await this.push(id);
    for (const { id } of this.rows("SELECT id FROM leads WHERE mail='waiting' AND mail_next<=? ORDER BY id LIMIT 10", Date.now())) await this.alert(id);
    const { day } = ist(), now = Date.now();
    if (this.get('tidied') !== day) {
      const old = addDays(day, -KEEP_EVENTS);
      for (const r of this.rows('SELECT DISTINCT day FROM events WHERE day<?', day)) this.stats(r.day);
      this.sql.exec('DELETE FROM events WHERE day<?', old); this.sql.exec('DELETE FROM sessions WHERE expires<?', now); this.sql.exec('DELETE FROM logins WHERE ts<?', now - 90 * DAY); this.sql.exec('DELETE FROM resets WHERE created<?', now - DAY); this.set('tidied', day);
    }
    await this.schedule();
  }

  // ---- Sign-in. The password starts as the ADMIN_PASSWORD secret. Once changed in the panel only a slow hash is kept.
  // Setting a new ADMIN_PASSWORD in Cloudflare always takes over again, so nobody can be locked out for good.
  async envTag(real: string) { return sha(this.secret('pw_key') + real); }
  async changed(real: string) { return !!this.get('pw_hash') && this.get('pw_env') === await this.envTag(real); }
  async tag(real: string) { return await this.changed(real) ? this.get('pw_hash') : this.envTag(real); }
  async correct(password: string, real: string) { return await this.changed(real) ? same(await slow(password, this.get('pw_salt')), this.get('pw_hash')) : same(await this.envTag(password), await this.envTag(real)); }
  async login(password: string, real: string, ip: string, dev: string, place: string, keep: boolean) {
    const now = Date.now(), who = (await sha(this.secret('ip_key') + ip)).slice(0, 16);
    const count = (ok: number, w: string, ...a: any[]) => this.rows(`SELECT COUNT(*) n FROM logins WHERE ok=? AND ts>? ${w}`, ok, ...a)[0].n as number;
    const known = count(1, 'AND ip=?', now - 60 * DAY, who) > 0;
    // Five wrong tries lock one connection for 15 minutes. Many wrong tries from everywhere lock all unknown connections, never yours.
    if (count(0, 'AND ip=?', now - 15 * 60_000, who) >= 5 || count(0, 'AND ip=?', now - DAY, who) >= 20 || (!known && count(0, '', now - 3600_000) >= 40)) return { ok: false as const, locked: true };
    const ok = await this.correct(password, real), first = !this.rows('SELECT 1 FROM logins WHERE ok=1 LIMIT 1').length;
    this.sql.exec('INSERT INTO logins(ts,ok,ip,device,place) VALUES(?,?,?,?,?)', now, ok ? 1 : 0, who, dev, place); if (!ok) return { ok: false as const, locked: false };
    const t = token(), age = keep ? 30 * DAY : DAY / 2; this.sql.exec('INSERT INTO sessions VALUES(?,?,?,?,?,?)', await sha(t), now, now + age, await this.tag(real), dev, place);
    if (!known && !first) this.ctx.waitUntil(this.notice('New sign-in to your admin panel', `Someone signed in from ${place || 'an unknown place'} on a ${dev.toLowerCase()} at ${ist(now).text} IST. If this was not you, change the password now.`));
    return { ok: true as const, token: t, age: age / 1000 };
  }
  /** A session ends when it expires, is signed out, or the password is changed. */
  async session(t: string, real: string) { if (!t) return false; const s = this.rows('SELECT pw FROM sessions WHERE hash=? AND expires>?', await sha(t), Date.now())[0]; return !!s && same(s.pw, await this.tag(real)); }
  async setPassword(next: string, real: string) { const salt = token(16), hash = await slow(next, salt); this.set('pw_salt', salt); this.set('pw_hash', hash); this.set('pw_env', await this.envTag(real)); this.sql.exec('DELETE FROM sessions'); this.sql.exec('DELETE FROM resets'); this.ctx.waitUntil(this.notice('Your admin password was changed', `The admin password was changed at ${ist().text} IST and every device was signed out. If this was not you, set a new ADMIN_PASSWORD in Cloudflare now.`)); }
  async changePassword(now: string, next: string, real: string) { if (this.limited('pw', 5, 15 * 60_000)) return { error: 'Too many tries. Wait 15 minutes.' }; if (!await this.correct(now, real)) return { error: 'Your current password is not correct.' }; await this.setPassword(next, real); return { ok: true }; }
  async forgot(site: string) {
    const now = Date.now(), to = this.get('recovery'); if (!to || !this.env.EMAIL) return { error: 'Password reset by email is not set up yet. Set a new ADMIN_PASSWORD in Cloudflare instead.' };
    if ((this.rows('SELECT COUNT(*) n FROM resets WHERE created>?', now - 3600_000)[0].n as number) >= 3) return { error: 'Three links were sent in the last hour. Check your inbox and spam folder.' };
    const t = token(); this.sql.exec('UPDATE resets SET expires=0'); this.sql.exec('INSERT INTO resets VALUES(?,?,?)', await sha(t), now, now + 30 * 60_000);
    const m = resetMail(`${site}/admin/#/reset/${t}`), bad = await send(this.env.EMAIL, to, m.subject, m.html, m.text); return bad ? { error: 'The email could not be sent. Set a new ADMIN_PASSWORD in Cloudflare instead.' } : { ok: true };
  }
  async reset(t: string, next: string, real: string) { const r = this.rows('DELETE FROM resets WHERE hash=? AND expires>? RETURNING hash', await sha(t), Date.now())[0]; if (!r) return { error: 'This link has expired or was already used. Ask for a new one.' }; await this.setPassword(next, real); return { ok: true }; }
  async logout(t: string, all: boolean) { if (all) this.sql.exec('DELETE FROM sessions'); else this.sql.exec('DELETE FROM sessions WHERE hash=?', await sha(t)); }
  security() { return { sessions: this.rows('SELECT COUNT(*) n FROM sessions WHERE expires>?', Date.now())[0].n, logins: this.rows('SELECT ts,ok,device,place FROM logins ORDER BY id DESC LIMIT 15'), size: this.sql.databaseSize, mail: this.mailState() }; }
}
