// Unlimited purchases: signed messages only, credited once, to the right account, and taken back on a refund.
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { account } from '../server/accounts.js';
import { hook } from '../server/orders.js';
import { memory } from '../server/store.js';
import { SKINS, wallet, buy, wear } from '../src/skins.js';
import { VIPS, STARS, ROSTER, byId } from '../src/roster.js';
const s = memory(), S = 'whsk_test', DAY = 86400000; let ip = 0, n = 0; const go = (body, cookie, now) => account({ body, cookie, ip: ip++ }, s, now), sig = (raw, k = S) => createHmac('sha256', k).update(raw).digest('hex');
const send = (type, data, o = {}) => { const raw = JSON.stringify({ id: o.id || `e${n++}`, type, data: { item: { title: 'Mega Sports Unlimited' }, buyer: { email: 'Buyer@example.com' }, ...data } }); return hook(raw, sig(raw), s, S, '', o.now); };
const paid = (id, name, x = {}) => send('payment.succeeded', { payment_id: id, payment_type: 'onetime', ...(name ? { customFields: [{ label: 'Mega Sports username', type: 'text', value: name }] } : {}), ...x }), has = async (c, now) => (await go({ do: 'load' }, c, now)).body.unlimited;
const join = async (name) => (await go({ do: 'signup', name, pass: 'longenough' })).cookie, a = await join('Alpha_1'), b = await join('Bravo_2'), c = await join('Coco_3');
assert.equal(await has(a), false);
{ const raw = JSON.stringify({ type: 'payment.succeeded', data: { payment_id: 'ORD-FAKE', item: { title: 'Mega Sports Unlimited' }, customFields: [{ label: 'username', value: 'Alpha_1' }] } }); for (const bad of [undefined, '', 'zz', sig(raw, 'other'), sig(raw + ' ')]) assert.equal((await hook(raw, bad, s, S)).status, 401); assert.equal((await hook(raw, sig(raw), null, S)).status, 503); assert.equal((await hook(raw, sig(raw, ''), s, '')).status, 503); assert.equal(await has(a), false, 'unsigned messages give nothing'); }
await paid('ORD-1', 'alpha_1'); assert.equal(await has(a), true, 'credited by username, in any capitals'); assert.equal(await has(b), false); await paid('ORD-1', 'Bravo_2'); assert.equal(await has(b), false, 'one order, one account'); assert.equal(await has(a, Date.now() + 100 * DAY), true, 'one payment has no end date');
{ const r = await go({ do: 'save', rev: 1, data: { shop: { coins: 5 } }, passes: { x: 0 }, unlimited: true }, b); assert.equal(r.body.unlimited, false, 'a save cannot grant it'); assert.equal((await go({ do: 'save', rev: 1, data: {} }, a)).body.unlimited, true); }
await paid('ORD-9', 'Bravo_2', { item: { title: 'Something else' } }); assert.equal(await has(b), false, 'other products give nothing');
// No username, or a typo: the buyer claims it with their email and order number.
await paid('ORD-2', 'Nobody_Here'); const claim = (ck, order, email = ' buyer@EXAMPLE.com ') => go({ do: 'claim', email, order }, ck); assert.equal((await claim(b, 'ORD-2', 'other@example.com')).status, 400); assert.equal((await claim(b, 'ORD-404')).status, 400); assert((await claim('', 'ORD-2')).body.out); for (const w of [null, {}, '', 7]) assert.equal((await claim(b, w, w)).status, 400);
assert((await claim(b, 'ord-2')).body.unlimited); assert.equal(await has(b), true); assert.equal((await claim(c, 'ORD-2')).status, 400, 'nobody else can use it'); assert((await claim(b, 'ORD-2')).body.ok, 'asking twice is fine');
{ await paid('ORD-7'); const r = await Promise.all([claim(b, 'ORD-7'), claim(c, 'ORD-7')]); assert.equal(r.filter((x) => x.body.ok).length, 1, 'a race has one winner'); }
// Deleting an account frees its order.
const d = await join('Delta_4'); await paid('ORD-4', 'Delta_4', { buyer: { email: 'd@example.com' } }); assert.equal(await has(d), true); await go({ do: 'delete', name: 'Delta_4', pass: 'longenough' }); const d2 = await join('Delta_4'); assert.equal(await has(d2), false); assert((await claim(d2, 'ORD-4', 'd@example.com')).body.unlimited);
// Refunds: partial keeps it, full ends it, once.
const re = (type, id) => send('refund.created', { refund_type: type, buyer: { email: 'd@example.com' } }, { id }); await re('partial', 'r1'); assert.equal(await has(d2), true); await re('full', 'r2'); assert.equal(await has(d2), false); assert.equal((await claim(d2, 'ORD-4', 'd@example.com')).status, 400, 'a refunded order cannot be claimed again'); await paid('ORD-4', 'Delta_4', { buyer: { email: 'd@example.com' } }); assert.equal(await has(d2), false);
await paid('ORD-5', 'Delta_4', { buyer: { email: 'd@example.com' } }); await re('full', 'r2'); assert.equal(await has(d2), true, 'the same refund never counts twice');
// If it ever becomes a subscription: it lasts to the end date, and renewals extend it.
const e = await join('Echo_5'), now = Date.now(), sub = (days) => ({ payment_type: 'subscription', buyer: { email: 'e@example.com' }, subscription: { id: 77, end_date: new Date(now + days * DAY).toISOString() } }); await paid('ORD-S1', 'Echo_5', sub(30)); assert.equal(await has(e, now + 29 * DAY), true); assert.equal(await has(e, now + 34 * DAY), false); await paid('ORD-S2', '', sub(60)); assert.equal(await has(e, now + 59 * DAY), true); assert((await claim(e, 'ORD-S2', 'e@example.com')).body.ok);
for (const [k, v] of [['user:alpha_1'], ['pay:ORD-1']].map(([k]) => [k, null])) assert(!/example\.com/i.test(await s.get(k)), 'emails are never stored in the open');
// The extras themselves
const V = SKINS.filter((x) => x.vip), w = wallet({ coins: 1e6 }); assert.equal(V.length, 4); for (const x of V) { assert.equal(buy(w, x.id), false); assert.equal(wear(w, 'rook', x.id), false); assert.equal(wear(w, 'rook', x.id, true), true); } assert.equal(w.coins, 1e6);
assert.deepEqual(wallet({ owned: ['holo'], wear: { rook: 'holo' } }).wear, {}, 'not worn without Unlimited'); assert.equal(wallet({ wear: { rook: 'holo' } }, true).wear.rook, 'holo'); assert.deepEqual(wallet({ wear: { rook: 'champ' } }, true).wear, {}, 'the season prize still has to be won');
assert.equal(VIPS.length, 6); assert.equal(new Set([...VIPS, ...STARS, ...ROSTER].map((p) => p.name)).size, 38); const sum = (p) => Object.values(p.r).reduce((x, y) => x + y), top = Math.max(...STARS.map(sum)); for (const p of VIPS) { assert.equal(byId(p.id), p); assert(sum(p) <= top, 'never better than a star coins can buy'); }
console.log('orders ok');
