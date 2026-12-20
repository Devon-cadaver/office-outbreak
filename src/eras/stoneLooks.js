/* src/eras/stoneLooks.js
   THE STONE AGE: design-stage models for a fourth era (Dec 20 2026). NOTHING IN THE GAMES USES THIS FILE YET: the lab page
   tools/stress/eralab.html?era=stone shows them; wiring them into city.js, the unit spawners and the kit slots is a later step.
   An original cartoon stone age: boulder huts with slab, thatch or turf roofs, round door holes with hide curtains, bone fences,
   carved slab signs, dugout-log cars on stone rollers, beasts of burden (a long-neck hauling a sled, a mammoth with a catapult,
   a crested flier, a fast two-legged runner), torches and fire bowls for lamps, cycads, ferns and palms for trees.
   No names, characters or buildings from any show or film.

   Conventions (the same as the builders they will replace):
   - every builder returns a THREE.Group standing on y 0, its front (door, nose) towards +z.
   - houses: walls 2.1 x 1.9 in a 3-unit cell (city.js house()); shops and towers: 2.3 square, floors * 1.1 + 0.25 high (city.js biz()).
     The group's userData.body is the one body mesh, with userData.fade = [wallMat, roofMat] (per building, transparent, for the
     see-through fade), userData.h (height) and userData.extras (every other mesh), the way city.js fills them. userData.dims =
     { bw, bd, bh, rh, roof: 'dome' | 'slab' | 'cone' | 'turf' } for the season hooks (roof snow, lights).
   - decorations share module-level materials keyed by colour (lm / bm), so the games' bakers can merge them.
   - vehicles are built like src/ally/unitLooks.js: one flat-shaded body per part from figure2.js's kit, painted by slot (vMat),
     so a vehicle is one or two draws, plus leg pivots for the beasts (userData.legs: groups that swing on x; stepLegs(g, t) walks them).
     userData as the games read them: tank -> turret; plane -> props (empty) and wings (flap(g, t)); chaser -> mast and flash.
   - street pieces: lamp -> userData.bulb (the flame, to flicker), bonfire -> userData.tick(t).
   Comments use the block form only. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { kit, human, figMat } from '../figure2.js';
import { vMat, SLOT } from '../vehicle2.js';

const { PI, sin, cos, abs, max, min, floor, round, atan2, acos, sqrt } = Math;

/* ======================================== PALETTES ======================================== */
/* The town light is a cool teal hemisphere (0xb8e0d8, ground 0x2a4448, 1.7) and a cool sun: it pulls red down to about 0.72,
   so a grey-tan reads green (the first Wild West pass failed that way). Every stone here keeps red well above blue (by 0.2 or
   more) and a little above green, so it lands on warm sandstone. The look is set apart from the Wild West (brown boards, ochre
   dirt, olive grass, dry) by pale peach stone, rust-red earth roads, lush yellow-green jungle and turquoise water. */
export const STONE_PAL = {
  /* src/city.js: the buildings, street pieces and town ground (kit slot pal.city) */
  city: {
    houseWalls: [0xffc88e, 0xf8b07a, 0xffdc94, 0xf4a47a, 0xffd4a0, 0xf4b0a4],
    houseRoofs: { slab: [0xe0905a, 0xd07c58, 0xeca46c], thatch: [0xffc850, 0xf4b040, 0xffd870], turf: [0x9cc040, 0x8ab438] },
    shopWalls: [0xffc486, 0xf8a470, 0xffd890, 0xf09a72, 0xffbc8a, 0xf4c0a0],
    slab: 0xd88a5a, slabTop: 0xffc080, hole: 0x24140c, curtain: [0xf09040, 0xf8b860, 0xe07038, 0xd89058], awning: [0xf8a048, 0xffc868, 0xf08848], spot: 0x5a3018,
    litWin: 0xffa040, darkWin: 0x3a2214, rim: 0xffc898, chimney: 0xf0a888, sign: 0xffd49a, carve: 0x6a3a22,
    bone: 0xffdcaa, log: 0x96603a, logDark: 0x5e3a22, rope: 0xd8ac68, moss: 0x86b03a, pot: 0xc86a3a, fruit: [0xe84a2a, 0x8ac83a, 0xf0b030, 0xa04ad0],
    flame: 0xff9a30, flameCore: 0xffe890, ember: 0xff5a20, kerb: 0xffcc98, kerb2: 0xf0a878,
    leaf: [0x72b03a, 0x92c044, 0x58a23a], frond: 0x62a832, trunk: 0xa07448, trunkRing: 0x6a4a2c,
    /* the town ground canvas in city.js (strings, like its fillStyles) */
    street: '#d8783e', streetEdge: '#c06434', park: '#aaa842', parkSpeck: '#bab650', road: '#d07038', roadWear: '#b85e30', line: null, land: 0x9c5a34,
    kerbC: 0xf8d0a4, pole: 0x96603a, bulb: 0xffa040, deck: 0xa8764a, deckSide: 0x6a4428, parapet: 0xd0a07c, girder: 0x5e3a22 },
  /* src/town/ground.js PALS row (every key the painter reads; null = that detail is left out, like the Wild West) */
  ground: { fields: ['#94a83c', '#a4ac44', '#84a03a', '#b4ac48', '#8c9c36'], hedge: '#5e8a2e', grass: '#aaa842', grassSp: '#bab650', lawn: '#a4a640', lawnSp: '#b4b44c', dry: '#c0a84c', drySp: '#ccb458',
    pave: '#f0c490', paveLn: '#dcaa78', road: ['#d07038', '#d07038', '#c86a36', '#bc6232'], gutter: '#a8562c', shoulder: '#c07040', bridge: '#7a4c2c', wear: '#b85e30', patch: '#a85430',
    line: '#7a3a20', white: '#f4e8ca', woods: '#3e7a2a', woodsSp: '#4c8a32', gravel: '#c09a78', gravelSp: '#d0ac88', conc: '#c8a080', stain: '#a07a5a', dirt: '#c86a3a', dirtSp: '#d87a44',
    bed: '#1a5a5a', sand: '#e0b880', wetSand: '#b08a5e', ballast: '#a88a6a', ballastSp: '#b89a78', sleeper: '#5e3a22', rail: '#d8c8a8', asph: '#a65834', runway: '#a65834',
    pitchA: '#80b03c', pitchB: '#8cba44', fair: '#8aba44', green: '#98c84c', bunker: '#e0b880', grave: '#c8a88a', quay: '#c09070', cobble: '#d0a47c', cobbleLn: '#b0845e',
    flower: ['#ff5a3a', '#ffc830', '#e070c0', '#ff8a30', '#f8f0d0'], rut: 'rgba(120,48,18,0.45)', crack: '#8a4a2a', manhole: null, manLn: null, puddle: null, glint: null, grate: null, tyre: '#8a4a2a', fence: '#f4e8ca', panel: '#96603a', lights: null },
  /* src/outskirts.js PAL row, plus the designed-town overrides (wood, hedge, sand, wetSand) and rails */
  outskirts: { ground: 0xb8683a, fields: [0x94a83c, 0xa4ac44, 0x84a03a, 0xb4ac48, 0x8c9c36], wood: 0x4e7e2c, road: 0xd07038, dash: null, verge: 0x7a9a34, water: 0x2aa0a0, shore: 0xe0b880,
    leaf: [0x62a832, 0x72b03a, 0x4e9a30], trunk: 0xa07448, hill: [0x7a4434, 0x96563c], barn: [0xffc88e, 0xf8b07a, 0xffdc94], roof: 0xf0b84c, house: 0xecb88e, yard: 0xa85c36, lamp: 0xffa040,
    designed: { wood: 0x3e7a2a, hedge: 0x4a8a2c, sand: 0xe0b880, wetSand: 0xb08a5e }, rails: 0xa88a6a, railLine: 0xd8c8a8,
    /* shapes: steep volcano cones with a glowing top instead of mesas, cycads instead of scrub */ hillShape: 'volcano', tree: 'cycad', ponds: 4, woodsN: 10, loneTreeP: 0.6 },
  /* src/town/water.js ERAS row: a warm turquoise lagoon (the teal light already cools it, so it starts green-blue, not blue) */
  water: { deep: 0x125a56, shal: 0x38a89a, foam: 0xf6f0d6, glow: 0x000000, emit: 0, ice: 0xdce6dc, iceDeep: 0x9ab4a8 },
  /* src/town/features.js PAL row (the big buildings) */
  feature: { wall: [0xffc486, 0xf8a470, 0xffd890, 0xf09a72, 0xffbc8a], pale: 0xffd49a, stone: 0xffc080, roof: 0xb07450, roof2: 0xf0b84c, deck: 0xb07450, trim: 0xffdcaa, cornice: 0x9a6248,
    dark: 0x3a2214, lit: 0xffa040, win: 0x3a2214, metal: 0x8a6a58, conc: 0xc8a080, wood: 0x96603a, white: 0xffdcaa, green: 0x72b03a, accent: [0xd8502e, 0x2aa0a0, 0xf0b030, 0x8a4ab0, 0x62a832] },
  /* src/editor.js LOOK row */
  editor: { grass: '#aaa842', edge: '#5e8a2e', road: '#d07038', line: '#7a3a20' },
  /* townsfolk and army hides, beasts' paints */
  hides: [0xd8903a, 0xc87838, 0xe8b060, 0xb86a3a, 0xa08a6a], beasts: [0xd8a030, 0x6ab06a, 0xc86a4a, 0x8a7ab8, 0x4aa0a0, 0xe08a50],
};

/* features.js ERA_LOOK entry, proposed (features.js is not edited here). Today's family 'west' draws the Wild West shapes;
   'variants' only names variants the Wild West already has where they suit a stone age (rodeo -> an arena, chuckhouse -> a
   cook house, livery -> a beast stable); the WISH list names stone variants that would need their own art in features.js. */
export const STONE_ERA_LOOK = {
  family: 'west', pal: STONE_PAL.feature,
  roofs: [0xb07450, 0xf0b84c, 0xa06a56, 0x8ab03a, 0xc08a62, 0xe0a03c], /* slab, thatch, dark slab, turf, light slab, thatch */
  roofOf: { church: 0xf0b84c, courthouse: 0xc08a62, farm: 0xf0b84c, hospital: 0x8ab03a, school: 0xf0b84c },
  facade: { brick: 'stone', panel: 'stone', glass: 'stone', plank: 'stone' }, /* 'stone': a new facade texture, stoneTexture() below is the pattern (until then use 'brick') */
  trim: 'cornice',
  props: { floodlights: false, helipad: false, carparkPost: 'hitchrail', trolleys: false, signal: 'semaphore', sign: 'board', farmTower: 'windmill' },
  variants: { stadium: 'rodeo', diner: 'chuckhouse', gas: 'livery' },
  WISH: { hospital: 'healer hut', mall: 'market of stalls', cinema: 'story cave', hangar: 'flier roost', runway: 'flier perch', centretower: 'totem pole', terminal: 'lookout rock', church: 'standing stones', farmTower: 'lookout rock', signal: 'drum tower' },
};

/* ======================================== SHARED PIECES ======================================== */
const LM = new Map(), BM = new Map();
const lm = (c) => { let m = LM.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c, flatShading: true }); LM.set(c, m); } return m; };
const bm = (c) => { let m = BM.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); BM.set(c, m); } return m; };
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hsh = (x, y, z, s) => { const h = sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.3) * 43758.5453; return h - floor(h); };
/* a hand-made wobble: every corner pushed in or out from the origin by a repeatable amount (by position, so seams stay closed) */
function lumpy(geo, amt, seed = 0, keepBase = false) { const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const y0 = v.y, k = 1 + (hsh(round(v.x * 50), round(v.y * 50), round(v.z * 50), seed) - 0.5) * amt; v.multiplyScalar(k); if (keepBase && y0 <= 0.001) v.y = y0; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; }
/* a ready shape for the kit (non-indexed, position only) */
const flat = (g) => { g = g.index ? g.toNonIndexed() : g.clone(); for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a); return g; };
/* one copy of a unit shape, scaled, turned and placed, its uvs stretched to its size (so a shared texture tiles at one stone per unit) */
const e3 = new THREE.Euler(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
function placed(geo, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0, uvs = null) { const g = geo.clone(); e3.set(rx, ry, rz, 'YXZ'); q4.setFromEuler(e3); m4.compose(p3.set(x, y, z), q4, s3.set(sx, sy, sz)); g.applyMatrix4(m4);
  if (uvs && g.attributes.uv) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * uvs[0], u.getY(i) * uvs[1]); } return g; }
/* the same along a segment: a unit shape standing on y (-0.5..0.5) stretched from a to b, r thick */
const UP = new THREE.Vector3(0, 1, 0), d3 = new THREE.Vector3();
function along(geo, r, a, b) { d3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d3.length() || 1e-4; d3.divideScalar(L); q4.setFromUnitVectors(UP, d3);
  const g = geo.clone(); m4.compose(p3.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q4, s3.set(r, L, r)); g.applyMatrix4(m4); return g; }
const merge = (list) => { const l = list.filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g)); const keep = ['position', 'normal', 'uv'].filter((a) => l.every((g) => g.attributes[a]));
  for (const g of l) for (const a of Object.keys(g.attributes)) if (!keep.includes(a)) g.deleteAttribute(a); const m = mergeGeometries(l, false); m.computeVertexNormals(); return m; };
function put(g, geo, mat, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); g.add(m); return m; }
const meshOf = (g, geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };

/* unit shapes; base at y 0 where noted */
const G = (() => { const o = {};
  o.box = new THREE.BoxGeometry(1, 1, 1);
  o.rbox = lumpy(new RoundedBoxGeometry(1, 1, 1, 1, 0.2).translate(0, 0.5, 0), 0.05, 3, true); /* base y 0 */
  o.slab = lumpy(new RoundedBoxGeometry(1, 1, 1, 1, 0.3), 0.06, 7); /* centred: roof slabs, signs, counters */
  const dome = new THREE.SphereGeometry(0.5, 11, 5, 0, PI * 2, 0, PI / 2); dome.scale(1, 2, 1); o.dome = lumpy(dome, 0.07, 5, true); /* base y 0, top 1 */
  o.mound = lumpy(dome, 0.2, 9, true);
  o.rocks = [0, 1, 2].map((i) => lumpy(new THREE.IcosahedronGeometry(0.5, 1), 0.3, 11 + i * 17)); /* centred boulders */
  o.pebbles = [0, 1, 2].map((i) => lumpy(new THREE.IcosahedronGeometry(0.5, 0), 0.25, 41 + i * 13)); /* small stones: 20 faces */
  o.knob = new THREE.IcosahedronGeometry(0.5, 0);
  o.disc = new THREE.CylinderGeometry(0.5, 0.5, 1, 10).rotateX(PI / 2); /* faces z */
  o.ring = new THREE.TorusGeometry(0.5, 0.11, 4, 10); /* faces z */
  o.arch = new THREE.TorusGeometry(0.5, 0.13, 4, 7, PI); /* upper half, faces z */
  o.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  o.shaft = new THREE.CylinderGeometry(0.5, 0.5, 1, 5, 1, true); /* thin open shafts: bones, rungs */
  o.log = new THREE.CylinderGeometry(0.5, 0.5, 1, 7);
  o.cone = new THREE.ConeGeometry(0.5, 1, 9);
  o.flame = new THREE.ConeGeometry(0.5, 1, 6);
  o.ball = new THREE.IcosahedronGeometry(0.5, 1);
  o.bowl = new THREE.SphereGeometry(0.5, 10, 4, 0, PI * 2, PI / 2, PI / 2); /* lower half, open on top */
  o.halfDisc = new THREE.CylinderGeometry(0.5, 0.5, 1, 9, 1, false, -PI / 2, PI); /* a ledge: half a disc, round side towards +z */
  /* a hide hung by its top edge, its bottom cut in a zigzag */
  const hide = new THREE.BoxGeometry(1, 1, 1, 6, 1, 1), hp = hide.attributes.position; for (let i = 0; i < hp.count; i++) if (hp.getY(i) < 0) hp.setY(i, -0.5 + (round((hp.getX(i) + 0.5) * 6) % 2) * 0.14); hide.computeVertexNormals(); o.hide = hide;
  return o; })();

/* the stone pattern (a canvas, browser only; null in node): rounded stones in staggered courses, pale on a darker mortar.
   It is white-ish so the wall colour shows through; one stone course a third of a unit high. Also the proposed 'stone' facade. */
let STONE_TEX, THATCH_TEX, POOL_TEX;
export function stoneTexture() { if (STONE_TEX !== undefined) return STONE_TEX; if (typeof document === 'undefined') return (STONE_TEX = null);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = mulberry(91); g.fillStyle = '#c8ac98'; g.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 4; row++) { const y = row * 32; let x = -((r() * 24) | 0) - (row % 2) * 14; while (x < 128) { const w = 26 + r() * 22, l = (236 + r() * 19) | 0;
      for (const ox of [0, 128, -128]) { g.fillStyle = `rgb(${l},${l - 6},${l - 14})`; g.beginPath(); g.ellipse(x + ox + w / 2, y + 16, w / 2 - 1.5, 13.5, 0, 0, PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,245,0.5)'; g.beginPath(); g.ellipse(x + ox + w / 2 - 3, y + 11, w / 2 - 7, 6, 0, 0, PI * 2); g.fill(); }
      x += w + 2.5; } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(0.75, 2); return (STONE_TEX = t); }
function thatchTexture() { if (THATCH_TEX !== undefined) return THATCH_TEX; if (typeof document === 'undefined') return (THATCH_TEX = null);
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = mulberry(5); g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 90; i++) { const l = (200 + r() * 55) | 0; g.fillStyle = `rgb(${l},${l - 12},${l - 50})`; g.fillRect((r() * 64) | 0, 0, 1 + (r() * 2 | 0), 64); }
  g.fillStyle = 'rgba(90,60,20,0.45)'; for (const y of [20, 42, 62]) g.fillRect(0, y, 64, 2);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(8, 2); return (THATCH_TEX = t); }
/* a soft warm pool of firelight for the ground under a torch (like city.js T.lampPool) */
export function firePoolTexture() { if (POOL_TEX !== undefined) return POOL_TEX; if (typeof document === 'undefined') return (POOL_TEX = null);
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,160,60,0.55)'); gr.addColorStop(0.5, 'rgba(255,120,40,0.18)'); gr.addColorStop(1, 'rgba(255,100,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (POOL_TEX = new THREE.CanvasTexture(c)); }

/* a bone: a shaft with two knobs at each end, from a to b (geometries, for merging) */
function boneGeos(a, b, r) { const out = [along(G.shaft, r * 2, a, b)]; d3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); const sx = -d3.z || 1e-3, sz = d3.x; const sl = sqrt(sx * sx + sz * sz) || 1;
  for (const p of [a, b]) for (const k of [-1, 1]) out.push(placed(G.knob, r * 2.6, r * 2.6, r * 2.6, p[0] + sx / sl * r * k * 1.1, p[1] + (abs(d3.y) > 0.9 ? 0 : 0), p[2] + sz / sl * r * k * 1.1)); return out; }

/* ======================================== DOORS, WINDOWS, CHIMNEYS ======================================== */
/* a round-topped door hole on a front face at z, with a stone arch and a hide curtain drawn to one side */
function doorway(g, P, r, x, z, h = 0.86, w = 0.58, ry = 0) { const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; g.add(d);
  const hole = lm(P.hole), low = h - w / 2; put(d, G.box, hole, w, low, 0.06, 0, low / 2, 0); put(d, G.disc, hole, w, w, 0.06, 0, low, 0);
  put(d, G.arch, lm(P.rim), w + 0.1, w + 0.1, w + 0.1, 0, low, 0.03);
  const cw = w * (0.6 + r() * 0.2), side = r() < 0.5 ? -1 : 1; put(d, G.hide, lm(P.curtain[(r() * P.curtain.length) | 0]), cw, h * 0.86, 0.03, side * (w - cw) / 2, h * 0.86 / 2 + h * 0.12, 0.05, 0, 0, side * 0.04);
  return d; }
/* a round window: a disc (firelit or dark) in a stone ring, facing +z of its own little frame */
function porthole(g, P, lit, x, y, z, rad = 0.2, ry = 0, rx = 0) { const m1 = put(g, G.disc, lit ? bm(P.litWin) : lm(P.darkWin), rad * 2, rad * 2, 0.06, x, y, z, rx, ry); const m2 = put(g, G.ring, lm(P.rim), rad * 2.3, rad * 2.3, rad * 2.3, x, y, z, rx, ry);
  void m1; return m2; }
function chimney(g, P, x, y, z, s = 1) { put(g, G.pebbles[0], lm(P.chimney), 0.42 * s, 0.34 * s, 0.4 * s, x, y, z, 0, 0.4); put(g, G.pebbles[1], lm(P.chimney), 0.32 * s, 0.28 * s, 0.3 * s, x + 0.02, y + 0.26 * s, z + 0.01, 0, 1.3); }

/* small yard pieces, each merged into one mesh */
function boneFence(len, P, gap = null) { const bones = [], rope = [], n = max(2, round(len / 0.55)); const x0 = -len / 2;
  for (let i = 0; i <= n; i++) { const x = x0 + i * len / n; if (gap && x > gap[0] && x < gap[1]) continue; bones.push(...boneGeos([x, 0, 0], [x, 0.55, 0], 0.035)); rope.push(placed(G.shaft, 0.1, 0.06, 0.1, x, 0.42, 0)); }
  const runs = gap ? [[x0, gap[0]], [gap[1], -x0]] : [[x0, -x0]]; for (const [a, b] of runs) if (b - a > 0.2) bones.push(along(G.shaft, 0.05, [a, 0.42, 0.02], [b, 0.42, 0.02]), along(G.shaft, 0.05, [a, 0.22, 0.02], [b, 0.22, 0.02]));
  const g = new THREE.Group(); meshOf(g, merge(bones), lm(P.bone)); if (rope.length) meshOf(g, merge(rope), lm(P.rope)); g.userData.kind = 'fence'; return g; }
function rockGarden(r, P) { const l = []; for (let i = 0; i < 3 + ((r() * 2) | 0); i++) { const s = 0.18 + r() * 0.22; l.push(placed(G.pebbles[i % 3], s, s * 0.75, s, (r() - 0.5) * 0.7, s * 0.3, (r() - 0.5) * 0.5, 0, r() * 6)); }
  const g = new THREE.Group(); meshOf(g, merge(l), lm(P.kerb)); return g; }
function potGeo(s) { return [placed(G.ball, s, s * 0.9, s, 0, s * 0.45, 0), placed(G.cyl, s * 0.5, s * 0.3, s * 0.5, 0, s * 0.95, 0)]; }

/* ======================================== HOUSES ======================================== */
export const HOUSE_VARIANTS = ['dome', 'slab', 'tall', 'thatch', 'twin', 'mound'];
/* stoneHouse(rng, P, { variant, win(litMat, rng) }): one ordinary house. P: STONE_PAL.city (or a recoloured copy) */
export function stoneHouse(rng = Math.random, P = STONE_PAL.city, opts = {}) {
  const r = rng, pick = (a) => a[(r() * a.length) | 0], vi = opts.variant != null ? (typeof opts.variant === 'number' ? opts.variant : HOUSE_VARIANTS.indexOf(opts.variant)) : (r() * 6) | 0, kind = HOUSE_VARIANTS[vi] || 'dome';
  const g = new THREE.Group(); g.userData.kind = 'house'; g.userData.variant = kind;
  const tex = stoneTexture(), wallMat = new THREE.MeshLambertMaterial({ color: pick(P.houseWalls), map: tex, transparent: true, flatShading: true });
  const roofKind = kind === 'thatch' ? 'thatch' : kind === 'mound' ? 'turf' : kind === 'dome' || kind === 'twin' ? (r() < 0.6 ? 'thatch' : 'turf') : 'slab';
  const roofMat = new THREE.MeshLambertMaterial({ color: pick(P.houseRoofs[roofKind]), map: roofKind === 'thatch' ? thatchTexture() : roofKind === 'slab' ? tex : null, transparent: true, side: THREE.DoubleSide, flatShading: true });
  const lit = () => r() < 0.55, win = (l) => (l ? (opts.win ? opts.win(bm(P.litWin), r) : true) : false);
  const bw = 2.1, bd = 1.9, F = bd / 2; let body, roof, bh = 1.0, rh = 0.6, roofShape = 'slab';
  const B = (geo, sx, sy, sz, x = 0, z = 0) => meshOf(g, placed(geo, sx, sy, sz, x, 0, z, 0, 0, 0, [max(sx, sz) * 1.0, sy * 1.0]), wallMat);
  if (kind === 'dome') { body = B(G.dome, bw, 1.55, bd); bh = 1.1; rh = 0.45; roofShape = 'dome';
    roof = put(g, G.dome, roofMat, 1.3, 0.5, 1.18, 0, 1.12, -0.02); B(G.rbox, 0.92, 1.04, 0.6, -0.55, 0.78); doorway(g, P, r, -0.55, 1.09);
    porthole(g, P, win(lit()), 0.52, 0.74, 0.72, 0.19, 0.55, -0.35); porthole(g, P, win(lit()), 0.98, 0.62, 0.05, 0.17, PI / 2); chimney(g, P, 0.35, 1.38, -0.38); }
  else if (kind === 'slab' || kind === 'tall') { const tall = kind === 'tall'; bh = tall ? 1.9 : 1.05; body = B(G.rbox, bw, bh, bd);
    roof = put(g, G.slab, roofMat, bw + 0.4, 0.3, bd + 0.36, 0, bh + 0.1, 0, 0, (r() - 0.5) * 0.08); put(g, G.slab, lm(P.slabTop), bw - 0.5, 0.2, bd - 0.6, 0.05, bh + 0.3, -0.05, 0, 0.1); rh = 0.45;
    doorway(g, P, r, -0.55, F + 0.01); porthole(g, P, win(lit()), 0.45, 0.62, F + 0.02); porthole(g, P, win(lit()), bw / 2 + 0.02, 0.6, 0.1, 0.17, PI / 2);
    if (tall) { porthole(g, P, win(lit()), -0.55, 1.45, F + 0.02, 0.18); porthole(g, P, win(lit()), 0.45, 1.45, F + 0.02, 0.18);
      put(g, G.slab, lm(P.slab), 1.1, 0.12, 0.5, 0.45, 1.02, F + 0.2); const lad = []; for (const s of [-1, 1]) lad.push(along(G.log, 0.07, [0.95 + s * 0.17, 0, F + 0.45], [0.95 + s * 0.17, 1.15, F + 0.3])); for (let k = 1; k < 5; k++) lad.push(along(G.log, 0.05, [0.78, k * 0.22, F + 0.45 - k * 0.027], [1.12, k * 0.22, F + 0.45 - k * 0.027]));
      meshOf(g, merge(lad), lm(P.log)); }
    for (const [x, z] of [[-0.8, -0.6], [0.85, 0.55]]) if (r() < 0.6) put(g, G.pebbles[2], lm(P.chimney), 0.36, 0.28, 0.34, x, bh + 0.45, z, 0, r() * 3);
    chimney(g, P, 0.55, bh + 0.42, -0.45); }
  else if (kind === 'thatch') { bh = 1.25; body = B(G.rbox, bw, bh, bd); roofShape = 'cone'; rh = 1.25;
    roof = put(g, G.cone, roofMat, 2.9, 1.3, 2.7, 0, bh - 0.05 + 0.65, 0, 0, PI / 9); const fin = boneGeos([-0.3, 2.5, 0], [0.3, 2.5, 0], 0.05); meshOf(g, merge(fin), lm(P.bone));
    put(g, G.cyl, lm(P.rope), 0.42, 0.08, 0.42, 0, 2.32, 0); doorway(g, P, r, -0.55, F + 0.01, 0.82); porthole(g, P, win(lit()), 0.45, 0.58, F + 0.02); porthole(g, P, win(lit()), bw / 2 + 0.02, 0.58, 0.1, 0.17, PI / 2); }
  else if (kind === 'twin') { body = B(G.dome, 1.65, 1.45, 1.85, -0.25, 0); bh = 1.0; rh = 0.45; roofShape = 'dome';
    roof = put(g, G.dome, roofMat, 1.0, 0.48, 1.12, -0.25, 1.04, -0.02); B(G.dome, 1.0, 0.98, 1.1, 0.6, 0.25); put(g, G.dome, roofMat, 0.62, 0.32, 0.68, 0.6, 0.7, 0.25);
    B(G.rbox, 0.86, 1.0, 0.55, -0.45, 0.78); doorway(g, P, r, -0.45, 1.06); porthole(g, P, win(lit()), 0.62, 0.42, 0.78, 0.15, 0.2); porthole(g, P, win(lit()), -0.95, 0.75, 0.45, 0.16, -0.9); chimney(g, P, -0.5, 1.3, -0.45, 0.9); }
  else { /* mound: a hut dug into a boulder, a turf cap, a flat cut face with the door */ body = B(G.mound, 2.2, 1.7, 2.0); bh = 1.2; rh = 0.5; roofShape = 'turf';
    roof = put(g, G.dome, roofMat, 1.5, 0.5, 1.35, 0.05, 1.28, -0.05); put(g, G.slab, lm(P.slabTop), 1.85, 1.15, 0.3, 0, 0.56, 0.8);
    doorway(g, P, r, -0.45, 0.96, 0.84); porthole(g, P, win(lit()), 0.5, 0.66, 0.96, 0.18); put(g, G.slab, lm(P.slab), 0.7, 0.08, 0.3, -0.45, 0.04, 1.1); }
  /* the yard: a bone fence (gap at the door), a rock garden, or pots by the door */
  const q = r(), dx = kind === 'twin' ? -0.45 : kind === 'mound' ? -0.45 : -0.55;
  if (q < 0.42) { const f = boneFence(2.4, P, [dx - 0.38, dx + 0.38]); f.position.set(0, 0, 1.38); g.add(f); }
  else if (q < 0.72) { const rg = rockGarden(r, P); rg.position.set(0.75, 0, 1.25); g.add(rg); }
  else { const l = []; for (let i = 0; i < 2 + ((r() * 2) | 0); i++) l.push(...potGeo(0.18 + r() * 0.1).map((p) => p.translate(dx + 0.45 + i * 0.22, 0, 1.18 + (i % 2) * 0.12))); meshOf(g, merge(l), lm(P.pot)); }
  body.userData.fade = [wallMat, roofMat]; body.userData.h = bh + rh; body.userData.extras = g.children.filter((c) => c !== body && c !== roof);
  g.userData.body = body; g.userData.roof = roof; g.userData.dims = { bw, bd, bh, rh, roof: roofShape }; return g; }

/* ======================================== SHOPS AND TOWERS ======================================== */
export const SHOP_TYPES = ['butcher', 'potter', 'wheels', 'fruit'];
/* stoneShop(rng, tall, { type, floors, variant: 'stack' | 'cliff' }, P): a shop on one 2.3 lot, or (tall) a tower: stacked boulders or a cliff dwelling */
export function stoneShop(rng = Math.random, tall = false, opts = {}, P = STONE_PAL.city) { return tall ? stoneTower(rng, opts, P) : shop(rng, opts, P); }
function glyph(type, P, w) { /* the carving on a sign slab, centred, in the slab's own frame (faces +z) */ const l = [];
  if (type === 'butcher') { l.push(...boneGeos([-w * 0.28, 0, 0], [w * 0.28, 0, 0], 0.045)); }
  else if (type === 'potter') { l.push(placed(G.ball, 0.26, 0.24, 0.04, 0, -0.03, 0), placed(G.box, 0.12, 0.1, 0.04, 0, 0.12, 0), placed(G.box, 0.2, 0.04, 0.04, 0, 0.18, 0)); }
  else if (type === 'wheels') { l.push(placed(new THREE.TorusGeometry(0.5, 0.18, 4, 10), 0.3, 0.3, 0.12, 0, 0, 0), placed(G.box, 0.05, 0.05, 0.04, 0, 0, 0)); }
  else { for (const [x, y] of [[-0.12, -0.05], [0.12, -0.05], [0, 0.1]]) l.push(placed(G.ball, 0.17, 0.17, 0.04, x, y, 0)); }
  l.push(placed(G.box, w * 0.86, 0.025, 0.03, 0, -0.17, 0), placed(G.box, w * 0.86, 0.025, 0.03, 0, 0.21, 0)); return merge(l); }
function shop(r, opts, P) {
  const pick = (a) => a[(r() * a.length) | 0], type = opts.type || pick(SHOP_TYPES), floors = opts.floors || 1 + (r() < 0.45 ? 1 : 0), h = floors * 1.1 + 0.25, W = 2.3, F = W / 2;
  const g = new THREE.Group(); g.userData.kind = 'shop'; g.userData.variant = type;
  const wallMat = new THREE.MeshLambertMaterial({ color: pick(P.shopWalls), map: stoneTexture(), transparent: true, flatShading: true }), roofMat = new THREE.MeshLambertMaterial({ color: pick(P.houseRoofs.slab), map: stoneTexture(), transparent: true, flatShading: true });
  const body = meshOf(g, placed(G.rbox, W, h, W, 0, 0, 0, 0, 0, 0, [W, h]), wallMat);
  const roof = put(g, G.slab, roofMat, W + 0.3, 0.3, W + 0.3, 0, h + 0.1, 0, 0, (r() - 0.5) * 0.06);
  const rk = []; for (let i = 0; i < 1 + ((r() * 2) | 0); i++) rk.push(placed(G.pebbles[i], 0.4, 0.3, 0.38, (r() - 0.5) * 1.3, h + 0.3, -0.3 - r() * 0.5, 0, r() * 5)); meshOf(g, merge(rk), lm(P.chimney));
  /* the sign: a carved slab standing on the front edge of the roof, readable from the game's camera */
  const sw = 1.5 + r() * 0.3, sg = put(g, G.slab, lm(P.sign), sw, 0.62, 0.14, (r() - 0.5) * 0.3, h + 0.5, F - 0.02, -0.08); const gl = glyph(type, P, sw), gm = meshOf(g, merge([gl.clone().translate(0, 0, 0.075), gl.clone().rotateY(PI).translate(0, 0, -0.075)]), lm(P.carve)); gm.position.set(sg.position.x, h + 0.5, F - 0.02); gm.rotation.x = -0.08; /* carved on both faces: a shop facing away from the camera shows it too */
  doorway(g, P, r, -0.5, F + 0.01, 0.92, 0.62); porthole(g, P, r() < 0.7, F + 0.02, 0.7, -0.2, 0.2, PI / 2); if (floors > 1) porthole(g, P, r() < 0.6, 0.45, 1.75, F + 0.02, 0.2);
  /* the stall: a stone counter under a hide awning on two log poles, and the goods */
  put(g, G.slab, lm(P.slabTop), 0.95, 0.5, 0.42, 0.52, 0.25, F + 0.28); const hideC = pick(P.awning || P.curtain);
  put(g, G.hide, lm(hideC), 1.25, 0.06, 0.75, 0.5, 1.12, F + 0.42, 0.32); const poles = []; for (const s of [-1, 1]) poles.push(along(G.log, 0.07, [0.5 + s * 0.55, 0, F + 0.74], [0.5 + s * 0.55, 1.02, F + 0.74])); meshOf(g, merge(poles), lm(P.log));
  const goods = [], gmat = type === 'potter' ? P.pot : type === 'butcher' ? P.bone : type === 'wheels' ? P.kerb2 : P.fruit[(r() * P.fruit.length) | 0];
  if (type === 'potter') { for (let i = 0; i < 3; i++) goods.push(...potGeo(0.17 + (i % 2) * 0.06).map((p) => p.translate(0.24 + i * 0.27, 0.5, F + 0.28))); }
  else if (type === 'butcher') { for (let i = 0; i < 2; i++) goods.push(...boneGeos([0.25 + i * 0.4, 0.58, F + 0.22], [0.42 + i * 0.4, 0.62, F + 0.36], 0.05)); for (let k = 0; k < 4; k++) goods.push(along(G.cyl, 0.04, [0.12 + k * 0.12, 1.0, F + 0.55], [0.15 + k * 0.12, 0.72, F + 0.6])); }
  else if (type === 'wheels') { for (let i = 0; i < 2; i++) { const t = new THREE.CylinderGeometry(0.5, 0.5, 0.25, 12).rotateX(PI / 2); goods.push(placed(t, 0.62, 0.62, 0.62, F + 0.1 + i * 0.05, 0.31, 0.6 - i * 0.4, 0, PI / 2)); } goods.push(placed(G.rocks[1], 0.3, 0.25, 0.3, 0.5, 0.6, F + 0.28)); }
  else { for (let i = 0; i < 7; i++) goods.push(placed(G.ball, 0.16, 0.15, 0.16, 0.2 + (i % 4) * 0.2, 0.56 + (i > 3 ? 0.1 : 0), F + 0.22 + (i > 3 ? 0.08 : 0))); goods.push(placed(G.ball, 0.32, 0.26, 0.3, -1.0, 0.13, F + 0.3)); }
  meshOf(g, merge(goods), lm(gmat));
  body.userData.fade = [wallMat, roofMat]; body.userData.h = h + 0.2; body.userData.extras = g.children.filter((c) => c !== body && c !== roof);
  g.userData.body = body; g.userData.roof = roof; g.userData.dims = { w: W, h, floors }; return g; }
function stoneTower(r, opts, P) {
  const variant = opts.variant || (r() < 0.5 ? 'stack' : 'cliff'), pick = (a) => a[(r() * a.length) | 0], W = 2.3;
  const g = new THREE.Group(); g.userData.kind = 'tower'; g.userData.variant = variant;
  const wallMat = new THREE.MeshLambertMaterial({ color: pick(P.shopWalls), map: stoneTexture(), transparent: true, flatShading: true }), roofMat = new THREE.MeshLambertMaterial({ color: pick(P.houseRoofs.slab), transparent: true, flatShading: true });
  const ledges = [], ladders = [], holes = [], lit = [], hides = [], rims = []; let body, roof, top;
  const hole = (x, y, z, ry, rad = 0.2, l = r() < 0.5) => { (l ? lit : holes).push(placed(G.disc, rad * 2, rad * 2, 0.06, x, y, z, 0, ry)); rims.push(placed(G.ring, rad * 2.3, rad * 2.3, rad * 2.3, x, y, z, 0, ry)); };
  const ladder = (x, z, y0, y1, ry = 0) => { const c = cos(ry), s = sin(ry), P2 = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c];
    for (const u of [-0.16, 0.16]) ladders.push(along(G.log, 0.07, P2(u, y0, 0.12), P2(u, y1 + 0.2, 0))); for (let y = y0 + 0.25; y < y1; y += 0.25) ladders.push(along(G.log, 0.05, P2(-0.2, y, 0.12 * (1 - (y - y0) / (y1 - y0))), P2(0.2, y, 0.12 * (1 - (y - y0) / (y1 - y0))))); };
  if (variant === 'stack') { /* boulder blocks stacked up, each a little smaller and askew, a ledge out front of each, ladders between */
    const lv = [[2.3, 1.45], [2.05, 1.3], [1.8, 1.2], [1.5, 1.05]].slice(0, 3 + (r() < 0.6 ? 1 : 0)); let y = 0; const parts = [];
    lv.forEach(([w, hh], i) => { const ox = i ? (r() - 0.5) * 0.18 : 0, oz = i ? (r() - 0.5) * 0.18 : 0; parts.push(placed(G.rbox, w, hh, w, ox, y, oz, 0, i ? (r() - 0.5) * 0.12 : 0, 0, [w, hh]));
      const F = w / 2 + oz; if (i) { ledges.push(placed(G.slab, w * 0.7, 0.12, 0.5, ox * 0.5, y + 0.02, F + 0.12)); }
      hole(ox - w * 0.22, y + hh * 0.55, F + 0.01, 0, 0.19); if (r() < 0.7) hole(ox + w * 0.22, y + hh * 0.55, F + 0.01, 0, 0.17); hole(ox + w / 2 + 0.01, y + hh * 0.5, oz, PI / 2, 0.17);
      if (i < lv.length - 1) ladder(ox + (i % 2 ? -0.62 : 0.62), F + 0.18, y, y + hh, 0);
      y += hh; });
    body = meshOf(g, merge(parts), wallMat); top = y;
    roof = put(g, G.slab, roofMat, lv[lv.length - 1][0] + 0.35, 0.22, lv[lv.length - 1][0] + 0.35, 0, top + 0.08, 0); }
  else { /* a cliff dwelling: one tall rock with cave mouths, ledges round the front and ladders up */
    const H = 6.0, rock = lumpy(new THREE.CylinderGeometry(0.4, 0.5, 1, 10, 6).translate(0, 0.5, 0), 0.16, 23, true); body = meshOf(g, placed(rock, W + 0.1, H, W + 0.1, 0, 0, 0, 0, 0, 0, [W * 3, H]), wallMat); top = H;
    const rad = (y) => (W + 0.1) / 2 * (1 - 0.2 * y / H);
    [1.55, 3.1, 4.6].forEach((y, i) => { const a0 = (i % 2 ? 0.35 : -0.35); ledges.push(placed(G.halfDisc, rad(y) * 2 + 0.5, 0.14, rad(y) * 2 + 0.5, a0 * 0.4, y, 0, 0, a0));
      for (const a of [a0 - 0.45, a0 + 0.5]) { const rr = rad(y + 0.5); hole(sin(a) * rr, y + 0.5, cos(a) * rr, a, 0.24, r() < 0.55); if (r() < 0.5) hides.push(placed(G.hide, 0.34, 0.42, 0.03, sin(a) * (rr + 0.04), y + 0.52, cos(a) * (rr + 0.04), 0, a)); }
      ladder(sin(-a0) * (rad(y) + 0.1), cos(-a0) * (rad(y) + 0.1), i ? [1.55, 3.1][i - 1] : 0, y, -a0); });
    { const rr = rad(0.5); hole(0, 0.45, rr, 0, 0.32, false); }
    roof = put(g, G.dome, roofMat, 1.6, 0.35, 1.6, 0, H - 0.02, 0); }
  meshOf(g, merge(ledges), lm(P.slab)); meshOf(g, merge(ladders), lm(P.log)); if (holes.length) meshOf(g, merge(holes), lm(P.hole)); if (lit.length) meshOf(g, merge(lit), bm(P.litWin)); meshOf(g, merge(rims), lm(P.rim)); if (hides.length) meshOf(g, merge(hides), lm(pick(P.curtain)));
  if (variant === 'stack') doorway(g, P, r, 0, W / 2 + 0.01, 0.95, 0.66);
  /* on top: a lookout's fire bowl and a hide banner on a pole */
  const ty = top + (variant === 'stack' ? 0.2 : 0.3), pole = merge([along(G.log, 0.08, [0.5, ty, -0.3], [0.5, ty + 1.3, -0.3])]); meshOf(g, pole, lm(P.log));
  put(g, G.hide, lm(pick(P.curtain)), 0.6, 0.4, 0.03, 0.82, ty + 1.05, -0.3, 0, 0, PI / 2 * 0 + 0.05);
  put(g, G.bowl, lm(P.kerb2), 0.6, 0.4, 0.6, -0.35, ty + 0.25, 0.2); const fl = put(g, G.flame, bm(P.flame), 0.36, 0.5, 0.36, -0.35, ty + 0.45, 0.2); put(g, G.flame, bm(P.flameCore), 0.2, 0.3, 0.2, -0.35, ty + 0.38, 0.2);
  body.userData.fade = [wallMat, roofMat]; body.userData.h = top + 0.3; body.userData.extras = g.children.filter((c) => c !== body && c !== roof);
  g.userData.body = body; g.userData.roof = roof; g.userData.bulb = fl; g.userData.dims = { w: W, h: top }; return g; }

/* ======================================== VEHICLES AND BEASTS (figure2 kit, one draw a part) ======================================== */
const S = (k, f = 1) => ({ s: SLOT[k], f });
const kcache = new Map(), once = (k, make) => { if (!kcache.has(k)) kcache.set(k, make()); return kcache.get(k); };
const KG = { rock: flat(G.rocks[0]), rock2: flat(G.rocks[1]), roller: flat(lumpy(new THREE.CylinderGeometry(0.5, 0.5, 1, 11, 1).rotateZ(PI / 2), 0.09, 31)) };
const ink = 0x1a1410, bone = 0xffdcaa, wood = 0x96603a, dkWood = 0x5e3a22, rope = 0xd8ac68, skin = 0xf2c4a0, stoneC = 0xd0aa88, white = 0xffffff;
/* a part stretched from a to b (the kit's y axis turned onto a -> b: in its YXZ order, rx = acos(dy), ry = atan2(dx, dz)) */
function seg(K, kind, col, r, a, b, o = {}) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
  K.add(kind, 0, col, [r * 2, L, r * 2], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], { ...o, rx: acos(max(-1, min(1, dy / L))), ry: atan2(dx, dz) }); }
/* a bendy limb through several points: segments with balls at the joints, radius r0 to r1 */
function chain(K, col, pts, r0, r1) { for (let i = 0; i < pts.length - 1; i++) { const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1), ra = r0 + (r1 - r0) * t0, rb = r0 + (r1 - r0) * t1;
  seg(K, 'limb', col, (ra + rb) / 2, pts[i], pts[i + 1]); if (i) K.add('ball', 0, col, [ra * 2.1, ra * 2.1, ra * 2.1], pts[i]); } }
function eyes(K, x, y, z, s = 1) { K.sym('ball', 0, white, [0.09 * s, 0.1 * s, 0.06 * s], [x, y, z], { glow: 0.3 }); K.sym('ball', 0, ink, [0.045 * s, 0.06 * s, 0.04 * s], [x, y, z + 0.03 * s]); }
/* a little cave person sitting (rider, driver): seat at y, facing +z */
function rider(K, x, y, z, hide = 0xd8903a, hair = 0x3a2216) {
  K.add('box', 0, hide, [0.26, 0.3, 0.2], [x, y + 0.16, z], { taper: [1.15, 0.9] }); K.add('box', 0, skin, [0.1, 0.08, 0.2], [x - 0.08, y + 0.28, z]); /* one bare shoulder */
  K.sym('limb', 0, skin, [0.08, 0.26, 0.08], [x + 0.15, y + 0.2, z + 0.08], { rx: -0.9 }); K.sym('limb', 0, skin, [0.09, 0.3, 0.09], [x + 0.09, y - 0.02, z + 0.14], { rx: 1.3 }); /* arms forward, legs down the sides */
  K.add('ball', 0, skin, [0.22, 0.24, 0.22], [x, y + 0.45, z + 0.01]); K.add('ico1', 0, hair, [0.27, 0.18, 0.26], [x, y + 0.56, z - 0.02]); K.add('ico', 0, hair, [0.14, 0.12, 0.12], [x, y + 0.45, z - 0.1]);
  K.sym('box', 0, ink, [0.03, 0.04, 0.02], [x + 0.05, y + 0.47, z + 0.11]); seg(K, 'limb', bone, 0.018, [x - 0.12, y + 0.62, z], [x + 0.12, y + 0.62, z]); }
/* one leg geometry (origin at the hip, standing down to the ground at -hip): pillar (beasts) or bird leg (runners) */
const legGeo = (key, hip, r, col, bird) => once('leg:' + key, () => { const K = kit();
  if (bird) { chain(K, col, [[0, 0, 0], [0, -hip * 0.45, -0.12], [0, -hip * 0.82, 0.02], [0, -hip + 0.04, 0.05]], r, r * 0.55); for (const a of [-0.45, 0, 0.45]) seg(K, 'limb', col, r * 0.35, [0, -hip + 0.04, 0.05], [sin(a) * 0.14, -hip + 0.02, 0.05 + cos(a) * 0.16]); for (const a of [-0.45, 0, 0.45]) K.add('cone', 0, bone, [0.04, 0.07, 0.04], [sin(a) * 0.15, -hip + 0.02, 0.06 + cos(a) * 0.18], { rx: PI / 2 }); }
  else { K.add('limb', 0, col, [r * 2, hip, r * 2], [0, -hip / 2, 0], { taper: [1.1, 0.95] }); K.add('limb', 0, S('body', 0.8), [r * 2.25, 0.08, r * 2.25], [0, -hip + 0.04, 0]); for (const a of [-0.5, 0, 0.5]) K.add('ball', 0, bone, [0.07, 0.07, 0.06], [sin(a) * r, -hip + 0.05, cos(a) * r]); }
  return K.build(); });
function addLegs(g, mat, key, hip, r, col, spots, bird = false) { const geo = legGeo(key, hip, r, col, bird), legs = []; for (const [x, z, ph] of spots) { const pv = new THREE.Group(); pv.position.set(x, hip, z); pv.add(new THREE.Mesh(geo, mat)); pv.userData.ph = ph; g.add(pv); legs.push(pv); } g.userData.legs = legs; return legs; }
/* walking: each leg swings on x by its phase; t in seconds, k how far */
export function stepLegs(g, t, k = 0.45) { for (const l of g.userData.legs || []) l.rotation.x = sin(t * 7 + l.userData.ph) * k; }
export function flap(g, t) { const w = g.userData.wings; if (w) { const a = sin(t * 4) * 0.45; w[0].rotation.z = -a; w[1].rotation.z = a; } }
const vbuild = (key, fn) => once(key, () => { const K = kit(); fn(K); return K.build(); });
function vmesh(g, geo, mat) { const m = new THREE.Mesh(geo, mat); m.name = 'v2body'; g.add(m); return m; }

/* ---------- car: a hollowed log on two stone rollers, a bone roll bar, a leaf sunshade, a horned skull on the nose ---------- */
function carK(K) { const top = (v) => { if (v.z < -0.3) v.z = -0.3; };
  K.add('tube', 0, S('body'), [0.8, 1.72, 0.62], [0, 0.6, 0.0], { rx: PI / 2, sculpt: top }); K.add('cube', 0, 0x8a5430, [0.6, 0.02, 1.32], [0, 0.79, 0.0]); K.add('cube', 0, 0x6a3c20, [0.5, 0.021, 0.5], [0, 0.791, 0.3]); /* the hollow, worn darker where the feet go */
  for (const z of [-0.87, 0.87]) { K.add('disc', 0, 0xe0b888, [0.8, 0.03, 0.62], [0, 0.6, z], { rx: PI / 2, sculpt: top }); K.add('disc', 0, 0xb88a5a, [0.5, 0.035, 0.38], [0, 0.58, z], { rx: PI / 2 }); }
  for (let i = 0; i < 3; i++) K.add('tube', 0, S('body', 0.72), [0.82, 0.05, 0.64], [0, 0.6, -0.5 + i * 0.5], { rx: PI / 2, sculpt: top }); /* bark rings */
  for (const z of [-0.6, 0.62]) { K.add(KG.roller, 0, stoneC, [1.04, 0.58, 0.58], [0, 0.29, z]); K.sym('disc', 0, dkWood, [0.06, 0.14, 0.14], [0.54, 0.29, z], { rz: PI / 2 }); }
  K.add('box', 0, S('wing'), [0.52, 0.14, 0.3], [0, 0.84, -0.42]); K.add('box', 0, S('wing'), [0.52, 0.3, 0.08], [0, 0.98, -0.6]); /* hide seat */
  for (const s of [-1, 1]) seg(K, 'limb', bone, 0.035, [s * 0.34, 0.8, -0.62], [s * 0.3, 1.28, -0.62]); seg(K, 'limb', bone, 0.035, [-0.3, 1.28, -0.62], [0.3, 1.28, -0.62]); for (const s of [-1, 1]) K.add('ball', 0, bone, [0.1, 0.1, 0.1], [s * 0.3, 1.28, -0.62]);
  seg(K, 'limb', dkWood, 0.022, [0.32, 0.8, -0.45], [0.2, 1.4, -0.42]); K.add('slab', 0, 0x6aaa3a, [0.8, 0.06, 0.95], [0.14, 1.45, -0.42], { ry: 0.3, sculpt: (v) => { const t = v.z + 0.5; v.x *= 0.15 + 0.85 * sin(PI * t); v.y -= (v.x * 2) ** 2 * 2.2 + (t - 0.5) ** 2 * 3; } });
  K.add('cube', 0, 0x4a8a2a, [0.025, 0.07, 0.9], [0.14, 1.47, -0.42], { ry: 0.3 }); /* the leaf's midrib */
  K.add('ball', 0, bone, [0.26, 0.2, 0.24], [0, 0.66, 0.98]); K.sym('ball', 0, ink, [0.06, 0.06, 0.04], [0.06, 0.69, 1.09]); K.sym('cone', 0, bone, [0.07, 0.22, 0.07], [0.15, 0.78, 0.95], { rz: -0.9 }); }
const CAR_PAINT = [[0x9a6236, 0xd8903a], [0x8a5a30, 0xe8b060], [0xa8743e, 0xc8783a], [0x7a4a2a, 0xe0a050]];
export function stoneCar(rng = Math.random) { const g = new THREE.Group(), [b, w] = CAR_PAINT[(rng() * CAR_PAINT.length) | 0]; vmesh(g, vbuild('car', carK), vMat({ body: b, wing: w })); g.userData.kind = 'car'; return g; }

/* ---------- van: a log palisade cart under a thatch roof on stone rollers, pulled by a stubby armoured plant-eater ---------- */
function vanK(K) {
  K.add('cube', 0, wood, [1.0, 0.12, 1.5], [0, 0.52, -0.42]);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -1.1 + i * 0.27; K.add('limb', 0, i % 2 ? wood : 0x86562e, [0.13, 0.55, 0.13], [s * 0.45, 0.85, z]); K.add('cone', 0, wood, [0.13, 0.1, 0.13], [s * 0.45, 1.17, z]); }
  for (let i = 0; i < 4; i++) K.add('limb', 0, wood, [0.13, 0.55, 0.13], [-0.36 + i * 0.24, 0.85, -1.15]); for (const s of [-1, 1]) K.add('cube', 0, rope, [0.03, 0.05, 1.45], [s * 0.52, 0.9, -0.42]);
  K.add('slab', 0, S('stripe'), [1.3, 0.5, 1.8], [0, 1.4, -0.45], { sculpt: (v) => { if (v.y > 0) v.x *= 0.06; } }); K.add('cube', 0, dkWood, [0.06, 0.06, 1.85], [0, 1.65, -0.45]);
  for (const z of [-0.95, 0.08]) { K.add(KG.roller, 0, stoneC, [1.1, 0.6, 0.6], [0, 0.3, z]); K.sym('disc', 0, dkWood, [0.06, 0.15, 0.15], [0.57, 0.3, z], { rz: PI / 2 }); }
  for (const s of [-1, 1]) seg(K, 'limb', dkWood, 0.04, [s * 0.32, 0.55, 0.3], [s * 0.28, 0.72, 0.85]);
  /* the beast: round body, a ridge of plates, stubby legs, a horned head */
  K.add('ball', 0, S('body'), [0.66, 0.56, 0.9], [0, 0.62, 1.05]); K.add('ball', 0, S('body', 1.3), [0.5, 0.3, 0.72], [0, 0.46, 1.05]);
  for (let i = 0; i < 4; i++) K.add('cone', 0, S('stripe', 0.8), [0.16, 0.2, 0.08], [0, 0.95 - abs(i - 1.5) * 0.04, 0.72 + i * 0.2]); K.sym('ball', 0, S('body', 0.8), [0.12, 0.1, 0.12], [0.3, 0.7, 1.05]);
  for (const [x, z] of [[-0.2, 0.8], [0.2, 0.8], [-0.2, 1.3], [0.2, 1.3]]) { K.add('limb', 0, S('body', 0.9), [0.17, 0.4, 0.17], [x, 0.2, z]); K.add('ball', 0, bone, [0.06, 0.05, 0.05], [x, 0.03, z + 0.08]); }
  K.add('ball', 0, S('body'), [0.36, 0.3, 0.4], [0, 0.66, 1.58]); K.add('cone', 0, bone, [0.08, 0.22, 0.08], [0, 0.86, 1.7], { rx: 0.4 }); eyes(K, 0.11, 0.73, 1.68, 0.9); K.add('box', 0, ink, [0.14, 0.02, 0.02], [0, 0.59, 1.77]);
  K.add('cone', 0, S('body'), [0.14, 0.35, 0.14], [0, 0.66, 0.55], { rx: -PI / 2 - 0.5 }); seg(K, 'limb', rope, 0.025, [-0.3, 0.8, 0.9], [0.3, 0.8, 0.9]); }
export function stoneVan(rng = Math.random) { const g = new THREE.Group(), beast = STONE_PAL.beasts[(rng() * STONE_PAL.beasts.length) | 0]; vmesh(g, vbuild('van', vanK), vMat({ body: beast, stripe: 0xf0b84c })); g.userData.kind = 'van'; return g; }

/* ---------- truck: a long-neck plant-eater hauling a sled of boulders ---------- */
function truckK(K) {
  for (const s of [-1, 1]) { K.add('cube', 0, dkWood, [0.08, 0.08, 1.0], [s * 0.38, 0.05, -0.78]); seg(K, 'limb', dkWood, 0.04, [s * 0.38, 0.05, -0.28], [s * 0.38, 0.2, -0.16]); }
  for (let i = 0; i < 5; i++) K.add('limb', 0, i % 2 ? wood : 0x86562e, [0.12, 0.92, 0.12], [0, 0.16, -1.2 + i * 0.21], { rz: PI / 2 });
  K.add(KG.rock, 0, stoneC, [0.55, 0.45, 0.52], [-0.12, 0.45, -1.0]); K.add(KG.rock2, 0, 0xc09a78, [0.42, 0.4, 0.42], [0.2, 0.42, -0.62]); K.add(KG.rock, 0, 0xe0b898, [0.3, 0.26, 0.3], [0.05, 0.72, -0.82]);
  for (const z of [-1.0, -0.62]) K.add('cube', 0, rope, [0.95, 0.04, 0.05], [0, 0.48, z]);
  for (const s of [-1, 1]) seg(K, 'limb', dkWood, 0.035, [s * 0.34, 0.2, -0.2], [s * 0.3, 0.8, 0.2]);
  K.add('ball', 0, S('body'), [0.86, 0.84, 1.3], [0, 1.0, 0.5]); K.add('ball', 0, S('body', 1.25), [0.7, 0.5, 1.0], [0, 0.82, 0.52]);
  for (const [x, z, s] of [[0.2, 0.3, 0.2], [-0.15, 0.6, 0.16], [0.08, 0.85, 0.13], [-0.25, 0.15, 0.12]]) K.add('ball', 0, S('stripe'), [s, 0.05, s], [x, 1.41, z]);
  chain(K, S('body'), [[0, 1.2, 0.98], [0, 1.65, 1.2], [0, 2.05, 1.32], [0, 2.32, 1.38]], 0.24, 0.14); K.add('ball', 0, S('body'), [0.3, 0.26, 0.42], [0, 2.4, 1.5]); eyes(K, 0.1, 2.48, 1.6, 0.8);
  K.add('box', 0, ink, [0.12, 0.02, 0.02], [0, 2.33, 1.7]); K.sym('ball', 0, S('body', 0.7), [0.03, 0.03, 0.03], [0.05, 2.42, 1.71]);
  chain(K, S('body'), [[0, 1.0, -0.1], [0.3, 0.92, -0.28], [0.55, 0.85, -0.22], [0.68, 0.95, -0.02]], 0.2, 0.05);
  seg(K, 'limb', rope, 0.03, [-0.4, 1.2, 0.95], [0.4, 1.2, 0.95]); }
export function stoneTruck(rng = Math.random) { const g = new THREE.Group(), beast = STONE_PAL.beasts[(rng() * STONE_PAL.beasts.length) | 0], mat = vMat({ body: beast, stripe: 0x6a4a3a });
  vmesh(g, vbuild('truck', truckK), mat); addLegs(g, mat, 'sauro', 0.7, 0.13, S('body'), [[-0.25, 0.1, 0], [0.25, 0.1, PI], [-0.25, 0.85, PI], [0.25, 0.85, 0]]); g.userData.kind = 'truck'; return g; }

/* ---------- tank: a woolly mammoth with a log catapult on its back (userData.turret aims it; the bucket holds the shot) ---------- */
function mammothK(K) {
  K.add(KG.rock, 0, S('body'), [1.05, 1.0, 1.55], [0, 1.05, -0.05]); K.add('ball', 0, S('body', 1.1), [0.85, 0.6, 0.8], [0, 1.38, 0.3]);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.add('spike', 0, S('body', 0.72), [0.18, 0.32, 0.12], [s * 0.47, 0.62, -0.55 + i * 0.26], { rx: PI, rz: -s * 0.15 });
  K.add('ball', 0, S('body'), [0.64, 0.62, 0.56], [0, 1.28, 0.72]); K.add('ball', 0, S('body', 1.15), [0.4, 0.3, 0.3], [0, 1.58, 0.7]); eyes(K, 0.19, 1.34, 0.95, 0.9);
  K.sym('ball', 0, S('body', 0.85), [0.08, 0.32, 0.26], [0.33, 1.26, 0.62]);
  chain(K, S('body', 0.9), [[0, 1.12, 0.98], [0, 0.78, 1.12], [0, 0.42, 1.12], [0, 0.26, 1.02], [0, 0.32, 0.92]], 0.13, 0.07);
  for (const s of [-1, 1]) chain(K, bone, [[s * 0.15, 1.0, 0.94], [s * 0.25, 0.7, 1.15], [s * 0.2, 0.62, 1.42], [s * 0.1, 0.78, 1.56]], 0.065, 0.035);
  chain(K, S('body', 0.9), [[0, 1.0, -0.8], [0, 0.82, -0.92], [0, 0.66, -0.9]], 0.05, 0.04); K.add('ico', 0, S('body', 0.6), [0.1, 0.16, 0.1], [0, 0.6, -0.88]);
  K.add('box', 0, S('wing'), [1.15, 0.1, 0.95], [0, 1.52, -0.2], { sculpt: (v) => { v.y -= (v.x * 2) ** 2 * 3.5; } }); for (const s of [-1, 1]) K.add('box', 0, S('stripe'), [0.06, 0.32, 0.95], [s * 0.56, 1.32, -0.2], { rz: s * 0.35 });
  for (const s of [-1, 1]) K.add('limb', 0, rope, [0.05, 0.85, 0.05], [s * 0.5, 1.05, -0.42], { rz: s * 0.18 }); }
function catapultK(K) {
  K.add('cube', 0, wood, [0.78, 0.08, 0.8], [0, 0.04, 0]);
  for (const s of [-1, 1]) { seg(K, 'limb', wood, 0.045, [s * 0.32, 0.06, -0.2], [s * 0.26, 0.58, 0.04]); seg(K, 'limb', wood, 0.045, [s * 0.32, 0.06, 0.28], [s * 0.26, 0.58, 0.04]); }
  seg(K, 'limb', dkWood, 0.05, [-0.32, 0.58, 0.04], [0.32, 0.58, 0.04]);
  seg(K, 'limb', wood, 0.055, [0, 0.66, 0.36], [0, 0.3, -0.62]); K.add('dome', 0, 0xc89048, [0.34, 0.2, 0.34], [0, 0.22, -0.7], { rx: PI }); K.add('ball', 0, 0xc89048, [0.3, 0.08, 0.3], [0, 0.28, -0.7]);
  K.add(KG.rock, 0, stoneC, [0.26, 0.24, 0.26], [0, 0.4, -0.7]); K.add(KG.rock2, 0, 0x9a8878, [0.3, 0.3, 0.28], [0, 0.58, 0.42]); seg(K, 'limb', rope, 0.02, [0, 0.66, 0.36], [0, 0.5, 0.42]);
  for (const s of [-1, 1]) seg(K, 'limb', rope, 0.015, [s * 0.3, 0.08, -0.35], [0, 0.32, -0.55]); }
export function stoneTank() { const g = new THREE.Group(), mat = vMat({ body: 0xa8603a, wing: 0xe0a050, stripe: 0x6a3a22 });
  vmesh(g, vbuild('mammoth', mammothK), mat); addLegs(g, mat, 'mammoth', 0.72, 0.16, S('body', 0.9), [[-0.3, 0.42, 0], [0.3, 0.42, PI], [-0.3, -0.5, PI], [0.3, -0.5, 0]]);
  const turret = new THREE.Group(); turret.position.set(0, 1.5, -0.2); g.add(turret); turret.add(new THREE.Mesh(vbuild('catapult', catapultK), mat)); g.userData.turret = turret; g.userData.kind = 'tank'; return g; }
/* the tank's shot: a boulder */
export function stoneShot() { const m = new THREE.Mesh(G.rocks[(Math.random() * 3) | 0], lm(0xc8a080)); m.scale.setScalar(0.36); m.userData.kind = 'boulder'; return m; }

/* ---------- the seeding plane: a crested flier with a rider and a basket of rain seeds; wings flap (userData.wings) ---------- */
/* (the seeder's size: fuselage 2.4 along z, nose +z, wings 3.4 across at z 0.1) */
const wingShapeGeo = (s) => once('wingShape' + s, () => { const sh = new THREE.Shape(), pts = [[0, 0.38], [0.8, 0.3], [1.7, 0.08], [1.25, -0.08], [0.95, -0.3], [0.5, -0.32], [0.15, -0.5], [0, -0.45]].map(([x, y]) => [x * s, y]);
  pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); g.rotateX(PI / 2); return flat(g); }); /* (shape y becomes +z: the leading edge in front) */
function fliBodyK(K) {
  K.add('tube', 0, S('body'), [0.42, 1.5, 0.4], [0, 0, -0.1], { rx: PI / 2, sculpt: (v) => { const t = v.y + 0.5, r = 0.35 + 0.65 * sin(PI * min(1, t * 1.15)); v.x *= r; v.z *= r; } });
  K.add('ball', 0, S('body', 1.3), [0.3, 0.2, 0.9], [0, -0.1, 0.0]);
  chain(K, S('body'), [[0, 0.04, 0.55], [0, 0.14, 0.82], [0, 0.2, 0.98]], 0.1, 0.08); K.add('ball', 0, S('body'), [0.26, 0.26, 0.36], [0, 0.22, 1.08]);
  K.add('cone', 0, 0xf0c050, [0.13, 0.7, 0.11], [0, 0.17, 1.5], { rx: PI / 2 }); K.add('cone', 0, S('stripe'), [0.08, 0.7, 0.3], [0, 0.42, 0.78], { rx: -PI / 2 - 0.5 }); eyes(K, 0.1, 0.28, 1.17, 0.8);
  chain(K, S('body'), [[0, 0, -0.8], [0, 0.04, -1.1], [0, 0.08, -1.35]], 0.06, 0.03); K.add('cube', 0, S('stripe'), [0.18, 0.02, 0.18], [0, 0.08, -1.42], { ry: PI / 4 });
  for (const s of [-1, 1]) chain(K, S('body', 0.85), [[s * 0.12, -0.12, -0.35], [s * 0.15, -0.18, -0.6], [s * 0.15, -0.16, -0.78]], 0.04, 0.025);
  rider(K, 0, 0.18, 0.05, 0xd8903a, 0x3a2216); seg(K, 'limb', rope, 0.012, [0.12, 0.38, 0.2], [0.05, 0.24, 0.95]);
  K.add('tube', 0, 0xc89048, [0.4, 0.3, 0.4], [0, -0.38, -0.02]); for (const y of [-0.48, -0.3]) K.add('tube', 0, 0x8a5a2a, [0.41, 0.03, 0.41], [0, y, -0.02]);
  for (const [x, z, c] of [[-0.08, 0.05, 0x8ac83a], [0.09, -0.06, 0xf0b030], [0, -0.1, 0xe84a2a]]) K.add('ball', 0, c, [0.13, 0.13, 0.13], [x, -0.2, z]);
  for (const s of [-1, 1]) seg(K, 'limb', rope, 0.012, [s * 0.18, -0.25, -0.02], [s * 0.15, 0.0, -0.05]); }
function fliWingK(K, s) { K.add(wingShapeGeo(s), 0, S('wing'), [1, 1, 1], [0, 0, 0]); chain(K, S('body'), [[0, 0.03, 0.3], [s * 0.8, 0.05, 0.28], [s * 1.7, 0.03, 0.08]], 0.055, 0.025);
  for (const [a, b] of [[[s * 0.8, 0.03, 0.28], [s * 0.6, 0.03, -0.3]], [[s * 0.8, 0.03, 0.28], [s * 1.15, 0.03, -0.1]]]) seg(K, 'limb', S('body', 0.8), 0.012, a, b); K.add('cone', 0, bone, [0.04, 0.12, 0.04], [s * 0.8, 0.08, 0.36], { rx: 0.6 }); }
export function stonePlane(rng = Math.random) { const g = new THREE.Group(), mat = vMat({ body: [0xc8683a, 0x6a9a8a, 0x9a6a9a][(rng() * 3) | 0], wing: 0xe89a5a, stripe: 0xd83a2a });
  vmesh(g, vbuild('flier', fliBodyK), mat); const wings = [-1, 1].map((s) => { const pv = new THREE.Group(); pv.position.set(s * 0.14, 0.04, 0.08); pv.add(new THREE.Mesh(vbuild('fliWing' + s, (K) => fliWingK(K, s)), mat)); g.add(pv); return pv; });
  g.userData.wings = wings; g.userData.props = []; g.userData.kind = 'plane'; g.scale.setScalar(0.9); return g; }

/* ---------- the storm chaser: a fast two-legged runner with a rider; a wind pole with a hide sock and bone-cup spinner (userData.mast), a flash ---------- */
function runnerK(K) {
  K.add('ball', 0, S('body'), [0.55, 0.58, 1.0], [0, 1.05, 0]); K.add('ball', 0, S('body', 1.3), [0.42, 0.3, 0.75], [0, 0.9, 0.05]);
  for (const z of [-0.3, 0, 0.3]) K.add('box', 0, S('stripe'), [0.5, 0.06, 0.1], [0, 1.3, z], { sculpt: (v) => { v.y -= (v.x * 2) ** 2 * 3; } });
  chain(K, S('body'), [[0, 1.2, 0.38], [0, 1.45, 0.55], [0, 1.62, 0.66]], 0.14, 0.1); K.add('ball', 0, S('body'), [0.26, 0.26, 0.44], [0, 1.68, 0.8]); K.add('ball', 0, S('body', 1.25), [0.18, 0.1, 0.3], [0, 1.6, 0.88]);
  eyes(K, 0.1, 1.75, 0.9, 0.85); for (const [c, a] of [[0xd83a2a, 0.3], [0x2aa0a0, 0.6], [0xf0b030, 0.9]]) K.add('cone', 0, c, [0.08, 0.36, 0.05], [0, 1.82, 0.72 - a * 0.15], { rx: -a - 0.4 });
  chain(K, S('body'), [[0, 1.05, -0.45], [0, 1.1, -0.85], [0, 1.15, -1.25]], 0.17, 0.05); for (const [c, a] of [[0xd83a2a, -0.3], [0xf0b030, 0], [0x2aa0a0, 0.3]]) K.add('cone', 0, c, [0.07, 0.3, 0.05], [sin(a) * 0.08, 1.16, -1.38], { rx: -PI / 2, ry: a });
  for (const s of [-1, 1]) chain(K, S('body', 0.9), [[s * 0.18, 1.0, 0.38], [s * 0.2, 0.88, 0.5], [s * 0.18, 0.92, 0.6]], 0.04, 0.025);
  K.add('box', 0, S('wing'), [0.46, 0.1, 0.5], [0, 1.35, -0.08]); rider(K, 0, 1.4, -0.08, 0xc87838, 0x2a1810);
  seg(K, 'limb', rope, 0.012, [0.1, 1.62, 0.05], [0.06, 1.66, 0.72]); }
function windPoleK(K) { seg(K, 'limb', dkWood, 0.03, [0, 0, 0], [0, 1.0, 0]); seg(K, 'limb', bone, 0.02, [0, 0.98, 0], [0.42, 0.98, 0]);
  K.add('cone', 0, S('stripe'), [0.16, 0.5, 0.16], [0.68, 0.98, 0], { rz: PI / 2, sculpt: (v) => { if (v.y < -0.3) { v.x *= 1.0; } } }); K.add('cone', 0, 0xf4e8ca, [0.17, 0.12, 0.17], [0.5, 0.98, 0], { rz: PI / 2 });
  K.add('ball', 0, bone, [0.06, 0.06, 0.06], [0, 1.08, 0]); for (const a of [0, 2.1, 4.2]) { seg(K, 'limb', bone, 0.012, [0, 1.12, 0], [cos(a) * 0.2, 1.12, sin(a) * 0.2]); K.add('dome', 0, 0xf0d0b0, [0.1, 0.08, 0.1], [cos(a) * 0.22, 1.12, sin(a) * 0.22], { rz: PI / 2, ry: -a }); } }
export function stoneChaser(rng = Math.random) { const g = new THREE.Group(), mat = vMat({ body: [0xe0a030, 0x6ab06a, 0x4aa0a0][(rng() * 3) | 0], wing: 0xd8903a, stripe: 0x6a3a22 });
  vmesh(g, vbuild('runner', runnerK), mat); addLegs(g, mat, 'runner', 0.95, 0.09, S('body', 0.9), [[-0.2, 0, 0], [0.2, 0, PI]], true);
  const mast = new THREE.Group(); mast.position.set(-0.15, 1.55, -0.38); g.add(mast); mast.add(new THREE.Mesh(vbuild('windPole', windPoleK), mat)); g.userData.mast = mast;
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); flash.position.set(0, 2.0, 0.2); g.add(flash); g.userData.flash = flash;
  g.userData.kind = 'chaser'; return g; }

/* ======================================== STREET PIECES ======================================== */
/* a lamp: a torch on a log pole (2.3 high) or a fire bowl on a stone post; userData.bulb is the flame (flicker it like the lamps' bulbs) */
export function stoneLamp(rng = Math.random, kind = null, P = STONE_PAL.city) { const r = rng, k = kind || (r() < 0.6 ? 'torch' : 'bowl'), g = new THREE.Group(); g.userData.kind = 'lamp'; g.userData.variant = k;
  const base = []; for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), s = 0.2 + r() * 0.1; base.push(placed(G.pebbles[i % 3], s, s * 0.7, s, cos(a) * 0.17, s * 0.25, sin(a) * 0.17, 0, a)); } meshOf(g, merge(base), lm(P.kerb2));
  let fy; if (k === 'torch') { meshOf(g, merge([placed(G.log, 0.12, 2.0, 0.12, 0, 1.0, 0), placed(G.cyl, 0.16, 0.08, 0.16, 0, 1.6, 0)]), lm(P.log)); put(g, G.cyl, lm(P.rope), 0.24, 0.32, 0.24, 0, 2.08, 0); fy = 2.24; }
  else { meshOf(g, placed(G.rbox, 0.42, 1.0, 0.42, 0, 0, 0), lm(P.kerb)); put(g, G.bowl, lm(P.chimney), 0.78, 0.5, 0.78, 0, 1.22, 0); put(g, G.ball, bm(P.ember), 0.5, 0.1, 0.5, 0, 1.2, 0); fy = 1.24; }
  const bulb = put(g, G.flame, bm(P.flame), 0.34, 0.55, 0.34, 0, fy + 0.27, 0); put(g, G.flame, bm(P.flameCore), 0.18, 0.34, 0.18, 0, fy + 0.18, 0);
  const pt = firePoolTexture(); if (pt) { const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false })); pool.rotation.x = -PI / 2; pool.position.y = 0.02; g.add(pool); g.userData.pool = pool; }
  g.userData.bulb = bulb; return g; }
/* a kerb of rounded stones along x, len long (centred), two tones */
export function stoneKerb(len = 3, rng = Math.random, P = STONE_PAL.city) { const r = rng, a = [], b = []; let x = -len / 2;
  while (x < len / 2 - 0.1) { const w = 0.26 + r() * 0.14; (r() < 0.6 ? a : b).push(placed(G.pebbles[(r() * 3) | 0], w, 0.16 + r() * 0.1, 0.26 + r() * 0.08, x + w / 2, 0.08, (r() - 0.5) * 0.05, 0, r() * 6)); x += w * 0.92; }
  const g = new THREE.Group(); meshOf(g, merge(a), lm(P.kerb)); if (b.length) meshOf(g, merge(b), lm(P.kerb2)); g.userData.kind = 'kerb'; return g; }
export function stoneFence(len = 3, P = STONE_PAL.city) { return boneFence(len, P); }
/* a frond: an arched, tapering blade from the origin along +z (len long), bent down at the tip */
function frondGeo(len, w, lift, droop) { const g = new THREE.BoxGeometry(w, 0.03, 1, 1, 1, 6).translate(0, 0, 0.5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getZ(i), x = p.getX(i); p.setXYZ(i, x * (1 - t * 0.85) * (abs(x) > 0.01 ? 1 : 1), p.getY(i) + sin(t * PI * 0.9) * lift - t * t * droop - abs(x) * 0.25, t * len); } g.computeVertexNormals(); return g; }
function crown(n, len, w, lift, droop, tilt, y, r, x = 0, z = 0) { const l = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + r() * 0.3; l.push(placed(frondGeo(len * (0.85 + r() * 0.3), w, lift, droop), 1, 1, 1, x, y, z, -tilt, a)); } return l; }
/* a tree: 'cycad' (a stubby scaly trunk, a stiff crown), 'fern' (a big ground fern, the bush), 'palm' (a tall bent ringed trunk, long drooping fronds) */
export function stoneTree(rng = Math.random, kind = null, P = STONE_PAL.city) { const r = rng, k = kind || ['cycad', 'fern', 'palm'][(r() * 3) | 0], g = new THREE.Group(); g.userData.kind = 'tree'; g.userData.variant = k;
  if (k === 'cycad') { const t = []; for (let i = 0; i < 4; i++) t.push(placed(G.cyl, 0.5 - i * 0.04, 0.3, 0.5 - i * 0.04, 0, 0.15 + i * 0.26, 0, 0, i * 0.4)); meshOf(g, merge(t), lm(P.trunk));
    meshOf(g, merge([0, 1, 2, 3].map((i) => placed(G.cyl, 0.53 - i * 0.04, 0.05, 0.53 - i * 0.04, 0, 0.3 + i * 0.26, 0))), lm(P.trunkRing));
    meshOf(g, merge(crown(8, 1.15, 0.3, 0.45, 0.6, 0.1, 1.08, r)), lm(P.frond)); meshOf(g, merge(crown(5, 0.6, 0.22, 0.5, 0.1, 0.5, 1.12, r)), lm(P.leaf[1])); }
  else if (k === 'fern') { meshOf(g, merge(crown(9, 1.25, 0.34, 0.75, 0.9, 0.35, 0.08, r)), lm(P.leaf[0])); meshOf(g, merge(crown(6, 0.8, 0.26, 0.7, 0.3, 0.7, 0.1, r)), lm(P.leaf[1])); }
  else { const segs = [], rings = [], bend = (r() - 0.5) * 0.6; let px = 0, pz = 0; const n = 8, hh = 2.6 + r() * 0.5;
    for (let i = 0; i < n; i++) { const t = i / n, x = sin(t * 1.4) * bend * 1.2, y = t * hh; segs.push(placed(G.cyl, 0.26 - t * 0.08, hh / n * 1.05, 0.26 - t * 0.08, x, y + hh / n / 2, 0)); rings.push(placed(G.cyl, 0.3 - t * 0.08, 0.04, 0.3 - t * 0.08, x, y + hh / n, 0)); px = x; pz = 0; }
    meshOf(g, merge(segs), lm(P.trunk)); meshOf(g, merge(rings), lm(P.trunkRing)); meshOf(g, merge(crown(7, 1.5, 0.34, 0.35, 1.2, -0.05, hh, r, px, pz)), lm(P.frond));
    meshOf(g, merge([0, 1, 2].map((i) => placed(G.ball, 0.16, 0.16, 0.16, px + cos(i * 2.1) * 0.14, hh - 0.08, pz + sin(i * 2.1) * 0.14))), lm(P.pot)); }
  return g; }
/* a heap of boulders with a mossy top */
export function rockPile(rng = Math.random, P = STONE_PAL.city) { const r = rng, l = [], g = new THREE.Group(); const n = 3 + ((r() * 3) | 0); let s0 = 1;
  for (let i = 0; i < n; i++) { const s = i ? 0.35 + r() * 0.35 : 0.9 + r() * 0.3, a = r() * 6; if (!i) s0 = s; l.push(placed(G.rocks[i % 3], s, s * 0.75, s * 0.95, i ? cos(a) * 0.55 : 0, s * 0.33, i ? sin(a) * 0.45 : 0, 0, a)); }
  meshOf(g, merge(l), lm(P.kerb2)); put(g, G.dome, lm(P.moss), s0 * 0.6, 0.14, s0 * 0.55, 0.02, s0 * 0.6, 0); g.userData.kind = 'rocks'; return g; }
/* a bonfire: a stone ring, a teepee of logs, flames (userData.tick(t) flickers them) */
export function bonfire(rng = Math.random, P = STONE_PAL.city) { const r = rng, g = new THREE.Group(), ring = [], logs = [], fl = [], core = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; ring.push(placed(G.pebbles[i % 3], 0.26, 0.2, 0.24, cos(a) * 0.55, 0.08, sin(a) * 0.55, 0, a)); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + r() * 0.3; logs.push(along(G.log, 0.1, [cos(a) * 0.4, 0.02, sin(a) * 0.4], [cos(a) * 0.05, 0.62, sin(a) * 0.05])); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1; fl.push(placed(G.flame, 0.36, 0.75 - i * 0.1, 0.36, cos(a) * 0.1, 0.42, sin(a) * 0.1, 0, a, 0)); core.push(placed(G.flame, 0.2, 0.45, 0.2, cos(a) * 0.08, 0.3, sin(a) * 0.08)); }
  meshOf(g, merge(ring), lm(P.kerb2)); meshOf(g, merge(logs), lm(P.logDark)); const f1 = meshOf(g, merge(fl), bm(P.flame)), f2 = meshOf(g, merge(core), bm(P.flameCore)); put(g, G.ball, bm(P.ember), 0.6, 0.08, 0.6, 0, 0.04, 0);
  const pt = firePoolTexture(); if (pt) { const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false })); pool.rotation.x = -PI / 2; pool.position.y = 0.02; g.add(pool); }
  g.userData.tick = (t) => { f1.scale.set(1 + sin(t * 13) * 0.06, 1 + sin(t * 9 + 1) * 0.12, 1 + cos(t * 11) * 0.06); f2.scale.y = 1 + sin(t * 15 + 2) * 0.15; }; g.userData.kind = 'fire'; return g; }

/* ======================================== PEOPLE ======================================== */
/* (1) data in the style of skins.js: an ARMY entry and a CHAR_SKINS entry for the old box people. part(geo, colour, sx, sy, sz, x, y, z)
   is the games' own helper; the geometries are these (the same shapes as skins.js's box, cone, cyl, sphere). */
export const PEOPLE_GEO = { box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(0.5, 1, 10), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10), sphere: new THREE.SphereGeometry(0.5, 12, 8) };
const PG = PEOPLE_GEO;
export const STONE_ARMY = { outfit: { skin: 0xe2b088, hair: 0x2a1a10, shirt: 0xb8783a, pants: 0x8a5a2a, tie: null },
  dress: ({ head, body, armR, part }) => { head.add(part(PG.sphere, bone, 0.86, 0.5, 0.86, 0, 0.58, -0.02)); for (const sx of [-1, 1]) { const h = part(PG.cone, bone, 0.14, 0.4, 0.14, sx * 0.42, 0.78, 0); h.rotation.z = -sx * 0.7; head.add(h); } /* a bone helmet with horns */
    const st = part(PG.box, 0x6a3a22, 0.14, 0.9, 0.06, 0, 1.3, 0.34); st.rotation.z = 0.6; body.add(st); for (const z of [-0.33, 0.34]) body.add(part(PG.sphere, 0x5a3018, 0.14, 0.12, 0.04, 0.15, 1.42, z)); /* a hide strap, spots */
    armR.add(part(PG.cyl, wood, 0.07, 1.7, 0.07, 0.05, -0.75, 0.2)); const tip = part(PG.cone, 0x8a8078, 0.14, 0.3, 0.1, 0.05, 0.25, 0.2); armR.add(tip); } }; /* a spear with a flint tip */
export const STONE_FOLK = { name: 'Cave folk', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf0c9a6, hair: 0x3a2216, shirt: 0xd8903a, pants: 0xf0c9a6, tie: null },
  dress: ({ head, body, part }) => { const b = part(PG.cyl, bone, 0.06, 0.6, 0.06, 0, 0.66, 0); b.rotation.z = PI / 2; head.add(b); for (const sx of [-1, 1]) head.add(part(PG.sphere, bone, 0.1, 0.1, 0.1, sx * 0.3, 0.66, 0)); /* a bone in the hair */
    for (let i = 0; i < 6; i++) { const c = part(PG.cone, 0xd8903a, 0.16, 0.2, 0.1, -0.3 + i * 0.12, 0.98, 0.25); c.rotation.x = PI; body.add(c); } /* the tunic's ragged hem */
    for (const [x, y, z] of [[-0.15, 1.3, 0.33], [0.18, 1.45, 0.33], [0.05, 1.15, -0.33]]) body.add(part(PG.sphere, 0x5a3018, 0.14, 0.12, 0.04, x, y, z)); } };
/* (2) the sculpted people (figure2.js): a look for its townsfolk table (T[look]), the same way cowpoke() is drawn. o: the outfit's
   colour slots (shirt = the hide, pants = bare legs in skin), P: the person's options. soldier adds the bone helmet and spear. */
export function caveFolkLook(K, o, P = {}, soldier = false) { const { add, sym } = K, R = mulberry((P.seed || 3) * 977 + 1), SPOT = 0x5a3018;
  human(K, { ...o, pants: o.skin, sleeve: o.skin, noPocket: true, noCollar: true, noBelt: true, shoes: 0x9a6a4a }, { ...P, hair: soldier ? 'short' : P.hair || (R() < 0.5 ? 'long' : 'spiky'), beard: !soldier && R() < 0.3 });
  add('box', 'body', o.shirt, [0.66, 0.34, 0.44], [0, 0.98, 0], { taper: [1.2, 1] }); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; add('spike', 'body', o.shirt, [0.13, 0.2, 0.1], [sin(a) * 0.36, 0.76, cos(a) * 0.24], { rx: PI }); }
  add('box', 'body', o.skin, [0.2, 0.26, 0.43], [-0.27, 1.6, 0]); add('ico', 'body', o.skin, [0.27, 0.21, 0.33], [-0.36, 1.61, 0]); /* the left shoulder bare */
  for (const [x, y, z] of [[0.15, 1.5, 0.21], [-0.05, 1.3, 0.21], [0.2, 1.2, 0.21], [-0.12, 1.42, -0.21], [0.12, 1.25, -0.21]]) add('ico', 'body', SPOT, [0.11, 0.09, 0.03], [x, y, z], { flat: true });
  add('box', 'body', 0x6a3a22, [0.62, 0.06, 0.45], [0, 1.12, 0], { flat: true }); /* a rope belt */
  if (soldier) { add('dome', 'head', bone, [0.8, 0.52, 0.76], [0, 2.3, -0.02]); sym('cone', 'head', bone, [0.1, 0.34, 0.1], [-0.38, 2.52, 0], { rz: 0.7 }); add('box', 'head', bone, [0.5, 0.05, 0.1], [0, 2.32, 0.34], { flat: true });
    add('limb', 'elR', wood, [0.05, 1.7, 0.05], [0.43, 1.05, 0.12]); add('spike', 'elR', 0x8a8078, [0.1, 0.24, 0.06], [0.43, 2.0, 0.12]); }
  else { add('limb', 'head', bone, [0.05, 0.5, 0.05], [0, 2.5, 0.0], { rz: PI / 2 }); sym('ball', 'head', bone, [0.08, 0.08, 0.08], [-0.26, 2.5, 0.0]);
    if (R() < 0.5) { add('limb', 'elR', wood, [0.09, 0.6, 0.09], [0.43, 0.82, 0.1], { taper: [0.7, 1.3] }); add('ico', 'elR', wood, [0.18, 0.2, 0.18], [0.43, 0.55, 0.1]); } } } /* a club in some hands */
/* a standing figure for the lab (a plain mesh: no skeleton), feet at 0, about 2.5 high: scale it 0.36 for town size */
export function caveFolkFigure(cols = [0xd8903a, 0xf0c9a6, 0xf0c9a6, 0x3a2216], P = {}, soldier = false) { const K = kit(); caveFolkLook(K, { shirt: { s: 1, f: 1 }, pants: { s: 2, f: 1 }, skin: { s: 3, f: 1 }, hair: { s: 4, f: 1 } }, P, soldier);
  const m = new THREE.Mesh(K.build(), figMat(cols)); m.userData.kind = soldier ? 'soldier' : 'folk'; return m; }

/* ======================================== THE LAB CONTRACT (tools/stress/eralab.html) ======================================== */
/* Every era's looks module exports LAB in this shape, so one lab page shows any era. Builders take a seeded rng. */
export const LAB = {
  era: 'stone', name: 'Stone Age', pal: STONE_PAL,
  houses: HOUSE_VARIANTS.map((v) => ({ name: 'house ' + v, make: (rng) => stoneHouse(rng, STONE_PAL.city, { variant: v }) })),
  shops: [...SHOP_TYPES.map((t) => ({ name: 'shop ' + t, make: (rng) => stoneShop(rng, false, { type: t, floors: t === 'potter' || t === 'fruit' ? 2 : 1 }) })),
    { name: 'tower stack', make: (rng) => stoneShop(rng, true, { variant: 'stack' }) }, { name: 'tower cliff', make: (rng) => stoneShop(rng, true, { variant: 'cliff' }) }],
  vehicles: [{ name: 'car', make: stoneCar }, { name: 'van', make: stoneVan }, { name: 'truck', make: stoneTruck }, { name: 'tank', make: stoneTank }, { name: 'shot', make: stoneShot },
    { name: 'plane', make: stonePlane, fly: 1.2 }, { name: 'chaser', make: stoneChaser }],
  street: [{ name: 'torch', make: (rng) => stoneLamp(rng, 'torch') }, { name: 'fire bowl', make: (rng) => stoneLamp(rng, 'bowl') }, { name: 'kerb', make: (rng) => stoneKerb(2.4, rng) }, { name: 'bone fence', make: () => stoneFence(2.4) },
    { name: 'cycad', make: (rng) => stoneTree(rng, 'cycad') }, { name: 'fern', make: (rng) => stoneTree(rng, 'fern') }, { name: 'palm', make: (rng) => stoneTree(rng, 'palm') }, { name: 'rocks', make: rockPile }, { name: 'bonfire', make: bonfire }],
  people: [{ name: 'folk', make: () => caveFolkFigure([0xd8903a, 0, 0xf0c9a6, 0x3a2216], { seed: 2, hair: 'long' }) }, { name: 'folk 2', make: () => caveFolkFigure([0xe8b060, 0, 0xd8a47a, 0x6a3a1a], { seed: 5, hair: 'bun' }) },
    { name: 'soldier', make: () => caveFolkFigure([0xb8783a, 0, 0xe2b088, 0x2a1a10], { seed: 8 }, true) }],
  /* the street view: which builder stands for each kind of cell / piece */
  scene: { house: (rng) => stoneHouse(rng), shop: (rng) => stoneShop(rng, false), tower: (rng) => stoneShop(rng, true), lamp: (rng) => stoneLamp(rng), kerb: (len, rng) => stoneKerb(len, rng), tree: (rng) => stoneTree(rng), rocks: rockPile, fire: bonfire,
    car: stoneCar, van: stoneVan, truck: stoneTruck, tank: stoneTank, plane: stonePlane, chaser: stoneChaser, person: (i) => caveFolkFigure([STONE_PAL.hides[i % 5], 0, [0xf0c9a6, 0xd8a47a, 0xb87a52][i % 3], [0x3a2216, 0x6a3a1a, 0x1a1410][i % 3]], { seed: i + 1 }, i % 4 === 3) },
  tick: (obj, t) => { obj.traverse((o) => { if (o.userData.tick) o.userData.tick(t); if (o.userData.legs) stepLegs(o, t); if (o.userData.wings) flap(o, t); }); },
};
export default LAB;
