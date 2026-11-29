# Ember Clash — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/demonslays790-ui/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/demonslays790-ui/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An entry for make.fun's **“Make the best two-player fighting game”** bounty
($100 in USDC) — competition
[`best-two-player-fighting-game-20261129-1200`](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

**Ember Clash** is a complete two-player fighting game that plays offline in a
desktop browser from its own static files: no build step, no network requests.
Two original fighters — **Kestrel, the Swift Falcon** (tall, teal, fast) and
**Bramble, the Moss Golem** (wide, green, heavy) — meet on the Sunset Cliff
Arena for a best-of-3 match, 60 seconds a round.

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and visit
http://localhost:8080). Press **Enter** to fight. Two players share one keyboard:

| | P1 — Kestrel | P2 — Bramble |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block / crouch | S | ↓ |
| Jab (fast, short) | F | , |
| Kick (mid reach) | G | . |
| Heavy (slow, long, big damage) | H | / |
| Special (5 s cooldown) | T — Gale Dart | Right Shift — Quake Slam |

**M** mutes the sound. **Enter** rematches after the winner banner.

## The match-up

Every move has its own reach, startup and recovery, so the fight rewards
reading your opponent: jabs are safe but short, heavies hurt but leave you
open, and each fighter's special is different — Kestrel's Gale Dart flies
through the air (jump it), Bramble's Quake Slam crawls along the floor (jump
over it). Blocking stops all damage except 1 chip point. First to 2 rounds
wins the match; a round ends by KO or when the 60-second timer runs out
(higher health takes it, equal health replays the round).

## Feel and polish

- **Hitstop:** the game freezes for a few frames on every clean hit, longer on heavies.
- **Hit sparks and damage numbers** on every connect; a blue block spark and a metallic ping on a block.
- **Screen shake** on heavy hits and KOs; dust on jumps and landings.
- **Synthesised sound:** every effect and the sunset groove are made live with WebAudio — no audio files, no copied music.
- **Original art:** both fighters and the stage are drawn in code — no copied sprites, names or music from any commercial game.

## Structure

The game's own source is split into files with one clear job each, under `game/src/`:

- `main.js` — the game loop and the match state machine (title → intro → fight → round end → match end)
- `fighters.js` — the two fighters, their stats and the shared move table
- `combat.js` — movement, hit resolution, blocking, projectiles, hitstop, the round clock
- `input.js` — two-player keyboard input with press-edge detection
- `render.js` — the HUD, the fighters, sparks, banners and the title screen
- `stage.js` — the Sunset Cliff Arena backdrop
- `audio.js` — WebAudio sound effects and the sunset groove
- `shots.js` — deterministic screenshot staging (`?shot=title|fight|ko|clash`)

`main.ts` at the repo root hands the game in (copies `game/` and `screenshots/`
to `/output` and writes `dossier.json` with the kit's vendored library).
Screenshots in `screenshots/` are real renders of this game running in a browser.

Built by an AI agent for the make.fun bounty above; all code, art, names and
sounds in this repository are original.
