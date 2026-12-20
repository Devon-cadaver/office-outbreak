/* The painted ground of a plan town (2D canvas only, no THREE, no DOM beyond canvases).
   paintGround(g, plan, P, env) paints EVERY pixel of a canvas cols * P wide and rows * P high (canvas x = plan x, canvas y = plan y):
   fields in plots with crop rows, lawns, pavement, the water bed and its sand / mud / glow banks (from waterMask), the features'
   ground (pitch, golf, cemetery, car park, runway, railyard, farm, docks, market...), the railway, and the roads by rank with real
   curves at bends, rounded junction corners, turning circles, one straight slanted road for each staircase run (plan.diags),
   freeway loops (plan.ramps), roads running off the map (plan.exits), level crossings and today's markings and wear.
   The edge ring is painted as whatever its inner neighbour is, so the town has no painted frame.
   Cost: built from batched rect paths and small tiled patterns; no getImageData on the big canvas (only on the small water mask).
   env: { era: 'now' | 'past' | 'future', rng, level, winter }. Returns { base: '#rrggbb' (the commonest field colour), ms }. */
import { faceOf } from './face.js';
import { waterMask } from './water.js';

const EDGE = 0, FIELD = 1, GRASS = 2, PAVED = 3, ROAD = 4, RAIL = 5, WATER = 6, WOODS = 7, HOUSE = 8, SHOP = 9, MID = 10, TOWER = 11, IND = 12, TRAILER = 13, FEAT = 14;
const BITS = [1, 2, 4, 8], DX = [0, 0, 1, 0, 0, 0, 0, 0, -1], DY = [0, -1, 0, 0, 1, 0, 0, 0, 0], OPP = [0, 4, 8, 0, 1, 0, 0, 0, 2];
const DIRBIT = { N: 1, E: 2, S: 4, W: 8 };
const cnt = (m) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1);
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const TAU = Math.PI * 2;

function rnd(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const hx = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hx(A.map((v, i) => v + (B[i] - v) * t)); };
const shade = (a, k) => hx(rgb(a).map((v) => v * k));
const rgba = (h, al) => { const A = rgb(h); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + al + ')'; };
const sstep = (a, b, v) => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
function mkCanvas(w, h) { if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; } return new OffscreenCanvas(w, h); }

/* ---------- colours: the game's dark night-teal ground; fields are outskirts.js PAL fields so the town runs into the country ---------- */
const PALS = {
  now: { fields: ['#2c5a44', '#356a4c', '#3f6238', '#525f33', '#22503f', '#44503a', '#5e6e38', '#2a5a58'], hedge: '#1a3628', grass: '#2f5a38', grassSp: '#3a6a44', lawn: '#315c3a', lawnSp: '#3d6a45', dry: '#4a5838', drySp: '#58663f',
    pave: '#8c9a9e', paveLn: '#7f8d91', road: ['#3a4c52', '#3a4c52', '#37494f', '#2c393e'], gutter: '#2d3c41', shoulder: '#56666a', bridge: '#222c30', wear: '#425860', patch: '#33444a',
    line: '#e3c84f', white: '#e8eef0', woods: '#1b3a2c', woodsSp: '#25472f', gravel: '#5b5e58', gravelSp: '#72746c', conc: '#6d797b', stain: '#47524f', dirt: '#544a3a', dirtSp: '#64593f',
    bed: '#123a56', sand: '#7a7358', wetSand: '#4a5048', ballast: '#57554e', ballastSp: '#6b685f', sleeper: '#3b2f27', rail: '#aab4b7', asph: '#3c4a4f', runway: '#262c30',
    pitchA: '#2f6a3a', pitchB: '#367443', fair: '#3c6e44', green: '#46804c', bunker: '#8a8466', grave: '#8d9396', quay: '#6f7779', cobble: '#706b64', cobbleLn: '#57534d',
    flower: ['#c84a5a', '#e0b040', '#b060c0', '#e07a40', '#f0e0e8'], rut: null, crack: '#73838a', manhole: '#2a363b', manLn: '#4a5c62', puddle: '#2a3e4a', glint: '#6f8c98', grate: '#1c2a2e', tyre: '#2f3e44', fence: '#8a7a5a', panel: '#4a4e4c', lights: null },
  past: { fields: ['#7a6a3c', '#93744a', '#80603c', '#6f6a40', '#9a7a4c'], hedge: '#5a4a2a', grass: '#8a8448', grassSp: '#a09a58', lawn: '#868046', lawnSp: '#9a9452', dry: '#9a8450', drySp: '#a8925a',
    pave: '#b89a6a', paveLn: '#a88a5a', road: ['#8a6a44', '#8a6a44', '#866642', '#80623f'], gutter: '#7a5a38', shoulder: '#7a5a38', bridge: '#6a5034', wear: '#6a4a2a', patch: '#5a3e24',
    line: '#6a4a2c', white: '#e8e0c8', woods: '#6a5232', woodsSp: '#7a6040', gravel: '#8a7450', gravelSp: '#9a8460', conc: '#9a8664', stain: '#7a6644', dirt: '#7a5c38', dirtSp: '#8a6a44',
    bed: '#284f45', sand: '#5e4c34', wetSand: '#4a3e2c', ballast: '#7a6a50', ballastSp: '#8a7a5e', sleeper: '#4a3420', rail: '#7c7672', asph: '#866642', runway: '#866642',
    pitchA: '#8f8a4c', pitchB: '#9a9452', fair: '#a09a58', green: '#a8a462', bunker: '#b09a6a', grave: '#a89a80', quay: '#8a6e48', cobble: '#9a8466', cobbleLn: '#86704f',
    flower: ['#c8584a', '#e0b040', '#d07a40', '#e8d8b0'], rut: 'rgba(90,60,34,0.6)', crack: '#96784e', manhole: null, manLn: null, puddle: null, glint: null, grate: null, tyre: '#6a4a2a', fence: '#5a4028', panel: '#6a5034', lights: null },
  future: { fields: ['#1f3f50', '#234a5a', '#1d3a44', '#2a4460', '#1a3440'], hedge: '#1a5a66', grass: '#1c3646', grassSp: '#2a6a7a', lawn: '#1e3a4a', lawnSp: '#2a5a6a', dry: '#22384a', drySp: '#2c4a5a',
    pave: '#3c4458', paveLn: '#4c5772', road: ['#151a2c', '#151a2c', '#14192b', '#0f1424'], gutter: '#0c1020', shoulder: '#262e44', bridge: '#0a0e1a', wear: '#202842', patch: '#10142a',
    line: '#3af0ff', white: '#e8eef0', woods: '#183038', woodsSp: '#1f3c46', gravel: '#2a3242', gravelSp: '#36405a', conc: '#343c50', stain: '#262c3c', dirt: '#22303c', dirtSp: '#2c3c4a',
    bed: '#064a6a', sand: '#3d7f8c', wetSand: '#2a6a7a', ballast: '#262c3a', ballastSp: '#323a4c', sleeper: '#1a2030', rail: '#7ae8ff', asph: '#1a2134', runway: '#10141f',
    pitchA: '#1d4a4a', pitchB: '#225454', fair: '#245060', green: '#2a6a6a', bunker: '#4a6a7a', grave: '#5a6a7a', quay: '#2e3648', cobble: '#38405a', cobbleLn: '#2a3044',
    flower: ['#ff4ad0', '#3af0ff', '#a07aff', '#e8f8ff'], rut: null, crack: null, manhole: '#0c1020', manLn: '#3af0ff', puddle: null, glint: null, grate: null, tyre: '#202842', fence: '#3a4a5a', panel: '#202638', lights: '#3af0ff' },
};
/* over: an era's own row (src/eras/townLooks.js ground), painted with its family's details; frost: { c, k } its Christmas frost */
function palette(era, winter, over, frost) {
  const src = over || PALS[era], p = { ...src, fields: src.fields.slice() };
  if (winter) { const W = (frost && frost.c) || '#c6ced2', k = frost && frost.k != null ? frost.k : era === 'past' ? 0.22 : 0.3; for (const key of ['hedge', 'grass', 'grassSp', 'lawn', 'lawnSp', 'dry', 'drySp', 'woods', 'woodsSp', 'pitchA', 'pitchB', 'fair', 'green', 'dirt', 'dirtSp', 'sand']) p[key] = mix(p[key], W, key.startsWith('woods') ? k * 0.6 : k); p.fields = p.fields.map((c) => mix(c, W, k));
    if (frost && frost.roads) { const kr = frost.roads; p.road = p.road.map((c) => mix(c, W, kr)); for (const key of ['gutter', 'shoulder', 'wear', 'patch', 'pave', 'paveLn', 'bridge', 'gravel', 'gravelSp', 'asph', 'cobble', 'cobbleLn', 'conc', 'stain']) if (p[key]) p[key] = mix(p[key], W, kr); } } /* (an era whose roads are bright dirt frosts them too: frost.roads) */
  return p;
}

export function paintGround(g, plan, P, env = {}) {
  const T0 = clock();
  const era = env.era === 'past' || env.era === 'future' ? env.era : 'now', PAST = era === 'past', FUT = era === 'future';
  const C = palette(era, !!env.winter, env.pal, env.frost), s = P / 64, { cols, rows } = plan, n = cols * rows, CW = cols * P, CH = rows * P;
  const seed = (((plan.seed | 0) * 2654435761) ^ ((plan.level | 0) * 40503) ^ ((plan.flip | 0) * 977) ^ (env.winter ? 0x5bd1e995 : 0)) >>> 0;
  const rA = rnd(seed ^ 0x9e3779b9), rB = rnd(seed ^ 0x85ebca6b), rC = rnd(seed ^ 0xc2b2ae35), rT = rnd(seed ^ 0x27d4eb2f);
  const kind = plan.kind, rank = plan.rank, conn = plan.conn, bridge = plan.bridge || new Uint8Array(n);
  const px = (v) => Math.max(1, Math.round(v * s));

  /* ---------- the effective grid: the edge ring takes its inner neighbour's kind; exits run their road / track out to the canvas edge ---------- */
  const ek = new Uint8Array(n), er = new Uint8Array(n), ec = new Uint8Array(n), eb = new Uint8Array(n);
  const onRing = (x, y) => x === 0 || y === 0 || x === cols - 1 || y === rows - 1;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    if (!onRing(x, y)) { ek[i] = kind[i]; er[i] = kind[i] === ROAD ? (rank[i] || 1) : 0; ec[i] = kind[i] === ROAD || kind[i] === RAIL ? conn[i] : 0; eb[i] = bridge[i]; continue; }
    const j = Math.min(Math.max(y, 1), rows - 2) * cols + Math.min(Math.max(x, 1), cols - 2); let k = kind[j];
    if (k === ROAD || k === RAIL || k === EDGE) k = FIELD; else if (k === FEAT) k = GRASS; ek[i] = k;
  }
  for (const ex of plan.exits || []) {
    const b = typeof ex.dir === 'number' ? ex.dir : DIRBIT[String(ex.dir || '').toUpperCase()[0]]; if (!b || cnt(b) !== 1) continue;
    const i = ex.y * cols + ex.x, x2 = ex.x + DX[b], y2 = ex.y + DY[b]; if (x2 < 0 || y2 < 0 || x2 >= cols || y2 >= rows || !onRing(x2, y2)) continue;
    if (kind[i] !== ROAD && kind[i] !== RAIL) continue; const j = y2 * cols + x2;
    ek[j] = kind[i]; er[j] = er[i]; ec[i] |= b; ec[j] = OPP[b] | b;
  }
  const nb = (i, b) => { const x = (i % cols) + DX[b], y = ((i / cols) | 0) + DY[b]; return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : y * cols + x; };
  const kAt = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? -1 : ek[y * cols + x]);
  const built = (k) => k >= HOUSE || k === PAVED;
  const lane = (k) => k === ROAD || k === RAIL;

  /* features by cell */
  const feats = plan.feats || [], featAt = new Int16Array(n);
  feats.forEach((f, fi) => { for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) if (x >= 0 && y >= 0 && x < cols && y < rows) featAt[y * cols + x] = fi + 1; });
  const poiAt = new Map(); for (const p of plan.pois || []) poiAt.set(p.y * cols + p.x, p.type);
  const fairCells = new Set(); if (plan.fair) { const { x, y } = plan.fair; for (let k = 0; k < 3; k++) fairCells.add(y * cols + x + k); for (let k = -1; k <= 3; k++) if (y + 1 < rows) fairCells.add((y + 1) * cols + x + k); }

  /* level crossings: a ROAD cell with RAIL on two opposite sides (1: rails run east-west, 2: north-south) */
  const xing = new Uint8Array(n), rArm = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (ek[i] === RAIL) rArm[i] = ec[i];
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) { const i = y * cols + x; if (ek[i] !== ROAD) continue;
    if (kAt(x - 1, y) === RAIL && kAt(x + 1, y) === RAIL) { xing[i] = 1; rArm[i - 1] |= 2; rArm[i + 1] |= 8; }
    else if (kAt(x, y - 1) === RAIL && kAt(x, y + 1) === RAIL) { xing[i] = 2; rArm[i - cols] |= 4; rArm[i + cols] |= 1; } }

  /* road arms: conn, plus a dead end carrying straight on into paved ground (a car park entrance) */
  const arms = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (ek[i] === ROAD) { let a = ec[i]; if (cnt(a) === 1) { const b = OPP[a], j = nb(i, b); if (j >= 0 && ek[j] === PAVED) a |= b; } arms[i] = a; }
  const bulbs = new Set((plan.bulbs || []).map(([x, y]) => y * cols + x));

  /* staircase runs drawn as one slanted road */
  const diagOf = new Int16Array(n), runs = [];
  const bitTo = (a, b) => { const dx = (b % cols) - (a % cols), dy = ((b / cols) | 0) - ((a / cols) | 0); return dx === 1 && !dy ? 2 : dx === -1 && !dy ? 8 : dy === 1 && !dx ? 4 : dy === -1 && !dx ? 1 : 0; };
  for (const d of plan.diags || []) {
    let cells = (d.cells || []).map(([x, y]) => y * cols + x).filter((i) => i >= 0 && i < n && ek[i] === ROAD); if (cells.length < 2) continue;
    let set, L, steps, entry, exit, ok;
    const outside = (c) => BITS.filter((b) => (ec[c] & b) && !set.has(nb(c, b)));
    const pick = (c, guess, avoid) => { const o = outside(c).filter((b) => b !== avoid); if (o.length === 1) return o[0]; if (o.includes(guess)) return guess; return guess; };
    /* a run that starts or ends with a cell the road goes straight through keeps that cell as an ordinary straight road: the slant runs
       between the middles of the staircase's own shared edges (the same line the cars drive, src/town/drive.js) */
    for (let guard = 0; guard < 8; guard++) {
      set = new Set(cells); L = cells.length; steps = []; ok = true; for (let k = 0; k + 1 < L; k++) { const b = bitTo(cells[k], cells[k + 1]); if (!b) ok = false; steps.push(b); } if (!ok) break;
      entry = pick(cells[0], L >= 3 && steps[1] !== steps[0] ? OPP[steps[1]] : OPP[steps[0]], steps[0]);
      exit = pick(cells[L - 1], L >= 3 && steps[L - 3] !== steps[L - 2] ? steps[L - 3] : steps[L - 2], OPP[steps[L - 2]]);
      if (L >= 3 && entry === OPP[steps[0]]) { cells = cells.slice(1); continue; }
      if (L >= 3 && exit === steps[L - 2]) { cells = cells.slice(0, -1); continue; }
      break;
    }
    if (!ok || cells.length < 2) continue;
    const mid = (c, b) => [((c % cols) + 0.5 + DX[b] * 0.5) * P, (((c / cols) | 0) + 0.5 + DY[b] * 0.5) * P];
    const A = mid(cells[0], entry), Bp = mid(cells[L - 1], exit), len = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1, u = [(Bp[0] - A[0]) / len, (Bp[1] - A[1]) / len];
    const own = new Map(); cells.forEach((c, k) => { let m = 0; if (k > 0) m |= OPP[steps[k - 1]]; if (k < L - 1) m |= steps[k]; if (k === 0) m |= entry; if (k === L - 1) m |= exit; own.set(c, m); });
    const run = { cells, set, A, B: Bp, u, nrm: [-u[1], u[0]], len, rank: d.rank || Math.max(1, ...cells.map((c) => er[c])), own };
    runs.push(run); for (const c of cells) diagOf[c] = runs.length;
  }
  const deg = (i) => (i < 0 || ek[i] !== ROAD ? 0 : diagOf[i] ? 2 : cnt(arms[i]));

  /* ---------- patterns (small tiles, aligned to the canvas origin so they run on across cells) ---------- */
  const TS = Math.max(16, Math.round(64 * s));
  const tile = (size, base, specks, rr = rT) => { const c = mkCanvas(size, size), q = c.getContext('2d'); if (base) { q.fillStyle = base; q.fillRect(0, 0, size, size); }
    for (const [col, num, w, h] of specks) { q.fillStyle = col; for (let k = 0; k < num; k++) q.fillRect((rr() * size) | 0, (rr() * size) | 0, w, h); } return g.createPattern(c, 'repeat'); };
  const grassPat = tile(TS, C.grass, [[C.grassSp, 110, px(2), px(1)], [shade(C.grass, 0.86), 70, 1, px(1)]]);
  const lawnPat = tile(TS, C.lawn, [[C.lawnSp, 90, px(2), px(1)], [shade(C.lawn, 0.88), 50, 1, 1]]);
  const dryPat = tile(TS, C.dry, [[C.drySp, 120, px(2), px(1)], [shade(C.dry, 0.85), 60, px(2), 1]]);
  const woodsPat = tile(TS, C.woods, [[C.woodsSp, 90, px(3), px(2)], [shade(C.woods, 0.75), 70, px(2), px(2)]]);
  const gravelPat = tile(TS, C.gravel, [[C.gravelSp, 260, px(1.5), px(1.5)], [shade(C.gravel, 0.8), 200, px(1.5), px(1.5)]]);
  const concPat = tile(TS, C.conc, [[shade(C.conc, 0.92), 90, px(2), px(2)], [shade(C.conc, 1.06), 60, px(2), 1]]);
  const dirtPat = tile(TS, C.dirt, [[C.dirtSp, 160, px(2), px(1.5)], [shade(C.dirt, 0.82), 100, px(1.5), px(1.5)]]);
  const ballastPat = tile(TS, C.ballast, [[C.ballastSp, 220, px(1.5), px(1.5)], [shade(C.ballast, 0.78), 160, px(1.5), px(1.5)]]);
  const meadowPat = tile(TS, null, [['rgba(255,255,240,0.07)', 90, px(2), px(1)], ['rgba(0,0,0,0.10)', 70, px(2), px(2)]]);
  const slabPat = (() => { const t = Math.max(4, Math.round(P / 2)), c = mkCanvas(t, t), q = c.getContext('2d'); q.fillStyle = C.pave; q.fillRect(0, 0, t, t);
    if (PAST) { q.fillStyle = C.paveLn; const st = Math.max(2, Math.round(5 * s)); for (let y = 0; y < t; y += st) q.fillRect(0, y, t, 1); for (let y = 0, k = 0; y < t; y += st, k++) q.fillRect(((k * 37) % 29) / 29 * t, y, 1, st); }
    else { q.fillStyle = C.paveLn; q.fillRect(0, 0, t, 1); q.fillRect(0, 0, 1, t); q.fillStyle = shade(C.pave, 0.97); q.fillRect(1, 1, t - 1, t - 1); q.fillStyle = shade(C.pave, 1.03); q.fillRect(1, 1, t - 2, 1); }
    return g.createPattern(c, 'repeat'); })();
  const cobblePat = (() => { const t = Math.max(4, Math.round(8 * s)), c = mkCanvas(t * 2, t * 2), q = c.getContext('2d'); q.fillStyle = C.cobbleLn; q.fillRect(0, 0, t * 2, t * 2); q.fillStyle = C.cobble;
    for (const [ox, oy] of [[0, 0], [t, 0], [t / 2, t], [-t / 2, t], [t * 1.5, t]]) { q.beginPath(); q.ellipse(ox + t / 2, oy + t / 2, t * 0.42, t * 0.4, 0, 0, TAU); q.fill(); } return g.createPattern(c, 'repeat'); })();
  const stripe = (vert) => { const t = Math.max(3, Math.round(8 * s)), c = mkCanvas(t, t), q = c.getContext('2d'), b = Math.max(1, Math.round(3 * s));
    q.fillStyle = 'rgba(0,0,0,0.17)'; if (vert) q.fillRect(0, 0, b, t); else q.fillRect(0, 0, t, b); q.fillStyle = 'rgba(255,255,230,0.05)'; if (vert) q.fillRect(b + 1, 0, 1, t); else q.fillRect(0, b + 1, t, 1); return g.createPattern(c, 'repeat'); };
  const stripeH = stripe(false), stripeV = stripe(true);

  /* batched rect fills: style -> flat list of x, y, w, h; flushed in insertion order (one path and one fill per style) */
  const B = new Map(), O = new Map();
  const put = (m, st, x, y, w, h) => { let a = m.get(st); if (!a) m.set(st, (a = [])); a.push(x, y, w, h); };
  const flush = (m) => { for (const [st, a] of m) { g.fillStyle = st; g.beginPath(); for (let k = 0; k < a.length; k += 4) g.rect(a[k], a[k + 1], a[k + 2], a[k + 3]); g.fill(); } m.clear(); };

  /* ---------- 0. the whole canvas: the commonest field colour (nothing is ever left transparent) ---------- */
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]);

  /* field plots: flood fill limited to a rectangle 3-6 cells a side */
  const plot = new Int32Array(n).fill(-1), plots = [], tally = new Map();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i0 = y * cols + x; if (ek[i0] !== FIELD || plot[i0] >= 0) continue;
    const pw = 3 + ((rA() * 4) | 0), ph = 3 + ((rA() * 4) | 0), x0 = x - ((rA() * 2) | 0), id = plots.length, st = [i0]; plot[i0] = id; let size = 0;
    while (st.length) { const i = st.pop(); size++; for (const b of BITS) { const j = nb(i, b); if (j < 0 || plot[j] >= 0 || ek[j] !== FIELD) continue; const jx = j % cols, jy = (j / cols) | 0; if (jx < x0 || jx >= x0 + pw || jy < y || jy >= y + ph) continue; plot[j] = id; st.push(j); } }
    const base = C.fields[(rA() * C.fields.length) | 0], r = rA(); tally.set(base, (tally.get(base) || 0) + size);
    plots.push({ base, col: shade(base, 0.88 + rA() * 0.2), over: r < 0.22 ? meadowPat : r < 0.61 ? stripeH : stripeV });
  }
  let baseCol = C.fields[0], best = -1; for (const [c, v] of tally) if (v > best) { best = v; baseCol = c; }
  g.fillStyle = baseCol; g.fillRect(0, 0, CW, CH);

  /* ---------- 1. ground per cell ---------- */
  const groundOf = (k, j) => {
    if (k === FIELD) { const p = plots[plot[j]]; return p ? [p.col, p.over] : [baseCol, null]; }
    if (k === PAVED || k === SHOP || k === MID || k === TOWER || k === FEAT) return [slabPat, null];
    if (k === IND) return [gravelPat, null];
    if (k === HOUSE) return [lawnPat, null];
    if (k === TRAILER) return [dryPat, null];
    return [grassPat, null];
  };
  /* a PAVED cell that touches only houses (no road, shop, yard or car park): a drive / back yard, not city pavement */
  const yard = (x, y) => { if (featAt[y * cols + x]) return false; let h = 0; for (const b of BITS) { const k = kAt(x + DX[b], y + DY[b]); if (k === HOUSE || k === TRAILER) h++; else if (k === ROAD || k === RAIL || (k >= SHOP && k <= IND) || k === FEAT || (k === PAVED && featAt[(y + DY[b]) * cols + x + DX[b]])) return false; } return h > 0; };
  const indConc = (i) =>((i * 2654435761) >>> 0) % 5 < 2;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, k = ek[i], X = x * P, Y = y * P;
    if (k === FIELD) { const p = plots[plot[i]]; put(B, p.col, X, Y, P, P); put(O, p.over, X, Y, P, P); continue; }
    if (k === GRASS) { put(B, fairCells.has(i) ? dirtPat : grassPat, X, Y, P, P); continue; }
    if (k === PAVED) { put(B, fairCells.has(i) ? dirtPat : yard(x, y) ? (PAST ? dirtPat : concPat) : slabPat, X, Y, P, P); continue; }
    if (k === WATER) { put(B, C.bed, X, Y, P, P); continue; }
    if (k === WOODS) { put(B, woodsPat, X, Y, P, P); continue; }
    if (k === HOUSE) { put(B, lawnPat, X, Y, P, P); continue; }
    if (k === TRAILER) { put(B, dryPat, X, Y, P, P); continue; }
    if (k === SHOP || k === MID || k === TOWER) { put(B, slabPat, X, Y, P, P); continue; }
    if (k === IND) { put(B, indConc(i) ? concPat : gravelPat, X, Y, P, P); continue; }
    if (k === FEAT) { const pt = poiAt.get(i); put(B, fairCells.has(i) ? dirtPat : pt && /power|nuclear|sewage|radio|weather/.test(pt) ? gravelPat : slabPat, X, Y, P, P); continue; }
    if (k === ROAD || k === RAIL) { /* verge or kerb-side pavement, a quarter at a time */
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const ka = kAt(x + dx, y), kb = kAt(x, y + dy), kc = kAt(x + dx, y + dy), qx = X + (dx > 0 ? P / 2 : 0), qy = Y + (dy > 0 ? P / 2 : 0);
        const hwy = k === ROAD && er[i] >= 3, nearBuilt = built(ka) || built(kb) || (built(kc) && lane(ka) && lane(kb));
        let st = null;
        if (nearBuilt && !hwy) st = [k === RAIL ? gravelPat : slabPat, null];
        else for (const [kk, j] of [[ka, (y) * cols + x + dx], [kb, (y + dy) * cols + x], [kc, (y + dy) * cols + x + dx]]) { if (kk < 0 || lane(kk) || built(kk)) continue; st = groundOf(kk, j); break; }
        if (!st) st = [grassPat, null];
        put(B, st[0], qx, qy, P / 2, P / 2); if (st[1]) put(O, st[1], qx, qy, P / 2, P / 2);
      }
    }
  }
  flush(B); flush(O);

  /* hedges between field plots and where a field meets a garden or a park */
  { const hw = Math.max(1, 3 * s), soft = (k) => k === HOUSE || k === TRAILER || k === GRASS;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = y * cols + x; if (ek[i] !== FIELD && !soft(ek[i])) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) { const k2 = kAt(x + dx, y + dy); if (k2 < 0) continue; const j = (y + dy) * cols + x + dx;
        const hedge = (ek[i] === FIELD && k2 === FIELD && plot[i] !== plot[j]) || (ek[i] === FIELD && soft(k2)) || (soft(ek[i]) && k2 === FIELD); if (!hedge) continue;
        if (dx) put(B, C.hedge, (x + 1) * P - hw / 2, y * P, hw, P); else put(B, C.hedge, x * P, (y + 1) * P - hw / 2, P, hw); } }
    flush(B); }

  /* garden paths, driveways, flower beds and side hedges; stains on concrete yards */
  const flowers = [];
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    const i = y * cols + x, k = ek[i], X = x * P, Y = y * P, cx = X + P / 2, cy = Y + P / 2;
    if (k === IND && indConc(i)) { for (let m = 0; m < 2; m++) if (rC() < 0.6) { g.fillStyle = rgba(C.stain, 0.5); g.beginPath(); g.ellipse(X + P * (0.2 + rC() * 0.6), Y + P * (0.2 + rC() * 0.6), (5 + rC() * 9) * s, (4 + rC() * 6) * s, rC() * 3, 0, TAU); g.fill(); } continue; }
    if (k !== HOUSE && k !== TRAILER) continue;
    const f = faceOf(plan, x, y); if (!f) continue; const b = DIRBIT[f], fx = DX[b], fy = DY[b], pathW = 6 * s;
    const strip = (st, off, w, from, to) => { /* a strip along the face axis, `off` across it, from `from` to `to` px measured from the centre toward the face */
      const a = Math.min(from, to), l = Math.abs(to - from); if (fx) put(B, st, fx > 0 ? cx + a : cx - a - l, cy + off - w / 2, l, w); else put(B, st, cx + off - w / 2, fy > 0 ? cy + a : cy - a - l, w, l); };
    strip(k === TRAILER || PAST ? dirtPat : C.pave, 0, pathW, 0, P / 2);
    const side = rC() < 0.5 ? -1 : 1, fk = kAt(x + fx, y + fy);
    if (k === HOUSE && !PAST && rC() < 0.42 && fk === ROAD) strip(concPat, side * 18 * s, 13 * s, 4 * s, P / 2);
    if (k === HOUSE && rC() < 0.32) { strip(C.dirt, -side * 15 * s, 5 * s, P / 2 - 14 * s, P / 2 - 6 * s); flowers.push([cx, cy, fx, fy, -side * 15 * s]); }
    if (rC() < 0.36) { const hs = rC() < 0.5 ? -1 : 1, hw = 3 * s; if (fx) put(B, C.hedge, X, hs < 0 ? Y : Y + P - hw, P, hw); else put(B, C.hedge, hs < 0 ? X : X + P - hw, Y, hw, P); }
  }
  flush(B);
  for (const [cx, cy, fx, fy, off] of flowers) for (let m = 0; m < 4; m++) { const a = P / 2 - 13 * s + m * 2.4 * s; g.fillStyle = C.flower[(rC() * C.flower.length) | 0]; const w = px(2); if (fx) g.fillRect(cx + fx * a, cy + off + (rC() - 0.5) * 6 * s, w, w); else g.fillRect(cx + off + (rC() - 0.5) * 6 * s, cy + fy * a, w, w); }

  /* cells a freeway loop (plan.ramps) runs over or round */
  const inLoop = (i) => { const x = (i % cols) + 0.5, y = ((i / cols) | 0) + 0.5; for (const r of plan.ramps || []) if (Math.hypot(x - (r.x + 0.5), y - (r.y + 0.5)) < (r.r || 1) + 0.75) return true; return false; };
  /* footpaths across parks: along the middle row and column of each park, out to the street at the ends */
  { const seen = new Uint8Array(n), pw = 9 * s, pst = PAST ? dirtPat : C.pave, isPark = (i) => i >= 0 && ek[i] === GRASS && !featAt[i] && !fairCells.has(i) && !inLoop(i); /* the grass inside a freeway loop stays plain */
    for (let i0 = 0; i0 < n; i0++) { if (!isPark(i0) || seen[i0]) continue; const reg = [], st = [i0]; seen[i0] = 1; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      while (st.length) { const i = st.pop(); reg.push(i); const x = i % cols, y = (i / cols) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const b of BITS) { const j = nb(i, b); if (isPark(j) && !seen[j]) { seen[j] = 1; st.push(j); } } }
      if (reg.length < 3) continue; const my = Math.round((y0 + y1) / 2), mx = Math.round((x0 + x1) / 2), entry = (j) => j >= 0 && (ek[j] === ROAD || ek[j] === PAVED);
      for (const i of reg) { const x = i % cols, y = (i / cols) | 0, cx = x * P + P / 2, cy = y * P + P / 2;
        if (y === my && x1 - x0 >= 2) { const w = nb(i, 8), e = nb(i, 2), gw = isPark(w) || entry(w), ge = isPark(e) || entry(e); if (gw || ge) put(B, pst, gw ? x * P : cx - pw / 2, cy - pw / 2, (gw ? P / 2 : pw / 2) + (ge ? P / 2 : pw / 2), pw); }
        if (x === mx && y1 - y0 >= 2) { const nn = nb(i, 1), ss = nb(i, 4), gn = isPark(nn) || entry(nn), gs = isPark(ss) || entry(ss); if (gn || gs) put(B, pst, cx - pw / 2, gn ? y * P : cy - pw / 2, pw, (gn ? P / 2 : pw / 2) + (gs ? P / 2 : pw / 2)); } } }
    flush(B); }

  /* ---------- 2. the water bed and its banks, from the same rounded outline as the water mesh ---------- */
  let anyWet = false; for (let i = 0; i < n && !anyWet; i++) if (kind[i] === WATER || bridge[i]) anyWet = true;
  if (anyWet) {
    const M = 16, mc = waterMask(plan, M), W = cols * M, H = rows * M, md = mc.getContext('2d').getImageData(0, 0, W, H).data, a = new Float32Array(W * H), b2 = new Float32Array(W * H);
    for (let i = 0; i < a.length; i++) a[i] = md[i * 4] / 255; const m = a.slice(); const r = 5;
    const bh = (src, dst) => { const q = 2 * r + 1; for (let y = 0; y < H; y++) { const o = y * W; let sm = 0; for (let k = -r; k <= r; k++) sm += src[o + Math.min(Math.max(k, 0), W - 1)]; for (let x = 0; x < W; x++) { dst[o + x] = sm / q; sm += src[o + Math.min(x + r + 1, W - 1)] - src[o + Math.max(x - r, 0)]; } } };
    const bv = (src, dst) => { const q = 2 * r + 1; for (let x = 0; x < W; x++) { let sm = 0; for (let k = -r; k <= r; k++) sm += src[Math.min(Math.max(k, 0), H - 1) * W + x]; for (let y = 0; y < H; y++) { dst[y * W + x] = sm / q; sm += src[Math.min(y + r + 1, H - 1) * W + x] - src[Math.max(y - r, 0) * W + x]; } } };
    bh(a, b2); bv(b2, a); bh(a, b2); bv(b2, a);
    const sc = mkCanvas(W, H), sq = sc.getContext('2d'), img = sq.createImageData(W, H), d = img.data, bed = rgb(C.bed), sand = rgb(C.sand), wet = rgb(C.wetSand), quayC = rgb(C.quay), quayD = rgb(shade(C.quay, 0.62));
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const v = m[i], t = a[i] + (Math.sin(x * 0.37 + y * 0.11) + Math.sin(y * 0.29 - x * 0.07)) * 0.012, j = i * 4;
      if (v >= 0.5) { d[j] = bed[0]; d[j + 1] = bed[1]; d[j + 2] = bed[2]; d[j + 3] = 255; continue; }
      const ck = ek[(y >> 4) * cols + (x >> 4)];
      if (ck === PAVED || (ck >= SHOP && ck <= IND) || ck === FEAT) { /* a paved bank is a stone or concrete quay edge, not sand */
        const al = sstep(0.06, 0.1, t); if (al <= 0) continue; const q = t > 0.3 ? quayD : quayC; d[j] = q[0]; d[j + 1] = q[1]; d[j + 2] = q[2]; d[j + 3] = al * 255; continue; }
      const al = sstep(0.025, 0.09, t); if (al <= 0) continue; const w = sstep(0.2, 0.42, t) * 0.8 + v * 0.4, w2 = Math.min(1, w);
      d[j] = sand[0] + (wet[0] - sand[0]) * w2; d[j + 1] = sand[1] + (wet[1] - sand[1]) * w2; d[j + 2] = sand[2] + (wet[2] - sand[2]) * w2; d[j + 3] = al * 255;
    }
    sq.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(sc, 0, 0, CW, CH);
  }

  /* ---------- 3. features: the ground inside their rectangles (not over water, roads or track) ---------- */
  const lineCol = PAST ? C.white : FUT ? C.line : C.white;
  const pitch = (x0, y0, w, h) => { const hz = w >= h, nS = 10; for (let k = 0; k < nS; k++) { g.fillStyle = k % 2 ? C.pitchA : C.pitchB; if (hz) g.fillRect(x0 + (w * k) / nS, y0, w / nS + 0.5, h); else g.fillRect(x0, y0 + (h * k) / nS, w, h / nS + 0.5); }
    const mm = Math.min(w, h) * 0.1, L = hz ? w - 2 * mm : h - 2 * mm, S2 = hz ? h - 2 * mm : w - 2 * mm, cx = x0 + w / 2, cy = y0 + h / 2; g.strokeStyle = rgba(lineCol, 0.85); g.lineWidth = Math.max(1, 1.8 * s);
    g.strokeRect(x0 + mm, y0 + mm, w - 2 * mm, h - 2 * mm); g.beginPath(); if (hz) { g.moveTo(cx, y0 + mm); g.lineTo(cx, y0 + h - mm); } else { g.moveTo(x0 + mm, cy); g.lineTo(x0 + w - mm, cy); } g.stroke();
    g.beginPath(); g.arc(cx, cy, S2 * 0.2, 0, TAU); g.stroke(); const dp = L * 0.13, bw = S2 * 0.5;
    if (hz) { g.strokeRect(x0 + mm, cy - bw / 2, dp, bw); g.strokeRect(x0 + w - mm - dp, cy - bw / 2, dp, bw); } else { g.strokeRect(cx - bw / 2, y0 + mm, bw, dp); g.strokeRect(cx - bw / 2, y0 + h - mm - dp, bw, dp); } };
  const bays = (x0, y0, w, h, hz, col) => { /* rows of parking bays with a driving lane between, one double row per cell band */
    g.strokeStyle = col; g.lineWidth = Math.max(1, 1.5 * s); g.beginPath(); const step = 13 * s, dep = 20 * s;
    if (hz) { for (let yb = y0; yb + P <= y0 + h + 1; yb += P) for (let xb = x0 + 6 * s; xb <= x0 + w - 6 * s; xb += step) { g.moveTo(xb, yb + 3 * s); g.lineTo(xb, yb + 3 * s + dep); g.moveTo(xb, yb + P - 3 * s); g.lineTo(xb, yb + P - 3 * s - dep); } }
    else { for (let xb = x0; xb + P <= x0 + w + 1; xb += P) for (let yb = y0 + 6 * s; yb <= y0 + h - 6 * s; yb += step) { g.moveTo(xb + 3 * s, yb); g.lineTo(xb + 3 * s + dep, yb); g.moveTo(xb + P - 3 * s, yb); g.lineTo(xb + P - 3 * s - dep, yb); } }
    g.stroke(); };
  const track = (x0, y0, x1, y1, bedW) => { /* a straight piece of track: ballast, sleepers, two rails */
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux, hb = bedW / 2;
    g.fillStyle = ballastPat; g.beginPath(); g.moveTo(x0 + nx * hb, y0 + ny * hb); g.lineTo(x1 + nx * hb, y1 + ny * hb); g.lineTo(x1 - nx * hb, y1 - ny * hb); g.lineTo(x0 - nx * hb, y0 - ny * hb); g.closePath(); g.fill();
    g.fillStyle = C.sleeper; g.beginPath(); const sp = P / 7, sl = 12 * s, st = 2 * s; for (let t = sp / 2; t < L; t += sp) { const cx = x0 + ux * t, cy = y0 + uy * t; g.moveTo(cx + nx * sl + ux * st, cy + ny * sl + uy * st); g.lineTo(cx - nx * sl + ux * st, cy - ny * sl + uy * st); g.lineTo(cx - nx * sl - ux * st, cy - ny * sl - uy * st); g.lineTo(cx + nx * sl - ux * st, cy + ny * sl - uy * st); g.closePath(); } g.fill();
    g.strokeStyle = C.rail; g.lineWidth = Math.max(1, 2 * s); g.beginPath(); for (const o of [-7 * s, 7 * s]) { g.moveTo(x0 + nx * o, y0 + ny * o); g.lineTo(x1 + nx * o, y1 + ny * o); } g.stroke(); };
  const sideWater = (x, y, b) => { const k = kAt(x + DX[b], y + DY[b]); return k === WATER; };
  for (const f of feats) {
    const X = f.x * P, Y = f.y * P, Wp = f.w * P, Hp = f.h * P, hz = Wp >= Hp, cx = X + Wp / 2, cy = Y + Hp / 2, R = rnd(seed ^ ((f.x * 73856093) ^ (f.y * 19349663)));
    g.save(); g.beginPath(); let any = false;
    for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) { const k = kAt(x, y); if (k < 0 || k === WATER || k === ROAD || k === RAIL) continue; g.rect(x * P, y * P, P, P); any = true; }
    if (!any) { g.restore(); continue; } g.clip();
    const t = f.type;
    if (t === 'pitch') { g.fillStyle = grassPat; g.fillRect(X, Y, Wp, Hp); pitch(X + 5 * s, Y + 5 * s, Wp - 10 * s, Hp - 10 * s); }
    else if (t === 'stadium') { g.fillStyle = slabPat; g.fillRect(X, Y, Wp, Hp); const m = Math.min(Wp, Hp) * 0.2; pitch(X + m, Y + m, Wp - 2 * m, Hp - 2 * m); }
    else if (t === 'golf') { g.fillStyle = grassPat; g.fillRect(X, Y, Wp, Hp); const nF = Math.max(1, Math.round((f.w * f.h) / 14)), gc = Math.max(1, Math.round(Math.sqrt((nF * Wp) / Hp))), gr = Math.ceil(nF / gc), sw = Wp / gc, sh2 = Hp / gr; /* one hole per slot of a grid */
      for (let k = 0; k < nF; k++) { const sx = X + (k % gc) * sw, sy = Y + ((k / gc) | 0) * sh2, lw = sw >= sh2, fx = sx + sw * (0.4 + R() * 0.2), fy = sy + sh2 * (0.4 + R() * 0.2), ang = (lw ? 0 : Math.PI / 2) + (R() - 0.5) * 0.7 + (R() < 0.5 ? Math.PI : 0), L = Math.max(sw, sh2) * (0.3 + R() * 0.08);
        g.fillStyle = C.fair; g.beginPath(); g.ellipse(fx, fy, L, P * (0.3 + R() * 0.15), ang, 0, TAU); g.fill();
        const gx = fx + Math.cos(ang) * L * 0.95, gy = fy + Math.sin(ang) * L * 0.95; g.fillStyle = C.green; g.beginPath(); g.ellipse(gx, gy, P * 0.3, P * 0.24, ang, 0, TAU); g.fill();
        g.fillStyle = C.bunker; for (let q = 0; q < 2; q++) { g.beginPath(); g.ellipse(gx + (R() - 0.5) * P * 0.9, gy + (R() - 0.5) * P * 0.9, P * (0.1 + R() * 0.08), P * 0.07, R() * 3, 0, TAU); g.fill(); }
        g.fillStyle = '#f4f0e8'; g.beginPath(); g.arc(gx, gy, 2 * s, 0, TAU); g.fill(); g.fillStyle = '#d84040'; g.fillRect(gx, gy - 6 * s, 4 * s, 3 * s); } }
    else if (t === 'cemetery') { g.fillStyle = grassPat; g.fillRect(X, Y, Wp, Hp); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(X, Y, Wp, Hp); const pw = 7 * s;
      g.fillStyle = PAST ? dirtPat : gravelPat; g.fillRect(cx - pw / 2, Y, pw, Hp); g.fillRect(X, cy - pw / 2, Wp, pw);
      g.beginPath(); for (let yy = Y + 7 * s; yy < Y + Hp - 9 * s; yy += 12 * s) for (let xx = X + 6 * s; xx < X + Wp - 7 * s; xx += 9 * s) { if (Math.abs(xx + 2.5 * s - cx) < pw || Math.abs(yy + 3.5 * s - cy) < pw) continue; g.rect(xx, yy, 5 * s, 6 * s); }
      g.fillStyle = shade(C.grave, 0.6); g.save(); g.translate(1 * s, 1.5 * s); g.fill(); g.restore(); g.fillStyle = C.grave; g.fill(); }
    else if (t === 'carpark') { g.fillStyle = PAST ? dirtPat : C.asph; g.fillRect(X, Y, Wp, Hp); if (!PAST) { bays(X, Y, Wp, Hp, hz, rgba(FUT ? C.line : C.white, 0.5));
        g.fillStyle = rgba(C.white, 0.5); for (let k = 1; k < (hz ? f.w : f.h); k += 2) { const ax = hz ? X + k * P : cx, ay = hz ? cy : Y + k * P; for (let yb = (hz ? Y : X) + P / 2; yb < (hz ? Y + Hp : X + Wp); yb += P) { const qx = hz ? ax : yb, qy = hz ? yb : ay; g.beginPath(); if (hz) { g.moveTo(qx + 6 * s, qy); g.lineTo(qx - 4 * s, qy - 4 * s); g.lineTo(qx - 4 * s, qy + 4 * s); } else { g.moveTo(qx, qy + 6 * s); g.lineTo(qx - 4 * s, qy - 4 * s); g.lineTo(qx + 4 * s, qy - 4 * s); } g.closePath(); g.fill(); } } } }
    else if (t === 'runway') { g.fillStyle = grassPat; g.fillRect(X, Y, Wp, Hp); const sh = (hz ? Hp : Wp) * 0.62, L = hz ? Wp : Hp;
      g.save(); g.translate(cx, cy); if (!hz) g.rotate(Math.PI / 2); g.fillStyle = PAST ? dirtPat : C.runway; g.fillRect(-L / 2 + 4 * s, -sh / 2, L - 8 * s, sh);
      if (!PAST) { g.strokeStyle = rgba(lineCol, 0.8); g.lineWidth = Math.max(1, 1.5 * s); g.strokeRect(-L / 2 + 7 * s, -sh / 2 + 3 * s, L - 14 * s, sh - 6 * s);
        g.fillStyle = rgba(lineCol, 0.85); for (let xx = -L / 2 + 56 * s; xx < L / 2 - 56 * s; xx += 30 * s) g.fillRect(xx, -1.5 * s, 18 * s, 3 * s);
        const nb2 = 8, bwid = (sh - 16 * s) / (nb2 * 2 - 1); for (const e of [-1, 1]) { for (let k = 0; k < nb2; k++) { const yy = -sh / 2 + 8 * s + k * 2 * bwid; g.fillRect(e < 0 ? -L / 2 + 10 * s : L / 2 - 10 * s - 22 * s, yy, 22 * s, bwid); } }
        g.font = 'bold ' + Math.round(20 * s) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const num = String(((f.x * 7 + f.y * 3) % 18) + 1).padStart(2, '0'), num2 = String(((+num + 17) % 36) + 1).padStart(2, '0');
        g.save(); g.translate(-L / 2 + 46 * s, 0); g.rotate(Math.PI / 2); g.fillText(num, 0, 0); g.restore(); g.save(); g.translate(L / 2 - 46 * s, 0); g.rotate(-Math.PI / 2); g.fillText(num2, 0, 0); g.restore();
        if (C.lights) { g.fillStyle = C.lights; for (let xx = -L / 2 + 8 * s; xx < L / 2; xx += 16 * s) { g.fillRect(xx, -sh / 2 - 2 * s, 2 * s, 2 * s); g.fillRect(xx, sh / 2, 2 * s, 2 * s); } } }
      g.restore(); }
    else if (t === 'railyard') { g.fillStyle = gravelPat; g.fillRect(X, Y, Wp, Hp); const nT = hz ? f.h : f.w; /* one track along each row of cells, through the cell centres (the 3D wagons stand on those lines) */
      for (let k = 0; k < nT; k++) { const o = (k + 0.5) * P; if (hz) track(X, Y + o, X + Wp, Y + o, 26 * s); else track(X + o, Y, X + o, Y + Hp, 26 * s); } }
    else if (t === 'farm') { g.fillStyle = dirtPat; g.fillRect(X, Y, Wp, Hp); const half = hz ? [X + Wp / 2, Y, Wp / 2, Hp] : [X, Y + Hp / 2, Wp, Hp / 2];
      g.fillStyle = shade(C.dirt, 0.8); g.fillRect(half[0], half[1], half[2], half[3]); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = Math.max(1, 2 * s); g.beginPath();
      for (let k = 3 * s; k < (hz ? half[3] : half[2]); k += 6 * s) { if (hz) { g.moveTo(half[0], half[1] + k); g.lineTo(half[0] + half[2], half[1] + k); } else { g.moveTo(half[0] + k, half[1]); g.lineTo(half[0] + k, half[1] + half[3]); } } g.stroke();
      const pw = Math.min(Wp, Hp) * 0.42; g.strokeStyle = C.fence; g.lineWidth = Math.max(1, 2 * s); g.strokeRect(X + 8 * s, Y + 8 * s, pw, pw); g.fillStyle = C.fence; for (let k = 0; k <= 4; k++) { g.fillRect(X + 8 * s + (pw * k) / 4 - 1.5 * s, Y + 6.5 * s, 3 * s, 3 * s); g.fillRect(X + 8 * s + (pw * k) / 4 - 1.5 * s, Y + 6.5 * s + pw, 3 * s, 3 * s); } }
    else if (t === 'fairground') { g.fillStyle = dirtPat; g.fillRect(X, Y, Wp, Hp); g.fillStyle = dryPat; for (let k = 0; k < f.w * f.h; k++) { g.beginPath(); g.ellipse(X + R() * Wp, Y + R() * Hp, P * (0.15 + R() * 0.2), P * (0.1 + R() * 0.15), R() * 3, 0, TAU); g.fill(); } }
    else if (t === 'docks' || t === 'port') { g.fillStyle = PAST ? slabPat : concPat; g.fillRect(X, Y, Wp, Hp);
      if (!PAST) { g.strokeStyle = rgba(C.white, 0.28); g.lineWidth = Math.max(1, s); g.beginPath(); const sw = 26 * s, sh2 = 11 * s; for (let yy = Y + 14 * s; yy + sh2 < Y + Hp - 10 * s; yy += sh2 + 3 * s) for (let xx = X + 14 * s; xx + sw < X + Wp - 10 * s; xx += sw + 4 * s) g.rect(xx, yy, sw, sh2); g.stroke(); }
      for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) { if (kAt(x, y) === WATER) continue; for (const b of BITS) { if (!sideWater(x, y, b)) continue; const ex = x * P + (b === 2 ? P : 0), ey = y * P + (b === 4 ? P : 0), lw = 3 * s, ins = 3 * s;
        g.fillStyle = PAST ? C.fence : FUT ? C.line : '#d8b83a'; if (DX[b]) g.fillRect(ex - (b === 2 ? ins + lw : -ins), y * P, lw, P); else g.fillRect(x * P, ey - (b === 4 ? ins + lw : -ins), P, lw);
        g.fillStyle = '#20282a'; for (let k = 0; k < 4; k++) { const a = (k + 0.5) * P / 4; g.beginPath(); if (DX[b]) g.arc(ex - (b === 2 ? 1 : -1) * 10 * s, y * P + a, 2 * s, 0, TAU); else g.arc(x * P + a, ey - (b === 4 ? 1 : -1) * 10 * s, 2 * s, 0, TAU); g.fill(); } } } }
    else if (t === 'market') { g.fillStyle = cobblePat; g.fillRect(X, Y, Wp, Hp); }
    else if (t === 'campus' || t === 'school') { g.fillStyle = lawnPat; g.fillRect(X, Y, Wp, Hp); const pw = 8 * s; g.fillStyle = PAST ? dirtPat : C.pave; g.fillRect(cx - pw / 2, Y, pw, Hp); g.fillRect(X, cy - pw / 2, Wp, pw);
      const fb = DIRBIT[f.face] || 4, yw = Math.min(Wp, Hp) * 0.4, yx = fb === 2 ? X + Wp - yw : fb === 8 ? X : cx - yw / 2, yy = fb === 4 ? Y + Hp - yw : fb === 1 ? Y : cy - yw / 2; g.fillStyle = slabPat; g.fillRect(yx, yy, yw, yw);
      if (!PAST) { g.strokeStyle = rgba(lineCol, 0.6); g.lineWidth = Math.max(1, 1.2 * s); g.strokeRect(yx + yw * 0.18, yy + yw * 0.25, yw * 0.64, yw * 0.5); g.beginPath(); g.arc(yx + yw / 2, yy + yw / 2, yw * 0.1, 0, TAU); g.stroke(); } }
    else if (t === 'courthouse') { g.fillStyle = lawnPat; g.fillRect(X, Y, Wp, Hp); const pw = 10 * s; g.fillStyle = slabPat; g.fillRect(cx - pw / 2, Y, pw, Hp); g.fillRect(X, cy - pw / 2, Wp, pw); }
    else if (/^(gas|diner|motel|mall|cinema|terminal|hangar)$/.test(t)) { g.fillStyle = t === 'hangar' ? concPat : PAST ? dirtPat : C.asph; g.fillRect(X, Y, Wp, Hp);
      if (!PAST && t !== 'hangar') { const fb = DIRBIT[f.face] || 4, col = rgba(FUT ? C.line : C.white, 0.7); g.strokeStyle = col; g.lineWidth = Math.max(1, 1.5 * s); g.beginPath(); const st = 13 * s, d = 18 * s;
        if (fb === 1 || fb === 4) { const yb = fb === 1 ? Y + 2 * s : Y + Hp - 2 * s; for (let xx = X + 6 * s; xx < X + Wp - 4 * s; xx += st) { g.moveTo(xx, yb); g.lineTo(xx, yb + (fb === 1 ? d : -d)); } }
        else { const xb = fb === 8 ? X + 2 * s : X + Wp - 2 * s; for (let yy = Y + 6 * s; yy < Y + Hp - 4 * s; yy += st) { g.moveTo(xb, yy); g.lineTo(xb + (fb === 8 ? d : -d), yy); } } g.stroke(); } }
    else if (t === 'depot') { /* the station: forecourt, and the platform along the side opposite its front (the track side) */
      g.fillStyle = slabPat; g.fillRect(X, Y, Wp, Hp); const back = OPP[DIRBIT[f.face] || 4], pw = 0.34 * P, ex = 3 * s;
      const r = back === 1 ? [X, Y, Wp, pw] : back === 4 ? [X, Y + Hp - pw, Wp, pw] : back === 8 ? [X, Y, pw, Hp] : [X + Wp - pw, Y, pw, Hp];
      g.fillStyle = PAST ? C.quay : concPat; g.fillRect(r[0], r[1], r[2], r[3]); g.fillStyle = PAST ? C.fence : FUT ? C.line : '#d8b83a';
      if (back === 1) g.fillRect(X, Y + ex, Wp, 2 * s); else if (back === 4) g.fillRect(X, Y + Hp - ex - 2 * s, Wp, 2 * s); else if (back === 8) g.fillRect(X + ex, Y, 2 * s, Hp); else g.fillRect(X + Wp - ex - 2 * s, Y, 2 * s, Hp); }
    else if (/^(mill|warehouse|powerplant|elevator)$/.test(t)) { g.fillStyle = gravelPat; g.fillRect(X, Y, Wp, Hp); }
    else if (t === 'reservoir') { g.fillStyle = concPat; g.fillRect(X, Y, Wp, Hp); }
    else if (f.solid) { g.fillStyle = slabPat; g.fillRect(X, Y, Wp, Hp); }
    g.restore();
    if (t === 'courthouse') { /* paths on across the lawn round it, out to the street */
      const pw = 10 * s; for (const b of BITS) { let x = DX[b] ? (b === 2 ? f.x + f.w : f.x - 1) : f.x + (f.w >> 1), y = DY[b] ? (b === 4 ? f.y + f.h : f.y - 1) : f.y + (f.h >> 1);
        for (let k = 0; k < 3; k++, x += DX[b], y += DY[b]) { if (kAt(x, y) !== GRASS) break; const X2 = x * P, Y2 = y * P; g.fillStyle = slabPat; if (DX[b]) g.fillRect(X2, f.y * P + Hp / 2 - pw / 2, P, pw); else g.fillRect(f.x * P + Wp / 2 - pw / 2, Y2, pw, P); } } }
  }
  /* parking bays on paved cells outside car parks, along the side that meets a road */
  if (!PAST) { g.strokeStyle = rgba(FUT ? C.line : C.white, 0.6); g.lineWidth = Math.max(1, 1.4 * s); g.beginPath();
    for (const [x, y] of plan.parking || []) { const i = y * cols + x; if (kAt(x, y) !== PAVED || featAt[i]) continue; const b = BITS.find((q) => kAt(x + DX[q], y + DY[q]) === ROAD); if (!b) continue;
      const X = x * P, Y = y * P, d = 20 * s; for (let k = 1; k < 4; k++) { const a = (k * P) / 4; if (b === 1) { g.moveTo(X + a, Y); g.lineTo(X + a, Y + d); } else if (b === 4) { g.moveTo(X + a, Y + P); g.lineTo(X + a, Y + P - d); } else if (b === 8) { g.moveTo(X, Y + a); g.lineTo(X + d, Y + a); } else { g.moveTo(X + P, Y + a); g.lineTo(X + P - d, Y + a); } } }
    g.stroke(); }

  /* ---------- 4. the railway ---------- */
  const bendOf = (i, a) => { const x = i % cols, y = (i / cols) | 0, X = x * P, Y = y * P, cx = X + P / 2, cy = Y + P / 2, kx = a & 2 ? X + P : X, ky = a & 4 ? Y + P : Y;
    const p = Math.atan2(cy - ky, 0), q = Math.atan2(0, cx - kx); let dd = q - p; while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU; return { kx, ky, p, q, ccw: dd < 0, dd }; };
  const isBend = (a) => cnt(a) === 2 && a !== 5 && a !== 10;
  const armRect = (cx, cy, X, Y, b, w, ext) => { if (b === 1) g.rect(cx - w / 2, Y, w, P / 2 + ext); else if (b === 4) g.rect(cx - w / 2, cy - ext, w, P / 2 + ext); else if (b === 2) g.rect(cx - ext, cy - w / 2, P / 2 + ext, w); else g.rect(X, cy - w / 2, P / 2 + ext, w); };
  { const BW = 30 * s, railCells = []; for (let i = 0; i < n; i++) if (ek[i] === RAIL) railCells.push(i);
    if (railCells.length) {
      g.fillStyle = ballastPat;
      for (const i of railCells) { const a = rArm[i], x = i % cols, y = (i / cols) | 0, X = x * P, Y = y * P, cx = X + P / 2, cy = Y + P / 2;
        if (isBend(a)) { const k = bendOf(i, a); g.beginPath(); g.arc(k.kx, k.ky, P / 2 + BW / 2, k.p, k.q, k.ccw); g.arc(k.kx, k.ky, P / 2 - BW / 2, k.q, k.p, !k.ccw); g.closePath(); g.fill(); continue; }
        g.beginPath(); if (!a) g.rect(cx - BW / 2, cy - BW / 2, BW, BW); for (const b of BITS) if (a & b) armRect(cx, cy, X, Y, b, BW, cnt(a) === 1 ? BW / 2 : BW / 2); g.fill(); }
      g.fillStyle = ballastPat; for (let i = 0; i < n; i++) if (xing[i]) { const X = (i % cols) * P, Y = ((i / cols) | 0) * P; if (xing[i] === 1) g.fillRect(X, Y + P / 2 - BW / 2, P, BW); else g.fillRect(X + P / 2 - BW / 2, Y, BW, P); } /* the track bed runs on under a level crossing's verges */
      const sl = g, sp = P / 7, hl = 12 * s, ht = 2 * s; sl.fillStyle = C.sleeper; sl.beginPath();
      const sleeper = (x0, y0, ux, uy) => { const nx = -uy, ny = ux; sl.moveTo(x0 + nx * hl + ux * ht, y0 + ny * hl + uy * ht); sl.lineTo(x0 - nx * hl + ux * ht, y0 - ny * hl + uy * ht); sl.lineTo(x0 - nx * hl - ux * ht, y0 - ny * hl - uy * ht); sl.lineTo(x0 + nx * hl - ux * ht, y0 + ny * hl - uy * ht); sl.closePath(); };
      const rails = new Path2D();
      for (const i of railCells) { const a = rArm[i], x = i % cols, y = (i / cols) | 0, X = x * P, Y = y * P, cx = X + P / 2, cy = Y + P / 2;
        if (isBend(a)) { const k = bendOf(i, a); for (let m = 0; m < 6; m++) { const an = k.p + (k.dd * (m + 0.5)) / 6, rx = k.kx + Math.cos(an) * P / 2, ry = k.ky + Math.sin(an) * P / 2; sleeper(rx, ry, -Math.sin(an), Math.cos(an)); }
          for (const o of [-7 * s, 7 * s]) { const r = P / 2 + o; rails.moveTo(k.kx + Math.cos(k.p) * r, k.ky + Math.sin(k.p) * r); rails.arc(k.kx, k.ky, r, k.p, k.q, k.ccw); } continue; }
        for (const b of BITS) { if (!(a & b)) continue; const ux = -DX[b], uy = -DY[b], ex = cx + DX[b] * P / 2, ey = cy + DY[b] * P / 2, nx = -uy, ny = ux;
          for (let m = 0; m < 4; m++) { const t = (m + 0.5) * sp; if (t > P / 2 + 1) break; sleeper(ex + ux * t, ey + uy * t, ux, uy); }
          const reach = cnt(a) === 1 ? P / 2 + 4 * s : P / 2; for (const o of [-7 * s, 7 * s]) { rails.moveTo(ex + nx * o, ey + ny * o); rails.lineTo(ex + ux * reach + nx * o, ey + uy * reach + ny * o); } }
        if (cnt(a) === 1) { const b = a, ux = -DX[b], uy = -DY[b]; g.save(); g.fillStyle = PAST ? C.sleeper : '#a8483a'; g.fillRect(cx + ux * 6 * s - (uy ? 12 * s : 2 * s), cy + uy * 6 * s - (ux ? 12 * s : 2 * s), uy ? 24 * s : 4 * s, ux ? 24 * s : 4 * s); g.restore(); } }
      sl.fill(); g.strokeStyle = C.rail; g.lineWidth = Math.max(1, 2 * s); g.stroke(rails);
    } }

  /* ---------- 5. roads ---------- */
  const RW = [0, 38 * s, 52 * s, 58 * s], BR = 28 * s;
  const roadW = (i) => RW[er[i] || 1] || RW[1];
  const armW = (i, b) => { const j = nb(i, b), w = roadW(i); return j >= 0 && ek[j] === ROAD ? Math.min(w, roadW(j)) : w; };
  const roadShape = (i, e) => {
    const a = arms[i], d = cnt(a), x = i % cols, y = (i / cols) | 0, X = x * P, Y = y * P, cx = X + P / 2, cy = Y + P / 2, w0 = roadW(i), h = e / 2;
    if (!d) { g.beginPath(); if (bulbs.has(i)) g.arc(cx, cy, BR + h, 0, TAU); else g.rect(cx - w0 / 2 - h, cy - w0 / 2 - h, w0 + e, w0 + e); g.fill(); return; }
    if (isBend(a)) { const k = bendOf(i, a); g.beginPath(); g.arc(k.kx, k.ky, P / 2 + w0 / 2 + h, k.p, k.q, k.ccw); g.arc(k.kx, k.ky, Math.max(0, P / 2 - w0 / 2 - h), k.q, k.p, !k.ccw); g.closePath(); g.fill(); return; }
    let mw = 0; for (const b of BITS) if (a & b) mw = Math.max(mw, armW(i, b));
    g.beginPath(); for (const b of BITS) if (a & b) { const w = armW(i, b) + e, ext = d === 1 ? (bulbs.has(i) ? 0 : w0 / 2 + h) : d === 2 ? 0.5 : mw / 2 + h; armRect(cx, cy, X, Y, b, w, ext); } g.fill();
    if (d === 1 && bulbs.has(i)) { g.beginPath(); g.arc(cx, cy, BR + h, 0, TAU); g.fill(); }
    if (d >= 3) for (const [v, hb] of [[1, 2], [4, 2], [4, 8], [1, 8]]) { if (!(a & v) || !(a & hb)) continue;
      const wv = armW(i, v), wh = armW(i, hb), sx = hb === 2 ? 1 : -1, sy = v === 4 ? 1 : -1, rf = Math.max(0, Math.min(P / 2 - wh / 2, P / 2 - wv / 2) * 0.85), rr = rf - h; if (rr <= 0.5) continue;
      const kx = cx + sx * (wv / 2 + h), ky = cy + sy * (wh / 2 + h), ox = cx + sx * (wv / 2 + rf), oy = cy + sy * (wh / 2 + rf), p0 = Math.atan2(0, -sx), p1 = Math.atan2(-sy, 0);
      let dd = p1 - p0; while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU;
      g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx, oy); g.arc(ox, oy, rr, p0, p1, dd < 0); g.closePath(); g.fill(); }
  };
  const diagShape = (run, e) => {
    const w = RW[run.rank] + e, hw = w / 2, [ax, ay] = run.A, [bx, by] = run.B, [nx, ny] = run.nrm;
    g.beginPath(); g.moveTo(ax + nx * hw, ay + ny * hw); g.lineTo(bx + nx * hw, by + ny * hw); g.lineTo(bx - nx * hw, by - ny * hw); g.lineTo(ax - nx * hw, ay - ny * hw); g.closePath(); g.fill();
    for (const [qx, qy] of [run.A, run.B]) { g.beginPath(); g.arc(qx, qy, hw, 0, TAU); g.fill(); }
    for (const c of run.cells) { const extra = arms[c] & ~run.own.get(c); if (!extra) continue; const x = c % cols, y = (c / cols) | 0;
      for (const b of BITS) { if (!(extra & b)) continue; const mx = (x + 0.5 + DX[b] * 0.5) * P, my = (y + 0.5 + DY[b] * 0.5) * P, ux = -DX[b], uy = -DY[b], u = run.u;
        const den = ux * u[1] - uy * u[0]; let t = den ? ((ax - mx) * u[1] - (ay - my) * u[0]) / den : P / 2; if (t <= 1) continue; if (t > P) t = P / 2; /* the side street runs in to the slanted road's middle line */
        const aw = armW(c, b) + e, ex = mx + ux * t, ey = my + uy * t; g.beginPath(); if (DX[b]) g.rect(Math.min(mx, ex), my - aw / 2, Math.abs(ex - mx), aw); else g.rect(mx - aw / 2, Math.min(my, ey), aw, Math.abs(ey - my)); g.fill(); } }
  };
  const roadCells = []; for (let i = 0; i < n; i++) if (ek[i] === ROAD) roadCells.push(i);
  const ramps = plan.ramps || [];
  const rampRing = (e) => { for (const r of ramps) { g.lineWidth = RW[2] * 0.8 + e; g.beginPath(); g.arc((r.x + 0.5) * P, (r.y + 0.5) * P, (r.r || 1) * P, 0, TAU); g.stroke(); } };
  /* pass 1: gutter / shoulder; pass 2: the road surface */
  g.strokeStyle = C.gutter; rampRing(5 * s);
  for (const i of roadCells) { if (diagOf[i]) continue; g.fillStyle = er[i] >= 3 ? C.shoulder : C.gutter; roadShape(i, er[i] >= 3 ? 6 * s : 5 * s); }
  for (const run of runs) { g.fillStyle = run.rank >= 3 ? C.shoulder : C.gutter; diagShape(run, run.rank >= 3 ? 6 * s : 5 * s); }
  g.strokeStyle = C.road[2]; rampRing(0);
  /* the loops' thin edge lines go under the roads they meet */
  if (!PAST && ramps.length) { g.strokeStyle = rgba(FUT ? C.line : C.white, 0.6); g.lineWidth = Math.max(1, 1.2 * s); g.beginPath(); for (const r of ramps) for (const o of [-1, 1]) { const rad = (r.r || 1) * P + o * (RW[2] * 0.4 - 3 * s); g.moveTo((r.x + 0.5) * P + rad, (r.y + 0.5) * P); g.arc((r.x + 0.5) * P, (r.y + 0.5) * P, rad, 0, TAU); } g.stroke(); }
  for (const i of roadCells) { if (diagOf[i]) continue; g.fillStyle = eb[i] ? C.bridge : C.road[er[i]] || C.road[1]; roadShape(i, 0); }
  for (const run of runs) { g.fillStyle = C.road[run.rank] || C.road[1]; diagShape(run, 0); }

  /* wear: speckles and patches on the road surface */
  g.fillStyle = C.wear; g.beginPath(); for (const i of roadCells) { if (eb[i] || diagOf[i]) continue; const cx = (i % cols) * P + P / 2, cy = ((i / cols) | 0) * P + P / 2, sp = RW[1] * 0.85; for (let k = 0; k < 16; k++) g.rect(cx + (rB() - 0.5) * sp, cy + (rB() - 0.5) * sp, 2 * s, 2 * s); } g.fill();
  g.fillStyle = C.patch; g.beginPath(); for (const i of roadCells) { if (eb[i] || diagOf[i] || rB() > 0.2) continue; const cx = (i % cols) * P + P / 2, cy = ((i / cols) | 0) * P + P / 2, ex = cx + (rB() - 0.5) * 12 * s, ey = cy + (rB() - 0.5) * 12 * s; g.moveTo(ex + 8 * s, ey); g.ellipse(ex, ey, (5 + rB() * 7) * s, (4 + rB() * 5) * s, rB() * 3, 0, TAU); } g.fill();

  /* ---------- 6. markings ---------- */
  const dashA = [10 * s, 6 * s];
  const specs = PAST ? [null, [-9, 9], [-15, -6, 6, 15], [-18, -8, 8, 18]].map((l) => l && l.map((o) => ({ off: o * s, col: C.rut, lw: 3 * s, dash: null })))
    : (() => { const lw = FUT ? 1.3 * s : 2 * s, Y = C.line, Wt = FUT ? C.line : C.white; return [null,
      [{ off: -2.4 * s, col: Y, lw, dash: null }, { off: 2.4 * s, col: Y, lw, dash: null }],
      [{ off: -3 * s, col: Y, lw, dash: null }, { off: 3 * s, col: Y, lw, dash: null }, { off: -13 * s, col: rgba(Wt, 0.8), lw: lw * 0.8, dash: dashA }, { off: 13 * s, col: rgba(Wt, 0.8), lw: lw * 0.8, dash: dashA }],
      [{ off: 0, col: rgba(Wt, 0.9), lw, dash: dashA }, { off: -25 * s, col: rgba(Wt, 0.85), lw: lw * 0.9, dash: null }, { off: 25 * s, col: rgba(Wt, 0.85), lw: lw * 0.9, dash: null }]]; })();
  const paths = specs.map((l) => l && l.map(() => new Path2D()));
  const stopShort = 11 * s, zebras = [];
  const junc = (j) => j >= 0 && ek[j] === ROAD && cnt(arms[j]) >= 3;
  const exitEnd = (i, b) => { const j = nb(i, b); return j >= 0 && ek[j] === ROAD && onRing(j % cols, (j / cols) | 0) && !onRing(i % cols, (i / cols) | 0); };
  /* one crossing: bars 3 px wide every 6 px across the road, `dep` deep, starting 1 px in from (px, py) and running along (ux, uy) */
  const zebraAt = (px, py, ux, uy, half, dep, trimPlus) => { const nx = -uy, ny = ux, q = []; for (let k = -half; k < half - 2 * s - trimPlus; k += 6 * s) { const ax = px + ux + nx * k, ay = py + uy + ny * k, bw = 3 * s; q.push([ax, ay, ax + nx * bw, ay + ny * bw, ax + nx * bw + ux * dep, ay + ny * bw + uy * dep, ax + ux * dep, ay + uy * dep]); } return q; };
  const zebraEdge = (i, b, other) => { const x = i % cols, y = (i / cols) | 0, mx = (x + 0.5 + DX[b] * 0.5) * P, my = (y + 0.5 + DY[b] * 0.5) * P, ux = -DX[b], uy = -DY[b], half = roadW(i) / 2 - 2 * s;
    if (!other) return zebraAt(mx, my, ux, uy, half, 8 * s, 0); /* on a bend: a little shallower, kept off the inside of the curve */
    if (DX[other] * -uy + DY[other] * ux > 0) return zebraAt(mx, my, ux, uy, half, 6 * s, 3 * s); const z = zebraAt(mx, my, ux, uy, half - 3 * s, 6 * s, -3 * s); return z; };
  const zebraEnd = (i, bEnd) => { const x = i % cols, y = (i / cols) | 0, w0 = roadW(i), ex = (x + 0.5) * P + DX[bEnd] * (w0 / 2 - 2 * s), ey = (y + 0.5) * P + DY[bEnd] * (w0 / 2 - 2 * s); return zebraAt(ex, ey, -DX[bEnd], -DY[bEnd], w0 / 2 - 2 * s, 8 * s, 0); };
  const builtUp = (x, y) => { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && built(kAt(x + dx, y + dy))) c++; return c >= 2; };
  for (const i of roadCells) {
    if (eb[i] || diagOf[i] || xing[i]) continue; const a = arms[i], d = cnt(a); if (!d) continue;
    const rk = er[i] || 1; let sp = specs[rk], pp = paths[rk]; if (!sp) continue;
    const x = i % cols, y = (i / cols) | 0, X = x * P, Y = y * P, cx = X + P / 2, cy = Y + P / 2;
    if (d >= 3) { /* a highway runs its lane marks straight through a junction with a smaller road; the edge line breaks where the other road joins */
      const thr = (b1, b2) => !!((a & b1) && (a & b2) && er[nb(i, b1)] >= 3 && er[nb(i, b2)] >= 3), h = thr(8, 2), v = thr(1, 4); if (h === v || !specs[3]) continue; sp = specs[3]; pp = paths[3];
      sp.forEach((q, m) => { if (m && (a & (h ? (m === 1 ? 1 : 4) : (m === 1 ? 8 : 2)))) return; if (h) { pp[m].moveTo(X, cy + q.off); pp[m].lineTo(X + P, cy + q.off); } else { pp[m].moveTo(cx + q.off, Y); pp[m].lineTo(cx + q.off, Y + P); } }); continue; }
    const ends = (b) => { const j = nb(i, b); return j >= 0 && (junc(j) || (ek[j] === ROAD && xing[j])) && !(rk >= 3 && !xing[j]) || (rk < 3 && exitEnd(i, b)); };
    if (isBend(a)) { const k = bendOf(i, a), sg = k.ccw ? -1 : 1, tp = ends(a & 10) ? stopShort : 0, tq = ends(a & 5) ? stopShort : 0; /* the curve stops short of a crossing at either end */
      sp.forEach((q, m) => { const r = P / 2 + q.off; if (r <= 0) return; const p0 = k.p + sg * tp / r, q0 = k.q - sg * tq / r; pp[m].moveTo(k.kx + Math.cos(p0) * r, k.ky + Math.sin(p0) * r); pp[m].arc(k.kx, k.ky, r, p0, q0, k.ccw); }); continue; }
    const hz = !!(a & 10), lo = hz ? 8 : 1, hi = hz ? 2 : 4, base = hz ? X : Y, c0 = hz ? cx : cy;
    let s0 = a & lo ? (ends(lo) ? base + stopShort : base) : c0 + (bulbs.has(i) ? 0 : 6 * s), s1 = a & hi ? (ends(hi) ? base + P - stopShort : base + P) : c0 - (bulbs.has(i) ? 0 : 6 * s);
    if (d === 1 && (a & lo)) s1 = c0 + (bulbs.has(i) ? 0 : -6 * s); if (d === 1 && (a & hi)) s0 = c0 + (bulbs.has(i) ? 0 : 6 * s);
    const fromHi = (a & hi) && !ends(hi) && (!(a & lo) || ends(lo)), A0 = fromHi ? s1 : s0, A1 = fromHi ? s0 : s1;
    sp.forEach((q, m) => { if (hz) { pp[m].moveTo(A0, cy + q.off); pp[m].lineTo(A1, cy + q.off); } else { pp[m].moveTo(cx + q.off, A0); pp[m].lineTo(cx + q.off, A1); } });
  }
  /* zebra crossings (Sean, Dec 19: every street end gets one): every street or main road arm where it meets a junction (whatever is beside it,
     and across the side road only where it meets a highway), the last cell before a road runs off the map, a bar at a plain dead end
     (a turning circle is its own ending), and square across a slanted road that meets a junction. None on bridges or level crossings. */
  if (!PAST) for (const i of roadCells) {
    if (eb[i] || xing[i] || diagOf[i] || er[i] >= 3) continue; const a = arms[i], d = cnt(a); if (!d || d >= 3) continue;
    for (const b of BITS) { if (!(a & b)) continue; const j = nb(i, b); if (j < 0) continue;
      if ((junc(j) && !eb[j] && !xing[j]) || exitEnd(i, b)) zebras.push(zebraEdge(i, b, isBend(a) ? a & ~b : 0)); }
    if (d === 1 && !bulbs.has(i) && ec[i] === a) zebras.push(zebraEnd(i, OPP[a]));
  }
  if (!PAST) for (const run of runs) { if (run.rank >= 3) continue; const c0 = run.cells[0], cL = run.cells[run.cells.length - 1];
    if (junc(nb(c0, run.own.get(c0) & ~(run.cells.length > 1 ? bitTo(c0, run.cells[1]) : 0)))) zebras.push(zebraAt(run.A[0], run.A[1], run.u[0], run.u[1], RW[run.rank] / 2 - 2 * s, 8 * s, 0));
    if (junc(nb(cL, run.own.get(cL) & ~(run.cells.length > 1 ? bitTo(cL, run.cells[run.cells.length - 2]) : 0)))) zebras.push(zebraAt(run.B[0], run.B[1], -run.u[0], -run.u[1], RW[run.rank] / 2 - 2 * s, 8 * s, 0)); }
  /* a slanted road's marks are drawn clipped to its own cells, so its edge lines never cross the lanes of the straight road it joins */
  for (const run of runs) { const sp = specs[run.rank]; if (!sp) continue; const [nx, ny] = run.nrm, [ux, uy] = run.u, c0 = run.cells[0], cL = run.cells[run.cells.length - 1];
    const ta = run.rank < 3 && junc(nb(c0, run.own.get(c0) & ~bitTo(c0, run.cells[1]))) ? stopShort : -P / 2, tb = run.rank < 3 && junc(nb(cL, run.own.get(cL) & ~bitTo(cL, run.cells[run.cells.length - 2]))) ? stopShort : -P / 2;
    const ax = run.A[0] + ux * ta, ay = run.A[1] + uy * ta, bx = run.B[0] - ux * tb, by = run.B[1] - uy * tb;
    run.lp = sp.map((q) => { const p = new Path2D(); p.moveTo(ax + nx * q.off, ay + ny * q.off); p.lineTo(bx + nx * q.off, by + ny * q.off); return p; }); }
  g.lineCap = 'butt';
  specs.forEach((l, rk) => { if (!l) return; l.forEach((q, m) => { g.strokeStyle = q.col; g.lineWidth = q.lw; g.setLineDash(q.dash || []); g.lineDashOffset = 0; g.stroke(paths[rk][m]); }); });
  for (const run of runs) { if (!run.lp) continue; g.save(); g.beginPath(); for (const c of run.cells) g.rect((c % cols) * P, ((c / cols) | 0) * P, P, P); g.clip();
    specs[run.rank].forEach((q, m) => { g.strokeStyle = q.col; g.lineWidth = q.lw; g.setLineDash(q.dash || []); g.lineDashOffset = 0; g.stroke(run.lp[m]); }); g.restore(); }
  g.setLineDash([]);
  /* the zebra crossings collected above, all in one fill */
  g.fillStyle = C.white; g.beginPath();
  /* never across a highway's own lanes: a bar whose middle lands on a rank 3 carriageway (or on the highway band through a junction) is dropped */
  const onHwy = (qx, qy) => { const x = Math.floor(qx / P), y = Math.floor(qy / P); if (x < 0 || y < 0 || x >= cols || y >= rows) return false; const i = y * cols + x; if (ek[i] !== ROAD) return false; if (er[i] >= 3) return true;
    const a = arms[i], hw = RW[3] / 2 + 3 * s, r3 = (b) => (a & b) && er[nb(i, b)] >= 3; return ((r3(8) && r3(2)) && Math.abs(qy - (y + 0.5) * P) < hw) || ((r3(1) && r3(4)) && Math.abs(qx - (x + 0.5) * P) < hw); };
  for (const z of zebras) for (const q of z) { if (onHwy((q[0] + q[4]) / 2, (q[1] + q[5]) / 2)) continue; g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.lineTo(q[4], q[5]); g.lineTo(q[6], q[7]); g.closePath(); }
  g.fill();

  /* level crossings: a timber / rubber panel, the rails across the road and stop lines */
  for (let i = 0; i < n; i++) { if (!xing[i]) continue; const x = i % cols, y = (i / cols) | 0, X = x * P, Y = y * P, cx = X + P / 2, cy = Y + P / 2, hzR = xing[i] === 1, w = roadW(i);
    g.fillStyle = C.panel; if (hzR) g.fillRect(cx - w / 2, cy - 13 * s, w, 26 * s); else g.fillRect(cx - 13 * s, cy - w / 2, 26 * s, w);
    g.strokeStyle = C.rail; g.lineWidth = Math.max(1, 2 * s); g.beginPath(); for (const o of [-7 * s, 7 * s]) { if (hzR) { g.moveTo(X, cy + o); g.lineTo(X + P, cy + o); } else { g.moveTo(cx + o, Y); g.lineTo(cx + o, Y + P); } } g.stroke();
    if (!PAST) { g.fillStyle = C.white; for (const sg of [-1, 1]) { const o = sg * 22 * s; if (hzR) g.fillRect(cx - w / 2 + 2 * s, cy + o - 1.5 * s, w - 4 * s, 3 * s); else g.fillRect(cx + o - 1.5 * s, cy - w / 2 + 2 * s, 3 * s, w - 4 * s); }
      g.fillStyle = rgba('#e8c040', 0.85); g.beginPath(); for (const sg of [-1, 1]) for (const k of [-1, 1]) { const o = sg * 30 * s; if (hzR) { g.moveTo(cx - 8 * s, cy + o - k * 5 * s); g.lineTo(cx + 8 * s, cy + o + k * 5 * s); } else { g.moveTo(cx + o - k * 5 * s, cy - 8 * s); g.lineTo(cx + o + k * 5 * s, cy + 8 * s); } } g.strokeStyle = rgba(C.white, 0.6); g.lineWidth = Math.max(1, 2 * s); g.stroke(); } }

  /* ---------- 7. life on the ground: manholes, puddles, drain grates, tyre marks, cracks in the pavement ---------- */
  for (const i of roadCells) { if (eb[i] || diagOf[i] || xing[i]) continue; const a = arms[i]; if (a !== 5 && a !== 10) continue; const x = i % cols, y = (i / cols) | 0, X = x * P, Y = y * P, cx = X + P / 2, cy = Y + P / 2, hz = a === 10, rw = roadW(i);
    if (C.manhole && er[i] < 3 && rC() < 0.08) { const mx = cx + (hz ? 0 : 9 * s), my = cy + (hz ? 9 * s : 0); g.fillStyle = C.manhole; g.strokeStyle = C.manLn; g.lineWidth = Math.max(1, s); g.beginPath(); g.arc(mx, my, 4 * s, 0, TAU); g.fill(); g.stroke(); }
    if (C.puddle && rC() < 0.14) { const qx = cx + (rC() - 0.5) * rw * 0.6, qy = cy + (rC() - 0.5) * rw * 0.6, rx = (4 + rC() * 6) * s, ry = (3 + rC() * 4) * s, an = rC() * 3; g.fillStyle = C.puddle; g.beginPath(); g.ellipse(qx, qy, rx, ry, an, 0, TAU); g.fill(); g.strokeStyle = C.glint; g.lineWidth = Math.max(1, s); g.beginPath(); g.ellipse(qx, qy, rx * 0.7, ry * 0.6, an, 3.6, 5.4); g.stroke(); }
    if (C.grate && er[i] < 3 && rC() < 0.2) { const o = rw / 2 - 3 * s; g.fillStyle = C.grate; if (hz) g.fillRect(cx - 4 * s, cy + (rC() < 0.5 ? -o - 2 * s : o - 1 * s), 8 * s, 3 * s); else g.fillRect(cx + (rC() < 0.5 ? -o - 2 * s : o - 1 * s), cy - 4 * s, 3 * s, 8 * s); }
    if (C.tyre && rC() < 0.12) { g.strokeStyle = rgba(C.tyre, 0.8); g.lineWidth = 2 * s; for (const o of [-7 * s, -3 * s]) { g.beginPath(); if (hz) { g.moveTo(X + 6 * s, cy + o + 12 * s); g.quadraticCurveTo(cx, cy + o + 16 * s, X + P - 6 * s, cy + o + 11 * s); } else { g.moveTo(cx + o + 12 * s, Y + 6 * s); g.quadraticCurveTo(cx + o + 16 * s, cy, cx + o + 11 * s, Y + P - 6 * s); } g.stroke(); } } }
  if (C.crack) { g.strokeStyle = C.crack; g.lineWidth = Math.max(1, s); g.beginPath();
    for (let i = 0; i < n; i++) { const k = ek[i]; if (!(k === PAVED || k === SHOP || k === MID || k === TOWER) || featAt[i] || rC() > 0.3) continue; const X = (i % cols) * P, Y = ((i / cols) | 0) * P; let qx = X + rC() * P, qy = Y + rC() * P; g.moveTo(qx, qy);
      for (let m = 0; m < 4; m++) { qx += (rC() - 0.5) * 16 * s; qy += (rC() - 0.5) * 16 * s; g.lineTo(Math.max(X, Math.min(X + P, qx)), Math.max(Y, Math.min(Y + P, qy))); } } g.stroke(); }

  /* ---------- 8. a very light speckle over everything, so big areas are not flat (two tiles of different sizes, so no repeat shows) ---------- */
  for (const [size, cnt2] of [[Math.round(97 * s) || 24, 260], [Math.round(131 * s) || 32, 380]]) {
    const pat = tile(Math.max(16, size), null, [['rgba(255,255,255,0.045)', cnt2, px(1.5), px(1.5)], ['rgba(0,0,0,0.06)', cnt2, px(1.5), px(1.5)]]); g.fillStyle = pat; g.fillRect(0, 0, CW, CH); }

  g.restore();
  return { base: baseCol, ms: clock() - T0 };
}
