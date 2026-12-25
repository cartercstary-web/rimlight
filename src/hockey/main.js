import * as cloud from '../cloud.js';
import '@fontsource/big-shoulders-display/latin-800.css'; import '@fontsource/big-shoulders-display/latin-900.css';
import '@fontsource/barlow/latin-500.css'; import '@fontsource/barlow/latin-600.css'; import '@fontsource/barlow/latin-700.css';
import '../style.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ROSTER, STARS, ADMIN, TEAMS, byId, setCustom, teamById, rivals } from '../roster.js';
import { clean, toPlayer } from '../custom.js';
import { SKINS, wallet, reward, buy, sign, wear, skinById } from '../skins.js';
import { checkCode } from '../unlock.js';
import { initAudio, sfx, setMuted, isMuted, suspend } from '../audio.js';
import { Hockey, METER, IDEAL, GX, HL, hockeyStats, roleOf, LABEL, TEAM_STAT } from './sim.js';
import { Skater, makePuck } from './skater.js';
import { buildRink, MAPS } from './rink.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KEYS = [['W A S D', 'Skate'], ['E', 'Shoot. Hold, then let go in the green. Without the puck: body check'], ['R', 'Pass toward the way you are skating. Without the puck: poke it away'], ['Q', 'Deke around someone. On defense: switch player'], ['Shift', 'Sprint'], ['Mouse', 'Right-click also shoots, left-click also passes'], ['Esc or P', 'Pause'], ['F', 'Full screen on or off'], ['M', 'Sound on or off']];
const TOUCH_KEYS = [['Stick', 'Skate. Push past the ring to sprint'], ['Shoot', 'Hold, then let go in the green'], ['Pass', 'Passes the way you are skating'], ['Deke', 'Slip around someone'], ['Hit', 'Without the puck: body check'], ['Poke', 'Without the puck: knock it away'], ['Switch', 'On defense: change player']];
const touch = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); document.body.classList.toggle('touch', touch);
document.querySelector('.keys').innerHTML = (touch ? TOUCH_KEYS : KEYS).map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('');

// Your choices, coins, skins and players are the same ones basketball uses.
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
const was = load('rimlight') || {}; { const x = load('rimlight-me'); if (x) setCustom('me', toPlayer(clean(x), 'me')); }
const code = (() => { try { return localStorage.getItem('rimlight-code'); } catch { return null; } })(); let unlocked = 0, checking = !!(code || cloud.who?.admin), purse;
function readPurse() { purse = wallet(load('rimlight-shop') || purse); if (unlocked > 1) { purse.owned = SKINS.map((s) => s.id); purse.stars = STARS.map((s) => s.id); purse.coins = Math.max(purse.coins, 1e9); } else if (!checking && purse.coins >= 1e9) purse.coins %= 1e9; return purse; }
const showCoins = () => document.querySelectorAll('.coins').forEach((e) => (e.textContent = `${purse.coins.toLocaleString('en-US')} coins`)), savePurse = () => { store('rimlight-shop', purse); showCoins(); };
readPurse(); showCoins();
const has = (id) => ROSTER.some((p) => p.id === id) || (id === 'me' && !!byId('me')) || (id === 'admin' ? unlocked > 0 : purse.stars.includes(id)), worn = (id) => purse.wear[id] || 'classic';
const opt = { pick: has(was.pick) ? was.pick : 'rook', team: teamById(was.team) ? was.team : 'tide', map: Object.hasOwn(MAPS, was.map) ? was.map : 'rooftop', difficulty: ['rookie', 'pro', 'legend'].includes(was.difficulty) ? was.difficulty : 'rookie', quarter: [60, 120, 180].includes(was.quarter) ? was.quarter : 60, mates: Array.isArray(was.mates) ? was.mates.filter((x) => typeof x === 'string').slice(0, 2) : [], foe: 'bot' };
const save = () => { const { foe, ...rest } = opt; store('rimlight', { ...(load('rimlight') || {}), ...rest }); }, chosen = () => opt.mates.filter((id) => has(id) && id !== opt.pick);
const everyone = () => [...(unlocked ? [ADMIN] : []), ...(byId('me') ? [byId('me')] : []), ...ROSTER, ...STARS.filter((s) => purse.stars.includes(s.id)), ...STARS.filter((s) => !purse.stars.includes(s.id))];

await Promise.all(['800', '900'].map((w) => document.fonts.load(`${w} 40px "Big Shoulders Display"`))).catch(() => {});
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('card').textContent = 'This game needs WebGL. Turn on hardware acceleration in your browser settings, then reload.'; throw e; }
renderer.debug.checkShaderErrors = import.meta.env.DEV; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.94;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 400); { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.42; pm.dispose(); }
let rink = buildRink(scene, opt.map, teamById(opt.team)), rinkKey = [opt.map, opt.team].join(); function setRink(map, tm) { const k = [map, tm.id].join(); if (k === rinkKey) return; if (rinkKey.split(',')[0] === map) rink.setTeam(tm); else { rink.dispose(); rink = buildRink(scene, map, tm); } rinkKey = k; }
const puck = makePuck(), flat = (a, b, color, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; scene.add(m); return m; }; scene.add(puck);
const ring = flat(0.5, 0.64, '#ff9d1f', 0.95), passRing = flat(0.4, 0.46, '#1c4fa8', 0.85), halo = flat(0.17, 0.24, '#e0342f', 0.8);
const trail = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1 * (1 - i / 16), 10, 8), new THREE.MeshBasicMaterial({ color: '#3f7fe0', transparent: true, opacity: 0.4 * (1 - i / 14), depthWrite: false })); m.visible = false; scene.add(m); return m; }); let trailPts = [];
// Snow thrown up by hard stops and shots
const SN = 160, snow = new Float32Array(SN * 3).fill(-9), snowV = Array.from({ length: SN }, () => [0, 0, 0, 0]); let snowI = 0; const snowG = new THREE.BufferGeometry(); snowG.setAttribute('position', new THREE.BufferAttribute(snow, 3)); const snowP = new THREE.Points(snowG, new THREE.PointsMaterial({ color: '#ffffff', size: 0.075, transparent: true, opacity: 0.9, depthWrite: false })); snowP.frustumCulled = false; scene.add(snowP);
const spray = (x, z, vx, vz, n) => { for (let i = 0; i < n; i++) { const j = snowI++ % SN; snow.set([x, 0.05, z], j * 3); snowV[j] = [vx * 0.5 + (Math.random() - 0.5) * 2, 0.8 + Math.random() * 1.8, vz * 0.5 + (Math.random() - 0.5) * 2, 0.6]; } };

let mode = 'select', viewW = innerWidth, viewH = innerHeight; const dpr = Math.min(devicePixelRatio, touch ? 1.5 : 2);
function size() { let top = 0, end = innerHeight, left = 0, right = innerWidth; if (mode === 'play' || mode === 'pause') { const b = $('botbar').getBoundingClientRect(); top = $('topbar').offsetHeight; end = b.top; left = b.left; right = b.right; } viewW = Math.max(80, Math.round(right - left)); viewH = Math.max(80, Math.round(end - top)); for (const id of ['gl', 'world']) Object.assign($(id).style, { left: `${left}px`, width: `${viewW}px`, top: `${top}px`, height: `${viewH}px`, bottom: 'auto' }); renderer.setPixelRatio(dpr); renderer.setSize(viewW, viewH, false); cam.aspect = viewW / viewH; cam.updateProjectionMatrix(); }
addEventListener('resize', size);

let sim, figs = [], sides = [], watching = false, show, showId, acc = 0, slow = 0, shake = 0, gradeT = 0, gradeAt = new THREE.Vector3(), endT = 0, callT = 0;
const showP = { x: 0, y: 0, z: 0, vx: 0, vz: 0, heading: 0.35, state: 'skate', t: 0, side: 1, passT: 0, deke: 0 }, shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function newGame(watch) {
  watching = watch; figs.forEach((f) => f.dispose()); const pals = chosen(), rest = shuffle(ROSTER.map((p) => p.id).filter((id) => id !== opt.pick && !pals.includes(id))), home = [opt.pick, ...pals, ...rest.splice(0, 2 - pals.length)], mine = teamById(opt.team); sides = [mine, shuffle([...rivals(mine)])[0]]; setRink(opt.map, mine);
  sim = new Hockey({ home, away: rest.slice(0, 3), boosts: sides.map((x) => x.stat), difficulty: opt.difficulty, period: opt.quarter, demo: watch, elite: unlocked > 1 }); // super teammates are only for the owner
  figs = sim.players.map((p) => { const f = new Skater(p.d, sides[p.team], p.team || p.goalie ? undefined : worn(p.d.id), !!p.goalie); scene.add(f.root); return f; }); trailPts = []; acc = slow = endT = gradeT = callT = 0; $('call').classList.remove('on'); camX = 0;
  sides.forEach((x, i) => { const e = document.querySelector(`.t${i}`); e.style.background = x.main; e.style.color = x.text; e.querySelector('span').textContent = x.short; });
}
function setMode(m) {
  mode = m; document.body.classList.toggle('watching', watching && m !== 'select'); for (const id of ['select', 'pause', 'over']) $(id).hidden = id !== m; $('hud').hidden = m !== 'play' && m !== 'pause'; if (m === 'play') document.activeElement?.blur(); const sel = m === 'select'; figs.forEach((f) => (f.root.visible = !sel)); if (show) show.root.visible = sel; for (const o of [puck, ring, passRing, halo]) o.visible = !sel; if (sel) trail.forEach((x) => (x.visible = false)); $('world').hidden = m !== 'play'; clearInput(); size(); suspend(m === 'pause'); if (m === 'pause') $('resume').focus(); if (m === 'over') $('again').focus();
}

// ---------- pick screen ----------
let stripFor = '', tab = 'players', ask = null, said = '';
const pic = new Map(); let shooter = null;
function drawPics(jobs) { // small pictures, drawn a few at a time so the page never freezes
  const W = 200, H = 136; drawPics.id = (drawPics.id || 0) + 1; const me = drawPics.id; if (!shooter) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.debug.checkShaderErrors = false; r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, W / H, 0.1, 20), l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(2, 3, 4); s.add(new THREE.HemisphereLight('#e2ecff', '#4a5270', 2), l); shooter = { r, s, c }; }
  const next = () => { if (me !== drawPics.id || mode !== 'select') return; for (let n = 0; n < 2 && jobs.length; n++) { const [key, d, tm, skin, cv] = jobs.shift(); if (!pic.has(key)) { const f = new Skater(d, tm, skin), { r, s, c } = shooter, p = { ...showP, heading: 0.3 }; s.add(f.root); for (let i = 0; i < 20; i++) f.update(p, { hasBall: true }, 0.05, 0); const y = 1.6 * f.s; c.position.set(0, y, 3); c.lookAt(0, y, 0); r.render(s, c); const k = document.createElement('canvas'); k.width = W; k.height = H; k.getContext('2d').drawImage(r.domElement, 0, 0); f.dispose(); pic.set(key, k); } cv.getContext('2d').drawImage(pic.get(key), 0, 0); } if (jobs.length) setTimeout(next, 0); }; setTimeout(next, 30);
}
function renderStrip() {
  const tm = teamById(opt.team), now = chosen(), jobs = [], box = $('roster'), at = box.scrollLeft; document.querySelectorAll('#picks button').forEach((b) => { b.classList.toggle('on', b.dataset.v === tab); b.setAttribute('aria-pressed', b.dataset.v === tab); });
  const list = tab === 'skins' ? [...SKINS].sort((a, b) => purse.owned.includes(b.id) - purse.owned.includes(a.id)) : everyone().filter((p) => tab === 'players' || (p.id !== opt.pick && has(p.id)));
  box.replaceChildren(...list.map((x) => {
    const b = document.createElement('button'), cv = document.createElement('canvas'), t = document.createElement('small'), own = tab === 'skins' ? purse.owned.includes(x.id) : has(x.id), on = tab === 'skins' ? worn(opt.pick) === x.id : tab === 'mates' ? now.includes(x.id) : opt.pick === x.id; cv.width = 200; cv.height = 136; b.append(cv, tab === 'skins' ? x.name : x.name.split(' ')[0], t); b.setAttribute('aria-checked', on); b.setAttribute('role', tab === 'mates' ? 'checkbox' : 'radio'); b.classList.toggle('off', !own);
    t.textContent = ask === x.id && !own ? (x.prize ? 'Win a season' : purse.coins >= x.price ? 'Press to buy' : `Need ${(x.price - purse.coins).toLocaleString('en-US')} more`) : !own ? (x.prize ? 'Season prize' : `${x.price} coins`) : on ? (tab === 'skins' ? 'Wearing' : tab === 'mates' ? 'On your team' : 'Playing') : tab === 'mates' ? 'Pick' : 'Unlocked';
    b.onclick = () => { initAudio(); sfx.ui(); if (!own) { if (ask !== x.id) { ask = x.id; return renderStrip(); } readPurse(); if (!(tab === 'skins' ? buy(purse, x.id) : sign(purse, x.id))) return renderStrip(); sfx.perfect(); savePurse(); } ask = null; if (tab === 'skins') { readPurse(); wear(purse, opt.pick, x.id); savePurse(); } else if (tab === 'mates') opt.mates = now.includes(x.id) ? now.filter((i) => i !== x.id) : [...now, x.id].slice(-2); else opt.pick = x.id; save(); if (show) show.cheer = 1.1; render(); };
    const d = tab === 'skins' ? byId(opt.pick) : x, look = tab === 'skins' ? x.id : worn(x.id); jobs.push([[d.id, d.id === 'me' ? JSON.stringify(d) : '', opt.team, look].join(), d, tm, look, cv]); return b;
  })); box.scrollLeft = at; if (stripFor !== tab) { stripFor = tab; const e = box.querySelector('[aria-checked=true]'); if (e) box.scrollLeft = e.offsetLeft - box.offsetLeft - 8; } drawPics(jobs);
}
function renderCard() {
  const tm = teamById(opt.team), d = byId(opt.pick), h = hockeyStats(d, tm.stat); setRink(opt.map, tm); $('card').innerHTML = '<div class="role"></div><h2></h2>' + Object.entries(h).map(([k, v]) => `<div class="rt"><span>${LABEL[k]}</span><i style="--v:${v}%;--c:${v >= 85 ? '#3ddc84' : v >= 60 ? 'var(--gold)' : '#e2694d'}"></i><b>${v}</b></div>`).join(''); $('card').firstChild.textContent = `${roleOf(h)}, "${d.tag}"`; $('card').children[1].textContent = d.name;
  document.querySelectorAll('fieldset').forEach((f) => f.querySelectorAll('button').forEach((b) => { const on = String(opt[f.dataset.k]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); })); $('diff').hidden = opt.foe === 'watch'; $('start').textContent = opt.foe === 'watch' ? 'Watch game' : 'Start game';
  $('tname').textContent = tm.name; $('tperk').textContent = `Whole squad: ${LABEL[TEAM_STAT[tm.stat]]} +6`; document.querySelectorAll('#teams button').forEach((b) => { const on = b.dataset.id === opt.team; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  const key = [opt.pick, opt.team, worn(opt.pick)].join(); if (key !== showId) { show?.dispose(); show = new Skater(d, tm, worn(opt.pick)); scene.add(show.root); showId = key; } show.root.visible = mode === 'select';
}
const render = () => { renderCard(); renderStrip(); };
document.querySelectorAll('#picks button').forEach((b) => (b.onclick = () => { tab = b.dataset.v; ask = null; $('roster').scrollLeft = 0; sfx.ui(); renderStrip(); }));
for (const x of TEAMS) { const b = document.createElement('button'); b.dataset.id = x.id; b.setAttribute('role', 'radio'); b.style.cssText = `background:${x.main};color:${x.text}`; b.textContent = x.short; b.setAttribute('aria-label', x.name); b.title = x.name; b.onclick = () => { opt.team = x.id; sfx.ui(); save(); render(); }; $('teams').append(b); }
$('anyteam').onclick = () => { opt.team = shuffle(TEAMS.filter((t) => t.id !== opt.team))[0].id; sfx.ui(); save(); render(); };
document.querySelectorAll('fieldset button').forEach((b) => (b.onclick = () => { const k = b.closest('fieldset').dataset.k; opt[k] = k === 'quarter' ? +b.dataset.v : b.dataset.v; sfx.ui(); save(); renderCard(); }));
const begin = () => { initAudio(); newGame(opt.foe === 'watch'); setMode('play'); }, toSelect = () => { watching = false; setMode('select'); render(); }; $('start').onclick = $('again').onclick = begin; $('change').onclick = $('quit').onclick = () => { suspend(false); sfx.ui(); toSelect(); }; $('resume').onclick = () => setMode('play');
document.querySelectorAll('.menu').forEach((b) => (b.onclick = () => { location.href = '/play/'; })); const pause = () => { if (mode === 'play') setMode('pause'); }, mute = () => { setMuted(!isMuted()); $('mute').textContent = `Sound: ${isMuted() ? 'off' : 'on'}`; }; $('mute').onclick = mute;
const full = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); }; document.querySelectorAll('.full').forEach((b) => { b.onclick = full; b.hidden = !document.documentElement.requestFullscreen; });
if (checking) (async () => { const got = Math.max(+cloud.who?.admin || 0, code ? await checkCode(code) : 0); unlocked = got; checking = false; readPurse(); showCoins(); if (got && was.pick === 'admin' && opt.pick === 'rook') opt.pick = 'admin'; else if (STARS.some((s) => s.id === was.pick) && has(was.pick) && opt.pick === 'rook') opt.pick = was.pick; if (mode === 'select') render(); })();

// ---------- controls ----------
const down = new Set(), edge = { shoot: false, pass: false, cross: false }, stick = { x: 0, z: 0, run: false, id: null }; let held = false;
function dropStick() { stick.x = stick.z = 0; stick.run = false; stick.id = null; $('ring').style.transform = $('nub').style.transform = ''; $('ring').classList.remove('run'); }
function clearInput() { dropStick(); down.clear(); held = false; for (const k in edge) edge[k] = false; }
addEventListener('keydown', (e) => { if (e.metaKey || (e.ctrlKey && mode !== 'play')) return; if (e.code === 'KeyM' && !e.repeat) mute(); if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (mode === 'play') pause(); else if (mode === 'pause') setMode('play'); return; } if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey) full(); if (mode !== 'play') return; if (/^(Key[WASDERQ]|Space|Arrow|Shift)/.test(e.code)) e.preventDefault(); if (e.repeat) return; down.add(e.code); if (e.code === 'KeyQ') edge.cross = true; if (e.code === 'KeyE') edge.shoot = held = true; if (e.code === 'KeyR') edge.pass = true; });
addEventListener('keyup', (e) => { down.delete(e.code); if (e.code === 'KeyE') held = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
let finger = false; addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; }, true); addEventListener('mousedown', (e) => { if (mode !== 'play' || finger || e.target.closest?.('#stick,#btns,#tpause')) return; e.preventDefault(); if (e.button === 2 || (e.button === 0 && e.ctrlKey)) edge.shoot = held = true; else if (e.button === 0) edge.pass = true; }); addEventListener('mouseup', () => { held = false; });
addEventListener('blur', () => { if (!watching) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
{
  const s = $('stick'), R = 52; let ox = 0, oy = 0; const at = (e) => { const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), go = d > 12, k = Math.min(1, R * 1.3 / (d || 1)); stick.x = go ? dx / d : 0; stick.z = go ? dy / d : 0; stick.run = d > R * 1.15; $('nub').style.transform = `translate(${dx * k}px,${dy * k}px)`; $('ring').classList.toggle('run', stick.run); };
  s.addEventListener('pointerdown', (e) => { if (mode !== 'play' || stick.id !== null) return; e.preventDefault(); try { s.setPointerCapture(e.pointerId); } catch { /* already lifted */ } stick.id = e.pointerId; const b = s.getBoundingClientRect(), pad = R + 14, mx = b.left + b.width / 2, my = b.top + b.height / 2, wx = Math.max(0, b.width / 2 - pad), wy = Math.max(0, b.height / 2 - pad); ox = clamp(e.clientX, mx - wx, mx + wx); oy = clamp(e.clientY, my - wy, my + wy); $('ring').style.transform = `translate(${ox - mx}px,${oy - my}px)`; at(e); });
  s.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(n, (e) => { if (e.pointerId === stick.id) dropStick(); });
  const press = (id, fn, up) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode !== 'play') return; try { b.setPointerCapture(e.pointerId); } catch { /* already lifted */ } b.classList.add('on'); fn(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('on'); up?.(); }); }; press('tshoot', () => { edge.shoot = held = true; }, () => { held = false; }); press('tpass', () => { edge.pass = true; }); press('tcross', () => { edge.cross = true; }); $('tpause').onclick = pause;
}
function feed() { const i = sim.input, k = (...c) => c.some((x) => down.has(x)); i.mx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); i.mz = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); i.sprint = k('ShiftLeft', 'ShiftRight'); if (stick.x || stick.z) { i.mx = stick.x; i.mz = stick.z; i.sprint = stick.run; } i.shootHeld = held; for (const e in edge) if (edge[e]) { i[e] = true; edge[e] = false; } }

// ---------- what happened ----------
const call = (t) => { const e = $('call'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); callT = 1.5; }, first = (p) => (p.goalie ? 'Goalie' : p.d.name.split(' ')[0]);
function happen(e) {
  if (e.type === 'shot') { sfx.slap(); sfx.board(); if (e.user) { gradeT = 0.9; $('grade').textContent = { perfect: 'Perfect!', good: 'Good', early: 'Early', late: 'Late', quick: 'Quick shot' }[e.grade]; $('grade').style.color = { perfect: '#3ddc84', good: '#f2b63c' }[e.grade] || '#fbf3df'; gradeAt.set(e.p.x, 2.3 * e.p.d.h / 1.95, e.p.z); if (e.grade === 'perfect') sfx.perfect(); } spray(e.p.x, e.p.z, Math.sin(e.p.heading) * 4, Math.cos(e.p.heading) * 4, 8); }
  if (e.type === 'goal') { sfx.buzzer(); sfx.cheer(e.team ? 0.4 : 1); rink.goal(e.team ? 0 : 1); slow = 0.9; shake = 0.3; const m = e.p.team ? e.p.d.name.split(' ')[0] : first(e.p); call(e.pts > 1 ? `Goal! ${e.pts} points` : e.p.stats.g === 3 ? `Hat trick, ${m}!` : `Goal, ${m}!`); figs.forEach((f, i) => { if (sim.players[i].team === e.team) f.cheer = 2.4; }); }
  if (e.type === 'save') { sfx.board(); sfx.cheer(0.25); if (e.on) call('Save!'); } if (e.type === 'post') { sfx.rim(1); call('Off the post!'); } if (e.type === 'hit') { sfx.dunk(); shake = 0.22; call('Big hit!'); spray(e.on.x, e.on.z, e.on.vx, e.on.vz, 16); } if (e.type === 'steal' && sim.user && e.p === sim.user) call('Steal!'); if (e.type === 'block') { sfx.slap(); call('Blocked!'); }
  if (e.type === 'board') sfx.bounce(0.4 + e.v); if (e.type === 'pass' || e.type === 'catch') sfx.bounce(0.35); if (e.type === 'deke') sfx.squeak(); if (e.type === 'drop' || e.type === 'whistle') sfx.whistle(); if (e.type === 'tick') sfx.tick(); if (e.type === 'buzzer') { sfx.buzzer(); if (sim.phase === 'break') call(sim.q >= 3 ? 'Overtime! Next goal wins' : `End of period ${sim.q}`); } if (e.type === 'over') endT = 2.2;
}
function finish() {
  const [a, b] = sim.score, won = a > b; setMode('over'); $('res').textContent = watching ? `${sides[won ? 0 : 1].name} win` : won ? 'You win!' : 'You lose'; $('ressub').textContent = `${sides[0].name} ${a}, ${sides[1].name} ${b}${sim.q > 3 ? ', in overtime' : ''}. Shots on goal: ${sim.shots[0]} to ${sim.shots[1]}.`;
  if (watching) $('earn').textContent = ''; else { const pay = reward({ points: a * 5, won, difficulty: opt.difficulty, online: false }); readPurse(); purse.coins += pay.total; savePurse(); $('earn').textContent = `You earned ${pay.total.toLocaleString('en-US')} coins. You now have ${purse.coins.toLocaleString('en-US')}.`; if (cloud.who) cloud.push(); }
  const row = (cells, tag = 'td') => { const r = document.createElement('tr'); for (const c of cells) { const x = document.createElement(tag); x.textContent = c; r.append(x); } return r; }, head = document.createElement('thead'), body = document.createElement('tbody'); head.append(row(['Player', 'Goals', 'Assists', 'Shots', 'Hits', 'Steals'], 'th'));
  for (const p of sim.skaters) { const r = row([p.d.name, p.stats.g, p.stats.a, p.stats.sog, p.stats.hit, p.stats.stl]); if (p.idx === 0 && p.team) r.className = 'sep'; if (p === sim.players[0] && !watching) r.className = 'u'; body.append(r); } $('box').replaceChildren(head, body);
}

// ---------- drawing ----------
let camX = 0, camZ = 0, time = 0; const v3 = new THREE.Vector3(), set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
const place = (el, x, y, z, dx = 0, dy = 0) => { v3.set(x, y, z).project(cam); el.style.transform = `translate(${((v3.x + 1) / 2 * viewW + dx).toFixed(1)}px,${((1 - v3.y) / 2 * viewH + dy).toFixed(1)}px)`; };
function poseCam() { // stand the player in the middle of the open space
  const r = $('stage').getBoundingClientRect(), H = 2.15 * show.s, f = Math.tan(cam.fov * Math.PI / 360), hit = Math.max(60, Math.min(r.height * 0.86, r.width * 1.5)), dist = H / 2 / f * viewH / hit; cam.position.set(0, 1.35 * show.s, dist); cam.lookAt(0, 0.98 * show.s, 0); cam.setViewOffset(viewW, viewH, viewW / 2 - (r.left + r.width / 2), viewH / 2 - (r.top + r.height / 2), viewW, viewH);
}
function tick(dt) {
  time += dt; rink.update(time, dt);
  if (mode === 'select') { if (show) { showP.heading = 0.35 + Math.sin(time * 0.6) * 0.45; show.update(showP, { hasBall: true }, dt, time); poseCam(); } }
  else {
    cam.clearViewOffset();
    if (mode === 'play') {
      slow = Math.max(0, slow - dt); acc += dt * (slow > 0 ? 0.45 : 1); if (!watching) feed(); while (acc >= 1 / 120) { sim.step(1 / 120); acc -= 1 / 120; for (const e of sim.events.splice(0)) happen(e); } if (endT > 0 && (endT -= dt) <= 0) return finish();
      const b = sim.puck, u = sim.user, h = b.holder; figs.forEach((f, i) => { const p = sim.players[i], ov = Math.hypot(p.vx, p.vz); f.update(p, { ball: b, hasBall: h === p, push: ov > (f.was || 0) - 0.02 || ov > 5 }, dt, time); if (f.was - ov > dt * 9 && ov > 1.2 && !p.goalie) spray(p.x, p.z, p.vx, p.vz, 1); f.was = ov; });
      puck.position.set(b.x, b.y + 0.02, b.z); puck.rotation.y += dt * 6; puck.rotation.z = b.y > 0.1 ? Math.sin(time * 14) * 0.3 : 0; halo.position.set(b.x, 0.028, b.z); halo.visible = !h || !!h.goalie; trailPts.unshift([b.x, b.y + 0.03, b.z]); trailPts.length = Math.min(trailPts.length, 30); const fast = !h && Math.hypot(b.vx, b.vz) > 11; trail.forEach((m, i) => { const q = trailPts[i * 2]; m.visible = fast && !!q; if (q) m.position.set(...q); });
      ring.visible = !!u; if (u) ring.position.set(u.x, 0.03, u.z); const to = u && h === u ? sim.passTo(u, sim.input.mx, sim.input.mz) : b.pass?.to; passRing.visible = !!to && !to.team && !watching; if (to) passRing.position.set(to.x, 0.03, to.z); hud(dt, u, h);
    }
    const b = sim.puck, narrow = clamp(1.5 - cam.aspect, 0, 0.8), lim = Math.max(0, HL + 1.2 - 6.2 * cam.aspect); camX += (clamp(b.x + clamp(b.vx * 0.18, -1.5, 1.5), -lim, lim) - camX) * Math.min(1, dt * 3.4); camZ += (clamp(b.z * 0.26, -1.9, 1.9) - camZ) * Math.min(1, dt * 3); shake = Math.max(0, shake - dt); const s = shake * 0.4; cam.position.set(camX + (Math.random() - 0.5) * s, 11.4 + narrow * 4.5 + (Math.random() - 0.5) * s, 13.6 + camZ * 1.6 + narrow * 4.5); cam.lookAt(camX, 0, camZ * 1.6 - 0.9);
  }
  for (let i = 0; i < SN; i++) { const v = snowV[i]; if (v[3] <= 0) continue; v[3] -= dt; v[1] -= 6 * dt; snow[i * 3] += v[0] * dt; snow[i * 3 + 1] += v[1] * dt; snow[i * 3 + 2] += v[2] * dt; if (v[3] <= 0 || snow[i * 3 + 1] < 0) { snow[i * 3 + 1] = -9; v[3] = 0; } } snowG.attributes.position.needsUpdate = true;
  renderer.render(scene, cam);
}
function hud(dt, u, h) {
  set('s0', `${sim.score[0]}`); set('s1', `${sim.score[1]}`); const c = sim.clock; set('clk', c === Infinity ? 'OT' : c < 10 ? c.toFixed(1) : `${Math.floor(Math.ceil(c) / 60)}:${String(Math.ceil(c) % 60).padStart(2, '0')}`); set('qtr', sim.q > 3 ? 'Next goal' : `P${sim.q}`); [0, 1].forEach((i) => document.querySelector(`.t${i}`).classList.toggle('poss', !!h && h.team === i)); callT = Math.max(0, callT - dt);
  const who = u || h || sim.players[0]; set('mename', watching ? (h ? first(h) : 'Loose puck') : who.d.name); $('stam').style.transform = `scaleX(${who.stamina})`; const has = u && h === u, ours = h && !h.team;
  if (touch && u) { set('tshoot', has ? 'Shoot' : 'Hit'); set('tpass', has ? 'Pass' : 'Poke'); set('tcross', has ? 'Deke' : 'Switch'); }
  $('hint').hidden = callT > 0; set('hint', watching ? '' : sim.phase === 'face' ? (touch ? 'Tap Hit as the puck drops' : 'Press E as the puck drops') : has ? (touch ? 'Hold Shoot, let go in the green' : 'Hold E to shoot, R to pass, Q to deke') : ours ? 'Get open' : h ? (touch ? 'Hit or Poke to win the puck' : 'E to hit, R to poke, Q to switch') : 'Get the puck');
  const tag = $('tagme'), boss = $('boss'), adm = u && u.d.id === 'admin'; tag.hidden = !u; boss.hidden = !adm; if (u) { const y = 2.16 * u.d.h / 1.95 + (adm ? 0.2 : 0); place(tag, u.x, y, u.z, -8, -14); if (adm) place(boss, u.x, y, u.z, -boss.offsetWidth / 2, -38); }
  const m = $('meter'), w = u && u.state === 'wind'; m.style.opacity = w ? 1 : 0; if (w) { const k = sim.window(u), z = m.querySelector('.zone'), lo = clamp((IDEAL - k) / METER, 0, 1), hi = clamp((IDEAL + k) / METER, 0, 1); z.style.left = `${lo * 100}%`; z.style.width = `${(hi - lo) * 100}%`; m.querySelector('.fill').style.transform = `scaleX(${clamp(u.t / METER, 0, 1)})`; place(m, u.x, 0, u.z, -52, 16); }
  gradeT = Math.max(0, gradeT - dt); const g = $('grade'); g.style.opacity = gradeT > 0 ? 1 : 0; if (gradeT > 0) place(g, gradeAt.x, gradeAt.y + 0.5, gradeAt.z, -30, -50);
}
let last = performance.now(); function frame(now) { requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, 0.0001, 0.05); last = now; tick(dt); }
size(); setMode('select'); render(); requestAnimationFrame(frame); if (import.meta.env.DEV) window.__hockey = { get sim() { return sim; }, get mode() { return mode; }, tick, opt, get show() { return show; } };
