// Procedural player: every limb is placed by two-bone IK, so hands really meet the ball.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { skinById } from './skins.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
// A limb with muscle: thicker where the muscle sits, thin at the joint. Runs from the joint (bottom) to the far end (top).
const limb = (a, b, bulge, at) => new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = t < at ? t / at / 2 : 0.5 + (t - at) / (1 - at) / 2; return new THREE.Vector2(mix(a, b, t) + bulge * Math.sin(u * Math.PI) ** 1.5, t - 0.5); }), 18);
const cyl = (a, b) => { const g = new THREE.CylinderGeometry(b, a, 1, 14, 1); return g; };
const mix = (a, b, t) => a + (b - a) * t, cl = (v) => Math.max(0, Math.min(1, v));

function numberTex(num, team, ringed) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = team.text; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 104px "Big Shoulders Display"'; if (ringed) { g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = team.main; g.strokeText(num, 64, 70); } g.fillText(num, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const dice = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
// Jersey patterns, always in the team's own colours. The canvas wraps once around the body.
const jerseyTex = (kind, team) => canvas(512, 256, (g) => {
  const r = dice(77), poly = (p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
  g.fillStyle = team.main; g.fillRect(0, 0, 512, 256); g.fillStyle = g.strokeStyle = team.trim;
  if (kind === 'stripes') for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 22, 256);
  if (kind === 'hoops') for (let y = 18; y < 256; y += 52) g.fillRect(0, y, 512, 24);
  if (kind === 'checker') for (let y = 0; y < 8; y++) for (let i = y % 2; i < 16; i += 2) g.fillRect(i * 32, y * 32, 32, 32);
  if (kind === 'zigzag') { g.lineWidth = 11; for (let y = 14; y < 290; y += 46) { g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(i * 32, y + (i % 2 ? 22 : -8)); g.stroke(); } }
  if (kind === 'swirl') { g.lineWidth = 9; for (let i = 0; i < 8; i++) { g.beginPath(); for (let t = 0; t < 15; t += 0.2) g.lineTo(32 + (i % 4) * 128 + (i > 3 ? 64 : 0) + Math.cos(t) * t * 3.1, (i > 3 ? 192 : 64) + Math.sin(t) * t * 3.1); g.stroke(); } }
  if (kind === 'champ') { g.fillStyle = '#ffcf4a'; g.fillRect(0, 196, 512, 34); for (let i = 0; i < 16; i++) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? 9 : 22; g.lineTo(16 + i * 32 + Math.cos(a) * q * 0.62, (i % 2 ? 44 : 150) + Math.sin(a) * q * 0.62); } g.fill(); } }
  if (kind === 'pin') for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 4, 256);
  if (kind === 'camo') for (let i = 0; i < 46; i++) { g.globalAlpha = 0.3 + r() * 0.35; g.beginPath(); const x = r() * 512, y = r() * 256; for (let j = 0; j < 4; j++) g.ellipse(x + r() * 40, y + r() * 26, 14 + r() * 20, 8 + r() * 12, r() * 3, 0, 7); g.fill(); }
  if (kind === 'bolt') for (let x = 0; x < 512; x += 128) poly([[x + 70, 10], [x + 22, 140], [x + 56, 140], [x + 34, 246], [x + 104, 108], [x + 68, 108], [x + 98, 10]]);
  if (kind === 'flame') for (const [h, c] of [[170, '#e8321a'], [120, '#ff8a1f'], [70, '#ffd84a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 512; x += 32) { g.quadraticCurveTo(x + 6, 256 - h * 0.3, x + 16, 256 - h * (0.7 + ((x / 32) % 3) * 0.15)); g.quadraticCurveTo(x + 22, 256 - h * 0.3, x + 32, 256 - h * 0.25); } g.lineTo(512, 256); g.fill(); }
  if (kind === 'shards') for (let i = 0; i < 34; i++) { g.globalAlpha = 0.25 + r() * 0.4; g.fillStyle = r() < 0.5 ? '#dff6ff' : team.trim; const x = r() * 512, y = r() * 256, s = 14 + r() * 34; poly([[x, y - s], [x + s * 0.4, y], [x, y + s], [x - s * 0.4, y]]); }
  if (kind === 'torn') { g.fillStyle = '#5c7a45'; for (let i = 0; i < 15; i++) { const x = r() * 512, y = r() * 256; poly([[x, y], [x + 34, y + 6], [x + 14, y + 12], [x + 40, y + 24], [x - 4, y + 19]]); } g.fillStyle = 'rgba(40,30,15,.28)'; for (let i = 0; i < 40; i++) g.fillRect(r() * 512, r() * 256, 10 + r() * 24, 5 + r() * 9); }
  if (kind === 'panels') { g.lineWidth = 5; for (let x = 0; x < 512; x += 128) { g.strokeRect(x + 10, 24, 108, 90); g.strokeRect(x + 10, 134, 108, 90); for (const [a, b] of [[20, 36], [108, 36], [20, 212], [108, 212]]) { g.beginPath(); g.arc(x + a, b, 5, 0, 7); g.fill(); } } }
  if (kind === 'waves') for (let y = 20; y < 300; y += 44) { g.globalAlpha = 0.45 + (y / 44 % 2) * 0.4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x / 512 * Math.PI * 12) * 9); for (let x = 512; x >= 0; x -= 8) g.lineTo(x, y + 20 + Math.sin(x / 512 * Math.PI * 12 + 0.7) * 9); g.fill(); }
  if (kind === 'pixel') for (let y = 0; y < 16; y++) for (let i = 0; i < 32; i++) if (r() < 0.12 + y * 0.05) { g.globalAlpha = 0.55 + r() * 0.45; g.fillRect(i * 16, y * 16, 16, 16); }
  if (kind === 'tiger') for (let i = 0; i < 16; i++) for (const s of [0, 1]) { const x = i * 32, y = (i % 4) * 16 + s * 128; poly([[x + 4, y], [x + 24, y + 44], [x + 14, y + 104], [x + 12, y + 48]]); }
  if (kind === 'bones') { g.lineWidth = 13; g.lineCap = 'round'; for (const cx of [128, 384]) { g.fillRect(cx - 7, 18, 14, 210); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx, 38 + k * 38); g.quadraticCurveTo(cx + s * 58, 26 + k * 38, cx + s * (84 - k * 7), 58 + k * 38); g.stroke(); } } }
  if (kind === 'star') { g.fillRect(0, 214, 512, 26); for (let i = 0; i < 4; i++) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? 22 : 54; g.lineTo(64 + i * 128 + Math.cos(a) * q * 0.8, 116 + Math.sin(a) * q); } g.fill(); } }
  if (kind === 'rainbow') ['#ff5a5a', '#ffa83c', '#ffe95a', '#5ad87a', '#5aa8ff', '#b07aff'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 150 + i * 11); for (let x = 0; x <= 512; x += 8) g.lineTo(x, 150 + i * 11 + Math.sin(x / 512 * Math.PI * 4) * 22); for (let x = 512; x >= 0; x -= 8) g.lineTo(x, 161 + i * 11 + Math.sin(x / 512 * Math.PI * 4) * 22); g.fill(); });
  if (kind === 'moons') for (let i = 0; i < 16; i++) { const x = 32 + (i % 8) * 64, y = 50 + (i > 7 ? 120 : 0) + (i % 2) * 40; g.fillStyle = team.trim; g.beginPath(); g.arc(x, y, i % 3 ? 7 : 20, 0, 7); g.fill(); if (i % 3 === 0) { g.fillStyle = team.main; g.beginPath(); g.arc(x + 9, y - 5, 17, 0, 7); g.fill(); } }
  if (kind === 'scales') { g.lineWidth = 5; for (let y = 0; y < 9; y++) for (let i = 0; i <= 16; i++) { g.globalAlpha = 0.5 + (y % 3) * 0.2; g.beginPath(); g.arc(i * 32 + (y % 2) * 16, y * 30, 18, 0, Math.PI); g.stroke(); } }
  if (kind === 'dots') for (let i = 0; i < 120; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.beginPath(); g.arc(r() * 512, r() * 256, 1.5 + r() * 5, 0, 7); g.fill(); }
});
const starTex = () => canvas(256, 256, (g) => {
  const r = dice(31); g.fillStyle = '#1a1147'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) { const x = r() * 256, y = r() * 256, s = 30 + r() * 50, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, ['#b13cff', '#2f6bff', '#ff4fb0'][i % 3] + 'b0'); q.addColorStop(1, '#1a114700'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }
  g.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(r() * 256, r() * 256, 0.6 + r() * 1.9, 0, 7); g.fill(); }
});

// Cloth: a fine mesh weave with soft folds. Shared by every jersey.
let cloth; const clothTex = () => cloth || (cloth = canvas(512, 512, (g) => { const r = dice(9); g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 26; i++) { const x = r() * 512, w = 14 + r() * 34, q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, 'rgba(60,60,60,0)'); q.addColorStop(0.45, 'rgba(225,225,225,.55)'); q.addColorStop(0.6, 'rgba(50,50,50,.5)'); q.addColorStop(1, 'rgba(60,60,60,0)'); g.save(); g.translate(0, r() * 300); g.transform(1, 0, (r() - 0.5) * 0.7, 1, 0, 0); g.fillStyle = q; g.fillRect(x - w, 0, w * 2, 120 + r() * 260); g.restore(); } g.fillStyle = 'rgba(30,30,30,.28)'; for (let y = 0; y < 512; y += 6) for (let x = (y / 6) % 2 * 3; x < 512; x += 6) g.fillRect(x, y, 2.4, 2.4); }));
let blobT; const blobTex = () => blobT || (blobT = canvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(0.5, 'rgba(0,0,0,.26)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
const handGeo = (side) => { // palm, four slightly curled fingers and a thumb
  const parts = [new THREE.SphereGeometry(0.043, 12, 10).scale(0.95, 1.1, 0.5)];
  for (let i = 0; i < 4; i++) { const l = [0.042, 0.052, 0.05, 0.036][i], f = new THREE.CapsuleGeometry(0.0105, l, 3, 7); f.translate(0, l / 2, 0); f.rotateX(0.32); f.translate((i - 1.5) * 0.0205, 0.034, 0); parts.push(f); }
  const th = new THREE.CapsuleGeometry(0.0125, 0.036, 3, 7); th.translate(0, 0.02, 0); th.rotateZ(side * 0.85); th.translate(-side * 0.032, 0.002, 0.008); parts.push(th); return mergeGeometries(parts);
};
// A soft edge of light around every player, tinted to match the map. Costs almost nothing to draw.
export const edgeLight = { value: new THREE.Color('#ff8a50') };
const edged = (s) => { s.uniforms.edgeC = edgeLight; s.fragmentShader = 'uniform vec3 edgeC;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += edgeC * pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.) * .42;\n#include <opaque_fragment>'); };
const IRIS = ['#5a3a22', '#3d6b8f', '#4c7a4a', '#6b4a2a', '#2f2018'];
export class Figure {
  constructor(d, team, skinId) {
    const K = skinById(skinId);
    this.d = d; this.s = d.h / 1.95; this.w = d.build; this.run = Math.random() * 6; this.cheer = 0; this.k = {};
    const root = this.root = new THREE.Group(), M = (c, o) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, ...o }); m.onBeforeCompile = edged; return m; }, iris = K.eyes ? null : M(IRIS[(d.name.length + d.num) % 5], { roughness: 0.3 });
    const glow = (c) => (c ? { emissive: c, emissiveIntensity: 0.7 } : {}), stars = K.bodyTex ? starTex() : null;
    const skin = M(K.body || d.skin, { roughness: 0.47, ...(K.bodyMat || {}), ...(stars ? { map: stars, emissive: '#ffffff', emissiveMap: stars, emissiveIntensity: 0.55 } : {}) }), fabric = { bumpMap: clothTex(), bumpScale: 2.2, roughness: 0.82 }, jersey = K.pattern ? M('#ffffff', { map: jerseyTex(K.pattern, team), ...fabric }) : M(team.main, fabric), trim = M(team.trim), hair = M(K.hair || d.hairColor, { roughness: 0.95, ...glow(K.hairGlow) }), shoe = M(K.shoe || d.shoe, glow(K.shoeGlow)), dark = K.eyes ? M(K.eyes, { emissive: K.eyes, emissiveIntensity: 1 }) : M('#15161f'), white = M('#fffaf0'), eyeW = K.eyes ? M('#1b1d26') : white;
    const add = (g, m, par = root) => { const x = new THREE.Mesh(g, m); x.castShadow = true; par.add(x); return x; };
    const ball = (r, m, par) => add(new THREE.SphereGeometry(r, 20, 16), m, par);
    const lip = M(new THREE.Color(K.body || d.skin).lerp(new THREE.Color('#7a2a2a'), 0.38), { roughness: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ color: '#000000', alphaMap: null, map: blobTex(), transparent: true, depthWrite: false })); this.blob.rotation.x = -Math.PI / 2; root.add(this.blob);
    // torso group (origin at the hips)
    const T = this.torso = new THREE.Group(); root.add(T);
    const chest = add(new THREE.LatheGeometry(new THREE.SplineCurve([[0.176, -0.03], [0.166, 0.08], [0.172, 0.2], [0.187, 0.34], [0.184, 0.44], [0.15, 0.515], [0.086, 0.56]].map((p) => new THREE.Vector2(...p))).getPoints(22), 30), jersey, T); chest.scale.set(1.13 * this.w, 1, 0.76);
    for (const s of [-1, 1]) { const trap = ball(0.075, skin, T); trap.scale.set(1.25, 0.55, 0.75); trap.position.set(s * 0.095 * this.w, 0.525, -0.012); trap.rotation.z = -s * 0.42; const strap = add(new THREE.TorusGeometry(0.083, 0.0115, 8, 22), trim, T); strap.position.set(s * 0.178 * this.w, 0.455, 0); strap.rotation.y = Math.PI / 2 - s * 0.18; strap.scale.set(0.95, 1.05, 1); }
    const belt = add(new THREE.CylinderGeometry(0.193, 0.2, 0.05, 18), trim, T); belt.scale.set(1.05 * this.w, 1, 0.8); belt.position.y = -0.03;
    const shorts = add(new THREE.CylinderGeometry(0.195, 0.222, 0.19, 24), jersey, T); shorts.scale.set(1.08 * this.w, 1, 0.86); shorts.position.y = -0.1;
    const col = add(new THREE.TorusGeometry(0.085, 0.018, 8, 20), trim, T); col.rotation.x = Math.PI / 2 + 0.2; col.position.set(0, 0.555, 0.012);
    add(new THREE.CylinderGeometry(0.056, 0.074, 0.18, 18), skin, T).position.y = 0.6;
    const nm = new THREE.MeshStandardMaterial({ map: numberTex(d.num, team, !!K.pattern), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.221 * this.w, 0.221 * this.w, 0.27, 16, 1, true, -0.6, 1.2), nm); p.scale.z = s > 0 ? 0.71 / this.w * 0.97 : 0.68 / this.w; p.position.y = 0.31; if (s < 0) p.rotation.y = Math.PI; T.add(p); }
    // head
    const H = this.head = new THREE.Group(); H.position.y = 0.79; T.add(H);
    const sk = ball(0.125, skin, H); sk.scale.set(0.92, 1.14, 1); const jaw = ball(0.09, skin, H); jaw.position.set(0, -0.075, 0.025); jaw.scale.set(0.95, 0.75, 1);
    const nose = ball(0.0165, skin, H); nose.position.set(0, -0.022, 0.128); nose.scale.set(1.05, 0.85, 1); const bridge = add(new THREE.CapsuleGeometry(0.0085, 0.036, 4, 10), skin, H); bridge.position.set(0, 0.006, 0.122); bridge.rotation.x = -0.2; for (const s of [-1, 1]) { const n = ball(0.0095, skin, H); n.position.set(s * 0.0145, -0.027, 0.122); const ck = ball(0.042, skin, H); ck.position.set(s * 0.05, -0.034, 0.066); ck.scale.set(1.05, 0.95, 0.8); }
    for (const s of [-1, 1]) {
      const e = ball(0.0255, eyeW, H); e.position.set(s * 0.045, 0.02, 0.1025); e.scale.set(1.1, 0.88, 0.6); if (iris) { const c = ball(0.0158, iris, H); c.position.set(s * 0.0435, 0.019, 0.1112); c.scale.z = 0.5; } const p = ball(K.eyes ? 0.014 : 0.0092, dark, H); p.position.set(s * 0.0432, 0.019, iris ? 0.1162 : 0.114); if (iris) { const g = ball(0.0034, white, H); g.position.set(s * 0.0432 + 0.0045, 0.0245, 0.1202); } p.scale.z = 0.5; const lid = add(new THREE.SphereGeometry(0.0274, 16, 8, 0, 6.3, 0, Math.PI * 0.3), skin, H); lid.position.set(s * 0.045, 0.0205, 0.1022); lid.scale.set(1.1, 0.92, 0.64); lid.rotation.x = 0.28;
      const br = add(new THREE.CapsuleGeometry(0.0062, 0.032, 3, 8), hair, H); br.position.set(s * 0.045, 0.0555, 0.111); br.rotation.z = Math.PI / 2 - s * 0.13; const ear = ball(0.025, skin, H); ear.position.set(s * 0.115, 0, 0); ear.scale.x = 0.5;
    }
    { const m = add(new THREE.TorusGeometry(0.036, 0.0058, 8, 18, Math.PI * 0.56), lip, H); m.rotation.set(-0.12, 0, Math.PI * 1.22); m.position.set(0, -0.0365, 0.1055); m.scale.set(1, 0.8, 1); } // a small smile
    this.addHair(['horns', 'horn', 'ears', 'wizhat', 'helmet'].includes(K.extra) && !['bald', 'long', 'braid', 'pony'].includes(d.hair) ? 'fade' : d.hair, hair, H, ball, add); // hats and horns need flat hair
    if (d.extra === 'goggles') { const m = M('#1b1d26', { roughness: 0.4 }); for (const s of [-1, 1]) { const g = add(new THREE.TorusGeometry(0.031, 0.0065, 8, 20), m, H); g.position.set(s * 0.045, 0.02, 0.119); } const n = add(new THREE.CapsuleGeometry(0.005, 0.02, 3, 6), m, H); n.rotation.z = Math.PI / 2; n.position.set(0, 0.024, 0.128); const st = add(new THREE.CylinderGeometry(0.126, 0.126, 0.016, 22, 1, true, 0.62, Math.PI * 2 - 1.24), m, H); m.side = 2; st.position.y = 0.022; st.scale.set(0.96, 1, 1.03); }
    this.addExtra(K.extra, { M, add, ball, H, T, team, jersey, trim, body: skin });
    if (d.extra === 'beard') { const b = add(new THREE.SphereGeometry(0.099, 16, 10, 0, Math.PI, Math.PI * 0.5, Math.PI * 0.5), hair, H); b.position.set(0, -0.065, 0.022); b.scale.set(1, 0.85, 1.02); }
    if (d.extra === 'headband') { const b = add(new THREE.CylinderGeometry(0.127, 0.127, 0.032, 22, 1, true), M(d.shoe, { side: 2 }), H); b.position.y = 0.066; b.scale.set(0.95, 1, 1.03); b.rotation.x = -0.1; }
    if (K.extra === 'antenna') { const m = M('#5a6675', { metalness: 0.5, roughness: 0.3 }), a = add(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), m, H); a.position.set(0.07, 0.2, 0); const b = ball(0.024, dark, H); b.position.set(0.07, 0.29, 0); for (const s of [-1, 1]) { const e = add(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 14), m, H); e.rotation.z = Math.PI / 2; e.position.set(s * 0.122, 0, 0); } }
    H.traverse((o) => { if (o.isMesh && o !== sk && o.geometry.parameters?.radius !== 0.19) o.castShadow = false; }); // tiny face parts need no shadow of their own
    // limbs
    const sleeve = M(team.trim), knee = M('#15161f');
    this.arm = [-1, 1].map((s) => ({ s, sh: ball(0.068, skin), up: add(limb(0.055, 0.041, 0.014, 0.45), skin), el: ball(0.0425, s < 0 && d.extra === 'sleeve' ? sleeve : skin), lo: add(limb(0.042, 0.027, 0.011, 0.28), s < 0 && d.extra === 'sleeve' ? sleeve : skin), ha: add(handGeo(s), skin), h: V(s * 0.3, 0.9, 0.1) }));
    this.leg = [-1, 1].map((s) => {
      const f = new THREE.Group(); root.add(f); const sh = add(new THREE.CapsuleGeometry(0.052, 0.17, 5, 12), shoe, f); sh.rotation.x = Math.PI / 2; sh.position.set(0, 0.01, 0.055); sh.scale.set(1, 1, 0.92);
      const toe = ball(0.054, shoe, f); toe.position.set(0, -0.004, 0.142); toe.scale.set(0.95, 0.62, 1); const cuff = add(new THREE.CylinderGeometry(0.05, 0.055, 0.075, 16), shoe, f); cuff.position.set(0, 0.052, -0.022); for (let i = 0; i < 3; i++) { const l = add(new THREE.CapsuleGeometry(0.0042, 0.04, 2, 6), white, f); l.rotation.z = Math.PI / 2; l.position.set(0, 0.058 - i * 0.004, 0.035 + i * 0.024); }
      const sole = add(new THREE.BoxGeometry(0.1, 0.028, 0.27), white, f); sole.position.set(0, -0.04, 0.055); const sock = add(new THREE.CylinderGeometry(0.043, 0.045, 0.13, 12), white, f); sock.position.set(0, 0.09, -0.02); const band = add(new THREE.CylinderGeometry(0.0462, 0.0466, 0.022, 14, 1, true), trim, f); band.position.set(0, 0.132, -0.02); const flash = add(new THREE.BoxGeometry(0.109, 0.02, 0.1), trim, f); flash.position.set(0, 0.012, 0.03); flash.rotation.x = -0.22; band.castShadow = flash.castShadow = false;
      return { s, up: add(limb(0.082, 0.056, 0.012, 0.4), skin), shorts: add(limb(0.1, 0.132, 0.006, 0.5), jersey), hem: add(cyl(0.135, 0.136), trim), kn: ball(0.058, s < 0 && d.extra === 'knee' ? knee : skin), lo: add(limb(0.052, 0.034, 0.021, 0.3), skin), f, p: V(s * 0.12, 0.06, 0) };
    });
    root.scale.setScalar(this.s);
  }
  addHair(k, m, H, ball, add) {
    const cap = (r = 0.132, th = 0.5, y = 0.012) => { const c = add(new THREE.SphereGeometry(r, 20, 12, 0, 6.3, 0, Math.PI * th), m, H); c.position.set(0, y, -0.008); c.scale.set(0.95, 1.13, 1.02); c.rotation.x = -0.28; return c; };
    if (k === 'bald') return;
    if (k === 'afro') { const b = ball(0.19, m, H); b.position.set(0, 0.135, -0.05); b.scale.set(1.02, 0.9, 0.95); cap(); return; }
    cap(0.131, k === 'fade' ? 0.42 : 0.52);
    if (k === 'crown') {
      const gold = new THREE.MeshStandardMaterial({ color: '#ffc928', metalness: 0.35, roughness: 0.35, emissive: '#7a4a00', emissiveIntensity: 0.5, side: THREE.DoubleSide });
      const band = add(new THREE.CylinderGeometry(0.138, 0.126, 0.055, 24, 1, true), gold, H); band.position.y = 0.125;
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, s = add(new THREE.ConeGeometry(0.034, 0.085, 4), gold, H); s.position.set(Math.sin(a) * 0.133, 0.187, Math.cos(a) * 0.133); }
    }
    if (k === 'bun') { const b = ball(0.066, m, H); b.position.set(0, 0.17, -0.065); }
    if (k === 'mohawk') for (let i = 0; i < 7; i++) { const a = -0.6 + i * 0.33, b = ball(0.042, m, H); b.position.set(0, Math.cos(a) * 0.165, -Math.sin(a) * 0.14); b.scale.set(0.7, 1.3, 1); }
    if (k === 'curls') for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 34, r = Math.sqrt(1 - y * y), b = ball(0.037, m, H); b.position.set(Math.cos(a) * r * 0.127, 0.02 + y * 0.145, Math.sin(a) * r * 0.127 - 0.02); }
    if (k === 'buns') for (const s of [-1, 1]) { const b = ball(0.054, m, H); b.position.set(s * 0.085, 0.145, -0.045); }
    if (k === 'flattop') { const b = add(new THREE.CylinderGeometry(0.122, 0.108, 0.085, 22), m, H); b.position.set(0, 0.148, -0.016); b.scale.z = 1.04; }
    if (k === 'spikes') for (let i = 0; i < 15; i++) { const a = i * 2.4, q = Math.sqrt(i / 15) * 0.1, c = add(new THREE.ConeGeometry(0.03, 0.095, 7), m, H); c.position.set(Math.cos(a) * q, 0.165 - q * 0.42, Math.sin(a) * q - 0.022); c.rotation.set(Math.sin(a) * q * 7, 0, -Math.cos(a) * q * 7); }
    if (k === 'pony') { const b = ball(0.036, m, H); b.position.set(0, 0.1, -0.125); this.tail = []; this.high = 0.07; for (let i = 0; i < 6; i++) this.tail.push(ball(0.045 * (1 - i * 0.09), m, H)); }
    if (k === 'long' || k === 'braid') { this.tail = []; for (let i = 0; i < 6; i++) { const b = ball((k === 'long' ? 0.052 : 0.04) * (1 - i * 0.07), m, H); this.tail.push(b); } }
  }
  // Things a skin adds on top: capes, horns, hats, wings.
  addExtra(k, { M, add, ball, H, T, team, jersey, trim, body }) {
    const cone = (r, h, m, x, y, z, rx = 0, rz = 0, par = H) => { const c = add(new THREE.ConeGeometry(r, h, 14), m, par); c.position.set(x, y, z); c.rotation.set(rx, 0, rz); return c; };
    if (k === 'ears') for (const s of [-1, 1]) { cone(0.042, 0.085, body, s * 0.078, 0.155, 0, 0, -s * 0.4).scale.z = 0.5; cone(0.024, 0.055, M('#3a1a10'), s * 0.077, 0.15, 0.014, 0, -s * 0.4).scale.z = 0.5; }
    if (k === 'horn') cone(0.022, 0.17, M('#ffe08a', { metalness: 0.4, roughness: 0.3, emissive: '#a86a00', emissiveIntensity: 0.4 }), 0, 0.175, 0.095, 0.5);
    if (k === 'horns') { const m = M('#f3e2b8', { roughness: 0.4 }); for (const s of [-1, 1]) { cone(0.03, 0.09, m, s * 0.082, 0.145, -0.005, -0.25, -s * 0.6); cone(0.021, 0.09, m, s * 0.112, 0.2, -0.035, -0.75, -s * 0.1); } for (let i = 0; i < 4; i++) cone(0.03, 0.075, trim, 0, 0.42 - i * 0.12, -0.165 - (i === 1 ? 0.012 : 0), -Math.PI / 2 - 0.35, 0, T); }
    if (k === 'mask') { const m = M('#1b1d28', { roughness: 0.85 }), c = add(new THREE.SphereGeometry(0.142, 24, 12, 0, 6.3, Math.PI * 0.5, Math.PI * 0.42), m, H); c.position.set(0, -0.012, 0.002); c.scale.set(0.95, 1.08, 1.04); const b = add(new THREE.CylinderGeometry(0.131, 0.131, 0.036, 24, 1, true), trim, H); b.position.y = 0.074; b.scale.set(0.96, 1, 1.03); const n = ball(0.02, trim, H); n.position.set(0, 0.074, -0.138); for (const s of [-1, 1]) { const t = add(new THREE.BoxGeometry(0.022, 0.13, 0.006), trim, H); t.position.set(s * 0.022, 0.015, -0.155); t.rotation.set(0.25, 0, s * 0.28); } }
    if (k === 'wizhat') { const m = jersey; const b = add(new THREE.CylinderGeometry(0.18, 0.19, 0.012, 28), m, H); b.position.y = 0.092; b.rotation.x = -0.12; cone(0.13, 0.36, m, 0, 0.275, -0.022, -0.14); ball(0.022, trim, H).position.set(0, 0.45, -0.048); const r = add(new THREE.CylinderGeometry(0.127, 0.131, 0.026, 24), trim, H); r.position.set(0, 0.108, -0.002); r.rotation.x = -0.12; }
    if (k === 'helmet') { const g = add(new THREE.SphereGeometry(0.205, 28, 20), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }), H); g.position.y = 0.012; g.castShadow = false; const m = M('#e9edf3', { roughness: 0.35 }), r = add(new THREE.TorusGeometry(0.15, 0.024, 10, 28), m, H); r.rotation.x = Math.PI / 2; r.position.y = -0.148; const p = add(new THREE.BoxGeometry(0.26, 0.34, 0.1), m, T); p.position.set(0, 0.32, -0.2); for (const s of [-1, 1]) { const l = add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12), trim, T); l.position.set(s * 0.07, 0.32, -0.255); } }
    if (k === 'cape') { const g = new THREE.PlaneGeometry(0.46, 0.86, 8, 10); g.translate(0, -0.43, 0); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = -q.getY(i) / 0.86; q.setX(i, q.getX(i) * (0.72 + y * 0.6)); q.setZ(i, Math.cos(q.getX(i) * 26) * 0.016 * y); } g.computeVertexNormals(); const c = (this.cape = add(g, M(team.trim, { side: THREE.DoubleSide, roughness: 0.8 }), T)); c.position.set(0, 0.52, -0.15); }
    if (k === 'wings') { const m = M('#ffb13a', { side: THREE.DoubleSide, emissive: '#ff5a00', emissiveIntensity: 0.6 }), tip = M('#ff5a2a', { side: THREE.DoubleSide, emissive: '#ff2a00', emissiveIntensity: 0.6 }); this.wings = [-1, 1].map((s) => { const w = new THREE.Group(); T.add(w); w.position.set(s * 0.05, 0.4, -0.15); for (let i = 0; i < 6; i++) { const f = add(new THREE.SphereGeometry(0.5, 10, 8), i % 2 ? tip : m, w), l = 0.5 - i * 0.045, a = 0.95 - i * 0.34; f.scale.set(l, 0.1, 0.022); f.position.set(s * Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5, -i * 0.006); f.rotation.z = s * a; } return { s, w }; }); }
  }
  seg(m, a, b, t0 = 0, t1 = 1) {
    const p = a.clone().lerp(b, t0), q = a.clone().lerp(b, t1); m.position.copy(p).add(q).multiplyScalar(0.5); const d = q.sub(p), l = d.length() || 0.001; m.scale.y = l; m.quaternion.setFromUnitVectors(UP, d.divideScalar(l));
  }
  ik(A, T, l1, l2, pole) {
    const d = T.clone().sub(A); let L = d.length(); const mx = (l1 + l2) * 0.998; if (L > mx) { d.multiplyScalar(mx / L); T = A.clone().add(d); L = mx; } if (L < 0.08) L = 0.08;
    const n = d.clone().normalize(), c = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); const p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
    return [A.clone().addScaledVector(n, c).addScaledVector(p, h), T];
  }
  /** p: sim player, ctx: { ball, hasBall, defending, phase } */
  update(p, ctx, dt, t) {
    const s = this.s, sin = Math.sin(p.heading), cos = Math.cos(p.heading), root = this.root;
    root.position.set(p.x, p.y, p.z); root.rotation.y = p.heading; this.blob.position.y = (0.022 - p.y) / s; this.blob.material.opacity = 0.75 / (1 + p.y * 2.2);
    const lx = (p.vx * cos - p.vz * sin), lz = (p.vx * sin + p.vz * cos), sp = Math.hypot(lx, lz), run = cl(sp / 5.5), air = p.y > 0.03;
    this.run += dt * (sp > 0.25 ? 5.2 + sp * 1.25 : 0); this.cheer = Math.max(0, this.cheer - dt);
    const def = ctx.defending && !air ? 1 : 0, st = p.state, sh = st === 'shoot', k = this.k;
    const ease = (n, v, r = 12) => (k[n] = mix(k[n] ?? v, v, Math.min(1, dt * r)));
    const load = sh && p.t < 0.24 ? Math.sin(cl(p.t / 0.24) * Math.PI) * 0.13 : 0;
    const crouch = ease('cr', def * 0.13 + (ctx.hasBall && st === 'move' ? 0.075 : 0) + run * 0.03 + (st === 'stun' ? 0.17 : 0)) + load;
    const bob = Math.abs(Math.sin(this.run)) * 0.045 * run + (sp < 0.3 ? Math.sin(t * 2.2 + this.run) * 0.006 : 0), hipY = 0.97 - crouch + bob;
    const lean = ease('ln', st === 'stun' ? -0.45 : def * 0.28 + cl(lz / 7) * 0.24 + (ctx.hasBall && st === 'move' ? 0.13 : 0) - (sh ? 0.05 : 0) - (st === 'dunk' && p.t > 0.5 ? 0.16 : 0)), roll = ease('rl', -lx * 0.024);
    const T = this.torso; T.position.set(0, hipY, 0); T.rotation.set(lean, Math.sin(this.run) * 0.13 * run, roll); T.updateMatrix();
    this.head.rotation.set(-lean * 0.75 - (sh || st === 'jump' ? 0.22 : 0), ctx.look ?? 0, 0);
    if (this.tail) this.tail.forEach((b, i) => b.position.set(Math.sin(t * 6 + i) * 0.006 * i * run, 0.04 + (this.high || 0) - i * 0.052, -0.125 - i * 0.016 - (this.high ? 0.03 : 0) - run * 0.02 * i));
    if (this.cape) this.cape.rotation.set(0.1 - lean + run * 0.62 + (air ? 0.35 : 0) + Math.sin(t * 7 + this.run) * 0.05 * (0.3 + run), 0, Math.sin(t * 3) * 0.03);
    if (this.wings) for (const { s, w } of this.wings) w.rotation.y = s * (0.45 + Math.sin(t * (air ? 16 : 4)) * (air ? 0.4 : 0.14));
    // legs
    this.leg.forEach((L, i) => {
      const ph = this.run + (i ? Math.PI : 0), wide = 0.115 + def * 0.13 + (st === 'stun' ? 0.12 : 0), tg = V(L.s * wide, 0.065, (i ? 0.05 : -0.05) * (1 - run));
      let pitch = 0;
      if (air) { const drv = st === 'layup' || st === 'dunk'; tg.set(L.s * 0.12, drv && i === 0 ? 0.42 : 0.14, drv ? (i ? -0.28 : 0.2) : -0.1); pitch = 0.6; if (st === 'dunk' && p.t > 0.5) { tg.z = 0.15 + i * 0.1; tg.y = 0.2; } }
      else if (sp > 0.25) { const A = 0.12 + run * 0.3, c = Math.cos(ph), u = Math.max(0, -Math.sin(ph)), q = 1 / Math.max(sp, 0.1); tg.x += lx * q * A * c; tg.z += lz * q * A * c - run * 0.07; tg.y += u * (0.07 + run * 0.25); pitch = u * 0.8 * run * Math.sign(lz || 1); }
      L.p.lerp(tg, Math.min(1, dt * (air ? 14 : 30)));
      const hip = V(L.s * 0.095 * this.w, hipY - 0.1, 0), [kn, ft] = this.ik(hip, L.p.clone().add(V(0, 0.05, 0)), 0.45, 0.44, V(L.s * (0.12 + def * 0.35), 0, 1));
      this.seg(L.up, hip, kn); this.seg(L.shorts, hip, kn, -0.05, 0.72); this.seg(L.hem, hip, kn, 0.7, 0.755); L.kn.position.copy(kn); this.seg(L.lo, kn, ft); L.f.position.copy(ft).y -= 0.05; L.f.rotation.set(pitch, L.s * (0.12 + def * 0.2), 0);
    });
    // arms
    const b = ctx.ball, bx = b.x - p.x, bz = b.z - p.z, bl = V((bx * cos - bz * sin) / s, (b.y - p.y) / s, (bx * sin + bz * cos) / s);
    this.arm.forEach((A, i) => {
      const S = V(A.s * 0.215 * this.w, 0.475, 0).applyMatrix4(T.matrix), ph = this.run + (i ? 0 : Math.PI), swing = Math.cos(ph) * run; let rate = 22, pole = V(A.s * 0.7, -0.5, -0.7);
      let g = V(A.s * (0.27 + 0.02 * run), hipY + 0.02 + run * 0.17 + Math.max(0, swing) * 0.15, 0.07 + swing * 0.33);
      const right = A.s === -1, handSide = p.side > 0 ? 1 : -1;
      if (this.cheer > 0) { const w = Math.sin(t * 11 + i) * 0.05; g = right ? V(-0.27, 1.95 + w, 0.16) : V(0.33, 1.2, 0.27); }
      if (def) g = V(A.s * (0.52 + Math.sin(t * 7 + i * 2) * 0.03), i ? 1.2 : 1.42, 0.34);
      if (ctx.hasBall) {
        if (st === 'move' && ctx.phase !== 'tip') { if (A.s === handSide) { g = V(bl.x, Math.max(bl.y + 0.125, 0.74), bl.z - 0.02); rate = 45; } else g = V(A.s * 0.36, 1.13, 0.3); }
        else if (sh) { g = right ? bl.clone().add(V(-0.03, -0.1, -0.06)) : bl.clone().add(V(0.12, -0.01, 0)); rate = 50; pole = V(A.s * 0.35, -0.8, 0.5); }
        else if ((st === 'layup' || st === 'dunk') && p.t > 0.22) { if (right) { g = bl.clone().add(V(0, st === 'dunk' ? 0.07 : -0.11, -0.05)); rate = 50; } else g = V(0.4, 1.4, 0.2); }
        else { g = bl.clone().add(V(A.s * 0.12, -0.02, -0.02)); rate = 40; }
      } else if (sh) { g = right ? V(-0.13, 2.02, 0.36) : V(0.24, 1.78, 0.2); rate = 14; }
      else if (st === 'dunk' && p.t < 0.86) g = right ? V(-0.02, 2.4, 0.4) : V(0.42, 1.45, 0.1);
      else if (st === 'jump') g = V(A.s * 0.16, 2.25, 0.17);
      else if (st === 'reach') g = right ? bl.clone().clampLength(0, 2).setY(Math.max(0.8, bl.y)) : V(0.4, 1.1, 0.1);
      else if (st === 'stun') g = V(A.s * 0.62, 1.25 + Math.sin(t * 18 + i * 2) * 0.13, 0.05);
      else if (p.passT > 0) g = V(A.s * 0.09, 1.32, 0.6);
      else if (ctx.catching) g = V(A.s * 0.12, 1.3, 0.42);
      A.h.lerp(g, Math.min(1, dt * rate)); const [e, h] = this.ik(S, A.h, 0.31, 0.3, pole);
      A.sh.position.copy(S); this.seg(A.up, S, e); A.el.position.copy(e); this.seg(A.lo, e, h); A.ha.position.copy(h); A.ha.quaternion.copy(A.lo.quaternion);
    });
  }
  dispose() { this.root.removeFromParent(); this.root.traverse((o) => { o.geometry?.dispose(); if (o.material) { if (o.material.map !== blobT) o.material.map?.dispose(); o.material.emissiveMap?.dispose(); o.material.dispose(); } }); }
}
const pebbles = () => { const t = canvas(256, 256, (g) => { g.fillStyle = '#555'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ddd'; for (let y = 0; y < 256; y += 8) for (let x = (y / 8 % 2) * 4; x < 256; x += 8) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } }); t.repeat.set(5, 3); return t; };
export function makeBall() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#e2702b'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 5000; i++) { g.fillStyle = 'rgba(90,30,8,.22)'; g.fillRect(Math.random() * 512, Math.random() * 256, 2, 2); }
  g.strokeStyle = '#24120c'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); for (const x of [0, 128, 256, 384, 512]) { g.moveTo(x, 0); g.lineTo(x, 256); } g.stroke();
  for (const x of [64, 320]) { g.beginPath(); g.ellipse(x + 64, 128, 40, 92, 0, 0, 7); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 28, 20), new THREE.MeshStandardMaterial({ map: t, bumpMap: pebbles(), bumpScale: 1.6, roughness: 0.62 })); m.castShadow = true; return m;
}
