# physics-sandbox-game-01

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/arvm12gt/physics-sandbox-game-01/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/arvm12gt/physics-sandbox-game-01/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Demolition Contract** — a physics sandbox where every beam tells you when it is about to break.

Most sandbox games hand you blocks and wish you luck. This one hands you a contract: a tower, a marked pit, a budget, and a clock. Drop the tower into the pit — and nowhere else.

## How it plays

- **Stress you can read.** Every beam is coloured by the load it carries: cool at rest, amber under strain, glowing red at the edge of breaking. The hottest beam in the yard gets its own meter.
- **Four materials, four deaths.** Timber splinters, glass shatters into bright shards, steel bends and stays bent before it finally snaps, concrete crumbles into grey chunks.
- **Three contracts.** The Rustwater Water Tower (timber, Harbor Yard 7), the Glasshouse Annex (glass + steel), and the Old Mill Clock Tower (concrete + timber, tight budget). Each has its own pit, budget, clock, and foreman on the radio.
- **Tools with prices.** Wrecking ball (drag to aim, release to swing), explosive charges (plant, then SPACE to blow), grab-and-pull (free, but slow), bulldoze. Every swing and charge spends budget, so every click is a decision.
- **Paid for the pit, fined for the rest.** Rubble that settles inside the yellow drop zone scores; rubble anywhere else is collateral at −$15 a tonne. Protected buildings must stay standing.
- **Free sandbox.** No contract, no clock: build tall mixed-material stacks and knock them down, with gravity and wind to play with.
- **A crew that talks back.** Foreman Rosa (and Marco on the mill job) calls the job over the radio as it unfolds.

## Controls

| Key | Action |
| --- | --- |
| Mouse drag | Aim the wrecking ball / pull with the grab tool |
| 1 / 2 / 3 / 4 | Ball / Charge / Grab / Bulldoze |
| SPACE | Detonate planted charges |
| S | Free sandbox (back to menu from sandbox) |
| N | Next contract |
| R | Restart · P pause · M mute |

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network requests, no libraries. Its physics is a from-scratch Verlet solver (`game/src/physics.js`): particles, strain-limited beams, plastic yield for steel, fracture into shards and dust. All sound is synthesized with WebAudio (`game/src/audio.js`).

## Screenshots

`1-cover.png` is the Glasshouse Annex halfway down — glass raining, steel bent red, the ball mid-swing. `2-build.png` is the free yard, `3-collapse.png` the timber tower coming down, `4-result.png` a finished contract tally. Take your own with `?shot=cover|build|collapse|result`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=lucky-stork-79&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
