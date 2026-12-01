// rotate.mjs: whole-cube rotations as group automorphisms.
// A physical rotation of the cube permutes stickers and relabels centre colours, and maps every
// face turn to a face turn with the same turn amount, so a solution of the rotated cube maps back
// to an equally long solution of the original. The rotated cube's phase-1 subgroup (the moves the
// first phase reaches for) is a different one, so its search tree -- and the short solutions the
// search finds within a node budget -- differ from the original's. That diversity is what this
// module sells: the same node budget spread over several orientations finds shorter answers.

import { Cube, FACES } from './cube.mjs';

// Each facelet's sticker as (x, y, z) for its centre and (nx, ny, nz) for its face's outward
// normal, x right, y up, z front. The net's row/column conventions (cube.mjs's header) give every
// face's first facelet a corner position; row runs along one in-plane axis, column the other.
const STICKERS = [];
{
  // face: [x, y, z of the first facelet's centre], row step, column step, normal
  const faces = {
    U: [[-1, 1, -1], [0, 0, 1], [1, 0, 0], [0, 1, 0]],
    R: [[1, 1, 1], [0, -1, 0], [0, 0, -1], [1, 0, 0]],
    F: [[-1, 1, 1], [0, -1, 0], [1, 0, 0], [0, 0, 1]],
    D: [[-1, -1, 1], [0, 0, -1], [1, 0, 0], [0, -1, 0]],
    L: [[-1, 1, -1], [0, -1, 0], [0, 0, 1], [-1, 0, 0]],
    B: [[1, 1, -1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]],
  };
  for (const [face, [base, dr, dc, n]] of Object.entries(faces)) {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      STICKERS[9 * FACES.indexOf(face) + r * 3 + c] = [
        base[0] + dr[0] * r + dc[0] * c,
        base[1] + dr[1] * r + dc[1] * c,
        base[2] + dr[2] * r + dc[2] * c,
        n[0], n[1], n[2],
      ];
    }
  }
}

const key = (s) => s.join(',');
const IDX = new Map();
STICKERS.forEach((s, i) => IDX.set(key(s), i));

/** A rotation: perm[i] = the facelet position the sticker now at position i came from. */
function rotPerm(apply) {
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) perm[i] = IDX.get(key(apply(STICKERS[i])));
  return perm;
}

const rotX = ([x, y, z, a, b, c]) => [x, -z, y, a, -c, b];   // +90 about x
const rotY = ([x, y, z, a, b, c]) => [z, y, -x, c, b, -a];   // +90 about y
const rotZ = ([x, y, z, a, b, c]) => [-y, x, z, -b, a, c];   // +90 about z

/** The 24 whole-cube rotations, each as its facelet permutation. */
export const ROTATIONS = (() => {
  const gens = [rotX, rotY, rotZ];
  const seen = new Map();
  const id = (s) => s;
  seen.set(rotPerm(id).join(','), rotPerm(id));
  let frontier = [id];
  for (let depth = 0; depth < 5; depth++) {
    const next = [];
    for (const f of frontier) for (const g of gens) {
      const h = (s) => g(f(s));
      const p = rotPerm(h);
      const k = p.join(',');
      if (!seen.has(k)) { seen.set(k, p); next.push(h); }
    }
    frontier = next;
  }
  return [...seen.values()];
})();

/** The rotated cube's facelet string, relabelled so its centres are canonical, as fromFacelets needs. */
export function rotateFacelets(s, perm) {
  const raw = new Array(54);
  for (let i = 0; i < 54; i++) raw[i] = s[perm[i]];
  const relabel = {};
  for (let f = 0; f < 6; f++) relabel[raw[9 * f + 4]] = FACES[f];
  return raw.map((ch) => relabel[ch]).join('');
}

export function rotateCube(c, perm) {
  return Cube.fromFacelets(rotateFacelets(c.toFacelets(), perm));
}

/**
 * The move automorphism for one rotation: rotated(move m applied to any cube) is move phi[m]
 * applied to the rotated cube. Derived from the solved cube; phi preserves turn amounts.
 */
export function phiTableFor(perm) {
  const images = new Int8Array(18).fill(-1);
  const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
  for (let m = 0; m < 18; m++) {
    const rotated = rotateFacelets(new Cube().apply([m]).toFacelets(), perm);
    for (let m2 = 0; m2 < 18; m2++) {
      if (new Cube().apply([m2]).toFacelets() === rotated) { images[m] = m2; break; }
    }
    if (images[m] === -1) throw new Error('rotation does not map move ' + m);
  }
  void SOLVED;
  return images;
}

/** Map a solution of the rotated cube back to a solution of the original (same length). */
export function unrotateMoves(S, phi) {
  const inv = new Int8Array(18);
  for (let m = 0; m < 18; m++) inv[phi[m]] = m;
  return S.map((m) => inv[m]);
}
