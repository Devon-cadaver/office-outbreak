/* How the traffic drives (every game with moving cars, tanks and trucks): smooth lines through the street cells.
   Each cell a car passes through is one "crossing", from the middle of the edge it came in by to the middle of the edge it
   leaves by, shifted onto the right-hand lane (the same side as laneOff in ../vehicleHits.js, LANE 0.42):
     - straight on: a straight line;
     - a turn: a quarter circle round the inside corner of the cell (right turn: radius CELL/2 - lane, left turn: CELL/2 + lane),
       so the car stays in its lane all the way round and its heading turns steadily;
     - turning back (it leaves by the edge it came in by): in to the middle of the cell, a half circle across to the other lane and
       back out; in a turning circle (isBulb) a wider loop round the circle instead;
     - a slanted road (isDiag cells): a straight line from edge middle to edge middle, so a staircase of diagonal cells
       (east, south, east, south...) is one straight slanted road. Between two diagonal cells the lane is widened by sqrt 2 so
       the lanes stay 0.42 either side of the slanted middle line.
   The car is measured along these lines in world units, so its speed stays what it was (times turnSlow in the bends).
   follow() (path followers: o.cell + o.path) and slide() (cell-to-cell wanderers: o.prev, o.at, o.to, o.k) move a car along them.
   A car that is not exactly on its line (it just started, it was shoved by another car, its route changed under it) is eased
   back onto it over a couple of units of driving, like a driver steering back into lane: it never jumps.
   Headings follow the games: rotation.y = atan2(dx, dz). Plain numbers only, no allocations per car per frame. */
import { CELL, toWorld } from '../city.js';

export const LANE = 0.42;
export const STRAIGHT = 0, RIGHT = 1, LEFT = 2, UTURN = 3, BULB = 4, DIAG = 5;
const H = CELL / 2, PI = Math.PI, SQ2 = Math.SQRT2, no = () => false;
const SPRING = 2.2; /* how quickly a car off its line steers back (per world unit driven): back in about 2 units */
const MAXTURN = 9; /* the fastest a car's heading may swing (radians a second): a sudden about-turn is a quick swing, never a flip */
const COS75 = Math.cos(75 * PI / 180), SIN75 = Math.sin(75 * PI / 180);

/* the grid traffic drives on: maze.drive (only real road cells open) when the town has one, else the whole street grid */
export function roadsOf(maze) { return (maze && maze.drive) || maze; }
/* the open cells of a street list ([[x, y], ...]) that are real roads (all of them when the town marks none), kept on the maze */
export function driveList(maze, roads) { if (!maze || !maze.drive) return roads; const c = maze.__dlist; if (c && c.src === roads) return c.list;
  let list = roads.filter((q) => maze.drive[q[1]] && maze.drive[q[1]][q[0]] === false); if (!list.length) list = roads; Object.defineProperty(maze, '__dlist', { value: { src: roads, list }, configurable: true, enumerable: false }); return list; }
/* the options through() needs, made once per town (kept on the maze) */
export function optsOf(maze, cols, rows, lane = LANE) { const key = lane === LANE ? '__dop' : '__dop' + lane; if (maze && maze[key] && maze[key].cols === cols) return maze[key];
  const o0 = toWorld(0, 0, cols, rows), op = { cols, rows, lane, x0: o0.x, z0: o0.z, diag: maze && typeof maze.isDiag === 'function' ? (x, y) => !!maze.isDiag(x, y) : no, bulb: maze && typeof maze.isBulb === 'function' ? (x, y) => !!maze.isBulb(x, y) : no };
  if (maze) Object.defineProperty(maze, key, { value: op, configurable: true, enumerable: false }); return op; }
const ensure = (o) => { if (o.x0 === undefined) { const w = toWorld(0, 0, o.cols, o.rows); o.x0 = w.x; o.z0 = w.z; } if (o.lane === undefined) o.lane = LANE; if (!o.diag) o.diag = no; if (!o.bulb) o.bulb = no; return o; };

/* cars ease off a little in a bend (to about 0.7 of their speed in the middle of it) and pick up again */
export const turnSlow = (kind, t) => (kind >= RIGHT && kind <= BULB ? 1 - 0.3 * Math.sin(PI * Math.min(1, Math.max(0, t))) : 1);

/* the wide loop round a turning circle, in the cell's own frame (x: to the right of the way in, y: forward), as a table */
const bulbs = new Map();
function bulbTable(le) { let B = bulbs.get(le); if (B) return B; const R = H * 0.8, N = 64, xs = [], ys = [];
  const bez = (p0, p1, p2, p3) => { for (let i = (xs.length ? 1 : 0); i <= N; i++) { const t = i / N, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; xs.push(a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0]); ys.push(a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]); } };
  bez([le, -H], [le, -H + 0.75], [R, -0.75], [R, 0]); for (let i = 1; i <= N * 2; i++) { const a = PI * i / (N * 2); xs.push(R * Math.cos(a)); ys.push(R * Math.sin(a)); } bez([-R, 0], [-R, -0.75], [-le, -H + 0.75], [-le, -H]);
  const n = xs.length, s = new Float64Array(n), txs = new Float64Array(n), tys = new Float64Array(n); for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), l = Math.hypot(xs[b] - xs[a], ys[b] - ys[a]) || 1; txs[i] = (xs[b] - xs[a]) / l; tys[i] = (ys[b] - ys[a]) / l; }
  B = { xs, ys, txs, tys, s, len: s[n - 1] }; bulbs.set(le, B); return B; }

const HQ = { x: 0, z: 0, tx: 0, tz: 0 };
/* a cubic from e0 (going m0) to e1 (going m1) at u: position and its direction */
function her(u, e0x, e0z, m0x, m0z, e1x, e1z, m1x, m1z, ox) { const u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = -2 * u3 + 3 * u2, d = u3 - u2, da = 6 * u2 - 6 * u, db = 3 * u2 - 4 * u + 1, dc = -6 * u2 + 6 * u, dd = 3 * u2 - 2 * u;
  ox.x = a * e0x + b * m0x + c * e1x + d * m1x; ox.z = a * e0z + b * m0z + c * e1z + d * m1z; ox.tx = da * e0x + db * m0x + dc * e1x + dd * m1x; ox.tz = da * e0z + db * m0z + dc * e1z + dd * m1z; return ox; }
const DV = { x: 0, z: 0 }, EV = { x: 0, z: 0 };
function dirOf(a, b, out) { const dx = b[0] - a[0], dy = b[1] - a[1]; if (!dx && !dy) return false; if (Math.abs(dx) >= Math.abs(dy)) { out.x = Math.sign(dx); out.z = 0; } else { out.x = 0; out.z = Math.sign(dy); } return true; }

/* where a car is inside cell `cur` at fraction t (0..1) of its crossing, coming from cell `prev` (null: straight in from the far
   side), going to cell `next` (null: straight on). Writes out.x, out.z, out.yaw, out.tx, out.tz (unit heading), out.len (the
   crossing's length in world units), out.kind (STRAIGHT, RIGHT, LEFT, UTURN, BULB, DIAG); returns out */
export function through(prev, cur, next, t, o, out = {}) { if (o.x0 === undefined || !o.diag) ensure(o);
  const hd = !!prev && dirOf(prev, cur, DV), he = !!next && dirOf(cur, next, EV);
  if (!hd && !he) { DV.x = 0; DV.z = 1; EV.x = 0; EV.z = 1; } else if (!hd) { DV.x = EV.x; DV.z = EV.z; } else if (!he) { EV.x = DV.x; EV.z = DV.z; }
  const cx = cur[0], cy = cur[1], X = o.x0 + cx * CELL, Z = o.z0 + cy * CELL, lane = o.lane, dg = lane > 0 && o.diag(cx, cy);
  const le = dg && o.diag(cx - DV.x, cy - DV.z) ? lane * SQ2 : lane, lx = dg && o.diag(cx + EV.x, cy + EV.z) ? lane * SQ2 : lane;
  const dot = DV.x * EV.x + DV.z * EV.z, rdx = -DV.z, rdz = DV.x; /* (rd: to the right of the way in) */
  if (dot < -0.5) { /* turning back */ const fx = DV.x, fz = DV.z; let px, py, tx, ty;
    if (o.bulb(cx, cy)) { const B = bulbTable(le), s = Math.min(1, Math.max(0, t)) * B.len, S = B.s; let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
      const k = S[hi] > S[lo] ? (s - S[lo]) / (S[hi] - S[lo]) : 0; px = B.xs[lo] + (B.xs[hi] - B.xs[lo]) * k; py = B.ys[lo] + (B.ys[hi] - B.ys[lo]) * k;
      tx = B.txs[lo] + (B.txs[hi] - B.txs[lo]) * k; ty = B.tys[lo] + (B.tys[hi] - B.tys[lo]) * k; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl; out.len = B.len; out.kind = BULB; }
    else { const s1 = H, s2 = PI * le, L = 2 * H + s2, s = Math.min(1, Math.max(0, t)) * L; out.len = L; out.kind = UTURN;
      if (s < s1) { px = le; py = -H + s; tx = 0; ty = 1; } else if (s < s1 + s2) { const a = (s - s1) / le; px = le * Math.cos(a); py = le * Math.sin(a); tx = -Math.sin(a); ty = Math.cos(a); } else { px = -le; py = -(s - s1 - s2); tx = 0; ty = -1; } }
    out.x = X + rdx * px + fx * py; out.z = Z + rdz * px + fz * py; out.tx = rdx * tx + fx * ty; out.tz = rdz * tx + fz * ty; }
  else { const e0x = X - DV.x * H + rdx * le, e0z = Z - DV.z * H + rdz * le, e1x = X + EV.x * H - EV.z * lx, e1z = Z + EV.z * H + EV.x * lx;
    if (dot > 0.5 && !dg) { const dx = e1x - e0x, dz = e1z - e0z, L = Math.hypot(dx, dz) || 1e-6, k = Math.min(1, Math.max(0, t)); out.x = e0x + dx * k; out.z = e0z + dz * k; out.tx = dx / L; out.tz = dz / L; out.len = L; out.kind = STRAIGHT; }
    else if (dg) { /* a slanted road: the straight chord, bending onto it from a square street at either end (a cubic, straight between two diagonal cells) */
      const dx = e1x - e0x, dz = e1z - e0z, L = Math.hypot(dx, dz) || 1e-6, inD = o.diag(cx - DV.x, cy - DV.z), outD = o.diag(cx + EV.x, cy + EV.z);
      const sx = DV.x + EV.x, sz = DV.z + EV.z, sl = L / (Math.hypot(sx, sz) || 1); /* (the slant: the way in plus the way out) */ const m0x = inD ? sx * sl : DV.x * L, m0z = inD ? sz * sl : DV.z * L, m1x = outD ? sx * sl : EV.x * L, m1z = outD ? sz * sl : EV.z * L, k = Math.min(1, Math.max(0, t));
      let len = L; if (!(inD && outD)) { len = 0; let qx = e0x, qz = e0z; for (let i = 1; i <= 8; i++) { her(i / 8, e0x, e0z, m0x, m0z, e1x, e1z, m1x, m1z, HQ); len += Math.hypot(HQ.x - qx, HQ.z - qz); qx = HQ.x; qz = HQ.z; } }
      her(k, e0x, e0z, m0x, m0z, e1x, e1z, m1x, m1z, HQ); const tl = Math.hypot(HQ.tx, HQ.tz) || 1; out.x = HQ.x; out.z = HQ.z; out.tx = HQ.tx / tl; out.tz = HQ.tz / tl; out.len = len; out.kind = DIAG; }
    else { const kx = X - DV.x * H + EV.x * H, kz = Z - DV.z * H + EV.z * H, ax = e0x - kx, az = e0z - kz, bx = e1x - kx, bz = e1z - kz, th = Math.min(1, Math.max(0, t)) * PI / 2, c = Math.cos(th), s = Math.sin(th);
      out.x = kx + ax * c + bx * s; out.z = kz + az * c + bz * s; let tx = -ax * s + bx * c, tz = -az * s + bz * c; const tl = Math.hypot(tx, tz) || 1; out.tx = tx / tl; out.tz = tz / tl;
      out.len = PI / 4 * (Math.hypot(ax, az) + Math.hypot(bx, bz)); out.kind = (EV.x === rdx && EV.z === rdz) ? RIGHT : LEFT; } }
  out.yaw = Math.atan2(out.tx, out.tz); return out; }

/* a whole path of cells as one smooth line measured in world units: it starts at the edge the first cell is entered by (straight in
   from the far side) and ends in the lane at the middle of the last cell */
export function makeRoute(cells, o) { ensure(o); const n = cells.length, lens = new Float64Array(n), start = new Float64Array(n + 1), tmp = {};
  for (let i = 0; i < n; i++) { const L = through(cells[i - 1] || null, cells[i], cells[i + 1] || null, 0, o, tmp).len; lens[i] = i === n - 1 ? L * 0.5 : L; start[i + 1] = start[i] + lens[i]; }
  const idx = (s) => { let i = 0; while (i < n - 1 && s >= start[i + 1]) i++; return i; };
  return { len: start[n], lens, start,
    at(s, out = {}) { s = Math.max(0, Math.min(start[n], s)); const i = idx(s), full = i === n - 1 ? lens[i] * 2 : lens[i]; return through(cells[i - 1] || null, cells[i], cells[i + 1] || null, full > 0 ? (s - start[i]) / full : 0, o, out); },
    cellAt(s) { return cells[idx(Math.max(0, Math.min(start[n], s)))]; } }; }

const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const adj = (a, b) => !!a && !!b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const A = { x: 0, z: 0, tx: 0, tz: 1, yaw: 0, len: 1, kind: 0 }, OF = { x: 0, z: 0, vx: 0, vz: 0 };

/* the shared driving step. D: { prev, cur, next, t } plus the steering state; adv(o, D) is called when the car has just entered a
   new cell (D.prev, D.cur already moved on) and returns the cell after it (or null: stop in the middle of this one) */
function drive(o, D, dist, dt, op, adv) { const g = o.g, p = g.position;
  let maxT = D.next ? 1 : 0.5; through(D.prev, D.cur, D.next, D.t, op, A);
  if (D.fresh) { /* (just started, or put somewhere new: find the nearest point of this crossing) */ let bt = D.t, bd = 1e9; for (let i = 0; i <= 12; i++) { const t = maxT * i / 12; through(D.prev, D.cur, D.next, t, op, A); const d = (A.x - p.x) ** 2 + (A.z - p.z) ** 2; if (d < bd) { bd = d; bt = t; } } D.t = bt; through(D.prev, D.cur, D.next, D.t, op, A); }
  let ox = p.x - A.x, oz = p.z - A.z; const al = ox * A.tx + oz * A.tz; /* (shoved along the road, or the route changed: take up the slack along the line) */
  if (Math.abs(al) > 0.01) { const nt = Math.min(maxT, Math.max(0, D.t + al / A.len)); if (nt !== D.t) { D.t = nt; through(D.prev, D.cur, D.next, D.t, op, A); ox = p.x - A.x; oz = p.z - A.z; } }
  /* the way the car is pointing now (its heading, if something else turned it), held at most 75 degrees off the line so it steers back in */
  let ux, uz; if (D.fresh || Math.abs(wrap(g.rotation.y - D.yaw)) > 1e-3) { ux = Math.sin(g.rotation.y); uz = Math.cos(g.rotation.y); } else { ux = D.ux; uz = D.uz; }
  { const ul = Math.hypot(ux, uz) || 1, cs = (ux * A.tx + uz * A.tz) / ul; if (cs < COS75) { const sd = (A.tx * uz - A.tz * ux) >= 0 ? 1 : -1; ux = A.tx * COS75 - sd * A.tz * SIN75; uz = A.tz * COS75 + sd * A.tx * SIN75; } }
  let vx = ux - A.tx, vz = uz - A.tz; D.fresh = false; let moved = dist > 0, rem = dist * turnSlow(A.kind, D.t);
  while (rem > 1e-9) { const avail = (maxT - D.t) * A.len, ds = Math.min(rem, avail);
    for (let r = ds; r > 1e-9;) { const h = Math.min(r, 0.1), ax = -SPRING * SPRING * ox - 2 * SPRING * vx, az = -SPRING * SPRING * oz - 2 * SPRING * vz; vx += ax * h; vz += az * h; ox += vx * h; oz += vz * h; r -= h; }
    if (rem < avail) { D.t += rem / A.len; rem = 0; break; }
    rem -= avail; D.t = maxT; if (!D.next || maxT < 1) { moved = false; break; } /* (end of the route: it stops in the middle of the cell) */
    D.prev = D.cur; D.cur = D.next; D.next = adv(o, D); D.t = 0; maxT = D.next ? 1 : 0.5; through(D.prev, D.cur, D.next, 0, op, A); }
  through(D.prev, D.cur, D.next, D.t, op, A);
  const vl = Math.hypot(vx, vz); if (vl > 1.3) { vx *= 1.3 / vl; vz *= 1.3 / vl; }
  p.x = A.x + ox; p.z = A.z + oz; D.ux = A.tx + vx; D.uz = A.tz + vz;
  if (dist > 0) { const want = Math.atan2(D.ux, D.uz), dr = wrap(want - g.rotation.y), mx = MAXTURN * Math.max(dt, 1e-3); g.rotation.y += Math.max(-mx, Math.min(mx, dr)); }
  D.yaw = g.rotation.y; return moved; }

/* ---- path followers (Tornado Time!, Kaiju and Beam 'Em Up! traffic, tanks, the storm chaser, mini bosses): o = { g, cell, path }.
   Moves the car `speed * dt` along its path (path[0]: the next cell; o.cell: the cell it is in, updated as it crosses into the next).
   A path that changes under the car is taken up smoothly; one that no longer starts next to the car's cell is dropped (o.path
   emptied, o.repath set to 0 when the car has one) so the game plans a new one. Returns false when it has nowhere to go. */
function pathNext(o) { const P = o.path; while (P.length && same(P[0], o.cell)) P.shift(); if (P.length && !adj(P[0], o.cell)) { P.length = 0; if (o.repath !== undefined) o.repath = 0; } return P.length ? P[0] : null; }
function advPath(o, D) { o.cell = D.cur; return pathNext(o); }
export function follow(o, speed, dt, op) { const g = o.g; if (!g || !o.cell) return false; let D = o.dv; const want = pathNext(o);
  if (!D || !same(D.cur, o.cell)) { if (!want) return false; D = o.dv = { prev: null, cur: o.cell, next: want, t: 0, ux: 0, uz: 1, yaw: g.rotation.y, fresh: true }; }
  else if (!same(want, D.next)) { if (!want) { if (D.t < 0.5) D.next = null; } else if (!D.next || D.t < 0.5) D.next = want; } /* (past the middle of a cell it finishes the move it started) */
  if (!D.next && D.t >= 0.5) return false;
  return drive(o, D, Math.max(0, speed * dt), dt, op, advPath); }

/* ---- cell-to-cell wanderers (Blob, Horde Havoc!): o = { g, prev, at, to, k }: o.at the cell it is in, o.to the next one, o.k how far
   through o.at it is (0..1). pick(o) is called as it enters a new cell (o.prev and o.at already moved on) and returns the cell
   after it. A new car (o.k >= 1 or o.to the same as o.at) picks its first move at once. */
export function slide(o, dist, dt, op, pick) { const g = o.g; let D = o.dv;
  if (o.k >= 1 || !o.to || same(o.to, o.at)) { if (o.k >= 1 && o.to && !same(o.to, o.at)) { o.prev = o.at; o.at = o.to; } o.to = pick(o) || null; o.k = 0; if (!o.to) { o.to = o.at; return false; } if (D) D.fresh = true; }
  if (!D) D = o.dv = { prev: null, cur: null, next: null, t: 0, ux: 0, uz: 1, yaw: g.rotation.y, fresh: true, pick };
  D.pick = pick; D.prev = o.prev && !same(o.prev, o.at) ? o.prev : null; D.cur = o.at; D.next = o.to; D.t = o.k;
  const r = drive(o, D, Math.max(0, dist), dt, op, advSlide);
  o.prev = D.prev; o.at = D.cur; o.to = D.next || D.cur; o.k = D.t; return r; }
function advSlide(o, D) { o.prev = D.prev; o.at = D.cur; const n = D.pick(o); return n && !same(n, D.cur) ? n : null; }
/* a wanderer turns round where it is (scared, or stuck): it heads back the way it came, swinging across to the other lane */
export function turnRound(o, isOpen) { if (!o.to || same(o.to, o.at)) return false; let back = o.prev && !same(o.prev, o.at) ? o.prev : [2 * o.at[0] - o.to[0], 2 * o.at[1] - o.to[1]];
  if (isOpen && !isOpen(back[0], back[1])) return false; o.prev = o.to; o.to = back.slice ? back.slice() : back; o.k = Math.max(0, Math.min(0.999, 1 - o.k)); return true; }
