/* src/town/plans.js: the six designed towns as plain data (no THREE, no DOM; runs in node).

   Each level gets its own kind of town (the concept plans in Concepts/town-maps/plans.html):
     0 Small Town  21  the railroad town         3 Metro      39  the river city
     1 Suburbs     27  loops and lollipops       4 Megacity   47  the ring city
     2 Downtown    33  the courthouse square     5 The Sprawl 57  freeway sprawl
   makePlan(level, size, seed, opts) builds the town in its drawn orientation on a square of `size` cells
   (any odd size 21..61), repairs it until it keeps every rule of the contract (town-plan-spec.md), turns /
   mirrors it by the seed and places the fairground. checkPlan(plan) lists the rule breaks, planText(plan)
   draws it with one character per cell.

   How a town is drawn: a small "Town" sketch object holds string kinds per cell ('road', 'ave', 'hwy',
   'rail', 'house' ...). Roads are drawn as lines and paths, and a line joins only its own consecutive cells,
   so two roads drawn side by side stay separate (the two carriageways of the freeway, a street beside a ring
   road) while a line that crosses or ends on another road is joined to it. Road cells set one at a time
   (the old town tangle, the ring city's spokes) are joined to every road neighbour, and fused 2 x 2 squares
   are split afterwards. */

export const K = {
  EDGE: 0, FIELD: 1, GRASS: 2, PAVED: 3, ROAD: 4, RAIL: 5, WATER: 6, WOODS: 7,
  HOUSE: 8, SHOP: 9, MID: 10, TOWER: 11, IND: 12, TRAILER: 13, FEAT: 14,
};
export const OPEN = (k) => k >= 1 && k <= 5;
export const N = 1, E = 2, S = 4, W = 8;

/* the drawn size of each level (makePlan uses it when no size is given) */
export const PLAN_SIZES = [21, 27, 33, 39, 47, 57];
export const PLAN_TYPES = ['power', 'water', 'nuclear', 'cemetery', 'weather', 'firestation', 'police', 'sewage', 'radio'];

const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], BIT = [N, E, S, W], OPP = [S, W, N, E], LETTER = ['N', 'E', 'S', 'W'];
const KIND = { edge: 0, field: 1, grass: 2, paved: 3, road: 4, ave: 4, hwy: 4, rail: 5, water: 6, woods: 7, house: 8, shop: 9, mid: 10, tower: 11, ind: 12, trailer: 13, feat: 14 };
const RANKS = { road: 1, ave: 2, hwy: 3 };
const isRoadS = (c) => !!RANKS[c];
const isBld = (k) => k >= K.HOUSE && k <= K.TRAILER;
const isBuilt = (k) => k >= K.HOUSE && k <= K.FEAT;
const bits = (b) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1) + ((b >> 3) & 1);
const dirOf = (dx, dy) => { for (let d = 0; d < 4; d++) if (DX[d] === dx && DY[d] === dy) return d; return -1; };
const letterDir = (c) => LETTER.indexOf(c);

/* the smallest share of building cells per level (rule 9), and of road cells */
const BUILT_MIN = [0.22, 0.22, 0.30, 0.30, 0.30, 0.30], ROAD_MIN = 0.14;
/* pois must be at least this far apart (straight-line cells) */
export const poiSpacing = (n) => Math.max(3, Math.floor(n / 8));
/* marks in featAt for cells nothing may be built on: under a freeway ramp, a station forecourt */
const RAMP = 9998, RESERVED = 9997;
const tangleAt = (zones, zone, i) => !!(zones[zone[i]] && zones[zone[i]].tangle);

/* the cells a freeway ramp's ring passes over: every cell whose square comes within r + 0.35 of the centre */
function rampMask(n, ramps) {
  const out = new Uint8Array(n * n);
  for (const r of ramps || []) {
    const R = r.r + 0.35;
    for (let y = Math.max(1, Math.floor(r.y - R - 1)); y <= Math.min(n - 2, Math.ceil(r.y + R + 1)); y++) for (let x = Math.max(1, Math.floor(r.x - R - 1)); x <= Math.min(n - 2, Math.ceil(r.x + R + 1)); x++) {
      const dx = Math.max(0, Math.abs(r.x - x) - 0.5), dy = Math.max(0, Math.abs(r.y - y) - 0.5);
      if (Math.hypot(dx, dy) <= R + 1e-9) out[y * n + x] = 1;
    }
  }
  return out;
}

/* staircase roads: runs of single cells turning one way then the other (at least 4 bends) along a street with
   no side turnings, outside the old town tangle. Each run starts one cell before its first corner and ends one
   cell after its last, like the ring roads' cut corners. Used to list them as diags and to check that they are. */
function stairRuns(n, kind, conn, skip) {
  const c = n * n, runs = [], done = new Uint8Array(c), deg = (i) => bits(conn[i]);
  for (let s = 0; s < c; s++) {
    if (kind[s] !== K.ROAD || deg(s) === 2) continue;
    for (let d0 = 0; d0 < 4; d0++) {
      if (!(conn[s] & BIT[d0])) continue;
      const first = s + DY[d0] * n + DX[d0];
      if (deg(first) === 2 && done[first]) continue;
      const cells = [s], moves = []; let i = s, d = d0;
      for (let g = 0; g < c; g++) {
        const j = i + DY[d] * n + DX[d]; cells.push(j); moves.push(d);
        if (deg(j) !== 2 || j === s) break;
        done[j] = 1;
        let nd = -1; for (let q = 0; q < 4; q++) if ((conn[j] & BIT[q]) && q !== ((d + 2) & 3)) nd = q;
        i = j; d = nd;
      }
      let r = 0;
      for (let t = 1; t <= moves.length; t++) {
        const perp = t < moves.length && ((moves[t] ^ moves[t - 1]) & 1) === 1;
        if (perp && (t - r < 2 || moves[t] === moves[t - 2])) continue;
        if (t - 1 - r >= 4) { const cs = cells.slice(r, t + 1); if (!cs.some(skip)) runs.push(cs); }
        r = perp ? t - 1 : t;
      }
    }
  }
  return runs;
}

/* a drawn road that slants gently (the river city's embankment): cut it into pieces that stay within 0.75 of
   a straight line and step only two ways; a piece with at least minBends corners becomes one diag, from one
   cell before its first corner to one cell after its last */
function chordRuns(cells, minBends) {
  const out = [], step = (a, b) => dirOf(cells[b][0] - cells[a][0], cells[b][1] - cells[a][1]);
  let s0 = 0;
  for (let e = 1; e <= cells.length; e++) {
    if (e < cells.length && step(e - 1, e) >= 0) continue;
    const L = e;
    const fits = (i, j) => {
      const [ax, ay] = cells[i], [bx, by] = cells[j], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, used = new Set();
      for (let k = i; k <= j; k++) { const [x, y] = cells[k]; if (Math.abs((x - ax) * dy - (y - ay) * dx) / len > 0.75) return false; if (k < j) used.add(step(k, k + 1)); }
      const u = [...used]; return u.length < 2 || (u.length === 2 && ((u[0] ^ u[1]) & 1) === 1);
    };
    let i = s0;
    while (i + 1 < L) {
      let j = L - 1; while (j > i + 1 && !fits(i, j)) j--;
      const bend = []; for (let t = i + 1; t < j; t++) if (step(t - 1, t) !== step(t, t + 1)) bend.push(t);
      if (bend.length >= minBends) out.push(cells.slice(bend[0] - 1, bend[bend.length - 1] + 2));
      i = j;
    }
    s0 = e;
  }
  return out;
}

function rng32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(...v) {
  let h = 2166136261;
  for (const x of v) { h ^= x & 0xffff; h = Math.imul(h, 16777619); h ^= (x >>> 16) & 0xffff; h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}

/* a small binary heap of [cost, cell] for the path searches */
class Heap {
  constructor() { this.c = []; this.v = []; }
  get size() { return this.c.length; }
  push(c, v) { const C = this.c, V = this.v; let i = C.length; C.push(c); V.push(v); while (i > 0) { const p = (i - 1) >> 1; if (C[p] <= c) break; C[i] = C[p]; V[i] = V[p]; i = p; } C[i] = c; V[i] = v; }
  pop() {
    const C = this.c, V = this.v, rc = C[0], rv = V[0], lc = C.pop(), lv = V.pop();
    if (C.length) { let i = 0; for (;;) { let l = 2 * i + 1; if (l >= C.length) break; if (l + 1 < C.length && C[l + 1] < C[l]) l++; if (C[l] >= lc) break; C[i] = C[l]; V[i] = V[l]; i = l; } C[i] = lc; V[i] = lv; }
    return [rc, rv];
  }
}

/* ======================================================================================================
   The sketch: what a town generator draws on
   ====================================================================================================== */
class Town {
  constructor(n, level, seed, n0) {
    const c = n * n;
    this.n = n; this.m = (n - 1) / 2; this.n0 = n0; this.level = level; this.seed = seed; this.name = '';
    this.g = new Array(c).fill('field');
    this.link = new Uint8Array(c);      /* links drawn by lines and paths */
    this.auto = new Uint8Array(c);      /* road cells set one by one: joined to every road neighbour */
    this.grp = new Uint8Array(c);       /* ring roads: which ring (the 2 x 2 splitter cuts between groups first) */
    this.wet = new Uint8Array(c);       /* road / rail laid over water: a bridge */
    this.featAt = new Int16Array(c).fill(-1);
    this.nojoin = new Set();            /* links that must never be joined (cell * 4 + dir) */
    this.feats = []; this.poiPrefs = []; this.bulbs = []; this.ramps = []; this.diags = []; this.lawns = []; this.slants = []; this.rampM = null;
    this.zones = [{ name: 'none', kind: 'none' }]; this.zoneOf = () => 0;
    this.fixed = rng32(hash(level + 1, n, 7));             /* structure: the same for every seed */
    this.vr = rng32(hash(level + 1, n, seed >>> 0, 11));   /* small things that change with the seed */
    this.fair = [1, 1];
    this.infillKind = () => 'house'; this.infillOk = () => true;
  }
  ok(x, y) { return x >= 0 && y >= 0 && x < this.n && y < this.n; }
  get(x, y) { return this.ok(x, y) ? this.g[y * this.n + x] : 'out'; }
  set(x, y, c) { if (this.ok(x, y)) { const i = y * this.n + x; this.g[i] = c; if (!isRoadS(c)) this.auto[i] = 0; } }
  S(v) { return Math.round(v * (this.n - 1) / (this.n0 - 1)); }
  zone(name, kind) { this.zones.push({ name, kind }); return this.zones.length - 1; }
  poi(type, x, y) { this.poiPrefs.push({ type, x, y }); }
  join(x0, y0, x1, y1) {
    const d = dirOf(x1 - x0, y1 - y0); if (d < 0 || !this.ok(x0, y0) || !this.ok(x1, y1)) return;
    this.link[y0 * this.n + x0] |= BIT[d]; this.link[y1 * this.n + x1] |= OPP[d];
  }
  noJoin(x, y, d) {
    const n = this.n; this.nojoin.add((y * n + x) * 4 + d); this.nojoin.add(((y + DY[d]) * n + x + DX[d]) * 4 + ((d + 2) & 3));
  }
  /* lay one road / rail cell, keeping a road of higher rank */
  put(x, y, c) {
    if (!this.ok(x, y)) return;
    const i = y * this.n + x, o = this.g[i];
    if (RANKS[c] && RANKS[o] >= RANKS[c]) { this.auto[i] = 0; return; }
    if (o === 'water' && (RANKS[c] || c === 'rail')) this.wet[i] = 1;
    this.g[i] = c; this.auto[i] = 0;
  }
  /* a straight line of cells; road and rail lines join their own consecutive cells */
  line(x0, y0, x1, y1, c, keep) {
    const n = this.n, cl = (v) => Math.max(0, Math.min(n - 1, Math.round(v)));
    x0 = cl(x0); y0 = cl(y0); x1 = cl(x1); y1 = cl(y1);
    const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0), net = isRoadS(c) || c === 'rail';
    let x = x0, y = y0, px = -1, py = -1;
    for (;;) {
      const o = this.get(x, y);
      if (!(keep && keep(o))) { if (net) this.put(x, y, c); else this.set(x, y, c); }
      const now = this.get(x, y), on = isRoadS(c) ? isRoadS(now) : now === c;
      if (net && on && px >= 0) this.join(px, py, x, y);
      if (on) { px = x; py = y; } else px = -1;
      if (x === x1 && y === y1) break;
      x += dx; y += dy;
    }
  }
  /* a run of cells (each next to the one before), for ring roads and the embankment */
  path(cells, c, g = 0, okf = null) {
    let prev = null;
    for (const [x, y] of cells) {
      if (!this.ok(x, y) || (okf && !okf(x, y))) { prev = null; continue; }
      this.put(x, y, c); if (g) this.grp[y * this.n + x] = g;
      if (prev && Math.abs(prev[0] - x) + Math.abs(prev[1] - y) === 1) this.join(prev[0], prev[1], x, y);
      prev = [x, y];
    }
  }
  /* one road cell, joined later to every road next to it */
  roadCell(x, y, c = 'road') { if (!this.ok(x, y) || isRoadS(this.get(x, y))) return; this.g[y * this.n + x] = c; this.auto[y * this.n + x] = 1; }
  rect(x0, y0, w, h, c) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, c); }
  stub(x0, y0, x1, y1, c = 'road') { this.line(x0, y0, x1, y1, c); this.bulbs.push([Math.round(x1), Math.round(y1)]); }
  river(fx, w, join) { let px = null; for (let y = 0; y < this.n; y++) { const x0 = Math.round(fx(y)), lo = join && px !== null ? Math.min(px, x0) : x0, hi = join && px !== null ? Math.max(px, x0) : x0; for (let x = lo; x < hi + w; x++) this.set(x, y, 'water'); px = x0; } }   /* join: where the river steps sideways it also fills the step, so it never narrows to a corner */
  woods(cx, cy, rad) {
    const vr = this.vr; cx = Math.round(cx + (vr() - 0.5) * 2); cy = Math.round(cy + (vr() - 0.5) * 2);
    for (let y = cy - rad; y <= cy + rad; y++) for (let x = cx - rad; x <= cx + rad; x++) if (this.get(x, y) === 'field' && Math.hypot(x - cx, y - cy) < rad * (0.75 + vr() * 0.4)) this.set(x, y, 'woods');
  }
  /* a rectangle holding one big thing: solid ones become FEAT cells, others keep an open ground kind */
  feat(type, x, y, w, h, o = {}) {
    x = Math.round(x); y = Math.round(y);
    const solid = o.solid !== false || !!o.block, id = this.feats.length; /* (block: placed like an open feature, but its buildings cover the cells, so they are FEAT cells walkers keep out of) */
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (this.ok(xx, yy)) { this.set(xx, yy, solid ? 'feat' : (o.ground || 'grass')); this.featAt[yy * this.n + xx] = id; }
    const f = { type, x, y, w, h, name: o.name || type, solid, face: o.face || null };
    this.feats.push(f); return f;
  }
  free(x, y, w, h, mask) {
    const n = this.n;
    if (x < 1 || y < 1 || x + w > n - 1 || y + h > n - 1) return false;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const c = this.g[yy * n + xx];
      if (this.featAt[yy * n + xx] >= 0) return false;
      if (!(c === 'field' || c === 'grass' || c === 'woods' || c === 'house' || c === 'shop' || c === 'mid' || c === 'tower' || c === 'ind' || c === 'trailer')) return false;
      if (mask && !mask(xx, yy)) return false;
    }
    return true;
  }
  roadSide(x, y, w, h) {
    for (let d = 0; d < 4; d++) for (const [sx, sy] of sideCells({ x, y, w, h }, d)) if (isRoadS(this.get(sx, sy))) return LETTER[d];
    return null;
  }
  /* put a big thing as near as it fits to (px, py): solid ones must have a road along one side */
  placeFeat(type, w, h, px, py, o = {}) {
    const n = this.n, solid = o.solid !== false; let best = null, bd = 1e9;
    for (let y = 1; y + h <= n - 1; y++) for (let x = 1; x + w <= n - 1; x++) {
      const d = Math.hypot(x + (w - 1) / 2 - px, y + (h - 1) / 2 - py); if (d >= bd) continue;
      if (!this.free(x, y, w, h, o.mask)) continue;
      const side = this.roadSide(x, y, w, h); if (solid && !side) continue;
      best = [x, y, side]; bd = d;
    }
    if (!best) return null;
    return this.feat(type, best[0], best[1], w, h, { ...o, face: o.face || best[2] });
  }
  /* line every street with building lots: a field cell next to a road becomes a building of kindFn's kind;
     further back it stays a field (houses: a garden) or becomes a paved yard (other kinds) */
  develop(mask, depth, kindFn, o = {}) {
    const n = this.n, lots = [], near = (c) => c === 'road' || c === 'ave' || (o.hwy && c === 'hwy');
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      if (this.g[y * n + x] !== 'field' || !mask(x, y)) continue;
      let d0 = 99;
      for (let d = 1; d <= depth && d0 > depth; d++) for (let q = 0; q < 4; q++) if (near(this.get(x + DX[q] * d, y + DY[q] * d))) d0 = d;
      const kd = kindFn(x, y);
      let d1 = 99; if (o.yardTo) for (let d = 1; d <= o.yardTo && d1 > o.yardTo; d++) for (let q = 0; q < 4; q++) if (near(this.get(x + DX[q] * d, y + DY[q] * d))) d1 = d;
      if (d0 <= depth) lots.push([x, y, kd]); else if (kd !== 'house' && kd !== 'trailer' && !o.noYard && (!o.yardTo || d1 <= o.yardTo)) lots.push([x, y, 'paved']);
    }
    for (const [x, y, kd] of lots) this.set(x, y, o.empty && kd !== 'paved' && this.vr() < o.empty ? 'grass' : kd);
  }
}

function sideCells(f, d) {
  const out = [];
  if (d === 0) for (let x = f.x; x < f.x + f.w; x++) out.push([x, f.y - 1]);
  else if (d === 1) for (let y = f.y; y < f.y + f.h; y++) out.push([f.x + f.w, y]);
  else if (d === 2) for (let x = f.x; x < f.x + f.w; x++) out.push([x, f.y + f.h]);
  else for (let y = f.y; y < f.y + f.h; y++) out.push([f.x - 1, y]);
  return out;
}

/* a station that stands right beside the railway: one whole side on the track, its doors on the opposite side,
   which is a road already or gets a paved forecourt (kept free of buildings) */
function railFeat(T, type, w, h, px, py, o = {}) {
  const n = T.n; let best = null, bd = 1e9;
  for (let y = 1; y + h <= n - 1; y++) for (let x = 1; x + w <= n - 1; x++) {
    if (!T.free(x, y, w, h, o.mask)) continue;
    const f = { x, y, w, h };
    for (let d = 0; d < 4; d++) {
      if (!sideCells(f, d).every(([sx, sy]) => T.get(sx, sy) === 'rail')) continue;
      const fd = (d + 2) & 3; let ok = true, road = false;
      for (const [sx, sy] of sideCells(f, fd)) {
        if (sx < 1 || sy < 1 || sx > n - 2 || sy > n - 2) { ok = false; break; }
        const g = T.get(sx, sy);
        if (isRoadS(g)) { road = true; continue; }
        if (T.featAt[sy * n + sx] >= 0 || !(g === 'field' || g === 'grass' || g === 'paved' || g === 'woods' || isBld(KIND[g]))) { ok = false; break; }
        for (let q = 0; q < 4; q++) if (isRoadS(T.get(sx + DX[q], sy + DY[q]))) road = true;
      }
      if (!ok) continue;
      const dist = Math.hypot(x + (w - 1) / 2 - px, y + (h - 1) / 2 - py) + (road ? 0 : 3) - 0.1 * (d & 1 ? h : w);   /* the long side on the track */
      if (dist < bd) { bd = dist; best = [x, y, fd]; }
    }
  }
  if (!best) return null;
  const [x, y, fd] = best;
  for (const [sx, sy] of sideCells({ x, y, w, h }, fd)) if (!isRoadS(T.get(sx, sy))) { T.set(sx, sy, 'paved'); T.featAt[sy * n + sx] = RESERVED; }
  return T.feat(type, x, y, w, h, { ...o, face: LETTER[fd] });
}

/* ======================================================================================================
   The six towns (drawn orientation). Coordinates follow the concept drawings at their own size and
   scale with the size asked for.
   ====================================================================================================== */

/* ---------- 0. SMALL TOWN: a railroad town of the plains ---------- */
function townRailroad(T) {
  const n = T.n, m = T.m, k = n / 21, vr = T.vr;
  T.name = 'The railroad town';
  const cx = m, ry = 3 + Math.round((n - 21) * 0.2), hy = n - 3;
  const nb = Math.max(2, Math.floor(Math.round(n * 0.3) / 3)), xL = cx - 3 * nb, xR = cx + 3 * nb;
  /* the street rows: one runs through the middle cell, so the town starts at a crossroads on Main Street */
  const rows = []; for (let y = m - 3 * Math.floor((m - ry - 3) / 3); y <= hy - 2; y += 3) rows.push(y);
  const yT = rows[0], yB = rows[rows.length - 1], r1 = rows[Math.min(1, rows.length - 1)];
  const zYard = T.zone('depot yard', 'industry'), zMain = T.zone('main street', 'shops'), zTown = T.zone('town blocks', 'houses');
  const zHwy = T.zone('highway strip', 'roadside'), zFarm = T.zone('farm country', 'fields');
  T.zoneOf = (x, y) => (y < ry && Math.abs(x - cx) <= 4 ? zYard : Math.abs(x - cx) <= 1 && y > ry && y <= yB + 1 ? zMain
    : x >= xL - 1 && x <= xR + 1 && y > ry && y < hy - 1 ? zTown : y >= hy - 1 && x >= xL - 2 && x <= xR + 2 ? zHwy : zFarm);

  T.river((y) => 1.6 * k + (T.narrowCreek === 2 ? 0 : Math.sin(y / (3.1 * k)) * 0.5 * Math.min(k, 2)), (n >= 45 ? 3 : 2) - (T.narrowCreek ? 1 : 0), n >= 45 || T.narrowCreek === 1);   /* the creek: two cells wide with gentle bends, so each step still shares a whole cell side (one cell joined at its steps when the town needs the room) */
  T.line(0, ry, n - 1, ry, 'rail');
  T.line(0, hy, n - 1, hy, 'hwy');
  T.line(cx, ry + 1, cx, hy, 'ave');                                                         /* Main Street */
  for (const y of rows) T.line(xL, y, xR, y, 'road');
  for (let x = xL; x <= xR; x += 3) if (x !== cx) T.line(x, yT, x, yB, 'road');
  T.line(cx - 3, yB, cx - 3, hy, 'road'); T.line(cx + 3, yB, cx + 3, hy, 'road');
  T.stub(xR, r1, n - 2, r1); T.stub(xR, yT, Math.min(n - 3, xR + 2), yT);                    /* lanes out to the farm and the fair */

  /* the depot, the grain elevator and its loading yard by the tracks */
  T.rect(cx, ry - 2, 2, 2, 'paved');
  /* Main Street crosses the track (a level crossing: one road cell in the track line) into the elevator yard */
  T.line(cx, ry + 1, cx, ry - 2, 'road'); T.bulbs.push([cx, ry - 2]);
  T.feat('elevator', cx - 2, ry - 2, 2, 2, { face: 'E', name: 'grain elevator' });
  T.feat('warehouse', cx + 2, ry - 2, 2, 1, { face: 'W', name: 'grain shed' });
  railFeat(T, 'depot', 1, 1, cx + 1, ry + 1, { name: 'railway depot', mask: (x, y) => x > cx && y > ry });
  T.placeFeat('watertower', 1, 1, cx - 4, ry + 1, { name: 'water tower' });
  /* the green with its fountain just south-west of the middle crossroads, the school across Main Street */
  const gy = m + 1;
  T.rect(cx - 2, gy, 2, 2, 'grass');
  const sy = rows.length >= 3 ? rows[rows.length - 2] + 1 : gy;
  T.placeFeat('school', 2, 2, cx + 4.5, sy + 0.5, { name: 'school', mask: (x) => x > cx + 1 });
  T.placeFeat('pitch', 2, 2, cx + 4.5, yB + 1.5, { solid: false, name: 'football field', mask: (x) => x > cx + 1 });
  T.placeFeat('church', 1, 1, cx + (vr() < 0.5 ? 2 : -2), r1 + 1, { name: 'church' });
  T.placeFeat('farm', 2, 2, xR + 2.5, ry + 2.5, { solid: false, block: true, ground: 'paved', name: 'farm' });
  T.placeFeat('cemetery', 2, 2, xL - 2.5, yB - 1, { solid: false, name: 'cemetery' });
  /* the highway strip: a gas station, a diner and a motel with their car parks */
  T.feat('gas', cx + 1, hy + 1, 1, 1, { face: 'N', name: 'gas station' });
  T.feat('diner', cx - 2, hy + 1, 1, 1, { face: 'N', name: 'diner' });
  T.feat('carpark', cx - 3, hy + 1, 1, 1, { solid: false, ground: 'paved', name: 'diner car park' });
  T.feat('motel', cx + 4, hy + 1, 1, 1, { face: 'N', name: 'motel' });
  T.feat('carpark', cx + 5, hy + 1, 1, 1, { solid: false, ground: 'paved', name: 'motel car park' });

  T.develop((x, y) => x >= xL && x <= xR && y > ry && y < hy, 1, (x, y) => (Math.abs(x - cx) === 1 && y <= yB ? 'shop' : 'house'), { empty: 0.05 });
  const wr = Math.max(2, Math.round(2 * Math.sqrt(k)));
  T.woods(Math.round(2 * k), Math.round(8 * k), wr); T.woods(1, Math.round(15 * k), wr); T.woods(n - 2, Math.round(15 * k), wr);

  T.poi('power', n - 5, 1); T.poi('water', cx - 4, ry + 2); T.poi('firestation', cx - 1, r1 + 1); T.poi('police', cx + 1, rows[2] ?? yB);
  T.poi('cemetery', xL - 2, yB - 1); T.poi('weather', n - 3, m + 2); T.poi('radio', xL - 3, ry + 1); T.poi('sewage', 3, hy - 2); T.poi('nuclear', n - 4, hy - 3);
  T.fair = [xR + 2, r1 + 1];
  T.infillKind = (x, y) => (Math.abs(x - cx) <= 1 ? 'shop' : 'house');
  T.infillOk = (x, y) => y > ry;
}

/* ---------- 1. SUBURBS: loops and lollipops ---------- */
function townSuburbs(T) {
  const n = T.n, m = T.m, k = n / 27;
  T.name = 'Loops and lollipops';
  const ax = Math.max(3, Math.round(3 * k)), ya = Math.max(6, Math.round(n * 0.3)), xb = n - 5, yb = n - 7, tx = xb - 3;
  const mw = Math.max(3, Math.round(5 * k)), ch = Math.min(ya - 5, 2 + Math.round(k));
  const zMall = T.zone('strip mall', 'shops'), zTrail = T.zone('trailer park', 'trailers'), zLoop = T.zone('the loop', 'houses');
  const zOut = T.zone('outer lots', 'houses'), zWest = T.zone('west fields', 'fields');
  T.zoneOf = (x, y) => (x < ax ? zWest : y < ya && x >= tx ? zTrail : y < ya && x <= ax + mw + 2 ? zMall : x > ax && x <= xb && y >= ya && y <= yb ? zLoop : zOut);

  T.line(ax, 0, ax, n - 1, 'ave');
  T.line(ax, ya, xb, ya, 'road'); T.line(xb, ya, xb, yb, 'road'); T.line(xb, yb, ax, yb, 'road');
  /* lollipops off the outside of the loop */
  const nDepth = Math.max(3, ya - 6);
  for (let x = ax + mw + 4; x <= tx - 2; x += 4) T.stub(x, ya, x, ya - nDepth);
  for (let x = ax + 8; x <= xb - 1; x += 4) T.stub(x, yb, x, Math.min(n - 3, yb + 3));
  for (let y = ya + 3; y <= yb - 5; y += 4) T.stub(xb, y, n - 2, y);
  loopInside(T, ax, ya, xb, yb, m);
  /* the trailer park in the top corner */
  T.line(xb, ya, xb, 2, 'road');
  for (let y = 2; y <= ya - 4; y += 2) T.line(tx, y, n - 2, y, 'road');
  /* the strip mall and its car park on the main road */
  T.feat('carpark', ax + 1, 3, mw + 2, ch, { solid: false, ground: 'paved', name: 'strip mall car park' });
  T.feat('mall', ax + 2, 1, mw, 2, { face: 'S', name: 'strip mall' });
  T.feat('gas', ax + 1, ya - 1, 1, 1, { face: 'W', name: 'gas station' });
  T.placeFeat('diner', 1, 1, ax - 2, 4, { name: 'diner', mask: (x) => x < ax });
  T.feat('church', xb + 1, ya + 1, 1, 1, { face: 'W', name: 'church' });
  const sc = T.placeFeat('school', 3, 2, ax + 2.5, yb + 2.5, { name: 'school', mask: (x, y) => y > yb });
  if (sc) T.placeFeat('pitch', 4, 2, sc.x + 1.5, sc.y + 2.5, { solid: false, name: 'football field', mask: (x, y) => y > yb });
  T.feat('golf', xb + 1, yb - 3, 3, 3, { solid: false, name: 'golf course' });
  T.placeFeat('cemetery', 2, 2, ax - 1.5, ya + 4, { solid: false, name: 'cemetery', mask: (x) => x < ax });

  T.develop((x, y) => x >= tx && y <= ya - 3, 1, () => 'trailer');
  T.develop((x, y) => x > ax && y >= 3, 1, () => 'house', { empty: 0.03 });
  T.woods(n - 3, Math.round(13 * k), 1); T.woods(1, Math.round(22 * k), 2); T.woods(Math.round(14 * k), 1, 2); T.woods(n - 2, n - 2, 2);
  T.lawns.push([ax + 1, ya + 1, xb - 1, yb - 1]);

  T.poi('power', 1, m); T.poi('water', ax + 6, n - 2); T.poi('cemetery', ax - 1, ya + 4); T.poi('police', m, ya - 1);
  T.poi('firestation', ax + 2, yb - 2); T.poi('weather', n - 3, ya - 1); T.poi('sewage', n - 3, n - 3); T.poi('radio', 1, 2); T.poi('nuclear', n - 3, m);
  T.fair = [ax + 3, 3];
}

/* the inside of a loop road (a..c x b..d): dead-end streets in from every side, a smaller loop inside
   when there is room, and the pond and the green in the middle (the middle cell itself stays dry) */
function loopInside(T, a, b, c, d, m) {
  const w = c - a - 1, h = d - b - 1, big = w >= 21 && h >= 19;
  const a2 = a + 7, b2 = b + 7, c2 = c - 7, d2 = d - 7, near = (lo, hi, from, mod) => {
    let best = -1; for (let x = lo; x <= hi; x++) if (((x - from) % 4 + 4) % 4 === mod && (best < 0 || Math.abs(x - m) < Math.abs(best - m))) best = x; return best; };
  const topC = big ? near(a2 + 1, c2 - 1, a + 6, 0) : -1, botC = big ? near(a2 + 1, c2 - 1, a + 4, 0) : -1;
  for (let x = a + 4; x <= c - 3; x += 4) if (x !== topC) T.stub(x, b, x, b + 3);
  for (let x = a + 6; x <= c - 3; x += 4) if (x !== botC) T.stub(x, d, x, d - 3);
  if (h >= 13) {
    for (let y = b + 4; y <= d - 4; y += 4) T.stub(a, y, a + 3, y);
    for (let y = b + 6; y <= d - 4; y += 4) T.stub(c, y, c - 3, y);
  }
  if (big) {
    T.line(a2, b2, c2, b2, 'road'); T.line(c2, b2, c2, d2, 'road'); T.line(c2, d2, a2, d2, 'road'); T.line(a2, d2, a2, b2, 'road');
    T.line(topC, b, topC, b2, 'road', isRoadS); T.line(botC, d, botC, d2, 'road', isRoadS);
    loopInside(T, a2, b2, c2, d2, m);
    return;
  }
  if (c - a >= 11 && d - b >= 11) {
    /* the pond sits west of the middle, the green round it */
    const px0 = a + 5, py0 = b + 5, px1 = Math.min(c - 5, Math.round(m) - 2), py1 = d - 5;
    for (let y = py0; y <= py1; y++) for (let x = px0; x <= px1; x++) if (T.get(x, y) === 'field') T.set(x, y, 'water');
  }
}

/* ---------- 2. DOWNTOWN: a county seat with a courthouse square, on a river ---------- */
function townCourthouse(T) {
  const n = T.n, m = T.m, k = n / 33, vr = T.vr;
  T.name = 'The courthouse square';
  const sx = m + 3, sy = m, xMin = Math.max(6, Math.round(n * 0.3)), xMax = n < 23 ? n - 2 : n - 3;
  const cols = []; for (let x = sx - 3 * Math.floor((sx - xMin) / 3); x <= xMax; x += 3) cols.push(x);
  const rows = []; for (let y = sy - 3 * Math.floor((sy - 2) / 3); y <= n - 3; y += 3) rows.push(y);
  const c0 = cols[0], cL = cols[cols.length - 1], r0 = rows[0], rL = rows[rows.length - 1];
  const wR = n >= 45 ? 3 : n >= 25 ? 2 : 1, fx = (y) => (n >= 29 ? c0 - 4 - (wR - 2) : c0 - 2.5) + Math.sin(y / (4.5 * k)) * 1.2 * k, X0 = (y) => Math.round(fx(y));
  let xw = 99; for (let y = 0; y < n; y++) xw = Math.min(xw, X0(y) - 2);
  const westBank = xw >= 2;
  const zSq = T.zone('courthouse square', 'civic'), zShop = T.zone('shops round the square', 'shops'), zHouse = T.zone('houses', 'houses');
  const zMill = T.zone('mills', 'industry'), zPark = T.zone('riverside park', 'park'), zCountry = T.zone('countryside', 'fields');
  T.zoneOf = (x, y) => { const d = Math.max(Math.abs(x - sx), Math.abs(y - sy)); return d <= 2 ? zSq : x < X0(y) ? zMill : x < c0 ? zPark
    : x <= cL + 1 && y >= r0 - 1 && y <= rL + 1 ? (d <= 7.6 * k ? zShop : zHouse) : zCountry; };

  T.river(fx, wR);
  for (let y = 1; y < n - 1; y++) for (let x = X0(y) + wR; x < Math.min(c0 - 1, X0(y) + wR + 2); x++) if (T.get(x, y) === 'field') T.set(x, y, 'grass');
  for (const x of cols) T.line(x, r0, x, rL, 'road');
  for (const y of rows) T.line(c0, y, cL, y, 'road');
  T.line(0, sy, sx - 3, sy, 'ave'); T.line(sx + 3, sy, n - 1, sy, 'ave');
  const y2 = rows.includes(sy + 9) ? sy + 9 : rows.includes(sy + 6) ? sy + 6 : rL;
  if (westBank) {
    const wy0 = n < 29 ? 2 : Math.max(2, sy - 7), wy1 = n < 29 ? n - 3 : Math.min(n - 3, y2 + 2);
    T.line(xw, wy0, xw, wy1, 'road'); T.line(xw, y2, c0, y2, 'road');
    /* mill lanes off the bank road, every third row */
    for (let y = wy0 + 2; y <= wy1 - 1; y += 3) if (Math.abs(y - sy) > 1 && Math.abs(y - y2) > 1) { T.line(xw, y, 1, y, 'road'); if (X0(y) - 2 > xw) T.line(xw, y, X0(y) - 2, y, 'road'); }
  }
  /* the square: a lawn with the courthouse in it, its steps facing west onto the street at the middle of the map */
  T.rect(sx - 2, sy - 2, 5, 5, 'grass');
  for (const [px, py] of [[sx, sy - 2], [sx, sy + 2], [sx - 2, sy], [sx + 2, sy]]) T.set(px, py, 'paved');
  T.feat('courthouse', sx - 1, sy - 1, 3, 3, { face: 'W', name: 'courthouse' });

  T.placeFeat('school', 2, 2, cL - 1.5, r0 + 1.5, { name: 'school' });
  T.placeFeat('pitch', 3, 2, cL + 2, r0 + 1.5, { solid: false, name: 'football field' });
  T.placeFeat('hospital', 2, 2, cL - 1.5, rL - 4.5, { name: 'hospital' });
  T.placeFeat('church', 1, 1, sx + (vr() < 0.5 ? -4 : 4), sy - 5, { name: 'church' });
  T.placeFeat('church', 1, 1, sx + 5, sy + 5, { name: 'chapel' });
  if (westBank && !T.placeFeat('mill', 2, 3, xw - 1.5, sy - 3, { name: 'mill', mask: (x) => x < xw })) T.placeFeat('mill', 1, 3, xw - 1, sy - 3, { name: 'mill', mask: (x, y) => x < X0(y) });
  if (n >= 25) T.placeFeat('cemetery', 3, 2, cL + 2, 1.5, { solid: false, name: 'cemetery' });
  if (n >= 27) T.placeFeat('carpark', 2, 1, cL - 1, rL - 1.5, { solid: false, ground: 'paved', name: 'hospital car park' });

  if (westBank) T.develop((x, y) => x < X0(y), 1, () => 'ind', { yardTo: 2 });
  T.develop((x, y) => x >= c0 && x <= cL + 1 && y >= r0 - 1 && y <= rL + 1, 1, (x, y) => {
    const d = Math.max(Math.abs(x - sx), Math.abs(y - sy));
    return d <= 4.6 * k ? 'mid' : d <= 7.6 * k ? ((x * 7 + y * 3) % 3 ? 'shop' : 'mid') : 'house'; }, { empty: 0.02 });
  const wr = n >= 29 ? 2 : 1;
  T.woods(n - 2, Math.round(26 * k), wr); T.woods(2, 2, wr); T.woods(Math.round(22 * k), n - 2, wr);

  T.poi('water', n - 3, sy - 4); T.poi('power', westBank ? 1 : c0, sy + 5); T.poi('cemetery', cL + 2, 3); T.poi('firestation', sx - 6, sy + 3);
  T.poi('police', sx + 6, sy - 3); T.poi('weather', n - 3, n - 4); T.poi('sewage', X0(n - 4) + 3, n - 3); T.poi('radio', 2, n - 3); T.poi('nuclear', n - 3, 2);
  T.fair = [c0 + 2, rL + 2];
  T.infillKind = (x, y) => (x < X0(y) ? 'ind' : 'house');
  T.infillOk = (x, y) => Math.max(Math.abs(x - sx), Math.abs(y - sy)) > 2;
}

/* ---------- 3. METRO: a river city, old town on one bank and the new city on the other ---------- */
function townRiverCity(T) {
  const n = T.n, m = T.m, k = n / 39, fixed = T.fixed;
  T.name = 'The river city';
  const wR = n >= 33 ? 3 : 2;
  /* the river's line from the drawing, moved sideways so the embankment road passes the middle cell */
  const bank = n >= 33 ? 1 : 0, base = (y) => 11 * k + 0.36 * y + Math.sin(y / (5.5 * k)) * 2.2 * k, shift = m - wR - bank - Math.round(base(m));
  const fx = (y) => base(y) + shift, X0 = (y) => Math.round(fx(y)), emb = (y) => X0(y) + wR + bank;
  const rows = []; for (let y = m - 4 * Math.floor((m - 3) / 4); y <= n - 4; y += 4) rows.push(y);
  const aves = rows.filter((y) => ((y - m) % 12 + 12) % 12 === 0);
  const yEnd = rows[rows.length - 1];
  const cs = []; for (let x = Math.round(0.59 * n); x <= n - 4; x += 4) cs.push(x);
  const xa = cs.reduce((b, x) => (Math.abs(x - 0.795 * n) < Math.abs(b - 0.795 * n) ? x : b), cs[0]);
  const west = (x, y) => x < X0(y), east = (x, y) => x > X0(y) + wR;
  const zOld = T.zone('old town', 'shops'), zDock = T.zone('docks', 'industry'), zRiver = T.zone('river', 'water');
  const zNew = T.zone('new city', 'offices'), zYard = T.zone('rail yard', 'industry');
  T.zones[zOld].tangle = true; T.zones[zDock].tangle = true;   /* the old street maze: stumps and kinks are meant */
  T.zoneOf = (x, y) => (y >= n - 3 ? zYard : x >= X0(y) - 2 && x < X0(y) && y > 0.53 * n ? zDock : west(x, y) ? zOld : !east(x, y) ? zRiver : zNew);

  T.river(fx, wR);
  /* the railway along the bottom, and a yard track beside it on the east bank */
  const yr = n - 2, ry2 = n - 3, rx2 = Math.max(Math.round(0.69 * n), emb(ry2) + 5);
  const yard = n >= 25;
  T.line(0, yr, n - 1, yr, 'rail'); if (yard) { T.line(rx2, ry2, n - 1, ry2, 'rail'); T.join(rx2, ry2, rx2, yr); }
  /* the old town: a tangle of narrow streets (the game's old street maze), kept clear of the avenues */
  const nearAve = (y) => aves.some((a) => Math.abs(a - y) === 1), gapR = n < 25 ? 0.7 : 0.42, gapC = n < 25 ? 0.65 : 0.4;
  for (let y = 2; y <= n - 4; y += 2) { if (nearAve(y)) continue; for (let x = 1; x <= X0(y) - 2; x++) if (!(x % 2 === 0 && fixed() < gapR)) T.roadCell(x, y); }
  for (let x = 1; x < n; x += 2) for (let y = 2; y <= n - 4; y++) if (x < X0(y) - 1 && !isRoadS(T.get(x, y)) && fixed() > gapC) T.roadCell(x, y);
  /* the new city: the embankment road, big square blocks, a boulevard */
  const ep = []; let ex = emb(0); ep.push([ex, 0]);
  for (let y = 1; y <= yEnd; y++) { const nx = emb(y); ep.push([ex, y]); while (ex !== nx) { ex += Math.sign(nx - ex); ep.push([ex, y]); } }
  T.path(ep, 'road'); T.slants.push(ep);
  for (const y of rows) if (!aves.includes(y)) T.line(emb(y), y, cs[cs.length - 1], y, 'road');
  for (const x of cs) {
    let prev = false;
    for (let y = rows[0]; y <= yEnd; y++) {
      if (x > emb(y)) { T.put(x, y, 'road'); if (prev) T.join(x, y - 1, x, y); prev = true; }
      else { if (prev && isRoadS(T.get(x, y))) T.join(x, y - 1, x, y); if (prev) break; }
    }
  }
  T.line(xa, 0, xa, yEnd, 'ave');
  for (const y of aves) T.line(0, y, n - 1, y, 'ave');
  for (let y = 0; y < n; y++) for (let x = X0(y) + wR; x < emb(y); x++) if (T.get(x, y) === 'field') T.set(x, y, 'grass');

  T.feat('market', Math.max(1, T.S(3)), T.S(15), 3, 3, { solid: false, block: true, ground: 'paved', name: 'old market square' });
  T.placeFeat('courthouse', 1, 1, T.S(6), T.S(13), { name: 'city hall', mask: west });
  T.placeFeat('docks', 1, 3, X0(T.S(26)) - 1, T.S(26), { solid: false, block: true, ground: 'paved', name: 'docks', mask: (x, y) => x >= X0(y) - 2 && x < X0(y) });
  const blocks = [], used = new Set();
  for (let i = 0; i + 1 < cs.length; i++) for (let j = 0; j + 1 < rows.length; j++) {
    const x = cs[i] + 1, y = rows[j] + 1; let ok = cs[i + 1] - cs[i] === 4;
    for (let yy = y; yy < y + 3; yy++) if (x <= emb(yy)) ok = false;
    if (ok) blocks.push([x, y]);
  }
  const pick = (px, py) => { let b = null; for (const q of blocks) if (!used.has(q.join()) && (!b || Math.hypot(q[0] - px, q[1] - py) < Math.hypot(b[0] - px, b[1] - py))) b = q; if (b) used.add(b.join()); return b; };
  let b = pick(0.72 * n, 0.62 * n);
  if (b) { T.feat('stadium', b[0], b[1], 3, 3, { name: 'stadium' }); if (n >= 31) T.placeFeat('carpark', 2, 2, b[0] + 1, b[1] + 4.5, { solid: false, ground: 'paved', name: 'stadium car park', mask: east }); }
  b = pick(0.85 * n, 0.13 * n); if (b) T.feat('campus', b[0], b[1], 3, 3, { name: 'university' });
  b = pick(0.85 * n, 0.33 * n);
  let park = null;
  if (b) { const two = blocks.some((q) => q[0] === b[0] && q[1] === b[1] + 4) && !used.has([b[0], b[1] + 4].join()) && !aves.includes(b[1] + 3); if (two) used.add([b[0], b[1] + 4].join()); park = [b[0], b[1], b[0] + 2, b[1] + (two ? 6 : 2)]; T.rect(b[0], b[1], 3, two ? 7 : 3, 'grass'); }
  T.placeFeat('hospital', 1, 1, 0.72 * n, 0.13 * n, { name: 'hospital', mask: east });
  T.placeFeat('church', 1, 1, T.S(9), T.S(30), { name: 'church', mask: west });
  railFeat(T, 'depot', 3, 1, rx2 - 2, ry2, { name: 'central station', mask: east });

  T.develop((x, y) => west(x, y) && y <= n - 3, 1, (x, y) => (x >= X0(y) - 2 && y > 0.53 * n ? 'ind' : (x + y * 3) % 5 ? 'shop' : 'mid'));
  T.develop((x, y) => east(x, y) && y <= (yard ? n - 4 : n - 3), 1, (x, y) => {
    const d = Math.hypot(x - 0.744 * n, y - 0.436 * n);
    return y >= 0.82 * n && x >= 0.72 * n ? 'ind' : d < 7 * k ? 'tower' : d < 12 * k ? 'mid' : 'house'; }, { empty: yard ? 0.03 : 0 });

  T.poi('power', n - 3, 0.85 * n); T.poi('water', 0.85 * n, 0.74 * n); T.poi('radio', 2, 1); T.poi('firestation', T.S(8), T.S(10));
  T.poi('police', 0.77 * n, 0.36 * n); T.poi('cemetery', T.S(3), T.S(33)); T.poi('sewage', X0(n - 5) - 2, n - 5); T.poi('nuclear', n - 3, 2); T.poi('weather', 0.62 * n, 2);
  T.fair = [0.92 * n, 0.54 * n];
  T.infillKind = (x, y) => (west(x, y) ? 'shop' : 'house');
  T.infillOk = (x, y) => !(park && x >= park[0] - 1 && x <= park[2] + 1 && y >= park[1] - 1 && y <= park[3] + 1);
}

/* ---------- 4. MEGACITY: ring roads round a centre, on a bay ---------- */
function ringQuarter(R, cut) {
  /* one quarter of a ring, from (R, 0) to (0, R): down the side, a staircase across the cut corner, along the bottom */
  const q = [];
  for (let dy = 0; dy <= cut; dy++) q.push([R, dy]);
  for (let i = 0; i < R - cut; i++) { q.push([R - i, cut + i + 1]); q.push([R - i - 1, cut + i + 1]); }
  for (let dx = cut - 1; dx >= 0; dx--) q.push([dx, R]);
  return q;
}
function townRing(T) {
  const n = T.n, C = T.m, k = n / 47;
  T.name = 'The ring city';
  const sea = (x, y) => x + y + Math.sin((x - y) / (5 * k)) * 1.5 * k >= 1.51 * n, nearSea = (x, y) => sea(x + 2, y + 2);
  const R1 = Math.max(4, Math.round(5 * k)), R3 = Math.min(C - 2, Math.max(R1 + 4, Math.round(19 * k)));
  const R2 = R3 - R1 >= 8 ? Math.round((R1 + R3) / 2) : 0, mid = R2 || R3;
  const A = (x, y) => [Math.abs(x - C), Math.abs(y - C)];
  const D = (x, y) => { const [dx, dy] = A(x, y); return Math.max(dx, dy, (dx + dy) / 1.667); };
  const inPark = (x, y) => x < C - 1 && y < C - 1 && D(x, y) > R1 + 0.6 && D(x, y) < mid - 0.6;
  const zC = T.zone('the centre', 'civic'), zT = T.zone('towers', 'towers'), zPark = T.zone('great park', 'park'), zIn = T.zone('inner rings', 'offices');
  const zOut = T.zone('outer ring', 'houses'), zPort = T.zone('port', 'industry'), zBay = T.zone('bay', 'water'), zCountry = T.zone('countryside', 'fields');
  T.zoneOf = (x, y) => { const d = D(x, y); return sea(x, y) ? zBay : d <= 2.5 ? zC : d < R1 + 0.5 ? zT : inPark(x, y) ? zPark : d < mid + 0.5 ? zIn
    : x + y > 1.34 * n ? zPort : d < R3 + 1.5 ? zOut : zCountry; };

  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (sea(x, y)) T.set(x, y, 'water');
  /* streets run in towards the centre between the first two rings, and make an ordinary grid further out */
  for (let y = 2; y < n - 2; y++) for (let x = 2; x < n - 2; x++) {
    if (T.get(x, y) !== 'field' || nearSea(x, y)) continue;
    const d = D(x, y), [dx, dy] = A(x, y);
    if (d > R1 && d < mid) { if ((dy > dx && (x - C) % 3 === 0) || (dx >= dy && (y - C) % 3 === 0)) T.roadCell(x, y); }
    else if (R2 && d >= R2 && d < R3) { if ((x - C) % 4 === 0 || (y - C) % 4 === 0) T.roadCell(x, y); }
  }
  /* the rings: four straight sides and four cut corners (staircases of cells, drawn as one slanted road) */
  const rings = [[2, 'road', 1], [R1, 'ave', 2]]; if (R2) rings.push([R2, 'ave', 3]); rings.push([R3, 'hwy', 4]);
  const dry = (x, y) => !sea(x, y) && !nearSea(x, y);
  for (const [R, c, g] of rings) {
    const S0 = Math.round(1.667 * R), cut = S0 - R, q = ringQuarter(R, cut), loop = [];
    q.forEach(([a, b]) => loop.push([C + a, C + b]));
    q.slice().reverse().forEach(([a, b], i) => i && loop.push([C - a, C + b]));
    q.forEach(([a, b], i) => i && loop.push([C - a, C - b]));
    q.slice().reverse().forEach(([a, b], i) => i && loop.push([C + a, C - b]));
    T.path(loop, c, g, dry);
    if (R >= 5 && R - cut >= 2) for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const cells = q.slice(cut, cut + 2 * (R - cut) + 1).map(([a, b]) => [C + sx * a, C + sy * b]);
      if (cells.every(([x, y]) => dry(x, y))) T.diags.push({ cells, rank: RANKS[c] });
    }
  }
  T.line(C, 0, C, n - 1, 'ave', (o) => o === 'water'); T.line(0, C, n - 1, C, 'ave', (o) => o === 'water');
  /* the great park takes the north-west quarter between the rings, with a pond */
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (inPark(x, y) && !T.grp[y * n + x] && T.get(x, y) !== 'water') T.set(x, y, 'grass');
  const pc = C - Math.round(0.75 * mid);
  for (let y = pc - 1; y < pc + 1; y++) for (let x = pc - 1; x < pc + 2; x++) if (T.get(x, y) === 'grass') T.set(x, y, 'water');
  /* the plaza: the tall tower stands just north of the middle, the middle cell is the paved plaza at its foot */
  T.rect(C - 1, C - 1, 3, 3, 'paved');
  T.feat('centretower', C, C - 1, 1, 1, { face: 'S', name: 'centre tower' });

  T.placeFeat('stadium', 3, 3, C - 15 * k, C + 9 * k, { name: 'stadium' });
  if (n >= 31) T.placeFeat('carpark', 3, 2, C - 15 * k, C + 12 * k, { solid: false, ground: 'paved', name: 'stadium car park' });
  T.placeFeat('campus', 3, 3, C + 9 * k, C - 15 * k, { name: 'university' });
  T.placeFeat('port', 4, 2, C + 15 * k, C + 5 * k, { name: 'port' });
  T.placeFeat('docks', 3, 2, C + 5 * k, C + 16 * k, { solid: false, block: true, ground: 'paved', name: 'container yard' });
  T.placeFeat('hospital', 1, 1, C - 2 * k, C - 20 * k, { name: 'hospital' });
  T.placeFeat('church', 1, 1, C - 7 * k, C + 5 * k, { name: 'cathedral' });
  T.placeFeat('courthouse', 1, 1, C + 4 * k, C - 7 * k, { name: 'parliament' });

  T.develop((x, y) => D(x, y) < R3 + 1.5 && !sea(x + 1, y + 1), 1, (x, y) => {
    const d = D(x, y);
    return x + y > 1.34 * n ? 'ind' : d < R1 + 0.5 ? 'tower' : d < (R1 + mid) / 2 ? ((x + y) % 3 ? 'tower' : 'mid') : d < mid + 0.5 ? 'mid' : 'house'; }, { empty: 0.02 });
  const wr = Math.max(1, Math.round(3 * Math.min(1, k)));
  T.woods(3, 3, wr); T.woods(3, n - 5, wr); T.woods(n - 4, 3, Math.max(1, wr - 1));

  T.poi('nuclear', C + 18 * k, C - 14 * k); T.poi('water', 3, C - 2 * k); T.poi('radio', 6 * k, 9 * k); T.poi('power', C + 12 * k, C + 9 * k);
  T.poi('cemetery', C - 17 * k, C - 4 * k); T.poi('firestation', C + 7 * k, C + 3 * k); T.poi('police', C - 4 * k, C + 7 * k);
  T.poi('sewage', C + 2 * k, C + 19 * k); T.poi('weather', C + 19 * k, C - 2 * k);
  T.fair = [C - 4 * k, C + 17 * k];
  T.infillKind = (x, y) => (D(x, y) < mid ? 'mid' : 'house');
  T.infillOk = (x, y) => !inPark(x, y);
}

/* ---------- 5. THE SPRAWL: a freeway, a mall, subdivisions and an airport ---------- */
function pod(T, x0, y0, x1, y1, gate) {
  /* a subdivision: a collector loop with dead-end streets off both sides, houses all along, one gate road out */
  const a = x0 + 3, b = y0 + 3, c = x1 - 3, d = y1 - 3, gx = Math.floor((x0 + x1) / 2);
  if (c - a < 4 || d - b < 4) {
    const ys = gate === 'S' ? y1 + 1 : y0 - 1, ye = gate === 'S' ? Math.max(y0 + 1, Math.round((y0 + y1) / 2)) : Math.min(y1 - 1, Math.round((y0 + y1) / 2));
    if (Math.abs(ye - ys) >= 2) T.stub(gx, ys, gx, ye);
  } else {
    T.line(a, b, c, b, 'road'); T.line(c, b, c, d, 'road'); T.line(c, d, a, d, 'road'); T.line(a, d, a, b, 'road');
    let q = 0;
    for (let x = a + 3; x <= c - 3; x += 4, q++) {
      if (q % 2) T.stub(x, b, x, b + 3); else if (b - 1 > y0 + 1) T.stub(x, b, x, y0 + 1);
      if (q % 2) { if (d + 1 < y1 - 1) T.stub(x, d, x, y1 - 1); } else T.stub(x, d, x, d - 3);
    }
    q = 0;
    for (let y = b + 3; y <= d - 3; y += 4, q++) {
      if (q % 2) { if (a - 1 > x0 + 1) T.stub(a, y, x0 + 1, y); } else T.stub(a, y, a + 3, y);
      if (q % 2) T.stub(c, y, c - 3, y); else if (c + 1 < x1 - 1) T.stub(c, y, x1 - 1, y);
    }
    if (gate === 'S') T.line(gx, d, gx, y1 + 1, 'road', isRoadS); else T.line(gx, b, gx, y0 - 1, 'road', isRoadS);
    if (c - a >= 11 && d - b >= 11) T.rect(a + 5, b + 5, c - a - 9, d - b - 9, 'water');
  }
  T.develop((x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, 1, () => 'house', { empty: 0.03 });
}
function townSprawl(T) {
  const n = T.n, m = T.m, sc = (v) => Math.round(v * (n - 1) / 56);
  T.name = 'Freeway sprawl';
  const fy = m - 1, A1 = sc(14), A2 = sc(29), A3 = sc(44), R1 = sc(13), R2 = sc(42);
  const zones = {}, zn = (key, name, kind) => { zones[key] = T.zone(name, kind); };
  zn('old', 'old town', 'shops'); zn('mall', 'mall', 'shops'); zn('trail', 'trailer park', 'trailers'); zn('golf', 'country club', 'park');
  zn('res', 'reservoir', 'water'); zn('ind', 'rail yards', 'industry'); zn('air', 'airport', 'airport'); zn('farm', 'last farm', 'fields');
  zn('fwy', 'freeway', 'road'); zn('cem', 'cemetery woods', 'fields');
  for (let i = 1; i <= 6; i++) zn('p' + i, 'pod ' + i, 'houses');
  T.zoneOf = (x, y) => {
    if (y === fy || y === fy + 1) return zones.fwy;
    const col = x < A1 ? 0 : x < A2 ? 1 : x < A3 ? 2 : 3, band = y < R1 ? 0 : y < fy ? 1 : y < R2 ? 2 : 3;
    return [[zones.old, zones.p1, zones.p2, zones.golf], [zones.res, zones.p3, zones.mall, zones.trail], [zones.ind, zones.p4, zones.p6, zones.farm], [zones.cem, zones.p5, zones.air, zones.air]][band][col];
  };

  /* the freeway: two carriageways side by side, joined only at the three junctions */
  T.line(0, fy, n - 1, fy, 'hwy'); T.line(0, fy + 1, n - 1, fy + 1, 'hwy');
  for (let x = 0; x < n; x++) if (x !== A1 && x !== A2 && x !== A3) T.noJoin(x, fy, 2);
  T.line(A1, 0, A1, n - 1, 'ave'); T.line(A2, 0, A2, n - 1, 'ave');
  const airport = R2 + 10 <= n - 2 && n - 3 - (A2 + 2) >= 12;
  T.line(A3, 0, A3, airport ? R2 + 5 : n - 1, 'ave');
  T.line(0, R1, n - 1, R1, 'ave'); T.line(0, R2, n - 1, R2, 'ave');
  /* (on the smallest maps only the middle junction has its loops: there is no room under the others) */
  for (const x of (n < 25 ? [A2] : [A1, A2, A3])) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.ramps.push({ x: x + sx * 1.3, y: fy + 0.5 + sy * 1.4, r: 0.95 });
  /* nothing is built under the ramps' loops: those cells stay grass (roads may pass) */
  T.rampM = rampMask(n, T.ramps);
  for (let i = 0; i < n * n; i++) if (T.rampM[i]) { if (!isRoadS(T.g[i])) T.g[i] = 'grass'; T.featAt[i] = RAMP; }

  /* the old town it grew from, in the top left corner */
  const xs = [], ys = []; for (let x = 2; x <= A1 - 3; x += 3) xs.push(x); for (let y = 2; y <= R1 - 3; y += 3) ys.push(y);
  const xm = xs.length ? xs[Math.floor(xs.length / 2)] : -9;
  if (xs.length && ys.length) {
    for (const y of ys) T.line(xs[0], y, A1, y, 'road');
    for (const x of xs) T.line(x, ys[0], x, R1, x === xm ? 'ave' : 'road');
    T.placeFeat('church', 1, 1, sc(5), sc(5), { name: 'church' });
    T.placeFeat('courthouse', 1, 1, sc(9), sc(3), { name: 'town hall' });
  }
  /* six subdivisions */
  pod(T, A1 + 1, 0, A2 - 1, R1 - 1, 'S'); pod(T, A2 + 1, 0, A3 - 1, R1 - 1, 'S'); pod(T, A1 + 1, R1 + 1, A2 - 1, fy - 1, 'N');
  pod(T, A1 + 1, fy + 2, A2 - 1, R2 - 1, 'S'); pod(T, A1 + 1, R2 + 1, A2 - 1, n - 1, 'N'); pod(T, A2 + 1, fy + 2, A3 - 1, R2 - 1, 'S');
  /* the mall in a sea of parking */
  const bx0 = A2 + 1, bx1 = A3 - 1, by0 = R1 + 1, by1 = fy - 1, bw = bx1 - bx0 + 1;
  if (bw >= 9 && by1 - by0 >= 7) {
    T.line(A2, by1 - 2, A3, by1 - 2, 'road');
    T.feat('carpark', bx0, by0, bw, by1 - 2 - by0, { solid: false, ground: 'paved', name: 'mall car park' });
    const mwid = Math.max(3, Math.round(bw * 0.57));
    T.feat('mall', bx0 + Math.round((bw - mwid) / 2), by0 + 1, mwid, 3, { face: 'S', name: 'mall' });
    if (by1 - by0 >= 10) { T.feat('cinema', bx0 + 2, by1 - 5, 3, 3, { face: 'N', name: 'cinema' }); T.feat('warehouse', bx1 - 5, by1 - 4, 4, 2, { face: 'N', name: 'big box store' }); }
  } else T.placeFeat('mall', 3, 2, (bx0 + bx1) / 2, (by0 + by1) / 2, { name: 'mall' });
  /* the trailer park beside it */
  const tx = A3 + 2, trows = []; for (let y = R1 + 3; y <= fy - 3; y += 3) trows.push(y);
  if (n - 2 - tx >= 3 && trows.length) {
    T.line(tx, trows[0], tx, trows[trows.length - 1], 'road');
    for (const y of trows) T.line(tx, y, n - 2, y, 'road');
    const ymid = trows[Math.floor(trows.length / 2)]; T.line(A3, ymid, tx, ymid, 'road');
  }
  T.develop((x, y) => x > A3 && y > R1 && y < fy, 1, () => 'trailer');
  /* the country club, the reservoir with the power plant by it */
  const golf = n - 3 - (A3 + 2) >= 2 && R1 - 4 >= 2;
  if (golf) T.feat('golf', A3 + 2, 2, n - 2 - (A3 + 2), R1 - 4, { solid: false, name: 'country club' });
  const rw = A1 - 6, rh = Math.min(rw, fy - 4 - (R1 + 3));
  if (rw >= 2 && rh >= 2) T.feat('reservoir', 2, R1 + 3, rw, rh, { solid: false, ground: 'water', name: 'reservoir' });
  T.stub(A1, fy - 3, Math.max(2, A1 - 4), fy - 3);
  /* warehouses on a rail spur */
  T.line(0, fy + 4, A1 - 1, fy + 4, 'rail');
  for (let y = fy + 6; y <= R2 - 3; y += 4) T.line(2, y, A1, y, 'road');
  if (fy + 6 <= R2 - 3) for (let x = 2; x <= A1 - 4; x += 6) T.line(x, fy + 6, x, R2, 'road');
  T.placeFeat('warehouse', 2, 1, sc(5), fy + 3, { name: 'factory', mask: (x, y) => x < A1 && y > fy + 1 });
  /* the school, the last farm */
  T.line(A3, fy + 6, A3 + 2, fy + 6, 'road');
  const sch = T.placeFeat('school', 3, 2, A3 + 4, fy + 5.5, { name: 'school', mask: (x, y) => x > A3 && y > fy + 1 && y < R2 });
  if (sch) T.placeFeat('pitch', 4, 2, sch.x + 1.5, sch.y + 2.5, { solid: false, name: 'football field', mask: (x, y) => x > A3 && y < R2 });
  T.placeFeat('farm', 3, 2, sc(51), sc(37), { solid: false, block: true, ground: 'paved', name: 'last farm', mask: (x, y) => x > A3 && y > fy + 1 && y < R2 });
  /* the airport */
  if (airport) {
    T.line(A2, R2 + 5, n - 3, R2 + 5, 'road');
    T.feat('terminal', A3 - 5, R2 + 3, 5, 2, { face: 'S', name: 'airport terminal' });
    T.feat('carpark', A3 + 1, R2 + 3, 4, 2, { solid: false, ground: 'paved', name: 'airport car park' });
    if (A3 + 8 <= n - 2) T.feat('hangar', A3 + 6, R2 + 3, 3, 2, { face: 'S', name: 'hangar' });
    T.feat('runway', A2 + 2, R2 + 8, n - 3 - (A2 + 2) + 1, 2, { solid: false, ground: 'paved', name: 'runway' });
  } else T.placeFeat('terminal', 3, 2, (A2 + n) / 2, (R2 + n) / 2, { name: 'airport terminal' });
  T.placeFeat('cemetery', 3, 3, sc(8), sc(46), { solid: false, name: 'cemetery', mask: (x, y) => x < A1 && y > R2 });
  T.placeFeat('motel', 1, 1, A2 - 1, R2 + 1, { name: 'motel' });
  T.placeFeat('diner', 1, 1, A1 + 1, fy - 1, { name: 'diner' });

  if (xs.length) T.develop((x, y) => x < A1 && y < R1, 1, (x, y) => (Math.abs(x - xm) <= 1 ? 'shop' : (x + y) % 4 ? 'house' : 'mid'));
  T.develop((x, y) => x < A1 && y > fy + 1 && y < R2, 1, () => 'ind');
  T.woods(sc(6), sc(50), Math.max(2, sc(4))); T.woods(sc(53), sc(53), 2); T.woods(1, sc(44), 2); T.woods(sc(52), sc(30), 2);

  T.poi('power', A1 - 4, fy - 3); T.poi('water', sc(11), sc(11)); T.poi('nuclear', sc(53), sc(52)); T.poi('cemetery', sc(9), sc(47));
  T.poi('sewage', sc(3), sc(40)); T.poi('firestation', sc(31), sc(20)); T.poi('police', sc(7), sc(8)); T.poi('radio', sc(55), sc(2)); T.poi('weather', sc(50), sc(40));
  T.fair = [sc(51), sc(38)];
  T.infillKind = (x, y) => (x < A1 && y < R1 ? 'shop' : x < A1 && y > fy && y < R2 ? 'ind' : 'house');
  T.infillOk = (x, y) => !(golf && x > A3 && y < R1);
}

const LEVELS = [
  { n0: 21, gen: townRailroad },
  { n0: 27, gen: townSuburbs },
  { n0: 33, gen: townCourthouse },
  { n0: 39, gen: townRiverCity },
  { n0: 47, gen: townRing },
  { n0: 57, gen: townSprawl },
];

/* ======================================================================================================
   From sketch to plan, and the repairs that make every plan keep the rules
   ====================================================================================================== */
function finish(T) {
  const n = T.n, c = n * n, m = T.m;
  const P = {
    n, level: T.level, seed: T.seed, name: T.name,
    kind: new Uint8Array(c), rank: new Uint8Array(c), conn: new Uint8Array(c), bridge: new Uint8Array(c), zone: new Uint8Array(c),
    zones: T.zones, feats: T.feats.map((f) => ({ ...f })), pois: [], fair: null, diags: T.diags, bulbs: T.bulbs, ramps: T.ramps,
    exits: [], start: { x: m, y: m }, flip: 0, parking: [],
    grp: T.grp, nojoin: T.nojoin, featAt: T.featAt, builtMin: BUILT_MIN[T.level],
  };
  /* exits: a road or track that runs into the outer ring carries on out of town */
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (x > 0 && y > 0 && x < n - 1 && y < n - 1) continue;
    if ((x === 0 || x === n - 1) && (y === 0 || y === n - 1)) continue;
    const d = y === 0 ? 0 : x === n - 1 ? 1 : y === n - 1 ? 2 : 3, ix = x - DX[d], iy = y - DY[d], o = T.get(x, y), q = T.get(ix, iy);
    if ((isRoadS(o) && isRoadS(q)) || (o === 'rail' && q === 'rail')) P.exits.push({ x: ix, y: iy, dir: LETTER[d] });
  }
  for (let i = 0; i < c; i++) {
    const x = i % n, y = (i / n) | 0;
    if (x === 0 || y === 0 || x === n - 1 || y === n - 1) { T.g[i] = 'edge'; T.featAt[i] = -1; }
    P.kind[i] = KIND[T.g[i]]; P.rank[i] = RANKS[T.g[i]] || 0;
  }
  P.rampM = T.rampM;
  for (let i = 0; i < c; i++) { const x = i % n, y = (i / n) | 0; P.zone[i] = P.kind[i] === K.EDGE ? 0 : T.zoneOf(x, y) || 0; }
  /* links */
  for (let i = 0; i < c; i++) {
    const k = P.kind[i]; if (k !== K.ROAD && k !== K.RAIL) continue;
    const x = i % n, y = (i / n) | 0;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
      const j = ny * n + nx; if (P.kind[j] !== k) continue;
      const drawn = (T.link[i] & BIT[d]) && (T.link[j] & OPP[d]), auto = k === K.ROAD && (T.auto[i] || T.auto[j]);
      if ((drawn || auto) && !T.nojoin.has(i * 4 + d)) P.conn[i] |= BIT[d];
    }
  }
  for (let i = 0; i < c; i++) if (T.wet[i] && (P.kind[i] === K.ROAD || P.kind[i] === K.RAIL)) P.bridge[i] = 1;

  split2x2(P);
  deadEnds(P, true);
  for (let round = 0; round < 5; round++) {
    infill(P, T);
    fixFaces(P);
    repair(P);
    yards(P);
    if (count(P, isBuilt) >= Math.ceil((P.builtMin + 0.015) * c)) break;
  }
  for (const [x0, y0, x1, y1] of T.lawns) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * n + x; if (P.kind[i] === K.FIELD && P.featAt[i] < 0) P.kind[i] = K.GRASS; }
  fixMiddle(P);
  repair(P);
  placePois(P, T);
  infill(P, T); repair(P); yards(P);
  for (let i = 0; i < c; i++) { const x = i % n, y = (i / n) | 0; P.zone[i] = P.kind[i] === K.EDGE ? 0 : T.zoneOf(x, y) || 0; }
  split2x2(P);
  deadEnds(P, true); repairOpen(P);
  if (P.rampM) for (let i = 0; i < c; i++) if (P.rampM[i] && P.kind[i] !== K.ROAD && P.kind[i] !== K.GRASS) setKind(P, i, K.GRASS);
  for (const cells of T.slants) for (const run of chordRuns(cells, 2)) P.diags.push({ cells: run, rank: 1 });
  tidyLists(P); addSlants(P);
  return P;
}

/* dead ends: outside the old town tangle a dead-end street is joined on to another road (when canJoin), taken
   up when it is a one-cell stump, or kept as a cul-de-sac (a bulb). A main road or highway never ends in one
   except where it leaves the map: one that would is turned into a quiet street back to its last junction. */
function deadEnds(P, canJoin) {
  const n = P.n, c = n * n, m = (n - 1) / 2, exits = new Set(P.exits.map((e) => e.y * n + e.x)), bulbs = new Set(P.bulbs.map(([x, y]) => y * n + x));
  for (let i = 0; i < c; i++) {
    if (P.kind[i] !== K.ROAD || bits(P.conn[i]) !== 1 || exits.has(i) || tangleAt(P.zones, P.zone, i)) continue;
    if (bulbs.has(i) && P.rank[i] === 1) continue;
    const spur = [i]; let j = i, prev = -1;
    for (let g = 0; g < c; g++) {
      let nx = -1; for (let d = 0; d < 4; d++) if (P.conn[j] & BIT[d]) { const q = j + DY[d] * n + DX[d]; if (q !== prev) nx = q; }
      if (nx < 0 || bits(P.conn[nx]) !== 2) break;
      prev = j; j = nx; spur.push(j);
    }
    if (canJoin && joinOn(P, i, new Set(spur))) continue;
    const x = i % n, y = (i / n) | 0;
    let featNext = false; for (let d = 0; d < 4; d++) if (inside(P, x + DX[d], y + DY[d]) && P.kind[(y + DY[d]) * n + x + DX[d]] === K.FEAT) featNext = true;
    if (spur.length === 1 && !featNext && !(x === m && y === m)) { setKind(P, i, P.rampM && P.rampM[i] ? K.GRASS : K.PAVED); continue; }
    for (const s of spur) P.rank[s] = 1;
    if (!bulbs.has(i)) { P.bulbs.push([x, y]); bulbs.add(i); }
  }
}
/* join a dead end to a road beside it, or lay up to two cells of street to the nearest other road */
function joinOn(P, i, spur) {
  const n = P.n, x = i % n, y = (i / n) | 0, isGoal = (j) => P.kind[j] === K.ROAD && !spur.has(j) && P.rank[j] < 3;
  /* no 2 x 2 square of road cells round a joined cell: that is a blob or two streets side by side */
  const sq = (a, b) => a >= 0 && b >= 0 && a + 1 < n && b + 1 < n && [b * n + a, b * n + a + 1, (b + 1) * n + a, (b + 1) * n + a + 1].every((q) => P.kind[q] === K.ROAD);
  const fusedAt = (q) => { const a = q % n, b = (q / n) | 0; return sq(a, b) || sq(a - 1, b) || sq(a, b - 1) || sq(a - 1, b - 1); };
  for (let d = 0; d < 4; d++) {
    if (!inside(P, x + DX[d], y + DY[d])) continue;
    const j = (y + DY[d]) * n + x + DX[d]; if (!isGoal(j) || linked(P, i, j)) continue;
    linkCells(P, i, j); if (fusedAt(i) || fusedAt(j)) { unlinkCells(P, i, j); continue; }
    return true;
  }
  const cost = (j) => { if (P.featAt[j] >= 0) return -1; const k = P.kind[j]; return k === K.FIELD || k === K.GRASS || k === K.PAVED ? 1 : k === K.WOODS ? 2 : isBld(k) ? 3 : -1; };
  const r = search(P, [i], cost, isGoal, 2);
  if (!r || !r.path.length) return false;
  const saved = r.path.map((q) => [q, P.kind[q]]);
  let prev = i;
  for (const q of r.path) { setKind(P, q, K.ROAD); P.rank[q] = 1; linkCells(P, prev, q); prev = q; }
  linkCells(P, prev, r.dst);
  if ([i, r.dst, ...r.path].some(fusedAt)) {
    unlinkCells(P, prev, r.dst);
    for (const [q, k] of saved) setKind(P, q, k);
    P.conn[i] = 0; for (let d = 0; d < 4; d++) { const j = (y + DY[d]) * n + x + DX[d]; if (inside(P, x + DX[d], y + DY[d]) && P.kind[j] === K.ROAD && (P.conn[j] & OPP[d])) P.conn[i] |= BIT[d]; }
    return false;
  }
  return true;
}
/* staircase streets not yet listed become diags */
function addSlants(P) {
  const n = P.n, have = new Set();
  for (const dg of P.diags) for (const [x, y] of dg.cells) have.add(y * n + x);
  for (const run of stairRuns(n, P.kind, P.conn, (i) => tangleAt(P.zones, P.zone, i))) {
    if (run.slice(1, -1).every((i) => have.has(i))) continue;
    P.diags.push({ cells: run.map((i) => [i % n, (i / n) | 0]), rank: P.rank[run[1]] || 1 });
    for (const i of run) have.add(i);
  }
}

const count = (P, f) => { let s = 0; for (let i = 0; i < P.kind.length; i++) if (f(P.kind[i])) s++; return s; };
const inside = (P, x, y) => x >= 0 && y >= 0 && x < P.n && y < P.n;

function unlinkAll(P, i) {
  const n = P.n, x = i % n, y = (i / n) | 0;
  for (let d = 0; d < 4; d++) if (P.conn[i] & BIT[d]) { const j = (y + DY[d]) * n + x + DX[d]; P.conn[j] &= ~OPP[d]; }
  P.conn[i] = 0;
}
function setKind(P, i, k) {
  if (P.kind[i] === k) return;
  if (P.kind[i] === K.ROAD || P.kind[i] === K.RAIL) unlinkAll(P, i);
  P.kind[i] = k; if (k !== K.ROAD) P.rank[i] = 0; if (k !== K.ROAD && k !== K.RAIL) P.bridge[i] = 0;
}
function linkCells(P, i, j) {
  const n = P.n, d = dirOf((j % n) - (i % n), ((j / n) | 0) - ((i / n) | 0)); if (d < 0) return;
  P.conn[i] |= BIT[d]; P.conn[j] |= OPP[d];
}
function unlinkCells(P, i, j) {
  const n = P.n, d = dirOf((j % n) - (i % n), ((j / n) | 0) - ((i / n) | 0)); if (d < 0) return;
  P.conn[i] &= ~BIT[d]; P.conn[j] &= ~OPP[d];
}
const linked = (P, i, j) => { const n = P.n, d = dirOf((j % n) - (i % n), ((j / n) | 0) - ((i / n) | 0)); return d >= 0 && !!(P.conn[i] & BIT[d]); };

/* a 2 x 2 square of road cells whose four links are all joined: a fused blob, not two roads */
function fused(P, x, y) {
  const n = P.n; if (x < 0 || y < 0 || x + 1 >= n || y + 1 >= n) return false;
  const a = y * n + x, b = a + 1, c = a + n, d = c + 1;
  if (P.kind[a] !== K.ROAD || P.kind[b] !== K.ROAD || P.kind[c] !== K.ROAD || P.kind[d] !== K.ROAD) return false;
  return linked(P, a, b) && linked(P, c, d) && linked(P, a, c) && linked(P, b, d);
}
function split2x2(P) {
  const n = P.n;
  for (let y = 0; y + 1 < n; y++) for (let x = 0; x + 1 < n; x++) {
    if (!fused(P, x, y)) continue;
    const a = y * n + x, b = a + 1, c = a + n, d = c + 1;
    let best = null, bs = 1e9;
    for (const [i, j] of [[a, c], [b, d], [a, b], [c, d]]) {
      const s = (P.grp[i] !== P.grp[j] ? 0 : 10) + (P.rank[i] !== P.rank[j] ? 0 : 5) + (bits(P.conn[i]) + bits(P.conn[j]));
      if (s < bs) { bs = s; best = [i, j]; }
    }
    unlinkCells(P, best[0], best[1]);
  }
}

/* cheapest way from a set of cells to any goal cell through cells that cost(i) > 0 lets us cross */
function search(P, sources, cost, goal, maxLen = 1e9) {
  const n = P.n, c = n * n, dist = new Float64Array(c).fill(Infinity), from = new Int32Array(c).fill(-1), src = new Uint8Array(c), h = new Heap();
  for (const s of sources) { src[s] = 1; dist[s] = 0; h.push(0, s); }
  while (h.size) {
    const [dd, i] = h.pop(); if (dd > dist[i]) continue;
    const x = i % n, y = (i / n) | 0;
    for (let q = 0; q < 4; q++) {
      const nx = x + DX[q], ny = y + DY[q]; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
      const j = ny * n + nx; if (src[j]) continue;
      if (goal(j)) { const path = []; let t = i; while (!src[t]) { path.push(t); t = from[t]; } path.reverse(); if (path.length > maxLen) return null; return { src: t, path, dst: j }; }
      const w = cost(j); if (w < 0) continue;
      const nd = dd + w; if (nd < dist[j]) { dist[j] = nd; from[j] = i; h.push(nd, j); }
    }
  }
  return null;
}

function components(P, isMember, step) {
  const n = P.n, c = n * n, comp = new Int32Array(c).fill(-1), sizes = [], stack = [];
  for (let s = 0; s < c; s++) {
    if (comp[s] >= 0 || !isMember(s)) continue;
    const id = sizes.length; let size = 0; comp[s] = id; stack.push(s);
    while (stack.length) {
      const i = stack.pop(); size++; const x = i % n, y = (i / n) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const j = ny * n + nx; if (comp[j] >= 0 || !isMember(j) || !step(i, j, d)) continue;
        comp[j] = id; stack.push(j);
      }
    }
    sizes.push(size);
  }
  return { comp, sizes };
}
const roadComps = (P) => components(P, (i) => P.kind[i] === K.ROAD, (i, j, d) => !!(P.conn[i] & BIT[d]));
const openComps = (P) => components(P, (i) => OPEN(P.kind[i]), () => true);

/* every road joined into one network: join a loose piece to a road beside it, or lay a short street to one, or take it up */
function repairRoads(P) {
  const n = P.n;
  for (let guard = 0; guard < 400; guard++) {
    const { comp, sizes } = roadComps(P); if (sizes.length <= 1) return;
    let main = 0; for (let i = 1; i < sizes.length; i++) if (sizes[i] > sizes[main]) main = i;
    let ci = -1; for (let i = 0; i < sizes.length; i++) if (i !== main && (ci < 0 || sizes[i] < sizes[ci])) ci = i;
    const cells = []; for (let i = 0; i < comp.length; i++) if (comp[i] === ci) cells.push(i);
    let done = false;
    for (const i of cells) {
      const x = i % n, y = (i / n) | 0;
      for (let d = 0; d < 4 && !done; d++) {
        const nx = x + DX[d], ny = y + DY[d]; if (!inside(P, nx, ny)) continue;
        const j = ny * n + nx; if (P.kind[j] !== K.ROAD || comp[j] === ci || P.nojoin.has(i * 4 + d)) continue;
        linkCells(P, i, j);
        if (fused(P, x, y) || fused(P, x - 1, y) || fused(P, x, y - 1) || fused(P, x - 1, y - 1) || fused(P, nx, ny) || fused(P, nx - 1, ny) || fused(P, nx, ny - 1) || fused(P, nx - 1, ny - 1)) unlinkCells(P, i, j);
        else done = true;
      }
      if (done) break;
    }
    if (done) continue;
    const cost = (j) => { if (P.featAt[j] >= 0) return -1; const k = P.kind[j]; return k === K.FIELD || k === K.GRASS || k === K.PAVED ? 1 : k === K.WOODS ? 2 : isBld(k) ? 3 : -1; };
    const r = search(P, cells, cost, (j) => P.kind[j] === K.ROAD && comp[j] !== ci, n);
    if (r) {
      let prev = r.src;
      for (const i of r.path) { setKind(P, i, K.ROAD); P.rank[i] = 1; linkCells(P, prev, i); prev = i; }
      linkCells(P, prev, r.dst);
      continue;
    }
    for (const i of cells) { const wasBridge = P.bridge[i]; setKind(P, i, wasBridge ? K.WATER : K.PAVED); }
  }
}

/* every open cell reachable on foot: walled-in buildings become yards, cut-off pockets get a path, or become woods */
function repairOpen(P) {
  const n = P.n, c = n * n;
  for (let it = 0; it < 16; it++) {
    for (let i = 0; i < c; i++) {
      if (!isBld(P.kind[i])) continue;
      const x = i % n, y = (i / n) | 0; let open = false;
      for (let d = 0; d < 4; d++) if (inside(P, x + DX[d], y + DY[d]) && OPEN(P.kind[(y + DY[d]) * n + x + DX[d]])) open = true;
      if (!open) setKind(P, i, K.PAVED);
    }
    const { comp, sizes } = openComps(P); if (sizes.length <= 1) return;
    let main = 0; for (let i = 1; i < sizes.length; i++) if (sizes[i] > sizes[main]) main = i;
    const lists = sizes.map(() => []); for (let i = 0; i < c; i++) if (comp[i] >= 0 && comp[i] !== main) lists[comp[i]].push(i);
    for (let ci = 0; ci < sizes.length; ci++) {
      if (ci === main) continue;
      const cost = (j) => { const k = P.kind[j]; return k === K.WOODS ? 1 : isBld(k) ? 2 : -1; };
      const r = search(P, lists[ci], cost, (j) => comp[j] === main);
      if (r) { for (const i of r.path) setKind(P, i, P.kind[i] === K.WOODS ? K.GRASS : K.PAVED); continue; }
      for (const i of lists[ci]) if (P.kind[i] !== K.ROAD && P.kind[i] !== K.RAIL) { setKind(P, i, K.WOODS); P.featAt[i] = -1; }
    }
  }
}
function repair(P) { for (let i = 0; i < 3; i++) { repairRoads(P); repairOpen(P); } }

/* solid feats face a road or paved cell; if none is beside them, pave a forecourt */
function fixFaces(P) {
  const n = P.n;
  for (const f of P.feats) {
    const score = (d) => { let s = 0; for (const [x, y] of sideCells(f, d)) if (inside(P, x, y)) { const k = P.kind[y * n + x]; s += k === K.ROAD ? 2 : k === K.PAVED ? 1 : 0; } return s; };
    const openS = (d) => { let s = 0; for (const [x, y] of sideCells(f, d)) if (inside(P, x, y) && OPEN(P.kind[y * n + x])) s++; return s; };
    const fd = f.face ? letterDir(f.face) : -1;
    if (fd >= 0 && score(fd) > 0) continue;
    let best = -1, bs = 0; for (let d = 0; d < 4; d++) if (score(d) > bs) { bs = score(d); best = d; }
    if (best >= 0) { f.face = LETTER[best]; continue; }
    if (!f.solid) { let bo = 0, bd = 2; for (let d = 0; d < 4; d++) if (openS(d) > bo) { bo = openS(d); bd = d; } f.face = LETTER[bd]; continue; }
    let done = false;
    for (const d of [fd, 0, 1, 2, 3]) {
      if (d < 0 || done) continue;
      for (const [x, y] of sideCells(f, d)) {
        if (x < 1 || y < 1 || x > n - 2 || y > n - 2) continue;
        const i = y * n + x, k = P.kind[i];
        if (P.featAt[i] >= 0 || !(k === K.FIELD || k === K.GRASS || k === K.WOODS || isBld(k))) continue;
        setKind(P, i, K.PAVED); f.face = LETTER[d]; done = true; break;
      }
    }
  }
}

/* rule 9: when a town is short of buildings, fill field lots along its roads (most wanted first) */
function infill(P, T) {
  const n = P.n, c = n * n, want = Math.ceil((P.builtMin + 0.025) * c); let need = want - count(P, isBuilt);
  if (need <= 0) return;
  const cand = [];
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const i = y * n + x; if (P.kind[i] !== K.FIELD || P.featAt[i] >= 0 || !T.infillOk(x, y)) continue;
    if (Math.abs(x - T.m) <= 1 && Math.abs(y - T.m) <= 1) continue;
    let r = 0; for (let d = 0; d < 4; d++) { const j = (y + DY[d]) * n + x + DX[d]; if (P.kind[j] === K.ROAD) r = Math.max(r, P.rank[j] === 2 ? 2 : 1); }
    if (!r) continue;
    cand.push([Math.hypot(x - T.m, y - T.m) - (r === 2 ? 3 : 0), i, x, y]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, i, x, y] of cand) { if (need <= 0) break; need--; setKind(P, i, KIND[T.infillKind(x, y)]); }
  if (need <= 0) return;
  /* still short: back lots one row behind a street-front building, while 87% of buildings still face a road or yard */
  let tot = 0, facing = 0;
  const faces = (i) => { const x = i % n, y = (i / n) | 0; for (let d = 0; d < 4; d++) { const k = P.kind[(y + DY[d]) * n + x + DX[d]]; if (k === K.ROAD || k === K.PAVED) return true; } return false; };
  for (let i = 0; i < c; i++) if (isBld(P.kind[i])) { tot++; if (faces(i)) facing++; }
  const back = [];
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const i = y * n + x; if (P.kind[i] !== K.FIELD || P.featAt[i] >= 0 || !T.infillOk(x, y)) continue;
    if (Math.abs(x - T.m) <= 1 && Math.abs(y - T.m) <= 1) continue;
    let ok = false; for (let d = 0; d < 4; d++) { const j = (y + DY[d]) * n + x + DX[d]; if (isBld(P.kind[j]) && faces(j)) ok = true; }
    if (ok) back.push([Math.hypot(x - T.m, y - T.m), i, x, y]);
  }
  back.sort((a, b) => a[0] - b[0]);
  for (const [, i, x, y] of back) {
    if (need <= 0) break;
    if (facing < 0.856 * (tot + 1)) break;
    setKind(P, i, KIND[T.infillKind(x, y)]); tot++; need--;
  }
  if (need <= 0) return;
  /* still short: build on paved back yards (not car parks or squares) that no road touches */
  const yardsL = [];
  for (let y = 2; y < n - 2; y++) for (let x = 2; x < n - 2; x++) {
    const i = y * n + x; if (P.kind[i] !== K.PAVED || P.featAt[i] >= 0 || !T.infillOk(x, y)) continue;
    if (Math.abs(x - T.m) <= 1 && Math.abs(y - T.m) <= 1) continue;
    let road = false, bld = false; for (let d = 0; d < 4; d++) { const k = P.kind[(y + DY[d]) * n + x + DX[d]]; if (k === K.ROAD) road = true; if (isBld(k)) bld = true; }
    if (!road && bld) yardsL.push([Math.hypot(x - T.m, y - T.m), i, x, y]);
  }
  yardsL.sort((a, b) => a[0] - b[0]);
  for (const [, i, x, y] of yardsL) {
    if (need <= 0) break;
    let lose = 0;
    for (let d = 0; d < 4; d++) {
      const bx = x + DX[d], by = y + DY[d], b = by * n + bx; if (!isBld(P.kind[b])) continue;
      let other = false; for (let q = 0; q < 4; q++) { const j = (by + DY[q]) * n + bx + DX[q]; if (j !== i && (P.kind[j] === K.ROAD || P.kind[j] === K.PAVED)) other = true; }
      if (!other) lose++;
    }
    let self = false; for (let d = 0; d < 4; d++) { const k = P.kind[(y + DY[d]) * n + x + DX[d]]; if (k === K.PAVED) self = true; }
    if (facing - lose + (self ? 1 : 0) < 0.856 * (tot + 1)) continue;
    P.kind[i] = KIND[T.infillKind(x, y)];
    if (!openStillFine(P, x, y)) { P.kind[i] = K.PAVED; continue; }
    facing += (self ? 1 : 0) - lose; tot++; need--;
  }
  if (need <= 0) return;
  /* last: empty grass lots on a street (never beside water, never in a park or square: T.infillOk says) */
  for (let y = 1; y < n - 1 && need > 0; y++) for (let x = 1; x < n - 1 && need > 0; x++) {
    const i = y * n + x; if (P.kind[i] !== K.GRASS || P.featAt[i] >= 0 || !T.infillOk(x, y)) continue;
    if (Math.abs(x - T.m) <= 1 && Math.abs(y - T.m) <= 1) continue;
    let road = false, wet = false; for (let d = 0; d < 4; d++) { const k = P.kind[(y + DY[d]) * n + x + DX[d]]; if (k === K.ROAD) road = true; if (k === K.WATER) wet = true; }
    if (!road || wet) continue;
    P.kind[i] = KIND[T.infillKind(x, y)];
    if (!openStillFine(P, x, y)) { P.kind[i] = K.GRASS; continue; }
    need--;
  }
}

/* rule 4: most buildings face a road or a paved yard; give the rest a yard */
function yards(P) {
  const n = P.n, c = n * n;
  for (let pass = 0; pass < 3; pass++) {
    let tot = 0, good = 0; const bad = [];
    for (let i = 0; i < c; i++) {
      if (!isBld(P.kind[i])) continue; tot++;
      const x = i % n, y = (i / n) | 0; let ok = false;
      for (let d = 0; d < 4; d++) { const k = P.kind[(y + DY[d]) * n + x + DX[d]]; if (k === K.ROAD || k === K.PAVED) ok = true; }
      if (ok) good++; else bad.push(i);
    }
    let need = Math.ceil(0.855 * tot) - good; if (need <= 0) return;
    for (const i of bad) {
      if (need <= 0) break;
      const x = i % n, y = (i / n) | 0;
      for (let d = 0; d < 4; d++) {
        const j = (y + DY[d]) * n + x + DX[d], k = P.kind[j];
        if ((k === K.FIELD || k === K.GRASS) && P.featAt[j] < 0 && !(x + DX[d] === 0 || y + DY[d] === 0)) { setKind(P, j, K.PAVED); need--; break; }
      }
    }
    if (pass === 2) for (const i of bad) if (need-- > 0) setKind(P, i, K.PAVED);
  }
}

/* the middle cell is where five of the six games start: a road or a paved way joined to the roads,
   with open ground round it */
function fixMiddle(P) {
  const n = P.n, m = (n - 1) / 2, i0 = m * n + m;
  if (P.kind[i0] !== K.ROAD && P.kind[i0] !== K.PAVED) { P.featAt[i0] = -1; setKind(P, i0, K.PAVED); }
  if (P.kind[i0] === K.PAVED && !pavedReachesRoad(P, i0)) {
    const cost = (j) => { if (P.featAt[j] >= 0 && P.kind[j] === K.FEAT) return -1; const k = P.kind[j]; return k === K.FIELD || k === K.GRASS || k === K.PAVED ? 1 : k === K.WOODS ? 2 : isBld(k) ? 2 : -1; };
    const r = search(P, [i0], cost, (j) => P.kind[j] === K.ROAD);
    if (r) for (const i of r.path) if (P.kind[i] !== K.PAVED) setKind(P, i, K.PAVED);
  }
  for (const d of [3, 1, 0, 2]) {
    let o4 = 0; for (let q = 0; q < 4; q++) if (OPEN(P.kind[(m + DY[q]) * n + m + DX[q]])) o4++;
    if (o4 >= 2) break;
    const j = (m + DY[d]) * n + m + DX[d], k = P.kind[j];
    if (isBld(k) || k === K.WOODS || (k === K.WATER && !P.bridge[j])) { P.featAt[j] = -1; setKind(P, j, K.PAVED); }
  }
  let open = 0; const ring = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) { const j = (m + dy) * n + m + dx; if (OPEN(P.kind[j])) open++; else ring.push(j); }
  ring.sort((a, b) => (isBld(P.kind[b]) ? 1 : 0) - (isBld(P.kind[a]) ? 1 : 0));
  for (const j of ring) { if (open >= 5) break; const k = P.kind[j]; if (isBld(k) || k === K.WOODS) { setKind(P, j, K.PAVED); open++; } }
}
function pavedReachesRoad(P, i0) {
  const n = P.n, seen = new Uint8Array(n * n), st = [i0]; seen[i0] = 1;
  while (st.length) {
    const i = st.pop(), x = i % n, y = (i / n) | 0;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d]; if (!inside(P, nx, ny)) continue;
      const j = ny * n + nx; if (P.kind[j] === K.ROAD) return true;
      if (P.kind[j] === K.PAVED && !seen[j]) { seen[j] = 1; st.push(j); }
    }
  }
  return P.kind[i0] === K.ROAD;
}

/* single-cell places for the games' big landmarks, near where each town wants them and far apart */
function placePois(P, T) {
  const n = P.n, m = (n - 1) / 2, have = new Set(T.poiPrefs.map((p) => p.type)), prefs = T.poiPrefs.slice();
  const corners = [[2, 2], [n - 3, 2], [2, n - 3], [n - 3, n - 3], [m, 2], [2, m], [n - 3, m], [m, n - 3], [m - n / 4, m + n / 4]];
  PLAN_TYPES.forEach((t, i) => { if (!have.has(t)) prefs.push({ type: t, x: corners[i][0], y: corners[i][1] }); });
  const floor = poiSpacing(n);
  for (const p of prefs) {
    let placed = null;
    for (let dmin = Math.max(floor, Math.floor(n / 5)); dmin >= floor && !placed; dmin--) {
      const cand = [];
      for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
        const i = y * n + x, k = P.kind[i];
        if (!(isBld(k) || k === K.FIELD || k === K.GRASS) || P.featAt[i] >= 0) continue;
        if (Math.max(Math.abs(x - m), Math.abs(y - m)) < 3) continue;
        let road = false; for (let d = 0; d < 4; d++) if (P.kind[(y + DY[d]) * n + x + DX[d]] === K.ROAD) road = true;
        if (!road) continue;
        if (P.pois.some((q) => Math.hypot(q.x - x, q.y - y) < dmin)) continue;
        cand.push([Math.hypot(x - p.x, y - p.y) + (isBld(k) ? 0 : 1.5), i, x, y]);
      }
      cand.sort((a, b) => a[0] - b[0]);
      for (const [, i, x, y] of cand.slice(0, 40)) {
        const k = P.kind[i];
        P.kind[i] = K.FEAT;
        if (isBld(k) || openStillFine(P, x, y)) { placed = { type: p.type, x, y }; break; }
        P.kind[i] = k;
      }
    }
    if (placed) P.pois.push(placed);
  }
}
function openStillFine(P, x, y) {
  const n = P.n;
  for (let d = 0; d < 4; d++) {
    const nx = x + DX[d], ny = y + DY[d], k = P.kind[ny * n + nx]; let open = 0;
    for (let q = 0; q < 4; q++) if (inside(P, nx + DX[q], ny + DY[q]) && OPEN(P.kind[(ny + DY[q]) * n + nx + DX[q]])) open++;
    if ((isBld(k) || OPEN(k)) && open === 0) return false;
  }
  return openComps(P).sizes.length <= 1;
}

function tidyLists(P) {
  const n = P.n, at = (x, y) => y * n + x, seen = new Set();
  P.bulbs = P.bulbs.filter(([x, y]) => { const i = at(x, y), key = x + ',' + y; if (seen.has(key) || P.kind[i] !== K.ROAD || bits(P.conn[i]) !== 1) return false; seen.add(key); return true; });
  P.exits = P.exits.filter((e) => { const k = P.kind[at(e.x, e.y)]; return k === K.ROAD || k === K.RAIL; });
  const out = [];
  for (const dg of P.diags) {
    let run = [];
    const flush = () => { if (run.length >= 3) out.push({ cells: run, rank: dg.rank }); run = []; };
    for (const [x, y] of dg.cells) {
      const i = at(x, y);
      if (P.kind[i] !== K.ROAD) { flush(); continue; }
      if (run.length) { const [px, py] = run[run.length - 1]; if (!linked(P, at(px, py), i)) flush(); }
      run.push([x, y]);
    }
    flush();
  }
  P.diags = out;
}

/* ---------- the 8 variants: mirror, then turn clockwise ---------- */
function flipPlan(P, f) {
  P.flip = f; if (!f) return;
  const n = P.n, mir = f >> 2, rot = f & 3;
  const pt = (x, y) => { if (mir) x = n - 1 - x; for (let r = 0; r < rot; r++) { const t = x; x = n - 1 - y; y = t; } return [x, y]; };
  const bt = (b) => { if (mir) b = (b & 5) | ((b & 2) << 2) | ((b & 8) >> 2); for (let r = 0; r < rot; r++) b = ((b << 1) | (b >> 3)) & 15; return b; };
  const dl = (c) => { const b = bt(BIT[letterDir(c)]); return LETTER[BIT.indexOf(b)]; };
  const c = n * n, kind = new Uint8Array(c), rank = new Uint8Array(c), conn = new Uint8Array(c), bridge = new Uint8Array(c), zone = new Uint8Array(c);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, [x2, y2] = pt(x, y), j = y2 * n + x2;
    kind[j] = P.kind[i]; rank[j] = P.rank[i]; conn[j] = bt(P.conn[i]); bridge[j] = P.bridge[i]; zone[j] = P.zone[i];
  }
  Object.assign(P, { kind, rank, conn, bridge, zone });
  const rect = (o) => { const [ax, ay] = pt(o.x, o.y), [bx, by] = pt(o.x + o.w - 1, o.y + o.h - 1); return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(ax - bx) + 1, h: Math.abs(ay - by) + 1 }; };
  P.feats = P.feats.map((g) => ({ ...g, ...rect(g), face: g.face ? dl(g.face) : g.face }));
  const p2 = (o) => { const [x, y] = pt(o.x, o.y); return { ...o, x, y }; };
  P.pois = P.pois.map(p2); P.exits = P.exits.map((e) => ({ ...p2(e), dir: dl(e.dir) }));
  P.ramps = P.ramps.map(p2); P.start = p2(P.start);
  P.diags = P.diags.map((d) => ({ cells: d.cells.map(([x, y]) => pt(x, y)), rank: d.rank }));
  P.bulbs = P.bulbs.map(([x, y]) => pt(x, y));
  P.flipPt = pt;
}

/* ---------- the fairground: placed after the turn, so its open row is always on the +y side ---------- */
function placeFair(P, pref) { for (let mode = 0; mode < 3 && !P.fair; mode++) placeFairTry(P, pref, mode); }
function placeFairTry(P, pref, mode) {
  const n = P.n, m = (n - 1) / 2, occ = new Int16Array(n * n).fill(-1);
  P.feats.forEach((f, id) => { for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) occ[y * n + x] = id; });
  const okFeat = (i) => (occ[i] < 0 || (!P.feats[occ[i]].solid && P.feats[occ[i]].type === 'carpark')) && !(P.rampM && P.rampM[i]);
  const si = P.start.y * n + P.start.x, cand = [];
  for (let y = 1; y + 1 <= n - 2; y++) for (let x = 2; x + 3 <= n - 2; x++) {
    if (Math.max(Math.abs(x + 1 - m), Math.abs(y - m)) < n / 3) continue;
    let ok = true, cost = 0, road = false;
    for (let i = 0; i < 3 && ok; i++) { const j = y * n + x + i, k = P.kind[j]; if (j === si || !okFeat(j) || k === K.EDGE || (k === K.ROAD && !(mode === 2 && P.rank[j] === 1)) || k === K.RAIL || k === K.WATER || k === K.FEAT) ok = false; if (k === K.ROAD) cost += 3; }
    for (let i = -1; i < 4 && ok; i++) {
      const j = (y + 1) * n + x + i, k = P.kind[j]; if (!okFeat(j) || k === K.EDGE || k === K.WATER || k === K.FEAT || (mode === 0 && ((k === K.ROAD && P.rank[j] === 3) || k === K.RAIL))) ok = false;
      if (isBld(k)) cost += 1.5; if (k === K.ROAD) road = true;
      if (P.kind[(y + 2) * n + x + i] === K.ROAD) road = true;
    }
    if (!ok) continue;
    cand.push([Math.hypot(x + 1 - pref[0], y - pref[1]) + cost + (road ? 0 : 4), x, y]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  const base = checkPlan(publicPlan(P)).length;
  for (const [, x, y] of cand.slice(0, 120)) {
    const saved = [];
    const keep = (j) => { const x0 = j % n, y0 = (j / n) | 0; saved.push([j, P.kind[j], P.rank[j], P.conn[j]]); for (let d = 0; d < 4; d++) if (inside(P, x0 + DX[d], y0 + DY[d])) { const q = (y0 + DY[d]) * n + x0 + DX[d]; saved.push([q, P.kind[q], P.rank[q], P.conn[q]]); } };
    for (let i = 0; i < 3; i++) { const j = y * n + x + i; keep(j); setKind(P, j, K.FEAT); }
    for (let i = -1; i < 4; i++) { const j = (y + 1) * n + x + i; keep(j); if (!OPEN(P.kind[j])) setKind(P, j, K.PAVED); else if (P.kind[j] !== K.ROAD && P.kind[j] !== K.RAIL) setKind(P, j, K.PAVED); }
    P.fair = { x, y };
    if (checkPlan(publicPlan(P)).length < base) return;
    for (const [j, k, rk, cn] of saved.reverse()) restoreCell(P, j, k, rk, cn);
    P.fair = null;
  }
}

/* after the turn and the fairground: one more infill round if the town ended up short of buildings */
function topUp(P, T) {
  const n = P.n, c = n * n;
  if (count(P, isBuilt) >= Math.ceil((P.builtMin + 0.004) * c)) return;
  const inv = new Int32Array(c);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [x2, y2] = P.flipPt ? P.flipPt(x, y) : [x, y]; inv[y2 * n + x2] = y * n + x; }
  const back = (x, y) => { const i = inv[y * n + x]; return [i % n, (i / n) | 0]; };
  P.featAt = new Int16Array(c).fill(-1);
  P.feats.forEach((f, id) => { for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) P.featAt[y * n + x] = id; });
  if (P.fair) for (let i = -1; i < 4; i++) { P.featAt[P.fair.y * n + P.fair.x + Math.max(0, Math.min(2, i))] = 9999; P.featAt[(P.fair.y + 1) * n + P.fair.x + i] = 9999; }
  if (P.rampM) for (let i = 0; i < c; i++) if (P.rampM[i]) P.featAt[i] = RAMP;
  for (const f of P.feats) if (f.type === 'depot' && f.face) for (const [x, y] of sideCells(f, letterDir(f.face))) if (inside(P, x, y)) P.featAt[y * n + x] = RESERVED;
  const T2 = { m: T.m, infillOk: (x, y) => T.infillOk(...back(x, y)), infillKind: (x, y) => T.infillKind(...back(x, y)) };
  const keep = { kind: P.kind.slice(), rank: P.rank.slice(), conn: P.conn.slice(), bridge: P.bridge.slice(), bulbs: P.bulbs, diags: P.diags }, before = checkPlan(publicPlan(P)).length;
  infill(P, T2); repair(P); yards(P); split2x2(P); tidyLists(P);
  if (checkPlan(publicPlan(P)).length >= before) Object.assign(P, keep);
}

function restoreCell(P, j, k, rk, cn) { P.kind[j] = k; P.rank[j] = rk; P.conn[j] = cn; }

/* ---------- parked cars: car park cells first, then quiet streets beside buildings ---------- */
function placeParking(P) {
  const n = P.n, c = n * n, r = rng32(hash(P.level + 1, n, P.seed >>> 0, 23)), out = [], taken = new Set();
  let town = 0; for (let i = 0; i < c; i++) if (isBuilt(P.kind[i]) || P.kind[i] === K.ROAD || P.kind[i] === K.PAVED) town++;
  const want = Math.max(4, Math.round(town / 25));
  const fairCells = new Set(); if (P.fair) for (let i = -1; i < 4; i++) fairCells.add((P.fair.y + 1) * n + P.fair.x + i);
  const lots = [];
  for (const f of P.feats) if (!f.solid && f.type === 'carpark') for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) { const i = y * n + x; if (P.kind[i] === K.PAVED && !fairCells.has(i) && !(P.rampM && P.rampM[i])) lots.push(i); }
  const take = (i) => { if (taken.has(i) || out.length >= want) return; taken.add(i); out.push([i % n, (i / n) | 0]); };
  const cap = Math.round(want * 0.7);
  for (let s = 0; s < lots.length && out.length < cap; s++) { const t = s + Math.floor(r() * (lots.length - s)); [lots[s], lots[t]] = [lots[t], lots[s]]; take(lots[s]); }
  const streets = [];
  for (let i = 0; i < c; i++) {
    if (P.kind[i] !== K.ROAD || P.rank[i] !== 1 || P.bridge[i] || (P.rampM && P.rampM[i])) continue;
    const b = P.conn[i]; if (b !== (N | S) && b !== (E | W)) continue;
    const x = i % n, y = (i / n) | 0; let bld = false;
    for (let d = 0; d < 4; d++) if (isBuilt(P.kind[(y + DY[d]) * n + x + DX[d]])) bld = true;
    if (bld && !(x === P.start.x && y === P.start.y)) streets.push(i);
  }
  for (let s = 0; s < streets.length && out.length < want; s++) { const t = s + Math.floor(r() * (streets.length - s)); [streets[s], streets[t]] = [streets[t], streets[s]]; take(streets[s]); }
  P.parking = out;
}

function publicPlan(P) {
  return {
    level: P.level, cols: P.n, rows: P.n, seed: P.seed, name: P.name,
    kind: P.kind, rank: P.rank, conn: P.conn, bridge: P.bridge, zone: P.zone, zones: P.zones,
    feats: P.feats, pois: P.pois, fair: P.fair, diags: P.diags, bulbs: P.bulbs, ramps: P.ramps, exits: P.exits,
    start: P.start, flip: P.flip, parking: P.parking,
  };
}

/* ======================================================================================================
   Public
   ====================================================================================================== */
export function makePlan(level, size, seed = 1, opts = {}) {
  const p = makePlan1(level, size, seed, opts, false);
  if (p.fair || (level | 0) !== 0) return p;   /* the Small Town: a narrower creek when the wide one leaves no room for the fairground, then a straight one */
  const q = makePlan1(level, size, seed, opts, 1); return q.fair ? q : makePlan1(level, size, seed, opts, 2);
}
function makePlan1(level, size, seed, opts, narrow) {
  level = Math.max(0, Math.min(5, level | 0));
  let n = size == null ? PLAN_SIZES[level] : Math.round(size);
  n = Math.max(21, Math.min(61, n)); if (n % 2 === 0) n = n + 1 > 61 ? n - 1 : n + 1;
  seed = (seed >>> 0) || 0;
  const L = LEVELS[level], T = new Town(n, level, seed, L.n0); T.narrowCreek = narrow;
  L.gen(T);
  const P = finish(T);
  const flip = opts.flip != null ? opts.flip & 7 : hash(seed, level + 1, 5) & 7;
  flipPlan(P, flip);
  P.rampM = P.ramps.length ? rampMask(n, P.ramps) : null;
  const [fx, fy] = P.flipPt ? P.flipPt(T.fair[0], T.fair[1]) : T.fair;
  placeFair(P, [fx, fy]);
  topUp(P, T);
  deadEnds(P, false); tidyLists(P); addSlants(P);
  placeParking(P);
  return publicPlan(P);
}

/* rule breaks, as short sentences (an empty list means the plan is good) */
export function checkPlan(p) {
  const out = [], n = p.cols, c = n * p.rows, kind = p.kind, m = (n - 1) / 2, at = (x, y) => y * n + x;
  const tally = {}, br = (rule, msg) => { tally[rule] = (tally[rule] || 0) + 1; if (tally[rule] <= 4) out.push('rule ' + rule + ': ' + msg); };
  const ins = (x, y) => x >= 0 && y >= 0 && x < n && y < p.rows;
  const nb = (i, f) => { const x = i % n, y = (i / n) | 0; for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (ins(nx, ny)) f(ny * n + nx, d); } };
  if (n !== p.rows) br(0, 'the plan is not square');
  /* 1 */
  for (let i = 0; i < c; i++) { const x = i % n, y = (i / n) | 0, rim = x === 0 || y === 0 || x === n - 1 || y === n - 1; if (rim !== (kind[i] === K.EDGE)) br(1, 'cell ' + x + ',' + y + (rim ? ' on the outer ring is not EDGE' : ' is EDGE inside the ring')); }
  /* 2: links, ranks, bridges, one network */
  let roads = 0;
  for (let i = 0; i < c; i++) {
    const k = kind[i], x = i % n, y = (i / n) | 0;
    if (k === K.ROAD) { roads++; if (p.rank[i] < 1 || p.rank[i] > 3) br(2, 'road ' + x + ',' + y + ' has rank ' + p.rank[i]); } else if (p.rank[i]) br(2, 'non-road ' + x + ',' + y + ' has a rank');
    if (p.bridge[i] && k !== K.ROAD && k !== K.RAIL) br(2, 'bridge on a non-road cell ' + x + ',' + y);
    if (!p.conn[i]) continue;
    if (k !== K.ROAD && k !== K.RAIL) { br(2, 'links on a ' + k + ' cell ' + x + ',' + y); continue; }
    for (let d = 0; d < 4; d++) {
      if (!(p.conn[i] & BIT[d])) continue;
      const nx = x + DX[d], ny = y + DY[d];
      if (!ins(nx, ny)) { br(2, 'link off the map at ' + x + ',' + y); continue; }
      const j = at(nx, ny); if (kind[j] !== k) br(2, 'link from ' + x + ',' + y + ' to a different kind'); else if (!(p.conn[j] & OPP[d])) br(2, 'one-way link at ' + x + ',' + y);
    }
  }
  if (roads) {
    const seen = new Uint8Array(c); let comps = 0;
    for (let s = 0; s < c; s++) {
      if (kind[s] !== K.ROAD || seen[s]) continue; comps++; seen[s] = 1; const st = [s];
      while (st.length) { const i = st.pop(); nb(i, (j, d) => { if (!seen[j] && kind[j] === K.ROAD && (p.conn[i] & BIT[d])) { seen[j] = 1; st.push(j); } }); }
    }
    if (comps !== 1) br(2, 'the roads make ' + comps + ' separate networks');
  }
  /* 3 */
  {
    const seen = new Uint8Array(c); let comps = 0;
    for (let s = 0; s < c; s++) {
      if (!OPEN(kind[s]) || seen[s]) continue; comps++; seen[s] = 1; const st = [s];
      while (st.length) { const i = st.pop(); nb(i, (j) => { if (!seen[j] && OPEN(kind[j])) { seen[j] = 1; st.push(j); } }); }
    }
    if (comps !== 1) br(3, 'the open ground makes ' + comps + ' separate regions');
  }
  /* 4, 7 */
  let blds = 0, faced = 0;
  for (let i = 0; i < c; i++) {
    const k = kind[i];
    if (isBld(k)) {
      blds++; let open = false, rp = false;
      nb(i, (j) => { if (OPEN(kind[j])) open = true; if (kind[j] === K.ROAD || kind[j] === K.PAVED) rp = true; });
      if (!open) br(4, 'building at ' + (i % n) + ',' + ((i / n) | 0) + ' is walled in'); if (rp) faced++;
    } else if (OPEN(k)) {
      let open = false; nb(i, (j) => { if (OPEN(kind[j])) open = true; });
      if (!open) br(7, 'open cell ' + (i % n) + ',' + ((i / n) | 0) + ' is a pocket');
    }
  }
  if (blds && faced < 0.85 * blds) br(4, 'only ' + Math.round(100 * faced / blds) + '% of buildings touch a road or paved cell');
  /* 5: feats, pois, fair, FEAT bookkeeping */
  const own = new Uint8Array(c);
  for (const f of p.feats || []) {
    if (f.x < 1 || f.y < 1 || f.x + f.w > n - 1 || f.y + f.h > p.rows - 1) { br(5, f.type + ' is off the map'); continue; }
    for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) {
      const k = kind[at(x, y)];
      if (f.solid) { if (k !== K.FEAT) br(5, f.type + ' cell ' + x + ',' + y + ' is not FEAT'); own[at(x, y)] = 1; }
      else if (!OPEN(k) && !(f.type === 'reservoir' && k === K.WATER) && !(f.type === 'carpark' && k === K.FEAT)) br(5, f.type + ' ground cell ' + x + ',' + y + ' is not open');
    }
    if (f.solid) {
      const d = letterDir(f.face); let ok = false;
      if (d >= 0) for (const [x, y] of sideCells(f, d)) if (ins(x, y) && (kind[at(x, y)] === K.ROAD || kind[at(x, y)] === K.PAVED)) ok = true;
      if (!ok) br(5, f.type + ' at ' + f.x + ',' + f.y + ' does not face a road or paved cell (' + f.face + ')');
    }
    if (f.type === 'depot') {
      const d = letterDir(f.face);
      if (d < 0 || !sideCells(f, (d + 2) & 3).some(([x, y]) => ins(x, y) && kind[at(x, y)] === K.RAIL)) br('depot', 'the depot at ' + f.x + ',' + f.y + ' does not have the track behind it (face ' + f.face + ')');
    }
  }
  const pois = p.pois || [];
  if (pois.length < 9) br(5, 'only ' + pois.length + ' pois');
  for (const t of PLAN_TYPES) if (!pois.some((q) => q.type === t)) br(5, 'no poi of type ' + t);
  const sp = poiSpacing(n);
  pois.forEach((q, a) => {
    const i = at(q.x, q.y), k = kind[i]; own[i] = 1;
    if (!(k === K.FEAT || isBld(k))) br(5, 'poi ' + q.type + ' is not on a blocked lot');
    let road = false; nb(i, (j) => { if (kind[j] === K.ROAD) road = true; }); if (!road) br(5, 'poi ' + q.type + ' does not touch a road');
    if (Math.max(Math.abs(q.x - m), Math.abs(q.y - m)) < 3) br(5, 'poi ' + q.type + ' is too near the middle');
    for (let b = a + 1; b < pois.length; b++) if (Math.hypot(q.x - pois[b].x, q.y - pois[b].y) < sp) br(5, 'pois ' + q.type + ' and ' + pois[b].type + ' are too close');
  });
  const fr = p.fair;
  if (!fr) br(5, 'no fairground');
  else {
    for (let i = 0; i < 3; i++) { const x = fr.x + i; if (!ins(x, fr.y) || kind[at(x, fr.y)] !== K.FEAT) br(5, 'fairground ride cell ' + x + ',' + fr.y + ' is not blocked'); else own[at(x, fr.y)] = 1; }
    for (let i = -1; i < 4; i++) { const x = fr.x + i; if (!ins(x, fr.y + 1) || !OPEN(kind[at(x, fr.y + 1)])) br(5, 'fairground walk cell ' + x + ',' + (fr.y + 1) + ' is not open'); }
    if (Math.max(Math.abs(fr.x + 1 - m), Math.abs(fr.y - m)) < n / 3) br(5, 'the fairground is within a third of the map of the middle');
  }
  for (let i = 0; i < c; i++) if (kind[i] === K.FEAT && !own[i]) br(5, 'FEAT cell ' + (i % n) + ',' + ((i / n) | 0) + ' belongs to nothing');
  /* 6: the start is the middle cell, a road or a paved way joined to the roads, with open ground round it */
  const s = p.start;
  if (!s || s.x !== m || s.y !== m) br(6, 'start is not the middle cell');
  else {
    const i0 = at(m, m), k = kind[i0];
    if (k !== K.ROAD && k !== K.PAVED) br(6, 'start is not a road or paved cell');
    let o4 = 0; nb(i0, (j) => { if (OPEN(kind[j])) o4++; }); if (o4 < 2) br(6, 'start has ' + o4 + ' open neighbours');
    let o8 = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && OPEN(kind[at(m + dx, m + dy)])) o8++;
    if (o8 < 5) br(6, 'only ' + o8 + ' of the 8 cells round the start are open');
    if (k === K.PAVED) {
      const seen = new Uint8Array(c), st = [i0]; seen[i0] = 1; let ok = false;
      while (st.length && !ok) { const i = st.pop(); nb(i, (j) => { if (kind[j] === K.ROAD) ok = true; else if (kind[j] === K.PAVED && !seen[j]) { seen[j] = 1; st.push(j); } }); }
      if (!ok) br(6, 'the paved start is not joined to a road');
    }
  }
  /* 8 */
  for (let y = 0; y + 1 < p.rows; y++) for (let x = 0; x + 1 < n; x++) {
    const a = at(x, y), b = a + 1, d = a + n, e = d + 1;
    if (kind[a] === K.ROAD && kind[b] === K.ROAD && kind[d] === K.ROAD && kind[e] === K.ROAD && (p.conn[a] & E) && (p.conn[d] & E) && (p.conn[a] & S) && (p.conn[b] & S)) br(8, 'fused 2x2 road block at ' + x + ',' + y);
  }
  /* 9 */
  let built = 0; for (let i = 0; i < c; i++) if (isBuilt(kind[i])) built++;
  const bmin = BUILT_MIN[p.level] ?? 0.3;
  if (built < bmin * c) br(9, 'buildings are ' + (100 * built / c).toFixed(1) + '% of the cells (need ' + Math.round(bmin * 100) + '%)');
  if (roads < ROAD_MIN * c) br(9, 'roads are ' + (100 * roads / c).toFixed(1) + '% of the cells (need 14%)');
  /* the lists */
  for (const dg of p.diags || []) dg.cells.forEach(([x, y], i) => {
    if (kind[at(x, y)] !== K.ROAD) br('diags', 'diag cell ' + x + ',' + y + ' is not a road');
    else if (i) { const [px, py] = dg.cells[i - 1], d = dirOf(x - px, y - py); if (d < 0 || !(p.conn[at(px, py)] & BIT[d])) br('diags', 'diag cells ' + px + ',' + py + ' and ' + x + ',' + y + ' are not joined'); }
  });
  for (const [x, y] of p.bulbs || []) if (kind[at(x, y)] !== K.ROAD || bits(p.conn[at(x, y)]) !== 1) br('bulbs', 'bulb ' + x + ',' + y + ' is not a dead end');
  for (const e of p.exits || []) {
    const k = kind[at(e.x, e.y)], d = letterDir(e.dir), ox = e.x + DX[d], oy = e.y + DY[d];
    if ((k !== K.ROAD && k !== K.RAIL) || d < 0 || !ins(ox, oy) || kind[at(ox, oy)] !== K.EDGE) br('exits', 'exit ' + e.x + ',' + e.y + ' ' + e.dir + ' is wrong');
  }
  for (const [x, y] of p.parking || []) { const i = at(x, y); if (!(kind[i] === K.PAVED || (kind[i] === K.ROAD && p.rank[i] < 3 && !p.bridge[i]))) br('parking', 'parking ' + x + ',' + y + ' is not a paved cell or quiet street'); }
  for (let i = 0; i < c; i++) if (p.zone[i] >= p.zones.length) br('zones', 'zone number out of range');
  /* freeway ramps: nothing but grass (or a road) under a ramp's loop */
  if (p.ramps && p.ramps.length) {
    const rm = rampMask(n, p.ramps), park = new Set((p.parking || []).map(([x, y]) => at(x, y))), fc = new Uint8Array(c);
    for (const f of p.feats || []) for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) if (ins(x, y)) fc[at(x, y)] = 1;
    for (let i = 0; i < c; i++) {
      if (!rm[i]) continue;
      const w = (i % n) + ',' + ((i / n) | 0);
      if (kind[i] !== K.ROAD && kind[i] !== K.GRASS) br('ramps', 'cell ' + w + ' under a freeway ramp is not grass');
      else if (fc[i]) br('ramps', 'a feat covers cell ' + w + ' under a freeway ramp');
      else if (park.has(i)) br('ramps', 'parking at ' + w + ' under a freeway ramp');
    }
  }
  /* dead ends: outside the old town tangle only quiet streets end, in a bulb, or roads leaving the map */
  {
    const ex = new Set((p.exits || []).map((e) => at(e.x, e.y))), bl = new Set((p.bulbs || []).map(([x, y]) => at(x, y)));
    for (let i = 0; i < c; i++) {
      if (kind[i] !== K.ROAD || bits(p.conn[i]) !== 1 || ex.has(i) || tangleAt(p.zones, p.zone, i)) continue;
      const w = (i % n) + ',' + ((i / n) | 0);
      if (p.rank[i] !== 1) br('deadends', 'a rank ' + p.rank[i] + ' road ends at ' + w);
      else if (!bl.has(i)) br('deadends', 'dead end ' + w + ' is not a bulb');
    }
  }
  /* staircase streets are listed as diags */
  {
    const have = new Set(); for (const dg of p.diags || []) for (const [x, y] of dg.cells) have.add(at(x, y));
    for (const run of stairRuns(n, kind, p.conn, (i) => tangleAt(p.zones, p.zone, i))) if (!run.slice(1, -1).every((i) => have.has(i))) br('slants', 'staircase street from ' + (run[0] % n) + ',' + ((run[0] / n) | 0) + ' is not a diag');
  }
  for (const [r, nn] of Object.entries(tally)) if (nn > 4) out.push('rule ' + r + ': ... ' + (nn - 4) + ' more');
  return out;
}

/* one character per cell (see the legend line under the map) */
export function planText(p) {
  const n = p.cols, ch = [], at = (x, y) => y * n + x;
  const base = { [K.EDGE]: '#', [K.FIELD]: '.', [K.GRASS]: ',', [K.PAVED]: '_', [K.RAIL]: ':', [K.WATER]: '~', [K.WOODS]: 'T', [K.HOUSE]: 'h', [K.SHOP]: 's', [K.MID]: 'm', [K.TOWER]: 't', [K.IND]: 'i', [K.TRAILER]: 'r', [K.FEAT]: '?' };
  for (let i = 0; i < p.kind.length; i++) {
    const k = p.kind[i]; let s = base[k];
    if (k === K.ROAD) { const h = p.conn[i] & (E | W), v = p.conn[i] & (N | S); s = p.rank[i] === 3 ? '=' : h && v ? '+' : h ? '-' : v ? '|' : 'o'; }
    if ((k === K.ROAD || k === K.RAIL) && p.bridge[i]) s = '%';
    ch.push(s);
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSUVWYZ', map = {}, legend = [];
  for (const f of p.feats) {
    if (!(f.type in map)) { map[f.type] = letters[Object.keys(map).length] || '?'; legend.push(map[f.type] + '=' + f.type); }
    for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) if (f.solid || ch[at(x, y)] !== '~') ch[at(x, y)] = map[f.type];
  }
  if (p.fair) for (let i = 0; i < 3; i++) ch[at(p.fair.x + i, p.fair.y)] = '&';
  p.pois.forEach((q, i) => { ch[at(q.x, q.y)] = i < 9 ? String(i + 1) : '*'; });
  if (p.start) ch[at(p.start.x, p.start.y)] = 'X';
  const lines = []; for (let y = 0; y < p.rows; y++) lines.push(ch.slice(y * n, y * n + n).join(''));
  lines.push('feats: ' + legend.join(' '));
  lines.push('pois: ' + p.pois.map((q, i) => (i + 1) + '=' + q.type).join(' ') + '   & fair   X start');
  lines.push('# edge . field , grass _ paved -|+ road (o lone) = highway : rail % bridge ~ water T woods h house s shop m mid t tower i industry r trailer');
  return lines.join('\n');
}
