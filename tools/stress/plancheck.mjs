/* tools/stress/plancheck.mjs: dev-only check of the six town plans (src/town/plans.js). No browser.
   node tools/stress/plancheck.mjs                 every level: 20 seeds at its own size + every odd size 21..61 with 2 seeds
   node tools/stress/plancheck.mjs show 3 [size] [seed] [flip]   print one plan (drawn orientation unless a flip is given)
   Exit code 1 if any plan breaks a rule. */
import { makePlan, planText, checkPlan, K, PLAN_SIZES } from '../../src/town/plans.js';

const NAMES = ['Small Town', 'Suburbs', 'Downtown', 'Metro', 'Megacity', 'The Sprawl'];
const KN = ['edge', 'field', 'grass', 'paved', 'road', 'rail', 'water', 'woods', 'house', 'shop', 'mid', 'tower', 'ind', 'trailer', 'feat'];
const args = process.argv.slice(2);

if (args[0] === 'show') {
  const lv = +(args[1] || 0), size = args[2] ? +args[2] : PLAN_SIZES[lv], seed = args[3] ? +args[3] : 1, flip = args[4] ? +args[4] : 0;
  const p = makePlan(lv, size, seed, { flip });
  console.log('level ' + lv + ' ' + NAMES[lv] + ': ' + p.name + ', ' + p.cols + ' x ' + p.rows + ', seed ' + seed + ', flip ' + p.flip);
  console.log(planText(p));
  const b = checkPlan(p);
  console.log(b.length ? 'RULE BREAKS:\n  ' + b.join('\n  ') : 'no rule breaks');
  process.exit(b.length ? 1 : 0);
}

let bad = 0;
const t0 = Date.now();
for (let lv = 0; lv < 6; lv++) {
  const jobs = [];
  for (let s = 1; s <= 20; s++) jobs.push([PLAN_SIZES[lv], s, true]);
  for (let n = 21; n <= 61; n += 2) for (const s of [101, 202]) jobs.push([n, s, false]);
  let pass = 0, fail = 0, own = 0; const failSizes = new Set(), first = [], share = new Array(15).fill(0); let feats = 0, pois = 0, bridges = 0, exits = 0, parking = 0;
  let bMin = 1, rMin = 1, bMinAll = 1;
  for (const [n, s, isOwn] of jobs) {
    const p = makePlan(lv, n, s), br = checkPlan(p), c = p.cols * p.rows;
    if (br.length) { fail++; failSizes.add(n); if (first.length < 6) first.push('size ' + n + ' seed ' + s + ' flip ' + p.flip + ': ' + br.slice(0, 3).join(' | ')); } else pass++;
    let built = 0, roads = 0; const cnt = new Array(15).fill(0);
    for (let i = 0; i < c; i++) { cnt[p.kind[i]]++; if (p.kind[i] >= K.HOUSE) built++; if (p.kind[i] === K.ROAD) roads++; }
    bMinAll = Math.min(bMinAll, built / c);
    if (isOwn) {
      own++; cnt.forEach((v, k) => { share[k] += v / c; });
      feats += p.feats.length; pois += p.pois.length; exits += p.exits.length; parking += p.parking.length;
      for (let i = 0; i < c; i++) if (p.bridge[i]) bridges++;
      bMin = Math.min(bMin, built / c); rMin = Math.min(rMin, roads / c);
    }
  }
  if (lv === 0) console.log('per level: pass/fail over ' + (20 + 42) + ' plans; shares, counts = averages over the 20 plans at the level\'s own size');
  const pct = (v) => (100 * v / own).toFixed(1);
  console.log('\nL' + lv + ' ' + NAMES[lv] + ' (' + PLAN_SIZES[lv] + '): pass ' + pass + ', fail ' + fail);
  console.log('  ' + share.map((v, k) => KN[k] + ' ' + pct(v) + '%').join('  '));
  console.log('  feats ' + (feats / own).toFixed(1) + '  pois ' + (pois / own).toFixed(1) + '  bridge cells ' + (bridges / own).toFixed(1) + '  exits ' + (exits / own).toFixed(1) + '  parking ' + (parking / own).toFixed(1)
    + '  | buildings min ' + (100 * bMin).toFixed(1) + '% (all sizes ' + (100 * bMinAll).toFixed(1) + '%)  roads min ' + (100 * rMin).toFixed(1) + '%');
  if (failSizes.size) console.log('  sizes with breaks: ' + [...failSizes].join(' '));
  for (const f of first) console.log('  BREAK ' + f);
  bad += fail;
}
/* rule 10: the same (level, size, seed) gives the same plan */
const sig = (p) => JSON.stringify(p, (k, v) => (v instanceof Uint8Array ? Array.from(v).join('') : v));
for (let lv = 0; lv < 6; lv++) if (sig(makePlan(lv, PLAN_SIZES[lv], 7)) !== sig(makePlan(lv, PLAN_SIZES[lv], 7))) { console.log('L' + lv + ': NOT deterministic'); bad++; }
console.log('\n' + (bad ? bad + ' plans with rule breaks' : 'all plans keep every rule') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(bad ? 1 : 0);
