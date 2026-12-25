// The shootout: just you and the goalie. Ten pucks, one minute. Every fifth puck is gold and counts double.
import { Hockey } from './sim.js';
export const PUCKS = 10, TIME = 60, PERFECT = 12;
export const worth = (n) => (n % 5 === 4 ? 2 : 1);
/** Coins for a finished round, with a bonus for beating your best. */
export const prize = (score, best) => ({ points: score * 10, best: score > best ? 50 : 0, total: score * 10 + (score > best ? 50 : 0) });
export class IceShootout extends Hockey {
  constructor({ id, stat, best = 0, rng }) {
    super({ home: [id, ...['rook', 'juno', 'mika'].filter((x) => x !== id).slice(0, 2)], away: ['cole', 'dez', 'sunny'], boosts: [stat], period: TIME, ...(rng ? { rng } : {}) });
    this.shootout = true; this.n = 0; this.made = 0; this.next = 0; this.score = [0, best]; this.place(); this.phase = 'face'; this.phaseT = 3;
  }
  get left() { return PUCKS - this.n; }
  place() { // everyone but you and the goalie waits far away, out of sight
    this.faceoff(0); this.skaters.forEach((q, i) => { if (i) { q.x = -15; q.z = i * 2 - 6; q.state = 'down'; q.t = 1e9; } }); this.goalies[0].z = 6; this.goalies[0].x = -15; const p = this.user; p.x = 2.5; p.z = 0; p.heading = Math.PI / 2; [this.puck.x, this.puck.z] = this.blade(p); this.puck.holder = this.puck.last = p; this.phase = 'live'; this.tried = false; this.wait = 0;
  }
  release(p, at) { if (this.puck.holder === p) { this.n++; this.tried = true; } super.release(p, at); }
  goal() { const v = worth(this.n - 1), p = this.user, b = this.puck; this.score[0] += v; this.made++; this.goals[0]++; p.streak++; p.stats.g++; b.shot = null; b.vx *= 0.15; b.vz *= 0.2; b.vy = Math.min(0, b.vy); b.net = 1; b.x = Math.max(b.x, 13.9); this.phase = 'goal'; this.wait = 0.75; this.emit('goal', { p, a: null, team: 0, pts: v }); }
  step(dt) {
    this.time += dt; const p = this.user, b = this.puck, i = this.input, g = this.goalies[1]; i.pass = false;
    if (this.phase === 'face') { this.phaseT -= dt; this.stepPuck(dt); this.goalie(g, dt); if (this.phaseT <= 0) { this.phase = 'live'; this.emit('drop', { team: 0 }); } return this.clear(); }
    if (this.phase === 'over') { p.vx *= 0.98; p.vz *= 0.98; p.x += p.vx * dt; p.z += p.vz * dt; this.walls(p, 0.42, 0.1); return this.clear(); }
    const was = this.clock; this.clock = Math.max(0, this.clock - dt); if (Math.ceil(was) !== Math.ceil(this.clock) && this.clock < 5 && this.clock > 0) this.emit('tick');
    p.cool = Math.max(0, p.cool - dt); p.deke = Math.max(0, p.deke - dt); p.grab = Math.max(0, p.grab - dt); p.stamina = 1; if (p.state !== 'skate') p.t += dt; if (p.state === 'follow' && p.t > 0.4) p.state = 'skate'; if (p.state === 'wind' && p.t >= 0.95) this.release(p, 0.95);
    if (b.holder === p) this.control(p, dt); else this.skate(p, i.mx, i.mz, i.sprint, dt); p.x += p.vx * dt; p.z += p.vz * dt; this.walls(p, 0.42, 0.1); this.offNet(p, 0.36); { const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz) || 0.01; if (d < 0.8) { p.x = g.x + dx / d * 0.8; p.z = g.z + dz / d * 0.8; } } this.goalie(g, dt); this.stepPuck(dt); this.clear();
    if (this.tried && b.holder === p) { b.holder = null; p.grab = 1; } // one try per puck, so no rebounds
    if (this.tried && !this.wait && (!b.shot || b.shot.age > 1.6)) this.wait = 0.6;
    if (this.wait) { this.wait = Math.max(0, this.wait - dt); if (!this.wait) { if (this.left && this.clock > 0) this.place(); else this.done(); } }
    else if (this.clock <= 0 && !this.tried && p.state !== 'wind') this.done();
  }
  done() { this.phase = 'over'; this.puck.holder = null; this.emit('buzzer', { q: 1 }); this.emit('over'); }
}
