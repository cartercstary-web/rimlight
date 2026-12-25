// Admin's shots go in from every spot on the court, however they are timed. Other players can still miss.
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.js';
const seeded = (a) => () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
const shot = (id, x, z, hold, seed, run) => {
  const s = new Sim({ home: [id, 'cole', 'dez'], away: ['juno', 'mika', 'priya'], rng: seeded(seed) }), u = s.players[0], i = s.inputs[0];
  s.phase = 'live'; for (let k = 0; k < 6; k++) Object.assign(s.players[k], { x: k ? -x * 0.5 - 3 * Math.sign(x || 1) : x, z: k ? (k - 3) * 2.2 : z }); // nobody close enough to block
  if (x < -3) s.players.slice(1).forEach((p) => (p.x = 9)); u.vx = run ? 4 : 0; s.ball.holder = u; s.ball.state = 'held'; s.poss = 0; i.shoot = i.shootHeld = true;
  for (let t = 0; t < 6; t += 1 / 120) { s.step(1 / 120); if (t > hold) i.shootHeld = false; for (const e of s.events.splice(0)) { if (e.type === 'block') return 'block'; if (e.type === 'score' && e.p === u) return 'in'; } if (s.phase !== 'live') return 'out'; if (u.released && s.ball.holder) return 'miss'; }
  return 'miss';
};
const n = {}, m = {}; let bad = [];
for (let x = -12.5; x <= 12.6; x += 2.5) for (let z = -6.5; z <= 6.6; z += 3.25) for (const hold of [0.02, 0.45, 2]) for (const run of [false, true]) {
  const seed = 1000 + Math.round(x * 40 + z * 900 + hold * 70) + (run ? 5e4 : 4e4), a = shot('admin', x, z, hold, seed, run), b = shot('rook', x, z, hold, seed, run); n[a] = (n[a] || 0) + 1; m[b] = (m[b] || 0) + 1; if (a !== 'in' && a !== 'block') bad.push([x, z, hold, run, a].join());
}
assert.deepEqual(bad, [], 'every unblocked shot goes in'); assert(n.in > 300 && (n.block || 0) < 15); assert(m.miss > 30, 'others can still miss');
console.log('Never miss OK', JSON.stringify({ admin: n, rook: m }));
