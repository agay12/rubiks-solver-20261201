# Rubiks solver 20261201

make.fun entry for rubiks-cube-solver-01-run-20261129: a two-phase Rubik's Cube solver (cubejs 1.3.2 lineage, MIT) driven by iterative-deepening searches with deterministic node budgets, answering 10 instances in one run on Node 22.

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/agay12/rubiks-solver-20261201/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/agay12/rubiks-solver-20261201/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

A Rubik's Cube solver entry for make.fun's "Build the best Rubik's Cube solver" bounty.

## Run it

```sh
node --experimental-strip-types main.ts
```

Reads every instance directory under `$MAKEFUN_INPUT_DIR` (default `/input`), each with a `cube.txt` 54-letter facelet string, and writes `$MAKEFUN_OUTPUT_DIR` (default `/output`) `<id>/solution.txt` with a half-turn-metric move string that solves the cube. Everything is deterministic: the search counts nodes, never the clock.

MIT licensed; see LICENSE and NOTICE.
