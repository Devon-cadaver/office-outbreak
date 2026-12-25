// Zombie Air Raid: the player's two aircraft, the airfield they fly from, and what they drop and fire. Built from the
// same plain boxes and cylinders as the town and the other games' vehicles, then merged so each costs only a few draws.
//   NAPALM BOMBER: the cloud-seeding plane from Tornado Time! repainted in army olive, with its napalm canisters slung
//     under the wings (they go one by one as you drop them, so the plane itself shows what is left).
//   ROCKET HELI: the gunship from Tornado Time!, repainted in army colours, with orange rocket tips.
//   AIRFIELD: a runway, a helipad, a hangar, a control tower with a turning beacon, a fuel truck and a stack of ammo,
//     with a big green ring round it: fly inside the ring to reload and repair.
import * as THREE from 'three';
import { mergeParts } from '../perf.js';
import { makePlane } from '../ally/units.js';
import { makeGunship } from '../ally/foeModels.js';
import { VSCULPT, sculptBomber, sculptHeli, setVPaint } from '../vehicle2.js';
import { eraId } from '../eras/kits.js';
import { eraAnimate, eraSmallShot } from '../era.js';
import { stonePlane } from '../eras/stoneLooks.js';
import { marsGunship } from '../ally/foeModels.js';
import { marsLaser } from '../eras/marsLooks.js';
import { eraAirfield } from '../eras/unitExtras.js';

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
const L = (c) => new THREE.MeshLambertMaterial({ color: c }), B = (c) => new THREE.MeshBasicMaterial({ color: c });
const put = (g, geo, mat, sx, sy, sz, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };

// Repaint a model. Colours that mergeParts has baked into the vertices are swapped there; colours still on a material get
// a fresh copy of that material (so the original game's planes keep their own paint). map: [[fromHex, toHex], ...]
export function recolor(root, map) {
  const pairs = map.map(([a, b]) => [new THREE.Color(a), new THREE.Color(b), a, b]);
  root.traverse((m) => { if (!m.isMesh) return; const mt = m.material;
    if (mt && mt.color && !mt.vertexColors) { const h = mt.color.getHex(); for (const p of pairs) if (h === p[2]) { m.material = mt.clone(); m.material.color.setHex(p[3]); break; } }
    const col = m.geometry && m.geometry.attributes.color; if (!col || !mt || !mt.vertexColors) return; const a = col.array;
    for (let i = 0; i < a.length; i += 3) for (const [ca, cb] of pairs) if (Math.abs(a[i] - ca.r) < 0.004 && Math.abs(a[i + 1] - ca.g) < 0.004 && Math.abs(a[i + 2] - ca.b) < 0.004) { a[i] = cb.r; a[i + 1] = cb.g; a[i + 2] = cb.b; break; }
    col.needsUpdate = true; });
}

// Behind a tall building the aircraft would vanish from view. A gold silhouette of it is drawn first, through everything
// (no depth test), and then the aircraft itself on top: wherever the aircraft can be seen it covers its silhouette, so the
// gold only shows where a building is in the way. (Both are drawn in the solid pass, after the town: renderOrder 5, then 6)
const xrayMat = new THREE.MeshBasicMaterial({ color: 0x765a16, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
export function addXray(g) { g.traverse((m) => { if (m.isMesh) m.renderOrder = 6; }); const x = new THREE.Group(); x.name = 'xray';
  /* (Dec 20 2026, Sean: the Stone Age heli 'has a weird yellow blade when over land that goes away over water') the rotors, propellers and tail fans spin, their copy here would not: it stood still and glowed through the turning leaves. So the see-through copy leaves them out */
  const spin = [...(g.userData.props || []), g.userData.tail].filter(Boolean); g.traverse((o) => { for (const k of ['wings', 'legs']) if (Array.isArray(o.userData[k])) spin.push(...o.userData[k]); }); /* (Dec 25 2026, Sean: yellow wings under the Stone Age flier's wings) a flier's flapping wings and a beast's swinging legs move too: the same */ for (const p of spin) p.userData.xraySkip = true;
  for (const ch of g.children.slice()) { if (ch.isInstancedMesh) continue; const c = ch.clone(true); c.traverse((m) => { if (m.userData.xraySkip) { m.visible = false; return; } if (!m.isMesh) return; if (m.isInstancedMesh || (m.material && m.material.transparent)) { m.visible = false; return; } m.material = xrayMat; m.renderOrder = 5; }); x.add(c); }
  for (const p of spin) delete p.userData.xraySkip;
  g.add(x); return x; }

// a napalm canister: a fat olive drum with a yellow band. The same shape hangs under the wings and falls from them
const canGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.46, 8).rotateX(Math.PI / 2), canMat = L(0x39461f);
export function makeCanister() { const m = new THREE.Mesh(canGeo, canMat); m.scale.setScalar(1.3); return m; }

export function makeBomber() {
  if (VSCULPT) { const g = sculptBomber('default'); g.scale.setScalar(1.22); addPods(g); addXray(g); return g; } /* the sculpted bomber (vehicle2.js) */
  const g = makePlane(); g.scale.setScalar(1.22);
  recolor(g, [[0xf2f2f2, 0x56653a], [0xf07a28, 0x3b4828], [0x5a86a8, 0x7ab0d0]]); // army olive, darker wings, a lighter canopy
  // the propellers keep spinning, so each one sits in a group of its own and is left out of the merge
  for (const p of g.userData.props) { const pv = new THREE.Group(); pv.position.copy(p.position); p.position.set(0, 0, 0); g.add(pv); pv.add(p); }
  const sand = L(0xc8b070), dark = L(0x2a3020);
  put(g, box, sand, 0.44, 0.44, 0.1, 0, 0, 0.92); put(g, box, sand, 0.08, 0.3, 0.3, 0, 0.32, -1.05); // a sand band round the nose and one on the tail fin, so it reads against the town
  put(g, box, dark, 0.3, 0.2, 1.1, 0, -0.27, 0.05); // a belly pannier the canisters are fed from
  mergeParts(g); addPods(g); addXray(g); return g;
}
// the canisters under the wings: one batch; as many are drawn as are left (see setPods)
function addPods(g, geo = canGeo, mat = canMat, sx = 1, dy = 0) { /* (sx, dy: an era's own aircraft spreads them less, or hangs them lower) */
  const pods = new THREE.InstancedMesh(geo, mat, POD_X.length), m4 = new THREE.Matrix4(); let i = 0; pods.userData.sx = sx; pods.userData.dy = dy;
  for (const x of POD_X) { m4.makeTranslation(x * sx, (x > -0.2 && x < 0.2 ? -0.38 : -0.14) + dy, 0.12); pods.setMatrixAt(i++, m4); }
  pods.instanceMatrix.needsUpdate = true; pods.frustumCulled = false; g.add(pods); g.userData.pods = pods;
}
// show n canisters still hanging under the plane (the outermost go first, the two under the belly last)
const POD_X = [-1.32, -1.12, -0.5, -0.32, -0.1, 0.1, 0.32, 0.5, 1.12, 1.32], POD_ORDER = [0, 9, 1, 8, 2, 7, 3, 6, 4, 5];
export function setPods(g, n) { const pods = g.userData.pods; if (!pods) return; if (pods.userData.n === n) return; pods.userData.n = n; const m4 = new THREE.Matrix4(), N = POD_X.length;
  const keep = POD_ORDER.slice(N - Math.max(0, Math.min(N, n))); let k = 0; const sx = pods.userData.sx || 1, dy = pods.userData.dy || 0; for (const j of keep) { const x = POD_X[j]; m4.makeTranslation(x * sx, (x > -0.2 && x < 0.2 ? -0.38 : -0.14) + dy, 0.12); pods.setMatrixAt(k++, m4); } pods.count = k; pods.instanceMatrix.needsUpdate = true; }

export function makeHeli() {
  if (VSCULPT) { const g = sculptHeli('default'); g.scale.setScalar(1.3 * 0.95); addXray(g); return g; } /* the sculpted heli (vehicle2.js) */
  const g = makeGunship(); g.scale.setScalar(1.3);
  recolor(g, [[0x6a7c8c, 0x55643c], [0x3a4650, 0x2c3422], [0xf0c020, 0xc8b070], [0xc23b3b, 0x46552e], [0x9fe8ff, 0xff8a3a]]); // army olive, sand bands, orange rocket tips
  addXray(g); return g;
}

/* ---------- the Stone Age and Mars: their own aircraft when the player flies the DEFAULT look (a chosen skin keeps the usual aircraft under it,
   in every era). Same sizes, same pods (setPods), the same userData.props (a bomber's spin about z, a heli's about y) and tail, so the game
   flies them exactly as it flies its own. eraCraft(kind): null in every other era ---------- */
const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6), sph = new THREE.SphereGeometry(0.5, 10, 7), cone = new THREE.ConeGeometry(0.5, 1, 10);
const rod = (par, mat, a, b, r) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = new THREE.Mesh(rodGeo, mat); m.scale.set(r, d.length(), r); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); par.add(m); return m; };
const rockGeo = new THREE.DodecahedronGeometry(0.11, 0), podRockGeo = new THREE.DodecahedronGeometry(0.165, 0), rockMat = new THREE.MeshLambertMaterial({ color: 0x9a8a78, flatShading: true });
const chargeGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8).rotateX(Math.PI / 2), chargeMat = L(0xff7a2a);
/* the Stone Age bomber: a big crested flier in hide-brown with its rider, bone struts along the wings and hide bags at its sides; boulders
   hang under it on ropes (the pods). Its wings flap (no propellers) */
function stoneBomber() { const g = new THREE.Group(), f = stonePlane(), body = f.children.find((c) => c.isMesh), bone = L(0xf0e6d0), hide = L(0x8a5a2a), rope = L(0xc8a060);
  if (body) setVPaint(body.material, { body: 0x9a6a3e, wing: 0xd8b888, stripe: 0xe8402a });
  for (const w of f.userData.wings) { const s = w.position.x < 0 ? -1 : 1; rod(w, bone, [0, 0.07, 0.32], [s * 1.62, 0.07, 0.1], 0.035); rod(w, bone, [s * 0.35, 0.07, 0.3], [s * 0.95, 0.07, -0.32], 0.025); put(w, sph, bone, 0.09, 0.09, 0.09, s * 1.62, 0.07, 0.1); }
  for (const s of [-1, 1]) { put(f, box, hide, 0.2, 0.24, 0.34, s * 0.3, -0.28, -0.1); rod(f, rope, [s * 0.16, -0.05, 0.12], [s * 0.4, -0.3, 0.12], 0.012); }
  g.add(eraAnimate(f)); g.scale.setScalar(1.22); addPods(g, podRockGeo, rockMat, 0.42, -0.12); /* (boulders half as big again as a dropped one's core, so they read at game zoom) */ g.userData.props = []; return g; }
/* the Stone Age heli: a wicker basket with its rider under a rotor of three great palm leaves on a log mast, a log tail with a little leaf fan,
   hide bags of stones at its sides and a bone prow */
function stoneHeli() { const g = new THREE.Group(), wick = L(0xb88a4a), band = L(0x7a5228), leaf = L(0x5aa03a), rib = L(0x3a6a22), log = L(0x6a4426), bone = L(0xf0e6d0), skin = L(0xd8a070), hair = L(0x3a2216), hide = L(0xc8803a);
  put(g, cyl, wick, 0.95, 0.5, 1.05, 0, -0.05, 0.05); for (const y of [-0.24, 0.14]) put(g, cyl, band, 0.98, 0.06, 1.08, 0, y, 0.05);
  put(g, box, hide, 0.3, 0.3, 0.22, 0, 0.32, 0.14); put(g, sph, skin, 0.25, 0.25, 0.25, 0, 0.58, 0.16); put(g, sph, hair, 0.28, 0.15, 0.28, 0, 0.68, 0.13); put(g, box, hide, 0.08, 0.22, 0.08, 0.16, 0.38, 0.32).rotation.x = -0.9;
  rod(g, log, [0, 0.1, -0.3], [0, 1.08, -0.22], 0.06); rod(g, log, [-0.25, 0.1, -0.1], [0, 1.05, -0.22], 0.04); rod(g, log, [0.25, 0.1, -0.1], [0, 1.05, -0.22], 0.04); put(g, sph, bone, 0.2, 0.14, 0.2, 0, 1.1, -0.22);
  rod(g, log, [0, 0.05, -0.45], [0, 0.25, -1.75], 0.06); put(g, sph, bone, 0.14, 0.14, 0.18, 0, 0.26, -1.78);
  rod(g, bone, [0, 0.0, 0.55], [0, 0.18, 0.95], 0.035); put(g, cone, bone, 0.07, 0.18, 0.07, 0, 0.22, 1.0).rotation.x = 1.2;
  for (const s of [-1, 1]) { put(g, sph, hide, 0.3, 0.3, 0.42, s * 0.62, -0.12, 0.15); put(g, box, band, 0.04, 0.32, 0.04, s * 0.48, 0.02, 0.15); }
  const rotor = new THREE.Group(); rotor.position.set(0, 1.16, -0.22); g.add(rotor);
  for (let i = 0; i < 3; i++) { const a = i * 2.094, c = Math.cos(a), s = Math.sin(a), l = put(rotor, sph, leaf, 1.5, 0.03, 0.34, c * 0.78, 0, -s * 0.78); l.rotation.y = a; const r = put(rotor, box, rib, 1.4, 0.03, 0.03, c * 0.75, 0.015, -s * 0.75); r.rotation.y = a; }
  const tail = new THREE.Group(); tail.position.set(0.1, 0.26, -1.72); g.add(tail); for (const r of [0, Math.PI / 2]) { const l = put(tail, sph, leaf, 0.05, 0.6, 0.16, 0, 0, 0); l.rotation.x = r; }
  mergeParts(g); g.userData.props = [rotor]; g.userData.tail = tail; g.scale.setScalar(1.3); return g; }
/* the Mars bomber: a sleek rocket plane, dust-white with orange bands, swept delta wings with orange fins, a glass canopy with the pilot in a
   helmet, twin engines glowing orange; small orange charges under it (the pods). No propellers */
const deltaGeo = (s) => { const sh = new THREE.Shape(), pts = [[0, 0.55], [1.45 * s, -0.32], [1.45 * s, -0.55], [0, -0.62]]; pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); return new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }).rotateX(Math.PI / 2); };
const DELTA = [deltaGeo(-1), deltaGeo(1)];
function marsBomber() { const g = new THREE.Group(), white = L(0xece6dc), orange = L(0xff7a2a), dark = L(0x3a3236), glass = L(0x5a7a9a), glow = B(0xff6a2a), hot = B(0xfff0c0), gold = B(0xffc23a);
  put(g, cyl, white, 0.36, 1.9, 0.36, 0, 0, -0.05).rotation.x = Math.PI / 2; put(g, cone, white, 0.36, 0.7, 0.36, 0, 0, 1.25).rotation.x = Math.PI / 2; put(g, cone, orange, 0.12, 0.2, 0.12, 0, 0, 1.6).rotation.x = Math.PI / 2;
  for (const z of [0.55, -0.55]) put(g, cyl, orange, 0.38, 0.08, 0.38, 0, 0, z).rotation.x = Math.PI / 2;
  put(g, sph, glass, 0.26, 0.22, 0.55, 0, 0.16, 0.5); put(g, sph, white, 0.16, 0.16, 0.16, 0, 0.22, 0.42); put(g, box, gold, 0.12, 0.05, 0.02, 0, 0.23, 0.5);
  for (const geo of DELTA) { const w = new THREE.Mesh(geo, white); w.position.set(0, -0.02, -0.15); g.add(w); }
  for (const s of [-1, 1]) { put(g, box, orange, 0.04, 0.3, 0.42, s * 1.43, 0.1, -0.5); put(g, box, orange, 1.25, 0.012, 0.05, s * 0.8, -0.012, -0.74); } /* a thin orange trim along each wing's trailing edge */
  put(g, box, white, 0.04, 0.5, 0.5, 0, 0.28, -0.8); put(g, box, orange, 0.05, 0.12, 0.3, 0, 0.5, -0.88);
  for (const s of [-1, 1]) { put(g, cyl, dark, 0.2, 0.5, 0.2, s * 0.26, -0.06, -0.85).rotation.x = Math.PI / 2; put(g, cyl, glow, 0.16, 0.04, 0.16, s * 0.26, -0.06, -1.11).rotation.x = Math.PI / 2; put(g, cyl, hot, 0.08, 0.05, 0.08, s * 0.26, -0.06, -1.12).rotation.x = Math.PI / 2; }
  mergeParts(g); g.scale.setScalar(1.22); addPods(g, chargeGeo, chargeMat, 0.9, -0.04); g.userData.props = []; return g; }
/* the Mars heli: the colony's quad-rotor drone with a glass pilot pod on top (a pilot in a white helmet) */
function marsHeli() { const g = new THREE.Group(), d = marsGunship(), pod = new THREE.MeshLambertMaterial({ color: 0x9fd8f0, transparent: true, opacity: 0.45, depthWrite: false });
  put(d, sph, L(0xece6dc), 0.24, 0.24, 0.24, 0, 0.5, 0.12); put(d, box, B(0xffc23a), 0.16, 0.06, 0.03, 0, 0.51, 0.24); put(d, sph, pod, 0.52, 0.42, 0.56, 0, 0.48, 0.12);
  g.add(d); g.userData.props = d.userData.props; g.userData.tail = d.userData.tail; g.scale.setScalar(1.3); return g; }
export function eraCraft(kind) { const id = eraId(); if (id !== 'stone' && id !== 'mars') return null; const g = kind === 'heli' ? (id === 'stone' ? stoneHeli() : marsHeli()) : id === 'stone' ? stoneBomber() : marsBomber();
  g.userData.eraCraft = id; addXray(g); return g; }
/* what falls and flies from an era's own aircraft (null: the usual canister and rocket). The Stone Age drops a boulder and its heli throws
   fire-hardened spears; Mars drops a small orange charge and fires orange bolts */
export function eraCanister() { const id = eraId(); if (id === 'stone') { const m = new THREE.Mesh(rockGeo, rockMat); m.scale.setScalar(1.6); return m; } if (id === 'mars') { const m = new THREE.Mesh(chargeGeo, chargeMat); m.scale.setScalar(1.3); return m; } return null; }
export function eraRocket() { const id = eraId(); if (id === 'stone') { const m = eraSmallShot(); m.scale.setScalar(1.6); return m; } if (id === 'mars') { const m = marsLaser(); m.scale.set(1.1, 1.1, 0.6); return m; } return null; }

// a rocket: olive body, red nose, a hot glow at the back. Two draws. Built once: every shot is a copy that shares its
// geometry and paint, so a round of a few hundred rockets leaves nothing behind on the graphics card
let ROCKET = null;
export function makeRocket() {
  if (!ROCKET) { const g = new THREE.Group(); put(g, cyl, L(0x7c8466), 0.11, 0.55, 0.11, 0, 0, 0).rotation.x = Math.PI / 2;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 8), L(0xc23b3b)); nose.rotation.x = Math.PI / 2; nose.position.z = 0.35; g.add(nose);
    for (const r of [0, Math.PI / 2]) put(g, box, L(0x3a4028), 0.26, 0.02, 0.12, 0, 0, -0.22, 0).rotation.z = r;
    put(g, new THREE.SphereGeometry(1, 8, 6), B(0xffc060), 0.09, 0.09, 0.13, 0, 0, -0.32);
    mergeParts(g); g.scale.setScalar(1.3); ROCKET = g; }
  return ROCKET.clone();
}

// ---------- the airfield. Local +z points away from town: the runway runs along x on the far side, the helipad, tower,
// hangar and fuel truck stand on the town side. BASE_R is the green ring: inside it you reload and repair ----------
export const BASE_R = 6.4;
export function makeAirfield() {
  const g = new THREE.Group(), white = B(0xdfe6ea);
  { const e = eraAirfield(g); if (e) return finishAirfield(g, e.beacon, e.sock); } /* (the Stone Age's and Mars's own airfield: eras/unitExtras.js) */
  put(g, box, L(0x41484c), 31, 0.08, 9, 0, 0.04, 0); // the apron: concrete
  put(g, box, L(0x24282b), 29, 0.03, 3.1, 0, 0.095, 2.25); // the runway
  for (let x = -12; x <= 12; x += 3) put(g, box, white, 1.5, 0.01, 0.14, x, 0.115, 2.25); // centre line
  for (const s of [-1, 1]) for (const dz of [-1.05, -0.35, 0.35, 1.05]) put(g, box, white, 0.9, 0.01, 0.22, s * 13.7, 0.115, 2.25 + dz); // threshold bars
  const amber = B(0xffd24a); for (let x = -14; x <= 14; x += 2) for (const z of [0.6, 3.9]) put(g, box, amber, 0.16, 0.12, 0.16, x, 0.12, z); // edge lights
  for (const [s, c] of [[-1, 0x7dff3a], [1, 0xff4a3a]]) for (const dz of [-1, 0, 1]) put(g, box, B(c), 0.18, 0.14, 0.18, s * 14.6, 0.13, 2.25 + dz); // green at one end, red at the other
  // the helipad
  const hp = new THREE.Group(); hp.position.set(-2.6, 0, -1.6); g.add(hp); // inside the ring, so a helicopter sitting on it reloads
  put(hp, cyl, L(0xd8b42a), 4.5, 0.03, 4.5, 0, 0.1, 0); put(hp, cyl, L(0x2a2e31), 3.8, 0.035, 3.8, 0, 0.11, 0);
  put(hp, box, white, 0.24, 0.01, 1.5, -0.5, 0.135, 0); put(hp, box, white, 0.24, 0.01, 1.5, 0.5, 0.135, 0); put(hp, box, white, 1.0, 0.01, 0.24, 0, 0.135, 0);
  const green = B(0x7dff3a); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; put(hp, box, green, 0.16, 0.12, 0.16, Math.cos(a) * 2.45, 0.13, Math.sin(a) * 2.45); }
  // the hangar: an arched roof with its doors open to the runway
  const hg = new THREE.Group(); hg.position.set(9.8, 0, -1.7); g.add(hg); const roof = L(0x6c7462);
  { const arch = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 5.2, 14, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), roof); hg.add(arch);
    const back = new THREE.Mesh(new THREE.CircleGeometry(2.3, 14, 0, Math.PI), roof); back.position.z = -2.6; back.rotation.y = Math.PI; hg.add(back);
    const door = new THREE.Mesh(new THREE.CircleGeometry(2.25, 14, 0, Math.PI), L(0x16181a)); door.position.z = 2.55; hg.add(door);
    for (let k = -2; k <= 2; k++) put(hg, box, L(0x5a6252), 0.08, 0.05, 5.25, Math.sin(k * 0.55) * 2.3, Math.cos(k * 0.55) * 2.3, 0, 0).rotation.z = -k * 0.55; } // ribs over the roof
  // the control tower, its windows lit
  const tw = new THREE.Group(); tw.position.set(4.4, 0, -3.2); g.add(tw);
  put(tw, box, L(0x8f8a7c), 1.1, 2.6, 1.1, 0, 1.3, 0); put(tw, box, B(0x8fd0ff), 1.7, 0.75, 1.7, 0, 2.98, 0); put(tw, box, L(0x3a3d40), 1.95, 0.14, 1.95, 0, 3.42, 0); put(tw, box, L(0x2a2d30), 1.75, 0.1, 1.75, 0, 2.58, 0);
  put(tw, cyl, L(0xcfd4d8), 0.06, 0.9, 0.06, 0.6, 3.9, 0.6);
  const beacon = new THREE.Group(); beacon.position.set(0, 3.62, 0); tw.add(beacon); put(beacon, box, B(0xffe27a), 0.32, 0.26, 0.32, 0, 0, 0);
  const beam = new THREE.Mesh(new THREE.CircleGeometry(9, 5, -0.12, 0.24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beacon.add(beam);
  // the fuel truck
  const ft = new THREE.Group(); ft.position.set(-7.6, 0, -2.6); g.add(ft);
  put(ft, box, L(0x2a3020), 2.9, 0.18, 0.82, 0, 0.32, 0); put(ft, box, L(0x4f5e34), 0.85, 0.72, 0.84, 1.05, 0.72, 0); put(ft, box, B(0x9fd0e8), 0.04, 0.3, 0.66, 1.49, 0.85, 0);
  put(ft, cyl, L(0xb8bec4), 0.86, 1.9, 0.86, -0.35, 0.78, 0).rotation.z = Math.PI / 2; put(ft, cyl, L(0xc23b3b), 0.88, 0.22, 0.88, -0.35, 0.78, 0).rotation.z = Math.PI / 2;
  for (const x of [-1.05, 0.95]) for (const z of [-0.42, 0.42]) put(ft, cyl, L(0x161718), 0.4, 0.14, 0.4, x, 0.2, z).rotation.x = Math.PI / 2;
  // ammo: crates and a cart of canisters by the helipad
  const olive = L(0x56643a); for (const [x, y, z] of [[-13.4, 0.3, -2.6], [-12.6, 0.3, -2.6], [-13, 0.75, -2.6], [-13.4, 0.3, -3.3]]) put(g, box, olive, 0.72, 0.44, 0.52, x, y, z);
  put(g, box, L(0x2a3020), 1.2, 0.12, 0.7, -12.7, 0.3, -1.2); for (const dz of [-0.2, 0.2]) put(g, cyl, canMat, 0.2, 1.0, 0.2, -12.7, 0.48, -1.2 + dz).rotation.z = Math.PI / 2;
  // a windsock at the far corner (it swings)
  put(g, cyl, L(0xcfd4d8), 0.08, 2.4, 0.08, 14.2, 1.2, -3.7); const sock = new THREE.Group(); sock.position.set(14.2, 2.3, -3.7); g.add(sock);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1, 8, 1, true).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), new THREE.MeshLambertMaterial({ color: 0xff7a1a, side: THREE.DoubleSide })); sock.add(cone);
  // the pad, the hangar, the tower and the truck were built in groups of their own for the sums; they join the rest so the
  // whole airfield draws as two meshes (the beacon and the windsock move, so they stay apart)
  g.updateMatrixWorld(true); for (const grp of [hp, hg, tw, ft]) for (const m of grp.children.slice()) if (m.isMesh) g.attach(m);
  mergeParts(g);
  return finishAirfield(g, beacon, sock);
}
/* the ring, the badge and the pickup spot every airfield has, whatever it looks like */
function finishAirfield(g, beacon, sock) {
  // the green ring: fly inside it to reload and repair (it pulses when you need it)
  const ring = new THREE.Mesh(new THREE.RingGeometry(BASE_R - 0.35, BASE_R, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7dff3a, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); ring.position.y = 0.16; g.add(ring);
  // a floating badge so it can be found from across town
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#0b1416'; x.strokeStyle = '#7dff3a'; x.lineWidth = 10;
  x.beginPath(); x.moveTo(38, 8); x.arcTo(248, 8, 248, 120, 30); x.arcTo(248, 120, 8, 120, 30); x.arcTo(8, 120, 8, 8, 30); x.arcTo(8, 8, 248, 8, 30); x.closePath(); x.fill(); x.stroke(); x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7dff3a'; x.fillText('⛽ BASE', 128, 68);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); badge.scale.set(4.4, 2.2, 1); badge.position.set(0, 6.5, 0); badge.renderOrder = 9; g.add(badge);
  g.userData = { ring, beacon, sock, badge, pad: new THREE.Vector3(-2.6, 0, -1.6) };
  return g;
}
