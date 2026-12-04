# Starlight Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/YiFanAWA/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/YiFanAWA/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A space exploration game for make.fun's best-space-exploration-game bounty.

Pilot the survey ship across the Kepler Reach. Hold inside a planet's ring to scan it — chart all six planets to complete the mission. Dodge the asteroids, gather data crystals, and watch your fuel: dock at Home Station to refuel before you run dry.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## Controls

- Arrows / WASD, or hold the mouse button: thrust toward the pointer
- P: pause
- Space / Enter / click: launch, or fly again after the mission ends

## Screenshots

`shots.json` lists the four staged scenes (`?shot=start|play|survey|end`, all with `&seed=7`): the title screen, mid-flight, a planet scan in progress, and the completed survey.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` there.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
