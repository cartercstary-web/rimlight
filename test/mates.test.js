// The owner's computer teammates in solo games are the best in the game. Everyone else, and online games, play as before.
import assert from 'node:assert/strict';
import { Sim, IDEAL } from '../src/sim.js';
import { ROSTER, byId } from '../src/roster.js';
const seeded = (a) => () => { a = (a * 48271) % 2147483647; return a / 2147483647; }, dt = 1 / 120;
// A plain player who drives, passes to an open teammate, and shoots with ordinary timing.
const plain = () => { let rel = 0, wait = 0; return (s) => {
  const u = s.user, i = s.input, mine = s.ball.holder === u; assert(!s.elite || u === s.players[0], 'you stay on your own player'); i.mx = i.mz = 0; i.sprint = true; wait -= dt;
  if (mine && u.state === 'move' && s.phase === 'live') { const d = s.hoopDist(u) || 1; i.mx = (s.hoopX(0) - u.x) / d; i.mz = -u.z / d; const to = !s.elite && s.mates(u).find((q) => s.hoopDist(q) < 7.5 && s.contest(q) < 0.1 && !s.laneBlocked(u, q.x, q.z, 0.8)); if (d < 7 && (s.contest(u) < 0.2 || s.shotClock < 6)) { i.shoot = i.shootHeld = true; rel = IDEAL + (s.rng() - 0.5) * 0.2; } else if (to && wait < 0) { wait = 1; i.mx = to.x - u.x; i.mz = to.z - u.z; i.pass = true; } }
  else if (mine && u.state === 'shoot') { if (u.t >= rel) i.shootHeld = false; } else if (!mine) { i.shootHeld = false; if (s.poss === 1) { const m = s.players[3 + u.idx], h = s.hoopX(1), d = Math.hypot(h - m.x, m.z) || 1; i.mx = m.x + (h - m.x) / d - u.x; i.mz = m.z - m.z / d - u.z; } }
}; };
const run = (difficulty, elite) => { const o = { w: 0, us: 0, them: 0, stl: 0, blk: 0, reb: 0, foeReb: 0 }, N = 16; for (let k = 1; k <= N; k++) { const rng = seeded(k * 911), ids = ROSTER.map((p) => p.id).sort(() => rng() - 0.5), s = new Sim({ home: ids.slice(0, 3), away: ids.slice(3, 6), difficulty, elite, quarter: 60, rng }), c = plain(); let n = 0; while (s.phase !== 'over') { c(s); s.step(dt); s.events.length = 0; assert(++n < 180000, 'game finishes'); } o.w += s.score[0] > s.score[1]; o.us += s.score[0] / N; o.them += s.score[1] / N; s.players.forEach((p) => { if (p.team) o.foeReb += p.stats.reb / N; else if (p.idx) for (const q of ['stl', 'blk', 'reb']) o[q] += p.stats[q] / N; }); } for (const q in o) o[q] = +o[q].toFixed(1); return o; };
for (const d of process.argv[2] ? [process.argv[2]] : ['rookie', 'legend']) { const a = run(d, false), b = run(d, true); console.log(d, 'before', JSON.stringify(a), '\n  now   ', JSON.stringify(b)); assert(b.us - b.them > a.us - a.them + 4 && b.w > a.w, 'much better team'); assert(b.them > 2, 'the other team still scores'); }
const mk = (o) => new Sim({ home: ['rook', 'juno', 'mika'], away: ['cole', 'dez', 'priya'], elite: true, ...o }), best = (p) => Object.values(p.d.r).every((v) => v >= 99);
const s = mk({}); assert.deepEqual(s.players.map(best), [false, true, true, false, false, false]); assert(!Object.values(byId('juno').r).every((v) => v >= 99), 'the player cards do not change');
for (const o of [{ online: true }, { demo: true }, { elite: false }]) assert(!mk(o).players.some(best), 'online and watched games stay even');
// Whenever a teammate gets the ball, it comes to you.
let back = 0, tries = 0; for (let k = 1; k <= 120; k++) { const s = mk({ rng: seeded(k * 71) }), m = s.players[1 + (k % 2)]; s.phase = 'live'; s.players.forEach((p, j) => { p.x = (s.rng() - 0.5) * 20; p.z = (s.rng() - 0.5) * 11; }); s.gain(m, 'loose'); tries++; for (let t = 0; t < 4; t += dt) { s.step(dt); if (s.ball.holder === s.players[0]) { back++; break; } } assert.equal(s.user, s.players[0]); }
console.log(`passes that reached you: ${back} of ${tries}`); assert(back > tries * 0.85, 'teammates find you'); assert(mk({ online: true }).elite === false);
console.log('Teammates OK');
