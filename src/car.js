// The player's car: a chunky sedan in the town's style, with headlights, dents and smoke as it takes damage.
import * as THREE from 'three';
import { ghostify } from './skins.js';
import { isFuture, isPast, hoverize, buildWagon, eraId, eraAnimate } from './era.js';
import { stoneCar, stoneVan, stoneTruck } from './eras/stoneLooks.js';
import { marsCar, marsVan, marsTruck } from './eras/marsLooks.js';
import { VSCULPT, sculptCar, carTrim, carExtras } from './vehicle2.js';

const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const M = (c) => new THREE.MeshLambertMaterial({ color: c });

/* the Stone Age and Mars Colony bring vehicles of their own (eras/stoneLooks.js, eras/marsLooks.js): a log car, a beast-drawn cart or a
   long-neck hauling a sled of boulders; a six-wheeled rover, a crew bus or an ore hauler. Traffic (no kind given) is a mix, mostly cars */
const ERA_RIDES = { stone: { car: () => stoneCar(), van: () => stoneVan(), truck: () => stoneTruck() }, mars: { car: (c) => marsCar(Math.random, c), van: (c) => marsVan(Math.random, c), truck: () => marsTruck() } };
const rideKind = () => { const r = Math.random(); return r < 0.58 ? 'car' : r < 0.84 ? 'van' : 'truck'; };
/* kind: 'car' | 'van' | 'truck' in an era with its own vehicles (traffic leaves it out: a mix); every other era always draws the car */
export function makeCar(color = 0x3f6fd8, skin = null, kind = null) {
  if (skin) color = skin.color;
  const g = new THREE.Group(), eid = eraId(), rides = ERA_RIDES[eid], own = !!rides && !(skin && skin.replace);
  const body = M(color), glass = M(0x5a86a8), dark = M(0x101416), head = new THREE.MeshBasicMaterial({ color: 0xffe27a }), tail = new THREE.MeshBasicMaterial({ color: 0xff3a3a });
  const part = (geo, mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m; };
  const partC = (geo, c, sx, sy, sz, x, y, z) => part(geo, M(c), sx, sy, sz, x, y, z);
  if (skin && skin.replace) { skin.dress(partC, 'car'); }
  else if (own) { const k = kind || rideKind(), m = rides[k](kind ? color : undefined); g.add(eraAnimate(m)); } /* (traffic: the era's own paint; a vehicle asked for by kind keeps its colour where it can) */
  else if (isPast()) buildWagon(g, 'car', color);
  else {
  part(box, body, 0.95, 0.38, 1.9, 0, 0.38, 0);
  part(box, body, 0.85, 0.12, 0.5, 0, 0.62, 0.6);
  part(box, glass, 0.82, 0.36, 1.0, 0, 0.72, -0.15);
  part(box, body, 0.86, 0.06, 1.02, 0, 0.93, -0.15);
  for (const [wx, wz] of [[-0.47, 0.6], [0.47, 0.6], [-0.47, -0.6], [0.47, -0.6]]) { const w = part(cyl, dark, 0.36, 0.16, 0.36, wx, 0.18, wz); w.rotation.z = Math.PI / 2; }
  for (const hx of [-0.32, 0.32]) { part(box, head, 0.18, 0.1, 0.05, hx, 0.44, 0.96); part(box, tail, 0.18, 0.08, 0.05, hx, 0.44, -0.96); }
  if (VSCULPT) carTrim(partC, color); /* bumpers, grille, mirrors (vehicle2.js) */
  if (skin) skin.dress(partC, 'car'); }
  const anim = VSCULPT && skin && !own ? carExtras(g, skin, partC) : null; /* bespoke ride parts and moving bits (vehicle2.js) */
  if (VSCULPT && !own) sculptCar(g); /* chamfered panels, real tyres (vehicle2.js) */
  if (skin && skin.ghost) ghostify(g);
  // headlight beams on the road ahead
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.14, depthWrite: false }));
  beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.03, 2.5); if (!isPast()) g.add(beam); /* (no headlights on a buggy or a beast; a Mars rover keeps them) */
  // smoke puffs appear as damage mounts
  const smokeMat = new THREE.MeshLambertMaterial({ color: 0x2a2a2e, transparent: true, opacity: 0.55, depthWrite: false });
  const smokes = []; for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(box, smokeMat); s.visible = false; g.add(s); smokes.push({ m: s, t: Math.random() }); }
  g.userData = { smokes, body, hp: 5, maxHp: 5, t: 0, anim };
  if (isFuture() && eid !== 'mars') hoverize(g); /* (Mars rovers roll on their wheels) */
  return g;
}

// wheels spin about their axle and animal-shaped rides walk, in proportion to distance travelled
const spokeMat = new THREE.MeshLambertMaterial({ color: 0x8a8f96 }), spokeGeo = new THREE.BoxGeometry(1, 1.1, 0.16);
function setupMotion(car) {
  const wheels = [], legs = [];
  car.traverse((m) => { if (!m.isMesh || !m.geometry) return; const t = m.geometry.type;
    if (t === 'CylinderGeometry' && Math.abs(m.rotation.z - Math.PI / 2) < 0.01 && m.scale.x === m.scale.z) { const sp = new THREE.Mesh(spokeGeo, spokeMat); m.add(sp); wheels.push(m); }
    else if (t === 'BoxGeometry' && m.scale.y >= 0.4 && m.scale.y > 2.4 * Math.max(m.scale.x, m.scale.z) && m.position.y - m.scale.y / 2 < 0.06) legs.push({ m, x: m.position.x, y: m.position.y, z: m.position.z, h: m.scale.y }); });
  car.motion = { wheels, legs, phase: 0 };
}
export function rollVehicle(car, dist) {
  if (!car.motion) setupMotion(car); const mo = car.motion;
  for (const w of mo.wheels) w.rotation.x += dist / Math.max(0.05, w.scale.x * 0.5);
  if (mo.legs.length) { mo.phase += dist * 3.2; mo.legs.forEach((L, i) => { const a = Math.sin(mo.phase + ((i % 2) ^ (L.z > 0 ? 1 : 0) ? Math.PI : 0)) * 0.55 * Math.min(1, dist * 30); const top = L.y + L.h / 2; L.m.rotation.x = a; L.m.position.y = top - Math.cos(a) * L.h / 2; L.m.position.z = L.z - Math.sin(a) * L.h / 2; }); }
}
export function animateCar(g, dt, moving) {
  const u = g.userData; u.t += dt; if (moving) rollVehicle(g, 6.5 * dt); if (u.anim) u.anim(dt, u.t, moving);
  // engine shake and damage smoke
  g.position.y = moving ? Math.sin(u.t * 40) * 0.01 : 0;
  const dmg = 1 - u.hp / u.maxHp; const n = Math.round(dmg * 4);
  u.smokes.forEach((s, i) => { s.m.visible = i < n; if (!s.m.visible) return; s.t += dt * 0.8; if (s.t > 1) s.t = 0; s.m.position.set(0.2 + Math.sin(u.t * 2 + i) * 0.15, 0.75 + s.t * 1.2, 0.5 - i * 0.2); s.m.scale.setScalar(0.2 + s.t * 0.5); s.m.material.opacity = 0.55 * (1 - s.t); });
}
