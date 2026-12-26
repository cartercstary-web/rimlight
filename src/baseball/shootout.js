// The home run derby: just you, a pitcher and ten balls. Every fifth ball is gold and counts double.
import { Baseball, HZ, IDEAL, ROLE } from './sim.js';
export const BALLS = 10, PERFECT = 12;
export const worth = (n) => (n % 5 === 4 ? 2 : 1);
/** Coins for a finished round, with a bonus for beating your best. */
export const prize = (score, best) => ({ points: score * 10, best: score > best ? 50 : 0, total: score * 10 + (score > best ? 50 : 0) });
export class Derby extends Baseball {
  constructor({ id, stat, best = 0, rng }) {
    super({ home: [id, ...['rook', 'juno', 'mika'].filter((x) => x !== id).slice(0, 2)], away: ['cole', 'dez', 'sunny'], boosts: [stat], difficulty: 'rookie', ...(rng ? { rng } : {}) });
    this.shootout = true; this.n = this.made = 0; this.score = [0, best]; this.poss = 0; this.startHalf(3); this.gone = 0;
  }
  get left() { return BALLS - this.n; }
  startHalf(wait) { super.startHalf(wait); if (!this.shootout) return; this.order[0] = 0; this.batter.deke = ROLE.wait; this.nextBatter(true); this.settle(); this.players.forEach((p, i) => { if (![0, 3, 7].includes(i)) { p.x = p.tx = (i < 3 ? -13 : 13); p.z = p.tz = HZ + 1; } }); }
  throwPitch() { super.throwPitch(IDEAL); const q = this.pt; q.x *= 0.45; q.y *= 0.45; q.T = Math.max(0.72, 1.02 - this.n * 0.03); q.bend *= 0.6; }
  strike() { this.pt = null; this.tried(false); }
  walk() { this.tried(false); }
  through() { const c = this.catcher, b = this.puck; b.holder = c; b.fly = b.pass = b.shot = null; b.state = 'held'; this.pt = null; if (!this.swung) this.batter.state = 'move'; this.emit('catch', { p: c }); this.tried(false); }
  assign() { this.cover = {}; this.lead = this.pitcher; }
  contact() { const s = this.swung; if (s.grade === 'perfect') { s.power = true; s.ay = Math.min(s.ay, -0.5); } super.contact(); this.runners = []; const p = this.players[0]; this.batter = p; p.deke = ROLE.bat; this.phase = 'watch'; }
  window(p) { return super.window(p) * 1.1; }
  homeRun(p) { const v = worth(this.n); this.score[0] += v; this.made++; p.streak++; p.stats.hr++; this.emit('homer', { p, n: 1, pts: v }); this.hr = true; }
  tried(hit) { if (!hit) { this.players[0].streak = 0; this.emit('strike', { p: this.pitcher, why: 'derby', n: 0 }); } this.n++; this.play = null; this.phase = 'break'; this.phaseT = 0.7; this.after = ''; this.strikes = this.balls = 0; }
  finishPlay() {}
  stepBall(dt) { super.stepBall(dt); const b = this.puck; if (this.phase === 'watch') { this.gone += dt; if (this.gone > 1 && (this.hr ? this.gone > 2.1 || b.y < 0.5 : b.hop)) { this.gone = 0; b.shot = null; b.vx = b.vz = 0; b.dead = true; b.gone = b.hop = false; this.land = null; this.tried(!!this.hr); if (!this.hr) this.emit('short'); this.hr = false; } } else this.gone = 0; }
  act(dt) { if (this.phase === 'break' && this.phaseT - dt <= 0 && this.left <= 0) { this.phase = 'over'; this.emit('buzzer', { q: 1 }); this.emit('over'); return; } this.input.pass = this.input.cross = false; super.act(dt); }
}
