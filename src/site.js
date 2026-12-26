// The website: a live game at the top, plus the real players and teams from the game's own data.
import * as THREE from 'three';
import { ROSTER, VIPS, TEAMS, rivals, teamById } from './roster.js';
import { Sim } from './sim.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCourt, MAPS } from './court.js';
import { Figure, makeBall } from './figure.js';

const $ = (id) => document.getElementById(id), pick = (a) => a[Math.floor(Math.random() * a.length)];
$('share').onclick = async () => { const b = $('share'), u = location.origin; try { await navigator.clipboard.writeText(u); b.textContent = 'Link copied'; } catch { b.textContent = u.replace('https://', ''); } };
for (const t of TEAMS) { const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); d.style.cssText = `background:${t.main};color:${t.text}`; b.textContent = t.name; s.textContent = t.perk; d.append(b, s); $('wall').append(d); }
const LABEL = { three: 'Threes', mid: 'Mid-range', fin: 'Finishing', spd: 'Speed', hnd: 'Handles', def: 'Defense', reb: 'Rebounds' }, KIT = ['lvn', 'glacier', 'ric', 'chs', 'iron', 'dusk', 'sea', 'ever'];
const cards = ROSTER.map((d) => {
  const top = Object.entries(d.r).sort((a, b) => b[1] - a[1])[0], c = document.createElement('article'), cv = document.createElement('canvas'), h = document.createElement('h3'), a = document.createElement('p'), p = document.createElement('p');
  cv.width = 480; cv.height = 504; cv.setAttribute('aria-hidden', 'true'); h.textContent = d.name; a.className = 'best'; a.textContent = `${d.role}, ${LABEL[top[0]]} ${top[1]}`; p.textContent = d.blurb; c.append(cv, h, a, p); $('squad').append(c); return cv;
});
const vipCards = VIPS.map((d) => { const f = document.createElement('figure'), cv = document.createElement('canvas'), n = document.createElement('b'), s = document.createElement('span'); cv.width = 480; cv.height = 504; cv.setAttribute('aria-hidden', 'true'); n.textContent = d.name; s.textContent = d.role; f.append(cv, n, s); $('vips').append(f); return cv; });
// Nobody is sent to checkout until payments can reach accounts.
fetch('/api/account').then((r) => r.json()).catch(() => ({})).then((r) => { if (r.pay) return; const b = $('getu'); b.removeAttribute('href'); b.setAttribute('aria-disabled', 'true'); b.textContent = 'Opening soon'; });
await Promise.all(['800', '900'].map((w) => document.fonts.load(`${w} 40px "Big Shoulders Display"`))).catch(() => {});
const idle = { x: 0, y: 0, z: 0, vx: 0, vz: 0, state: 'move', t: 0, side: -1, sideV: -1, phase: 0, passT: 0 };

function portraits() {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(480, 504); r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 480 / 504, 0.1, 20), l = new THREE.DirectionalLight('#fff', 2.8); s.add(new THREE.HemisphereLight('#ffe8d2', '#6a7290', 2.3), l); l.position.set(2, 3, 4);
  [...ROSTER, ...VIPS].forEach((d, i) => {
    const t = teamById(KIT[i % 8]), f = new Figure(d, t), b = makeBall(); s.background = new THREE.Color(['#f2b63c', '#0f6f73', '#c4583f', '#2b3350'][i > 7 ? 1 + (i % 3) : (i + (i > 3 ? 2 : 0)) % 4]); s.add(f.root, b);
    const at = { x: -0.1, y: 1.12 * f.s, z: 0.42 }; for (let k = 0; k < 30; k++) f.update({ ...idle, heading: i % 2 ? -0.35 : 0.35, state: 'jump', y: 0 }, { ball: at, hasBall: true }, 0.05, 0);
    b.position.set(at.x * Math.cos(0.35) + (i % 2 ? -1 : 1) * at.z * Math.sin(0.35), at.y, at.z * Math.cos(0.35)); f.update({ ...idle, heading: i % 2 ? -0.35 : 0.35, state: 'jump', y: 0 }, { ball: b.position, hasBall: true }, 1, 0); f.head.rotation.x = 0;
    c.position.set(0, 1.5 * f.s, 3.5); c.lookAt(0, 1.4 * f.s, 0); r.render(s, c); [...cards, ...vipCards][i].getContext('2d').drawImage(r.domElement, 0, 0); f.dispose(); s.remove(b);
  });
  r.dispose(); r.forceContextLoss();
}

function live() {
  const cv = $('live'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 2, 0.1, 400), ball = makeBall(); scene.add(ball); { const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.32; pm.dispose(); }
  let court, sim, figs = [], sides, acc = 0, t = 0, x = 0, last = 0, seen = true;
  const start = () => {
    figs.forEach((f) => f.dispose()); court?.dispose(); court = buildCourt(scene, pick(Object.keys(MAPS))); const a = pick(TEAMS), ids = ROSTER.map((p) => p.id).sort(() => Math.random() - 0.5); sides = [a, pick(rivals(a))]; court.setHome(a);
    sim = new Sim({ home: ids.slice(0, 3), away: ids.slice(3, 6), boosts: sides.map((k) => k.stat), quarter: 120, demo: true }); figs = sim.players.map((p) => { const f = new Figure(p.d, sides[p.team]); scene.add(f.root); return f; });
  };
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const step = (dt) => {
    t += dt; acc += dt; while (acc >= 1 / 120) { sim.step(1 / 120); acc -= 1 / 120; }
    for (const e of sim.events.splice(0)) if (e.type === 'score') { court.hoops[e.team === 0 ? 1 : 0].swish = 1; court.hype = 1; figs[sim.players.indexOf(e.p)].cheer = 1.5; }
    if (sim.phase === 'over') start(); const b = sim.ball;
    sim.players.forEach((p, i) => figs[i].update(p, { ball: b, hasBall: b.holder === p, phase: sim.phase, defending: p.state === 'move' && b.holder && b.holder.team !== p.team && Math.hypot(b.holder.x - p.x, b.holder.z - p.z) < 3.6, catching: b.pass && b.pass.to === p }, dt, t));
    ball.position.set(b.x, b.y, b.z); ball.rotation.x += dt * 6; court.update(t, dt); x += (Math.max(-7.5, Math.min(7.5, b.x + sim.dir(sim.poss) * 1.5)) - x) * Math.min(1, dt * 2.4);
  };
  const draw = () => { const k = Math.max(1, Math.min(2, 1.9 / cam.aspect)); cam.position.set(x * 0.86, 5.6 * k, 17.5 * k); cam.lookAt(x, 1.7, -0.6); r.render(scene, cam); const s = `${sides[0].name} ${sim.score[0]}, ${sides[1].name} ${sim.score[1]}`; if ($('lscore').textContent !== s) $('lscore').textContent = s; };
  start(); size(); for (let i = 0; i < 240; i++) step(1 / 60); draw();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; addEventListener('resize', () => { size(); draw(); }); if (still) return;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(cv);
  const frame = (n) => { requestAnimationFrame(frame); const dt = Math.min(0.05, (n - last) / 1000 || 0.016); last = n; if (seen) { step(dt); draw(); } }; requestAnimationFrame(frame);
}
try { portraits(); live(); } catch { document.querySelector('.court').hidden = true; cards.forEach((c) => c.remove()); }
