/* The six designed towns, as the games see them. planTown() turns a plan (src/town/plans.js) into the grid every game already
   understands (maze[y][x]: true = blocked), picks this round's big targets the way the games always have, and hangs the plan and
   a few helpers on it. buildCity (src/city.js) sees maze.plan and builds the town from the plan; without it nothing changes.
   paintMiniMap() draws a plan town small for the games' radar / mini maps. ?town=old in the address keeps the old maze towns. */
import { makePlan, K, OPEN } from './plans.js';
import { faceOf, facesOf } from './face.js';
import { paintGround } from './ground.js';
import { buildFeature, buildSmall } from './features.js';
import { buildWater, waterMask } from './water.js';

/* the pieces buildCity calls for a designed town (city.js never imports this folder: a page that only builds maze towns does not load it) */
export const KIT = { paintGround, buildFeature, buildSmall, buildWater, waterMask, faceOf, facesOf, K };
import { mulberry32 } from '../city.js';
import { eraFamily } from '../eras/kits.js';
import { townLook } from '../eras/townLooks.js';

export const townEra = () => eraFamily(); /* 'past' | 'now' | 'future': the era's look family (eras/list.js town), so a new era builds as its family until it has its own town art */
export const oldTowns = () => { try { return /[?&]town=old\b/.test(location.search || ''); } catch { return false; } };

const EXTRA = ['cemetery', 'weather', 'firestation', 'police', 'sewage', 'radio'];
const BUILT = (k) => k >= K.HOUSE && k <= K.FEAT;

/* levelIndex 0..5, size (cells across, odd), seed (any integer). poiN: how many big targets this round (fairground included).
   nuclear: the nuclear plant may be one of them. first: a poi type to put first (Zombie Air Raid: 'cemetery'). opts.flip forces a variant. */
export function planTown(levelIndex, size, seed, { poiN = 4, nuclear = false, first = null, flip } = {}) {
  const src = makePlan(levelIndex, size, seed, flip == null ? undefined : { flip });
  const plan = { ...src, kind: src.kind.slice() }; /* our own copy of the kinds: unused poi lots become woods */
  const { cols, rows } = plan, idx = (x, y) => y * cols + x, rng = mulberry32((seed | 0) * 977 + levelIndex * 131 + 7);
  /* this round's big targets: the games' own rule */
  const extra = EXTRA.slice(); for (let i = extra.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [extra[i], extra[j]] = [extra[j], extra[i]]; }
  const want = []; for (const t of [first, 'power', 'water', nuclear ? 'nuclear' : null, ...extra]) if (t && !want.includes(t)) want.push(t);
  const forced = new Map(), used = new Set();
  if (plan.fair) { const { x, y } = plan.fair; forced.set(idx(x, y), 'ferris'); forced.set(idx(x + 1, y), 'coaster'); forced.set(idx(x + 2, y), 'carousel'); }
  for (const t of want.slice(0, Math.max(0, poiN - 1))) { const p = (plan.pois || []).find((q) => q.type === t && !used.has(q)); if (!p) continue; used.add(p); forced.set(idx(p.x, p.y), t); }
  for (const p of plan.pois || []) if (!used.has(p)) plan.kind[idx(p.x, p.y)] = K.WOODS; /* a poi lot this round does not use: a clump of trees */
  plan.roundPois = [...used];
  const kind = plan.kind, kindAt = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? K.EDGE : kind[idx(x, y)]);
  const maze = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => !OPEN(kind[idx(x, y)])));
  maze.avenues = null; maze.plan = plan; maze.kit = plan.kit = KIT; maze.forcedLandmarks = forced;
  maze.drive = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => kind[idx(x, y)] !== K.ROAD));
  maze.spawn = []; for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) { const i = idx(x, y), k = kind[i]; if ((k === K.ROAD && plan.rank[i] !== 3 && !plan.bridge[i]) || k === K.PAVED || k === K.GRASS) maze.spawn.push([x, y]); }
  const diag = new Set(), bulb = new Set(); for (const d of plan.diags || []) for (const [x, y] of d.cells) diag.add(idx(x, y)); for (const [x, y] of plan.bulbs || []) bulb.add(idx(x, y));
  maze.isDiag = (x, y) => diag.has(idx(x, y)); maze.isBulb = (x, y) => bulb.has(idx(x, y)); maze.kindAt = kindAt;
  maze.isWater = (x, y) => kindAt(x, y) === K.WATER || (x >= 0 && y >= 0 && x < cols && y < rows && !!plan.bridge[idx(x, y)]);
  maze.park = (x, y) => { const k = kindAt(x, y); return OPEN(k) && k !== K.ROAD; }; /* (Horde Havoc!: cars keep to the roads, puddles lift only at real kerbs) */
  /* the old map-builder structure, filled from the plan where it fits (buildCity builds plan towns from the plan itself; this is for anything else that reads it) */
  const S = (f) => { const s = new Set(); for (let i = 0; i < kind.length; i++) if (f(kind[i], i)) s.add(i); return s; };
  const conn = new Map(); for (let i = 0; i < kind.length; i++) if (kind[i] === K.ROAD) conn.set(i, plan.conn[i]);
  maze.custom = { landmarks: forced, houses: S((k) => k === K.HOUSE), parks: S((k) => k === K.GRASS), avenue: S((k, i) => k === K.ROAD && plan.rank[i] >= 2), cross: new Set(), plaza: S((k) => k === K.PAVED),
    towers: S((k) => k === K.TOWER), trees: S((k) => k === K.WOODS), benches: new Set(), cars: new Set((plan.parking || []).map(([x, y]) => idx(x, y))), conn, vars: new Map(), border: 0 };
  return maze;
}

/* A small top-down map of a plan town: roads light, buildings mid, fields dark, water blue, the railway dashed. px: pixels per cell. */
const MINI = { field: '#24342a', grass: '#2f4a34', paved: '#7a868a', road: '#d6dee0', main: '#eef2f2', high: '#f6e9a8', rail: '#5a4a3a', railDash: '#c8b89a', water: '#2a6a9a', woods: '#1a3020', built: '#6a7880', edge: '#1c2a22' };
export function paintMiniMap(ctx, maze, px, x0 = 0, y0 = 0, pal) {
  const TL = townLook(), P = { ...MINI, ...((TL && TL.mini) || {}), ...(pal || {}) }, plan = maze.plan, rows = maze.length, cols = maze[0].length;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let c;
    if (!plan) c = maze[y][x] ? P.built : P.road;
    else { const i = y * cols + x, k = plan.kind[i];
      c = plan.bridge[i] ? P.water : k === K.ROAD ? (plan.rank[i] === 3 ? P.high : plan.rank[i] === 2 ? P.main : P.road) : k === K.RAIL ? P.rail : k === K.WATER ? P.water : k === K.WOODS ? P.woods : k === K.FIELD ? P.field : k === K.GRASS ? P.grass : k === K.PAVED ? P.paved : k === K.EDGE ? (maze.isWater(Math.min(cols - 2, Math.max(1, x)), Math.min(rows - 2, Math.max(1, y))) ? P.water : P.edge) : BUILT(k) ? P.built : P.field; }
    ctx.fillStyle = c; ctx.fillRect(x0 + x * px, y0 + y * px, px, px);
  }
  if (!plan) return;
  /* bridges: the road or track drawn over the water, narrower */
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = y * cols + x; if (!plan.bridge[i]) continue; const ns = plan.conn[i] & 5, q = Math.max(1, px * 0.5);
    ctx.fillStyle = plan.kind[i] === K.RAIL ? P.railDash : P.road; if (ns) ctx.fillRect(x0 + x * px + (px - q) / 2, y0 + y * px, q, px); else ctx.fillRect(x0 + x * px, y0 + y * px + (px - q) / 2, px, q); }
  /* the railway: a dash in the middle of every track cell, along its run */
  ctx.fillStyle = P.railDash; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = y * cols + x; if (plan.kind[i] !== K.RAIL || plan.bridge[i]) continue; const ns = (plan.conn[i] & 5) && !(plan.conn[i] & 10), d = Math.max(1, px * 0.4), t = Math.max(1, px * 0.2);
    if (ns) ctx.fillRect(x0 + x * px + (px - t) / 2, y0 + y * px + (px - d) / 2, t, d); else ctx.fillRect(x0 + x * px + (px - d) / 2, y0 + y * px + (px - t) / 2, d, t); }
}
