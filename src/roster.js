// Every player here is invented for this game.
export const ROSTER = [
  { id: 'juno', name: 'Juno Vale', tag: 'Switchback', role: 'Speed guard', num: 3, h: 1.86, build: 0.92, skin: '#8d5a3b', hair: 'bun', hairColor: '#1b1416', shoe: '#ff5a3c', extra: 'sleeve',
    r: { three: 74, mid: 78, fin: 76, spd: 96, hnd: 95, def: 66, reb: 38 }, blurb: 'Gone before you set your feet. Crossovers leave defenders behind.' },
  { id: 'mika', name: 'Mika Strand', tag: 'Longwave', role: 'Sharpshooter', num: 24, h: 1.93, build: 0.94, skin: '#e7b998', hair: 'long', hairColor: '#d9a441', shoe: '#38b6a6', extra: 'headband',
    r: { three: 97, mid: 90, fin: 58, spd: 74, hnd: 72, def: 58, reb: 44 }, blurb: 'The widest perfect-release window from deep. Give her a sliver of space.' },
  { id: 'tobias', name: 'Tobias Hartwell', tag: 'Freight', role: 'Slasher', num: 11, h: 1.99, build: 1.08, skin: '#5b3825', hair: 'mohawk', hairColor: '#120d0c', shoe: '#ffc53d', extra: 'knee',
    r: { three: 58, mid: 68, fin: 97, spd: 86, hnd: 76, def: 72, reb: 66 }, blurb: 'Lives above the rim. Get a step on your defender and shoot near the basket.' },
  { id: 'priya', name: 'Priya Sandhar', tag: 'Compass', role: 'Playmaker', num: 7, h: 1.84, build: 0.93, skin: '#b67a50', hair: 'braid', hairColor: '#20140f', shoe: '#e8eef0', extra: 'none',
    r: { three: 84, mid: 85, fin: 70, spd: 85, hnd: 92, def: 70, reb: 40 }, blurb: 'Hits every shot on the menu and rarely loses the ball.' },
  { id: 'cole', name: 'Cole Barrowman', tag: 'Padlock', role: 'Lockdown wing', num: 32, h: 1.98, build: 1.04, skin: '#d59d78', hair: 'fade', hairColor: '#4b2c1a', shoe: '#6c8cff', extra: 'beard',
    r: { three: 72, mid: 70, fin: 74, spd: 82, hnd: 66, def: 96, reb: 68 }, blurb: 'Steals and blocks at a rate nobody else here can touch.' },
  { id: 'dez', name: 'Dez Okoro', tag: 'The Crane', role: 'Rim protector', num: 50, h: 2.14, build: 1.14, skin: '#432a1e', hair: 'bald', hairColor: '#111111', shoe: '#ff5a3c', extra: 'beard',
    r: { three: 32, mid: 54, fin: 93, spd: 62, hnd: 46, def: 90, reb: 97 }, blurb: 'Owns the glass at both ends. Do not ask him to shoot threes.' },
  { id: 'sunny', name: 'Sunny Falana', tag: 'Daybreak', role: 'Stretch big', num: 41, h: 2.08, build: 1.06, skin: '#70452e', hair: 'afro', hairColor: '#241613', shoe: '#ffc53d', extra: 'headband',
    r: { three: 87, mid: 82, fin: 78, spd: 66, hnd: 56, def: 74, reb: 85 }, blurb: 'Shoots over everyone, then collects the misses.' },
  { id: 'rook', name: 'Rook Castellan', tag: 'Even Money', role: 'All-rounder', num: 18, h: 1.95, build: 1.0, skin: '#c98d66', hair: 'curls', hairColor: '#2b1a12', shoe: '#38b6a6', extra: 'sleeve',
    r: { three: 80, mid: 81, fin: 82, spd: 80, hnd: 80, def: 79, reb: 66 }, blurb: 'No weak spots. A good first pick while you learn the timing.' },
];
// Every team here is invented for this game. Each lifts one rating for the whole squad. `text` is the jersey number colour.
export const TEAMS = [
  { id: 'tide', name: 'Tidewater', short: 'TIDE', main: '#f4efe2', trim: '#0f6f73', text: '#0f6f73', stat: 'spd', perk: 'Speed +6' },
  { id: 'iron', name: 'Ironworks', short: 'IRON', main: '#1d2230', trim: '#ffc53d', text: '#ffc53d', stat: 'def', perk: 'Defense +6' },
  { id: 'night', name: 'Night Market', short: 'NITE', main: '#5a34a6', trim: '#ffb0cf', text: '#ffd3e4', stat: 'hnd', perk: 'Handles +6' },
  { id: 'dusk', name: 'Dusk Transit', short: 'DUSK', main: '#f0b32e', trim: '#6e1a3a', text: '#6e1a3a', stat: 'fin', perk: 'Finishing +6' },
  { id: 'glacier', name: 'Glacier Point', short: 'GLAC', main: '#7cc4e8', trim: '#17335e', text: '#17335e', stat: 'three', perk: 'Three +6' },
  { id: 'ever', name: 'Evergreen Union', short: 'EVER', main: '#1c7341', trim: '#f6e7b5', text: '#f6e7b5', stat: 'reb', perk: 'Rebounds +6' },
  { id: 'abq', name: 'Albuquerque Kites', short: 'ABQ', main: '#bc4731', trim: '#fff1d6', text: '#fff1d6', stat: 'three', perk: 'Three +6' },
  { id: 'anc', name: 'Anchorage Auroras', short: 'ANC', main: '#0d3b4f', trim: '#6ff0c0', text: '#6ff0c0', stat: 'reb', perk: 'Rebounds +6' },
  { id: 'aus', name: 'Austin Fireflies', short: 'AUS', main: '#2f3b1f', trim: '#e6f25a', text: '#e6f25a', stat: 'spd', perk: 'Speed +6' },
  { id: 'bal', name: 'Baltimore Lanterns', short: 'BAL', main: '#f7d9a0', trim: '#8a2b12', text: '#8a2b12', stat: 'mid', perk: 'Mid-range +6' },
  { id: 'boi', name: 'Boise Timberline', short: 'BOI', main: '#6b4a2f', trim: '#f3e3c3', text: '#f3e3c3', stat: 'reb', perk: 'Rebounds +6' },
  { id: 'buf', name: 'Buffalo Snowplows', short: 'BUF', main: '#f2f6fa', trim: '#c4410d', text: '#c4410d', stat: 'def', perk: 'Defense +6' },
  { id: 'chs', name: 'Charleston Palmettos', short: 'CHS', main: '#bfe3c8', trim: '#1f4d3a', text: '#1f4d3a', stat: 'hnd', perk: 'Handles +6' },
  { id: 'cin', name: 'Cincinnati Riverboats', short: 'CIN', main: '#8c1f28', trim: '#f5e9da', text: '#f5e9da', stat: 'mid', perk: 'Mid-range +6' },
  { id: 'col', name: 'Columbus Foxgloves', short: 'COL', main: '#d987b8', trim: '#4a1240', text: '#4a1240', stat: 'hnd', perk: 'Handles +6' },
  { id: 'elp', name: 'El Paso Dust Devils', short: 'ELP', main: '#d9a066', trim: '#3b1d0f', text: '#3b1d0f', stat: 'spd', perk: 'Speed +6' },
  { id: 'hfd', name: 'Hartford Clockmakers', short: 'HFD', main: '#b08d3c', trim: '#1b1b1b', text: '#1b1b1b', stat: 'mid', perk: 'Mid-range +6' },
  { id: 'hnl', name: 'Honolulu Breakers', short: 'HNL', main: '#107a76', trim: '#fff6e0', text: '#fff6e0', stat: 'three', perk: 'Three +6' },
  { id: 'jax', name: 'Jacksonville Herons', short: 'JAX', main: '#8fa3b5', trim: '#14263a', text: '#14263a', stat: 'def', perk: 'Defense +6' },
  { id: 'kan', name: 'Kansas City Smoke', short: 'KAN', main: '#44444c', trim: '#ff9a5c', text: '#ff9a5c', stat: 'fin', perk: 'Finishing +6' },
  { id: 'lvn', name: 'Las Vegas Neon', short: 'LVN', main: '#170f2e', trim: '#ff4fd8', text: '#ff4fd8', stat: 'three', perk: 'Three +6' },
  { id: 'lou', name: 'Louisville Thoroughbreds', short: 'LOU', main: '#24513b', trim: '#e8c9a0', text: '#e8c9a0', stat: 'spd', perk: 'Speed +6' },
  { id: 'nsh', name: 'Nashville Strings', short: 'NSH', main: '#f0a08a', trim: '#3a1730', text: '#3a1730', stat: 'hnd', perk: 'Handles +6' },
  { id: 'oma', name: 'Omaha Prairie Dogs', short: 'OMA', main: '#c9b458', trim: '#4a2c12', text: '#4a2c12', stat: 'reb', perk: 'Rebounds +6' },
  { id: 'pit', name: 'Pittsburgh Bridges', short: 'PIT', main: '#33415c', trim: '#ffe08a', text: '#ffe08a', stat: 'def', perk: 'Defense +6' },
  { id: 'ric', name: 'Richmond Foundry', short: 'RIC', main: '#a3431f', trim: '#ffe3c2', text: '#ffe3c2', stat: 'fin', perk: 'Finishing +6' },
  { id: 'sdk', name: 'San Diego Kelp', short: 'SDK', main: '#3b7552', trim: '#fdf0c4', text: '#fdf0c4', stat: 'mid', perk: 'Mid-range +6' },
  { id: 'sea', name: 'Seattle Rainmakers', short: 'SEA', main: '#3d6cb0', trim: '#e8f4ff', text: '#e8f4ff', stat: 'three', perk: 'Three +6' },
  { id: 'stl', name: 'St. Louis Archers', short: 'STL', main: '#fbe9e0', trim: '#b3264a', text: '#b3264a', stat: 'mid', perk: 'Mid-range +6' },
  { id: 'tul', name: 'Tulsa Twisters', short: 'TUL', main: '#7162a1', trim: '#fff3d9', text: '#fff3d9', stat: 'fin', perk: 'Finishing +6' },
];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const colorGap = (a, b) => { const x = rgb(a.main), y = rgb(b.main); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** Opponents whose jerseys are easy to tell apart from yours. */
export const rivals = (t) => TEAMS.filter((x) => x !== t && colorGap(t, x) > 130);
export const teamById = (id) => TEAMS.find((t) => t.id === id);
export const boosted = (d, stat) => (stat ? { ...d, r: { ...d.r, [stat]: Math.min(99, d.r[stat] + 6) } } : d);
/** Locked player: kept out of ROSTER so he never appears in the normal list or in random squads. */
export const ADMIN = { id: 'admin', name: 'Admin', tag: 'The Owner', role: 'Locked player', num: 1, h: 2.06, build: 1.08, skin: '#a06a45', hair: 'crown', hairColor: '#17110f', shoe: '#ffd24a', extra: 'sleeve', allGreen: true, neverMiss: true, noBlock: true, worth: 50, // his whole team never misses; his own shots cannot be blocked and count as 50
  r: { three: 99, mid: 99, fin: 99, spd: 99, hnd: 99, def: 99, reb: 99 }, blurb: 'The best at everything. Only plays for the person with the code.' };
export const byId = (id) => (id === 'admin' ? ADMIN : ROSTER.find((p) => p.id === id));
