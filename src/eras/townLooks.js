/* src/eras/townLooks.js
   THE TOWN ART OF THE NEW ERAS (Dec 20 2026): what the town builders draw for an era that has a town look of its own.
   The classic three (the Present, the Wild West, the Future) have no entry here: for them townLook() is null and src/city.js,
   src/outskirts.js, src/town/ground.js, src/town/water.js, src/town/index.js and src/editor.js build exactly as they always have.
   A new era with town art is one more entry in TOWN_LOOKS (its colours and its builders), nothing else.

   An entry:
     cache          optional { house: n, shop: n }: n of each kind are built once (the first time a town of the era is built, each from its own
                    fixed dice, so every town is still the same every time) and kept; every building is a copy of one of them, picked with the
                    town's dice (geometry shared, the fading materials each building's own); shopKey(tall, floors) names the kinds of shop
     id, family     the era and its look family (eras/kits.js: 'past' | 'now' | 'future'); the parts with no art of their own still draw as the family
     ground         the ground painter's row (every key of src/town/ground.js PALS); frost { c, k }: the Christmas frost colour and strength
     water          src/town/water.js colours; alwaysFrozen: ice every season (a storm still breaks it up)
     outskirts      src/outskirts.js row (numbers) plus shapes: hillShape ('volcano' | 'mesa'), tree ('cycad' | 'crystal'), ponds, woodsN, loneTreeP,
                    roadTrees (trees along the roads out), edgeLine (a dim line down the edges of the roads out), craters, farmRoof ('cone' | 'dome')
     city           the street colours city.js reads (CITY keys below) and its switches: wires (between lamp posts), countryPoles, neon (a glow colour
                    for bridge rails and fence tops, or null), edge ('wall' | 'berm': the town's edge along fields), junkRocks, hydrant, fence
     maze           the old maze towns' ground colours (?town=old)
     mini, editor   the mini map and the map editor
     recolor(c)     what a left-over classic colour becomes (a hex, or null to keep it): the greens of the classic trees, tufts and bushes
     builders       house, shop, vehicle, lamp, tree, rocks, scenery, kerb (see townKit) */
import * as THREE from 'three';
import { getEra } from '../progress.js';
import { eraKit } from './kits.js';
import { STONE_PAL, stoneHouse, stoneShop, stoneCar, stoneVan, stoneTruck, stoneTank, stoneLamp, stoneKerb, stoneFence, stoneTree, rockPile, bonfire, stoneTexture } from './stoneLooks.js';
import { MARS_PAL, marsHouse, marsShop, marsVehicle, marsLamp, marsKerb, marsTree, marsRocks, marsSolarField } from './marsLooks.js';

const hexOf = (v) => (typeof v === 'string' ? parseInt(v.replace('#', ''), 16) : v);
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HSL = {}, TMP = new THREE.Color();
/* a green (the classic trees, bushes and grass tufts) turned to another hue; anything else kept */
const greenTo = (h, s, lk, lo, hi) => (c) => { TMP.setHex(c); TMP.getHSL(HSL); if (HSL.h < 0.2 || HSL.h > 0.46 || HSL.s < 0.2) return null; return TMP.setHSL(h, s, clamp(HSL.l * lk, lo, hi)).getHex(); };

/* ---------- the Stone Age ---------- */
const SC = STONE_PAL.city;
const STONE = {
  id: 'stone', family: 'past',
  ground: STONE_PAL.ground, frost: { c: '#eee6d8', k: 0.26, roads: 0.5 }, /* (roads: the red dirt roads frost too, they would stay red under the snow) */
  cache: { house: 8, shop: 4 }, shopKey: (tall, floors) => (tall ? 'T' + (floors >= 4 ? 4 : 0) : 'S' + Math.min(3, Math.max(1, floors))), /* (a stone shop takes 1.6 ms to carve: a town copies a few) */
  water: STONE_PAL.water,
  outskirts: { ...STONE_PAL.outskirts, designed: { ...STONE_PAL.outskirts.designed }, roadTrees: true, edgeLine: null, craters: 0, farmRoof: 'cone' },
  city: { land: SC.land, pole: SC.pole, bulb: SC.bulb, deck: SC.deck, deckSide: SC.deckSide, parapet: SC.parapet, girder: SC.girder, bridgeLine: 0x7a3a20, tie: SC.logDark, rail: 0xd8c8a8,
    hedge: SC.kerb2, hedgeTop: SC.moss, wire: SC.bone, barRed: 0xd8502e, barWhite: SC.bone, sig: SC.logDark, sigRed: SC.flame, crossWhite: SC.bone, crossRed: SC.flame, crossDark: SC.logDark,
    bench: SC.log, benchLeg: SC.kerb, barrel: SC.pot, barrelTop: SC.log, hydrant: null, fence: 'bone', junkRocks: true,
    wires: false, countryPoles: false, neon: null, edge: 'wall', noSkyCars: true },
  maze: { pave: '#f0c490', paveLn: '#dcaa78', park: '#aaa842', parkSp: '#bab650', gutter: '#a8562c', road: '#d07038', wear: '#b85e30', patch: '#a85430', line: '#7a3a20', crack: '#8a4a2a', tyre: '#a85430', manhole: null },
  mini: { field: '#7a8a34', grass: '#8a9a3c', paved: '#e0b088', road: '#f4d0a0', main: '#fae0b8', high: '#ffe8a0', rail: '#6a4428', railDash: '#d8c8a8', water: '#2aa0a0', woods: '#3e6a26', built: '#c88a5a', edge: '#5a4a24' },
  editor: STONE_PAL.editor,
  recolor: greenTo(0.25, 0.5, 1.2, 0.3, 0.5), /* (the Stone Age keeps its greens green: a lush yellow-green, never the Wild West's dry olive) */
  scenery: { p: 0.24, list: [['rocks', 0.45], ['fern', 0.3], ['fire', 0.25]], max: { fire: 6 } },
  junkScale: 0.5,
  houseH: (md) => md.userData.body.userData.h, lightY: (md) => Math.max(0.55, md.userData.dims.bh - 0.18),
  house: (R) => stoneHouse(R, SC, {}),
  shop: (R, tall, floors) => stoneShop(R, tall, tall ? { variant: floors >= 4 && R() < 0.5 ? 'cliff' : 'stack' } : { floors: Math.min(3, Math.max(1, floors)) }, SC),
  shopLightY: (md) => (md.userData.kind === 'tower' ? 1.0 : 0.95),
  vehicle: (kind, R) => (kind === 'van' ? stoneVan(R) : kind === 'truck' ? stoneTruck(R) : kind === 'tank' ? stoneTank() : stoneCar(R)),
  lamp: (R) => stoneLamp(R, null, SC), lampTop: 0,
  tree: (R, kind) => stoneTree(R, kind, SC),
  treeKinds: { park: [['cycad', 0.45], ['palm', 0.3], ['fern', 0.25]], street: [['cycad', 0.6], ['fern', 0.4]], woods: [['palm', 0.4], ['cycad', 0.35], ['fern', 0.25]] },
  rocks: (R) => rockPile(R, SC), fire: (R) => bonfire(R, SC), solar: null,
  kerb: () => stoneKerb(3, mulberry(77), SC), fenceRun: (len) => stoneFence(len, SC),
  facade: (st) => { if (st !== 'stone') return null; const t = stoneTexture(); return t ? [t.clone(), null] : null; },
  litWin: [SC.litWin],
};

/* ---------- Mars Colony ---------- */
const MC = MARS_PAL.city, MO = MARS_PAL.outskirts;
const MARS_EAVE = [0.5, 1.0, 0.55, 0.45, 0.85, 0.5]; /* where a string of lights runs round each house kind (marsHouse variants 0..5) */
const MARS = {
  id: 'mars', family: 'future',
  ground: MARS_PAL.ground, frost: { c: '#f0dcd4', k: 0.3 },
  water: MARS_PAL.water,
  outskirts: { ...MO, designed: Object.fromEntries(Object.entries(MO.designed).map(([k, v]) => [k, hexOf(v)])), tree: 'crystal', roadTrees: false, edgeLine: 0xffb84a, craters: 8, farmRoof: 'dome' },
  city: { land: MC.land, pole: MC.pole, bulb: MC.bulb, deck: MC.deck, deckSide: MC.deckSide, parapet: MC.parapet, girder: MC.girder, bridgeLine: 0xffb84a, tie: MC.dark, rail: 0xc8c0b8,
    hedge: MC.fieldHedge, hedgeTop: 0xffb84a, wire: MC.fieldWire, barRed: MC.barRed, barWhite: MC.barWhite, sig: MC.dark, sigRed: 0xff3a2a, crossWhite: MC.barWhite, crossRed: 0xff3a2a, crossDark: MC.dark,
    bench: MC.metal, benchLeg: MC.dark, barrel: 0xe8e0d4, barrelTop: 0xff7a2a, hydrant: 0xffc23a, fence: MC.fieldWire, junkRocks: false,
    wires: true, countryPoles: true, neon: 0xffb84a, edge: 'berm', noSkyCars: true, carPaint: [0xff7a2a, 0xffc23a, 0xe8e0d4, 0x3a8ad8, 0xd8442a, 0x3ab87a] },
  maze: { pave: '#a8705a', paveLn: '#94604c', park: '#8a4a30', parkSp: '#9a5a3a', gutter: '#3a1e1a', road: '#4a2620', wear: '#5a3026', patch: '#40221c', line: '#ffb84a', crack: '#6a3424', tyre: '#4a2a20', manhole: '#2a1a18' },
  mini: { field: '#6a3424', grass: '#7a3e2a', paved: '#a8705a', road: '#e8c8a8', main: '#f4dcc0', high: '#ffd890', rail: '#3a2a26', railDash: '#ffb84a', water: '#bfe0ec', woods: '#3a2622', built: '#d8d0c4', edge: '#4a2a20' },
  editor: MARS_PAL.editor,
  recolor: ((g) => (c) => (c === 0x4a3324 ? 0x5a5a60 : c === 0x2f5a38 ? 0x8a4a30 : g(c)))(greenTo(0.035, 0.5, 0.9, 0.18, 0.42)), /* (no trees outside on Mars: what was green is red dust and rock) */
  scenery: { p: 0.2, list: [['rocks', 0.45], ['crystal', 0.35], ['solar', 0.2]], max: { solar: 5 } },
  junkScale: 0.45,
  houseH: (md) => md.userData.h, lightY: (md) => MARS_EAVE[md.userData.variant] ?? 0.5,
  house: (R) => marsHouse(R, MC, -1),
  shop: (R, tall, floors) => marsShop(R, tall || floors >= 3, floors, -1), /* (a three or four storey block is a short habitat stack: the low shops stop under 2) */
  shopLightY: (md) => (md.userData.kind === 'marsTower' ? 1.1 : md.userData.variant === 2 ? 0.4 : md.userData.variant === 3 ? 0.9 : 0.75),
  vehicle: (kind, R) => marsVehicle(kind, R),
  lamp: () => marsLamp(), lampTop: 2.5,
  tree: (R, kind) => marsTree(R, kind),
  treeKinds: { park: [['greenhouse', 0.4], ['crystal', 0.4], ['antenna', 0.2]], street: [['crystal', 0.6], ['antenna', 0.4]], woods: [['crystal', 0.55], ['rocks', 0.45]] },
  rocks: (R) => marsRocks(R, 1), fire: null, solar: (R) => marsSolarField(R),
  kerb: () => marsKerb(3), fenceRun: null,
  facade: () => null,
  litWin: [MC.litWin],
  offGround: [1, 5], /* (the capsule on legs stands on its legs; the pillow sits sunk into its foot ring) */
};

export const TOWN_LOOKS = { stone: STONE, mars: MARS };
/* the town look of an era (the one being played by default), or null for an era that builds as its family */
export function townLook(id = getEra()) { return TOWN_LOOKS[eraKit(id).id] || null; }

/* ---------- one town's builders ---------- */
/* every mesh of an era model is marked, so city.js's colour passes leave it alone */
const keep = (o) => { o.traverse((m) => { if (m.isMesh) m.userData.eraKeep = 1; }); return o; };
/* the body mesh with its transform baked into its own copy of the geometry: it stands at its building's origin, as the games expect */
function bakeBody(b) { b.updateMatrix(); const g = b.geometry.clone(); g.applyMatrix4(b.matrix); b.geometry = g; b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1); b.updateMatrix(); return b; }
/* nested groups (a doorway, a fence, an airlock) emptied into the model itself, so every piece is one level down (as city.js's buildings are) */
function flatten(md) { md.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(md.matrixWorld).invert(), m4 = new THREE.Matrix4();
  const walk = (o) => { for (const c of [...o.children]) { if (c.isMesh || c.isLine || c.isPoints) { if (o !== md) { m4.multiplyMatrices(inv, c.matrixWorld); o.remove(c); c.matrix.copy(m4); c.matrix.decompose(c.position, c.quaternion, c.scale); md.add(c); } } else walk(c); }
    if (o !== md && o.parent) o.parent.remove(o); };
  walk(md); return md; }
const weighted = (R, list) => { let q = R(); for (const [k, p] of list) { if ((q -= p) < 0) return k; } return list[list.length - 1][0]; };
/* the named pieces a lamp needs after a clone (clone copies userData as data, so object links in it are dropped first) */
/* a copy of a built model { model, body, fade, roof, ... }: the same geometry and the same shared materials, its own fading materials
   (so one building turns see-through on its own), its own objects; userData links to objects and materials follow to the copy */
function copyOut(src) { const om = new Map(), mm = new Map(), fadeSet = new Set(src.fade);
  const mat = (m) => { if (!fadeSet.has(m)) return m; let c = mm.get(m); if (!c) { c = m.clone(); mm.set(m, c); } return c; };
  const dup = (o) => { const c = o.isMesh || o.isLine || o.isPoints ? new o.constructor(o.geometry, Array.isArray(o.material) ? o.material.map(mat) : mat(o.material)) : new THREE.Group();
    c.name = o.name; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.visible = o.visible; c.renderOrder = o.renderOrder; c.frustumCulled = o.frustumCulled;
    om.set(o, c); for (const ch of o.children) c.add(dup(ch)); return c; };
  const md = dup(src.model);
  const remap = (v, d) => (v && v.isObject3D ? om.get(v) || v : v && v.isMaterial ? mat(v) : Array.isArray(v) ? v.map((x) => remap(x, d)) : v && typeof v === 'object' && d < 2 && v.constructor === Object ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, remap(x, d + 1)])) : v);
  for (const [o, c] of om) c.userData = remap(o.userData, 0);
  return { ...src, model: md, body: om.get(src.body), fade: src.fade.map(mat), roof: src.roof ? om.get(src.roof) || null : null, proto: src }; } /* (proto: the season measures a kept model once) */
/* the kept models of the eras with a cache, for the whole session: era id + kind -> [built models] */
const PROTOS = new Map();
function lampProto(g) { const ud = g.userData; if (ud.bulb) ud.bulb.name = 'bulb'; if (ud.pool) ud.pool.name = 'pool'; g.userData = { kind: ud.kind }; return keep(g); }

/* townKit(TL, seed): the builders for one town, seeded so the town is the same every time it is built.
   house(R) / shop(R, tall, floors) -> { model, body, fade, h, roof, lightY, offGround }: model stands at the origin facing +z, every piece one level down
   vehicle(kind, R) -> a parked vehicle; lamp() -> { g, bulb, pool }; tree(R, where) -> a group ('park' | 'street' | 'woods'); rocks(R) -> a group
   scenery(R) -> { g, tick } or null (the extra pieces on spare grass); kerbParts() -> [{ geo, mat }] one kerb piece 1 long on x, base at y 0
   windows(model, fn): fn(litMaterial) -> the material a lit window gets (the season's Halloween windows) */
export function townKit(TL, seed = 1) {
  const pools = new Map(), used = {}, CA = TL.cache || null;
  /* a kind's n models are built the first time it is asked for, each with its own fixed dice; then one is picked with the town's dice and copied */
  const cached = (key, n, R, make) => { const k = TL.id + ':' + key; let p = PROTOS.get(k); if (!p) { p = []; for (let i = 0; i < n; i++) p.push(make(mulberry(i * 7919 + k.length * 131 + k.charCodeAt(k.length - 1)))); PROTOS.set(k, p); }
    return copyOut(p[(R() * p.length) | 0]); };
  const pooled = (key, make, n = 3) => { let p = pools.get(key); if (!p) { p = { list: [], i: 0 }; for (let k = 0; k < n; k++) p.list.push(keep(make(mulberry(seed * 977 + k * 131 + key.length * 7)))); pools.set(key, p); } return p.list[p.i++ % p.list.length].clone(); };
  const model = (md, lightY) => { flatten(md); const body = bakeBody(md.userData.body), ud = md.userData;
    return { model: keep(md), body, fade: (body.userData.fade || ud.fade || []).slice(), roof: ud.roof || null, lightY, offGround: !!(TL.offGround && ud.kind === 'marsHouse' && TL.offGround.includes(ud.variant)) }; };
  const K = {
    house(R) { const mk = (r) => { const md = TL.house(r), ly = TL.lightY(md), h = TL.houseH(md); const o = model(md, ly); o.h = h; return o; }; return CA ? cached('house', CA.house, R, mk) : mk(R); },
    shop(R, tall, floors) { const mk = (r) => { const md = TL.shop(r, tall, floors), ly = TL.shopLightY(md), h = md.userData.h ?? md.userData.body.userData.h; const o = model(md, ly); o.h = h; return o; };
      return CA ? cached('shop:' + TL.shopKey(tall, floors), CA.shop, R, mk) : mk(R); },
    vehicle(kind, R) { return keep(TL.vehicle(kind, R)); },
    lamp() { const g = pooled('lamp', (r) => lampProto(TL.lamp(r)), 4); return { g, bulb: g.getObjectByName('bulb'), pool: g.getObjectByName('pool'), top: TL.lampTop }; },
    tree(R, where = 'park') { const kind = weighted(R, TL.treeKinds[where] || TL.treeKinds.park); return kind === 'rocks' ? K.rocks(R) : pooled('tree:' + kind, (r) => TL.tree(r, kind), 3); },
    rocks() { return pooled('rocks', (r) => TL.rocks(r), 4); },
    scenery(R) { const S = TL.scenery, what = weighted(R, S.list); used[what] = (used[what] || 0) + 1; if (S.max && S.max[what] != null && used[what] > S.max[what]) return null;
      if (what === 'rocks') return { g: K.rocks(R) };
      if (what === 'fire' && TL.fire) { const g = keep(TL.fire(R)), tick = g.userData.tick; g.userData = { kind: 'fire' }; return { g, tick, live: true }; }
      if (what === 'solar' && TL.solar) return { g: keep(TL.solar(R)), wide: true };
      return { g: pooled('tree:' + what, (r) => TL.tree(r, what), 3) }; },
    kerbParts() { const g = TL.kerb(); g.updateMatrixWorld(true); const out = []; g.traverse((m) => { if (!m.isMesh) return; const geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld); geo.scale(1 / 3, 1, 1); geo.computeBoundingBox(); out.push({ geo, mat: m.material }); });
      const y0 = Math.min(...out.map((p) => p.geo.boundingBox.min.y)); for (const p of out) p.geo.translate(0, -y0, 0); return out; },
    fenceRun(len) { return TL.fenceRun ? keep(TL.fenceRun(len)) : null; },
    windows(md, fn) { md.traverse((m) => { if (m.isMesh && m.material && m.material.type === 'MeshBasicMaterial' && !m.material.transparent && TL.litWin.includes(m.material.color.getHex())) m.material = fn(m.material); }); },
  };
  return K;
}
/* the same emptying of nested groups, for city.js (a shop's season pieces) */
export function flattenModel(md) { return flatten(md); }
