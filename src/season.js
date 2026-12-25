// A short season: nine teams, eight games each, then the top four play semifinals and a final.
// Pure rules, so it can be tested without a browser. Every other game is decided by hidden team strength plus luck.
export const GAMES = 8;
export const PRIZES = { champion: 1000, final: 300, semi: 150 };
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function newSeason(team, others, rand = Math.random, small = false) { // small: a sport with low scores
  const teams = [team, ...shuffle(others.filter((t) => t !== team), rand).slice(0, GAMES)];
  return { team, teams, power: teams.map(() => Math.round(rand() * 100) / 100), round: 0, table: teams.map(() => ({ w: 0, l: 0, diff: 0 })), stage: 'season', ...(small ? { small: true } : {}), semis: null, final: null, champion: null };
}
/** The four games of a round, as pairs of team numbers. Nine teams means one rests each round. */
export function roundGames(n) {
  const out = []; for (let i = 1; i <= 4; i++) out.push([(n + i) % 9, (n - i + 9) % 9]); return out;
}
/** Best record first, then points difference. */
export const standings = (s) => s.teams.map((id, i) => ({ i, id, ...s.table[i] })).sort((a, b) => b.w - a.w || b.diff - a.diff || a.i - b.i);
function log(s, a, b, m) { const win = m > 0 ? a : b, lose = m > 0 ? b : a; s.table[win].w++; s.table[lose].l++; s.table[a].diff += m; s.table[b].diff -= m; }
function luck(s, a, b, rand) { const edge = (s.power[a] - s.power[b]) * 10 + (rand() + rand() - 1) * 14; return Math.round(edge * (s.small ? 0.35 : 1)) || (rand() < 0.5 ? 1 : -1); }
/** Plays rounds you are resting in, so there is always a game waiting for you or the season is over. */
export function advance(s, rand = Math.random) {
  while (s.stage === 'season') {
    if (s.round >= 9) { const t = standings(s).slice(0, 4).map((x) => x.i); s.stage = 'semis'; s.semis = [{ a: t[0], b: t[3], win: null }, { a: t[1], b: t[2], win: null }]; break; }
    const g = roundGames(s.round); if (g.some((p) => p.includes(0))) return s;
    g.forEach(([a, b]) => log(s, a, b, luck(s, a, b, rand))); s.round++;
  }
  if (s.stage === 'semis') {
    for (const g of s.semis) if (g.win === null && g.a !== 0 && g.b !== 0) g.win = luck(s, g.a, g.b, rand) > 0 ? g.a : g.b;
    if (s.semis.some((g) => g.win === null)) return s;
    s.stage = 'final'; s.final = { a: s.semis[0].win, b: s.semis[1].win, win: null };
  }
  if (s.stage === 'final') {
    if (s.final.a === 0 || s.final.b === 0) return s;
    s.final.win = luck(s, s.final.a, s.final.b, rand) > 0 ? s.final.a : s.final.b; s.stage = 'done'; s.champion = s.final.win;
  }
  return s;
}
/** Your next opponent's team number, or null when your season is over. */
export function opponent(s) {
  if (s.stage === 'season') { const g = roundGames(s.round).find((p) => p.includes(0)); return g ? (g[0] || g[1]) : null; }
  const g = s.stage === 'semis' ? s.semis.find((x) => x.a === 0 || x.b === 0) : s.stage === 'final' ? s.final : null;
  return g && g.win === null ? (g.a || g.b) : null;
}
/** Records your result and moves the league on. Returns the coins won, if that game ended your season. */
export function played(s, margin, rand = Math.random) {
  const o = opponent(s); if (o === null || !margin) return 0; let coins = 0;
  if (s.stage === 'season') { roundGames(s.round).forEach(([a, b]) => (a === 0 || b === 0 ? log(s, 0, o, margin) : log(s, a, b, luck(s, a, b, rand)))); s.round++; }
  else if (s.stage === 'semis') { s.semis.find((x) => x.a === 0 || x.b === 0).win = margin > 0 ? 0 : o; if (margin < 0) coins = PRIZES.semi; }
  else { s.final.win = s.champion = margin > 0 ? 0 : o; s.stage = 'done'; coins = margin > 0 ? PRIZES.champion : PRIZES.final; }
  advance(s, rand); return coins;
}
/** A saved season, or null if it is missing, damaged or uses a team that no longer exists. */
export function loadSeason(x, known) {
  try {
    const int = (v) => Number.isInteger(v), slot = (v) => int(v) && v >= 0 && v < 9, pair = (g) => g && slot(g.a) && slot(g.b) && g.a !== g.b && (g.win === null || g.win === g.a || g.win === g.b);
    if (!x || x.teams.length !== 9 || new Set(x.teams).size !== 9 || !x.teams.every(known) || x.team !== x.teams[0] || x.power.length !== 9 || !x.power.every(Number.isFinite) || !int(x.round) || x.round < 0 || x.round > 9) return null;
    if (x.table.length !== 9 || !x.table.every((t) => int(t.w) && int(t.l) && int(t.diff)) || !['season', 'semis', 'final', 'done'].includes(x.stage)) return null;
    if (x.stage !== 'season' && !(x.semis.length === 2 && x.semis.every(pair))) return null; if (['final', 'done'].includes(x.stage) && !pair(x.final)) return null; if (x.stage === 'done' && !slot(x.champion)) return null;
    return x;
  } catch { return null; }
}
