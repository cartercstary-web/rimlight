// The locked player's meter is all green; everyone else still has to time it.
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.js';
const shoot = (id, at) => {
  const s = new Sim({ home: [id, 'cole', 'dez'], away: ['juno', 'mika', 'priya'] }), u = s.players[0], i = s.inputs[0];
  s.phase = 'live'; u.x = 5; u.z = 0; s.players.slice(1).forEach((p, k) => { p.x = -8; p.z = k - 2; });
  i.shoot = i.shootHeld = true; let t = 0;
  while (!u.released && t < 3) { s.step(1 / 120); t += 1 / 120; if (u.state === 'shoot' && u.t >= at) i.shootHeld = false; }
  return u.grade;
};
for (const at of [0.05, 0.25, 0.4, 0.62, 0.8, 9]) assert.equal(shoot('admin', at), 'perfect', `released at ${at}`);
assert.equal(shoot('rook', 0.3), 'early'); assert.equal(shoot('rook', 0.62), 'perfect'); assert.equal(shoot('rook', 9), 'late'); assert.equal(shoot('rook', 0.05), 'ok');
console.log('Green OK');
