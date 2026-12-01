[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/blue-tama/pulau-terakhir/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/blue-tama/pulau-terakhir/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![entries](https://make.fun/badge/best-survival-game-20261130-2200/blue-tama/pulau-terakhir/entries.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Pulau Terakhir — a survival game

A make.fun bounty entry for [best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200).

You are a castaway on a tropical island. Gather wood, stone, fruit and fish
by day, craft a campfire, a shelter, a torch and a spear, and survive the
nights when wild boars prowl and storms roll in. Last three days, build a
signal fire on the hilltop, and the rescue boat comes for you.

## How to play

- **WASD / arrow keys** — move
- **E (hold)** — gather a tree, rock or fruit bush nearby; fish at a 🎣 spot
- **1–5 or click the buttons** — craft: campfire, shelter, torch, spear, signal fire
- **Q** — cook fish/meat at a lit campfire
- **F** — eat fruit, **G** — eat fish/meat
- **Space** — swing the spear (scares or kills boars)
- **P** — pause, **M** — mute, **R** — restart after the end

## The loop

Daylight is for gathering and building; hunger drains all the time, so eat.
At night boars come out of the jungle — a lit campfire keeps them away, a
spear drives them off (and leaves meat). From day 2, storms can strike: rain
drains your health unless you shelter in a hut or huddle by the fire. On day
3 the hilltop signal fire can be built; light it and hold out until the boat
arrives.

## Tech

Plain Canvas 2D, no libraries, no network, no build step. All art is drawn
in code and all sound is synthesized with WebAudio. `main.ts` (Node 22,
stdlib only) copies `game/` + `screenshots/` to `/output` and writes the
dossier with the vendored `vendor/makefun-game.ts`.

Run locally:

```sh
node serve.ts        # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html`, `game/style.css` — page shell
- `game/js/main.js` — game loop, day/night, storms, rescue
- `game/js/config.js` — tuning numbers
- `game/js/world.js` — island generation (seeded)
- `game/js/player.js` — movement, gathering, eating, cooking
- `game/js/creatures.js` — boars and fish
- `game/js/crafting.js` — recipes and building
- `game/js/render.js` — all drawing: world, lighting, HUD, screens
- `game/js/audio.js` — synthesized sounds
- `game/js/input.js` — keyboard + mouse
- `main.ts` — the hand-in program

## Screenshots

Four real renders of the game running in a browser (no edits, no composites):

1. Day: gathering wood from a palm — HUD, inventory and the island in daylight.
2. Night: campfire light against the dark, boars closing in, torch in hand.
3. Build: campfire and shelter standing, second day under way.
4. Rescue: the signal fire burning on the hilltop, smoke rising, boat on its way.

## License

MIT — see [LICENSE](LICENSE).
