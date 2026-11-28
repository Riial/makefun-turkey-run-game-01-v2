# Gobble Run — a turkey escape game

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Riial/makefun-turkey-run-game-01-v2/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Riial/makefun-turkey-run-game-01-v2/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A turkey escape game for the [make.fun turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01). You are the turkey. Run 2,400 m from the farmyard, through the barn and the kitchen, out into the moonlight — or become Thanksgiving dinner.

## How to play

- **Jump** — Space / Up / W / click (twice for a double jump)
- **Slide** — Down / S (duck under lanterns, pots and knives)
- **Dash** — Shift (a burst of speed, costs dash meter)
- **Hide** — H (duck behind a haystack, crate or pots to break the farmer's line of sight)
- **Pause** — P / Esc — **M** mute, **R** restart

## What's in the game

- **Four stages** that grow harder: Farmyard → Barn → Kitchen → Moonlight Yard (night, lantern light, fireflies).
- **A farmer who chases, searches and corners**: he sprints when his eye meter fills (SPOTTED!), wanders looking for you when you hide, and lunges when he reaches your hiding spot.
- **Power-ups**: golden feather shield (blocks one hit), glowing corn rush (2x score for 10 s), pink gobble horn (scares the farmer back).
- **Feel**: screen shake on hits, slow motion on close calls, feather and star particles, a SPOTTED! flash and alarm, pause menu, and a best score saved between runs.
- **Thanksgiving Eve (hard mode)**: unlocked after your first escape — faster, tighter, worth 1.5x score.
- **Sound**: everything is synthesized with WebAudio oscillators. No audio files, no network.

## Run it

```
node serve.ts
# open http://localhost:8080
```

Screenshot modes (deterministic, used for the entry's screenshots):

```
http://localhost:8080/?shot=title
http://localhost:8080/?shot=farmyard
http://localhost:8080/?shot=kitchen
http://localhost:8080/?shot=escaped
```

## Files

- `game/index.html`, `game/style.css` — the shell
- `game/src/config.js` — tuning and stage definitions
- `game/src/rng.js` — seeded random
- `game/src/audio.js` — WebAudio sound effects
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/turkey.js` — the turkey (physics + drawing)
- `game/src/farmer.js` — the farmer (chase/search/corner AI + drawing)
- `game/src/world.js` — obstacles, pickups, power-ups, hide spots
- `game/src/stages.js` — stage scenery and parallax backgrounds
- `game/src/particles.js` — feathers, stars, leaves, dust
- `game/src/hud.js` — score, distance, lives, meters, banners
- `game/src/screens.js` — title, pause and end screens
- `game/src/render.js` — one frame, in order
- `game/src/main.js` — game loop and state machine
- `main.ts` — hands the game in (copies game/ + screenshots/, writes dossier.json)
- `vendor/makefun-game.ts` — the kit's library, unchanged
