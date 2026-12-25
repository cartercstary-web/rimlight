// Alley-oops and the 3-point contest.
import assert from 'node:assert/strict';
import { Sim, IDEAL, HW, HL, ARC } from '../src/sim.js';
import { Shootout, RACKS, worth, prize, BALLS, PERFECT } from '../src/shootout.js';
const seeded = (a) => () => { a = (a * 48271) % 2147483647; return a / 2147483647; }, dt = 1 / 120;
let dunks = 0, missed = 0; const N = 200;
for (let k = 1; k <= N; k++) for (const team of [0, 1]) {
  const s = new Sim({ home: ['priya', 'tobias', 'juno'], away: ['priya', 'tobias', 'juno'], online: true, rng: seeded(k * 97 + team) }), D = team ? -1 : 1, [u, m] = s.players.slice(team * 3); s.phase = 'live'; for (let j = 0; j < 9; j++) s.rng();
  s.players.forEach((p, i) => { p.x = -D * 8; p.z = i - 3; }); Object.assign(u, { x: D * (k % 6), z: (k % 7) - 3 }); Object.assign(m, { x: D * (8.2 + (k % 3)), z: (k % 4) - 1.5 }); if (k % 2) Object.assign(s.players[(1 - team) * 3], { x: m.x + D * 0.9, z: m.z }); s.poss = team; s.gain(u, 'loose'); s.events.length = 0; assert(s.canOop(u, m)); s.doPass(u, m); let end = '';
  for (let t = 0; t < 3 && !end; t += dt) { s.step(dt); assert(Number.isFinite(s.ball.x + s.ball.y + m.x + m.y)); for (const e of s.events.splice(0)) if (e.type === 'score') { assert(e.oop && e.p === m && e.pts === 2); assert.equal(u.stats.ast, 1); end = 'in'; } if (!end && !s.ball.pass && s.ball.state === 'loose') end = 'out'; }
  assert(end, 'every lob ends'); end === 'in' ? dunks++ : missed++; for (let t = 0; t < 2; t += dt) s.step(dt); assert(m.state !== 'dunk' && !m.oop, 'and he lands');
}
assert(dunks > N * 1.4 && missed > 10, `most lobs work, not all: ${dunks} ${missed}`);
{ const s = new Sim({ home: ['priya', 'tobias', 'juno'], away: ['cole', 'dez', 'mika'] }), [u, m] = s.players; s.phase = 'live'; Object.assign(u, { x: 0 }); Object.assign(m, { x: 4, z: 0 }); assert(!s.canOop(u, m), 'far from the rim it is a normal pass'); }
console.log(`alley-oops: ${dunks} dunks, ${missed} misses`);
const round = (id, err, seed, idle) => { const rng = seeded(seed), s = new Shootout({ id, best: 12, rng }); let rel = 0, n = 0, over = 0; while (s.phase !== 'over') { const p = s.user, i = s.input; if (!idle) { if (s.ball.holder === p && p.state === 'move') { i.shoot = i.shootHeld = true; rel = IDEAL + (rng() - 0.5) * 2 * err; } else if (p.state === 'shoot' && p.t >= rel) i.shootHeld = false; } s.step(dt); for (const e of s.events.splice(0)) if (e.type === 'over') over++; assert(Math.abs(p.z) <= HW && Math.abs(p.x) <= HL); assert(++n < 120 * 90, 'the round ends'); } assert.equal(over, 1); for (let k = 0; k < 240; k++) s.step(dt); assert.equal(s.n <= BALLS, true); return s; };
const ace = round('sable', 0.005, 7), ok = round('rook', 0.12, 8), adm = round('admin', 0.3, 9), none = round('rook', 0, 5, true);
console.log('contest', [ace, ok, adm, none].map((s) => `${s.score[0]} pts, ${s.made}/${s.n}, ${s.clock.toFixed(0)}s left`).join(' | '));
assert.equal(adm.score[0], PERFECT, 'Admin never misses'); assert(ace.score[0] > ok.score[0]); assert.equal(none.score[0], 0); assert.equal(Array.from({ length: BALLS }, (_, i) => worth(i)).reduce((a, b) => a + b), PERFECT); assert.deepEqual(prize(20, 10), { points: 80, best: 50, total: 130 }); assert.equal(prize(10, 10).best, 0);
for (const r of RACKS) assert(Math.hypot(11.6 - r.x, r.z) > ARC && Math.abs(r.rz) < HW + 0.3, 'racks sit behind the line');
console.log('Extras OK');
