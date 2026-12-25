// Host and guest copies of one game, joined by a fake connection with delay.
import assert from 'node:assert/strict';
import { Sim, IDEAL } from '../src/sim.js';
import { snapshot, receive, follow, applyInput, packEvent } from '../src/sync.js';
const seeded = (a) => () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
const dt = 1 / 120, mk = (seed) => new Sim({ home: ['juno', 'dez', 'cole'], away: ['mika', 'tobias', 'sunny'], online: true, quarter: 60, rng: seeded(seed) });
for (const lag of [0.02, 0.08, 0.15]) {
  let err = 0, n = 0, perfect = 0, shots = 0, wins = 0; const sc = [0, 0];
  for (let g = 1; g <= 6; g++) {
    const host = mk(g * 991), guest = mk(5); let up = [], down = [], out = [], t = 0, tick = 0, held = false, overSeen = false, idle = 0;
    while (!overSeen) {
      t += dt; tick++; assert(t < 1500, 'finishes');
      while (up.length && up[0][0] <= t) applyInput(host, JSON.parse(up.shift()[1]));
      host.step(dt); for (const e of host.events.splice(0)) if (!(e.type === 'bounce' && host.ball.holder)) out.push(packEvent(host, e));
      if (tick % 3 === 0) { down.push([t + lag, JSON.stringify(snapshot(host, out))]); out = []; }
      while (down.length && down[0][0] <= t) receive(guest, JSON.parse(down.shift()[1]));
      if (tick % 2 === 0) { // guest frame: plays through what it can see
        const u = guest.users[1], i = guest.inputs[1], e = []; let rel; i.mx = i.mz = 0; i.sprint = true;
        if (guest.ball.holder === u) {
          const d = guest.hoopDist(u) || 1;
          if (u.state === 'move') { i.mx = (guest.hoopX(1) - u.x) / d; i.mz = -u.z / d; idle += dt * 2; if (d < 6.6 && !held && guest.phase === 'live') { held = true; e.push('shoot'); idle = 0; } else if (held && idle > 0.6) { held = false; idle = 0; rel = 0; } }
          else if (held && u.state === 'shoot' && u.t >= IDEAL) { held = false; rel = u.t; }
        } else if (held) { held = false; rel = 0; }
        follow(guest, dt * 2); for (const ev of guest.events.splice(0)) { if (ev.type === 'over') overSeen = true; if (ev.type === 'shot' && ev.p.team === 1 && ev.user && ev.grade !== 'layup') { shots++; if (ev.grade === 'perfect') perfect++; } }
        up.push([t + lag, JSON.stringify({ i: [i.mx, i.mz, i.sprint, held], e, t: rel })]);
        if (host.phase === 'live') { const h = host.users[1], q = guest.players[host.players.indexOf(h)]; err += Math.hypot(h.x - q.x, h.z - q.z); n++; }
      }
    }
    assert.deepEqual(guest.score, host.score); guest.players.forEach((p, i) => assert.deepEqual(p.stats, host.players[i].stats)); sc[0] += host.score[0]; sc[1] += host.score[1]; wins += host.score[1] > host.score[0];
  }
  console.log(`one-way delay ${lag * 1000}ms: guest position error ${(err / n).toFixed(2)}m, guest perfect releases ${perfect}/${shots}, idle host v guest ${sc.join('-')}`);
  assert(err / n < 1.3); assert(shots > 5 && perfect / shots > 0.85, 'shot timing survives delay');
}
// Garbage from the other side must not break anything.
const s = mk(3); for (const m of [{}, { p: 1 }, { c: [], b: [], p: [1, 2, 3, 4, 5, 6] }, { c: ['x'], b: [null], p: Array(6).fill(['a', NaN]), e: [{ type: 'score', p: 99 }, null, { type: 'evil' }] }]) { receive(s, m); follow(s, 0.016); applyInput(s, m); }
assert(s.players.every((p) => Number.isFinite(p.x + p.z)) && s.events.every((e) => e.type !== 'evil' && e.type !== 'score'));
console.log('Online OK');
