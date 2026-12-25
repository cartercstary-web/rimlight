// Turns the host's game into small messages, and lets the guest's copy follow them smoothly.
// Pure logic (no network, no rendering), so it is testable in Node.
const r3 = (v) => Math.round((v || 0) * 1000) / 1000, num = (v, lo = -1e4, hi = 1e4) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
const STATES = ['move', 'shoot', 'layup', 'dunk', 'jump', 'reach', 'stun'], PH = ['tip', 'live', 'dead', 'break', 'over'], BS = ['held', 'shot', 'pass', 'loose'];
const EV = new Set(['gather', 'shot', 'block', 'score', 'whistle', 'pass', 'cross', 'ankles', 'steal', 'rebound', 'bounce', 'catch', 'rim', 'board', 'tick', 'quarter', 'buzzer', 'over']);
const ST = ['pts', 'reb', 'ast', 'stl', 'blk', 'fgm', 'fga', 'tpm', 'tpa'];
const idx = (s, p) => (p ? s.players.indexOf(p) : -1);

export function packEvent(s, e) {
  const o = { ...e }; for (const k of ['p', 'on', 'to']) if (o[k]) o[k] = idx(s, o[k]);
  if (e.p) o.streak = e.p.streak; if (o.contest) o.contest = r3(o.contest); return o;
}
export function snapshot(s, events) {
  const b = s.ball, m = { k: 's', c: [r3(s.clock), r3(s.shotClock), s.q, PH.indexOf(s.phase), r3(s.phaseT), s.score[0], s.score[1], s.poss, idx(s, s.users[0]), idx(s, s.users[1])],
    p: s.players.map((p) => [p.x, p.z, p.y, p.vx, p.vz, p.heading, STATES.indexOf(p.state), p.t, p.side, p.stamina, p.passT, p.released ? 1 : 0, p.streak].map(r3)),
    b: [BS.indexOf(b.state), idx(s, b.holder), b.pass ? idx(s, b.pass.to) : -1, b.shot ? idx(s, b.shot.p) : -1, ...[b.x, b.y, b.z, b.vx, b.vy, b.vz].map(r3)] };
  if (events.length) m.e = events;
  if (s.phase === 'over') m.st = s.players.map((p) => ST.map((k) => p.stats[k]));
  return m;
}
/** Guest side: store the newest message and update everything that should change at once. */
export function receive(s, m) {
  if (!Array.isArray(m.p) || m.p.length !== 6 || !Array.isArray(m.b) || !Array.isArray(m.c)) return;
  const c = m.c.map((v) => num(v)), P = s.players, at = (i) => P[i] || null;
  s.clock = c[0]; s.shotClock = c[1]; s.q = c[2]; s.phase = PH[c[3]] || 'live'; s.phaseT = c[4]; s.score = [c[5], c[6]]; s.poss = c[7] ? 1 : 0; s.users = [at(c[8]) || P[0], at(c[9]) || P[3]];
  m.p.forEach((a, i) => {
    const p = P[i], v = Array.from({ length: 13 }, (_, j) => num(a[j])), st = STATES[v[6]] || 'move';
    if (st !== p.state || Math.abs(p.t - v[7]) > 0.09) p.t = v[7];
    p.state = st; p.side = v[8] > 0 ? 1 : -1; p.stamina = num(v[9], 0, 1); p.passT = v[10]; p.released = !!v[11]; p.streak = v[12];
    p.net = { x: v[0], z: v[1], y: v[2], vx: v[3], vz: v[4], h: v[5], age: 0 };
  });
  const b = s.ball, w = m.b.map((v) => num(v)), was = b.holder; b.state = BS[w[0]] || 'loose'; b.holder = at(w[1]); b.pass = at(w[2]) ? { to: at(w[2]) } : null; b.shot = at(w[3]) ? { p: at(w[3]) } : null;
  if (b.holder && b.holder !== was) b.holder.phase = 0;
  b.net = { x: w[4], y: w[5], z: w[6], vx: w[7], vy: w[8], vz: w[9], age: 0 }; if (was && !b.holder) { b.vx = w[7]; b.vy = w[8]; b.vz = w[9]; }
  if (Array.isArray(m.st)) P.forEach((p, i) => ST.forEach((k, j) => (p.stats[k] = num(m.st[i]?.[j], 0, 99999))));
  if (Array.isArray(m.e)) for (const e of m.e.slice(0, 40)) {
    if (!e || !EV.has(e.type)) continue; const o = { ...e }; for (const k of ['p', 'on', 'to']) if (k in o) { o[k] = at(o[k]); }
    if (['shot', 'score', 'block', 'steal', 'cross', 'ankles'].includes(o.type) && !o.p) continue;
    if (o.p && 'streak' in o) o.p.streak = num(o.streak); s.events.push(o);
  }
}
/** Guest side: advance the picture between messages. Your own player reacts at once and is eased towards the host's position. */
export function follow(s, dt) {
  const b = s.ball, me = s.users[1], i = s.inputs[1];
  for (const p of s.players) {
    const n = p.net; if (!n) continue; n.age = Math.min(n.age + dt, 0.25);
    if (p.state === 'stun') p.t = Math.max(0, p.t - dt); else if (p.state !== 'move') p.t += dt;
    p.sideV += (p.side - p.sideV) * Math.min(1, dt * 14);
    const tx = n.x + n.vx * n.age, tz = n.z + n.vz * n.age, far = Math.hypot(tx - p.x, tz - p.z);
    let k = 1 - Math.exp(-dt * 18);
    if (p === me && p.state === 'move' && s.phase === 'live' && !(b.pass && b.pass.to === p)) {
      const st = p.stamina; s.move(p, i.mx, i.mz, i.sprint, dt); p.stamina = st; p.x += p.vx * dt; p.z += p.vz * dt; k = 1 - Math.exp(-dt * (far > 1.2 ? 12 : 4));
    } else { p.vx = n.vx; p.vz = n.vz; const a = Math.atan2(Math.sin(n.h - p.heading), Math.cos(n.h - p.heading)); p.heading += a * k; }
    if (far > 3.5) k = 1; p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; p.y += (n.y - p.y) * (1 - Math.exp(-dt * 26));
  }
  const n = b.net; if (!n) return;
  if (b.holder) { s.holdBall(b.holder, dt); return; }
  n.age += dt; if (n.age < 0.25) { n.vy -= 9.8 * dt; n.x += n.vx * dt; n.z += n.vz * dt; n.y = Math.max(0.13, n.y + n.vy * dt); }
  const k = Math.hypot(n.x - b.x, n.y - b.y, n.z - b.z) > 3 ? 1 : 1 - Math.exp(-dt * 16);
  b.vx = n.vx; b.vy = n.vy; b.vz = n.vz; b.x += n.vx * dt; b.y = Math.max(0.13, b.y + n.vy * dt); b.z += n.vz * dt; b.x += (n.x - b.x) * k; b.y += (n.y - b.y) * k; b.z += (n.z - b.z) * k;
}
export function applyInput(s, m) { // host side: the guest's controls
  const i = s.inputs[1]; if (!Array.isArray(m.i)) return;
  i.mx = num(m.i[0], -1, 1); i.mz = num(m.i[1], -1, 1); i.sprint = !!m.i[2]; const was = i.shootHeld; i.shootHeld = !!m.i[3];
  if (was && !i.shootHeld) i.relT = num(m.t, 0, 1);
  if (Array.isArray(m.e)) for (const e of ['shoot', 'pass', 'cross', 'swap']) if (m.e.includes(e)) i[e] = true;
}
