# Mega Sports

Three-on-three basketball in the browser. Thirty teams, 32 players (24 to unlock with coins earned by playing), 30 skins, eight maps (Rooftop, Beach, Gym, Snow, Space, Volcano, Arena, Canyon), full court, four quarters, plus a season and a 3-point contest. 3-on-3 football at `/football/` has throws, tackles, plays to pick and a field goal contest. 3-on-3 hockey at `/hockey/` uses the same players, skins, teams, coins and maps, with full gear, goalies and three periods. 3-on-3 baseball at `/baseball/` does too, with innings, pitching, stealing and a home run derby. All names, teams, art and sound are original to this project.

## Controls

| Input | With the ball | On defense |
| --- | --- | --- |
| W A S D | Move | Move |
| Shift | Sprint | Sprint |
| E | Shoot: hold, release in the green. Near the rim: layup or dunk | Jump to block or rebound |
| R | Pass toward the way you are moving | Steal |
| Q | Crossover | Switch player |
| Esc or P / M / F | Pause / sound / full screen | Pause / sound / full screen |

Right-click and left-click also work for E and R.

## Play online

Under **Play against**, pick **Player** to be matched with a random person who is also looking, or **Friend** to create a game and send the link. Nobody needs an account. The two browsers connect directly over WebRTC, using PeerJS's public service to find each other. The host's browser runs the game (`src/sim.js`), and `src/sync.js` keeps the guest in step.

## Run it

```bash
npm install
npm run dev
```

`npm test` plays full games without graphics to check the rules and scoring balance. `npm run build` writes the site to `dist`.

## Code

- `src/sim.js`: rules, ball physics and AI, with no rendering
- `src/court.js`, `src/figure.js`: the Three.js maps and players
- `src/roster.js`: players and teams
- `src/replay.js`: records plays for replays and highlights
- `src/skins.js`: skins, coins and prices (coins are only earned by playing)
- `server/orders.js` and `api/commas.js`: Mega Sports Unlimited, a paid extra (6 players, 4 maps, 4 skins, everything else unlocked). Commas sends a signed message for each payment to `/api/commas`, which credits the account named at checkout. Needs `COMMAS_WEBHOOK_SECRET` and the account storage settings; the buy button stays off without them
- `index.html`, `src/site.js`, `src/site.css`: the website at `/`
- `play/index.html`, `src/main.js`: the game at `/play/`, with menus, input, camera and HUD
