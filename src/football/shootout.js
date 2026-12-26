// The field goal contest: ten kicks from farther and farther out, with wind. Every fifth ball is gold and counts double.
import { Football, EX, IDEAL, METER } from './sim.js';
export const KICKS = 10, PERFECT = 12;
export const worth = (n) => (n % 5 === 4 ? 2 : 1);
/** Coins for a finished round, with a bonus for beating your best. */
export const prize = (score, best) => ({ points: score * 10, best: score > best ? 50 : 0, total: score * 10 + (score > best ? 50 : 0) });
export class KickContest extends Football {
  constructor({ id, stat, best = 0, rng }) {
    super({ home: [id, ...['rook', 'juno', 'mika'].filter((x) => x !== id).slice(0, 2)], away: ['cole', 'dez', 'sunny'], boosts: [stat], ...(rng ? { rng } : {}) });
    this.shootout = true; this.n = this.made = 0; this.score = [0, best]; this.poss = 0; this.clock = Infinity; this.place(); this.phase = 'face'; this.phaseT = 3;
  }
  get left() { return KICKS - this.n; }
  place() { const p = this.players[0], x = EX - 10 - this.n * 1.15; this.players.forEach((q, i) => { if (i) { q.x = -19; q.z = i * 2 - 8; } }); this.aim = 0; this.wind = this.n ? Math.round((this.rng() - 0.5) * (1.6 + this.n * 0.3) * 10) / 10 : 0; this.los = x; Object.assign(p, { x: x - 0.9, z: 0, vx: 0, vz: 0, heading: Math.PI / 2, state: 'move', t: 0, slap: false }); Object.assign(this.puck, { holder: p, fly: null, shot: null, pass: null, state: 'held' }); this.users[0] = p; this.phase = 'aim'; this.idle = 0; }
  hand(p) { return p.state === 'kick' ? super.hand(p) : [this.los, 0.17, 0]; }
  kicked(f) { const v = worth(this.n), p = f.p; if (f.ok) { this.score[0] += v; this.made++; p.streak++; p.stats.fg++; } else p.streak = 0; this.emit(f.ok ? 'fg' : 'nofg', { p, team: 0, pts: f.ok ? v : 0 }); this.n++; this.phase = 'break'; this.phaseT = 1.1; }
  step(dt) {
    this.time += dt; const p = this.players[0], i = this.input; if (p.state !== 'move') p.t += dt; p.stamina = 1; if (p.state === 'kick' && p.t > 0.6) p.state = 'move';
    if (this.phase === 'face') { if ((this.phaseT -= dt) <= 0) this.phase = 'aim'; }
    else if (this.phase === 'aim') { this.aim = Math.max(-3.2, Math.min(3.2, this.aim + (Math.abs(i.mz) > Math.abs(i.mx) ? i.mz : i.mx) * dt * 2)); if (p.state === 'wind') { if (!i.shootHeld || p.t >= METER) { const at = i.relT || p.t; i.relT = 0; this.boot(p, at, this.aim); } } else if (i.shoot || i.slap) { p.state = 'wind'; p.t = 0; i.relT = 0; } else if ((this.idle += dt) > 25) this.boot(p, IDEAL + 0.3, this.aim); }
    else if (this.phase === 'break' && (this.phaseT -= dt) <= 0) { if (this.left > 0) this.place(); else { this.phase = 'over'; this.emit('buzzer', { q: 1 }); this.emit('over'); } }
    this.stepBall(dt); this.clear();
  }
}
