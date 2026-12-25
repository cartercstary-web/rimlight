// Game rules, ball physics and AI. No rendering, so it can run headless in tests.
import { byId, boosted } from './roster.js';

export const HL = 13, HW = 7, HOOP_X = 11.6, RIM_Y = 3.05, RIM_R = 0.25, BALL_R = 0.13, ARC = 6.1;
export const METER = 0.95, IDEAL = 0.62;
const G = 9.8, BOARD_X = HOOP_X + 0.42;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;

export const DIFF = {
  rookie: { speed: 0.87, lag: 0.34, contest: 0.45, steal: 0.35, aim: 0.7 },
  pro: { speed: 0.95, lag: 0.22, contest: 0.7, steal: 0.7, aim: 1 },
  legend: { speed: 1.02, lag: 0.12, contest: 0.92, steal: 1.1, aim: 1.25 },
};

// The owner's computer teammates in solo games: top skills, quick feet and quick thinking.
export const ELITE = { speed: 1.12, lag: 0.03, contest: 1.6, steal: 3, aim: 1.6 };
const starred = (d) => ({ ...d, r: Object.fromEntries(Object.keys(d.r).map((k) => [k, Math.max(99, d.r[k])])) });

export class Sim {
  constructor({ home, away, difficulty = 'pro', quarter = 60, demo = false, online = false, boosts = [], elite = false, rng = Math.random }) {
    this.rng = rng; this.elite = elite && !online && !demo; this.star = this.elite || (!online && !demo && home[0] === 'admin'); /* teammates pass only to you, and you stay on your player */ this.demo = demo; this.online = online; this.quarterLen = quarter;
    this.diff = [demo ? DIFF.pro : DIFF.pro, DIFF[difficulty]];
    this.players = [];
    [home, away].forEach((ids, team) => ids.forEach((id, idx) => this.players.push(this.makePlayer(this.elite && !team && idx ? starred(boosted(byId(id), boosts[team])) : boosted(byId(id), boosts[team]), team, idx))));
    this.score = [0, 0]; this.q = 1; this.clock = quarter; this.shotClock = 24;
    this.events = []; this.time = 0; this.poss = 0; this.byQ = [[], []];
    this.ball = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, state: 'loose', holder: null, noGrab: 0, spin: 0 };
    // One slot per team. Team 1 is only human in an online game; its shot timing arrives as relT.
    this.users = [demo ? null : this.players[0], online ? this.players[3] : null];
    this.inputs = [0, 1].map((t) => ({ mx: 0, mz: 0, sprint: false, shootHeld: false, shoot: false, pass: false, cross: false, swap: false, relT: t ? 0 : undefined }));
    this.setupQuarter();
  }
  makePlayer(d, team, idx) {
    return { d, team, idx, x: 0, z: 0, y: 0, vx: 0, vz: 0, heading: 0, state: 'move', t: 0, stamina: 1, side: -1, sideV: -1, phase: 0, cool: 0, stealCool: 0,
      jumpH: 0.5, released: false, tap: false, rel: 0, streak: 0, retreat: 0, defT: 0,
      ai: { t: 0, tx: 0, tz: 0, mode: 'wander', modeT: 0, spot: idx, spotT: 0, react: 0, jumped: false },
      stats: { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0 } };
  }
  get user() { return this.users[0]; }
  get input() { return this.inputs[0]; }
  isUser(p) { return this.users[p.team] === p; }
  skill(p) { return this.elite && p.team === 0 ? ELITE : this.diff[p.team]; }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  dir(team) { return team === 0 ? 1 : -1; }
  hoopX(team) { return this.dir(team) * HOOP_X; }
  hoopDist(p) { return hyp(this.hoopX(p.team) - p.x, p.z); }
  mates(p) { return this.players.filter((q) => q.team === p.team && q !== p); }
  foes(p) { return this.players.filter((q) => q.team !== p.team); }
  isThree(p) { return this.hoopDist(p) > ARC || Math.abs(p.z) > ARC; }
  get teamHasBall() { return this.ball.holder ? this.ball.holder.team : this.poss; }

  setupQuarter() {
    const first = this.q === 1 || this.q === 4 || this.q > 4 ? 0 : 1;
    this.phase = 'tip'; this.phaseT = this.q === 1 && !this.demo ? 3 : 1.6; this.shotClock = 24;
    this.players.forEach((p) => {
      const d = this.dir(p.team), off = p.team === first;
      p.x = off ? [-0.6, 3.6, 3.6][p.idx] * d : [-2.4, -5.4, -5.4][p.idx] * d;
      p.z = [0, -4.4, 4.4][p.idx];
      p.vx = p.vz = p.y = 0; p.state = 'move'; p.t = 0; p.stamina = 1; p.retreat = 0;
      p.heading = Math.atan2(off ? d : d, 0);
      if (!off) p.heading = Math.atan2(d, 0);
    });
    this.ball.pass = null;
    this.gain(this.players[first * 3], 'tip');
  }
  setUser(p) { if (this.users[p.team]) this.users[p.team] = this.star && !p.team ? this.players[0] : p; } // solo: you stay on the player you picked
  gain(p, how) {
    const b = this.ball, turned = p.team !== this.poss;
    b.state = 'held'; b.holder = p; b.pass = null; b.shot = null; b.lastTouch = p.team;
    p.phase = 0; p.held = 0;
    if (turned || how === 'inbound' || how === 'tip') this.shotClock = 24;
    else if (how === 'reb') this.shotClock = Math.max(this.shotClock, 14);
    if (turned) { this.poss = p.team; b.passer = null; }
    p.ai.mode = 'wander'; p.ai.modeT = 0; p.ai.t = 0.35;
    this.setUser(p); if (turned || how === 'tip' || how === 'inbound') this.setUser(this.players[(1 - p.team) * 3 + p.idx]);
    if (how === 'reb') { p.stats.reb++; this.emit('rebound', { p }); }
    if (how === 'pass' && this.isUser(p) && this.inputs[p.team].shootHeld) this.startShot(p);
  }

  // ---------- shooting ----------
  contest(p) {
    let c = 0; const hx = this.hoopX(p.team) - p.x, hz = -p.z, hd = hyp(hx, hz) || 1;
    for (const o of this.foes(p)) {
      if (o.state === 'stun') continue;
      const dx = o.x - p.x, dz = o.z - p.z, d = hyp(dx, dz) || 0.01;
      const front = (dx * hx + dz * hz) / (d * hd);
      if (front < -0.25) continue;
      c = Math.max(c, clamp((2.1 - d) / 1.4) * (o.state === 'jump' ? 1 : 0.6) * (0.6 + 0.004 * o.d.r.def));
    }
    return clamp(c);
  }
  makeProb(p, c = this.contest(p)) {
    const d = this.hoopDist(p), r = p.d.r;
    let b;
    if (d < 2) b = 0.62 + 0.003 * r.fin;
    else if (this.isThree(p)) b = (0.13 + 0.0036 * r.three) * clamp(1 - (d - 7.3) * 0.17, 0.08, 1);
    else b = 0.25 + 0.0036 * r.mid;
    return b * (1 - 0.55 * c);
  }
  window(p) {
    if (p.d.allGreen || p.d.neverMiss) return 1; // the whole meter is green
    const r = this.isThree(p) ? p.d.r.three : p.d.r.mid;
    return 0.026 + 0.00038 * r + (p.streak >= 3 ? 0.02 : 0);
  }
  startShot(p) {
    if (this.ball.holder !== p || p.state !== 'move' || this.phase !== 'live') return false;
    const d = this.hoopDist(p), hx = this.hoopX(p.team) - p.x, hz = -p.z;
    const toward = (p.vx * hx + p.vz * hz) / (d || 1);
    if (p.team === 1) this.inputs[1].relT = 0;
    p.t = 0; p.released = false; p.tap = false; p.shotThree = this.isThree(p); p.ai.err = null;
    if (d < 3.5 && (toward > 1.6 || d < 1.8)) {
      const sp = hyp(p.vx, p.vz);
      p.state = p.d.r.fin > 73 && (sp > 3.4 || d < 1.3) && this.contest(p) < 0.62 ? 'dunk' : 'layup';
      p.sx = p.x; p.sz = p.z;
      const off = p.state === 'dunk' ? 0.42 : 0.75, k = d > off ? (d - off) / d : 0;
      p.ex = p.x + hx * k; p.ez = p.z + hz * k;
      if (Math.abs(p.ex) > HOOP_X + 0.2) p.ex = Math.sign(p.ex) * (HOOP_X + 0.2);
      p.fc = this.contest(p);
    } else { p.state = 'shoot'; p.vx *= 0.35; p.vz *= 0.35; }
    p.heading = Math.atan2(hx, hz);
    this.emit('gather', { p });
    return true;
  }
  launch(p, make, T, tx, tz, ty = RIM_Y) {
    const b = this.ball;
    b.state = 'shot'; b.holder = null; b.noGrab = 0.25; b.lastTouch = p.team;
    b.vx = (tx - b.x) / T; b.vz = (tz - b.z) / T; b.vy = (ty - b.y + 0.5 * G * T * T) / T;
    b.shot = { p, make, three: p.shotThree, team: p.team, age: 0, tried: new Set(), dist: this.hoopDist(p) };
    p.stats.fga++; if (p.shotThree) p.stats.tpa++;
  }
  releaseJumper(p, at = p.t) {
    const err = at - IDEAL, w = this.window(p), c = this.contest(p);
    let grade, k = this.makeProb(p, c);
    if (p.tap && !p.d.allGreen && !p.d.neverMiss) { grade = 'ok'; }
    else if (Math.abs(err) <= w) { grade = 'perfect'; k = Math.min(0.98, k + 0.52 * (1 - 0.7 * c)); if (this.hoopDist(p) > 9) k *= 0.55; }
    else if (Math.abs(err) <= w * 2.4) { grade = 'good'; k *= 1.22; }
    else { grade = err < 0 ? 'early' : 'late'; k *= 0.45; }
    p.released = true; p.rel = p.t; p.grade = grade;
    const make = this.rng() < k || p.d.neverMiss, hx = this.hoopX(p.team), d = this.hoopDist(p), T = 0.76 + d * 0.056;
    const a = Math.atan2(-p.z, hx - p.x);
    let ox = 0, oz = 0;
    if (make) { ox = (this.rng() - 0.5) * 0.1; oz = (this.rng() - 0.5) * 0.1; }
    else {
      const m = (0.24 + this.rng() * 0.12) * (this.rng() < 0.5 ? -1 : 1), aa = a + (this.rng() - 0.5) * 1.5;
      ox = Math.cos(aa) * m; oz = Math.sin(aa) * m;
    }
    this.launch(p, make, T, hx + ox, oz);
    this.emit('shot', { p, grade, contest: c, user: this.isUser(p) });
  }
  finishLayup(p) {
    const c = Math.max(p.fc, this.contest(p)), make = this.rng() < (0.72 + 0.0026 * p.d.r.fin) * (1 - 0.5 * c) || p.d.neverMiss;
    const hx = this.hoopX(p.team), a = this.rng() * 6.28, m = make ? 0.03 : 0.26 + this.rng() * 0.08;
    p.shotThree = false; p.released = true;
    this.launch(p, make, 0.62, hx + Math.cos(a) * m, Math.sin(a) * m);
    this.emit('shot', { p, grade: 'layup', contest: c, user: this.isUser(p) });
  }
  finishDunk(p) {
    const b = this.ball; p.released = true; p.shotThree = false;
    const blocker = this.foes(p).find((o) => o.state === 'jump' && o.y > 0.2 && hyp(o.x - p.x, o.z - p.z) < 1.25);
    if (blocker && !p.d.noBlock && this.rng() < 0.15 + 0.005 * blocker.d.r.def) { p.stats.fga++; this.block(blocker, p); return; }
    p.stats.fga++;
    b.x = this.hoopX(p.team); b.z = 0; b.y = RIM_Y; b.vx = b.vz = 0; b.vy = -5;
    this.basket(p, 2, 'dunk');
  }
  block(o, p) {
    const b = this.ball, d = this.dir(o.team);
    b.state = 'loose'; b.holder = null; b.shot = null; b.noGrab = 0.3; b.lastTouch = p.team;
    b.vx = d * (2 + this.rng() * 2.5); b.vz = (this.rng() - 0.5) * 5; b.vy = 2;
    o.stats.blk++; p.streak = 0;
    this.emit('block', { p: o, on: p });
  }
  basket(p, base, kind) {
    const b = this.ball, s = p.stats, pts = p.d.worth || base;
    this.score[p.team] += pts; s.pts += pts; s.fgm++; if (base === 3) s.tpm++;
    p.streak++;
    if (b.passer && b.passer !== p && b.passer.team === p.team && this.time - b.passT < 5) { b.passer.stats.ast++; }
    b.state = 'loose'; b.holder = null; b.shot = null; b.vx *= 0.12; b.vz *= 0.12; b.vy = Math.max(b.vy * 0.45, -3.2);
    this.emit('score', { p, pts, three: base === 3, kind, team: p.team, ...(kind === 'dunk' && p.oop ? { oop: true } : {}) }); p.oop = false;
    this.dead(1 - p.team, 0.9);
    this.players.forEach((q) => { if (q.team === p.team) q.retreat = 3.2; });
  }
  dead(team, wait) {
    this.phase = 'dead'; this.phaseT = 0; this.deadWait = wait; this.shotClock = 24;
    const b = this.ball;
    this.inb = this.players.filter((q) => q.team === team).sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z))[0];
    this.setUser(this.inb);
    b.passer = null;
  }
  turnover(team, why) { // `team` receives the ball
    const b = this.ball, h = b.holder;
    if (h && h.state !== 'move') { h.state = 'move'; h.y = 0; }
    b.holder = null; b.state = 'loose'; b.shot = b.pass = null; b.vx = b.vy = b.vz = 0;
    b.x = clamp(b.x, -HL + 0.5, HL - 0.5); b.z = clamp(b.z, -HW + 0.5, HW - 0.5);
    this.emit('whistle', { why, team });
    this.dead(team, 0.7);
  }

  // ---------- passing, steals, moves ----------
  passTarget(p, mx, mz) {
    const l = hyp(mx, mz); let ax = Math.sin(p.heading), az = Math.cos(p.heading);
    if (l > 0.1) { ax = mx / l; az = mz / l; }
    return this.mates(p).sort((a, b) => val(b) - val(a))[0];
    function val(q) { const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1; return (dx * ax + dz * az) / d - d * 0.03; }
  }
  doPass(p, to) {
    const b = this.ball; if (b.holder !== p || p.state !== 'move' || !to) return; if (this.isUser(p) && this.canOop(p, to)) return this.lob(p, to);
    const d = hyp(to.x - p.x, to.z - p.z), T = 0.12 + d / 14;
    const tx = clamp(to.x + to.vx * T * 0.7, -HL + 0.4, HL - 0.4), tz = clamp(to.z + to.vz * T * 0.7, -HW + 0.4, HW - 0.4);
    b.y = 1.35; b.x = p.x + (tx - p.x) / (d || 1) * 0.4; b.z = p.z + (tz - p.z) / (d || 1) * 0.4;
    b.vx = (tx - b.x) / T; b.vz = (tz - b.z) / T; b.vy = 0.5 * G * T;
    b.state = 'pass'; b.holder = null; b.pass = { from: p, to, tx, tz, t: 0, T, tried: new Set() };
    b.passer = p; b.passT = this.time; b.lastTouch = p.team;
    p.heading = Math.atan2(tx - p.x, tz - p.z); p.passT = 0.25;
    this.setUser(to);
    this.emit('pass', { p, to });
  }
  // A pass to a teammate near the rim, with room to jump, goes up high for a dunk.
  canOop(p, to) { return !!to && to.state === 'move' && this.phase === 'live' && this.hoopDist(to) < 4.6 && this.hoopDist(p) > 3 && hyp(to.x - p.x, to.z - p.z) > 2.2; }
  lob(p, to) {
    const b = this.ball, dir = this.dir(p.team), tx = this.hoopX(p.team) - dir * 0.42, T = 0.95 + hyp(tx - p.x, p.z) * 0.035, y = to.d.h * 1.24 + Math.max(0.5, 3.25 - to.d.h * 1.2) * 0.98;
    b.x = p.x; b.z = p.z; b.y = p.d.h * 0.95; b.vx = (tx - b.x) / T; b.vz = -b.z / T; b.vy = (y - b.y + 0.5 * G * T * T) / T;
    const c = this.contest(to), sure = clamp(0.42 + 0.0028 * (to.d.r.fin + p.d.r.hnd) - 0.4 * c + (this.skill(to) === ELITE || p.d.neverMiss ? 0.3 : 0), 0.1, 1);
    b.state = 'pass'; b.holder = null; b.lastShot = null; b.pass = { from: p, to, tx: tx - dir * 1.1, tz: clamp(to.z, -0.8, 0.8), t: 0, T, tried: new Set(), oop: true, good: this.rng() < sure };
    b.passer = p; b.passT = this.time; b.lastTouch = p.team; p.heading = Math.atan2(tx - p.x, -p.z); p.passT = 0.25; this.setUser(to); this.emit('pass', { p, to, oop: true });
  }
  stepLob(ps) {
    const b = this.ball, q = ps.to, hx = this.hoopX(q.team);
    if (!ps.up && ps.t >= ps.T - 0.44 && q.state === 'move') { ps.up = true; const d = this.hoopDist(q) || 1, k = Math.max(0, (d - 0.42) / d); Object.assign(q, { state: 'dunk', t: 0.06, released: false, oop: true, shotThree: false, sx: q.x, sz: q.z, ex: q.x + (hx - q.x) * k, ez: q.z - q.z * k, heading: Math.atan2(hx - q.x, -q.z) }); }
    if (ps.t < ps.T) return;
    b.pass = null;
    if (ps.up && ps.good && q.state === 'dunk') { b.state = 'held'; b.holder = q; b.lastTouch = q.team; q.t = Math.max(q.t, 0.46); return; }
    b.state = 'loose'; b.noGrab = 0.2; b.passer = null; b.vx = -this.dir(q.team) * (1.5 + this.rng() * 2); b.vz = (this.rng() - 0.5) * 4; b.vy = 1; if (ps.up) q.released = true; this.emit('rim', { v: 0.6, side: this.dir(q.team) });
  }
  crossover(p) {
    if (p.cool > 0 || p.state !== 'move' || this.ball.holder !== p || p.stamina < 0.12) return;
    p.side *= -1; p.cool = 0.55; p.burst = 0.28; p.stamina -= 0.1;
    const sx = Math.cos(p.heading) * p.side, sz = -Math.sin(p.heading) * p.side;
    p.vx += sx * 3.4; p.vz += sz * 3.4;
    this.emit('cross', { p });
    for (const o of this.foes(p)) {
      if (hyp(o.x - p.x, o.z - p.z) < 1.9 && o.state !== 'stun' && this.rng() < 0.1 + 0.0055 * (p.d.r.hnd - o.d.r.def * 0.45)) {
        const hard = this.rng() < 0.22; o.state = 'stun'; o.t = hard ? 1.05 : 0.5; o.stunT = o.t; o.y = 0; o.vx *= -0.3; o.vz *= -0.3;
        if (hard) this.emit('ankles', { p, on: o });
      }
    }
  }
  trySteal(p) {
    if (p.stealCool > 0 || p.state !== 'move') return;
    p.stealCool = 0.85; p.state = 'reach'; p.t = 0;
    const h = this.ball.holder;
    if (!h || h.team === p.team || h.y > 0.15 || this.phase !== 'live') return;
    const b = this.ball, d = hyp(b.x - p.x, b.z - p.z);
    if (d > 1.45 || h.state === 'dunk' || h.state === 'layup' || (h.d.noBlock && h.state === 'shoot')) return;
    p.heading = Math.atan2(h.x - p.x, h.z - p.z);
    const k = clamp(0.2 + 0.0055 * (p.d.r.def - h.d.r.hnd * 0.75), 0.05, 0.5) * (this.isUser(p) ? 1.25 : 0.8);
    if (this.rng() < k) { h.state = 'stun'; h.t = h.stunT = 0.45; h.streak = 0; p.stats.stl++; p.state = 'move'; this.emit('steal', { p, on: h }); this.gain(p, 'steal'); }
  }
  jump(p) {
    if (p.state !== 'move' || p.cool > 0) return;
    p.state = 'jump'; p.t = 0; p.jumpH = 0.5 + 0.0032 * Math.max(p.d.r.reb, p.d.r.def, p.d.r.fin); p.cool = 0.9;
  }

  // ---------- movement ----------
  move(p, mx, mz, sprint, dt, scale = 1) {
    const l = hyp(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (p.d.endless) p.stamina = 1; // Admin never gets tired
    const canRun = sprint && p.stamina > 0.03 && l > 0.1;
    if (canRun) p.stamina = Math.max(0, p.stamina - dt * 0.17); else p.stamina = Math.min(1, p.stamina + dt * (l > 0.1 ? 0.09 : 0.2));
    let sp = (3.5 + 0.018 * p.d.r.spd) * (canRun ? 1.36 : 1) * scale * (this.ball.holder === p ? 0.94 : 1);
    if (p.state === 'reach') sp *= 0.45; if (p.state === 'jump') sp *= 0.4; if (p.state === 'stun') sp = 0;
    const acc = (p.state === 'jump' ? 6 : p.burst > 0 ? 14 : 30) * dt;
    const dx = mx * sp - p.vx, dz = mz * sp - p.vz, dl = hyp(dx, dz);
    if (dl > acc) { p.vx += dx / dl * acc; p.vz += dz / dl * acc; } else { p.vx = mx * sp; p.vz = mz * sp; }
    let want = null; const h = this.ball.holder;
    if (h && h.team !== p.team && hyp(h.x - p.x, h.z - p.z) < 4.5) want = Math.atan2(h.x - p.x, h.z - p.z);
    else if (hyp(p.vx, p.vz) > 0.6) want = Math.atan2(p.vx, p.vz);
    else if (h === p) want = Math.atan2(this.hoopX(p.team) - p.x, -p.z);
    else want = Math.atan2(this.ball.x - p.x, this.ball.z - p.z);
    if (p.state !== 'stun') { let a = want - p.heading; a = Math.atan2(Math.sin(a), Math.cos(a)); p.heading += a * Math.min(1, dt * 11); }
  }
  go(p, tx, tz, sprint, dt, scale = 1) {
    const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
    if (d < 0.12) return this.move(p, 0, 0, false, dt, scale);
    const k = Math.min(1, d / 0.7); this.move(p, dx / d * k, dz / d * k, sprint && d > 1.5, dt, scale);
  }

  // ---------- AI ----------
  spot(p, i) { const a = [0, 0.72, -0.72, 1.2, -1.2][i] , r = 6.65; return [this.hoopX(p.team) - this.dir(p.team) * r * Math.cos(a), r * Math.sin(a)]; }
  laneBlocked(p, tx, tz, w = 0.95) {
    const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz) || 1; let n = 0;
    for (const o of this.foes(p)) {
      const ox = o.x - p.x, oz = o.z - p.z, al = (ox * dx + oz * dz) / d;
      if (al > 0.2 && al < d && Math.abs(ox * dz - oz * dx) / d < w) n++;
    }
    return n;
  }
  aiHandler(p, dt) {
    const a = p.ai, d = this.hoopDist(p), hx = this.hoopX(p.team), D = this.skill(p);
    if (p.state !== 'move') return this.move(p, 0, 0, false, dt);
    a.t -= dt; a.modeT -= dt;
    if (this.star && !p.team) return this.feed(p, dt);
    if (this.phase === 'live' && a.t <= 0) {
      a.t = 0.24;
      const c = this.contest(p), pr = this.makeProb(p, c), ev = pr * (this.isThree(p) ? 3 : 2), sc = Math.min(this.shotClock, this.clock + 0.5);
      const need = lerp(0.62, 1.2, clamp(sc / 20));
      if ((d < 7.4 && ev > need + this.rng() * 0.3 && (d > 3.4 || d < 2.4)) || (sc < 2.2 && d < 11)) { this.startShot(p); return; }
      let best = null, bv = ev + 0.12;
      if (d < 10) for (const q of this.mates(p)) {
        if (this.laneBlocked(p, q.x, q.z, 0.75) || hyp(q.x - p.x, q.z - p.z) > 11) continue;
        const v = this.makeProb(q) * (this.isThree(q) ? 3 : 2); if (v > bv && this.hoopDist(q) < 8) { bv = v; best = q; }
      }
      if (best && this.rng() < 0.3) { this.doPass(p, best); return; }
      if (a.modeT <= 0) {
        const block = this.laneBlocked(p, hx, 0);
        if (d < 8.5 && this.rng() < (block === 0 ? 0.85 : block === 1 ? 0.33 : 0.12) * (0.6 + 0.005 * p.d.r.fin)) { a.mode = 'drive'; a.modeT = 1.5; a.sideDodge = this.rng() < 0.5 ? 1 : -1; }
        else { a.mode = 'wander'; a.modeT = 0.9 + this.rng() * 0.8; const s = this.spot(p, Math.floor(this.rng() * 3)); a.tx = s[0]; a.tz = s[1]; }
      }
      const near = this.foes(p).some((o) => hyp(o.x - p.x, o.z - p.z) < 1.5);
      if (near && this.rng() < 0.09 * D.aim) this.crossover(p);
    }
    if (d > 8.5) { const s = this.spot(p, p.z > 1.5 ? 1 : p.z < -1.5 ? 2 : 0); return this.go(p, s[0], s[1], p.stamina > 0.4 && this.laneBlocked(p, hx, 0) < 2, dt, D.speed); }
    if (a.mode === 'drive') {
      let mx = hx - p.x, mz = -p.z; const l = hyp(mx, mz) || 1; mx /= l; mz /= l;
      for (const o of this.foes(p)) {
        const ox = o.x - p.x, oz = o.z - p.z, od = hyp(ox, oz);
        if (od < 1.7 && ox * mx + oz * mz > 0.2) { const s = ox * mz - oz * mx > 0 ? -1 : 1; mx += mz * s * 0.9; mz -= (hx - p.x) / l * s * 0.9; break; }
      }
      return this.move(p, mx, mz, true, dt, D.speed);
    }
    this.go(p, a.tx, a.tz, false, dt, D.speed * 0.8);
  }
  // A teammate with the ball gives it to you as soon as nobody is in the way, and moves for a better angle until then.
  feed(p, dt) {
    const a = p.ai, u = this.user, hx = this.hoopX(p.team), sc = Math.min(this.shotClock, this.clock + 0.4); p.stamina = Math.max(p.stamina, 0.6);
    if (this.phase === 'live' && a.t <= 0) {
      a.t = 0.08; const far = hyp(u.x - p.x, u.z - p.z);
      if (sc < 1.6 && this.hoopDist(p) < 11) { this.startShot(p); return; }
      if (u.state !== 'stun' && (far < 1 || !this.laneBlocked(p, u.x + u.vx * 0.3, u.z + u.vz * 0.3, sc < 5 ? 0.45 : 0.72))) { this.doPass(p, u); return; }
      if (a.modeT <= 0) { // the open floor nearest to a clear pass
        let best = 1e9; a.modeT = 0.3;
        for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6, x = clamp(p.x + Math.sin(an) * 2.2, -HL + 0.8, HL - 0.8), z = clamp(p.z + Math.cos(an) * 2.2, -HW + 0.8, HW - 0.8), near = Math.min(...this.foes(p).map((o) => hyp(o.x - x, o.z - z))), v = this.laneBlocked({ x, z, team: p.team }, u.x, u.z, 0.8) * 4 - Math.min(2.5, near) * 1.5 + hyp(x - hx, z) * 0.12; if (v < best) { best = v; a.tx = x; a.tz = z; } }
      }
    }
    this.go(p, a.modeT > 0 ? a.tx : p.x, a.modeT > 0 ? a.tz : p.z, true, dt, this.skill(p).speed);
  }
  aiOffBall(p, dt) {
    const a = p.ai, D = this.skill(p), bp = this.ball.pass;
    if (bp && bp.to === p) return this.go(p, bp.tx, bp.tz, true, dt);
    a.spotT -= dt;
    if (D === ELITE) return this.getOpen(p, dt);
    if (a.spotT <= 0) {
      if (this.rng() < 0.24 && this.hoopDist(p) < 8.5) { a.tx = this.hoopX(p.team) - this.dir(p.team) * 1.3; a.tz = p.z > 0 ? 0.9 : -0.9; a.spotT = 1.6; }
      else {
        const taken = this.mates(p), h = this.ball.holder;
        let best = -9, bi = 0;
        for (let i = 0; i < 5; i++) {
          const s = this.spot(p, i); let v = this.rng() * 2.4;
          for (const q of taken) { const qx = q === h ? q.x : q.ai.tx, qz = q === h ? q.z : q.ai.tz; v += Math.min(4, hyp(s[0] - qx, s[1] - qz)); }
          if (v > best) { best = v; bi = i; }
        }
        [a.tx, a.tz] = this.spot(p, bi); a.spotT = 2.6 + this.rng() * 2.4;
      }
    }
    const far = hyp(a.tx - p.x, a.tz - p.z) > 5;
    this.go(p, a.tx, a.tz, far && p.stamina > 0.35, dt, D.speed * (far ? 1 : 0.9));
  }
  // Always moving to wherever a pass would hurt most: an open lane to the hoop, or an open shot.
  getOpen(p, dt) {
    const a = p.ai, h = this.ball.holder, near = (x, z) => Math.min(...this.foes(p).map((o) => hyp(o.x - x, o.z - z)));
    p.stamina = Math.max(p.stamina, 0.6);
    if (a.spotT <= 0) {
      a.spotT = 0.3; const hx = this.hoopX(p.team), dir = this.dir(p.team), spots = [0, 1, 2, 3, 4].map((i) => this.spot(p, i)).concat([[hx - dir * 1.3, 0.8], [hx - dir * 1.3, -0.8], [hx - dir * 4, 2.4], [hx - dir * 4, -2.4]]);
      let best = -99;
      spots.forEach(([x, z], i) => {
        let v = Math.min(3, near(x, z)) * 1.4 - hyp(x - p.x, z - p.z) * 0.22 + (i > 6 ? 0 : i > 4 ? 1.5 : 1) + (i === a.at ? 0.5 : 0);
        for (const q of this.mates(p)) { const qx = q === h ? q.x : q.ai.tx, qz = q === h ? q.z : q.ai.tz; v -= Math.max(0, 3.4 - hyp(x - qx, z - qz)) * 1.6; }
        if (h && h !== p && h.team === p.team) v -= this.laneBlocked(h, x, z, 0.8) * 1.3;
        if (v > best) { best = v; a.want = i; a.tx = x; a.tz = z; }
      });
      a.at = a.want;
    }
    this.go(p, a.tx, a.tz, true, dt, ELITE.speed);
  }
  aiDefend(p, dt) {
    const a = p.ai, D = this.skill(p), b = this.ball, own = this.hoopX(1 - p.team), h = b.holder;
    if (D === ELITE) { // jumps into the way of a pass when it can get there first
      p.stamina = Math.max(p.stamina, 0.6); const ps = b.pass;
      if (ps && ps.from.team !== p.team) for (let k = 1; k < 7; k++) { const t = (ps.T - ps.t) * k / 6, x = b.x + b.vx * t, z = b.z + b.vz * t; if (t > 0 && hyp(x - p.x, z - p.z) - 0.6 < t * 6) return this.go(p, x, z, true, dt, 1.2); }
    }
    let man = this.players[(1 - p.team) * 3 + p.idx];
    const mark = h && this.players[p.team * 3 + h.idx];
    if (h && man !== h && mark && this.hoopDist(h) < 5.5) { // help defence
      const beaten = this.hoopDist(h) < hyp(mark.x - own, mark.z) - 0.1 || mark.state === 'stun';
      if (beaten) {
        const helper = this.players.filter((q) => q.team === p.team && q !== mark).sort((x, y) => hyp(x.x - h.x, x.z - h.z) - hyp(y.x - h.x, y.z - h.z))[0];
        if (helper === p) man = h;
      }
    }
    const dx = own - man.x, dz = -man.z, md = hyp(dx, dz) || 1, onBall = man === h;
    const bd = hyp(b.x - man.x, b.z - man.z);
    let gap = onBall ? (md > 9 ? 2.6 : 1.05) : Math.min(2.7, 0.9 + bd * 0.17); gap = Math.min(gap, md * 0.6);
    let tx = man.x + dx / md * gap, tz = man.z + dz / md * gap;
    if (!onBall) { tx += (b.x - tx) * 0.08; tz += (b.z - tz) * 0.12; }
    if (p.retreat > 0) { p.retreat -= dt; if (Math.abs(man.x - own) > 14) { tx = own + this.dir(p.team) * 7.5; tz = man.z * 0.7; } }
    const k = Math.min(1, dt / D.lag); a.dx = lerp(a.dx ?? tx, tx, k); a.dz = lerp(a.dz ?? tz, tz, k);
    const d = hyp(man.x - p.x, man.z - p.z);
    if (onBall && ['shoot', 'layup', 'dunk'].includes(man.state) && !man.released) {
      if (!a.jumped) { a.jumped = true; a.react = this.rng() < D.contest * (man.state === 'shoot' ? 0.75 : 0.62) ? (D === ELITE ? 0.14 + this.rng() * 0.08 : 0.1 + this.rng() * 0.32) : 9; }
      a.react -= dt; if (a.react <= 0 && d < 2.3) { this.jump(p); a.react = 9; }
    } else a.jumped = false;
    if (onBall && d < 1.4 && this.rng() < dt * 0.2 * D.steal * (0.3 + 0.01 * p.d.r.def)) this.trySteal(p);
    const off = hyp(a.dx - p.x, a.dz - p.z);
    this.go(p, a.dx, a.dz, off > 1.8, dt, D.speed);
  }
  landing() { // where the ball will come down to hand height
    const b = this.ball, y = 1.9, disc = b.vy * b.vy + 2 * G * (b.y - y), t = disc > 0 ? (b.vy + Math.sqrt(disc)) / G : 0;
    if (b.state === 'shot') { const s = Math.sign(b.shot.team === 0 ? 1 : -1), far = b.shot.dist > 6 ? 2.4 : 1.6; return [s * (HOOP_X - far), b.z * 0.2, 1]; }
    return [clamp(b.x + b.vx * Math.min(t, 1.2), -HL + 0.3, HL - 0.3), clamp(b.z + b.vz * Math.min(t, 1.2), -HW + 0.3, HW - 0.3), t];
  }
  aiLoose(p, dt) {
    const [lx, lz, t] = this.landing(), b = this.ball, D = this.skill(p);
    const rank = this.players.filter((q) => q.team === p.team).sort((a, c) => hyp(a.x - lx, a.z - lz) - a.d.r.reb * 0.015 - hyp(c.x - lx, c.z - lz) + c.d.r.reb * 0.015).indexOf(p);
    const s = b.state === 'shot';
    if (rank === 0 || (rank === 1 && s)) {
      const j = s ? (p.idx - 1) * 0.9 : 0; this.go(p, lx, lz + j + (rank ? 0.9 : 0), true, dt, D.speed);
      if (!s && b.vy < 0 && b.y > 2.1 && b.y < 3.1 && hyp(b.x - p.x, b.z - p.z) < 1.1 && this.rng() < dt * (D === ELITE ? 40 : 9)) this.jump(p);
    } else if (this.poss === p.team) this.aiOffBall(p, dt);
    else this.aiDefend(p, dt);
  }
  aiPlayer(p, dt) {
    const b = this.ball;
    if (this.phase === 'dead') {
      if (p === this.inb) return this.go(p, b.x, b.z, true, dt, 1.05);
      return p.team === this.inb.team ? this.aiOffBall(p, dt) : this.aiDefend(p, dt);
    }
    if (b.holder === p) return this.aiHandler(p, dt);
    if (b.state === 'loose' || b.state === 'shot') return this.aiLoose(p, dt);
    if (this.poss === p.team) return this.aiOffBall(p, dt);
    this.aiDefend(p, dt);
  }
  userPlayer(p, dt) {
    const i = this.inputs[p.team], b = this.ball;
    if (this.phase === 'dead' && p === this.inb) return this.go(p, b.x, b.z, true, dt, 1.05);
    if (this.phase === 'live') {
      if (b.holder === p) {
        if (i.shoot) this.startShot(p);
        else if (i.cross) this.crossover(p);
        else if (i.pass) this.doPass(p, this.passTarget(p, i.mx, i.mz));
      } else if (!(b.pass && b.pass.to === p)) {
        const mine = this.star && this.poss === p.team && b.holder; // a teammate has it: hold shoot early to catch and shoot
        if (i.shoot && !mine) this.jump(p);
        if (i.pass && this.poss !== p.team) this.trySteal(p);
        if ((i.swap || i.cross) && !mine) {
          const n = this.mates(p).sort((x, y) => hyp(x.x - b.x, x.z - b.z) - hyp(y.x - b.x, y.z - b.z))[0];
          if (n) { this.users[p.team] = n; return; }
        }
      }
    }
    if (b.pass && b.pass.to === p) return this.go(p, b.pass.tx, b.pass.tz, true, dt);
    this.move(p, i.mx, i.mz, i.sprint, dt);
  }

  // ---------- per-player state ----------
  stepState(p, dt) {
    p.cool = Math.max(0, p.cool - dt); p.stealCool = Math.max(0, p.stealCool - dt); p.burst = Math.max(0, (p.burst || 0) - dt); p.passT = Math.max(0, (p.passT || 0) - dt);
    p.sideV += (p.side - p.sideV) * Math.min(1, dt * 14);
    const has = this.ball.holder === p;
    switch (p.state) {
      case 'shoot': {
        p.t += dt; p.y = 0.5 * Math.sin(Math.PI * clamp((p.t - 0.24) / 0.76));
        if (has && !p.released) {
          if (this.isUser(p)) {
            const i = this.inputs[p.team], at = Math.min(i.relT ?? p.t, p.t + 0.05);
            if (!i.shootHeld && !p.tap) { if (at < 0.24) p.tap = true; else this.releaseJumper(p, at); }
            if (p.tap && p.t >= IDEAL) this.releaseJumper(p);
          } else {
            const w = this.window(p);
            if (p.ai.err === null) { const r = this.rng(), A = this.skill(p).aim; p.ai.err = r < 0.13 * A ? 0 : r < 0.62 * A ? w * 1.7 : (this.rng() < 0.5 ? -1 : 1) * w * 2.8; }
            if (p.t >= IDEAL + p.ai.err) this.releaseJumper(p);
          }
          if (!p.released && p.t >= (this.online && p.team === 1 ? 1 : METER)) this.releaseJumper(p, METER);
        }
        if (p.t > 1.02) { p.state = 'move'; p.y = 0; }
        break;
      }
      case 'layup': {
        p.t += dt; const u = clamp(p.t / 0.5); p.x = lerp(p.sx, p.ex, u); p.z = lerp(p.sz, p.ez, u); p.y = 0.72 * Math.sin(Math.PI * clamp(p.t / 0.8));
        if (!p.released && has && p.t > 0.4) this.finishLayup(p);
        if (p.t > 0.85) { p.state = 'move'; p.y = 0; p.vx = p.vz = 0; }
        break;
      }
      case 'dunk': {
        p.t += dt; const u = clamp(p.t / 0.52), peak = Math.max(0.5, 3.25 - p.d.h * 1.2);
        p.x = lerp(p.sx, p.ex, u); p.z = lerp(p.sz, p.ez, u);
        p.y = p.t < 0.52 ? peak * Math.sin(u * Math.PI / 2) : p.t < 0.85 ? peak * 0.96 : peak * 0.96 * (1 - clamp((p.t - 0.85) / 0.28) ** 2);
        if (!p.released && has && p.t >= 0.52) this.finishDunk(p);
        if (p.t > 1.16) { p.state = 'move'; p.y = 0; p.vx = p.vz = 0; p.oop = false; }
        break;
      }
      case 'jump': p.t += dt; p.y = p.jumpH * Math.sin(Math.PI * clamp(p.t / 0.72)); if (p.t > 0.72) { p.state = 'move'; p.y = 0; } break;
      case 'reach': p.t += dt; if (p.t > 0.38) p.state = 'move'; break;
      case 'stun': p.t -= dt; if (p.t <= 0) p.state = 'move'; break;
    }
  }
  holdBall(p, dt) {
    const b = this.ball, H = p.d.h, c = Math.cos(p.heading), s = Math.sin(p.heading);
    const put = (lx, y, lz) => { b.x = p.x + lx * c + lz * s; b.z = p.z - lx * s + lz * c; b.y = y; };
    p.held = (p.held || 0) + dt;
    if (p.state === 'shoot') { const u = clamp(p.t / 0.45), e = u * u * (3 - 2 * u); put(-0.06, p.y + lerp(H * 0.56, H * 1.1, e), lerp(0.36, 0.2, e)); }
    else if (p.state === 'layup') { const u = clamp(p.t / 0.38); put(-0.16, p.y + lerp(H * 0.55, H * 1.2, u), 0.34); }
    else if (p.state === 'dunk') { const u = clamp(p.t / 0.34); put(-0.12 * (1 - u), p.y + lerp(H * 0.55, H * 1.24, u), lerp(0.3, 0.38, u)); }
    else if (p.state === 'jump' || this.phase === 'tip') put(0, p.y + H * (p.state === 'jump' ? 0.9 : 0.55), 0.34);
    else {
      const sp = hyp(p.vx, p.vz), was = p.phase; p.phase += dt * (1.75 + sp * 0.13);
      const u = p.phase % 1, f = 1 - Math.abs(2 * u - 1), top = H * 0.5;
      if (was % 1 < 0.5 && u >= 0.5) this.emit('bounce', { v: 0.5 });
      put(p.sideV * 0.4, BALL_R + (top - BALL_R) * (1 - f * f), 0.34 + sp * 0.03);
    }
    b.vx = p.vx; b.vz = p.vz; b.vy = 0;
  }
  stepBall(dt) {
    const b = this.ball; b.noGrab = Math.max(0, b.noGrab - dt);
    if (b.holder) return this.holdBall(b.holder, dt);
    const py = b.y; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.state === 'pass') {
      const ps = b.pass; ps.t += dt; if (ps.oop) return this.stepLob(ps);
      for (const o of this.foes(ps.from)) {
        if (ps.tried.has(o) || o.state === 'stun' || hyp(o.x - b.x, o.z - b.z) > 0.7 || b.y > o.d.h * 1.2 + o.y) continue;
        ps.tried.add(o);
        if (this.rng() < (0.16 + 0.0045 * o.d.r.def) * (this.elite && ps.from.team === 0 && ps.from !== this.user ? 0.25 : 1)) { o.stats.stl++; this.emit('steal', { p: o, on: ps.from }); this.gain(o, 'steal'); return; }
      }
      if (hyp(ps.to.x - b.x, ps.to.z - b.z) < 0.6 && ps.t > 0.08) { if (ps.to.state !== 'move') { ps.to.state = 'move'; ps.to.y = 0; } this.emit('catch', {}); this.gain(ps.to, 'pass'); return; }
      if (ps.t > ps.T + 0.35) { b.state = 'loose'; b.pass = null; }
    }
    for (const side of [-1, 1]) {
      const hx = side * HOOP_X, dx = b.x - hx, d = hyp(dx, b.z);
      if (Math.abs(dx) > 1.6) continue;
      const sure = b.shot && b.shot.make; // a made shot never clips a rim or backboard, at either end
      if (py > RIM_Y && b.y <= RIM_Y && b.vy < 0 && d < RIM_R - 0.02 && this.phase !== 'dead') {
        const team = side === 1 ? 0 : 1, sh = b.shot || b.lastShot;
        if (sh && sh.team === team) { this.basket(sh.p, sh.three ? 3 : 2, b.shot && b.shot.make ? 'swish' : 'rattle'); return; }
      }
      if (!sure && this.phase !== 'dead') {
        const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? b.z / d : 0, ex = b.x - (hx + ux * RIM_R), ey = b.y - RIM_Y, ez = b.z - uz * RIM_R, e = Math.hypot(ex, ey, ez), R = BALL_R + 0.02;
        if (e < R && e > 1e-4) {
          const nx = ex / e, ny = ey / e, nz = ez / e, vn = b.vx * nx + b.vy * ny + b.vz * nz;
          b.x += nx * (R - e); b.y += ny * (R - e); b.z += nz * (R - e);
          if (vn < 0) { b.vx -= 1.62 * vn * nx; b.vy -= 1.62 * vn * ny; b.vz -= 1.62 * vn * nz; this.emit('rim', { v: clamp(-vn / 6), side }); this.toLoose(); }
        }
        const bx = b.x * side;
        if (bx > BOARD_X - BALL_R && bx < BOARD_X + 0.3 && Math.abs(b.z) < 0.95 && b.y > 2.85 && b.y < 4.05 && b.vx * side > 0) {
          b.x = side * (BOARD_X - BALL_R); b.vx *= -0.6; this.emit('board', {}); this.toLoose();
        }
      }
    }
    if (b.shot) {
      const s = b.shot; s.age += dt;
      if (s.age < 0.4 && b.vy > -1 && !s.p.d.noBlock) for (const o of this.foes(s.p)) {
        if (o.y < 0.12 || s.tried.has(o) || hyp(o.x - b.x, o.z - b.z) > 0.72 || b.y > o.y + o.d.h * 1.32) continue;
        s.tried.add(o); if (this.rng() < 0.06 + 0.005 * o.d.r.def) { this.block(o, s.p); return; }
      }
      if (b.vy < 0 && b.y < RIM_Y - 0.25) this.toLoose();
    }
    if (b.y < BALL_R) {
      b.y = BALL_R; if (b.vy < -0.7) { this.emit('bounce', { v: clamp(-b.vy / 8) }); b.vy *= -0.7; } else b.vy = 0;
      b.vx *= 0.82; b.vz *= 0.82; if (b.state === 'shot') this.toLoose();
    }
    if (this.phase === 'live' && (Math.abs(b.x) > HL + 0.25 || Math.abs(b.z) > HW + 0.25)) return this.turnover(1 - (b.lastTouch ?? this.poss), 'Out of bounds');
    if (this.phase === 'dead') { b.x = clamp(b.x, -HL + 0.2, HL - 0.2); b.z = clamp(b.z, -HW + 0.2, HW - 0.2); }
    if (this.phase === 'live' && b.state === 'loose' && b.noGrab <= 0) {
      let best = null, bs = 9;
      for (const p of this.players) {
        if (p.state === 'stun' || p.state === 'dunk' || p.state === 'layup' || p.state === 'shoot') continue;
        const d = hyp(p.x - b.x, p.z - b.z); if (d > 0.72 || b.y > p.y + p.d.h * 1.24) continue;
        const s = d - p.d.r.reb * 0.004; if (s < bs) { bs = s; best = p; }
      }
      if (best) { const reb = !!b.lastShot; b.lastShot = null; this.gain(best, reb ? 'reb' : 'loose'); }
    }
  }
  toLoose() {
    const b = this.ball; if (b.state !== 'shot') return;
    b.state = 'loose'; b.lastShot = b.shot; b.shot.p.streak = 0; b.shot = null; b.noGrab = 0.18;
  }

  collide() {
    const P = this.players;
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const a = P[i], c = P[j]; if (a.state === 'dunk' || c.state === 'dunk') continue;
      const dx = c.x - a.x, dz = c.z - a.z, d = hyp(dx, dz) || 0.01, m = 0.72;
      if (d < m) { const k = (m - d) / 2 / d; const wa = a.state === 'layup' ? 0 : c.state === 'layup' ? 2 : 1; a.x -= dx * k * wa; a.z -= dz * k * wa; c.x += dx * k * (2 - wa); c.z += dz * k * (2 - wa); }
    }
    for (const p of P) { p.x = clamp(p.x, -HL + 0.25, HL - 0.25); p.z = clamp(p.z, -HW + 0.25, HW - 0.25); }
  }

  step(dt) {
    this.time += dt;
    const b = this.ball;
    if (this.phase === 'over') { this.stepBall(dt); this.clearEdges(); return; }
    if (this.phase === 'tip' || this.phase === 'break') {
      this.phaseT -= dt;
      if (this.phase === 'tip') { if (b.holder) this.holdBall(b.holder, dt); if (this.phaseT <= 0) { this.phase = 'live'; this.emit('whistle', { why: '' }); } }
      else {
        this.players.forEach((p) => { this.stepState(p, dt); this.move(p, 0, 0, false, dt); });
        this.stepBall(dt);
        if (this.phaseT <= 0) { this.q++; this.clock = this.q > 4 ? Math.min(60, this.quarterLen) : this.quarterLen; this.setupQuarter(); this.emit('quarter', { q: this.q }); }
      }
      this.clearEdges(); return;
    }
    if (this.phase === 'live') {
      const pc = this.clock; this.clock = Math.max(0, this.clock - dt);
      if (Math.ceil(pc) !== Math.ceil(this.clock) && this.clock < 5 && this.clock > 0) this.emit('tick', {});
      if (b.holder) { this.shotClock -= dt; if (this.shotClock <= 0 && !b.holder.released && this.clock > 0) this.turnover(1 - b.holder.team, 'Shot clock'); }
    } else if (this.phase === 'dead') {
      this.phaseT += dt;
      const p = this.inb, d = hyp(p.x - b.x, p.z - b.z);
      if (this.phaseT > this.deadWait && ((d < 0.8 && b.y < 1.9) || this.phaseT > 4.5)) { this.phase = 'live'; b.lastShot = null; p.state = 'move'; p.y = 0; this.gain(p, 'inbound'); }
    }
    const us = [...this.users];
    for (const p of this.players) {
      this.stepState(p, dt);
      if (p.state === 'layup' || p.state === 'dunk') continue;
      if (p.state === 'shoot') { p.vx *= 1 - 3 * dt; p.vz *= 1 - 3 * dt; const a = Math.atan2(this.hoopX(p.team) - p.x, -p.z); p.heading = a; }
      else if (p === us[p.team]) this.userPlayer(p, dt); else this.aiPlayer(p, dt);
      p.x += p.vx * dt; p.z += p.vz * dt;
    }
    this.collide(); this.stepBall(dt); this.clearEdges();
    if (this.clock <= 0 && b.state !== 'shot' && !(b.holder && b.holder.state === 'dunk')) this.endQuarter();
  }
  clearEdges() { for (const i of this.inputs) i.shoot = i.pass = i.cross = i.swap = false; }
  endQuarter() {
    const b = this.ball; if (b.holder) { b.lastTouch = b.holder.team; b.holder = null; } b.state = 'loose'; b.shot = b.pass = b.lastShot = null; // also when a pass is in the air at the buzzer
    this.emit('buzzer', { q: this.q });
    if (this.q >= 4 && this.score[0] !== this.score[1]) { this.phase = 'over'; this.players.forEach((p) => { p.state = 'move'; p.y = 0; p.vx = p.vz = 0; }); this.emit('over', {}); }
    else { this.phase = 'break'; this.phaseT = 3.4; }
  }
}
