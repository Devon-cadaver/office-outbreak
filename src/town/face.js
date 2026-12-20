/* Which side of its lot a building fronts. One rule, used by the ground painter (paths, driveways), the town builder (doors,
   shopfronts, signs) and the big buildings, so they always agree. North is y - 1 (-z in the world), south y + 1 (+z), east x + 1, west x - 1.
   A building looks at the best open neighbour: a main road first, then a street, then paved ground, then a highway, then grass,
   then a field or a railway. Ties go to south, east, north, west in that order. Returns 'S' | 'E' | 'N' | 'W', or null when the lot
   has no open side at all. */
import { K } from './plans.js';

export const SIDES = { S: [0, 1, 0], E: [1, 0, Math.PI / 2], N: [0, -1, Math.PI], W: [-1, 0, -Math.PI / 2] }; /* [dx, dy, rotation.y that turns a +z front to that side] */
const ORDER = ['S', 'E', 'N', 'W'];

export function sideScore(plan, x, y) {
  if (x < 0 || y < 0 || x >= plan.cols || y >= plan.rows) return -1;
  const i = y * plan.cols + x, k = plan.kind[i];
  if (k === K.ROAD) return plan.bridge[i] ? 1.5 : plan.rank[i] === 2 ? 5 : plan.rank[i] === 1 ? 4 : 2;
  if (k === K.PAVED) return 3;
  if (k === K.GRASS) return 1;
  if (k === K.FIELD || k === K.RAIL) return 0.5;
  return -1;
}

export function faceOf(plan, x, y) {
  let best = null, bs = -1;
  for (const s of ORDER) { const v = sideScore(plan, x + SIDES[s][0], y + SIDES[s][1]); if (v > bs) { bs = v; best = s; } }
  return bs < 0 ? null : best;
}

/* every open side of a lot, best first (a corner shop gets a window on its second street) */
export function facesOf(plan, x, y) {
  return ORDER.map((s) => [s, sideScore(plan, x + SIDES[s][0], y + SIDES[s][1])]).filter((a) => a[1] >= 0).sort((a, b) => b[1] - a[1]).map((a) => a[0]);
}
