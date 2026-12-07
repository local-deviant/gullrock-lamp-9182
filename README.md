# gullrock-lamp-9182

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/local-deviant/gullrock-lamp-9182/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/local-deviant/gullrock-lamp-9182/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Keeper's Last Light** — a point and click game. Wren, apprentice keeper of Gullrock Lighthouse, must light the great lamp again before dawn, while the worst storm of the year rages and a ship draws near. One painted lamp room, a story-driven puzzle chain (oil, wick, key, shutter, flint), a gull who remembers how you treat him, and a win screen scored in clicks and seconds. All art and sound are procedural: canvas painting and WebAudio synthesis, no outside assets.


## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — click a hotspot and Wren walks there and acts. Click an inventory item to select it, then click a hotspot to use it. Right-click or Esc cancels the selection. M mutes, H shows help, R restarts after you win.

## Layout

- `game/index.html` — the page; `game/src/` — one job per file: `config` (constants), `random` (seeded RNG), `world` (all rules, no DOM), `dialogue` (typewriter), `inventory` (items), `input` (mouse + keys), `audio` (WebAudio synth), `render` (procedural painting), `shots` (the four staged scenes), `main` (boot + loop).
- `tests/logic.mjs` — Node tests of the full puzzle chain, every logical rejection, and determinism.
- `tests/browser.mjs` — Playwright tests: real clicks through to the WIN screen, plus the four screenshots in `screenshots/`.
- `main.ts` — the make.fun program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=local-deviant&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
