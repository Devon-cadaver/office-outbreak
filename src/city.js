// City maze: grid of street cells and building cells, generated per level.
// Visual style (from reference art): isometric rainy night, teal/purple palette,
// flat shading, big glowing windows, warm street lamps, wires, trees, parked cars.
import * as THREE from 'three';
import { isFuture, isPast, hoverize, buildWagon, eraTank } from './era.js';
import { townLook, townKit, flattenModel } from './eras/townLooks.js';
import { eraId } from './eras/kits.js';
import { makeCar } from './car.js';
import { pickLandmarks, buildLandmark, resetLandmarks, updateLandmarks } from './landmarks.js';
import { createSeason } from './season.js';
import { createDetail } from './detail.js';
import { isLite } from './lite.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Seasonal decorations are hundreds of tiny meshes (bulbs, fences, pumpkins, bunting...). Merge the static ones that share a
// parent, an owner building and a material into a single mesh, so a decorated town costs a fraction of the draw calls.
// Each building keeps its own merged pieces, so wrecking it still takes its decorations with it.
// Plain solid colours (unlit or Lambert, no texture, no glow) go further: their colour is baked into the vertices so all of an
// owner's solid decorations share one material and draw in one go.
const vcMats = new Map(); const vcMat = (kind, side) => { const k = kind + side; if (!vcMats.has(k)) vcMats.set(k, kind === 'B' ? new THREE.MeshBasicMaterial({ vertexColors: true, side }) : new THREE.MeshLambertMaterial({ vertexColors: true, side, flatShading: kind === 'LF' })); return vcMats.get(k); };
const plainKind = (mt) => { if (mt.transparent || mt.map || mt.vertexColors) return null; if (mt.type === 'MeshBasicMaterial') return 'B'; if (mt.type === 'MeshLambertMaterial' && (!mt.emissive || mt.emissive.getHex() === 0)) return mt.flatShading ? 'LF' : 'L'; return null; };
function batchDecor(root, skip) {
  // pieces built onto other pieces (wreath berries, gift bows, snowman parts) move up to the nearest group, in place, so they can merge too;
  // anything riding an animated piece stays put
  root.updateMatrixWorld(true); const nested = []; root.traverse((m) => { if (m.isMesh && m.userData.deco && m.parent && m.parent.isMesh) nested.push(m); });
  for (const m of nested) { let anc = m.parent, moving = false; while (anc && anc.isMesh) { if (skip.has(anc)) moving = true; anc = anc.parent; } if (anc && !moving) anc.attach(m); }
  const buckets = new Map();
  root.traverse((m) => { if (!m.isMesh || !m.userData.deco || skip.has(m) || m.children.length || !m.parent || m.parent.isMesh || Array.isArray(m.material)) return; if (![m.position.x, m.position.y, m.position.z, m.scale.x, m.scale.y, m.scale.z].every(Number.isFinite)) return;
    const kind = plainKind(m.material); const key = m.parent.uuid + '|' + (m.userData.owner || 0) + '|' + (kind ? kind + m.material.side : m.material.uuid);
    let b = buckets.get(key); if (!b) buckets.set(key, (b = { parent: m.parent, mat: kind ? vcMat(kind, m.material.side) : m.material, vc: !!kind, list: [] })); b.list.push(m); });
  const map = new Map();
  for (const b of buckets.values()) {
    if (b.list.length < 2 && !b.vc) continue;
    const geos = b.list.map((m) => { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); g.applyMatrix4(m.matrix); if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (b.vc) { const c = m.material.color, n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); } return g; });
    const merged = mergeGeometries(geos); if (!merged) continue;
    const mm = new THREE.Mesh(merged, b.mat); mm.userData.deco = 1; mm.userData.owner = b.list[0].userData.owner; b.parent.add(mm);
    for (const m of b.list) { b.parent.remove(m); map.set(m, mm); }
  }
  return map;
}
import { equippedSkin, ghostify } from './skins.js';

export const CELL = 3; // world units per grid cell

export function generateMaze(cols, rows, loops, rng = Math.random) {
  const wall = Array.from({ length: rows }, () => Array(cols).fill(true));
  const carve = (x, y) => { wall[y][x] = false; };
  const stack = [[1, 1]]; carve(1, 1);
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = dirs.map(([dx, dy]) => [x + dx, y + dy, x + dx / 2, y + dy / 2])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && wall[ny][nx]);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, mx, my] = options[(rng() * options.length) | 0];
    carve(mx, my); carve(nx, ny); stack.push([nx, ny]);
  }
  let punched = 0, guard = 0;
  while (punched < loops && guard++ < 5000) {
    const x = 1 + ((rng() * (cols - 2)) | 0), y = 1 + ((rng() * (rows - 2)) | 0);
    if (!wall[y][x]) continue;
    const h = !wall[y][x - 1] && !wall[y][x + 1], v = !wall[y - 1][x] && !wall[y + 1][x];
    if (h !== v) {
      wall[y][x] = false;
      // a loop that opens a 2x2 block makes a wide area; allow a few of those (they become small parks) and refuse the rest
      const blk = (bx, by) => !wall[by]?.[bx] && !wall[by]?.[bx + 1] && !wall[by + 1]?.[bx] && !wall[by + 1]?.[bx + 1];
      const makesBlock = blk(x, y) || blk(x - 1, y) || blk(x, y - 1) || blk(x - 1, y - 1);
      if (makesBlock && rng() > 0.1) { wall[y][x] = true; continue; }
      punched++;
    }
  }
  return wall;
}

export const toWorld = (cx, cy, cols, rows) => ({ x: (cx - (cols - 1) / 2) * CELL, z: (cy - (rows - 1) / 2) * CELL });
export const toCell = (x, z, cols, rows) => ({ cx: Math.round(x / CELL + (cols - 1) / 2), cy: Math.round(z / CELL + (rows - 1) / 2) });

export function flowField(wall, tx, ty) {
  const rows = wall.length, cols = wall[0].length;
  const dist = new Int32Array(rows * cols).fill(-1);
  if (wall[ty]?.[tx] !== false) return dist;
  const q = [ty * cols + tx]; dist[ty * cols + tx] = 0;
  for (let i = 0; i < q.length; i++) {
    const p = q[i], x = p % cols, y = (p / cols) | 0, d = dist[p];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || wall[ny][nx]) continue;
      const np = ny * cols + nx; if (dist[np] >= 0) continue;
      dist[np] = d + 1; q.push(np);
    }
  }
  return dist;
}

// Shortest path (list of [cx, cy]) between two street cells, excluding the start cell.
export function findPath(wall, from, to) {
  const rows = wall.length, cols = wall[0].length;
  const dist = flowField(wall, to.cx, to.cy);
  if (dist[from.cy * cols + from.cx] < 0) return [];
  const path = []; let x = from.cx, y = from.cy;
  while (!(x === to.cx && y === to.cy)) {
    let best = null, bd = dist[y * cols + x];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue; const d = dist[ny * cols + nx]; if (d >= 0 && d < bd) { bd = d; best = [nx, ny]; } }
    if (!best) break; [x, y] = best; path.push([x, y]);
  }
  return path;
}

export function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export const NIGHT = {
  sky: 0x1c3a3a, ground: 0x264846,
  buildings: [0x4c6b6c, 0x3f5e68, 0x5a6a7c, 0x4a5b70, 0x55707a, 0x3e5a5a, 0x5f6b86, 0x476770, 0x6a4f7a, 0x3a5f6a],
  roof: 0x6c8488, cars: [0x7a3f8a, 0x8c2d6b, 0x2f8a6c, 0x3f6f9a, 0x6a2d4a, 0x2a6f7a, 0x9a3a4a, 0x3f8a3a],
  lamp: 0xffe27a, leaves: 0x2e8a63, trunk: 0x6a5a3a, wire: 0x0e1a1a, eye: 0xb8ffff,
};

// ---------- textures ----------
let T = null;
function makeTextures() {
  if (T) return T;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const tex = (c, repeat = false) => { const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  // facades. Four floors to a texture, each floor lit its own way, so one texture (and one draw) gives a whole street of
  // buildings their own pattern of lit windows. Four looks: brick walk-ups with sills and blinds, concrete offices with
  // ribbon windows, glass towers, and plank fronts for the Wild West. The wall is white: each building's colour tints it.
  const facade = (style) => {
    const [wc, wg] = canvas(64, 128), [ec, eg] = canvas(64, 128), nr = mulberry32(style.length * 77 + 5);
    wg.fillStyle = '#fff'; wg.fillRect(0, 0, 64, 128); eg.fillStyle = '#000'; eg.fillRect(0, 0, 64, 128);
    const pane = (x, y, w, h, lit, warm) => { wg.fillStyle = lit ? (warm ? '#fff8c0' : '#cfe4f4') : '#34506e'; wg.fillRect(x, y, w, h); if (lit) { eg.fillStyle = warm ? '#f6e94a' : '#8fb8d8'; eg.fillRect(x, y, w, h); } };
    const dark = (x, y, w, h, c = '#222') => { wg.fillStyle = c; wg.fillRect(x, y, w, h); eg.fillStyle = '#000'; eg.fillRect(x, y, w, h); };
    for (let f = 0; f < 4; f++) { const Y = f * 32;
      if (style === 'brick') { // courses of brick with staggered joints; two sash windows, a sill under each, some blinds half down
        wg.fillStyle = '#dedede'; for (let r = 0; r < 8; r++) { wg.fillRect(0, Y + r * 4 + 3, 64, 1); for (let c = 0; c < 8; c++) wg.fillRect(c * 8 + (r % 2 ? 4 : 0), Y + r * 4, 1, 3); }
        for (const x of [7, 37]) { const lit = nr() < 0.42; dark(x - 1, Y + 6, 22, 20, '#2a2a2a'); pane(x, Y + 7, 20, 18, lit, true); dark(x + 9, Y + 7, 2, 18); dark(x, Y + 15, 20, 2);
          if (lit && nr() < 0.5) { wg.fillStyle = '#e8c890'; wg.fillRect(x, Y + 7, 20, 6); eg.fillStyle = '#9a8030'; eg.fillRect(x, Y + 7, 20, 6); }
          wg.fillStyle = '#f6f6f6'; wg.fillRect(x - 2, Y + 26, 24, 2); eg.fillStyle = '#000'; eg.fillRect(x - 2, Y + 26, 24, 2); }
      } else if (style === 'panel') { // concrete: a ribbon of four panes between spandrel bands
        wg.fillStyle = '#e6e6e6'; wg.fillRect(0, Y, 64, 5); wg.fillStyle = '#d0d0d0'; wg.fillRect(0, Y + 27, 64, 5); wg.fillStyle = '#bcbcbc'; wg.fillRect(0, Y + 31, 64, 1);
        dark(2, Y + 7, 60, 19, '#1e2a30'); for (let i = 0; i < 4; i++) pane(3 + i * 15, Y + 8, 13, 17, nr() < 0.38, nr() < 0.6);
      } else if (style === 'glass') { // curtain wall: glass edge to edge in a thin grid, a band of sky caught in each dark pane
        dark(0, Y, 64, 32, '#1a2630'); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const lit = nr() < 0.2; pane(i * 16 + 1, Y + j * 16 + 1, 14, 14, lit, nr() < 0.45); if (!lit) { wg.fillStyle = '#44668a'; wg.fillRect(i * 16 + 1, Y + j * 16 + 1, 14, 4); } }
      } else { // plank: upright boards, a skirting board, two small sash windows
        wg.fillStyle = '#d6d6d6'; for (let c = 0; c < 8; c++) wg.fillRect(c * 8, Y, 1, 32); wg.fillStyle = '#e8e8e8'; wg.fillRect(0, Y + 30, 64, 2);
        for (const x of [9, 39]) { const lit = nr() < 0.4; dark(x - 1, Y + 7, 18, 18, '#3a2a1a'); pane(x, Y + 8, 16, 16, lit, true); dark(x + 7, Y + 8, 2, 16, '#3a2a1a'); dark(x, Y + 15, 16, 2, '#3a2a1a'); }
      } }
    return [tex(wc, true), tex(ec, true)];
  };
  const facades = { brick: facade('brick'), panel: facade('panel'), glass: facade('glass'), plank: facade('plank') };
  // house walls: clapboard, eight boards to a tile (tinted with the house's own colour)
  const [bc, bg] = canvas(32, 32); bg.fillStyle = '#fff'; bg.fillRect(0, 0, 32, 32); bg.fillStyle = '#d2d2d2'; for (let r = 0; r < 8; r++) bg.fillRect(0, r * 4 + 3, 32, 1); bg.fillStyle = '#ececec'; for (let r = 0; r < 8; r++) bg.fillRect(0, r * 4, 32, 1);
  const siding = tex(bc, true);

  const asphalt = (g) => { g.fillStyle = '#3e5257'; g.fillRect(0, 0, 96, 96); g.fillStyle = '#445a60'; const nr = mulberry32(96); for (let i = 0; i < 60; i++) g.fillRect((nr() * 96) | 0, (nr() * 96) | 0, 2, 2); };
  const [sc, sg] = canvas(96, 96); asphalt(sg);
  sg.fillStyle = '#e0cf6a'; sg.fillRect(0, 44, 96, 2); sg.fillRect(0, 50, 96, 2); // avenue: double yellow line
  const roadStraight = tex(sc);
  const [ssc, ssg] = canvas(96, 96); asphalt(ssg);
  const roadSide = tex(ssc);
  const [jc, jg] = canvas(96, 96); asphalt(jg);
  const roadJunction = tex(jc);
  const [cc, cg] = canvas(96, 96); asphalt(cg);
  const roadCorner = tex(cc);

  const [lc, lg] = canvas(64, 64);
  const grad = lg.createRadialGradient(32, 32, 2, 32, 32, 32); grad.addColorStop(0, 'rgba(255,226,122,0.6)'); grad.addColorStop(1, 'rgba(255,226,122,0)');
  lg.fillStyle = grad; lg.fillRect(0, 0, 64, 64);
  const lampPool = tex(lc);

  return (T = { facades, siding, roadStraight, roadSide, roadJunction, roadCorner, lampPool });
}

const box = new THREE.BoxGeometry(1, 1, 1);
// gabled roof prism, unit size: width 1 (x), depth 1 (z), height 1 (y), base at y=0, ridge along z
const roofGeo = (() => {
  // Gabled roof, unit size: x width, z depth (ridge runs along z), y height. Base at y=0.
  // Built from explicit outward-facing triangles (counter-clockwise seen from outside) and a closed underside.
  const L = -0.5, Rr = 0.5, F = 0.5, B = -0.5, T = 1;
  const tri = (a, b, cc) => [...a, ...b, ...cc];
  const v = [
    // left slope (faces -x): normal (-1, 0.5, 0)
    ...tri([L, 0, B], [0, T, F], [0, T, B]), ...tri([L, 0, B], [L, 0, F], [0, T, F]),
    // right slope (faces +x)
    ...tri([Rr, 0, B], [0, T, B], [0, T, F]), ...tri([Rr, 0, B], [0, T, F], [Rr, 0, F]),
    // front gable (faces +z)
    ...tri([L, 0, F], [Rr, 0, F], [0, T, F]),
    // back gable (faces -z)
    ...tri([Rr, 0, B], [L, 0, B], [0, T, B]),
    // underside (faces -y)
    ...tri([L, 0, B], [Rr, 0, B], [Rr, 0, F]), ...tri([L, 0, B], [Rr, 0, F], [L, 0, F]),
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
})();
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const cone = new THREE.ConeGeometry(0.5, 1, 8);
const ball = new THREE.IcosahedronGeometry(0.5, 1);
/* designed towns (src/town/index.js planTown): the cell kinds of src/town/plans.js, copied here so this file never imports the town modules
   (the pieces it calls for them, paintGround, buildFeature, buildSmall, buildWater and faceOf, come in on maze.kit) */
const PK = { EDGE: 0, FIELD: 1, GRASS: 2, PAVED: 3, ROAD: 4, RAIL: 5, WATER: 6, WOODS: 7, HOUSE: 8, SHOP: 9, MID: 10, TOWER: 11, IND: 12, TRAILER: 13, FEAT: 14 };

const SKY_CARS = !(typeof location !== 'undefined' && /[?&]skycars=0/.test(location.search || '')); /* (?skycars=0: none, for testing) */
function skyTraffic(group, W, D, rng) {
  const sky = new THREE.Group(); group.add(sky); const cars = []; const body = new THREE.BoxGeometry(1, 1, 1), pad = new THREE.CircleGeometry(0.5, 16);
  const cols = [0xe8eef4, 0x3af0ff, 0xff4fd8, 0x9aa6b8, 0xffd24a, 0x7a5aff];
  for (let i = 0; i < 14; i++) { const g = new THREE.Group(); const c = cols[i % cols.length];
    const hull = new THREE.Mesh(body, new THREE.MeshLambertMaterial({ color: c })); hull.scale.set(0.8, 0.3, 1.7); g.add(hull);
    const cab = new THREE.Mesh(body, new THREE.MeshLambertMaterial({ color: 0x1a2238 })); cab.scale.set(0.62, 0.26, 0.8); cab.position.set(0, 0.25, -0.1); g.add(cab);
    const glow = new THREE.Mesh(pad, new THREE.MeshBasicMaterial({ color: i % 2 ? 0x3af0ff : 0xff4fd8, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); glow.rotation.x = -Math.PI / 2; glow.position.y = -0.2; glow.scale.set(1, 1.8, 1); g.add(glow);
    for (const x of [-0.25, 0.25]) { const l = new THREE.Mesh(body, new THREE.MeshBasicMaterial({ color: 0xfff2c0 })); l.scale.set(0.14, 0.08, 0.04); l.position.set(x, 0, 0.86); g.add(l); }
    const alongX = i % 2 === 0, lane = (rng() - 0.5) * (alongX ? D : W) * 0.85, dir = rng() < 0.5 ? 1 : -1, y = 5.5 + (i % 4) * 0.9 + rng() * 0.4, span = (alongX ? W : D) / 2 + 6;
    g.scale.setScalar(0.9); g.rotation.y = alongX ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI); sky.add(g);
    cars.push({ g, alongX, lane, dir, y, span, s: (rng() * 2 - 1) * span, v: 3.5 + rng() * 3, t: rng() * 6 }); }
  const tick = (dt) => { for (const k of cars) { k.s += k.v * k.dir * dt; if (k.s > k.span) k.s = -k.span; else if (k.s < -k.span) k.s = k.span; k.t += dt;
    if (k.alongX) k.g.position.set(k.s, k.y + Math.sin(k.t * 2) * 0.1, k.lane); else k.g.position.set(k.lane, k.y + Math.sin(k.t * 2) * 0.1, k.s); } };
  tick(0); /* every car starts out in its lane, so the group is as wide as the town and the games' chunk sorters leave it alone (all at the middle, it was small enough to be sorted into the middle chunk and baked there) */
  /* Dec 18 2026, Sean: "why are the flying cars not destructible?" The games were never told about them. take(x, z, r, top) hands over every
     flying car within r of that spot and no higher than top: it stops flying here and the game wrecks it its own way (skyCars.js);
     flying: the ones still up, for a game that aims at them */
  const take = (x, z, r, top = Infinity) => { const out = []; for (let i = cars.length - 1; i >= 0; i--) { const p = cars[i].g.position; if (p.y <= top && Math.hypot(p.x - x, p.z - z) < r + 0.7) { out.push(cars[i].g); cars.splice(i, 1); } } return out; };
  return { tick, take, cars, get flying() { return cars.map((k) => k.g); } };
}
export function buildCity(scene, wall, level) {
  /* an era with a town look of its own (src/eras/townLooks.js: the Stone Age, Mars Colony): its builders and colours. null for the Present,
     the Wild West and the Future, which build exactly as before; every "TL ?" below is the new eras only */
  const TL = townLook(), TC = TL ? TL.city : null, MZ = TL ? TL.maze : null, EK = TL ? townKit(TL, level | 0) : null;
  const FUT = isFuture(), PAST = isPast(), LINE = MZ ? MZ.line : PAST ? '#6a4a2c' : FUT ? '#3af0ff' : '#e3c84f'; // the Future era: glass, neon and glowing roads; the Wild West: dirt, wood and wagon ruts
  const T = makeTextures(); resetLandmarks();
  const rows = wall.length, cols = wall[0].length;
  const group = new THREE.Group(); scene.add(group);
  /* a designed town: everything that reads plan below is for those only; a plain true/false grid builds exactly as before */
  const plan = wall.plan || null, kit = plan ? (wall.kit || plan.kit || {}) : null, ERA = PAST ? 'past' : FUT ? 'future' : 'now';
  const kAt = (x, y) => (!plan || x < 0 || y < 0 || x >= cols || y >= rows ? PK.EDGE : plan.kind[y * cols + x]), builtAt = (x, y) => kAt(x, y) >= PK.HOUSE, roadAt = (x, y) => kAt(x, y) === PK.ROAD, linkP = (x, y, bit) => roadAt(x, y) && !!(plan.conn[y * cols + x] & bit);
  const bulbAt = (x, y) => !!(plan && wall.isBulb && wall.isBulb(x, y)), diagAt = (x, y) => !!(plan && wall.isDiag && wall.isDiag(x, y)), rampAt = (x, y) => !!plan && (plan.ramps || []).some((r) => Math.hypot(x - r.x, y - r.y) < (r.r || 1) + 1.0); /* (a whole cell clear of the ring: things stand up to a metre off their cell centre) */ /* (a designed town: a dead end's turning circle, a diagonal road, a freeway ramp loop: no street furniture on them) */
  /* a point on the freeway's carriageway (a rank 3 road cell, its junctions included) or on a ramp loop: no pole, car or junk may stand there */
  const hwyPt = (px, pz) => { if (!plan) return false; const c = toCell(px, pz, cols, rows); if (roadAt(c.cx, c.cy) && plan.rank[c.cy * cols + c.cx] === 3) return true; return (plan.ramps || []).some((r) => { const rw = toWorld(r.x, r.y, cols, rows); return Math.hypot(px - rw.x, pz - rw.z) < (r.r || 1) * CELL + 1.7; }); };
  let water = null; const liveTicks = [];
  const obstacles = [], buildings = [], cars = [], hazards = [];
  const rng = mulberry32(level * 7919 + 13);
  const W = cols * CELL, D = rows * CELL;
  const M = (o) => new THREE.MeshLambertMaterial(o);
  const season = createSeason(scene, group, rng, W, D), WINTER = season.season === 'christmas';
  const add = (geo, mat, sx, sy, sz, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); return m; };
  // knockable props: each lives in its own group so a car can send the whole thing tumbling.
  // solid props block walkers until knocked; poles and lights never block anyone.
  const props = [];
  const prop = (x, z, kind, solid, hw = 0.2, hd = 0.2) => {
    const pg = new THREE.Group(); pg.position.set(x, 0, z); group.add(pg);
    const ob = solid ? { x, z, hw, hd } : null; if (ob) obstacles.push(ob);
    const p = { g: pg, x, z, kind, ob, knocked: false, t: 0 }; props.push(p);
    p.add = (geo, mat, sx, sy, sz, ax, ay, az, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(ax - x, ay, az - z); m.rotation.y = ry; pg.add(m); return m; };
    return p;
  };
  const knock = (x, z, radius, dx, dz) => {
    let n = 0;
    for (const p of props) { if (p.knocked || Math.hypot(p.x - x, p.z - z) > radius) continue; p.knocked = true; n++;
      const ax = p.x - x, az = p.z - z, al = Math.hypot(ax, az) || 1; p.dir = { x: (dx * 0.6 + ax / al * 0.4), z: (dz * 0.6 + az / al * 0.4) };
      if (p.ob) { const i = obstacles.indexOf(p.ob); if (i >= 0) obstacles.splice(i, 1); } }
    return n;
  };
  const updateProps = (dt) => { for (const p of props) { if (!p.knocked) continue; if (p.t >= 1) { if (p.g.visible && (p.gone = (p.gone || 0) + dt) > 6) p.g.visible = false; continue; } /* fallen props clear away after a while (each one is several draws) */ p.t = Math.min(1, p.t + dt * 2.2); const k = p.t; const lift = p.kind === 'car' ? 0.6 : 0.25;
    p.g.position.x = p.x + p.dir.x * k * (p.kind === 'car' ? 2.2 : 1.2); p.g.position.z = p.z + p.dir.z * k * (p.kind === 'car' ? 2.2 : 1.2); p.g.position.y = Math.sin(k * Math.PI) * lift;
    const ang = k * (p.kind === 'car' ? Math.PI : 1.45); p.g.rotation.x = p.dir.z * ang; p.g.rotation.z = -p.dir.x * ang; } };

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(plan ? W : W + 16, plan ? D : D + 16), /* (a designed town's countryside starts right at its edge) */ M({ color: TC ? TC.land : PAST ? 0x8a6a44 : NIGHT.ground }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; group.add(ground);

  // ---------- roads ----------
  const streetCells = [], treeLots = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!wall[y][x]) streetCells.push([x, y]);
  const open = (x, y) => wall[y]?.[x] === false;
  if (plan) { /* the ground painter (src/town/ground.js) paints the whole town onto the one canvas: fields, lawns, yards, roads, rail, banks */
    const P = 64, cv = document.createElement('canvas'); cv.width = cols * P; cv.height = rows * P; const g = cv.getContext('2d');
    const res = (kit.paintGround && kit.paintGround(g, plan, P, { era: ERA, rng: mulberry32(level * 7919 + 29), level: plan.level, winter: WINTER, pal: TL ? TL.ground : null, frost: TL ? TL.frost : null })) || {};
    plan.groundBase = res.base; plan.frozen = WINTER; plan.iceWater = !!(TL && TL.water.alwaysFrozen); /* (for the countryside round it, src/outskirts.js) */
    if (res.base != null) ground.material.color.set(res.base);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; /* (the painter's colours show as painted, the same as the countryside's fields round the town) */ tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
    const roads = new THREE.Mesh(new THREE.PlaneGeometry(cols * CELL, rows * CELL), new THREE.MeshLambertMaterial({ map: tex })); roads.rotation.x = -Math.PI / 2; roads.position.y = 0.008; roads.name = 'ground'; group.add(roads);
  } else {
    const P = 64, cw = cols * P, chh = rows * P, RW = 38; // road strip width in px (cell is 64)
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = chh; const g = cv.getContext('2d');
    const isAveRow = (y) => wall.avenues && y === wall.avenues.row, isAveCol = (x) => wall.avenues && x === wall.avenues.col;
    const aveCell = (x, y) => !!(cz && cz.avenue.has(y * cols + x)), crossCell = (x, y) => !!(cz && cz.cross.has(y * cols + x));
    // park cells: any open cell that belongs to a 2x2 block of open cells. Roads only run through the rest.
    const blk = (x, y) => open(x, y) && open(x + 1, y) && open(x, y + 1) && open(x + 1, y + 1);
    const park = (x, y) => open(x, y) && (wall.custom ? wall.custom.parks.has(y * cols + x) : (blk(x, y) || blk(x - 1, y) || blk(x, y - 1) || blk(x - 1, y - 1)));
    const cz = wall.custom, idx = (x, y) => y * cols + x;
    const plaza = (x, y) => !!(cz && cz.plaza.has(idx(x, y)));
    // generated maps: roads run straight through parks. builder maps: grass is plain ground, roads only where placed
    const road = (x, y) => open(x, y) && !plaza(x, y) && !park(x, y); /* a park is grass with footpaths, never road: a street that reaches one ends at its edge */
    // a road link between two cells exists when both are road and neither cell's shape mask forbids it
    const maskOf = (x, y) => (cz && cz.conn ? cz.conn.get(idx(x, y)) : undefined);
    const DIRS = { N: [0, -1, 1, 4], S: [0, 1, 4, 1], E: [1, 0, 2, 8], W: [-1, 0, 8, 2] };
    const link = (x, y, d) => { const [dx, dy, bit, obit] = DIRS[d]; if (!road(x, y) || !road(x + dx, y + dy)) return false; const a = maskOf(x, y), b = maskOf(x + dx, y + dy); return (a == null || !!(a & bit)) && (b == null || !!(b & obit)); };
    const deg = (x, y) => link(x, y, 'N') + link(x, y, 'S') + link(x, y, 'E') + link(x, y, 'W');
    wall.park = park;
    const C = (x) => x * P + P / 2;
    // 1. pavement wherever there is open ground: light concrete with a faint slab grid
    g.fillStyle = (MZ ? MZ.pave : PAST ? '#b89a6a' : FUT ? '#3c4458' : '#8c9a9e'); for (const [x, y] of streetCells) g.fillRect(x * P, y * P, P, P);
    g.strokeStyle = (MZ ? MZ.paveLn : PAST ? '#a88a5a' : FUT ? '#4c5772' : '#7f8d91'); g.lineWidth = 1; for (const [x, y] of streetCells) { g.strokeRect(x * P + 0.5, y * P + 0.5, P / 2, P / 2); g.strokeRect(x * P + P / 2 + 0.5, y * P + P / 2 + 0.5, P / 2, P / 2); }
    // 1b. grass for the parks, with a pavement rim on edges that meet a road cell or a building
    for (const [x, y] of streetCells) if (park(x, y)) { const X = x * P, Y = y * P; g.fillStyle = (MZ ? MZ.park : PAST ? '#8a8448' : FUT ? '#1c3646' : '#2f5a38'); g.fillRect(X, Y, P, P);
      g.fillStyle = (MZ ? MZ.parkSp : PAST ? '#a09a58' : FUT ? '#2a6a7a' : '#3a6a44'); for (let i = 0; i < 40; i++) g.fillRect(X + ((rng() * P) | 0), Y + ((rng() * P) | 0), 2, 1);
      g.fillStyle = (MZ ? MZ.pave : PAST ? '#b89a6a' : FUT ? '#3c4458' : '#8c9a9e'); if (!park(x, y - 1)) g.fillRect(X, Y, P, 5); if (!park(x, y + 1)) g.fillRect(X, Y + P - 5, P, 5); if (!park(x - 1, y)) g.fillRect(X, Y, 5, P); if (!park(x + 1, y)) g.fillRect(X + P - 5, Y, 5, P); }
    // 1c. footpaths through the parks (generated maps): a narrow paved path from cell to cell and out to each street that ends at the park
    if (!cz) { const pc = (MZ ? MZ.pave : PAST ? '#b89a6a' : FUT ? '#3c4458' : '#8c9a9e'), pw = 11; g.strokeStyle = pc; g.fillStyle = pc; g.lineWidth = pw; g.lineCap = 'butt';
      const seg = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
      for (const [x, y] of streetCells) { if (!park(x, y)) continue; const X = x * P, Y = y * P; g.fillRect(C(x) - pw / 2, C(y) - pw / 2, pw, pw);
        if (park(x + 1, y)) seg(C(x), C(y), C(x + 1), C(y)); else if (open(x + 1, y)) seg(C(x), C(y), X + P, C(y)); if (park(x, y + 1)) seg(C(x), C(y), C(x), C(y + 1)); else if (open(x, y + 1)) seg(C(x), C(y), C(x), Y + P);
        if (!park(x - 1, y) && open(x - 1, y)) seg(X, C(y), C(x), C(y)); if (!park(x, y - 1) && open(x, y - 1)) seg(C(x), Y, C(x), C(y)); } }
    // 2. roads: strips between the centres of neighbouring road cells (gutter first, asphalt on top), square joints at every centre.
    //    A road meeting a park runs up to the park's edge.
    const strip = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    for (const pass of [[RW + 6, (MZ ? MZ.gutter : PAST ? '#7a5a38' : FUT ? '#0c1020' : '#2d3c41')], [RW, (MZ ? MZ.road : PAST ? '#8a6a44' : FUT ? '#151a2c' : '#3a4c52')]]) {
      const col = pass[1];
      for (const [x, y] of streetCells) { if (!road(x, y)) continue; const w = pass[0] + (aveCell(x, y) ? 14 : 0);
        if (link(x, y, 'E')) strip(C(x), C(y), C(x + 1), C(y), w, col); else if (!cz && park(x + 1, y)) strip(C(x), C(y), x * P + P, C(y), w, col);
        if (link(x, y, 'S')) strip(C(x), C(y), C(x), C(y + 1), w, col); else if (!cz && park(x, y + 1)) strip(C(x), C(y), C(x), y * P + P, w, col);
        if (park(x - 1, y)) strip(x * P, C(y), C(x), C(y), w, col); if (park(x, y - 1)) strip(C(x), y * P, C(x), C(y), w, col); }
      g.fillStyle = col; for (const [x, y] of streetCells) if (road(x, y)) { const w = pass[0] + (aveCell(x, y) ? 14 : 0); g.fillRect(C(x) - w / 2, C(y) - w / 2, w, w); }
    }
    // 3. wear: speckles and patches on the road only
    g.fillStyle = (MZ ? MZ.wear : PAST ? '#6a4a2a' : FUT ? '#202842' : '#425860'); for (const [x, y] of streetCells) if (road(x, y)) for (let i = 0; i < 18; i++) { const a = (rng() - 0.5) * RW * 0.9, b = (rng() - 0.5) * RW * 0.9; g.fillRect(C(x) + a, C(y) + b, 2, 2); }
    g.fillStyle = (MZ ? MZ.patch : PAST ? '#5a3e24' : FUT ? '#10142a' : '#33444a'); for (const [x, y] of streetCells) if (road(x, y) && rng() < 0.2) { g.beginPath(); g.ellipse(C(x) + (rng() - 0.5) * 12, C(y) + (rng() - 0.5) * 12, 5 + rng() * 7, 4 + rng() * 5, rng() * 3, 0, Math.PI * 2); g.fill(); }
    // 4. double yellow centre line: on straight road, round corners and up dead ends. Junction boxes (T and 4-way) stay clear.
    //    A straight line stops a little short of a junction or a park edge, and a zebra crossing goes in that gap (step 5).
    const yellow = (fn) => { g.save(); g.strokeStyle = LINE; g.lineWidth = 2; g.lineCap = 'butt'; for (const o of [-2.4, 2.4]) { g.beginPath(); fn(o); g.stroke(); } g.restore(); };
    const stopShort = 11, OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
    const pk = (x, y, d) => !cz && park(x + DIRS[d][0], y + DIRS[d][1]); /* this side of the cell is a park edge */
    const con = (x, y, d) => link(x, y, d) || (road(x, y) && pk(x, y, d)); /* the road carries on this way (to another road cell, or up to a park) */
    const deg2 = (x, y) => con(x, y, 'N') + con(x, y, 'S') + con(x, y, 'E') + con(x, y, 'W');
    const ends = (x, y, d) => pk(x, y, d) || deg2(x + DIRS[d][0], y + DIRS[d][1]) >= 3; /* the centre line ends on this side */
    for (const [x, y] of streetCells) {
      if (!road(x, y)) continue;
      const n = con(x, y, 'N'), s = con(x, y, 'S'), e = con(x, y, 'E'), wv = con(x, y, 'W'); const d = n + s + e + wv;
      if (d >= 3 || !d) continue;
      const cx = C(x), cy = C(y), X = x * P, Y = y * P;
      const endE = e ? (ends(x, y, 'E') ? X + P - stopShort : X + P) : cx - 6, endW = wv ? (ends(x, y, 'W') ? X + stopShort : X) : cx + 6;
      const endS = s ? (ends(x, y, 'S') ? Y + P - stopShort : Y + P) : cy - 6, endN = n ? (ends(x, y, 'N') ? Y + stopShort : Y) : cy + 6;
      if (d === 2 && !(e && wv) && !(n && s)) { // corner: a curve around the inside corner of the cell, edge to edge
        const kx = e ? X + P : X, ky = s ? Y + P : Y; const a0 = Math.atan2(cy - ky, 0), a1 = Math.atan2(0, cx - kx); const sweep = (((a1 - a0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        g.save(); g.strokeStyle = LINE; g.lineWidth = 2; for (const r of [P / 2 - 2.4, P / 2 + 2.4]) { g.beginPath(); g.arc(kx, ky, r, a0, a1, sweep > Math.PI); g.stroke(); } g.restore();
        continue;
      }
      if (e || wv) yellow((o) => { g.moveTo(endW, cy + o); g.lineTo(endE, cy + o); }); else yellow((o) => { g.moveTo(cx + o, endN); g.lineTo(cx + o, endS); }); // straight, or a dead end (which stops a little before the end of the road)
    }
    // 5. zebra crossings: only where a straight centre line ends, at a junction or at a park edge. Never on a curve.
    const zebra = (x, y, d) => { const X = x * P, Y = y * P, depth = 8, half = RW / 2 - 2, [dx, dy] = DIRS[d]; g.fillStyle = '#e8eef0';
      if (dx) { const bx = dx > 0 ? X + P - 1 - depth : X + 1; for (let k = C(y) - half; k < C(y) + half - 2; k += 6) g.fillRect(bx, k, depth, 3); }
      else { const by = dy > 0 ? Y + P - 1 - depth : Y + 1; for (let k = C(x) - half; k < C(x) + half - 2; k += 6) g.fillRect(k, by, 3, depth); } };
    for (const [x, y] of streetCells) {
      if (!road(x, y)) continue;
      const n = con(x, y, 'N'), s = con(x, y, 'S'), e = con(x, y, 'E'), wv = con(x, y, 'W'); const d = n + s + e + wv;
      if (crossCell(x, y)) { for (const k of ['N', 'S', 'E', 'W']) if (link(x, y, k) && deg2(x + DIRS[k][0], y + DIRS[k][1]) < 3) zebra(x + DIRS[k][0], y + DIRS[k][1], OPP[k]); continue; } // a crossing placed in the map builder
      if (!(d === 1 || (d === 2 && ((n && s) || (e && wv))))) continue;
      for (const [k, ok] of [['N', n], ['S', s], ['E', e], ['W', wv]]) if (ok && ends(x, y, k)) zebra(x, y, k);
    }
    // 6. manhole covers on a few straight cells
    g.fillStyle = MZ ? (MZ.manhole || MZ.road) : '#2a363b'; g.strokeStyle = MZ ? (MZ.manhole ? MZ.line : MZ.road) : '#4a5c62'; g.lineWidth = 1;
    for (const [x, y] of streetCells) { if (!road(x, y)) continue; const n = open(x, y - 1), s = open(x, y + 1), e = open(x + 1, y), wv = open(x - 1, y); if (n + s + e + wv !== 2 || rng() > 0.08) continue; const mx = C(x) + (e && wv ? 0 : 9), my = C(y) + (e && wv ? 9 : 0); g.beginPath(); g.arc(mx, my, 4, 0, Math.PI * 2); g.fill(); g.stroke(); }
    // 7. life on the ground: cracks in the pavement, puddles catching the light, drain grates at the kerb, tyre marks
    if (!FUT) { const cr = mulberry32(level * 311 + 17);
      for (const [x, y] of streetCells) { const X = x * P, Y = y * P;
        if (!park(x, y) && cr() < 0.3) { g.strokeStyle = MZ ? MZ.crack : PAST ? '#96784e' : '#73838a'; g.lineWidth = 1; g.beginPath(); let px = X + cr() * P, py = Y + cr() * P; g.moveTo(px, py); for (let i = 0; i < 4; i++) { px += (cr() - 0.5) * 16; py += (cr() - 0.5) * 16; g.lineTo(Math.max(X, Math.min(X + P, px)), Math.max(Y, Math.min(Y + P, py))); } g.stroke(); }
        if (!road(x, y)) continue;
        if (!PAST && cr() < 0.16) { const px = C(x) + (cr() - 0.5) * RW * 0.6, py = C(y) + (cr() - 0.5) * RW * 0.6, rx = 4 + cr() * 6, ry = 3 + cr() * 4, a = cr() * 3; g.fillStyle = '#2a3e4a'; g.beginPath(); g.ellipse(px, py, rx, ry, a, 0, 6.2832); g.fill(); g.strokeStyle = '#6f8c98'; g.lineWidth = 1; g.beginPath(); g.ellipse(px, py, rx * 0.7, ry * 0.6, a, 3.6, 5.4); g.stroke(); } // a puddle with a glint
        if (!PAST && cr() < 0.2) { const hz = cr() < 0.5, o = RW / 2 - 3; g.fillStyle = '#1c2a2e'; if (hz) g.fillRect(C(x) - 4, C(y) + (cr() < 0.5 ? -o - 2 : o - 1), 8, 3); else g.fillRect(C(x) + (cr() < 0.5 ? -o - 2 : o - 1), C(y) - 4, 3, 8); } // a drain grate
        if (cr() < 0.14) { g.strokeStyle = MZ ? MZ.tyre : PAST ? '#6a4a2a' : '#2f3e44'; g.lineWidth = 2; const hz = (cz ? link(x, y, 'E') : open(x + 1, y)); for (const o of [-7, -3]) { g.beginPath(); if (hz) { g.moveTo(X + 6, C(y) + o + 12); g.quadraticCurveTo(C(x), C(y) + o + 16, X + P - 6, C(y) + o + 11); } else { g.moveTo(C(x) + o + 12, Y + 6); g.quadraticCurveTo(C(x) + o + 16, C(y), C(x) + o + 11, Y + P - 6); } g.stroke(); } } } }
        const roadTex = new THREE.CanvasTexture(cv); roadTex.magFilter = THREE.LinearFilter; roadTex.minFilter = THREE.LinearMipmapLinearFilter; roadTex.anisotropy = 4;
    const roads = new THREE.Mesh(new THREE.PlaneGeometry(cols * CELL, rows * CELL), new THREE.MeshLambertMaterial({ map: roadTex, transparent: true }));
    roads.rotation.x = -Math.PI / 2; roads.position.y = 0.008; group.add(roads);
    // park furniture: a tree or a bench at the corner shared by four park cells, never on the paths
    const trunk = M({ color: 0x4a3324 }), leaf = M({ color: 0x2f7a3f }), leaf2 = M({ color: 0x3f9a4a }), benchMat = M({ color: TC ? TC.bench : 0x6a4a2a });
    if (wall.custom) for (const i of wall.custom.benches) { const bx = i % cols, by = (i / cols) | 0; const bw = toWorld(bx, by, cols, rows);
      // ten placements: which edge or corner the bench sits on, which way it faces, and what sits next to it
      const vi = (wall.custom.vars && wall.custom.vars.get(i)) || 0;
      const spots = [[0, 1.05, 0], [0, -1.05, Math.PI], [1.05, 0, -Math.PI / 2], [-1.05, 0, Math.PI / 2], [0.9, 0.9, -Math.PI / 4], [-0.9, 0.9, Math.PI / 4], [0, 1.05, 0], [1.05, 0, -Math.PI / 2], [0, -1.05, Math.PI], [-1.05, 0, Math.PI / 2]];
      const [ox, oz, ry] = spots[vi]; const wx = bw.x + ox, wz = bw.z + oz;
      const bprop = prop(wx, wz, 'bench', true, 0.5, 0.25); const bench = new THREE.Group(); bench.rotation.y = ry; bprop.g.add(bench);
      const seat = new THREE.Mesh(box, benchMat); seat.scale.set(1.0, 0.08, 0.35); seat.position.y = 0.4; bench.add(seat); const back = new THREE.Mesh(box, benchMat); back.scale.set(1.0, 0.3, 0.06); back.position.set(0, 0.55, 0.17); bench.add(back);
      for (const lx of [-0.4, 0.4]) { const leg = new THREE.Mesh(box, M({ color: 0x2a3438 })); leg.scale.set(0.08, 0.4, 0.3); leg.position.set(lx, 0.2, 0); bench.add(leg); }
      if (vi >= 6 && vi <= 7) { const bin = new THREE.Mesh(cyl, M({ color: 0x3a4a52 })); bin.scale.set(0.3, 0.5, 0.3); bin.position.set(0.85, 0.25, 0); bench.add(bin); }
      if (vi >= 8) { const post = new THREE.Mesh(cyl, M({ color: 0x2a3438 })); post.scale.set(0.08, 2.2, 0.08); post.position.set(-0.85, 1.1, 0); bench.add(post); const lampB = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: 0xffe27a })); lampB.scale.setScalar(0.2); lampB.position.set(-0.85, 2.2, 0); bench.add(lampB); } }
    if (!wall.custom) for (const [x, y] of streetCells) if (park(x, y) && park(x + 1, y) && park(x, y + 1) && park(x + 1, y + 1)) {
      const wx = toWorld(x, y, cols, rows).x + CELL / 2, wz = toWorld(x, y, cols, rows).z + CELL / 2; const r = rng();
      if (season.park(wx, wz, prop)) continue;
      if (r < 0.55 && EK) { const tp = prop(wx, wz, 'tree', true, 0.3, 0.3), t = EK.tree(rng, 'park'); t.rotation.y = rng() * 6.283; tp.g.add(t); }
      else if (r < 0.55) { const tp = prop(wx, wz, 'tree', true, 0.3, 0.3); tp.add(cyl, trunk, 0.14, 0.9, 0.14, wx, 0.45, wz); tp.add(ball, r < 0.3 ? leaf : leaf2, 1.1, 1.0, 1.1, wx, 1.25, wz); tp.add(ball, leaf, 0.7, 0.6, 0.7, wx + 0.3, 1.6, wz - 0.2); }
      else if (r < 0.8) { const bp = prop(wx, wz, 'bench', true, 0.5, 0.2); bp.add(box, benchMat, 1.0, 0.08, 0.35, wx, 0.4, wz); bp.add(box, benchMat, 1.0, 0.3, 0.06, wx, 0.55, wz - 0.17); for (const bx of [-0.4, 0.4]) bp.add(box, M({ color: 0x2a3438 }), 0.08, 0.4, 0.3, wx + bx, 0.2, wz); }
    }
  }

  // ---------- sidewalk curbs and corner street lights ----------
  /* the new eras' kerbs: their own kerb piece (a line of rounded stones, a red soil berm with a light strip) stretched along each kerb run */
  const eraCurbs = (curbs) => { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const { geo, mat } of EK.kerbParts()) { const im = new THREE.InstancedMesh(geo, mat, curbs.length); curbs.forEach(([cx, cz, cw, cd], i) => { const along = cw >= cd; q.setFromAxisAngle(up, along ? 0 : Math.PI / 2); m4.compose(p3.set(cx, 0, cz), q, s3.set(along ? cw : cd, 1, 1)); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true; im.userData.eraKeep = 1; group.add(im); } };
  if (plan) { /* kerbs only where a road runs past built lots (not along fields, banks, woods or the edge); a light on a building corner of every other junction */
    const curbs = [], h = CELL / 2, SW = 0.6;
    for (const [x, y] of streetCells) { if (!roadAt(x, y) || plan.bridge[y * cols + x]) continue; const w = toWorld(x, y, cols, rows);
      if (builtAt(x, y - 1)) curbs.push([w.x, w.z - h + SW / 2, CELL, SW]); if (builtAt(x, y + 1)) curbs.push([w.x, w.z + h - SW / 2, CELL, SW]);
      if (builtAt(x - 1, y)) curbs.push([w.x - h + SW / 2, w.z, SW, CELL]); if (builtAt(x + 1, y)) curbs.push([w.x + h - SW / 2, w.z, SW, CELL]);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (open(x + dx, y) && open(x, y + dz) && builtAt(x + dx, y + dz)) curbs.push([w.x + dx * (h - SW / 2), w.z + dz * (h - SW / 2), SW, SW]); }
    if (curbs.length && EK) eraCurbs(curbs); else if (curbs.length) { const curbMesh = new THREE.InstancedMesh(box, M({ color: PAST ? 0x7a5a3a : FUT ? 0x5a6478 : 0xaab9bd }), curbs.length), cm = new THREE.Matrix4(), cq = new THREE.Quaternion(), cs = new THREE.Vector3(), cp = new THREE.Vector3();
      curbs.forEach(([cx, cz, cw, cd], i) => { cm.compose(cp.set(cx, 0.05, cz), cq, cs.set(cw, 0.1, cd)); curbMesh.setMatrixAt(i, cm); }); curbMesh.instanceMatrix.needsUpdate = true; group.add(curbMesh); }
    const postMat = M({ color: 0x2a3438 }), headMat = M({ color: 0x1e2a2c }), lightMat = new THREE.MeshBasicMaterial({ color: NIGHT.lamp }), poolMat2 = new THREE.MeshBasicMaterial({ map: T.lampPool, transparent: true, depthWrite: false }), poolGeo = new THREE.PlaneGeometry(3.6, 3.6);
    let jn = 0;
    for (const [x, y] of streetCells) { if (!roadAt(x, y) || plan.rank[y * cols + x] === 3) continue; const c = plan.conn[y * cols + x]; if ((c & 1) + ((c >> 1) & 1) + ((c >> 2) & 1) + ((c >> 3) & 1) < 3) continue; if (jn++ % 3) continue; /* (every third junction: the plan towns' streets are lit by their poles as well) */
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].filter(([dx, dz]) => builtAt(x + dx, y + dz)); if (!corners.length) continue; const [dx, dz] = corners[(rng() * corners.length) | 0], w = toWorld(x, y, cols, rows);
      if (EK) { const lp = prop(w.x + dx * 1.15, w.z + dz * 1.15, 'light', false), L = EK.lamp(); L.g.rotation.y = Math.atan2(-dx, -dz); lp.g.add(L.g); continue; }
      const px = w.x + dx * 1.15, pz = w.z + dz * 1.15, lp = prop(px, pz, 'light', false); lp.add(cyl, postMat, 0.09, 2.3, 0.09, px, 1.15, pz);
      lp.add(cyl, postMat, 0.09, 0.09, 0.9, px - dx * 0.4, 2.3, pz - dz * 0.4).rotation.set(Math.PI / 2 * Math.abs(dz), 0, 0);
      lp.add(box, headMat, 0.42, 0.14, 0.42, px - dx * 0.8, 2.26, pz - dz * 0.8); lp.add(box, lightMat, 0.3, 0.04, 0.3, px - dx * 0.8, 2.18, pz - dz * 0.8);
      const pool = new THREE.Mesh(poolGeo, poolMat2); pool.rotation.x = -Math.PI / 2; pool.position.set(px - dx * 0.8, 0.13, pz - dz * 0.8); group.add(pool); }
  } else {
    const curbs = []; // [x, z, w, d]
    for (const [x, y] of streetCells) {
      const w = toWorld(x, y, cols, rows); const h = CELL / 2;
      const SW = 0.6; // sidewalk width
      if (wall.park(x, y)) continue;
      if (!open(x, y - 1)) curbs.push([w.x, w.z - h + SW / 2, CELL, SW]);
      if (!open(x, y + 1)) curbs.push([w.x, w.z + h - SW / 2, CELL, SW]);
      if (!open(x - 1, y)) curbs.push([w.x - h + SW / 2, w.z, SW, CELL]);
      if (!open(x + 1, y)) curbs.push([w.x + h - SW / 2, w.z, SW, CELL]);
      // inside corner fill where two street cells meet around a building corner
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (open(x + dx, y) && open(x, y + dz) && !open(x + dx, y + dz)) curbs.push([w.x + dx * (h - SW / 2), w.z + dz * (h - SW / 2), SW, SW]);
    }
    if (EK) eraCurbs(curbs); else { const curbMesh = new THREE.InstancedMesh(box, M({ color: PAST ? 0x7a5a3a : FUT ? 0x5a6478 : 0xaab9bd }), curbs.length); // wooden boardwalks in the Wild West
    const cm = new THREE.Matrix4(), cq = new THREE.Quaternion(), cs = new THREE.Vector3(), cp = new THREE.Vector3();
    curbs.forEach(([cx, cz, cw, cd], i) => { cm.compose(cp.set(cx, 0.05, cz), cq, cs.set(cw, 0.1, cd)); curbMesh.setMatrixAt(i, cm); });
    curbMesh.instanceMatrix.needsUpdate = true; group.add(curbMesh); }
    // street lights: a post on a building-side corner of every junction cell, every other junction
    const postMat = M({ color: 0x2a3438 }), headMat = M({ color: 0x1e2a2c }), lightMat = new THREE.MeshBasicMaterial({ color: NIGHT.lamp });
    const poolMat2 = new THREE.MeshBasicMaterial({ map: T.lampPool, transparent: true, depthWrite: false });
    let jn = 0;
    for (const [x, y] of streetCells) {
      const n = open(x, y - 1), s = open(x, y + 1), e = open(x + 1, y), wv = open(x - 1, y);
      if (n + s + e + wv < 3) continue; if (jn++ % 2) continue;
      const w = toWorld(x, y, cols, rows);
      // pick a corner that touches a building diagonal so the post is on the sidewalk, not in the road
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].filter(([dx, dz]) => !open(x + dx, y + dz));
      if (!corners.length) continue; const [dx, dz] = corners[(rng() * corners.length) | 0];
      const px = w.x + dx * 1.15, pz = w.z + dz * 1.15; const lp = prop(px, pz, 'light', false); if (EK) { const L = EK.lamp(); L.g.rotation.y = Math.atan2(-dx, -dz); lp.g.add(L.g); continue; }
      lp.add(cyl, postMat, 0.09, 2.3, 0.09, px, 1.15, pz);
      lp.add(cyl, postMat, 0.09, 0.09, 0.9, px - dx * 0.4, 2.3, pz - dz * 0.4).rotation.set(Math.PI / 2 * Math.abs(dz), 0, Math.PI / 2 * Math.abs(dx) * (dz === 0 ? 1 : 0));
      lp.add(box, headMat, 0.42, 0.14, 0.42, px - dx * 0.8, 2.26, pz - dz * 0.8);
      lp.add(box, lightMat, 0.3, 0.04, 0.3, px - dx * 0.8, 2.18, pz - dz * 0.8);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), poolMat2); pool.rotation.x = -Math.PI / 2; pool.position.set(px - dx * 0.8, 0.13, pz - dz * 0.8); group.add(pool);
    }
  }

  // ---------- buildings ----------
  const roofMat = M({ color: FUT ? 0x2a3044 : PAST ? 0x5a3e28 : NIGHT.roof }), corniceMat = M({ color: 0x8aa0a4 }), doorMat = new THREE.MeshBasicMaterial({ color: FUT ? 0x8af4ff : PAST ? 0xffb050 : 0xf6e94a }), frameMat = M({ color: 0x2a3a40 });
  const awningMats = [M({ color: 0x9a3a4a }), M({ color: 0x2f6f8a }), M({ color: 0x7a3f8a })];
  // the border has its own random stream so editing the map inside does not reshuffle it; the builder can bump the seed
  const borderSeed = plan ? level : wall.custom ? 1000 + (wall.custom.border || 0) : level; const prng = mulberry32(borderSeed * 9176 + 5);
  const perimeterSeed = prng();
  const perimeterStyle = (seg, orient) => { const r = ((Math.sin(seg * 12.9898 + (orient === 'v' ? 7 : 3) + perimeterSeed * 100) * 43758.5453) % 1 + 1) % 1; return r < 0.4 ? 'fence' : r < 0.65 ? 'wall' : 'building'; };
  const pfenceMat = M({ color: 0x6a7a80 }), meshMat = new THREE.MeshBasicMaterial({ color: 0x8fa3a8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), barrierMat = M({ color: 0x9aa4a8 }), sandMat = M({ color: 0x8a7a55 }), wallMat2 = M({ color: 0x5a6a70 }), wireMat2 = M({ color: 0x3a4448 });
  const perimeterPiece = (style, w, x, y) => {
    const vertical = x === 0 || x === cols - 1; // run direction along the border
    const L = CELL;
    if (style === 'fence') {
      for (let k = -1; k <= 1; k++) add(cyl, pfenceMat, 0.08, 1.6, 0.08, w.x + (vertical ? 0 : k * 1.0), 0.8, w.z + (vertical ? k * 1.0 : 0));
      const panel = add(box, meshMat, vertical ? 0.03 : L, 1.5, vertical ? L : 0.03, w.x, 0.8, w.z); void panel;
      add(box, wireMat2, vertical ? 0.05 : L, 0.05, vertical ? L : 0.05, w.x, 1.58, w.z); // top rail (barbed)
      if (prng() < 0.6) { const b = add(box, barrierMat, vertical ? 0.5 : 1.6, 0.6, vertical ? 1.6 : 0.5, w.x + (vertical ? (x === 0 ? 0.9 : -0.9) : 0), 0.3, w.z + (vertical ? 0 : (y === 0 ? 0.9 : -0.9))); void b; }
    } else if (style === 'wall') {
      add(box, wallMat2, vertical ? 0.5 : L, 1.0, vertical ? L : 0.5, w.x, 0.5, w.z);
      for (let k = -1; k <= 1; k++) for (let r = 0; r < 2; r++) add(box, sandMat, 0.55, 0.28, 0.4, w.x + (vertical ? (x === 0 ? 0.6 : -0.6) : k * 0.8), 0.14 + r * 0.26, w.z + (vertical ? k * 0.8 : (y === 0 ? 0.6 : -0.6)));
      if (prng() < 0.3) add(box, wireMat2, vertical ? 0.08 : 1.2, 0.08, vertical ? 1.2 : 0.08, w.x, 1.1, w.z);
    }
  };
  const HOUSE_WALLS = [0xe8d54a, 0x3f6fb0, 0xb8473a, 0x8a5a3a, 0xd9c7a8, 0x6a8f5a], HOUSE_ROOFS = [0x4a3324, 0x3a3a44, 0x5a2e2a, 0x2f3d4a];
  const footMat = M({ color: PAST ? 0x5a4a3a : 0x4a5458 }), hedgeMat = M({ color: PAST ? 0x6a6a34 : 0x2f6a3a }), roofDark = M({ color: 0x3a4a50 }), tankMat = M({ color: 0x7a5a3a }), steelMat = M({ color: 0x8a949a });
  const SIGNS = [0xd84a4a, 0x3a8ad8, 0xe8b23a, 0x3ab87a, 0xb84ad8, 0xe86a2a, 0x2ab8b8].map((c) => M({ color: c }));
  const roofTrim = M({ color: 0x2a2a30 }), brickMat = M({ color: 0xb8473a }), litWin = new THREE.MeshBasicMaterial({ color: FUT ? 0x8af4ff : PAST ? 0xffb050 : 0xf6e94a }), darkWin = M({ color: FUT ? 0x1a2238 : PAST ? 0x2a1e16 : 0x34506e }), doorMatH = M({ color: FUT ? 0x1a1e2a : 0x2a2320 }), trimH = M({ color: PAST ? 0xc8b48a : 0xe2dccc }), knobMat = M({ color: 0xd8b04a }), DOOR_PAINT = (PAST ? [0x6a3a1e, 0x5a2e1a, 0x7a4a26] : [0x8a2a24, 0x2e4a6a, 0x3a5a36, 0x6a3e22, 0x4a2a4a, 0xd8d0c0]).map((c) => M({ color: c }));
  const PAST_HOUSES = [0x8a5a3a, 0x9a6a44, 0x7a4e30, 0xa87a50, 0xc8b490], PAST_BUILD = [0x9a6a44, 0x8a5a3a, 0xb08a5a, 0x7a4a2e, 0xa04a3a, 0xd8c8a0], woodTrim = M({ color: 0x4a2e1a }), stoneW = M({ color: 0x8a8478 });
  const FUT_HOUSES = [0xe8eef4, 0xc8d4e0, 0xb4c4dc, 0xd8ccf0, 0xd0e8e4], FUT_BUILD = [0xdfe6ee, 0x9aa6b8, 0x2a3a5a, 0x1c2030, 0x5a4a7a, 0x3a5a6a];
  const neonC = new THREE.MeshBasicMaterial({ color: 0x3af0ff }), neonM = new THREE.MeshBasicMaterial({ color: 0xff4fd8 }), metalF = new THREE.MeshPhongMaterial({ color: 0xc8d0dc, shininess: 60 });
  const domeGeo = new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), haloGeo = new THREE.TorusGeometry(0.5, 0.035, 6, 28);
  /* a house's obstacle hugs its walls (2.1 x 1.9, plus 0.05), turned with the house, centred on it, so walkers can pass between houses */
  const houseBox = (w, ry) => { const t = Math.abs(Math.sin(ry || 0)) > 0.5; obstacles.push({ x: w.x, z: w.z, hw: t ? 1.0 : 1.1, hd: t ? 1.1 : 1.0 }); };
  const house = (w, x, y, openFaces, rr = rng, vi = -1) => { if (EK) return eraHouse(w, x, y, openFaces, rr, vi);
    const HW = PAST ? PAST_HOUSES : FUT ? FUT_HOUSES : HOUSE_WALLS, wall = new THREE.Color(HW[(rr() * HW.length) | 0]), roofC = FUT ? 0x7ad8ff : PAST ? [0x5a3a24, 0x4a3020, 0x6a4a2e][(rr() * 3) | 0] : HOUSE_ROOFS[(rr() * HOUSE_ROOFS.length) | 0];
    const bw = 2.1, bd = 1.9, bh = 1.0 + (rr() < 0.3 ? 0.9 : 0), rh = 0.9;
    const ry = vi >= 0 ? (openFaces.length ? openFaces[vi % openFaces.length][2] : (vi % 4) * Math.PI / 2) : openFaces.length ? openFaces[(rr() * openFaces.length) | 0][2] : 0; // face the street
    const g = new THREE.Group(); g.position.set(w.x, 0, w.z); g.rotation.y = ry; group.add(g);
    const wallMat = M({ color: wall, transparent: true }), roofMat = new THREE.MeshLambertMaterial({ color: roofC, transparent: true, side: THREE.DoubleSide, flatShading: true });
    if (!FUT) { const sm = T.siding.clone(); sm.needsUpdate = true; sm.repeat.set(1, Math.round(bh * 2.4)); wallMat.map = sm; } // boards on the walls
    const body = new THREE.Mesh(box, wallMat); body.scale.set(bw, bh, bd); body.position.y = bh / 2; g.add(body);
    const roof = new THREE.Mesh(FUT ? domeGeo : roofGeo, roofMat); if (FUT) { roof.scale.set(bw * 0.95, rh * 1.5, bd * 0.95); roofMat.opacity = 0.85; roofMat.emissive = new THREE.Color(0x0a3a5a); } else roof.scale.set(bw + 0.5, rh, bd + 0.5); roof.position.y = bh - 0.04; g.add(roof);
    const ridge = new THREE.Mesh(box, roofTrim); ridge.scale.set(0.12, 0.08, bd + 0.56); ridge.position.y = bh + rh - 0.02; g.add(ridge); if (FUT) ridge.visible = false;
    const soffit = new THREE.Mesh(box, FUT ? (rr() < 0.5 ? neonC : neonM) : roofTrim); if (FUT) soffit.scale.set(bw + 0.08, 0.06, bd + 0.08); else soffit.scale.set(bw + 0.5, 0.06, bd + 0.5); soffit.position.y = bh - 0.07; g.add(soffit);
    const chim = new THREE.Mesh(box, FUT ? metalF : PAST ? stoneW : brickMat); if (FUT) chim.scale.set(0.06, 1.3, 0.06); else chim.scale.set(0.25, 0.7, 0.25); chim.position.set(bw * 0.3, bh + rh * 0.6, -bd * 0.2); g.add(chim);
    // door + windows on the street face (local +z)
    // the front door: painted, in a pale frame, standing on the footing (above the step), with a brass knob
    const dz0 = FUT ? 0 : 0.14, fr0 = new THREE.Mesh(box, FUT ? doorMatH : trimH); fr0.scale.set(0.54, 0.84, 0.05); fr0.position.set(-0.55, dz0 + 0.42, bd / 2 + 0.02); g.add(fr0);
    const door = new THREE.Mesh(box, FUT ? doorMatH : DOOR_PAINT[(rr() * DOOR_PAINT.length) | 0]); door.scale.set(0.4, 0.76, 0.06); door.position.set(-0.55, dz0 + 0.38, bd / 2 + 0.04); g.add(door);
    if (!FUT) { const knob = new THREE.Mesh(box, knobMat); knob.scale.set(0.05, 0.05, 0.05); knob.position.set(-0.42, dz0 + 0.38, bd / 2 + 0.08); g.add(knob); }
    for (const [wx, wy] of [[0.45, 0.6], [0.45, bh > 1.2 ? 1.45 : -1]]) if (wy > 0) { const win = new THREE.Mesh(box, rr() < 0.55 ? season.win(litWin, rr) : darkWin); win.scale.set(0.5, 0.4, 0.06); win.position.set(wx, wy, bd / 2 + 0.03); g.add(win); const fr = new THREE.Mesh(box, doorMatH); fr.scale.set(0.56, 0.46, 0.04); fr.position.set(wx, wy, bd / 2 + 0.02); g.add(fr); }
    const side = new THREE.Mesh(box, rr() < 0.4 ? season.win(litWin, rr) : darkWin); side.scale.set(0.06, 0.4, 0.5); side.position.set(bw / 2 + 0.03, 0.6, 0.2); g.add(side);
    if (!FUT && (PAST || rr() < 0.5)) { const py = Math.min(0.9, bh - 0.1), porch = new THREE.Mesh(box, trimH); porch.scale.set(0.9, 0.05, 0.42); porch.position.set(-0.55, py, bd / 2 + 0.21); g.add(porch); // a little porch roof on two posts, tucked under the eaves
      for (const k of [-1, 1]) { const post = new THREE.Mesh(box, trimH); post.scale.set(0.05, py - 0.07, 0.05); post.position.set(-0.55 + k * 0.4, 0.07 + (py - 0.07) / 2, bd / 2 + 0.38); g.add(post); } }
    { // a footing, steps up to the door, shutters, a hedge down one side, sometimes a dormer: all plain pieces that merge away
      const h2 = mulberry32(((w.x * 131 + w.z * 977) | 0) + 99), pc = (m, sx, sy, sz, px, py, pz) => { const o = new THREE.Mesh(box, m); o.scale.set(sx, sy, sz); o.position.set(px, py, pz); g.add(o); return o; };
      if (!FUT) { pc(footMat, bw + 0.08, 0.14, bd + 0.08, 0, 0.07, 0); pc(footMat, 0.56, 0.07, 0.2, -0.55, 0.035, bd / 2 + 0.13);
        const sh = M({ color: roofC }); for (const k of [-1, 1]) pc(sh, 0.09, 0.42, 0.03, 0.45 + k * 0.31, 0.6, bd / 2 + 0.05);
        if (h2() < 0.6) { const side = h2() < 0.5 ? -1 : 1; pc(hedgeMat, 0.2, 0.3, bd * 0.9, side * (bw / 2 + 0.22), 0.15, 0); }
        if (!PAST && h2() < 0.35) { const dm = pc(wallMat, 0.5, 0.36, 0.5, 0.45, bh + 0.42, bd * 0.2); void dm; pc(darkWin, 0.3, 0.22, 0.04, 0.45, bh + 0.42, bd * 0.2 + 0.26); pc(roofMat, 0.62, 0.06, 0.62, 0.45, bh + 0.62, bd * 0.2); } } }
    season.house(g, { bw, bd, bh, rh, rr, fut: FUT });
    // fade + outline on the body mesh so the see-through logic works
    body.userData.fade = [wallMat, roofMat]; body.userData.h = bh + rh; body.userData.extras = g.children.filter((ch) => ch !== body && ch !== roof);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), outlineMat); edges.scale.set(bw, bh + rh, bd); edges.position.set(w.x, (bh + rh) / 2, w.z); edges.rotation.y = ry; edges.visible = false; group.add(edges); body.userData.edges = edges;
    body.position.set(0, bh / 2, 0);
    buildings.push(body);
    return ry;
  };
  const outlineMat = new THREE.LineBasicMaterial({ color: 0xbfe6e8, transparent: true, opacity: 0.8 });
  /* the new eras (src/eras/townLooks.js): their own house and shop models on the same lots, facing the same way, with the same obstacle boxes,
     the same records (body, fade materials, height, loose parts, a hidden outline) and the season's dressing fitted to their shapes */
  const eraHouse = (w, x, y, openFaces, rr, vi) => {
    const ry = vi >= 0 ? (openFaces.length ? openFaces[vi % openFaces.length][2] : (vi % 4) * Math.PI / 2) : openFaces.length ? openFaces[(rr() * openFaces.length) | 0][2] : 0;
    const H = EK.house(rr), g = H.model, body = H.body; EK.windows(g, (lit) => season.win(lit, rr)); season.houseModel(g, H, rr);
    g.userData = {}; g.position.set(w.x, 0, w.z); g.rotation.y = ry; group.add(g);
    body.userData.fade = H.fade; body.userData.h = H.h; body.userData.extras = g.children.filter((ch) => ch !== body && ch !== H.roof); if (H.offGround) body.userData.offGround = true;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), outlineMat); edges.scale.set(2.1, H.h, 1.9); edges.position.set(w.x, H.h / 2, w.z); edges.rotation.y = ry; edges.visible = false; group.add(edges); body.userData.edges = edges;
    buildings.push(body); return ry; };
  const eraBiz = (w, x, y, o) => { const { edge, tower, floors, R } = o;
    const faces = o.faces || [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]].filter(([dx, dz]) => open(x + dx, y + dz)), ry = faces.length ? faces[(R() * faces.length) | 0][2] : ((R() * 4) | 0) * Math.PI / 2;
    const S = EK.shop(R, tower, floors), mg = S.model, body = S.body; EK.windows(mg, (lit) => season.win(lit, R));
    const decoMs = []; for (const d of edge ? [] : season.businessModel(mg, S, R)) d.traverse((m) => { if (m.isMesh) decoMs.push(m); }); flattenModel(mg);
    mg.position.set(w.x, 0, w.z); mg.rotation.y = ry; mg.updateMatrix(); const extras = []; /* every piece straight into the town group at its place (the body a direct child, like the old shops) */
    for (const c of [...mg.children]) { mg.remove(c); c.applyMatrix4(mg.matrix); group.add(c); if (c !== body) extras.push(c); } season.rebase(decoMs);
    body.userData.fade = S.fade; body.userData.h = S.h; body.userData.extras = extras;
    const fp = CELL - 0.7, edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), outlineMat); edges.scale.set(fp, S.h, fp); edges.position.set(w.x, S.h / 2, w.z); edges.visible = false; group.add(edges); body.userData.edges = edges;
    obstacles.push({ x: w.x, z: w.z, hw: fp / 2 + 0.05, hd: fp / 2 + 0.05 }); buildings.push(body); return body; };
  /* woods: two or three of the era's trees to a cell, one small box each */
  const eraWoods = (w, R) => { const n = 2 + ((R() * 2) | 0), a0 = R() * 6.283; for (let t = 0; t < n; t++) { const a = a0 + (t / n) * 6.283, r = 0.5 + R() * 0.4, sc = 0.6 + R() * 0.4, tx = w.x + Math.cos(a) * r, tz = w.z + Math.sin(a) * r;
    obstacles.push({ x: tx, z: tz, hw: 0.3, hd: 0.3 }); const tr = EK.tree(R, 'woods'); tr.position.set(tx, 0, tz); tr.rotation.y = R() * 6.283; tr.scale.setScalar(sc * 1.3); group.add(tr); } };
  /* the spare grass: the era's own scenery in place of the Wild West's cactus (rock piles, ferns and a few campfires; rocks, crystals and solar fields) */
  const eraScenery = () => { const fires = []; for (const [x, y] of streetCells) { if (!(plan ? kAt(x, y) === PK.GRASS && !rampAt(x, y) && !bulbAt(x, y) : (wall.park && wall.park(x, y))) || rng() > TL.scenery.p) continue; const S = EK.scenery(rng); if (!S) continue;
      const w = toWorld(x, y, cols, rows), o = S.wide ? 0 : 1.6; S.g.position.set(w.x + (rng() - 0.5) * o, 0, w.z + (rng() - 0.5) * o); S.g.rotation.y = S.wide ? ((rng() * 4) | 0) * Math.PI / 2 : rng() * 6.283; group.add(S.g);
      if (S.tick) { S.g.userData.live = true; fires.push(S.tick); } }
    if (fires.length) { let t = 0; liveTicks.push((dt) => { t += dt; for (const tk of fires) tk(t); }); } };
  /* what is left of the classic town's greens (park trees of a builder map, tufts of grass, bushes) in the era's colours; its own models and the season's pieces are left alone */
  const eraRecolor = () => { const done = new Map(), c = new THREE.Color(); group.traverse((m) => { if (!m.isMesh || m.userData.eraKeep || m.userData.deco || !m.material || Array.isArray(m.material) || !m.material.color) return;
      if (m.isInstancedMesh && m.instanceColor) { for (let i = 0; i < m.count; i++) { m.getColorAt(i, c); const to = TL.recolor(c.getHex()); if (to != null) m.setColorAt(i, c.setHex(to)); } m.instanceColor.needsUpdate = true; }
      if (m.material.vertexColors) return; let nm = done.get(m.material); if (nm === undefined) { const to = TL.recolor(m.material.color.getHex()); nm = to == null ? null : m.material.clone(); if (nm) nm.color.setHex(to); done.set(m.material, nm); } if (nm) m.material = nm; }); };
  const markKeep = (o) => { if (!o) return; o.traverse((m) => { m.userData.eraKeep = 1; }); for (const e of (o.userData.extras || [])) e.traverse((m) => { m.userData.eraKeep = 1; }); };
  /* a shop, office block or tower on one cell: the maze towns' own code, moved here unchanged so the designed towns can build with it too.
     o: { edge, zone, tower, floors, R, vi }, and for designed towns: faces (the one side it fronts), style (its facade), base (its colour), shop (always a shopfront, an awning and a sign) */
  const biz = (w, x, y, o) => { if (EK) return eraBiz(w, x, y, o); const { edge, zone, tower, floors, R, vi } = o;
    const fh = 1.1, h = floors * fh + 0.25;
    const base = new THREE.Color(o.base != null ? o.base : FUT ? FUT_BUILD[(R() * FUT_BUILD.length) | 0] : PAST ? PAST_BUILD[(R() * PAST_BUILD.length) | 0] : NIGHT.buildings[(R() * NIGHT.buildings.length) | 0]); if (edge) base.multiplyScalar(0.7);
    const useA = R() < 0.6;
    void useA; const R2 = mulberry32(x * 733 + y * 1291 + borderSeed * 31 + 7); // the new choices have their own random stream, so the town's layout is what it always was
    const style = PAST ? 'plank' : FUT || (tower && R2() < 0.75) ? 'glass' : o.style || (zone === 'downtown' ? (R2() < 0.55 ? 'panel' : 'brick') : (R2() < 0.22 ? 'panel' : 'brick'));
    const map = T.facades[style][0].clone(), glow = T.facades[style][1].clone();
    map.needsUpdate = glow.needsUpdate = true;
    const ox = R() < 0.5 ? 0 : 0.5, oy = ((R2() * 4) | 0) / 4; map.repeat.set(1, floors / 4); glow.repeat.set(1, floors / 4); map.offset.set(ox, oy); glow.offset.set(ox, oy);
    const side = M({ color: base, map, emissive: FUT ? (R() < 0.55 ? 0x5af0ff : 0xff6ad8) : PAST ? 0xffa040 : 0xffffff, emissiveMap: glow, emissiveIntensity: FUT ? 1.3 : PAST ? 0.6 : 1, transparent: true });
    const footprint = CELL - 0.7;
    const roofM = roofMat.clone(); roofM.transparent = true; const extras = []; const addX = (...a) => { const m = add(...a); extras.push(m); return m; };
    const mesh = add(box, [side, side, roofM, roofM, side, side], footprint, h, footprint, w.x, h / 2, w.z);
    mesh.userData.fade = [side, roofM]; mesh.userData.h = h; mesh.userData.extras = extras;
    if (PAST && tower) { const wt = R() * 0; for (const [lx, lz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) addX(box, woodTrim, 0.08, 0.9, 0.08, w.x + lx, h + 0.45 + wt, w.z + lz); addX(cyl, M({ color: 0x7a5232 }), 1.1, 0.8, 1.1, w.x, h + 1.3, w.z); addX(cone, woodTrim, 1.2, 0.35, 1.2, w.x, h + 1.88, w.z); } // a water tank on stilts
    if (tower && !FUT && !PAST) { addX(box, M({ color: 0x3a4a52 }), 0.3, 1.6, 0.3, w.x, h + 0.8, w.z); addX(box, new THREE.MeshBasicMaterial({ color: 0xff3a3a }), 0.14, 0.14, 0.14, w.x, h + 1.65, w.z); }
    if (FUT && (tower || h > 4)) { const hm = R() < 0.5 ? neonC : neonM; for (const hy of tower ? [h * 0.55, h * 0.85, h + 0.25] : [h * 0.7]) { const hr = addX(haloGeo, hm, footprint * 1.22, footprint * 1.22, 1, w.x, hy, w.z); hr.rotation.x = Math.PI / 2; }
      if (tower) { addX(cone, metalF, 0.35, 2.6, 0.35, w.x, h + 1.3, w.z); addX(ball, neonM, 0.22, 0.22, 0.22, w.x, h + 2.65, w.z); } }
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), outlineMat); edges.scale.copy(mesh.scale); edges.position.copy(mesh.position); edges.visible = false; group.add(edges); mesh.userData.edges = edges;
    if (FUT) { const nm = R() < 0.5 ? neonC : neonM, L = footprint + 0.12, o = footprint / 2 + 0.03; for (const s of [-1, 1]) { addX(box, nm, L, 0.09, 0.09, w.x, h + 0.04, w.z + s * o); addX(box, nm, 0.09, 0.09, L, w.x + s * o, h + 0.04, w.z); } } // neon edges round the roof
    else addX(box, PAST ? woodTrim : corniceMat, footprint + 0.15, 0.12, footprint + 0.15, w.x, h + 0.02, w.z);
    const sit = FUT ? -0.08 : 0; /* a roof unit and a vent: elsewhere they stand on the roof deck; the Future's roofs have no deck, so they come down onto the roof (they hovered 8 cm over it) */
    if (!edge && !PAST && R() < 0.4) addX(box, M({ color: 0x4f6366 }), 0.5, 0.35, 0.5, w.x + (R() - 0.5) * 1.4, h + 0.25 + sit, w.z + (R() - 0.5) * 1.4);
    if (!edge && !PAST && R() < 0.25) addX(cyl, M({ color: 0x5c6f73 }), 0.5, 0.6, 0.5, w.x + (R() - 0.5) * 1.2, h + 0.38 + sit, w.z + (R() - 0.5) * 1.2);
    const faces = o.faces || [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]].filter(([dx, dz]) => open(x + dx, y + dz));
    if (faces.length && !edge) {
      const [dx, dz, ry] = faces[wall.custom ? vi % faces.length : (R() * faces.length) | 0];
      const fx = w.x + dx * (footprint / 2 + 0.03), fz = w.z + dz * (footprint / 2 + 0.03);
      addX(box, frameMat, 0.7, 0.95, 0.06, fx, 0.48, fz, ry); addX(box, doorMat, 0.5, 0.8, 0.07, fx, 0.42, fz, ry);
      if (PAST) { const sx = Math.abs(dz) > 0.5 ? 1 : 0, sz = 1 - sx; addX(box, side, sx ? footprint : 0.14, 0.9, sz ? footprint : 0.14, w.x + dx * (footprint / 2 + 0.06), h + 0.42, w.z + dz * (footprint / 2 + 0.06)); // the false front
        addX(box, woodTrim, sx ? footprint : 0.9, 0.07, sz ? footprint : 0.9, w.x + dx * (footprint / 2 + 0.45), 1.2, w.z + dz * (footprint / 2 + 0.45)); for (const k of [-1, 1]) addX(box, woodTrim, 0.07, 1.2, 0.07, w.x + dx * (footprint / 2 + 0.85) + sz * k * footprint * 0.45, 0.6, w.z + dz * (footprint / 2 + 0.85) + sx * k * footprint * 0.45); } // boardwalk roof on posts
      else if (o.shop || R() < 0.5) addX(box, FUT ? (R() < 0.5 ? neonC : neonM) : awningMats[(R() * 3) | 0], 1.3, FUT ? 0.04 : 0.08, 0.5, fx + dx * 0.25, 1.05, fz + dz * 0.25, ry);
      // a shopfront: display windows either side of the door, a coloured sign band over them with a strip light under it
      if (!PAST && (o.shop || (!FUT && floors <= 4 && R2() < 0.62))) { const tx = Math.abs(dz) > 0.5 ? 1 : 0, tz = 1 - tx;
        const ww = footprint / 2 - 0.35 - 0.12, wc = 0.35 + 0.08 + ww / 2; /* each display window fits between the door frame and the corner of the wall (they used to be wider than the wall and hang off both corners) */ for (const k of [-1, 1]) { if (!o.shop) addX(box, frameMat, ww, 0.7, 0.05, fx + tx * k * wc, 0.5, fz + tz * k * wc, ry); /* (a designed town's many shops go without the window frames: two meshes fewer each) */ addX(box, R2() < 0.75 ? litWin : darkWin, ww - 0.1, 0.6, 0.07, fx + tx * k * wc, 0.5, fz + tz * k * wc, ry); }
        addX(box, SIGNS[(R2() * SIGNS.length) | 0], footprint * 0.84, 0.26, 0.08, fx + dx * 0.02, 1.3, fz + dz * 0.02, ry); addX(box, litWin, footprint * 0.7, 0.035, 0.1, fx + dx * 0.02, 1.15, fz + dz * 0.02, ry); }
    }
    // up on the roof: a parapet round a darker deck, then whatever suits the building (a water tank on a brick walk-up,
    // a stair hut, dishes and masts on offices, a crown and a helipad on a glass tower, the odd billboard)
    if (!edge && !FUT && !PAST) { const o = footprint / 2 - 0.02; addX(box, roofDark, footprint - 0.2, 0.03, footprint - 0.2, w.x, h + 0.1, w.z);
      for (const k of [-1, 1]) { addX(box, corniceMat, footprint + 0.1, 0.2, 0.1, w.x, h + 0.16, w.z + k * o); addX(box, corniceMat, 0.1, 0.2, footprint + 0.1, w.x + k * o, h + 0.16, w.z); }
      const px = () => (R2() - 0.5) * (footprint - 1.1), q = R2();
      if (style === 'brick' && q < 0.45) { const tx = w.x + px(), tz = w.z + px(); for (const [lx, lz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) addX(box, steelMat, 0.05, 0.5, 0.05, tx + lx, h + 0.35, tz + lz); addX(cyl, tankMat, 0.62, 0.55, 0.62, tx, h + 0.86, tz); addX(cone, roofDark, 0.68, 0.22, 0.68, tx, h + 1.24, tz); }
      else if (style !== 'glass' && q < 0.75) { const tx = w.x + px(), tz = w.z + px(); addX(box, corniceMat, 0.7, 0.6, 0.9, tx, h + 0.4, tz); addX(box, frameMat, 0.34, 0.46, 0.04, tx, h + 0.33, tz + 0.46); addX(box, roofDark, 0.8, 0.05, 1.0, tx, h + 0.72, tz); }
      if (style === 'panel' && R2() < 0.5) { const tx = w.x + px(), tz = w.z + px(); addX(box, steelMat, 0.05, 0.9, 0.05, tx, h + 0.55, tz); const d = addX(ball, steelMat, 0.5, 0.5, 0.16, tx, h + 0.75, tz + 0.1); d.rotation.x = -0.6; }
      if (style === 'glass') { addX(box, roofDark, footprint * 0.55, 0.7, footprint * 0.55, w.x, h + 0.45, w.z); if (tower && R2() < 0.5) { addX(cyl, steelMat, 1.1, 0.04, 1.1, w.x, h + 0.83, w.z); addX(cyl, litWin, 0.5, 0.045, 0.5, w.x, h + 0.835, w.z); addX(cyl, steelMat, 0.4, 0.05, 0.4, w.x, h + 0.84, w.z); } }
      if (!tower && zone === 'downtown' && R2() < 0.14) { const tx = Math.abs(R2() - 0.5) > 0.25 ? 1 : 0, tz = 1 - tx, bx = w.x + tz * (footprint / 2 - 0.25) * (R2() < 0.5 ? -1 : 1), bz = w.z + tx * (footprint / 2 - 0.25) * (R2() < 0.5 ? -1 : 1); // a billboard along one edge
        for (const k of [-1, 1]) addX(box, steelMat, 0.07, 0.7, 0.07, bx + tx * k * 0.7, h + 0.5, bz + tz * k * 0.7); addX(box, SIGNS[(R2() * SIGNS.length) | 0], tx ? 1.9 : 0.08, 0.8, tx ? 0.08 : 1.9, bx, h + 1.15, bz); addX(box, litWin, tx ? 1.9 : 0.1, 0.04, tx ? 0.1 : 1.9, bx, h + 0.72, bz); } }
    season.business(w, h, footprint, addX, faces, edge, (m) => extras.push(m));
    obstacles.push({ x: w.x, z: w.z, hw: footprint / 2 + 0.05, hd: footprint / 2 + 0.05 }); /* (hugs the walls: 2.3 square plus 0.05) */
    buildings.push(mesh);
    return mesh;
  };
  const landmarkCells = wall.custom ? wall.custom.landmarks : pickLandmarks(wall, rng);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!plan && wall[y][x]) {
    const w = toWorld(x, y, cols, rows);
    const lm = landmarkCells.get(y * cols + x);
    if (lm) { const before = group.children.length; buildLandmark(lm, group, w, rng, M, add, TL ? TL.id : null); obstacles.push({ x: w.x, z: w.z, hw: CELL / 2 - 0.05, hd: CELL / 2 - 0.05 }); hazards.push({ type: lm, pos: new THREE.Vector3(w.x, 0, w.z), parts: group.children.slice(before) }); continue; }
    const edge = x === 0 || y === 0 || x === cols - 1 || y === rows - 1;
    const vi = wall.custom && wall.custom.vars ? (wall.custom.vars.get(y * cols + x) || 0) : 0;
    const R = edge ? mulberry32(x * 131 + y * 17 + borderSeed * 7) : wall.custom ? mulberry32(x * 131 + y * 17 + vi * 977 + 3) : rng; // border buildings stay the same whatever happens inside; builder cells get a look per variant
    if (wall.custom && wall.custom.trees.has(y * cols + x)) { treeLots.push(toWorld(x, y, cols, rows));
      // a tree cell: grass lot with trees, blocks the way like a building would. Ten looks, picked in the builder.
      add(box, M({ color: 0x2f5a38 }), CELL - 0.3, 0.06, CELL - 0.3, w.x, 0.03, w.z);
      const vi = (wall.custom.vars && wall.custom.vars.get(y * cols + x)) || 0;
      const trunk = M({ color: 0x4a3324 }), lf = M({ color: 0x2f7a3f }), lf2 = M({ color: 0x3f9a4a }), lf3 = M({ color: 0x1f5a2f }), pine = M({ color: 0x245a3a });
      const treeAt = (tx, tz, s, kind) => { obstacles.push({ x: tx, z: tz, hw: 0.3, hd: 0.3 }); /* (one small box per tree, so walkers go between them) */
        if (kind === 'pine') { add(cyl, trunk, 0.18 * s, 1.0 * s, 0.18 * s, tx, 0.5 * s, tz); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 2.2 * s, 7), pine); cone.position.set(tx, 1.9 * s, tz); group.add(cone); const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.65 * s, 1.5 * s, 7), lf3); cone2.position.set(tx, 2.9 * s, tz); group.add(cone2); }
        else if (kind === 'bush') { add(ball, lf2, 1.1 * s, 0.7 * s, 1.1 * s, tx, 0.35 * s, tz); add(ball, lf, 0.8 * s, 0.6 * s, 0.8 * s, tx + 0.4 * s, 0.4 * s, tz + 0.2 * s); }
        else { add(cyl, trunk, 0.22 * s, 1.3 * s, 0.22 * s, tx, 0.65 * s, tz); add(ball, kind === 'dark' ? lf3 : lf, 1.9 * s, 1.6 * s, 1.9 * s, tx, 1.8 * s, tz); add(ball, lf2, 1.2 * s, 1.0 * s, 1.2 * s, tx + 0.5 * s, 2.3 * s, tz - 0.3 * s); }
      };
      switch (vi) {
        case 0: treeAt(w.x, w.z, 1.0, 'round'); break;
        case 1: treeAt(w.x, w.z, 1.35, 'round'); break;
        case 2: treeAt(w.x + 0.3, w.z - 0.2, 0.7, 'round'); break;
        case 3: treeAt(w.x, w.z, 1.0, 'pine'); break;
        case 4: treeAt(w.x - 0.4, w.z + 0.3, 1.3, 'pine'); break;
        case 5: treeAt(w.x - 0.7, w.z - 0.5, 0.75, 'round'); treeAt(w.x + 0.7, w.z + 0.5, 0.9, 'dark'); break;
        case 6: treeAt(w.x - 0.8, w.z + 0.6, 0.6, 'pine'); treeAt(w.x + 0.6, w.z - 0.6, 0.8, 'pine'); treeAt(w.x + 0.2, w.z + 0.9, 0.5, 'bush'); break;
        case 7: treeAt(w.x, w.z, 1.0, 'bush'); treeAt(w.x - 0.9, w.z - 0.8, 0.7, 'bush'); treeAt(w.x + 0.9, w.z + 0.7, 0.8, 'bush'); break;
        case 8: treeAt(w.x + 0.2, w.z, 1.1, 'dark'); treeAt(w.x - 0.9, w.z + 0.8, 0.5, 'bush'); break;
        default: treeAt(w.x - 0.6, w.z + 0.2, 1.2, 'round'); treeAt(w.x + 0.8, w.z - 0.7, 0.6, 'pine'); break;
      }
      continue;
    }
    if (edge) {
      // varied perimeter: fence runs, low walls with sandbags, and only some buildings
      const seg = Math.floor(((x === 0 || x === cols - 1) ? y : x) / 4); const style = perimeterStyle(seg, x === 0 || x === cols - 1 ? 'v' : 'h');
      if (style !== 'building') { perimeterPiece(style, w, x, y); obstacles.push({ x: w.x, z: w.z, hw: CELL / 2 - 0.05, hd: CELL / 2 - 0.05 }); continue; }
    }
    // zoning: downtown blocks north, mixed middle, houses south
    const zone = y < rows * 0.35 ? 'downtown' : y > rows * 0.6 ? 'houses' : 'mixed';
    const wantHouse = zone === 'houses' ? 0.85 : zone === 'mixed' ? 0.45 : 0.08;
    if (!edge && (wall.custom ? wall.custom.houses.has(y * cols + x) : R() < wantHouse)) {
      const facesH = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]].filter(([dx, dz]) => open(x + dx, y + dz));
      houseBox(w, house(w, x, y, facesH, R, wall.custom ? vi : -1)); continue;
    }
    const tower = wall.custom ? wall.custom.towers.has(y * cols + x) : (!edge && zone === 'downtown' && R() < 0.14);
    const floors = edge ? 2 : tower ? (PAST ? 3 + ((R() * 2) | 0) : 6 + ((R() * 6) | 0)) : zone === 'downtown' ? 2 + ((R() * 2) | 0) + (R() < 0.25 ? 1 : 0) : 1 + ((R() * 2) | 0);
    biz(w, x, y, { edge, zone, tower, floors, R, vi });
  }
  if (plan) { /* ---------- a designed town (src/town): one building per building cell by kind, big features, woods, water, bridges, the edge ---------- */
    const ci = (x, y) => y * cols + x, SIDE = { S: [0, 1, 0], E: [1, 0, Math.PI / 2], N: [0, -1, Math.PI], W: [-1, 0, -Math.PI / 2] }, cellBox = (w, extra) => obstacles.push({ x: w.x, z: w.z, hw: CELL / 2 - 0.05, hd: CELL / 2 - 0.05, ...(extra || {}) });
    const zoneOf = (x, y) => { const z = plan.zone ? plan.zone[ci(x, y)] : 0, d = z && plan.zones ? plan.zones[z] : null; return d ? ((d.name || '') + ' ' + (d.kind || '')).toLowerCase() : ''; };
    const lite = isLite(), fenv = { group, era: TL ? TL.id : ERA, rng: mulberry32(level * 4241 + 77), lite, facade: (st) => { const e = TL && TL.facade(st); if (e) return e; const f = T.facades[st]; return f ? [f[0].clone(), f[1].clone()] : null; } }; /* (facade: a fresh copy of one of the town's facade textures and its glow, for the features to tile as they need) */
    /* a body from the features helper becomes a building like any other: in the list, a hidden outline, ONE obstacle box centred on it */
    const tmpV = new THREE.Vector3();
    const reg = (b, type) => { if (!b) return; if (!b.parent) group.add(b); const ud = b.userData; if (type && !ud.feat) ud.feat = type; if (ud.h == null) ud.h = b.scale.y; if (!ud.fade) ud.fade = [].concat(b.material); if (!ud.extras) ud.extras = [];
      b.updateMatrixWorld(true); b.getWorldPosition(tmpV); const foot = ud.foot || { hw: b.scale.x / 2, hd: b.scale.z / 2 };
      if (!ud.edges) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(box), outlineMat); e.scale.set(foot.hw * 2, ud.h, foot.hd * 2); e.position.set(tmpV.x, ud.h / 2, tmpV.z); e.visible = false; group.add(e); ud.edges = e; }
      obstacles.push({ x: tmpV.x, z: tmpV.z, hw: Math.min(foot.hw, CELL * 1.5) , hd: Math.min(foot.hd, CELL * 1.5) }); buildings.push(b); };
    /* a loose piece from the features helper (a bench, a goal, a pump...) becomes one of this town's knockable props */
    const adoptProp = (p) => { const o = p && (p.isObject3D ? p : p.obj || p.g || p.mesh || p.group); if (!o) return; o.updateMatrixWorld(true); const wp = o.getWorldPosition(new THREE.Vector3());
      const ud = o.userData || {}, x = p.x != null ? p.x : wp.x, z = p.z != null ? p.z : wp.z, solid = !!(p.solid != null ? p.solid : ud.solid);
      const pr = prop(x, z, p.kind || ud.kind || 'street', solid, p.hw || ud.hw || 0.3, p.hd || ud.hd || 0.3); pr.g.updateMatrixWorld(true); pr.g.attach(o); };
    /* woods: two or three trees to a cell, shared looks (the Future and the Wild West recolour them like every other tree) */
    const wTrunk = M({ color: 0x4a3324 }), wLf = M({ color: 0x2f7a3f }), wLf2 = M({ color: 0x3f9a4a }), wLf3 = M({ color: 0x1f5a2f }), wPine = M({ color: 0x245a3a });
    const treeAt = (tx, tz, s, kind) => { obstacles.push({ x: tx, z: tz, hw: 0.3, hd: 0.3 }); /* (one small box per tree) */
      if (kind === 'pine') { add(cyl, wTrunk, 0.18 * s, 1.0 * s, 0.18 * s, tx, 0.5 * s, tz); add(cone, wPine, 1.8 * s, 2.2 * s, 1.8 * s, tx, 1.9 * s, tz); add(cone, wLf3, 1.3 * s, 1.5 * s, 1.3 * s, tx, 2.9 * s, tz); }
      else if (kind === 'bush') { add(ball, wLf2, 1.1 * s, 0.7 * s, 1.1 * s, tx, 0.35 * s, tz); add(ball, wLf, 0.8 * s, 0.6 * s, 0.8 * s, tx + 0.4 * s, 0.4 * s, tz + 0.2 * s); }
      else { add(cyl, wTrunk, 0.22 * s, 1.3 * s, 0.22 * s, tx, 0.65 * s, tz); add(ball, kind === 'dark' ? wLf3 : wLf, 1.9 * s, 1.6 * s, 1.9 * s, tx, 1.8 * s, tz); add(ball, wLf2, 1.2 * s, 1.0 * s, 1.2 * s, tx + 0.5 * s, 2.3 * s, tz - 0.3 * s); } };
    const woodsCell = (w, R) => { if (EK) return eraWoods(w, R); const n = 2 + ((R() * 2) | 0), a0 = R() * 6.283; for (let t = 0; t < n; t++) { const a = a0 + (t / n) * 6.283, r = 0.5 + R() * 0.4, s = 0.6 + R() * 0.4, q = R(); treeAt(w.x + Math.cos(a) * r, w.z + Math.sin(a) * r, s, PAST ? (q < 0.6 ? 'bush' : 'round') : q < 0.35 ? 'pine' : q < 0.5 ? 'dark' : 'round'); } };
    /* one building per building cell, by kind */
    const edgeCells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = ci(x, y), k = plan.kind[i], w = toWorld(x, y, cols, rows), lm = landmarkCells.get(i);
      if (lm) { const before = group.children.length; buildLandmark(lm, group, w, rng, M, add, TL ? TL.id : null); cellBox(w); hazards.push({ type: lm, pos: new THREE.Vector3(w.x, 0, w.z), parts: group.children.slice(before) }); continue; }
      if (k === PK.EDGE) { edgeCells.push([x, y]); continue; }
      const R = mulberry32(x * 131 + y * 17 + level * 7919 + 3);
      if (k === PK.WOODS) { woodsCell(w, R); continue; }
      if (k < PK.HOUSE || k === PK.FEAT) continue; /* open ground, water, and the cells of a big feature (its own bodies come below) */
      const f = kit.faceOf ? kit.faceOf(plan, x, y) : null, fc = f ? [SIDE[f]] : [];
      if (k === PK.HOUSE) { houseBox(w, house(w, x, y, fc, R, -1)); continue; }
      if (k === PK.IND || k === PK.TRAILER) { const b = kit.buildSmall ? kit.buildSmall(k === PK.IND ? 'industry' : 'trailer', w.x, w.z, f, fenv) : null; if (b) { if (TL) markKeep(b); reg(b, null); } else cellBox(w); continue; }
      const zn = zoneOf(x, y), old = /old|main|square|histor|village|market|court/.test(zn), nu = /new|centre|center|core|business|financ|tower|plaza/.test(zn), tower = k === PK.TOWER;
      const floors = k === PK.SHOP ? 1 + (R() < 0.45 ? 1 : 0) : k === PK.MID ? 2 + ((R() * 3) | 0) : PAST ? 3 + ((R() * 2) | 0) : 6 + ((R() * 6) | 0);
      const style = tower ? null : old ? 'brick' : nu ? (R() < 0.55 ? 'panel' : 'glass') : k === PK.MID ? (R() < 0.5 ? 'panel' : 'brick') : 'brick';
      biz(w, x, y, { edge: false, zone: k === PK.SHOP ? 'mixed' : 'downtown', tower, floors, R, vi: 0, faces: fc, style, shop: k === PK.SHOP });
    }
    /* big features: several bodies each, every one a building of its own */
    for (const ft of plan.feats || []) { if (!kit.buildFeature) break; const c = toWorld(ft.x + (ft.w - 1) / 2, ft.y + (ft.h - 1) / 2, cols, rows);
      const out = kit.buildFeature({ type: ft.type, x: c.x, z: c.z, w: ft.w * CELL, d: ft.h * CELL, face: ft.face, solid: ft.solid, name: ft.name }, fenv); if (!out) continue;
      if (TL) { for (const b of out.bodies || []) markKeep(b); for (const p of out.props || []) markKeep(p && (p.isObject3D ? p : p.obj || p.g || p.mesh || p.group)); for (const lg of [].concat(out.live || [])) markKeep(lg); }
      for (const b of out.bodies || []) reg(b, ft.type); for (const p of out.props || []) adoptProp(p);
      for (const lg of [].concat(out.live || [])) { if (!lg.parent) group.add(lg); lg.userData.live = true; if (typeof lg.userData.tick === 'function') liveTicks.push(lg.userData.tick); } }
    /* a solid feature cell no body stands on still blocks walkers */
    /* trees on the lawns and parks, a bench here and there, hedgerow trees along some field edges, the season's park pieces (fireworks sites) */
    const gTrunk = M({ color: NIGHT.trunk }), gLeaf = M({ color: NIGHT.leaves, flatShading: true }), gLeaf2 = M({ color: 0x3aa06f, flatShading: true }), benchM = M({ color: TC ? TC.bench : 0x6a4a2a }), legM = M({ color: TC ? TC.benchLeg : 0x2a3438 });
    const ptree = (tx, tz, s) => { const tp = prop(tx, tz, 'tree', true, 0.3, 0.3); if (EK) { const t = EK.tree(rng, 'park'); t.scale.setScalar(s); t.rotation.y = rng() * 6.283; tp.g.add(t); return; } tp.add(cyl, gTrunk, 0.16 * s, 1.0 * s, 0.16 * s, tx, 0.5 * s, tz); tp.add(ball, gLeaf, 1.2 * s, 1.05 * s, 1.2 * s, tx, 1.35 * s, tz); tp.add(ball, gLeaf2, 0.75 * s, 0.65 * s, 0.75 * s, tx + 0.3 * s, 1.75 * s, tz - 0.2 * s); };
    for (const [x, y] of streetCells) { const k = kAt(x, y); if ((k !== PK.GRASS && k !== PK.FIELD) || rampAt(x, y)) continue; const w = toWorld(x, y, cols, rows), r = rng();
      if (k === PK.GRASS) { if (r < 0.06 && season.park(w.x, w.z, prop)) continue;
        if (r < 0.26) ptree(w.x + (rng() - 0.5) * 1.8, w.z + (rng() - 0.5) * 1.8, 0.75 + rng() * 0.5);
        else if (r < 0.31 && !builtAt(x, y - 1)) { const bp = prop(w.x, w.z - 0.9, 'bench', true, 0.5, 0.2), bz = w.z - 0.9; bp.add(box, benchM, 1.0, 0.08, 0.35, w.x, 0.4, bz); bp.add(box, benchM, 1.0, 0.3, 0.06, w.x, 0.55, bz - 0.17); for (const bx of [-0.4, 0.4]) bp.add(box, legM, 0.08, 0.4, 0.3, w.x + bx, 0.2, bz); } }
      else if (r < 0.07) { const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(([dx, dy]) => { const q = kAt(x + dx, y + dy); return q !== PK.FIELD && q !== PK.ROAD && q !== PK.RAIL && q !== PK.WATER; }); if (!sides.length) continue;
        const [dx, dy] = sides[(rng() * sides.length) | 0]; ptree(w.x + dx * 1.15 + dy * (rng() - 0.5) * 2, w.z + dy * 1.15 + dx * (rng() - 0.5) * 2, 0.8 + rng() * 0.5); } }
    /* the water: one live surface for the town (src/town/water.js); walkers are stopped by run-length boxes along each row (h 0: not a wall to anything thrown) */
    if (kit.buildWater) water = kit.buildWater(group, plan, { cell: CELL, era: ERA, frozen: WINTER || !!(TL && TL.water.alwaysFrozen), lite, look: TL ? TL.water : null });
    for (let y = 1; y < rows - 1; y++) { let x = 1; while (x < cols - 1) { if (plan.kind[ci(x, y)] !== PK.WATER) { x++; continue; } let x2 = x; while (x2 < cols - 1 && plan.kind[ci(x2, y)] === PK.WATER) x2++;
      const a = toWorld(x, y, cols, rows), n = x2 - x; obstacles.push({ x: a.x + (n - 1) * CELL / 2, z: a.z, hw: n * CELL / 2 - 0.05, hd: CELL / 2 - 0.05, water: true, h: 0 }); x = x2; } }
    /* bridges: a deck over the water (top no higher than 0.05, so cars at y 0 sit on it), low parapets for a road, ties, rails and girders for the railway */
    const deckM = M({ color: TC ? TC.deck : PAST ? 0x8a6a44 : FUT ? 0x1c2236 : 0x46585e }), deckSide = M({ color: TC ? TC.deckSide : PAST ? 0x5a3e24 : FUT ? 0x2a3450 : 0x7a8a8e }), parM = M({ color: TC ? TC.parapet : PAST ? 0x6a4a2c : FUT ? 0xc8d0dc : 0xb8c4c8 }), lineM = new THREE.MeshBasicMaterial({ color: TC ? TC.bridgeLine : FUT ? 0x3af0ff : PAST ? 0x6a4a2c : 0xe3c84f });
    const tieM = M({ color: TC ? TC.tie : 0x4a3424 }), girdM = M({ color: TC ? TC.girder : PAST ? 0x3a2a1e : FUT ? 0x9aa6b8 : 0x4a5a64 }), ironM = M({ color: TC ? TC.rail : 0x9aa4aa }), neonB = new THREE.MeshBasicMaterial({ color: (TC && TC.neon) || 0x3af0ff }), NEON = TC ? !!TC.neon : FUT;
    const deckAt = (x, y, rail, ns) => { const w = toWorld(x, y, cols, rows), L = CELL + 0.02, pc = (m, la, hh, wa, oa, py) => (ns ? add(box, m, wa, hh, la, w.x + oa, py, w.z) : add(box, m, la, hh, wa, w.x, py, w.z + oa));
      if (rail) { pc(girdM, L, 0.14, 2.1, 0, -0.03); for (let t = -1.25; t < 1.4; t += 0.5) { if (ns) add(box, tieM, 1.5, 0.05, 0.22, w.x, 0.065, w.z + t); else add(box, tieM, 0.22, 0.05, 1.5, w.x + t, 0.065, w.z); }
        for (const sd of [-0.38, 0.38]) pc(ironM, L, 0.06, 0.07, sd, 0.12);
        for (const sd of [-1, 1]) { pc(girdM, L, 0.1, 0.12, sd * 1.0, 0.66); pc(girdM, L, 0.12, 0.14, sd * 1.0, 0.06); for (const t of [-1.35, 0, 1.35]) { if (ns) add(box, girdM, 0.12, 0.62, 0.12, w.x + sd * 1.0, 0.36, w.z + t); else add(box, girdM, 0.12, 0.62, 0.12, w.x + t, 0.36, w.z + sd * 1.0); } } }
      else { pc(deckSide, L, 0.3, 2.56, 0, -0.115); pc(deckM, L, 0.02, 2.36, 0, 0.04); pc(lineM, L, 0.006, 0.07, 0, 0.051); for (const sd of [-1, 1]) { pc(parM, L, 0.3, 0.14, sd * 1.22, 0.2); if (NEON) pc(neonB, L, 0.03, 0.15, sd * 1.22, 0.36); } } };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = ci(x, y); if (!plan.bridge[i]) continue; const c = plan.conn[i]; deckAt(x, y, plan.kind[i] === PK.RAIL, !!(c & 5) && !(c & 10)); }
    /* the edge ring: blocked, but drawn as whatever lies inside it: a hedge or fence along fields and yards, nothing on water, a striped barrier
       across a road that leaves town, a signal by the railway, trees by the woods. No buildings on the ring. */
    const hedgeM = M({ color: TC ? TC.hedge : PAST ? 0x6a5236 : FUT ? 0xc8d4e0 : 0x2f6a3a }), hedgeTop = TC ? (TC.neon ? neonB : M({ color: TC.hedgeTop })) : PAST ? M({ color: 0x5a3e24 }) : FUT ? neonB : M({ color: 0x3f7a46 }), wireM = M({ color: TC ? TC.wire : PAST ? 0x5a3e24 : 0x6a7a80 });
    const barRed = TC ? M({ color: TC.barRed }) : FUT ? new THREE.MeshBasicMaterial({ color: 0xff4fd8 }) : M({ color: PAST ? 0x8a5a34 : 0xc83a3a }), barWhite = M({ color: TC ? TC.barWhite : PAST ? 0xb89a6a : 0xeeeeee }), sigRed = new THREE.MeshBasicMaterial({ color: TC ? TC.sigRed : 0xff3a3a }), sigM = M({ color: TC ? TC.sig : 0x2a3034 });
    for (const [x, y] of edgeCells) {
      const w = toWorld(x, y, cols, rows); cellBox(w, { edge: true, h: 0.6 });
      const ix = Math.min(cols - 2, Math.max(1, x)), iy = Math.min(rows - 2, Math.max(1, y)), ii = ci(ix, iy), inner = plan.kind[ii]; if ((x === 0 || x === cols - 1) && (y === 0 || y === rows - 1)) continue; /* corners: nothing */
      const vert = x === 0 || x === cols - 1, nx = Math.sign(ix - x), nz = Math.sign(iy - y), bx = w.x + nx * (CELL / 2 - 0.3), bz = w.z + nz * (CELL / 2 - 0.3);
      const run = (m, hh, t, py, len = CELL) => (vert ? add(box, m, t, hh, len, bx, py, bz) : add(box, m, len, hh, t, bx, py, bz)), at = (along) => (vert ? [bx, bz + along] : [bx + along, bz]);
      if (plan.bridge[ii]) { const c = plan.conn[ii]; deckAt(x, y, inner === PK.RAIL, !!(c & 5) && !(c & 10)); continue; }
      if (inner === PK.WATER) continue;
      if (inner === PK.WOODS) { woodsCell(w, mulberry32(x * 131 + y * 17 + level * 7919 + 3)); continue; }
      if (inner === PK.ROAD) { for (const s of [-1, 1]) { const [px, pz] = at(s * 1.05); add(box, sigM, 0.1, 0.62, 0.1, px, 0.31, pz); } for (let q = 0; q < 4; q++) { const [px, pz] = at(-0.9 + q * 0.6); if (vert) add(box, q % 2 ? barWhite : barRed, 0.1, 0.16, 0.6, px, 0.52, pz); else add(box, q % 2 ? barWhite : barRed, 0.6, 0.16, 0.1, px, 0.52, pz); } continue; }
      if (inner === PK.RAIL) { const [px, pz] = at(1.0); add(cyl, sigM, 0.1, 2.0, 0.1, px, 1.0, pz); add(box, sigM, 0.28, 0.5, 0.2, px, 2.0, pz); add(ball, sigRed, 0.14, 0.14, 0.14, px + nx * 0.1, 2.08, pz + nz * 0.1); continue; }
      if (inner === PK.FIELD || inner === PK.GRASS) { if (TC) { if (TC.edge === 'wall') { run(hedgeM, 0.45, 0.42, 0.225); run(hedgeTop, 0.06, 0.38, 0.48); } else { run(hedgeM, 0.32, 0.55, 0.16); run(hedgeTop, 0.03, 0.06, 0.335); } } /* (a dry-stone wall with moss on top; a red soil berm with a light strip) */
        else if (PAST) { for (const s of [-1, 1]) { const [px, pz] = at(s * 1.2); add(box, hedgeM, 0.1, 0.6, 0.1, px, 0.3, pz); } run(hedgeTop, 0.07, 0.06, 0.42); }
        else if (FUT) { run(hedgeM, 0.4, 0.3, 0.2); run(hedgeTop, 0.04, 0.32, 0.42); }
        else run(hedgeM, 0.7, 0.55, 0.35); continue; }
      /* yards, car parks, plots and big buildings on the edge: a wire (or plank) fence */
      for (const s of [-1, 1]) { const [px, pz] = at(s * 1.2); add(box, wireM, 0.08, 1.0, 0.08, px, 0.5, pz); } run(wireM, 0.04, 0.04, 0.95); run(wireM, 0.04, 0.04, 0.55); if (NEON) run(neonB, 0.03, 0.05, 1.0);
    }
  }

  // ---------- cars ----------
  const glass = M({ color: 0x5a86a8 }), wheelMat = M({ color: 0x101416 }), headMat = new THREE.MeshBasicMaterial({ color: NIGHT.lamp }), tailMat = new THREE.MeshBasicMaterial({ color: 0xff3a3a });
  const bodyGeo = new THREE.BoxGeometry(0.9, 0.36, 1.8), cabinGeo = new THREE.BoxGeometry(0.8, 0.34, 0.95);
  const fleet = ['tank', 'truck', 'van', 'van', 'car', 'car', 'car'].sort(() => rng() - 0.5);
  /* the new eras' parked vehicles: car.js makeCar's own rides for the era (a log car, a beast cart, a long-neck hauler; a rover, a crew bus, an ore hauler),
     era.js eraTank for a tank; parked, so no headlight beam and no smoke puffs; scaled like the old ones */
  const eraVehicle = (kind) => { const tk = kind === 'tank' ? eraTank() : null; if (tk) { tk.scale.setScalar(0.85); return markKeepV(tk); }
    const paint = TC.carPaint ? TC.carPaint[(rng() * TC.carPaint.length) | 0] : undefined, v = makeCar(paint, null, kind === 'tank' ? 'truck' : kind);
    for (const sm of v.userData.smokes || []) v.remove(sm.m); for (const c of [...v.children]) if (c.isMesh && c.material && c.material.transparent && c.geometry && c.geometry.type === 'PlaneGeometry') v.remove(c);
    v.userData = {}; v.scale.setScalar(0.85); return markKeepV(v); };
  const markKeepV = (o) => { o.traverse((m) => { if (m.isMesh) m.userData.eraKeep = 1; }); return o; };
  const vehicle = (kind) => { if (TL) return eraVehicle(kind);
    if (PAST) { const wg = buildWagon(new THREE.Group(), kind); wg.scale.setScalar(0.85); return wg; }
    const car = new THREE.Group(); const part = (geo, mat, sx, sy, sz, x, y, z) => { const mm = new THREE.Mesh(geo, mat); mm.scale.set(sx, sy, sz); mm.position.set(x, y, z); car.add(mm); return mm; };
    const wheels = (r, pts) => { for (const [wx, wz] of pts) { const wh = part(cyl, wheelMat, r, 0.16, r, wx, r / 2, wz); wh.rotation.z = Math.PI / 2; } };
    const skin = (kind === 'van' || kind === 'car') ? equippedSkin('car') : null; const partC = (geo, c, sx, sy, sz, x, y, z) => part(geo, M({ color: c }), sx, sy, sz, x, y, z);
    if (skin && skin.replace) { skin.dress(partC, kind); }
    else if (kind === 'van') { const mat = M({ color: skin ? skin.color : [0xd8dde0, 0x4f8fd6, 0xe8d54a][(rng() * 3) | 0] }); part(box, mat, 1.0, 0.7, 2.1, 0, 0.55, -0.1); part(box, glass, 0.9, 0.3, 0.3, 0, 0.75, 0.95); part(box, mat, 0.9, 0.3, 0.5, 0, 0.35, 0.95); wheels(0.34, [[-0.48, 0.65], [0.48, 0.65], [-0.48, -0.7], [0.48, -0.7]]); for (const hx of [-0.32, 0.32]) part(box, headMat, 0.16, 0.1, 0.05, hx, 0.45, 1.21); }
    else if (kind === 'truck') { const mat = M({ color: [0xc23b3b, 0x3a5a8a][(rng() * 2) | 0] }); part(box, mat, 1.0, 0.8, 0.9, 0, 0.75, 0.75); part(box, glass, 0.9, 0.3, 0.2, 0, 0.95, 1.2); part(box, M({ color: 0x4a4f55 }), 1.05, 0.35, 1.5, 0, 0.5, -0.55); part(box, M({ color: 0x2a2e33 }), 0.9, 0.08, 1.4, 0, 0.7, -0.55); wheels(0.42, [[-0.5, 0.75], [0.5, 0.75], [-0.5, -0.5], [0.5, -0.5], [-0.5, -1.0], [0.5, -1.0]]); for (const hx of [-0.32, 0.32]) part(box, headMat, 0.16, 0.1, 0.05, hx, 0.55, 1.21); }
    else if (kind === 'tank') { const olive = M({ color: 0x4a5a3a }), dark = M({ color: 0x2a3326 }); part(box, olive, 1.2, 0.45, 2.3, 0, 0.5, 0); part(box, dark, 0.3, 0.55, 2.3, -0.6, 0.3, 0); part(box, dark, 0.3, 0.55, 2.3, 0.6, 0.3, 0); const turret = part(box, olive, 0.85, 0.35, 0.95, 0, 0.9, -0.15); car.userData.turret = turret; const barrel = part(cyl, dark, 0.1, 1.5, 0.1, 0, 0.92, 0.95); barrel.rotation.x = Math.PI / 2; part(ball, M({ color: 0x3fdf6a }), 0.15, 0.15, 0.15, 0, 1.12, -0.3); }
    else { const bodyMat = M({ color: skin ? skin.color : NIGHT.cars[(rng() * NIGHT.cars.length) | 0] }); part(bodyGeo, bodyMat, 1, 1, 1, 0, 0.36, 0); part(box, bodyMat, 0.8, 0.12, 0.5, 0, 0.6, 0.55); part(cabinGeo, glass, 1, 1, 1, 0, 0.7, -0.15); part(box, bodyMat, 0.82, 0.06, 0.97, 0, 0.9, -0.15); wheels(0.34, [[-0.44, 0.58], [0.44, 0.58], [-0.44, -0.58], [0.44, -0.58]]); for (const hx of [-0.3, 0.3]) { part(box, headMat, 0.16, 0.1, 0.05, hx, 0.42, 0.91); part(box, tailMat, 0.16, 0.08, 0.05, hx, 0.42, -0.91); } }
    if (skin && !skin.replace) skin.dress(partC, kind); if (skin && skin.ghost) ghostify(car);
    car.scale.setScalar(0.85); if (FUT) hoverize(car, kind === 'tank' ? 0xff4fd8 : 0x3af0ff); return car;
  };
  if (plan) for (const [x, y] of plan.parking || []) { /* designed towns: a car on each parking cell, along the kerb of a street or in rows in a car park */
    const i = y * cols + x, k = plan.kind[i], w = toWorld(x, y, cols, rows);
    const put = (cx, cz, horiz) => { const kind = ['car', 'car', 'car', 'van', 'van', 'truck'][(rng() * 6) | 0], car = vehicle(kind); car.userData.kind = kind; car.rotation.y = horiz ? Math.PI / 2 * (rng() < 0.5 ? 1 : -1) : (rng() < 0.5 ? 0 : Math.PI);
      const cp = prop(cx, cz, 'car', true, horiz ? 0.9 : 0.45, horiz ? 0.45 : 0.9); cp.g.add(car); car.position.set(0, 0, 0); car.userData.prop = cp; car.userData.worldPos = () => cp.g.position; cars.push(car); };
    if (rng() > Math.min(0.82, cols * 0.5 / plan.parking.length) || bulbAt(x, y) || diagAt(x, y) || rampAt(x, y) || (k === PK.ROAD && plan.rank[i] === 3)) continue; /* (not every spot is taken: about half a car per cell across, each one is a dozen meshes) */
    if (k === PK.ROAD && !plan.bridge[i]) { const c = plan.conn[i], horiz = !!(c & 10) && !(c & 5), ns = !!(c & 5) && !(c & 10); if (!horiz && !ns) continue;
      const a = horiz ? builtAt(x, y - 1) : builtAt(x - 1, y), b = horiz ? builtAt(x, y + 1) : builtAt(x + 1, y), side = a && !b ? -1 : b && !a ? 1 : (rng() < 0.5 ? -1 : 1);
      put(horiz ? w.x : w.x + side * 0.95, horiz ? w.z + side * 0.95 : w.z, horiz); }
    else if (k === PK.PAVED) put(w.x + (rng() < 0.5 ? -0.72 : 0.72), w.z + (rng() - 0.5) * 0.3, false);
  }
  if (!plan) for (const [x, y] of streetCells) {
    if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) continue;
    const n = open(x, y - 1), s = open(x, y + 1), e = open(x + 1, y), w0 = open(x - 1, y);
    const straightH = e && w0 && !n && !s, straightV = n && s && !e && !w0;
    const w = toWorld(x, y, cols, rows);
    const forceCar = wall.custom && wall.custom.cars.has(y * cols + x);
    // generated maps get a small fleet: three cars, two vans, a truck and a tank. builder maps: one per placed car cell, kind by variant
    if (wall.custom ? forceCar : ((straightH || straightV) && fleet.length && rng() < 0.06)) {
      const sideSign = rng() < 0.5 ? -1 : 1;
      const kind = wall.custom ? ['car', 'van', 'truck', 'tank'][(wall.custom.vars.get(y * cols + x) || 0) % 4] : fleet.pop();
      const car = vehicle(kind); car.userData.kind = kind;
      const horizCar = straightH || (!straightV && (e || w0)); const cx = horizCar ? w.x : w.x + sideSign * 0.95, czz = horizCar ? w.z + sideSign * 0.95 : w.z;
      car.rotation.y = horizCar ? Math.PI / 2 * (rng() < 0.5 ? 1 : -1) : (rng() < 0.5 ? 0 : Math.PI); car.position.set(cx, 0, czz);
      const cp = prop(cx, czz, 'car', true, horizCar ? 0.9 : 0.45, horizCar ? 0.45 : 0.9); cp.g.add(car); car.position.set(0, 0, 0); car.userData.prop = cp; car.userData.worldPos = () => cp.g.position;
      cars.push(car);
    }
  }

  // ---------- lamps, poles, wires ----------
  // Poles stand along straight street runs at a regular spacing, on one side of the road.
  // Wires connect consecutive poles down the same street only, so lines follow the roads.
  const poleMat = M({ color: TC ? TC.pole : FUT ? 0x8a94a8 : PAST ? 0x5a3a24 : 0x1e2a2c }), bulbMat = new THREE.MeshBasicMaterial({ color: TC ? TC.bulb : FUT ? 0x8af4ff : PAST ? 0xffb050 : NIGHT.lamp });
  const poolMat = new THREE.MeshBasicMaterial({ map: T.lampPool, transparent: true, depthWrite: false });
  const wirePts = [], lamps = [];
  const SPACING = 2; // cells between poles
  /* the new eras' lamp (a torch or a fire bowl; a beacon mast with an amber head over the road), turned to the road; wires only where the era has them */
  const eraPole = (px, pz, facing) => { const pp = prop(px, pz, 'pole', false), L = EK.lamp(); L.g.rotation.y = facing === 1 ? Math.PI / 2 : facing === -1 ? -Math.PI / 2 : facing === -2 ? Math.PI : 0; pp.g.add(L.g);
    if (L.bulb && rng() < 0.3) lamps.push({ bulb: L.bulb, pool: L.pool || { visible: true }, t: rng() * 10, on: true }); return TC.wires ? new THREE.Vector3(px, L.top, pz) : null; };
  const makePole = (px, pz, facing) => { if (EK) return eraPole(px, pz, facing);
    // facing: +1 lamp arm points to +x (east), -1 to -x, +2 to +z, -2 to -z
    const pp = prop(px, pz, 'pole', false);
    pp.add(cyl, poleMat, 0.1, 2.8, 0.1, px, 1.4, pz);
    pp.add(box, poleMat, 0.8, 0.06, 0.06, px, 2.45, pz).rotation.y = Math.abs(facing) === 2 ? Math.PI / 2 : 0; // crossbar along the street
    const ax = facing === 1 ? 0.5 : facing === -1 ? -0.5 : 0, az = facing === 2 ? 0.5 : facing === -2 ? -0.5 : 0;
    const arm = pp.add(box, poleMat, 0.55, 0.07, 0.07, px + ax * 0.55, 2.75, pz + az * 0.55); arm.rotation.y = Math.abs(facing) === 2 ? Math.PI / 2 : 0;
    pp.add(cone, poleMat, 0.36, 0.22, 0.36, px + ax, 2.7, pz + az).rotation.x = Math.PI;
    const bulb = pp.add(cyl, bulbMat.clone(), 0.18, 0.06, 0.18, px + ax, 2.58, pz + az);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), poolMat.clone()); pool.rotation.x = -Math.PI / 2; pool.position.set(px + ax, 0.02, pz + az); group.add(pool);
    if (rng() < 0.3) lamps.push({ bulb, pool, t: rng() * 10, on: true });
    return new THREE.Vector3(px, 2.47, pz);
  };
  const wire = (a, b) => { const segs = 8; const sag = (t) => -Math.sin(t * Math.PI) * 0.35; for (let k = 0; k < segs; k++) { const t0 = k / segs, t1 = (k + 1) / segs; for (const off of [-0.12, 0.12]) { const ox = Math.abs(a.x - b.x) > Math.abs(a.z - b.z) ? 0 : off, oz = Math.abs(a.x - b.x) > Math.abs(a.z - b.z) ? off : 0; wirePts.push(a.x + (b.x - a.x) * t0 + ox, a.y + sag(t0), a.z + (b.z - a.z) * t0 + oz, a.x + (b.x - a.x) * t1 + ox, a.y + sag(t1), a.z + (b.z - a.z) * t1 + oz); } } };
  // horizontal runs (left-right streets): poles on the north side, lamp arm pointing south over the road
  if (!plan) for (let y = 1; y < rows - 1; y++) {
    let x = 1;
    while (x < cols - 1) {
      if (wall[y][x]) { x++; continue; }
      let x2 = x; while (x2 < cols - 1 && !wall[y][x2]) x2++;
      const len = x2 - x; // run of open cells
      if (len >= 3 && rng() < 0.75) {
        let prev = null;
        for (let k = 0; k < len; k += SPACING) {
          const cx = x + k; if (!(wall[y - 1][cx])) continue; // need a building edge to stand against on the north side
          const w = toWorld(cx, y, cols, rows); const top = makePole(w.x - 1.0, w.z - 1.2, 2);
          if (prev && prev.distanceTo(top) < CELL * SPACING + 0.5) wire(prev, top); prev = top;
        }
      }
      x = x2;
    }
  }
  // vertical runs (up-down streets): poles on the east side, lamp arm pointing west
  if (!plan) for (let x = 1; x < cols - 1; x++) {
    let y = 1;
    while (y < rows - 1) {
      if (wall[y][x]) { y++; continue; }
      let y2 = y; while (y2 < rows - 1 && !wall[y2][x]) y2++;
      const len = y2 - y;
      if (len >= 3 && rng() < 0.75) {
        let prev = null;
        for (let k = 0; k < len; k += SPACING) {
          const cy = y + k; if (!(wall[cy][x + 1])) continue; // building edge on the east side
          if (!wall[cy - 1]?.[x] === false && !wall[cy][x - 1] && !wall[cy][x + 1]) continue;
          const w = toWorld(x, cy, cols, rows); const top = makePole(w.x + 1.2, w.z + 1.0, -1);
          if (prev && prev.distanceTo(top) < CELL * SPACING + 0.5) wire(prev, top); prev = top;
        }
      }
      y = y2;
    }
  }
  if (plan) { /* designed towns: lamp posts with wires down built-up streets (a building to stand against), plain wooden poles every 4 cells along country roads, tall lights along the highway */
    const cPole = (px, pz, horiz) => { if (TC && !TC.countryPoles) return null; const pp = prop(px, pz, 'pole', false); pp.add(cyl, poleMat, 0.1, 2.6, 0.1, px, 1.3, pz); pp.add(box, poleMat, horiz ? 0.06 : 0.7, 0.06, horiz ? 0.7 : 0.06, px, 2.4, pz); return new THREE.Vector3(px, 2.42, pz); };
    const runs = (horiz) => { const A = horiz ? rows : cols, B = horiz ? cols : rows, bit = horiz ? 2 : 4;
      for (let a = 1; a < A - 1; a++) { const X = (q) => (horiz ? q : a), Y = (q) => (horiz ? a : q); let b = 1;
        while (b < B - 1) { if (!linkP(X(b), Y(b), bit)) { b++; continue; } let b2 = b; while (b2 < B - 1 && linkP(X(b2), Y(b2), bit)) b2++; /* cells b..b2: one straight run */
          let prev = null, prevK = -9;
          for (let q = b; q <= b2; q++) { const x = X(q), y = Y(q), i = y * cols + x; if (plan.bridge[i] || bulbAt(x, y) || diagAt(x, y) || rampAt(x, y)) { prev = null; continue; } const w = toWorld(x, y, cols, rows), rk = plan.rank[i], sx = horiz ? x : x + 1, sy = horiz ? y - 1 : y; let top = null;
            if (rk === 3) { if (q % 3 === 0) { /* freeway lights stand on the verge beside it (a cell that is not road), never on the carriageway */ const vs = (horiz ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]).find(([dx, dy]) => { const kk = kAt(x + dx, y + dy); return kk !== PK.ROAD && kk !== PK.WATER && kk !== PK.RAIL && kk !== PK.EDGE; });
                if (vs) { const px = w.x + vs[0] * 1.9, pz = w.z + vs[1] * 1.9; if (!hwyPt(px, pz)) makePole(px, pz, horiz ? (vs[1] < 0 ? 2 : -2) : (vs[0] < 0 ? 1 : -1)); } } continue; }
            if (builtAt(sx, sy)) { const px = horiz ? w.x - 1.0 : w.x + 1.2, pz = horiz ? w.z - 1.2 : w.z + 1.0; if (q % SPACING === 0 && !hwyPt(px, pz)) top = makePole(px, pz, horiz ? 2 : -1); }
            else if (q % 4 === 0 && !roadAt(sx, sy) && kAt(sx, sy) !== PK.WATER && kAt(sx, sy) !== PK.RAIL && !hwyPt(horiz ? w.x : w.x + 1.3, horiz ? w.z - 1.3 : w.z)) top = cPole(horiz ? w.x : w.x + 1.3, horiz ? w.z - 1.3 : w.z, horiz);
            if (top) { if (prev && q - prevK <= 4) wire(prev, top); prev = top; prevK = q; } }
          b = b2 + 1; } } };
    runs(true); runs(false);
    /* a level crossing (a road cell with track on both sides of it): a white crossbuck with two red lights on each side of the line, on the right of the road */
    const xWhite = M({ color: TC ? TC.crossWhite : 0xe8e8e8 }), xRed = new THREE.MeshBasicMaterial({ color: TC ? TC.crossRed : 0xff3a2a }), xDark = M({ color: TC ? TC.crossDark : 0x1e2326 });
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) { const i = y * cols + x; if (!roadAt(x, y) || plan.bridge[i]) continue;
      const alongX = kAt(x - 1, y) === PK.RAIL && kAt(x + 1, y) === PK.RAIL, alongZ = kAt(x, y - 1) === PK.RAIL && kAt(x, y + 1) === PK.RAIL; if (!alongX && !alongZ) continue;
      const w = toWorld(x, y, cols, rows), ry = alongX ? 0 : Math.PI / 2;
      for (const sg of [-1, 1]) { const px = w.x + (alongX ? sg * 1.15 : sg * 1.05), pz = w.z + (alongX ? sg * 1.05 : -sg * 1.15); if (hwyPt(px, pz)) continue; const xp = prop(px, pz, 'sign', true, 0.15, 0.15);
        xp.add(cyl, xWhite, 0.08, 2.0, 0.08, px, 1.0, pz); for (const t of [-0.62, 0.62]) { const bd = xp.add(box, xWhite, 0.95, 0.12, 0.03, px, 1.78, pz, ry); bd.rotation.z = t; }
        xp.add(box, xDark, 0.62, 0.07, 0.07, px, 1.32, pz, ry); for (const k of [-1, 1]) xp.add(box, xRed, 0.13, 0.13, 0.08, px + (alongX ? k * 0.26 : 0), 1.32, pz + (alongX ? 0 : k * 0.26), ry); } } }
  if (wirePts.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wirePts, 3)); group.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: NIGHT.wire }))); }

  // ---------- props: trees, barrels, hydrants, fences ----------
  const trunkMat = M({ color: NIGHT.trunk }), leafMat = M({ color: NIGHT.leaves, flatShading: true }), leafMat2 = M({ color: 0x3aa06f, flatShading: true });
  const barrelMat = M({ color: TC ? TC.barrel : 0x1b2428 }), barrelTop = M({ color: TC ? TC.barrelTop : 0x2c383d }), hydrantMat = M({ color: TC && TC.hydrant != null ? TC.hydrant : 0xc23b3b }), fenceMat = M({ color: TC && typeof TC.fence === 'number' ? TC.fence : 0x8a7a5a });
  for (const [x, y] of streetCells) {
    if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) continue;
    const n = plan ? linkP(x, y, 1) : open(x, y - 1), s = plan ? linkP(x, y, 4) : open(x, y + 1), e = plan ? linkP(x, y, 2) : open(x + 1, y), w0 = plan ? linkP(x, y, 8) : open(x - 1, y);
    if ((n || s) && (e || w0)) continue;
    if (plan && (bulbAt(x, y) || diagAt(x, y) || rampAt(x, y))) continue;
    if (plan && !(roadAt(x, y) && plan.rank[y * cols + x] !== 3 && !plan.bridge[y * cols + x] && (builtAt(x, y - 1) || builtAt(x, y + 1) || builtAt(x - 1, y) || builtAt(x + 1, y)))) continue;
    const w = toWorld(x, y, cols, rows); const r = rng();
    const sideSign = rng() < 0.5 ? -1 : 1; const horiz = e && w0;
    const px = horiz ? w.x + (rng() - 0.5) * 1.6 : w.x + sideSign * 1.2, pz = horiz ? w.z + sideSign * 1.2 : w.z + (rng() - 0.5) * 1.6;
const sp = prop(px, pz, 'street', false);
        if (r < 0.05) {
      if (EK && !season.tree(sp, px, pz)) { const t = EK.tree(rng, 'street'); t.rotation.y = rng() * 6.283; sp.g.add(t); }
      else if (!EK && !season.tree(sp, px, pz)) { sp.add(cyl, trunkMat, 0.18, 1.0, 0.18, px, 0.5, pz);
      for (let k = 0; k < 3; k++) { const l = sp.add(ball, k % 2 ? leafMat2 : leafMat, 1.1 + rng() * 0.5, 0.9 + rng() * 0.4, 1.1 + rng() * 0.5, px + (rng() - 0.5) * 0.5, 1.2 + k * 0.3, pz + (rng() - 0.5) * 0.5); l.rotation.y = rng() * 3; } }
      sp.ob = { x: px, z: pz, hw: 0.2, hd: 0.2 }; obstacles.push(sp.ob);
    } else if (r < 0.08) {
      if (TC && TC.junkRocks) { const rk = EK.rocks(rng); rk.scale.setScalar(TL.junkScale); rk.rotation.y = rng() * 6.283; sp.g.add(rk); } else for (let k = 0; k < 2 + ((rng() * 2) | 0); k++) { const bx = px + (rng() - 0.5) * 0.7, bz = pz + (rng() - 0.5) * 0.7; sp.add(cyl, barrelMat, 0.42, 0.6, 0.42, bx, 0.3, bz); sp.add(cyl, barrelTop, 0.36, 0.04, 0.36, bx, 0.61, bz); }
      sp.ob = { x: px, z: pz, hw: 0.45, hd: 0.45 }; obstacles.push(sp.ob);
    } else if (r < 0.1) {
      if (!TC || TC.hydrant != null) { sp.add(cyl, hydrantMat, 0.2, 0.5, 0.2, px, 0.25, pz); sp.add(box, hydrantMat, 0.36, 0.1, 0.12, px, 0.35, pz); sp.add(ball, hydrantMat, 0.24, 0.2, 0.24, px, 0.55, pz); }
    } else if (r < 0.13) {
      if (TC && TC.fence === 'bone') { const fr = EK.fenceRun(1.4); fr.rotation.y = horiz ? 0 : Math.PI / 2; sp.g.add(fr); } else { for (let k = -2; k <= 2; k++) sp.add(box, fenceMat, 0.08, 0.5, 0.08, px + k * 0.3 * (horiz ? 1 : 0), 0.25, pz + k * 0.3 * (horiz ? 0 : 1));
      sp.add(box, fenceMat, horiz ? 1.4 : 0.06, 0.06, horiz ? 0.06 : 1.4, px, 0.35, pz); }
    }
  }

  // ---------- rain (diagonal streaks) ----------
  const RAIN = 300; const rainPos = new Float32Array(RAIN * 6);
  for (let i = 0; i < RAIN; i++) { const rx = (rng() - 0.5) * (W + 12), rz = (rng() - 0.5) * (D + 12), ry = rng() * 22; rainPos.set([rx, ry, rz, rx + 0.25, ry - 1.1, rz + 0.25], i * 6); }
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  group.add(new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xcfeaea, transparent: true, opacity: 0.3 })));
  const updateLamps = (dt) => { for (const l of lamps) { l.t -= dt; if (l.t <= 0) { l.on = !l.on; l.t = l.on ? 1 + rng() * 6 : 0.05 + rng() * 0.25; l.bulb.visible = l.on; l.pool.visible = l.on; } } };
  const updateRain = (dt) => {
    updateLamps(dt);
    const a = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN; i++) { const o = i * 6; a[o + 1] -= 24 * dt; a[o + 4] -= 24 * dt; if (a[o + 4] < 0) { a[o + 1] += 22; a[o + 4] += 22; } }
    rainGeo.attributes.position.needsUpdate = true;
  };

  if (FUT && !TL) { const SWAP = { 0x2f7a3f: 0x2ad8c8, 0x3f9a4a: 0x8a6aff, 0x1f5a2f: 0x1a9aaa, 0x245a3a: 0x4a5ad8, 0x4a3324: 0xd8e0ea, 0x2f5a38: 0x1c3646 }, done = new Map();
    group.traverse((m) => { if (!m.isMesh || !m.material || Array.isArray(m.material) || !m.material.color) return; const to = SWAP[m.material.color.getHex()]; if (to === undefined) return; if (!done.has(m.material)) { const nm = m.material.clone(); nm.color.setHex(to); if (nm.emissive && to !== 0xd8e0ea && to !== 0x1c3646) nm.emissive.setHex(to).multiplyScalar(0.35); done.set(m.material, nm); } m.material = done.get(m.material); }); }
  if (EK) eraScenery(); else if (PAST) { const cact = M({ color: 0x4a7a3a }); for (const [x, y] of streetCells) { if (!(plan ? kAt(x, y) === PK.GRASS && !rampAt(x, y) : (wall.park && wall.park(x, y))) || rng() > (plan ? 0.2 : 0.45)) continue; const w = toWorld(x, y, cols, rows), cx = w.x + (rng() - 0.5) * 1.6, cz2 = w.z + (rng() - 0.5) * 1.6, s = 0.8 + rng() * 0.6;
      add(cyl, cact, 0.32 * s, 1.9 * s, 0.32 * s, cx, 0.95 * s, cz2); for (const k of [-1, 1]) { if (rng() < 0.25) continue; const ay = (0.7 + rng() * 0.5) * s; add(cyl, cact, 0.2 * s, 0.4 * s, 0.2 * s, cx + k * 0.25 * s, ay, cz2).rotation.z = Math.PI / 2; add(cyl, cact, 0.2 * s, 0.6 * s, 0.2 * s, cx + k * 0.42 * s, ay + 0.28 * s, cz2); } } }
  // batch the season's static decorations, then point the buildings' loose-part lists at the merged meshes
  // keep a lively handful of animated decorations; the rest stand still and batch with everything else
  if (season.anim.length > 60) { for (let i = season.anim.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [season.anim[i], season.anim[j]] = [season.anim[j], season.anim[i]]; } for (const a of season.anim.slice(60)) if (a.m) a.m.visible = true; season.anim.length = 60; }
  { const merged = batchDecor(group, new Set(season.anim.map((a) => a.m))); if (merged.size) for (const b of buildings) { const ex = b.userData.extras; if (!ex) continue; const out = []; for (const e of ex) { const m = merged.get(e) || e; if (!out.includes(m)) out.push(m); } b.userData.extras = out; } }
  const parkFn = wall.park || (() => false);
  const nearBuilt = (x, y) => builtAt(x, y - 1) || builtAt(x, y + 1) || builtAt(x - 1, y) || builtAt(x + 1, y);
  const planGrass = plan ? streetCells.filter(([x, y]) => kAt(x, y) === PK.GRASS).map(([x, y]) => ({ ...toWorld(x, y, cols, rows), roads: [] })) : null;
  const planLitter = plan ? streetCells.filter(([x, y]) => ((roadAt(x, y) && plan.rank[y * cols + x] !== 3 && !plan.bridge[y * cols + x]) || kAt(x, y) === PK.PAVED) && nearBuilt(x, y)).map(([x, y]) => toWorld(x, y, cols, rows)) : null;
  const detail = createDetail(group, { grassCells: plan ? planGrass : [...streetCells.filter(([x, y]) => parkFn(x, y)).map(([x, y]) => ({ ...toWorld(x, y, cols, rows), roads: wall.custom ? [] : [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => open(x + dx, y + dy)) })), ...treeLots.map((w) => ({ ...w, roads: [] }))], streetCells: plan ? planLitter : streetCells.filter(([x, y]) => !parkFn(x, y)).map(([x, y]) => toWorld(x, y, cols, rows)), cell: CELL, W, D, rng: mulberry32(borderSeed * 613 + 11), skyRng: mulberry32(borderSeed * 131 + 9) });
  // Future: everything still leafy green (park trees, bushes, grass tufts) turns glowing teal or violet
  if (TL) eraRecolor(); else if (FUT || PAST) { const hsl = {}, done = new Map(); group.traverse((m) => { if (!m.isMesh || !m.material || Array.isArray(m.material) || !m.material.color || (PAST && m.material.color.getHex() === 0x4a7a3a)) return; m.material.color.getHSL(hsl); if (hsl.h < 0.2 || hsl.h > 0.46 || hsl.s < 0.2) return; if (!done.has(m.material)) { const nm = m.material.clone(); if (FUT) nm.color.setHSL(hsl.l > 0.3 ? 0.5 : 0.74, 0.7, Math.max(0.3, hsl.l)); else nm.color.setHSL(0.2, 0.28, Math.min(0.42, hsl.l * 0.95)); done.set(m.material, nm); } m.material = done.get(m.material); }); }
  // Future: hover cars streaming along sky lanes above the streets (one group, so the chunk freezer leaves it moving).
  /* Dec 14 2026, Sean: "two cars spawn right where the player spawns... please remove them". They were these 14: since the town's scenery is baked per chunk (v1.23.7) their parts were baked into the middle chunk, a pile on the ground at the town's centre in every game. skyTraffic now starts each car in its lane so the chunk sorters leave the group alone, and they fly again in every game (Sean, same day: "Yes add flying cars back to all future maps") */
  const sky = FUT && SKY_CARS && eraId() === 'future' ? skyTraffic(group, W, D, rng) : null; /* (the Future's own flying cars: keyed to the Future itself, not its look family, so Mars Colony has none) */ if (sky && import.meta.env && import.meta.env.DEV && typeof window !== 'undefined') window.__sky = sky; /* (dev only: a test page parks a flying car where it wants it, tools/stress/skydown.cjs) */
  return { group, obstacles, cols, rows, sky, updateRain: (dt) => { updateRain(dt); if (sky) sky.tick(dt); updateLandmarks(dt); updateProps(dt); season.update(dt); detail.update(dt); if (water) water.update(dt); for (const t of liveTicks) t(dt); }, season, detail, buildings, cars, hazards, props, knock, plan, water };
}
