/* The Stone Age's and Mars's own looks for Zombie Air Raid's airfield and its repair balloons (Dec 2026). Each builder returns null (or does
   nothing) in every other era, so the Present, Wild West and Future airfields are untouched. Same footprint as the usual airfield (air/craft.js
   makeAirfield): the apron 31 x 9, the runway along x at z 2.25, the helipad at (-2.6, -1.6), the hangar at (9.8, -1.7), the tower at
   (4.4, -3.2), the fuel stop at (-7.6, -2.6), the ammo by the far end and the windsock at (14.2, -3.7). Looks only: the green ring, the pad,
   the badge and every pickup spot stay the airfield's own.
     STONE AGE  a cleared dirt strip edged with stones and torches, a beaten clearing for the pad, a thatch hut for the hangar, a log lookout
                with a fire for the tower, a hide-covered sledge of water skins for the fuel truck, piles of stones and baskets for the ammo
     MARS       a landing strip with orange lights, a hexagon pad, a dome hangar, a mast tower with a lookout pod, a tanker rover on balloon
                wheels, white cargo crates with orange bands, an orange wind sock on a mast */
import * as THREE from 'three';
import { eraId } from './kits.js';
import { mergeParts } from '../perf.js';

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), cyl6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), sph = new THREE.SphereGeometry(0.5, 12, 8);
const cone = new THREE.ConeGeometry(0.5, 1, 10), rock = new THREE.DodecahedronGeometry(0.5, 0);
const L = (c) => new THREE.MeshLambertMaterial({ color: c }), B = (c) => new THREE.MeshBasicMaterial({ color: c });
const put = (g, geo, mat, sx, sy, sz, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
const own = () => { const id = eraId(); return id === 'stone' || id === 'mars' ? id : null; };

/* the beacon's sweeping light and the windsock's cloth, as the usual airfield has them (they turn and swing in the game) */
function beaconOn(par, y, glowC, beamC) { const b = new THREE.Group(); b.position.set(0, y, 0); par.add(b); put(b, box, B(glowC), 0.32, 0.26, 0.32, 0, 0, 0);
  b.add(new THREE.Mesh(new THREE.CircleGeometry(9, 5, -0.12, 0.24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: beamC, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); return b; }
function sockOn(g, poleMat, cloth) { put(g, cyl, poleMat, 0.08, 2.4, 0.08, 14.2, 1.2, -3.7); const s = new THREE.Group(); s.position.set(14.2, 2.3, -3.7); g.add(s);
  s.add(new THREE.Mesh(new THREE.ConeGeometry(0.2, 1, 8, 1, true).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), new THREE.MeshLambertMaterial({ color: cloth, side: THREE.DoubleSide }))); return s; }

function stoneField(g) { const earth = L(0x8a6a44), strip = L(0xa88a5c), pale = L(0xd8c8a0), stone = L(0x9a8a78), log = L(0x6a4426), thatch = L(0xc8a050), hide = L(0xb07a48), flame = B(0xffa030), dark = L(0x2a1e14);
  put(g, box, earth, 31, 0.08, 9, 0, 0.04, 0); put(g, box, strip, 29, 0.03, 3.1, 0, 0.095, 2.25);
  for (let x = -12; x <= 12; x += 3) put(g, box, pale, 1.2, 0.01, 0.16, x, 0.115, 2.25); /* pale gravel down the middle */
  let k = 0; for (let x = -14; x <= 14; x += 2) for (const z of [0.6, 3.9]) put(g, rock, stone, 0.42, 0.28, 0.42, x, 0.14, z, (k++ * 1.7) % 6.28); /* edge stones */
  for (const s of [-1, 1]) for (const dz of [-1, 0, 1]) { put(g, cyl, log, 0.1, 0.6, 0.1, s * 14.6, 0.3, 2.25 + dz); put(g, cone, flame, 0.2, 0.32, 0.2, s * 14.6, 0.74, 2.25 + dz); } /* torches at both ends */
  /* the pad: a beaten clearing ringed with stones and torches, a cross of pale pebbles */
  const hx = -2.6, hz = -1.6; put(g, cyl, L(0xb09870), 4.5, 0.03, 4.5, hx, 0.1, hz); put(g, cyl, L(0x9a7a52), 3.8, 0.035, 3.8, hx, 0.11, hz);
  put(g, box, pale, 0.24, 0.01, 1.5, hx - 0.5, 0.135, hz); put(g, box, pale, 0.24, 0.01, 1.5, hx + 0.5, 0.135, hz); put(g, box, pale, 1.0, 0.01, 0.24, hx, 0.135, hz);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, x = hx + Math.cos(a) * 2.45, z = hz + Math.sin(a) * 2.45; put(g, rock, stone, 0.3, 0.22, 0.3, x, 0.16, z, i); if (i % 2 === 0) put(g, cone, flame, 0.14, 0.22, 0.14, x, 0.36, z); }
  /* the hangar: a long thatch hut, open to the runway, its roof bound with log ribs and a ridge bundle */
  const hgx = 9.8, hgz = -1.7; { const arch = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 5.2, 10, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), thatch); arch.position.set(hgx, 0, hgz); g.add(arch);
    const back = new THREE.Mesh(new THREE.CircleGeometry(2.3, 10, 0, Math.PI), thatch); back.position.set(hgx, 0, hgz - 2.6); back.rotation.y = Math.PI; g.add(back);
    const door = new THREE.Mesh(new THREE.CircleGeometry(2.25, 10, 0, Math.PI), dark); door.position.set(hgx, 0, hgz + 2.55); g.add(door);
    for (let i = -2; i <= 2; i++) put(g, box, log, 0.1, 0.08, 5.3, hgx + Math.sin(i * 0.55) * 2.32, Math.cos(i * 0.55) * 2.32, hgz).rotation.z = -i * 0.55;
    put(g, cyl, thatch, 0.4, 5.4, 0.4, hgx, 2.32, hgz).rotation.x = Math.PI / 2; for (const s of [-1, 1]) put(g, cyl, log, 0.16, 2.0, 0.16, hgx + s * 1.9, 1.0, hgz + 2.6); }
  /* the tower: a log lookout, four legs, a plank floor with a rail, a thatch cone roof, a fire on it for the beacon */
  const tw = new THREE.Group(); tw.position.set(4.4, 0, -3.2); g.add(tw);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(tw, cyl, log, 0.14, 3.0, 0.14, sx * 0.55, 1.5, sz * 0.55); put(tw, box, L(0x8a5a30), 1.8, 0.12, 1.8, 0, 2.9, 0);
  for (const s of [-1, 1]) { put(tw, box, log, 1.8, 0.08, 0.08, 0, 3.25, s * 0.86); put(tw, box, log, 0.08, 0.08, 1.8, s * 0.86, 3.25, 0); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(tw, cyl, log, 0.08, 0.9, 0.08, sx * 0.8, 3.4, sz * 0.8); put(tw, cone, thatch, 2.4, 0.9, 2.4, 0, 4.3, 0);
  const beacon = beaconOn(tw, 3.15, 0xffa030, 0xffc070);
  /* the fuel stop: a sledge on log runners, a mound of water skins under a hide, lashed down, two clay pots */
  const fx = -7.6, fz = -2.6; for (const z of [-0.35, 0.35]) put(g, cyl, log, 0.16, 2.9, 0.16, fx, 0.12, fz + z).rotation.z = Math.PI / 2;
  put(g, box, L(0x8a5a30), 2.6, 0.1, 0.85, fx, 0.26, fz); put(g, sph, hide, 2.2, 0.9, 0.86, fx - 0.1, 0.62, fz); for (const x of [-0.8, 0.6]) put(g, box, log, 0.06, 0.92, 0.9, fx + x, 0.6, fz);
  for (const z of [-0.2, 0.22]) put(g, cyl, L(0xb85a3a), 0.3, 0.42, 0.3, fx + 1.15, 0.5, fz + z);
  /* ammo: piles of stones, and baskets of sling stones by the pad's side */
  for (const [x, y, z] of [[-13.4, 0.3, -2.6], [-12.6, 0.3, -2.6], [-13, 0.62, -2.6], [-13.4, 0.3, -3.3]]) put(g, rock, stone, 0.62, 0.5, 0.56, x, y, z, x * 3);
  for (const dz of [-0.25, 0.25]) { put(g, cyl, L(0xb88a4a), 0.5, 0.42, 0.5, -12.7, 0.3, -1.2 + dz); put(g, sph, stone, 0.42, 0.2, 0.42, -12.7, 0.52, -1.2 + dz); }
  const sock = sockOn(g, log, 0xc8803a);
  return { beacon, sock }; }

function marsField(g) { const pad = L(0xb8aea2), lane = L(0x3a3236), white = L(0xece6dc), orange = L(0xff7a2a), dark = L(0x3a3236), lit = B(0xff7a2a), frame = L(0x8a8a92);
  put(g, box, pad, 31, 0.08, 9, 0, 0.04, 0); put(g, box, lane, 29, 0.03, 3.1, 0, 0.095, 2.25);
  for (let x = -12; x <= 12; x += 3) put(g, box, lit, 1.5, 0.01, 0.12, x, 0.115, 2.25);
  for (const s of [-1, 1]) for (const dz of [-1.05, -0.35, 0.35, 1.05]) put(g, box, B(0xece6dc), 0.9, 0.01, 0.22, s * 13.7, 0.115, 2.25 + dz);
  for (let x = -14; x <= 14; x += 2) for (const z of [0.6, 3.9]) put(g, box, lit, 0.16, 0.12, 0.16, x, 0.12, z);
  for (const [s, c] of [[-1, 0x7ae0ff], [1, 0xff3a2a]]) for (const dz of [-1, 0, 1]) put(g, box, B(c), 0.18, 0.14, 0.18, s * 14.6, 0.13, 2.25 + dz);
  /* the pad: a hexagon, orange rim, dark deck, white H, orange lights round it */
  const hx = -2.6, hz = -1.6; put(g, cyl6, orange, 4.5, 0.03, 4.5, hx, 0.1, hz); put(g, cyl6, dark, 3.9, 0.035, 3.9, hx, 0.11, hz);
  put(g, box, white, 0.24, 0.01, 1.5, hx - 0.5, 0.135, hz); put(g, box, white, 0.24, 0.01, 1.5, hx + 0.5, 0.135, hz); put(g, box, white, 1.0, 0.01, 0.24, hx, 0.135, hz);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; put(g, box, B(0xff9a3a), 0.16, 0.12, 0.16, hx + Math.cos(a) * 2.45, 0.13, hz + Math.sin(a) * 2.45); }
  /* the hangar: a white dome with an orange band and a wide door to the runway */
  const hgx = 9.8, hgz = -1.7; { const d = new THREE.Mesh(new THREE.SphereGeometry(2.4, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), white); d.position.set(hgx, 0, hgz); g.add(d);
    const band = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.07, 5, 24).rotateX(Math.PI / 2), orange); band.position.set(hgx, 0.9, hgz); g.add(band);
    put(g, box, dark, 2.0, 1.7, 0.3, hgx, 0.85, hgz + 2.1); put(g, box, orange, 2.2, 0.12, 0.34, hgx, 1.75, hgz + 2.08); for (const s of [-1, 1]) put(g, box, orange, 0.12, 1.75, 0.34, hgx + s * 1.06, 0.87, hgz + 2.08);
    put(g, cyl, frame, 0.05, 0.8, 0.05, hgx + 0.6, 2.7, hgz - 0.4); put(g, sph, B(0xff3a2a), 0.12, 0.12, 0.12, hgx + 0.6, 3.12, hgz - 0.4); }
  /* the tower: a mast with a lookout pod, a glass band round it, an aerial; the beacon on top */
  const tw = new THREE.Group(); tw.position.set(4.4, 0, -3.2); g.add(tw);
  put(tw, cyl, white, 1.1, 0.2, 1.1, 0, 0.1, 0); put(tw, cyl, white, 0.36, 2.9, 0.36, 0, 1.55, 0); put(tw, cyl, orange, 0.4, 0.14, 0.4, 0, 1.2, 0);
  put(tw, sph, white, 1.5, 0.75, 1.5, 0, 3.05, 0); put(tw, cyl, B(0x7ae0ff), 1.46, 0.14, 1.46, 0, 3.05, 0); put(tw, cyl, frame, 0.05, 0.9, 0.05, 0.4, 3.8, 0.3);
  const beacon = beaconOn(tw, 3.55, 0xff5a1a, 0xffa060);
  /* the fuel stop: a tanker rover, six balloon wheels, a white tank with orange bands, a yellow cab dome with a window */
  const fx = -7.6, fz = -2.6; put(g, box, dark, 2.9, 0.18, 0.82, fx, 0.42, fz);
  for (const x of [-1.05, 0, 0.95]) for (const z of [-0.48, 0.48]) put(g, sph, dark, 0.44, 0.44, 0.3, fx + x, 0.22, fz + z);
  put(g, cyl, white, 0.86, 1.9, 0.86, fx - 0.35, 0.9, fz).rotation.z = Math.PI / 2; for (const x of [-0.95, 0.25]) put(g, cyl, orange, 0.88, 0.12, 0.88, fx - 0.35 + x * 0.5, 0.9, fz).rotation.z = Math.PI / 2;
  put(g, sph, L(0xffc23a), 0.8, 0.72, 0.8, fx + 1.05, 0.78, fz); put(g, sph, L(0x5a7a9a), 0.36, 0.3, 0.56, fx + 1.32, 0.86, fz);
  /* ammo: white cargo crates with orange bands, a cart of charges */
  for (const [x, y, z] of [[-13.4, 0.3, -2.6], [-12.6, 0.3, -2.6], [-13, 0.75, -2.6], [-13.4, 0.3, -3.3]]) { put(g, box, L(0xe8e4dc), 0.72, 0.44, 0.52, x, y, z); put(g, box, orange, 0.74, 0.08, 0.54, x, y, z); }
  put(g, box, dark, 1.2, 0.12, 0.7, -12.7, 0.3, -1.2); for (const dz of [-0.2, 0.2]) put(g, cyl, orange, 0.2, 1.0, 0.2, -12.7, 0.48, -1.2 + dz).rotation.z = Math.PI / 2;
  const sock = sockOn(g, white, 0xff7a2a);
  return { beacon, sock }; }

/* the airfield's own buildings in the Stone Age or on Mars, built into g and merged like the usual ones; null in any other era */
export function eraAirfield(g) { const id = own(); if (!id) return null; const r = id === 'stone' ? stoneField(g) : marsField(g); g.updateMatrixWorld(true); mergeParts(g); return r; }

/* the repair balloon and its crate: a patched hide balloon on a rope of twisted hide over a woven basket (the Stone Age), or a white weather
   balloon with an orange band over a white cargo pod (Mars). Only the paint changes (and a bone toggle or a little solar panel is added) */
const MATS = {}; const mats = (id) => MATS[id] || (MATS[id] = id === 'stone'
  ? { env: L(0xb07a48), band: L(0xf0e6d0), rope: B(0x6a4426), box: L(0xb88a4a), strap: L(0x7a5228), top: L(0xc8803a) }
  : { env: L(0xece6dc), band: L(0xff7a2a), rope: B(0x8a8a92), box: L(0xe8e4dc), strap: L(0xff7a2a), top: L(0x7ae0ff) });
export function eraDressCrate(g) { const id = own(); if (!id) return g; const M = mats(id); g.children.forEach((m, i) => { if (m.isMesh) m.material = i === 0 ? M.box : i % 2 ? M.strap : M.top; }); return g; }
export function eraDressBalloon(g, env, band, rope) { const id = own(); if (!id) return g; const M = mats(id); env.material = M.env; band.material = M.band; rope.material = M.rope;
  if (id === 'stone') { for (const a of [0, 2.1, 4.2]) put(g, box, M.band, 0.05, 0.3, 0.05, Math.cos(a) * 0.55, 1.6, Math.sin(a) * 0.55); } /* bone toggles where the hide is lashed */
  else { const p = put(g, box, L(0x2a3a6a), 0.5, 0.03, 0.32, 0, 3.42, 0); p.rotation.x = -0.3; } /* a little solar panel on top */
  return g; }
