// Hockey rules, puck physics and computer players. No drawing, so whole games can run in tests.
import { byId } from '../roster.js';
export const HL = 17, HW = 8.5, CR = 4, GX = 13.8, GW = 0.95, GH = 1.25, GD = 0.95, IDEAL = 0.62, METER = 0.95;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot, G = 9.8;
export const DIFF = { rookie: { speed: 0.86, think: 0.34, steal: 0.35, aim: 0.6, save: 0.8 }, pro: { speed: 0.95, think: 0.22, steal: 0.7, aim: 0.85, save: 1 }, legend: { speed: 1.02, think: 0.13, steal: 1.1, aim: 1.1, save: 1.12 } };
const ELITE = { speed: 1.12, think: 0.07, steal: 1.6, aim: 1.4, save: 1.2 };
export const SLAP = 1.55; // how much faster a slap shot flies
export const TEAM_STAT = { three: 'shot', mid: 'shot', spd: 'spd', hnd: 'hnd', def: 'def', fin: 'str', reb: 'str' };
export const LABEL = { spd: 'Speed', shot: 'Shooting', hnd: 'Puck skills', def: 'Defense', str: 'Strength' };
/** The same characters as basketball, with their ratings turned into hockey ones. */
export function hockeyStats(d, boost) {
  const r = d.r, o = { spd: r.spd, shot: Math.round((r.three + r.mid) / 2), hnd: r.hnd, def: r.def, str: Math.round((r.reb + r.fin) / 2) }, k = TEAM_STAT[boost];
  if (k) o[k] = Math.min(99, o[k] + 6); return o;
}
export const roleOf = (h) => { const v = Object.values(h); if (Math.max(...v) - Math.min(...v) <= 9) return 'All-rounder'; return { spd: 'Speedster', shot: 'Sniper', hnd: 'Playmaker', def: 'Shutdown defender', str: 'Power forward' }[Object.keys(h).reduce((a, k) => (h[k] > h[a] ? k : a))]; };

export class Hockey {
  constructor({ home, away, boosts = [], difficulty = 'pro', period = 60, demo = false, online = false, elite = false, rng = Math.random }) {
    this.rng = rng; this.demo = demo; this.online = online; this.elite = elite && !demo && !online; this.star = this.elite || (!demo && !online && home[0] === 'admin'); /* teammates and goalie pass only to you, and you stay on your player */ this.diff = [DIFF.pro, DIFF[difficulty]]; if (demo || online) this.diff[1] = DIFF.pro;
    const mk = (id, team, idx) => { const d = byId(id), h = hockeyStats(d, boosts[team]); if (this.elite && !team && idx) for (const k in h) h[k] = 99; return this.body(d, h, team, idx); };
    this.players = [...home.map((id, i) => mk(id, 0, i)), ...away.map((id, i) => mk(id, 1, i))];
    for (const t of [0, 1]) { const g = this.body({ id: `goalie${t}`, name: 'Goalie', num: t ? 31 : 35, h: 1.98, build: 1.1, skin: t ? '#8d5a3b' : '#d59d78', hair: 'fade', hairColor: '#2b1a12', shoe: '#23262f' }, { spd: 70, shot: 50, hnd: 60, def: 80, str: 80 }, t, 3); g.goalie = true; this.players.push(g); }
    this.skaters = this.players.slice(0, 6); this.goalies = this.players.slice(6);
    this.periodLen = period; this.clock = period; this.q = 1; this.score = [0, 0]; this.goals = [0, 0]; this.shots = [0, 0]; this.events = []; this.time = 0; this.poss = 0;
    this.puck = { x: 0, y: 0.03, z: 0, vx: 0, vy: 0, vz: 0, holder: null, pass: null, shot: null, last: null, prev: null, free: 0 };
    this.users = [demo ? null : this.players[0], online ? this.players[3] : null]; this.inputs = [0, 1].map(() => ({ mx: 0, mz: 0, sprint: false, shootHeld: false, shoot: false, slap: false, pass: false, cross: false, relT: 0, big: false })); this.faceT = [-9, -9]; this.faceoff(3);
  }
  body(d, h, team, idx) { return { d, h, team, idx, x: 0, z: 0, y: 0, vx: 0, vz: 0, heading: 0, state: 'skate', t: 0, stamina: 1, side: 1, cool: 0, hitCool: 0, grab: 0, deke: 0, passT: 0, released: false, streak: 0, ai: { t: 0, tx: 0, tz: 0, lane: 0, laneT: 0, wind: 0 }, stats: { g: 0, a: 0, sog: 0, hit: 0, stl: 0, sv: 0 } }; }
  get user() { return this.users[0]; } get input() { return this.inputs[0]; } get ball() { return this.puck; }
  isUser(p) { return !p.goalie && this.users[p.team] === p; }
  hoopX(t) { return this.dir(t) * GX; } passTarget(p, mx, mz) { return this.passTo(p, mx, mz); }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  dir(t) { return t ? -1 : 1; }
  skill(p) { return this.elite && !p.team ? ELITE : this.diff[p.team]; }
  foes(p) { return this.skaters.filter((q) => q.team !== p.team); }
  mates(p) { return this.skaters.filter((q) => q.team === p.team && q !== p); }
  netDist(p) { return hyp(this.dir(p.team) * GX - p.x, p.z); }
  setUser(p) { if (this.users[p.team] && !p.goalie) this.users[p.team] = this.star && !p.team ? this.players[0] : p; }
  faceoff(wait = 1.6) {
    this.phase = 'face'; this.phaseT = wait; const b = this.puck; Object.assign(b, { net: 0, x: 0, y: 0.03, z: 0, vx: 0, vy: 0, vz: 0, holder: null, pass: null, shot: null, last: null, prev: null, free: 0 });
    for (const p of this.players) { const D = this.dir(p.team); p.x = p.goalie ? -D * (GX - 0.75) : -D * [1.05, 3.6, 3.6][p.idx]; p.z = p.goalie ? 0 : [0, -3.6, 3.6][p.idx]; Object.assign(p, { vx: 0, vz: 0, y: 0, heading: Math.atan2(D, 0), state: 'skate', t: 0, stamina: 1, cool: 0, hitCool: 0, grab: 0, deke: 0 }); }
    this.users = this.users.map((u, t) => (u ? this.players[t * 3] : null));
  }
  blade(p) { const c = Math.cos(p.heading), s = Math.sin(p.heading), lx = -0.34 * p.side, lz = 0.98; return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; }
  /** How big the green zone is. Better shooters get more of it. */
  window(p) { return p.d.neverMiss ? 1 : 0.035 + p.h.shot * 0.0008 + (p.streak >= 3 ? 0.03 : 0); }

  // ---------- the puck ----------
  gain(p, how) {
    const b = this.puck, turned = p.team !== this.poss; if (b.holder === p) return;
    if (b.last && b.last !== p) b.prev = b.last.team === p.team ? b.last : null; b.last = p; b.gotT = this.time; b.holder = p; b.pass = b.shot = null; b.vx = b.vz = b.vy = 0; b.y = 0.03; this.poss = p.team; p.ai.t = 0.12; p.ai.laneT = 0; p.held = 0;
    if (!p.goalie) { this.setUser(p); const o = 1 - p.team; if (turned && this.users[o] && !(this.star && !o)) this.users[o] = this.near(o); }
    if (how === 'pass') this.emit('catch', { p }); if (this.isUser(p) && this.inputs[p.team].shootHeld) this.windup(p, this.inputs[p.team].big);
  }
  near(team) { const b = this.puck; return this.skaters.filter((q) => q.team === team && q.state !== 'down').sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z))[0] || this.players[team * 3]; }
  lose(p, vx, vz) { const b = this.puck; if (b.holder !== p) return; b.holder = null; b.vx = vx; b.vz = vz; b.vy = 0; b.free = 0.12; p.grab = 0.5; p.state === 'wind' && (p.state = 'skate'); }
  blocked(p, tx, tz, w = 0.8) { const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz) || 1; let n = 0; for (const o of this.foes(p)) { const ox = o.x - p.x, oz = o.z - p.z, al = (ox * dx + oz * dz) / d; if (al > 0.3 && al < d && Math.abs(ox * dz - oz * dx) / d < w) n++; } return n; }
  passTo(p, mx, mz) { const l = hyp(mx, mz), ax = l > 0.1 ? mx / l : Math.sin(p.heading), az = l > 0.1 ? mz / l : Math.cos(p.heading), val = (q) => { const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1; return (dx * ax + dz * az) / d - d * 0.02; }; return this.mates(p).sort((a, b) => val(b) - val(a))[0]; }
  pass(p, to) {
    const b = this.puck; if (b.holder !== p || !to || p.state === 'down') return; const d = hyp(to.x - b.x, to.z - b.z), v = 13 + d * 0.35, T = d / v, tx = clamp(to.x + to.vx * T * 0.85, -HL + 1, HL - 1), tz = clamp(to.z + to.vz * T * 0.85, -HW + 1, HW - 1), l = hyp(tx - b.x, tz - b.z) || 1;
    b.holder = null; b.vx = (tx - b.x) / l * v; b.vz = (tz - b.z) / l * v; b.pass = { from: p, to, t: 0, T: l / v, tx, tz, tried: new Set() }; b.free = 0; p.grab = 0.45; p.passT = 0.3; p.state = p.state === 'wind' ? 'skate' : p.state; this.emit('pass', { p, to }); this.setUser(to);
  }
  windup(p, slap = false) { if (this.puck.holder !== p || p.state !== 'skate' || this.phase !== 'live') return; p.slap = slap; p.state = 'wind'; p.t = 0; p.released = false; }
  release(p, at = p.t) {
    const b = this.puck, D = this.dir(p.team), off = Math.abs(at - IDEAL), w = this.window(p), g = this.goalies[1 - p.team], d = Math.max(0.8, hyp(D * GX - b.x, b.z)); if (b.holder !== p) return;
    const grade = off <= w ? 'perfect' : at < 0.2 ? 'quick' : off <= w * 2.4 ? 'good' : at < IDEAL ? 'early' : 'late', crowd = this.foes(p).some((o) => o.state !== 'down' && hyp(o.x - p.x, o.z - p.z) < 1.3) ? 1.35 : 1;
    const mz = this.isUser(p) ? this.inputs[p.team].mz : 0, sideZ = Math.abs(mz) > 0.3 ? Math.sign(mz) : -Math.sign(g.z - b.z * 0.1 + (this.rng() - 0.5) * 0.3) || 1, spread = p.d.neverMiss ? 0 : lerp(0.62, 0.2, p.h.shot / 99) * crowd * { perfect: 0.4, good: 0.8, quick: 0.95, early: 1.3, late: 1.5 }[grade] * (0.45 + d / 13) * (p.slap ? 1.2 : 1);
    const n = (this.rng() + this.rng() + this.rng() - 1.5) * 1.3, tz = sideZ * 0.68 + n * spread, ty = clamp(0.2 + this.rng() * 0.85 + (this.rng() - 0.5) * spread, 0.05, p.d.neverMiss ? 1 : 1.7), v = (15 + p.h.shot * 0.07 + (p.h.str * 0.03)) * { perfect: 1.2, good: 1.08, quick: 0.86, early: 0.92, late: 1 }[grade] * (p.slap && grade !== 'quick' ? SLAP : 1), T = d / v;
    p.state = 'follow'; p.t = 0; p.released = true; p.grab = 0.5; b.holder = null; b.pass = null; b.vx = (D * GX - b.x) / T; b.vz = (tz - b.z) / T; b.vy = (ty - b.y + 0.5 * G * T * T) / T; b.shot = { p, grade, v, slap: p.slap && grade !== 'quick', tried: new Set(), age: 0, saw: false }; b.free = 0; this.shotBy = p; p.heading = Math.atan2(b.vx, b.vz);
    this.emit('shot', { p, grade, v, slap: b.shot.slap, user: this.isUser(p) });
  }
  goal(team) {
    const b = this.puck, s = b.shot?.p?.team === team ? b.shot.p : b.last?.team === team ? b.last : this.shotBy?.team === team ? this.shotBy : this.players[team * 3], S = team ? -1 : 1, pts = s.d.worth || 1, a = b.prev && b.prev !== s && b.prev.team === team && !b.prev.goalie ? b.prev : null;
    this.score[team] += pts; this.goals[team]++; s.stats.g++; s.streak++; for (const o of this.foes(s)) o.streak = 0; if (a) a.stats.a++; if (b.shot && !b.shot.on) { this.shots[team]++; s.stats.sog++; }
    b.shot = b.pass = null; b.vx *= 0.15; b.vz *= 0.2; b.vy = Math.min(0, b.vy); b.net = S; b.x = S * Math.max(b.x * S, GX + 0.1); b.z = clamp(b.z, -GW + 0.15, GW - 0.15); this.phase = 'goal'; this.phaseT = 2.6; this.emit('goal', { p: s, a, team, pts });
  }
  whistle(why) { this.emit('whistle', { why }); this.phase = 'stop'; this.phaseT = 0.8; }

  // ---------- moves ----------
  dekeMove(p) { if (p.cool > 0 || p.state !== 'skate' || p.stamina < 0.12 || this.puck.holder !== p) return; p.side *= -1; p.cool = 0.75; p.deke = 0.4; if (!p.d.endless) p.stamina -= 0.1; const c = Math.cos(p.heading), s = Math.sin(p.heading); p.vx -= c * p.side * 3.2; p.vz += s * p.side * 3.2; this.emit('deke', { p }); for (const o of this.foes(p)) if (o.state !== 'down' && hyp(o.x - p.x, o.z - p.z) < 1.9 && this.rng() < 0.12 + 0.006 * (p.h.hnd - o.h.def * 0.45)) { o.hitCool = Math.max(o.hitCool, 0.9); o.cool = Math.max(o.cool, 0.8); o.vx *= -0.2; o.vz *= -0.2; } }
  poke(p) {
    if (p.cool > 0 || p.state !== 'skate') return; p.state = 'poke'; p.t = 0; p.cool = 0.75; const b = this.puck, h = b.holder; if (!h || h.team === p.team || h.goalie || this.phase !== 'live') return;
    if (hyp(b.x - p.x, b.z - p.z) > 1.65) return; p.heading = Math.atan2(b.x - p.x, b.z - p.z);
    if (this.rng() < clamp(0.26 + 0.006 * (p.h.def - h.h.hnd * 0.75), 0.08, 0.6) * (h.deke > 0 ? 0.15 : 1) * (this.isUser(p) ? 1.3 : 0.85)) { h.grab = 0.6; h.state === 'wind' && (h.state = 'skate'); p.stats.stl++; b.last = null; this.emit('steal', { p, on: h }); this.gain(p, 'steal'); }
  }
  check(p) { if (p.hitCool > 0 || p.state !== 'skate') return; const b = this.puck, o = this.foes(p).filter((q) => q.state !== 'down').sort((x, y) => hyp(x.x - p.x, x.z - p.z) - hyp(y.x - p.x, y.z - p.z))[0]; p.state = 'check'; p.t = 0; p.hitCool = 1.1; p.hit = false; let a = p.heading; if (o && hyp(o.x - p.x, o.z - p.z) < 2.8) a = Math.atan2(o.x + o.vx * 0.15 - p.x, o.z + o.vz * 0.15 - p.z); p.heading = a; const v = Math.min(8.5, hyp(p.vx, p.vz) + 3.4); p.vx = Math.sin(a) * v; p.vz = Math.cos(a) * v; }
  bump(p) {
    for (const o of this.foes(p)) if (!p.hit && o.state !== 'down' && hyp(o.x - p.x, o.z - p.z) < 1) {
      p.hit = true; const b = this.puck, had = b.holder === o; if (!had && hyp(b.x - o.x, b.z - o.z) > 2.6) return;
      if (this.rng() < clamp(0.62 + 0.007 * (p.h.str - o.h.str) + (this.isUser(p) ? 0.12 : 0) - (o.deke > 0 ? 0.4 : 0), 0.12, 0.95)) { const s = Math.sin(p.heading), c = Math.cos(p.heading); if (had) this.lose(o, s * 4 + (this.rng() - 0.5) * 4, c * 4 + (this.rng() - 0.5) * 4); o.state = 'down'; o.t = o.downT = 0.95; o.vx = s * 4.5; o.vz = c * 4.5; p.stats.hit++; this.emit('hit', { p, on: o }); }
    }
  }
  skate(p, mx, mz, sprint, dt, scale = 1) {
    const l = hyp(mx, mz); if (l > 1) { mx /= l; mz /= l; } if (p.d.endless || (this.elite && !p.team && p !== this.user)) p.stamina = 1;
    const run = sprint && p.stamina > 0.03 && l > 0.1; p.stamina = clamp(p.stamina + dt * (run ? -0.15 : l > 0.1 ? 0.1 : 0.2));
    const top = (4.9 + 0.027 * p.h.spd) * (run ? 1.3 : 1) * scale * (this.puck.holder === p ? 0.94 : 1) * (p.state === 'wind' ? (p.slap ? 0.5 : 0.7) : p.state === 'poke' ? 0.8 : 1), wx = mx * top, wz = mz * top, k = 1 - Math.exp(-dt * (l > 0.1 ? 3.6 + p.h.hnd * 0.008 : 1.1)); // blades glide, so stopping takes a moment
    p.vx += (wx - p.vx) * k; p.vz += (wz - p.vz) * k; const b = this.puck, D = this.dir(p.team), aim = p.state === 'wind' ? Math.atan2(D * GX - p.x, -p.z) : l > 0.1 ? Math.atan2(mx, mz) : b.holder === p ? p.heading : Math.atan2(b.x - p.x, b.z - p.z); let a = aim - p.heading; a = Math.atan2(Math.sin(a), Math.cos(a)); p.heading += a * Math.min(1, dt * (p.state === 'wind' ? 9 : 7.5));
  }
  go(p, x, z, sprint, dt, scale = 1) { const dx = x - p.x - p.vx * 0.22, dz = z - p.z - p.vz * 0.22, d = hyp(dx, dz), k = Math.min(1, d / 0.9); this.skate(p, d > 0.1 ? dx / d * k : 0, d > 0.1 ? dz / d * k : 0, sprint && d > 2, dt, scale); }

  // ---------- computer players ----------
  aiCarry(p, dt) {
    const a = p.ai, S = this.skill(p), D = this.dir(p.team), d = this.netDist(p), foes = this.foes(p).filter((o) => o.state !== 'down'), near = Math.min(9, ...foes.map((o) => hyp(o.x - p.x, o.z - p.z))), front = p.x * D < GX - 0.8; a.t -= dt; a.laneT -= dt;
    if (p.state === 'wind') { if (p.t >= a.wind) this.release(p); this.skate(p, D, 0, false, dt, S.speed); return; }
    if (a.t <= 0 && this.phase === 'live') {
      a.t = 0.12; const u = this.user;
      if (this.star && !p.team && u && p !== u) { if (u.state !== 'down' && (!this.blocked(p, u.x + u.vx * 0.25, u.z + u.vz * 0.25, 0.7) || hyp(u.x - p.x, u.z - p.z) < 1.4)) return this.pass(p, u); }
      else {
        const lane = this.blocked(p, D * GX, 0, 0.6), open = front && Math.abs(p.z) < 1.5 + (GX - p.x * D) * 1.3;
        if (open && d < 9.5 && this.rng() < (d < 3.6 ? 0.6 : lane ? 0.02 : d < 6 ? 0.2 : 0.07) * S.aim) { const r = this.rng(), w = this.window(p); a.wind = r < 0.22 * S.aim ? IDEAL : r < 0.65 * S.aim ? IDEAL - w * 1.8 : 0.3; if (d < 3.6 || near < 1.5) a.wind = Math.min(a.wind, 0.18 + this.rng() * 0.25); this.windup(p); return; }
        const best = this.mates(p).filter((q) => q.state !== 'down' && !this.blocked(p, q.x, q.z, 0.75) && hyp(q.x - p.x, q.z - p.z) > 2.5).map((q) => [q, (d - this.netDist(q)) * 0.35 + Math.min(3, ...foes.map((o) => hyp(o.x - q.x, o.z - q.z))) - Math.min(3, near)]).sort((x, y) => y[1] - x[1])[0];
        if (best && best[1] > (near < 1.8 ? -0.2 : 1.6) && this.rng() < 0.34) return this.pass(p, best[0]);
        if (near < 1.7 && this.rng() < 0.05 * S.aim * p.h.hnd / 70) this.dekeMove(p);
      }
    }
    if (a.laneT <= 0) { a.laneT = 0.7 + this.rng(); a.lane = (this.rng() - 0.5) * 7; }
    let tx = D * (GX - 1.6), tz = d > 7 ? a.lane : a.lane * 0.25; if (!front) { tx = D * (GX - 3.5); tz = (Math.sign(p.z) || 1) * 3; }
    let mx = tx - p.x, mz = tz - p.z; const l = hyp(mx, mz) || 1; mx /= l; mz /= l; for (const o of foes) { const ox = o.x - p.x, oz = o.z - p.z, q = hyp(ox, oz) || 1; if (q < 2.6 && ox * mx + oz * mz > 0) { const s = ox * mz - oz * mx > 0 ? -1 : 1, f = (2.6 - q) * 0.75, k = mx; mx += mz * s * f; mz -= k * s * f; } } this.skate(p, mx, mz, d > 6 && p.stamina > 0.3, dt, S.speed);
  }
  aiSupport(p, dt) {
    const a = p.ai, S = this.skill(p), b = this.puck, D = this.dir(p.team), h = b.holder || b.last || p, others = this.mates(p).filter((q) => q !== h), first = !others.length || p.idx < others[0].idx; if (b.pass?.to === p) return this.chase(p, dt); a.laneT -= dt;
    if (a.laneT <= 0) { a.laneT = 1.1 + this.rng() * 1.2; const s = -(Math.sign(b.z) || (this.rng() < 0.5 ? 1 : -1)); a.tx = first ? GX - 2.6 - this.rng() * 2 : GX - 7.5 - this.rng() * 2; a.tz = first ? s * (1.4 + this.rng() * 2.4) : -s * (1.5 + this.rng() * 3.5); }
    const lim = b.x * D + (first ? 8 : 3.5); this.go(p, D * Math.min(a.tx, lim), a.tz, p.stamina > 0.35, dt, S.speed);
  }
  chase(p, dt) { const b = this.puck, S = this.skill(p), v = 7; let t = 0; for (let i = 0; i < 4; i++) t = Math.min(1.4, hyp(b.x + b.vx * t * 0.8 - p.x, b.z + b.vz * t * 0.8 - p.z) / v); this.go(p, clamp(b.x + b.vx * t * 0.8, -HL + 0.7, HL - 0.7), clamp(b.z + b.vz * t * 0.8, -HW + 0.7, HW - 0.7), true, dt, S.speed); }
  aiDefend(p, dt) {
    const a = p.ai, S = this.skill(p), b = this.puck, D = this.dir(p.team), gx = -D * GX, h = b.holder; if (h?.goalie) return this.go(p, D * (2 + p.idx * 2), (p.idx - 1) * 4, false, dt, S.speed);
    const team = this.skaters.filter((q) => q.team === p.team && q.state !== 'down').sort((x, y) => hyp(x.x - b.x, x.z - b.z) - hyp(y.x - b.x, y.z - b.z)), rank = team.indexOf(p); let tx, tz;
    if (rank === 0) { const dx = gx - b.x, dz = -b.z, l = hyp(dx, dz) || 1, g = hyp(p.x - b.x, p.z - b.z) < 2.2 ? 0.35 : 1.1; tx = b.x + dx / l * g + (h?.vx || 0) * 0.3; tz = b.z + dz / l * g + (h?.vz || 0) * 0.3; }
    else { const men = this.foes(p).filter((q) => q !== h).sort((x, y) => hyp(gx - x.x, x.z) - hyp(gx - y.x, y.z)), m = men[rank - 1] || men[0], dx = gx - m.x, dz = -m.z, l = hyp(dx, dz) || 1; tx = m.x + dx / l * Math.min(1.3, l * 0.4); tz = m.z + dz / l * Math.min(1.3, l * 0.4); if (rank === 1) { tx = lerp(tx, gx + D * 4, 0.35); tz = lerp(tz, b.z * 0.3, 0.35); } }
    const k = Math.min(1, dt / S.think); a.dx = lerp(a.dx ?? tx, tx, k); a.dz = lerp(a.dz ?? tz, tz, k);
    if (h && rank < 2 && this.phase === 'live') { const d = hyp(b.x - p.x, b.z - p.z), q = hyp(h.x - p.x, h.z - p.z); if (d < 1.55 && this.rng() < dt * 1.5 * S.steal) this.poke(p); else if (q < 1.9 && this.rng() < dt * 0.75 * S.steal * p.h.str / 75) this.check(p); }
    this.go(p, a.dx, a.dz, true, dt, S.speed);
  }
  aiLoose(p, dt) { const b = this.puck, t = this.skaters.filter((q) => q.team === p.team && !this.isUser(q) && q.state !== 'down').sort((x, y) => hyp(x.x - b.x, x.z - b.z) - hyp(y.x - b.x, y.z - b.z)); if (t[0] === p || b.pass?.to === p) this.chase(p, dt); else if (this.poss === p.team) this.aiSupport(p, dt); else this.aiDefend(p, dt); }
  goalie(p, dt) {
    const b = this.puck, S = this.skill(p), D = this.dir(p.team), gx = -D * GX, a = p.ai; p.state = p.state === 'follow' || p.state === 'wind' ? 'skate' : p.state;
    if (b.holder === p) { p.held = (p.held || 0) + dt; p.vx *= 0.9; p.vz *= 0.9; const m = this.star && !p.team ? (this.players[0].state !== 'down' && (!this.blocked(p, this.players[0].x, this.players[0].z, 0.6) || p.held > 2.5) ? this.players[0] : null) : this.mates(p).filter((q) => q.state !== 'down').sort((x, y) => this.blocked(p, x.x, x.z) * 9 - this.blocked(p, y.x, y.z) * 9 + hyp(x.x - p.x, x.z - p.z) - hyp(y.x - p.x, y.z - p.z))[0]; if (this.phase === 'live' && p.held > 0.9 && m) this.pass(p, m); }
    else {
      const behind = (b.x - gx) * D < 0.2, dx = b.x - gx, z = behind ? Math.sign(b.z) * 0.72 : clamp(b.z * 1.05 / Math.max(1.05, Math.abs(dx) * 0.55), -0.8, 0.8), k = Math.min(1, dt / (0.06 + (this.elite && !p.team ? 0.02 : S.think * 0.42))); a.z = lerp(a.z ?? 0, z, k);
      const out = behind ? 0.45 : 0.6 + clamp(Math.abs(dx) / 14) * 0.5, wx = gx + D * out - p.x, wz = a.z - p.z, v = 3.4 * S.save; p.vx = clamp(wx * 8, -v, v); p.vz = clamp(wz * 11, -v, v); let t = Math.atan2(b.x - p.x, b.z - p.z) - p.heading; p.heading += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 9);
    }
    p.x += p.vx * dt; p.z += p.vz * dt; if (p.state === 'save') { p.t += dt; if (p.t > 0.55) p.state = 'skate'; }
  }
  control(p, dt) {
    const i = this.inputs[p.team]; if (i.slap) i.big = true; else if (i.shoot) i.big = false; const b = this.puck, has = b.holder === p;
    if (this.phase === 'live') {
      if (has) { if (i.shoot || i.slap) this.windup(p, i.slap); else if (p.state === 'wind' && !i.shootHeld) { this.release(p, i.relT > 0 ? i.relT : p.t); i.relT = 0; } if (b.holder === p && i.cross) this.dekeMove(p); if (b.holder === p && i.pass) { this.pass(p, this.passTo(p, i.mx, i.mz)); return; } }
      else if (b.pass?.to !== p) { const ours = this.star && !p.team && b.holder && !b.holder.team; if (i.shoot && !ours) this.check(p); if (i.pass) this.poke(p); if (i.cross && !ours) { const n = this.mates(p).filter((q) => q.state !== 'down').sort((x, y) => hyp(x.x - b.x, x.z - b.z) - hyp(y.x - b.x, y.z - b.z))[0]; if (n) { this.users[p.team] = n; return; } } }
    }
    if (b.pass?.to === p && !i.mx && !i.mz) return this.chase(p, dt); this.skate(p, i.mx, i.mz, i.sprint, dt);
  }

  // ---------- step ----------
  walls(o, r, bounce) {
    let hit = 0; const ix = HL - CR, iz = HW - CR, ax = Math.abs(o.x), az = Math.abs(o.z), turn = (nx, nz, over) => { o.x -= nx * over; o.z -= nz * over; const v = o.vx * nx + o.vz * nz; if (v > 0) { o.vx -= (1 + bounce) * v * nx; o.vz -= (1 + bounce) * v * nz; hit = v; } };
    if (ax > ix && az > iz) { const dx = ax - ix, dz = az - iz, d = hyp(dx, dz), over = d - (CR - r); if (over > 0) turn(Math.sign(o.x) * dx / d, Math.sign(o.z) * dz / d, over); }
    else { if (ax > HL - r) turn(Math.sign(o.x), 0, ax - HL + r); if (az > HW - r) turn(0, Math.sign(o.z), az - HW + r); } return hit;
  }
  offNet(o, r) { for (const s of [-1, 1]) { const x = o.x * s; if (x > GX - r && x < GX + GD + r && Math.abs(o.z) < GW + r) { const a = [x - GX + r, GX + GD + r - x, GW + r - Math.abs(o.z)], m = Math.min(...a); if (m === a[0]) { o.x = s * (GX - r); if (o.vx * s > 0) o.vx = 0; } else if (m === a[1]) { o.x = s * (GX + GD + r); if (o.vx * s < 0) o.vx = 0; } else { o.z = Math.sign(o.z || 1) * (GW + r); if (o.vz * o.z < 0) o.vz = 0; } } } }
  stepPuck(dt) {
    const b = this.puck, h = b.holder; b.free = Math.max(0, b.free - dt);
    if (h) { const [x, z] = h.goalie ? [h.x + Math.sin(h.heading) * 0.42, h.z + Math.cos(h.heading) * 0.42] : this.blade(h), k = Math.min(1, dt * 22), wob = !h.goalie && h.state !== 'wind' ? Math.sin(this.time * 9) * 0.1 : 0; b.x += (x + Math.cos(h.heading) * wob - b.x) * k + h.vx * dt * (1 - k); b.z += (z - Math.sin(h.heading) * wob - b.z) * k + h.vz * dt * (1 - k); b.y = h.goalie ? 0.35 : 0.03; b.vx = h.vx; b.vz = h.vz; b.vy = 0; this.walls(b, 0.1, 0); this.offNet(b, 0.08); return; }
    const px = b.x, pz = b.z, py = b.y; b.vy -= G * dt; b.y += b.vy * dt; if (b.y < 0.03) { b.y = 0.03; b.vy = b.vy < -1.5 ? -b.vy * 0.3 : 0; } if (b.y < 0.05) { const f = Math.exp(-dt * 0.42); b.vx *= f; b.vz *= f; } b.x += b.vx * dt; b.z += b.vz * dt;
    if (b.pass) { b.pass.t += dt; if (b.pass.t > b.pass.T + 0.7) b.pass = null; } if (b.shot) b.shot.age += dt; const v = hyp(b.vx, b.vz);
    for (const s of [-1, 1]) { // the goals: in through the front, solid everywhere else
      const g = this.goalies[s === 1 ? 1 : 0], line = Math.abs(g.x), x0 = px * s, x1 = b.x * s, at = (X) => { const f = clamp((X - x0) / (x1 - x0 || 1)); return [pz + (b.z - pz) * f, py + (b.y - py) * f]; };
      if (this.phase === 'live' && x0 < line && x1 >= line && g.state !== 'down') { // past the goalie?
        const [z, y] = at(line), dz = Math.abs(z - g.z), S = this.skill(g), sh = b.shot; if (dz < 1.15 && y < 1.75 && !(sh && sh.p.d.noBlock && sh.p.team !== g.team) && v > 1.5) {
          const reach = clamp(1.4 - (dz - 0.45) / (0.95 * S.save)), k = (dz < 0.4 ? (y > 1.05 ? 0.94 : 0.99) : reach * 0.965) * clamp(1.26 - v * 0.0095, 0.86, 1.02) * (sh?.grade === 'perfect' ? 0.88 : 1) * (sh?.slap ? 0.86 : 1);
          if (this.rng() < k) { const on = Math.abs(z) < GW + 0.1; if (sh && sh.p.team !== g.team && !sh.on && on) { sh.on = true; this.shots[sh.p.team]++; sh.p.stats.sog++; sh.p.streak = 0; g.stats.sv++; } g.state = 'save'; g.t = 0; g.saveZ = Math.sign(z - g.z) || 1; this.emit('save', { p: g, on: sh?.p, v }); b.x = s * (line - 0.12); b.z = z; b.shot = b.pass = null; if (this.rng() < 0.5) { b.last = null; this.gain(g, 'save'); } else { b.vx = -s * (2 + this.rng() * 4.5); b.vz = (this.rng() - 0.5) * 9; b.vy = 0; b.free = 0.1; } return; }
        }
      }
      if (x0 < GX && x1 >= GX) { const [z, y] = at(GX), az = Math.abs(z); if (az < GW - 0.05 && y < GH - 0.04) { if (this.phase === 'live') return this.goal(s === 1 ? 0 : 1); } else if ((az < GW + 0.08 && y < GH + 0.05) || (az < GW && y < GH + 0.08)) { b.x = s * (GX - 0.05); b.vx *= -0.55; b.vz += (this.rng() - 0.5) * 6; b.shot = null; this.emit('post', { v }); } }
      else if (x1 > GX && x1 < GX + GD && Math.abs(b.z) < GW && b.y < GH) { if (this.phase === 'goal') { if (x1 > GX + GD - 0.15) { b.x = s * (GX + GD - 0.15); b.vx = 0; } b.z = clamp(b.z, -GW + 0.1, GW - 0.1); } else if (x0 >= GX + GD) { b.x = s * (GX + GD + 0.05); b.vx *= -0.4; } else if (Math.abs(pz) >= GW) { b.z = Math.sign(pz) * (GW + 0.05); b.vz *= -0.4; } else { b.x = s * (GX - 0.1); b.vx *= -0.3; } }
    }
    if (b.net) { b.x = b.net * clamp(b.x * b.net, GX + 0.1, GX + GD - 0.25); b.z = clamp(b.z, -GW + 0.15, GW - 0.15); b.y = Math.min(b.y, GH - 0.1); return; } // a goal stays in the net
    const w = this.walls(b, 0.1, 0.62); if (w > 2.5) { this.emit('board', { v: clamp(w / 16) }); b.shot = null; if (b.pass?.t > 0.15) b.pass = null; }
    if (this.phase !== 'live') return;
    if (b.shot) for (const o of this.foes(b.shot.p)) if (!b.shot.p.d.noBlock && b.shot.age > 0.04 && !b.shot.tried.has(o) && o.state !== 'down' && b.y < 1 && hyp(o.x - b.x, o.z - b.z) < 0.45) { b.shot.tried.add(o); if (this.rng() < 0.16 + o.h.def * 0.003) { b.shot = null; b.vx *= -0.2; b.vz = b.vz * 0.2 + (this.rng() - 0.5) * 6; this.emit('block', { p: o }); return; } }
    if (b.free > 0 || b.y > 0.5) return; let best = null, bd = 9;
    for (const p of this.skaters) { if (p.state === 'down' || p.grab > 0 || p.state === 'check') continue; const [x, z] = this.blade(p), d = Math.min(hyp(p.x - b.x, p.z - b.z), hyp(x - b.x, z - b.z)), ps = b.pass; if (d > (ps?.to === p ? 0.95 : 0.7)) continue; if (b.shot && (b.shot.p.team !== p.team ? v > 11 : true)) continue; if (ps && ps.from.team !== p.team) { if (ps.tried.has(p)) continue; ps.tried.add(p); if (this.rng() > (0.3 + 0.004 * p.h.def) * (this.elite && !ps.from.team && ps.from !== this.user ? 0.3 : 1)) continue; p.stats.stl++; this.emit('steal', { p, on: ps.from }); } if (d < bd) { bd = d; best = p; } }
    if (best) return this.gain(best, b.pass?.to === best ? 'pass' : 'loose');
    for (const g of this.goalies) if (!b.shot && v < 5 && hyp(g.x - b.x, g.z - b.z) < 0.75 && g.grab <= 0) return this.gain(g, 'loose');
  }
  step(dt) {
    this.time += dt; const b = this.puck;
    if (this.phase === 'face') { this.phaseT -= dt; this.inputs.forEach((i, t) => { if (i.shoot || i.pass) this.faceT[t] = this.time; }); if (this.phaseT <= 0) { this.phase = 'live'; const [p, o] = [this.players[0], this.players[3]], quick = [0, 1].map((t) => (this.users[t] && this.time - this.faceT[t] < 0.4 ? 0.35 : 0)), w = this.rng() < clamp(0.5 + (p.h.hnd + p.h.str - o.h.hnd - o.h.str) * 0.004 + quick[0] - quick[1], 0.1, 0.95) ? 0 : 1; b.vx = -this.dir(w) * 4.6; b.vz = (this.rng() - 0.5) * 6; b.free = 0.3; this.emit('drop', { team: w }); } this.clear(); return; }
    if (this.phase === 'break') { this.phaseT -= dt; if (this.phaseT <= 0) { this.q++; this.clock = this.q > 3 ? Infinity : this.periodLen; this.emit('period', { q: this.q }); this.faceoff(1.8); } }
    else if (this.phase === 'goal' || this.phase === 'stop') { this.phaseT -= dt; if (this.phaseT <= 0) { if (this.q > 3 && this.score[0] !== this.score[1]) return this.end(); this.faceoff(); return; } }
    else if (this.phase === 'live') { const was = this.clock; this.clock = Math.max(0, this.clock - dt); if (Math.ceil(was) !== Math.ceil(this.clock) && this.clock < 5 && this.clock > 0) this.emit('tick'); }
    for (const p of this.skaters) {
      p.cool = Math.max(0, p.cool - dt); p.hitCool = Math.max(0, p.hitCool - dt); p.grab = Math.max(0, p.grab - dt); p.deke = Math.max(0, p.deke - dt); p.passT = Math.max(0, p.passT - dt);
      if (p.state === 'down') { p.t -= dt; p.vx *= 1 - 1.8 * dt; p.vz *= 1 - 1.8 * dt; if (p.t <= 0) { p.state = 'skate'; p.grab = 0.15; } }
      else {
        if (p.state !== 'skate') p.t += dt; if (p.state === 'follow' && p.t > 0.4) p.state = 'skate'; if (p.state === 'poke' && p.t > 0.3) p.state = 'skate'; if (p.state === 'check') { this.bump(p); if (p.t > 0.38) p.state = 'skate'; } if (p.state === 'wind' && b.holder !== p) p.state = 'skate'; if (p.state === 'wind' && p.t >= METER) this.release(p, METER);
        if (p.state === 'check') { /* committed to the hit */ } else if (this.phase !== 'live') { if (this.phase === 'goal' && b.last?.team === p.team) this.go(p, b.last.x, b.last.z + p.idx - 1, false, dt, 0.7); else this.skate(p, 0, 0, false, dt); }
        else if (this.isUser(p)) this.control(p, dt); else if (b.holder === p) this.aiCarry(p, dt); else if (!b.holder) this.aiLoose(p, dt); else if (b.holder.team === p.team) this.aiSupport(p, dt); else this.aiDefend(p, dt);
      }
      p.x += p.vx * dt; p.z += p.vz * dt;
    }
    for (const g of this.goalies) { g.grab = Math.max(0, g.grab - dt); g.passT = Math.max(0, g.passT - dt); this.goalie(g, dt); }
    const P = this.players; for (let x = 0; x < 8; x++) for (let y = x + 1; y < 8; y++) { const a = P[x], c = P[y], dx = c.x - a.x, dz = c.z - a.z, d = hyp(dx, dz) || 0.01, m = 0.78; if (d < m && a.state !== 'down' && c.state !== 'down') { const k = (m - d) / d, wa = c.goalie ? 1 : a.goalie ? 0 : 0.5; a.x -= dx * k * wa; a.z -= dz * k * wa; c.x += dx * k * (1 - wa); c.z += dz * k * (1 - wa); } }
    for (const p of this.skaters) { this.walls(p, 0.42, 0.1); this.offNet(p, 0.36); } this.stepPuck(dt); this.clear();
    if (this.phase === 'live' && this.clock <= 0 && !(b.shot && b.shot.age < 1.2)) { this.emit('buzzer', { q: this.q }); if (this.q >= 3 && this.score[0] !== this.score[1]) return this.end(); this.phase = 'break'; this.phaseT = 3; b.shot = b.pass = null; }
  }
  end() { this.phase = 'over'; this.phaseT = 1e9; this.emit('over'); }
  clear() { for (const i of this.inputs) i.shoot = i.slap = i.pass = i.cross = false; }
}
