// Skins and the pretend money that buys them. Coins only come from playing; nothing here uses real money.
// `body` recolours the player, `pattern` is drawn on the jersey in team colours, so teams always stay easy to tell apart.
export const SKINS = [
  { id: 'classic', name: 'Classic', price: 0, blurb: 'The original look.' },
  { id: 'stripes', name: 'Stripes', price: 100, blurb: 'Bold stripes in your team colors.', pattern: 'stripes' },
  { id: 'camo', name: 'Camo', price: 150, blurb: 'Hard to spot. Harder to guard.', pattern: 'camo', shoe: '#5d6b3f' },
  { id: 'bolt', name: 'Lightning', price: 250, blurb: 'Bolts on the jersey and glowing shoes.', pattern: 'bolt', shoe: '#ffe94a', shoeGlow: '#ffd000' },
  { id: 'flame', name: 'Flame', price: 300, blurb: 'Fire from the hem up, with hair to match.', pattern: 'flame', hair: '#ff7a1a', hairGlow: '#ff3c00', shoe: '#ff4b1f', shoeGlow: '#ff3c00' },
  { id: 'ice', name: 'Ice', price: 400, blurb: 'Frozen solid. Cold from three.', body: '#a9e4fb', bodyMat: { roughness: 0.15, metalness: 0.1, emissive: '#2b86b8', emissiveIntensity: 0.35 }, hair: '#f2fcff', shoe: '#e9faff', pattern: 'shards' },
  { id: 'zombie', name: 'Zombie', price: 500, blurb: 'Back for one more quarter.', body: '#86ab63', hair: '#33402b', shoe: '#4a3b2f', eyes: '#ffef5a', pattern: 'torn' },
  { id: 'robot', name: 'Robot', price: 700, blurb: 'Steel arms, glowing eyes, no off switch.', body: '#b9c4d0', bodyMat: { roughness: 0.28, metalness: 0.55 }, hair: '#5a6675', shoe: '#39424f', eyes: '#35e6ff', extra: 'antenna', pattern: 'panels' },
  { id: 'galaxy', name: 'Galaxy', price: 900, blurb: 'Made of stars and deep space.', body: '#ffffff', bodyTex: 'stars', hair: '#c78bff', hairGlow: '#8a3cff', shoe: '#7a4dff', shoeGlow: '#5a20ff', eyes: '#ffffff', pattern: 'dots' },
  { id: 'gold', name: 'Solid gold', price: 1200, blurb: 'For players who have earned it.', body: '#ffc93a', bodyMat: { roughness: 0.22, metalness: 0.5, emissive: '#8a5200', emissiveIntensity: 0.45 }, hair: '#ffe08a', shoe: '#ffd75e', shoeGlow: '#a86a00', pattern: 'pin' },
];
export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];
export const START = 100;

/** Makes a safe wallet out of whatever was saved. */
export function wallet(raw) {
  const w = raw && typeof raw === 'object' ? raw : {}, owned = new Set(['classic', ...(Array.isArray(w.owned) ? w.owned : [])].filter((id) => SKINS.some((s) => s.id === id))), wear = {};
  for (const [p, id] of Object.entries(w.wear && typeof w.wear === 'object' ? w.wear : {})) if (owned.has(id)) wear[p] = id;
  return { coins: Number.isFinite(w.coins) ? Math.max(0, Math.min(9999999999, Math.floor(w.coins))) : START, owned: [...owned], wear };
}
/** Coins for a finished game. */
export function reward({ points, won, difficulty, online }) {
  const win = won ? 50 + (online ? 25 : { rookie: 0, pro: 25, legend: 50 }[difficulty] || 0) : 0;
  return { finish: 25, points: points * 2, win, total: 25 + points * 2 + win };
}
export function buy(w, id) {
  const s = SKINS.find((x) => x.id === id); if (!s || w.owned.includes(id) || w.coins < s.price) return false;
  w.coins -= s.price; w.owned.push(id); return true;
}
export function wear(w, player, id) { if (!w.owned.includes(id)) return false; w.wear[player] = id; return true; }
