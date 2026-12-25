import assert from 'node:assert/strict';
import { TEAMS, ROSTER, rivals } from '../src/roster.js';
const lum = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
assert.equal(TEAMS.length, 30);
for (const k of ['id', 'name', 'short']) assert.equal(new Set(TEAMS.map((t) => t[k])).size, 30, k + ' unique');
for (const t of TEAMS) {
  assert(t.stat in ROSTER[0].r, t.name);
  const [a, b] = [lum(t.main), lum(t.text)].sort((x, y) => y - x), c = (a + 0.05) / (b + 0.05);
  assert(c >= 4.5, `${t.name} number contrast ${c.toFixed(2)}`);
  assert(rivals(t).length >= 8, `${t.name} has only ${rivals(t).length} rivals`);
}
console.log('Teams OK, fewest rivals', Math.min(...TEAMS.map((t) => rivals(t).length)));
import { ADMIN, byId } from '../src/roster.js';
import { checkCode } from '../src/unlock.js';
assert(!ROSTER.includes(ADMIN) && byId('admin') === ADMIN, 'locked player stays out of the normal roster');
for (const c of ['', 'admi', 'admin1', 'AAAA-AAAA-AAAA', null]) assert.equal(await checkCode(c), 0); assert.equal(await checkCode('admin'), 1, 'the player code opens the player, not the billion coins');
console.log('Lock OK');
