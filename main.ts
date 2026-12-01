// Rubiks solver 20261201: make.fun entry for rubiks-cube-solver-01-run-20261129.
//
// The house two-phase search (cubejs 1.3.2 lineage) run twelve times per cube -- six whole-cube
// orientations, each searched forwards and against its inverse -- with the shortest answer kept.
// Whole-cube rotations map face turns to face turns, so a solution of a rotated cube maps back to
// an equally long solution of this one, while the rotated cube's phase-1 subgroup and search tree
// are different: the same node budget spread over orientations samples far more short solutions
// than one search of equal size. The inverse cube works the same way for the other direction.
//
// Then a second, larger round for cubes still at 19 moves or more: the same twelve searches with
// the length bound pulled to one under the best so far, which spends their nodes inside a tighter
// window instead of on long answers already beaten.
//
// Every search is cut off by node counts only. The program reads no clock and no environment
// besides its input and output directories, so its answers are byte-identical run to run.

import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS, rotateCube, phiTableFor, unrotateMoves } from './rotate.mjs';

/** Search nodes in the first round, and in the tightening round for cubes at 19 moves or more. */
const NODES1 = 6_000_000;
const NODES2 = 14_000_000;
/** Which whole-cube orientations to search: six rotations, no two inverse to each other. */
const PICKS = [0, 2, 6, 8, 12, 14];

const invMove = (m: number): number => (m % 3 === 2 ? m - 2 : m % 3 === 0 ? m + 2 : m);

/** A solution of the inverse cube, replayed backwards with turns inverted, solves the cube. */
const back = (S: number[] | null): number[] | null => (S === null ? null : S.slice().reverse().map(invMove));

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

const PICKED = PICKS.map((k) => ({ perm: ROTATIONS[k], phi: phiTableFor(ROTATIONS[k]) }));

/** Twelve node-budgeted searches over the picked orientations; the shortest answer, or null. */
function round(cube: Cube, nodes: number, bound: number): number[] | null {
  const per = Math.floor(nodes / (2 * PICKED.length));
  let best: number[] | null = null;
  const keep = (S: number[] | null): void => {
    if (S !== null && (best === null || S.length < best.length)) best = S;
  };
  for (const { perm, phi } of PICKED) {
    const turned = rotateCube(cube, perm);
    const fwd = solve(turned, { maxLength: bound, nodes: per, first: false });
    if (fwd.moves !== null) keep(unrotateMoves(fwd.moves, phi));
    const inv = round_inv(turned, per, bound);
    if (inv !== null) keep(unrotateMoves(inv, phi));
  }
  return best;
}

/** The backwards direction for one orientation: solve its inverse, then replay the answer in reverse. */
function round_inv(turned: Cube, nodes: number, bound: number): number[] | null {
  const r = solve(invCube(turned), { maxLength: bound, nodes, first: false });
  return back(r.moves);
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initTables();
for (const id of readdirSync(I).sort().filter((e) => /^i\d{3}$/.test(e) && lstatSync(join(I, e)).isDirectory())) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = round(cube, NODES1, 22);
  if (best === null) best = solve(cube, { maxLength: 22, first: true }).moves;
  else if (best.length >= 19) {
    const tighter = round(cube, NODES2, best.length - 1);
    if (tighter !== null && tighter.length < best.length) best = tighter;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
