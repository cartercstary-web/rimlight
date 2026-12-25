// Remembers the last few seconds of play and keeps the best moments. It only reads the game, so it can never change a score.
const BEFORE = 2.8, AFTER = 0.7, KEEP = 5, MEMORY = 5;
const mix = (a, b, f) => a + (b - a) * f;
export class Recorder {
  constructor() { this.frames = []; this.clips = []; this.last = null; this.wait = []; this.time = 0; this.gap = 1; }
  /** Store one picture of the game. Returns a clip when a marked play has just finished recording. */
  record(sim, dt) {
    this.time += dt; this.gap += dt; if (this.gap < 1 / 75) return null; this.gap = 0;
    const b = sim.ball, i = (p) => (p ? sim.players.indexOf(p) : -1);
    this.frames.push({ at: this.time, phase: sim.phase, holder: i(b.holder), to: b.pass ? i(b.pass.to) : -1, shot: b.state === 'shot', ball: [b.x, b.y, b.z, b.vx, b.vz], p: sim.players.map((p) => [p.x, p.y, p.z, p.vx, p.vz, p.heading, p.t, p.passT || 0, p.side, p.state, p.team ?? (sim.players.indexOf(p) < 3 ? 0 : 1), p.deke || 0]) });
    while (this.frames[0].at < this.time - MEMORY) this.frames.shift();
    return this.wait.length && this.time >= this.wait[0].mark + AFTER ? this.cut() : null;
  }
  /** Note a play worth keeping. `rating` decides which ones make the highlights. */
  mark(info) { this.wait.push({ ...info, mark: this.time }); }
  cut() {
    const m = this.wait.shift(), f = this.frames; let end = f.length - 1; while (end > 0 && f[end].at > m.mark + AFTER) end--;
    let from = end; while (from > 0 && f[from - 1].at >= m.mark - BEFORE && !jumped(f[from - 1], f[from])) from--; // never run across a restart
    const frames = f.slice(from, end + 1); if (frames.length < 10 || frames[0].at >= m.mark) return null;
    const t0 = frames[0].at, clip = { ...m, t0, mark: m.mark - t0, length: frames[frames.length - 1].at - t0, frames };
    this.last = clip; this.clips.push(clip); if (this.clips.length > KEEP) this.clips.splice(this.clips.reduce((w, c, i, a) => (c.rating < a[w].rating ? i : w), 0), 1);
    return clip;
  }
  flush() { while (this.wait.length) this.cut(); }
}
const jumped = (a, b) => b.p.some((p, i) => Math.hypot(p[0] - a.p[i][0], p[2] - a.p[i][2]) > 0.9);
/** The players and ball at one moment of a clip, smoothed between stored pictures. */
export function sample(clip, time) {
  const F = clip.frames, at = clip.t0 + Math.max(0, Math.min(clip.length, time)); let lo = 0, hi = F.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m].at <= at) lo = m; else hi = m; }
  const a = F[lo], b = F[hi], f = b.at > a.at ? Math.max(0, Math.min(1, (at - a.at) / (b.at - a.at))) : 0, k = (u, v, n) => mix(u[n], v[n], f);
  const players = a.p.map((u, i) => { const v = b.p[i], turn = Math.atan2(Math.sin(v[5] - u[5]), Math.cos(v[5] - u[5])); return { x: k(u, v, 0), y: k(u, v, 1), z: k(u, v, 2), vx: k(u, v, 3), vz: k(u, v, 4), heading: u[5] + turn * f, t: u[9] === v[9] && v[6] >= u[6] ? k(u, v, 6) : u[6], passT: k(u, v, 7), side: u[8], state: u[9], team: u[10] ?? (i < 3 ? 0 : 1), deke: u[11] || 0 }; });
  return { players, phase: a.phase, holder: players[a.holder] || null, to: players[a.to] || null, shot: a.shot, ball: { x: k(a.ball, b.ball, 0), y: k(a.ball, b.ball, 1), z: k(a.ball, b.ball, 2), vx: k(a.ball, b.ball, 3), vz: k(a.ball, b.ball, 4) } };
}
/** Full speed for the build-up, slow motion around the big moment. */
export const speed = (clip, time) => (time > clip.mark - 0.9 ? 0.5 : 1);
