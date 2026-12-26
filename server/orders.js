// Mega Sports Unlimited: turns a payment on Commas into an unlocked account, and takes it back after a full refund.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { TITLE } from '../src/unlimited.js';
const sha = (s) => createHash('sha256').update(s).digest('hex'), DAY = 86400000, text = (x) => (typeof x === 'string' ? x.trim() : '');
export const userKey = (n) => `user:${n.toLowerCase()}`;
const okName = (n) => /^[A-Za-z0-9_]{3,16}$/.test(n), payKey = (id) => `pay:${id}`, mailKey = (h) => `buyer:${h}`, hashMail = (m) => sha(`mail:${text(m).toLowerCase()}`), orderNo = (o) => text(o).toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 60);
/** Reads, changes and writes a record, trying again if someone else wrote first. `fn` returns false to leave it alone. */
async function change(store, k, fn) { for (let i = 0; i < 8; i++) { const raw = await store.get(k); if (!raw) return null; const r = JSON.parse(raw); if (fn(r) === false || await store.swap(k, raw, JSON.stringify(r))) return r; } throw new Error('busy'); }
const live = (p, now) => !p.off && (!p.until || p.until > now);
/** Passes on an account are { order: the time it ends, or 0 for ever }. */
export const hasPass = (u, now = Date.now()) => Object.values(u.passes || {}).some((t) => t === 0 || t > now);
/** Copies what an order says now onto its owner's account. Safe to repeat. */
async function apply(store, id, p) { return p.owner && change(store, userKey(p.owner), (u) => { u.passes ||= {}; if (p.off) delete u.passes[id]; else u.passes[id] = p.until; }); }
/** Gives an order to an account, unless somebody else already has it. */
async function give(store, id, name) { let mine = false; const p = await change(store, payKey(id), (r) => { mine = !r.off && (!r.owner || r.owner === name.toLowerCase()); if (!mine || r.owner) return false; r.owner = name.toLowerCase(); }); if (mine) await apply(store, id, p); return mine; }

export function signed(raw, sig, secret) { const a = createHmac('sha256', secret).update(raw).digest(), b = Buffer.from(/^[0-9a-f]{64}$/i.test(sig || '') ? sig : '', 'hex'); return a.length === b.length && timingSafeEqual(a, b); }
const username = (d) => { const f = (Array.isArray(d.customFields) ? d.customFields : []).find((x) => /user\s*-?name/i.test(x?.label || '')), n = text(f?.value ?? d.api_metadata?.data?.username).replace(/^@/, ''); return okName(n) ? n : ''; };

/** One message from Commas. Messages come once and are never sent again, so every step can be finished later by "I already paid". */
export async function hook(raw, sig, store, secret, product = '', now = Date.now()) {
  if (!store || !secret) return { status: 503, body: { ok: false } }; if (!signed(raw, sig, secret)) return { status: 401, body: { ok: false } };
  let e; try { e = JSON.parse(raw); } catch { return { status: 400, body: { ok: false } }; } const d = e?.data && typeof e.data === 'object' ? e.data : {}, done = (note) => ({ status: 200, body: { ok: true, note } });
  const ours = product ? [d.item?.id, d.productID].some((x) => String(x ?? '') === product) : text(d.item?.title).toLowerCase() === TITLE.toLowerCase(); if (!ours) return done('other product');
  const mail = d.buyer?.email ? hashMail(d.buyer.email) : '', sub = d.subscription?.id ? `sub-${d.subscription.id}` : '', ends = Date.parse(d.subscription?.end_date || '') || 0;
  if (e.type === 'payment.succeeded') {
    const order = orderNo(d.payment_id), id = sub || order; if (!id) return done('no order number'); const until = sub && ends ? ends + 3 * DAY : 0; // a few days of slack around each renewal
    await store.create(payKey(id), JSON.stringify({ until, mail, owner: '', off: false, at: now }));
    if (sub && order) await store.create(payKey(order), JSON.stringify({ to: id }));
    let p = await change(store, payKey(id), (r) => { if (!sub || r.off || until <= r.until) return false; r.until = until; });
    if (mail) { await store.create(mailKey(mail), JSON.stringify({ ids: [], seen: [] })); await change(store, mailKey(mail), (b) => { if (b.ids.includes(id)) return false; b.ids.push(id); }); }
    if (p.owner) await apply(store, id, p); else { const n = username(d); if (n && await store.get(userKey(n))) await give(store, id, n); }
    return done('paid');
  }
  if (/^subscription\.(canceled|completed)$/.test(e.type) && sub && ends) { const p = await change(store, payKey(sub), (r) => { r.until = ends + 3 * DAY; }); if (p) await apply(store, sub, p); return done('ends'); }
  if (e.type === 'refund.created' && mail && !/partial/i.test(d.refund_type || '')) { // refunds name the buyer, not the order, so the newest order still running is the one that ends
    let ids = []; await change(store, mailKey(mail), (b) => { if (e.id && b.seen.includes(e.id)) return false; ids = [...b.ids].reverse(); if (e.id) b.seen.push(e.id); });
    for (const id of sub ? ids.filter((x) => x === sub) : ids) { let hit = false; const p = await change(store, payKey(id), (r) => { hit = live(r, now); if (!hit) return false; r.off = true; }); if (hit) { await apply(store, id, p); break; } }
    return done('refunded');
  }
  return done('nothing to do');
}
/** "I already paid": the checkout email and the order number together prove whose order it is. */
export async function claim(store, name, email, order, now = Date.now()) {
  let id = orderNo(order), raw = id && text(email) ? await store.get(payKey(id)) : null; if (raw && JSON.parse(raw).to) { id = JSON.parse(raw).to; raw = await store.get(payKey(id)); }
  const p = raw && JSON.parse(raw); if (!p || p.mail !== hashMail(email)) return 'No order matches that email and order number. Check both, or wait a minute if you only just paid.';
  if (!live(p, now)) return 'That order was refunded or has ended.'; return (await give(store, id, name)) ? '' : 'That order is already on another account.';
}
/** A deleted account lets go of its orders, so they can be used again. */
export async function release(store, u) { for (const id of Object.keys(u.passes || {})) await change(store, payKey(id), (r) => { if (r.owner !== u.name.toLowerCase()) return false; r.owner = ''; }); }
