// Hockey over the internet: the host's game in small messages, and a guest copy that follows it smoothly. Same idea as basketball's sync.js.
const r3 = (v) => Math.round((v || 0) * 1000) / 1000, num = (v, lo = -1e4, hi = 1e4) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
const STATES = ['skate', 'wind', 'follow', 'poke', 'check', 'down', 'save'], PH = ['face', 'live', 'goal', 'stop', 'break', 'over'], ST = ['g', 'a', 'sog', 'hit', 'stl', 'sv'], REF = ['p', 'on', 'to', 'a'];
const EV = new Set(['shot', 'goal', 'save', 'post', 'hit', 'steal', 'block', 'board', 'pass', 'catch', 'deke', 'drop', 'whistle', 'tick', 'buzzer', 'period', 'over']), idx = (s, p) => (p ? s.players.indexOf(p) : -1);
export function packEvent(s, e) { const o = { ...e }; for (const k of REF) if (o[k]) o[k] = idx(s, o[k]); if (e.p) o.streak = e.p.streak; if (e.type === 'goal') o.g = e.p.stats.g; if (o.v) o.v = r3(o.v); return o; }
export function snapshot(s, events) {
  const b = s.puck, m = { k: 's', c: [s.clock === Infinity ? -1 : r3(s.clock), s.q, PH.indexOf(s.phase), r3(s.phaseT > 1e6 ? 0 : s.phaseT), s.score[0], s.score[1], s.poss, idx(s, s.users[0]), idx(s, s.users[1]), s.shots[0], s.shots[1]], p: s.players.map((p) => [p.x, p.z, p.vx, p.vz, p.heading, STATES.indexOf(p.state), p.t, p.side, p.stamina, p.passT, p.released ? 1 : 0, p.streak, p.deke, p.slap ? 1 : 0].map(r3)), b: [idx(s, b.holder), b.pass ? idx(s, b.pass.to) : -1, b.shot ? idx(s, b.shot.p) : -1, ...[b.x, b.y, b.z, b.vx, b.vy, b.vz].map(r3)] };
  if (events.length) m.e = events; if (s.phase === 'over') m.st = s.players.map((p) => ST.map((k) => p.stats[k])); return m;
}
export function receive(s, m) {
  if (!Array.isArray(m.p) || m.p.length !== 8 || !Array.isArray(m.b) || !Array.isArray(m.c)) return; const c = m.c.map((v) => num(v)), P = s.players, at = (i) => P[i] || null, sk = (i, d) => (at(i) && !at(i).goalie ? at(i) : P[d]);
  s.clock = c[0] < 0 ? Infinity : c[0]; s.q = c[1]; s.phase = PH[c[2]] || 'live'; s.phaseT = c[3]; s.score = [c[4], c[5]]; s.poss = c[6] ? 1 : 0; s.users = [sk(c[7], 0), sk(c[8], 3)]; s.shots = [c[9], c[10]];
  m.p.forEach((a, i) => { const p = P[i], v = Array.from({ length: 14 }, (_, j) => num(a?.[j])), st = STATES[v[5]] || 'skate'; if (st !== p.state || Math.abs(p.t - v[6]) > 0.09) p.t = v[6]; p.state = st; p.side = v[7] > 0 ? 1 : -1; p.stamina = num(v[8], 0, 1); p.passT = v[9]; p.released = !!v[10]; p.streak = v[11]; p.deke = v[12]; p.slap = !!v[13]; p.net = { x: v[0], z: v[1], vx: v[2], vz: v[3], h: v[4], age: 0 }; });
  const b = s.puck, w = m.b.map((v) => num(v)), was = b.holder; b.holder = at(w[0]); b.pass = at(w[1]) ? { to: at(w[1]) } : null; b.shot = at(w[2]) ? { p: at(w[2]) } : null; b.away = { x: w[3], y: w[4], z: w[5], vx: w[6], vy: w[7], vz: w[8], age: 0 }; if (was && !b.holder) { b.vx = w[6]; b.vy = w[7]; b.vz = w[8]; }
  if (Array.isArray(m.st)) P.forEach((p, i) => ST.forEach((k, j) => (p.stats[k] = num(m.st[i]?.[j], 0, 99999))));
  if (Array.isArray(m.e)) for (const e of m.e.slice(0, 40)) { if (!e || !EV.has(e.type)) continue; const o = { ...e }; for (const k of REF) if (k in o) o[k] = at(o[k]); if (['shot', 'goal', 'save', 'hit', 'steal', 'block', 'deke'].includes(o.type) && !o.p) continue; if (o.type === 'hit' && !o.on) continue; if (o.p && 'streak' in o) o.p.streak = num(o.streak); if (o.type === 'goal') { o.pts = num(o.pts, 1, 100); o.team = o.team ? 1 : 0; o.p.stats.g = num(o.g, 0, 999); } s.events.push(o); }
}
export function follow(s, dt) {
  const b = s.puck, me = s.users[1], i = s.inputs[1]; s.time += dt;
  for (const p of s.players) {
    const n = p.net; if (!n) continue; n.age = Math.min(n.age + dt, 0.25); if (p.state === 'down') p.t = Math.max(0, p.t - dt); else if (p.state !== 'skate') p.t += dt; const tx = n.x + n.vx * n.age, tz = n.z + n.vz * n.age, far = Math.hypot(tx - p.x, tz - p.z); let k = 1 - Math.exp(-dt * 18);
    if (p === me && (p.state === 'skate' || p.state === 'wind') && s.phase === 'live' && b.pass?.to !== p) { const st = p.stamina; s.skate(p, i.mx, i.mz, i.sprint, dt); p.stamina = st; p.x += p.vx * dt; p.z += p.vz * dt; s.walls(p, 0.42, 0.1); k = 1 - Math.exp(-dt * (far > 1.2 ? 12 : 4)); }
    else { p.vx = n.vx; p.vz = n.vz; const a = Math.atan2(Math.sin(n.h - p.heading), Math.cos(n.h - p.heading)); p.heading += a * k; } if (far > 3.5) k = 1; p.x += (tx - p.x) * k; p.z += (tz - p.z) * k;
  }
  const n = b.away; if (!n) return; if (b.holder) return s.stepPuck(dt); n.age += dt; if (n.age < 0.25) { n.vy -= 9.8 * dt; n.x += n.vx * dt; n.z += n.vz * dt; n.y = Math.max(0.03, n.y + n.vy * dt); }
  const k = Math.hypot(n.x - b.x, n.y - b.y, n.z - b.z) > 3 ? 1 : 1 - Math.exp(-dt * 16); b.vx = n.vx; b.vy = n.vy; b.vz = n.vz; b.x += n.vx * dt; b.z += n.vz * dt; b.x += (n.x - b.x) * k; b.y += (n.y - b.y) * k; b.z += (n.z - b.z) * k;
}
export function applyInput(s, m) { const i = s.inputs[1]; if (!Array.isArray(m.i)) return; i.mx = num(m.i[0], -1, 1); i.mz = num(m.i[1], -1, 1); i.sprint = !!m.i[2]; const was = i.shootHeld; i.shootHeld = !!m.i[3]; if (was && !i.shootHeld) i.relT = num(m.t, 0, 1); if (Array.isArray(m.e)) for (const e of ['shoot', 'slap', 'pass', 'cross']) if (m.e.includes(e)) i[e] = true; }
