# makefun-best-roguelike-deckbuilder-game-20261212-1600

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Ldz177/makefun-best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Ldz177/makefun-best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# LUMENFALL — Descent of the Last Lantern

An original roguelike deckbuilder. The lighthouse drowned a century ago, but its light
never went out — it sank. You are the last lantern-keeper, diving a flooded abyssal
lighthouse-trench across **three acts** of branching maps, drafting a deck from
**48 cards**, collecting **18 relics**, and reading every enemy's **intent** before it
acts. Kill the three bosses — the Keeper of the Floodgate, the Sunken Choir, and
**THE DROWNED CROWN** — before the dark learns your name.

## Play

```sh
node serve.ts          # then open the printed localhost address in desktop Chrome
```

Or serve the `game/` folder with any static file server. No build step, no downloads,
no network: vanilla ES modules, procedural SVG art, synthesized WebAudio sound.

## How to play

- **Each turn** draw 5 cards and refill **Glow** (energy). Click a card to play it;
  attacks then ask for a target. Keys **1–9** select cards, **E** ends the turn,
  **D** views your deck, **M** mutes.
- **Intents** above enemies show exactly what they will do next — plan your **Shell**
  (block) around them. **Scorch** burns, **Venom** seeps past Shell, **Exposed**
  takes +50% damage, **Dimmed** deals −25%, **Radiance** strengthens every attack.
- Win battles to draft 1 of 3 cards (or skip). **Elites** guard relics, rest sites
  heal or upgrade, the Drowned Market sells cards/relics/removal, and unknown rooms
  hide eight choice-driven events. Every run is seeded — the seed is shown on screen
  and reproduces the whole descent.

## What's inside

- **48 cards** (common/uncommon/rare, attacks/skills/powers, upgrades) with real
  build-around synergies: Scorch scaling (Backdraft, Ember Heart), Exposed payoffs
  (Pinpoint), Shell-as-damage (Shell Slam), Glow engines, draw/discard (Sluice Gate).
- **18 creatures**: 12 regulars with distinct intent patterns, 3 elites, 3 phased
  bosses that summon, buff and telegraph huge attacks. Multi-enemy fights up to 4.
- **18 relics** with hooks across combat, shops, rest sites and death itself.
- **15-row branching maps** per act: battles, elites, events, rest, shop, treasure,
  boss — every route reaches the crown, not every route survives it.
- **Feel**: fanned hand with hover lift, cards fly to targets, damage numbers,
  enemy lunges, screen shake, particle bursts, animated abyss canvas (god-rays,
  marine snow, drowned ruins), synthesized SFX + ambient pad, tooltips everywhere.
- **Structure** (`game/src/`): `rng.js` seeded randomness · `cards.js` card library ·
  `enemies.js` creatures/intents · `relics.js` · `events.js` · `map-gen.js` ·
  `effects.js` pure combat math · `art.js` procedural SVG · `audio.js` WebAudio synth ·
  `particles.js` abyss canvas · `shots.js` staged screenshot states · `main.js` orchestration.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/, writes dossier.json
```

<sub>Entered on [make.fun](https://make.fun/?ref=Ldz177&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
