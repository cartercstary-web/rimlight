// The 3-point contest: five racks of five balls, one minute. The last ball on every rack is gold and counts double.
import { Sim, HOOP_X } from './sim.js';
export const BALLS = 25, TIME = 60, PERFECT = 30;
const R = 6.62;
/** Where you stand at each rack, and where the rack itself goes. */
export const RACKS = [-1.2, -0.62, 0, 0.62, 1.2].map((a) => ({ a, x: HOOP_X - R * Math.cos(a), z: R * Math.sin(a), rx: HOOP_X - R * Math.cos(a) - 0.85 * Math.sin(Math.abs(a)), rz: R * Math.sin(a) - Math.sign(a || 1) * 0.85 * Math.cos(a) }));
export const worth = (n) => (n % 5 === 4 ? 2 : 1);
/** Coins for a finished round, with a bonus for beating your best. */
export const prize = (score, best) => ({ points: score * 4, best: score > best ? 50 : 0, total: score * 4 + (score > best ? 50 : 0) });
export class Shootout extends Sim {
  constructor({ id, stat, best = 0, rng }) {
    super({ home: [id, ...['rook', 'juno', 'mika'].filter((x) => x !== id).slice(0, 2)], away: ['cole', 'dez', 'sunny'], boosts: [stat], quarter: TIME, ...(rng ? { rng } : {}) });
    this.shootout = true; this.n = 0; this.made = 0; this.next = 0; this.score = [0, best]; this.phaseT = 3; const p = this.user;
    p.x = RACKS[0].x; p.z = RACKS[0].z; p.heading = Math.atan2(HOOP_X - p.x, -p.z); this.park(); this.hand();
  }
  get rack() { return Math.min(4, Math.floor(this.n / 5)); }
  get left() { return BALLS - this.n; }
  park() { this.players.forEach((q, i) => { if (i) { q.x = -12; q.z = i * 2 - 7; q.vx = q.vz = 0; } }); } // everyone else waits far away, out of sight
  hand() { const b = this.ball, p = this.user; Object.assign(b, { state: 'held', holder: p, shot: null, pass: null, lastShot: null }); p.phase = 0; p.held = 0; }
  basket(p) {
    const v = worth(this.n - 1), b = this.ball; this.score[0] += v; this.made++; p.streak++; p.stats.fgm++; p.stats.tpm++;
    b.state = 'loose'; b.shot = null; b.noGrab = 99; b.vx *= 0.12; b.vz *= 0.12; b.vy = Math.max(b.vy * 0.45, -3.2); this.next = 0.12; this.emit('score', { p, pts: v, three: true, kind: 'swish', team: 0 });
  }
  toLoose() { if (this.ball.state !== 'shot') return; super.toLoose(); this.ball.lastShot = null; this.ball.noGrab = 99; this.next = 0.12; }
  turnover() { this.ball.vx *= -0.3; this.ball.vz *= -0.3; }
  releaseJumper(p, at) { this.n++; super.releaseJumper(p, at); this.ball.lastTouch = 0; }
  step(dt) {
    this.time += dt; const p = this.user, i = this.input, b = this.ball;
    if (this.phase === 'tip') { this.phaseT -= dt; this.holdBall(p, dt); if (this.phaseT <= 0) { this.phase = 'live'; this.emit('whistle', { why: '' }); } this.clearEdges(); return; }
    if (this.phase === 'over') { this.stepState(p, dt); this.stepBall(dt); this.clearEdges(); return; }
    const was = this.clock; this.clock = Math.max(0, this.clock - dt); if (Math.ceil(was) !== Math.ceil(this.clock) && this.clock < 5 && this.clock > 0) this.emit('tick', {});
    const s = RACKS[this.rack]; this.stepState(p, dt); p.stamina = 1;
    if (p.state === 'shoot') { p.vx = p.vz = 0; p.heading = Math.atan2(HOOP_X - p.x, -p.z); }
    else {
      const d = Math.hypot(s.x - p.x, s.z - p.z); this.go(p, s.x, s.z, true, dt, 1.25); p.x += p.vx * dt; p.z += p.vz * dt; if (d < 0.35) { const a = Math.atan2(HOOP_X - p.x, -p.z) - p.heading; p.heading += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 14); }
      this.next = Math.max(0, this.next - dt);
      if (!b.holder && b.state !== 'shot' && !this.next && d < 0.3 && this.left && this.clock > 0) this.hand();
      if (b.holder === p && i.shoot && d < 0.35 && this.clock > 0) this.startShot(p);
    }
    this.stepBall(dt); this.clearEdges();
    if (b.state !== 'shot' && !(p.state === 'shoot' && !p.released) && (this.clock <= 0 || !this.left)) { this.phase = 'over'; b.holder = null; b.state = 'loose'; b.noGrab = 99; this.emit('buzzer', { q: 1 }); this.emit('over', {}); }
  }
}
