import * as cloud from './cloud.js';
import '@fontsource/big-shoulders-display/latin-800.css'; import '@fontsource/big-shoulders-display/latin-900.css';
import '@fontsource/barlow/latin-500.css'; import '@fontsource/barlow/latin-600.css'; import '@fontsource/barlow/latin-700.css';
import './style.css';
import * as THREE from 'three';
import { newSeason, advance, opponent, played, standings, loadSeason, GAMES } from './season.js';
import { goalById, settle, totals, iceTotals, ICE_GOALS, gridTotals, GRID_GOALS, ballTotals, BALL_GOALS, GOALS as COURT_GOALS } from './goals.js';
import { ROSTER, STARS, VIPS, ADMIN, TEAMS, byId, setCustom, teamById, boosted, rivals, colorGap } from './roster.js';
import { FRESH, TONES, HAIR_COLORS, SHOES, STATS, BUDGET, MIN, MAX, clean, cleanName, spent, train, toPlayer, forOnline } from './custom.js';
import { Sim, METER as COURT_METER, IDEAL as COURT_IDEAL, HOOP_X } from './sim.js';
import { Shootout, RACKS, BALLS, PERFECT as COURT_PERFECT, worth as courtWorth, prize as courtPrize } from './shootout.js';
import { Hockey, METER as ICE_METER, IDEAL as ICE_IDEAL, hockeyStats, roleOf, LABEL, TEAM_STAT } from './hockey/sim.js';
import { IceShootout, PERFECT as ICE_PERFECT, worth as iceWorth, prize as icePrize } from './hockey/shootout.js';
import { Skater, makePuck } from './hockey/skater.js';
import { buildRink } from './hockey/rink.js';
import * as iceSync from './hockey/sync.js';
import { Baseball, ballStats, roleOf as ballRole, LABEL as BALL_LABEL, TEAM_STAT as BALL_STAT, ROLE, HZ } from './baseball/sim.js';
import { Derby, PERFECT as BALL_PERFECT, worth as derbyWorth, prize as derbyPrize } from './baseball/shootout.js';
import { Slugger, makeBaseball } from './baseball/slugger.js';
import { buildField } from './baseball/field.js';
import * as ballSync from './baseball/sync.js';
import { Football, gridStats, roleOf as gridRole, LABEL as GRID_LABEL, TEAM_STAT as GRID_STAT, PLAYS, YD, EX } from './football/sim.js';
import { KickContest, PERFECT as GRID_PERFECT, worth as kickWorth, prize as kickPrize } from './football/shootout.js';
import * as gridSync from './football/sync.js';
import { buildGrid } from './football/field.js';
import { Runner, makeFootball } from './football/runner.js';
import { LINK, PRICE } from './unlimited.js';
import { SKINS, wallet, reward, buy, sign, wear, skinById } from './skins.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Recorder, sample, speed } from './replay.js';
import { checkCode } from './unlock.js';
import { Link, cleanCode } from './net.js';
import * as courtSync from './sync.js';
import { buildCourt, MAPS } from './court.js';
import { Figure, makeBall } from './figure.js';
import { initAudio, sfx, setMuted, isMuted, suspend } from './audio.js';

// Every sport shares these screens. This page says which one it is, and only the game itself changes.
const ICE = document.body.dataset.sport === 'hockey', BALL = document.body.dataset.sport === 'baseball', GRID = document.body.dataset.sport === 'football', ALT = ICE || BALL || GRID, NEST = ICE ? 'ice' : BALL ? 'base' : GRID ? 'grid' : '', GKEY = ICE ? 'iceGoals' : BALL ? 'ballGoals' : GRID ? 'gridGoals' : 'goals', SP = ICE ? { stats: hockeyStats, role: roleOf, label: LABEL, team: TEAM_STAT } : BALL ? { stats: ballStats, role: ballRole, label: BALL_LABEL, team: BALL_STAT } : GRID ? { stats: gridStats, role: gridRole, label: GRID_LABEL, team: GRID_STAT } : null, { snapshot, receive, follow, applyInput, packEvent } = ICE ? iceSync : BALL ? ballSync : GRID ? gridSync : courtSync;
const METER = ALT ? ICE_METER : COURT_METER, IDEAL = ALT ? ICE_IDEAL : COURT_IDEAL, PERFECT = ICE ? ICE_PERFECT : BALL ? BALL_PERFECT : GRID ? GRID_PERFECT : COURT_PERFECT, ballWorth = ICE ? iceWorth : BALL ? derbyWorth : GRID ? kickWorth : courtWorth, shootPrize = ICE ? icePrize : BALL ? derbyPrize : GRID ? kickPrize : courtPrize, BEST = ICE ? 'bestIce' : BALL ? 'bestBall' : GRID ? 'bestGrid' : 'best3', WIND = ALT ? 'wind' : 'shoot', LAST = ICE ? 3 : 4;
const makeFigure = (d, team, skin, goalie) => (ICE ? new Skater(d, team, skin, goalie) : BALL ? new Slugger(d, team, skin, goalie) : GRID ? Object.assign(new Runner(d, team, skin), { line: !!goalie }) : new Figure(d, team, skin)), makePlace = (world, id) => (ICE ? buildRink(world, id) : BALL ? buildField(world, id) : GRID ? buildGrid(world, id) : buildCourt(world, id));
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KEYS = GRID ? [['E', 'Start the play. Then hold to throw and let go in the green. Running: power through a tackle'], ['W A S D', 'Run. While throwing: point at who you want to throw to'], ['R', 'Before the play: change the play. Running: toss it back to a teammate'], ['1', 'Before the play: kick a field goal. Throwing: a fast bullet pass'], ['Q', 'Juke around someone. Before the play: flip it. On defense: switch player'], ['E on defense', 'Dive to tackle. Ball in the air: jump for it'], ['Shift', 'Sprint'], ['Mouse', 'Right-click works like E, left-click like R'], ['Esc or P', 'Pause'], ['F', 'Full screen on or off'], ['M', 'Sound on or off']] : BALL ? [['E', 'Batting: hold it, then let go as the ball reaches you. Pitching: hold, then let go in the green'], ['1', 'Batting: power swing. Pitching: fireball. Smaller green zone'], ['W A S D', 'Aim your hit or your pitch. In the field: run'], ['R', 'Batting: bunt. Pitching: change the pitch. With the ball: throw to a base (W second, A third, S home, D first)'], ['Q', 'Batting: steal a base. In the field: switch player'], ['E in the field', 'Dive for the ball'], ['R or Q while running', 'Go for one more base, or stop'], ['Shift', 'Sprint'], ['Mouse', 'Right-click works like E, left-click like R'], ['Esc or P', 'Pause'], ['F', 'Full screen on or off'], ['M', 'Sound on or off']] : ICE ? [['W A S D', 'Skate'], ['E', 'Shoot. Hold, then let go in the green. Without the puck: body check'], ['1', 'Slap shot, much faster. Hold to wind up, then let go in the green'], ['R', 'Pass toward the way you are skating. Without the puck: poke it away'], ['Q', 'Deke around someone. On defense: switch player'], ['Shift', 'Sprint'], ['Mouse', 'Right-click also shoots, left-click also passes'], ['Esc or P', 'Pause'], ['F', 'Full screen on or off'], ['M', 'Sound on or off']] : [['W A S D', 'Move'], ['E', 'Shoot. Hold, then let go in the green. Near the basket: layup or dunk. On defense: jump to block'], ['R', 'Pass toward the way you are moving. If they are near the rim, it is an alley-oop. On defense: steal'], ['Q', 'Crossover. On defense: switch player'], ['Shift', 'Sprint'], ['Mouse', 'Right-click also shoots, left-click also passes'], ['Esc or P', 'Pause'], ['F', 'Full screen on or off'], ['M', 'Sound on or off']];
const TOUCH_KEYS = GRID ? [['Snap', 'Start the play'], ['Throw', 'Hold, then let go in the green'], ['Bullet', 'A faster throw with a smaller green zone'], ['Stick', 'Run, or point at who to throw to'], ['Next play and Flip', 'Pick what your team does'], ['Kick', 'Try a field goal: hold, then let go in the green'], ['Juke and Power', 'Get past a tackle'], ['Pitch', 'Toss it back to a teammate'], ['Tackle and Jump', 'On defense'], ['Switch', 'On defense: change player']] : BALL ? [['Swing or Pitch', 'Hold, then let go in the green'], ['Power or Heat', 'Harder, with a smaller green zone'], ['Stick', 'Aim your hit or pitch. In the field: run'], ['Bunt', 'Just tap the ball down'], ['Steal', 'Send your runner to the next base'], ['Throw', 'Push the stick toward a base and tap'], ['Dive', 'Jump for the ball'], ['Next pitch', 'Fastball, curveball or slow ball'], ['Go and Stop', 'While running: one more base, or stay']] : ICE ? [['Stick', 'Skate. Push past the ring to sprint'], ['Shoot', 'Hold, then let go in the green'], ['Slap shot', 'Much faster. Hold to wind up, then let go'], ['Pass', 'Passes the way you are skating'], ['Deke', 'Slip around someone'], ['Hit', 'Without the puck: body check'], ['Poke', 'Without the puck: knock it away'], ['Switch', 'On defense: change player']] : [['Stick', 'Move. Push past the ring to sprint'], ['Shoot', 'Hold, then let go in the green. Near the basket: layup or dunk'], ['Pass', 'Passes the way you are moving'], ['Crossover', 'Shake off your defender'], ['Block', 'On defense: jump to block'], ['Steal', 'On defense: go for the ball'], ['Switch', 'On defense: change player']];
// Phones and tablets get a thumb stick and buttons. Computers never do, touchscreen laptops included. iPads call themselves Macs, but no Mac has a touchscreen.
const touch = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
document.body.classList.toggle('touch', touch); document.querySelector('.keys').innerHTML = (touch ? TOUCH_KEYS : KEYS).map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('');

// Unlimited opens everything without writing it into the save, so coins and unlocks you earned stay your own.
let unlocked = 0, checking = false; // 1: only the locked player. 2: every skin, every star and a billion coins as well
const PAID = [...STARS, ...VIPS], vip = () => unlocked > 1 || !!cloud.who?.vip || +cloud.who?.admin > 1, hasStar = (id) => purse.stars.includes(id) || (vip() && PAID.some((p) => p.id === id)), hasSkin = (id) => purse.owned.includes(id) || (vip() && SKINS.some((s) => s.id === id && !s.prize));
let saved = {}; try { saved = JSON.parse(localStorage.getItem('rimlight') || '{}'); } catch { /* storage blocked */ }
const opt = { difficulty: ['rookie', 'pro', 'legend'].includes(saved.difficulty) ? saved.difficulty : 'rookie', quarter: [60, 120, 180].includes(saved.quarter) ? saved.quarter : 60, pick: ROSTER.some((p) => p.id === saved.pick) ? saved.pick : 'rook', star: PAID.some((p) => p.id === saved.pick) ? saved.pick : null, team: teamById(saved.team) ? saved.team : 'tide', map: Object.hasOwn(MAPS, saved.map) && (!MAPS[saved.map].vip || vip()) ? saved.map : 'rooftop', replays: saved.replays !== false, foe: 'bot', met: saved.met === true, mates: Array.isArray(saved.mates) ? saved.mates.filter((x) => typeof x === 'string').slice(0, 2) : [], best3: Number.isInteger(saved.best3) ? Math.max(0, Math.min(COURT_PERFECT, saved.best3)) : 0, bestIce: Number.isInteger(saved.bestIce) ? Math.max(0, Math.min(ICE_PERFECT, saved.bestIce)) : 0, bestBall: Number.isInteger(saved.bestBall) ? Math.max(0, Math.min(BALL_PERFECT, saved.bestBall)) : 0, bestGrid: Number.isInteger(saved.bestGrid) ? Math.max(0, Math.min(GRID_PERFECT, saved.bestGrid)) : 0 };
// Coins and skins live in this browser. Always reread before changing, so two open tabs cannot undo each other.
let purse; const readPurse = () => { let r = null; try { r = JSON.parse(localStorage.getItem('rimlight-shop')); } catch { r = purse; } purse = wallet(r, vip() || checking); if (unlocked > 1) { purse.owned = SKINS.map((s) => s.id); purse.stars = STARS.map((s) => s.id); } if (unlocked > 1) purse.coins = Math.max(purse.coins, 1e9); else if (!checking && purse.coins >= 1e9) purse.coins %= 1e9; return purse; };
const savePurse = () => { try { localStorage.setItem('rimlight-shop', JSON.stringify(purse)); } catch { /* storage blocked */ } showCoins(); };
const showCoins = () => document.querySelectorAll('.coins').forEach((e) => (e.textContent = `${purse.coins.toLocaleString('en-US')} coin${purse.coins === 1 ? '' : 's'}`));
const worn = (p) => purse.wear[p] || 'classic'; readPurse(); showCoins(); if (hasStar(opt.star)) opt.pick = opt.star; delete opt.star;
// Your homemade player, kept in this browser
let myOwn = null; try { const x = JSON.parse(localStorage.getItem('rimlight-me') || 'null'); if (x) myOwn = clean(x); } catch { /* nothing saved */ }
if (myOwn) { setCustom('me', toPlayer(myOwn, 'me')); if (saved.pick === 'me') opt.pick = 'me'; }
let sides = [TEAMS[0], TEAMS[1]], rec = new Recorder(), rp = null, autoAt = -99;
const save = () => { try { localStorage.setItem('rimlight', JSON.stringify(opt)); } catch { /* storage blocked */ } };

await Promise.all(['800', '900'].map((w) => document.fonts.load(`${w} 40px "Big Shoulders Display"`))).catch(() => {});
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('title').querySelector('p').textContent = 'This game needs WebGL. Turn on hardware acceleration in your browser settings, then reload.'; $('play').hidden = true; throw e; }
renderer.debug.checkShaderErrors = import.meta.env.DEV; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = ICE ? 0.94 : 1.02;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.42; pm.dispose(); } // soft reflections on skin, wood and the ball
let court = makePlace(scene, opt.map), mapId = opt.map;
function setMap(id) { if (id === mapId || !Object.hasOwn(MAPS, id)) return; court.dispose(); court = makePlace(scene, (mapId = id)); }
const ball = ICE ? makePuck() : BALL ? makeBaseball() : GRID ? makeFootball() : makeBall(); scene.add(ball);
const ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false }), ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.6, 40), ringM); ring.rotation.x = -Math.PI / 2; scene.add(ring);
const passRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.41, 32), new THREE.MeshBasicMaterial({ color: '#fff8e6', transparent: true, opacity: 0.8, depthWrite: false })); passRing.rotation.x = -Math.PI / 2; scene.add(passRing); if (ICE) { ringM.color.set('#ff9d1f'); passRing.material.color.set('#1c4fa8'); }
const trail = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.115 * (1 - i / 18), 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0.4 * (1 - i / 16), depthWrite: false })); m.visible = false; scene.add(m); return m; });
let trailPts = [];

let maxDpr = Math.min(devicePixelRatio, touch ? 1.5 : 2);
// The 3D view only fills the space the current screen leaves free, so text never sits on top of the game.
let viewW = innerWidth, viewH = innerHeight, mode = 'title';
const posing = () => mode === 'select' || mode === 'shop' || mode === 'maker'; // screens that show off one player
function size() {
  let top = 0, end = innerHeight, left = 0, right = innerWidth; if (mode === 'title') end = $('title').getBoundingClientRect().top; else if (mode === 'play' || mode === 'pause') { const b = $('botbar').getBoundingClientRect(); top = $('topbar').offsetHeight; end = b.top; left = b.left; right = b.right; } else if (mode === 'replay') { top = $('rtop').offsetHeight; end = innerHeight - $('rbot').offsetHeight; }
  viewW = Math.max(80, Math.round(right - left)); viewH = Math.max(80, Math.round(end - top)); for (const id of ['gl', 'world']) { const s = $(id).style; s.left = `${left}px`; s.width = `${viewW}px`; s.top = `${top}px`; s.height = `${viewH}px`; s.bottom = 'auto'; }
  renderer.setPixelRatio(maxDpr); renderer.setSize(viewW, viewH, false); cam.aspect = viewW / viewH; cam.updateProjectionMatrix();
}
addEventListener('resize', size); size();

let sim, figs = [], show, showId, slow = 0, shake = 0, freezeT = 0, gradeT = 0, gradePos = new THREE.Vector3();
const showP = { x: 0, y: 0, z: 0, vx: 0, vz: 0, heading: 0.35, state: 'move', t: 0, side: -1, sideV: -1, phase: 0, passT: 0 };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Everyone you can put on the court: the starting players, stars you unlocked, your own player, and Admin if you have him.
const bench = () => [...ROSTER, ...PAID.filter((s) => hasStar(s.id)), ...(myOwn ? [byId('me')] : []), ...(unlocked ? [ADMIN] : [])].filter((p) => p.id !== opt.pick);
const chosen = () => { const b = bench(); return opt.mates.filter((id) => b.some((p) => p.id === id)); };
let seasonGame = false, watching = false; // the computer plays both teams and you sit back
// The five ball racks in the 3-point contest. Each ball disappears once it's been shot.
const racks = new THREE.Group(), rackBalls = []; scene.add(racks); racks.visible = false;
{
  const steel = new THREE.MeshStandardMaterial({ color: '#2b3350', metalness: 0.5, roughness: 0.4 }), plain = new THREE.MeshStandardMaterial({ color: '#e2702b', roughness: 0.65 }), gold = new THREE.MeshStandardMaterial({ color: '#ffd23a', roughness: 0.35, emissive: '#a86a00', emissiveIntensity: 0.5 }), sph = new THREE.SphereGeometry(0.13, 18, 14);
  for (const r of RACKS) {
    const g = new THREE.Group(); g.position.set(r.rx, 0, r.rz); g.rotation.y = Math.atan2(11.6 - r.rx, -r.rz); racks.add(g);
    const bar = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
    for (const z of [-0.1, 0.1]) bar(1.44, 0.035, 0.035, 0, 0.86, z); for (const x of [-0.7, 0.7]) { bar(0.045, 0.86, 0.045, x, 0.43, 0); bar(0.05, 0.035, 0.42, x, 0.02, 0); }
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(sph, i === 4 ? gold : plain); m.position.set(-0.56 + i * 0.28, 0.96, 0); m.castShadow = true; g.add(m); rackBalls.push(m); }
  }
}
const seenIn = (i) => !i || (ALT && !GRID && i === 7) || (BALL && i === 3), foeKit = (tm) => (ALT ? rivals(tm)[0] : tm); // in a contest only you are there, and on the ice a goalie
function newShootout() {
  watching = seasonGame = false; figs.forEach((f) => f.dispose()); endT = gradeT = callT = 0; $('call').classList.remove('on'); const tm = teamById(opt.team); sides = [tm, tm];
  sim = new (ICE ? IceShootout : BALL ? Derby : GRID ? KickContest : Shootout)({ id: opt.pick, stat: tm.stat, best: opt[BEST] }); court.setHome(tm); figs = sim.players.map((p, i) => { const f = makeFigure(p.d, p.team ? foeKit(tm) : tm, i ? undefined : worn(opt.pick), !!p.goalie); scene.add(f.root); f.root.visible = seenIn(i); return f; }); trailPts = []; slow = acc = 0; rec = new Recorder(); autoAt = -99; rp = null;
  document.querySelectorAll('.t0,.t1').forEach((e, i) => { e.style.background = i ? '#2b3350' : tm.main; e.style.color = i ? '#fbf3df' : tm.text; e.querySelector('span').textContent = i ? 'BEST' : 'YOU'; });
}
const startShootout = () => { leave(); initAudio(); setMap(opt.map); newShootout(); $('again').textContent = 'Try again'; $('again').disabled = false; setMode('play'); camX = 0; };
function finishShootout() {
  const s = sim.score[0], old = opt[BEST], pay = shootPrize(s, old); setMode('over'); $('highs').hidden = true; $('box').replaceChildren(); $('ogoals').hidden = true;
  $('res').textContent = s === PERFECT ? 'Perfect!' : s > old ? 'New best!' : `${s} points`; $('ressub').textContent = `${s} out of ${PERFECT}. You made ${sim.made} of ${sim.n} shots.${s > old ? '' : ` Your best is ${old}.`}`;
  readPurse(); purse.coins += pay.total; savePurse(); if (s > old) { opt[BEST] = s; save(); }
  $('earn').textContent = `You earned ${pay.total} coins${pay.best ? `, with ${pay.best} for a new best` : ''}. You now have ${purse.coins.toLocaleString('en-US')}.`;
}
function newSim(demo, on, watch = false, foe = null) {
  watching = watch; seasonGame = !!foe;
  figs.forEach((f) => f.dispose()); endT = 0; gradeT = 0; callT = 0; $('call').classList.remove('on');
  const pals = demo || on ? [] : chosen(), rest = shuffle(ROSTER.map((p) => p.id).filter((id) => demo || (id !== opt.pick && !pals.includes(id)))), home = demo ? rest.splice(0, 3) : [opt.pick, ...pals, ...rest.splice(0, 2 - pals.length)];
  if (on) { sides = on.sides; sim = new (ICE ? Hockey : BALL ? Baseball : GRID ? Football : Sim)({ home: on.home, away: on.away, boosts: sides.map((x) => x.stat), quarter: on.quarter, period: on.quarter, online: true }); } else {
  const mine = demo ? shuffle([...TEAMS])[0] : foe ? foe[0] : teamById(opt.team); sides = foe || [mine, shuffle(rivals(mine))[0]];
  sim = new (ICE ? Hockey : BALL ? Baseball : GRID ? Football : Sim)({ home, away: rest.slice(0, 3), period: demo ? 180 : opt.quarter, boosts: sides.map((x) => x.stat), difficulty: opt.difficulty, quarter: demo ? 180 : opt.quarter, demo: demo || watch, elite: unlocked > 1 /* super teammates are only for the owner */ }); }
  if (!demo || mode === 'title') court.setHome(sides[0]); // you always play on your own floor; online it is the host's
  const looks = on ? { 0: on.skins[0], 3: on.skins[1] } : demo ? {} : Object.fromEntries([opt.pick, ...pals].map((id, i) => [i, worn(id)]));
  figs = sim.players.map((p, i) => { const f = makeFigure(p.d, sides[p.team], looks[i], !!p.goalie); scene.add(f.root); return f; }); trailPts = []; slow = 0; acc = 0; rec = new Recorder(); autoAt = -99; rp = null;
  sides.forEach((x, i) => { const e = document.querySelector(`.t${i}`); e.style.background = x.main; e.style.color = x.text; e.querySelector('span').textContent = x.short; });
}
function setMode(m) {
  if (m === 'pause') showGoals('pgoals');
  const cutaway = m === 'replay' || (mode === 'replay' && m === 'play'); // keep held keys through a replay
  mode = m; document.body.classList.toggle('watching', watching); document.body.classList.toggle('shootout', !!sim?.shootout); $('lobby').hidden = true; for (const id of ['title', 'select', 'shop', 'maker', 'season', 'hud', 'pause', 'replay', 'over']) $(id).hidden = !(id === m || (id === 'hud' && (m === 'play' || m === 'pause')) );
  if (m === 'play') { $('hud').hidden = false; document.activeElement?.blur(); }
  const sel = posing(); figs.forEach((f, i) => (f.root.visible = !sel && (!sim.shootout || seenIn(i)))); if (show) show.root.visible = sel;
  $('world').hidden = m !== 'play'; if (!cutaway) clearInput(); if (m === 'replay') document.activeElement?.blur(); size(); suspend(m === 'pause');
  if (m === 'pause') { $('lastplay').hidden = !rec.last || !!sim.shootout; $('pgoals').hidden = !!sim.shootout; $('auto').hidden = !!net || !!sim.shootout; $('auto').textContent = `Auto replays: ${opt.replays ? 'on' : 'off'}`; $('ptitle').textContent = net && !iPaused ? 'Opponent paused' : 'Paused'; $('resume').hidden = !!net && !iPaused; $('quit').textContent = net ? 'Leave game' : 'Quit to team select'; if (!$('resume').hidden) $('resume').focus(); } if (m === 'over') $('again').focus();
}

// ---------- player select ----------
const perkOf = (tm) => (SP ? `${SP.label[SP.team[tm.stat]]} +6` : tm.perk), iceBlurb = (h) => { const a = Object.keys(h).sort((x, y) => h[y] - h[x]); const L = SP.label; return `Best at ${L[a[0]].toLowerCase()} and ${L[a[1]].toLowerCase()}. ${h[a[0]] - h[a[4]] < 12 ? 'Good at everything else too.' : `Needs help with ${L[a[4]].toLowerCase()}.`}`; };
function renderCard() {
  setMap(opt.map); court.setHome(teamById(opt.team));
  const tm = teamById(opt.team), who = mode === 'maker' ? 'me' : mode === 'shop' && shopping !== 'skins' ? (shopping === 'squad' ? tryM : tryP) : opt.pick, d = boosted(byId(who), tm.stat), r = d.r;
  const h = SP && SP.stats(byId(who), tm.stat);
  $('card').innerHTML = `<div class="role">${SP ? SP.role(h) : d.role}, "${d.tag}"</div><h2>${d.name}</h2><p>${SP ? iceBlurb(h) : d.blurb}</p>` + (SP ? Object.keys(h).map((k) => [SP.label[k], h[k]]) : [['Three', r.three], ['Mid-range', r.mid], ['Finishing', r.fin], ['Speed', r.spd], ['Handles', r.hnd], ['Defense', r.def], ['Rebounds', r.reb]]).map(([n, v]) => `<div class="rt"><span>${n}</span><i style="--v:${v}%;--c:${v >= 85 ? '#3ddc84' : v >= 60 ? 'var(--gold)' : '#e2694d'}"></i><b>${v}</b></div>`).join('');
  const star = PAID.find((s) => s.id === opt.pick), more = $('more'); more.setAttribute('aria-checked', !!star); more.tabIndex = star ? 0 : -1; more.lastChild.textContent = star ? star.name.split(' ')[0] : 'More'; more.setAttribute('aria-label', star ? `${star.name}. Change star player` : 'More players'); if (star && more.dataset.star !== star.id) { more.dataset.star = star.id; portraits([star], more.querySelector('canvas')); }
  { const b = $('mine'), on = opt.pick === 'me'; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; b.lastChild.textContent = myOwn ? myOwn.name.split(' ')[0] : 'Create'; b.setAttribute('aria-label', myOwn ? `${myOwn.name}, your player. Play or change` : 'Make your own player'); b.classList.toggle('made', !!myOwn); }
  document.querySelectorAll('#roster button[data-id]').forEach((b) => { const on = b.dataset.id === opt.pick; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  startText(); $('maps').classList.toggle('open', vip()); document.querySelectorAll('fieldset').forEach((f) => f.querySelectorAll('button').forEach((b) => { const on = String(opt[f.dataset.k]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  { const s = chosen().map((id) => byId(id).name.split(' ')[0]); $('mates').textContent = s.length ? s.join(' + ') + (s.length < 2 ? ' + random' : '') : 'Random'; }
  $('tname').textContent = tm.name; $('tperk').textContent = `Whole squad: ${perkOf(tm)}`;
  document.querySelectorAll('#teams button').forEach((b) => { const on = b.dataset.id === opt.team; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  const look = mode === 'shop' && shopping === 'skins' ? tryOn : mode === 'maker' ? 'classic' : worn(who), key = [who, opt.team, look, who === 'me' ? lookKey() : ''].join();
  if (showId !== key) { show?.dispose(); show = makeFigure(d, tm, look); scene.add(show.root); show.cheer = 0.9; showId = key; }
  show.root.visible = posing();
}
function portraits(list, into) { // the buttons appear at once; their pictures are drawn once the page is up
  const W = 220, H = 150, jobs = list.map((d) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; if (into) { into.replaceWith(cv); return [d, cv]; }
    const b = document.createElement('button'); b.dataset.id = d.id; b.setAttribute('role', 'radio'); b.append(cv, d.name.split(' ')[0]); b.setAttribute('aria-label', `${d.name}, ${d.role}`); b.onclick = () => { opt.pick = d.id; sfx.ui(); save(); renderCard(); }; $('roster').append(b); return [d, cv];
  });
  setTimeout(() => {
    const rt = new THREE.WebGLRenderer({ antialias: true, alpha: true }); rt.debug.checkShaderErrors = false; rt.setSize(W, H); rt.toneMapping = THREE.ACESFilmicToneMapping;
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, W / H, 0.1, 20); s.add(new THREE.HemisphereLight('#ffe2c8', '#4a5270', 2)); const l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(2, 3, 4); s.add(l);
    for (const [d, cv] of jobs) {
      const f = makeFigure(d, TEAMS[0]); s.add(f.root); const p = { ...showP, heading: 0.3 }; for (let i = 0; i < 20; i++) f.update(p, { ball: { x: 0, y: 1, z: 1 } }, 0.05, 0);
      const y = (ICE ? 1.6 : 1.72) * f.s; c.position.set(0, y + 0.05, 2.5); c.lookAt(0, y, 0); rt.render(s, c); cv.getContext('2d').drawImage(rt.domElement, 0, 0); f.dispose();
    }
    rt.dispose(); rt.forceContextLoss();
  }, 60);
}
portraits(ROSTER);
{ const b = document.createElement('button'), i = document.createElement('b'), n = document.createElement('span'); b.id = 'more'; i.textContent = '+'; b.append(document.createElement('canvas'), i, n); b.setAttribute('role', 'radio'); b.onclick = () => openPlayers(); $('roster').append(b); }

{ const b = document.createElement('button'), i = document.createElement('b'), n = document.createElement('span'); b.id = 'mine'; i.textContent = '+'; b.append(document.createElement('canvas'), i, n); b.setAttribute('role', 'radio'); b.onclick = () => openMaker(); $('roster').append(b); }

// ---------- make your own player ----------
const lookKey = () => (myOwn ? JSON.stringify({ ...myOwn, name: '', r: 0 }) : '');
const LOOKS = [['tone', 'Skin', TONES], ['hair', 'Hair', ['Fade', 'Curls', 'Afro', 'Braid', 'Long', 'Bun', 'Mohawk', 'Bald', 'Spikes', 'Flat top', 'Ponytail', 'Two buns']], ['hairColor', 'Hair color', HAIR_COLORS], ['extra', 'Extra', ['None', 'Headband', 'Arm sleeve', 'Knee pad', 'Beard', 'Goggles']], ['shoe', ICE ? 'Skates' : BALL || GRID ? 'Cleats' : 'Shoes', SHOES], ['height', 'Height', ['Short', 'Average', 'Tall', 'Very tall', 'Giant']], ['build', 'Body', ['Slim', 'Regular', 'Strong']]];
const SWATCH = { tone: 'Skin tone', hairColor: 'Hair color', shoe: ICE ? 'Skate color' : 'Shoe color' }, ICE_SKILL = { three: 'Shot power', mid: 'Shot aim', fin: 'Strength', spd: 'Speed', hnd: 'Puck skills', def: 'Defense', reb: 'Toughness' }, SKILL = ICE ? ICE_SKILL : GRID ? { three: 'Long throws', mid: 'Short throws', fin: 'Power', spd: 'Speed', hnd: 'Hands', def: 'Tackling', reb: 'Strength' } : BALL ? { three: 'Contact', mid: 'Batting eye', fin: 'Power', spd: 'Speed', hnd: 'Pitching', def: 'Fielding', reb: 'Strength' } : { three: 'Three', mid: 'Mid-range', fin: 'Finishing', spd: 'Speed', hnd: 'Handles', def: 'Defense', reb: 'Rebounds' };
for (const [k, title, list] of LOOKS) { // one row of choices each
  const d = document.createElement('div'), h = document.createElement('span'), row = document.createElement('div'); d.className = 'mk'; h.textContent = title; row.className = 'opts'; row.dataset.k = k; row.setAttribute('role', 'group'); row.setAttribute('aria-label', title);
  list.forEach((v, i) => { const b = document.createElement('button'); if (SWATCH[k]) { b.className = 'sw'; b.style.background = v; b.setAttribute('aria-label', `${SWATCH[k]} ${i + 1}`); } else b.textContent = v; b.onclick = () => { myOwn[k] = i; sfx.ui(); keepMine(); }; row.append(b); }); d.append(h, row); $('mlook').append(d);
}
for (const k of STATS) {
  const d = document.createElement('div'), n = document.createElement('span'), i = document.createElement('i'), v = document.createElement('b'), mk = (t, dir) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-label', `${dir > 0 ? 'More' : 'Less'} ${SKILL[k]}`); b.dataset.dir = dir; b.onclick = () => { if (train(myOwn.r, k, dir)) { sfx.ui(); keepMine(); } }; return b; };
  d.className = 'sk'; d.dataset.k = k; n.textContent = SKILL[k]; d.append(n, mk('\u2212', -1), i, mk('+', 1), v); $('mskills').append(d);
}
function keepMine() { // saves as you go, so nothing is lost if you leave
  myOwn = clean(myOwn); setCustom('me', toPlayer(myOwn, 'me')); try { localStorage.setItem('rimlight-me', JSON.stringify(myOwn)); } catch { /* storage blocked */ } drawMaker();
}
function drawMaker() {
  document.querySelectorAll('#mlook .opts').forEach((r) => [...r.children].forEach((b, i) => { const on = myOwn[r.dataset.k] === i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  const left = BUDGET - spent(myOwn.r); $('mleft').textContent = left ? `${left} points left to spend.` : 'All points spent. Lower one skill to raise another.';
  document.querySelectorAll('.sk').forEach((d) => { const v = myOwn.r[d.dataset.k]; d.querySelector('i').style.setProperty('--v', `${v}%`); d.querySelector('b').textContent = v; const [a, b] = d.querySelectorAll('button'); a.disabled = v <= MIN; b.disabled = v >= MAX || !left; });
  $('mplay').textContent = `Play as ${myOwn.name.split(' ')[0]}`; renderCard();
}
const sure = (on) => { $('msure').hidden = !on; $('mdrop').hidden = on; };
function openMaker() { initAudio(); sure(false); sfx.ui(); myOwn ??= clean(FRESH); setMode('maker'); $('mname').value = myOwn.name === FRESH.name ? '' : myOwn.name; $('mnum').value = myOwn.num; $('mlist').scrollTop = 0; keepMine(); }
const leaveMaker = () => { sfx.ui(); setMode('select'); renderCard(); portraits([byId('me')], $('mine').querySelector('canvas')); $('mine').focus(); };
$('mdrop').onclick = () => { sfx.ui(); sure(true); $('msure').scrollIntoView({ block: 'nearest' }); $('mno').focus(); }; $('mno').onclick = () => { sfx.ui(); sure(false); $('mdrop').focus(); };
$('myes').onclick = () => { // removes the player you made, and what they were wearing; skins you own stay yours
  if (opt.pick === 'me') opt.pick = ROSTER[0].id; save(); readPurse(); delete purse.wear.me; savePurse(); try { localStorage.removeItem('rimlight-me'); } catch { /* storage blocked */ }
  sfx.ui(); setMode('select'); myOwn = null; setCustom('me', null); renderCard(); $('mine').focus();
};
$('mname').oninput = () => { const e = $('mname'), v = cleanName(e.value); if (v !== e.value) e.value = v; myOwn.name = v; keepMine(); };
$('mnum').oninput = () => { const e = $('mnum'); e.value = e.value.replace(/\D/g, ''); if (e.value) { myOwn.num = +e.value; keepMine(); } }; $('mnum').onblur = () => { $('mnum').value = myOwn.num; };
$('mback').onclick = leaveMaker; $('mplay').onclick = () => { opt.pick = 'me'; save(); if (show) show.cheer = 1.4; leaveMaker(); };
$('mrand').onclick = () => { for (const [k, , list] of LOOKS) myOwn[k] = Math.floor(Math.random() * list.length); myOwn.num = Math.floor(Math.random() * 100); $('mnum').value = myOwn.num; for (let i = 0; i < 60; i++) { const [a, b] = shuffle([...STATS]); if (train(myOwn.r, a, -1) && !train(myOwn.r, b, 1)) train(myOwn.r, a, 1); } sfx.perfect(); keepMine(); };

// ---------- skin shop ----------
let tryOn = 'classic', shopping = 'skins', tryP = STARS[0].id, tryM = ROSTER[0].id;
function drawShop() { // the chosen player wearing each skin
  const W = 220, H = 150, d = byId(opt.pick), tm = teamById(opt.team), rt = new THREE.WebGLRenderer({ antialias: true, alpha: true }); rt.setSize(W, H); rt.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(17, W / H, 0.1, 20), l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(2, 3, 4); s.add(new THREE.HemisphereLight('#ffe2c8', '#4a5270', 2), l);
  const people = shopping !== 'skins', pals = shopping === 'squad'; $('sgrid').classList.toggle('people', people); $('sgrid').setAttribute('role', pals ? 'group' : 'radiogroup'); $('shname').textContent = pals ? 'Choose your teammates' : people ? 'Star players' : 'Skin shop'; $('scash').hidden = pals; $('spals').hidden = !pals; $('srand').hidden = !pals; $('sback').hidden = pals;
  $('sgrid').replaceChildren(...(pals ? bench() : people ? PAID : SKINS).map((k) => {
    const f = people ? makeFigure(k, tm, pals ? worn(k.id) : undefined) : makeFigure(d, tm, k.id); s.add(f.root); const p = { ...showP, heading: 0.3 }; for (let i = 0; i < 20; i++) f.update(p, { ball: { x: 0, y: 1, z: 1 } }, 0.05, 0);
    const y = (ICE ? 1.45 : 1.62) * f.s; c.position.set(0, y + 0.05, 2.7); c.lookAt(0, y, 0); rt.render(s, c);
    const b = document.createElement('button'), cv = document.createElement('canvas'), n = document.createElement('span'), t = document.createElement('small'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(rt.domElement, 0, 0); f.dispose();
    n.textContent = people ? k.name.split(' ')[0] : k.name; b.dataset.id = k.id; b.setAttribute('role', pals ? 'checkbox' : 'radio'); b.append(cv, n, t); b.onclick = () => { if (pals) return toggleMate(k.id); people ? (tryP = k.id) : (tryOn = k.id); sfx.ui(); renderShop(); }; return b;
  }));
  rt.dispose(); rt.forceContextLoss();
}
const NAMES = { three: 'Three', mid: 'Mid-range', fin: 'Finishing', spd: 'Speed', hnd: 'Handles', def: 'Defense', reb: 'Rebounds' };
function renderPlayers(said) {
  const k = byId(tryP), has = hasStar(k.id), on = opt.pick === k.id, extra = VIPS.includes(k), short = k.price - purse.coins, first = k.name.split(' ')[0], h = SP && SP.stats(k), best = Object.entries(h || k.r).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, v]) => `${(SP ? SP.label : NAMES)[n]} ${v}`).join(', '); showCoins();
  $('sname').textContent = k.name; $('sblurb').textContent = said || `${SP ? SP.role(h) : k.role}. ${best}. ${!has && extra ? 'Comes with Mega Sports Unlimited.' : !has && short > 0 ? `You need ${short} more coin${short === 1 ? '' : 's'}.` : SP ? '' : k.blurb}`;
  $('sbuy').textContent = on ? `Playing as ${first}` : has ? `Play as ${first}` : extra ? 'See Unlimited' : `Unlock for ${k.price} coins`; $('sbuy').disabled = on || (!has && short > 0);
  $('sgrid').querySelectorAll('button').forEach((b) => { const s = byId(b.dataset.id), sel = s.id === k.id; b.setAttribute('aria-checked', sel); b.tabIndex = sel ? 0 : -1; b.querySelector('small').textContent = opt.pick === s.id ? 'Playing' : hasStar(s.id) ? 'Unlocked' : s.price ? `${s.price} coins` : 'Unlimited'; });
  renderCard();
}
// Pick up to two teammates. Choosing a third swaps out the first one.
function toggleMate(id) { tryM = id; const now = chosen(); opt.mates = now.includes(id) ? now.filter((x) => x !== id) : [...now, id].slice(-2); save(); sfx.ui(); if (show && opt.mates.includes(id)) show.cheer = 1.4; renderSquad(); }
function renderSquad() {
  const on = chosen(), names = on.map((id) => byId(id).name);
  $('sname').textContent = names.length ? names.join(' and ') : 'Two random teammates'; $('sblurb').textContent = names.length === 2 ? 'They play with you against bots and in your season.' : names.length ? 'Pick one more, or leave the last spot random.' : `Pick up to two players to have on the ${ICE ? 'ice' : BALL || GRID ? 'field' : 'court'} with you.`;
  $('sbuy').textContent = 'Done'; $('sbuy').disabled = false; $('srand').disabled = !names.length;
  $('sgrid').querySelectorAll('button').forEach((b) => { const x = on.includes(b.dataset.id); b.setAttribute('aria-checked', x); b.tabIndex = 0; b.querySelector('small').textContent = x ? 'On your team' : 'Pick'; });
  renderCard();
}
$('mateg').onclick = () => { initAudio(); sfx.ui(); readPurse(); shopping = 'squad'; tryM = chosen()[0] || bench()[0].id; setMode('shop'); drawShop(); renderShop(); };
$('srand').onclick = () => { opt.mates = []; save(); sfx.ui(); renderSquad(); };
function renderShop(said) {
  if (shopping === 'squad') return renderSquad();
  if (shopping === 'players') return renderPlayers(said);
  const k = skinById(tryOn), has = hasSkin(k.id), on = worn(opt.pick) === k.id, short = k.price - purse.coins, first = byId(opt.pick).name.split(' ')[0]; showCoins();
  $('sname').textContent = k.name; $('sblurb').textContent = said || (!has && k.vip ? `${k.blurb} Comes with Mega Sports Unlimited.` : !has && short > 0 ? `${k.blurb} You need ${short} more coin${short === 1 ? '' : 's'}.` : k.blurb);
  $('sbuy').textContent = on ? `${first} is wearing it` : has ? `Wear it on ${first}` : k.prize ? 'Win a season to get it' : k.vip ? 'See Unlimited' : `Buy for ${k.price} coins`; $('sbuy').disabled = on || (!has && (k.prize || short > 0));
  $('sgrid').querySelectorAll('button').forEach((b) => { const s = skinById(b.dataset.id), sel = s.id === k.id; b.setAttribute('aria-checked', sel); b.tabIndex = sel ? 0 : -1; b.querySelector('small').textContent = worn(opt.pick) === s.id ? 'Wearing' : hasSkin(s.id) ? 'Owned' : s.prize ? 'Season prize' : s.vip ? 'Unlimited' : `${s.price} coins`; });
  renderCard();
}
function openPlayers() { initAudio(); sfx.ui(); readPurse(); shopping = 'players'; if (PAID.some((s) => s.id === opt.pick)) tryP = opt.pick; setMode('shop'); drawShop(); renderShop(); }
$('shopgo').onclick = () => { initAudio(); sfx.ui(); readPurse(); shopping = 'skins'; tryOn = worn(opt.pick); setMode('shop'); drawShop(); renderShop(); };
const leaveShop = () => { sfx.ui(); setMode('select'); renderCard(); $(shopping === 'players' ? 'more' : shopping === 'squad' ? 'mateg' : 'shopgo').focus(); }; $('sback').onclick = leaveShop; $('football').onclick = () => { location.href = '/football/'; }; $('baseball').onclick = () => { location.href = '/baseball/'; }; $('hockey').onclick = () => { location.href = '/hockey/'; }; // each sport is its own page
$('sbuy').onclick = () => { // buying puts it straight on
  if (shopping === 'squad') return leaveShop();
  readPurse(); if (shopping === 'players') { const s = byId(tryP), had = hasStar(s.id); if (!had && VIPS.includes(s)) return openU(); if (!had && !sign(purse, s.id)) return renderShop(); savePurse(); opt.pick = s.id; save(); had ? sfx.ui() : sfx.perfect(); if (show) show.cheer = 1.4; return renderShop(had ? '' : `You unlocked ${s.name}. Press Back to start a game.`); }
  const k = skinById(tryOn), had = hasSkin(k.id); if (!had && k.vip) return openU(); if (!had && !buy(purse, k.id)) return renderShop();
  wear(purse, opt.pick, k.id, vip()); savePurse(); had ? sfx.ui() : sfx.perfect(); if (show) show.cheer = 1.4; renderShop(had ? '' : `You bought ${k.name}. It works on every player you pick.`);
};
// The player code used to hand out every skin and star. Once per browser, take those free ones back; anything earned later stays.
function takeBack() {
  try { if (localStorage.getItem('rimlight-fair')) return; localStorage.setItem('rimlight-fair', '1'); } catch { return; }
  if (unlocked > 1) return; readPurse(); if (purse.owned.length < 19 || purse.stars.length < 12) return; // how many there were when they were free
  purse.owned = ['classic']; purse.stars = []; purse.wear = {}; savePurse(); if (STARS.some((s) => s.id === opt.pick)) { opt.pick = ROSTER[0].id; save(); }
}
const got2 = () => unlocked > 1;
async function unlock(code) {
  const got = Math.max(+cloud.who?.admin || 0, code ? await checkCode(code) : 0); if (!got) return false; if (got <= unlocked) return true;
  unlocked = got; checking = false; takeBack(); readPurse(); savePurse(); if (got > 1) $('snote').textContent = 'Your code unlocked everything.'; $('locktile')?.remove(); $('code').hidden = got > 1; portraits([ADMIN]); $('roster').classList.add('nine'); return true;
}
const stored = () => { try { return localStorage.getItem('rimlight-code'); } catch { return null; } };
const openCode = () => { $('cbox').hidden = false; $('cmsg').textContent = ''; $('cin').focus(); }, closeCode = () => { $('cbox').hidden = true; };
$('code').onclick = openCode; $('cback').onclick = closeCode;
if (!unlocked) { const b = document.createElement('button'), i = document.createElement('b'); b.id = 'locktile'; i.textContent = '?'; b.append(i, 'Code'); b.setAttribute('aria-label', 'Enter code'); b.onclick = openCode; $('roster').append(b); $('roster').classList.add('nine'); } else $('code').hidden = true;
// Checking a saved code takes a moment, so it never holds up the page.
if (stored() || cloud.who?.admin) { const first = opt.pick; $('code').hidden = checking = true; unlock(stored()).then((ok) => { checking = false; if (!ok) { $('code').hidden = false; takeBack(); readPurse(); showCoins(); return; } if (saved.pick === 'admin' && opt.pick === first && mode !== 'play') opt.pick = 'admin'; if (got2() && VIPS.some((p) => p.id === saved.pick) && opt.pick === first && mode !== 'play') opt.pick = saved.pick; if (got2() && MAPS[saved.map]?.vip && opt.map === 'rooftop' && mode !== 'play') opt.map = saved.map; label(); if (mode === 'select') renderCard(); }); } else takeBack();
$('cform').onsubmit = async (e) => {
  e.preventDefault(); $('cmsg').textContent = 'Checking.';
  if (await unlock($('cin').value)) { try { localStorage.setItem('rimlight-code', $('cin').value); } catch { /* storage blocked */ } $('cin').value = ''; opt.pick = 'admin'; save(); closeCode(); initAudio(); toSelect(); } else $('cmsg').textContent = 'That code is not right.';
};
for (const x of TEAMS) { const b = document.createElement('button'); b.dataset.id = x.id; b.setAttribute('role', 'radio'); b.style.cssText = `background:${x.main};color:${x.text}`; b.textContent = x.short; b.setAttribute('aria-label', `${x.name}, ${perkOf(x)}`); b.title = x.name; b.onclick = () => { opt.team = x.id; sfx.ui(); save(); renderCard(); }; $('teams').append(b); }
$('anyteam').onclick = () => { opt.team = shuffle(TEAMS.filter((x) => x.id !== opt.team))[0].id; sfx.ui(); save(); renderCard(); };
for (const id of ['roster', 'teams', 'sgrid']) $(id).addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return; e.preventDefault(); const c = [...$(id).querySelectorAll('[data-id]')], b = c[(c.findIndex((x) => x.getAttribute('aria-checked') === 'true') + k + c.length) % c.length]; b.click(); b.focus(); });
document.querySelectorAll('fieldset button').forEach((b) => (b.onclick = () => { const k = b.parentElement.dataset.k; if (k === 'map' && MAPS[b.dataset.v].vip && !vip()) return openU(); opt[k] = k === 'quarter' ? +b.dataset.v : b.dataset.v; sfx.ui(); save(); renderCard(); }));
if (myOwn) portraits([byId('me')], $('mine').querySelector('canvas'));
const toSelect = () => { leave(); newSim(true); setMode('select'); renderCard(); };
const toMenu = () => { sfx.ui(); leave(); if (ALT) { location.href = '/play/'; return; } newSim(true); setMode('title'); $('play').focus(); }; document.querySelectorAll('.menu').forEach((b) => (b.onclick = toMenu)); // back to the starting screen
const startGame = (watch = false) => { initAudio(); setMap(opt.map); newSim(false, null, watch); $('again').textContent = watch ? 'Watch another' : 'Play again'; $('again').disabled = false; setMode('play'); camX = 0; };
// ---- Accounts: optional, and hidden until the online storage is there ----
let way = 'join'; const closeAcct = () => { if (!$('akeep').hidden) return location.reload(); $('abox').hidden = true; $('acct').focus(); };
const WAYS = { join: ['Sign up', 'I have an account'], in: ['Log in', 'Make an account'], forgot: ['Change password', 'Back to log in'] };
function showAcct(to = 'join') { const u = cloud.who, on = u && !lapsed; way = to; $('abox').hidden = false; $('amsg').textContent = ''; $('apass').value = $('arec').value = ''; $('aform').hidden = !!on; $('ain').hidden = !on; $('akeep').hidden = true;
  $('ahead').textContent = on ? u.name : way === 'forgot' ? 'Forgot password' : WAYS[way][0]; $('ago').textContent = WAYS[way][0]; $('aflip').textContent = WAYS[way][1]; $('apass').autocomplete = way === 'in' ? 'current-password' : 'new-password'; $('apl').textContent = way === 'forgot' ? 'New password' : 'Password'; $('anote').hidden = way !== 'join'; $('afnote').hidden = $('arl').hidden = way !== 'forgot'; $('arec').required = way === 'forgot'; $('aforgot').hidden = way !== 'in'; $('agone').hidden = true; $('agpass').value = ''; if (!on) { if (u) $('aname').value = u.name; $(!$('aname').value ? 'aname' : way === 'forgot' ? 'arec' : 'apass').focus(); } }
let lapsed = false; const label = () => { $('unl').textContent = vip() ? 'You have Unlimited' : 'Get Unlimited'; $('acct').textContent = cloud.who && !lapsed ? cloud.who.name : cloud.who ? 'Log in' : 'Sign up or log in'; };
$('acct').onclick = () => { sfx.ui(); showAcct(cloud.who ? 'in' : 'join'); }; $('aflip').onclick = () => showAcct(way === 'in' ? 'join' : 'in'); $('aforgot').onclick = () => showAcct('forgot'); $('akept').onclick = () => location.reload(); $('aback').onclick = $('aclose').onclick = closeAcct;
const working = async (msg, fn) => { const bs = $('abox').querySelectorAll('button'); bs.forEach((b) => (b.disabled = true)); $('amsg').textContent = msg; const r = await fn(); if (r.ok && !r.recovery) return location.reload(); bs.forEach((b) => (b.disabled = false)); if (r.ok) { $('aform').hidden = true; $('akeep').hidden = false; $('ahead').textContent = 'Write this down'; $('acode').textContent = r.recovery; $('amsg').textContent = ''; return $('akept').focus(); } $('amsg').textContent = r.msg || 'Something went wrong. Try again in a moment.'; };
$('aform').onsubmit = (e) => { e.preventDefault(); const n = $('aname').value.trim(), p = $('apass').value; working({ join: 'Making your account.', in: 'Logging in.', forgot: 'Changing your password.' }[way], () => (way === 'join' ? cloud.signUp(n, p) : way === 'forgot' ? cloud.reset(n, $('arec').value, p) : cloud.logIn(n, p))); };
$('aout').onclick = () => working('Saving, then logging out.', cloud.logOut); $('adel').onclick = () => { $('agone').hidden = false; $('agpass').focus(); }; $('agone').onsubmit = (e) => { e.preventDefault(); working('Deleting your account.', () => cloud.erase($('agpass').value)); };
const between = () => (mode === 'title' || mode === 'select') && !net && $('abox').hidden && $('ubox').hidden && $('lobby').hidden && $('cbox').hidden, sync = async () => { if (cloud.who && !lapsed) { if (between() && cloud.settle()) return location.reload(); await cloud.push(); } };
// ---- Mega Sports Unlimited: sign in, pay on Commas, and come back to everything unlocked ----
let online = false, watch$ = 0; const inBox = () => !$('ubox').hidden, sayU = (s) => { $('umsg').textContent = s; };
function openU() { sfx.ui(); $('ubox').hidden = false; $('uform').hidden = true; sayU(''); drawU(); ($('ugo').hidden ? $('uback') : $('ugo')).focus(); }
function drawU() {
  const has = vip(), u = cloud.who && !lapsed ? cloud.who : null, open = online && cloud.pay, p = $('ustep'); $('ulead').textContent = has ? 'You have it. Everything here is unlocked:' : `${PRICE}, paid once. You get:`; $('ulist').hidden = false; p.replaceChildren(); $('upaid').hidden = has || !open || !u; $('ugo').hidden = !has && !open;
  if (has) $('ugo').textContent = 'Pick a player'; else if (!open) p.textContent = 'Checkout is opening soon. Nothing can be bought yet.'; else if (!u) { p.textContent = 'First, make a free account or log in, so your purchase stays with you on every device.'; $('ugo').textContent = 'Sign up or log in'; }
  else { const b = document.createElement('b'); b.textContent = u.name; p.append('When checkout asks for your Mega Sports username, type ', b, '.'); $('ugo').textContent = `Check out for ${PRICE}`; }
  $('unote').textContent = has ? '' : 'You pay on Commas, a separate checkout page. This site never sees your card. The game stays free without Unlimited. Under 18? Ask a parent or guardian first.';
}
function closeU() { clearInterval(watch$); watch$ = 0; $('ubox').hidden = true; if (/unlimited=/.test(location.search)) history.replaceState(null, '', location.pathname); $(mode === 'shop' ? 'sbuy' : mode === 'select' ? 'start' : 'unl').focus(); }
const showU = () => { cloud.settle(); location.replace(`${location.pathname}?unlimited=1`); };
async function checkU() { if (!inBox() || !cloud.who || lapsed || vip()) return; await cloud.pull(); if (cloud.arrived()) showU(); }
$('unl').onclick = () => openU(); $('uback').onclick = closeU; $('upaid').onclick = () => { $('uform').hidden = !$('uform').hidden; if (!$('uform').hidden) $('umail').focus(); };
$('ugo').onclick = () => {
  if (vip()) { closeU(); initAudio(); if (mode !== 'select') toSelect(); return openPlayers(); }
  if (!cloud.who || lapsed) { history.replaceState(null, '', `${location.pathname}?unlimited=1`); $('ubox').hidden = true; return showAcct(cloud.who ? 'in' : 'join'); }
  window.open(LINK, '_blank', 'noopener'); sayU('Finish in the other tab, then come back. This page unlocks by itself when the payment arrives.'); watch$ ||= setInterval(checkU, 6000);
};
$('uform').onsubmit = async (e) => { e.preventDefault(); sayU('Checking your order.'); await cloud.push(); const r = await cloud.claim($('umail').value, $('uord').value); if (r.ok) return showU(); sayU(r.msg || 'Something went wrong. Try again in a moment.'); };
addEventListener('visibilitychange', () => { if (!document.hidden) checkU(); }); label(); if (new URLSearchParams(location.search).has('unlimited')) openU();
cloud.ready().then(async (ok) => { online = ok; if (inBox()) drawU(); if (!ok) return; $('acct').hidden = false; label(); if (cloud.who) { lapsed = (await cloud.pull()) === 'out'; label(); if (inBox()) { if (cloud.arrived()) return showU(); drawU(); } sync(); } setInterval(sync, 5000); addEventListener('visibilitychange', () => { if (document.hidden && !lapsed) cloud.push(true); }); });
if (!/firefox/i.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear saved progress
$('play').onclick = () => { initAudio(); sfx.ui(); toSelect(); };
$('start').onclick = () => { if (opt.foe === 'bot') startGame(); else if (opt.foe === 'threes') startShootout(); else if (opt.foe === 'watch') startGame(true); else if (opt.foe === 'season') openSeason(); else if (opt.foe === 'friend') openLobby(); else findPlayer(!opt.met); }; $('again').onclick = () => { if (sim.shootout) startShootout(); else if (seasonGame) openSeason(); else if (!net) startGame(watching); else if (net.role === 'host') hostStart(); else { net.send({ k: 'again' }); $('again').textContent = 'Asking for a rematch'; $('again').disabled = true; } }; $('change').onclick = $('quit').onclick = toSelect; $('resume').onclick = () => resume();
const mute = () => { setMuted(!isMuted()); $('mute').textContent = `Sound: ${isMuted() ? 'off' : 'on'}`; }; $('mute').onclick = mute;

// ---------- season ----------
let season = null, titles = 0;
try { const all = JSON.parse(localStorage.getItem('rimlight-season') || 'null'), x = NEST ? all?.[NEST] : all; season = loadSeason(x?.now, (id) => !!teamById(id)); titles = Number.isInteger(x?.titles) && x.titles > 0 ? x.titles : 0; } catch { /* nothing saved */ }
const saveSeason = () => { try { const old = JSON.parse(localStorage.getItem('rimlight-season') || 'null') || { now: null, titles: 0 }; localStorage.setItem('rimlight-season', JSON.stringify(NEST ? { ...old, [NEST]: { now: season, titles } } : { ...old, now: season, titles })); } catch { /* storage blocked */ } };
const place4 = (n) => ['1st', '2nd', '3rd'][n - 1] || `${n}th`;
function openSeason() { leave(); if (mode !== 'select') newSim(true); initAudio(); if (!season) { season = advance(newSeason(opt.team, rivals(teamById(opt.team)).map((t) => t.id), Math.random, ALT && !GRID)); saveSeason(); } setMode('season'); drawSeason(); }
function drawSeason() {
  const s = season, T = (i) => teamById(s.teams[i]), o = opponent(s), table = standings(s), at = table.findIndex((x) => x.i === 0) + 1, w = s.table[0], cups = titles ? ` Titles won: ${titles}.` : '';
  $('sntitle').textContent = s.stage === 'season' ? 'Season' : s.champion === 0 ? 'Champions!' : 'Playoffs';
  $('snlead').textContent = s.stage === 'season' ? `${T(0).name}: ${w.w} won, ${w.l} lost, ${place4(at)} of 9. Finish in the top 4 to reach the playoffs.${cups}` : s.champion === 0 ? `The ${T(0).name} won it all. The Champion skin is yours in the skin shop.${cups}` : o === null ? `${at > 4 ? `You finished ${place4(at)}, so you missed the playoffs.` : 'You were knocked out.'} The ${T(s.champion).name} won the title.${cups}` : s.stage === 'final' ? `This is the final. Win it for the trophy, 1000 coins and the Champion skin.${cups}` : `You finished ${place4(at)}. Win the semifinal to reach the final.${cups}`;
  const el = (n, t, c) => { const e = document.createElement(n); if (t !== undefined) e.textContent = t; if (c) e.className = c; return e; }, head = el('tr'), rows = table.map((x, n) => { const r = el('tr', undefined, `${x.i === 0 ? 'u' : ''}${n === 4 ? ' sep' : ''}`); r.append(el('td', `${n + 1}. ${T(x.i).name}`), el('td', x.w), el('td', x.l), el('td', x.diff > 0 ? `+${x.diff}` : x.diff)); return r; });
  head.append(el('th', 'Team'), el('th', 'Won'), el('th', 'Lost'), el('th', '+/-')); $('sntable').replaceChildren(head, ...rows);
  const game = (g, name) => { const d = el('div', undefined, 'tie'); d.append(el('small', name)); for (const i of [g.a, g.b]) d.append(el('p', T(i).name, `${g.win === i ? 'won' : g.win !== null ? 'out' : ''}${i === 0 ? ' mine' : ''}`)); return d; };
  $('sncup').hidden = s.stage === 'season'; $('sntable').parentNode.hidden = s.stage !== 'season'; $('sncup').replaceChildren(...(s.semis ? s.semis.map((g, n) => game(g, `Semifinal ${n + 1}`)) : []), ...(s.final ? [game(s.final, 'Final')] : []));
  $('sngo').textContent = o === null ? `New season with ${teamById(opt.team).name}` : `${s.stage === 'season' ? `Game ${w.w + w.l + 1} of ${GAMES}` : s.stage === 'final' ? 'Final' : 'Semifinal'}: play ${T(o).name}`; $('snnew').hidden = o === null; $('snnew').textContent = 'Start over'; $('sngo').focus();
}
$('sngo').onclick = () => {
  const o = opponent(season); if (o === null) { season = null; openSeason(); return; }
  initAudio(); setMap(opt.map); newSim(false, null, false, [teamById(season.team), teamById(season.teams[o])]); $('again').disabled = false; setMode('play'); camX = 0;
};
$('snnew').onclick = () => { if ($('snnew').textContent === 'Start over') { $('snnew').textContent = 'Erase this season?'; return; } season = null; openSeason(); }; // two presses, so nobody loses a season by accident
$('snback').onclick = () => toSelect();
/** Saves your result. Returns a line about the prize when the season has just ended for you. */
function seasonResult(margin) {
  const coins = played(season, margin); if (coins) { readPurse(); purse.coins += coins; if (season.champion === 0) { titles++; if (!purse.owned.includes('champ')) purse.owned.push('champ'); } savePurse(); } saveSeason();
  return !coins ? '' : season.champion === 0 ? `You won the title: ${coins} coins and the Champion skin!` : `Playoff prize: ${coins} coins.`;
}

// ---------- online ----------
let net = null, me = 0, iPaused = false, theirs = null, outEv = [], sendT = 0, lastInput = '', shotDone = false;
const myLook = () => (opt.pick === 'me' ? forOnline(myOwn) : undefined), theirPlayer = (x, id) => ({ ...toPlayer(x, id), name: 'Custom Player' }); // typed names are never sent
const hello = () => ({ k: 'hi', pick: opt.pick, look: myLook(), team: opt.team, skin: worn(opt.pick) });
const flip = (t) => ({ ...t, main: t.trim, trim: t.main, text: t.main });
const kit = (id, alt) => { const t = teamById(id) || TEAMS[0]; return alt ? flip(t) : t; };
function leave() { if (net) { net.close(); net = null; } me = 0; iPaused = false; theirs = null; outEv = []; }
function begin(o) { if (joinCode) { joinCode = ''; history.replaceState(null, '', location.pathname); } iPaused = false; outEv = []; lastInput = ''; newSim(false, o); $('again').disabled = false; $('again').textContent = 'Play again'; setMode('play'); camX = 0; if (document.hidden) pause(); }
function hostStart() { // the host picks squads and settles jersey colours, then tells the guest
  const a = kit(opt.team), alt = colorGap(a, kit(theirs.team)) < 100; let tb = theirs.team; if (alt && colorGap(a, kit(tb, true)) < 100) tb = shuffle(rivals(a))[0].id;
  const useAlt = alt && tb === theirs.team, rest = shuffle(ROSTER.map((p) => p.id).filter((x) => x !== opt.pick && x !== theirs.pick));
  const mineId = opt.pick === 'me' ? 'c0' : opt.pick; if (mineId === 'c0') setCustom('c0', toPlayer(myOwn, 'c0')); if (theirs.look) setCustom('c1', theirPlayer(theirs.look, 'c1'));
  const m = { k: 'go', looks: [myLook() || null, theirs.look || null], home: [mineId, ...rest.splice(0, 2)], away: [theirs.pick, ...rest.splice(0, 2)], ta: opt.team, tb, alt: useAlt, quarter: opt.quarter, map: opt.map, skins: [worn(opt.pick), theirs.skin] };
  net.send(m); setMap(opt.map); begin({ home: m.home, away: m.away, sides: [a, kit(tb, useAlt)], quarter: opt.quarter, skins: m.skins });
}
const squad = (a) => Array.isArray(a) && a.length === 3 && a.every((x) => x !== 'me' && byId(x));
function theirSquads(m) { // homemade players have to exist before the squads can be checked
  if (m.looks?.[0]) setCustom('c0', theirPlayer(m.looks[0], 'c0')); if (opt.pick === 'me') setCustom('c1', toPlayer(myOwn, 'c1')); return squad(m.home) && squad(m.away);
}
function onMessage(m) {
  if (m.k === 'pause' && mode === 'play') { iPaused = false; setMode('pause'); }
  else if (m.k === 'resume' && under() === 'pause') { iPaused = false; setMode('play'); }
  else if (net.role === 'host') {
    if (m.k === 'hi' && !theirs) { const own = m.pick === 'me'; theirs = { pick: own ? 'c1' : byId(m.pick) && !/^c\d$/.test(m.pick) ? m.pick : 'rook', look: own ? forOnline(m.look) : null, team: teamById(m.team) ? m.team : 'tide', skin: skinById(m.skin).id }; hostStart(); }
    else if (m.k === 'in' && mode === 'play') applyInput(sim, m);
    else if (m.k === 'again' && under() === 'over') hostStart();
  } else if (m.k === 'go' && theirSquads(m)) { me = 1; setMap(m.map); begin({ home: m.home, away: m.away, sides: [kit(m.ta), kit(m.tb, !!m.alt)], quarter: [60, 120, 180].includes(m.quarter) ? m.quarter : 60, skins: [0, 1].map((i) => skinById(m.skins?.[i]).id) }); }
  else if (m.k === 's' && (mode === 'play' || mode === 'over')) receive(sim, m);
}
// Random opponents
let lookT = 0;
function findPlayer(ask) {
  leave(); initAudio(); $('lobby').hidden = false; $('lpick').hidden = $('lwait').hidden = true; $('ltitle').textContent = ask ? 'Play a random person' : 'Finding a player'; $('lme').textContent = `You are ${byId(opt.pick).name}, playing for ${teamById(opt.team).name}.`;
  $('lnote').hidden = false; $('lbot').hidden = false; $('lfind').hidden = !ask; $('lfind').textContent = 'Find a player'; clearTimeout(lookT);
  if (ask) { $('lmsg').textContent = 'We match you with someone else who is looking for a game right now.'; $('lfind').focus(); return; }
  $('lmsg').textContent = 'Looking for someone. The game starts by itself, so keep this tab open.'; $('lbot').focus(); lookT = setTimeout(() => { if (net?.random && !net.ready) $('lmsg').textContent = 'Nobody else is looking right now. Keep waiting, or play a bot.'; }, 20000);
  const l = (net = new Link('find', { code() {}, open: () => { if (l !== net) return; if (l.role === 'join') l.send(hello()); $('lmsg').textContent = 'Found someone. Starting the game.'; }, message: (m) => { if (l === net) onMessage(m); },
    fail: (why) => { if (l !== net) return; net = null; clearTimeout(lookT); if (!posing()) toSelect(); findPlayer(true); $('ltitle').textContent = 'Play online'; $('lmsg').textContent = why; $('lfind').textContent = 'Find another player'; } })); l.find();
}
$('lfind').onclick = () => { opt.met = true; save(); sfx.ui(); findPlayer(); }; $('lbot').onclick = () => { leave(); opt.foe = 'bot'; startGame(); };
const startText = () => { $('qlen').hidden = opt.foe === 'threes'; $('diff').hidden = opt.foe !== 'bot' && opt.foe !== 'season'; $('start').textContent = opt.foe === 'player' ? 'Find a player' : opt.foe === 'friend' ? (joinCode ? `Join game ${joinCode}` : 'Invite a friend') : opt.foe === 'watch' ? 'Watch a game' : opt.foe === 'threes' ? 'Start contest' : opt.foe === 'season' ? (season && season.stage !== 'done' ? 'Continue season' : 'Start a season') : 'Start game'; };
function connect(role, code) {
  leave(); initAudio(); $('lpick').hidden = true; $('lmsg').textContent = role === 'host' ? 'Setting up your game.' : 'Connecting to the other player.';
  const l = (net = new Link(role, {
    code: (c) => { $('lwait').hidden = false; $('lshow').textContent = c; $('lcopy').textContent = 'Copy invite link'; $('lmsg').textContent = 'Waiting for the other player. The game starts when they join, so keep this tab open.'; },
    open: () => { if (l === net && role === 'join') l.send(hello()); $('lmsg').textContent = 'Connected. Starting the game.'; },
    message: (m) => { if (l === net) onMessage(m); },
    fail: (why) => { if (l !== net) return; net = null; if (!posing()) { toSelect(); } openLobby(why); },
  })); l.start(code);
}
function openLobby(msg = '') {
  $('lobby').hidden = false; $('lpick').hidden = false; $('lwait').hidden = $('lnote').hidden = $('lfind').hidden = $('lbot').hidden = true; $('ltitle').textContent = 'Play a friend'; $('lmsg').textContent = msg; $('lcode').value = joinCode;
  $('lme').textContent = `You are ${byId(opt.pick).name}, playing for ${teamById(opt.team).name}. Go back to change that.`; (joinCode ? $('lform').querySelector('button') : $('lhost')).focus();
}
let joinCode = cleanCode(new URLSearchParams(location.search).get('join'));
$('lhost').onclick = () => connect('host'); $('lback').onclick = () => { leave(); $('lobby').hidden = true; };
$('lform').onsubmit = (e) => { e.preventDefault(); const c = cleanCode($('lcode').value); if (c.length !== 5) { $('lmsg').textContent = 'The code has five letters and numbers.'; return; } joinCode = c; connect('join', c); };
$('lcopy').onclick = async () => { const u = `${location.origin}${ICE ? '/hockey/' : BALL ? '/baseball/' : GRID ? '/football/' : '/play/'}?join=${$('lshow').textContent}`; try { await navigator.clipboard.writeText(u); $('lcopy').textContent = 'Link copied'; } catch { $('lmsg').textContent = `Send this link: ${u}`; } };
addEventListener('pagehide', () => net?.close());
const under = () => (mode === 'replay' ? rp.back : mode); // the screen a replay will return to
function pause() { if (under() !== 'play') return; if (net) { iPaused = true; net.send({ k: 'pause' }); } setMode('pause'); }
function resume() { if (mode !== 'pause' || (net && !iPaused)) return; if (net) net.send({ k: 'resume' }); setMode('play'); }

// ---------- full screen ----------
const canFull = !!document.fullscreenEnabled, fullBtns = [...document.querySelectorAll('.full')];
fullBtns.forEach((b) => { b.hidden = !canFull; b.onclick = toggleFull; });
function toggleFull() { if (canFull) (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); }
document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; fullBtns.forEach((b) => (b.textContent = on ? 'Exit full screen' : 'Full screen')); if (!on) pause(); }); // Esc leaves full screen, so pause too

// ---------- input ----------
const down = new Set(); let shootHeld = false; const edge = { shoot: false, slap: false, pass: false, cross: false, swap: false };
const stick = { x: 0, z: 0, run: false, id: null };
function clearInput() { dropStick(); down.clear(); shootHeld = false; for (const k in edge) edge[k] = false; }
addEventListener('keydown', (e) => {
  if (e.metaKey || (e.ctrlKey && (mode !== 'play' || e.code === 'KeyR'))) return;
  if (e.code === 'KeyM' && !e.repeat && e.target.tagName !== 'INPUT') mute(); if (e.target.tagName === 'INPUT' && e.code !== 'Escape') return;
  if (mode === 'replay') { const go = /^(Escape|Space|Enter|KeyP)$/.test(e.code); if (go || /^(Key[WASDER]|Arrow|Shift)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (go) /^(Escape|KeyP)$/.test(e.code) ? endReplay() : nextClip(); else if (e.code === 'KeyF' && !e.ctrlKey) toggleFull(); else down.add(e.code); return; }
  if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (mode === 'play') pause(); else if (mode === 'shop') leaveShop(); else if (mode === 'maker') leaveMaker(); else if (mode === 'season') toSelect(); else if (mode === 'pause') resume(); else if (!$('cbox').hidden) closeCode(); else if (!$('abox').hidden) closeAcct(); else if (!$('ubox').hidden) closeU(); else if (!$('lobby').hidden) $('lback').click(); return; }
  if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey) toggleFull();
  if (mode !== 'play') return;
  if (/^(Key[WASDERQ]|Digit1|Numpad1|Space|Arrow|Shift)/.test(e.code)) e.preventDefault();
  if (e.repeat) return; down.add(e.code); if (e.code === 'KeyQ') edge.cross = true; if (e.code === 'KeyE') { edge.shoot = true; shootHeld = true; } if (e.code === 'KeyR') edge.pass = true; if (ALT && /^(Digit|Numpad)1$/.test(e.code)) { edge.slap = true; shootHeld = true; }
});
addEventListener('keyup', (e) => { down.delete(e.code); if (e.code === 'KeyE' || (ALT && /^(Digit|Numpad)1$/.test(e.code))) shootHeld = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
let finger = false; addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; }, true);
addEventListener('mousedown', (e) => { if (mode !== 'play' || finger || e.target.closest?.('#stick,#btns,#tpause')) return; e.preventDefault(); if (e.button === 2 || (e.button === 0 && e.ctrlKey)) { edge.shoot = true; shootHeld = true; } else if (e.button === 0) edge.pass = true; });
addEventListener('mouseup', (e) => { if (e.button === 2 || e.button === 0) shootHeld = false; });
addEventListener('blur', () => { if (net || watching) clearInput(); else pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
// The stick starts wherever your thumb lands. Sixteen directions keep online messages small.
function dropStick() { stick.x = stick.z = 0; stick.run = false; stick.id = null; $('ring').style.transform = $('nub').style.transform = ''; $('ring').classList.remove('run'); }
{
  const s = $('stick'), R = 52; let ox = 0, oy = 0;
  const at = (e) => {
    const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), a = Math.round(Math.atan2(dy, dx) / (Math.PI / 8)) * (Math.PI / 8), go = d > 12, k = Math.min(1, R * 1.3 / (d || 1));
    stick.x = go ? Math.round(Math.cos(a) * 100) / 100 : 0; stick.z = go ? Math.round(Math.sin(a) * 100) / 100 : 0; stick.run = d > R * 1.15;
    $('nub').style.transform = `translate(${dx * k}px,${dy * k}px)`; $('ring').classList.toggle('run', stick.run);
  };
  s.addEventListener('pointerdown', (e) => {
    if (mode !== 'play' || stick.id !== null) return; e.preventDefault(); try { s.setPointerCapture(e.pointerId); } catch { /* already lifted */ } stick.id = e.pointerId;
    const b = s.getBoundingClientRect(), pad = R + 14, mx = b.left + b.width / 2, my = b.top + b.height / 2, wx = Math.max(0, b.width / 2 - pad), wy = Math.max(0, b.height / 2 - pad); ox = clamp(e.clientX, mx - wx, mx + wx); oy = clamp(e.clientY, my - wy, my + wy);
    $('ring').style.transform = `translate(${ox - mx}px,${oy - my}px)`; at(e);
  });
  s.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) at(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(n, (e) => { if (e.pointerId === stick.id) dropStick(); });
  const press = (id, fn, up) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode !== 'play') return; try { b.setPointerCapture(e.pointerId); } catch { /* already lifted */ } b.classList.add('on'); fn(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('on'); up?.(); }); };
  press('tshoot', () => { edge.shoot = true; shootHeld = true; }, () => { shootHeld = false; }); press('tslap', () => { edge.slap = true; shootHeld = true; }, () => { shootHeld = false; }); press('tpass', () => { edge.pass = true; }); press('tcross', () => { edge.cross = true; }); $('tpause').onclick = () => pause();
}
function feed() {
  const i = sim.inputs[me], k = (...c) => c.some((x) => down.has(x)); i.mx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); i.mz = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); i.sprint = k('ShiftLeft', 'ShiftRight'); if (stick.x || stick.z) { i.mx = stick.x; i.mz = stick.z; i.sprint = stick.run; } i.shootHeld = shootHeld;
  if (me === 1) { // guest: send controls, with the shot timing seen on this screen
    const u = sim.users[1], e = Object.keys(edge).filter((x) => edge[x]), key = [i.mx, i.mz, +i.sprint, +shootHeld].join(); if (e.includes('shoot') || e.includes('slap')) shotDone = false;
    if (key !== lastInput || e.length) { const t = u.state === WIND && (BALL || sim.ball.holder === u) ? u.t : 0; if (!shootHeld && u.state === WIND) shotDone = true; net?.send({ k: 'in', i: [i.mx, i.mz, i.sprint, shootHeld], e, t }); lastInput = key; }
    for (const x in edge) edge[x] = false; return;
  }
  for (const e in edge) if (edge[e]) { i[e] = true; edge[e] = false; }
}

// ---------- replays ----------
const RATE = { td: 3, int: 2.5, sack: 2, homer: 3, grab: 1.5, dunk: 3, block: 2.5, goal: 3, save: 1.5 };
function markPlay(e, kind) { // remember it for the highlights
  const late = sim.q >= LAST && sim.clock < 20, c = sim.clock === Infinity ? 0 : Math.max(0, Math.ceil(sim.clock)), what = kind === 'td' ? 'Touchdown' : kind === 'int' ? 'Interception' : kind === 'sack' ? 'Sack' : kind === 'homer' ? 'Home run' : kind === 'grab' ? (e.dive ? 'Diving catch' : 'Catch') : kind === 'goal' ? 'Goal' : kind === 'save' ? 'Save' : kind === 'block' ? 'Blocked shot' : kind === 'dunk' ? 'Dunk' : kind === 'three' ? 'Three-pointer' : 'Two-pointer';
  rec.mark({ i: sim.players.indexOf(e.p), hoop: kind === 'block' || kind === 'save' ? 1 - e.p.team : e.p.team, team: e.p.team, kind, block: kind === 'block' || kind === 'save', rating: (RATE[kind] || (kind === 'three' ? 3 : 1)) + (e.p.team === me ? 1.5 : 0) + (late ? 2 : 0), who: e.p.d.name, what: BALL ? `${what}, ${sim.poss ? 'top' : 'bottom'} of inning ${sim.q}` : `${what}, ${sim.q > LAST ? 'overtime' : `${ICE ? 'period' : 'quarter'} ${sim.q}`}${sim.clock === Infinity ? '' : `, ${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')} left`}` });
}
function startReplay(list, back) { if (!list.length) return; rp = { list, back, n: 0 }; showClip(); setMode('replay'); }
function showClip() {
  const c = rp.list[rp.n], many = rp.list.length > 1; rp.time = 0; rp.hit = false; rp.snap = true; $('rtitle').textContent = many ? `Highlight ${rp.n + 1} of ${rp.list.length}` : 'Replay';
  $('rwho').textContent = c.who; $('rwhat').textContent = c.what; $('rnext').hidden = rp.n >= rp.list.length - 1; $('rskip').textContent = many ? 'Close' : 'Skip';
  const v = sample(c, 0); figs.forEach((f) => (f.cheer = 0)); for (let i = 0; i < 12; i++) drawPlayers(v.players, v.ball, v, 0.05);
}
function nextClip() { if (rp.n < rp.list.length - 1) { rp.n++; sfx.ui(); showClip(); } else endReplay(); }
function endReplay() { const back = rp.back; figs.forEach((f) => (f.cheer = 0)); setMode(back); rp = null; }
function runReplay(dt) {
  const c = rp.list[rp.n], d = dt * speed(c, rp.time); rp.time += d;
  if (!rp.hit && rp.time >= c.mark) { rp.hit = true; if (c.block) { sfx.slap(); sfx.cheer(0.5); } else { const h = court.hoops[c.hoop === 0 ? 1 : 0]; h.swish = 1; if (c.kind === 'dunk') { h.bend = 1; sfx.dunk(); } else if (ICE) sfx.buzzer(); else if (GRID) { if (c.kind === 'td') { sfx.buzzer(); court.confetti(c.hoop ? -18 : 18); } else sfx.slap(); } else if (BALL) { if (c.kind === 'homer') { sfx.crack(1); court.fireworks(); } else sfx.slap(); } else sfx.swish(); sfx.cheer(0.7); figs[c.i].cheer = 1.5; } court.hype = 1; }
  if (rp.time >= c.length + 0.12) { nextClip(); if (!rp) return null; }
  return { v: sample(rp.list[rp.n], rp.time), d };
}
$('lastplay').onclick = () => startReplay(rec.last ? [rec.last] : [], 'pause'); $('highs').onclick = () => startReplay([...rec.clips], 'over');
$('rnext').onclick = nextClip; $('rskip').onclick = endReplay; $('auto').onclick = () => { opt.replays = !opt.replays; save(); sfx.ui(); $('auto').textContent = `Auto replays: ${opt.replays ? 'on' : 'off'}`; };

// ---------- events ----------
// What happened on the baseball field
const BASES = ['', 'Single', 'Double', 'Triple'], SAY = { fast: 'Fastball', curve: 'Curveball', slow: 'Slow ball' };
function ballEvent(e, live) {
  const good = '#3ddc84', bad = '#ff8a6b', first = e.p?.goalie ? 'Catcher' : e.p?.d.name.split(' ')[0], ours = e.p?.team === me, f = figs[sim.players.indexOf(e.p)];
  if (e.type === 'homer') { court.fireworks(); court.hype = ours || !live ? 1 : 0.5; court.hoops[0].swish = 1; figs.forEach((g, i) => { if (sim.players[i].team === e.p.team) g.cheer = 2.2; }); if (live) shake = 0.25; }
  if (e.type === 'run') court.hype = ours || !live ? 0.8 : 0.35; if ((e.type === 'out' && e.how === 'fly') || e.type === 'drop') court.spray((e.by || e.p).x, (e.by || e.p).z, 0, 0, 8); if (!live) return;
  const grade = (k) => { if (!e.user || !ours || !ICE_GR[k]) return; const [t, c] = ICE_GR[k], g = $('grade'); g.textContent = t; g.style.color = c; gradeT = 1; gradePos.set(e.p.x, e.p.d.h + 0.3, e.p.z); if (k === 'perfect') sfx.perfect(); };
  switch (e.type) {
    case 'pitch': sfx.whoosh(); grade(e.grade); if (e.kind === 'heat' && !sim.shootout) call('Fireball!', '#f2b63c'); break; case 'swing': sfx.whoosh(); grade(e.grade); break; case 'hit': sfx.crack(e.v / 18); if (e.homer && !net && !sim.shootout) slow = 0.35; break;
    case 'catch': sfx.glove(); break; case 'bounce': sfx.bounce(0.25 + e.v * 0.4); break; case 'steal': sfx.cheer(ours ? 0.6 : 0.2); call(ours ? 'Stolen base!' : `${first} steals`, ours ? good : bad); break; case 'drop': call('Dropped it!', ours ? bad : good); break;
    case 'strike': call(e.why === 'derby' ? 'No home run' : `Strike ${e.n}`, ours && e.why !== 'derby' ? good : bad); break; case 'short': break; case 'ball': call(`Ball ${e.n}`, ours ? bad : good); break; case 'walk': call('Walk', ours ? good : bad); break; case 'foul': call('Foul ball'); break;
    case 'out': { const mine = e.p.team !== me; sfx.cheer(mine ? 0.6 : 0.15); call(e.how === 'strikeout' ? 'Strikeout!' : e.how === 'fly' ? 'Caught! Out' : e.how === 'double' ? 'Double play!' : 'Out!', mine ? good : bad); if (e.how === 'fly' && e.by) { const m = { ...e, p: e.by, dive: e.by.state === 'dive' }; if (m.dive || Math.random() < 0.3) markPlay(m, 'grab'); } break; }
    case 'homer': if (!sim.shootout) markPlay(e, 'homer'); sfx.cheer(ours ? 1 : 0.3); if (ours) sfx.fire(); call(sim.shootout ? (e.p.streak >= 3 ? `${e.p.streak} in a row!` : `Home run! +${e.pts}`) : e.n === 4 ? 'Grand slam!' : ours ? 'Home run!' : `${first} hits a home run`, ours ? '#f2b63c' : '#fbf3df'); break;
    case 'run': sfx.swish(); if (sim.phase !== 'trot' || e.pts > 1) { sfx.cheer(ours ? 0.8 : 0.2); call(e.pts > 1 ? `+${e.pts}!` : ours ? 'Run scores!' : 'They score', ours ? '#f2b63c' : '#fbf3df'); } break; case 'base': if (e.n) call(`${BASES[e.n] || 'Hit'}${ours ? '!' : ''}`, ours ? good : '#fbf3df'); break;
    case 'half': sfx.whistle(); call(`${e.team ? 'Top' : 'Bottom'} of inning ${e.q}`); break; case 'kind': sfx.ui(); break; case 'sign': case 'bunt': if (ours) sfx.ui(); break; case 'buzzer': sfx.buzzer(); break; case 'over': endT = 1.8; break;
  }
}
function ballHint(u, b) {
  const bat = sim.poss === me, live = sim.phase === 'live' || sim.phase === 'trot', has = b.holder === u && live, w = $('world'); if (touch) { txt('tshoot', bat ? 'Swing' : live ? (has ? 'Throw' : 'Dive') : 'Pitch'); txt('tslap', bat ? 'Power' : live ? 'Dive' : 'Heat'); txt('tpass', bat ? (live ? 'Go' : 'Bunt') : live ? 'Throw' : 'Next pitch'); txt('tcross', bat ? (live ? 'Stop' : 'Steal') : 'Switch'); }
  const steal = sim.runners.find((r) => r.steal), can = sim.runners.some((r) => r.base < 3);
  if (sim.shootout) return txt('hint', sim.phase === 'change' ? `Starts in ${Math.max(1, Math.ceil(sim.phaseT))}. Gold balls count double` : sim.phase === 'watch' ? 'Go, go, go!' : sim.left ? (ballWorth(sim.n) > 1 ? 'Gold ball! Worth 2' : touch ? 'Hold Swing, let go as the ball arrives' : 'Hold E, let go as the ball arrives') : 'All done');
  txt('hint', sim.phase === 'change' ? (bat ? 'You are batting' : 'You are pitching') : sim.phase === 'trot' || sim.phase === 'break' ? (bat ? 'Batting' : 'In the field') : bat ? (live ? (touch ? 'Go for another base, or Stop' : 'R: one more base. Q: stop') : sim.bunt ? 'Bunt ready' : steal ? 'Your runner will steal' : touch ? 'Hold Swing, let go as the ball arrives' : `Hold E, let go as the ball arrives${can ? '. Q steals' : ''}`)
    : live ? (has ? (touch ? 'Aim at a base and tap Throw' : 'R throws. D first, W second, A third, S home') : b.holder?.team === me || b.pass ? 'Get the out!' : touch ? 'Run to the ball. Tap Dive to reach it' : 'Run to the ball. E dives') : `${SAY[sim.kind]}. ${touch ? 'Aim with the stick, hold Pitch, let go in the green' : 'WASD aims. Hold E, let go in the green. R changes pitch'}`);
}
const down4 = () => `${['1st', '2nd', '3rd', '4th'][sim.down - 1]} & ${sim.goalToGo ? 'goal' : sim.toGo}`;
// What happened on the football field
function gridEvent(e, live) {
  const good = '#3ddc84', bad = '#ff8a6b', gold = '#f2b63c', first = e.p?.goalie ? 'Lineman' : e.p?.d.name.split(' ')[0], ours = e.p?.team === me, party = () => figs.forEach((f, i) => { if (sim.players[i].team === e.p.team) f.cheer = 2.4; }), post = court.hoops[e.p?.team ? 0 : 1];
  if (e.type === 'td') { court.confetti(sim.dir(e.p.team) * 18); court.hype = ours || !live ? 1 : 0.45; party(); } if (e.type === 'fg') { post.swish = 1; court.hype = ours || !live ? 0.9 : 0.4; party(); } if (e.type === 'tackle' || e.type === 'broke') { const q = e.type === 'broke' ? e.by || e.p : e.p; court.spray(q.x, q.z, q.vx, q.vz, 16); } if (!live) return;
  const grade = () => { if (!e.user || !ours || !ICE_GR[e.grade]) return; const [t, c] = ICE_GR[e.grade], g = $('grade'); g.textContent = t; g.style.color = c; gradeT = 1; gradePos.set(e.p.x, e.p.d.h + 0.3, e.p.z); if (e.grade === 'perfect') sfx.perfect(); };
  switch (e.type) {
    case 'snap': sfx.glove(); break; case 'throw': sfx.whoosh(); grade(); if (e.power && ours) call('Bullet!', gold); break; case 'catch': sfx.glove(); sfx.cheer(ours ? 0.4 : 0.12); call(ours && e.streak >= 3 ? `${e.streak} catches in a row!` : ours ? 'Caught it!' : `${first} catches it`, ours ? good : '#fbf3df'); break;
    case 'int': sfx.cheer(ours ? 0.9 : 0.2); sfx.glove(); call('Intercepted!', ours ? good : bad); markPlay(e, 'int'); break; case 'miss': sfx.whistle(); call('Dropped', ours ? bad : good); break; case 'swat': sfx.slap(); sfx.whistle(); call('Knocked away!', ours ? good : bad); break;
    case 'tackle': sfx.slap(); sfx.board(); sfx.whistle(); shake = Math.max(shake, e.sack ? 0.3 : 0.14); if (e.sack) { call(ours ? 'Sacked' : 'Sack!', ours ? bad : good); sfx.cheer(ours ? 0.1 : 0.7); markPlay({ ...e, p: e.by }, 'sack'); } break;
    case 'broke': sfx.slap(); if (ours) call('Broke the tackle!', gold); break; case 'juke': case 'pitch': case 'leap': sfx.whoosh(); break; case 'power': sfx.board(); break; case 'play': sfx.ui(); break; case 'out': sfx.whistle(); call('Out of bounds'); break;
    case 'first': if (sim.phase === 'break') { sfx.cheer(ours ? 0.6 : 0.15); call(ours ? 'First down!' : 'They get a first down', ours ? good : bad); } break; case 'gain': call(e.gain > 0 ? `Gain of ${e.gain}` : e.gain ? `Loss of ${-e.gain}` : 'No gain', ours === e.gain > 0 ? good : bad); break;
    case 'turnover': sfx.cheer(ours ? 0.1 : 0.7); call(ours ? 'They stopped you' : 'You stopped them!', ours ? bad : good); break; case 'safety': sfx.cheer(ours ? 0.1 : 0.8); call('Safety! +2', ours ? bad : good); break;
    case 'td': sfx.buzzer(); sfx.cheer(ours ? 1 : 0.3); if (ours) sfx.fire(); shake = 0.25; if (!net) slow = 0.5; markPlay(e, 'td'); call(ours ? `Touchdown! +${e.pts}` : `${first} scores`, ours ? gold : '#fbf3df'); break;
    case 'kick': sfx.board(); sfx.slap(); grade(); break; case 'fg': sfx.whistle(); sfx.cheer(ours ? 1 : 0.25); call(sim.shootout ? (e.p.streak >= 3 ? `${e.p.streak} in a row!` : `It's good! +${e.pts}`) : ours ? 'Field goal! +3' : 'They kick it in', ours ? gold : '#fbf3df'); break; case 'nofg': sfx.board(); call('No good', ours ? bad : good); break;
    case 'buzzer': sfx.buzzer(); break; case 'tick': sfx.ui(); break; case 'over': endT = 1.8; break;
  }
}
function gridHint(u, b) {
  const off = sim.poss === me, set = sim.phase === 'set' || sim.phase === 'break', has = b.holder === u, qb = has && u === sim.qb && !sim.ret && (u.x - sim.los) * sim.dir(sim.poss) <= 0.3, air = !!(b.fly || b.pass) && !has;
  if (sim.shootout) { if (touch) { txt('tshoot', 'Kick'); txt('tslap', 'Kick'); txt('tpass', 'Aim'); txt('tcross', 'Aim'); } const wind = Math.abs(sim.wind) < 0.15 ? 'No wind' : `Wind blows ${sim.wind > 0 ? 'right' : 'left'} ${Math.round(Math.abs(sim.wind) * 6)}`; return txt('hint', sim.phase === 'face' ? `Starts in ${Math.max(1, Math.ceil(sim.phaseT))}. Gold balls count double` : sim.phase !== 'aim' ? (sim.left ? 'Watch it fly' : 'All done') : `${ballWorth(sim.n) > 1 ? 'Gold ball! ' : ''}${wind}. ${touch ? 'Aim with the stick, hold Kick' : 'A and D aim. Hold E'}`); }
  if (touch) { txt('tshoot', off ? (set ? 'Snap' : qb ? 'Throw' : 'Power') : air ? 'Jump' : 'Tackle'); txt('tslap', off ? (set ? 'Kick' : qb ? 'Bullet' : 'Power') : air ? 'Jump' : 'Dive'); txt('tpass', off ? (set ? 'Next play' : 'Pitch') : 'Dive'); txt('tcross', off ? (set ? 'Flip' : 'Juke') : 'Switch'); }
  txt('hint', sim.phase === 'kick' ? 'Is it good?' : off ? (set ? (sim.kicking ? (touch ? 'Let go of Kick in the green' : 'Let go in the green') : `${PLAYS[sim.play].name}. ${touch ? 'Tap Snap to start' : sim.down === 4 && EX - sim.los * sim.dir(me) < 19 ? 'E starts it. Hold 1 to kick' : 'E starts it. R changes the play'}`) : qb ? (touch ? 'Point the stick, hold Throw, let go in the green' : 'WASD points, hold E, let go in the green') : has ? (touch ? 'Run! Juke or Power past tackles' : 'Run! Q jukes, E powers through') : air ? 'Run to the ball' : 'Block for them') : set ? 'Get ready to stop them' : air ? (touch ? 'Go get it! Tap Jump' : 'Go get it! E jumps') : touch ? 'Chase the ball. Tap Tackle' : 'Chase the ball. E tackles, Q switches');
}
/** The blue starting line, the yellow first down line, and where a throw will land. */
function gridMarks(u) {
  const f = sim.ball.fly && !sim.ball.fly.kick ? { x: sim.ball.fly.tx, z: sim.ball.fly.tz } : sim.ball.pass ? sim.land : null; court.lines(!sim.shootout && sim.phase !== 'over' && !sim.ret, sim.los, sim.fd); court.spot.visible = !!f && mode === 'play'; if (f) court.spot.position.set(f.x, 0.04, f.z); court.aim.visible = !!sim.shootout && sim.phase === 'aim' && mode === 'play'; court.aim.position.z = sim.aim || 0;
}
const ord = (o) => `${o} out${o === 1 ? '' : 's'}`;
// What happened on the ice
const ICE_GR = { perfect: ['Perfect', '#3ddc84'], good: ['Good', '#f2b63c'], quick: ['Quick shot', '#fbf3df'], early: ['Early', '#ff8a6b'], late: ['Late', '#ff8a6b'] };
function iceEvent(e, live) {
  const ours = e.type === 'goal' ? e.team === me : e.p?.team === me, first = e.p && !e.p.goalie ? e.p.d.name.split(' ')[0] : 'Goalie', col = ours ? '#3ddc84' : '#ff8a6b';
  if (e.type === 'goal') { court.hoops[e.team ? 0 : 1].swish = 1; court.hype = ours || !live ? 1 : 0.45; figs.forEach((f, i) => { if (sim.players[i].team === e.team && !sim.players[i].goalie) f.cheer = 2.2; }); shake = live ? 0.3 : 0; slow = live && !net ? 0.4 : 0; }
  if (e.type === 'hit') court.spray(e.on.x, e.on.z, e.on.vx, e.on.vz, 16); if (e.type === 'shot') court.spray(e.p.x, e.p.z, Math.sin(e.p.heading) * 4, Math.cos(e.p.heading) * 4, 8);
  if (!live) return; if (!sim.shootout) { if (e.type === 'goal') markPlay(e, 'goal'); if (e.type === 'save' && e.on) markPlay(e, 'save'); }
  switch (e.type) {
    case 'shot': sfx.slap(); sfx.board(); if (e.slap) { sfx.dunk(); shake = 0.14; if (ours) call('Slap shot!', '#f2b63c'); } if (e.user && ours && ICE_GR[e.grade]) { const [t, c] = ICE_GR[e.grade], g = $('grade'); g.textContent = t; g.style.color = c; gradeT = 1.1; gradePos.set(e.p.x, e.p.d.h + 0.3, e.p.z); if (e.grade === 'perfect') sfx.perfect(); } break;
    case 'goal': sfx.buzzer(); sfx.cheer(ours ? 1 : 0.25); if (ours && e.p.streak === 3) sfx.fire(); call(e.pts > 2 ? `Goal! +${e.pts}` : sim.shootout ? (e.p.streak >= 3 ? `${e.p.streak} in a row!` : `Goal! +${e.pts}`) : e.p.stats.g === 3 ? `Hat trick, ${first}!` : ours ? 'Goal!' : `${first} scores`, ours ? '#f2b63c' : '#fbf3df'); break;
    case 'save': sfx.board(); if (e.on) { sfx.cheer(ours ? 0.6 : 0.2); call('Save!', col); } break; case 'post': sfx.rim(1); call('Off the post!'); break;
    case 'hit': sfx.dunk(); shake = 0.2; if (ours || e.on.team === me) call(ours ? 'Big hit!' : 'Knocked down', col); break; case 'steal': sfx.slap(); call(ours ? 'Steal!' : 'Stolen', col); break; case 'block': sfx.slap(); call('Blocked!', col); break;
    case 'board': sfx.bounce(0.4 + (e.v || 0)); break; case 'pass': case 'catch': sfx.bounce(0.35); break; case 'deke': sfx.squeak(); break; case 'drop': case 'whistle': sfx.whistle(); break; case 'tick': sfx.tick(); break;
    case 'buzzer': sfx.buzzer(); if (sim.phase !== 'over' && !sim.shootout) call(e.q >= 3 ? 'Overtime. Next goal wins' : `End of period ${e.q}`); break; case 'over': endT = 1.8; break;
  }
}
let callT = 0;
function call(txt, color = '#fbf3df') { const c = $('call'); callT = 1.5; c.textContent = txt; c.style.color = color; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
const GR = { perfect: ['Perfect', '#3ddc84'], good: ['Good', '#f2b63c'], ok: ['Quick shot', '#fbf3df'], early: ['Early', '#ff8a6b'], late: ['Late', '#ff8a6b'] };
function events() {
  const live = mode === 'play';
  for (const e of sim.events.splice(0)) {
    if (net?.role === 'host' && live && !(e.type === 'bounce' && sim.ball.holder)) outEv.push(packEvent(sim, e));
    if (ICE) { iceEvent(e, live); continue; } if (BALL) { ballEvent(e, live); continue; } if (GRID) { gridEvent(e, live); continue; }
    if (e.type === 'score') { const h = court.hoops[e.team === 0 ? 1 : 0]; h.swish = 1; court.hype = e.team === me || !live ? 1 : 0.45; figs[sim.players.indexOf(e.p)].cheer = 1.5; if (e.kind === 'dunk') { h.bend = 1; shake = live ? 0.32 : 0; slow = live && !net ? 0.42 : 0; } }
    if (!live) continue;
    if (sim.shootout) { if (e.type === 'score') { sfx.swish(); sfx.cheer(e.pts > 1 ? 1 : 0.5); if (e.p.streak % 5 === 3) sfx.fire(); call(e.p.streak >= 3 ? `${e.p.streak} in a row!` : `+${e.pts}`, e.p.streak >= 3 ? '#ff8a2e' : '#f2b63c'); continue; } if (e.type === 'buzzer') { sfx.buzzer(); continue; } }
    else if (e.type === 'score') markPlay(e, e.kind === 'dunk' ? 'dunk' : e.three ? 'three' : 'basket'); else if (e.type === 'block') markPlay(e, 'block');
    switch (e.type) {
      case 'bounce': sfx.bounce(e.v); break; case 'rim': sfx.rim(e.v); break; case 'board': sfx.board(); break;
      case 'cross': sfx.squeak(); break; case 'steal': sfx.slap(); call(e.p.team === me ? 'Steal!' : 'Stolen', e.p.team === me ? '#3ddc84' : '#ff8a6b'); break;
      case 'block': sfx.slap(); shake = 0.16; sfx.cheer(0.6); call('Blocked!', e.p.team === me ? '#3ddc84' : '#ff8a6b'); break;
      case 'ankles': call(e.p.team === me ? 'Left them standing' : 'Shook loose'); sfx.cheer(0.6); break;
      case 'whistle': sfx.whistle(); if (e.why) call(e.why); break; case 'buzzer': sfx.buzzer(); if (sim.phase !== 'over') call(e.q > 4 ? 'Still tied' : e.q === 4 ? 'Overtime' : e.q === 2 ? 'Halftime' : `End of Q${e.q}`); break;
      case 'tick': sfx.tick(); break;
      case 'shot': if (e.user && e.p.team === me && GR[e.grade]) { const [t, c] = GR[e.grade], g = $('grade'); g.textContent = e.contest > 0.45 ? `${t}, contested` : t; g.style.color = c; gradeT = 1.1; gradePos.set(e.p.x, e.p.y + e.p.d.h + 0.3, e.p.z); if (e.grade === 'perfect') sfx.perfect(); } break;
      case 'score': { const us = e.team === me; e.kind === 'dunk' ? sfx.dunk() : sfx.swish(); sfx.cheer(us ? (e.kind === 'dunk' || e.pts >= 3 ? 1 : 0.6) : 0.2); const c = us ? '#f2b63c' : '#fbf3df'; if (e.pts > 3) call(`+${e.pts}`, c); else if (us && e.p.streak === 3) (sfx.fire(), call(`${e.p.d.name.split(' ')[0]} is on fire!`, '#ff8a2e')); else if (e.oop) call(us ? 'Alley-oop!' : `${e.p.d.name.split(' ')[0]} throws down the lob`, c); else if (e.kind === 'dunk') call(us ? 'Slam!' : `${e.p.d.name.split(' ')[0]} dunks it`, c); else if (e.pts === 3) call(us ? 'From deep!' : `${e.p.d.name.split(' ')[0]} for three`, c); else call('+2', c); break; }
      case 'over': endT = 1.8; break;
    }
  }
}
let endT = 0;
/** Lists the finished challenges first, then the three you are working on. */
function showGoals(id, done = []) {
  const row = (g, yes) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = yes ? `+${g.coins} coins` : `${g.coins} coins`; li.className = yes ? 'yes' : ''; li.append(b, yes ? `Done: ${g.text}` : g.text); return li; };
  $(id).hidden = watching; $(id).querySelector('ul').replaceChildren(...done.map((g) => row(g, true)), ...purse[GKEY].map((x) => row(goalById(x))));
}
function finish() {
  if (sim.shootout) return finishShootout();
  rec.flush(); $('highs').hidden = !rec.clips.length;
  const [a, b] = sim.score; setMode('over'); $('res').textContent = (me ? b > a : a > b) ? 'You win' : 'You lose'; if (watching) $('res').textContent = `${sides[a > b ? 0 : 1].name} win`; const who = sides.map((s, i) => (sides[0].name === sides[1].name ? `${s.name} (${i === me ? 'you' : 'opponent'})` : s.name)); $('ressub').textContent = `${who[0]} ${a}, ${who[1]} ${b}${sim.q > LAST ? ' in overtime' : ''}`; if (BALL) $('ressub').textContent = `${who[0]} ${a}, ${who[1]} ${b}${sim.q > sim.innings ? ` in ${sim.q} innings` : ''}`;
  const mine = opt.pick === 'me' && net ? `c${me}` : opt.pick, won = me ? b > a : a > b, pay = reward({ points: (me ? b : a) * (ALT && !GRID ? 5 : 1), won, difficulty: opt.difficulty, online: !!net }); const done = []; if (!watching) { readPurse(); purse.coins += pay.total; done.push(...settle(purse, (ICE ? iceTotals : BALL ? ballTotals : GRID ? gridTotals : totals)(sim.players, me, sim.score, { online: !!net, difficulty: opt.difficulty }), ICE ? ICE_GOALS : BALL ? BALL_GOALS : GRID ? GRID_GOALS : COURT_GOALS, GKEY)); savePurse(); }
  $('earn').textContent = watching ? 'Play a game yourself to earn coins.' : `You earned ${pay.total} coins: ${pay.finish} for finishing, ${pay.points} for ${ICE ? 'goals' : BALL ? 'runs' : 'points'}${pay.win ? `, ${pay.win} for the win` : ''}.${done.length ? ` Plus ${done.reduce((n, g) => n + g.coins, 0)} for challenges.` : ''} You now have ${purse.coins.toLocaleString('en-US')}.`;
  if (seasonGame) { const prize = seasonResult(a - b); $('again').textContent = season.stage === 'done' ? 'See how it ended' : 'Back to the season'; if (prize) $('earn').textContent = `${prize} ${$('earn').textContent}`; }
  showGoals('ogoals', done);
  if (BALL) $('box').innerHTML = '<thead><tr><th>Player</th><th>At bats</th><th>Hits</th><th>Home runs</th><th>Runs</th><th>Strikeouts</th></tr></thead><tbody>' + sim.players.slice(0, 6).map((p, i) => { const s = p.stats; return `<tr class="${i === 3 ? 'sep' : ''} ${p.team === me && p.d.id === mine ? 'u' : ''}"><td>${p.d.name}</td><td>${s.ab}</td><td>${s.h}</td><td>${s.hr}</td><td>${s.r}</td><td>${s.k}</td></tr>`; }).join('') + '</tbody>';
  else if (GRID) $('box').innerHTML = '<thead><tr><th>Player</th><th>Touchdowns</th><th>Yards</th><th>Catches</th><th>Tackles</th><th>Steals</th></tr></thead><tbody>' + sim.players.slice(0, 6).map((p, i) => { const s = p.stats; return `<tr class="${i === 3 ? 'sep' : ''} ${p.team === me && p.d.id === mine ? 'u' : ''}"><td>${p.d.name}</td><td>${s.td}</td><td>${s.yds}</td><td>${s.rec}</td><td>${s.tkl}</td><td>${s.int}</td></tr>`; }).join('') + '</tbody>';
  else if (ICE) $('box').innerHTML = '<thead><tr><th>Player</th><th>Goals</th><th>Assists</th><th>Shots</th><th>Hits</th><th>Steals</th></tr></thead><tbody>' + sim.skaters.map((p, i) => { const s = p.stats; return `<tr class="${i === 3 ? 'sep' : ''} ${p.team === me && p.d.id === mine ? 'u' : ''}"><td>${p.d.name}</td><td>${s.g}</td><td>${s.a}</td><td>${s.sog}</td><td>${s.hit}</td><td>${s.stl}</td></tr>`; }).join('') + '</tbody>';
  else $('box').innerHTML = '<thead><tr><th>Player</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG</th><th>3P</th></tr></thead><tbody>' + sim.players.map((p, i) => { const s = p.stats; return `<tr class="${i === 3 ? 'sep' : ''} ${p.team === me && p.d.id === mine ? 'u' : ''}"><td>${p.d.name}</td><td>${s.pts}</td><td>${s.reb}</td><td>${s.ast}</td><td>${s.stl}</td><td>${s.blk}</td><td>${s.fgm}/${s.fga}</td><td>${s.tpm}/${s.tpa}</td></tr>`; }).join('') + '</tbody>';
}

// ---------- HUD ----------
const v3 = new THREE.Vector3();
function place(el, x, y, z, ox = 0, oy = 0) { v3.set(x, y, z).project(cam); el.style.transform = `translate(${((v3.x + 1) / 2 * viewW + ox).toFixed(1)}px,${((1 - v3.y) / 2 * viewH + oy).toFixed(1)}px) translate(-50%,-100%)`; }
const txt = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
let seen = null;
function iceHint(u, b) {
  const has = b.holder === u, ours = b.holder && b.holder.team === me, hold = touch ? 'Hold Shoot, let go in the green' : 'Hold E to shoot or 1 to slap it, release in the green'; if (touch) { txt('tshoot', has || sim.shootout ? 'Shoot' : 'Hit'); txt('tpass', has ? 'Pass' : 'Poke'); txt('tcross', has || sim.shootout ? 'Deke' : 'Switch'); }
  if (sim.shootout) txt('hint', sim.phase === 'face' ? `Starts in ${Math.max(1, Math.ceil(sim.phaseT))}. Gold pucks count double` : has ? (ballWorth(sim.n) > 1 ? 'Gold puck! Worth 2' : hold) : sim.left ? 'Next puck' : 'All done');
  else txt('hint', sim.phase === 'face' ? (touch ? 'Face-off. Tap Hit as the puck drops' : 'Face-off. Press E as the puck drops') : has ? `${hold}${touch ? '' : '. R passes'}` : ours ? 'Get open for a pass' : b.holder ? (touch ? 'Hit or Poke to win the puck' : 'E hits, R pokes, Q switches player') : 'Get the puck');
}
function hud() {
  const u = sim.users[me] || sim.ball.holder || sim.ball.shot?.p || sim.ball.pass?.to || seen || sim.players[0], c = sim.clock, b = sim.ball; txt('s0', String(sim.score[0])); txt('s1', String(sim.score[1]));
  txt('clk', c === Infinity ? 'OT' : c < 10 ? c.toFixed(1) : `${Math.floor(Math.ceil(c) / 60)}:${String(Math.ceil(c) % 60).padStart(2, '0')}`); if (BALL) txt('clk', sim.shootout ? `${sim.left} left` : ord(Math.min(3, sim.outs))); if (GRID && sim.shootout) txt('clk', `${sim.left} left`); txt('qtr', GRID ? (sim.shootout ? `Kick ${Math.min(10, sim.n + 1)}` : sim.q > 4 ? 'Next score' : `Q${sim.q}`) : BALL ? (sim.shootout ? `Ball ${Math.min(10, sim.n + 1)}` : `${sim.poss ? 'Top' : 'Bot'} ${sim.q}`) : ICE ? (sim.shootout ? `Puck ${Math.min(10, sim.n + 1)}` : sim.q > 3 ? 'Next goal' : `P${sim.q}`) : sim.shootout ? `Rack ${sim.rack + 1}` : sim.q > 4 ? 'OT' : `Q${sim.q}`);
  const s = sim.shootout ? sim.left : ICE ? 0 : Math.max(0, Math.ceil(sim.shotClock)); $('sc').hidden = ICE && !sim.shootout; txt('sc', GRID && !sim.shootout ? down4() : BALL && !sim.shootout ? `${sim.balls}-${sim.strikes}` : String(s)); $('sc').classList.toggle('low', !BALL && !GRID && s <= 5 && !sim.shootout);
  document.querySelector('.t0').classList.toggle('poss', sim.poss === 0); document.querySelector('.t1').classList.toggle('poss', sim.poss === 1);
  seen = u; const lit = u.streak >= 3; txt('mename', lit && viewW < 760 ? u.d.name.split(' ')[0] : u.d.name); $('lit').hidden = !lit; $('stam').style.transform = `scaleX(${u.stamina})`;
  $('hint').hidden = callT > 0;
  $('vipb').hidden = watching || lit || viewW < 900 || unlocked > 1 || !vip(); $('boss').hidden = watching || unlocked < 2 || gradeT > 0; // the glowing sign over whoever the game's maker is playing
  if (watching) { txt('hint', BALL || GRID ? (touch ? 'You are watching' : 'You are watching. Esc pauses') : sim.phase === 'face' ? 'Face-off' : sim.phase === 'tip' ? `Tip-off in ${Math.max(1, Math.ceil(sim.phaseT))}` : touch ? 'You are watching' : 'You are watching. Esc pauses'); for (const id of ['tagme', 'meter', 'grade']) $(id).style.visibility = 'hidden'; return; }
  if (GRID) gridHint(u, b); else if (BALL) ballHint(u, b); else if (ICE) iceHint(u, b); else if (touch) { const o = sim.poss === me; txt('tshoot', o ? 'Shoot' : 'Block'); txt('tpass', o ? 'Pass' : 'Steal'); txt('tcross', o ? 'Crossover' : 'Switch'); }
  if (ALT) { /* said above */ } else if (sim.shootout) { const n = Math.max(1, Math.ceil(sim.phaseT)); txt('tshoot', 'Shoot'); txt('hint', sim.phase === 'tip' ? `Starts in ${n}. The gold ball counts double` : b.holder === u ? (ballWorth(sim.n) > 1 ? 'Gold ball! Worth 2' : touch ? 'Hold Shoot, let go in the green' : 'Hold E, let go in the green') : sim.left ? 'Next ball' : 'All done'); }
  else txt('hint', sim.phase === 'tip' ? `Tip-off in ${Math.max(1, Math.ceil(sim.phaseT))}` : touch ? (b.holder === u ? (sim.hoopDist(u) < 3.5 ? 'Tap Shoot to finish' : sim.canOop(u, sim.passTarget(u, sim.inputs[me].mx, sim.inputs[me].mz)) ? 'Tap Pass for an alley-oop' : 'Hold Shoot, let go in the green') : sim.poss === me ? 'Get the ball' : 'Stay in front of them') : b.holder === u ? (sim.hoopDist(u) < 3.5 ? 'Press E to finish at the rim' : sim.canOop(u, sim.passTarget(u, sim.inputs[me].mx, sim.inputs[me].mz)) ? 'Press R for an alley-oop' : 'Hold E to shoot, release in the green. R passes') : sim.poss === me ? 'Get the ball' : 'E blocks, R steals, Q switches player');
  place($('tagme'), u.x, u.y + u.d.h + 0.3, u.z); 
  const m = $('meter'), on = u.state === WIND && !(!ALT && u.released) && !(me && shotDone); m.style.visibility = on ? 'visible' : 'hidden';
  if (on) { const w = sim.window(u); place(m, u.x, u.y + u.d.h + 0.3, u.z); m.children[1].style.transform = `scaleX(${clamp(u.t / METER, 0, 1)})`; m.children[0].style.left = `${(IDEAL - w) / METER * 100}%`; m.children[0].style.width = `${2 * w / METER * 100}%`; }
  if (!$('boss').hidden) place($('boss'), u.x, u.y + u.d.h + 0.3, u.z, 0, on ? -24 : -17);
  $('tagme').style.visibility = on || gradeT > 0 ? 'hidden' : 'visible';
  $('grade').style.visibility = gradeT > 0 ? 'visible' : 'hidden'; if (gradeT > 0) place($('grade'), gradePos.x, gradePos.y + (1.1 - gradeT) * 0.4, gradePos.z);
}

// ---------- frame ----------
let camX = 0, camZ = 0, acc = 0, last = performance.now(), t = 0, slowFrames = 0; const STEP = 1 / 120, camP = new THREE.Vector3(0, 8, 16), look = new THREE.Vector3(0, 1, 0), wantP = new THREE.Vector3(), wantL = new THREE.Vector3(), ax = new THREE.Vector3(), q = new THREE.Quaternion();
let prevMode = '';
function camera(dt) {
  const b = sim.ball, narrow = clamp(1.65 / cam.aspect, 1, touch && mode === 'play' ? 1.22 : 2.1);
  if (!posing() && cam.view) cam.clearViewOffset();
  if (mode === 'title') { const a = t * 0.05; wantP.set(Math.sin(a) * 9, 3.1, 14); wantL.set(b.x * 0.4, 2.6, -1); }
  else if (posing()) { // fit the player inside the empty space the layout leaves for them
    const s = $(mode === 'shop' ? 'sstage' : mode === 'maker' ? 'mstage' : 'stage').getBoundingClientRect(), T = 2 * Math.tan(cam.fov * Math.PI / 360), d = Math.max(2.75 * innerHeight / (T * Math.max(s.height, 60)), 1.9 * innerHeight / (T * Math.max(s.width, 60)));
    wantP.set(0, 1.12, d); wantL.set(0, 1.12, 0); cam.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (s.left + s.width / 2), innerHeight / 2 - (s.top + s.height / 2), innerWidth, innerHeight);
  }
  else if (GRID && mode === 'replay') { const c = rp.list[rp.n], v = rp.view, p = v.players[c.i], u = clamp(rp.time / c.mark, 0, 1.3); wantP.set((p.x + v.ball.x) / 2 - (c.team ? -1 : 1) * (4 - u * 7), 3.4 + narrow, Math.min(p.z + 8.5 + narrow, 13)); wantL.set((p.x + v.ball.x) / 2, 1.1, p.z); }
  else if (GRID && (sim.shootout || sim.kicking) && mode === 'play') { const D = sim.dir(sim.poss), u = b.fly ? clamp(b.fly.t / b.fly.T, 0, 1) : 0; wantP.set(sim.los - D * (7.2 - u * 3), 3.1 + u, 0.9); wantL.set(EX * D, 3 + u, 0); }
  else if (GRID) { const D = sim.dir(sim.poss), thin = clamp(1.5 - cam.aspect, 0, 0.9), lim = Math.max(0, 21.8 - 6.2 * cam.aspect); camX += (clamp(b.x + D * (sim.phase === 'live' ? 2.6 : 3.4) / (1 + thin), -lim, lim) - camX) * Math.min(1, dt * 3); camZ += (clamp(b.z * 0.2, -1.4, 1.4) - camZ) * Math.min(1, dt * 3); wantP.set(camX, 10.4 + thin * 5, 14.2 + camZ + thin * 5); wantL.set(camX, 0, camZ - 0.6); }
  else if (BALL && mode === 'replay') { const c = rp.list[rp.n], v = rp.view, p = v.players[c.i], u = clamp(rp.time / c.mark, 0, 1.3), away = Math.hypot(v.ball.x, v.ball.z - HZ); if (c.kind === 'homer') { wantP.set(-4.5 + v.ball.x * 0.25, 2.2 + away * 0.12, HZ + 5 - away * 0.35); wantL.set(v.ball.x * 0.9, Math.max(1.1, v.ball.y * 0.8), Math.max(-12, v.ball.z)); } else { wantP.set(p.x * 0.7 + 3 - u, 2.8, p.z + 8.5); wantL.set((p.x + v.ball.x) / 2, 1.2 + clamp(v.ball.y - 2, 0, 5) * 0.4, p.z); } }
  else if (mode === 'replay') { // low and close, wide enough to keep the scorer and the hoop in view
    const c = rp.list[rp.n], v = rp.view, hx = sim.hoopX(c.hoop), p = v.players[c.i], T = 2 * Math.tan(cam.fov * Math.PI / 360), gap = Math.abs(hx - p.x), span = Math.min(gap + 5.5, 13), spare = Math.max(0, gap - 7.5) / 2, d = Math.max(7.4, span / (T * cam.aspect)), mx = (hx + p.x) / 2 + clamp(v.ball.x - (hx + p.x) / 2, -spare, spare), mz = p.z * 0.5, a = -Math.sign(hx) * (0.5 - 0.35 * clamp(rp.time / c.length, 0, 1));
    wantP.set(mx + Math.sin(a) * d, 2.5 + d * 0.06, mz + Math.cos(a) * d); wantL.set(mx, 1.8 + Math.max(0, v.ball.y - 3) * 0.5, mz);
  }
  else if (BALL) { // behind home plate for the pitch, then up and after the ball
    const thin = clamp(1.6 - cam.aspect, 0, 1.1), out = (b.shot || sim.phase === 'live' || sim.phase === 'trot' || (sim.phase === 'change' && !sim.shootout)), far = clamp((HZ - b.z) / 21, 0, 1); if (out) { camX += (clamp(b.x, -12, 12) * (0.45 + thin * 0.4) - camX) * Math.min(1, dt * 4); camZ += (far - camZ) * Math.min(1, dt * 3.5); wantP.set(camX, 9.2 + thin * 5, HZ + 9.5 - camZ * 7 + thin * 6); wantL.set(camX * 1.15, 0.8 + clamp(b.y - 3, 0, 5) * 0.35, HZ - 8 - camZ * 8); } else { camX += -camX * Math.min(1, dt * 4); camZ += -camZ * Math.min(1, dt * 4); wantP.set(camX * 0.6, 4.9 + thin * 1.2, HZ + 8.2 + thin * 3); wantL.set(camX, 1.1, HZ - 4); }
  }
  else if (ICE) { const thin = clamp(1.5 - cam.aspect, 0, 0.8), lim = Math.max(0, 18.2 - 6.2 * cam.aspect); camX += (clamp(b.x + clamp(b.vx * 0.18, -1.5, 1.5), -lim, lim) - camX) * Math.min(1, dt * 3.4); camZ += (clamp(b.z * 0.26, -1.9, 1.9) - camZ) * Math.min(1, dt * 3); wantP.set(camX, 11.4 + thin * 4.5, 13.6 + camZ * 1.6 + thin * 4.5); wantL.set(camX, 0, camZ * 1.6 - 0.9); }
  else { const tx = clamp(b.x + sim.dir(sim.poss) * 1.6, -8.4, 8.4); camX += (tx - camX) * Math.min(1, dt * 2.6); camZ += (clamp(b.z, -5, 5) * 0.16 - camZ) * Math.min(1, dt * 2); wantP.set(camX * 0.86, 9.7 * narrow, camZ + 19.8 * narrow); wantL.set(camX, 0.35, camZ - 0.7); }
  const k = rp?.snap || (prevMode !== mode && (posing() || prevMode === 'replay' || prevMode === 'select' || prevMode === '')) ? 1 : Math.min(1, dt * 7); prevMode = mode; if (rp) rp.snap = false;
  camP.lerp(wantP, k); look.lerp(wantL, k); cam.position.copy(camP); if (shake > 0) { shake -= dt; const s = Math.max(0, shake) * 0.35; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; } cam.lookAt(look);
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = clamp(raw, 0.0001, 0.05); tick(dt);
  if (raw > 0.026 && raw < 0.2) { if (++slowFrames > 90 && maxDpr > 1) { maxDpr = Math.max(1, maxDpr - 0.5); slowFrames = 0; size(); } } else slowFrames = Math.max(0, slowFrames - 1);
}
// The host runs the game for both players, so keep it going if the browser stops drawing this tab.
let bgLast = 0;
setInterval(() => { const now = performance.now(); if (net?.role === 'host' && mode === 'play' && now - last > 250) { let d = Math.min((now - bgLast) / 1000, 1.1); while (d > 0.001) { tick(Math.min(d, 0.05)); d -= 0.05; } } bgLast = now; }, 33);
function drawPlayers(list, b, at, dt) {
  if (GRID) return list.forEach((p, i) => { const f = figs[i]; if (p.state !== f.was && p.state === 'dive') court.spray(p.x, p.z, p.vx, p.vz, 12); f.was = p.state; const poss = list === sim.players ? sim.poss : at.holder ? at.holder.team : 0; f.update(p, { ball: b, hasBall: at.holder === p, phase: at.phase, defends: p.team !== poss, under: p === sim.qb, loose: !at.holder, to: at.to === p, kick: at.phase === 'set' || !!sim.shootout }, Math.max(dt, 0.0001), t); });
  if (BALL) return list.forEach((p, i) => { const f = figs[i]; if (p.state !== f.was && (p.state === 'dive' || p.state === 'slide')) court.spray(p.x, p.z, p.vx, p.vz, 14); f.was = p.state; f.update(p, { ball: b, hasBall: at.holder === p, live: at.phase === 'live', loose: !at.holder, bunt: sim.bunt && p === sim.batter && at.phase !== 'live' }, Math.max(dt, 0.0001), t); });
  if (ICE) return list.forEach((p, i) => { const f = figs[i], v = Math.hypot(p.vx, p.vz), old = f.speed ?? v; if (dt > 0 && old - v > dt * 9 && v > 1.2 && i < 6 && f.root.visible) court.spray(p.x, p.z, p.vx, p.vz, 1); f.speed = v; f.update(p, { ball: b, hasBall: at.holder === p, push: v > old - 0.02 || v > 5 }, Math.max(dt, 0.0001), t); });
  list.forEach((p, i) => figs[i].update(p, { ball: b, hasBall: at.holder === p, phase: at.phase, defending: p.state === 'move' && at.holder && at.holder.team !== p.team && Math.hypot(at.holder.x - p.x, at.holder.z - p.z) < 3.6, catching: at.to === p }, Math.max(dt, 0.0001), t)); }
/** Fire on the ball: small flames that rise, shrink and cool from yellow to red. */
const HOT = ['#fff1a0', '#ffc23a', '#ff8a1f', '#f0401a'].map((c) => new THREE.Color(c)), embers = trail.map(() => ({ life: 0 })); let nextEmber = 0, emberT = 0;
function flames(hot, b, dt) {
  emberT -= dt; if (hot && emberT <= 0 && dt) { emberT = 0.022; const e = embers[nextEmber++ % embers.length], r = () => (Math.random() - 0.5) * 0.2; Object.assign(e, { life: 1, x: b.x + r(), y: b.y + 0.05 + r(), z: b.z + r(), size: 0.9 + Math.random() * 0.6 }); }
  trail.forEach((m, i) => { const e = embers[i]; e.life = Math.max(0, e.life - dt * 2.7); e.y += dt * 1.1; m.visible = e.life > 0; if (!m.visible) return; m.position.set(e.x, e.y, e.z); m.scale.setScalar(e.size * (0.25 + e.life * 0.95)); m.material.opacity = 0.75 * e.life; m.material.color.copy(HOT[Math.min(3, Math.floor((1 - e.life) * 4))]); });
}
const UP = new THREE.Vector3(0, 1, 0);
function rollBall(b, spin, dt) { ball.position.set(b.x, b.y + (ICE ? 0.02 : 0), b.z); if (GRID) { const h = b.holder?.heading ?? 0; if (sim.shootout && b.holder && b.holder.state !== 'kick') ball.rotation.set(0, 0, 0.18); else if (b.fly?.kick) ball.rotation.set(0, 0, -t * 13); else if (b.holder || Math.hypot(b.vx, b.vz) < 7) { ax.set(Math.sin(h), 0.45, Math.cos(h)).normalize(); ball.quaternion.setFromUnitVectors(UP, ax); } else { ax.set(b.vx, b.vy || 0, b.vz).normalize(); ball.quaternion.setFromUnitVectors(UP, ax); q.setFromAxisAngle(UP, t * 22); ball.quaternion.multiply(q); } return; } if (ICE) { ball.rotation.set(0, t * 6, b.y > 0.1 ? Math.sin(t * 14) * 0.3 : 0); return; } const v = Math.hypot(b.vx, b.vz); if (v > 0.1 && dt) { ax.set(b.vz / v, 0, -b.vx / v); q.setFromAxisAngle(ax, (spin ? -9 : v * 2.2) * dt); ball.quaternion.premultiply(q); } }
/** The strike zone, where the pitch is headed, and where a fly ball will land. */
function ballMarks(u) {
  const q = sim.pt, bat = u && sim.poss === me, on = !!u && (sim.phase === 'set' || sim.phase === 'pitch'), good = q && sim.inZone(q.x, q.y); court.spot.visible = !!sim.land && mode === 'play'; if (sim.land) court.spot.position.set(sim.land.x, 0.04, sim.land.z);
  if (!on) return court.zone(false); if (bat) court.zone(true, q?.x, q?.y, !!q && q.u > 0.16, good ? '#3ddc84' : '#ff5a4a'); else court.zone(true, q ? q.x : sim.aim.x, q ? q.y : sim.aim.y, true);
}
function tick(dt) {
  const paused = mode === 'pause'; if (!paused) t += dt; slow = Math.max(0, slow - dt); gradeT = Math.max(0, gradeT - dt); callT = Math.max(0, callT - dt); const g = paused ? 0 : dt * (slow > 0 ? 0.38 : 1);
  if (!posing() && !paused && mode !== 'replay') { acc += g; if (mode === 'play' && !watching) feed(); if (me === 1) { follow(sim, g); acc = 0; } else while (acc >= STEP) { sim.step(STEP); acc -= STEP; } events();
    if (net?.role === 'host' && (mode === 'play' || mode === 'over') && (sendT -= dt) <= 0) { sendT = 0.024; net.send(snapshot(sim, outEv)); outEv = []; } if (mode !== 'play' && mode !== 'over' && sim.phase === 'over') { newSim(true); } }
  if (mode === 'play') { // a finished clip of your own dunk or three plays straight away, but not too often and never online
    const c = rec.record(sim, g); if (c && !sim.shootout && opt.replays && !net && (c.team === me || watching) && /dunk|three|goal|homer|td/.test(c.kind) && !endT && sim.phase !== 'over' && (!ICE || sim.q <= 3) && rec.time - autoAt > 15) { autoAt = rec.time; startReplay([c], 'play'); }
  }
  if (endT > 0 && mode === 'play') { endT -= dt; if (endT <= 0) finish(); }
  const b = sim.ball, shot = mode === 'replay' ? runReplay(dt) : null;
  if (shot) { rp.view = shot.v; drawPlayers(shot.v.players, shot.v.ball, shot.v, shot.d); rollBall(shot.v.ball, shot.v.shot, shot.d); ring.visible = passRing.visible = false; trail.forEach((m) => (m.visible = false)); }
  else if (posing()) {
    showP.phase += dt * 1.7; const u = showP.phase % 1, f = 1 - Math.abs(2 * u - 1), top = show.d.h * 0.5, c = Math.cos(showP.heading), s = Math.sin(showP.heading); showP.heading = 0.35 + Math.sin(t * 0.7) * 0.35;
    const bb = GRID ? { x: (-0.24 * c + 0.24 * s) * show.s, y: 1.14 * show.s, z: (0.24 * s + 0.24 * c) * show.s } : BALL ? { x: (-0.2 * c + 0.36 * s) * show.s, y: 1.12 * show.s, z: (0.2 * s + 0.36 * c) * show.s } : ICE ? { x: (-0.42 * c + 0.98 * s) * show.s, y: 0.05, z: (0.42 * s + 0.98 * c) * show.s } : { x: -0.42 * c + 0.36 * s, y: 0.13 + (top - 0.13) * (1 - f * f), z: 0.42 * s + 0.36 * c }; show.update(showP, { ball: bb, hasBall: true }, dt, t); ball.position.set(bb.x, bb.y, bb.z); ring.visible = passRing.visible = false; trail.forEach((m) => (m.visible = false));
  } else {
    if (!paused) drawPlayers(sim.players, b, { holder: b.holder, to: b.pass?.to, phase: sim.phase }, g);
    rollBall(b, b.state === 'shot', g);
    const usr = mode === 'play' ? sim.users[me] : null; if (BALL) ballMarks(usr); if (GRID) gridMarks(usr); ring.visible = !!usr; if (usr) { ring.position.set(usr.x, 0.03, usr.z); }
    racks.visible = !ALT && !!sim.shootout && mode !== 'title'; if (sim.shootout && !ALT) rackBalls.forEach((m, i) => (m.visible = i >= sim.n + (b.holder ? 1 : 0))); { const gold = sim.shootout && ballWorth(b.holder ? sim.n : Math.max(0, sim.n - 1)) > 1; ball.material.emissive.set(gold ? '#d89a00' : '#000000'); }
    const gb = BALL && sim.shootout && sim.phase !== 'over' && ballWorth(sim.n) > 1; if (BALL) ball.material.emissive.set(gb ? '#d89a00' : '#000000'); const pt = usr && !sim.shootout && b.holder === usr ? sim.passTarget(usr, sim.inputs[me].mx, sim.inputs[me].mz) : null; passRing.visible = !!pt; if (pt) passRing.position.set(pt.x, 0.03, pt.z);
    const hot = ((b.shot?.p || b.holder)?.streak || 0) >= 3; if (!paused) { trailPts.unshift([b.x, b.y, b.z]); trailPts.length = Math.min(trailPts.length, 34); } flames(hot, b, paused ? 0 : dt);
  }
  court.update(t, paused ? 0 : dt); camera(dt); if (mode === 'play') hud(); renderer.render(scene, cam);
}
newSim(true); if (ALT) toSelect(); else setMode('title'); if (joinCode) { opt.foe = 'friend'; toSelect(); } requestAnimationFrame(frame);
if (import.meta.env.DEV) window.__game = { get sim() { return sim; }, get rec() { return rec; }, get rp() { return rp; }, cam, get mode() { return mode; }, get net() { return net; }, tick, opt, setMode, info: renderer.info };
