// Plays whole hockey games without drawing them, and checks the rules hold.
import assert from 'node:assert/strict';
import { Hockey, IDEAL, HL, HW, GX, hockeyStats } from '../src/hockey/sim.js';
import { ROSTER, STARS, ADMIN } from '../src/roster.js';
const seeded = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, dt = 1 / 120;
const plain = () => { let rel = 0; return (s) => { const u = s.user, i = s.input, b = s.puck; i.mx = i.mz = 0; i.sprint = true; if (b.holder === u) { const d = s.netDist(u); i.mx = GX - 2 - u.x; i.mz = -u.z * 0.6 + 2 * Math.sin(s.time); if (u.state === 'skate' && d < 7) { i.shoot = i.shootHeld = true; rel = d < 4 ? 0.1 + s.rng() * 0.15 : IDEAL + (s.rng() - 0.5) * 0.3; } else if (u.state === 'wind' && u.t >= rel) i.shootHeld = false; } else { i.shootHeld = false; i.mx = b.x - u.x; i.mz = b.z - u.z; if (b.holder?.team === 1 && Math.hypot(b.x - u.x, b.z - u.z) < 1.4) i.pass = true; } }; };
function play(seed, o = {}, c) {
  const rng = seeded(seed), ids = ROSTER.map((p) => p.id).sort(() => rng() - 0.5), s = new Hockey({ home: o.home || ids.slice(0, 3), away: ids.filter((x) => !o.home?.includes(x)).slice(3, 6), rng, demo: !c, ...o }), n = {}; let k = 0;
  while (s.phase !== 'over') { c?.(s); s.step(dt); for (const e of s.events.splice(0)) n[e.type] = (n[e.type] || 0) + 1; for (const p of s.players) assert(Number.isFinite(p.x + p.z + p.heading) && Math.abs(p.x) <= HL && Math.abs(p.z) <= HW, 'on the ice'); const b = s.puck; if (s.phase === 'goal') assert(Math.abs(b.x) > GX && Math.abs(b.z) < 1, `the puck stays in the net after a goal: ${b.x} ${b.z} ${b.net} ${s.phaseT}`); assert(Number.isFinite(b.x + b.y + b.z) && Math.abs(b.x) <= HL + 0.1 && Math.abs(b.z) <= HW + 0.1, 'puck in the rink'); assert(++k < 120 * 1500, `finishes, stuck in ${s.phase}`); }
  for (const t of [0, 1]) assert.equal(s.players.filter((p) => p.team === t).reduce((a, p) => a + p.stats.g, 0), s.goals[t]); assert.notEqual(s.score[0], s.score[1]); return { s, n };
}
const report = (name, N, o, c) => { const g = [0, 0], sh = [0, 0], n = {}; let w = 0; for (let k = 1; k <= N; k++) { const r = play(k * 77, o, c?.()); for (const t of [0, 1]) { g[t] += r.s.goals[t] / N; sh[t] += r.s.shots[t] / N; } w += r.s.score[0] > r.s.score[1]; for (const e in r.n) n[e] = (n[e] || 0) + r.n[e] / N; } for (const e in n) n[e] = +n[e].toFixed(1); console.log(name, 'goals', g.map((x) => x.toFixed(1)).join('-'), 'shots', sh.map((x) => x.toFixed(1)).join('-'), 'wins', `${w}/${N}`, JSON.stringify(n)); return { g, sh, w }; };
const part = process.argv[2], on = (n) => !part || part === n; // each part can run by itself, side by side with the others
if (on('ai')) { const ai = report('computer v computer', 24, {}); assert(ai.g[0] + ai.g[1] > 2 && ai.g[0] + ai.g[1] < 14, 'a real hockey score'); assert(ai.sh[0] > 5); }
for (const d of ['rookie', 'pro', 'legend']) if (on(d)) { const r = report(`plain player v ${d}`, 16, { difficulty: d }, plain); assert(d === 'legend' ? r.w <= 12 : r.w >= 9, d); }
if (on('owner')) assert(report('owner v legend', 16, { difficulty: 'legend', elite: true }, plain).w >= 13, 'super teammates help');
if (on('rules')) {
for (const d of [...ROSTER, ...STARS, ADMIN]) for (const v of Object.values(hockeyStats(d, 'fin'))) assert(v >= 30 && v <= 99);
let made = 0; for (let k = 1; k <= 150; k++) { const s = new Hockey({ home: ['admin', 'rook', 'juno'], away: ['cole', 'dez', 'mika'], rng: seeded(k) }), u = s.players[0]; s.phase = 'live'; s.puck.holder = null; u.x = -4 + (k % 16); u.z = (k % 13) - 6; [s.puck.x, s.puck.z] = s.blade(u); s.gain(u, 'loose'); s.input.shoot = s.input.shootHeld = true; for (let t = 0; t < 3 && !s.goals[0]; t += dt) { s.step(dt); if (t > (k % 5) * 0.2) s.input.shootHeld = false; if (s.phase === 'live' && t < 1 && s.puck.holder !== u && !s.puck.shot && !s.goals[0]) break; } if (s.goals[0]) { made++; assert.equal(s.score[0], 50); } }
console.log(`Admin scored ${made} of 150`); assert(made > 125, 'Admin does not miss');
{ const s = new Hockey({ home: ['admin', 'rook', 'juno'], away: ['cole', 'dez', 'mika'] }); s.phase = 'live'; for (let k = 0; k < 3000; k++) s.skate(s.players[0], 1, 0, true, dt); assert(s.players[0].stamina > 0.99); }
}
if (on('feed')) for (const elite of [true, false]) { // with Admin, every pass from a teammate or the goalie goes to him
  let n = 0; for (let k = 1; k <= 8; k++) { const s = new Hockey({ home: ['admin', 'rook', 'juno'], away: ['cole', 'dez', 'mika'], elite, difficulty: 'legend', rng: seeded(k * 31) }), c = plain(); let q = 0; while (s.phase !== 'over' && q++ < 180000) { c(s); s.step(dt); for (const e of s.events.splice(0)) if (e.type === 'pass' && !e.p.team && e.p !== s.players[0]) { n++; assert.equal(e.to, s.players[0], 'only to Admin'); } } assert.equal(s.phase, 'over'); }
  console.log('passes, all to Admin:', n); assert(n > 40);
}
console.log('Hockey OK');
