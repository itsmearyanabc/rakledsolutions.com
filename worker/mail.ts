import { ist } from './util';
export interface Mailer { send(m: { to: string; from: { email: string; name: string }; replyTo?: string; subject: string; html: string; text: string }): Promise<{ messageId: string }> }
export const SITE = 'https://rakledsolutions.com';
const FROM = { email: 'alerts@rakledsolutions.com', name: 'RAK LED website' };
const h = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const line = (s: string) => s.replace(/[\r\n]+/g, ' ').slice(0, 150);
export const isEmail = (s: string) => s.length <= 150 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(s);
const why: Record<string, string> = {
  E_SENDER_DOMAIN_NOT_AVAILABLE: 'Cloudflare email sending is not switched on for rakledsolutions.com yet.', E_SENDER_DOMAIN_NOT_CONFIGURED: 'Cloudflare email sending is not switched on for rakledsolutions.com yet.', E_EMAIL_SENDING_NOT_READY: 'Cloudflare is still setting up email sending. Try again in 15 minutes.',
  E_RECIPIENT_NOT_ALLOWED: 'This address is not verified in Cloudflare yet.', E_RECIPIENT_PLAN_RESTRICTED: 'This address is not verified in Cloudflare yet.', E_RECIPIENT_SUPPRESSED: 'Cloudflare has blocked this address because earlier mail bounced.', E_DELIVERY_FAILED: 'The mailbox refused the message.',
};
/** Sends one message to one address, so an address that fails never blocks another. */
export async function send(m: Mailer | undefined, to: string, subject: string, html: string, text: string, replyTo?: string): Promise<string> {
  if (!m) return 'Email sending is not connected.';
  try { await m.send({ to, from: FROM, subject: line(subject), html: `<div style="font:16px/1.55 Arial,sans-serif;color:#0f1d33;max-width:560px">${html}</div>`, text, ...(replyTo ? { replyTo } : {}) }); return ''; }
  catch (e: any) { console.error('mail', e?.code, e?.message); return why[e?.code] ?? 'Cloudflare could not send the email.'; }
}
const button = (href: string, t: string, bg = '#1c4e9f') => `<a href="${h(href)}" style="display:inline-block;background:${bg};color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px;margin:0 8px 8px 0">${h(t)}</a>`;
export function leadMail(l: any) {
  const name = `${l.first_name} ${l.last_name}`.trim(), d = l.phone.replace(/\D/g, ''), tel = d.length === 10 ? '91' + d : d;
  const rows = ([['Phone', l.phone], ['Email', l.email], ['Company', l.company], ['Interested in', l.product], ['Requirement', l.message], ['Pincode', l.pincode], ['Location', [l.city, l.country].filter(Boolean).join(', ')], ['Came from', l.source], ['Page', l.page && SITE + l.page], ['Received', ist(l.ts).text + ' IST']] as [string, string][]).filter(r => r[1]);
  return { subject: `New enquiry: ${name}${l.product ? ', ' + l.product : ''}`, replyTo: isEmail(l.email) ? l.email : undefined,
    html: `<h2 style="margin:0 0 14px">${h(name)} sent an enquiry</h2><table style="border-collapse:collapse;margin-bottom:18px">${rows.map(([a, b]) => `<tr><td style="padding:6px 16px 6px 0;color:#56657c;vertical-align:top">${a}</td><td style="padding:6px 0;white-space:pre-wrap">${h(b)}</td></tr>`).join('')}</table>${button('https://wa.me/' + tel, 'WhatsApp', '#0c7a43')}${button(SITE + '/admin/#/enquiries', 'Open in admin panel')}`,
    text: `${name} sent an enquiry\n\n${rows.map(r => r.join(': ')).join('\n')}\n\n${SITE}/admin/#/enquiries` };
}
export const resetMail = (link: string) => ({ subject: 'Reset your RAK LED admin password', html: `<h2 style="margin:0 0 14px">Reset your admin password</h2><p>Open this link to choose a new password. It works once and expires in 30 minutes.</p><p>${button(link, 'Choose a new password')}</p><p style="color:#56657c">If you did not ask for this, ignore this email. Your password stays the same.</p>`, text: `Choose a new admin password (works once, expires in 30 minutes):\n${link}\n\nIf you did not ask for this, ignore this email.` });
export const noticeMail = (title: string, body: string) => ({ subject: title, html: `<h2 style="margin:0 0 14px">${h(title)}</h2><p>${h(body)}</p>`, text: `${title}\n\n${body}` });
