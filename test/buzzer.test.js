// The clock can run out at any moment, including with a pass or shot in the air. The game must carry on.
import assert from 'node:assert/strict';
const { Sim } = await import(process.env.SIM || '../src/sim.js');
const dt = 1 / 120, seeded = (a) => () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
let inAir = 0;
for (let g = 1; g <= 12; g++) for (const q of [1, 4]) {
  const s = new Sim({ home: ['juno', 'dez', 'cole'], away: ['mika', 'tobias', 'sunny'], quarter: 60, demo: true, rng: seeded(g * 7717) });
  let n = 0; while (s.phase !== 'live' || !s.ball.pass) { s.step(dt); if (++n > 60 * 120) break; }
  if (!s.ball.pass) continue;
  inAir++; s.q = q; s.clock = dt / 2; if (q === 4) s.score = [4, 2];
  for (let i = 0; i < 120 * 6; i++) s.step(dt);
  if (q === 4) assert.equal(s.phase, 'over'); else { assert.equal(s.q, 2); assert(s.clock < 60, 'the next quarter is running'); }
}
assert(inAir >= 12, 'the buzzer caught passes in the air');
console.log(`buzzer: ${inAir} passes in the air at the buzzer, no crash`);
