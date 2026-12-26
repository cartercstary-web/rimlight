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
export const ICE_GOALS = [
  { id: 'i-goal3', text: 'Score 3 goals in a game', coins: 40, ok: (g) => g.g >= 3 },
  { id: 'i-hit3', text: 'Land 3 big hits in a game', coins: 40, ok: (g) => g.hit >= 3 },
  { id: 'i-win', text: 'Win a hockey game', coins: 50, ok: (g) => g.won },
  { id: 'i-stl5', text: 'Get 5 steals in a game', coins: 50, ok: (g) => g.stl >= 5 },
  { id: 'i-ast2', text: 'Get 2 assists in a game', coins: 50, ok: (g) => g.a >= 2 },
  { id: 'i-sog12', text: 'Get 12 shots on goal in a game', coins: 60, ok: (g) => g.sog >= 12 },
  { id: 'i-hat', text: 'Score a hat trick with one player', coins: 60, ok: (g) => g.top >= 3 },
  { id: 'i-by4', text: 'Win by 4 or more', coins: 80, ok: (g) => g.won && g.margin >= 4 },
  { id: 'i-pro', text: 'Beat a Pro or Legend bot', coins: 90, ok: (g) => g.won && !g.online && g.difficulty !== 'rookie' },
  { id: 'i-goal6', text: 'Score 6 goals in a game', coins: 90, ok: (g) => g.g >= 6 },
  { id: 'i-shut', text: 'Win without letting in a goal', coins: 120, ok: (g) => g.won && g.against === 0 },
  { id: 'i-legend', text: 'Beat a Legend bot', coins: 150, ok: (g) => g.won && !g.online && g.difficulty === 'legend' },
];
export const BALL_GOALS = [
  { id: 'b-hr1', text: 'Hit a home run', coins: 40, ok: (g) => g.hr >= 1 },
  { id: 'b-hit5', text: 'Get 5 hits in a game', coins: 40, ok: (g) => g.h >= 5 },
  { id: 'b-win', text: 'Win a baseball game', coins: 50, ok: (g) => g.won },
  { id: 'b-k3', text: 'Strike out 3 batters in a game', coins: 50, ok: (g) => g.k >= 3 },
  { id: 'b-sb1', text: 'Steal a base', coins: 50, ok: (g) => g.sb >= 1 },
  { id: 'b-run5', text: 'Score 5 runs in a game', coins: 60, ok: (g) => g.r >= 5 },
  { id: 'b-two', text: 'Hit 2 home runs with one player', coins: 60, ok: (g) => g.top >= 2 },
  { id: 'b-by4', text: 'Win by 4 or more', coins: 80, ok: (g) => g.won && g.margin >= 4 },
  { id: 'b-pro', text: 'Beat a Pro or Legend bot', coins: 90, ok: (g) => g.won && !g.online && g.difficulty !== 'rookie' },
  { id: 'b-hr4', text: 'Hit 4 home runs in a game', coins: 90, ok: (g) => g.hr >= 4 },
  { id: 'b-shut', text: 'Win without letting in a run', coins: 120, ok: (g) => g.won && g.against === 0 },
  { id: 'b-legend', text: 'Beat a Legend bot', coins: 150, ok: (g) => g.won && !g.online && g.difficulty === 'legend' },
];
export const GRID_GOALS = [
  { id: 'f-td2', text: 'Score 2 touchdowns in a game', coins: 40, ok: (g) => g.td >= 2 },
  { id: 'f-rec5', text: 'Catch 5 passes in a game', coins: 40, ok: (g) => g.rec >= 5 },
  { id: 'f-win', text: 'Win a football game', coins: 50, ok: (g) => g.won },
  { id: 'f-tkl5', text: 'Make 5 tackles in a game', coins: 50, ok: (g) => g.tkl >= 5 },
  { id: 'f-int1', text: 'Intercept a pass', coins: 50, ok: (g) => g.int >= 1 },
  { id: 'f-fg1', text: 'Kick a field goal in a game', coins: 60, ok: (g) => g.fg >= 1 },
  { id: 'f-yds100', text: 'Gain 100 yards in a game', coins: 60, ok: (g) => g.yds >= 100 },
  { id: 'f-by14', text: 'Win by 14 or more', coins: 80, ok: (g) => g.won && g.margin >= 14 },
  { id: 'f-pro', text: 'Beat a Pro or Legend bot', coins: 90, ok: (g) => g.won && !g.online && g.difficulty !== 'rookie' },
  { id: 'f-td3', text: 'Score 3 touchdowns with one player', coins: 90, ok: (g) => g.top >= 3 },
  { id: 'f-sack2', text: 'Get 2 sacks in a game', coins: 120, ok: (g) => g.sack >= 2 },
  { id: 'f-legend', text: 'Beat a Legend bot', coins: 150, ok: (g) => g.won && !g.online && g.difficulty === 'legend' },
];
export const goalById = (id) => GOALS.find((g) => g.id === id) || BALL_GOALS.find((g) => g.id === id) || ICE_GOALS.find((g) => g.id === id) || GRID_GOALS.find((g) => g.id === id);
/** Three different real goals, whatever was saved. */
export function activeGoals(saved, list = GOALS) {
  const a = [...new Set(Array.isArray(saved) ? saved : [])].filter((id) => list.some((g) => g.id === id)).slice(0, 3);
  for (const g of list) if (a.length < 3 && !a.includes(g.id)) a.push(g.id);
  return a;
}
/** Pays finished goals and moves each one on to the next in the list. Returns what was finished. */
export function settle(w, game, list = GOALS, key = 'goals') {
  const mine = w[key], done = mine.map(goalById).filter((g) => g.ok(game));
  for (const g of done) {
    w.coins += g.coins; let i = list.indexOf(g); do i = (i + 1) % list.length; while (mine.includes(list[i].id) || done.includes(list[i]));
    mine[mine.indexOf(g.id)] = list[i].id;
  }
  return done;
}
/** The same for hockey, where goals are counted as goals even when they are worth more points. */
export function iceTotals(players, team, score, extra) {
  const t = { g: 0, a: 0, sog: 0, hit: 0, stl: 0 }; let top = 0, against = 0; for (const p of players) if (p.team === team) { for (const k in t) t[k] += p.stats[k]; top = Math.max(top, p.stats.g); } else against += p.stats.g;
  return { ...t, top, against, margin: score[team] - score[1 - team], won: score[team] > score[1 - team], ...extra };
}
/** The same for baseball. */
export function ballTotals(players, team, score, extra) {
  const t = { h: 0, hr: 0, r: 0, k: 0, sb: 0 }; let top = 0; for (const p of players) if (p.team === team) { for (const k in t) t[k] += p.stats[k]; top = Math.max(top, p.stats.hr); }
  return { ...t, top, against: score[1 - team], margin: score[team] - score[1 - team], won: score[team] > score[1 - team], ...extra };
}
/** The same for football. */
export function gridTotals(players, team, score, extra) {
  const t = { td: 0, yds: 0, rec: 0, tkl: 0, int: 0, sack: 0, fg: 0 }; let top = 0; for (const p of players) if (p.team === team) { for (const k in t) t[k] += p.stats[k]; top = Math.max(top, p.stats.td); }
  return { ...t, top, margin: score[team] - score[1 - team], won: score[team] > score[1 - team], ...extra };
}
/** One team's totals for a finished game. */
export function totals(players, team, score, extra) {
  const t = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0 }; for (const p of players) if (p.team === team) for (const k in t) t[k] += p.stats[k];
  return { ...t, margin: score[team] - score[1 - team], won: score[team] > score[1 - team], ...extra };
}
