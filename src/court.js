import * as THREE from 'three';
import { TEAMS } from './roster.js';
import { edgeLight } from './figure.js';
import { HL, HW, HOOP_X, RIM_Y, RIM_R, ARC } from './sim.js';

const rnd = ((a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; })(4242);
// Each map: court paint, sky (horizon to top), fog, lights and the scenery function that dresses it.
export const MAPS = {
  rooftop: { name: 'Rooftop', floor: '#c4583f', alt: '#b34a36', paint: '#0f6f73', key: '#f2b63c', line: '#fbf3df', ink: '#141826', motif: 'sun', league: 'ROOFTOP LEAGUE', deck: '#2c3040', steps: ['#343a4e', '#3d445b'], plank: '#7b4a34', post: '#f2b63c',
    sky: ['#ff8c45', '#d4424f', '#33214f', '#0b0e24'], sun: [-0.28, 0.075, -1, '#ffdb99'], fog: ['#8f3d49', 55, 190], hemi: ['#ffd0b0', '#38405e', 1.35], sunlight: ['#fff0d8', 2.5], back: ['#ff8a50', 1.5], dress: rooftop },
  beach: { name: 'Beach', floor: '#1f8fa8', alt: '#1a7f97', paint: '#f07a5a', key: '#ffd36b', line: '#ffffff', ink: '#12303a', motif: 'waves', league: 'BEACH LEAGUE', deck: '#c9b48c', steps: ['#a8794f', '#b98a5e'], plank: '#e8cfa0', post: '#f07a5a',
    sky: ['#d9f1f2', '#8fd0e6', '#4aa6d8', '#2374b8'], sun: [0.45, 0.42, -1, '#fffbe6'], fog: ['#cfeaf0', 90, 240], hemi: ['#e6f6ff', '#c9a878', 1.7], sunlight: ['#fff6e0', 3], back: ['#ffe2b0', 0.8], dress: beach },
  gym: { name: 'Gym', floor: '#c88d50', alt: '#b97f45', paint: '#8a2433', key: '#8a2433', line: '#fff8e8', ink: '#fff8e8', motif: 'planks', league: 'GYM LEAGUE', deck: '#8f6a45', steps: ['#6b2230', '#7a2938'], plank: '#d9a566', post: '#8a2433',
    sky: ['#2b2320', '#241e1f', '#1c1a20', '#15151c'], sun: null, fog: ['#2b2320', 70, 200], hemi: ['#fff3dd', '#8a6a4c', 1.7], sunlight: ['#fff4de', 2.3], back: ['#ffd9a0', 0.7], dress: gym },
  snow: { name: 'Snow', floor: '#2d6da6', alt: '#275f93', paint: '#173a5e', key: '#8fd0ea', line: '#f4fbff', ink: '#12263c', motif: 'flake', league: 'SNOW LEAGUE', deck: '#8fabca', steps: ['#4a5f78', '#567089'], plank: '#eef5fa', post: '#d8553a',
    sky: ['#3b5f8f', '#22406e', '#132650', '#070d24'], sun: null, aurora: true, fog: ['#6f8db3', 60, 210], hemi: ['#cfe4ff', '#7f97b8', 1.5], sunlight: ['#eaf3ff', 2.1], back: ['#6ff0c0', 1.1], dress: snow },
  space: { name: 'Space', floor: '#2b2f63', alt: '#343a78', paint: '#4a2596', key: '#22c3dd', line: '#e8f7ff', ink: '#0d1030', motif: 'grid', league: 'SPACE LEAGUE', deck: '#3a4060', steps: ['#2c3150', '#363c60'], plank: '#8fa2d8', post: '#22c3dd', shiny: true,
    sky: ['#150f38', '#120c33', '#0b0826', '#05040f'], stars: true, sun: null, fog: ['#0b0826', 120, 380], hemi: ['#cfd6ff', '#5a3fa0', 1.45], sunlight: ['#f2f4ff', 2.5], back: ['#6fe6ff', 1.9], dress: space },
  volcano: { name: 'Volcano', floor: '#5a4742', alt: '#4d3b37', paint: '#a3301a', key: '#ff9a3c', line: '#fff0dc', ink: '#2a100a', motif: 'cracks', league: 'VOLCANO LEAGUE', deck: '#332a2d', steps: ['#3a2d2f', '#463638'], plank: '#8a5a44', post: '#ff7a2c',
    sky: ['#ff6a2a', '#a82a22', '#3f1420', '#140910'], sun: null, fog: ['#7a2a1c', 45, 200], hemi: ['#ffc7a0', '#a03a20', 1.35], sunlight: ['#ffe2c4', 2.3], back: ['#ff5a1c', 2.4], dress: volcano },
  arena: { name: 'Arena', floor: '#d3a068', alt: '#c39058', paint: '#1f3f86', key: '#1f3f86', line: '#ffffff', ink: '#ffffff', motif: 'planks', league: 'ARENA LEAGUE', deck: '#1c2030', steps: ['#23293c', '#2b3248'], plank: '#3c4664', post: '#1f3f86', wood: true, shiny: true,
    sky: ['#0d1120', '#0b0e1a', '#080a13', '#05060c'], sun: null, fog: ['#0b0e1a', 40, 130], hemi: ['#e8eeff', '#4a4a68', 1.05], sunlight: ['#fff8ea', 3.1], back: ['#8fb4ff', 1.6], dress: arena },
  canyon: { name: 'Canyon', floor: '#c96f43', alt: '#bb623a', paint: '#2f7f7a', key: '#f3cf7a', line: '#fff6e2', ink: '#3a1a10', motif: 'sun', league: 'CANYON LEAGUE', deck: '#b98a5c', steps: ['#8f5636', '#a06440'], plank: '#e2b884', post: '#2f7f7a',
    sky: ['#ffd9a0', '#f7a56b', '#c8697a', '#5d5a9c'], sun: [-0.4, 0.16, -1, '#fff0c8'], fog: ['#f0b487', 80, 260], hemi: ['#ffe6c8', '#a8674a', 1.5], sunlight: ['#ffe4b8', 2.9], back: ['#ffb070', 1.6], dress: canyon },
};

// Soft round glow, added on top of lamps, lava and stars
let glowT; const glowTex = () => glowT || (glowT = canvasTex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.42)'); q.addColorStop(0.6, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
function glows(scene, color, size, points, opacity = 0.7) { const p = new THREE.Points(new THREE.BufferGeometry().setFromPoints(points), new THREE.PointsMaterial({ color, size, map: glowTex(), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); p.frustumCulled = false; scene.add(p); return p; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Fine surface grain, shared by every court: long streaks for wood, speckle for outdoor paint.
const grain = (wood) => { const t = canvasTex(512, 512, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < (wood ? 2600 : 16000); i++) { const v = Math.floor(rnd() * 255); g.fillStyle = `rgba(${v},${v},${v},${wood ? 0.1 : 0.3})`; wood ? g.fillRect(rnd() * 512, rnd() * 512, 60 + rnd() * 200, 1) : g.fillRect(rnd() * 512, rnd() * 512, 1.5, 1.5); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.repeat.set(wood ? 7 : 16, wood ? 5 : 10); return t; };
function courtTexture(BASE, home) {
  const COL = home ? { ...BASE, paint: home.main, key: home.main, ink: home.text, line: BASE.line } : BASE;
  const S = 74, W = 32, H = 19;
  return canvasTex(W * S, H * S, (g) => {
    g.fillStyle = COL.paint; g.fillRect(0, 0, W * S, H * S);
    g.translate(W * S / 2, H * S / 2); g.scale(S, S);
    g.fillStyle = COL.floor; g.fillRect(-HL, -HW, HL * 2, HW * 2);
    g.save(); g.beginPath(); g.rect(-HL, -HW, HL * 2, HW * 2); g.clip();
    g.fillStyle = g.strokeStyle = COL.alt;
    if (COL.motif === 'sun') for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 6.4, i * Math.PI / 12, (i + 1) * Math.PI / 12); g.fill(); }
    if (COL.motif === 'waves') { g.lineWidth = 0.55; for (let y = -8; y <= 8; y += 1.3) { g.beginPath(); for (let x = -HL; x <= HL; x += 0.2) g.lineTo(x, y + Math.sin(x * 1.1 + y) * 0.32); g.stroke(); } }
    if (COL.motif === 'grid') { g.lineWidth = 0.07; for (let x = -14; x <= 14; x += 1.4) { g.beginPath(); g.moveTo(x, -HW); g.lineTo(x, HW); g.stroke(); } for (let y = -7; y <= 7; y += 1.4) { g.beginPath(); g.moveTo(-HL, y); g.lineTo(HL, y); g.stroke(); } }
    if (COL.motif === 'cracks') { g.strokeStyle = '#e8622a'; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = (rnd() - 0.5) * 28, y = (rnd() - 0.5) * 15, a = rnd() * 6.3; g.lineWidth = 0.03 + rnd() * 0.05; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { a += (rnd() - 0.5) * 1.5; x += Math.cos(a) * 0.5; y += Math.sin(a) * 0.5; g.lineTo(x, y); } g.stroke(); } g.lineCap = 'butt'; }
    if (COL.motif === 'planks') for (let y = -HW, r = 0; y < HW; y += 0.22, r++) for (let x = -HL - (r % 5) * 0.7; x < HL; x += 3.4) { g.globalAlpha = 0.15 + rnd() * 0.6; g.fillRect(x, y, 3.37, 0.205); }
    if (COL.motif === 'flake') { g.lineWidth = 0.42; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(6.2, 0); for (const d of [3.2, 4.6]) { g.moveTo(d, 0); g.lineTo(d + 1.1, 1.1); g.moveTo(d, 0); g.lineTo(d + 1.1, -1.1); } g.stroke(); g.restore(); } g.lineCap = 'butt'; }
    g.globalAlpha = 1;
    g.fillStyle = COL.floor; g.beginPath(); g.arc(0, 0, home ? 2.75 : 2.15, 0, 7); g.fill();
    if (home) { g.fillStyle = home.trim; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill(); }
    g.fillStyle = COL.key; g.beginPath(); g.arc(0, 0, home ? 2.4 : 1.8, 0, 7); g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = COL.paint; g.beginPath(); g.moveTo(s * HL, -ARC); g.lineTo(s * HOOP_X, -ARC); g.arc(s * HOOP_X, 0, ARC, -Math.PI / 2, Math.PI / 2, s === 1); g.lineTo(s * HL, ARC); g.fill();
      g.fillStyle = COL.key; g.fillRect(s === 1 ? HL - 5.6 : -HL, -2.3, 5.6, 4.6);
    }
    g.restore();
    g.strokeStyle = COL.line; g.lineWidth = 0.075; const ln = (f) => { g.beginPath(); f(); g.stroke(); };
    g.strokeRect(-HL, -HW, HL * 2, HW * 2);
    ln(() => { g.moveTo(0, -HW); g.lineTo(0, HW); }); if (!home) ln(() => g.arc(0, 0, 1.8, 0, 7));
    for (const s of [-1, 1]) {
      g.strokeRect(s === 1 ? HL - 5.6 : -HL, -2.3, 5.6, 4.6);
      ln(() => g.arc(s * (HL - 5.6), 0, 1.8, s === 1 ? Math.PI / 2 : -Math.PI / 2, s === 1 ? Math.PI * 1.5 : Math.PI / 2));
      ln(() => { g.moveTo(s * HL, -ARC); g.lineTo(s * HOOP_X, -ARC); g.arc(s * HOOP_X, 0, ARC, -Math.PI / 2, Math.PI / 2, s === 1); g.lineTo(s * HL, ARC); });
      ln(() => g.arc(s * HOOP_X, 0, 1.2, s === 1 ? Math.PI / 2 : -Math.PI / 2, s === 1 ? Math.PI * 1.5 : Math.PI / 2));
    }
    g.fillStyle = COL.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (home) { g.beginPath(); g.fillStyle = home.main; g.arc(0, 0, 2.4, 0, 7); g.fill(); g.fillStyle = home.text; g.font = '900 2.3px "Big Shoulders Display"'; g.fillText(home.short, 0, 0.14, 4); } else { g.font = '900 1.25px "Big Shoulders Display"'; g.fillText('MS', 0, 0.08); }
    g.fillStyle = COL.line; g.font = '900 1.1px "Big Shoulders Display"';
    if (home) { g.fillStyle = home.text; g.font = '900 1.55px "Big Shoulders Display"'; g.fillText(home.name.toUpperCase(), 0, 8.3, 24); } else { g.fillText('MEGA SPORTS', -3.4, 8.25); g.fillText(COL.league, 5.4, 8.25); }
    // wear
    for (let i = 0; i < 5200; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,240,215,.05)' : 'rgba(10,12,30,.06)'; const r = 0.02 + rnd() * 0.09; g.fillRect((rnd() - 0.5) * W, (rnd() - 0.5) * H, r * 2, r); }
    // light pools under the lamps, and softer, darker edges
    for (const x of [-8, 0, 8]) { const q = g.createRadialGradient(x, 0, 0, x, 0, 8.5); q.addColorStop(0, 'rgba(255,246,225,.12)'); q.addColorStop(1, 'rgba(255,246,225,0)'); g.fillStyle = q; g.fillRect(-W / 2, -H / 2, W, H); }
    { const q = g.createRadialGradient(0, 0, 7, 0, 0, 18.5); q.addColorStop(0, 'rgba(8,8,24,0)'); q.addColorStop(1, 'rgba(8,8,24,.42)'); g.fillStyle = q; g.fillRect(-W / 2, -H / 2, W, H); const far = g.createLinearGradient(0, -H / 2, 0, -H / 2 + 3.2); far.addColorStop(0, 'rgba(8,8,24,.5)'); far.addColorStop(1, 'rgba(8,8,24,0)'); g.fillStyle = far; g.fillRect(-W / 2, -H / 2, W, 3.2); for (const s of [-1, 1]) { const c = g.createRadialGradient(s * (HOOP_X + 2.6), 0, 0.1, s * (HOOP_X + 2.6), 0, 1.5); c.addColorStop(0, 'rgba(8,8,24,.55)'); c.addColorStop(1, 'rgba(8,8,24,0)'); g.fillStyle = c; g.fillRect(s * (HOOP_X + 2.6) - 1.5, -1.5, 3, 3); } }
  });
}

function windowsTex(lit) {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 13) for (let x = 6; x < w; x += 13) if (rnd() < lit) { g.fillStyle = ['#ffcf85', '#ffb25e', '#ffe7bb', '#9fd6e0'][Math.floor(rnd() * 4)]; g.globalAlpha = 0.45 + rnd() * 0.55; g.fillRect(x, y, 6, 8); }
  });
}

export function buildCourt(world, id = 'rooftop', { ice = false } = {}) { // ice: keep the place and the crowd, leave the floor to the rink
  const M = MAPS[id] || MAPS.rooftop; edgeLight.value.set(M.back[0]);
  const scene = new THREE.Group(), up = { hoops: [], hype: 0, tick: null }, hex = (c) => new THREE.Color(c).convertLinearToSRGB(); world.add(scene);
  // sky
  const time = { value: 0 }, sun = M.sun || [0, -1, 0, '#000000'], sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { time, a: { value: hex(M.sky[0]) }, b: { value: hex(M.sky[1]) }, c: { value: hex(M.sky[2]) }, d: { value: hex(M.sky[3]) }, sp: { value: new THREE.Vector3(sun[0], sun[1], sun[2]).normalize() }, sc: { value: hex(sun[3]) }, au: { value: M.aurora ? 1 : 0 }, st: { value: M.stars ? 1 : 0 } },
    vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform vec3 a,b,c,d,sp,sc; uniform float au,st,time; float hash(vec3 q){ return fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.5); } void main(){ float h=p.y;
      vec3 k=mix(a,b,smoothstep(-.02,.13,h)); k=mix(k,c,smoothstep(.09,.34,h)); k=mix(k,d,smoothstep(.3,.8,h));
      float s=distance(p,sp); k+=sc*vec3(1.,.72,.5)*exp(-s*s*22.)*.55*step(0.,sp.y); k=mix(k,sc,smoothstep(.075,.07,s));
      if(au>0.){ float x=p.x*3.+sin(p.x*7.+time*.12)*.35, y=h-.2-sin(x*2.+time*.1)*.07; float band=smoothstep(0.,.03,y)*exp(-max(y,0.)*9.); k+=mix(vec3(.15,.95,.6),vec3(.45,.3,.95),smoothstep(.02,.3,y))*band*(.55+.3*sin(p.x*38.+time*.5)); }
      if(st>0.){ float n=sin(p.x*4.+p.y*3.)*sin(p.y*5.-p.z*3.+1.)+sin(p.z*6.+p.x*2.)*.5; k+=mix(vec3(.28,.08,.5),vec3(.05,.3,.5),p.x*.5+.5)*smoothstep(.1,1.3,n)*.75; vec3 q=p*70., c=floor(q); float r=hash(c); if(r>.955){ float d=length(fract(q)-.5); k+=vec3(1.,.95,.88)*smoothstep(.34,.0,d)*(.35+.65*fract(r*91.))*(.8+.2*sin(time*2.+r*400.)); } }
      gl_FragColor=vec4(k,1.); }` }));
  scene.add(sky); world.fog = new THREE.Fog(...M.fog);

  const court = new THREE.Mesh(new THREE.PlaneGeometry(32, 19), new THREE.MeshStandardMaterial({ map: courtTexture(M), roughness: M.shiny ? 0.46 : M.wood || id === 'gym' ? 0.4 : 0.78, envMapIntensity: M.shiny ? 1.9 : 1.2, metalness: 0, bumpMap: grain(M.wood || id === 'gym'), bumpScale: M.wood || id === 'gym' ? 0.35 : M.shiny ? 0.25 : 1.4 }));
  court.rotation.x = -Math.PI / 2; court.position.y = 0.01; court.receiveShadow = true; court.visible = !ice; scene.add(court);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(48, 1.2, 33), new THREE.MeshStandardMaterial({ color: M.deck, roughness: 0.95 }));
  deck.position.set(0, -0.61, -1); deck.receiveShadow = true; scene.add(deck);

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const box = (w, h, d, m, x, y, z, par = scene, sh = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = sh; b.receiveShadow = true; par.add(b); return b; };

  const pad = std(M.post, { roughness: 0.75 });
  // hoops
  for (const s of ice ? [] : [-1, 1]) {
    const g = new THREE.Group(); g.position.x = s * HOOP_X; g.scale.x = s; scene.add(g);
    const steel = std('#20263a', { metalness: 0.3, roughness: 0.45 });
    box(0.28, 3.5, 0.28, steel, 2.6, 1.75, 0, g); box(0.5, 1.9, 0.5, pad, 2.6, 0.95, 0, g);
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
  const rows = 4, per = 30, n = rows * per, plank = std(M.plank), bodyM = std('#ffffff', { roughness: 0.9 });
  for (let r = 0; r < rows; r++) box(27, 0.55 * (r + 1), 1.15, std(M.steps[r % 2]), 0, 0.275 * (r + 1), -10.7 - r * 1.15), box(27, 0.07, 0.6, plank, 0, 0.55 * (r + 1) + 0.03, -10.55 - r * 1.15);
  const bodies = new THREE.InstancedMesh(new THREE.LatheGeometry([[0.17, -0.34], [0.175, -0.12], [0.2, 0.1], [0.21, 0.24], [0.15, 0.35], [0.06, 0.4], [0.055, 0.5]].map((p) => new THREE.Vector2(...p)), 12).scale(1.05, 1, 0.75), bodyM, n), heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 14, 12).scale(0.92, 1.16, 1), bodyM.clone(), n);
  const hairs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.125, 14, 8, 0, 6.3, 0, 1.55).scale(0.97, 1.16, 1.05).rotateX(-0.3), bodyM.clone(), n), laps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.15, 0.46).translate(0, -0.36, 0.2), bodyM.clone(), n), shins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.42, 0.13).translate(0, -0.62, 0.4), bodyM.clone(), n);
  const arms = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.047, 0.4, 3, 8).translate(0, -0.2, 0), bodyM.clone(), n * 2), hands = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6).translate(0, -0.47, 0), bodyM.clone(), n * 2), fans = [bodies, heads, hairs, laps, shins, arms, hands];
  const cl = ['#0f6f73', '#f4efe2', '#f2b63c', '#d8553a', '#1d2230', '#7d8fb8', '#b9405a', '#e8a07a'], sk = ['#e7b998', '#8d5a3b', '#5b3825', '#c98d66', '#b67a50', '#432a1e'], seats = [], cc = new THREE.Color();
  for (let i = 0; i < n; i++) { const r = Math.floor(i / per); seats.push({ x: -12.9 + (i % per) * 0.89 + (rnd() - 0.5) * 0.35, y: 0.55 * (r + 1) + 0.46, z: -10.5 - r * 1.15, p: rnd() * 6.28, e: 0.5 + rnd(), pick: rnd(), own: cl[Math.floor(rnd() * 8)] }); cc.set(sk[Math.floor(rnd() * 6)]); heads.setColorAt(i, cc); hands.setColorAt(i * 2, cc); hands.setColorAt(i * 2 + 1, cc); hairs.setColorAt(i, cc.set(['#17110e', '#2a1a12', '#4a2f1c', '#8a5a2e', '#c9a062', '#77787d'][Math.floor(rnd() * 5.4)])); cc.set(['#2a3550', '#1c1f29', '#4a4f5c', '#6b5a45'][Math.floor(rnd() * 4)]); laps.setColorAt(i, cc); shins.setColorAt(i, cc); }
  scene.add(...fans); const m4 = new THREE.Matrix4(), turn = new THREE.Euler(), quat = new THREE.Quaternion(), at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const dressFans = (team) => { seats.forEach((s, i) => { cc.set(team && s.pick < 0.7 ? (s.pick < 0.42 ? team.main : s.pick < 0.58 ? team.trim : '#f4f1ea') : s.own); bodies.setColorAt(i, cc); arms.setColorAt(i * 2, cc); arms.setColorAt(i * 2 + 1, cc); }); bodies.instanceColor.needsUpdate = arms.instanceColor.needsUpdate = true; }; dressFans(null);
  /** Turn this into a team's home court: their name and colours on the floor, their hoop pads, and most of the crowd in their shirts. */
  up.setHome = (team) => { if (!team || up.home === team.id + team.main) return; up.home = team.id + team.main; if (!ice) { court.material.map.dispose(); court.material.map = courtTexture(M, team); } pad.color.set(team.main); dressFans(team); };

  M.dress({ scene, std, box, up });

  // lights
  scene.add(new THREE.HemisphereLight(...M.hemi));
  const key = new THREE.DirectionalLight(...M.sunlight); key.position.set(5, 17, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: ice ? -19 : -17, right: ice ? 19 : 17, top: 13, bottom: -13, near: 1, far: 45 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 3.5; scene.add(key);
  const rim = new THREE.DirectionalLight(...M.back); rim.position.set(-9, 6, -16); scene.add(rim);

  up.update = (t, dt) => {
    up.hype = Math.max(0, up.hype - dt * 0.42); time.value = t; up.tick?.(t, dt);
    seats.forEach((s, i) => { const j = Math.abs(Math.sin(t * (3 + s.e * 3) + s.p)) * (0.025 + up.hype * 0.34 * s.e); const y = s.y - 0.02 + j; m4.makeTranslation(s.x, y, s.z); bodies.setMatrixAt(i, m4); m4.makeTranslation(s.x, y - j, s.z); laps.setMatrixAt(i, m4); shins.setMatrixAt(i, m4); m4.makeTranslation(s.x, y + 0.57, s.z + 0.01); heads.setMatrixAt(i, m4); hairs.setMatrixAt(i, m4);
      const lift = Math.min(1, Math.max(0, up.hype * 1.6 * s.e - 0.25)), wave = Math.sin(t * 9 + s.p) * 0.25 * lift; for (const k of [0, 1]) { const sd = k ? 1 : -1; quat.setFromEuler(turn.set(-0.75 - lift * 2.1 + wave, 0, sd * (0.12 + lift * 0.25))); m4.compose(at.set(s.x + sd * 0.215, y + 0.24, s.z), quat, one); arms.setMatrixAt(i * 2 + k, m4); hands.setMatrixAt(i * 2 + k, m4); } });
    for (const f of fans) f.instanceMatrix.needsUpdate = true;
    for (const h of up.hoops) {
      h.swish = Math.max(0, h.swish - dt * 1.7); h.bend = Math.max(0, h.bend - dt * 2.4);
      const w = Math.sin(h.swish * 20) * h.swish; h.net.scale.set(1 + w * 0.28, 1 - w * 0.42, 1 - w * 0.2);
      h.rim.rotation.y = Math.sin(h.bend * 26) * h.bend * 0.16;
    }
  };
  up.dispose = () => { world.remove(scene); scene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.bumpMap?.dispose(); m.dispose(); } o.dispose?.(); }); };
  up.update(0, 0); for (const f of fans) f.frustumCulled = false;
  return up;
}

// ---------- scenery ----------
function strings({ scene, box, std }) {
  const m4 = new THREE.Matrix4();
  // string lights + poles
  const bulbs = [], wires = [];
  const strand = (x0, z0, x1, z1, y, sag) => { const N = 22; let pr; for (let i = 0; i <= N; i++) { const t = i / N, v = new THREE.Vector3(x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t), z0 + (z1 - z0) * t); if (pr) wires.push(pr, v); if (i % 2) bulbs.push(v); pr = v; } };
  strand(-15.5, -9.2, 0, -9.2, 7.2, 1.1); strand(0, -9.2, 15.5, -9.2, 7.2, 1.1); strand(-15.5, -9.2, -15.5, 8.8, 7.2, 1.3); strand(15.5, -9.2, 15.5, 8.8, 7.2, 1.3);
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.095, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffdf9e' }), bulbs.length); bulbs.forEach((v, i) => bm.setMatrixAt(i, m4.makeTranslation(v.x, v.y - 0.1, v.z))); scene.add(bm); glows(scene, '#ffbf66', 1.15, bulbs.map((v) => V3(v.x, v.y - 0.1, v.z)), 0.5);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: '#171a28' })));
  for (const x of [-15.5, 0, 15.5]) box(0.16, 7.4, 0.16, std('#20263a'), x, 3.7, -9.2);
  for (const x of [-15.5, 15.5]) { box(0.16, 7.4, 0.16, std('#20263a'), x, 3.7, 8.8); }

}
function rooftop(k) {
  const { scene, std, box } = k;
  // parapet and fence
  const brick = std('#5a3038'); box(48, 1, 0.5, brick, 0, 0.5, -17.2); box(0.5, 1, 32, brick, -23.8, 0.5, -1); box(0.5, 1, 32, brick, 23.8, 0.5, -1);
  const link = canvasTex(64, 64, (g) => { g.strokeStyle = '#cdd3e0'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); });
  link.wrapS = link.wrapT = THREE.RepeatWrapping; link.repeat.set(24, 6);
  const fm = new THREE.MeshBasicMaterial({ map: link, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(17, 4.2), fm); f.rotation.y = Math.PI / 2; f.position.set(s * 16.8, 2.1, 0); scene.add(f);
    for (let i = -2; i <= 2; i++) box(0.1, 4.3, 0.1, std('#4a5062'), s * 16.8, 2.15, i * 4.25);
  }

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

  strings(k);
}
const flat = (scene, w, d, mat, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
function beach(k) {
  const { scene, std, box, up } = k;
  const grit = canvasTex(256, 256, (g) => { g.fillStyle = '#ecd6a4'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,248,225,.5)' : 'rgba(170,130,80,.22)'; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); } }); grit.wrapS = grit.wrapT = THREE.RepeatWrapping; grit.repeat.set(30, 16);
  flat(scene, 340, 160, std('#ffffff', { map: grit, roughness: 1 }), 0, -0.3, 56);
  flat(scene, 340, 170, std('#1786ab', { roughness: 0.28 }), 0, -0.42, -108); flat(scene, 340, 9, std('#4dbccb', { roughness: 1 }), 0, -0.36, -28);
  const foam = [0, 1, 2].map((i) => { const pts = []; for (let x = -80; x <= 80; x += 1) pts.push(x, 0, Math.sin(x * 0.35 + i * 2) * 0.5, x, 0, Math.sin(x * 0.35 + i * 2) * 0.5 + 0.5 + Math.sin(x * 0.9 + i) * 0.2); const ix = []; for (let j = 0; j < 160; j++) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })); m.position.y = -0.28; scene.add(m); return m; });
  const bark = std('#9a7148', { roughness: 1 }), green = std('#3d9a55', { roughness: 0.8, side: THREE.DoubleSide }), leafG = new THREE.PlaneGeometry(0.75, 3.1, 2, 8); leafG.translate(0, 1.55, 0); { const p = leafG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), u = y / 3.1; p.setXYZ(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, u * 0.88 + 0.12)), y * 0.92, -u * u * 1.9 + Math.abs(p.getX(i)) * -0.4); } leafG.rotateX(Math.PI / 2 - 0.35); leafG.computeVertexNormals(); }
  const palm = (x, z, h, lean) => { const top = new THREE.Vector3(x + lean, h, z), tr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, -0.4, z), new THREE.Vector3(x + lean * 0.15, h * 0.6, z), top), 12, 0.17, 7), bark); tr.castShadow = true; scene.add(tr); for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(leafG, green); l.position.copy(top); l.rotation.y = i / 9 * Math.PI * 2 + rnd() * 0.3; l.castShadow = true; scene.add(l); } };
  for (const [x, z, h, l] of [[-17.6, -11.5, 5, 1.2], [-20.5, -15, 6, -0.8], [-19.5, -3, 5.4, 1], [17.8, -12, 5.2, -1.1], [21, -15.5, 6.2, 0.9], [19.8, -4, 5.6, -1], [-28, -19, 6, 1], [28, -19, 6, -1], [-25, 4, 5.6, 1.4], [25.5, 3, 5.6, -1.4]]) palm(x, z, h, l);
  const shade = (x, z, c) => { box(0.08, 2.4, 0.08, std('#fff8e6'), x, 0.9, z); const u = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.7, 8), std(c, { flatShading: true })); u.position.set(x, 2.3, z); u.castShadow = true; scene.add(u); box(0.8, 0.06, 1.8, std('#fff3d6'), x + 1.3, -0.15, z); };
  shade(-22.5, -8.5, '#e8503a'); shade(23, -9, '#ffd36b'); shade(-30, -14, '#2a9db5'); shade(31, -13, '#e8503a'); shade(-10, -20.5, '#ffd36b'); shade(9, -20.8, '#2a9db5');
  const boats = [[-26, -47, '#e8503a'], [6, -54, '#fff8e6'], [30, -44, '#ffd36b']].map(([x, z, c]) => { const g = new THREE.Group(); g.position.set(x, -0.1, z); scene.add(g); box(3.6, 0.7, 1.2, std('#ffffff'), 0, 0.2, 0, g); box(0.1, 5, 0.1, std('#7a5636'), 0, 2.8, 0, g); const s = new THREE.Shape(); s.moveTo(0.12, 0.9); s.lineTo(0.12, 5.1); s.lineTo(2.1, 0.9); const sail = new THREE.Mesh(new THREE.ShapeGeometry(s), std(c, { side: THREE.DoubleSide })); g.add(sail); return g; });
  strings(k);
  up.tick = (t, dt) => { foam.forEach((f, i) => { f.position.z = -23.2 - i * 2.6 + Math.sin(t * 0.7 + i * 1.7) * 0.7; f.position.x = Math.sin(t * 0.2 + i) * 2; }); boats.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.05; b.position.x += dt * 0.12 * (i % 2 ? -1 : 1); }); };
}
function gym({ scene, std, box, up }) {
  const blocks = canvasTex(256, 256, (g) => { g.fillStyle = '#e9ddc6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d6c7ab'; for (let y = 0; y < 256; y += 32) { g.fillRect(0, y, 256, 3); for (let x = (y / 32 % 2) * 32; x < 256; x += 64) g.fillRect(x, y, 3, 32); } }); blocks.wrapS = blocks.wrapT = THREE.RepeatWrapping; blocks.repeat.set(12, 4.5);
  const wall = std('#ffffff', { map: blocks, roughness: 1 }), red = std('#8a2433');
  box(50, 18, 0.5, wall, 0, 9, -17.6, scene, false); for (const s of [-1, 1]) { box(0.5, 18, 27, wall, s * 24.6, 9, -4.2, scene, false); box(0.1, 1.9, 27, red, s * 24.3, 0.95, -4.2, scene, false); box(0.12, 2.6, 9, std('#2a4a8a'), s * 24.25, 1.6, 0, scene, false); }
  box(49, 0.5, 0.1, red, 0, 3.05, -17.3, scene, false);
  const row = [...TEAMS].sort(() => rnd() - 0.5).slice(0, 14);
  row.forEach((tm, i) => { const tex = canvasTex(256, 200, (g) => { g.fillStyle = tm.main; g.fillRect(0, 0, 256, 200); g.fillStyle = tm.text; g.fillRect(0, 0, 256, 12); g.fillRect(0, 188, 256, 12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 120px "Big Shoulders Display"'; g.fillText(tm.short, 128, 106, 226); }); const b = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.52), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); b.position.set(-21.4 + i * 3.29, 4.25, -17.25); scene.add(b); });
  const glow = new THREE.MeshBasicMaterial({ color: '#fff3cf' }), steel = std('#3a3f4d');
  for (let i = 0; i < 9; i++) box(3.6, 1.8, 0.1, glow, -20.8 + i * 5.2, 9, -17.3, scene, false);
  for (const z of [-13, -5]) { box(49, 0.3, 0.3, steel, 0, 12.5, z, scene, false); box(49, 0.3, 0.3, steel, 0, 13.7, z, scene, false); for (let i = 0; i < 7; i++) { box(0.12, 1.6, 0.12, steel, -18 + i * 6, 12, z, scene, false); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.75, 0.6, 14), steel); l.position.set(-18 + i * 6, 11, z); scene.add(l); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 14), glow); d.position.set(-18 + i * 6, 10.68, z); scene.add(d); } glows(scene, '#ffe2a8', 4.6, Array.from({ length: 7 }, (_, i) => V3(-18 + i * 6, 10.5, z)), 0.4); }
  for (const [x, z] of [[-19.5, -13.5], [19.5, -13.5]]) { box(2.4, 0.12, 1.3, steel, x, 0.35, z); for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), std('#e07a35')); b.position.set(x - 0.75 + (i % 4) * 0.5, i < 4 ? 0.65 : 1.05, z + (i < 4 ? 0 : 0.1)); b.castShadow = true; scene.add(b); } }
  up.tick = null;
}
function snow(k) {
  const { scene, std, box, up } = k, white = std('#f2f8fd', { roughness: 1 }), drift = std('#9db9d8', { roughness: 1 }), pine = std('#24584f', { roughness: 1, flatShading: true }), trunk = std('#4a3326');
  flat(scene, 340, 110, drift, 0, -0.3, 37); const rise = Math.atan(0.2), hill = flat(scene, 340, 120, drift, 0, -0.3 + 60 * Math.sin(rise), -18 - 60 * Math.cos(rise)); hill.rotation.x = -Math.PI / 2 + rise;
  const ground = (z) => (z > -18 ? -0.3 : -0.3 + (-18 - z) * 0.2), N = 90, spots = [];
  for (let i = 0; i < N; i++) { const side = i < 26, x = side ? (rnd() < 0.5 ? -1 : 1) * (20.5 + rnd() * 26) : (rnd() - 0.5) * 120, z = side ? -16 + rnd() * 20 : -21 - rnd() * 55; if (Math.abs(x + 12) < 5 && z > -30) continue; spots.push([x, ground(z), z, 0.8 + rnd() * 0.7]); }
  const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, spots.length * 3); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; }, tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, 1, 6), trunk, spots.length), body = mk(new THREE.ConeGeometry(1, 1.5, 8), pine), cap = mk(new THREE.ConeGeometry(0.74, 0.95, 8), white), o = new THREE.Object3D(); tr.frustumCulled = false; scene.add(tr);
  spots.forEach(([x, y, z, s], i) => { o.rotation.set(0, i, 0); o.position.set(x, y + 0.4 * s, z); o.scale.setScalar(s); o.updateMatrix(); tr.setMatrixAt(i, o.matrix); for (let j = 0; j < 3; j++) { const w = s * (1.45 - j * 0.36); o.scale.set(w, s * 1.15, w); o.position.set(x, y + s * (1.5 + j * 0.95), z); o.updateMatrix(); body.setMatrixAt(i * 3 + j, o.matrix); o.position.y += s * 0.36; o.updateMatrix(); cap.setMatrixAt(i * 3 + j, o.matrix); } });
  const rock = std('#5b7396', { flatShading: true, roughness: 1 });
  for (let i = 0; i < 13; i++) { const x = -132 + i * 22 + (rnd() - 0.5) * 12, h = 42 + rnd() * 34, z = -112 - rnd() * 24, r = 24 + rnd() * 12, turn = rnd() * 3; const a = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rock); a.position.set(x, h / 2 - 4, z); a.rotation.y = turn; const q = 0.42, b = new THREE.Mesh(new THREE.ConeGeometry(r * q * 1.06, h * q, 7), white); b.position.set(x, h - 4 - h * q / 2 + 0.6, z); b.rotation.y = turn; scene.add(a, b); }
  const c = new THREE.Group(); c.position.set(-12, ground(-25) - 0.1, -25); scene.add(c); const log = std('#7a4a2e', { roughness: 1 }), lit = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
  box(6.4, 2.6, 4, log, 0, 1.3, 0, c); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.2, 2, 4, 1), white); roof.rotation.y = Math.PI / 4; roof.scale.set(1.55, 1, 1.1); roof.position.set(0, 3.55, 0); c.add(roof); box(0.7, 2, 0.7, std('#6a6f7a'), 1.8, 4, -0.4, c); for (const x of [-2, 2]) box(1.2, 1, 0.1, lit, x, 1.5, 2.03, c, false); box(1, 1.9, 0.1, std('#4a2c1c'), 0, 0.95, 2.03, c, false);
  for (const s of [-1, 1]) for (const z of [-7.5, 0, 7.5]) { box(0.14, 3.6, 0.14, std('#2a3850'), s * 17.2, 1.7, z); const l = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), lit); l.position.set(s * 17.2, 3.65, z); scene.add(l); }
  glows(scene, '#ffc870', 3.4, [-1, 1].flatMap((s) => [-7.5, 0, 7.5].map((z) => V3(s * 17.2, 3.65, z))), 0.7); glows(scene, '#ffb45a', 5, [V3(-14, ground(-25) + 1.4, -22.7), V3(-10, ground(-25) + 1.4, -22.7)], 0.5);
  const F = 900, pos = new Float32Array(F * 3), sp = []; for (let i = 0; i < F; i++) { pos[i * 3] = (rnd() - 0.5) * 60; pos[i * 3 + 1] = rnd() * 16; pos[i * 3 + 2] = -32 + rnd() * 42; sp.push(0.9 + rnd()); }
  const fg = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(pos, 3); fg.setAttribute('position', at); const fl = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.11, transparent: true, opacity: 0.85, depthWrite: false })); fl.frustumCulled = false; scene.add(fl);
  up.tick = (t, dt) => { for (let i = 0; i < F; i++) { pos[i * 3 + 1] -= sp[i] * dt; pos[i * 3] += Math.sin(t + i) * dt * 0.3; if (pos[i * 3 + 1] < -0.2) pos[i * 3 + 1] = 16; } at.needsUpdate = true; };
}

function lamps({ scene, box, std }, color, glow) { // four corner lamp posts
  const lit = new THREE.MeshBasicMaterial({ color }), post = std('#262b3c', { metalness: 0.4, roughness: 0.4 }), at = [];
  for (const s of [-1, 1]) for (const z of [-9.4, 8.8]) { box(0.18, 7.2, 0.18, post, s * 17, 3.6, z); box(1.5, 0.16, 0.6, post, s * 16.4, 7.2, z); box(1.3, 0.06, 0.45, lit, s * 16.3, 7.1, z, scene, false); at.push(V3(s * 16.3, 6.95, z)); }
  glows(scene, glow, 4.2, at, 0.6);
}
function space(k) {
  const { scene, std, box, up } = k, neon = new THREE.MeshBasicMaterial({ color: '#58e8ff' }), pink = new THREE.MeshBasicMaterial({ color: '#ff5fd2' });
  for (const s of [-1, 1]) { box(0.12, 0.12, 33, s > 0 ? pink : neon, s * 24, 0.02, -1, scene, false); box(48, 0.12, 0.12, neon, 0, 0.02, -1 + s * 16.5, scene, false); box(0.1, 1.1, 26, std('#7fd8ff', { transparent: true, opacity: 0.16, roughness: 0.1 }), s * 17.6, 0.55, 0, scene, false); box(0.12, 0.08, 26, s > 0 ? pink : neon, s * 17.6, 1.12, 0, scene, false); }
  glows(scene, '#58e8ff', 2.6, Array.from({ length: 25 }, (_, i) => V3(-24 + i * 2, 0.05, -17.5)), 0.3);
  // a ringed planet and its moons, low behind the stands where the camera looks
  const stripes = canvasTex(64, 256, (g) => { for (let y = 0; y < 256; y++) { const v = Math.sin(y * 0.09) * 0.5 + Math.sin(y * 0.031 + 1) * 0.5; g.fillStyle = `hsl(${24 + v * 16},${68 + v * 12}%,${52 + v * 14}%)`; g.fillRect(0, y, 64, 1); } });
  const planet = new THREE.Mesh(new THREE.SphereGeometry(19, 48, 32), new THREE.MeshStandardMaterial({ map: stripes, roughness: 1, fog: false, emissive: '#ff9a5a', emissiveMap: stripes, emissiveIntensity: 0.3 })); planet.position.set(-34, -14, -84); planet.rotation.z = 0.35; scene.add(planet);
  const band = canvasTex(256, 4, (g) => { for (let x = 0; x < 256; x++) { g.fillStyle = `rgba(255,${200 + Math.sin(x * 0.3) * 30},170,${0.25 + 0.55 * Math.abs(Math.sin(x * 0.11))})`; g.fillRect(x, 0, 1, 4); } }), rg = new THREE.RingGeometry(24, 36, 96, 1), uv = rg.attributes.uv, ps = rg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.hypot(ps.getX(i), ps.getY(i)) - 24) / 12, 0.5);
  const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: band, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); ring.position.copy(planet.position); ring.rotation.set(-1.25, 0.3, 0); scene.add(ring);
  const moon = (r, x, y, z, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), std(c, { roughness: 1, fog: false })); m.position.set(x, y, z); scene.add(m); return m; }; moon(6, 38, -6, -72, '#8fa8d8'); moon(2.6, 20, -3, -56, '#d8c4e8');
  const N = 60, o = new THREE.Object3D(), rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std('#8a7fa8', { flatShading: true, roughness: 1, fog: false }), N); rocks.frustumCulled = false; scene.add(rocks);
  const spots = Array.from({ length: N }, (_, i) => ({ x: i < 40 ? (rnd() - 0.5) * 110 : (rnd() < 0.5 ? -1 : 1) * (28 + rnd() * 14), y: -7 + rnd() * 13, z: i < 40 ? -28 - rnd() * 42 : -14 + rnd() * 18, s: 0.35 + rnd() * 1.3, r: rnd() * 6 }));
  up.tick = (t) => { spots.forEach((a, i) => { o.position.set(a.x, a.y + Math.sin(t * 0.4 + a.r) * 0.5, a.z); o.rotation.set(t * 0.1 + a.r, t * 0.14 + a.r, 0); o.scale.set(a.s, a.s * 0.75, a.s * 0.9); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix); }); rocks.instanceMatrix.needsUpdate = true; planet.rotation.y = t * 0.02; };
  up.tick(0); lamps(k, '#d8f6ff', '#58c8ff');
}
function volcano(k) {
  const { scene, std, box, up } = k;
  const lava = canvasTex(512, 512, (g) => { g.fillStyle = '#ff7a1e'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 60; i++) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 40); q.addColorStop(0, 'rgba(255,225,110,.8)'); q.addColorStop(1, 'rgba(255,120,20,0)'); g.save(); g.translate(rnd() * 512, rnd() * 512); g.fillStyle = q; g.fillRect(-40, -40, 80, 80); g.restore(); } for (let i = 0; i < 90; i++) { const x = rnd() * 512, y = rnd() * 512, s = 16 + rnd() * 34; g.fillStyle = ['#3a1512', '#4d1c14', '#2b1012'][i % 3]; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.beginPath(); for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283, r = s * (0.75 + ((i * 7 + j * 13) % 10) / 25); g.lineTo(x + dx + Math.cos(a) * r, y + dy + Math.sin(a) * r * 0.75); } g.fill(); } } });
  lava.wrapS = lava.wrapT = THREE.RepeatWrapping; lava.repeat.set(16, 9); const sea = flat(scene, 340, 190, new THREE.MeshBasicMaterial({ map: lava }), 0, -2.2, -40);
  const rock = std('#3b2c30', { flatShading: true, roughness: 1 }), N = 80, rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rock, N), o = new THREE.Object3D(); rocks.frustumCulled = false; rocks.castShadow = true; scene.add(rocks);
  for (let i = 0; i < N; i++) { const side = i < 36, x = side ? (rnd() < 0.5 ? -1 : 1) * (25 + rnd() * 20) : (rnd() - 0.5) * 100, z = side ? -16 + rnd() * 22 : -20 - rnd() * 40, s = 0.7 + rnd() * 2.1; o.position.set(x, -2 + s * 0.25, z); o.rotation.set(rnd() * 3, rnd() * 3, 0); o.scale.set(s, s * (0.7 + rnd() * 1.1), s); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix); }
  const cone = (x, z, r, h, top) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(top, r, h, 13, 1), rock); m.position.set(x, h / 2 - 3, z); scene.add(m); const c = new THREE.Mesh(new THREE.CylinderGeometry(top * 0.92, top * 0.92, 0.4, 13), new THREE.MeshBasicMaterial({ color: '#ffb03a', fog: false })); c.position.set(x, h - 2.9, z); scene.add(c); for (let i = 0; i < 4; i++) { const a = 0.9 + i * 0.45, pts = []; for (let j = 0; j <= 8; j++) { const t = j / 8, q = top + (r - top) * t; pts.push(V3(x + Math.cos(a + Math.sin(j * 1.7 + i) * 0.05) * (q + 0.15), h - 3 - h * t, z + Math.sin(a + Math.sin(j * 1.7 + i) * 0.05) * (q + 0.15))); } const f = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r * 0.022, 6), new THREE.MeshBasicMaterial({ color: '#ff7a22', fog: false })); scene.add(f); } glows(scene, '#ff7a2a', r * 2, [V3(x, h, z)], 0.7); };
  cone(-22, -74, 26, 30, 5); cone(40, -96, 32, 36, 6);
  glows(scene, '#ff6a1c', 13, Array.from({ length: 16 }, (_, i) => V3(-60 + i * 8, -2, -23 - (i % 3) * 7)), 0.3);
  const F = 260, pos = new Float32Array(F * 3), sp = []; for (let i = 0; i < F; i++) { pos[i * 3] = (rnd() - 0.5) * 70; pos[i * 3 + 1] = -2 + rnd() * 15; pos[i * 3 + 2] = -34 + rnd() * 30 - 2; sp.push(0.6 + rnd() * 1.5); }
  const eg = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(pos, 3); eg.setAttribute('position', at); const em = new THREE.Points(eg, new THREE.PointsMaterial({ color: '#ffa04a', size: 0.28, map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); em.frustumCulled = false; scene.add(em);
  box(48.4, 0.5, 0.5, std('#2a2024'), 0, 0.2, -17.4); for (const s of [-1, 1]) box(0.5, 0.5, 33, std('#2a2024'), s * 24, 0.2, -1);
  up.tick = (t, dt) => { lava.offset.set(t * 0.006, t * 0.01); sea.material.color.setScalar(0.92 + Math.sin(t * 1.3) * 0.08); for (let i = 0; i < F; i++) { pos[i * 3 + 1] += sp[i] * dt; pos[i * 3] += Math.sin(t * 1.4 + i) * dt * 0.5; if (pos[i * 3 + 1] > 14) pos[i * 3 + 1] = -2; } at.needsUpdate = true; };
  lamps(k, '#ffd9a0', '#ff9a4a');
}
function arena(k) {
  const { scene, std, box, up } = k;
  // thousands of fans in the upper stands, painted once
  const crowd = canvasTex(1024, 256, (g) => { g.fillStyle = '#10131f'; g.fillRect(0, 0, 1024, 256); const c = ['#2f58b8', '#c9ced8', '#8a2f3a', '#3a4258', '#d8a24a', '#5a6480', '#23304f']; for (let r = 0; r < 12; r++) for (let i = 0; i < 86; i++) { const x = i * 12 + (r % 2) * 6, y = 10 + r * 21; g.fillStyle = c[Math.floor(rnd() * 7)]; g.fillRect(x, y + 7, 9, 11); g.fillStyle = ['#e7b998', '#8d5a3b', '#5b3825', '#c98d66'][Math.floor(rnd() * 4)]; g.beginPath(); g.arc(x + 4.5, y + 3, 3.4, 0, 7); g.fill(); } for (let r = 0; r < 12; r++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, r * 21 + 28, 1024, 3); } }); crowd.wrapS = THREE.RepeatWrapping; crowd.repeat.set(2.6, 1);
  const side = crowd.clone(); side.repeat.set(1.5, 1); side.needsUpdate = true; const seats = (map) => new THREE.MeshStandardMaterial({ map, roughness: 1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.2 });
  const stand = (w, d, x, y, z, ry, map) => { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), seats(map)); p.rotation.x = -0.72; g.add(p); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); };
  stand(74, 15, 0, 9.6, -24.5, 0, crowd); for (const s of [-1, 1]) stand(44, 13, s * 27.5, 6.6, -2, -s * Math.PI / 2, side);
  const led = canvasTex(1024, 32, (g) => { g.fillStyle = '#0d2a6e'; g.fillRect(0, 0, 1024, 32); g.fillStyle = '#ffffff'; g.font = '900 26px "Big Shoulders Display"'; g.textBaseline = 'middle'; for (let i = 0; i < 5; i++) { g.fillText('MEGA SPORTS', 20 + i * 205, 17); g.fillStyle = '#f2b63c'; g.fillRect(140 + i * 205, 13, 50, 7); g.fillStyle = '#ffffff'; } }); led.wrapS = THREE.RepeatWrapping; led.repeat.set(2, 1);
  const board = new THREE.MeshBasicMaterial({ map: led }); box(60, 0.9, 0.2, board, 0, 4, -17.6, scene, false); box(48, 3.4, 0.3, std('#161a28'), 0, 1.8, -17.8); for (const s of [-1, 1]) { box(0.2, 0.9, 34, new THREE.MeshBasicMaterial({ color: '#2a5ad8' }), s * 21.6, 1.7, -2, scene, false); box(0.4, 1.3, 34, std('#161a28'), s * 21.8, 0.65, -2); }
  // the big screen over centre court
  box(7, 3.4, 4, std('#12151f'), 0, 14.5, -5, scene, false); box(6.4, 2.6, 0.1, new THREE.MeshBasicMaterial({ color: '#2f6be8' }), 0, 14.5, -2.95, scene, false);
  const spots = [], beam = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.045, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), rig = std('#2a3044'); box(44, 0.3, 0.3, rig, 0, 15, -12, scene, false);
  for (let i = 0; i < 7; i++) { const x = -18 + i * 6; spots.push(V3(x, 14.6, -12)); const c = new THREE.Mesh(new THREE.ConeGeometry(3.2, 15, 20, 1, true), beam); c.position.set(x * 0.86, 7.4, -9.5); c.rotation.x = -0.32; scene.add(c); } glows(scene, '#dfe9ff', 5, spots, 0.8);
  const flashes = Array.from({ length: 5 }, () => glows(scene, '#ffffff', 2.2, [V3(0, 0, 0)], 0)); let next = 0, n = 0; up.tick = (t, dt) => { led.offset.x = t * 0.03; for (const f of flashes) f.material.opacity = Math.max(0, f.material.opacity - dt * 5); next -= dt; if (next < 0) { next = 0.12 + Math.random() * (up.hype > 0.2 ? 0.1 : 0.7); const f = flashes[n++ % 5], u = Math.random(); f.position.set((Math.random() - 0.5) * 60, 5.2 + u * 8.5, -20.2 - u * 8.5); f.material.opacity = 1; } };
}
function canyon(k) {
  const { scene, std, box, up } = k, sand = canvasTex(256, 256, (g) => { g.fillStyle = '#dc9a62'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 8) { g.strokeStyle = `rgba(${y % 16 ? '255,215,160' : '150,85,50'},.2)`; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x / 256 * 6.283 * 2) * 4); g.stroke(); } }); sand.wrapS = sand.wrapT = THREE.RepeatWrapping; sand.repeat.set(26, 16); flat(scene, 340, 200, std('#ffffff', { map: sand, roughness: 1 }), 0, -0.4, -30);
  const strata = canvasTex(16, 256, (g) => { let y = 0; while (y < 256) { const h = 8 + rnd() * 22; g.fillStyle = ['#b5522f', '#c96a3c', '#9c4328', '#dc8a55', '#a84a2c'][Math.floor(rnd() * 5)]; g.fillRect(0, y, 16, h + 1); y += h; } }); const rock = std('#ffffff', { map: strata, roughness: 1, flatShading: true });
  const mesa = (x, z, r, h) => { let y = -1; for (const [q, u] of [[1.25, 0.32], [1, 0.45], [0.86, 0.23]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * q * 0.92, r * q, h * u, 9), rock); m.position.set(x, y + h * u / 2, z); m.rotation.y = x + q; scene.add(m); y += h * u; } };
  for (const [x, z, r, h] of [[-34, -52, 9, 17], [-12, -66, 7, 21], [10, -58, 5, 13], [32, -50, 10, 19], [58, -70, 13, 25], [-62, -74, 14, 27], [-46, -24, 6, 9], [46, -22, 6, 10], [24, -84, 12, 28]]) mesa(x, z, r, h);
  const green = std('#4f8a4c', { roughness: 0.9 }), cactus = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, -0.4, z); g.scale.setScalar(s); scene.add(g); const c = (r, l, px, py, rz = 0) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 5, 10), green); m.position.set(px, py, 0); m.rotation.z = rz; m.castShadow = true; g.add(m); }; c(0.3, 2.6, 0, 1.5); c(0.2, 0.5, 0.5, 1.5, Math.PI / 2); c(0.2, 0.9, 0.8, 2); c(0.18, 0.4, -0.45, 1.1, Math.PI / 2); c(0.18, 0.7, -0.7, 1.5); };
  for (const [x, z, s] of [[-19.5, -13, 1.2], [20.5, -14.5, 1.4], [-27, -19, 1.5], [27.5, -7, 1.1], [-26.5, -3, 1.2], [9, -24, 1.3], [-7, -27, 1.5], [33, -22, 1.4], [-38, -14, 1.3]]) cactus(x, z, s);
  const N = 46, o = new THREE.Object3D(), stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), std('#b5653f', { flatShading: true, roughness: 1 }), N); stones.castShadow = true; stones.frustumCulled = false; scene.add(stones); for (let i = 0; i < N; i++) { const side = i < 20, s = 0.3 + rnd() * 0.9; o.position.set(side ? (rnd() < 0.5 ? -1 : 1) * (25 + rnd() * 18) : (rnd() - 0.5) * 90, -0.3, side ? -14 + rnd() * 20 : -20 - rnd() * 24); o.rotation.set(rnd() * 3, rnd() * 3, 0); o.scale.set(s * 1.3, s * 0.8, s); o.updateMatrix(); stones.setMatrixAt(i, o.matrix); }
  strings(k); up.tick = null;
}
