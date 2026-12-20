/* Checks src/town/drive.js (the traffic's smooth lines) without a browser.   node tools/stress/drivecheck.mjs
   Builds routes over hand-made cell paths (straight, right turn, left turn, S-bend, dead-end U-turn, a 6-cell staircase marked
   diagonal, a turning circle) and checks, every 0.01 units along each:
     - the position never jumps (each step is close to the distance moved);
     - the heading never jumps (at most 3 degrees per 0.01 units) and does not change at all in a straight-through cell;
     - the car stays within 0.75 of the street's middle line (1.3 in a turning circle) and on its right-hand side;
     - the diagonal staircase is one straight line (inside cells);
     - the length is sensible.
   Then drives the real game steppers (follow, slide) at 30 fps with shoves, route changes and about-turns: no jumps, no NaN.
   Prints a table, exits 1 on any failure. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), src = fs.readFileSync(path.join(here, '..', '..', 'src', 'town', 'drive.js'), 'utf8');
const stub = "const CELL = 3; const toWorld = (cx, cy, cols, rows) => ({ x: (cx - (cols - 1) / 2) * CELL, z: (cy - (rows - 1) / 2) * CELL });";
const code = src.replace(/import\s*\{[^}]*\}\s*from\s*'\.\.\/city\.js';/, stub); if (code === src) { console.log('FAIL: could not find the city.js import in drive.js'); process.exit(1); }
const D = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const CELL = 3, COLS = 21, ROWS = 21, W = (c) => ({ x: (c[0] - 10) * CELL, z: (c[1] - 10) * CELL }), DEG = 180 / Math.PI, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const line = (a, b, ...m) => { const out = [a]; let [x, y] = a; for (const [dx, dy, n] of m) for (let i = 0; i < n; i++) { x += dx; y += dy; out.push([x, y]); } return out; };
const S = (x, y, ...m) => line([x, y], null, ...m);
const routes = [
  { name: 'straight', cells: S(10, 4, [0, 1, 6]) },
  { name: 'right turn', cells: S(4, 10, [1, 0, 3], [0, 1, 3]) }, /* east then south (+z): to the right */
  { name: 'left turn', cells: S(4, 10, [1, 0, 3], [0, -1, 3]) },
  { name: 'S-bend', cells: S(4, 10, [1, 0, 2], [0, 1, 1], [1, 0, 1], [0, -1, 1], [1, 0, 2]) },
  { name: 'dead-end U-turn', cells: S(10, 4, [0, 1, 3], [0, -1, 3]) },
  { name: 'turning circle', cells: S(10, 4, [0, 1, 3], [0, -1, 3]), bulb: [10, 7] },
  { name: 'diagonal x6', cells: S(5, 5, [1, 0, 1], [0, 1, 1], [1, 0, 1], [0, 1, 1], [1, 0, 1], [0, 1, 1], [1, 0, 1], [0, 1, 1]), diag: true },
  { name: 'tank (no lane)', cells: S(4, 10, [1, 0, 3], [0, 1, 3], [-1, 0, 2]), lane: 0 },
];
let fail = 0; const rows = [];
const segDist = (P, A, B) => { const dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz || 1e-9, k = Math.max(0, Math.min(1, ((P.x - A.x) * dx + (P.z - A.z) * dz) / L2)); const qx = A.x + dx * k, qz = A.z + dz * k; return { d: Math.hypot(P.x - qx, P.z - qz), qx, qz }; };
for (const R of routes) { const diagSet = new Set(R.diag ? R.cells.slice(1, -1).map((c) => c + '') : []);
  const op = { cols: COLS, rows: ROWS, lane: R.lane ?? D.LANE, diag: (x, y) => diagSet.has(x + ',' + y), bulb: (x, y) => !!R.bulb && x === R.bulb[0] && y === R.bulb[1] };
  const route = D.makeRoute(R.cells, op), ds = 0.01, o = {}, pr = {};
  /* the street's middle line: cell centres; on the diagonal, the line through the edge middles */
  let mid = R.cells.map(W); if (R.diag) { const pts = [W(R.cells[0])]; for (let i = 0; i < R.cells.length - 1; i++) { const a = W(R.cells[i]), b = W(R.cells[i + 1]); pts.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); } pts.push(W(R.cells[R.cells.length - 1])); mid = pts; }
  { const a = W(R.cells[0]), b = W(R.cells[1]), l = Math.hypot(b.x - a.x, b.z - a.z); mid.unshift({ x: a.x - (b.x - a.x) / l * CELL / 2, z: a.z - (b.z - a.z) / l * CELL / 2 }); } /* (the route starts at the first cell's edge) */
  /* the middle of the street as a smooth line: the same route with no lane */ const mid0 = [], r0 = D.makeRoute(R.cells, { ...op, lane: 0 }); for (let s = 0; s <= r0.len; s += 0.02) { const q = r0.at(s, {}); mid0.push({ x: q.x, z: q.z }); }
  let maxStep = 0, minStep = 9, maxTurn = 0, straightTurn = 0, maxOff = 0, wrongSide = 0, diagDev = 0, nan = 0; const inner = [];
  route.at(0, pr); for (let s = ds; s <= route.len + 1e-9; s += ds) { route.at(s, o); if (![o.x, o.z, o.yaw].every(Number.isFinite)) { nan++; continue; }
    const st = Math.hypot(o.x - pr.x, o.z - pr.z) / ds; maxStep = Math.max(maxStep, st); minStep = Math.min(minStep, st); const tu = Math.abs(wrap(o.yaw - pr.yaw)) * DEG; maxTurn = Math.max(maxTurn, tu);
    const c = route.cellAt(s), i = R.cells.indexOf(c), a = R.cells[i - 1], b = R.cells[i + 1]; const straightCell = a && b && !diagSet.has(c + '') && (b[0] - c[0] === c[0] - a[0]) && (b[1] - c[1] === c[1] - a[1]); if (straightCell && route.cellAt(s - ds) === c) straightTurn = Math.max(straightTurn, tu);
    let best = { d: 1e9 }; for (let k = 0; k < mid.length - 1; k++) { const q = segDist(o, mid[k], mid[k + 1]); if (q.d < best.d) best = q; }
    maxOff = Math.max(maxOff, best.d); let nb = null, nd = 1e9; for (const q of mid0) { const d = (q.x - o.x) ** 2 + (q.z - o.z) ** 2; if (d < nd) { nd = d; nb = q; } }
    const side = (o.x - nb.x) * -o.tz + (o.z - nb.z) * o.tx; if (op.lane > 0 && !R.bulb && side < -0.03) wrongSide++;
    if (R.diag && i >= 2 && i <= R.cells.length - 3) inner.push([o.x, o.z]);
    pr.x = o.x; pr.z = o.z; pr.yaw = o.yaw; }
  if (inner.length > 2) { const [x0, z0] = inner[0], [x1, z1] = inner[inner.length - 1], L = Math.hypot(x1 - x0, z1 - z0); for (const [x, z] of inner) diagDev = Math.max(diagDev, Math.abs((x - x0) * (z1 - z0) - (z - z0) * (x1 - x0)) / L); }
  let midLen = 0; for (let k = 0; k < mid.length - 1; k++) midLen += Math.hypot(mid[k + 1].x - mid[k].x, mid[k + 1].z - mid[k].z); midLen += CELL / 2;
  const offLim = R.bulb ? 1.3 : 0.75, bad = [];
  if (nan) bad.push('NaN'); if (maxStep > 1.4 || minStep < 0.6) bad.push('jump'); if (maxTurn > 3) bad.push('heading jump'); if (straightTurn > 1e-6) bad.push('turns on a straight'); if (maxOff > offLim) bad.push('off the street');
  if (wrongSide) bad.push('wrong side x' + wrongSide); if (R.diag && diagDev > 0.02) bad.push('diagonal not straight'); const lr = route.len / midLen; if (lr < 0.7 || lr > (R.bulb ? 1.9 : 1.5)) bad.push('length');
  if (bad.length) fail++;
  rows.push({ route: R.name, len: +route.len.toFixed(2), 'len/middle': +lr.toFixed(2), 'step min..max': minStep.toFixed(2) + '..' + maxStep.toFixed(2), 'max turn/0.01 (deg)': +maxTurn.toFixed(2), 'turn on straights': +straightTurn.toFixed(4), 'max off middle': +maxOff.toFixed(3), 'diag dev': R.diag ? +diagDev.toFixed(4) : '-', result: bad.length ? 'FAIL ' + bad.join(', ') : 'ok' }); }
console.table(rows);

/* the game steppers, 30 fps */
const sim = [];
{ /* follow(): a car on a path with a shove, a re-route mid-cell and a stop */ const op = D.optsOf(null, COLS, ROWS); const dt = 1 / 30, g = { position: { x: 0, z: 0 }, rotation: { y: 0 } };
  const cells = S(4, 10, [1, 0, 3], [0, 1, 3], [-1, 0, 2], [0, -1, 1]); const w0 = W(cells[0]); g.position.x = w0.x; g.position.z = w0.z;
  const o = { g, cell: cells[0], path: cells.slice(1), repath: 1 }; let maxJump = 0, maxYaw = 0, n = 0, nanN = 0, px = g.position.x, pz = g.position.z, py = g.rotation.y, stopped = false;
  for (let f = 0; f < 30 * 14; f++) { if (f === 40) g.position.x += 0.4; /* shoved by another car */ if (f === 120) o.path = S(o.cell[0], o.cell[1], [0, 1, 2]).slice(1).concat([]); /* a new route under it */
    const r = D.follow(o, 4.5, dt, op); if (!r && !o.path.length) stopped = true; n++; if (![g.position.x, g.position.z, g.rotation.y].every(Number.isFinite)) nanN++;
    const j = Math.hypot(g.position.x - px, g.position.z - pz) - (f === 40 ? 0.4 : 0); maxJump = Math.max(maxJump, j); maxYaw = Math.max(maxYaw, Math.abs(wrap(g.rotation.y - py)) * DEG); px = g.position.x; pz = g.position.z; py = g.rotation.y; }
  const bad = []; if (nanN) bad.push('NaN'); if (maxJump > 4.5 * dt * 1.6) bad.push('jump'); if (maxYaw > 9 * dt * DEG + 0.01) bad.push('heading jump'); if (!stopped) bad.push('never stopped at the end'); if (bad.length) fail++;
  sim.push({ stepper: 'follow (shove, re-route, stop)', frames: n, 'max move/frame': +maxJump.toFixed(3), 'limit': +(4.5 * dt * 1.6).toFixed(3), 'max yaw/frame (deg)': +maxYaw.toFixed(1), result: bad.length ? 'FAIL ' + bad.join(', ') : 'ok' }); }
{ /* slide(): a wanderer on a small street grid for 60 s, picking random turns, with about-turns now and then */
  const N = 21, open = (x, y) => x > 0 && y > 0 && x < N - 1 && y < N - 1 && (x % 4 === 2 || y % 4 === 2); const op = D.optsOf(null, N, N); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (o) => { const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [o.at[0] + x, o.at[1] + y]).filter(([x, y]) => open(x, y) && !(o.prev && x === o.prev[0] && y === o.prev[1])); return opts.length ? opts[(rnd() * opts.length) | 0] : o.prev || o.at; };
  const g = { position: { x: W([2, 2]).x, z: W([2, 2]).z }, rotation: { y: 0 } }, o = { g, at: [2, 2], to: [2, 2], k: 1, prev: null }; const dt = 1 / 30;
  let maxJump = 0, maxYaw = 0, maxOff = 0, flips = 0, nanN = 0, px = g.position.x, pz = g.position.z, py = 0;
  for (let f = 0; f < 30 * 60; f++) { if (f % 97 === 50 && D.turnRound(o, open)) flips++; D.slide(o, 2.4 * dt, dt, op, pick); if (![g.position.x, g.position.z, g.rotation.y].every(Number.isFinite)) nanN++;
    maxJump = Math.max(maxJump, Math.hypot(g.position.x - px, g.position.z - pz)); maxYaw = Math.max(maxYaw, Math.abs(wrap(g.rotation.y - py)) * DEG); px = g.position.x; pz = g.position.z; py = g.rotation.y;
    /* how far from the middle line of the nearest street */ const cx = g.position.x / CELL + 10, cz = g.position.z / CELL + 10; let off = 9; for (let k = 2; k < N; k += 4) { off = Math.min(off, Math.abs(cx - k) * CELL, Math.abs(cz - k) * CELL); } maxOff = Math.max(maxOff, off); }
  const bad = []; if (nanN) bad.push('NaN'); if (maxJump > 2.4 * dt * 2.2) bad.push('jump'); if (maxYaw > 9 * dt * DEG + 0.01) bad.push('heading jump'); if (maxOff > 1.0) bad.push('off the street'); if (bad.length) fail++;
  sim.push({ stepper: 'slide (60 s wander, ' + flips + ' about-turns)', frames: 1800, 'max move/frame': +maxJump.toFixed(3), 'limit': +(2.4 * dt * 2.2).toFixed(3), 'max yaw/frame (deg)': +maxYaw.toFixed(1), 'max off middle': +maxOff.toFixed(2), result: bad.length ? 'FAIL ' + bad.join(', ') : 'ok' }); }
console.table(sim);
console.log(fail ? 'FAILED: ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0);
