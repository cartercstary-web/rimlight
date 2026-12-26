// Football rules, passes, tackles and computer players. No drawing, so whole games can run in tests.
// Three players and a lineman a side, on a 50-yard field. Team 0 always attacks to the right.
import { byId } from '../roster.js';
export const GL = 17, EX = 20.2, HW = 8, YD = GL * 2 / 50, BAR = 2.9, POST = 1.8, IDEAL = 0.62, METER = 0.95;
const TEN = YD * 10, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot;
export const DIFF = {
  rookie: { speed: 0.88, think: 0.5, err: 0.2, tackle: 0.72, cover: 0.86, hands: -0.08 },
  pro: { speed: 0.97, think: 0.3, err: 0.13, tackle: 0.95, cover: 0.96, hands: 0 },
  legend: { speed: 1, think: 0.2, err: 0.1, tackle: 1.05, cover: 1.01, hands: 0.02 } };
const ELITE = { speed: 1.12, think: 0.08, err: 0.03, tackle: 1.5, cover: 1.12, hands: 0.15 };
export const TEAM_STAT = { three: 'arm', mid: 'arm', spd: 'spd', hnd: 'hnd', def: 'def', fin: 'str', reb: 'str' };
export const LABEL = { arm: 'Throwing', hnd: 'Hands', spd: 'Speed', def: 'Tackling', str: 'Strength' };
/** The same characters as basketball, with their ratings turned into football ones. */
export function gridStats(d, boost) {
  const r = d.r, o = { arm: Math.round((r.three + r.mid) / 2), hnd: r.hnd, spd: r.spd, def: r.def, str: Math.round((r.fin + r.reb) / 2) }, k = TEAM_STAT[boost];
  if (k) o[k] = Math.min(99, o[k] + 6); return o;
}
export const roleOf = (h) => { const v = Object.values(h); if (Math.max(...v) - Math.min(...v) <= 9) return 'All-rounder'; return { arm: 'Quarterback', hnd: 'Receiver', spd: 'Speedster', def: 'Linebacker', str: 'Power runner' }[Object.keys(h).reduce((a, k) => (h[k] > h[a] ? k : a))]; };
// Routes: how far upfield, and how far toward the middle, for the top and bottom receiver.
export const PLAYS = [
  { name: 'Quick slants', r: [[[1.6, 0], [9, 5.2]], [[2.4, 0], [10, 3.6]]] }, { name: 'Go long', r: [[[18, 0.4]], [[18, 1.2]]] },
  { name: 'Corner and curl', r: [[[6.5, 0], [13, -1.6]], [[6.4, 0.6], [4.8, 1.8]]] }, { name: 'Crossing', r: [[[3.2, 0], [5, 9.5]], [[6, 0], [7.5, 9.5]]] }, { name: 'Power run', run: true, r: [[[4, 2.6]], [[4, 2.6]]] }];

export class Football {
  constructor({ home, away, boosts = [], difficulty = 'pro', period = 60, demo = false, online = false, elite = false, rng = Math.random }) {
    this.rng = rng; this.demo = demo; this.online = online; this.elite = elite && !demo && !online; this.diff = [DIFF.pro, demo || online ? DIFF.pro : DIFF[difficulty]];
    const mk = (id, team, idx) => { const d = byId(id), h = gridStats(d, boosts[team]); if (this.elite && !team && idx) for (const k in h) h[k] = 99; return this.body(d, h, team, idx); };
    this.players = [...home.map((id, i) => mk(id, 0, i)), ...away.map((id, i) => mk(id, 1, i))];
    for (const t of [0, 1]) { const v = this.elite && !t ? 99 : 78, g = this.body({ id: `line${t}`, name: 'Lineman', num: t ? 77 : 66, h: 2.04, build: 1.24, skin: t ? '#8d5a3b' : '#d59d78', hair: 'fade', hairColor: '#2b1a12', shoe: '#23262f' }, { arm: 40, hnd: 50, spd: this.elite && !t ? 90 : 56, def: v, str: v + (v < 99 ? 8 : 0) }, t, 3); g.goalie = true; this.players.push(g); }
    this.sides = [0, 1].map((t) => [this.players[t * 3], this.players[t * 3 + 1], this.players[t * 3 + 2], this.players[6 + t]]);
    this.periodLen = period; this.clock = period; this.q = 1; this.score = [0, 0]; this.events = []; this.time = 0; this.poss = 0; this.down = 1;
    this.puck = { x: 0, y: 0.3, z: 0, vx: 0, vy: 0, vz: 0, holder: null, pass: null, shot: null, state: 'held' };
    this.users = [demo ? null : this.players[0], online ? this.players[3] : null]; this.inputs = [0, 1].map(() => ({ mx: 0, mz: 0, sprint: false, shootHeld: false, shoot: false, slap: false, pass: false, cross: false, relT: 0, big: false }));
    this.play = 0; this.first = rng() < 0.5 || !demo ? 0 : 1; this.poss = this.first; this.drive(null); for (const p of this.players) { [p.x, p.z] = this.spot(p); p.heading = Math.atan2(this.dir(p.team), 0); } this.wait = 2;
  }
  body(d, h, team, idx) { return { d, h, team, idx, x: 0, z: 0, y: 0, vx: 0, vz: 0, heading: 0, state: 'move', t: 0, stamina: 1, side: 1, deke: 0, passT: 0, released: false, streak: 0, cool: 0, grip: 0, free: 0, power: 0, leap: 0, dcool: 0, slap: false, ai: { t: 0, a: 0 }, stats: { td: 0, yds: 0, rec: 0, cmp: 0, tkl: 0, int: 0, sack: 0, fg: 0 } }; }
  get user() { return this.users[0]; } get input() { return this.inputs[0]; } get ball() { return this.puck; } get qb() { return this.sides[this.poss][0]; }
  dir(t) { return t ? -1 : 1; } hoopX(t) { return this.dir(t) * EX; } isUser(p) { return !!p && this.users[p.team] === p; } emit(type, o = {}) { this.events.push({ type, ...o }); }
  skill(p) { return this.elite && !p.team && !this.isUser(p) ? ELITE : this.diff[p.team]; }
  gauss() { return (this.rng() + this.rng() + this.rng() - 1.5) * 1.15; }
  pace(p) { return (4 + p.h.spd * 0.024) * (this.isUser(p) ? 1 : this.skill(p).speed); }
  /** How big the green zone is. Bullets and long kicks have a smaller one. */
  window(p) { return p.d.neverMiss ? 1 : (0.045 + p.h.arm * 0.0008 + (p.streak >= 3 ? 0.03 : 0)) * (p.slap ? 0.62 : 1); }
  get toGo() { return Math.max(1, Math.round((this.fd - this.los) * this.dir(this.poss) / YD)); }
  get goalToGo() { return this.fd * this.dir(this.poss) >= GL - 0.01; }

  // ---------- between plays ----------
  drive(x) { const D = this.dir(this.poss); this.los = x === null ? -D * (GL - TEN) : clamp(x, -GL + YD, GL - YD); this.down = 1; this.mark(); this.line(); }
  mark() { const D = this.dir(this.poss); this.fd = clamp(this.los + D * TEN, -GL, GL); }
  line() { // everybody lines up
    this.phase = 'set'; this.phaseT = 0; this.wait = 0.9 + this.rng() * 0.6; this.kicking = this.ret = false; this.ready = false; this.idle = 0; const b = this.puck; Object.assign(b, { holder: this.sides[this.poss][3], pass: null, shot: null, fly: null, state: 'held', vx: 0, vy: 0, vz: 0 });
    for (const p of this.players) Object.assign(p, { t: 0, stamina: 1, slap: false, deke: 0, grip: 0, free: 0, power: 0, leap: 0, cool: 0, dcool: 0, route: 0, released: false }), p.state !== 'down' && (p.state = 'move');
    for (const t of [0, 1]) if (this.users[t]) this.users[t] = this.sides[t][0]; if (!this.users[this.poss]) this.play = Math.floor(this.rng() * PLAYS.length); this.flip = this.rng() < 0.5 ? 1 : -1;
  }
  spot(p) {
    const D = this.dir(this.poss), x = this.los, off = p.team === this.poss, s = p.idx === 1 ? -1 : 1, at = off ? [[-3.4, 0], [-0.5, -5.8], [-0.5, 5.8], [-0.55, 0]][p.idx] : [[Math.min(5.6, GL + 2 - x * D), 0], [2.4, -5.4], [2.4, 5.4], [0.65, 0.05]][p.idx]; if (off && this.kicking && p.idx) return [x - D * 0.55, p.idx === 3 ? 0 : s * 1.3]; return [clamp(x + D * at[0], -EX + 0.5, EX - 0.5), at[1]];
  }
  tackled(p, by) {
    const D = this.dir(this.poss), x = p.x * D; p.state = 'down'; p.t = 0; if (this.phase !== 'live') return; let sack = false; if (by) { by.stats.tkl++; if (!this.ret && p === this.qb && (p.x - this.los) * D < 0) { by.stats.sack++; sack = true; } }
    if (!this.ret) p.stats.yds += Math.round((p.x - this.los) * D / YD); this.emit('tackle', { p, by: by || null, sack }); if (x <= -GL) { if (this.ret) return this.dead(-D * (GL - TEN)); this.score[1 - this.poss] += 2; this.emit('safety', { p, team: 1 - this.poss }); this.poss = 1 - this.poss; this.after = { drive: null }; return this.stop(2); } this.dead(p.x);
  }
  dead(x) { // the ball is down at x
    const D = this.dir(this.poss); if (this.ret) { this.after = { drive: x }; return this.stop(1.5); } const gain = Math.round((x - this.los) * D / YD); this.los = clamp(x, -GL + YD * 0.5, GL - YD * 0.5);
    if ((x - this.fd) * D >= -0.01) { this.down = 1; this.mark(); this.emit('first', { p: this.puck.holder || this.qb, gain }); } else if (++this.down > 4) { this.emit('turnover', { p: this.qb }); this.poss = 1 - this.poss; this.after = { drive: this.los }; return this.stop(1.5); } else this.emit('gain', { p: this.puck.holder || this.qb, gain }); this.after = {}; this.stop(1.15);
  }
  incomplete(by) { const q = this.qb; q.streak = 0; this.emit(by ? 'swat' : 'miss', { p: by || q }); this.puck.pass = null; this.puck.holder = null; this.puck.shot = null; this.puck.loose = true; this.puck.fly = null; this.puck.vy = 1.5; this.puck.vx *= 0.3; this.puck.vz *= 0.3; if (++this.down > 4) { this.emit('turnover', { p: q }); this.poss = 1 - this.poss; this.after = { drive: this.los }; } else this.after = {}; this.stop(1.2); }
  stop(t) { this.phase = 'break'; this.phaseT = t; this.puck.pass = this.puck.shot = null; if (this.q > 4 && this.score[0] !== this.score[1]) this.finish(); }
  touchdown(p) { const t = p.team, pts = p.d.worth || 7; this.score[t] += pts; p.stats.td++; if (!this.ret) p.stats.yds += Math.round((GL - this.los * this.dir(t)) / YD); this.emit('td', { p, team: t, pts, from: p !== this.qb && !this.ret ? this.qb : null }); this.poss = 1 - t; this.after = { drive: null }; this.stop(3); }
  finish() { this.phase = 'over'; this.emit('buzzer', { q: this.q }); this.emit('over'); }
  nextPlay() {
    const a = this.after || {}; this.after = null; this.puck.loose = false; if (this.clock <= 0 && this.quarter()) return; if ('drive' in a && !this.halved) this.drive(a.drive); else if (!this.halved) this.line(); this.halved = false;
  }
  quarter() { // true when the game is over
    if (this.q >= 4 && this.score[0] !== this.score[1]) { this.finish(); return true; } this.emit('buzzer', { q: this.q }); this.q++; this.clock = this.q > 4 ? Infinity : this.periodLen; if (this.q === 3 || this.q === 5) { this.poss = this.q === 3 ? 1 - this.first : this.first; this.halved = true; this.drive(null); } return false;
  }

  // ---------- passing, catching and kicking ----------
  mates(p) { return this.sides[p.team].filter((q) => q !== p && !q.goalie); }
  foeNear(p, x = p.x, z = p.z) { let m = 99, who = null; for (const q of this.sides[1 - p.team]) { if (q.state === 'down') continue; const d = hyp(q.x - x, q.z - z); if (d < m) { m = d; who = q; } } return [m, who]; }
  passTarget(p, mx, mz) { if (this.phase !== 'live' || this.ret || p !== this.qb || (p.x - this.los) * this.dir(p.team) > 0.3) return null; const M = this.mates(p), l = hyp(mx, mz); if (l < 0.2) return M.sort((a, b) => this.open(b) - this.open(a))[0]; const v = (q) => { const dx = q.x - p.x, dz = q.z - p.z; return (dx * mx + dz * mz) / l / (hyp(dx, dz) || 1); }; return M.sort((a, b) => v(b) - v(a))[0]; }
  open(q) { const D = this.dir(q.team); return Math.min(this.foeNear(q)[0], 3.5) + clamp((q.x - this.los) * D, 0, 12) * 0.09; }
  throwTo(p, to, at, power) {
    const b = this.puck; if (b.holder !== p || !to) return; const off = at - IDEAL, w = this.window(p), a = Math.abs(off), sure = p.d.neverMiss, grade = sure || a <= w ? 'perfect' : a <= w * 2.3 ? 'good' : off < 0 ? 'early' : 'late', v = (13.5 + p.h.arm * 0.06) * (power ? 1.4 : 1), miss = sure ? 0 : { perfect: 0.16, good: 0.75, early: 1.7, late: 1.7 }[grade]; let x = to.x, z = to.z, T = 0.4;
    for (let i = 0; i < 3; i++) { T = Math.max(0.3, hyp(x - p.x, z - p.z) / v); x = to.x + to.vx * T * 0.95; z = to.z + to.vz * T * 0.95; } x = clamp(x + this.gauss() * miss * 1.6, -EX + 0.4, EX - 0.4); z = clamp(z + this.gauss() * miss * 1.6, -HW + 0.35, HW - 0.35); b.holder = null; b.pass = { to }; b.shot = { p }; b.state = 'shot'; b.fly = { x: b.x, y: 1.75, z: b.z, tx: x, ty: 1.35, tz: z, T, t: 0, grade, p, h: power ? 0.5 : 1 }; p.state = 'throw'; p.t = 0; p.slap = false;
    if (this.users[p.team] === p) this.users[p.team] = to; this.emit('throw', { p, grade, power: !!power, user: this.users[p.team] === to });
  }
  arrive() {
    const b = this.puck, f = b.fly, to = b.pass.to, sure = f.p.d.neverMiss, dr = hyp(to.x - b.x, to.z - b.z), [dd, foe] = this.foeNear(to, b.x, b.z), bad = { perfect: 0.3, good: 1, early: 1.9, late: 1.9 }[f.grade];
    if (!sure) { const k = this.skill(foe || to), reach = 1.05 + (foe?.leap > 0 ? 0.45 : 0); if (foe && dd < reach) { const pInt = (dd < dr + 0.15 ? 0.17 : 0.05) * bad * k.cover * (foe.leap > 0 ? 2 : 1) * (0.5 + foe.h.hnd / 160); if (this.rng() < pInt) return this.pick(foe); } let c = dr < 1.35 ? 0.97 - dr * 0.12 + (to.h.hnd - 80) * 0.003 + this.skill(to).hands : 0; if (foe && dd < reach) c -= 0.5 * (reach + 0.15 - dd) * k.cover * (f.grade === 'perfect' ? 0.6 : 1.1) * (foe.leap > 0 ? 1.6 : 1); if (this.rng() > c) return this.incomplete(dd < reach ? foe : null); }
    f.p.streak++; f.p.stats.cmp++; to.stats.rec++; this.take(to); this.emit('catch', { p: to, by: f.p, streak: f.p.streak });
  }
  take(p) { const b = this.puck; b.holder = p; b.pass = b.shot = b.fly = null; b.state = 'held'; p.state = 'move'; p.held = 0; p.cool = 0.25; if (this.users[p.team]) this.users[p.team] = p; const o = 1 - p.team; if (this.users[o]) { const [, n] = this.foeNear(p); if (n && !n.goalie) this.users[o] = n; } }
  pick(p) { this.qb.streak = 0; p.stats.int++; this.poss = p.team; this.ret = true; this.take(p); this.emit('int', { p }); }
  /** A kick at the posts. aim and wind are only used in the contest. */
  boot(p, at, aim = 0) {
    const b = this.puck, D = this.dir(p.team), off = at - IDEAL, w = this.window(p), a = Math.abs(off), sure = p.d.neverMiss, grade = sure || a <= w ? 'perfect' : a <= w * 2.2 ? 'good' : off < 0 ? 'early' : 'late', far = Math.abs(D * EX - b.x), str = p.h.str; let y = { perfect: 7.4, good: 6, early: 3.4, late: 4.2 }[grade] - Math.max(0, far - 9) * (0.2 - str * 0.0006), z = aim + (grade === 'perfect' ? 0.12 : grade === 'good' ? 0.9 : 1.7) * this.gauss() * 1.4 * (0.5 + far / 22) + (this.wind || 0); if (sure) { y = 6.5; z = 0; }
    const ok = y > BAR + 0.15 && Math.abs(z) < POST - 0.1; b.holder = null; b.pass = null; b.shot = { p }; b.state = 'shot'; b.fly = { x: b.x, y: 0.3, z: b.z, tx: D * EX, ty: Math.max(0.2, y), tz: z, T: 0.7 + far / 26, t: 0, h: 1.4, kick: true, ok, p }; p.state = 'kick'; p.t = 0; p.slap = false; this.phase = 'kick'; this.phaseT = 0; this.emit('kick', { p, grade, user: this.isUser(p) });
  }
  kicked(f) { const p = f.p; this.emit(f.ok ? 'fg' : 'nofg', { p, team: p.team, pts: f.ok ? 3 : 0 }); if (f.ok) { this.score[p.team] += 3; p.stats.fg++; } this.poss = 1 - p.team; this.after = { drive: f.ok ? null : this.los }; this.phase = 'break'; this.puck.gone = true; this.phaseT = 1.8; if (this.q > 4 && f.ok) this.finish(); }

  // ---------- moving ----------
  go(p, x, z, v, dt) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), s = Math.min(v, d * 6); if (d < 0.05) { p.vx *= 0.7; p.vz *= 0.7; return true; } this.push(p, dx / d, dz / d, s, dt); return d < 0.35; }
  push(p, ux, uz, v, dt) { const k = Math.min(1, dt * 9); p.vx += (ux * v - p.vx) * k; p.vz += (uz * v - p.vz) * k; if (hyp(p.vx, p.vz) > 0.5) this.face(p, Math.atan2(p.vx, p.vz), dt); }
  face(p, a, dt, r = 11) { p.heading += Math.atan2(Math.sin(a - p.heading), Math.cos(a - p.heading)) * Math.min(1, dt * r); }
  hand(p) { const c = Math.cos(p.heading), s = Math.sin(p.heading), k = p.d.h / 1.95, set = this.phase === 'set' && p.goalie, lx = (set ? 0 : p.state === 'wind' ? -0.32 : -0.24) * k, lz = (set ? 0.5 : p.state === 'wind' ? -0.05 : 0.2) * k; return [p.x + lx * c + lz * s, (set ? 0.16 : p.state === 'down' ? 0.25 : p.state === 'wind' ? 1.75 : 1.12) * k, p.z - lx * s + lz * c]; }
  stick(p, i, dt) { const l = hyp(i.mx, i.mz); if (l < 0.15) return false; const fast = i.sprint && p.stamina > 0.02; if (fast && !p.d.neverMiss) p.stamina = Math.max(0, p.stamina - dt * 0.24); this.push(p, i.mx / Math.max(1, l), i.mz / Math.max(1, l), this.pace(p) * (fast ? 1.16 : 1) * (p.state === 'wind' ? 0.6 : 1), dt); return true; }
  steer(p, dt) { // a computer runner looks for daylight
    const D = this.dir(p.team), F = this.sides[1 - p.team].filter((q) => q.state !== 'down'); if ((p.ai.t -= dt) <= 0) { p.ai.t = 0.1; let best = -1e9; for (let k = -4; k <= 4; k++) { const a = k * 0.33, ux = Math.cos(a) * D, uz = Math.sin(a); let s = Math.cos(a) * 1.5 - Math.abs(a - p.ai.a) * 0.12; for (const q of F) for (const t of [0.25, 0.55]) { const d = hyp(p.x + ux * 6 * t - q.x - q.vx * t, p.z + uz * 6 * t - q.z - q.vz * t) + (q.grip > 0 ? 0.6 : 0); if (d < 1.9) s -= (1.9 - d) * 1.1; } const z = p.z + uz * 3; if (Math.abs(z) > HW - 0.7) s -= (Math.abs(z) - HW + 0.7) * 2; if (s > best) { best = s; p.ai.a = a; } } }
    this.push(p, Math.cos(p.ai.a) * D, Math.sin(p.ai.a), this.pace(p) * 1.05, dt); const [d] = this.foeNear(p); if (!this.isUser(p) && d < 1.5 && p.dcool <= 0 && this.rng() < dt * (1.2 + p.h.hnd / 40)) this.juke(p, this.rng() < 0.5 ? -1 : 1);
  }
  juke(p, s) { if (p.dcool > 0) return; p.deke = 0.42; p.dcool = p.d.neverMiss ? 0.5 : 1.3; const f = p.heading; p.vx += Math.cos(f) * s * 4; p.vz -= Math.sin(f) * s * 4; this.emit('juke', { p }); }
  offence(dt) {
    const t = this.poss, D = this.dir(t), b = this.puck, u = this.users[t], i = this.inputs[t], c = b.holder, qb = this.qb, live = !this.ret && c === qb && (qb.x - this.los) * D <= 0.3, play = PLAYS[this.play];
    for (const p of this.sides[t]) {
      if (p.state === 'down') { p.vx *= 0.85; p.vz *= 0.85; continue; } if ((p.state === 'throw' || p.state === 'kick') && p.t > 0.4) p.state = 'move'; const me = u === p;
      if (p === c) {
        p.held = (p.held || 0) + dt; if (me) {
          const moved = this.stick(p, i, dt); if (live) {
            if ((i.shoot || i.slap) && p.state !== 'wind') { p.state = 'wind'; p.t = 0; p.slap = !!i.slap; i.relT = 0; } else if (p.state === 'wind' && (!i.shootHeld || p.t >= METER)) { const at = i.relT || p.t; i.relT = 0; this.throwTo(p, this.passTarget(p, i.mx, i.mz), at, p.slap); continue; }
            if (i.cross) this.juke(p, i.mz ? Math.sign(i.mz) * -D : 1); if (!moved) { p.vx *= 0.88; p.vz *= 0.88; this.face(p, Math.atan2(D, 0), dt); } if (this.idle > 20) this.throwTo(p, this.passTarget(p, 0, 0), IDEAL + 0.15, false);
          } else { if (p.state === 'wind') p.state = 'move'; if (!moved) this.steer(p, dt); if (i.cross) this.juke(p, i.mz ? Math.sign(i.mz) * -D : this.rng() < 0.5 ? 1 : -1); if ((i.shoot || i.slap) && p.power <= -1) { p.power = 0.55; this.emit('power', { p }); } if (i.pass) this.lateral(p); }
        } else if (live && !play.run) {
          const k = this.skill(p), [d] = this.foeNear(p); if (p.state === 'wind') { p.vx *= 0.9; p.vz *= 0.9; if (p.t >= p.ai.at) { this.throwTo(p, p.ai.to && p.ai.to.state !== 'down' ? p.ai.to : this.passTarget(p, 0, 0), p.t, p.slap); continue; } } else { this.go(p, this.los - D * 4.6, clamp(p.z, -2, 2), this.pace(p) * 0.6, dt); this.face(p, Math.atan2(D, 0), dt); if ((p.ai.t -= dt) <= 0) { p.ai.t = 0.12; const best = this.mates(p).sort((a, e) => this.open(e) - this.open(a))[0], o = this.open(best), need = 2.7 - p.held * 0.45; if (p.held > 0.55 + k.think && (o > need || d < 1.7)) { p.state = 'wind'; p.t = 0; p.ai.to = best; p.slap = this.rng() < 0.2; p.ai.at = d < 1.5 ? 0.34 : clamp(IDEAL + this.gauss() * k.err * 1.7, 0.3, 0.92); } } }
        } else this.steer(p, dt); continue;
      }
      if (b.pass?.to === p && b.fly) { if (!(me && this.stick(p, i, dt))) this.go(p, b.fly.tx, b.fly.tz, this.pace(p) * (b.fly.p.d.neverMiss ? 2 : 1.05), dt); continue; }
      if (p.goalie || c !== qb || !live || (play.run && p.idx && this.phaseT > 0.7)) { // block
        const guard = c || b.pass?.to || qb; let best = null, m = 99; for (const q of this.sides[1 - t]) { if (q.state === 'down') continue; const d = hyp(q.x - guard.x, q.z - guard.z) + hyp(q.x - p.x, q.z - p.z) * 0.8 + (q.grip > 0 && q.gripBy !== p ? 4 : 0); if (d < m) { m = d; best = q; } } if (best) { const s = p.goalie && live ? 0.35 : 0.3; this.go(p, lerp(best.x, guard.x, s), lerp(best.z, guard.z, s), this.pace(p), dt); if (hyp(best.x - p.x, best.z - p.z) < 1.1) this.face(p, Math.atan2(best.x - p.x, best.z - p.z), dt); } continue;
      }
      if (p.idx) { const s = p.idx === 1 ? 1 : -1, R = play.r[(p.idx === 1) === (this.flip > 0) ? 0 : 1], w = R[Math.min(p.route, R.length - 1)], x = clamp(this.los + D * w[0], -EX + 1, EX - 1), z = clamp((p.idx === 1 ? -5.8 : 5.8) + s * w[1], -HW + 0.8, HW - 0.8); if (p.route >= R.length) { const [, q] = this.foeNear(p); this.go(p, clamp(p.x + (p.x - q.x) * 2 + D, -EX + 1, EX - 1), clamp(p.z + (p.z - q.z) * 2, -HW + 1, HW - 1), this.pace(p) * 0.85, dt); } else if (this.go(p, x, z, this.pace(p), dt) || hyp(p.x - x, p.z - z) < 0.6) p.route++; }
      else this.go(p, p.x - D, p.z, 1, dt);
    }
  }
  lateral(p) { const D = this.dir(p.team), q = this.mates(p).filter((o) => (o.x - p.x) * D < 0.4 && o.state !== 'down' && hyp(o.x - p.x, o.z - p.z) < 8).sort((a, b) => this.foeNear(b)[0] - this.foeNear(a)[0])[0]; if (!q) return; this.emit('pitch', { p, to: q }); this.take(q); }
  defence(dt) {
    const t = 1 - this.poss, D = this.dir(this.poss), b = this.puck, u = this.users[t], i = this.inputs[t], c = b.holder, qb = this.qb, pocket = !this.ret && c === qb && (qb.x - this.los) * D <= 0.3 && !(PLAYS[this.play].run && this.phaseT > 0.6), S = this.sides[t], O = this.sides[this.poss];
    if (u && i.cross) { const f = b.fly ? { x: b.fly.tx, z: b.fly.tz } : c || qb; this.users[t] = S.filter((p) => p !== u && !p.goalie && p.state !== 'down').sort((a, e) => hyp(a.x - f.x, a.z - f.z) - hyp(e.x - f.x, e.z - f.z))[0] || u; }
    for (const p of S) {
      if (p.state === 'down') { p.vx *= 0.85; p.vz *= 0.85; if (p.t > 0.85) p.state = 'move'; continue; } if (p.state === 'dive') { p.vx *= Math.exp(-dt * 2.2); p.vz *= Math.exp(-dt * 2.2); if (p.t > 0.5) { p.state = 'down'; p.t = 0.25; } continue; } if (p.state === 'throw') p.state = 'move';
      const me = this.users[t] === p, k = this.skill(p); if (me) { if (b.fly && (i.shoot || i.pass || i.slap) && p.leap <= -0.7) { p.leap = 0.5; this.emit('leap', { p }); } else if (c && (i.shoot || i.slap || i.pass)) { const dx = c.x + c.vx * 0.18 - p.x, dz = c.z + c.vz * 0.18 - p.z, l = hyp(dx, dz) || 1; if (l < 3.6) { p.state = 'dive'; p.t = 0; p.heading = Math.atan2(dx, dz); p.vx = dx / l * 9; p.vz = dz / l * 9; p.cool = 0; continue; } } if (this.stick(p, i, dt)) continue; }
      const v = this.pace(p); if (b.fly && !b.fly.kick) { const T = b.fly.T - b.fly.t, d = hyp(b.fly.tx - p.x, b.fly.tz - p.z); if (b.fly.t > k.think * 0.45 && d < v * T + 2.4) { this.go(p, b.fly.tx, b.fly.tz, v * 1.04, dt); if (!me && d < 1.3 && T < 0.25 && p.leap <= -0.7 && this.rng() < 0.05 * k.cover) p.leap = 0.45; continue; } }
      if (c && !pocket) { const d = hyp(c.x - p.x, c.z - p.z), T = clamp(d / v, 0, 1.1) * 0.85; this.go(p, c.x + c.vx * T + this.dir(this.poss) * 0.2, clamp(c.z + c.vz * T, -HW, HW), v * 1.07, dt); continue; }
      if (p.goalie) { this.go(p, qb.x, qb.z, v, dt); continue; }
      if (p.idx) { const m = O[p.idx], lag = 0.12 + k.think * 0.35; this.go(p, clamp(m.x - m.vx * lag * 0.5 + D * clamp(1.5 - (m.x - this.los) * D * 0.1, 0.5, 1.5), -EX + 0.4, EX - 0.4), m.z - m.vz * lag * 0.6, v * k.cover, dt); if (this.phaseT > 5) this.go(p, qb.x, qb.z, v, dt); continue; }
      const deep = (O[1].x - O[2].x) * D > 0 ? O[1] : O[2]; if (this.phaseT > 3.2) this.go(p, qb.x, qb.z, v, dt); else this.go(p, Math.min(Math.max((this.los + D * 5.4) * D, (deep.x + D * 0.8) * D), EX - 1) * D, deep.z * 0.45, v * 0.86, dt);
    }
  }
  contact(dt) { // blocks, tackles, and nobody standing inside anybody else
    const P = this.players, c = this.puck.holder, O = this.sides[this.poss], S = this.sides[1 - this.poss]; for (const d of S) { d.free -= dt; if (d.state === 'down' || d.state === 'dive') { d.grip = 0; continue; } const bl = d.free > 0 ? null : O.find((p) => p !== c && p.state !== 'down' && this.puck.pass?.to !== p && hyp(p.x - d.x, p.z - d.z) < 0.98); if (bl) { if (d.grip <= 0) d.hold = (bl.goalie && c === this.qb ? 2.3 : 0.75) * (1 + (bl.h.str - d.h.str) * 0.012) * (0.75 + this.rng() * 0.6) * (this.elite && !bl.team ? 1.8 : 1) * (this.isUser(d) ? 0.6 : 1); d.grip = 0.15; d.gripBy = bl; const k = Math.exp(-dt * 13); d.vx *= k; d.vz *= k; if ((d.hold -= dt) <= 0) { d.free = 1.6; d.grip = 0; } } else d.grip -= dt; }
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { const a = P[i], b = P[j]; if (a.state === 'down' || b.state === 'down') continue; const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || 0.01, R = a.team === b.team ? 0.7 : a === c || b === c ? 0.5 : 0.72; if (d < R) { const k = (R - d) / d / 2; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } }
    if (!c || c.team !== this.poss) return; for (const d of S) { if (d.state === 'down' || d.cool > 0 || c.cool > 0) continue; const m = hyp(d.x - c.x, d.z - c.z); if (m > (d.state === 'dive' ? 1.2 : 0.82) || (d.grip > 0 && m > 0.6)) continue; d.cool = 0.6; if (c.d.neverMiss) { this.broke(c, d); continue; } const k = this.isUser(d) ? 1.05 : this.skill(d).tackle, ch = (0.88 + (d.h.def - c.h.hnd) * 0.004 + (d.h.str - c.h.str) * 0.003) * k - (c.deke > 0 ? 0.5 : 0) - (c.power > 0 ? 0.35 : 0) - (this.elite && !c.team && !this.isUser(c) ? 0.2 : 0) + (d.state === 'dive' ? 0.1 : 0) + (c.lastHit > this.time - 1.2 ? 0.25 : 0); if (this.rng() < ch) return this.tackled(c, d); c.lastHit = this.time; c.vx *= 0.6; c.vz *= 0.6; this.broke(c, d); }
  }
  broke(c, d) { d.state = 'down'; d.t = 0; c.cool = 0.15; this.emit('broke', { p: c, by: d }); }
  bounds() {
    const c = this.puck.holder; for (const p of this.players) { if (p === c) continue; p.x = clamp(p.x, -EX + 0.2, EX - 0.2); p.z = clamp(p.z, -HW - 0.4, HW + 0.4); } if (!c || this.phase !== 'live') return; const D = this.dir(this.poss); if (c.x * D >= GL && Math.abs(c.z) < HW) return this.touchdown(c); if (Math.abs(c.z) > HW || Math.abs(c.x) > EX) { this.emit('out', { p: c }); c.z = clamp(c.z, -HW, HW); if (!this.ret) c.stats.yds += Math.round((c.x - this.los) * D / YD); if (c.x * D <= -GL) return this.tackled(c, null); this.dead(c.x); }
  }
  stepBall(dt) {
    const b = this.puck; if (b.holder) { [b.x, b.y, b.z] = this.hand(b.holder); b.vx = b.holder.vx; b.vz = b.holder.vz; b.vy = 0; return; }
    const f = b.fly; if (f) { f.t += dt; const u = f.t / f.T, k = f.kick ? u : Math.min(1, u), px = b.x, py = b.y, pz = b.z; b.x = lerp(f.x, f.tx, k); b.z = lerp(f.z, f.tz, k); b.y = Math.max(0.12, lerp(f.y, f.ty, k) + 4.9 * f.T * f.T * f.h * k * (1 - k)); b.vx = (b.x - px) / dt; b.vy = (b.y - py) / dt; b.vz = (b.z - pz) / dt; if (f.kick) { if (u >= 1 && !f.done) { f.done = true; this.kicked(f); } if (u > 1.25) b.fly = null; } else if (u >= 1) this.arrive(); return; }
    b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.12) { b.y = 0.12; b.vy = b.vy < -1 ? b.vy * -0.4 : 0; b.vx *= 0.7; b.vz *= 0.7; }
  }
  clear() { for (const i of this.inputs) i.shoot = i.slap = i.pass = i.cross = false; }
  tickClock(dt) { if (this.clock === Infinity) return; const was = this.clock; this.clock = Math.max(0, this.clock - dt); if (Math.ceil(was) !== Math.ceil(this.clock) && this.clock < 5 && this.clock > 0) this.emit('tick'); }
  snap() { const q = this.qb; this.phase = 'live'; this.phaseT = 0; this.idle = 0; this.puck.holder = q; q.held = 0; q.cool = 0.2; q.ai.t = 0; for (const p of this.players) { p.route = 0; p.power = -1; p.leap = -1; p.ai.a = 0; if (p.state === 'down') p.state = 'move'; } this.emit('snap', { p: q }); }
  set(dt) {
    const t = this.poss, D = this.dir(t), u = this.users[t], i = this.inputs[t], q = this.qb; let far = 0; this.phaseT += dt; for (const p of this.players) { if (p.state === 'down' && p.t > 0.5) p.state = 'move'; if (p.state === 'dive') p.state = 'move'; if (p.state === 'down') { far = 9; continue; } const [x, z] = this.spot(p); far = Math.max(far, hyp(x - p.x, z - p.z)); if (this.go(p, x, z, 9.5, dt)) this.face(p, Math.atan2(this.dir(p.team), 0), dt); }
    if (!this.ready) { if (far < 0.45 || this.phaseT > 4) { this.ready = true; for (const p of this.players) { if (this.phaseT > 4) { [p.x, p.z] = this.spot(p); p.state = 'move'; } } } else if (!u || !i.shootHeld) return; if (!this.ready) return; }
    this.tickClock(dt); if (this.clock <= 0) { if (!this.quarter() && !this.halved) this.line(); this.halved = false; return; } this.idle += dt;
    if (u) {
      if (q.state === 'wind') { q.t += dt; if (!i.shootHeld || q.t >= METER) { const at = i.relT || q.t; i.relT = 0; this.boot(q, at); } return; }
      if (i.pass) { this.play = (this.play + 1) % PLAYS.length; this.emit('play', { p: q, n: this.play }); } if (i.cross) { this.flip *= -1; this.emit('play', { p: q, n: this.play }); }
      if (i.slap) { this.puck.holder = q; q.state = 'wind'; q.t = 0; q.slap = false; this.kicking = true; i.relT = 0; } else if (i.shoot || this.idle > 15) this.snap();
    } else if (q.state === 'wind') { q.t += dt; if (q.t >= q.ai.at) this.boot(q, q.t); } else if (this.idle > this.wait) { const far = EX - this.los * D, late = this.q === 4 && this.clock < 12 && this.score[t] < this.score[1 - t] && this.score[1 - t] - this.score[t] <= 3; if ((this.down === 4 || late) && far < 19) { this.puck.holder = q; q.state = 'wind'; q.t = 0; this.kicking = true; q.ai.at = clamp(IDEAL + this.gauss() * this.skill(q).err * 1.6, 0.3, 0.92); } else this.snap(); }
  }
  step(dt) {
    this.time += dt; for (const p of this.players) { if (p.state !== 'move' && !(p.state === 'wind' && this.phase === 'set')) p.t += dt; p.cool -= dt; p.deke = Math.max(0, p.deke - dt); p.dcool -= dt; p.power = Math.max(-1, p.power - dt); p.leap = Math.max(-1, p.leap - dt); p.y = p.leap > 0 ? Math.sin((0.5 - p.leap) / 0.5 * Math.PI) * 0.6 : 0; if (!(this.isUser(p) && this.inputs[p.team].sprint)) p.stamina = Math.min(1, p.stamina + dt * 0.2); }
    if (this.phase === 'set') this.set(dt); else if (this.phase === 'live') { this.phaseT += dt; this.idle += dt; this.tickClock(dt); this.offence(dt); if (this.phase === 'live') this.defence(dt); this.contact(dt); }
    else { for (const p of this.players) { p.vx *= Math.exp(-dt * 3); p.vz *= Math.exp(-dt * 3); if (p.state === 'dive' && p.t > 0.5) p.state = 'down'; if (p.state === 'throw' && p.t > 0.4) p.state = 'move'; if (p.state === 'wind') p.state = 'move'; } if (this.phase === 'break' && (this.phaseT -= dt) <= 0) this.nextPlay(); }
    for (const p of this.players) { p.x += p.vx * dt; p.z += p.vz * dt; } this.stepBall(dt); this.bounds(); this.clear();
  }
}
