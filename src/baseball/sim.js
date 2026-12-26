// Baseball rules, ball flight, base running and computer players. No drawing, so whole games can run in tests.
// Three players and a catcher a side. Home plate is near the camera and the outfield is far away. Team 1 bats first.
import { byId } from '../roster.js';
export const HZ = 12, BASE = 10.5, FENCE = 21.3, WALL = 1.5, MOUND = 8.5, IDEAL = 0.62, METER = 0.95;
const D = BASE * Math.SQRT1_2, G = 9.8, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot;
export const BAG = [[0, HZ], [D, HZ - D], [0, HZ - 2 * D], [-D, HZ - D], [0, HZ]], ZONE = { w: 0.34, y: 0.86, h: 0.3 };
export const ROLE = { field: 0, bat: 1, run: 2, catch: 3, wait: 4 };
export const DIFF = {
  rookie: { speed: 0.86, think: 0.5, time: 0.4, chase: 0.42, pitch: 1.12, wild: 0.4, drop: 0.14, arm: 0.85 },
  pro: { speed: 0.96, think: 0.32, time: 0.33, chase: 0.3, pitch: 0.96, wild: 0.27, drop: 0.05, arm: 1 },
  legend: { speed: 1.03, think: 0.2, time: 0.25, chase: 0.18, pitch: 0.82, wild: 0.2, drop: 0.02, arm: 1.1 } };
const ELITE = { speed: 1.2, think: 0.08, time: 0.12, chase: 0.05, pitch: 0.72, wild: 0.1, drop: 0, arm: 1.35 };
export const TEAM_STAT = { three: 'pow', mid: 'con', spd: 'spd', hnd: 'arm', def: 'glv', fin: 'pow', reb: 'glv' };
export const LABEL = { con: 'Contact', pow: 'Power', spd: 'Speed', arm: 'Pitching', glv: 'Fielding' };
/** The same characters as basketball, with their ratings turned into baseball ones. */
export function ballStats(d, boost) {
  const r = d.r, o = { con: Math.round((r.three + r.mid) / 2), pow: Math.round((r.fin + r.reb) / 2), spd: r.spd, arm: r.hnd, glv: r.def }, k = TEAM_STAT[boost];
  if (k) o[k] = Math.min(99, o[k] + 6); return o;
}
export const roleOf = (h) => { const v = Object.values(h); if (Math.max(...v) - Math.min(...v) <= 9) return 'All-rounder'; return { con: 'Contact hitter', pow: 'Slugger', spd: 'Base stealer', arm: 'Ace pitcher', glv: 'Golden glove' }[Object.keys(h).reduce((a, k) => (h[k] > h[a] ? k : a))]; };
export const PITCHES = ['fast', 'curve', 'slow'];

export class Baseball {
  constructor({ home, away, boosts = [], difficulty = 'pro', period = 60, demo = false, online = false, elite = false, rng = Math.random }) {
    this.rng = rng; this.demo = demo; this.online = online; this.elite = elite && !demo && !online; this.diff = [DIFF.pro, demo || online ? DIFF.pro : DIFF[difficulty]];
    const mk = (id, team, idx) => { const d = byId(id), h = ballStats(d, boosts[team]); if (this.elite && !team && idx) for (const k in h) h[k] = 99; return this.body(d, h, team, idx); };
    this.players = [...home.map((id, i) => mk(id, 0, i)), ...away.map((id, i) => mk(id, 1, i))];
    for (const t of [0, 1]) { const g = this.body({ id: `catcher${t}`, name: 'Catcher', num: t ? 22 : 12, h: 1.88, build: 1.08, skin: t ? '#8d5a3b' : '#d59d78', hair: 'fade', hairColor: '#2b1a12', shoe: '#23262f' }, this.elite && !t ? { con: 99, pow: 99, spd: 99, arm: 99, glv: 99 } : { con: 62, pow: 66, spd: 52, arm: 74, glv: 76 }, t, 3); g.catcher = g.goalie = true; this.players.push(g); }
    this.sides = [0, 1].map((t) => [this.players[t * 3], this.players[t * 3 + 1], this.players[t * 3 + 2], this.players[6 + t]]);
    this.innings = { 60: 2, 120: 3, 180: 5 }[period] || Math.max(1, Math.min(9, period)); this.q = 1; this.clock = Infinity; this.score = [0, 0]; this.events = []; this.time = 0; this.poss = 1; this.order = [0, 0];
    this.puck = { x: 0, y: 1, z: 3.5, vx: 0, vy: 0, vz: 0, holder: null, pass: null, shot: null, state: 'held' };
    this.users = [demo ? null : this.players[0], online ? this.players[3] : null]; this.inputs = [0, 1].map(() => ({ mx: 0, mz: 0, sprint: false, shootHeld: false, shoot: false, slap: false, pass: false, cross: false, relT: 0, big: false }));
    this.aim = { x: 0, y: 0 }; this.kind = 'fast'; this.runners = []; this.outs = this.strikes = this.balls = 0; this.land = null; this.startHalf(3);
  }
  body(d, h, team, idx) { return { d, h, team, idx, x: 0, z: 0, y: 0, vx: 0, vz: 0, heading: 0, state: 'move', t: 0, stamina: 1, side: 1, deke: 0, passT: 0, released: false, streak: 0, tx: 0, tz: 0, stats: { ab: 0, h: 0, hr: 0, r: 0, rbi: 0, k: 0, po: 0, sb: 0 } }; }
  get user() { return this.users[0]; } get input() { return this.inputs[0]; } get ball() { return this.puck; }
  get field() { return 1 - this.poss; } get pitcher() { return this.sides[this.field][0]; } get catcher() { return this.sides[this.field][3]; } get top() { return this.poss === 1; }
  isUser(p) { return !!p && this.users[p.team] === p; } dir(t) { return t ? -1 : 1; } hoopX() { return 0; }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  skill(p) { return this.elite && !p.team && !this.isUser(p) ? ELITE : this.diff[p.team]; }
  gauss() { return (this.rng() + this.rng() + this.rng() - 1.5) * 1.15; }
  pace(p) { return (4.3 + p.h.spd * 0.021) * (this.isUser(p) ? 1 : this.skill(p).speed); }
  runPace(p) { return 5.7 + p.h.spd * 0.03; }
  armSpeed(p) { return (15 + p.h.arm * 0.07) * (this.isUser(p) ? 1 : this.skill(p).arm); }
  /** How big the green zone is. Power swings and heat have a smaller one, and pitches off the plate are harder to hit. */
  window(p) {
    if (p.d.neverMiss) return 1; if (p.team !== this.poss) return (0.04 + p.h.arm * 0.0007) * (p.slap ? 0.62 : 1);
    return (0.05 + p.h.con * 0.0008 + (p.streak >= 3 ? 0.02 : 0)) * (p.slap ? 0.64 : 1) * (this.pt && !this.inZone(this.pt.x, this.pt.y) ? 0.6 : 1);
  }
  inZone(x, y) { return Math.abs(x) <= 1.05 && Math.abs(y) <= 1.05; }

  // ---------- setting up ----------
  spot(p) { // where a fielder stands before the pitch
    return [[0, HZ - MOUND], [-6.6, HZ - 14.8], [6.6, HZ - 14.8], [0, HZ + 1.35]][p.idx];
  }
  bench(p) { return [(p.team ? 1 : -1) * (10.4 + p.idx * 1.05), HZ - 0.3]; }
  startHalf(wait = 2) {
    this.outs = this.strikes = this.balls = 0; this.runners = []; this.play = null; this.phase = 'change'; this.phaseT = wait; this.pt = null; this.land = null;
    for (const p of this.players) { const f = p.team === this.field, [x, z] = f ? this.spot(p) : this.bench(p); Object.assign(p, { x, z, tx: x, tz: z, vx: 0, vz: 0, y: 0, state: 'move', t: 0, stamina: 1, slap: false, heading: f && p.idx < 3 ? 0 : Math.PI, deke: f ? (p.idx === 3 ? ROLE.catch : ROLE.field) : ROLE.wait }); }
    Object.assign(this.puck, { holder: this.pitcher, pass: null, shot: null, fly: null, state: 'held', vx: 0, vy: 0, vz: 0 });
    if (this.q > this.innings) this.runners.push(this.runner(this.sides[this.poss][(this.order[this.poss] + 3) % 4], 2)); // extra innings start with someone on second
    this.nextBatter(true); this.settle();
  }
  runner(p, base) { p.deke = ROLE.run; p.state = 'move'; const r = { p, base, to: base, s: 0, back: false, forced: false, goal: 0 }; [p.x, p.z] = this.at(r); return r; }
  at(r) { const a = BAG[r.base], b = BAG[Math.min(4, r.base + 1)]; return [lerp(a[0], b[0], r.s), lerp(a[1], b[1], r.s)]; }
  nextBatter(now) {
    const S = this.sides[this.poss]; let i = this.order[this.poss]; for (let k = 0; k < 4 && this.runners.some((r) => r.p === S[i]); k++) i = (i + 1) % 4;
    const b = (this.batter = S[i]); this.order[this.poss] = (i + 1) % 4; this.strikes = this.balls = 0; b.deke = ROLE.bat; b.state = 'move'; b.t = 0; b.tx = -0.98; b.tz = HZ - 0.05; if (now) { b.x = b.tx; b.z = b.tz; b.heading = Math.PI / 2; }
  }
  /** Everyone goes back to their places for the next pitch. */
  settle() {
    for (const p of this.sides[this.field]) { [p.tx, p.tz] = this.spot(p); p.deke = p.idx === 3 ? ROLE.catch : ROLE.field; }
    for (const p of this.sides[this.poss]) if (p !== this.batter && !this.runners.some((r) => r.p === p)) { p.deke = ROLE.wait; [p.tx, p.tz] = this.bench(p); }
    for (const r of this.runners) { r.to = r.base; r.s = 0; r.back = r.forced = r.steal = false; r.goal = 0; }
    this.setUsers(); this.aim.x = this.aim.y = 0; this.kind = 'fast'; this.pt = null; this.bunt = false; this.batter.slap = false; const D1 = this.skill(this.pitcher); this.plan = { wait: 0.75 + this.rng() * 0.7 + D1.think, at: 0 }; this.idle = 0; this.land = null;
  }
  setUsers() { for (const t of [0, 1]) if (this.users[t]) this.users[t] = t === this.poss ? this.batter : this.pitcher; }
  toss(from, to, speed = 11) { const b = this.puck; b.holder = null; b.shot = null; b.pass = { to }; const d = hyp(to.x - b.x, to.z - b.z), T = Math.max(0.18, d / speed); b.fly = { x: b.x, y: b.y, z: b.z, tx: to.x, ty: 1.15, tz: to.z, T, t: 0 }; b.state = 'pass'; from.state = 'throw'; from.t = 0; }
  ready() { // back to waiting for a pitch
    this.phase = 'set'; this.phaseT = 0; this.settle(); const b = this.puck; if (b.holder && b.holder !== this.pitcher) this.toss(b.holder, this.pitcher, 12); else if (!b.holder) { b.holder = this.pitcher; b.pass = b.fly = b.shot = null; b.state = 'held'; }
  }

  // ---------- pitching ----------
  throwPitch(at) {
    const p = this.pitcher, k = this.skill(p), me = this.isUser(p), w = this.window(p), off = Math.abs(at - IDEAL), grade = p.d.neverMiss || off <= w ? 'perfect' : off <= w * 2.4 ? 'good' : at < IDEAL ? 'early' : 'late';
    const miss = grade === 'perfect' ? 0.05 : grade === 'good' ? 0.32 : 0.75, spread = me ? miss : miss * 0.75 + k.wild * 1.7, x = clamp(this.aim.x + this.gauss() * spread, -2, 2), y = clamp(this.aim.y + this.gauss() * spread, -1.8, 1.8);
    const kind = p.slap ? 'heat' : this.kind, base = (me ? 0.98 : k.pitch) - p.h.arm * 0.0016 + (grade === 'perfect' ? -0.05 : grade === 'good' ? 0 : 0.12), T = clamp(base + { fast: 0, heat: -0.13, curve: 0.07, slow: 0.3 }[kind], 0.5, 1.5), b = this.puck;
    p.state = 'throw'; p.t = 0; p.slap = false; this.pt = { x, y, T, t: 0, u: 0, kind, grade, bend: kind === 'curve' ? (this.rng() < 0.5 ? -1 : 1) * 0.55 : 0, x0: b.x, y0: 1.75, z0: HZ - MOUND + 0.9 }; b.holder = null; b.pass = null; b.fly = null; b.state = 'pitch'; this.phase = 'pitch'; this.swung = null; this.emit('pitch', { p, kind, grade, user: me });
    for (const r of this.runners) if (r.steal) r.to = r.base + 1;
    const h = this.batter; if (!this.isUser(h)) { // the computer decides now whether and when it will swing
      const s = this.skill(h), good = this.inZone(x, y), go = this.rng() < (good ? (this.strikes > 1 ? 0.94 : 0.8) : s.chase * (kind === 'fast' ? 0.8 : 1.25)), hard = { perfect: 1.35, good: 1, early: 0.72, late: 0.72 }[grade] * { fast: 1, heat: 1.2, curve: 1.22, slow: 1.25 }[kind];
      h.plan = go ? { off: this.gauss() * s.time * hard * (1.35 - h.h.con / 200) - (kind === 'slow' ? 0.05 : 0), power: this.rng() < h.h.pow / 330, ax: this.gauss(), ay: this.rng() < 0.45 ? -0.7 : this.rng() * 0.9 - 0.3 } : null; h.state = 'wind'; h.t = 0;
    }
  }
  swing(p, at, power, ax, ay) {
    if (this.swung) return; const w = this.window(p), off = at - IDEAL, a = Math.abs(off), sure = p.d.neverMiss, grade = sure || a <= w ? 'perfect' : a <= w * 2.1 ? 'good' : off < 0 ? 'early' : 'late', touch = sure || a <= w * 2.6;
    this.swung = { p, off, power, ax, ay, grade, touch, w }; if (!touch || off > -0.1) { p.state = 'swing'; p.t = 0; } this.emit('swing', { p, grade, user: this.isUser(p), power }); if (touch && this.pt.u >= IDEAL) this.contact();
  }
  /** Bat meets ball. */
  contact() {
    const s = this.swung, p = s.p, b = this.puck, sure = p.d.neverMiss, R = this.rng, pw = p.h.pow, bunt = s.bunt; s.done = true; p.state = 'swing'; p.t = 0.08; let v, up, side;
    if (bunt) { v = 4 + R() * 2; up = -0.1; side = (R() < 0.5 ? -1 : 1) * (0.25 + R() * 0.4); }
    else if (sure) { v = 19.5 + R() * 3; up = 0.6 + R() * 0.14; side = clamp((s.ax || 0) * 0.45 + this.gauss() * 0.2, -0.62, 0.62); }
    else if (s.grade === 'perfect') { v = (13.9 + pw * 0.036) * (s.power ? 1.13 : 1) + this.gauss() * 0.8; up = 0.3 - s.ay * 0.17 + this.gauss() * 0.26; side = s.ax * 0.42 + (s.off / s.w) * 0.16 + this.gauss() * 0.16; }
    else if (s.grade === 'good') { v = (10.8 + pw * 0.03) * (s.power ? 1.1 : 1) + this.gauss() * 1.6; up = 0.1 - s.ay * 0.17 + this.gauss() * 0.62; side = s.ax * 0.3 + Math.sign(s.off) * 0.28 + this.gauss() * 0.32; }
    else { v = 6.5 + pw * 0.02 + R() * 4; up = 0.12 + this.gauss() * 1; side = Math.sign(s.off) * (0.5 + R() * 0.75) + this.gauss() * 0.15; }
    up = clamp(up, -0.25, 1.15); const c = Math.cos(up); Object.assign(b, { x: 0, y: clamp(ZONE.y + this.pt.y * ZONE.h, 0.5, 1.4), z: HZ - 0.35, vx: Math.sin(side) * c * v, vy: Math.sin(up) * v, vz: -Math.cos(side) * c * v, holder: null, pass: null, fly: null, shot: { p }, state: 'shot', gone: false, hop: false, dead: false });
    this.play = { hit: true, touched: false, over: false, t: 0, outs: this.outs, power: v }; this.phase = 'live'; this.pt = null; p.stats.ab++; p.slap = false;
    const r = this.runner(p, 0); r.batter = true; r.to = 1; p.state = 'swing'; r.wait = 0.24; this.play.br = r; this.path = this.trace(); const air = this.path.land.t, carry = this.path.land.r;
    let forced = true; this.runners.sort((a, c2) => a.base - c2.base); this.chain = [r]; for (let n = 1; n < 4; n++) { const o = this.runners.find((q) => q.base === n); if (!o) forced = false; if (o && forced) { o.forced = true; this.chain.push(o); } }
    for (const o of this.runners) o.from = o.base; r.forced = true; this.runners.unshift(r); this.play.air = air > 0.75 && !this.path.homer; for (const o of this.runners) if (o !== r && (o.forced || o.steal)) o.to = o.base + 1;
    this.land = air > 0.5 ? { x: this.path.land.x, z: this.path.land.z } : null; this.emit('hit', { p, grade: s.grade, v, carry, power: s.power, user: this.isUser(p), homer: this.path.homer }); this.assign(true);
  }
  /** Follows the ball ahead of time: where it will be, where it comes down, and whether it clears the fence. */
  trace() {
    const b = { ...this.puck }, pts = [], h = 1 / 30; let land = null, homer = false; for (let i = 0; i < 180; i++) { const w = this.fly(b, h); pts.push([b.x, b.y, b.z]); if (w === 'homer') homer = true; if ((w === 'bounce' || homer) && !land) land = { x: b.x, z: b.z, t: (i + 1) * h, r: hyp(b.x, b.z - HZ), foul: !homer && this.foul(b.x, b.z) }; if (homer && b.y < -1) break; }
    land ||= { x: b.x, z: b.z, t: 6, r: hyp(b.x, b.z - HZ), foul: this.foul(b.x, b.z) }; return { pts, land, homer, h };
  }
  foul(x, z) { return Math.abs(x) > HZ - z + 0.15; }
  /** Moves a loose ball. Says when it bounces or leaves the park. */
  fly(b, dt) {
    let what = ''; b.x += b.vx * dt; b.z += b.vz * dt; if (b.y > 0.11 || b.vy > 0.01) { b.vy -= G * dt; b.y += b.vy * dt; if (b.y <= 0.11 && b.vy < 0 && !b.gone) { b.y = 0.11; if (b.vy < -1.2) { b.vy *= -0.42; b.vx *= 0.8; b.vz *= 0.8; } else b.vy = 0; what = 'bounce'; b.hop = true; } } else { const k = Math.exp(-dt * 0.55); b.vx *= k; b.vz *= k; }
    const r = hyp(b.x, b.z - HZ); if (r > FENCE && !b.gone) { if (b.y > WALL && !b.hop && !this.foul(b.x, b.z)) { b.gone = true; return 'homer'; } if (!this.foul(b.x, b.z)) { const nx = b.x / r, nz = (b.z - HZ) / r, vn = b.vx * nx + b.vz * nz; if (vn > 0) { b.vx -= 1.4 * vn * nx; b.vz -= 1.4 * vn * nz; what = what || 'wall'; } b.x = nx * FENCE; b.z = HZ + nz * FENCE; } } return what;
  }
  strike(why) {
    this.strikes++; this.pt = null; if (this.strikes >= 3) { const p = this.batter; this.pitcher.stats.k++; p.stats.ab++; p.streak = 0; this.outs++; this.emit('out', { p, by: this.pitcher, how: 'strikeout', n: this.outs }); this.benchHim(p); this.batter = null; } else this.emit('strike', { p: this.pitcher, why, n: this.strikes });
  }
  benchHim(p) { p.deke = ROLE.wait; p.state = 'move'; p.slap = false; [p.tx, p.tz] = this.bench(p); }
  /** The pitch got past the batter, or the swing missed. */
  through() {
    const c = this.catcher, b = this.puck, good = this.pt && this.inZone(this.pt.x, this.pt.y), miss = !!this.swung; if (!miss) this.batter.state = 'move'; b.holder = c; b.fly = b.pass = b.shot = null; b.state = 'held'; this.emit('catch', { p: c });
    if (miss || good) this.strike(miss ? 'swing' : 'look'); else { this.pt = null; this.balls++; if (this.balls >= 4) return this.walk(); this.emit('ball', { n: this.balls, p: this.pitcher }); }
    if (this.outs >= 3) return this.finishPlay(); const thief = this.runners.find((r) => r.to > r.base); if (thief) { this.play = { hit: false, t: 0, outs: this.outs, touched: true, steal: true }; this.phase = 'live'; this.chain = []; this.assign(true); return; }
    this.finishPlay();
  }
  walk() {
    const p = this.batter; this.emit('walk', { p }); this.batter = null; const r = this.runner(p, 0); r.goal = 1; let n = 1; for (;;) { const o = this.runners.find((q) => q.base === n); if (!o) break; o.goal = n + 1; n++; } this.runners.push(r); for (const o of this.runners) { if (o.steal && !o.goal) o.goal = 0; if (o.goal) o.to = o.base + 1; else { o.back = o.s > 0; o.to = o.s > 0 ? o.base + 1 : o.base; } } this.phase = 'trot'; this.play = { hit: false, t: 0, outs: this.outs, trot: 6.5 };
  }

  // ---------- the ball in play ----------
  chaser(t = this.field) { // who gets to the ball first
    let best = null, bt = 1e9; for (const p of this.sides[t]) { const e = this.reach(p); if (e.t < bt) { bt = e.t; best = p; } } return best;
  }
  /** The soonest a fielder can meet the ball, and where. */
  reach(p) {
    const v = this.pace(p) * 0.94, P = this.path, i0 = Math.floor((this.play?.t || 0) / P.h), n = P.pts.length; for (let i = i0; i < n; i += 2) { const q = P.pts[i], t = (i - i0) * P.h; if (q[1] > 2.1 || hyp(q[0], q[2] - HZ) > FENCE - 0.3) continue; if (hyp(q[0] - p.x, q[2] - p.z) <= v * t + 0.55) return { t, x: q[0], z: q[2] }; } const q = P.pts[n - 1]; return { t: 6 + hyp(q[0] - p.x, q[2] - p.z) / v, x: clamp(q[0], -14, 14), z: Math.max(-8, q[2]) };
  }
  assign(first) {
    const F = this.sides[this.field], b = this.puck; let ch = b.holder || b.pass?.to; if (!ch || ch.team !== this.field) { ch = this.chaser(); const u = this.users[this.field]; if (first && u && !ch.catcher) this.users[this.field] = ch; }
    this.lead = ch; const need = [], add = (n) => { if (n > 0 && !need.includes(n)) need.push(n); }; for (const r of [...this.runners].sort((a, c) => c.base - a.base)) if (r.to > r.base) add(r.back ? r.base : r.to); if (this.play?.br?.s < 1 && this.play?.br?.base === 0) add(1); add(4); add(2); add(1); add(3);
    const free = F.filter((p) => p !== ch); this.cover = {}; if (free.includes(this.sides[this.field][3])) { this.cover[4] = this.catcher; free.splice(free.indexOf(this.catcher), 1); }
    for (const n of need) if (!this.cover[n] && free.length) { free.sort((a, c) => hyp(a.x - BAG[n][0], a.z - BAG[n][1]) - hyp(c.x - BAG[n][0], c.z - BAG[n][1])); this.cover[n] = free.shift(); }
    this.coverT = 0.45;
  }
  gain(p) {
    const b = this.puck, air = this.play?.hit && !this.play.touched && !b.hop && !b.gone, thrown = !!b.pass; b.holder = p; b.pass = b.fly = b.shot = null; b.state = 'held'; b.vx = b.vy = b.vz = 0; p.held = 0; this.land = null; if (!p.catcher && this.users[p.team]) this.users[p.team] = p;
    if (this.play) this.play.touched = true; this.emit('catch', { p, thrown }); if (air) { const r = this.play.br; p.stats.po++; this.play.air = false; this.out(r, 'fly', p); for (const o of this.runners) { o.forced = false; if (o.s > 0) o.back = true; else o.to = o.base; } } this.assign();
  }
  out(r, how, by) {
    this.runners.splice(this.runners.indexOf(r), 1); this.outs++; r.p.streak = 0; if (r === this.play?.br) this.batter = null; const i = this.chain?.indexOf(r) ?? -1; if (i >= 0) for (const o of this.chain.slice(i + 1)) o.forced = false; this.benchHim(r.p); r.p.outT = 0.8; if (how !== 'fly') by.stats.po++; this.emit('out', { p: r.p, by, how, n: this.outs });
  }
  homeRun(p) { p.stats.hr++; p.stats.h++; p.streak++; this.phase = 'trot'; this.play.trot = 12.5; this.land = null; for (const r of this.runners) { r.goal = 4; r.back = false; r.to = r.base + 1; } this.emit('homer', { p, n: this.runners.length }); }
  runScored(r) {
    this.runners.splice(this.runners.indexOf(r), 1); const p = r.p, pts = p.d.worth || 1, t = p.team; this.score[t] += pts; p.stats.r++; const by = this.play?.br?.p; if (by) by.stats.rbi++; this.emit('run', { p, team: t, pts, by }); if (r === this.play?.br) this.batter = null; this.benchHim(p);
    if (t === 0 && this.q >= this.innings && this.score[0] > this.score[1]) this.won = true;
  }
  /** Which base a throw should go to: where you push the stick, or else wherever it can still get someone out. */
  pickBase(p, mx, mz) {
    if (hyp(mx, mz) > 0.3) { let b = 0, v = -9; for (let n = 1; n < 5; n++) { const dx = [0, 1, 0, -1, 0][n], dz = [0, 0, -1, 0, 1][n], q = (dx * mx + dz * mz) / hyp(mx, mz); if (q > v) { v = q; b = n; } } return b; } return this.best(p) || 0;
  }
  passTarget(p, mx, mz) { if (this.phase !== 'live') return null; const n = this.pickBase(p, mx, mz); return n ? { x: BAG[n][0], z: BAG[n][1] } : null; }
  throwTime(p, n) { const c = this.cover?.[n], [x, z] = BAG[n], far = hyp(p.x - x, p.z - z); if (!c || c === p) return 99; return Math.max(far / this.armSpeed(p) + 0.14, hyp(c.x - x, c.z - z) / this.pace(c)); }
  best(p) {
    let top = 0, val = 0; for (const r of this.runners) { if (r.to <= r.base) continue; const n = r.back ? r.base : r.to, left = (r.back ? r.s : 1 - r.s) * BASE / this.runPace(r.p) + (r.wait || 0), self = hyp(p.x - BAG[n][0], p.z - BAG[n][1]) / this.pace(p), quick = Math.min(self, this.throwTime(p, n)); if (quick < left - 0.02) { const v = 1 + n + (r.forced ? 1 : 0); if (v > val) { val = v; top = n; } } } return top;
  }
  throwTo(p, n) { const b = this.puck, c = this.cover[n]; if (b.holder !== p || !n || !c || c === p) return false; const [x, z] = BAG[n], v = this.armSpeed(p), d = hyp(x - b.x, z - b.z); this.toss(p, c, v); Object.assign(b.fly, { tx: x, tz: z, T: Math.max(0.16, d / v) }); this.emit('pass', { p, to: c }); return true; }
  /** Would this runner make the next base? */
  canTake(r, n) {
    const ahead = this.runners.find((o) => o !== r && o.base === n && (o.back || !(o.to > n))); if (ahead && n < 4) return false; if (this.runners.some((o) => o !== r && o.base === n - 1 && o.to === n && !o.back)) return false;
    const push = this.push?.[r.p.team] || 0, t = BASE / this.runPace(r.p), b = this.puck, [x, z] = BAG[n]; if (push < 0) return false; let ball; if (b.holder) ball = Math.min(hyp(b.holder.x - x, b.holder.z - z) / this.pace(b.holder), hyp(b.x - x, b.z - z) / this.armSpeed(b.holder) + 0.3 + Math.max(0, 0.45 - (b.holder.held || 0))); else if (b.pass) ball = hyp(b.fly.tx - x, b.fly.tz - z) / 20 + (b.fly.T - b.fly.t) + 0.35; else { const e = this.reach(this.lead); ball = e.t + hyp(e.x - x, e.z - z) / this.armSpeed(this.lead) + 0.75; }
    return t < ball - (push > 0 ? -0.5 : 0.04);
  }
  run(dt) {
    const trot = this.phase === 'trot', P = this.play; this.runners.sort((a, b) => b.base + b.s - a.base - a.s);
    for (const r of [...this.runners]) {
      const p = r.p; if (r.wait > 0) { r.wait -= dt; if (r.wait > 0) continue; p.state = 'move'; } const boost = this.isUser(p) && this.inputs[p.team].sprint ? 1.06 : 1, v = trot && r.goal ? P.trot : this.runPace(p) * boost;
      if (r.back) { r.s -= v * dt / BASE; if (r.s <= 0) { r.s = 0; r.back = false; r.to = r.base; } }
      else if (r.to > r.base) {
        const hold = !trot && P?.air && !P.touched && !r.batter && !r.steal; if (!(hold && r.s > 0.28)) r.s += v * dt / BASE;
        if (r.s >= 1) { r.base = r.to; r.s = 0; r.forced = false; if (r.steal && !P?.hit) { p.stats.sb++; this.emit('steal', { p }); } r.steal = false; if (r.base === 4) { this.runScored(r); continue; } if (trot ? r.goal > r.base : this.outs < 3 && !(P?.air && !P.touched) && this.canTake(r, r.base + 1)) r.to = r.base + 1; else r.to = r.base; }
      } else if (!trot && this.phase === 'live' && !(P?.air && !P.touched) && this.canTake(r, r.base + 1)) r.to = r.base + 1;
      const [x, z] = this.at(r); p.vx = (x - p.x) / dt; p.vz = (z - p.z) / dt; if (hyp(p.vx, p.vz) > 14) p.vx = p.vz = 0; p.x = x; p.z = z; const a = BAG[r.base], b = BAG[Math.min(4, r.base + 1)], s = r.back ? -1 : 1; p.heading = r.to > r.base ? Math.atan2((b[0] - a[0]) * s, (b[1] - a[1]) * s) : Math.atan2(-x, HZ - z || 1);
      p.state = !trot && r.to > r.base && !r.back && r.to > 1 && r.s > 0.82 && this.puck.pass ? 'slide' : 'move';
    }
  }
  tags() {
    const h = this.puck.holder; if (!h || h.team !== this.field) return; for (const r of [...this.runners]) { if (this.outs >= 3) return; const n = r.to > r.base ? r.to : 0, on = (k) => hyp(h.x - BAG[k][0], h.z - BAG[k][1]) < 0.85; if (r.forced && n && on(n)) this.out(r, 'force', h); else if (r.back && on(r.base)) this.out(r, 'double', h); else if (r.s > 0.03 && r.s < 0.98 && hyp(h.x - r.p.x, h.z - r.p.z) < 0.95) this.out(r, 'tag', h); }
  }
  go(p, x, z, v, dt) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), s = Math.min(v, d / dt); if (d < 0.04) { p.vx = p.vz = 0; return true; } p.vx += (dx / d * s - p.vx) * Math.min(1, dt * 14); p.vz += (dz / d * s - p.vz) * Math.min(1, dt * 14); p.x += p.vx * dt; p.z += p.vz * dt; if (d > 0.3) this.face(p, Math.atan2(dx, dz), dt); return d < 0.3; }
  face(p, a, dt, r = 12) { p.heading += Math.atan2(Math.sin(a - p.heading), Math.cos(a - p.heading)) * Math.min(1, dt * r); }
  hand(p) { const c = Math.cos(p.heading), s = Math.sin(p.heading), k = p.d.h / 1.95, lx = (p.catcher && p.deke === ROLE.catch ? 0.05 : -0.2) * k, lz = 0.36 * k; return [p.x + lx * c + lz * s, (p.deke === ROLE.catch && this.phase !== 'live' ? 0.75 : 1.12) * k, p.z - lx * s + lz * c]; }
  fielders(dt) {
    const b = this.puck, t = this.field, u = this.users[t], i = this.inputs[t]; if ((this.coverT -= dt) <= 0) this.assign();
    if (u && i.cross && b.holder !== u) { const L = this.sides[t].filter((p) => p !== u && !p.catcher).sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z)); this.users[t] = L[0]; }
    for (const p of this.sides[t]) {
      const me = this.users[t] === p, has = b.holder === p, k = this.skill(p), stick = me && hyp(i.mx, i.mz) > 0.15; let v = this.pace(p); if (p.state === 'dive') { p.vx *= Math.exp(-dt * 2.6); p.vz *= Math.exp(-dt * 2.6); p.x += p.vx * dt; p.z += p.vz * dt; if (p.t > 0.75) p.state = 'move'; else continue; } if (p.state === 'throw' && p.t < 0.22) continue; else if (p.state === 'throw' && p.t > 0.4) p.state = 'move';
      if (me && !has && (i.shoot || i.slap) && !b.pass && b.shot) { const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz) || 1; if (d < 5) { p.state = 'dive'; p.t = 0; p.heading = Math.atan2(dx, dz); p.vx = dx / d * 7.2; p.vz = dz / d * 7.2; continue; } }
      if (stick) { const l = Math.max(1, hyp(i.mx, i.mz)), fast = i.sprint && p.stamina > 0.03; if (fast) { v *= 1.18; if (!p.d.neverMiss) p.stamina = Math.max(0, p.stamina - dt * 0.35); } p.vx += (i.mx / l * v - p.vx) * Math.min(1, dt * 13); p.vz += (i.mz / l * v - p.vz) * Math.min(1, dt * 13); p.x += p.vx * dt; p.z += p.vz * dt; this.face(p, Math.atan2(i.mx, i.mz), dt); }
      if (has) {
        p.held += dt; if (me && (i.pass || i.shoot || i.slap)) { const n = this.pickBase(p, i.mx, i.mz); if (this.throwTo(p, n)) continue; }
        if (!stick) { const wait = me ? 0.9 : this.play.hit ? 0.08 + k.think * 0.55 : 0.05, n = this.best(p); if (n) { const self = hyp(p.x - BAG[n][0], p.z - BAG[n][1]) / v; if (self < this.throwTime(p, n) + 0.12) this.go(p, ...BAG[n], v, dt); else if (p.held > wait) { this.throwTo(p, n); continue; } else { p.vx *= 0.8; p.vz *= 0.8; this.face(p, Math.atan2(BAG[n][0] - p.x, BAG[n][1] - p.z), dt); } } else { p.vx *= 0.9; p.vz *= 0.9; } }
      } else if (!stick) {
        const c = Object.keys(this.cover).find((n) => this.cover[n] === p); if (p === this.lead && !b.pass) { if (this.play.t > 0.24 + k.think * 0.6 || me) { const e = this.reach(p); this.go(p, e.x, e.z, v, dt); } } else if (b.pass?.to === p) this.go(p, b.fly.tx, b.fly.tz, v * 1.15, dt); else if (c) { if (this.go(p, ...BAG[c], v, dt)) this.face(p, Math.atan2(b.x - p.x, b.z - p.z), dt); } else this.face(p, Math.atan2(b.x - p.x, b.z - p.z), dt);
      }
      const r = hyp(p.x, p.z - HZ); if (r > FENCE - 0.6) { p.x *= (FENCE - 0.6) / r; p.z = HZ + (p.z - HZ) * (FENCE - 0.6) / r; } p.x = clamp(p.x, -16, 16); p.z = Math.min(HZ + 2.6, p.z);
    }
    if (b.shot && !b.gone && this.play.t > 0.12) for (const p of this.sides[t]) { const d = hyp(b.x - p.x, b.z - p.z), dive = p.state === 'dive', R = (dive ? 1.5 : 0.82) + (this.users[t] === p ? 0.12 : 0); if (d < R && b.y < (dive ? 1.7 : 2.35) && !(p.miss > this.time)) { if (this.rng() < (this.users[t] === p ? 0 : this.skill(p).drop * (1.4 - p.h.glv / 130) * (b.hop ? 0.7 : 1))) { p.miss = this.time + 0.7; b.vx *= 0.35; b.vz *= 0.35; b.vy = 1; b.hop = true; this.play.touched = true; this.path = this.trace(); this.play.t = 0.2; this.emit('drop', { p }); break; } this.gain(p); break; } }
  }
  stepBall(dt) {
    const b = this.puck; if (b.holder) { [b.x, b.y, b.z] = this.hand(b.holder); b.vx = b.holder.vx; b.vz = b.holder.vz; return; }
    if (b.fly) { const f = b.fly; f.t += dt; const u = Math.min(1, f.t / f.T), px = b.x, pz = b.z; b.x = lerp(f.x, f.tx, u); b.z = lerp(f.z, f.tz, u); b.y = lerp(f.y, f.ty, u) + 4.9 * f.T * f.T * u * (1 - u); b.vx = (b.x - px) / dt; b.vz = (b.z - pz) / dt; if (u >= 1) { const c = b.pass.to; if (this.phase !== 'live' || hyp(c.x - b.x, c.z - b.z) < 1.5) this.gain(c); else if (f.t > f.T + 0.9) { c.x = b.x; c.z = b.z; this.gain(c); } } return; }
    if (b.state === 'pitch' && this.pt) { const q = this.pt, s = q.u / IDEAL, k = Math.min(1.12, s), px = b.x, pz = b.z; b.x = lerp(q.x0, q.x * ZONE.w, k) + Math.sin(Math.min(1, k) * Math.PI) * q.bend * 0.7; b.y = lerp(q.y0, ZONE.y + q.y * ZONE.h, k) + Math.sin(Math.min(1, k) * Math.PI) * (q.kind === 'slow' ? 0.55 : q.kind === 'curve' ? 0.4 : 0.16); b.z = lerp(q.z0, HZ - 0.2, k); b.vx = (b.x - px) / dt; b.vz = (b.z - pz) / dt; return; }
    if (b.shot) { const w = this.fly(b, dt); if (w === 'homer') this.homeRun(b.shot.p); else if (w === 'bounce' || w === 'wall') { this.emit('bounce', { v: Math.min(1, Math.abs(b.vy) / 5) }); if (!this.play.touched && this.phase === 'live') { if (w === 'bounce' && this.foul(b.x, b.z)) return this.foulBall(); this.play.touched = true; this.play.air = false; this.land = null; } } if (b.y < -3) { b.y = -3; b.vx = b.vy = b.vz = 0; } }
  }
  foulBall() { // everybody goes back
    const p = this.play.br.p; p.stats.ab--; this.runners.splice(this.runners.indexOf(this.play.br), 1); p.deke = ROLE.bat; p.state = 'move'; this.batter = p; p.tx = -0.98; p.tz = HZ - 0.05; if (this.strikes < 2) this.strikes++; this.emit('foul', { p, n: this.strikes }); for (const r of this.runners) { r.steal = false; r.to = r.base = r.from ?? r.base; r.s = 0; } this.puck.shot = null; this.puck.vx = this.puck.vz = 0; this.play = null; this.land = null; this.phase = 'break'; this.phaseT = 0.9; this.puck.dead = true;
  }

  // ---------- between plays ----------
  finishPlay() {
    const P = this.play; if (P?.hit && P.br) { const r = P.br, p = r.p; if (this.runners.includes(r)) { this.batter = null; if (this.outs === P.outs) { p.stats.h++; p.streak++; this.emit('base', { p, n: r.base }); } } }
    this.play = null; this.land = null; for (const r of this.runners) { r.to = r.base; r.s = 0; r.back = false; r.steal = false; }
    if (this.won) return this.finish(); if (this.outs >= 3) { this.phase = 'break'; this.phaseT = 1.5; this.after = 'half'; return; } this.after = ''; this.phase = 'break'; this.phaseT = this.batter ? 0.45 : 0.8; if (!this.batter) this.nextBatter(false);
  }
  finish() { this.phase = 'over'; this.puck.shot = null; this.emit('buzzer', { q: this.q }); this.emit('over'); }
  nextHalf() {
    if (this.poss === 1) { if (this.q >= this.innings && this.score[0] > this.score[1]) return this.finish(); this.poss = 0; } else { if (this.q >= this.innings && this.score[0] !== this.score[1]) return this.finish(); this.poss = 1; this.q++; } this.batter = null; this.startHalf(); this.emit('half', { q: this.q, team: this.poss });
  }
  /** Everyone without a job strolls to where they belong. */
  drift(dt) {
    const on = new Set(this.runners.map((r) => r.p)); for (const p of this.players) { p.outT = Math.max(0, (p.outT || 0) - dt); if (p.state === 'throw' && p.t > 0.4) p.state = 'move'; if (p.state === 'dive' && p.t > 0.75) p.state = 'move'; if (p.state === 'slide') p.state = 'move'; if (on.has(p) || p.state === 'dive') continue; if (this.phase === 'live' && p.team === this.field) continue;
      if (p.state === 'swing') { if (p.t > 0.5) p.state = 'move'; else continue; } const home = this.go(p, p.tx, p.tz, p.team === this.field ? 7.5 : 5.6, dt); if (home) this.face(p, p.deke === ROLE.bat ? Math.PI / 2 : p.deke === ROLE.catch || p.deke === ROLE.wait ? Math.PI : 0, dt, 9); }
  }
  clear() { for (const i of this.inputs) i.shoot = i.slap = i.pass = i.cross = false; }
  step(dt) {
    this.time += dt; if (this.push) for (const t of [0, 1]) if (this.pushT?.[t] > 0 && (this.pushT[t] -= dt) <= 0) this.push[t] = 0;
    for (const p of this.players) { if (p.state !== 'move' && p.state !== 'wind') p.t += dt; p.passT = Math.max(0, p.passT - dt); if (p.stamina < 1 && !(this.isUser(p) && this.inputs[p.team].sprint)) p.stamina = Math.min(1, p.stamina + dt * 0.3); }
    if (this.phase === 'over') { this.drift(dt); this.stepBall(dt); return this.clear(); }
    this.act(dt); this.drift(dt); if (this.phase === 'trot' || this.phase === 'live') this.run(dt); else for (const r of this.runners) if (r.to > r.base && this.phase === 'pitch') { this.runOne(r, dt); } else this.lead1(r, dt);
    this.stepBall(dt);
    if (this.phase === 'live') { const P = this.play; P.t += dt; this.fielders(dt); if (this.phase === 'live') { this.tags(); const still = this.runners.every((r) => r.to === r.base && r.s === 0), h = this.puck.holder; if (h && still) P.still = (P.still || 0) + dt; else P.still = 0; if (this.outs >= 3 || (this.won && !P.homer) || P.still > 0.4 || (h && P.t > 14)) this.finishPlay(); } }
    else if (this.phase === 'trot') { this.play.t += dt; if (!this.runners.some((r) => r.goal > r.base) && this.play.t > 0.8) { this.puck.shot = null; this.finishPlay(); } }
    this.clear();
  }
  runOne(r, dt) { const p = r.p; r.s = Math.min(0.98, r.s + this.runPace(p) * dt / BASE); const [x, z] = this.at(r); p.vx = (x - p.x) / dt; p.vz = (z - p.z) / dt; if (hyp(p.vx, p.vz) > 14) p.vx = p.vz = 0; p.x = x; p.z = z; p.heading = Math.atan2(p.vx, p.vz); }
  lead1(r, dt) { const [x, z] = BAG[r.base]; this.go(r.p, x, z, 6, dt); if (hyp(r.p.x - x, r.p.z - z) < 0.3) this.face(r.p, Math.atan2(-x, HZ - z), dt); }
  /** Pitching, batting and the waits in between. */
  act(dt) {
    const b = this.puck, P = this.pitcher, H = this.batter, pi = this.inputs[this.field], hi = this.inputs[this.poss], pu = this.isUser(P), hu = this.isUser(H);
    if (this.phase === 'change' || this.phase === 'break') { this.phaseT -= dt; if (this.phaseT <= 0) { if (this.after === 'half') { this.after = ''; this.nextHalf(); } else { if (b.dead) { b.dead = false; b.holder = P; } this.ready(); if (this.time > 0 && this.phase === 'set') this.plan.wait += 0.1; } } return; }
    if (this.phase === 'live' || this.phase === 'trot') { const t = this.poss; if (this.users[t] && this.phase === 'live') { if (hi.pass || hi.cross) { this.push ||= [0, 0]; this.pushT ||= [0, 0]; this.push[t] = hi.pass ? 1 : -1; this.pushT[t] = 1; } if (!this.runners.some((r) => r.p === this.users[t])) this.users[t] = this.runners[0]?.p || this.users[t]; } return; }
    if (!H) return;
    // the batter
    if (hu) {
      if ((hi.shoot || hi.slap) && !this.swung) { H.state = 'wind'; H.slap = !!hi.slap; if (this.phase === 'set') H.t = 0; hi.big = !!hi.slap; hi.relT = 0; }
      if (hi.pass && !this.swung) { this.bunt = !this.bunt; if (this.bunt) this.emit('bunt', { p: H }); }
      if (hi.cross && this.phase === 'set') { const r = [...this.runners].sort((a, c) => c.base - a.base).find((q) => q.base < 3 && !this.runners.some((o) => o.base === q.base + 1 && !o.steal)); if (r) { r.steal = !r.steal; this.emit('sign', { p: r.p, on: r.steal }); } }
    } else if (this.phase === 'set' && !this.plan.sign) { this.plan.sign = true; const r = this.runners.find((q) => q.base === 1 && !this.runners.some((o) => o.base === 2)); if (r && this.rng() < (r.p.h.spd - 60) / 260) r.steal = true; }
    if (this.phase === 'set') {
      if (H.state === 'wind' && hu) { H.t = 0; if (!hi.shootHeld) H.state = 'move'; } if (b.holder !== P || hyp(P.x - P.tx, P.z - P.tz) > 0.5 || hyp(H.x - H.tx, H.z - H.tz) > 0.4) return; this.phaseT += dt;
      if (pu) {
        this.idle += dt; this.aim.x = clamp(this.aim.x + pi.mx * dt * 2.6, -1.5, 1.5); this.aim.y = clamp(this.aim.y - pi.mz * dt * 2.6, -1.4, 1.4); if (pi.pass && P.state !== 'wind') { this.kind = PITCHES[(PITCHES.indexOf(this.kind) + 1) % 3]; this.emit('kind', { kind: this.kind }); }
        if ((pi.shoot || pi.slap) && P.state !== 'wind') { P.state = 'wind'; P.t = 0; P.slap = !!pi.slap; pi.relT = 0; } else if (P.state === 'wind') { P.t += dt; if (!pi.shootHeld || P.t >= METER) { this.throwPitch(pi.relT || P.t); pi.relT = 0; } } else if (this.idle > 14) { P.state = 'wind'; P.t = 0; pi.shootHeld = false; this.throwPitch(IDEAL + 0.2); }
      } else if (P.state === 'wind') { P.t += dt; if (P.t >= this.plan.at) this.throwPitch(P.t); }
      else if (this.phaseT > this.plan.wait) { const k = this.skill(P), r = this.rng(); P.state = 'wind'; P.t = 0; P.slap = r < 0.13; this.kind = r < 0.6 ? 'fast' : r < 0.82 ? 'curve' : 'slow'; const waste = this.strikes === 2 && this.balls < 2 && this.rng() < 0.35; this.aim.x = (this.rng() - 0.5) * (waste ? 3 : 1.5); this.aim.y = (this.rng() - 0.5) * (waste ? 2.4 : 1.4); this.plan.at = clamp(IDEAL + this.gauss() * (0.05 + k.wild * 0.32), 0.3, 0.92); }
      return;
    }
    // the pitch is on its way
    const q = this.pt; if (!q) return; const was = q.u; q.t += dt; q.u += dt * IDEAL / q.T; if (H.state === 'wind') H.t = q.u;
    if (this.bunt && !this.swung && q.u >= IDEAL) { this.swung = { p: H, off: 0, power: false, ax: 0, ay: 0, grade: 'good', touch: this.inZone(q.x, q.y) || this.rng() < 0.4, w: 0.1, bunt: true }; this.bunt = false; this.emit('swing', { p: H, grade: '', user: hu }); if (this.swung.touch) return this.contact(); }
    if (hu && H.state === 'wind' && !this.swung && !hi.shootHeld) { this.swing(H, hi.relT || q.u, H.slap, hi.mx, hi.mz); hi.relT = 0; if (this.phase !== 'pitch') return; }
    if (!hu && H.plan && !this.swung && q.u >= IDEAL + H.plan.off) { const k = H.plan; this.swing(H, q.u, k.power, k.ax, k.ay); if (this.phase !== 'pitch') return; }
    const s = this.swung; if (s?.touch) { if (H.state !== 'swing' && q.u > IDEAL - 0.1) { H.state = 'swing'; H.t = 0; } if (q.u >= IDEAL) return this.contact(); }
    const end = !s && hu && H.state === 'wind' && this.online ? METER : IDEAL * 1.17; if (q.u >= end && was < end + 1 && !(s?.touch)) { if (!s && hu && H.state === 'wind' && !this.online && q.u < METER && this.window(H) * 2.6 + IDEAL > q.u) return; this.through(); }
  }
}
