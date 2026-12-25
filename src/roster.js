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
export const ADMIN = { id: 'admin', name: 'Admin', tag: 'Top Dog', role: 'Locked player', num: 1, h: 2.06, build: 1.08, skin: '#a06a45', hair: 'crown', hairColor: '#17110f', shoe: '#ffd24a', extra: 'sleeve', allGreen: true, neverMiss: true, noBlock: true, worth: 50, // his whole team never misses; his own shots cannot be blocked and count as 50
  r: { three: 99, mid: 99, fin: 99, spd: 99, hnd: 99, def: 99, reb: 99 }, blurb: 'The best at everything. Only plays for the person with the code.' };
// Star players are unlocked with coins earned by playing. All made up, like everyone else here.
export const STARS = [
  { id: 'wren', name: 'Wren Calder', tag: 'Spark', role: 'Pocket guard', num: 2, h: 1.76, build: 0.9, skin: '#e9bd9b', hair: 'braid', hairColor: '#a8482a', shoe: '#39d0c0', extra: 'headband',
    r: { three: 80, mid: 82, fin: 78, spd: 95, hnd: 92, def: 64, reb: 38 }, price: 300, blurb: 'Small, fearless and gone before you turn around.' },
  { id: 'otto', name: 'Otto Brandvold', tag: 'The Wall', role: 'Paint big', num: 55, h: 2.16, build: 1.2, skin: '#f0c9aa', hair: 'fade', hairColor: '#d8b46a', shoe: '#3f6fd8', extra: 'beard',
    r: { three: 42, mid: 62, fin: 90, spd: 60, hnd: 48, def: 90, reb: 97 }, price: 400, blurb: 'Every rebound is already his.' },
  { id: 'luz', name: 'Luz Marisol', tag: 'Daylight', role: 'Corner shooter', num: 13, h: 1.83, build: 0.94, skin: '#b97a52', hair: 'long', hairColor: '#1b120d', shoe: '#ff7ab0',
    r: { three: 93, mid: 86, fin: 68, spd: 82, hnd: 79, def: 68, reb: 45 }, price: 500, blurb: 'Leave the corner open and it is over.' },
  { id: 'kofi', name: 'Kofi Adomah', tag: 'Padlock', role: 'Lockdown wing', num: 9, h: 1.98, build: 1.04, skin: '#4a2d1f', hair: 'fade', hairColor: '#0f0b09', shoe: '#f5f5f5', extra: 'knee',
    r: { three: 76, mid: 80, fin: 84, spd: 90, hnd: 80, def: 97, reb: 74 }, price: 600, blurb: 'Takes your best player out of the game.' },
  { id: 'nova', name: 'Nova Quill', tag: 'Afterimage', role: 'Dribble artist', num: 0, h: 1.8, build: 0.92, skin: '#d7a077', hair: 'mohawk', hairColor: '#7a3cff', shoe: '#b7ff3c', extra: 'sleeve',
    r: { three: 84, mid: 86, fin: 80, spd: 94, hnd: 98, def: 70, reb: 40 }, price: 800, blurb: 'Defenders guard where she was.' },
  { id: 'bram', name: 'Bram Holloway', tag: 'Skyline', role: 'High flyer', num: 23, h: 2.01, build: 1.05, skin: '#6b4029', hair: 'curls', hairColor: '#120c09', shoe: '#ff4b2b', extra: 'headband',
    r: { three: 70, mid: 78, fin: 98, spd: 95, hnd: 84, def: 78, reb: 80 }, price: 900, blurb: 'Lives above the rim.' },
  { id: 'tank', name: 'Tank Ferreira', tag: 'Freight Yard', role: 'Power forward', num: 44, h: 2.08, build: 1.24, skin: '#a9714b', hair: 'bald', hairColor: '#1a120d', shoe: '#ffb21a', extra: 'beard',
    r: { three: 52, mid: 74, fin: 96, spd: 74, hnd: 66, def: 90, reb: 95 }, price: 1200, blurb: 'Moves people out of the way.' },
  { id: 'yuki', name: 'Yuki Harada', tag: 'Metronome', role: 'Complete guard', num: 11, h: 1.88, build: 0.96, skin: '#ecc6a4', hair: 'bun', hairColor: '#15110f', shoe: '#ffffff',
    r: { three: 89, mid: 92, fin: 85, spd: 90, hnd: 92, def: 84, reb: 60 }, price: 1400, blurb: 'No weak spots, no wasted steps.' },
  { id: 'jett', name: 'Jett Larkspur', tag: 'Zero to Sixty', role: 'Fast-break guard', num: 5, h: 1.86, build: 0.95, skin: '#8a573a', hair: 'braid', hairColor: '#e8d27a', shoe: '#00d9ff',
    r: { three: 82, mid: 84, fin: 93, spd: 99, hnd: 93, def: 78, reb: 52 }, price: 1800, blurb: 'The fastest player in the league.' },
  { id: 'sable', name: 'Sable Winters', tag: 'Whiteout', role: 'Deep-range star', num: 30, h: 1.92, build: 0.98, skin: '#5a3726', hair: 'afro', hairColor: '#e9eef5', shoe: '#8fd8ff', extra: 'sleeve',
    r: { three: 99, mid: 95, fin: 80, spd: 88, hnd: 91, def: 76, reb: 58 }, price: 2200, blurb: 'In range as soon as she crosses half court.' },
  { id: 'goliath', name: 'Goliath Penn', tag: 'Eclipse', role: 'Giant', num: 99, h: 2.22, build: 1.26, skin: '#3d2519', hair: 'fade', hairColor: '#0d0a08', shoe: '#c03cff',
    r: { three: 64, mid: 80, fin: 99, spd: 72, hnd: 66, def: 98, reb: 99 }, price: 2600, blurb: 'Blocks out the lights.' },
  { id: 'ace', name: 'Ace Merriweather', tag: 'Main Event', role: 'Superstar', num: 1, h: 2, build: 1.03, skin: '#7a4a30', hair: 'curls', hairColor: '#2a1a12', shoe: '#ffcf3a', extra: 'headband',
    r: { three: 95, mid: 96, fin: 96, spd: 95, hnd: 95, def: 93, reb: 86 }, price: 3500, blurb: 'The one everybody saves up for.' },
];
// Homemade players: yours is 'me'. In online games the host's is 'c0' and the guest's is 'c1'.
const custom = new Map();
export const setCustom = (id, d) => { d ? custom.set(id, d) : custom.delete(id); };
export const byId = (id) => (id === 'admin' ? ADMIN : custom.get(id) || ROSTER.find((p) => p.id === id) || STARS.find((p) => p.id === id));
