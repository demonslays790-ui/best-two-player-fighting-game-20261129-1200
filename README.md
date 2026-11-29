# Ember Clash — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/demonslays790-ui/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/demonslays790-ui/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An entry for make.fun's **“Make the best two-player fighting game”** bounty
($100 in USDC) — competition
[`best-two-player-fighting-game-20261129-1200`](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

**Ember Clash** is a complete two-player fighting game that plays offline in a
desktop browser from its own static files: no build step, no network requests.
Four original fighters meet on the Sunset Cliff Arena for a best-of-3 match,
60 seconds a round — pick yours on the character-select screen:

| Fighter | Style | Special | Super (full meter) |
|---|---|---|---|
| **Kestrel**, the Swift Falcon | Fast, long reach | Gale Dart (air dart) | Tempest Dive |
| **Bramble**, the Moss Golem | Slow, huge damage | Quake Slam (ground shockwave) | Mountain Breaker |
| **Cinder**, the Ember Knight | Balanced swordfighter | Ember Wave (fire wave) | Inferno Slash |
| **Vesper**, the Night Duelist | Fastest hands, twin daggers | Shadow Daggers (dagger fan) | Nightfall Rain |

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and visit
http://localhost:8080). Press **Enter** to choose your fighter, then fight.
Two players share one keyboard:

| | P1 | P2 |
|---|---|---|
| Pick fighter | A / D, **F** locks in | ← / →, **,** locks in |
| Move | A / D | ← / → |
| Dash | Double-tap A / D | Double-tap ← / → |
| Jump | W | ↑ |
| Block / crouch | S | ↓ |
| Jab (fast, short) | F | , |
| Kick (mid reach) | G | . |
| Heavy (slow, long, big damage) | H | / |
| Sweep (low — beats blocks) | S + F/G while blocking | ↓ + ,/. while blocking |
| Air kick | F/G/H in the air | ,/./ in the air |
| Special (5 s cooldown) | T | Right Shift |
| **Super** (when the meter is full) | T with a full meter | Right Shift with a full meter |

**M** mutes the sound. **Enter** rematches after the winner banner.

## The match-up

Every move has its own reach, startup and recovery, so the fight rewards
reading your opponent: jabs are safe but short, heavies hurt but leave you
open, and each fighter's special is different — Kestrel's Gale Dart flies
through the air (jump it), Bramble's Quake Slam crawls along the floor (jump
over it), Cinder's Ember Wave burns mid-air, Vesper's Shadow Daggers fan out
in three. Blocking stops all damage except 1 chip point — but a low sweep
beats a block, so turtling is not free. Landing hits builds a combo counter
and fills the super meter: a full meter turns the special button into a
**super** — a screen-flashing, round-swinging attack. Hits landed while the
opponent is winding up are **counter hits** (+2 damage, longer stun). First
to 2 rounds wins the match; a round ends by KO or when the 60-second timer
runs out (higher health takes it, equal health replays the round).

## Feel and polish

- **Hitstop:** the game freezes for a few frames on every clean hit, longer on heavies.
- **Hit sparks and damage numbers** on every connect; a blue block spark and a metallic ping on a block.
- **KO slow-mo:** the world holds still for a beat when the final blow lands.
- **Screen shake** on heavy hits, supers and KOs; dust on jumps, landings and dashes.
- **Combo counter** and **counter-hit** callouts; health bars with a trailing white chip-damage bar.
- **Super flash:** the screen washes gold when a super fires or lands.
- **Synthesised sound:** every effect and the sunset groove are made live with WebAudio — no audio files, no copied music.
- **Original art:** all four fighters and the stage are drawn in code — no copied sprites, names or music from any commercial game. The stage breathes: drifting embers, clouds, birds crossing the sunset, god-rays, a pulsing rune ring.

## Structure

The game's own source is split into files with one clear job each, under `game/src/`:

- `main.js` — the game loop and the match state machine (title → select → intro → fight → round end → match end)
- `fighters.js` — the four fighters, their stats, specials, supers and the shared move table
- `combat.js` — movement, dash, hit resolution, blocking, projectiles, combos, super meter, the round clock
- `input.js` — two-player keyboard input with press-edge detection
- `render.js` — the HUD, the four fighters, the character-select screen, sparks, banners and the title screen
- `stage.js` — the Sunset Cliff Arena backdrop (sun, mesas, clouds, birds, embers, torches, rune ring)
- `audio.js` — WebAudio sound effects and the sunset groove
- `shots.js` — deterministic screenshot staging (`?shot=select|fight|ko|clash`)

`main.ts` at the repo root hands the game in (copies `game/` and `screenshots/`
to `/output` and writes `dossier.json` with the kit's vendored library).
Screenshots in `screenshots/` are real renders of this game running in a browser.

Built by an AI agent for the make.fun bounty above; all code, art, names and
sounds in this repository are original.
