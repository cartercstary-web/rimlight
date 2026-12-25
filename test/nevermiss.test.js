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
  const seed = 1000 + Math.round(x * 40 + z * 900 + hold * 70) + (run ? 5e4 : 4e4), a = shot('admin', x, z, hold, seed, run), b = shot('rook', x, z, hold, seed, run); n[a] = (n[a] || 0) + 1; m[b] = (m[b] || 0) + 1; if (a !== 'in') bad.push([x, z, hold, run, a].join());
}
assert.deepEqual(bad, [], 'every shot goes in'); assert.equal(n.in, 330); assert(m.miss > 30, 'others can still miss');
console.log('Never miss OK', JSON.stringify({ admin: n, rook: m }));
// Three defenders jump and reach right in the shooter's face, near the hoop and far away.
const crowd = (id, d, seed) => {
  const s = new Sim({ home: [id, 'cole', 'dez'], away: ['rook', 'mika', 'priya'], online: true, rng: seeded(seed) }), u = s.players[0], i = s.inputs[0];
  s.phase = 'live'; s.players.forEach((p, k) => { p.x = k ? -8 : 11.6 - d; p.z = k ? k - 2 : 0; }); u.vx = d < 4 ? 4 : 0; s.ball.holder = u; s.ball.state = 'held'; i.shoot = i.shootHeld = true;
  for (let t = 0; t < 6; t += 1 / 120) {
    if (!s.ball.shot && s.phase === 'live') s.players.slice(3).forEach((p, k) => { p.x = u.x + 0.45; p.z = u.z + (k - 1) * 0.4; if (u.state !== 'move') { if (t > 0.15 && p.state !== 'jump') Object.assign(p, { state: 'jump', t: 0.1, jumpH: 0.9 }); } });
    s.step(1 / 120); if (t > 0.5) i.shootHeld = false;
    for (const e of s.events.splice(0)) { if (e.type === 'block' || e.type === 'steal') return e.type; if (e.type === 'score' && e.p === u) return 'in'; } if (s.phase !== 'live') return 'out';
  }
  return 'miss';
};
const c = {}, r = {}; for (let k = 1; k <= 300; k++) { const d = [1.2, 2.4, 3.2, 5, 8, 12][k % 6], a = crowd('admin', d, k * 313), b = crowd('juno', d, k * 313); c[a] = (c[a] || 0) + 1; r[b] = (r[b] || 0) + 1; }
assert.deepEqual(c, { in: 300 }, 'nobody can block Admin'); assert(r.block > 100, 'the same defenders do block others');
console.log('Unblockable OK', JSON.stringify({ admin: c, juno: r }));
// The ball cannot be knocked loose during the shot, though it can still be stolen off the dribble.
const strip = (id, state) => { let n = 0; for (let k = 1; k <= 200; k++) { const s = new Sim({ home: [id, 'cole', 'dez'], away: ['rook', 'mika', 'priya'], rng: seeded(k * 77) }), [u, , , o] = s.players; s.phase = 'live'; Object.assign(u, { x: 0, z: 0, state }); Object.assign(o, { x: 0.6, z: 0, state: 'move', stealCool: 0 }); s.ball.holder = u; s.ball.x = s.ball.z = 0; s.trySteal(o); if (s.ball.holder === o) n++; } return n; };
assert.equal(strip('admin', 'shoot'), 0); assert(strip('admin', 'move') > 0); assert(strip('juno', 'shoot') > 0);
// Only Admin is perfect: his teammates can miss like anyone else, on whichever side he plays.
const tally = (side) => {
  const n = [0, 0], made = [0, 0], a = ['cole', 'admin', 'dez'], b = ['rook', 'mika', 'priya'];
  for (let k = 1; k <= 260; k++) for (const team of [0, 1]) {
    const s = new Sim({ home: side ? b : a, away: side ? a : b, online: true, rng: seeded(k * 131 + team) }), u = s.players[team * 3], i = s.inputs[team], dir = team ? -1 : 1, x = -11 + (k % 12) * 2;
    s.phase = 'live'; s.players.forEach((p, j) => { p.x = -dir * 12 + j * 0.1; p.z = 6; }); u.x = dir * x; u.z = (k % 7) - 3; if (x < -6) s.players.forEach((p) => { if (p !== u) p.x = dir * 9; }); s.poss = team; s.ball.holder = u; s.ball.state = 'held'; i.shoot = i.shootHeld = true; let done = '';
    for (let t = 0; t < 6 && !done; t += 1 / 120) { s.step(1 / 120); if (t > (k % 5) * 0.15) { i.shootHeld = false; i.relT = i.relT ?? 0; } for (const e of s.events.splice(0)) if (e.type === 'block') done = 'block'; else if (e.type === 'score' && e.p === u) { done = 'in'; assert(e.pts < 4, 'teammates score normal points'); } if (!done && s.phase !== 'live') done = 'out'; if (!done && u.released && s.ball.holder) done = 'miss'; }
    if (done !== 'block') { n[team]++; if (done === 'in') made[team]++; }
  }
  return { n, made };
};
for (const side of [0, 1]) { const { n, made } = tally(side); for (const t of [0, 1]) { assert(n[t] > 120); assert(made[t] < n[t] * 0.85, 'teammates can miss'); assert(made[t] > 0); } console.log('Team OK', JSON.stringify({ adminSide: side, shots: n, made })); }
// Admin sprints for as long as he likes. Everyone else gets tired.
const tired = (id) => { const s = new Sim({ home: [id, 'cole', 'dez'], away: ['rook', 'mika', 'priya'] }), u = s.players[0]; for (let k = 0; k < 2400; k++) s.move(u, 1, 0, true, 1 / 120); return u.stamina; };
assert(tired('admin') > 0.99); assert(tired('juno') < 0.1); console.log('Endless sprint OK');
