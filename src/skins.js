// Skins and the pretend money that buys them. Coins only come from playing and are never sold. `vip` skins come with Mega Sports Unlimited.
// `body` recolours the player, `pattern` is drawn on the jersey in team colours, so teams always stay easy to tell apart.
export const SKINS = [
  { id: 'classic', name: 'Classic', price: 0, blurb: 'The original look.' },
  { id: 'stripes', name: 'Stripes', price: 100, blurb: 'Bold stripes in your team colors.', pattern: 'stripes' },
  { id: 'hoops', name: 'Hoops', price: 120, blurb: 'Rings all the way around, old-school style.', pattern: 'hoops' },
  { id: 'camo', name: 'Camo', price: 150, blurb: 'Hard to spot. Harder to guard.', pattern: 'camo', shoe: '#5d6b3f' },
  { id: 'checker', name: 'Checkers', price: 200, blurb: 'Your move.', pattern: 'checker', shoe: '#f4f4f4' },
  { id: 'bolt', name: 'Lightning', price: 250, blurb: 'Bolts on the jersey and glowing shoes.', pattern: 'bolt', shoe: '#ffe94a', shoeGlow: '#ffd000' },
  { id: 'flame', name: 'Flame', price: 300, blurb: 'Fire from the hem up, with hair to match.', pattern: 'flame', hair: '#ff7a1a', hairGlow: '#ff3c00', shoe: '#ff4b1f', shoeGlow: '#ff3c00' },
  { id: 'neon', name: 'Neon', price: 350, blurb: 'Glows after the lights go out.', pattern: 'zigzag', hair: '#ff3df0', hairGlow: '#ff00d4', shoe: '#3dffb0', shoeGlow: '#00ff94' },
  { id: 'ice', name: 'Ice', price: 400, blurb: 'Frozen solid. Cold from three.', body: '#a9e4fb', bodyMat: { roughness: 0.15, metalness: 0.1, emissive: '#2b86b8', emissiveIntensity: 0.35 }, hair: '#f2fcff', shoe: '#e9faff', pattern: 'shards' },
  { id: 'shadow', name: 'Shadow', price: 450, blurb: 'You only see the eyes.', body: '#23252f', bodyMat: { roughness: 0.75 }, hair: '#0c0d12', shoe: '#15161d', eyes: '#ff4040', pattern: 'shards' },
  { id: 'zombie', name: 'Zombie', price: 500, blurb: 'Back for one more quarter.', body: '#86ab63', hair: '#33402b', shoe: '#4a3b2f', eyes: '#ffef5a', pattern: 'torn' },
  { id: 'candy', name: 'Candy', price: 550, blurb: 'Sweet shot. Sugar rush.', body: '#ffb3d6', bodyMat: { roughness: 0.25 }, hair: '#7ff0e0', shoe: '#ff5fa8', pattern: 'swirl' },
  { id: 'robot', name: 'Robot', price: 700, blurb: 'Steel arms, glowing eyes, no off switch.', body: '#b9c4d0', bodyMat: { roughness: 0.28, metalness: 0.55 }, hair: '#5a6675', shoe: '#39424f', eyes: '#35e6ff', extra: 'antenna', pattern: 'panels' },
  { id: 'lava', name: 'Lava', price: 800, blurb: 'Too hot to guard.', body: '#4a1a10', bodyMat: { roughness: 0.6, emissive: '#ff3a00', emissiveIntensity: 0.4 }, hair: '#ff9a1a', hairGlow: '#ff5a00', shoe: '#2a100a', shoeGlow: '#ff3000', eyes: '#ffd23a', pattern: 'flame' },
  { id: 'galaxy', name: 'Galaxy', price: 900, blurb: 'Made of stars and deep space.', body: '#ffffff', bodyTex: 'stars', hair: '#c78bff', hairGlow: '#8a3cff', shoe: '#7a4dff', shoeGlow: '#5a20ff', eyes: '#ffffff', pattern: 'dots' },
  { id: 'alien', name: 'Alien', price: 1000, blurb: 'Came a long way for this game.', body: '#7be05a', bodyMat: { roughness: 0.3 }, hair: '#2f8f4a', shoe: '#c9ff5a', shoeGlow: '#7dff00', eyes: '#101018', extra: 'antenna', pattern: 'dots' },
  { id: 'gold', name: 'Solid gold', price: 1200, blurb: 'For players who have earned it.', body: '#ffc93a', bodyMat: { roughness: 0.22, metalness: 0.5, emissive: '#8a5200', emissiveIntensity: 0.45 }, hair: '#ffe08a', shoe: '#ffd75e', shoeGlow: '#a86a00', pattern: 'pin' },
  { id: 'diamond', name: 'Diamond', price: 2000, blurb: 'The rarest look in the game.', body: '#dff6ff', bodyMat: { roughness: 0.04, metalness: 0.65, emissive: '#6fc8ff', emissiveIntensity: 0.35 }, hair: '#ffffff', hairGlow: '#9fe0ff', shoe: '#ffffff', shoeGlow: '#7fd4ff', eyes: '#4ad0ff', pattern: 'shards' },
  { id: 'champ', name: 'Champion', price: 0, prize: true, blurb: 'Only for players who have won a season.', pattern: 'champ', hair: '#ffd75e', hairGlow: '#a86a00', shoe: '#ffd75e', shoeGlow: '#c98500' },
  { id: 'waves', name: 'Waves', price: 180, blurb: 'Rolls in, and keeps on coming.', pattern: 'waves', shoe: '#4ac8e8' },
  { id: 'pixel', name: 'Pixels', price: 220, blurb: 'Straight out of an old arcade.', pattern: 'pixel', shoe: '#7dff8a', shoeGlow: '#28c840' },
  { id: 'tiger', name: 'Tiger', price: 450, blurb: 'Stripes, ears and very sharp cuts.', body: '#f08a2c', hair: '#2a1408', shoe: '#2a1408', eyes: '#d8ff4a', extra: 'ears', pattern: 'tiger' },
  { id: 'ninja', name: 'Ninja', price: 600, blurb: 'Nobody saw that steal.', hair: '#14151c', shoe: '#14151c', extra: 'mask', pattern: 'pin' },
  { id: 'bones', name: 'Skeleton', price: 650, blurb: 'All bones, no brakes.', body: '#f2ecd8', bodyMat: { roughness: 0.6 }, hair: '#d8d0b8', shoe: '#23242c', eyes: '#7dffea', pattern: 'bones' },
  { id: 'hero', name: 'Superhero', price: 750, blurb: 'Cape on. Doubters off.', extra: 'cape', pattern: 'star', shoe: '#ffd23a', shoeGlow: '#a87000' },
  { id: 'unicorn', name: 'Unicorn', price: 850, blurb: 'A horn, a rainbow and a jump shot.', body: '#fff1fa', bodyMat: { roughness: 0.3 }, hair: '#ff8fe0', hairGlow: '#c23cff', shoe: '#ffe27a', eyes: '#8a5cff', extra: 'horn', pattern: 'rainbow' },
  { id: 'wizard', name: 'Wizard', price: 950, blurb: 'Makes defenders disappear.', extra: 'wizhat', pattern: 'moons', shoe: '#8a6cff', shoeGlow: '#5a30ff' },
  { id: 'astro', name: 'Astronaut', price: 1100, blurb: 'Zero gravity. Zero misses, on a good day.', body: '#eef2f7', bodyMat: { roughness: 0.4 }, shoe: '#ff8a3c', extra: 'helmet', pattern: 'panels' },
  { id: 'dragon', name: 'Dragon', price: 1500, blurb: 'Horns, scales and a short temper.', body: '#2f9a63', bodyMat: { roughness: 0.3, metalness: 0.2 }, hair: '#12402a', shoe: '#ffb02e', shoeGlow: '#ff6a00', eyes: '#ffd23a', extra: 'horns', pattern: 'scales' },
  { id: 'phoenix', name: 'Phoenix', price: 1800, blurb: 'Burns bright, comes back, and has wings.', body: '#ff9a4a', bodyMat: { roughness: 0.4, emissive: '#ff3a00', emissiveIntensity: 0.3 }, hair: '#ffe27a', hairGlow: '#ff8a00', shoe: '#ffd23a', shoeGlow: '#ff5a00', eyes: '#fff3b0', extra: 'wings', pattern: 'flame' },
  { id: 'holo', name: 'Hologram', price: 0, vip: true, blurb: 'Half here, half light.', body: '#8ff7ff', bodyMat: { roughness: 0.1, metalness: 0.4, emissive: '#1ec8ff', emissiveIntensity: 0.6 }, hair: '#ff8ff0', hairGlow: '#ff3df0', shoe: '#b7fff6', shoeGlow: '#1effe0', eyes: '#ff4fd8', pattern: 'zigzag' },
  { id: 'royal', name: 'Royal', price: 0, vip: true, blurb: 'A cape, a glow and a lot of confidence.', hair: '#ffd75e', hairGlow: '#a86a00', shoe: '#ffd75e', shoeGlow: '#c98500', extra: 'cape', pattern: 'champ' },
  { id: 'storm', name: 'Storm', price: 0, vip: true, blurb: 'Lightning that never leaves.', body: '#3b4a7a', bodyMat: { roughness: 0.35, emissive: '#2a4cff', emissiveIntensity: 0.4 }, hair: '#f4f7ff', hairGlow: '#7fa8ff', shoe: '#ffe94a', shoeGlow: '#ffd000', eyes: '#ffe94a', pattern: 'bolt' },
  { id: 'nebula', name: 'Nebula', price: 0, vip: true, blurb: 'Wings made of stardust.', body: '#ffffff', bodyTex: 'stars', hair: '#ff7ae0', hairGlow: '#d030ff', shoe: '#ff9af0', shoeGlow: '#c030ff', eyes: '#8ff7ff', extra: 'wings', pattern: 'moons' },
].sort((a, b) => !!a.vip - !!b.vip || !!a.prize - !!b.prize || a.price - b.price);
import { STARS } from './roster.js';
import { activeGoals, ICE_GOALS, BALL_GOALS, GRID_GOALS } from './goals.js';
export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];
export const START = 100;

/** Makes a safe wallet out of whatever was saved. */
export function wallet(raw, all = false) { // all: the player has Unlimited, so they may be wearing things they never bought
  const w = raw && typeof raw === 'object' ? raw : {}, owned = new Set(['classic', ...(Array.isArray(w.owned) ? w.owned : [])].filter((id) => SKINS.some((s) => s.id === id && (all || !s.vip)))), wear = {};
  for (const [p, id] of Object.entries(w.wear && typeof w.wear === 'object' ? w.wear : {})) if (owned.has(id) || (all && SKINS.some((s) => s.id === id && !s.prize))) wear[p] = id;
  return { coins: Number.isFinite(w.coins) ? Math.max(0, Math.min(9999999999, Math.floor(w.coins))) : START, owned: [...owned], wear, stars: STARS.map((s) => s.id).filter((id) => Array.isArray(w.stars) && w.stars.includes(id)), goals: activeGoals(w.goals), iceGoals: activeGoals(w.iceGoals, ICE_GOALS), ballGoals: activeGoals(w.ballGoals, BALL_GOALS), gridGoals: activeGoals(w.gridGoals, GRID_GOALS) };
}
/** Coins for a finished game. */
export function reward({ points, won, difficulty, online }) {
  const win = won ? 50 + (online ? 25 : { rookie: 0, pro: 25, legend: 50 }[difficulty] || 0) : 0;
  return { finish: 25, points: points * 2, win, total: 25 + points * 2 + win };
}
export function buy(w, id) {
  const s = SKINS.find((x) => x.id === id); if (!s || s.prize || s.vip || w.owned.includes(id) || w.coins < s.price) return false;
  w.coins -= s.price; w.owned.push(id); return true;
}
/** Unlock a star player. */
export function sign(w, id) {
  const s = STARS.find((x) => x.id === id); if (!s || w.stars.includes(id) || w.coins < s.price) return false;
  w.coins -= s.price; w.stars.push(id); return true;
}
export function wear(w, player, id, all = false) { if (!w.owned.includes(id) && !(all && SKINS.some((s) => s.id === id && !s.prize))) return false; w.wear[player] = id; return true; }
