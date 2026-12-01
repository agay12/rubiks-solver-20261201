// Rubiks solver 20261201: make.fun entry for rubiks-cube-solver-01-run-20261129.
//
// The house two-phase search (cubejs 1.3.2 lineage) run twice per cube in opposite directions and
// kept to the shorter answer: a solution of the inverse cube replayed backwards solves the cube,
// and the two searches' trees differ, so their budgets sample more of the short-solution space
// than one search with the same nodes. Every search is cut off by node counts only -- the program
// reads no clock and no environment beyond its input and output directories, so its answers are
// byte-identical run to run.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

/** Search nodes per direction per cube; the whole run's work is fixed by this, never by the wall. */
const NODES = 10_000_000;

const invMove = (m: number): number => (m % 3 === 2 ? m - 2 : m % 3 === 0 ? m + 2 : m);

/** The inverse cube state: cubie-level permutation and orientation inversion. */
function invCube(c: Cube): Cube {
  const r = new Cube();
  for (let i = 0; i < 8; i++) {
    r.cp[c.cp[i]] = i;
    r.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    r.ep[c.ep[i]] = i;
    r.eo[c.ep[i]] = c.eo[i];
  }
  return r;
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const forward = solve(cube, { maxLength: 22, nodes: NODES, first: false });
  const backward = solve(invCube(cube), { maxLength: 22, nodes: NODES, first: false });
  let best = forward.moves;
  // A solution of the inverse cube replayed in reverse with turns inverted solves the cube.
  const backMoves = backward.moves === null ? null : backward.moves.slice().reverse().map(invMove);
  if (backMoves && (best === null || backMoves.length < best.length)) best = backMoves;
  if (best === null) best = solve(cube, { maxLength: 22, first: true }).moves;
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
