import assert from 'node:assert/strict';
import { newSeason, advance, played, opponent, standings, roundGames, loadSeason, GAMES, PRIZES } from '../src/season.js';
import { TEAMS, rivals } from '../src/roster.js';
import { SKINS, wallet, buy } from '../src/skins.js';
let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const met = {}; for (let r = 0; r < 9; r++) { const g = roundGames(r), used = g.flat(); assert.equal(new Set(used).size, 8); g.forEach((p) => { const k = [...p].sort().join('-'); met[k] = (met[k] || 0) + 1; }); }
assert.equal(Object.keys(met).length, 36); assert(Object.values(met).every((n) => n === 1), 'everyone meets once');
const known = (id) => TEAMS.some((t) => t.id === id); const seen = { champ: 0, final: 0, semi: 0, out: 0 };
for (let n = 0; n < 600; n++) {
  const t = TEAMS[n % TEAMS.length], skill = (n % 5) / 4; let s = advance(newSeason(t.id, rivals(t).map((x) => x.id), rand), rand), games = 0, coins = 0; const foes = new Set();
  while (opponent(s) !== null) {
    if (s.stage === 'season') { foes.add(opponent(s)); games++; } assert.notEqual(opponent(s), 0);
    s = loadSeason(JSON.parse(JSON.stringify(s)), known); assert(s, 'survives saving'); coins += played(s, rand() < skill ? 5 : -5, rand); assert(games <= GAMES);
  }
  assert.equal(games, GAMES); assert.equal(foes.size, GAMES); assert.equal(s.stage, 'done'); assert(s.champion !== null);
  assert(s.table.every((x) => x.w + x.l === GAMES)); assert.equal(s.table.reduce((a, x) => a + x.w, 0), 36); assert.equal(s.table.reduce((a, x) => a + x.diff, 0), 0);
  const top = standings(s).slice(0, 4).map((x) => x.i), inIt = top.includes(0); assert.deepEqual([...s.semis.flatMap((g) => [g.a, g.b])].sort(), [...top].sort());
  if (s.champion === 0) { seen.champ++; assert.equal(coins, PRIZES.champion); } else if (s.final.a === 0 || s.final.b === 0) { seen.final++; assert.equal(coins, PRIZES.final); } else if (inIt) { seen.semi++; assert.equal(coins, PRIZES.semi); } else { seen.out++; assert.equal(coins, 0); }
  if (skill === 1) assert.equal(s.champion, 0); if (skill === 0) assert.equal(inIt, false);
}
assert(Object.values(seen).every((v) => v > 0), JSON.stringify(seen));
for (const bad of [null, {}, 5, { teams: [] }, { ...newSeason('sea', TEAMS.map((t) => t.id)), team: 'x' }, { ...newSeason('sea', TEAMS.map((t) => t.id)), stage: 'final' }]) assert.equal(loadSeason(bad, known), null);
const w = wallet({ coins: 9999 }); assert.equal(SKINS.filter((x) => x.prize).length, 1); assert.equal(buy(w, 'champ'), false, 'the champion skin cannot be bought'); assert.equal(w.coins, 9999);
console.log('season ok', JSON.stringify(seen));
