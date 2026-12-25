// Challenges: three at a time, each paying coins once, then swapped for the next one. Team totals count, since you switch players.
export const GOALS = [
  { id: 'three3', text: 'Make 3 threes in a game', coins: 40, ok: (g) => g.tpm >= 3 },
  { id: 'ast4', text: 'Get 4 assists in a game', coins: 40, ok: (g) => g.ast >= 4 },
  { id: 'win', text: 'Win a game', coins: 50, ok: (g) => g.won },
  { id: 'stl3', text: 'Get 3 steals in a game', coins: 50, ok: (g) => g.stl >= 3 },
  { id: 'reb8', text: 'Grab 8 rebounds in a game', coins: 50, ok: (g) => g.reb >= 8 },
  { id: 'pts30', text: 'Score 30 points in a game', coins: 60, ok: (g) => g.pts >= 30 },
  { id: 'blk2', text: 'Block 2 shots in a game', coins: 60, ok: (g) => g.blk >= 2 },
  { id: 'big10', text: 'Win by 10 or more', coins: 80, ok: (g) => g.won && g.margin >= 10 },
  { id: 'pro', text: 'Beat a Pro or Legend bot', coins: 90, ok: (g) => g.won && !g.online && g.difficulty !== 'rookie' },
  { id: 'fg60', text: 'Make 60% of at least 10 shots', coins: 90, ok: (g) => g.fga >= 10 && g.fgm / g.fga >= 0.6 },
  { id: 'three6', text: 'Make 6 threes in a game', coins: 120, ok: (g) => g.tpm >= 6 },
  { id: 'legend', text: 'Beat a Legend bot', coins: 150, ok: (g) => g.won && !g.online && g.difficulty === 'legend' },
];
export const goalById = (id) => GOALS.find((g) => g.id === id);
/** Three different real goals, whatever was saved. */
export function activeGoals(saved) {
  const a = [...new Set(Array.isArray(saved) ? saved : [])].filter(goalById).slice(0, 3);
  for (const g of GOALS) if (a.length < 3 && !a.includes(g.id)) a.push(g.id);
  return a;
}
/** Pays finished goals and moves each one on to the next in the list. Returns what was finished. */
export function settle(w, game) {
  const done = w.goals.map(goalById).filter((g) => g.ok(game));
  for (const g of done) {
    w.coins += g.coins; let i = GOALS.indexOf(g); do i = (i + 1) % GOALS.length; while (w.goals.includes(GOALS[i].id) || done.includes(GOALS[i]));
    w.goals[w.goals.indexOf(g.id)] = GOALS[i].id;
  }
  return done;
}
/** One team's totals for a finished game. */
export function totals(players, team, score, extra) {
  const t = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0 }; for (const p of players) if (p.team === team) for (const k in t) t[k] += p.stats[k];
  return { ...t, margin: score[team] - score[1 - team], won: score[team] > score[1 - team], ...extra };
}
