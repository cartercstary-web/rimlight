import assert from 'node:assert/strict';
import { clean, cleanName, toPlayer, forOnline, train, spent, FRESH, BUDGET, STATS, HAIRS, MIN, MAX } from '../src/custom.js';
import { byId, setCustom, ROSTER } from '../src/roster.js';
import { Sim } from '../src/sim.js';
for (const bad of [null, 5, 'x', [], {}, { r: null }, { r: { three: 95 } }, { num: 1e9, tone: -1, hair: 99, name: {} }]) { const c = clean(bad); assert(spent(c.r) <= BUDGET); assert(HAIRS[c.hair]); assert(c.name.length); }
assert.equal(cleanName('<img src=x onerror=alert(1)>'), 'img srcx onerror'); assert(!/[<>&"]/.test(cleanName('<b>"&')));
const cheat = clean({ ...FRESH, r: Object.fromEntries(STATS.map((k) => [k, 95])) }); assert.deepEqual(cheat.r, FRESH.r, 'over budget goes back to normal');
assert.equal(clean({ ...FRESH, r: { ...FRESH.r, three: 99 } }).r.three, 80);
const r = { ...FRESH.r }; assert.equal(train(r, 'three', 1), false); assert(train(r, 'reb', -1)); assert(train(r, 'three', 1)); assert.equal(spent(r), BUDGET);
for (let i = 0; i < 40; i++) train(r, 'reb', -1); assert.equal(r.reb, MIN); for (let i = 0; i < 40; i++) train(r, 'three', 1); assert.equal(r.three, MAX);
assert(!('name' in forOnline({ ...FRESH, name: 'Secret' }))); assert.equal(toPlayer(forOnline(FRESH), 'c0').name, 'Captain');
assert.deepEqual(clean(JSON.parse(JSON.stringify(clean(FRESH)))), clean(FRESH));
assert.equal(byId('me'), undefined); setCustom('me', toPlayer({ ...FRESH, name: 'Zed' }, 'me')); assert.equal(byId('me').name, 'Zed');
const best = Object.values(ROSTER).reduce((a, p) => Math.max(a, spent(p.r)), 0); assert(BUDGET - best < 30, 'fair next to the starters');
const s = new Sim({ home: ['me', 'juno', 'mika'], away: ['dez', 'cole', 'rook'], boosts: ['three', 'def'], quarter: 60, demo: true }); for (let i = 0; i < 120 * 60; i++) s.step(1 / 120); assert(s.players[0].d.name === 'Zed' && Number.isFinite(s.players[0].x));
console.log('custom player ok');
