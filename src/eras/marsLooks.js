/* Mars Colony era: the models and colours, DESIGN STAGE (Dec 20 2026). Nothing in the games imports this yet; the lab page
   (tools/stress/eralab.html?era=mars or marslab.html) shows it. Originals only: generic toy colony pieces, no real rover, lander
   or base is copied.
   Conventions kept from the game so the builders can drop into city.js / units later:
   - every builder returns a THREE.Group at the origin, +z is the front (the street face of a house, the nose of a vehicle), y up, ground at y 0
   - sizes: a house is 2.1 x 1.9 on a 3-unit cell (houseBox), a shop or tower 2.3 square (floors * 1.1 + 0.25 high), a car 0.95 x 1.9,
     a van 1.0 x 2.1, a truck 1.05 x 2.5, a tank about 1.0 x 1.7, the seeder about 3.4 across, the chaser 0.95 x 1.9 (scaled 1.15 like makeChaser)
   - houses and shops: userData.body is the main mesh, userData.fade its per-building materials (transparent, for the see-through),
     userData.h the height; the same is set on the body mesh itself, as city.js does
   - vehicles: userData.turret (tank, turns to aim), userData.laser (tank fires laser bolts), userData.props (seeder: spun with rotation.z,
     so each rotor sits in a pivot turned to make its local z point up), userData.mast and userData.flash (chaser)
   - materials are shared through small caches (mm, mf, gm); only the house/shop wall and roof materials are per building
   - shapes are low-poly, flat colours, a few glowing bits; plain Lambert (no flatShading) where mergeParts may want to merge it */
import * as THREE from 'three';
import { human } from '../figure2.js';

const { PI, sin, cos } = Math;
const pick = (r, a) => a[(r() * a.length) | 0];

/* ---------- MARS_PAL: the colours, as rows for each of the survey's palette slots ---------- */
export const MARS_PAL = {
  /* src/city.js (pal.city): houses, shops, street. Walls are dusty cream and tan, not the Future's cool white; domes are panelled, not glass;
     lights are warm amber, not cyan; the accent is safety orange; greenhouses glow green; grow lights are orange (no Future pink or cyan anywhere in the colony) */
  city: {
    houseWalls: [0xf4ece0, 0xeee0c8, 0xe2e4e6, 0xf6d6b4, 0xf0e8dc, 0xd8dee2], houseRoofs: [0xf6f2ea, 0xe4e0d8, 0xff8a3a, 0xd0d4d8, 0xf6f2ea],
    accent: [0xff7a2a, 0xffc23a, 0xd8442a, 0x3a8ad8, 0x3ab87a], buildings: [0xf0e8dc, 0xe2d6c2, 0xc8ccd0, 0xf2d0a8, 0xd8dde0, 0xb8c4cc],
    roof: 0xd8d0c4, door: 0xffb84a, litWin: 0xffc878, darkWin: 0x2a1e22, doorH: 0x4a4e56, trim: 0xff7a2a, frame: 0x6a6670, foot: 0x6a3424,
    hedge: 0x7a3422, metal: 0xb8b4ac, dark: 0x3a3236, solar: 0x23366a, glassTint: 0xcfeef8, plants: 0x4ac05a, grow: 0xff9a3a,
    land: 0x9a4a2c, street: '#8a4a30', streetEdge: '#6a3424', road: '#4a2620', roadEdge: '#3a1e1a', roadWear: '#5a3026', roadPatch: '#40221c', crack: '#6a3424',
    line: '#ffb84a', kerb: 0x7a3a26, pole: 0x8a8a92, bulb: 0xffb84a, glow: [0xffb84a, 0xff7a3a], glowK: 1.1,
    deck: 0x5a4a48, deckSide: 0x3a3236, parapet: 0xb8b4ac, girder: 0x6a6670, fieldHedge: 0x6a3022, fieldHedgeTop: 0x8a4a30, fieldWire: 0x8a8a92, barRed: 0xd8442a, barWhite: 0xf0e4d4,
    doorPaint: [0x4a4e56, 0x5a5e66, 0xd8442a, 0x3a5a8a] },
  /* src/town/ground.js PALS row (pal.ground): red dust plains for fields, packed dark-rust roads with amber lines, rover ruts, dark basalt for woods */
  ground: { fields: ['#8a4630', '#9a5236', '#7e3e2a', '#a45a3a', '#8e4a2c', '#74402c'], hedge: '#5a2a1e', grass: '#8a4a30', grassSp: '#9a5a3a', lawn: '#7a4230', lawnSp: '#8a5038', dry: '#a05a38', drySp: '#b0683e',
    pave: '#a8705a', paveLn: '#94604c', road: ['#4a2620', '#4a2620', '#46241e', '#3e201a'], gutter: '#38201a', shoulder: '#6a3a2a', bridge: '#2a1a18', wear: '#5a3026', patch: '#40221c',
    line: '#ffb84a', white: '#f0e4d4', woods: '#3a2622', woodsSp: '#4a302a', gravel: '#6a4a40', gravelSp: '#7a5a4c', conc: '#8a6a5a', stain: '#5a3a30', dirt: '#7a3e28', dirtSp: '#8a4a30',
    bed: '#2a4a58', sand: '#c08a5a', wetSand: '#8a5a40', ballast: '#4a3430', ballastSp: '#5a403a', sleeper: '#2a1e1c', rail: '#c8c0b8', asph: '#3a221e', runway: '#2e1c18',
    pitchA: '#9a5034', pitchB: '#a45a3a', /* (the sports pitch is red dust, its lines the amber road line) */ fair: '#9a5a3a', green: '#4a8a52', bunker: '#c89a6a', grave: '#8a7a74', quay: '#6a5a56', cobble: '#7a5a4c', cobbleLn: '#5a4038',
    flower: ['#ffb84a', '#ff6a3a', '#f0e4d4', '#7ae0a0'], rut: 'rgba(60,24,16,0.5)', crack: '#6a3424', manhole: '#2a1a18', manLn: '#ffb84a', puddle: null, glint: null, grate: '#2a1a18', tyre: '#4a2a20', fence: '#8a8a92', panel: '#23366a', lights: '#ffb84a' },
  /* src/town/features.js PAL row (pal.feature) */
  feature: { wall: [0xe8dccc, 0xcab8a2, 0xf2c8a2, 0xd8d6ce, 0x9a6650], pale: 0xf0e8dc, stone: 0xb07a5a, roof: 0xd8d0c4, roof2: 0xc8643a, deck: 0x6a4a40, trim: 0xff7a2a, cornice: 0xb8b4ac,
    dark: 0x2a1e22, lit: 0xffc878, win: 0x2a1e22, metal: 0xb8b4ac, conc: 0x9a7a68, wood: 0x8a6a5a, white: 0xf4efe6, green: 0x4ac07a, accent: [0xff7a2a, 0xffc23a, 0x3a8ad8, 0x3ab87a, 0xd8442a] },
  /* src/town/water.js ERAS row + outskirts LK (pal.water). Mars water reads as ICE CANALS: pale blue-white ice over a deep teal bed with a faint
     cold glow. alwaysFrozen: the water module should run its frozen look (uFrozen, ice chips, holes instead of splashes) every round, not only at Christmas */
  water: { deep: 0x2a5a6a, shal: 0x7ab8c8, foam: 0xf0f8ff, glow: 0x9af0ff, emit: 0.35, ice: 0xbfe0ec, iceDeep: 0x7aaabf, alwaysFrozen: true },
  /* src/outskirts.js PAL row + the designed-town overrides (pal.outskirts). hill: 'mesa' (banded, flat topped); craters as the extra scenery; leaf: crystal and greenhouse colours */
  outskirts: { ground: 0x8a4a2e, fields: [0x8a4630, 0x9a5236, 0x7e3e2a, 0xa45a3a, 0x8e4a2c], wood: 0x3a2622, road: 0x4a2620, dash: 0xffb84a, verge: 0x6a3a2a, water: 0x8ac8d8, shore: 0x5a3a30,
    leaf: [0xffb84a, 0xff8a3a, 0x5ad8a0], trunk: 0x5a5a60, hill: [0x6a3022, 0x9a5a3a], barn: [0xe8dccc, 0xcab8a2, 0xd86a3a], roof: 0xd8d0c4, house: 0xe8dccc, yard: 0x6a3a2a, lamp: 0xffb84a,
    designed: { wood: '#3a2622', hedge: '#5a2a1e', sand: '#c08a5a', wetSand: '#8a5a40' }, rails: 0x5a4a48, railLine: 0xffb84a, hillShape: 'mesa', ponds: 3, woodsN: 6, loneTreeP: 0.3 },
  editor: { grass: '#8a4a30', edge: '#5a2a1e', road: '#4a2620', line: '#ffb84a' },
};

/* ---------- MARS_SKY: the new sky slot (no era changes the sky today). Each game keeps its own fog distances; these replace the colours.
   The towns are lit today by a cool teal hemisphere (0xb8e0d8 over 0x2a4448), which turns reds brown and muddy; Mars needs a warm sky light
   and a warm ground bounce so rust reads as rust. Two moods; 'dusk' is the proposal (it keeps the game's dark-edged night look that every
   other era has; 'day' is a butterscotch noon for a later choice). */
export const MARS_SKY = {
  pick: 'dusk',
  dusk: { background: 0x4a2228, fog: 0x4a2228, hemi: [0xfff0e0, 0x7a3426, 1.9], sun: [0xffe2c0, 1.1], sunPos: [-6, 10, 8] },
  day: { background: 0xb8784e, fog: 0xb8784e, hemi: [0xfff0e0, 0x7a3a24, 1.6], sun: [0xfff4e4, 0.95], sunPos: [-6, 10, 8] },
};
/* applySky(scene, hemi, sun, mood): what each game main would do after it makes its scene, hemi and sun (the kit's sky slot) */
export function applySky(scene, hemi, sun, mood = MARS_SKY.pick) { const s = MARS_SKY[mood] || MARS_SKY.dusk;
  if (scene) { scene.background = new THREE.Color(s.background); if (scene.fog) scene.fog.color.setHex(s.fog); }
  if (hemi) { hemi.color.setHex(s.hemi[0]); hemi.groundColor.setHex(s.hemi[1]); hemi.intensity = s.hemi[2]; }
  if (sun) { sun.color.setHex(s.sun[0]); sun.intensity = s.sun[1]; }
  return s; }

/* ---------- shared shapes (unit size, scaled per part) ---------- */
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  ball: new THREE.SphereGeometry(0.5, 10, 7),
  tyre: new THREE.SphereGeometry(0.5, 8, 6),
  dome: new THREE.SphereGeometry(0.5, 12, 5, 0, PI * 2, 0, PI / 2), /* a panelled hemisphere, flat side down */
  domeHi: new THREE.SphereGeometry(0.5, 12, 5, 0, PI * 2, 0, PI / 2),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
  ring: new THREE.TorusGeometry(0.5, 0.06, 4, 20).rotateX(PI / 2), /* lying flat */
  ringZ: new THREE.TorusGeometry(0.5, 0.09, 4, 10), /* facing +z: a porthole or hatch rim */
  arch: new THREE.TorusGeometry(0.5, 0.06, 4, 8, PI), /* the upper half of a ring, facing +z */
  disc: new THREE.CylinderGeometry(0.5, 0.5, 1, 10).rotateX(PI / 2), /* a round plate facing +z */
  wheel: new THREE.CylinderGeometry(0.5, 0.5, 1, 8).rotateZ(PI / 2), /* axle along x */
  tubeX: new THREE.CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(PI / 2),
  tubeZ: new THREE.CylinderGeometry(0.5, 0.5, 1, 12).rotateX(PI / 2),
  vaultZ: new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1, false, PI / 2, PI).rotateX(PI / 2), /* a half tube along z, flat side down: a quonset */
  capX: new THREE.CapsuleGeometry(0.5, 1, 3, 10).rotateZ(PI / 2), /* 2 long along x */
  capZ: new THREE.CapsuleGeometry(0.5, 1, 3, 10).rotateX(PI / 2), /* 2 long along z */
  rock: new THREE.DodecahedronGeometry(0.5, 0),
  gem: new THREE.OctahedronGeometry(0.5, 0),
  hopper: new THREE.CylinderGeometry(0.5, 0.36, 1, 4, 1).rotateY(PI / 4), /* a square bin, wider at the top */
  bolt: new THREE.CylinderGeometry(0.08, 0.08, 1.4, 6).rotateX(PI / 2),
};
export const MARS_GEO = G;

/* ---------- shared materials ---------- */
const MC = new Map();
const cached = (k, make) => { if (!MC.has(k)) MC.set(k, make()); return MC.get(k); };
/* mm: plain Lambert (mergeable); mf: flat shaded (faceted panels, rocks); gm: unlit glow; glassM: see-through */
export const mm = (c) => cached('L' + c, () => new THREE.MeshLambertMaterial({ color: c }));
export const mf = (c) => cached('F' + c, () => new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
export const gm = (c) => cached('B' + c, () => new THREE.MeshBasicMaterial({ color: c }));
const glowL = (c, e, k = 1) => cached('E' + c + '_' + e + '_' + k, () => new THREE.MeshLambertMaterial({ color: c, emissive: e, emissiveIntensity: k }));
const glassM = (c = MARS_PAL.city.glassTint, op = 0.38) => cached('G' + c + '_' + op, () => new THREE.MeshLambertMaterial({ color: c, emissive: 0x18343a, transparent: true, opacity: op, depthWrite: false }));
const addGlow = (c, op = 0.9) => cached('A' + c + '_' + op, () => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
const solarM = () => cached('solar', () => new THREE.MeshLambertMaterial({ color: MARS_PAL.city.solar, emissive: 0x0a1430 }));
const plantM = () => glowL(MARS_PAL.city.plants, 0x1a6a2a, 1);

/* P: one part. mat: a material or a colour number (plain Lambert) */
const P = (par, geo, mat, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, typeof mat === 'number' ? mm(mat) : mat);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); par.add(m); return m; };
const C = MARS_PAL.city;

/* ---------- small kit pieces shared by the buildings ---------- */
/* a round porthole on a wall at (x, y, z) facing angle ry (0 = +z): a lit or dark pane in a grey rim */
function porthole(g, x, y, z, ry, lit, s = 0.3) { P(g, G.disc, lit ? gm(C.litWin) : mm(C.darkWin), s, s, 0.05, x, y, z, 0, ry); P(g, G.ringZ, mm(C.frame), s, s, s * 0.7, x, y, z, 0, ry); }
/* an airlock: a little arched porch with a hatch, a hazard stripe and a lamp; its back at (x, y0, z), facing ry. 5 meshes */
function airlock(g, x, z, ry = 0, y0 = 0, wallMat = mm(C.metal)) { const a = new THREE.Group(); a.position.set(x, y0, z); a.rotation.y = ry; g.add(a);
  P(a, G.box, wallMat, 0.66, 0.6, 0.36, 0, 0.3, 0.14); P(a, G.tubeZ, wallMat, 0.66, 0.66, 0.36, 0, 0.6, 0.14); /* an arch: a box with a round top */
  P(a, G.box, mm(C.doorH), 0.42, 0.72, 0.05, 0, 0.38, 0.33); P(a, G.arch, mm(0xffc23a), 0.66, 0.66, 0.8, 0, 0.6, 0.33); P(a, G.ball, gm(C.door), 0.09, 0.09, 0.09, 0, 1.0, 0.3);
  return a; }
/* a mast with a dish and a red tip light */
function antenna(g, x, y, z, h = 0.8) { P(g, G.cyl6, mm(C.frame), 0.04, h, 0.04, x, y + h / 2, z); P(g, G.dome, mm(0xe8e4dc), 0.34, 0.14, 0.34, x + 0.08, y + h * 0.7, z, 0, 0, -1.0); P(g, G.ball, gm(0xff3a2a), 0.07, 0.07, 0.07, x, y + h, z); }
/* a solar panel on a post, tilted toward +z by tilt */
function solarPanel(g, x, y, z, w = 0.8, d = 0.5, tilt = 0.35, ry = 0, post = 0.3) { if (post > 0) P(g, G.cyl6, mm(C.frame), 0.05, post, 0.05, x, y + post / 2, z);
  return P(g, G.box, solarM(), w, 0.04, d, x, y + post + 0.02, z, tilt, ry); }
/* a small greenhouse dome: a rim, green plants glowing inside, an orange grow light ring, the glass. 4 meshes */
function greenhouse(g, x, z, r = 0.42, y = 0) { P(g, G.cyl8, mm(C.metal), r * 2.1, 0.12, r * 2.1, x, y + 0.06, z); P(g, G.ball, plantM(), r * 1.4, r * 0.9, r * 1.4, x, y + 0.14, z);
  P(g, G.ring, gm(C.grow), r * 1.5, 1, r * 1.5, x, y + r * 0.75, z); P(g, G.domeHi, glassM(), r * 2, r * 2, r * 2, x, y + 0.1, z); }

/* ======================================== HOUSES ======================================== */
/* marsHouse(rng, pal, variant): a colonist's home, in the 2.1 x 1.9 a house takes (an airlock porch may stand 0.2 proud of the front, like a porch).
   Six kinds: 0 dome hab on a drum, 1 capsule on legs, 2 regolith-banked quonset, 3 twin pods joined by a tube, 4 two-storey drum, 5 inflatable pillow.
   Some get a little greenhouse dome. 12 to 24 meshes. */
export const MARS_HOUSE_KINDS = ['domeHab', 'capsuleLegs', 'bankedVault', 'twinPods', 'tallDrum', 'pillow'];
export function marsHouse(rng = Math.random, pal = C, variant = -1) {
  const v = variant >= 0 ? variant % 6 : (rng() * 6) | 0, g = new THREE.Group(), acc = mm(pick(rng, pal.accent));
  const wall = new THREE.MeshLambertMaterial({ color: pick(rng, pal.houseWalls), transparent: true }), roof = new THREE.MeshLambertMaterial({ color: pick(rng, pal.houseRoofs), flatShading: true, transparent: true });
  const lit = () => rng() < 0.6, gh = rng() < 0.4; let body, h;
  if (v === 0) { /* the dome hab: a short drum, an orange seam band, a panelled dome, a hatch on top, an airlock at the front */
    body = P(g, G.cyl, wall, 1.8, 0.62, 1.8, 0, 0.31, 0); P(g, G.cyl8, mm(pal.foot), 1.92, 0.1, 1.92, 0, 0.05, 0);
    P(g, G.ring, acc, 1.84, 1.2, 1.84, 0, 0.62, 0); P(g, G.dome, roof, 1.8, 1.4, 1.8, 0, 0.62, 0); P(g, G.cyl8, mm(C.frame), 0.42, 0.08, 0.42, 0, 1.33, 0);
    airlock(g, 0, 0.74); for (const a of [-1.05, 1.05, 2.3]) porthole(g, 0.91 * sin(a), 0.34, 0.91 * cos(a), a, lit(), 0.28);
    if (gh) greenhouse(g, -0.72, -0.62, 0.36); else antenna(g, 0.45, 0.95, -0.35, 0.7);
    if (rng() < 0.6) solarPanel(g, 0.82, 0, -0.7, 0.6, 0.4, 0.4, 0.5, 0.35); h = 1.4; }
  else if (v === 1) { /* the capsule on legs: a tube with round ends on four splayed legs, a hatch, a short ladder, portholes, a solar wing */
    body = P(g, G.capX, wall, 0.94, 0.92, 0.92, 0, 1.0, 0); for (const x of [-0.5, 0.5]) P(g, G.tubeX, acc, 0.1, 0.95, 0.95, x, 1.0, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { P(g, G.cyl6, mm(C.frame), 0.07, 0.72, 0.07, sx * 0.62, 0.34, sz * 0.34, sz * 0.3, 0, -sx * 0.3); P(g, G.cyl8, mm(C.dark), 0.2, 0.05, 0.2, sx * 0.72, 0.03, sz * 0.44); }
    P(g, G.box, mm(C.doorH), 0.36, 0.46, 0.06, -0.38, 1.0, 0.44); P(g, G.box, mm(0xffc23a), 0.46, 0.06, 0.07, -0.38, 1.27, 0.43); P(g, G.ball, gm(C.door), 0.08, 0.08, 0.08, -0.38, 1.36, 0.42);
    for (const sx of [-0.52, -0.24]) P(g, G.box, mm(C.frame), 0.04, 0.78, 0.04, sx, 0.36, 0.66, -0.35); P(g, G.box, mm(C.frame), 0.3, 0.03, 0.03, -0.38, 0.4, 0.66);
    for (const x of [0.12, 0.48]) porthole(g, x, 1.06, 0.45, 0, lit(), 0.24);
    if (gh) greenhouse(g, 0.7, -0.55, 0.3); else solarPanel(g, 1.05, 0.55, -0.1, 0.5, 0.7, 0.3, PI / 2, 0.5); h = 1.46; }
  else if (v === 2) { /* the regolith-banked quonset: a half tube under a heap of red soil, its front wall showing, a skylight down the ridge */
    body = P(g, G.vaultZ, wall, 1.7, 1.7, 1.7, 0, 0, 0.0); P(g, G.dome, mf(pal.hedge), 2.1, 1.5, 1.5, 0, 0, -0.28);
    for (const sx of [-1, 1]) P(g, G.rock, mf(0x8a3e28), 0.34, 0.24, 0.3, sx * 0.86, 0.1, 0.62, 0, sx);
    P(g, G.arch, acc, 1.7, 1.7, 1.4, 0, 0, 0.86); airlock(g, 0, 0.74); for (const sx of [-1, 1]) porthole(g, sx * 0.55, 0.36, 0.86, 0, lit(), 0.24);
    P(g, G.box, gm(C.litWin), 0.1, 0.04, 1.1, 0, 0.86, 0.0); if (gh) greenhouse(g, 0.66, -0.55, 0.34, 0.25); else solarPanel(g, -0.5, 0.62, -0.45, 0.7, 0.45, 0.45, 0, 0.0);
    antenna(g, 0.55, 0.55, -0.2, 0.6); h = 1.0; }
  else if (v === 3) { /* twin pods: a home pod and a garden pod, joined by a short tube */
    body = P(g, G.cyl, wall, 1.2, 0.55, 1.2, -0.42, 0.275, 0.05); P(g, G.dome, roof, 1.2, 1.1, 1.2, -0.42, 0.55, 0.05); P(g, G.ring, acc, 1.24, 1.2, 1.24, -0.42, 0.55, 0.05);
    P(g, G.tubeX, mm(C.metal), 0.5, 0.36, 0.36, 0.25, 0.3, -0.05); P(g, G.ring, acc, 0.4, 1, 0.4, 0.25, 0.3, -0.05, 0, 0, PI / 2);
    greenhouse(g, 0.6, -0.15, 0.42); airlock(g, -0.42, 0.52, 0, 0, wall); for (const a of [-1.3, 1.6]) porthole(g, -0.42 + 0.61 * sin(a), 0.3, 0.05 + 0.61 * cos(a), a, lit(), 0.22);
    antenna(g, -0.6, 0.95, -0.1, 0.55); if (rng() < 0.5) solarPanel(g, 0.65, 0, 0.7, 0.5, 0.3, 0.45, 0, 0.25); h = 1.2; }
  else if (v === 4) { /* the two-storey drum: a wide lower drum, a narrower upper one, a ring of portholes on each, a solar array and a beacon on the roof */
    body = P(g, G.cyl, wall, 1.8, 0.95, 1.8, 0, 0.475, 0); P(g, G.cyl, wall, 1.5, 0.8, 1.5, 0, 1.35, 0); P(g, G.cyl8, mm(pal.foot), 1.9, 0.1, 1.9, 0, 0.05, 0);
    P(g, G.ring, acc, 1.84, 1.3, 1.84, 0, 0.95, 0); P(g, G.cyl, roof, 1.6, 0.1, 1.6, 0, 1.78, 0); P(g, G.ring, mm(C.frame), 1.6, 1, 1.6, 0, 1.83, 0);
    airlock(g, 0, 0.74); for (const a of [-1.1, 1.1]) porthole(g, 0.91 * sin(a), 0.5, 0.91 * cos(a), a, lit(), 0.26); for (const a of [-0.55, 0.55]) porthole(g, 0.76 * sin(a), 1.38, 0.76 * cos(a), a, lit(), 0.24);
    for (const sx of [-1, 1]) solarPanel(g, sx * 0.3, 1.83, -0.15, 0.5, 0.6, 0.35, 0, 0.12); P(g, G.cyl6, mm(C.frame), 0.04, 0.5, 0.04, 0.45, 2.08, 0.35); P(g, G.ball, gm(0xff3a2a), 0.09, 0.09, 0.09, 0.45, 2.34, 0.35);
    if (gh) greenhouse(g, -0.82, 0.62, 0.26); h = 2.0; }
  else { /* the inflatable pillow: a squashed ball with seam bands, an airlock, a dish */
    body = P(g, G.ball, wall, 2.0, 1.5, 1.8, 0, 0.3, -0.02); P(g, G.ring, acc, 1.98, 1.4, 1.78, 0, 0.3, -0.02); P(g, G.ring, mm(C.frame), 1.4, 1, 1.25, 0, 0.82, -0.02);
    P(g, G.cyl8, mm(pal.foot), 1.9, 0.06, 1.7, 0, 0.03, -0.02); airlock(g, 0, 0.6); for (const sx of [-1, 1]) porthole(g, sx * 0.62, 0.5, 0.66, sx * 0.6, lit(), 0.26);
    porthole(g, 0, 0.92, 0.42, 0, lit(), 0.22); P(g, G.disc, mm(0xe8e4dc), 0.5, 0.5, 0.06, 0.4, 1.12, -0.3, -0.9); P(g, G.cyl6, mm(C.frame), 0.04, 0.3, 0.04, 0.4, 0.98, -0.3);
    if (gh) greenhouse(g, -0.72, -0.62, 0.32); h = 1.05; }
  body.userData.fade = [wall, roof]; body.userData.h = h; g.userData = { kind: 'marsHouse', variant: v, name: MARS_HOUSE_KINDS[v], body, fade: [wall, roof], h, size: [2.1, 1.9] };
  return g;
}

/* ======================================== SHOPS AND TOWERS ======================================== */
/* a canvas of round windows for the tall stacks (the facade slot): rows of portholes, some lit amber. [map, emissiveMap]; null in node */
let PT = null;
function portholeTex() { if (PT !== null) return PT; if (typeof document === 'undefined') return (PT = false);
  const mk = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; return [c, c.getContext('2d')]; }, [mc, mg] = mk(), [ec, eg] = mk();
  let s = 77; const rr = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  mg.fillStyle = '#ffffff'; mg.fillRect(0, 0, 64, 128); eg.fillStyle = '#000000'; eg.fillRect(0, 0, 64, 128);
  mg.fillStyle = '#d6d0c8'; for (let f = 0; f < 4; f++) mg.fillRect(0, f * 32 + 30, 64, 2);
  for (let f = 0; f < 4; f++) for (let i = 0; i < 2; i++) { const x = 16 + i * 32, y = f * 32 + 15, on = rr() < 0.55;
    mg.fillStyle = '#5a565e'; mg.beginPath(); mg.arc(x, y, 10, 0, PI * 2); mg.fill(); mg.fillStyle = on ? '#ffe0a0' : '#2a1e22'; mg.beginPath(); mg.arc(x, y, 7.5, 0, PI * 2); mg.fill();
    if (on) { eg.fillStyle = '#ffb860'; eg.beginPath(); eg.arc(x, y, 7.5, 0, PI * 2); eg.fill(); } }
  const t = (c) => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; return x; };
  return (PT = [t(mc), t(ec)]); }
const towerSkin = (color, floors, around = 4) => { const T = portholeTex(); if (!T) return new THREE.MeshLambertMaterial({ color, transparent: true });
  const map = T[0].clone(), em = T[1].clone(); map.needsUpdate = em.needsUpdate = true; map.repeat.set(around, floors / 4); em.repeat.set(around, floors / 4);
  return new THREE.MeshLambertMaterial({ color, map, emissive: 0xffb860, emissiveMap: em, emissiveIntensity: 1.1, transparent: true }); };
/* a sign board on two short posts with a light strip under it, facing +z at z */
function signBoard(g, y, z, w, col) { P(g, G.box, mm(col), w, 0.3, 0.07, 0, y, z); P(g, G.box, gm(C.litWin), w * 0.8, 0.04, 0.09, 0, y - 0.18, z); }

/* marsShop(rng, tall, floors, variant): a shop (1 to 4 floors) or a tower (6 to 12), 2.3 square like biz().
   shops: 0 market dome, 1 stacked crossing modules, 2 greenhouse grocer, 3 hangar store. towers: 0 habitat stack with tube walkways, 1 greenhouse tower */
export const MARS_SHOP_KINDS = ['marketDome', 'stackedModules', 'greenhouseGrocer', 'hangarStore'], MARS_TOWER_KINDS = ['habStack', 'greenhouseTower'];
export function marsShop(rng = Math.random, tall = false, floors = 0, variant = -1) {
  floors = floors || (tall ? 6 + ((rng() * 6) | 0) : 1 + ((rng() * 3) | 0)); const fh = 1.1, H = floors * fh + 0.25, FP = 2.3, g = new THREE.Group();
  const nK = tall ? 2 : 4, v = variant >= 0 ? variant % nK : (rng() * nK) | 0, acc = pick(rng, C.accent), signC = pick(rng, [0xff7a2a, 0xffc23a, 0x3a8ad8, 0x3ab87a, 0xd8442a]);
  const wallC = pick(rng, C.buildings), wall = tall && v === 0 ? towerSkin(wallC, floors) : new THREE.MeshLambertMaterial({ color: wallC, transparent: true });
  const roof = new THREE.MeshLambertMaterial({ color: pick(rng, C.houseRoofs), flatShading: true, transparent: true }), fade = [wall, roof]; let body, h;
  if (!tall && v === 0) { /* the market dome: an eight-sided hall with a glowing window band, a big panelled dome, an orange canopy over the airlock, a sign */
    const bh = Math.max(1.0, Math.min(H * 0.55, 1.4)); body = P(g, G.cyl8, wall, 2.45, bh, 2.45, 0, bh / 2, 0, 0, PI / 8); P(g, G.cyl8, gm(C.litWin), 2.47, 0.3, 2.47, 0, 0.55, 0, 0, PI / 8);
    P(g, G.dome, roof, 2.15, 1.4, 2.15, 0, bh, 0); P(g, G.ring, mm(acc), 2.3, 1.4, 2.3, 0, bh, 0); P(g, G.cyl6, mm(C.frame), 0.05, 0.7, 0.05, 0, bh + 0.75 + 0.35, 0); P(g, G.ball, gm(0xff3a2a), 0.12, 0.12, 0.12, 0, bh + 1.48, 0);
    airlock(g, 0, 1.0); P(g, G.box, mm(acc), 1.4, 0.06, 0.55, 0, 1.12, 1.3, 0.25); signBoard(g, bh + 0.05, 1.18, 1.3, signC); h = bh + 0.75; }
  else if (!tall && v === 1) { /* stacked modules: one round-ended module per floor, each turned across the one below, portholes, a lift tube up the side */
    const n = Math.min(floors, 3); body = null;
    const wall2 = new THREE.MeshLambertMaterial({ color: pick(rng, [0xd8b48a, 0xb8c8d4, 0xe0a878]), transparent: true }); /* (a second, darker paint, so the crossing modules read as separate blocks) */ fade.push(wall2);
    for (let i = 0; i < n; i++) { const along = i % 2 === 0, y = 0.55 + i * fh, m = P(g, along ? G.capX : G.capZ, i % 2 ? wall2 : wall, along ? 1.12 : 1.05, 1.05, along ? 1.05 : 1.12, 0, y, 0); if (!body) body = m;
      P(g, along ? G.tubeX : G.tubeZ, mm(acc), along ? 0.14 : 1.1, 1.1, along ? 1.1 : 0.14, 0, y, 0);
      if (i) P(g, G.box, mm(C.frame), 1.3, 0.08, 1.3, 0, y - 0.55, 0);
      if (along) for (const x of [-0.62, 0.62]) P(g, G.disc, rng() < 0.6 ? gm(C.litWin) : mm(C.darkWin), 0.28, 0.28, 0.05, x, y + 0.05, 0.53); else P(g, G.disc, rng() < 0.6 ? gm(C.litWin) : mm(C.darkWin), 0.28, 0.28, 0.05, 0.53, y + 0.05, 0.6, 0, PI / 2); }
    P(g, G.cyl, glassM(), 0.36, n * fh, 0.36, -0.95, n * fh / 2, -0.8); if (n > 1) solarPanel(g, 0.55, n * fh, 0.0, 0.6, 0.4, 0.4, PI / 2, 0.05); P(g, G.box, gm(C.litWin), 0.2, 0.2, 0.2, -0.95, 0.4 + ((rng() * n) | 0) * fh, -0.8);
    airlock(g, 0.35, 0.42); signBoard(g, 1.05, 0.62, 0.9, signC); antenna(g, 0.3, n * fh, -0.1, 0.6); h = n * fh + 0.2; }
  else if (!tall && v === 2) { /* the greenhouse grocer: a low base, a long glass vault over rows of green plants under orange grow lights */
    body = P(g, G.box, wall, FP, 0.5, FP, 0, 0.25, 0); P(g, G.box, mm(acc), FP + 0.04, 0.08, FP + 0.04, 0, 0.5, 0);
    for (const x of [-0.6, 0, 0.6]) { P(g, G.box, plantM(), 0.38, 0.32, 1.9, x, 0.66, -0.05); P(g, G.box, gm(C.grow), 0.05, 0.04, 1.9, x, 1.25, -0.05); }
    P(g, G.vaultZ, glassM(0xd8f8e8, 0.36), 2.25, 2.6, 2.2, 0, 0.5, -0.03); P(g, G.arch, mm(C.metal), 2.25, 2.6, 1, 0, 0.5, 1.07); P(g, G.arch, mm(C.metal), 2.25, 2.6, 1, 0, 0.5, -1.13);
    P(g, G.box, mm(C.doorH), 0.5, 0.42, 0.06, 0, 0.21, 1.17); signBoard(g, 0.8, 1.2, 1.0, signC); h = 1.8; }
  else if (!tall) { /* the hangar store: a big quonset end-on to the street, a striped roll door, red soil banked down the sides, roof lights */
    const r = Math.min(2.3, 1.1 + floors * 0.45); body = P(g, G.vaultZ, wall, FP, r * 2 * 0.8, FP, 0, 0, 0);
    for (const sx of [-1, 1]) P(g, G.dome, mf(C.hedge), 0.7, 0.9, 2.2, sx * 1.05, 0, 0);
    P(g, G.box, mm(C.doorH), 1.3, Math.min(1.3, r * 0.75), 0.06, 0, Math.min(1.3, r * 0.75) / 2, 1.16); for (let i = 0; i < 3; i++) P(g, G.box, mm(0xffc23a), 1.32, 0.06, 0.07, 0, 0.25 + i * 0.35, 1.17);
    P(g, G.arch, mm(acc), FP, r * 1.6, 1.4, 0, 0, 1.16); signBoard(g, Math.min(1.3, r * 0.75) + 0.3, 1.2, 1.1, signC); for (const z of [-0.6, 0.2]) P(g, G.box, gm(C.litWin), 0.12, 0.05, 0.5, 0, r * 0.8 + 0.02, z); h = r * 0.8; }
  else if (v === 0) { /* the habitat stack: a tall drum ringed with portholes, a band every two floors, tube walkways out to small pods, a dome and a beacon on top */
    body = P(g, G.cyl, wall, 2.1, H, 2.1, 0, H / 2, 0); P(g, G.cyl8, mm(C.foot), 2.3, 0.3, 2.3, 0, 0.15, 0); for (let f = 2; f < floors; f += 2) P(g, G.ring, mm(acc), 2.14, 1.4, 2.14, 0, f * fh + 0.12, 0);
    P(g, G.dome, roof, 2.1, 1.2, 2.1, 0, H, 0); P(g, G.cyl6, mm(C.frame), 0.06, 1.4, 0.06, 0, H + 1.2, 0); P(g, G.ball, gm(0xff3a2a), 0.16, 0.16, 0.16, 0, H + 1.95, 0);
    const ys = [Math.round(floors * 0.35) * fh + 0.6, Math.round(floors * 0.7) * fh + 0.6]; ys.forEach((y, i) => { const s = i ? -1 : 1, ry = i ? 0 : PI / 2;
      P(g, i ? G.tubeZ : G.tubeX, glassM(0xe8e0d4, 0.7), i ? 0.3 : 0.8, 0.3, i ? 0.8 : 0.3, i ? 0 : s * 1.3, y, i ? s * 1.3 : 0); P(g, G.ball, mm(0xe8e0d4), 0.5, 0.5, 0.5, i ? 0 : s * 1.7, y, i ? s * 1.7 : 0); void ry; });
    airlock(g, 0, 0.92, 0, 0, mm(C.metal)); signBoard(g, 1.25, 1.08, 1.2, signC); h = H + 0.6; }
  else { /* the greenhouse tower: a slim core, a glass terrace of plants every two floors under orange grow light, a lift tube, a big glass dome on top */
    body = P(g, G.cyl, wall, 0.9, H, 0.9, 0, H / 2, 0); P(g, G.cyl8, mm(C.foot), 2.3, 0.3, 2.3, 0, 0.15, 0);
    for (let f = 1; f < floors; f += 3) { const y = f * fh; P(g, G.cyl, plantM(), 2.0, 0.34, 2.0, 0, y + 0.17, 0); P(g, G.cyl, glassM(0xd8f8e8, 0.3), 2.2, 0.85, 2.2, 0, y + 0.48, 0); P(g, G.ring, gm(C.grow), 1.6, 1, 1.6, 0, y + 0.86, 0); }
    P(g, G.cyl, glassM(), 0.3, H, 0.3, 0.75, H / 2, 0.75); P(g, G.ball, plantM(), 1.4, 0.8, 1.4, 0, H, 0); P(g, G.domeHi, glassM(0xd8f8e8, 0.4), 2.0, 1.8, 2.0, 0, H, 0);
    airlock(g, 0, 0.42, 0, 0, mm(C.metal)); signBoard(g, 1.3, 1.17, 1.2, signC); h = H + 0.9; }
  body.userData.fade = fade; body.userData.h = h;
  g.userData = { kind: tall ? 'marsTower' : 'marsShop', variant: v, name: (tall ? MARS_TOWER_KINDS : MARS_SHOP_KINDS)[v], floors, body, fade, h, size: [FP, FP] };
  return g;
}

/* ======================================== VEHICLES ======================================== */
/* The traffic car is a ROVER ON BIG BALLOON WHEELS, not a hover car: the Future already hovers, and fat wheels in red dust read as Mars at once. */
const ROVER_PAINT = [0xff7a2a, 0xffc23a, 0xe8e0d4, 0x3a8ad8, 0xd8442a, 0x3ab87a];
/* six fat tyres with hubs: pts [[x, z]], d diameter */
function balloons(g, pts, d, w = 0.26, hub = 0xc8c2b8) { for (const [x, z] of pts) { P(g, G.tyre, mf(0x3a3236), w, d, d, x, d / 2, z); P(g, G.wheel, mm(hub), w + 0.03, d * 0.42, d * 0.42, x, d / 2, z); } }
/* the car: a six-wheel rover with a bubble cab, a cargo box with a solar lid, a light bar and a whip aerial with a pennant. ~20 meshes */
export function marsCar(rng = Math.random, paint) { const g = new THREE.Group(), c = paint ?? pick(rng, ROVER_PAINT), body = mm(c), white = mm(0xece6dc);
  P(g, G.box, mm(C.dark), 0.62, 0.12, 1.7, 0, 0.34, 0); P(g, G.box, body, 0.86, 0.2, 1.5, 0, 0.5, -0.05);
  P(g, G.ball, c === 0xe8e0d4 ? mm(0xff7a2a) : white, 0.8, 0.66, 0.9, 0, 0.62, 0.22); P(g, G.ball, glassM(0x5a7a9a, 0.85), 0.64, 0.46, 0.46, 0, 0.74, 0.5);
  P(g, G.box, white, 0.7, 0.28, 0.52, 0, 0.72, -0.56); P(g, G.box, solarM(), 0.78, 0.03, 0.58, 0, 0.88, -0.56, 0.1);
  P(g, G.box, gm(0xffe0a0), 0.5, 0.06, 0.05, 0, 0.56, 0.82); P(g, G.cyl6, mm(C.dark), 0.02, 0.7, 0.02, 0.3, 1.1, -0.72); P(g, G.box, mm(0xff7a2a), 0.02, 0.12, 0.2, 0.3, 1.38, -0.8);
  balloons(g, [[-0.46, 0.6], [0.46, 0.6], [-0.46, 0], [0.46, 0], [-0.46, -0.6], [0.46, -0.6]], 0.42);
  g.userData.kind = 'marsCar'; return g; }
/* the van: a crew bus, a long round-ended cabin on six wheels, portholes down both sides, a back hatch, a roof dish. ~24 meshes */
export function marsVan(rng = Math.random, paint) { const g = new THREE.Group(), c = paint ?? pick(rng, [0xe8e0d4, 0xf0d0a8, 0xdad6cc]), body = mm(c), acc = mm(pick(rng, [0xff7a2a, 0x3a8ad8, 0xd8442a]));
  P(g, G.box, mm(C.dark), 0.66, 0.12, 1.9, 0, 0.36, -0.1); P(g, G.capZ, body, 0.92, 0.78, 1.0, 0, 0.82, -0.1); P(g, G.capZ, acc, 0.94, 0.14, 1.01, 0, 0.66, -0.1);
  P(g, G.ball, glassM(0x5a7a9a, 0.85), 0.7, 0.5, 0.36, 0, 0.92, 0.72); for (const s of [-1, 1]) for (const z of [0.2, -0.25, -0.7]) P(g, G.disc, gm(C.litWin), 0.18, 0.18, 0.04, s * 0.45, 0.9, z, 0, s * PI / 2);
  P(g, G.ringZ, mm(C.frame), 0.4, 0.4, 0.3, 0, 0.82, -1.1); P(g, G.disc, mm(C.doorH), 0.38, 0.38, 0.04, 0, 0.82, -1.1); P(g, G.disc, mm(0xe8e4dc), 0.4, 0.4, 0.05, 0.2, 1.33, -0.5, -1.0);
  P(g, G.box, gm(0xffe0a0), 0.5, 0.06, 0.05, 0, 0.55, 0.94); balloons(g, [[-0.5, 0.62], [0.5, 0.62], [-0.5, -0.1], [0.5, -0.1], [-0.5, -0.78], [0.5, -0.78]], 0.44);
  g.userData.kind = 'marsVan'; return g; }
/* the truck: a hauler, a cab pod in front, a long chassis, an ore hopper heaped with red rock or a frosty ice tank. ~24 meshes */
export function marsTruck(rng = Math.random, cargo) { const g = new THREE.Group(), cab = mm(pick(rng, [0xffc23a, 0xff7a2a, 0xe8e0d4])), ice = cargo ? cargo === 'ice' : rng() < 0.5;
  P(g, G.box, mm(C.dark), 0.7, 0.16, 2.4, 0, 0.4, -0.05); P(g, G.box, cab, 0.95, 0.52, 0.7, 0, 0.76, 0.82); P(g, G.dome, cab, 0.95, 0.5, 0.7, 0, 1.02, 0.82);
  P(g, G.ball, glassM(0x5a7a9a, 0.85), 0.72, 0.4, 0.3, 0, 0.92, 1.14); P(g, G.box, gm(0xffe0a0), 0.6, 0.06, 0.05, 0, 0.6, 1.18); P(g, G.ball, gm(0xffb84a), 0.1, 0.1, 0.1, 0, 1.3, 0.75);
  if (ice) { P(g, G.capZ, glowL(0xd8eef4, 0x3a6a78, 0.5), 0.86, 0.8, 0.72, 0, 0.92, -0.5); for (const z of [-0.85, -0.15]) P(g, G.tubeZ, mm(C.frame), 0.9, 0.84, 0.08, 0, 0.92, z); }
  else { P(g, G.hopper, mm(0x8a8a92), 1.1, 0.7, 1.4, 0, 0.84, -0.5); for (let i = 0; i < 5; i++) P(g, G.rock, mf(pick(rng, [0x9a4a2c, 0xb85a34, 0x7a3a26])), 0.36, 0.3, 0.36, (i % 2 - 0.5) * 0.36, 1.22 + (i === 4 ? 0.12 : 0), -0.9 + i * 0.2, i, i * 2); }
  balloons(g, [[-0.52, 0.78], [0.52, 0.78], [-0.52, -0.25], [0.52, -0.25], [-0.52, -0.9], [0.52, -0.9]], 0.48, 0.28);
  g.userData.kind = 'marsTruck'; return g; }
/* the tank: an armoured crawler on four tracked pods, dust-white with orange stripes, a domed turret with a laser emitter (cooling rings and a glowing crystal).
   userData.turret turns to aim; userData.laser says it fires marsLaser bolts (the Future's laserBolt slot). ~20 meshes */
export function marsTank() { const g = new THREE.Group(), armour = mm(0xd8c8ae), dark = mm(C.dark), orange = mm(0xff7a2a), glow = gm(0xff5a1a);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { P(g, G.capZ, dark, 0.3, 0.32, 0.34, sx * 0.47, 0.18, sz * 0.44); P(g, G.box, armour, 0.34, 0.06, 0.5, sx * 0.47, 0.37, sz * 0.44); }
  P(g, G.box, armour, 0.86, 0.3, 1.36, 0, 0.5, 0); P(g, G.box, armour, 0.86, 0.06, 0.4, 0, 0.55, 0.74, 0.55); for (const sx of [-1, 1]) P(g, G.box, orange, 0.04, 0.08, 1.2, sx * 0.44, 0.52, 0);
  for (const sx of [-1, 1]) P(g, G.box, gm(0xffe0a0), 0.1, 0.06, 0.04, sx * 0.3, 0.48, 0.86); P(g, G.box, dark, 0.5, 0.1, 0.34, 0, 0.68, -0.48);
  const tur = new THREE.Group(); tur.position.set(0, 0.66, -0.02); g.add(tur);
  P(tur, G.dome, mf(0xc8b89e), 0.66, 0.6, 0.7, 0, 0, 0); P(tur, G.ring, orange, 0.68, 1.2, 0.72, 0, 0.02, 0); P(tur, G.ball, glow, 0.12, 0.08, 0.06, 0, 0.18, 0.31);
  P(tur, G.tubeZ, dark, 0.13, 0.13, 0.78, 0, 0.12, 0.6); for (const z of [0.4, 0.62]) P(tur, G.ringZ, mm(0x8a8a92), 0.2, 0.2, 0.4, 0, 0.12, z); P(tur, G.gem, glow, 0.15, 0.15, 0.26, 0, 0.12, 1.02);
  g.userData.turret = tur; g.userData.laser = true; g.userData.kind = 'marsTank'; return g; }
/* the laser shot: an orange-red bolt with a hot white core, flying along +z (the Future's is pink) */
export function marsLaser() { const m = new THREE.Mesh(G.bolt, addGlow(0xff5a1a, 0.95)); const core = new THREE.Mesh(G.bolt, gm(0xfff0c0)); core.scale.set(0.4, 0.4, 1); m.add(core); return m; }
/* the seeder: a cargo drone-lander (the plane slot). A squat eight-sided body with a dome, four arms out to ducted rotors, landing legs, a thruster glow
   underneath and two seeding pods. About 3.1 across. userData.props: each rotor sits in a pivot turned so the game's rotation.z spin turns it flat. ~22 meshes */
export function marsLander() { const g = new THREE.Group(), white = mm(0xece6dc), orange = mm(0xff7a2a), dark = mm(C.dark), props = [];
  P(g, G.cyl8, white, 0.95, 0.5, 0.95, 0, 0, 0); P(g, G.dome, mf(0xd6cec0), 0.9, 0.7, 0.9, 0, 0.25, 0); P(g, G.ring, orange, 0.98, 1.4, 0.98, 0, 0.02, 0);
  P(g, G.ball, glassM(0x5a7a9a, 0.85), 0.36, 0.26, 0.3, 0, 0.18, 0.4); P(g, G.cone, addGlow(0xff8a3a, 0.7), 0.4, 0.35, 0.4, 0, -0.42, 0, PI);
  for (const a of [PI / 4, -PI / 4]) P(g, G.box, dark, 3.0, 0.07, 0.12, 0, 0.05, 0, 0, a);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * 1.06, z = sz * 1.06; P(g, G.cyl, white, 0.82, 0.14, 0.82, x, 0.06, z); P(g, G.ring, orange, 0.82, 1.6, 0.82, x, 0.13, z);
    const pv = new THREE.Group(); pv.position.set(x, 0.1, z); pv.rotation.x = -PI / 2; g.add(pv); P(pv, G.box, dark, 0.7, 0.08, 0.02, 0, 0, 0); props.push(pv);
    P(g, G.cyl6, mm(C.frame), 0.04, 0.5, 0.04, sx * 0.38, -0.36, sz * 0.38, sz * 0.4, 0, -sx * 0.4); }
  for (const sx of [-1, 1]) { P(g, G.tubeZ, orange, 0.12, 0.12, 0.42, sx * 0.55, -0.18, 0); P(g, G.ball, gm(0xffc878), 0.1, 0.1, 0.1, sx * 0.55, -0.18, 0.22); }
  P(g, G.ball, gm(0xff3a2a), 0.08, 0.08, 0.08, 0, 0.62, 0); g.userData.props = props; g.userData.kind = 'marsLander'; g.scale.setScalar(0.95); return g; }
/* the storm chaser: a fast dune buggy, yellow, an open tub in a roll cage, small front and big rear balloon tyres, the sensor mast (userData.mast spins)
   and the camera flash (userData.flash), at the chaser's 1.15 scale. ~24 meshes */
export function marsChaser() { const g = new THREE.Group(), yel = mm(0xffc23a), dark = mm(C.dark), frame = mm(0x5a5660);
  P(g, G.box, dark, 0.6, 0.1, 1.6, 0, 0.32, 0); P(g, G.box, yel, 0.78, 0.22, 1.15, 0, 0.46, -0.1); P(g, G.box, yel, 0.7, 0.08, 0.5, 0, 0.44, 0.66, 0.35);
  for (const z of [0.18, -0.42]) P(g, G.arch, frame, 0.76, 0.8, 1.0, 0, 0.56, z); for (const sx of [-1, 1]) P(g, G.box, frame, 0.04, 0.04, 0.66, sx * 0.36, 0.9, -0.12, -0.1);
  for (const sx of [-1, 1]) P(g, G.box, dark, 0.26, 0.3, 0.28, sx * 0.17, 0.68, -0.15); P(g, G.box, gm(0xffe0a0), 0.56, 0.07, 0.06, 0, 0.92, 0.2); P(g, G.box, mm(0xff7a2a), 0.8, 0.05, 0.05, 0, 0.58, 0.9);
  balloons(g, [[-0.48, 0.55], [0.48, 0.55]], 0.4, 0.22); balloons(g, [[-0.5, -0.55], [0.5, -0.55]], 0.58, 0.3);
  const mast = new THREE.Group(); mast.position.set(0, 0.92, -0.5); g.add(mast); P(mast, G.cyl6, frame, 0.04, 0.5, 0.04, 0, 0.25, 0);
  P(mast, G.dome, mm(0xe8e4dc), 0.3, 0.12, 0.3, 0.12, 0.5, 0, 0, 0, -1.2); P(mast, G.box, frame, 0.5, 0.03, 0.03, 0, 0.48, 0); P(mast, G.ball, gm(0xffc878), 0.08, 0.08, 0.08, -0.24, 0.5, 0); g.userData.mast = mast;
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.position.set(0, 1.0, 0.4); g.add(flash); g.userData.flash = flash; g.userData.kind = 'marsChaser'; g.scale.setScalar(1.15); return g; }
/* the traffic slot in one call, like city.js vehicle(kind) */
export function marsVehicle(kind, rng = Math.random) { return kind === 'van' ? marsVan(rng) : kind === 'truck' ? marsTruck(rng) : kind === 'tank' ? marsTank() : marsCar(rng); }

/* ======================================== STREET PIECES AND SCENERY ======================================== */
/* the lamp: a beacon mast on a tripod foot, an amber lamp head over the road and a small red blinker. ~8 meshes, userData.bulb */
export function marsLamp() { const g = new THREE.Group(), pole = mm(C.pole);
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; P(g, G.box, pole, 0.05, 0.5, 0.05, sin(a) * 0.16, 0.22, cos(a) * 0.16, cos(a) * 0.4, 0, -sin(a) * 0.4); }
  P(g, G.cyl6, pole, 0.12, 2.6, 0.12, 0, 1.3, 0); P(g, G.box, pole, 0.08, 0.08, 0.6, 0, 2.45, 0.28); P(g, G.box, mm(C.metal), 0.32, 0.12, 0.4, 0, 2.42, 0.6);
  const bulb = P(g, G.box, gm(C.bulb), 0.26, 0.05, 0.34, 0, 2.35, 0.6); P(g, G.ball, gm(0xff3a2a), 0.16, 0.16, 0.16, 0, 2.68, 0); P(g, G.ring, mm(0xff7a2a), 0.14, 1.5, 0.14, 0, 1.2, 0);
  g.userData.bulb = bulb; g.userData.kind = 'marsLamp'; return g; }
/* the kerb: a low berm of red soil along x, len long, with an amber light strip on its crest. 2 meshes */
export function marsKerb(len = 3) { const g = new THREE.Group(); P(g, G.vaultZ, mm(C.kerb), 0.36, 0.3, len, 0, 0, 0, 0, PI / 2); P(g, G.box, gm(C.bulb), len * 0.96, 0.03, 0.04, 0, 0.155, 0);
  g.userData.kind = 'marsKerb'; return g; }
/* the "tree" (there are no trees outside): 'greenhouse' a garden pod, 'crystal' a cluster of glowing amber and orange crystals, 'antenna' a cluster of masts */
export const MARS_TREE_KINDS = ['greenhouse', 'crystal', 'antenna'];
export function marsTree(rng = Math.random, kind) { kind = kind || pick(rng, MARS_TREE_KINDS); const g = new THREE.Group();
  if (kind === 'greenhouse') { greenhouse(g, 0, 0, 0.55); P(g, G.ball, gm(C.litWin), 0.1, 0.1, 0.1, 0, 1.15, 0); P(g, G.cyl6, mm(C.frame), 0.03, 0.3, 0.03, 0, 1.0, 0); }
  else if (kind === 'crystal') { const n = 4 + ((rng() * 3) | 0); P(g, G.rock, mf(0x5a2a22), 0.9, 0.3, 0.8, 0, 0.06, 0);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + rng(), r = i ? 0.15 + rng() * 0.25 : 0, s = i ? 0.55 + rng() * 0.5 : 1.3, col = pick(rng, [0xffb84a, 0xff7a3a, 0xffd27a]);
      P(g, G.gem, glowL(col, col, 0.45), 0.22 * s, 0.9 * s, 0.22 * s, sin(a) * r, 0.4 * s, cos(a) * r, sin(a) * 0.35 * (i ? 1 : 0), 0, cos(a) * 0.35 * (i ? 1 : 0)); } }
  else { for (let i = 0; i < 3; i++) { const a = i * 2.1, x = sin(a) * 0.35, z = cos(a) * 0.35; antenna(g, x, 0, z, 0.9 + i * 0.35); }
    P(g, G.box, mm(C.metal), 0.4, 0.3, 0.3, 0, 0.15, 0); P(g, G.box, gm(0xffc878), 0.2, 0.05, 0.02, 0, 0.22, 0.16); }
  g.userData.kind = 'marsTree'; g.userData.tree = kind; return g; }
/* a heap of red and brown rocks. 3 to 6 meshes */
export function marsRocks(rng = Math.random, size = 1) { const g = new THREE.Group(), n = 3 + ((rng() * 4) | 0);
  for (let i = 0; i < n; i++) { const s = (i ? 0.25 + rng() * 0.35 : 0.6) * size, a = rng() * PI * 2, r = i ? (0.2 + rng() * 0.4) * size : 0;
    P(g, G.rock, mf(pick(rng, [0x8a3e28, 0x9a4a2c, 0x6a3022, 0x4a2a24, 0xa85a38])), s * 1.2, s * 0.8, s, sin(a) * r, s * 0.3, cos(a) * r, rng(), rng() * 3, rng()); }
  g.userData.kind = 'marsRocks'; return g; }
/* a solar field piece for one 3 x 3 cell: two rows of three tilted panels on posts, a battery box with a glowing gauge, a cable trench. ~22 meshes */
export function marsSolarField(rng = Math.random) { const g = new THREE.Group();
  for (const z of [-0.7, 0.55]) for (const x of [-0.9, 0, 0.9]) solarPanel(g, x, 0, z, 0.82, 0.7, 0.55, 0, 0.32);
  P(g, G.box, mm(C.metal), 0.5, 0.4, 0.34, 1.15, 0.2, 1.2); P(g, G.box, gm(0x5aff8a), 0.2, 0.06, 0.02, 1.15, 0.3, 1.38); P(g, G.box, mm(C.dark), 2.4, 0.03, 0.08, 0, 0.015, -0.08);
  g.userData.kind = 'marsSolarField'; return g; }
/* outskirts: a crater (a raised rim round a darker floor) and a banded mesa (the hill slot) */
export function marsCrater(rng = Math.random, r = 2) { const g = new THREE.Group(); P(g, G.cyl, mm(0x5a2a20), r * 1.9, 0.04, r * 1.9, 0, 0.02, 0);
  P(g, new THREE.TorusGeometry(0.5, 0.12, 5, 18).rotateX(PI / 2), mf(0x9a5236), r * 2, r * 1.6, r * 2, 0, 0.02, 0); if (rng() < 0.6) { const k = marsRocks(rng, 0.6); k.position.set(r * 0.3, 0, -r * 0.2); g.add(k); }
  g.userData.kind = 'marsCrater'; return g; }
export function marsMesa(rng = Math.random, r = 2.5) { const g = new THREE.Group(); let y = 0; const bands = [0x6a3022, 0x8a4a30, 0x9a5a3a, 0x7a3a26];
  for (let i = 0; i < 3; i++) { const h = r * (0.35 + rng() * 0.2), rr = r * (1 - i * 0.18); P(g, G.cyl8, mf(bands[i % 4]), rr * 2, h, rr * 1.8, 0, y + h / 2, 0, 0, rng()); y += h; }
  g.userData.kind = 'marsMesa'; return g; }

/* ======================================== PEOPLE ======================================== */
/* In the style of skins.js: { outfit, dress(parts) } where parts = { g, body, head, armL, armR, legL, legR, part(geo, color, sx, sy, sz, x, y, z) }
   (the old box person's frame: head origin at the neck with the face at +z, the torso round y 1.3 on body). The helmet is a see-through bubble,
   so it is set as a transparent material: mergeParts leaves transparent parts alone, so it survives the merge. */
const helmetGlass = () => cached('helm', () => new THREE.MeshLambertMaterial({ color: 0xc8ecff, emissive: 0x2a4a5a, transparent: true, opacity: 0.5, depthWrite: false }));
/* the colonist's suit, for townsfolk (the townSkin slot, like 'cowpoke' and 'neon'): a white suit with an orange stripe, a bubble helmet with a
   collar ring, a life-support pack with two tanks, a chest panel of little lights, orange boots */
export const MARS_FOLK = { name: 'Colonist', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf0c9a6, hair: 0x5a3a24, shirt: 0xece6dc, pants: 0xdcd4c6, tie: null },
  dress: ({ head, body, armL, armR, legL, legR, part }) => { const bub = part(G.ball, 0xd8f0ff, 0.98, 0.98, 0.98, 0, 0.36, 0.02); bub.material = helmetGlass(); head.add(bub);
    head.add(part(G.ring, 0xb8b4ac, 0.8, 2.0, 0.8, 0, 0.0, 0)); body.add(part(G.box, 0xe0d8ca, 0.58, 0.6, 0.28, 0, 1.36, -0.4));
    for (const sx of [-1, 1]) body.add(part(G.cyl, 0xff7a2a, 0.18, 0.55, 0.18, sx * 0.17, 1.38, -0.58)); body.add(part(G.box, 0xff7a2a, 0.8, 0.08, 0.62, 0, 1.12, 0));
    const pan = part(G.box, 0x3a3236, 0.3, 0.18, 0.04, 0, 1.42, 0.31); body.add(pan); const led = part(G.box, 0x5aff8a, 0.2, 0.04, 0.02, 0, 1.44, 0.34); led.material = gm(0x5aff8a); body.add(led);
    for (const a of [armL, armR]) a.add(part(G.cyl, 0xff7a2a, 0.24, 0.08, 0.24, 0, -0.5, 0)); for (const l of [legL, legR]) l.add(part(G.box, 0xff7a2a, 0.3, 0.22, 0.42, 0, -0.82, 0.04)); } };
/* suit colours for a crowd (one is picked per person, like the shop's random mix of npc skins) */
export const MARS_FOLK_SUITS = [[0xece6dc, 0xff7a2a], [0xe8dccc, 0x3a8ad8], [0xf0d0a8, 0xd8442a], [0xdad6cc, 0x3ab87a], [0xffc23a, 0x3a3236]];
/* the army (the ARMY slot in skins.js): Mars Guard in rust-red armour over a dust-white suit, a hard helmet with a gold visor, an orange
   shoulder plate, a life-support pack, and a laser rifle with a glowing orange tip */
export const MARS_ARMY = { outfit: { skin: 0xe9c39e, hair: 0x2a1a10, shirt: 0xb8482a, pants: 0xdcd0c0, tie: null },
  dress: ({ head, body, armR, part }) => { head.add(part(G.ball, 0xdcd0c0, 0.94, 0.86, 0.94, 0, 0.42, -0.03)); const vis = part(G.box, 0xffb84a, 0.66, 0.22, 0.1, 0, 0.36, 0.34); vis.material = gm(0xffb84a); head.add(vis);
    head.add(part(G.ring, 0x8a2a1a, 0.82, 2.0, 0.82, 0, 0.0, 0)); body.add(part(G.box, 0x8a3a24, 0.6, 0.56, 0.28, 0, 1.36, -0.38)); for (const sx of [-1, 1]) body.add(part(G.ball, 0xff7a2a, 0.36, 0.24, 0.42, sx * 0.42, 1.62, 0));
    body.add(part(G.box, 0x3a3236, 0.82, 0.1, 0.64, 0, 1.12, 0)); armR.add(part(G.box, 0x3a3236, 0.1, 0.12, 1.0, 0.05, -0.7, 0.2)); const tip = part(G.box, 0xff5a1a, 0.12, 0.12, 0.14, 0.05, -0.7, 0.74); tip.material = gm(0xff5a1a); armR.add(tip); } };

/* ======================================== THE TOWN FEATURES (proposal for src/town/features.js) ======================================== */
/* A proposed ERA_LOOK entry. family 'future' so every big building draws with the Future's shapes and this palette until it has its own; the
   variant names are NEW shapes features.js would have to draw (none exists yet). Known catch: features.js hard-codes the Future's neon as
   cyan/pink (F ? 0x5af0ff : 0xff6ad8) instead of reading pal.accent, so a Mars town would still glow cyan there until those read the palette. */
export const MARS_ERA_LOOK = {
  mars: { family: 'future', pal: MARS_PAL.feature, roofs: [0xd8d0c4, 0xe8e0d2, 0xc8643a, 0xbcb4a8], roofOf: { hangar: 0xc8643a, depot: 0xc8643a, farm: 0xd8f8e8 },
    facade: { brick: 'panel', panel: 'panel', glass: 'glass', plank: 'panel' }, trim: 'neon',
    props: { floodlights: true, helipad: true, carparkPost: 'lamp', trolleys: false, signal: 'lights', sign: 'pole', farmTower: 'silo' },
    variants: { farm: 'greenhouseFarm', runway: 'landingPad', hangar: 'landerHangar', stadium: 'domeArena', reservoir: 'iceReservoir', powerplant: 'reactorDome',
      gas: 'oxygenDepot', watertower: 'iceTank', elevator: 'oreSilo', church: 'observatory', railyard: 'maglevYard', port: 'spaceport', terminal: 'launchTower' } },
};

/* ======================================== THE FLAGS (proposal) ======================================== */
/* the survey's 5.2 flags as Mars would set them */
export const MARS_FLAGS = { dirtRoads: false, roadCracks: false, manholes: true, drains: false, houseRoof: 'dome', houseSiding: false, porch: 'never', dormers: false, doorKnob: false,
  chimney: 'pipe', facade: 'glass', towerFloors: [6, 6], roofClutter: true, antenna: true, neonHalo: false, falseFronts: false, shopSigns: true, awnings: 'neon', hover: false,
  headlights: true, skyCars: false, laserShots: true, waterAlwaysFrozen: true, lowGravity: true,
  outskirts: { ponds: 3, woodsN: 6, loneTreeP: 0.3, roadsideLamps: true, hill: 'mesa', tree: 'crystal', craters: 8 }, parkTrees: ['greenhouse', 'crystal', 'antenna'] };

/* the builders in one table, keyed by the survey's 5.2 builder slots */
export const MARS_BUILD = { house: marsHouse, shop: marsShop, vehicle: marsVehicle, car: marsCar, van: marsVan, truck: marsTruck, armyTank: marsTank, shot: marsLaser,
  seeder: marsLander, chaser: marsChaser, lamp: marsLamp, kerb: marsKerb, tree: marsTree, rocks: marsRocks, solarField: marsSolarField, crater: marsCrater, mesa: marsMesa };

/* meshes and materials in a group (for the lab and the report) */
export function countParts(g) { let meshes = 0; const mats = new Set(); g.traverse((o) => { if (o.isMesh) { meshes++; (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m)); } }); return { meshes, mats: mats.size }; }

/* a plain toy person in the old box frame (poster/characters.js: legs from the hip at 0.95, torso round 1.3, arms from 1.68, head from 1.78),
   wearing a Mars outfit: for labs and node checks, where the game's sculpted people are not loaded. Scaled to the game's 0.9 high person */
export function marsPerson(rng = Math.random, army = false) { const sk = army ? MARS_ARMY : MARS_FOLK, suit = army ? null : pick(rng, MARS_FOLK_SUITS), o = { ...sk.outfit, ...(suit ? { shirt: suit[0], pants: suit[0] } : {}) };
  const part = (geo, c, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(geo, mm(c)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); return m; };
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const legL = new THREE.Group(); legL.position.set(-0.16, 0.95, 0); legL.add(part(G.cyl, o.pants, 0.26, 0.85, 0.26, 0, -0.45, 0)); const legR = legL.clone(); legR.position.x = 0.16; body.add(legL, legR);
  body.add(part(G.ball, o.shirt, 0.78, 0.9, 0.6, 0, 1.3, 0));
  const armL = new THREE.Group(); armL.position.set(-0.46, 1.68, 0); armL.add(part(G.cyl, o.shirt, 0.2, 0.62, 0.2, 0, -0.3, 0)); armL.add(part(G.ball, o.skin, 0.2, 0.2, 0.2, 0, -0.66, 0)); const armR = armL.clone(); armR.position.x = 0.46; body.add(armL, armR);
  const head = new THREE.Group(); head.position.y = 1.78; body.add(head); head.add(part(G.ball, o.skin, 0.66, 0.66, 0.66, 0, 0.33, 0)); head.add(part(G.ball, o.hair, 0.7, 0.5, 0.7, 0, 0.42, -0.04));
  for (const ex of [-0.13, 0.13]) head.add(part(G.ball, 0x1a1a1a, 0.08, 0.08, 0.08, ex, 0.34, 0.3));
  sk.dress({ g, body, head, armL, armR, legL, legR, part }); if (suit) body.children.forEach((m) => { if (m.isMesh && m.material.color && m.material.color.getHex() === 0xff7a2a) m.material = mm(suit[1]); });
  g.scale.setScalar(0.43); g.userData.kind = army ? 'marsGuard' : 'marsColonist'; return g; }

/* the sculpted people (figure2.js): a look for its townsfolk table, as skins.js registers it (ERA_LOOKS). o: the outfit's colour
   slots, o.tie: the suit's accent (the stripe, tanks and boots; never drawn as a tie). The colonist: a white suit, a clear bubble round the
   head (drawn as its frame: two hoops over the head and a collar ring, so the face still shows), a life-support pack with two tanks, a
   chest panel with a green light, accent boots and cuffs. guard: the Mars Guard, a hard helmet with a gold visor, rust armour (the shirt),
   orange shoulder plates and a laser rifle with a glowing tip */
export function colonistLook(K, o, P = {}, guard = false) { const { add, sym } = K, acc = typeof o.tie === 'number' ? o.tie : 0xff7a2a, GY = 0x8a8a92, DK = 0x3a3236;
  human(K, { ...o, tie: null, noPocket: true, noCollar: true, longSleeve: true, cuff: guard ? DK : acc, hands: 0xe8e4dc, boots: guard ? DK : acc, bootBand: GY, shoes: 0x5a5660, belt: guard ? DK : acc, buckle: 0x5aff8a },
    { ...P, hair: 'short', beard: false, stache: false, noHead: guard, build: guard ? 1.06 : 1 });
  add('box', 'body', 0xe0d8ca, [0.58, 0.62, 0.28], [0, 1.42, -0.36]); sym('limb8', 'body', guard ? 0x8a3a24 : acc, [0.16, 0.56, 0.16], [-0.16, 1.46, -0.56]); /* the pack and its tanks */
  add('box', 'body', DK, [0.3, 0.18, 0.05], [0, 1.45, 0.235], { flat: true }); add('box', 'body', 0x5aff8a, [0.2, 0.04, 0.03], [0, 1.47, 0.262], { glow: true, flat: true });
  if (guard) { add('head', 'head', 0xdcd0c0, [0.92, 0.88, 0.9], [0, 2.19, -0.02]); add('box', 'head', 0xffb84a, [0.64, 0.24, 0.1], [0, 2.17, 0.37], { glow: 0.85, flat: true }); add('limb8', 'head', 0x8a2a1a, [0.6, 0.1, 0.58], [0, 1.82, 0]);
    sym('ball', 'armL', 0xff7a2a, [0.36, 0.24, 0.42], [-0.45, 1.68, 0]); add('box', 'body', 0x8a2a1a, [0.66, 0.1, 0.46], [0, 1.12, 0], { flat: true });
    add('box', 'elR', DK, [0.09, 0.11, 0.8], [0.43, 0.9, 0.24]); add('box', 'elR', 0xff5a1a, [0.1, 0.1, 0.1], [0.43, 0.9, 0.66], { glow: true }); return; }
  for (const r of [0, PI / 2]) add('rib', 'head', 0xcfeaf8, [1.0, 0.7, 1.0], [0, 2.2, 0.02], { rx: -PI / 2, ry: r, glow: 0.35 }); /* the bubble's frame */
  for (const r of [0, PI]) add('rib', 'head', GY, [0.78, 1.0, 0.74], [0, 1.93, 0], { ry: r }); /* the collar ring */
  add('limb', 'head', GY, [0.025, 0.26, 0.025], [0.24, 2.74, -0.12]); add('ico', 'head', 0xff3a2a, [0.05, 0.05, 0.05], [0.24, 2.88, -0.12], { glow: true }); } /* an aerial with a red tip */

/* LAB: what tools/stress/eralab.html shows (groups of { name, make(rng) }, and scene builders for its street) */
export const LAB = { era: 'mars', name: 'Mars Colony',
  houses: MARS_HOUSE_KINDS.map((n, v) => ({ name: n, make: (r) => marsHouse(r, C, v) })),
  shops: [...MARS_SHOP_KINDS.map((n, v) => ({ name: n, make: (r) => marsShop(r, false, [1, 3, 1, 2][v], v) })), ...MARS_TOWER_KINDS.map((n, v) => ({ name: n, make: (r) => marsShop(r, true, [7, 9][v], v) }))],
  vehicles: [{ name: 'car (rover)', make: (r) => marsCar(r) }, { name: 'van (crew bus)', make: (r) => marsVan(r) }, { name: 'truck (ore)', make: (r) => marsTruck(r, 'ore') }, { name: 'truck (ice)', make: (r) => marsTruck(r, 'ice') },
    { name: 'tank (crawler)', make: () => marsTank() }, { name: 'chaser (buggy)', make: () => marsChaser() }, { name: 'seeder (lander)', make: () => marsLander(), fly: 1.4 }, { name: 'laser shot', make: () => { const g = new THREE.Group(); g.add(marsLaser()); return g; } }],
  street: [{ name: 'lamp (beacon)', make: () => marsLamp() }, { name: 'kerb (berm)', make: () => marsKerb(3) }, ...MARS_TREE_KINDS.map((k) => ({ name: 'tree: ' + k, make: (r) => marsTree(r, k) })),
    { name: 'rocks', make: (r) => marsRocks(r) }, { name: 'solar field', make: (r) => marsSolarField(r) }, { name: 'crater', make: (r) => marsCrater(r, 1.2) }, { name: 'mesa', make: (r) => marsMesa(r, 1.1) }],
  people: [{ name: 'colonist', make: (r) => marsPerson(r, false) }, { name: 'Mars Guard', make: (r) => marsPerson(r, true) }],
  scene: { house: (r) => marsHouse(r), shop: (r) => marsShop(r, false), tower: (r) => marsShop(r, true), lamp: () => marsLamp(), tree: (r) => marsTree(r), rocks: (r) => marsRocks(r),
    car: (r) => marsCar(r), van: (r) => marsVan(r), truck: (r) => marsTruck(r), chaser: () => marsChaser(), tank: () => marsTank(), kerb: (len) => marsKerb(len) },
  pal: MARS_PAL, sky: MARS_SKY, applySky,
};
