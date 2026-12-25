// The parts of hockey that go around the game: the shootout, online play, replays, challenges and the season.
import assert from 'node:assert/strict';
import { Hockey, IDEAL } from '../src/hockey/sim.js';
import { IceShootout, PERFECT, PUCKS } from '../src/hockey/shootout.js';
import { snapshot, receive, follow, applyInput, packEvent } from '../src/hockey/sync.js';
import { Recorder, sample } from '../src/replay.js';
import { ICE_GOALS, GOALS, settle, iceTotals } from '../src/goals.js';
import { wallet } from '../src/skins.js';
import { newSeason, advance, played, opponent, loadSeason, standings } from '../src/season.js';
import { merge } from '../src/progress.js';
import { TEAMS } from '../src/roster.js';
const seeded = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, dt = 1 / 120;
{ // shootout
  const run = (id, seed, off) => { const s = new IceShootout({ id, stat: 'spd', rng: seeded(seed) }); let k = 0; while (s.phase !== 'over') { const u = s.user, i = s.input; if (s.phase === 'live' && s.puck.holder === u) { i.mx = 1; i.sprint = true; i.mz = u.x > 6 ? (seed % 2 ? 0.6 : -0.6) : 0; if (u.state === 'skate' && u.x > 6) i.shoot = i.shootHeld = true; if (u.state === 'wind' && u.t > IDEAL + off) i.shootHeld = false; } else { i.mx = i.mz = 0; i.shootHeld = false; } s.step(dt); s.events.length = 0; assert(++k < 120 * 90, 'ends'); } assert(s.n <= PUCKS && s.score[0] <= PERFECT && s.made <= s.n); return s.score[0]; };
  const good = [1, 2, 3, 4, 5, 6].map((k) => run('rook', k, 0)), bad = [1, 2, 3, 4, 5, 6].map((k) => run('rook', k, 0.25)), adm = [1, 2, 3].map((k) => run('admin', k, 0.1)); console.log('shootout good', good.join(), 'bad', bad.join(), 'Admin', adm.join()); const sum = (a) => a.reduce((x, y) => x + y, 0); assert(sum(good) > sum(bad)); assert(sum(adm) / 3 >= 11, 'Admin scores'); assert(sum(good) < 6 * PERFECT, 'not automatic');
  const idle = new IceShootout({ id: 'rook', stat: 'spd' }); let k = 0; while (idle.phase !== 'over') { idle.step(dt); assert(++k < 120 * 70, 'the clock ends it'); }
}
{ // online: host and guest agree, and both sides can play
  const o = { home: ['rook', 'juno', 'mika'], away: ['cole', 'dez', 'priya'], online: true, period: 40 }, h = new Hockey({ ...o, rng: seeded(5) }), g = new Hockey({ ...o, rng: seeded(9) }); let ev = [], k = 0, worst = 0, users = new Set(), got = 0, shots = 0;
  while (h.phase !== 'over') { const u = h.users[1], b = h.puck, has = b.holder === u; applyInput(h, JSON.parse(JSON.stringify({ i: has ? [-1, u.z > 0 ? -0.3 : 0.3, true, u.x < -6 && u.t < IDEAL] : [Math.sign(b.x - u.x), Math.sign(b.z - u.z), true, false], e: has && u.x < -6 && u.state === 'skate' ? ['shoot'] : !has && k % 60 === 0 ? ['pass'] : [], t: u.state === 'wind' ? u.t : 0 }))); g.inputs[1].mx = h.inputs[1].mx; g.inputs[1].mz = h.inputs[1].mz; h.step(dt); for (const e of h.events.splice(0)) { if (e.type === 'shot' && e.p.team && e.user) shots++; ev.push(packEvent(h, e)); } if (k % 3 === 0 || h.phase === 'over') { receive(g, JSON.parse(JSON.stringify(snapshot(h, ev)))); ev = []; } follow(g, dt); got += g.events.splice(0).length; users.add(h.players.indexOf(h.users[1])); if (h.phase === 'live' && k > 600) worst = Math.max(worst, Math.hypot(g.puck.x - h.puck.x, g.puck.z - h.puck.z)); assert(++k < 120 * 900); }
  assert.deepEqual(g.score, h.score); assert.equal(g.phase, 'over'); assert.deepEqual(g.players.map((p) => p.stats.g), h.players.map((p) => p.stats.g)); assert(users.size > 1 && [...users].every((i) => i > 2 && i < 6)); assert(shots > 0, 'the guest can shoot'); console.log('online score', h.score.join('-'), 'guest shots', shots, 'events', got, 'puck off by at most', worst.toFixed(1), 'm'); assert(worst < 5);
  receive(g, {}); receive(g, { p: Array(8).fill(null), b: [], c: [] }); receive(g, { p: Array(8).fill([]), b: [99, 'x'], c: [NaN, 9, 99], e: [{ type: 'goal', p: 44 }, null, { type: 'hit', p: 1 }] }); follow(g, dt); assert(g.players.every((p) => Number.isFinite(p.x)), 'bad messages do no harm');
}
{ // replays keep the goalies too
  const s = new Hockey({ home: ['rook', 'juno', 'mika'], away: ['cole', 'dez', 'priya'], demo: true, rng: seeded(3) }), r = new Recorder(); let n = 0; while (s.phase !== 'over') { s.step(dt); for (const e of s.events.splice(0)) if (e.type === 'goal') r.mark({ i: s.players.indexOf(e.p), rating: 3, kind: 'goal' }); r.record(s, dt); if (++n > 120 * 900) break; } r.flush(); assert(r.clips.length > 0 && r.clips.length <= 5); const v = sample(r.clips[0], 1); assert.equal(v.players.length, 8); assert.deepEqual(v.players.map((p) => p.team), [0, 0, 0, 1, 1, 1, 0, 1]);
}
{ // challenges are kept apart from basketball's
  const w = wallet({ coins: 10, goals: ['win'], iceGoals: ['i-win', 'win', 'junk'] }); assert(w.goals.every((x) => GOALS.some((g) => g.id === x))); assert(w.iceGoals.length === 3 && w.iceGoals.every((x) => ICE_GOALS.some((g) => g.id === x))); assert.equal(new Set([...GOALS, ...ICE_GOALS].map((g) => g.id)).size, GOALS.length + ICE_GOALS.length);
  const s = new Hockey({ home: ['rook', 'juno', 'mika'], away: ['cole', 'dez', 'priya'] }); s.score = [5, 1]; s.players[0].stats.g = 5; s.players[3].stats.g = 1; const before = [...w.goals], done = settle(w, iceTotals(s.players, 0, s.score, { online: false, difficulty: 'pro' }), ICE_GOALS, 'iceGoals'); assert(done.some((g) => g.id === 'i-win') && done.some((g) => g.id === 'i-goal3')); assert.equal(w.coins, 10 + done.reduce((a, g) => a + g.coins, 0)); assert.deepEqual(w.goals, before);
}
{ // a hockey season, and saves that keep both sports
  for (let k = 1; k < 30; k++) { const rng = seeded(k), s = advance(newSeason('tide', TEAMS.map((t) => t.id), rng, true), rng); let n = 0; while (opponent(s) !== null) { played(s, rng() < 0.6 ? 2 : -1, rng); assert(++n < 15); } assert.equal(s.stage, 'done'); assert(standings(s).every((t) => Math.abs(t.diff) < 60)); assert(loadSeason(JSON.parse(JSON.stringify(s)), () => true)); }
  const a = { now: { t: 1 }, titles: 2, ice: { now: { t: 2 }, titles: 1 } }; assert.deepEqual(merge({ season: a }, { season: { now: { t: 3 }, titles: 1 } }).season, { now: { t: 3 }, titles: 2, ice: { now: { t: 2 }, titles: 1 } }); assert.deepEqual(merge({ season: { now: null, titles: 1 } }, {}).season, { now: null, titles: 1 });
}
console.log('Hockey extras OK');
