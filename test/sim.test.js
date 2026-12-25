// Plays full games headlessly: checks rules hold and scoring stays in a sensible range.
import assert from 'node:assert/strict';
import { Sim, IDEAL, HL, HW } from '../src/sim.js';
import { ROSTER } from '../src/roster.js';
const seeded = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const dt = 1 / 120;
function play(seed, opts = {}, control) {
  const rng = seeded(seed), ids = ROSTER.map((p) => p.id).sort(() => rng() - 0.5);
  const s = new Sim({ home: ids.slice(0, 3), away: ids.slice(3, 6), demo: !control, quarter: 60, rng, ...opts });
  const n = {}; let steps = 0;
  while (s.phase !== 'over') {
    if (control) control(s); s.step(dt);
    for (const e of s.events.splice(0)) { const k = e.type === 'whistle' ? 'w:' + e.why : e.type === 'score' ? 'score:' + e.kind : e.type; n[k] = (n[k] || 0) + 1; }
    for (const p of s.players) { assert(Number.isFinite(p.x + p.z + p.y + p.heading), 'finite player'); assert(Math.abs(p.x) <= HL && Math.abs(p.z) <= HW, 'in bounds'); }
    assert(Number.isFinite(s.ball.x + s.ball.y + s.ball.z), 'finite ball');
    assert(++steps < 120 * 1500, 'game must finish, stuck in ' + s.phase);
  }
  for (const t of [0, 1]) assert.equal(s.players.filter((p) => p.team === t).reduce((a, p) => a + p.stats.pts, 0), s.score[t], 'box score adds up');
  return { s, n };
}
function report(name, N, opts, ctl) {
  const tot = {}, sc = [0, 0], st = { fgm: 0, fga: 0, tpm: 0, tpa: 0 }; let w = 0;
  for (let i = 1; i <= N; i++) { const { s, n } = play(i * 77, opts, ctl && ctl()); sc[0] += s.score[0]; sc[1] += s.score[1]; w += s.score[0] > s.score[1]; for (const k in n) tot[k] = (tot[k] || 0) + n[k]; s.players.forEach((p) => { for (const k in st) st[k] += p.stats[k]; }); }
  for (const k in tot) tot[k] = +(tot[k] / N).toFixed(1);
  console.log(name, 'avg', sc.map((x) => (x / N).toFixed(1)).join('-'), 'home wins', w + '/' + N, 'FG', (st.fgm / st.fga).toFixed(2), '3P', (st.tpm / st.tpa).toFixed(2), JSON.stringify(tot));
  return { sc: sc.map((x) => x / N), fg: st.fgm / st.fga, w };
}
const only = process.argv[2];
if (!only || only === 'ai') {
const demo = report('AI v AI', 40, {});
assert(demo.fg > 0.35 && demo.fg < 0.7, 'realistic FG%'); assert(demo.sc[0] > 8 && demo.sc[1] > 8, 'teams score');
}
// A simple scripted "human": attack the rim or pull up, release with some timing error.
const human = (err) => () => { let hold = false, rel = 0; return (s) => {
  const u = s.user, i = s.input, h = s.ball.holder === u; i.mx = i.mz = 0; i.sprint = true;
  if (h && u.state === 'move') { const d = s.hoopDist(u); i.mx = (s.hoopX(0) - u.x) / d; i.mz = -u.z / d + 0.3 * Math.sin(s.time * 2); if (d < 6.8 && (s.contest(u) < 0.3 || d < 3) && s.phase === 'live') { i.shoot = true; i.shootHeld = true; hold = true; rel = IDEAL + (s.rng() - 0.5) * 2 * err; } }
  else if (h && hold && u.state === 'shoot' && u.t >= rel) { i.shootHeld = false; hold = false; }
  else if (!h) { i.shootHeld = false; hold = false; if (s.poss === 1) { const m = s.players[3 + u.idx], hx = s.hoopX(1), d = Math.hypot(hx - m.x, m.z) || 1, tx = m.x + (hx - m.x) / d, tz = m.z - m.z / d; i.mx = tx - u.x; i.mz = tz - u.z; if (['shoot', 'layup', 'dunk'].includes(m.state) && m.t > 0.25) i.shoot = true; } }
}; };
for (const d of ['rookie', 'pro', 'legend'].filter((x) => !only || only === x)) { const r = report('Scripted user v ' + d, 24, { difficulty: d }, human(0.09)); assert(r.sc[0] > 5); }
console.log('All checks passed');
