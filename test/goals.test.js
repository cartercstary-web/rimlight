import assert from 'node:assert/strict';
import { GOALS, activeGoals, settle, totals } from '../src/goals.js';
import { wallet } from '../src/skins.js';
assert.equal(new Set(GOALS.map((g) => g.id)).size, GOALS.length);
assert.deepEqual(activeGoals(null), GOALS.slice(0, 3).map((g) => g.id)); assert.equal(new Set(activeGoals(['win', 'win', 'nope', 4])).size, 3);
const none = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, won: false, margin: -5, online: false, difficulty: 'rookie' }, best = { pts: 99, reb: 30, ast: 20, stl: 9, blk: 9, fgm: 30, fga: 30, tpm: 9, won: true, margin: 60, online: false, difficulty: 'legend' };
const w = wallet({ coins: 0 }); assert.deepEqual(settle(w, none), []); assert.equal(w.coins, 0);
const seen = new Set(); let sum = 0; for (let i = 0; i < 40; i++) { const d = settle(w, best); assert.equal(d.length, 3); assert.equal(new Set(w.goals).size, 3); d.forEach((g) => { seen.add(g.id); sum += g.coins; assert(!w.goals.includes(g.id), 'a finished goal moves on'); }); }
assert.equal(seen.size, GOALS.length, 'every challenge comes round'); assert.equal(w.coins, sum); assert.deepEqual(wallet(JSON.parse(JSON.stringify(w))), w);
for (const g of GOALS) assert.equal(g.ok({ ...best, online: true }), !['pro', 'legend'].includes(g.id));
const p = (team, pts, tpm) => ({ team, stats: { pts, reb: 1, ast: 1, stl: 0, blk: 0, fgm: 2, fga: 3, tpm, tpa: 3 } });
const t = totals([p(0, 5, 1), p(0, 6, 2), p(1, 20, 4)], 0, [11, 20], { online: false }); assert.equal(t.pts, 11); assert.equal(t.tpm, 3); assert.equal(t.won, false); assert.equal(t.margin, -9);
console.log(`goals: ${GOALS.length} challenges ok`);
