// Admin's baskets count as 50. Everyone else, Admin's teammates included, scores the normal 2 or 3.
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.js';
import { snapshot, receive, packEvent } from '../src/sync.js';
const mk = () => new Sim({ home: ['admin', 'cole', 'dez'], away: ['juno', 'mika', 'priya'], online: true, boosts: ['three', 'fin'] });
const s = mk(), [a, mate, , foe] = s.players;
s.basket(a, 2, 'dunk'); assert.deepEqual(s.score, [50, 0]); s.basket(a, 3, 'swish'); assert.deepEqual(s.score, [100, 0]);
assert.equal(a.stats.pts, 100); assert.equal(a.stats.fgm, 2); assert.equal(a.stats.tpm, 1, 'only the real three counts as a three');
s.basket(mate, 2, 'swish'); s.basket(mate, 3, 'swish'); s.basket(foe, 3, 'swish'); assert.deepEqual(s.score, [105, 3]); assert.equal(mate.stats.pts, 5); assert.equal(mate.stats.tpm, 1);
for (let i = 0; i < 30; i++) s.basket(a, 2, 'dunk');
s.phase = 'over'; const g = mk(); receive(g, JSON.parse(JSON.stringify(snapshot(s, s.events.splice(0).map((e) => packEvent(s, e))))));
assert.deepEqual(g.score, s.score); g.players.forEach((p, i) => assert.deepEqual(p.stats, s.players[i].stats, 'big scores reach the other player'));
console.log('Fifty OK');
