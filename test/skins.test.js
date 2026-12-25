import assert from 'node:assert/strict';
import { SKINS, START, wallet, reward, buy, wear, skinById } from '../src/skins.js';
for (const junk of [null, undefined, 'x', 7, [], { coins: 'lots', owned: 'gold', wear: 3 }, { coins: NaN, owned: ['nope'], wear: { juno: 'gold' } }]) { const w = wallet(junk); assert.equal(w.coins, START); assert.deepEqual(w.owned, ['classic']); assert.deepEqual(w.wear, {}); }
assert.equal(wallet({ coins: -50 }).coins, 0); assert.equal(wallet({ coins: 12.9 }).coins, 12); assert.equal(wallet({ coins: 1e9 + 120 }).coins, 1e9 + 120);
const w = wallet({}); assert.equal(buy(w, 'gold'), false); assert.equal(w.coins, START); assert.equal(wear(w, 'juno', 'gold'), false);
assert.equal(buy(w, 'stripes'), true); assert.equal(w.coins, 0); assert.equal(buy(w, 'stripes'), false, 'never charged twice'); assert.equal(wear(w, 'juno', 'stripes'), true);
assert.deepEqual(wallet(JSON.parse(JSON.stringify(w))), w, 'survives saving'); assert.equal(buy(w, 'made-up'), false);
assert.deepEqual(reward({ points: 20, won: true, difficulty: 'legend' }), { finish: 25, points: 40, win: 100, total: 165 });
assert.equal(reward({ points: 0, won: false, difficulty: 'legend' }).total, 25); assert.equal(reward({ points: 10, won: true, online: true, difficulty: 'legend' }).total, 120);
assert.equal(new Set(SKINS.map((s) => s.id)).size, SKINS.length); assert.equal(skinById('zzz').id, 'classic');
console.log(`skins: ${SKINS.length} skins, wallet and prices ok`);
import { sign } from '../src/skins.js';
import { STARS, ROSTER, byId, ADMIN } from '../src/roster.js';
const v = wallet({ coins: 700, stars: ['admin', 'ace?', 3] }); assert.deepEqual(v.stars, [], 'only real stars, and never Admin'); assert.equal(sign(v, 'admin'), false); assert.equal(sign(v, 'ace'), false); assert.equal(sign(v, 'luz'), true); assert.equal(v.coins, 200); assert.equal(sign(v, 'luz'), false); assert.deepEqual(wallet(JSON.parse(JSON.stringify(v))), v);
const all = [...ROSTER, ...STARS, ADMIN]; assert.equal(new Set(all.map((p) => p.id)).size, all.length); assert.equal(new Set(all.map((p) => p.name)).size, all.length);
for (const p of STARS) { assert.equal(byId(p.id), p); assert(p.price > 0 && p.price % 100 === 0); for (const k of Object.keys(ROSTER[0].r)) assert(p.r[k] >= 30 && p.r[k] <= 99, p.id + k); assert(!p.neverMiss && !p.worth); }
console.log(`stars: ${STARS.length} players ok`);
