[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/iAm-182/tumbleworks-physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/iAm-182/tumbleworks-physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

# TUMBLEWORKS — Crashyard Physics Sandbox

A 2D physics sandbox game that runs offline in a desktop browser. Build
structures from planks, steel beams, balls, crates, wheels, ropes and springs
with the mouse, then knock them down with a swinging wrecking ball — or take
on the challenges: topple a star-topped tower, bridge a gap so the cart rolls
across, or free-build the tallest wobbling tower you can.

The physics is a from-scratch verlet point-mass engine: beams bend and snap
under stress, ropes only pull, springs rebound, and every break sprays debris
with a synthesized thud. All sounds are generated with WebAudio — the game
ships no audio files and makes no network requests.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` from any static server. Drag to place parts,
grab and throw anything, `Space` pauses, `C` clears your builds, `R` resets
the challenge, keys `1–0` switch tools.

## How it is built

- `game/index.html` — page, HUD and toolbar
- `game/src/main.js` — game orchestration, loop and screenshot autopilot
- `game/src/physics.js` — verlet engine: particles, constraints, collisions, breaking
- `game/src/parts.js` — part spawners and challenge prefabs (tower, cart, buggy)
- `game/src/render.js` — canvas drawing: sky, ground, materials, stars, debris
- `game/src/input.js` — mouse and keyboard tools
- `game/src/challenges.js` — goals, scoring and challenge state
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/config.js` — tuning constants and tool/challenge lists

`main.ts` hands the game in per the make.fun kit: it copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
