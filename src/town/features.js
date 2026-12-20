/* src/town/features.js
   The big buildings ("features") of the plan towns, and the two new one-cell building kinds (industry, trailer).

   buildFeature(feat, env) -> { bodies, props, live }      (see town-build-spec.md "Buildings")
   buildSmall(kind, x, z, face, env) -> Mesh               ('industry' | 'trailer': one body on a 3 x 3 lot)
   FEATURES = { type: { solid, minW, minD, typ: [w, d], blurb } }   (sizes in cells)
   featCheck(feat, res, group) -> a report of the rules (dev / lab use)

   Every piece is laid out in the feature's own frame: u runs along the front (left to right seen from the street), v runs from the
   back (-) to the front door (+). The frame is then turned to feat.face. Bodies are unit boxes that are never rotated (the turn
   only swaps their width and depth). Deterministic from env.rng. Geometry and the plain Lambert / Basic materials of the
   decorations are shared at module level (materials keyed by colour) so the games' bakers can merge them; each body gets its own
   two see-through-capable materials (the games fade them). */
import * as THREE from 'three';
import { STONE_ERA_LOOK } from '../eras/stoneLooks.js';
import { MARS_ERA_LOOK } from '../eras/marsLooks.js';

const MAXB = 8.4, MARGIN = 0.35, PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- shared geometry (unit sized, base at y = 0 where it matters) ---------- */
const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const post = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
const stackG = new THREE.CylinderGeometry(0.36, 0.5, 1, 10);
const cone = new THREE.ConeGeometry(0.5, 1, 10);
const pyr = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); pyr.rotateY(PI / 4); /* square pyramid, base 1 x 1 */
const ball = new THREE.IcosahedronGeometry(0.5, 1);
const dome = new THREE.SphereGeometry(0.5, 14, 6, 0, PI * 2, 0, PI / 2); dome.scale(1, 2, 1); /* base y 0, top y 1 */
const ring = new THREE.TorusGeometry(0.5, 0.04, 6, 24); ring.rotateX(PI / 2); /* lies flat, diameter 1 */
const wheelG = new THREE.TorusGeometry(0.5, 0.05, 6, 18); /* stands up, faces z */
const archG = new THREE.TorusGeometry(0.5, 0.06, 6, 12, PI); /* upper half ring, faces z */
const disc = new THREE.CylinderGeometry(0.5, 0.5, 1, 16); disc.rotateX(PI / 2); /* faces z: clock faces, rose windows */
const prism = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const gg = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); gg.translate(0, 0, -0.5); return gg; };
const gableG = prism([[-0.5, 0], [0.5, 0], [0, 1]]); /* ridge along z, width x 1, height 1 */
const gambG = prism([[-0.5, 0], [0.5, 0], [0.4, 0.55], [0, 1], [-0.4, 0.55]]); /* barn roof */
const sawG = prism([[-0.5, 0], [0.5, 0], [0.5, 1]]); /* one saw tooth: the upright (glazed) side at +x */
const vaultG = (() => { const gg = new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1, false, -PI / 2, PI); gg.rotateX(-PI / 2); gg.scale(1, 2, 1); return gg; })(); /* half barrel along z, height 1 */

/* ---------- shared materials, keyed by colour ---------- */
const LM = new Map(), BM = new Map();
const lm = (c) => { let m = LM.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c }); LM.set(c, m); } return m; };
const bm = (c) => { let m = BM.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); BM.set(c, m); } return m; };

const PAL = {
  now: { wall: [0x8a6a5a, 0xa8553e, 0x6a7a8a, 0xb8a890, 0x7a8a7a], pale: 0xe4e0d6, stone: 0xb8b0a0, roof: 0x4a5458, roof2: 0x5a2e2a, deck: 0x4a5a60, trim: 0xe2dccc, cornice: 0x8aa0a4, dark: 0x2a3a40, lit: 0xf6e94a, win: 0x34506e, metal: 0x8a949a, conc: 0x8a9a9c, wood: 0x6a4a30, white: 0xf2f2ee, green: 0x2f7a3f,
    accent: [0xd84a4a, 0x3a8ad8, 0xe8b23a, 0x3ab87a, 0xb84ad8, 0xe86a2a] },
  past: { wall: [0xc8a878, 0xa8483a, 0xe0d4b0, 0x9a948a, 0xb08a5a], pale: 0xe0d4b0, stone: 0xc8c0a8, roof: 0x8a8278, roof2: 0x9aa0a4, deck: 0x8a8278, trim: 0xd8c8a0, cornice: 0x5a4030, dark: 0x3a2a1a, lit: 0xffb050, win: 0x2a1e16, metal: 0x5a5048, conc: 0x8a7a5a, wood: 0x8a6a48, white: 0xe8dcc0, green: 0x6a6a34,
    accent: [0xa8483a, 0x6a8a7a, 0xc8a04a, 0x7a6a9a, 0x4a6a8a] },
  future: { wall: [0xdfe6ee, 0x9aa6b8, 0xc8d4e0, 0xb4c4dc, 0xd8ccf0], pale: 0xe8eef4, stone: 0xc8d4e0, roof: 0x2a3044, roof2: 0x2a3044, deck: 0x2a3044, trim: 0x9aa6b8, cornice: 0x9aa6b8, dark: 0x1a1e2a, lit: 0x8af4ff, win: 0x1a2238, metal: 0xc8d0dc, conc: 0x9aa6b8, wood: 0x9aa6b8, white: 0xf4f8fc, green: 0x2f7a6a,
    accent: [0x3af0ff, 0xff4fd8, 0x7a5aff, 0xffd24a, 0x5affb0] },
};
const CYAN = 0x3af0ff, MAGENTA = 0xff4fd8;

/* ERA_LOOK: what makes an era look like itself, in one table. A new era (a stone age, a moon colony...) is a new entry here.
   family    which set of shapes and materials the builders draw from until the era gets its own: 'now' | 'west' | 'future'
   pal       its colours; roofs: optional roof colours, one picked per building (null: pal.roof for all)
   facade    which of the town's facade textures each requested style becomes
   trim      roof edges: 'cornice' | 'neon'
   props     which period pieces it may have
   variants  type -> a named variant of that building (the same rectangle, the same job, a different period shape)
   glow      optional [a, b]: the two window glow colours of a 'future' family era (default cyan and pink)
   recolor   optional { colour: colour }: the family's built-in colours this era swaps after building (Mars: amber and orange for the neon)
   An unknown era falls back to ERA_LOOK.now. */
export const ERA_LOOK = {
  now: { family: 'now', pal: PAL.now, roofs: null, facade: { brick: 'brick', panel: 'panel', glass: 'glass', plank: 'plank' }, trim: 'cornice',
    props: { floodlights: true, helipad: true, carparkPost: 'lamp', trolleys: true, signal: 'lights', sign: 'pole', farmTower: 'silo' }, variants: {} },
  past: { family: 'west', pal: PAL.past, roofs: [0xb06a3a, 0xd0a070, 0xa84a2a, 0x6a4028, 0xb06a3a, 0xb89070], /* cedar, sun-bleached wood, rusted tin, tar paper, cedar, warm tin (rare); warmer than they look on paper, the town light is cool teal */
    roofOf: { depot: 0xa8442a, hangar: 0xa8442a, farm: 0xa8442a, church: 0xe8b88a, courthouse: 0xe8b88a, elevator: 0xc09868, watertower: 0xc09868, mill: 0x6a4028, hospital: 0xb06a3a, school: 0xb06a3a }, facade: { brick: 'brick', panel: 'plank', glass: 'plank', plank: 'plank' }, trim: 'cornice',
    props: { floodlights: false, helipad: false, carparkPost: 'hitchrail', trolleys: false, signal: 'semaphore', sign: 'board', farmTower: 'windmill' },
    variants: { hospital: 'doctor', mall: 'falseFronts', stadium: 'rodeo', gas: 'livery', diner: 'chuckhouse', cinema: 'opera', hangar: 'barn', runway: 'balloons', centretower: 'clocktower', terminal: 'lookout' } },
  future: { family: 'future', pal: PAL.future, roofs: null, facade: { brick: 'panel', panel: 'panel', glass: 'glass', plank: 'panel' }, trim: 'neon',
    props: { floodlights: true, helipad: true, carparkPost: 'lamp', trolleys: true, signal: 'lights', sign: 'pole', farmTower: 'silo' }, variants: {} },
  /* the Stone Age (src/eras/stoneLooks.js): the Wild West's shapes in stone and bone colours, every facade the stone texture */
  stone: (({ WISH, ...L }) => ({ ...L, variants: { ...L.variants, church: 'stoneCircle', centretower: 'totem', elevator: 'grainStore', watertower: 'waterFrame', hospital: 'healer', cinema: 'storyCave', hangar: 'barn', terminal: 'lookout', mall: 'falseFronts' } }))(STONE_ERA_LOOK),
  /* (the Stone Age's own buildings are in V below; a barn, a lookout and a row of stores borrowed from the Wild West, in stone) */
  /* Mars (src/eras/marsLooks.js): the Future's shapes in the colony's white, rust and amber; the Future's own variants until Mars has its own builders */
  mars: { ...MARS_ERA_LOOK.mars, variants: { elevator: 'siloDomes', watertower: 'iceTank' }, glow: [0xffb84a, 0xff7a3a],
    recolor: { 0x3af0ff: 0xffb84a, 0x5af0ff: 0xffb84a, 0xff4fd8: 0xff7a3a, 0xff6ad8: 0xff7a3a, 0x8af4ff: 0xffc878, 0x7a5aff: 0xd8442a, 0x5affb0: 0x3ab87a } },
};
/* an era's recolor table over everything a feature built: shared materials swap for the shared one of the new colour, a body's own materials change colour */
function recolorOut(out, map) {
  if (!map) return out; const one = (m) => { if (!m || !m.color) return m; const n = map[m.color.getHex()]; if (n === undefined) return m;
    if (LM.get(m.color.getHex()) === m) return lm(n); if (BM.get(m.color.getHex()) === m) return bm(n); m.color.setHex(n); return m; };
  const fix = (o) => o.traverse((c) => { if (c.isMesh) c.material = Array.isArray(c.material) ? c.material.map(one) : one(c.material); });
  for (const b of out.bodies) { fix(b); for (const e of b.userData.extras || []) fix(e); } for (const p of out.props) fix(p.g); if (out.live) fix(out.live); return out; }

/* ---------- the kit: one per feature, everything in the feature's own (u, v) frame ---------- */
function kit(feat, env) {
  const look = ERA_LOOK[env.era] || ERA_LOOK.now, era = ERA_LOOK[env.era] ? env.era : 'now', P = look.family === 'west', F = look.family === 'future'; let pal = look.pal;
  const face = ['N', 'E', 'S', 'W'].includes(feat.face) ? feat.face : 'S', ROT = { S: 0, E: PI / 2, N: PI, W: -PI / 2 }[face];
  const cs = Math.round(Math.cos(ROT)), sn = Math.round(Math.sin(ROT)), swap = face === 'E' || face === 'W';
  const ww = Math.max(1, +feat.w || 3), dd = Math.max(1, +feat.d || 3), W = swap ? dd : ww, D = swap ? ww : dd;
  const hu = Math.max(0.5, W / 2 - MARGIN), hv = Math.max(0.5, D / 2 - MARGIN);
  const cx = +feat.x || 0, cz = +feat.z || 0, g = env.group, r = typeof env.rng === 'function' ? env.rng : Math.random, lite = !!env.lite, type = feat.type || 'block';
  if (look.roofs) { const rp = look.roofs[(r() * look.roofs.length) | 0], rc = (look.roofOf && (look.roofOf[look.variants[type]] ?? look.roofOf[type])) ?? rp; pal = { ...look.pal, roof: rc, roof2: rc, deck: rc }; }
  const out = { bodies: [], props: [], live: null };
  const at = (u, v) => [cx + u * cs + v * sn, cz - u * sn + v * cs];
  const place = (m, sx, sy, sz, u, y, v, ry = 0, rx = 0, rz = 0) => { m.scale.set(sx, sy, sz); const p = at(u, v); m.position.set(p[0], y, p[1]); m.rotation.order = 'YXZ'; m.rotation.set(rx, ROT + ry, rz); return m; };
  const pick = (a) => a[(r() * a.length) | 0];
  /* a body: the unit box scaled, standing on the ground at local (u, v); o: { c wall colour, rc roof deck colour, fac facade style, h } */
  const body = (u, v, sw, sh, sd, o = {}) => {
    sw = Math.min(sw, MAXB); sd = Math.min(sd, MAXB); const bw = swap ? sd : sw, bd = swap ? sw : sd, c = o.c ?? pal.wall[0];
    const ox = ((r() * 2) | 0) / 2, oy = ((r() * 4) | 0) / 4, glowC = F ? (r() < 0.5 ? (look.glow ? look.glow[0] : 0x5af0ff) : (look.glow ? look.glow[1] : 0xff6ad8)) : P ? 0xffa040 : 0xffffff;
    const st = o.fac ? (look.facade[o.fac] || o.fac) : null, fx = st && env.facade ? env.facade(st) : null; let side;
    if (fx && fx[0]) { const map = fx[0], glow = fx[1], mo = { color: c, map, transparent: true };
      map.repeat.set(Math.max(1, Math.round(Math.max(sw, sd) / 2.4)), Math.max(1, Math.round(sh / 1.1)) / 4); map.offset.set(ox, oy); map.needsUpdate = true;
      if (glow) { glow.repeat.copy(map.repeat); glow.offset.copy(map.offset); glow.needsUpdate = true; mo.emissive = new THREE.Color(glowC); mo.emissiveMap = glow; mo.emissiveIntensity = F ? 1.3 : P ? 0.6 : 1; }
      side = new THREE.MeshLambertMaterial(mo); }
    else side = new THREE.MeshLambertMaterial({ color: c, transparent: true });
    const top = new THREE.MeshLambertMaterial({ color: o.rc ?? pal.deck, transparent: true });
    const b = new THREE.Mesh(box, [side, side, top, top, side, side]); b.scale.set(bw, sh, bd); const p = at(u, v); b.position.set(p[0], sh / 2, p[1]); g.add(b);
    b.userData = { h: o.h ?? sh, fade: [side, top], extras: [], foot: { hw: bw / 2, hd: bd / 2 }, feat: type };
    out.bodies.push(b); return b; };
  /* a loose decoration of body b, straight in env.group at its world place */
  const X = (b, geo, mat, sx, sy, sz, u, y, v, ry, rx, rz) => { const m = place(new THREE.Mesh(geo, mat), sx, sy, sz, u, y, v, ry, rx, rz); g.add(m); b.userData.extras.push(m); return m; };
  /* a rod from point a to point c ([u, y, v]) */
  const beam = (b, geo, mat, t, a, c) => { const du = c[0] - a[0], dy = c[1] - a[1], dv = c[2] - a[2], len = Math.hypot(du, dy, dv); return X(b, geo, mat, t, len, t, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, Math.atan2(du, dv), Math.atan2(Math.hypot(du, dv), dy)); };
  /* a roof-shaped piece (gable, gambrel, saw tooth, vault) over (u, v) of size sw x sd, its ridge along u or along v */
  const roofOn = (b, geo, mat, u, v, sw, sd, y, rh, alongU) => alongU ? X(b, geo, mat, sd, rh, sw, u, y, v, PI / 2) : X(b, geo, mat, sw, rh, sd, u, y, v);
  /* the roof edge: a cornice (wood in the past), a thin neon rim in the future */
  const rim = (b, u, v, sw, sd, y) => { if (look.trim === 'neon') { const m = r() < 0.5 ? bm(CYAN) : bm(MAGENTA); X(b, box, m, sw + 0.1, 0.08, 0.08, u, y, v + sd / 2 + 0.02); X(b, box, m, sw + 0.1, 0.08, 0.08, u, y, v - sd / 2 - 0.02); if (!lite) { X(b, box, m, 0.08, 0.08, sd + 0.1, u + sw / 2 + 0.02, y, v); X(b, box, m, 0.08, 0.08, sd + 0.1, u - sw / 2 - 0.02, y, v); } }
    else { X(b, box, lm(pal.cornice), sw + 0.14, 0.12, sd + 0.14, u, y, v); if (look.roofs) X(b, box, lm(b.material[2].color.getHex()), sw - 0.2, 0.03, sd - 0.2, u, y + 0.07, v); } }; /* with a roof list the cornice is a frame round the roof, not a lid over it */
  /* something flat on the front wall of a body whose front is at v */
  const onFront = (b, mat, w, h, u, y, v, t = 0.06) => X(b, box, mat, w, h, t, u, y, v + t / 2);
  /* a small free-standing prop: its own group at (u, v), turned with the feature; returns an add(...) in the prop's own frame */
  const prop = (u, v, hw, hd, solid, kind) => { const pg = new THREE.Group(), p = at(u, v); pg.position.set(p[0], 0, p[1]); pg.rotation.y = ROT; g.add(pg);
    out.props.push({ g: pg, x: p[0], z: p[1], hw: swap ? hd : hw, hd: swap ? hw : hd, solid: !!solid, kind });
    return (geo, mat, sx, sy, sz, lu, y, lv, ry = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(lu, y, lv); m.rotation.order = 'YXZ'; m.rotation.set(rx, ry, rz); pg.add(m); return m; }; };
  const liveGroup = () => { if (!out.live) { out.live = new THREE.Group(); out.live.userData.live = true; g.add(out.live); } return out.live; };
  return { feat, env, era, look, v: look.variants[type] || null, P, F, pal, r, lite, hu, hv, W, D, ROT, at, place, pick, body, X, beam, roofOn, rim, onFront, prop, liveGroup, out, type,
    lit: bm(pal.lit), win: lm(pal.win), dark: lm(pal.dark), trim: lm(pal.trim), metal: lm(pal.metal), roof: lm(pal.roof), white: lm(pal.white), nC: bm(CYAN), nM: bm(MAGENTA) };
}

/* a canonical maker for props built "along z" (planes, wagons): turns them to run along u when along is true */
const along = (add, alongU) => (geo, mat, sx, sy, sz, px, py, pz, rx = 0, rz = 0) => alongU ? add(geo, mat, sx, sy, sz, pz, py, -px, PI / 2, rx, rz) : add(geo, mat, sx, sy, sz, px, py, pz, 0, rx, rz);
/* split a length into n pieces with gaps: centres from the low end */
const tiles = (lo, len, n, gap) => { const s = (len - gap * (n - 1)) / n; return Array.from({ length: n }, (_, i) => [lo + s / 2 + i * (s + gap), s]); };

/* =====================================================================================================================
   SOLID FEATURES
   ===================================================================================================================== */
const B = {};

B.elevator = (K) => { const { P, F, pal, r, hu, hv, body, X, beam, roofOn, lite } = K, fw = hu * 2, fd = hv * 2;
  const shed = fd >= 4.4 && fw >= 2.6, col = P ? 0x9a948a : F ? 0xe8eef4 : 0xd6cfbf, cm = lm(col);
  const tw = clamp(fw * 0.34, 1.3, 2.6), td = clamp((shed ? fd - 1.8 : fd) * 0.8, 1.3, 3.0), tu = -hu + tw / 2, tv = shed ? -hv + td / 2 : 0, th = P ? 5.4 : 5.8;
  const t = body(tu, tv, tw, th, td, { c: col, rc: col });
  const hw = tw * 0.75, hd = td * 0.7; X(t, box, cm, hw, 1.0, hd, tu, th + 0.5, tv); /* the headhouse */
  if (F) X(t, dome, lm(pal.pale), hw * 0.9, 0.55, hd * 0.9, tu, th + 1.0, tv); else roofOn(t, gableG, lm(pal.roof), tu, tv, hw + 0.2, hd + 0.2, th + 1.0, 0.5, false);
  X(t, box, K.lit, hw * 0.5, 0.25, 0.06, tu, th + 0.55, tv + hd / 2 + 0.03);
  X(t, box, F ? K.nC : lm(P ? 0xa8483a : 0x2f5f9a), tw + 0.04, 0.5, td + 0.04, tu, th - 0.9, tv); /* the painted band round the top */
  X(t, box, lm(P ? 0x7a746a : F ? 0xc8d4e0 : 0xbab2a2), tw * 0.32, th + 0.4, 0.3, tu - tw * 0.2, (th + 0.4) / 2, tv + td / 2 + 0.15); /* the lift leg up the front */
  if (F) X(t, box, K.nM, 0.08, th, 0.08, tu + tw * 0.25, th / 2, tv + td / 2 + 0.04);
  t.userData.h = th + 1.5;
  const room = fw - tw - 0.2, n = clamp(Math.floor(room / 1.45), 0, 5), sd = Math.min(1.45, td + 0.2), sh = th - 1.2;
  if (n >= 1) { const sw = n * 1.45 - 0.05, su = tu + tw / 2 + 0.15 + sw / 2, s = body(su, tv, sw, sh, sd * 0.6, { c: col, rc: col, h: sh + 0.35 });
    for (let i = 0; i < n; i++) { const u = su - sw / 2 + 0.7 + i * 1.45; X(s, cyl, cm, sd, sh, sd, u, sh / 2, tv); if (!lite) X(s, cone, lm(P ? pal.roof : F ? pal.pale : 0xb8b2a6), sd, 0.35, sd, u, sh + 0.17, tv); if (F) X(s, ring, K.nC, sd * 1.04, 1, sd * 1.04, u, sh - 0.3, tv); if (P && !lite) X(s, cyl, lm(0x4a2e1a), sd + 0.03, 0.1, sd + 0.03, u, sh * 0.55, tv); }
    X(s, box, K.metal, sw + 0.1, 0.12, 0.3, su - 0.05, sh + 0.3, tv); }
  else if (room >= 0.8) X(t, cyl, cm, room, sh, room, tu + tw / 2 + 0.1 + room / 2, sh / 2, tv);
  if (shed) { const sw = Math.min(fw * 0.75, MAXB), sv = hv - 0.75, su = hu - sw / 2, s = body(su, sv, sw, 1.5, 1.5, { c: P ? 0xa8483a : F ? pal.wall[1] : 0x8a949a, h: 2.0 });
    roofOn(s, F ? vaultG : gableG, lm(F ? pal.pale : pal.roof), su, sv, sw + 0.1, 1.8, 1.5, 0.5, true);
    for (const k of [-0.22, 0.22]) K.onFront(s, K.dark, 1.0, 1.1, su + sw * k, 0.55, sv + 0.75);
    beam(t, cyl, K.metal, 0.16, [tu + tw * 0.3, th + 0.2, tv + td / 2], [Math.max(su - sw / 2 + 0.3, tu + tw / 2 + 0.6), 1.9, sv]); }
  else beam(t, cyl, K.metal, 0.16, [tu + tw * 0.3, th, tv + td / 2], [Math.min(hu - 0.3, tu + tw / 2 + 1.0), 0.8, Math.min(hv - 0.2, tv + td / 2 + 1.0)]);
};

B.depot = (K) => { const { P, F, pal, hu, hv, body, X, roofOn, lite, prop } = K, fw = hu * 2, fd = hv * 2;
  const bd = clamp(fd * 0.5, 1.5, 2.6), free = Math.max(0, fd - bd), plat = Math.min(1.4, free * 0.6), ov = Math.max(0, Math.min(0.55, free - plat, plat)), bv = -hv + plat + bd / 2;
  const goods = fw > 10.5, mw = goods ? Math.min(MAXB, fw * 0.6) : Math.min(MAXB, fw - 0.4), mu = -hu + mw / 2 + (goods ? 0 : 0.2);
  const col = K.era === 'stone' ? 0xc88a5a : P ? 0xa8483a : F ? 0xdfe6ee : 0xb8835a, bh = P ? 1.7 : 1.9, rh = F ? 0.7 : 0.9;
  const b = body(mu, bv, mw, bh, bd, { c: col, fac: P ? 'plank' : F ? 'glass' : 'brick', h: bh + rh });
  roofOn(b, F ? vaultG : gableG, lm(F ? pal.pale : pal.roof2), mu, bv, mw + 0.4, bd + 2 * ov, bh, rh, true);
  X(b, box, K.dark, mw + 0.4, 0.06, bd + 2 * ov, mu, bh - 0.02, bv);
  const front = bv + bd / 2, boardC = P ? 0x3a2a1a : F ? 0x1a1e2a : 0x2a4a3a;
  if (K.era === 'stone') carvedSlab(K, b, mw * 0.45, mu, bh + 0.42, front + ov * 0.3); else { X(b, box, lm(boardC), mw * 0.45, 0.42, 0.1, mu, bh + 0.42, front + ov * 0.3); X(b, box, F ? K.nC : bm(P ? 0xe8d8a8 : 0xf0e6c8), mw * 0.36, 0.13, 0.12, mu, bh + 0.42, front + ov * 0.3); } /* the name board */
  for (const k of [-0.3, 0, 0.3]) K.onFront(b, F ? K.dark : lm(P ? 0x4a2e1a : 0x3a2a24), 0.5, 0.95, mu + mw * k, 0.48, front);
  if (!F && !lite) for (const k of [-0.3, 0.3]) X(b, box, lm(P ? pal.stone : 0x8a4a3a), 0.25, 0.7, 0.25, mu + mw * k, bh + rh * 0.6 + 0.2, bv - 0.25);
  if (plat > 0.5) { X(b, box, lm(P ? 0x7a5232 : pal.conc), Math.min(fw, mw + 0.4), 0.25, plat - 0.05, mu, 0.125, -hv + plat / 2); if (!P) X(b, box, bm(F ? CYAN : 0xe8c84a), Math.min(fw, mw + 0.4), 0.02, 0.08, mu, 0.26, -hv + 0.08);
    if (ov > 0.25 && !lite) for (const k of [-0.4, 0, 0.4]) X(b, post, K.dark, 0.1, bh, 0.1, mu + mw * k, bh / 2, bv - bd / 2 - ov + 0.12);
    if (plat >= 0.9) { const add = prop(mu + mw * 0.3, -hv + plat / 2, 0.45, 0.25, true, 'cart'); add(box, lm(P ? 0x7a5232 : 0x5a6a70), 0.9, 0.3, 0.45, 0, 0.55, 0); add(box, lm(P ? 0x8a5a3a : 0x8a6a4a), 0.5, 0.3, 0.35, -0.1, 0.85, 0);
      if (!lite) { const lamp = prop(mu - mw * 0.35, -hv + plat / 2, 0.1, 0.1, false, 'lamp'); lamp(post, K.dark, 0.08, 2.0, 0.08, 0, 1.25, 0); lamp(K.era === 'stone' ? cone : box, bm(P ? 0xffb050 : 0xfff0b0), 0.2, K.era === 'stone' ? 0.35 : 0.25, 0.2, 0, 2.35, 0); } } }
  if (goods) { const gw = Math.min(MAXB, fw - mw - 0.3), gu = hu - gw / 2, gb = body(gu, bv, gw, bh - 0.3, bd, { c: P ? 0x9a948a : F ? pal.wall[1] : 0x7a6a5a, h: bh - 0.3 + 0.7 });
    roofOn(gb, F ? vaultG : gableG, lm(F ? pal.pale : pal.roof), gu, bv, gw + 0.2, bd + 0.3, bh - 0.3, 0.7, true); K.onFront(gb, K.dark, Math.min(2, gw * 0.5), 1.2, gu, 0.6, front); }
};

B.watertower = (K) => { const { P, F, pal, hu, hv, body, X, beam, lite } = K, s = Math.min(hu, hv) * 2;
  const td = clamp(s * 0.8, 1.4, 3.2), sp = td * 0.82, lh = clamp(td * 1.6, 3.4, 4.0), th = td * 0.6, legC = lm(P ? 0x7a6448 : F ? pal.metal : 0x8a949a), tankC = P ? 0x9a7a52 : F ? 0xe8eef4 : 0xdfe3e6;
  const b = body(0, 0, F ? 0.7 : 0.45, lh, F ? 0.7 : 0.45, { c: P ? 0x7a6448 : F ? pal.pale : 0x7a848a, rc: P ? 0x7a6448 : 0x7a848a });
  b.userData.foot = { hw: sp / 2, hd: sp / 2 };
  if (F) { X(b, ball, lm(tankC), td * 1.1, td * 0.95, td * 1.1, 0, lh + td * 0.42, 0); X(b, ring, K.nC, td * 1.25, 1, td * 1.25, 0, lh + td * 0.42, 0); X(b, cone, K.metal, 0.12, 1.0, 0.12, 0, lh + td * 0.9 + 0.4, 0); X(b, ball, K.nM, 0.18, 0.18, 0.18, 0, lh + td * 0.9 + 0.95, 0);
    for (const k of [0.3, 0.65]) X(b, ring, K.nM, 0.9, 1, 0.9, 0, lh * k, 0); b.userData.h = lh + td * 0.9; return; }
  for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam(b, P ? box : post, legC, P ? 0.2 : 0.16, [a * sp / 2, 0, c * sp / 2], [a * sp * 0.36, lh, c * sp * 0.36]);
  for (const y of lite ? [lh * 0.5] : [lh * 0.35, lh * 0.7]) { const k = sp / 2 - (sp / 2 - sp * 0.36) * (y / lh); for (const sg of [-1, 1]) { X(b, box, legC, 2 * k, 0.07, 0.07, 0, y, sg * k); X(b, box, legC, 0.07, 0.07, 2 * k, sg * k, y, 0); } }
  X(b, cyl, K.dark, td + 0.25, 0.08, td + 0.25, 0, lh + 0.04, 0);
  X(b, cyl, lm(tankC), td, th, td, 0, lh + th / 2, 0); X(b, cone, lm(P ? pal.roof : 0xb8c0c4), td * 1.06, td * 0.35, td * 1.06, 0, lh + th + td * 0.175, 0); X(b, ball, K.dark, 0.18, 0.18, 0.18, 0, lh + th + td * 0.36, 0);
  X(b, cyl, lm(P ? 0x7a3a24 : 0x2f5f9a), td + 0.03, P ? 0.08 : 0.32, td + 0.03, 0, lh + th * 0.55, 0); if (P) X(b, cyl, lm(0x7a3a24), td + 0.03, 0.08, td + 0.03, 0, lh + th * 0.2, 0);
  b.userData.h = lh + th + td * 0.35;
};

B.church = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, lite, pick } = K, fw = hu * 2, fd = hv * 2;
  const sep = fd >= 4.0, nw = clamp(fw * 0.6, 1.6, 3.4), tw = clamp(nw * 0.55, 1.0, 1.7), nd = Math.min(MAXB, sep ? fd - tw : fd), nv = sep ? -hv + nd / 2 : 0;
  const wallC = P ? 0xe0d8c8 : F ? 0xe8eef4 : pick([0xd8d0bc, 0xb8a890, 0xa85a44]), wm = lm(wallC), nh = P ? 2.0 : 2.4, rh = F ? 1.3 : 1.7, roofM = lm(F ? pal.pale : P ? pal.roof : 0x3a3a44);
  const n = body(0, nv, nw, nh, nd, { c: wallC, rc: wallC, h: nh + rh });
  roofOn(n, F ? vaultG : gableG, roofM, 0, nv, nw + 0.3, nd + 0.2, nh, rh, false);
  const SG = P ? [0xffb050, 0xe89a3a] : F ? [CYAN, MAGENTA] : [0xd84a8a, 0x4a8ad8, 0xe8b23a], k = clamp(Math.floor(nd / 1.3), 1, lite ? 2 : 4);
  for (let i = 0; i < k; i++) { const v = nv - nd / 2 + nd * (i + 0.5) / k; for (const sg of [-1, 1]) X(n, box, bm(SG[(i + (sg > 0 ? 1 : 0)) % SG.length]), 0.06, nh * 0.55, 0.42, sg * (nw / 2 + 0.03), nh * 0.5, v); }
  const steeple = (b, u, v, base, w) => { X(b, box, wm, w * 0.8, 0.9, w * 0.8, u, base + 0.45, v); X(b, box, K.dark, w * 0.4, 0.5, w * 0.82, u, base + 0.5, v); if (!lite) X(b, box, K.dark, w * 0.82, 0.5, w * 0.4, u, base + 0.5, v);
    const sh = P ? 1.5 : F ? 3.0 : 2.6; X(b, F ? cone : pyr, roofM, w * (F ? 0.5 : 0.85), sh, w * (F ? 0.5 : 0.85), u, base + 0.9 + sh / 2, v);
    if (F) X(b, ring, K.nC, w * 0.9, 1, w * 0.9, u, base + 1.0, v); else { X(b, box, K.dark, 0.05, 0.5, 0.05, u, base + 0.9 + sh + 0.25, v); X(b, box, K.dark, 0.3, 0.05, 0.05, u, base + 0.9 + sh + 0.35, v); } };
  if (sep) { const th = P ? 3.0 : 3.8, tv = hv - tw / 2, t = body(0, tv, tw, th, tw, { c: wallC, rc: wallC, h: th + 0.9 });
    steeple(t, 0, tv, th, tw); X(t, disc, bm(SG[0]), 0.55, 0.55, 0.05, 0, th * 0.7, tv + tw / 2 + 0.02); K.onFront(t, F ? K.dark : lm(P ? 0x6a3a1e : 0x5a2e1a), 0.55, 0.95, 0, 0.48, tv + tw / 2, 0.08); }
  else { steeple(n, 0, nv + nd / 2 - 0.45, nh + rh * 0.3, 0.8); K.onFront(n, F ? K.dark : lm(0x5a2e1a), 0.55, 0.95, 0, 0.48, nv + nd / 2, 0.08); }
};

B.school = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, rim, lite, prop, pick } = K, fw = hu * 2, fd = hv * 2;
  const mw = Math.min(fw, MAXB), md = clamp(fd * (fd > 5 ? 0.5 : 0.8), 1.6, 3.0), mv = -hv + md / 2, front = mv + md / 2;
  const c = P ? 0xa04a3a : F ? pal.wall[0] : 0xa8553e, bh = P ? 1.6 : 2.6, fac = P ? 'plank' : F ? 'glass' : 'panel';
  const b = body(0, mv, mw, bh, md, { c, fac });
  let top = bh; if (P) { roofOn(b, gableG, K.roof, 0, mv, mw + 0.3, md + 0.3, bh, 0.8, true); top = bh + 0.5; b.userData.h = bh + 0.8; } else rim(b, 0, mv, mw, md, bh + 0.02);
  /* the bell cupola */ X(b, box, K.white, 0.75, 0.35, 0.75, 0, top + 0.17, mv); X(b, ball, lm(P ? 0x8a6a2a : 0x9a8a4a), 0.3, 0.3, 0.3, 0, top + 0.6, mv);
  if (!lite) for (const [a, c2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) X(b, box, K.white, 0.07, 0.5, 0.07, a * 0.3, top + 0.6, mv + c2 * 0.3);
  if (F) X(b, dome, lm(pal.pale), 0.85, 0.5, 0.85, 0, top + 0.85, mv); else X(b, pyr, K.roof, 0.95, 0.6, 0.95, 0, top + 1.15, mv);
  K.onFront(b, K.dark, 0.9, 1.0, 0, 0.5, front); K.onFront(b, lm(P ? 0x3a2a1a : 0x2a4a6a), mw * 0.4, 0.3, 0, bh - 0.35, front);
  if (fd - md >= 0.9) { X(b, box, lm(P ? pal.wood : pal.trim), 1.6, 0.1, 0.8, 0, 1.2, front + 0.4); X(b, box, lm(pal.stone), 1.4, 0.12, 0.5, 0, 0.06, front + 0.25); if (!lite) for (const k of [-0.7, 0.7]) X(b, post, K.trim, 0.08, 1.15, 0.08, k, 0.58, front + 0.72); }
  if (fd - md >= 2.6 && fw >= 4) { const ww = clamp(fw * 0.3, 1.8, 3.0), wd = Math.min(MAXB, fd - md - 0.3), wu = hu - ww / 2, wv = hv - wd / 2, gh = P ? 1.4 : 2.0;
    const w = body(wu, wv, ww, gh, wd, { c, fac: P ? 'plank' : 'brick' }); if (F) { roofOn(w, vaultG, lm(pal.pale), wu, wv, ww, wd, gh, 0.8, false); w.userData.h = gh + 0.8; } else { roofOn(w, gableG, K.roof, wu, wv, ww + 0.2, wd + 0.2, gh, 0.6, false); w.userData.h = gh + 0.6; } }
  if (fd - md >= 0.9) { const add = prop(-hu + 0.5, hv - 0.35, 0.15, 0.15, false, 'flagpole'); if (K.era === 'stone') { add(post, lm(LOG), 0.1, 3.0, 0.1, 0, 1.5, 0); add(box, lm(pick([OCHRE, 0x3a6a5a, 0xe0b040])), 0.6, 0.5, 0.03, 0.32, 2.6, 0); add(ball, lm(BONE), 0.24, 0.22, 0.24, 0, 3.1, 0); for (const s of [-1, 1]) add(cone, lm(0xc0443a), 0.06, 0.3, 0.06, s * 0.1, 3.3, 0); }
    else { add(post, K.metal, 0.07, 3.6, 0.07, 0, 1.8, 0); add(box, lm(pick(pal.accent)), 0.7, 0.42, 0.03, 0.36, 3.3, 0); add(ball, K.metal, 0.12, 0.12, 0.12, 0, 3.65, 0); } }
};

B.courthouse = (K) => { const { P, F, pal, hu, hv, body, X, roofOn, rim, lite } = K, fw = hu * 2, fd = hv * 2, S = K.era === 'stone'; /* S: the Stone Age (standing stones, carved suns) */
  const wings = fw >= 9.6, mw = wings ? Math.min(6.4, fw * 0.5) : Math.min(fw, MAXB), port = fd >= 3.6 ? 1.1 : 0, md = Math.min(MAXB, fd - port), mv = -hv + md / 2, front = mv + md / 2;
  const sc = P ? 0xd8ccb0 : F ? 0xe8eef4 : 0xd8d0bc, bh = P ? 3.0 : 3.9, colC = lm(P ? 0xf0e8d8 : F ? pal.white : 0xece6d6), fac = F ? 'glass' : 'brick';
  const b = body(0, mv, mw, bh, md, { c: sc, fac }); rim(b, 0, mv, mw, md, bh + 0.05);
  if (port) { const pv = front + port / 2, pw = Math.min(mw * 0.8, 6), ch = bh - 0.95, nc = clamp(Math.round(pw / 0.75), 4, lite ? 4 : 8);
    X(b, box, lm(pal.stone), pw + 0.4, 0.2, port, 0, 0.1, pv); X(b, box, lm(pal.stone), pw + 0.1, 0.2, port - 0.3, 0, 0.3, pv - 0.15);
    for (let i = 0; i < nc; i++) X(b, S || P ? box : cyl, S ? lm(ROCK[i % 3]) : colC, S ? 0.32 : 0.26, ch, S ? 0.3 : 0.26, -pw / 2 + 0.25 + i * (pw - 0.5) / (nc - 1), 0.4 + ch / 2, pv + port / 2 - 0.35);
    X(b, box, colC, pw + 0.1, 0.35, port - 0.1, 0, 0.4 + ch + 0.17, pv - 0.05); roofOn(b, gableG, colC, 0, pv - 0.05, pw + 0.1, port - 0.1, 0.4 + ch + 0.35, 0.7, false); }
  K.onFront(b, F ? K.dark : lm(P ? 0x5a2e1a : 0x3a2a20), 0.8, 1.3, 0, 0.65, front, 0.08);
  /* the clock tower and its dome: THE landmark */
  const dw = Math.min(1.8, mw * 0.35, md * 0.5), base = bh + 0.12; X(b, box, lm(sc), dw, 1.2, dw, 0, base + 0.6, mv);
  for (const [du, dv, ry] of lite ? [[0, 1, 0]] : [[0, 1, 0], [0, -1, 0], [1, 0, PI / 2], [-1, 0, PI / 2]]) X(b, disc, S ? lm(OCHRE) : bm(P ? 0xffe8b0 : F ? 0xd8f8ff : 0xf4f0e0), dw * 0.55, dw * 0.55, 0.05, du * (dw / 2 + 0.02), base + 0.65, mv + dv * (dw / 2 + 0.02), ry);
  if (P) X(b, pyr, K.roof, dw * 1.05, 1.0, dw * 1.05, 0, base + 1.7, mv);
  else { X(b, dome, lm(F ? 0x1c2a44 : 0x5a9a84), dw, dw * 0.7, dw, 0, base + 1.2, mv); X(b, cyl, lm(sc), 0.3, 0.4, 0.3, 0, base + 1.2 + dw * 0.7 + 0.15, mv); X(b, ball, F ? K.nM : lm(0xd8b04a), 0.2, 0.2, 0.2, 0, base + 1.2 + dw * 0.7 + 0.45, mv); if (F) X(b, ring, K.nC, dw * 1.15, 1, dw * 1.15, 0, base + 1.25, mv); }
  b.userData.h = base + 1.2 + dw * 0.7;
  if (wings) { const ww = Math.min(MAXB, (fw - mw) / 2 - 0.3), wd = Math.min(md * 0.85, MAXB); for (const s of [-1, 1]) { const wu = s * (mw / 2 + 0.3 + ww / 2), w = body(wu, -hv + wd / 2, ww, bh - 0.8, wd, { c: sc, fac }); rim(w, wu, -hv + wd / 2, ww, wd, bh - 0.75); } }
};

B.hospital = (K) => { const { P, F, pal, hu, hv, body, X, roofOn, rim, lite } = K, fw = hu * 2, fd = hv * 2;
  const side = fw >= 5.6, can = fd >= 3.0 ? 0.9 : 0, mw = side ? Math.min(MAXB, fw * 0.58) : Math.min(MAXB, fw), md = Math.min(MAXB, fd - can), mu = side ? -hu + mw / 2 : 0, mv = -hv + md / 2, front = mv + md / 2;
  const c = P ? 0xc8b490 : F ? 0xe8eef4 : 0xe4e0d6, bh = P ? 2.4 : 4.0, fac = P ? 'plank' : F ? 'glass' : 'panel', wh = bm(0xf6f6f2);
  const b = body(mu, mv, mw, bh, md, { c, fac });
  if (P) { roofOn(b, gableG, K.roof, mu, mv, mw + 0.3, md + 0.3, bh, 0.8, true); b.userData.h = bh + 0.8; } else rim(b, mu, mv, mw, md, bh + 0.05);
  const hy = Math.min(bh - 0.6, 2.6);
  if (K.v === 'doctor') { if (!can) { K.onFront(b, lm(0xe0d4b0), 1.0, 0.4, mu, hy, front); K.onFront(b, lm(0x3a2a1a), 0.7, 0.1, mu, hy, front + 0.02); } } /* the Wild West: a doctor's house, its sign hangs under the porch */
  else { /* a big H on a blue board over the door */ K.onFront(b, lm(0x2a5ab8), 0.9, 0.9, mu, hy, front); for (const k of [-0.22, 0.22]) X(b, box, wh, 0.14, 0.62, 0.05, mu + k, hy, front + 0.08); X(b, box, wh, 0.36, 0.13, 0.05, mu, hy, front + 0.08); }
  K.onFront(b, P ? K.lit : bm(F ? 0x8af4ff : 0xcfe4f4), 1.0, 0.95, mu, 0.48, front);
  if (can && K.v === 'doctor') { X(b, box, lm(pal.roof), 2.0, 0.08, can, mu, 1.3, front + can / 2); for (const k of [-0.85, 0.85]) X(b, box, lm(pal.cornice), 0.09, 1.26, 0.09, mu + k, 0.63, front + can - 0.15);
    for (const k of [-0.35, 0.35]) X(b, box, K.dark, 0.03, 0.18, 0.03, mu + k, 1.17, front + can - 0.08); X(b, box, lm(0xe0d4b0), 0.95, 0.36, 0.05, mu, 0.92, front + can - 0.08); X(b, box, lm(0x3a2a1a), 0.66, 0.09, 0.06, mu, 0.94, front + can - 0.08); }
  else if (can) { X(b, box, lm(pal.trim), 2.0, 0.12, can, mu, 1.3, front + can / 2); for (const k of [-0.85, 0.85]) X(b, post, K.metal, 0.1, 1.24, 0.1, mu + k, 0.62, front + can - 0.15); X(b, box, F ? K.nC : K.lit, 1.6, 0.03, 0.1, mu, 1.22, front + can - 0.1); }
  if (K.look.props.helipad) { const hp = Math.min(mw, md) * 0.7; X(b, cyl, lm(0x3a4448), hp, 0.06, hp, mu, bh + 0.03, mv); X(b, ring, F ? K.nC : wh, hp * 0.86, 1, hp * 0.86, mu, bh + 0.08, mv);
    for (const k of [-1, 1]) X(b, box, wh, hp * 0.08, 0.03, hp * 0.42, mu + k * hp * 0.14, bh + 0.08, mv); X(b, box, wh, hp * 0.3, 0.03, hp * 0.08, mu, bh + 0.08, mv); }
  if (side) { const ww = Math.min(MAXB, fw - mw - 0.3), wd = Math.min(MAXB, md * 0.75), wu = hu - ww / 2, wv = -hv + wd / 2, w = body(wu, wv, ww, P ? 1.8 : 2.6, wd, { c, fac });
    if (P) { roofOn(w, gableG, K.roof, wu, wv, ww + 0.2, wd + 0.2, 1.8, 0.6, true); w.userData.h = 2.4; } else rim(w, wu, wv, ww, wd, 2.65);
    if (!lite && fd - wd >= 1) { X(w, box, lm(pal.trim), Math.min(ww * 0.6, 2.4), 0.1, 0.8, wu, 1.6, wv + wd / 2 + 0.4); K.onFront(w, bm(P ? 0xffb050 : F ? MAGENTA : 0xe85a5a), Math.min(ww * 0.5, 2), 0.2, wu, 1.85, wv + wd / 2); } }
};

B.mill = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, lite } = K, fw = hu * 2, fd = hv * 2;
  const wheel = P || r() < 0.5, eng = fw >= 10.4, mw = Math.min(MAXB, eng ? fw - 3.2 : fw - (wheel ? 0.5 : 0)), md = Math.min(MAXB, clamp(fd - 1.0, Math.min(fd, 1.8), 5.0));
  const mu = -hu + mw / 2, mv = hv - md / 2, front = hv, c = P ? 0x9a948a : F ? 0xdfe6ee : 0x9a4a3a, bh = P ? 2.2 : 2.8;
  const b = body(mu, mv, mw, bh, md, { c, fac: F ? 'glass' : P ? 'plank' : 'brick' });
  if (!F && !P && md >= 2.6) { const k = clamp(Math.floor(md / 1.3), 2, 5), tdp = md / k; for (let i = 0; i < k; i++) { const v = mv - md / 2 + tdp * (i + 0.5); X(b, sawG, lm(0x6a7478), tdp, 0.8, mw, mu, bh, v, -PI / 2); if (!lite) X(b, box, i % 2 ? K.lit : lm(0x8ab0c4), mw * 0.94, 0.55, 0.04, mu, bh + 0.4, v + tdp / 2 + 0.01); } b.userData.h = bh + 0.8; }
  else { roofOn(b, F ? vaultG : gableG, lm(F ? pal.pale : pal.roof), mu, mv, mw + 0.2, md + 0.2, bh, F ? 0.8 : 0.9, true); b.userData.h = bh + (F ? 0.8 : 0.9); }
  /* the tall stack, behind the mill when there is room */
  const ch = P ? 6.0 : 7.0, cu = mu + mw / 2 - 0.55, cv = fd - md >= 1.0 ? -hv + 0.5 : mv;
  if (K.era === 'stone') stoneStack(K, b, cu, cv, ch, 0.8); /* (the Stone Age: a smoking chimney of piled rocks) */
  else { X(b, box, lm(P ? 0x6a3a2a : F ? pal.metal : 0x7a3a2a), 0.9, 0.6, 0.9, cu, 0.3, cv); X(b, stackG, lm(P ? 0x8a3e2e : F ? pal.pale : 0x8a3e2e), 0.7, ch, 0.7, cu, ch / 2, cv);
  if (F) for (const y of [ch * 0.6, ch - 0.3]) X(b, ring, K.nC, 0.7, 1, 0.7, cu, y, cv); else X(b, cyl, K.dark, 0.62, 0.3, 0.62, cu, ch - 0.15, cv); }
  if (wheel) { const d = Math.min(2.2, md * 0.8, bh + 0.6), wu = mu + mw / 2 + 0.2, wy = d * 0.45, wv = mv + md * 0.1, wm = lm(P ? 0x5a3e28 : F ? pal.metal : 0x4a3a30);
    X(b, wheelG, wm, d, d, d * 1.5, wu, wy, wv, PI / 2); for (const a of [PI / 4, -PI / 4]) X(b, box, wm, 0.1, d * 0.95, 0.1, wu, wy, wv, 0, a); if (!lite) X(b, cyl, K.dark, 0.25, 0.4, 0.25, wu - 0.05, wy, wv, 0, 0, PI / 2); }
  else { for (let f = 0; f < Math.max(1, Math.floor(bh / 1.1)); f++) K.onFront(b, K.dark, 0.7, 0.8, mu + mw / 2 - 0.8, 0.5 + f * 1.05, front); X(b, box, lm(pal.wood), 0.1, 0.1, 0.6, mu + mw / 2 - 0.8, bh - 0.1, front + 0.3); }
  if (eng) { const ew = Math.min(MAXB, fw - mw - 0.3), ed = Math.min(md, 3), eu = hu - ew / 2, ev = hv - ed / 2, e = body(eu, ev, ew, 2.0, ed, { c, fac: 'brick' });
    roofOn(e, F ? vaultG : gableG, lm(F ? pal.pale : pal.roof), eu, ev, ew + 0.2, ed + 0.2, 2.0, 0.7, false); e.userData.h = 2.7; }
};

B.mall = (K) => { const { P, F, pal, r, hu, hv, body, X, rim, lite, pick } = K, fw = hu * 2, fd = hv * 2;
  if (K.v === 'falseFronts') { /* the Wild West cousin: a row of false-front stores on a boardwalk */
    const n = clamp(Math.floor(fw / 2.5), 1, 8), walk = fd >= 2.6 ? 0.9 : 0.3, sd = Math.min(MAXB, clamp(fd - walk, 1.4, 4)), sv = hv - walk - sd / 2, front = sv + sd / 2;
    let si = 0; for (const [u, sw0] of tiles(-hu, fw, n, 0.2)) { const sw = sw0, h = 1.4 + r() * 0.8, col = pick(pal.wall), ff = 0.6 + r() * 0.5, rl = K.look.roofs, src = rl ? rl[(si++ + n) % rl.length] : undefined;
      const b = body(u, sv, sw, h, sd, { c: col, fac: 'plank', h: h + ff - 0.05, rc: src });
      X(b, box, lm(col), sw, ff, 0.12, u, h + ff / 2 - 0.05, front + 0.06); X(b, box, lm(pal.cornice), sw + 0.06, 0.08, 0.16, u, h + ff, front + 0.06);
      K.onFront(b, lm(pick(pal.accent)), sw * 0.7, 0.3, u, h + ff * 0.45, front + 0.12); K.onFront(b, K.dark, 0.45, 0.8, u - sw * 0.2, 0.4, front); K.onFront(b, K.lit, 0.6, 0.45, u + sw * 0.18, 0.65, front);
      if (walk > 0.5) { X(b, box, lm(pal.cornice), sw + 0.2, 0.07, walk, u, 1.25, front + walk / 2); X(b, box, lm(pal.wood), sw + 0.2, 0.08, walk, u, 0.04, front + walk / 2); if (!lite) for (const k of [-0.45, 0.45]) X(b, box, lm(pal.cornice), 0.07, 1.2, 0.07, u + sw * k, 0.6, front + walk - 0.08); } }
    return; }
  const rows = fd > 6.6 ? 2 : 1, A1 = rows === 2 ? clamp(fd * 0.42, 2.8, 4.5) : fd, bd1 = Math.min(MAXB, A1 - 0.6), v1 = hv - 0.6 - bd1 / 2, front1 = hv - 0.6;
  const walls = F ? pal.wall : [0xc8b8a0, 0xa8b0b8, 0xd8c8a8, 0x8a9aa8, 0xb8a8b8];
  for (const [u, sw] of tiles(-hu, fw, Math.max(1, Math.ceil(fw / 7.0)), 0.3)) { const h = pick([2.2, 2.6, 3.0]), sc = pick(pal.accent), b = body(u, v1, sw, h, bd1, { c: pick(walls) }); rim(b, u, v1, sw, bd1, h + 0.03);
    X(b, box, lm(sc), 0.2, h + 1.5, 1.0, u - sw / 2 + 0.5, (h + 1.5) / 2, front1 - 0.5); X(b, box, F ? K.nC : bm(0xfff0c0), 0.24, 0.12, 1.02, u - sw / 2 + 0.5, h + 1.2, front1 - 0.5); /* a sign fin */
    K.onFront(b, bm(sc), Math.min(sw * 0.5, 3.6), 0.35, u + 0.3, h - 0.45, front1);
    K.onFront(b, bm(F ? 0x8af4ff : 0xcfe4f4), 1.6, 1.2, u + 0.3, 0.6, front1, 0.1); X(b, box, K.trim, 2.2, 0.1, 0.6, u + 0.3, 1.35, front1 + 0.3);
    if (!lite) for (const k of [-0.3, 0.3]) K.onFront(b, K.lit, sw * 0.2, 0.7, u + sw * k + (k > 0 ? 0.3 : 0), 0.7, front1, 0.04); }
  if (rows === 2) { const bd2 = Math.min(MAXB, fd - A1 - 0.4), v2 = -hv + bd2 / 2, front2 = v2 + bd2 / 2;
    for (const [u, sw] of tiles(-hu, fw, Math.ceil(fw / MAXB), 0.3)) { const b = body(u, v2, sw, 3.2, bd2, { c: pick(walls) }); rim(b, u, v2, sw, bd2, 3.23); X(b, box, bm(pick(pal.accent)), Math.min(sw * 0.6, 4), 0.5, 0.08, u, 3.6, front2 - 0.2); } }
};

B.stadium = (K) => { const { P, F, pal, r, hu, hv, body, X, lite, prop, pick } = K, fw = hu * 2, fd = hv * 2;
  const s = clamp(Math.min(fw, fd) * 0.2, 1.1, 2.2), es = s * 0.85, longs = fd >= 2 * s + 1.6, ends = fw >= 2 * es + 3 && longs;
  const seat = F ? [0xdfe6ee, 0x9aa6b8] : P ? [0xc8a878, 0x9a948a] : [pick([0xc83a3a, 0x2f5f9a, 0x3a8a4a]), 0xe8e4d8];
  const stand = (u, v, len, dep, alongU, outer, tall) => { const sw = alongU ? len : dep, sd = alongU ? dep : len, lo = P ? 0.6 : 0.8, step = P ? 0.6 : 0.8;
    const b = body(u, v, sw, lo, sd, { c: P ? 0x8a7a5a : pal.conc, rc: seat[0] }); let top = lo;
    for (let t = 1; t <= (lite ? 1 : 2); t++) { const f = 1 - t / 3, dd = dep * f, off = outer * (dep - dd) / 2; top = lo + t * step; X(b, box, lm(seat[t % 2]), alongU ? len : dd, top, alongU ? dd : len, u + (alongU ? 0 : off), top / 2, v + (alongU ? off : 0)); }
    if (tall && !P) { const cd = dep * 0.55, off = outer * (dep - cd) / 2; X(b, box, lm(F ? pal.pale : pal.metal), alongU ? len : cd, 0.1, alongU ? cd : len, u + (alongU ? 0 : off), top + 0.75, v + (alongU ? off : 0)); top += 0.8;
      if (F) X(b, box, K.nC, alongU ? len : 0.08, 0.08, alongU ? 0.08 : len, u + (alongU ? 0 : outer * (dep / 2)), top - 0.05, v + (alongU ? outer * dep / 2 : 0)); }
    b.userData.h = top; return b; };
  const bodies = [];
  const lenL = Math.min(MAXB, ends ? fw - 2 * (es + 0.2) : fw);
  if (longs) { bodies.push(stand(0, -hv + s / 2, lenL, s, true, -1, true), stand(0, hv - s / 2, lenL, s, true, 1, false)); }
  else bodies.push(stand(0, -hv + Math.min(s, fd * 0.4) / 2, Math.min(MAXB, fw), Math.min(s, fd * 0.4), true, -1, true));
  if (ends) { const lenE = Math.min(MAXB, fd - 2 * (s + 0.2)); for (const sg of [-1, 1]) bodies.push(stand(sg * (hu - es / 2), 0, lenE, es, false, sg, false)); }
  const b0 = bodies[0], pw = Math.max(0.5, fw - 2 * ((ends ? es : 0) + 0.1)), pd = Math.max(0.5, fd - 2 * ((longs ? s : Math.min(s, fd * 0.4)) + 0.1)), pv = longs ? 0 : (-hv + Math.min(s, fd * 0.4) + hv) / 2;
  X(b0, box, lm(P ? 0x8a6a44 : F ? 0x2a4a5a : 0x3f8a3a), pw, 0.04, pd, 0, 0.02, pv); /* the pitch */
  if (K.v !== 'rodeo') { const lc = F ? K.nC : K.white; const wide = pw >= pd; X(b0, box, lc, wide ? 0.06 : pw * 0.92, 0.02, wide ? pd * 0.92 : 0.06, 0, 0.05, pv); if (!lite) { X(b0, ring, lc, Math.min(pd, pw) * 0.3, 1, Math.min(pd, pw) * 0.3, 0, 0.05, pv); for (const sg of [-1, 1]) X(b0, box, lc, wide ? pw * 0.92 : 0.06, 0.02, wide ? 0.06 : pd * 0.92, wide ? 0 : sg * pw * 0.46, 0.05, pv + (wide ? sg * pd * 0.46 : 0)); } }
  if (K.v === 'rodeo') { /* the rodeo arena's rail fence, round the dirt */ for (const [u, v, len, au] of [[0, pv - pd / 2 + 0.1, pw * 0.95, true], [0, pv + pd / 2 - 0.1, pw * 0.95, true], [-pw / 2 + 0.1, pv, pd * 0.95, false], [pw / 2 - 0.1, pv, pd * 0.95, false]]) {
      const add = prop(u, v, au ? len / 2 : 0.08, au ? 0.08 : len / 2, false, 'fence'), fm = lm(0x7a5232);
      for (const y of [0.35, 0.7]) add(box, fm, au ? len : 0.06, 0.07, au ? 0.06 : len, 0, y, 0); if (!lite) for (const k of [-0.5, 0, 0.5]) add(box, fm, 0.09, 0.85, 0.09, au ? k * len : 0, 0.42, au ? 0 : k * len); }
    const fl = bodies[bodies.length - 1]; for (const sg of [-1, 1]) { X(fl, post, K.dark, 0.06, 3.0, 0.06, sg * (hu - 0.2), 1.5, hv - 0.2); X(fl, box, lm(pick(pal.accent)), 0.6, 0.38, 0.03, sg * (hu - 0.2) + 0.3, 2.75, hv - 0.2); }
    return; }
  /* floodlight masts in the four corners, leaning their lamps in */
  if (K.look.props.floodlights) for (const [su, sv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const ob = longs ? bodies[sv < 0 ? 0 : 1] : b0, u = su * (hu - 0.2), v = sv * (hv - 0.2);
    X(ob, post, K.metal, 0.14, 7, 0.14, u, 3.5, v); X(ob, box, bm(F ? 0x8af4ff : 0xfff6d0), 0.9, 0.5, 0.15, u - su * 0.1, 7.0, v - sv * 0.1, Math.atan2(-u, -v), 0.5); }
};

B.campus = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, lite, prop } = K, fw = hu * 2, fd = hv * 2;
  const c = P ? 0xe0d4b0 : F ? pal.wall[0] : 0x9a5a44, fac = P ? 'plank' : F ? 'glass' : 'brick', rm = lm(F ? pal.pale : pal.roof), RG = F ? vaultG : gableG;
  const tw = clamp(Math.min(fw, fd) * 0.18, 1.0, 1.6), bd = clamp(fd * 0.3, 1.4, 2.6), sideW = clamp(fw * 0.22, 1.4, 2.4), bh = P ? 1.8 : 2.4;
  const tu = -hu + tw / 2, tv = -hv + tw / 2, th = P ? 4.0 : 4.6, t = body(tu, tv, tw, th, tw, { c, h: th + 0.8 });
  X(t, box, lm(c), tw * 0.85, 0.8, tw * 0.85, tu, th + 0.4, tv); X(t, disc, (K.era === 'stone' ? lm(OCHRE) : bm(P ? 0xffe8b0 : 0xf4f0e0)), tw * 0.6, tw * 0.6, 0.05, tu, th - 0.55, tv + tw / 2 + 0.02);
  if (!lite) X(t, disc, (K.era === 'stone' ? lm(OCHRE) : bm(P ? 0xffe8b0 : 0xf4f0e0)), tw * 0.6, tw * 0.6, 0.05, tu + tw / 2 + 0.02, th - 0.55, tv, PI / 2);
  if (F) { X(t, dome, lm(pal.pale), tw * 0.85, 0.7, tw * 0.85, tu, th + 0.8, tv); X(t, ring, K.nC, tw * 1.1, 1, tw * 1.1, tu, th, tv); } else X(t, pyr, K.roof, tw, 1.3, tw, tu, th + 1.45, tv);
  const L0 = -hu + tw + 0.3, len = Math.min(MAXB, hu - L0), bu = (L0 + hu) / 2, bv = -hv + bd / 2, bb = body(bu, bv, len, bh, bd, { c, fac, h: bh + 0.8 });
  roofOn(bb, RG, rm, bu, bv, len + 0.2, bd + 0.3, bh, 0.8, true); K.onFront(bb, K.dark, 0.7, 1.0, bu, 0.5, bv + bd / 2); X(bb, box, K.white, 1.4, 0.12, 0.5, bu, 1.2, bv + bd / 2 + 0.25);
  const sv0 = -hv + Math.max(bd, tw) + 0.3, slen = Math.min(MAXB, hv - sv0), sv = sv0 + slen / 2, sides = fd >= 5 && slen >= 1.6 ? (fw >= 6.5 ? [-1, 1] : [1]) : [];
  for (const sg of sides) { const su = sg * (hu - sideW / 2), sb = body(su, sv, sideW, bh - 0.2, slen, { c, fac, h: bh - 0.2 + 0.7 }); roofOn(sb, RG, rm, su, sv, sideW + 0.3, slen + 0.2, bh - 0.2, 0.7, false); }
  const qu0 = sides.includes(-1) ? -hu + sideW + 0.6 : -hu + 0.6, qu1 = sides.includes(1) ? hu - sideW - 0.6 : hu - 0.6, qv0 = sv0 + 0.4, qv1 = hv - 0.4;
  if (!P && qu1 > qu0 && qv1 > qv0) for (let i = 0; i < (lite ? 2 : 4); i++) { const add = prop(qu0 + r() * (qu1 - qu0), qv0 + r() * (qv1 - qv0), 0.3, 0.3, true, 'tree'); add(cyl, lm(0x4a3324), 0.18, 1.0, 0.18, 0, 0.5, 0); add(ball, lm(F ? 0x2f8a7a : 0x2f7a3f), 1.1, 1.0, 1.1, 0, 1.4, 0); }
};

B.market = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, lite, prop, pick } = K, fw = hu * 2, fd = hv * 2;
  const stalls = fd >= 4.2, mw = Math.min(MAXB, fw), md = Math.min(MAXB, stalls ? clamp(fd * 0.6, 2.2, fd - 1.6) : fd), mv = -hv + md / 2, front = mv + md / 2, bh = P ? 1.6 : 1.8;
  const b = body(0, mv, mw, bh, md, { c: P ? 0xb08a5a : F ? pal.wall[0] : 0x4a6a64, fac: P ? 'plank' : 'glass' });
  if (P) { roofOn(b, gableG, K.roof, 0, mv, mw + 0.3, md + 0.3, bh, 0.9, true); X(b, box, K.roof, mw * 0.5, 0.3, 0.6, 0, bh + 0.95, mv); b.userData.h = bh + 1.1; }
  else { const rh = Math.min(md * 0.5, 1.6); roofOn(b, vaultG, lm(F ? pal.pale : 0x8ab0c4), 0, mv, mw + 0.1, md + 0.1, bh, rh, true); b.userData.h = bh + rh;
    const nr = lite ? 2 : clamp(Math.floor(mw / 1.6), 2, 6); for (let i = 0; i < nr; i++) roofOn(b, vaultG, F ? K.nC : lm(0x2a3a40), -mw / 2 + (i + 0.5) * mw / nr, mv, 0.08, md + 0.18, bh - 0.02, rh + 0.06, true); }
  K.onFront(b, K.lit, 1.2, 1.0, 0, 0.5, front); K.onFront(b, lm(P ? 0x3a2a1a : pick(pal.accent)), Math.min(mw * 0.4, 3), 0.3, 0, bh - 0.2, front + 0.02);
  if (stalls) { const n = clamp(Math.floor(fw / 1.7), 1, lite ? 3 : 6), sv = hv - 0.55, awn = P ? [0xc8b48a, 0xa04a3a] : F ? [CYAN, MAGENTA, 0x7a5aff] : [0xc83a3a, 0x2f8a6c, 0x2f5f9a, 0xe8a03a];
    for (const [su] of tiles(-hu, fw, n, 0.2)) { const add = prop(su, sv, 0.55, 0.4, true, 'stall'), c1 = pick(awn);
      add(box, lm(P ? 0x8a6a48 : F ? pal.trim : 0x8a6a4a), 1.0, 0.55, 0.6, 0, 0.275, 0); add(box, lm(pick([0xd84a3a, 0xe8b23a, 0x6aa83a, 0xe86a2a])), 0.8, 0.12, 0.4, 0, 0.61, 0);
      for (let k = 0; k < 3; k++) add(box, lm(k % 2 ? pal.white : c1), 0.37, 0.05, 0.85, -0.37 + k * 0.37, 1.25, 0.02, 0, -0.25);
      if (!lite) for (const k of [-0.5, 0.5]) add(post, K.dark, 0.05, 1.2, 0.05, k, 0.6, -0.3); } }
};

B.docks = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, lite, prop, pick } = K, fw = hu * 2, fd = hv * 2;
  const n = fw >= 5.2 ? Math.max(2, Math.ceil(fw / MAXB)) : 1, quay = fd >= 3.2 ? 0.9 : 0, wd = Math.min(MAXB, fd - quay), wv = -hv + wd / 2, front = wv + wd / 2, bh = P ? 1.8 : 2.4;
  for (const [wu, ww] of tiles(-hu, fw, n, 0.3)) { const col = P ? pick([0x9a948a, 0xa8483a, 0xc8a878]) : F ? pick(pal.wall) : pick([0x6a7a8a, 0x8a5a4a, 0x5a7a6a]), rh = F ? 1.0 : Math.min(1.2, ww * 0.25);
    const b = body(wu, wv, ww, bh, wd, { c: col, h: bh + rh }); roofOn(b, F ? vaultG : gableG, lm(F ? pal.pale : pal.roof), wu, wv, ww + 0.2, wd + 0.2, bh, rh, false);
    const dw = Math.min(ww * 0.55, 3.0), dh = Math.min(bh - 0.3, 2.0); K.onFront(b, K.dark, dw, dh, wu, dh / 2, front); X(b, box, lm(new THREE.Color(col).multiplyScalar(1.25).getHex()), dw * 0.5, dh, 0.08, wu + dw * 0.5, dh / 2, front + 0.1);
    X(b, box, K.metal, dw * 1.55, 0.08, 0.1, wu + dw * 0.25, dh + 0.06, front + 0.1); K.onFront(b, K.lit, 0.5, 0.3, wu, bh + rh * 0.35, front + 0.1);
    if (quay) { X(b, box, lm(P ? 0x6a4a2e : 0x8a8a84), ww + 0.3, 0.25, quay, wu, 0.125, hv - quay / 2);
      if (!lite) { for (const k of [-0.3, 0.3]) { const add = prop(wu + ww * k, hv - 0.2, 0.15, 0.15, true, 'bollard'); add(cyl, K.dark, 0.22, 0.35, 0.22, 0, 0.42, 0); }
        const cr = prop(wu, hv - quay / 2, 0.35, 0.35, true, 'crates'); cr(box, lm(P ? 0x8a6a44 : 0x9a7a4a), 0.6, 0.5, 0.6, 0, 0.5, 0); cr(box, lm(P ? 0x7a5a3a : 0x5a7a9a), 0.45, 0.4, 0.45, 0.05, 0.95, 0); } } }
};

B.port = (K) => { const { P, F, pal, r, hu, hv, body, X, beam, rim, roofOn, lite, prop, pick } = K, fw = hu * 2, fd = hv * 2;
  const ow = clamp(fw * 0.28, 1.6, 3.2), od = clamp(fd * 0.45, 1.4, 3.0), ou = -hu + ow / 2, ov = hv - od / 2, bh = P ? 1.6 : 1.8;
  const b = body(ou, ov, ow, bh, od, { c: P ? 0x9a948a : F ? pal.wall[0] : 0x8a9aa8, fac: P ? 'plank' : F ? 'glass' : 'panel' });
  if (P) { roofOn(b, gableG, K.roof, ou, ov, ow + 0.2, od + 0.2, bh, 0.6, true); b.userData.h = bh + 0.6; } else rim(b, ou, ov, ow, od, bh + 0.05);
  K.onFront(b, K.dark, 0.6, 0.9, ou, 0.45, hv);
  const x0 = -hu + ow + 0.3, cols = []; for (let u = x0 + 1.25; u <= hu - 1.2 && cols.length < 4; u += 3.0) cols.push(u);
  const contC = P ? [0x8a6a44, 0x7a5232, 0x9a7a4a] : F ? [0xdfe6ee, 0x9aa6b8, 0xb4c4dc, 0xd8ccf0] : [0xc84a3a, 0x3a7ac8, 0x3aa86a, 0xe8b23a, 0x8a4ac8, 0xd8d8d0];
  let count = 0; const cap = lite ? 6 : 14;
  for (const u of cols) for (let v = -hv + 0.6; v <= hv - 0.55 && count < cap; v += 1.3) { if (r() < 0.25) continue; count++;
    const add = prop(u, v, 1.25, 0.5, true, P ? 'crates' : 'containers'), k = 1 + ((r() * 3) | 0);
    if (P) { for (let j = 0; j < Math.min(k, 2); j++) add(K.era === 'stone' ? ball : box, lm(pick(contC)), 0.9, 0.85, 0.85, -0.6 + j * 1.0, 0.43, 0); if (k > 1) add(cyl, lm(K.era === 'stone' ? 0xa8603a : 0x6a4a2e), 0.6, 0.8, 0.6, 0.6, 0.4, 0.1); }
    else for (let j = 0; j < k; j++) add(box, lm(pick(contC)), 2.4, 1.0, 0.95, 0, 0.5 + j * 1.02, 0); }
  /* cranes stand in the gaps between the container rows, their girders across the yard */
  const vl = Math.min(hv - 0.3, 2.6), cc = P ? lm(0x5a3e28) : F ? lm(pal.pale) : lm(pick([0xd8642a, 0x3a7ac8, 0xe8b23a])), gaps = cols.length ? cols.map((u) => u - 1.5) : [x0 + 0.2];
  const cranes = gaps.filter((u) => u > -hu + 0.2).slice(0, fw >= 9 ? 2 : 1);
  for (const cu of cranes) { if (P) { X(b, post, cc, 0.18, 4.0, 0.18, cu, 2.0, 0); beam(b, box, cc, 0.12, [cu, 0.6, 0], [cu, 3.6, vl * 0.8]); X(b, box, K.dark, 0.03, 1.4, 0.03, cu, 2.9, vl * 0.8); continue; }
    const ch = 5.2; for (const sv of [-1, 1]) X(b, box, cc, 0.25, ch, 0.25, cu, ch / 2, sv * vl); X(b, box, cc, 0.3, 0.35, 2 * vl + 0.25, cu, ch + 0.17, 0);
    if (!lite) { X(b, box, cc, 0.18, 0.18, 2 * vl, cu, ch * 0.4, 0); X(b, box, K.dark, 0.5, 0.3, 0.6, cu, ch - 0.15, vl * 0.3); X(b, box, K.dark, 0.03, 1.8, 0.03, cu, ch - 1.2, vl * 0.3); }
    X(b, box, lm(0x2a2a30), 0.7, 0.6, 0.7, cu, ch + 0.6, -vl + 0.3); if (F) X(b, box, K.nC, 0.08, 0.08, 2 * vl + 0.25, cu, ch + 0.38, 0); }
};

B.centretower = (K) => { const { P, F, pal, hu, hv, body, X, rim, lite } = K, fw = hu * 2, fd = hv * 2, s = Math.min(fw, fd);
  const ts = clamp(s * 0.42, 1.6, 3.2), th = P ? 5.6 : F ? 10.4 : 10.2, c = P ? 0xc8c0a8 : F ? 0xdfe6ee : 0x4a6a80;
  const t = body(0, 0, ts, th, ts, { c, fac: P ? 'brick' : 'glass' });
  X(t, box, lm(pal.stone), Math.min(s - 0.1, ts + 1.6), 0.35, Math.min(s - 0.1, ts + 1.6), 0, 0.175, 0); K.onFront(t, P ? K.lit : bm(0xcfe4f4), 1.0, 0.9, 0, 0.8, ts / 2);
  if (!lite) for (const [a, b2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) X(t, box, lm(P ? pal.pale : F ? pal.white : 0xc8d0d8), 0.16, th + 0.2, 0.16, a * ts / 2, (th + 0.2) / 2, b2 * ts / 2);
  if (K.v === 'clocktower') { /* the Wild West: a stone clock tower */ X(t, box, lm(c), ts * 0.85, 1.0, ts * 0.85, 0, th + 0.5, 0); for (const [du, dv, ry] of [[0, 1, 0], [1, 0, PI / 2]]) X(t, disc, bm(0xffe8b0), ts * 0.55, ts * 0.55, 0.05, du * (ts * 0.425 + 0.02), th + 0.5, dv * (ts * 0.425 + 0.02), ry);
    X(t, pyr, K.roof, ts, 1.6, ts, 0, th + 1.8, 0); X(t, post, K.dark, 0.05, 1.0, 0.05, 0, th + 3.0, 0); X(t, box, lm(0xa04a3a), 0.5, 0.3, 0.03, 0.27, th + 3.3, 0); t.userData.h = th + 1.0; return; }
  const c2 = lm(F ? pal.white : 0x3a5a70); for (const y of lite ? [th * 0.5] : [th * 0.33, th * 0.66]) X(t, box, F ? K.nM : K.lit, ts + 0.05, 0.08, ts + 0.05, 0, y, 0);
  X(t, box, c2, ts * 0.78, 0.9, ts * 0.78, 0, th + 0.45, 0); X(t, box, F ? K.nC : K.lit, ts * 0.8, 0.12, ts * 0.8, 0, th + 0.75, 0); X(t, box, c2, ts * 0.5, 0.7, ts * 0.5, 0, th + 1.25, 0);
  X(t, cone, K.metal, 0.32, 2.6, 0.32, 0, th + 1.6 + 1.3, 0); X(t, ball, bm(F ? MAGENTA : 0xff3a3a), 0.2, 0.2, 0.2, 0, th + 2.95, 0);
  if (F) for (const y of [th * 0.5, th + 0.2]) X(t, ring, K.nC, ts * 1.35, 1, ts * 1.35, 0, y, 0);
  t.userData.h = th + 1.6;
  if (fw >= 8.6) { const ww = Math.min(MAXB, (fw - ts) / 2 - 0.5), wd = Math.min(MAXB, fd * 0.6); if (ww >= 1.2) for (const sg of [-1, 1]) { const wu = sg * (ts / 2 + 0.4 + ww / 2), wv = -hv + wd / 2, w = body(wu, wv, ww, 3.0, wd, { c: F ? pal.wall[1] : 0x6a7a8a, fac: 'panel' }); rim(w, wu, wv, ww, wd, 3.05); } }
};

B.powerplant = (K) => { const { P, F, pal, hu, hv, body, X, roofOn, rim, lite, prop } = K, fw = hu * 2, fd = hv * 2;
  const yard = fd >= 4.4 ? 1.4 : 0, hd = Math.min(MAXB, fd - yard), bw2 = fw >= 6 ? clamp(fw * 0.28, 2.0, 3.2) : 0, hw = Math.min(MAXB, fw - bw2 - (bw2 ? 0.3 : 0)), hu0 = -hu + hw / 2, hv0 = -hv + hd / 2;
  const c = P ? 0x8a4a34 : F ? pal.wall[0] : 0x8a9aa0, bh = P ? 2.2 : 3.0, hall = body(hu0, hv0, hw, bh, hd, { c, fac: P ? 'brick' : F ? 'glass' : 'panel', h: bh + 0.7 });
  roofOn(hall, F ? vaultG : gableG, lm(F ? pal.pale : pal.roof), hu0, hv0, hw + 0.2, hd + 0.2, bh, 0.7, true); K.onFront(hall, F ? K.nC : K.lit, hw * 0.8, 0.15, hu0, bh - 0.3, hv0 + hd / 2);
  K.onFront(hall, K.dark, Math.min(1.6, hw * 0.3), 1.6, hu0 - hw * 0.25, 0.8, hv0 + hd / 2);
  const stacks = (ob, u, v, spread) => { const n = P ? 1 : 2, sh = P ? 7.5 : 8.0, d = P ? 1.0 : 0.8;
    for (let i = 0; i < n; i++) { const su = n === 2 ? u + (i ? 1 : -1) * spread : u; if (K.era === 'stone') { stoneStack(K, ob, su, v, sh, d); continue; } X(ob, stackG, lm(P ? 0x8a3e2e : F ? pal.pale : 0xd8d8d0), d, sh, d, su, sh / 2, v);
      if (F) for (const y of [sh * 0.55, sh - 0.4]) X(ob, ring, i ? K.nM : K.nC, d * 0.9, 1, d * 0.9, su, y, v); else if (P) X(ob, cyl, K.dark, d * 0.8, 0.3, d * 0.8, su, sh - 0.15, v); else for (const y of lite ? [sh - 0.4] : [sh * 0.62, sh - 0.4]) X(ob, cyl, lm(0xc83a2e), d * 0.78, 0.4, d * 0.78, su, y, v); } };
  if (bw2) { const bu = hu - bw2 / 2, bb = body(bu, hv0, bw2, P ? 2.6 : 3.6, hd, { c: P ? 0x7a3e2e : F ? pal.wall[1] : 0x6a7a80 }); rim(bb, bu, hv0, bw2, hd, (P ? 2.6 : 3.6) + 0.05); stacks(bb, bu, hv0 - hd * 0.15, bw2 * 0.25); }
  else stacks(hall, hu0 + hw * 0.25, hv0 - hd * 0.2, 0.55);
  if (yard) { const n = clamp(Math.floor(fw / 2.2), 1, lite ? 2 : 4), yv = hv - yard / 2;
    for (const [u] of tiles(-hu, fw, n, 0.4)) { const add = prop(u, yv, 0.4, 0.35, true, P ? 'coal' : 'transformer');
      if (P) { add(cone, lm(0x2a2a2a), 1.0, 0.7, 1.0, 0, 0.35, 0); continue; }
      add(box, lm(F ? pal.wall[1] : 0x6a7a74), 0.7, 0.8, 0.6, 0, 0.4, 0); add(box, lm(F ? pal.trim : 0x5a6a64), 0.8, 0.6, 0.12, 0, 0.35, 0); if (!lite) for (let j = -1; j <= 1; j++) add(post, lm(F ? CYAN : 0x8a5a3a), 0.08, 0.35, 0.08, j * 0.22, 0.97, 0); } }
};

B.terminal = (K) => { const { P, F, pal, hu, hv, body, X, roofOn, lite } = K, fw = hu * 2, fd = hv * 2;
  const twr = fw >= 5 ? 1.2 : 0, gw = Math.min(MAXB, fw - (twr ? twr + 0.4 : 0)), gd = Math.min(MAXB, clamp(fd * 0.55, Math.min(1.8, fd - 0.4), fd - 0.8)), gu = -hu + gw / 2, gv = -hv + gd / 2, front = gv + gd / 2;
  const c = P ? 0xc8a878 : F ? pal.wall[0] : 0xc8ccd0, bh = P ? 1.8 : 2.4, b = body(gu, gv, gw, bh, gd, { c, fac: P ? 'plank' : 'glass' });
  if (K.v === 'lookout') { roofOn(b, gableG, K.roof, gu, gv, gw + 0.2, gd + 0.4, bh, 0.9, true); b.userData.h = bh + 0.9; K.onFront(b, K.dark, 1.0, 1.1, gu, 0.55, front); K.onFront(b, lm(0x3a2a1a), gw * 0.4, 0.35, gu, bh - 0.3, front + 0.02); }
  else { K.onFront(b, lm(F ? 0x1c2a44 : 0x3a5a7a), gw * 0.94, bh * 0.8, gu, bh * 0.42, front, 0.08); for (const y of [bh * 0.3, bh * 0.65]) X(b, box, K.lit, gw * 0.92, 0.08, 0.1, gu, y, front + 0.06);
    roofOn(b, vaultG, lm(F ? pal.pale : pal.trim), gu, gv + 0.15, gw + 0.2, gd + 0.6, bh, 0.5, true); b.userData.h = bh + 0.5; if (F) X(b, box, K.nC, gw + 0.2, 0.06, 0.06, gu, bh + 0.02, front + 0.45);
    K.onFront(b, bm(F ? MAGENTA : 0x3a8ad8), Math.min(gw * 0.4, 3), 0.28, gu, bh + 0.25, front + 0.3); }
  if (twr) { const tu = hu - twr / 2 + 0.05, tv = -hv + 0.95, th = P ? 3.6 : 4.6, tsz = twr * 0.75, t = body(tu, tv, tsz, th, tsz, { c: P ? 0x9a948a : F ? pal.pale : 0xd8dcd8, h: th + 0.9 });
    if (K.v === 'lookout') { X(t, box, lm(0x7a5232), twr + 0.3, 0.7, twr + 0.3, tu, th + 0.35, tv); K.onFront(t, K.lit, twr * 0.6, 0.35, tu, th + 0.35, tv + twr / 2 + 0.15); X(t, pyr, K.roof, twr + 0.5, 0.8, twr + 0.5, tu, th + 1.1, tv); return; }
    X(t, box, lm(F ? 0x1c2a44 : 0x2a4a5a), twr + 0.4, 0.8, twr + 0.4, tu, th + 0.4, tv); X(t, box, bm(F ? 0x8af4ff : 0x9fe8d8), twr + 0.44, 0.22, twr + 0.44, tu, th + 0.45, tv);
    X(t, box, K.dark, twr + 0.55, 0.12, twr + 0.55, tu, th + 0.86, tv); X(t, post, K.metal, 0.05, 1.0, 0.05, tu, th + 1.4, tv); X(t, ball, bm(0xff3a3a), 0.14, 0.14, 0.14, tu, th + 1.92, tv); }
};

B.hangar = (K) => { const { P, F, pal, hu, hv, body, X, roofOn, lite } = K, fw = hu * 2, fd = hv * 2;
  const n = fw > 9 ? 2 : 1, sd = Math.min(MAXB, fd);
  for (const [u, sw] of tiles(-hu, fw, n, 0.3)) {
    if (K.v === 'barn') { const rh = Math.min(sw * 0.45, 2.2), b = body(u, 0, sw, 1.4, sd, { c: 0xa8483a, h: 1.4 + rh }); roofOn(b, gambG, K.roof, u, 0, sw + 0.2, sd + 0.2, 1.4, rh, false);
      K.onFront(b, K.dark, sw * 0.5, 1.3, u, 0.65, sd / 2); X(b, box, lm(0xe8dcc0), 0.08, 1.5, 0.05, u, 0.65, sd / 2 + 0.08, 0, 0, 0.6); X(b, box, lm(0xe8dcc0), 0.08, 1.5, 0.05, u, 0.65, sd / 2 + 0.08, 0, 0, -0.6); continue; }
    const wh = 1.1, rh = Math.min(sw * 0.42, 3.0), b = body(u, 0, sw, wh, sd, { c: F ? pal.pale : 0x8a949a, h: wh + rh });
    roofOn(b, vaultG, lm(F ? pal.pale : 0x9aa4a8), u, 0, sw, sd, wh, rh, false);
    if (!lite) for (const k of [-0.35, 0, 0.35]) roofOn(b, vaultG, F ? K.nC : K.dark, u, k * sd, sw + 0.08, 0.1, wh - 0.02, rh + 0.04, false);
    const oh = wh + rh * 0.72; K.onFront(b, lm(0x1a2228), sw * 0.5, oh, u, oh / 2, sd / 2);
    for (const sg of [-1, 1]) X(b, box, lm(F ? pal.white : 0xb8c0c4), sw * 0.26, wh + rh * 0.35, 0.1, u + sg * sw * 0.36, (wh + rh * 0.35) / 2, sd / 2 + 0.08);
    if (F) X(b, box, K.nM, sw, 0.08, 0.08, u, 0.1, sd / 2 + 0.05); }
};

B.gas = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, rim, lite, prop, pick } = K, fw = hu * 2, fd = hv * 2;
  if (K.v === 'livery') { /* the livery stable */ const sw = Math.min(MAXB, Math.max(1.8, fw * 0.6)), sd = Math.min(MAXB, clamp(fd * 0.55, 1.6, 4)), su = -hu + sw / 2, sv = -hv + sd / 2, b = body(su, sv, sw, 1.5, sd, { c: 0x9a948a, fac: 'plank', h: 2.3 });
    roofOn(b, gableG, K.roof, su, sv, sw + 0.2, sd + 0.2, 1.5, 0.8, true); K.onFront(b, K.dark, Math.min(1.4, sw * 0.5), 1.2, su, 0.6, sv + sd / 2); K.onFront(b, lm(0x3a2a1a), sw * 0.5, 0.3, su, 1.75, sv + sd / 2 + 0.12);
    if (fd - sd >= 1.2 && !lite) { for (const [u, v, len, au] of [[hu - 1.0, hv - 0.15, 1.8, true], [hu - 0.1, hv - 1.0, 1.6, false]]) { const add = prop(u, v, au ? 0.9 : 0.08, au ? 0.08 : 0.8, false, 'fence');
        for (const y of [0.35, 0.7]) add(box, lm(0x7a5232), au ? len : 0.06, 0.07, au ? 0.06 : len, 0, y, 0); for (const k of [-0.5, 0.5]) add(box, lm(0x5a3e28), 0.09, 0.85, 0.09, au ? k * len : 0, 0.42, au ? 0 : k * len); }
      const tr = prop(-hu + 0.8, hv - 0.4, 0.5, 0.2, true, 'trough'); tr(box, lm(0x6a4a2e), 1.0, 0.35, 0.4, 0, 0.18, 0); tr(box, lm(0x3a5a6a), 0.9, 0.02, 0.3, 0, 0.36, 0);
      const hb = prop(0.2, hv - 0.5, 0.4, 0.3, true, 'bale'); hb(box, lm(0xd8b84a), 0.8, 0.45, 0.5, 0, 0.23, 0); }
    return; }
  const kw = clamp(fw * 0.3, 1.2, 2.4), kd = clamp(fd * 0.4, 1.1, 2.0), ku = hu - kw / 2, kv = -hv + kd / 2, k = body(ku, kv, kw, 1.4, kd, { c: F ? pal.pale : 0xd8dde0, fac: F ? 'glass' : 'panel' });
  rim(k, ku, kv, kw, kd, 1.45); K.onFront(k, K.lit, Math.min(0.7, kw * 0.4), 0.9, ku, 0.45, kv + kd / 2);
  const cw = Math.min(fw - 0.1, 6.0), cd = Math.min(Math.max(1.4, fd - kd - 0.3), 3.2), cu = fw - cw >= kw ? -hu + cw / 2 : 0, cv = hv - cd / 2, band = F ? K.nC : lm(pick([0xd84a4a, 0x3a8ad8, 0x3ab87a]));
  X(k, box, lm(F ? pal.pale : 0xe8ecee), cw, 0.22, cd, cu, 2.2, cv); X(k, box, band, cw + 0.04, 0.12, cd + 0.04, cu, 2.24, cv); X(k, box, K.lit, cw * 0.8, 0.02, cd * 0.6, cu, 2.08, cv);
  const isl = cw >= 3 ? [-0.28, 0.28] : [0]; for (const s of isl) X(k, post, K.metal, 0.14, 2.1, 0.14, cu + s * cw, 1.05, cv);
  for (const s of isl) for (const dv of lite ? [0.45] : [-0.45, 0.45]) { const add = prop(cu + s * cw, cv + dv, 0.2, 0.15, true, 'pump'); add(box, lm(F ? pal.white : pick(pal.accent)), 0.35, 0.8, 0.25, 0, 0.4, 0); add(box, F ? K.nM : K.lit, 0.22, 0.15, 0.03, 0, 0.62, dv > 0 ? 0.13 : -0.13); }
  if (fw >= 3) { const su = hu - 0.3, sv = hv - 0.3; X(k, post, K.metal, 0.12, 3.6, 0.12, su, 1.8, sv); X(k, box, F ? K.nM : lm(pick(pal.accent)), 0.9, 0.7, 0.1, su - 0.15, 3.5, sv); X(k, box, K.lit, 0.8, 0.18, 0.12, su - 0.15, 3.0, sv); }
};

B.diner = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, lite, pick } = K, fw = hu * 2, fd = hv * 2;
  const dd = clamp(fd * 0.42, 1.3, 2.2), dw = Math.min(MAXB, Math.max(1.6, fw - 1.0)), du = -hu + dw / 2, dv = fd > dd + 1.0 ? -hv + dd / 2 + 0.2 : 0, front = dv + dd / 2, bh = 1.5;
  if (K.v === 'chuckhouse') { /* a chuck house with a false front */ const b = body(du, dv, dw, 1.4, dd, { c: pick(pal.wall), fac: 'plank', h: 2.2 }); roofOn(b, gableG, K.roof, du, dv, dw + 0.2, dd + 0.2, 1.4, 0.6, true);
    X(b, box, lm(pal.wall[2]), dw, 0.8, 0.12, du, 1.75, front + 0.06); K.onFront(b, lm(0x3a2a1a), dw * 0.6, 0.35, du, 1.8, front + 0.12); K.onFront(b, K.dark, 0.45, 0.85, du, 0.43, front); K.onFront(b, K.lit, dw * 0.6, 0.35, du, 0.8, front, 0.04); return; }
  const c = F ? pal.pale : pick([0xd8dde0, 0xe8e0c8]), band = F ? K.nM : lm(pick([0xc83a3a, 0x2aa8a8, 0x3a6ac8])), round = !lite && dw > dd + 0.6, bx = round ? dw - dd : dw;
  const b = body(du, dv, bx, bh, dd, { c, rc: c, h: bh + 0.12 }); const cm = lm(c);
  if (round) for (const sg of [-1, 1]) { X(b, cyl, cm, dd, bh, dd, du + sg * bx / 2, bh / 2, dv); X(b, cyl, band, dd + 0.02, 0.18, dd + 0.02, du + sg * bx / 2, 0.45, dv); }
  X(b, box, band, bx + 0.02, 0.18, dd + 0.02, du, 0.45, dv); X(b, box, band, bx + 0.02, 0.12, dd + 0.02, du, bh - 0.06, dv); X(b, box, K.lit, bx * 0.9, 0.5, 0.06, du, 0.95, front + 0.03);
  if (fd - dd >= 0.7) { X(b, box, cm, 0.9, 1.2, 0.5, du, 0.6, front + 0.25); K.onFront(b, K.lit, 0.5, 0.8, du, 0.4, front + 0.5); }
  if (!lite) X(b, box, K.metal, 0.6, 0.3, 0.5, du + bx * 0.25, bh + 0.15, dv);
  const su = Math.min(hu - 0.35, du + dw / 2 + 0.5), sv = front, signC = F ? lm(0x1a1e2a) : lm(pick([0xc83a3a, 0x2f5f9a, 0xe8a03a]));
  X(b, post, K.metal, 0.14, 3.8, 0.14, su, 1.9, sv); X(b, box, signC, 1.2, 0.8, 0.12, su - 0.2, 3.6, sv); X(b, box, F ? K.nC : K.lit, 1.3, 0.08, 0.14, su - 0.2, 4.04, sv); X(b, box, F ? K.nC : K.lit, 1.3, 0.08, 0.14, su - 0.2, 3.16, sv); X(b, box, bm(F ? MAGENTA : 0xfff6d0), 0.9, 0.2, 0.14, su - 0.2, 3.6, sv);
};

B.motel = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, lite, pick } = K, fw = hu * 2, fd = hv * 2;
  const fl = P || (fd >= 4 && r() < 0.5) ? 2 : 1, rd = clamp(fd * 0.35, 1.3, 2.2), off = fw >= 5 && fd >= 2.6 ? 1.8 : 0, rw = Math.min(MAXB, fw - (off ? off + 0.3 : 0)), ru = -hu + rw / 2, rv = -hv + rd / 2, front = rv + rd / 2, bh = fl === 2 ? 2.3 : 1.3;
  const c = P ? 0xc8a878 : F ? pal.pale : pick([0xe8d8b8, 0xd8c8a8, 0xc8d8d0]), doorC = P ? [0x5a2e1a] : F ? [0x1a1e2a] : [0xc83a3a, 0x2f8a6c, 0x2f5f9a, 0xe8a03a];
  const b = body(ru, rv, rw, bh, rd, { c, fac: P ? 'plank' : null, h: bh + 0.1 }); const ovd = Math.min(0.5, fd - rd - 0.1);
  if (P) { roofOn(b, gableG, K.roof, ru, rv, rw + 0.2, rd + 0.2, bh, 0.6, true); b.userData.h = bh + 0.6; } else { X(b, box, lm(pal.trim), rw + 0.2, 0.1, rd + ovd, ru, bh + 0.05, rv + ovd / 2); X(b, box, F ? K.nC : lm(pick([0x2f8a6c, 0xc83a3a, 0x2f5f9a, 0xe8a03a])), rw + 0.22, 0.2, 0.06, ru, bh, front + ovd); }
  if (!lite && ovd > 0.4) for (const k of [-0.45, 0, 0.45]) X(b, post, K.metal, 0.07, bh, 0.07, ru + rw * k, bh / 2, front + ovd - 0.1);
  const nr = clamp(Math.floor(rw / 1.1), 1, 7);
  for (let f = 0; f < fl; f++) { if (lite) { K.onFront(b, K.lit, rw * 0.9, 0.3, ru, f * 1.1 + 0.6, front); continue; }
    for (let i = 0; i < nr; i++) { const u = ru - rw / 2 + (i + 0.5) * rw / nr; K.onFront(b, lm(pick(doorC)), 0.32, 0.75, u - 0.2, f * 1.1 + 0.38, front); K.onFront(b, r() < 0.6 ? K.lit : K.win, 0.34, 0.3, u + 0.2, f * 1.1 + 0.6, front); } }
  if (fl === 2 && ovd > 0.4) { X(b, box, lm(pal.trim), rw, 0.08, ovd - 0.1, ru, 1.15, front + (ovd - 0.1) / 2); X(b, box, K.metal, rw, 0.06, 0.04, ru, 1.6, front + ovd - 0.12); }
  if (fd >= 5.5) { const ws = front + Math.max(ovd, 0.3) + 0.3, wd = Math.min(MAXB, hv - ws), wu = -hu + rd / 2, wv = ws + wd / 2; if (wd >= 1.5) { const w = body(wu, wv, rd, bh, wd, { c, h: bh + 0.1 }); X(w, box, lm(pal.trim), rd + 0.2, 0.1, wd + 0.1, wu, bh + 0.05, wv);
    for (let i = 0; i < clamp(Math.floor(wd / 1.1), 1, lite ? 2 : 5); i++) X(w, box, lm(pick(doorC)), 0.06, 0.75, 0.32, wu + rd / 2 + 0.03, 0.38, wv - wd / 2 + 0.55 + i * 1.1); } }
  const sb = off ? (() => { const ou = hu - off / 2, ov = hv - 0.8, o = body(ou, ov, off, 1.3, 1.4, { c: F ? pal.wall[1] : pick(pal.accent) }); K.onFront(o, K.lit, 0.8, 0.6, ou, 0.7, ov + 0.7); return [o, ou, ov, 1.3]; })() : [b, ru + rw / 2 - 0.4, rv, bh];
  const [o, ou, ov, oh] = sb, signC = F ? lm(0x1a1e2a) : lm(pick([0x2f8a6c, 0xc83a3a, 0x2f5f9a]));
  if (K.era === 'stone') { X(o, post, lm(LOG), 0.12, 2.0, 0.12, ou, oh + 1.0, ov); carvedSlab(K, o, 1.3, ou, oh + 2.0, ov); X(o, post, lm(LOG), 0.06, 0.3, 0.06, ou + 0.75, oh + 2.05, ov); X(o, cone, bm(FLAME), 0.16, 0.3, 0.16, ou + 0.75, oh + 2.35, ov); return; } /* (the Stone Age: a carved slab on a log, a torch) */
  if (K.look.props.sign === 'board') { X(o, box, lm(pal.cornice), 0.1, 2.2, 0.1, ou, oh + 1.1, ov); X(o, box, lm(0xe0d4b0), 1.4, 0.6, 0.08, ou, oh + 2.0, ov); X(o, box, lm(0x3a2a1a), 1.0, 0.14, 0.1, ou, oh + 2.0, ov); X(o, box, K.lit, 0.15, 0.2, 0.15, ou + 0.8, oh + 2.3, ov); return; }
  X(o, post, K.metal, 0.12, 3.0, 0.12, ou, oh + 1.5, ov); X(o, box, signC, 1.4, 0.8, 0.12, ou, oh + 3.2, ov); X(o, box, F ? K.nC : K.lit, 0.9, 0.14, 0.14, ou + 0.35, oh + 2.6, ov, 0, 0, 0.5); X(o, box, bm(F ? MAGENTA : 0xff5a7a), 0.9, 0.15, 0.14, ou, oh + 2.3, ov);
};

B.cinema = (K) => { const { P, F, pal, r, hu, hv, body, X, rim, lite, pick } = K, fw = hu * 2, fd = hv * 2;
  const md = Math.min(0.9, Math.max(0.3, fd - 1.6)), cw = Math.min(MAXB, fw), cd = Math.min(MAXB, fd - md), cv = -hv + cd / 2, front = cv + cd / 2;
  if (K.v === 'opera') { /* the opera house / saloon front */ const col = pick([0xa8483a, 0xe0d4b0, 0x6a8a7a]), b = body(0, cv, cw, 2.6, cd, { c: col, fac: 'plank', h: 3.4 }); const cm = lm(col);
    X(b, box, cm, cw, 1.0, 0.14, 0, 3.05, front + 0.07); X(b, box, cm, cw * 0.5, 0.5, 0.14, 0, 3.8, front + 0.07); X(b, box, lm(pal.cornice), cw + 0.06, 0.08, 0.2, 0, 3.55, front + 0.07);
    K.onFront(b, lm(0x3a2a1a), cw * 0.6, 0.4, 0, 3.0, front + 0.14); X(b, box, lm(pal.cornice), cw * 0.8, 0.08, md - 0.05, 0, 1.4, front + md / 2); if (!lite) X(b, box, lm(pal.cornice), cw * 0.8, 0.3, 0.05, 0, 1.6, front + md - 0.05);
    K.onFront(b, K.lit, cw * 0.7, 0.4, 0, 2.0, front); K.onFront(b, K.lit, 1.2, 1.0, 0, 0.5, front); return; }
  const c = F ? pal.pale : pick([0x6a4a5a, 0x5a4a6a, 0x7a5a4a]), bh = 3.3, b = body(0, cv, cw, bh, cd, { c });
  if (F) { X(b, dome, lm(pal.white), cw * 0.6, 1.0, cd * 0.6, 0, bh, cv); b.userData.h = bh + 1.0; } rim(b, 0, cv, cw, cd, bh + 0.03);
  if (!lite) for (const k of [-0.42, 0.42]) K.onFront(b, lm(new THREE.Color(c).multiplyScalar(0.75).getHex()), 0.3, bh, cw * k, bh / 2, front, 0.1);
  const mw = Math.min(cw * 0.75, 4.2), yel = bm(F ? CYAN : 0xffe27a);
  X(b, box, lm(0x2a2a30), mw, 0.6, md, 0, 2.0, front + md / 2); X(b, box, yel, mw + 0.06, 0.1, md + 0.04, 0, 2.32, front + md / 2); X(b, box, yel, mw + 0.06, 0.1, md + 0.04, 0, 1.68, front + md / 2);
  X(b, box, bm(0xf4f0e0), mw * 0.85, 0.32, 0.04, 0, 2.0, front + md + 0.02);
  const bc = F ? K.nM : lm(pick([0xc83a3a, 0x3a6ac8, 0xd8a03a])); X(b, box, bc, 0.3, 2.6, Math.min(0.9, md), 0, 3.6, front + md / 2); X(b, box, yel, 0.34, 2.7, 0.08, 0, 3.6, front + md - 0.02); for (const sg of [-1, 1]) X(b, box, yel, 0.04, 2.3, Math.min(0.7, md - 0.1), sg * 0.17, 3.6, front + md / 2);
  K.onFront(b, K.lit, mw * 0.6, 1.1, 0, 0.55, front); if (!lite) for (const sg of [-1, 1]) K.onFront(b, bm(pick([0xd84a8a, 0x3a8ad8, 0xe8b23a])), 0.4, 0.6, sg * (mw / 2 + 0.4), 0.9, front);
};

B.warehouse = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, lite, prop, pick } = K, fw = hu * 2, fd = hv * 2;
  const dock = fd >= 3.2 ? 0.8 : 0, n = Math.ceil(fw / MAXB), wd = Math.min(MAXB, fd - dock), wv = -hv + wd / 2, front = wv + wd / 2, bh = P ? 1.8 : 2.4;
  for (const [wu, ww] of tiles(-hu, fw, n, 0.3)) { const c = P ? pick(pal.wall) : F ? pick(pal.wall) : pick([0x7a8a8c, 0x8a8478, 0x6a7a84, 0x9a948a]), rh = F ? 0.8 : Math.min(0.6, wd * 0.15);
    const b = body(wu, wv, ww, bh, wd, { c, h: bh + rh, fac: P ? 'plank' : null }); roofOn(b, F ? vaultG : gableG, lm(F ? pal.pale : P ? pal.roof : 0x5a6a70), wu, wv, ww + 0.15, wd + 0.15, bh, rh, true);
    const nd = clamp(Math.floor(ww / 2.0), 1, lite ? 2 : 4), y0 = dock ? 0.5 : 0;
    for (let j = 0; j < nd; j++) { const u = wu - ww / 2 + (j + 0.5) * ww / nd; K.onFront(b, lm(P ? 0x5a3e28 : 0xa8b0b4), 1.2, 1.4, u, y0 + 0.7, front); X(b, box, F ? K.nC : K.dark, 1.3, 0.12, 0.1, u, y0 + 1.46, front + 0.05); }
    if (dock) { X(b, box, lm(P ? 0x6a4a2e : 0x8a8a84), ww - 0.1, 0.5, dock, wu, 0.25, front + dock / 2);
      if (!lite) { const add = prop(wu + ww * 0.25, front + dock / 2, 0.4, 0.3, true, 'pallets'); add(box, lm(F ? pal.trim : 0x8a6a44), 0.8, 0.15, 0.6, 0, 0.58, 0); add(box, lm(pick([0x3a7ac8, 0xd8d8d0, 0xc84a3a])), 0.7, 0.5, 0.5, 0, 0.9, 0); } } }
};

B.farm = (K) => { const { P, F, pal, r, hu, hv, body, X, roofOn, lite, prop, pick } = K, fw = hu * 2, fd = hv * 2;
  const hasHouse = fw >= 5.2 && fd >= 3.6, bw = Math.min(MAXB, clamp(fw * (hasHouse ? 0.45 : 0.6), Math.min(1.8, fw), 4.2)), bd = Math.min(MAXB, clamp(fd * 0.7, Math.min(2.0, fd), 5.0)), bu = -hu + bw / 2, bv = -hv + bd / 2, bh = 1.6, front = bv + bd / 2;
  const red = F ? pal.wall[0] : P ? 0xa8483a : 0xa83a2e, rh = Math.min(bw * 0.55, 2.0), b = body(bu, bv, bw, bh, bd, { c: red, rc: red, h: bh + rh });
  roofOn(b, F ? vaultG : gambG, lm(F ? pal.pale : P ? pal.roof : 0x4a4a50), bu, bv, bw + 0.2, bd + 0.2, bh, rh, false);
  const trimW = F ? K.nC : lm(0xf0ece0); X(b, box, trimW, bw * 0.45 + 0.12, 1.32, 0.04, bu, 0.62, front + 0.02); K.onFront(b, lm(P ? 0x5a2a20 : F ? 0x1a2238 : 0x7a2a20), bw * 0.45, 1.2, bu, 0.6, front + 0.03);
  if (!F) for (const a of [0.7, -0.7]) X(b, box, trimW, 0.07, Math.hypot(bw * 0.45, 1.2) * 0.95, 0.04, bu, 0.6, front + 0.1, 0, 0, a);
  K.onFront(b, K.dark, 0.5, 0.45, bu, bh + 0.45, front + 0.1);
  if (K.look.props.farmTower === 'windmill' && fw - bw >= 1.4) { /* a windmill pump in place of the silo */ const su = bu + bw / 2 + 0.7, sv = -hv + 0.7, wm = lm(0x8a7a5a);
    for (const [a, c2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.beam(b, box, wm, 0.08, [su + a * 0.45, 0, sv + c2 * 0.45], [su + a * 0.1, 3.3, sv + c2 * 0.1]);
    X(b, box, lm(0x5a5048), 0.3, 0.3, 0.4, su, 3.4, sv); X(b, disc, lm(0xd8d0c0), 1.4, 1.4, 0.05, su, 3.45, sv + 0.25); X(b, disc, K.dark, 0.3, 0.3, 0.07, su, 3.45, sv + 0.27); X(b, box, lm(0xa8483a), 0.05, 0.45, 0.7, su, 3.45, sv - 0.45); }
  else if (fw - bw >= 1.4) { const su = bu + bw / 2 + 0.7, sv = -hv + 0.7; X(b, cyl, lm(F ? pal.pale : P ? 0x7a5232 : 0xb8bcc0), 1.1, 3.6, 1.1, su, 1.8, sv); X(b, dome, lm(F ? pal.white : 0x8a949a), 1.12, 0.55, 1.12, su, 3.6, sv); if (F) X(b, ring, K.nC, 1.2, 1, 1.2, su, 3.0, sv); }
  if (hasHouse) { const hw2 = 2.0, hd2 = 1.7, hu2 = hu - hw2 / 2, hv2 = hv - hd2 / 2 - 0.45, hc = P ? 0xc8b490 : F ? pal.pale : pick([0xe8e0c8, 0xd8d4c8, 0xe8d54a]);
    const h = body(hu2, hv2, hw2, 1.4, hd2, { c: hc, fac: P ? 'plank' : null, h: 2.2 }); roofOn(h, F ? vaultG : gableG, lm(F ? pal.pale : P ? pal.roof : 0x4a3324), hu2, hv2, hw2 + 0.3, hd2 + 0.3, 1.4, 0.8, true);
    K.onFront(h, K.dark, 0.4, 0.8, hu2 - 0.4, 0.4, hv2 + hd2 / 2); K.onFront(h, K.lit, 0.45, 0.35, hu2 + 0.45, 0.8, hv2 + hd2 / 2);
    if (!lite) { X(h, box, lm(pal.trim), 1.2, 0.06, 0.45, hu2 - 0.3, 1.05, hv2 + hd2 / 2 + 0.22); X(h, box, lm(P ? pal.stone : 0x8a4a3a), 0.25, 0.6, 0.25, hu2 + 0.6, 2.0, hv2 - 0.2); } }
  if (fd - bd >= 1.2) for (let i = 0; i < (lite ? 1 : 3); i++) { const add = prop(bu - bw / 2 + 0.5 + i * Math.min(1.0, (bw - 0.5) / 2), front + 0.6, 0.45, 0.35, true, 'bale'); add(cyl, lm(0xd8b84a), 0.8, 0.9, 0.8, 0, 0.4, 0, 0, 0, PI / 2); }
};

/* =====================================================================================================================
   OPEN-GROUND DRESSING (not solid): only what stands up; the ground itself is painted elsewhere
   ===================================================================================================================== */
B.pitch = (K) => { const { P, F, pal, r, hu, hv, lite, prop } = K, long = hu >= hv, L2 = (long ? hu : hv) - 0.3, S2 = long ? hv : hu;
  const at2 = (a, b) => (long ? [a, b] : [b, a]), so = (k) => (long ? [0, k] : [k, 0]), pc = P ? lm(0x7a5232) : F ? K.nC : lm(0xf4f4f4), rugby = !P && r() < 0.3, gw = Math.min(2.4, S2 * 1.6);
  for (const sg of [-1, 1]) { const [u, v] = at2(sg * L2, 0), add = prop(u, v, long ? 0.15 : gw / 2, long ? gw / 2 : 0.15, false, 'goal'), ph = rugby ? 2.6 : 1.0, cb = rugby ? 0.9 : 1.0;
    for (const k of [-gw / 2, gw / 2]) { const [a, b] = so(k); add(box, pc, 0.14, ph, 0.14, a, ph / 2, b); }
    add(box, pc, long ? 0.14 : gw, 0.14, long ? gw : 0.14, 0, cb, 0); if (!rugby && !lite) { add(box, lm(P ? 0x8a7a5a : 0xc8d0d0), long ? 0.4 : gw, 0.9, long ? gw : 0.4, long ? sg * 0.22 : 0, 0.45, long ? 0 : sg * 0.22); } }
  if (S2 >= 2.0) { const len = Math.min(4, L2), [u, v] = at2(0, -S2 + 0.45), add = prop(u, v, long ? len / 2 : 0.45, long ? 0.45 : len / 2, true, 'bleacher');
    for (let t = 0; t < (lite ? 2 : 3); t++) { const off = -0.3 + t * 0.3; add(box, lm(P ? 0x7a5232 : F ? pal.wall[1] : 0x8a949a), long ? len : 0.33, 0.3 * (t + 1), long ? 0.33 : len, long ? 0 : -off, 0.15 * (t + 1), long ? -off : 0); } }
};

B.golf = (K) => { const { P, F, pal, r, hu, hv, lite, prop, pick } = K, n = clamp(Math.round(hu * hv * 4 / 30), 1, 5);
  for (let i = 0; i < n; i++) { const add = prop((r() * 2 - 1) * (hu - 0.4), (r() * 2 - 1) * (hv - 0.4), 0.1, 0.1, false, 'flag'); add(post, lm(0xf4f4f4), 0.05, 1.6, 0.05, 0, 0.8, 0); add(box, F ? K.nM : lm(pick([0xd84a4a, 0xe8b23a])), 0.45, 0.28, 0.02, 0.23, 1.45, 0); add(cyl, K.dark, 0.3, 0.02, 0.3, 0, 0.01, 0); }
  for (let i = 0; i < clamp(Math.round(n * 0.8), 1, lite ? 2 : 4); i++) { const add = prop((r() * 2 - 1) * (hu - 0.5), (r() * 2 - 1) * (hv - 0.5), 0.45, 0.45, true, 'bush'); add(ball, lm(P ? 0x6a6a34 : 0x2f7a3f), 0.9, 0.7, 0.9, 0, 0.35, 0); if (!lite) add(ball, lm(P ? 0x7a7a3a : 0x3f9a4a), 0.6, 0.5, 0.6, 0.3, 0.4, 0.15); }
};

B.cemetery = (K) => { const { P, F, pal, r, hu, hv, lite, prop, pick } = K, gate = hv >= 1.1 && hu >= 1.1, vTop = gate ? hv - 1.0 : hv - 0.2, cap = lite ? 12 : 28;
  const nc = clamp(Math.floor((2 * hu - 0.3) / 0.9), 1, 8), u0 = -(nc - 1) * 0.45, trees = !lite && hu >= 1.6 && gate; let count = 0;
  for (let v = -hv + 0.35; v <= vTop && count < cap; v += 1.2) for (let i = 0; i < nc && count < cap; i++) { if (r() < 0.15) continue; const u = u0 + i * 0.9; if (trees && v > hv - 1.5 && Math.abs(u) > hu - 0.9) continue; count++;
    const add = prop(u, v, 0.22, 0.08, false, 'headstone');
    if (P) { const wm = lm(0x7a5232); add(box, wm, 0.07, 0.6, 0.06, 0, 0.3, 0); add(box, wm, 0.32, 0.07, 0.06, 0, 0.42, 0); }
    else if (F) add(box, bm(pick([0x8af4ff, 0xd8ccf0, 0xc8f0e8])), 0.3, 0.45, 0.08, 0, 0.23, 0);
    else { const h = 0.45 + r() * 0.25; if (r() < 0.8) add(box, lm(pick([0x9a9a94, 0x8a8a88, 0xb0aca4])), 0.4, h, 0.12, 0, h / 2, 0); else { add(box, lm(0xb0aca4), 0.18, h + 0.4, 0.18, 0, (h + 0.4) / 2, 0); add(pyr, lm(0xb0aca4), 0.18, 0.2, 0.18, 0, h + 0.5, 0); } } }
  if (gate) { const add = prop(0, hv - 0.25, 1.0, 0.15, false, 'gate'), gm = lm(P ? 0x5a3e28 : F ? pal.metal : 0x8a8478); for (const k of [-0.85, 0.85]) add(box, gm, 0.22, 1.5, 0.22, k, 0.75, 0);
    if (P) { add(box, gm, 2.0, 0.15, 0.15, 0, 1.55, 0); add(box, lm(0x3a2a1a), 1.0, 0.3, 0.05, 0, 1.3, 0); } else add(archG, F ? K.nC : lm(0x3a3a40), 1.7, 1.0, 1.0, 0, 1.45, 0); }
  if (trees) for (const sg of [-1, 1]) { const add = prop(sg * (hu - 0.45), hv - 0.5, 0.3, 0.3, true, 'tree'); add(cyl, lm(0x4a3324), 0.15, 0.6, 0.15, 0, 0.3, 0); add(cone, lm(P ? 0x5a5a2a : 0x1f5a2f), 0.7, 2.2, 0.7, 0, 1.6, 0); }
};

B.carpark = (K) => { const { P, F, pal, hu, hv, lite, prop } = K, nx = Math.max(1, Math.round(2 * hu / 4.5)), nz = Math.max(1, Math.round(2 * hv / 4.5)), cap = lite ? 6 : 12; let count = 0;
  const pos = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) pos.push([-hu + (i + 0.5) * 2 * hu / nx, -hv + (j + 0.5) * 2 * hv / nz]);
  for (const [u, v] of pos) { if (count++ >= cap) break;
    if (K.look.props.carparkPost === 'hitchrail') { const add = prop(u, v, 0.7, 0.1, true, 'hitchrail'), wm = lm(0x7a5232); for (const k of [-0.6, 0.6]) add(box, wm, 0.1, 0.9, 0.1, k, 0.45, 0); add(box, wm, 1.4, 0.08, 0.08, 0, 0.8, 0); continue; }
    const add = prop(u, v, 0.15, 0.15, true, 'lamp'); add(post, K.metal, 0.1, 3.2, 0.1, 0, 1.6, 0); add(box, K.metal, 0.7, 0.06, 0.06, 0.3, 3.15, 0); add(box, bm(F ? 0x8af4ff : 0xfff0b0), 0.3, 0.08, 0.18, 0.62, 3.1, 0); if (F) add(ring, K.nM, 0.3, 1, 0.3, 0, 2.6, 0); }
  if (K.look.props.trolleys && hu * hv >= 9) { const [lu, lv] = pos[0], u = nx >= 2 ? lu + hu / nx : lu, v = nx >= 2 ? lv : Math.min(hv - 0.5, lv + 1.2), add = prop(u, v, 0.8, 0.35, true, 'trolleys');
    add(box, lm(F ? pal.wall[1] : 0x3a6a9a), 1.6, 0.06, 0.7, 0, 1.2, 0); for (const k of [-0.75, 0.75]) add(post, K.metal, 0.05, 1.2, 0.05, k, 0.6, -0.3); add(box, K.metal, 1.6, 0.05, 0.05, 0, 0.5, -0.32); add(box, lm(0x9aa4a8), 1.2, 0.45, 0.45, 0, 0.3, 0); }
};

B.runway = (K) => { const { P, F, pal, r, hu, hv, lite, prop, pick, place } = K, long = hu >= hv, L2 = long ? hu : hv, S2 = long ? hv : hu, at2 = (a, b) => (long ? [a, b] : [b, a]);
  if (K.v === 'balloons') { /* a balloon field */ for (const sg of L2 > 6 ? [-1, 1] : [0]) { const [u, v] = at2(sg * L2 * 0.5, 0), add = prop(u, v, 0.6, 0.6, true, 'balloon');
      add(ball, lm(pick([0xc83a3a, 0xe8b23a, 0x3a7ac8])), 2.0, 2.3, 2.0, 0, 3.4, 0); add(cyl, lm(0xf0e6c8), 1.9, 0.35, 1.9, 0, 3.0, 0); add(box, lm(0x7a5232), 0.6, 0.45, 0.6, 0, 0.22, 0); if (!lite) for (const k of [-0.25, 0.25]) add(box, K.dark, 0.03, 1.9, 0.03, k, 1.4, 0); } }
  else { const step = lite ? 5 : 2.6; let n = 0;
    for (let a = -L2 + 0.3; a <= L2 - 0.3 && n < 20; a += step) for (const sg of [-1, 1]) { n++; const [u, v] = at2(a, sg * (S2 - 0.12)), add = prop(u, v, 0.08, 0.08, false, 'light'); add(box, bm(F ? (sg > 0 ? CYAN : MAGENTA) : 0xfff0b0), 0.16, 0.12, 0.16, 0, 0.08, 0); }
    const pb = S2 > 2.4 ? S2 - 1.3 : 0; for (const k of L2 >= 6 ? [0, 1] : [0]) { const [u, v] = at2(L2 - 1.3 - k * 2.6, pb), add = along(prop(u, v, long ? 0.9 : 1.1, long ? 1.1 : 0.9, true, 'plane'), long);
      const bc = lm(F ? pal.white : 0xf0f0ec), ac = F ? K.nC : lm(pick([0xc83a3a, 0x2f5f9a, 0xe8b23a]));
      add(box, bc, 0.38, 0.38, 1.7, 0, 0.45, 0); add(box, ac, 2.2, 0.06, 0.5, 0, 0.66, 0.15); add(box, ac, 0.05, 0.45, 0.35, 0, 0.82, -0.72); add(box, bc, 0.9, 0.05, 0.3, 0, 0.55, -0.75); if (!lite) add(box, K.dark, F ? 0.3 : 0.6, 0.06, 0.04, 0, 0.45, 0.88); } }
  /* the windsock: the one moving thing */
  const lg = K.liveGroup(), [wu, wv] = at2(-L2 + 1.0, Math.max(0, S2 - 0.9)), pole = place(new THREE.Mesh(post, K.metal), 0.06, 2.0, 0.06, wu, 1.0, wv); lg.add(pole);
  const piv = new THREE.Group(), pp = K.at(wu, wv); piv.position.set(pp[0], 1.95, pp[1]); lg.add(piv);
  const sock = new THREE.Mesh(cone, lm(0xe86a2a)); sock.scale.set(0.3, 0.8, 0.3); sock.rotation.z = PI / 2; sock.position.set(-0.42, -0.05, 0); piv.add(sock);
  const band = new THREE.Mesh(cyl, lm(0xf4f4f4)); band.scale.set(0.24, 0.12, 0.24); band.rotation.z = PI / 2; band.position.set(-0.3, -0.05, 0); piv.add(band);
  const base = r() * PI * 2; let t = r() * 10; piv.rotation.y = base; lg.userData.tick = (dt) => { t += dt; piv.rotation.y = base + Math.sin(t * 0.7) * 0.35; piv.rotation.z = Math.sin(t * 1.9) * 0.06; };
};

B.railyard = (K) => { const { P, F, pal, r, hu, hv, lite, prop, pick } = K, long = hu >= hv, L2 = long ? hu : hv, S = 2 * (long ? hv : hu) + 2 * MARGIN, at2 = (a, b) => (long ? [a, b] : [b, a]);
  const lines = []; for (let b = -S / 2 + 1.5; b <= S / 2 - 1.4; b += 3) lines.push(b); if (!lines.length) lines.push(0);
  const cap = lite ? 5 : 10, cols = P ? [0x7a4a2e, 0x8a5a3a, 0x6a4a3a] : F ? [0xdfe6ee, 0xc8d4e0, 0xb4c4dc] : [0x8a3a2e, 0x6a4a3a, 0x3a5a7a, 0x5a6a3a]; let count = 0;
  for (const b of lines) for (let a = -L2 + 1.5; a + 1.4 <= L2 + 0.05 && count < cap; a += 3.2) { if (r() < 0.35) continue; count++; const [u, v] = at2(a, b), q = r();
    const add = along(prop(u, v, long ? 1.4 : 0.55, long ? 0.55 : 1.4, true, 'wagon'), long);
    add(box, K.dark, 0.8, 0.3, 2.5, 0, 0.25, 0);
    if (F) { add(box, lm(pick(cols)), 1.0, 0.8, 2.7, 0, 0.8, 0); add(box, q < 0.5 ? K.nC : K.nM, 1.02, 0.08, 2.72, 0, 0.6, 0); }
    else if (q < 0.3) { add(cyl, lm(P ? 0x4a3a2a : pick([0x2a2a2e, 0xd8d8d0, 0x3a5a3a])), 0.95, 2.5, 0.95, 0, 0.95, 0, PI / 2); if (!lite) add(cyl, K.dark, 0.35, 0.3, 0.35, 0, 1.5, 0); }
    else if (q < 0.45) { add(box, lm(pick(cols)), 1.0, 0.8, 2.6, 0, 0.75, 0); add(box, lm(0x2a2a2a), 0.9, 0.05, 2.4, 0, 1.16, 0); }
    else { add(box, lm(pick(cols)), 1.0, 1.0, 2.7, 0, 0.85, 0); add(box, lm(0x4a4a4a), 1.08, 0.08, 2.75, 0, 1.38, 0); if (!lite) add(box, lm(P ? 0x5a3a24 : 0x4a3a34), 1.04, 0.7, 0.7, 0, 0.8, 0); } }
  const [su, sv] = at2(L2 - 0.25, clamp(lines[0] + 1.0, -S / 2 + MARGIN + 0.2, S / 2 - MARGIN - 0.2)), add = prop(su, sv, 0.1, 0.1, true, 'signal');
  add(post, K.dark, 0.08, 2.4, 0.08, 0, 1.2, 0);
  if (K.look.props.signal === 'semaphore') add(box, lm(0xc83a2e), 0.55, 0.1, 0.04, -0.25, 2.35, 0, 0, 0, -0.4); else { add(box, K.dark, 0.22, 0.5, 0.12, 0, 2.3, 0); add(ball, bm(0xff3a3a), 0.12, 0.12, 0.12, 0, 2.42, 0.07); add(ball, bm(F ? CYAN : 0x3aff6a), 0.12, 0.12, 0.12, 0, 2.2, 0.07); }
};

B.fairground = () => {};

/* ---------- the Stone Age's own buildings (ERA_LOOK.stone variants, picked over B): stone, log, thatch, bone and ochre; no crosses, no letters, no glass ---------- */
const V = {};
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
/* the grain elevator: woven grain stores up on log stilts, a thatch cone on each; the body is the centre post, the store stands round it (its foot) */
V.grainStore = (K) => { const { hu, hv, body, X, lite } = K, fw = hu * 2, fd = hv * 2, n = clamp(Math.floor(fw / 2.1), 1, 4), dw = clamp(Math.min(fd - 0.3, fw / n - 0.35), 0.9, 2.2);
  for (let i = 0; i < n; i++) { const u = -hu + (i + 0.5) * fw / n, k = i === 0 ? 1 : 0.75, sh = 1.6 * k + 0.4, dh = 2.6 * k, d = dw * k, top = sh + dh;
    const b = body(u, 0, 0.3, top, 0.3, { c: LOG, rc: LOG, h: top + d * 0.55 }); b.userData.foot = { hw: d / 2, hd: d / 2 };
    for (const [a, c] of CORNERS) X(b, cyl, lm(LOG), 0.14, sh, 0.14, u + a * d * 0.33, sh / 2, c * d * 0.33);
    X(b, cyl, lm(0x9a7040), d * 1.04, 0.12, d * 1.04, u, sh + 0.06, 0); X(b, cyl, lm(THATCH), d, dh, d, u, sh + dh / 2, 0);
    if (!lite) for (let j = 1; j < 4; j++) X(b, cyl, lm(0x8a6030), d + 0.04, 0.07, d + 0.04, u, sh + dh * j / 4, 0);
    X(b, cone, lm(0xb08a40), d * 1.25, d * 0.6, d * 1.25, u, top + d * 0.3, 0); X(b, box, lm(SOOT), 0.32, 0.45, 0.05, u, sh + 0.42, d / 2 + 0.01); } };
/* the water tower: a hide water bag hung from a leaning log frame over a clay cistern */
V.waterFrame = (K) => { const { hu, hv, body, X, beam } = K, s = Math.min(hu, hv) * 2, sp = clamp(s * 0.7, 1.2, 2.6), lh = clamp(sp * 1.4, 2.2, 3.2);
  const b = body(0, 0, 0.4, lh, 0.4, { c: LOG, rc: LOG, h: lh + 0.3 }); b.userData.foot = { hw: sp / 2, hd: sp / 2 };
  for (const [a, c] of CORNERS) beam(b, cyl, lm(LOG), 0.14, [a * sp / 2, 0, c * sp / 2], [a * 0.15, lh + 0.2, c * 0.15]);
  X(b, box, lm(LOG), sp * 0.5, 0.1, 0.1, 0, lh, 0); X(b, box, lm(LOG), 0.1, 0.1, sp * 0.5, 0, lh, 0); X(b, cyl, lm(0x6a4428), 0.08, 0.35, 0.08, 0, lh - 0.1, 0);
  X(b, ball, lm(0xb07a4a), sp * 0.6, sp * 0.62, sp * 0.6, 0, lh - 0.25 - sp * 0.31, 0); X(b, ball, lm(0x8a5a32), sp * 0.3, sp * 0.16, sp * 0.3, 0, lh - 0.28, 0);
  X(b, cyl, lm(0xa8603a), sp * 0.5, 0.7, sp * 0.5, 0, 0.35, 0); X(b, cyl, lm(0x2a8a9a), sp * 0.42, 0.04, sp * 0.42, 0, 0.71, 0); };
/* Mars: the grain store is a row of white silos with orange bands under domes, a lamp on each */
V.siloDomes = (K) => { const { pal, hu, hv, body, X, lite } = K, fw = hu * 2, fd = hv * 2, n = clamp(Math.floor(fw / 1.6), 1, 5), d = clamp(Math.min(fd - 0.3, fw / n - 0.25), 0.9, 1.9); let first = null, low = 99;
  for (let i = 0; i < n; i++) { const u = -hu + (i + 0.5) * fw / n, h = (i % 2 ? 2.6 : 3.4) + (n === 1 ? 1 : 0); low = Math.min(low, h);
    const b = body(u, 0, 0.3, h, 0.3, { c: pal.pale, rc: pal.pale, h: h + d * 0.5 }); b.userData.foot = { hw: d / 2, hd: d / 2 }; if (!first) first = b;
    X(b, cyl, lm(pal.white), d, h, d, u, h / 2, 0); X(b, dome, lm(pal.pale), d, d * 0.5, d, u, h, 0);
    for (const y of [h * 0.3, h * 0.7]) X(b, cyl, lm(0xff7a2a), d + 0.04, 0.14, d + 0.04, u, y, 0); X(b, ball, bm(0xffb84a), 0.14, 0.14, 0.14, u, h + d * 0.5 + 0.05, 0); }
  if (n > 1 && !lite) X(first, box, lm(pal.metal), fw - fw / n, 0.18, 0.18, 0, low - 0.3, 0); };
/* Mars: the water tower holds ice: a pale tank on legs, two orange bands, a dome and a lamp on top */
V.iceTank = (K) => { const { pal, hu, hv, body, X, beam } = K, s = Math.min(hu, hv) * 2, td = clamp(s * 0.8, 1.4, 3.0), sp = td * 0.82, lh = clamp(td * 1.4, 2.6, 3.6), th = td * 0.9;
  const b = body(0, 0, 0.6, lh, 0.6, { c: pal.metal, rc: pal.metal, h: lh + th + td * 0.3 }); b.userData.foot = { hw: sp / 2, hd: sp / 2 };
  for (const [a, c] of CORNERS) beam(b, post, lm(pal.metal), 0.14, [a * sp / 2, 0, c * sp / 2], [a * sp * 0.36, lh, c * sp * 0.36]);
  X(b, cyl, lm(0xd8eef4), td, th, td, 0, lh + th / 2, 0); for (const k of [0.25, 0.75]) X(b, cyl, lm(0xff7a2a), td + 0.04, 0.12, td + 0.04, 0, lh + th * k, 0);
  X(b, dome, lm(0xf0f4f6), td, td * 0.3, td, 0, lh + th, 0); X(b, ball, bm(0xffb84a), 0.16, 0.16, 0.16, 0, lh + th + td * 0.3 + 0.06, 0); };
const ROCK = [0x9a948a, 0x8a8478, 0xa8a090], LOG = 0x8a5a32, THATCH = 0xc8a050, OCHRE = 0xc0643a, BONE = 0xeee0c0, SOOT = 0x1e1610, FLAME = 0xffa040;
/* the Stone Age's touches on the shared builders (K.era === 'stone'): a smoking chimney of piled rocks for a factory stack (the mill, the power plant),
   a carved slab with no letters for a name board (the depot, the motel) */
const SMOKE = new THREE.MeshLambertMaterial({ color: 0x8a8478, transparent: true, opacity: 0.5, depthWrite: false });
const stoneStack = (K, b, u, v, h, d) => { const { X } = K, n = Math.max(3, Math.round(h / 0.75)), sh = h / n;
  for (let i = 0; i < n; i++) { const k = 1 - i * 0.25 / n; X(b, ball, lm(ROCK[i % 3]), d * 1.15 * k, sh * 1.35, d * 1.1 * k, u, sh * (i + 0.5), v, i * 0.7); }
  X(b, cyl, lm(SOOT), d * 0.6, 0.12, d * 0.6, u, h + 0.02, v); if (!K.lite) for (const [s, y, o] of [[0.8, 0.6, 0], [1.1, 1.3, 0.25]]) X(b, ball, SMOKE, d * s, d * s * 0.7, d * s, u + o, h + y, v); };
const carvedSlab = (K, b, w, u, y, v) => { const { X } = K; X(b, box, lm(ROCK[1]), w, 0.42, 0.12, u, y, v); for (let i = 0; i < 3; i++) X(b, box, lm(i === 1 ? BONE : OCHRE), Math.min(0.22, w * 0.2), i === 1 ? 0.2 : 0.14, 0.05, u + (i - 1) * w * 0.3, y, v + 0.07); };
/* a carved totem pole at (u, v), its faces to the front (+v): painted bands, bone eyes, a beak under each, spread wings at the top */
const totemPole = (K, b, u, v, h, s) => { const { X } = K, cols = [OCHRE, 0x3a6a5a, 0xe0b040], n = Math.max(2, Math.floor(h / 0.75));
  X(b, cyl, lm(LOG), s, h, s, u, h / 2, v);
  for (let i = 0; i < n - 1; i++) { const y = 0.5 + i * (h - 0.8) / (n - 1); X(b, box, lm(cols[i % 3]), s * 1.06, 0.12, s * 1.06, u, y + 0.24, v);
    for (const sg of [-1, 1]) X(b, box, lm(BONE), s * 0.2, s * 0.16, 0.05, u + sg * s * 0.2, y, v + s * 0.5); X(b, cone, lm(cols[(i + 1) % 3]), s * 0.16, s * 0.34, s * 0.16, u, y - s * 0.16, v + s * 0.62, 0, PI / 2); }
  X(b, box, lm(OCHRE), s * 2.6, 0.12, s * 0.45, u, h - 0.2, v); X(b, box, lm(0xe0b040), s * 1.9, 0.1, s * 0.4, u, h - 0.08, v); };
/* the church: a stone hall under a thatched dome, a ring of standing stones round it (a few joined by lintels), a gap in front, a totem pole at the gap */
V.stoneCircle = (K) => { const { r, hu, hv, body, X, lite } = K, fw = hu * 2, fd = hv * 2;
  const nw = clamp(fw * 0.42, 1.4, 3.2), nd = clamp(fd * 0.42, 1.4, 3.2), nv = fd >= 3.2 ? -hv * 0.18 : 0, nh = 1.6, rh = 1.3, front = nv + nd / 2;
  const n = body(0, nv, nw, nh, nd, { c: 0xb8a888, rc: THATCH, fac: 'brick', h: nh + rh });
  X(n, dome, lm(THATCH), nw + 0.35, rh, nd + 0.35, 0, nh - 0.05, nv);
  K.onFront(n, lm(SOOT), 0.6, 0.95, 0, 0.48, front); for (const sg of [-1, 1]) K.onFront(n, K.lit, 0.24, 0.24, sg * nw * 0.3, 1.0, front);
  const tv = front + 0.55, tot = tv + 0.35 < hv; if (tot) totemPole(K, n, 0, tv, 2.6, 0.42);
  const ra = hu - 0.32, rb = hv - 0.32, N = clamp(Math.round((ra + rb) * 2.2), 6, lite ? 8 : 14), st = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * PI * 2, u = Math.sin(a) * ra, v = Math.cos(a) * rb;
    if ((Math.abs(u) < nw / 2 + 0.45 && Math.abs(v - nv) < nd / 2 + 0.45) || (Math.abs(u) < 0.6 && v > front)) { st.push(null); continue; } /* (clear of the hall, and a way in at the front) */
    const sh = 1.1 + r() * 0.7; X(n, box, lm(ROCK[i % 3]), 0.34, sh, 0.24, u, sh / 2, v, a); st.push([u, v, sh]); }
  for (let i = 0; i < N; i += 2) { const A = st[i], B2 = st[(i + 1) % N]; if (!A || !B2) continue; const du = B2[0] - A[0], dv = B2[1] - A[1], d = Math.hypot(du, dv); if (d > 1.7) continue;
    X(n, box, lm(ROCK[1]), d + 0.34, 0.2, 0.26, (A[0] + B2[0]) / 2, Math.min(A[2], B2[2]) + 0.1, (A[1] + B2[1]) / 2, Math.atan2(-dv, du)); } };
/* the town's tall landmark: a great totem pole on a stone plinth */
V.totem = (K) => { const { pal, hu, hv, body, X } = K, s = Math.min(hu, hv) * 2, ts = clamp(s * 0.3, 1.0, 1.8), th = 6.2, cols = [OCHRE, 0x3a6a5a, 0xe0b040, 0x6a3a22];
  const t = body(0, 0, ts, th, ts, { c: LOG, rc: LOG, h: th + 0.7 });
  X(t, box, lm(pal.stone), Math.min(s - 0.1, ts + 1.4), 0.35, Math.min(s - 0.1, ts + 1.4), 0, 0.175, 0);
  for (let i = 0; i < 5; i++) { const y = 1.0 + i * 1.05; X(t, box, lm(cols[i % 4]), ts + 0.1, 0.16, ts + 0.1, 0, y + 0.42, 0);
    for (const sg of [-1, 1]) { X(t, box, lm(BONE), ts * 0.22, ts * 0.17, 0.06, sg * ts * 0.22, y, ts / 2 + 0.03); X(t, box, lm(SOOT), ts * 0.09, ts * 0.09, 0.04, sg * ts * 0.22, y, ts / 2 + 0.07); }
    X(t, cone, lm(cols[(i + 2) % 4]), ts * 0.18, ts * 0.4, ts * 0.18, 0, y - ts * 0.17, ts / 2 + ts * 0.2, 0, PI / 2); }
  X(t, box, lm(OCHRE), ts * 3.0, 0.2, ts * 0.55, 0, th - 0.3, 0); X(t, box, lm(0xe0b040), ts * 2.2, 0.14, ts * 0.45, 0, th - 0.08, 0);
  X(t, ball, lm(LOG), ts * 0.9, 0.8, ts * 0.9, 0, th + 0.3, 0); X(t, cone, lm(0xe0b040), ts * 0.3, ts * 0.6, ts * 0.3, 0, th + 0.25, ts * 0.6, 0, PI / 2); };
/* the hospital: the healer's hut (thatch dome, a leaf sign in a bone frame), a second hut where the sick lie, a rack of drying herbs */
V.healer = (K) => { const { hu, hv, body, X, lite, prop } = K, fw = hu * 2, fd = hv * 2;
  const mw = clamp(fw * 0.55, 1.6, 3.4), md = clamp(fd * 0.6, 1.5, 3.0), mu = fw >= 4 ? -hu + mw / 2 + 0.2 : 0, mv = -hv + md / 2 + 0.1, front = mv + md / 2, bh = 1.5, rh = 1.4;
  const b = body(mu, mv, mw, bh, md, { c: 0xc8a878, rc: THATCH, fac: 'brick', h: bh + rh }); X(b, dome, lm(THATCH), mw + 0.4, rh, md + 0.4, mu, bh - 0.05, mv);
  K.onFront(b, lm(SOOT), 0.6, 0.9, mu, 0.45, front); K.onFront(b, lm(0x5a8a3a), 0.6, 0.42, mu, 1.18, front); for (const sg of [-1, 1]) X(b, box, lm(BONE), 0.08, 0.56, 0.05, mu + sg * 0.34, 1.18, front + 0.05);
  for (const sg of [-1, 1]) K.onFront(b, K.lit, 0.24, 0.24, mu + sg * mw * 0.32, 0.95, front);
  if (fw >= 4) { const ww = clamp(fw - mw - 0.8, 1.2, 2.6), wu = hu - ww / 2 - 0.1, wd = clamp(md * 0.8, 1.2, 2.4), wv = -hv + wd / 2 + 0.1, w = body(wu, wv, ww, 1.2, wd, { c: 0xb89868, rc: THATCH, fac: 'brick', h: 2.2 });
    X(w, dome, lm(THATCH), ww + 0.3, 1.0, wd + 0.3, wu, 1.15, wv); K.onFront(w, lm(SOOT), 0.5, 0.8, wu, 0.4, wv + wd / 2); }
  if (!lite && fd - md >= 1.4) { const add = prop(mu, Math.min(hv - 0.3, front + 0.7), 0.6, 0.15, false, 'rack'); for (const k of [-0.5, 0.5]) add(post, lm(LOG), 0.06, 1.0, 0.06, k, 0.5, 0); add(box, lm(LOG), 1.1, 0.05, 0.05, 0, 0.95, 0);
    for (let i = 0; i < 4; i++) add(box, lm(i % 2 ? 0x5a8a3a : 0x8aa04a), 0.12, 0.3, 0.06, -0.38 + i * 0.25, 0.75, 0); } };
/* the cinema: the story cave, a rock hump with a dark mouth, a fire inside, torches either side and hand prints in red ochre over it */
V.storyCave = (K) => { const { hu, hv, body, X, lite } = K, fw = hu * 2, fd = hv * 2;
  const cw = Math.min(MAXB, fw - 0.2), cd = Math.min(MAXB, fd - 0.4), cv = -0.2, front = cv + cd / 2, bh = 2.0;
  const b = body(0, cv, cw, bh, cd, { c: 0x9a8a78, rc: 0x8a7a6a, fac: 'brick', h: 3.3 });
  X(b, ball, lm(0x8a7a6a), cw, 2.6, cd * 0.95, 0, bh, cv); if (!lite) X(b, ball, lm(0x9a8a78), cw * 0.5, 1.4, cd * 0.5, cw * 0.22, bh + 0.9, cv - cd * 0.1);
  K.onFront(b, lm(SOOT), Math.min(1.6, cw * 0.5), 1.25, 0, 0.62, front); K.onFront(b, bm(FLAME), Math.min(0.8, cw * 0.25), 0.3, 0, 0.2, front + 0.01);
  for (const sg of [-1, 1]) { const u = sg * Math.min(cw / 2 - 0.2, 1.2); X(b, post, lm(LOG), 0.1, 1.3, 0.1, u, 0.65, front + 0.25); X(b, cone, bm(FLAME), 0.22, 0.35, 0.22, u, 1.45, front + 0.25); }
  for (let i = 0; i < 3; i++) K.onFront(b, lm(OCHRE), 0.2, 0.22, -0.5 + i * 0.5, 1.6, front); };

B.reservoir = (K) => { const { P, F, pal, hu, hv, body, X, roofOn, lite } = K, pw = Math.min(1.8, hu * 2 - 0.2), pd = Math.min(1.6, hv), pv = hv - pd / 2, bh = 1.5;
  const c = P ? 0x8a8478 : F ? pal.pale : 0x9a5a44, b = body(0, pv, pw, bh, pd, { c, h: bh + 0.6 });
  roofOn(b, F ? vaultG : gableG, lm(F ? pal.white : pal.roof), 0, pv, pw + 0.2, pd + 0.2, bh, 0.6, true); K.onFront(b, K.dark, 0.5, 0.85, 0, 0.43, hv); X(b, box, K.lit, 0.06, 0.35, 0.45, pw / 2 + 0.03, 0.9, pv);
  const jl = Math.min(hv * 2 - pd - 0.2, 4.0), jv = pv - pd / 2 - jl / 2; if (jl > 0.8) { const wm = lm(P ? 0x7a5232 : 0x8a7a5a); X(b, box, wm, 0.8, 0.12, jl, 0, 0.35, jv);
    if (!lite) for (const k of [-0.35, 0.35]) X(b, post, lm(0x5a3e28), 0.1, 0.6, 0.1, k, 0.2, jv - jl / 2 + 0.2); X(b, cyl, lm(c), 0.6, 0.9, 0.6, 0, 0.45, jv - jl / 2 + 0.3); X(b, cone, K.roof, 0.7, 0.3, 0.7, 0, 1.05, jv - jl / 2 + 0.3); }
};

/* any other solid type: a plain block (several, if the rectangle is bigger than one body may be) */
B.block = (K) => { const { P, F, pal, hu, hv, body, rim, pick } = K, nu = Math.ceil(hu * 2 / MAXB), nv = Math.ceil(hv * 2 / MAXB);
  for (const [v, sd] of tiles(-hv, hv * 2, nv, 0.3)) for (const [u, sw] of tiles(-hu, hu * 2, nu, 0.3)) { const b = body(u, v, sw, 2.4, sd, { c: pick(pal.wall), fac: P ? 'plank' : F ? 'glass' : 'panel' }); rim(b, u, v, sw, sd, 2.45); }
};

/* =====================================================================================================================
   ONE-CELL KINDS
   ===================================================================================================================== */
const S = {};
S.industry = (K) => { const { P, F, pal, r, body, X, roofOn, lite, pick } = K;
  const sw = 2.05 + r() * 0.25, sd = 1.9 + r() * 0.4, bh = 1.3 + r() * 0.8, saw = !F && r() < 0.45, q = r(), front = sd / 2;
  const c = P ? pick([0x9a948a, 0xa8483a, 0xc8a878, 0x8a7a5a]) : F ? pick(pal.wall) : pick([0x7a8a8c, 0x8a7a6a, 0x5a6a7a, 0x9a9488, 0x6a7a6a, 0x8a6a5a]);
  const b = body(0, 0, sw, bh, sd, { c, fac: P ? 'plank' : null }); let rh;
  if (saw) { const k = sd >= 2.1 ? 3 : 2, tdp = sd / k; rh = 0.45; for (let i = 0; i < k; i++) roofOn(b, sawG, lm(P ? pal.roof : 0x5a6a70), 0, -sd / 2 + tdp * (i + 0.5), sw, tdp, bh, rh, true); }
  else { rh = F ? 0.5 : 0.35; roofOn(b, F ? vaultG : gableG, lm(F ? pal.pale : P ? pal.roof : pick([0x5a6a70, 0x7a5a4a])), 0, 0, sw + 0.15, sd + 0.15, bh, rh, true); }
  b.userData.h = bh + rh;
  const dw = Math.min(1.2, sw * 0.5), dh = Math.min(1.2, bh - 0.15); K.onFront(b, lm(P ? 0x4a2e1a : 0xa8b0b4), dw, dh, -sw * 0.15, dh / 2, front); X(b, box, K.dark, dw + 0.1, 0.08, 0.08, -sw * 0.15, dh + 0.04, front + 0.04);
  K.onFront(b, r() < 0.6 ? K.lit : K.win, 0.4, 0.3, sw * 0.3, Math.min(bh * 0.6, bh - 0.3), front);
  if (F) X(b, box, r() < 0.5 ? K.nC : K.nM, sw + 0.04, 0.06, 0.06, 0, bh - 0.05, front + 0.02); else if (!P && r() < 0.6) K.onFront(b, lm(pick(pal.accent)), sw * 0.4, 0.2, sw * 0.25, bh - 0.18, front);
  if (!lite) { if (q < 0.3) { X(b, cyl, lm(P ? 0x8a8478 : 0x6a6a6a), 0.25, 0.9 + rh, 0.25, sw * 0.3, bh + (0.9 + rh) / 2, -sd * 0.25); X(b, cyl, K.dark, 0.3, 0.08, 0.3, sw * 0.3, bh + rh + 0.9, -sd * 0.25); }
    else if (q < 0.55) { X(b, cyl, K.metal, 0.6, 0.6, 0.6, -sw * 0.25, bh + rh + 0.2, -sd * 0.2); X(b, cone, K.metal, 0.62, 0.2, 0.62, -sw * 0.25, bh + rh + 0.6, -sd * 0.2); } }
};
S.trailer = (K) => { const { P, F, pal, r, body, X, roofOn, lite, pick } = K;
  const tw = 2.35 + r() * 0.15, td = 1.05, bh = P ? 0.7 : 0.85, front = td / 2;
  const c = P ? pick([0xc8a878, 0x9a948a, 0xb08a5a, 0xe0d4b0]) : F ? pick(pal.wall) : pick([0xe8e4d8, 0xd8e4e8, 0xe8dcc8, 0xd0d8c8, 0xe8d8d8, 0xd8d0e0]);
  const b = body(0, 0, tw, bh, td, { c, rc: c, fac: P ? 'plank' : null });
  if (P) { roofOn(b, gableG, K.roof, 0, 0, tw + 0.15, td + 0.15, bh, 0.28, true); b.userData.h = bh + 0.28; }
  else if (F) { roofOn(b, vaultG, lm(pal.white), 0, 0, tw, td, bh, 0.15, true); b.userData.h = bh + 0.15; }
  else { X(b, box, lm(0xc8ccd0), tw + 0.04, 0.06, td + 0.04, 0, bh + 0.03, 0); b.userData.h = bh + 0.06; }
  X(b, box, F ? (r() < 0.5 ? K.nC : K.nM) : lm(P ? 0x4a2e1a : pick([0x3a6ac8, 0xc83a3a, 0x2f8a6c, 0x8a6a4a])), tw + 0.02, 0.08, td + 0.02, 0, bh * 0.62, 0);
  K.onFront(b, K.dark, 0.32, Math.min(0.62, bh - 0.1), tw * 0.2, Math.min(0.62, bh - 0.1) / 2 + 0.04, front); X(b, box, lm(P ? 0x5a3e28 : 0x8a8a84), 0.4, 0.12, 0.25, tw * 0.2, 0.06, front + 0.14);
  for (const u of [-0.75, 0.95]) K.onFront(b, r() < 0.5 ? K.lit : K.win, 0.4, 0.22, u * tw / 2.4, bh * 0.6, front);
  if (!P && !lite && r() < 0.45) { const ac = F ? pal.accent[1] : pick([0x3a8ad8, 0xc83a3a, 0x3ab87a]); for (let k = 0; k < 3; k++) X(b, box, lm(k % 2 ? pal.white : ac), 0.4, 0.04, 0.55, -0.75 - 0.4 + k * 0.4, bh - 0.02, front + 0.3, 0, 0.2); }
};

/* =====================================================================================================================
   EXPORTS
   ===================================================================================================================== */
export const FEATURES = {
  elevator: { solid: true, minW: 1, minD: 2, typ: [3, 2], blurb: 'grain elevator: slab tower about 7 high, headhouse, row of silos, spout, loading shed' },
  depot: { solid: true, minW: 2, minD: 1, typ: [3, 2], blurb: 'railway station: long low building, deep roof, platform on the track (back) side, name board' },
  watertower: { solid: true, minW: 1, minD: 1, typ: [1, 1], blurb: 'round tank on four legs; the body is the slim riser, the legs and tank are its extras' },
  church: { solid: true, minW: 1, minD: 2, typ: [2, 2], blurb: 'nave with coloured windows, a front tower with a spire' },
  school: { solid: true, minW: 2, minD: 1, typ: [3, 2], blurb: 'long block of big windows, bell cupola, porch, gym wing, flag pole' },
  courthouse: { solid: true, minW: 2, minD: 2, typ: [3, 3], blurb: 'stone block on steps, columns and pediment, clock drum and copper dome (about 6.5)' },
  hospital: { solid: true, minW: 2, minD: 1, typ: [3, 2], blurb: 'pale block and a wing, big H sign, door canopy, roof helipad (past: a doctor\'s house with a hanging sign)' },
  mill: { solid: true, minW: 2, minD: 1, typ: [3, 2], blurb: 'brick mill with saw-tooth roof, tall stack, water wheel or loading doors' },
  mall: { solid: true, minW: 2, minD: 2, typ: [4, 3], blurb: 'wide low blocks side by side with sign fins and glass entrances (past: false-front stores)' },
  stadium: { solid: true, minW: 3, minD: 3, typ: [4, 3], blurb: 'four grandstand bodies round a pitch, floodlight masts (past: rodeo arena)' },
  campus: { solid: true, minW: 2, minD: 2, typ: [3, 3], blurb: 'academic blocks round a quad, a clock tower in the corner' },
  market: { solid: true, minW: 2, minD: 1, typ: [3, 2], blurb: 'iron-and-glass hall with arched roof, striped stalls in front' },
  docks: { solid: true, minW: 2, minD: 1, typ: [3, 2], blurb: 'two warehouses with big sliding doors on a quay' },
  port: { solid: true, minW: 2, minD: 2, typ: [4, 2], blurb: 'low port office, gantry cranes, stacks of coloured containers (props)' },
  centretower: { solid: true, minW: 1, minD: 1, typ: [2, 2], blurb: 'slim tower about 12 high with crown and spire, on a podium' },
  powerplant: { solid: true, minW: 2, minD: 1, typ: [3, 2], blurb: 'turbine hall, boiler house with two stacks, transformer yard' },
  terminal: { solid: true, minW: 2, minD: 1, typ: [3, 2], blurb: 'long glass front with a wave roof, control tower' },
  hangar: { solid: true, minW: 1, minD: 1, typ: [2, 2], blurb: 'round-roofed shed with its doors half open (past: barn)' },
  gas: { solid: true, minW: 1, minD: 1, typ: [2, 1], blurb: 'canopy on posts over the pumps, kiosk, price sign (past: livery stable)' },
  diner: { solid: true, minW: 1, minD: 1, typ: [2, 1], blurb: 'long low diner with rounded ends, colour bands, a big sign on a pole' },
  motel: { solid: true, minW: 2, minD: 1, typ: [3, 2], blurb: 'a bar (or an L) of rooms with doors, office, tall sign' },
  cinema: { solid: true, minW: 1, minD: 1, typ: [2, 2], blurb: 'blank box with a big lit marquee and a blade sign (past: opera house)' },
  warehouse: { solid: true, minW: 1, minD: 1, typ: [3, 2], blurb: 'plain shed, roller doors, loading dock' },
  farm: { solid: true, minW: 1, minD: 1, typ: [3, 2], blurb: 'red barn with gambrel roof, silo (past: windmill pump), farmhouse, hay bales' },
  pitch: { solid: false, minW: 2, minD: 1, typ: [3, 2], blurb: 'goal posts or uprights, a small bleacher' },
  golf: { solid: false, minW: 1, minD: 1, typ: [4, 3], blurb: 'flags and round bushes' },
  cemetery: { solid: false, minW: 1, minD: 1, typ: [2, 2], blurb: 'rows of headstones, a gate arch, cypress trees' },
  carpark: { solid: false, minW: 1, minD: 1, typ: [3, 2], blurb: 'lamp standards, a trolley bay (no cars)' },
  runway: { solid: false, minW: 2, minD: 1, typ: [5, 1], blurb: 'edge lights, windsock (live), parked light planes (past: balloon field)' },
  railyard: { solid: false, minW: 2, minD: 1, typ: [4, 2], blurb: 'goods wagons and tank wagons on the tracks (along the long side), a signal' },
  fairground: { solid: false, minW: 1, minD: 1, typ: [3, 1], blurb: 'nothing: the rides are existing big targets' },
  reservoir: { solid: false, minW: 1, minD: 1, typ: [3, 2], blurb: 'pump house body on the front bank, a jetty with a valve tower' },
};

export function buildFeature(feat, env) {
  const K = kit(feat || {}, env), type = (feat && feat.type) || '';
  try { const fn = (K.v && V[K.v]) || B[type] || (feat && feat.solid ? B.block : null); if (fn) fn(K); }
  catch (e) { if (typeof console !== 'undefined') console.error('features: ' + type + ' failed', e); }
  return recolorOut(K.out, K.look.recolor);
}

export function buildSmall(kind, x, z, face, env) {
  const K = kit({ type: kind === 'trailer' ? 'trailer' : 'industry', x, z, w: 3, d: 3, face }, env);
  (S[kind] || S.industry)(K);
  return recolorOut(K.out, K.look.recolor).bodies[0];
}

/* dev / lab: how a built feature measures up to the rules. group = the env.group it was built into (nothing else in it). */
export function featCheck(feat, res, group) {
  group.updateMatrixWorld(true);
  const bad = new Set(), known = new Set(), x0 = feat.x - feat.w / 2, x1 = feat.x + feat.w / 2, z0 = feat.z - feat.d / 2, z1 = feat.z + feat.d / 2;
  let tallest = 0, big = 0, margin = Infinity;
  for (const b of res.bodies) { known.add(b); const u = b.userData;
    if (b.parent !== group) bad.add('body parent'); if (b.geometry !== box) bad.add('body geometry'); if (b.rotation.x || b.rotation.y || b.rotation.z) bad.add('body rotated');
    if (!(u.h > 0) || !Array.isArray(u.fade) || !u.fade.every((m) => m.transparent) || !Array.isArray(u.extras) || !u.foot || !u.feat) bad.add('body userData');
    if (Math.abs(b.position.y - b.scale.y / 2) > 1e-6) bad.add('body off the ground');
    if (b.scale.x > MAXB + 1e-6 || b.scale.z > MAXB + 1e-6) big++;
    tallest = Math.max(tallest, u.h);
    margin = Math.min(margin, b.position.x - b.scale.x / 2 - x0, x1 - b.position.x - b.scale.x / 2, b.position.z - b.scale.z / 2 - z0, z1 - b.position.z - b.scale.z / 2);
    for (const e of u.extras || []) { known.add(e); if (e.parent !== group) bad.add('extra parent'); } }
  for (const p of res.props) { known.add(p.g); if (!(p.hw > 0 && p.hd > 0) || typeof p.solid !== 'boolean' || !p.kind) bad.add('prop fields'); }
  if (res.live) { known.add(res.live); if (!res.live.userData.live || typeof res.live.userData.tick !== 'function') bad.add('live flags'); }
  let meshes = 0, out = 0, worst = 0, stray = 0; const bb = new THREE.Box3();
  group.traverse((o) => { if (!o.isMesh) return; meshes++; bb.setFromObject(o, true); if (bb.min.y > 2.2) return; /* a sign or flag in the air */
    const over = Math.max(x0 - bb.min.x, bb.max.x - x1, z0 - bb.min.z, bb.max.z - z1); if (over > 0.02) { out++; worst = Math.max(worst, over); } });
  for (const c of group.children) if (!known.has(c)) stray++;
  return { type: feat.type, bodies: res.bodies.length, props: res.props.length, meshes, tallest: +tallest.toFixed(2), out, worst: +worst.toFixed(2), big, margin: res.bodies.length ? +margin.toFixed(2) : null, stray, bad: [...bad] };
}
