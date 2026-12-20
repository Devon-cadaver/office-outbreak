// Eras: the same towns in a different time. 'present' is the game as it is; 'future' swaps in glass towers, neon, pod
// houses, glowing roads, hover cars, jets and hover tanks. Every era is open from the start and keeps its own town
// progress and best scores, so each one is played through in order; the choice is saved on this device.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { ERAS, getEra, setEra } from './progress.js';
import { eraMeta } from './eras/list.js';
import { eraLook, eraId } from './eras/kits.js';
import { stoneTank, stoneShot, stonePlane, stoneChaser, stepLegs, flap } from './eras/stoneLooks.js';
import { marsTank, marsLaser, marsLander, marsChaser, applySky, MARS_SKY } from './eras/marsLooks.js';
import { VSCULPT } from './vehicle2.js';
import { sculptCannon } from './ally/unitLooks.js';
export { ERAS, getEra, setEra, levelKey, bestKey } from './progress.js';
export const isFuture = () => eraLook() === 'future'; /* the look family: Mars Colony builds as the Future until it has its own art (eras/kits.js) */
export { eraKit, eraFamily, eraLook, eraId } from './eras/kits.js';

// a vehicle floats instead of rolling: wheels hidden, lifted off the road over a glowing pad
const padGeo = new THREE.CircleGeometry(0.5, 20), padMats = new Map();
const padMat = (c) => { if (!padMats.has(c)) padMats.set(c, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); return padMats.get(c); };
export function hoverize(g, col = 0x3af0ff, lift = 0.32) {
  if (g.userData.hover) return g;
  if (g.userData.v3 && g.userData.v3.setEra) g.userData.v3.setEra('future'); /* a sculpted vehicle takes on its Future paint */
  g.traverse((m) => { if (m.isMesh && m.geometry && m.geometry.type === 'CylinderGeometry' && Math.abs(m.rotation.z - Math.PI / 2) < 0.01) m.visible = false; });
  const bb = new THREE.Box3().setFromObject(g), sz = bb.getSize(new THREE.Vector3()), s = g.scale.x || 1;
  for (const ch of g.children) ch.position.y += lift;
  const pad = new THREE.Mesh(padGeo, padMat(col)); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.05; pad.scale.set(sz.x / s * 1.1, sz.z / s * 1.1, 1); g.add(pad);
  g.userData.hover = true; return g;
}
// ---------- the Future's tank: a sleek silver-and-black hover tank with neon stripes and twin glowing laser cannons
// (call before hoverize). laserBolt() is its shot: a glowing beam bolt that flies straight ----------
const ftSilver = new THREE.MeshLambertMaterial({ color: 0xb8c0cc }), ftBlack = new THREE.MeshLambertMaterial({ color: 0x1a1c26 }), ftGlow = new THREE.MeshBasicMaterial({ color: 0xff4fd8 }), ftCyan = new THREE.MeshBasicMaterial({ color: 0x3af0ff });
export function futureTank(g) { if (g.userData.v3) { g.userData.laser = true; return g; } /* the sculpted tank is built as the hover tank already */
  let n = 0; g.traverse((m) => { if (m.isMesh && m.material && m.material.isMeshLambertMaterial) m.material = n++ % 2 ? ftSilver : ftBlack; });
  const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 10), add = (p, geo, mat, sx, sy, sz, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.x = rx; p.add(m); return m; };
  for (const x of [-0.44, 0.44]) add(g, box, ftCyan, 0.03, 0.04, 1.25, x, 0.42, 0); add(g, box, ftGlow, 0.5, 0.03, 0.05, 0, 0.58, 0.62);
  const tur = g.userData.turret; if (tur) { tur.traverse((m) => { if (m.isMesh && m.geometry.type === 'CylinderGeometry') m.visible = false; });
    for (const x of [-0.12, 0.12]) { add(tur, cyl, ftBlack, 0.06, 0.85, 0.06, x, 0.02, 0.55, Math.PI / 2); add(tur, cyl, ftGlow, 0.075, 0.1, 0.075, x, 0.02, 0.98, Math.PI / 2); for (const z of [0.4, 0.62]) add(tur, cyl, ftCyan, 0.07, 0.03, 0.07, x, 0.02, z, Math.PI / 2); }
    add(tur, box, ftCyan, 0.4, 0.04, 0.04, 0, 0.13, 0.31); }
  g.userData.laser = true; return g; }
const boltGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.4, 6).rotateX(Math.PI / 2), boltMat = new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
export function laserBolt() { const m = new THREE.Mesh(boltGeo, boltMat); const core = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color: 0xffffff })); core.scale.set(0.4, 0.4, 1); m.add(core); return m; }

// the seeding plane as a sleek jet: no propellers, silver and black with neon stripes and glowing engines
export function futurePlane(p) {
  if (p.userData.v3 && p.userData.v3.setEra) return p.userData.v3.setEra('future');
  const silver = new THREE.MeshLambertMaterial({ color: 0xc8d0dc }), black = new THREE.MeshLambertMaterial({ color: 0x1a1e2a }), neon = new THREE.MeshBasicMaterial({ color: 0x3af0ff });
  p.traverse((m) => { if (!m.isMesh) return; const c = m.material.color && m.material.color.getHex(); if (c === 0xf2f2f2) m.material = silver; else if (c === 0xf07a28) m.material = neon; else if (c === 0x2a2e33) m.visible = false; });
  for (const x of [-0.9, 0.9]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff4fd8 })); e.position.set(x, 0, 0.05); p.add(e); }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 10), new THREE.MeshBasicMaterial({ color: 0x8af4ff, transparent: true, opacity: 0.8 })); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 0, -1.45); p.add(tail);
  void black; return p;
}

// the era row under the level buttons: PRESENT / FUTURE (locked until Megacity is beaten); applies from the next round
export function eraPicker(after, onChange) { let row = document.getElementById('eraRow'); if (!row) { row = document.createElement('div'); row.id = 'eraRow'; after.after(row); }
  const cur = getEra(); row.innerHTML = '<span class="eraLbl">ERA</span>';
  for (const [id, name] of ERAS) { const b = document.createElement('button'); b.className = 'ghost eraBtn' + (id === cur ? ' on' : '');
    b.innerHTML = '<i>' + (eraMeta(id).icon || '🕰️') + '</i> <em>' + name.toUpperCase() + '</em>'; b.title = name; /* (a phone's start screen shows the icon and a short word) */
    b.addEventListener('click', (ev) => { ev.stopPropagation(); setEra(id); eraPicker(after, onChange); if (onChange) onChange(); });
    row.appendChild(b); } }

// ---------- the Wild West: horses pulling buggies, wagons and a stagecoach; a cannon for the army; a biplane ----------
export const isPast = () => eraLook() === 'past'; /* (the Stone Age too, until it has its own art) */
const WM = new Map(); const wm = (c) => { if (!WM.has(c)) WM.set(c, new THREE.MeshLambertMaterial({ color: c })); return WM.get(c); };
const BX = new THREE.BoxGeometry(1, 1, 1), WHEEL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const put = (parent, geo, c, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? wm(c) : c); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };
// a horse facing +z at z: legs are tall thin boxes standing on the ground, so the game's walk cycle swings them
export function horse(parent, x, z, coat = 0x6a4428) {
  const mane = coat === 0xe8e0d0 ? 0x8a8a88 : 0x2a1a10;
  put(parent, BX, coat, 0.34, 0.36, 0.95, x, 0.72, z); // body
  for (const [lx, lz] of [[-0.12, 0.34], [0.12, 0.34], [-0.12, -0.34], [0.12, -0.34]]) put(parent, BX, coat, 0.09, 0.56, 0.09, x + lx, 0.28, z + lz); // legs
  put(parent, BX, coat, 0.16, 0.42, 0.18, x, 0.98, z + 0.5, -0.6); put(parent, BX, coat, 0.16, 0.16, 0.36, x, 1.16, z + 0.72, 0.25); // neck, head
  put(parent, BX, mane, 0.05, 0.3, 0.2, x, 1.08, z + 0.44, -0.6); put(parent, BX, mane, 0.08, 0.32, 0.08, x, 0.68, z - 0.52, 0.5); // mane, tail
  for (const ex of [-0.05, 0.05]) put(parent, BX, coat, 0.04, 0.1, 0.04, x + ex, 1.3, z + 0.62);
}
const spokedWheel = (parent, x, y, z, r, c = 0x4a2e1a) => { const w = put(parent, WHEEL, c, r * 2, 0.07, r * 2, x, y, z, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) put(w, BX, 0xb08a5a, 0.06, 1.0, 0.06, 0, 0, 0, i * Math.PI / 3, 0, 0); return w; };
// car -> horse and buggy, van -> covered wagon, truck -> stagecoach, tank -> cannon. Sized like the car it replaces (+z is forward)
export function buildWagon(g, kind = 'car', paint = 0x8a3a2a) {
  if (kind === 'tank') return buildCannon(g);
  const coats = [0x6a4428, 0x3a2418, 0xa0703a, 0xe8e0d0, 0x2a2420];
  if (kind === 'car') { horse(g, 0, 0.75, coats[(Math.random() * coats.length) | 0]); put(g, BX, paint, 0.75, 0.24, 0.8, 0, 0.62, -0.5); put(g, BX, 0x2a1a10, 0.7, 0.1, 0.5, 0, 0.82, -0.62);
    put(g, BX, 0x1a1a1c, 0.8, 0.04, 0.6, 0, 1.25, -0.55); for (const sx of [-0.36, 0.36]) { put(g, BX, 0x4a2e1a, 0.04, 0.04, 0.9, sx * 0.5, 0.62, 0.15); put(g, BX, 0x2a1a10, 0.03, 0.45, 0.03, sx, 1.03, -0.6); spokedWheel(g, sx * 1.2, 0.36, -0.55, 0.36); } }
  else if (kind === 'van') { horse(g, -0.2, 0.95, coats[0]); horse(g, 0.2, 0.95, coats[2]); put(g, BX, 0x7a5232, 0.9, 0.3, 1.3, 0, 0.62, -0.5); for (let i = 0; i < 4; i++) put(g, WHEEL, 0xf0e8d0, 0.95, 1.0, 0.75, 0, 0.82, -1.05 + i * 0.36, Math.PI / 2, 0, 0); // white canvas hoops
    for (const sx of [-0.48, 0.48]) for (const sz of [-0.05, -0.95]) spokedWheel(g, sx, 0.34, sz, 0.34); }
  else { horse(g, -0.2, 1.05, coats[1]); horse(g, 0.2, 1.05, coats[4]); put(g, BX, paint === 0x8a3a2a ? 0x6a1a1a : paint, 0.85, 0.75, 1.1, 0, 0.95, -0.55); put(g, BX, 0xd8b04a, 0.88, 0.05, 1.13, 0, 1.34, -0.55); put(g, BX, 0x2a1a10, 0.7, 0.12, 0.7, 0, 1.43, -0.55);
    for (const sx of [-0.43, 0.43]) { put(g, BX, 0x1a1a24, 0.02, 0.3, 0.4, sx, 1.05, -0.5); for (const sz of [-0.1, -1.0]) spokedWheel(g, sx * 1.1, 0.38, sz, 0.38); } put(g, BX, 0x2a1a10, 0.6, 0.08, 0.3, 0, 1.0, 0.15); }
  return g;
}
// the army's cannon: a bronze barrel on a wooden carriage with two big wheels. userData.turret aims it, like the tank's
export function buildCannon(g = new THREE.Group()) {
  if (VSCULPT) return sculptCannon(g);
  put(g, BX, 0x5a3a24, 0.5, 0.18, 1.2, 0, 0.42, -0.2, 0.18); for (const sx of [-0.4, 0.4]) spokedWheel(g, sx, 0.42, 0.1, 0.42);
  const turret = new THREE.Group(); turret.position.set(0, 0.62, 0.05); g.add(turret);
  const brass = new THREE.MeshPhongMaterial({ color: 0xb8863a, shininess: 50 }); put(turret, WHEEL, brass, 0.26, 1.3, 0.26, 0, 0.05, 0.4, Math.PI / 2 - 0.12); put(turret, WHEEL, brass, 0.34, 0.12, 0.34, 0, 0.12, 1.02, Math.PI / 2 - 0.12); put(turret, BX, 0x2a1a10, 0.2, 0.2, 0.2, 0, 0.02, -0.25);
  g.userData.turret = turret; return g;
}
// the storm chaser in a stagecoach: two horses, a big box camera on a tripod on the roof, and the camera's flash
export function buildChaserCoach() {
  const g = new THREE.Group(); buildWagon(g, 'truck', 0x2a3a5a);
  const mast = new THREE.Group(); mast.position.set(0, 1.5, -0.55); g.add(mast); for (const a of [0, 2.1, 4.2]) put(mast, BX, 0x2a1a10, 0.03, 0.5, 0.03, Math.cos(a) * 0.1, 0.22, Math.sin(a) * 0.1, Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
  put(mast, BX, 0x1a1a1c, 0.26, 0.22, 0.3, 0, 0.55, 0); put(mast, WHEEL, 0x8a8a90, 0.14, 0.12, 0.14, 0, 0.55, 0.2, Math.PI / 2); g.userData.mast = mast;
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); flash.position.set(0, 2.1, -0.3); g.add(flash); g.userData.flash = flash;
  g.scale.setScalar(1.15); return g;
}
// the seeding plane as an early biplane: canvas and wood, a second wing on struts
export function pastPlane(p) {
  if (p.userData.v3 && p.userData.v3.setEra) return p.userData.v3.setEra('past');
  const canvas = wm(0xe8dcc0), red = wm(0xa83a2a);
  p.traverse((m) => { if (!m.isMesh) return; const c = m.material.color && m.material.color.getHex(); if (c === 0xf2f2f2) m.material = canvas; else if (c === 0xf07a28) m.material = red; });
  put(p, BX, red, 3.2, 0.06, 0.55, 0, 0.6, 0.1); for (const x of [-1.2, -0.5, 0.5, 1.2]) put(p, BX, 0x4a2e1a, 0.04, 0.55, 0.04, x, 0.32, 0.1);
  return p;
}

/* ---------- the Stone Age and Mars Colony: units of their own (eras/stoneLooks.js, eras/marsLooks.js). Each helper here gives null
   in every other era, so the caller builds its family's own unit exactly as before (the Wild West's cannon, the Future's hover tank).
   Nothing of theirs hovers: a Stone Age beast walks, a Mars rover rolls. ---------- */
const MARS = () => eraId() === 'mars', STONE = () => eraId() === 'stone';
/* a Stone Age beast walks as it moves (its legs swing with the ground it covers, and come back to rest when it stops) and a flier
   flaps its wings: worked out as its body is drawn, so no game loop has to know about it. g: a model with userData.legs or .wings */
export function eraAnimate(g) { const u = g.userData, body = g.children.find((c) => c.isMesh); if (!body || (!u.legs && !u.wings)) return g;
  let lx = null, lz = 0, ph = Math.random() * 6, amp = 0, t0 = 0;
  body.onBeforeRender = () => { const now = performance.now() / 1000; if (now === t0) return; const dt = t0 ? Math.min(0.1, now - t0) : 0; t0 = now; if (u.wings) flap(g, now);
    if (!u.legs) return; const e = body.matrixWorld.elements, x = e[12], z = e[14], sc = Math.hypot(e[0], e[1], e[2]) || 1; let d = lx == null ? 0 : Math.hypot(x - lx, z - lz) / sc; lx = x; lz = z; if (d > 1.5) d = 0; /* (a jump: placed somewhere new) */
    const want = dt > 0 ? 0.45 * Math.min(1, d / dt / 0.8) : 0; amp += (want - amp) * Math.min(1, dt * 6); ph += d * 0.7; stepLegs(g, ph, amp); };
  return g; }
/* the army's tank (null: the family's own). The Stone Age: a woolly mammoth with a catapult (userData.turret); Mars: a crawler with a laser */
export function eraTank() { const g = STONE() ? eraAnimate(stoneTank()) : MARS() ? marsTank() : null; if (g) { g.userData.muzzle = STONE() ? [0, 0.55, 0.2] : [0, 0.12, 1.15]; g.userData.eraShared = true; } return g; } /* userData.muzzle: where the shot leaves, in turret space */
/* the seeding plane: a crested flier with a rider (it flaps) or a cargo lander (its rotors spin with the plane's own propeller code) */
export function eraSeeder() { const g = STONE() ? eraAnimate(stonePlane()) : MARS() ? marsLander() : null; if (g) g.userData.eraShared = true; return g; }
/* the storm chaser: a two-legged runner with a rider and a wind pole, or a dune buggy (userData.mast, userData.flash) */
export function eraChaser() { const g = STONE() ? eraAnimate(stoneChaser()) : MARS() ? marsChaser() : null; if (g) g.userData.eraShared = true; return g; } /* eraShared: its shapes and paints are shared with others of its kind, so whoever clears it away must not dispose of them */
/* the tank's big shot: 'boulder' (lobbed in an arc, a thud), 'laser' (Mars: an orange bolt and the laser sound), or null (the family's own) */
/* the era dresses and arms its own soldiers (a spear, a laser rifle): no gun to add */
export const ownArmy = () => STONE() || MARS();
export const eraShot = () => (STONE() ? 'boulder' : MARS() ? 'laser' : null);
export const eraShotMesh = () => (STONE() ? stoneShot() : marsLaser());
/* a soldier's small shot (null: the family's own tracer). The Stone Age: 'spear' (a thrown spear, or now and then a sling stone: both arc a
   little); Mars: 'pew' (a short orange laser bolt, the crawler's in small). Only the look and the sound: the shot flies and hits as before */
export const eraSmall = () => (STONE() ? 'spear' : MARS() ? 'pew' : null);
let SPEAR_GEO = null, SPEAR_MAT = null, SLING_GEO = null, SLING_MAT = null;
/* the thrown spear: a wooden shaft along +z with a flint head and a hide binding, colours in the vertices (one shape, one paint: the army's
   batches draw hundreds of them in one go) */
export function spearGeo() { if (SPEAR_GEO) return SPEAR_GEO; const paint = (geo, c) => { const col = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const shaft = paint(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5).rotateX(Math.PI / 2).toNonIndexed(), 0x8a5a2a), head = paint(new THREE.ConeGeometry(0.06, 0.2, 5).rotateX(Math.PI / 2).translate(0, 0, 0.53).toNonIndexed(), 0x8a8a90),
    bind = paint(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 5).rotateX(Math.PI / 2).translate(0, 0, 0.41).toNonIndexed(), 0xd8a050);
  for (const g of [shaft, head, bind]) { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); }
  SPEAR_GEO = mergeGeometries([shaft, head, bind]); return SPEAR_GEO; }
export const spearMat = () => SPEAR_MAT || (SPEAR_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
/* the mesh for one small shot, flying along +z: a spear (or a sling stone, kind 'stone'), or a short orange bolt */
export function eraSmallShot() { if (MARS()) { const m = marsLaser(); m.scale.set(0.7, 0.7, 0.45); return m; }
  if (Math.random() < 0.3) { if (!SLING_GEO) { SLING_GEO = new THREE.DodecahedronGeometry(0.09, 0); SLING_MAT = new THREE.MeshLambertMaterial({ color: 0x9a8a78, flatShading: true }); } const m = new THREE.Mesh(SLING_GEO, SLING_MAT); m.userData.sling = true; return m; }
  return new THREE.Mesh(spearGeo(), spearMat()); }
/* the sky (no other era changes it): each game sets its own background, fog and lights, then calls this after making them and after each
   round's town (before the season's own tint, so Halloween still turns the light purple). Mars: the warm dusk of MARS_SKY. The Stone Age:
   the game's own sky, a little warmer, so its pale stone reads as sandstone instead of mint-grey under the teal light. Every other era:
   nothing at all. Returns true when it changed something */
const SKY0 = new WeakMap(), c3 = new THREE.Color();
const warm = (hex, to, k) => c3.setHex(hex).lerp(new THREE.Color(to), k).getHex();
export function eraSky(scene, hemi, sun) { const st = STONE(); if (!hemi) return false; let b = SKY0.get(hemi);
  if (!st && !MARS()) { if (!b) return false; /* back from a new era on the same page: the game's own sky again */
    hemi.color.setHex(b.hc); hemi.groundColor.setHex(b.hg); if (sun && b.sc != null) sun.color.setHex(b.sc); if (scene && b.bg != null) scene.background = new THREE.Color(b.bg); if (scene && scene.fog && b.fog != null) scene.fog.color.setHex(b.fog); return true; }
  if (!b) { b = { bg: scene && scene.background && scene.background.isColor ? scene.background.getHex() : null, fog: scene && scene.fog ? scene.fog.color.getHex() : null, hc: hemi.color.getHex(), hg: hemi.groundColor.getHex(), sc: sun ? sun.color.getHex() : null }; SKY0.set(hemi, b); }
  if (!st) { applySky(scene, hemi, sun, MARS_SKY.pick); return true; }
  hemi.color.setHex(warm(b.hc, 0xffe2b8, 0.42)); hemi.groundColor.setHex(warm(b.hg, 0x5a3c24, 0.45)); if (sun && b.sc != null) sun.color.setHex(warm(b.sc, 0xffe6c4, 0.5));
  if (scene && b.bg != null && scene.background && scene.background.isColor) scene.background.setHex(warm(b.bg, 0x30281a, 0.35)); if (scene && scene.fog && b.fog != null) scene.fog.color.setHex(warm(b.fog, 0x30281a, 0.35));
  return true; }
