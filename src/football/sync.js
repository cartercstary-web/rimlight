// Football over the internet: the host's game in small messages, and a guest copy that follows it smoothly. Same idea as hockey's sync.js.
const r3 = (v) => Math.round((v || 0) * 1000) / 1000, num = (v, lo = -1e4, hi = 1e4) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
const STATES = ['move', 'wind', 'throw', 'kick', 'dive', 'down'], PH = ['set', 'live', 'kick', 'break', 'over'], ST = ['td', 'yds', 'rec', 'cmp', 'tkl', 'int', 'sack', 'fg'], REF = ['p', 'by', 'to', 'from'];
const EV = new Set(['snap', 'throw', 'catch', 'int', 'miss', 'swat', 'tackle', 'broke', 'juke', 'power', 'leap', 'pitch', 'td', 'safety', 'kick', 'fg', 'nofg', 'first', 'gain', 'turnover', 'out', 'play', 'tick', 'buzzer', 'over']), FREE = ['tick', 'buzzer', 'over'], idx = (s, p) => (p ? s.players.indexOf(p) : -1);
export function packEvent(s, e) { const o = { ...e }; for (const k of REF) if (o[k]) o[k] = idx(s, o[k]); if (e.p) o.streak = e.p.streak; return o; }
export function snapshot(s, events) {
  const b = s.puck, f = b.fly, m = { k: 's', c: [s.clock === Infinity ? -1 : r3(s.clock), s.q, PH.indexOf(s.phase), s.poss, s.score[0], s.score[1], s.down, r3(s.los), r3(s.fd), idx(s, s.users[0]), idx(s, s.users[1]), s.play, s.ready ? 1 : 0, s.ret ? 1 : 0, s.kicking ? 1 : 0], p: s.players.map((p) => [p.x, p.z, p.vx, p.vz, p.heading, STATES.indexOf(p.state), p.t, p.stamina, p.streak, p.deke, p.slap ? 1 : 0, p.grip > 0 ? 1 : 0, p.power, p.y].map(r3)), b: [idx(s, b.holder), b.pass ? idx(s, b.pass.to) : -1, b.shot ? idx(s, b.shot.p) : -1, ...[b.x, b.y, b.z, b.vx, b.vy, b.vz].map(r3)] };
  if (f && !f.kick) m.f = [r3(f.tx), r3(f.tz)]; if (events.length) m.e = events; if (s.phase === 'over') m.st = s.players.map((p) => ST.map((k) => p.stats[k])); return m;
}
export function receive(s, m) {
  if (!Array.isArray(m.p) || m.p.length !== 8 || !Array.isArray(m.b) || !Array.isArray(m.c)) return; const c = m.c.map((v) => num(v)), P = s.players, at = (i) => P[i] || null, own = (i, t) => (at(i)?.team === t ? at(i) : P[t * 3]);
  s.clock = c[0] < 0 ? Infinity : c[0]; s.q = c[1]; s.phase = PH[c[2]] || 'live'; s.poss = c[3] ? 1 : 0; s.score = [c[4], c[5]]; s.down = num(c[6], 1, 4); s.los = num(c[7], -20, 20); s.fd = num(c[8], -20, 20); s.users = [own(c[9], 0), own(c[10], 1)]; s.play = num(c[11], 0, 4) | 0; s.ready = !!c[12]; s.ret = !!c[13]; s.kicking = !!c[14];
  m.p.forEach((a, i) => { const p = P[i], v = Array.from({ length: 14 }, (_, j) => num(a?.[j])), st = STATES[v[5]] || 'move'; if (st !== p.state || Math.abs(p.t - v[6]) > 0.09) p.t = v[6]; p.state = st; p.stamina = num(v[7], 0, 1); p.streak = v[8]; p.deke = v[9]; p.slap = !!v[10]; p.grip = v[11]; p.power = v[12]; p.y = num(v[13], 0, 2); p.net = { x: v[0], z: v[1], vx: v[2], vz: v[3], h: v[4], age: 0 }; });
  const b = s.puck, w = Array.from({ length: 9 }, (_, i) => num(m.b[i])); b.holder = at(w[0]); b.pass = at(w[1]) ? { to: at(w[1]) } : null; b.shot = at(w[2]) ? { p: at(w[2]) } : null; b.state = b.shot ? 'shot' : 'held'; b.away = { x: w[3], y: w[4], z: w[5], vx: w[6], vy: w[7], vz: w[8], age: 0 }; s.land = Array.isArray(m.f) ? { x: num(m.f[0]), z: num(m.f[1]) } : null;
  if (Array.isArray(m.st)) P.forEach((p, i) => ST.forEach((k, j) => (p.stats[k] = num(m.st[i]?.[j], -9999, 99999))));
  if (Array.isArray(m.e)) for (const e of m.e.slice(0, 40)) { if (!e || !EV.has(e.type)) continue; const o = { ...e }; for (const k of REF) if (k in o) o[k] = at(o[k]); if (!FREE.includes(o.type) && !o.p) continue; if (o.p && 'streak' in o) o.p.streak = num(o.streak); if ('team' in o) o.team = o.team ? 1 : 0; for (const k of ['pts', 'gain', 'n', 'q']) if (k in o) o[k] = num(o[k], -99, 999); s.events.push(o); }
}
export function follow(s, dt) {
  const b = s.puck, me = s.users[1], i = s.inputs[1]; s.time += dt;
  for (const p of s.players) {
    const n = p.net; if (!n) continue; n.age = Math.min(n.age + dt, 0.2); if (p.state !== 'move') p.t += dt; p.deke = Math.max(0, p.deke - dt); const tx = n.x + n.vx * n.age, tz = n.z + n.vz * n.age, far = Math.hypot(tx - p.x, tz - p.z); let k = 1 - Math.exp(-dt * 18);
    if (p === me && s.phase === 'live' && ['move', 'wind'].includes(p.state) && b.pass?.to !== p && Math.hypot(i.mx, i.mz) > 0.15) { const st = p.stamina; s.stick(p, i, dt); p.stamina = st; p.x += p.vx * dt; p.z += p.vz * dt; k = 1 - Math.exp(-dt * (far > 1.2 ? 12 : 4)); } else { p.vx = n.vx; p.vz = n.vz; p.heading += Math.atan2(Math.sin(n.h - p.heading), Math.cos(n.h - p.heading)) * k; }
    if (far > 3.5) k = 1; p.x += (tx - p.x) * k; p.z += (tz - p.z) * k;
  }
  const n = b.away; if (!n) return; if (b.holder) { [b.x, b.y, b.z] = s.hand(b.holder); b.vx = b.holder.vx; b.vz = b.holder.vz; return; } n.age += dt; if (n.age < 0.2) { n.vy -= 9.8 * dt; n.x += n.vx * dt; n.z += n.vz * dt; n.y = Math.max(0.12, n.y + n.vy * dt); }
  const k = Math.hypot(n.x - b.x, n.y - b.y, n.z - b.z) > 3 ? 1 : 1 - Math.exp(-dt * 20); b.vx = n.vx; b.vy = n.vy; b.vz = n.vz; b.x += n.vx * dt; b.z += n.vz * dt; b.x += (n.x - b.x) * k; b.y += (n.y - b.y) * k; b.z += (n.z - b.z) * k;
}
export { applyInput } from '../hockey/sync.js';
