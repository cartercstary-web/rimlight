// Make your own player. Everything is checked here, because looks also arrive from the other person in online games.
export const TONES = ['#f3d3b8', '#e7b998', '#d59d78', '#b97a52', '#8d5a3b', '#6b4029', '#4a2d1f', '#38221a'];
export const HAIRS = ['fade', 'curls', 'afro', 'braid', 'long', 'bun', 'mohawk', 'bald', 'spikes', 'flattop', 'pony', 'buns'];
export const HAIR_COLORS = ['#17110f', '#4b2c1a', '#a8482a', '#d9a441', '#e9eef5', '#e0483e', '#3a7bff', '#7a3cff', '#ff6fb5', '#38c172'];
export const SHOES = ['#ffffff', '#23262f', '#ff5a3c', '#ffc53d', '#38b6a6', '#6c8cff', '#c03cff', '#b7ff3c'];
export const EXTRAS = ['none', 'headband', 'sleeve', 'knee', 'beard', 'goggles'];
export const HEIGHTS = [1.8, 1.9, 2, 2.1, 2.2], BUILDS = [0.92, 1.02, 1.16];
export const STATS = ['three', 'mid', 'fin', 'spd', 'hnd', 'def', 'reb'];
export const MIN = 40, MAX = 95, STEP = 5, BUDGET = 560; // about the same total as the best starting players
export const FRESH = { name: 'Captain', num: 8, tone: 3, hair: 1, hairColor: 0, shoe: 2, extra: 1, height: 2, build: 1, r: { three: 80, mid: 80, fin: 80, spd: 80, hnd: 80, def: 80, reb: 80 } };
/** Letters, numbers, spaces, dots, dashes and apostrophes only, so a name can never carry code. */
export const cleanName = (s) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, 16);
export const spent = (r) => STATS.reduce((a, k) => a + r[k], 0);
/** Turns anything at all into a valid player choice. */
export function clean(x) {
  const o = x && typeof x === 'object' ? x : {}, pick = (v, list, d) => (Number.isInteger(v) && v >= 0 && v < list.length ? v : d);
  const r = {}; let fair = !!o.r && typeof o.r === 'object';
  for (const k of STATS) { const v = fair ? o.r[k] : 0; if (!Number.isInteger(v) || v < MIN || v > MAX || v % STEP) fair = false; r[k] = v; }
  return { name: cleanName(o.name).trim() || FRESH.name, num: Number.isInteger(o.num) && o.num >= 0 && o.num <= 99 ? o.num : FRESH.num, tone: pick(o.tone, TONES, FRESH.tone), hair: pick(o.hair, HAIRS, FRESH.hair), hairColor: pick(o.hairColor, HAIR_COLORS, FRESH.hairColor), shoe: pick(o.shoe, SHOES, FRESH.shoe), extra: pick(o.extra, EXTRAS, FRESH.extra), height: pick(o.height, HEIGHTS, FRESH.height), build: pick(o.build, BUILDS, FRESH.build), r: fair && spent(r) <= BUDGET ? r : { ...FRESH.r } };
}
/** One step up or down, only when the points allow it. */
export function train(r, k, dir) { const v = r[k] + dir * STEP; if (v < MIN || v > MAX || spent(r) + dir * STEP > BUDGET) return false; r[k] = v; return true; }
const ROLE = { three: 'Shooter', mid: 'Scorer', fin: 'Finisher', spd: 'Speedster', hnd: 'Ball handler', def: 'Defender', reb: 'Rebounder' };
/** The same shape as every other player in the game. */
export function toPlayer(x, id) {
  const c = clean(x), top = STATS.reduce((a, k) => (c.r[k] > c.r[a] ? k : a)), even = Math.max(...Object.values(c.r)) - Math.min(...Object.values(c.r)) <= 10;
  return { id, name: c.name, tag: 'Homemade', role: even ? 'All-rounder' : ROLE[top], num: c.num, h: HEIGHTS[c.height], build: BUILDS[c.build], skin: TONES[c.tone], hair: HAIRS[c.hair], hairColor: HAIR_COLORS[c.hairColor], shoe: SHOES[c.shoe], extra: EXTRAS[c.extra], r: { ...c.r }, blurb: 'Made by you.' };
}
/** What the other person online gets: looks and skills, never the typed name. */
export function forOnline(x) { const { name, ...rest } = clean(x); return rest; }
