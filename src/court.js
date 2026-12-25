import * as THREE from 'three';
import { HL, HW, HOOP_X, RIM_Y, RIM_R, ARC } from './sim.js';

const rnd = ((a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; })(4242);
export const COL = { floor: '#c4583f', paint: '#0f6f73', key: '#f2b63c', line: '#fbf3df', deck: '#2c3040', ink: '#141826' };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function courtTexture() {
  const S = 74, W = 32, H = 19;
  return canvasTex(W * S, H * S, (g) => {
    g.fillStyle = COL.paint; g.fillRect(0, 0, W * S, H * S);
    g.translate(W * S / 2, H * S / 2); g.scale(S, S);
    g.fillStyle = COL.floor; g.fillRect(-HL, -HW, HL * 2, HW * 2);
    // sun motif across midcourt
    g.save(); g.beginPath(); g.rect(-HL, -HW, HL * 2, HW * 2); g.clip();
    g.fillStyle = '#b34a36'; for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 6.4, i * Math.PI / 12, (i + 1) * Math.PI / 12); g.fill(); }
    g.fillStyle = COL.floor; g.beginPath(); g.arc(0, 0, 2.15, 0, 7); g.fill();
    g.fillStyle = COL.key; g.beginPath(); g.arc(0, 0, 1.8, 0, 7); g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = COL.paint; g.beginPath(); g.moveTo(s * HL, -ARC); g.lineTo(s * HOOP_X, -ARC); g.arc(s * HOOP_X, 0, ARC, -Math.PI / 2, Math.PI / 2, s === 1); g.lineTo(s * HL, ARC); g.fill();
      g.fillStyle = COL.key; g.fillRect(s === 1 ? HL - 5.6 : -HL, -2.3, 5.6, 4.6);
    }
    g.restore();
    g.strokeStyle = COL.line; g.lineWidth = 0.075; const ln = (f) => { g.beginPath(); f(); g.stroke(); };
    g.strokeRect(-HL, -HW, HL * 2, HW * 2);
    ln(() => { g.moveTo(0, -HW); g.lineTo(0, HW); }); ln(() => g.arc(0, 0, 1.8, 0, 7));
    for (const s of [-1, 1]) {
      g.strokeRect(s === 1 ? HL - 5.6 : -HL, -2.3, 5.6, 4.6);
      ln(() => g.arc(s * (HL - 5.6), 0, 1.8, s === 1 ? Math.PI / 2 : -Math.PI / 2, s === 1 ? Math.PI * 1.5 : Math.PI / 2));
      ln(() => { g.moveTo(s * HL, -ARC); g.lineTo(s * HOOP_X, -ARC); g.arc(s * HOOP_X, 0, ARC, -Math.PI / 2, Math.PI / 2, s === 1); g.lineTo(s * HL, ARC); });
      ln(() => g.arc(s * HOOP_X, 0, 1.2, s === 1 ? Math.PI / 2 : -Math.PI / 2, s === 1 ? Math.PI * 1.5 : Math.PI / 2));
    }
    g.fillStyle = COL.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 1.25px "Big Shoulders Display"'; g.fillText('RL', 0, 0.08);
    g.fillStyle = COL.line; g.font = '900 1.1px "Big Shoulders Display"';
    g.fillText('RIMLIGHT', -3.4, 8.25); g.fillText('ROOFTOP LEAGUE', 5.4, 8.25);
    // wear
    for (let i = 0; i < 5200; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,240,215,.05)' : 'rgba(10,12,30,.06)'; const r = 0.02 + rnd() * 0.09; g.fillRect((rnd() - 0.5) * W, (rnd() - 0.5) * H, r * 2, r); }
  });
}

function windowsTex(lit) {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 13) for (let x = 6; x < w; x += 13) if (rnd() < lit) { g.fillStyle = ['#ffcf85', '#ffb25e', '#ffe7bb', '#9fd6e0'][Math.floor(rnd() * 4)]; g.globalAlpha = 0.45 + rnd() * 0.55; g.fillRect(x, y, 6, 8); }
  });
}

export function buildCourt(scene) {
  const up = { hoops: [], crowd: null, hype: 0 };
  // sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; void main(){ float h=p.y; vec3 a=vec3(1.,.55,.27), b=vec3(.83,.26,.31), c=vec3(.2,.13,.31), d=vec3(.045,.055,.14);
      vec3 k=mix(a,b,smoothstep(-.02,.13,h)); k=mix(k,c,smoothstep(.09,.34,h)); k=mix(k,d,smoothstep(.3,.8,h));
      float s=distance(p,normalize(vec3(-.28,.075,-1.))); k+=vec3(1.,.62,.3)*exp(-s*s*22.)*.55; k=mix(k,vec3(1.,.86,.6),smoothstep(.075,.07,s)); gl_FragColor=vec4(k,1.); }` }));
  scene.add(sky); scene.fog = new THREE.Fog('#8f3d49', 55, 190);

  const court = new THREE.Mesh(new THREE.PlaneGeometry(32, 19), new THREE.MeshStandardMaterial({ map: courtTexture(), roughness: 1, metalness: 0 }));
  court.rotation.x = -Math.PI / 2; court.position.y = 0.01; court.receiveShadow = true; scene.add(court);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(48, 1.2, 33), new THREE.MeshStandardMaterial({ color: COL.deck, roughness: 0.95 }));
  deck.position.set(0, -0.61, -1); deck.receiveShadow = true; scene.add(deck);

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const box = (w, h, d, m, x, y, z, par = scene, sh = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = sh; b.receiveShadow = true; par.add(b); return b; };
  // parapet and fence
  const brick = std('#5a3038'); box(48, 1, 0.5, brick, 0, 0.5, -17.2); box(0.5, 1, 32, brick, -23.8, 0.5, -1); box(0.5, 1, 32, brick, 23.8, 0.5, -1);
  const link = canvasTex(64, 64, (g) => { g.strokeStyle = '#cdd3e0'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); });
  link.wrapS = link.wrapT = THREE.RepeatWrapping; link.repeat.set(24, 6);
  const fm = new THREE.MeshBasicMaterial({ map: link, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(17, 4.2), fm); f.rotation.y = Math.PI / 2; f.position.set(s * 16.8, 2.1, 0); scene.add(f);
    for (let i = -2; i <= 2; i++) box(0.1, 4.3, 0.1, std('#4a5062'), s * 16.8, 2.15, i * 4.25);
  }

  // hoops
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.x = s * HOOP_X; g.scale.x = s; scene.add(g);
    const steel = std('#20263a', { metalness: 0.3, roughness: 0.45 });
    box(0.28, 3.5, 0.28, steel, 2.6, 1.75, 0, g); box(0.5, 1.9, 0.5, std('#f2b63c'), 2.6, 0.95, 0, g);
    const arm = box(2.3, 0.16, 0.16, steel, 1.55, 3.45, 0, g); arm.rotation.z = -0.02;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 1.85), new THREE.MeshPhysicalMaterial({ color: '#dff4f5', transparent: true, opacity: 0.26, roughness: 0.1 })); glass.position.set(0.45, 3.47, 0); g.add(glass);
    const wh = new THREE.MeshBasicMaterial({ color: '#fff8e6' });
    const fr = (h, d, y, z) => box(0.07, h, d, wh, 0.44, y, z, g, false);
    fr(0.05, 1.9, 4.03, 0); fr(0.05, 1.9, 2.91, 0); fr(1.15, 0.05, 3.47, 0.93); fr(1.15, 0.05, 3.47, -0.93);
    fr(0.04, 0.62, 3.62, 0); fr(0.04, 0.62, 3.17, 0); fr(0.45, 0.04, 3.4, 0.3); fr(0.45, 0.04, 3.4, -0.3);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM_R, 0.02, 10, 36), std('#ff5a2c', { emissive: '#ff3d10', emissiveIntensity: 0.55 })); rim.rotation.x = Math.PI / 2; rim.position.y = RIM_Y; rim.castShadow = true; g.add(rim);
    box(0.2, 0.05, 0.12, std('#ff5a2c'), 0.34, RIM_Y, 0, g);
    const N = 14, R = 5, pts = [], ring = (r, i) => { const a = (i + (r % 2) / 2) / N * Math.PI * 2, rad = [1, 0.86, 0.73, 0.62, 0.56, 0.58][r] * RIM_R; return [Math.cos(a) * rad, -r * 0.088, Math.sin(a) * rad]; };
    for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) { const o = r % 2; pts.push(...ring(r, i), ...ring(r + 1, i - (o ? 0 : 1)), ...ring(r, i), ...ring(r + 1, i + (o ? 1 : 0))); }
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const net = new THREE.LineSegments(ng, new THREE.LineBasicMaterial({ color: '#ffffff' })); net.position.y = RIM_Y; g.add(net);
    up.hoops.push({ g, rim, net, swish: 0, bend: 0 });
  }

  // bleachers and crowd (far side)
  const rows = 4, per = 30, n = rows * per, plank = std('#7b4a34'), bodyM = std('#ffffff', { roughness: 0.9 });
  for (let r = 0; r < rows; r++) box(27, 0.55 * (r + 1), 1.15, r % 2 ? std('#343a4e') : std('#3d445b'), 0, 0.275 * (r + 1), -10.7 - r * 1.15), box(27, 0.07, 0.6, plank, 0, 0.55 * (r + 1) + 0.03, -10.55 - r * 1.15);
  const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.21, 0.48, 4, 10), bodyM, n), heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.145, 12, 10), bodyM.clone(), n);
  const cl = ['#0f6f73', '#f4efe2', '#f2b63c', '#d8553a', '#1d2230', '#7d8fb8', '#b9405a', '#e8a07a'], sk = ['#e7b998', '#8d5a3b', '#5b3825', '#c98d66', '#b67a50', '#432a1e'], seats = [], cc = new THREE.Color();
  for (let i = 0; i < n; i++) { const r = Math.floor(i / per); seats.push({ x: -12.9 + (i % per) * 0.89 + (rnd() - 0.5) * 0.35, y: 0.55 * (r + 1) + 0.46, z: -10.5 - r * 1.15, p: rnd() * 6.28, e: 0.5 + rnd() }); bodies.setColorAt(i, cc.set(cl[Math.floor(rnd() * 8)])); heads.setColorAt(i, cc.set(sk[Math.floor(rnd() * 6)])); }
  scene.add(bodies, heads); const m4 = new THREE.Matrix4();

  // skyline
  const mats = [0.35, 0.5, 0.22].map((l, i) => new THREE.MeshStandardMaterial({ color: ['#2b2338', '#352538', '#231f35'][i], emissive: '#ffffff', emissiveMap: windowsTex(l), emissiveIntensity: 0.75, roughness: 1 }));
  for (let i = 0; i < 74; i++) {
    const a = -Math.PI * (0.02 + 0.96 * (i / 73)), d = 48 + rnd() * 62, w = 6 + rnd() * 8, h = 22 + rnd() * 34 + (rnd() < 0.12 ? 20 : 0);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mats[i % 3]); b.position.set(Math.cos(a) * d * 1.25, h / 2 - 25, Math.sin(a) * d); b.rotation.y = rnd(); scene.add(b);
  }
  const streets = new THREE.Mesh(new THREE.CircleGeometry(175, 48), new THREE.MeshBasicMaterial({ color: '#1c1626' })); streets.rotation.x = -Math.PI / 2; streets.position.y = -22; scene.add(streets);
  // water tower
  const wt = new THREE.Group(); wt.position.set(17.8, 0, -13.6); scene.add(wt); const wood = std('#6e4230', { roughness: 1 });
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.8, 3, 20), wood); tank.position.y = 5; tank.castShadow = true; wt.add(tank);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2, 1.3, 20), std('#2b2f40')); cone.position.y = 7.1; wt.add(cone);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(0.16, 3.6, 0.16, std('#20263a'), x * 1.15, 1.8, z * 1.15, wt);
  box(4, 2.6, 3, std('#4b3340'), -18.5, 1.3, -13.8); box(1.1, 1.9, 0.1, std('#f2b63c'), -18.5, 0.95, -12.27);

  // string lights + poles
  const bulbs = [], wires = [];
  const strand = (x0, z0, x1, z1, y, sag) => { const N = 22; let pr; for (let i = 0; i <= N; i++) { const t = i / N, v = new THREE.Vector3(x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t), z0 + (z1 - z0) * t); if (pr) wires.push(pr, v); if (i % 2) bulbs.push(v); pr = v; } };
  strand(-15.5, -9.2, 0, -9.2, 7.2, 1.1); strand(0, -9.2, 15.5, -9.2, 7.2, 1.1); strand(-15.5, -9.2, -15.5, 8.8, 7.2, 1.3); strand(15.5, -9.2, 15.5, 8.8, 7.2, 1.3);
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.095, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffdf9e' }), bulbs.length); bulbs.forEach((v, i) => bm.setMatrixAt(i, m4.makeTranslation(v.x, v.y - 0.1, v.z))); scene.add(bm);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: '#171a28' })));
  for (const x of [-15.5, 0, 15.5]) box(0.16, 7.4, 0.16, std('#20263a'), x, 3.7, -9.2);
  for (const x of [-15.5, 15.5]) { box(0.16, 7.4, 0.16, std('#20263a'), x, 3.7, 8.8); }

  // lights
  scene.add(new THREE.HemisphereLight('#ffd0b0', '#38405e', 1.35));
  const key = new THREE.DirectionalLight('#fff0d8', 2.5); key.position.set(5, 17, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 45 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; scene.add(key);
  const rim = new THREE.DirectionalLight('#ff8a50', 1.5); rim.position.set(-9, 6, -16); scene.add(rim);

  up.update = (t, dt) => {
    up.hype = Math.max(0, up.hype - dt * 0.42);
    seats.forEach((s, i) => { const j = Math.abs(Math.sin(t * (3 + s.e * 3) + s.p)) * (0.025 + up.hype * 0.34 * s.e); bodies.setMatrixAt(i, m4.makeTranslation(s.x, s.y + j, s.z)); heads.setMatrixAt(i, m4.makeTranslation(s.x, s.y + 0.58 + j, s.z)); });
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    for (const h of up.hoops) {
      h.swish = Math.max(0, h.swish - dt * 1.7); h.bend = Math.max(0, h.bend - dt * 2.4);
      const w = Math.sin(h.swish * 20) * h.swish; h.net.scale.set(1 + w * 0.28, 1 - w * 0.42, 1 - w * 0.2);
      h.rim.rotation.y = Math.sin(h.bend * 26) * h.bend * 0.16;
    }
  };
  seats.length && up.update(0, 0); bodies.frustumCulled = heads.frustumCulled = false;
  return up;
}
