/* Dev only. Rivers that pinch: two water cells that touch only at a corner (neither shared side cell is water), which the water mask draws as a
   near-closed neck. Bridge cells and edge cells next to water count as water, as in src/town/water.js.   node tools/stress/riverpinch.mjs [seeds] */
import { makePlan, K, PLAN_SIZES } from '../../src/town/plans.js';
const seeds = +(process.argv[2] || 20); let all = 0;
for (let level = 0; level < 6; level++) { let bad = 0, n = 0; const ex = [];
  for (let seed = 1; seed <= seeds; seed++) for (let flip = 0; flip < 8; flip++) { n++;
    const p = makePlan(level, PLAN_SIZES[level], seed, { flip }), N = p.cols, kd = p.kind, br = p.bridge || [];
    const wet0 = (x, y) => x >= 0 && y >= 0 && x < N && y < N && (kd[y * N + x] === K.WATER || !!br[y * N + x]);
    const wet = (x, y) => wet0(x, y) || (x >= 0 && y >= 0 && x < N && y < N && kd[y * N + x] === K.EDGE && (wet0(x - 1, y) || wet0(x + 1, y) || wet0(x, y - 1) || wet0(x, y + 1)));
    let c = 0; for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) {
      if (wet(x, y) && wet(x + 1, y + 1) && !wet(x + 1, y) && !wet(x, y + 1)) { c++; ex.length < 4 && ex.push(`s${seed} f${flip} (${x},${y})`); }
      if (wet(x + 1, y) && wet(x, y + 1) && !wet(x, y) && !wet(x + 1, y + 1)) { c++; ex.length < 4 && ex.push(`s${seed} f${flip} (${x + 1},${y})`); } }
    if (c) bad++; }
  all += bad; console.log('level', level, 'size', PLAN_SIZES[level], ':', bad, 'of', n, 'plans have a corner-only pinch', ex.join('  ')); }
console.log(all ? 'PINCHES FOUND' : 'no pinches'); process.exit(all ? 1 : 0);
