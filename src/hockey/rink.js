// The rink: ice, lines, boards, glass and nets, set down in any of the basketball maps.
import * as THREE from 'three';
import { buildCourt } from '../court.js';
import { TEAMS } from '../roster.js';
import { HL, HW, CR, GX, GW, GH, GD } from './sim.js';
export { MAPS } from '../court.js';
const outline = (o = 0) => { const s = new THREE.Shape(), x = HL + o, y = HW + o, r = CR + o; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
function iceTex(team) {
  const c = document.createElement('canvas'), W = (c.width = 2048), H = (c.height = 1024), g = c.getContext('2d'), k = W / (HL * 2), kz = H / (HW * 2), X = (x) => (x + HL) * k, Z = (z) => (z + HW) * kz; let a = 91; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#e9f3fa'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * H, q = 80 + r() * 200, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(176,206,228,.32)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); }
  const red = '#d2374a', blue = '#2b62c4', line = (x, w, col) => { g.fillStyle = col; g.fillRect(X(x) - w * k / 2, 0, w * k, H); }, ring = (x, z, rad, col, w = 5) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(X(x), Z(z), rad * k, rad * kz, 0, 0, 7); g.stroke(); }, dot = (x, z, rad, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(X(x), Z(z), rad * k, rad * kz, 0, 0, 7); g.fill(); };
  for (const s of [-1, 1]) { g.fillStyle = '#9fd0f0'; g.beginPath(); g.ellipse(X(s * GX), Z(0), 1.75 * k, 1.75 * kz, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.fill(); g.strokeStyle = red; g.lineWidth = 5; g.stroke(); line(s * GX, 0.07, red); line(s * 5, 0.28, blue); for (const z of [-4.2, 4.2]) { ring(s * 9.6, z, 2.1, red); dot(s * 9.6, z, 0.27, red); dot(s * 3.6, z, 0.24, red); } }
  dot(0, 0, 2.6, team.main); ring(0, 0, 2.6, blue, 7); line(0, 0.28, red); dot(0, 0, 2.25, team.main); g.fillStyle = team.text; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 118px "Big Shoulders Display"'; g.fillText(team.short, X(0), Z(0.05)); // your team at centre ice
  g.globalAlpha = 0.85; g.fillStyle = team.main === '#f4efe2' ? team.trim : team.main; g.font = '900 92px "Big Shoulders Display"'; g.fillText(team.name.toUpperCase(), X(-9.4), Z(7.25)); g.fillText('MEGA SPORTS', X(9.4), Z(7.25)); g.globalAlpha = 1;
  g.strokeStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 520; i++) { g.lineWidth = 0.6 + r() * 1.3; g.globalAlpha = 0.2 + r() * 0.5; g.beginPath(); const x = r() * W, y = r() * H, q = 40 + r() * 210, b = r() * 6.3; g.arc(x, y, q, b, b + 0.25 + r() * 0.6); g.stroke(); } g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / (HL * 2), 1 / (HW * 2)); t.offset.set(0.5, 0.5); return t;
}
/** A strip that follows the boards, from y0 to y1. keep() picks which stretch of it. */
function wall(o, y0, y1, keep) { const p = outline(o).getPoints(14), v = [], ix = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (a.distanceTo(b) < 1e-4) continue; const n = Math.max(1, Math.round(a.distanceTo(b) / 1.5)); for (let j = 0; j < n; j++) { const c = a.clone().lerp(b, j / n), d = a.clone().lerp(b, (j + 1) / n); if (!keep(-(c.y + d.y) / 2)) continue; const q = v.length / 3; v.push(c.x, y0, -c.y, d.x, y0, -d.y, d.x, y1, -d.y, c.x, y1, -c.y); ix.push(q, q + 1, q + 2, q, q + 2, q + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
export function buildRink(world, id, team = TEAMS[0]) {
  const court = buildCourt(world, id, { ice: true }), root = new THREE.Group(), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: 2, ...o }); world.add(root);
  const ice = new THREE.Mesh(new THREE.ShapeGeometry(outline(), 16), new THREE.MeshStandardMaterial({ map: iceTex(team), roughness: 0.16, metalness: 0.05, envMapIntensity: 1.5 })); ice.rotation.x = -Math.PI / 2; ice.position.y = 0.015; ice.receiveShadow = true; root.add(ice);
  const far = (z) => z < 5.6, near = (z) => z >= 5.6, cap = std(team.main === '#f4efe2' ? team.trim : team.main), add = (g, m, sh) => { const x = new THREE.Mesh(g, m); x.castShadow = !!sh; x.receiveShadow = !m.transparent; root.add(x); return x; };
  add(wall(0.04, 0, 1, far), std('#f6f8fb'), true); add(wall(0.02, 0, 0.17, far), std('#f2b63c')); add(wall(0.02, 0.86, 1.0, far), cap); add(wall(0.06, 1, 2.1, far), new THREE.MeshStandardMaterial({ color: '#d8eefa', transparent: true, opacity: 0.13, roughness: 0.05, side: 2, depthWrite: false }));
  add(wall(0.04, 0, 0.5, near), std('#f6f8fb', { transparent: true, opacity: 0.4, depthWrite: false })); add(wall(0.02, 0, 0.1, near), std('#f2b63c')); add(wall(0.02, 0.46, 0.52, near), cap); // low in front, so nothing hides the puck
  const post = std('#c9d4e2', { metalness: 0.5, roughness: 0.35 }), P = outline(0.06).getPoints(3); for (let x = -12; x <= 12; x += 3) { const m = add(new THREE.BoxGeometry(0.05, 1.1, 0.05), post); m.position.set(x, 1.55, -HW - 0.08); }
  // nets
  const red = std('#d7263d', { roughness: 0.3 }), nets = []; for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.x = s * GX; g.scale.x = s; root.add(g); const bar = (a, b, r = 0.045) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), 4, 12), red); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); m.castShadow = true; g.add(m); };
    bar([0, 0, -GW], [0, GH, -GW]); bar([0, 0, GW], [0, GH, GW]); bar([0, GH, -GW], [0, GH, GW]); for (const z of [-GW, GW]) { bar([0, 0.03, z], [GD, 0.03, z * 0.9], 0.03); bar([0, GH, z], [GD * 0.45, GH, z * 0.94], 0.025); bar([GD * 0.45, GH, z * 0.94], [GD, 0.03, z * 0.9], 0.025); } bar([GD, 0.03, -GW * 0.9], [GD, 0.03, GW * 0.9], 0.03); bar([GD * 0.45, GH, -GW * 0.94], [GD * 0.45, GH, GW * 0.94], 0.025);
    const L = [], face = (a, b, c, d, n, m) => { const q = (u, v) => [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v); for (let i = 0; i <= n; i++) L.push(...q(i / n, 0), ...q(i / n, 1)); for (let i = 0; i <= m; i++) L.push(...q(0, i / m), ...q(1, i / m)); };
    face([GD, 0, -GW * 0.9], [GD, 0, GW * 0.9], [GD * 0.45, GH, GW * 0.94], [GD * 0.45, GH, -GW * 0.94], 18, 13); face([0, GH, -GW], [0, GH, GW], [GD * 0.45, GH, GW * 0.94], [GD * 0.45, GH, -GW * 0.94], 18, 4); for (const z of [-1, 1]) face([0, 0, z * GW], [GD, 0, z * GW * 0.9], [GD * 0.45, GH, z * GW * 0.94], [0, GH, z * GW], 8, 13);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: '#7a1420', emissive: '#ff2036', emissiveIntensity: 0 })); lamp.position.set(HL - GX + 0.15, 2.35, 0); g.add(lamp); nets.push({ g, lamp, swish: 0, bend: 0 });
  }
  // snow thrown up by hard stops, shots and hits
  const N = 160, at = new Float32Array(N * 3).fill(-9), v = Array.from({ length: N }, () => [0, 0, 0, 0]); let next = 0; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(at, 3)); const flakes = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.075, transparent: true, opacity: 0.9, depthWrite: false })); flakes.frustumCulled = false; root.add(flakes);
  let home = team; court.setHome(team);
  return {
    hoops: nets, get hype() { return court.hype; }, set hype(x) { court.hype = x; },
    setHome(tm) { if (!tm || tm.id + tm.main === home.id + home.main) return; home = tm; ice.material.map.dispose(); ice.material.map = iceTex(tm); cap.color.set(tm.main === '#f4efe2' ? tm.trim : tm.main); court.setHome(tm); },
    spray(x, z, vx, vz, n) { for (let i = 0; i < n; i++) { const j = next++ % N; at.set([x, 0.05, z], j * 3); v[j] = [vx * 0.5 + (Math.random() - 0.5) * 2, 0.8 + Math.random() * 1.8, vz * 0.5 + (Math.random() - 0.5) * 2, 0.6]; } },
    update(t, dt) {
      court.update(t, dt); for (const n of nets) { n.swish = Math.max(0, n.swish - dt * 0.42); n.lamp.material.emissiveIntensity = n.swish > 0 ? 1.5 + Math.sin(t * 22) * 1.5 : 0; n.g.children.at(-2).scale.z = 1 + Math.sin(n.swish * 60) * 0.06 * Math.max(0, n.swish - 0.65) * 2; }
      for (let i = 0; i < N; i++) { const q = v[i]; if (q[3] <= 0) continue; q[3] -= dt; q[1] -= 6 * dt; for (let k = 0; k < 3; k++) at[i * 3 + k] += q[k] * dt; if (q[3] <= 0 || at[i * 3 + 1] < 0) { at[i * 3 + 1] = -9; q[3] = 0; } } sg.attributes.position.needsUpdate = true;
    },
    dispose() { court.dispose(); world.remove(root); root.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); },
  };
}
