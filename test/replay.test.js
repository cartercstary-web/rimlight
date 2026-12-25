// Records real computer games and checks that every replay shows what happened, without touching the game.
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.js';
import { Recorder, sample, speed } from '../src/replay.js';
const seeded = (a) => () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
const play = (seed, rec) => {
  const s = new Sim({ home: ['juno', 'dez', 'cole'], away: ['mika', 'tobias', 'sunny'], demo: true, quarter: 60, rng: seeded(seed) }), seen = []; let n = 0;
  while (s.phase !== 'over') { assert(n++ < 90000, 'finishes'); s.step(1 / 60); for (const e of s.events.splice(0)) if (e.type === 'score' && rec) rec.mark({ i: s.players.indexOf(e.p), rating: e.kind === 'dunk' ? 3 : e.pts, kind: e.kind, team: e.team }); const c = rec?.record(s, 1 / 60); if (c) seen.push(c); assert(!rec || rec.frames.length < 400, 'memory stays small'); }
  rec?.flush(); return { s, seen };
};
let total = 0;
for (let g = 1; g <= 6; g++) {
  const rec = new Recorder(), { s, seen } = play(g * 77, rec), plain = play(g * 77).s; total += seen.length;
  assert.deepEqual(s.score, plain.score, 'recording never changes the game'); assert(rec.clips.length <= 5 && seen.length > 3);
  const floor = Math.min(...rec.clips.map((c) => c.rating)); assert(seen.filter((c) => c.rating > floor).length <= 5, 'the best plays are kept');
  for (const c of seen) {
    assert(c.mark > 0 && c.length >= c.mark && c.length < 3.7, 'the play is inside the clip');
    const m = sample(c, c.mark).ball; assert(Math.abs(Math.abs(m.x)) > 8 && m.y > 1.5 && m.y < 4, `ball is at the hoop, got ${m.x.toFixed(1)},${m.y.toFixed(1)}`);
    let was = sample(c, 0); for (let t = 0; t <= c.length + 0.1; t += 1 / 60) { const v = sample(c, t); v.players.forEach((p, i) => { for (const k of ['x', 'y', 'z', 'vx', 'vz', 'heading', 't', 'passT']) assert(Number.isFinite(p[k])); assert(Math.hypot(p.x - was.players[i].x, p.z - was.players[i].z) < 0.9, 'nobody teleports'); }); was = v; }
  }
}
assert.equal(speed({ mark: 2 }, 0.5), 1); assert.equal(speed({ mark: 2 }, 2), 0.5);
console.log(`Replays OK, ${total} plays checked`);
