// Landmarks from the reference art: gas station, fairground wheel, toxic slime pond, school, skate park.
import * as THREE from 'three';
import { CELL } from './city.js';

const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const ball = new THREE.IcosahedronGeometry(0.5, 1);
export const LANDMARKS = ['ferris', 'coaster', 'carousel', 'gas', 'slime', 'school', 'skate'];
// rides: { type, pos, speed, ...parts }. speed is 1 while idle; the game raises it during a ride.
export const rides = [];
// small moving parts on landmarks (anemometer cups, clarifier arms): { obj, speed }
export const spinners = [];
export function resetLandmarks() { rides.length = 0; spinners.length = 0; }
export function updateLandmarks(dt) {
  for (const s of spinners) s.obj.rotation.y += dt * s.speed;
  for (const r of rides) {
    if (r.type === 'ferris') r.wheel.rotation.z += dt * 0.35 * r.speed;
    else if (r.type === 'carousel') { r.platform.rotation.y += dt * 0.3 * r.speed; r.bob = (r.bob || 0) + dt * 2 * r.speed; r.horses.forEach((h, i) => { h.position.y = 0.55 + Math.sin(r.bob + i) * 0.1; }); }
    else if (r.type === 'coaster') { r.u = ((((r.u || 0) + dt * 0.05 * r.speed) % 1) + 1) % 1; placeCoasterCars(r); }
  }
}
export function placeCoasterCars(r) {
  r.cars.forEach((car, i) => { const u = (((r.u + i * 0.035) % 1) + 1) % 1; const p = r.curve.getPointAt(u), t = r.curve.getTangentAt(u); car.position.copy(p); car.position.y += 0.12; car.rotation.set(0, Math.atan2(t.x, t.z), 0); car.rotateX(-Math.asin(Math.max(-1, Math.min(1, t.y)))); });
}

export function pickLandmarks(wall, rng) {
  if (wall.forcedLandmarks) return wall.forcedLandmarks; // a mode that lays out its own landmarks (Tornado Alley)
  const rows = wall.length, cols = wall[0].length, picked = new Map(), spots = [];
  for (let y = 2; y < rows - 2; y++) for (let x = 2; x < cols - 2; x++) if (wall[y][x]) {
    if (!wall[y - 1][x] || !wall[y + 1][x] || !wall[y][x - 1] || !wall[y][x + 1]) spots.push([x, y]);
  }
  const taken = [];
  for (const type of [...(wall.extraLandmarks || []), ...LANDMARKS]) {
    const far = spots.filter(([x, y]) => taken.every(([tx, ty]) => Math.abs(tx - x) + Math.abs(ty - y) > 4));
    if (!far.length) break;
    const [x, y] = far[(rng() * far.length) | 0]; taken.push([x, y]); picked.set(y * cols + x, type);
  }
  return picked;
}

function textTexture(text, bg, fg, w = 256, h = 64, font = 'bold 40px sans-serif') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.LinearFilter; return t;
}
/* ---------- the new eras' fair rides (look 'stone' | 'mars', src/eras/townLooks.js): the same three rides with the same parts, spin and ride
   records as the classic ones, built in the era's own way. Stone Age: a log wheel with bone spokes and hide baskets, a log flume round a smoking
   volcano, a carousel of carved beasts under thatch. Mars: a low-gravity wheel of glass pods, a maglev loop round a rocket, floating pods under a glass dome. */
const RIDE_LOOK = {
  stone: { slab: 0x9a7a52, rim: 0x6a4428, spoke: 0xeee0c0, cabs: [0xc8a050, 0xa86a3a], cab: 'basket', bulb: 0xffa040, leg: 0x6a4428, booth: 0xa8a090, boothTop: 0xc8a050,
    track: 0x8a6a48, tie: 0x5a3e24, tower: 0x6a4428, carC: 0x7a5232, spire: 'volcano', spireC: 0x5a4a3e, spireTop: 0xff6a2a,
    base: 0xa8a090, pole: 0x8a5a32, beasts: [0x6a9a4a, 0xc8783a, 0x8a6aa0, 0xd8b040, 0x4a8a8a, 0xa84a3a], beast: 'dino', roof: 0xc8a050, roofGlass: false, trim: 0xeee0c0, sign: null },
  mars: { slab: 0x5a4a48, rim: 0xffb84a, spoke: 0xb8b4ac, cabs: [0xf0e8dc, 0xff7a2a], cab: 'pod', bulb: 0xffb84a, leg: 0xb8b4ac, booth: 0xe8e0d4, boothTop: 0xff7a2a,
    track: 0xff7a2a, tie: 0x3a3236, tower: 0x8a8a92, carC: 0xf0e8dc, spire: 'rocket', spireC: 0xe8e0d4, spireTop: 0xff3a2a,
    base: 0x5a4a48, pole: 0xd8d0c4, beasts: [0xff7a2a, 0xffc23a, 0xf0e8dc, 0x3a8ad8, 0xd8442a, 0x3ab87a], beast: 'pod', roof: 0xffc878, roofGlass: true, trim: 0xffb84a, sign: ['#3a3236', '#ffb84a'] },
};
const logG = new THREE.CylinderGeometry(0.5, 0.5, 1, 8).rotateX(Math.PI / 2); /* along z: a log boat, a capsule */
const coneG = new THREE.ConeGeometry(0.5, 1, 8), domeG = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
function eraRide(type, L, group, w, M, add, slab, glowMat, ridesSign) {
  const n0 = group.children.length, mesh = (geo, mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); return m; };
  const sign = (x, z, ry) => { if (L.sign) { /* Mars: an amber screen, no words */ const ox = Math.cos(ry), oz = -Math.sin(ry), fx = Math.sin(ry) * 0.04, fz = Math.cos(ry) * 0.04; add(box, M({ color: 0x3a3236 }), 1.4, 0.32, 0.06, x, 0.85, z, ry); add(box, glowMat(0xffb84a), 1.0, 0.06, 0.03, x - ox * 0.1 + fx, 0.91, z - oz * 0.1 + fz, ry); add(box, glowMat(0xff8a3a), 0.6, 0.06, 0.03, x - ox * 0.3 + fx, 0.79, z - oz * 0.3 + fz, ry); return; } /* the Stone Age: a carved slab, no letters */ add(box, M({ color: 0x8a8478 }), 1.4, 0.36, 0.08, x, 0.85, z, ry); for (let i = 0; i < 3; i++) add(box, M({ color: 0xc0643a }), 0.22, 0.14, 0.1, x + Math.cos(ry) * (i - 1) * 0.4, 0.86, z - Math.sin(ry) * (i - 1) * 0.4, ry); };
  if (type === 'ferris') { slab(L.slab, 0.06);
    const legM = M({ color: L.leg }); for (const dx of [-0.5, 0.5]) { const leg = add(box, legM, 0.14, 3.2, 0.14, w.x + dx, 1.5, w.z - 0.9 + (dx > 0 ? 0.45 : -0.45)); leg.rotation.x = dx > 0 ? -0.28 : 0.28; }
    const wheel = new THREE.Group(); wheel.position.set(w.x, 2.1, w.z - 0.9); group.add(wheel);
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 6, 24), M({ color: L.rim }))); const spM = M({ color: L.spoke });
    for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(box, spM); sp.scale.set(0.06, 2.9, 0.06); sp.rotation.z = i * Math.PI / 8; wheel.add(sp); }
    wheel.add(mesh(ball, M({ color: L.rim }), 0.3, 0.3, 0.3, 0, 0, 0)); const cm = L.cabs.map((c) => M({ color: c }));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.cos(a) * 1.45, y = Math.sin(a) * 1.45; wheel.add(L.cab === 'pod' ? mesh(ball, cm[i % 2], 0.46, 0.42, 0.4, x, y, 0) : mesh(cyl, cm[i % 2], 0.44, 0.3, 0.38, x, y, 0)); }
    rides.push({ type: 'ferris', name: 'Ferris wheel', pos: new THREE.Vector3(w.x, 0, w.z), speed: 1, wheel });
    add(box, M({ color: L.booth }), 1.0, 0.7, 0.6, w.x + 0.9, 0.35, w.z + 0.8); add(coneG, M({ color: L.boothTop }), 1.1, 0.4, 0.75, w.x + 0.9, 0.9, w.z + 0.8);
    const bulbs = glowMat(L.bulb); for (let i = 0; i < 6; i++) add(ball, bulbs, 0.12, 0.12, 0.12, w.x - 1.2 + i * 0.48, 1.1, w.z + 1.25);
    sign(w.x + 0.9, w.z + 1.12, 0); sign(w.x + 1.32, w.z + 0.8, Math.PI / 2); }
  else if (type === 'coaster') { slab(L.slab, 0.06);
    const track = M({ color: L.track }), tie = M({ color: L.tie }), tower = M({ color: L.tower }), carMat = M({ color: L.carC });
    const pts = [[-1.15, 0.5, -1.1], [-0.2, 1.9, -1.25], [1.05, 1.0, -1.05], [1.25, 1.6, 0.1], [0.95, 0.5, 1.1], [-0.2, 1.75, 1.15], [-1.25, 0.9, 0.45]].map(([x, y, z]) => new THREE.Vector3(w.x + x, y, w.z + z));
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.6);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 90, L.spire === 'volcano' ? 0.08 : 0.05, 6, true), track)); /* (the flume is a fat wooden trough) */
    for (let i = 0; i < 56; i++) { const u = i / 56, p = curve.getPointAt(u), t = curve.getTangentAt(u), m = new THREE.Mesh(box, tie); m.scale.set(0.32, 0.05, 0.09); m.position.copy(p); m.position.y -= 0.04; m.rotation.y = Math.atan2(t.x, t.z); group.add(m); }
    for (let i = 0; i < 9; i++) { const p = curve.getPointAt(i / 9), m = new THREE.Mesh(L.spire === 'volcano' ? cyl : box, tower); m.scale.set(0.14, p.y, 0.14); m.position.set(p.x, p.y / 2, p.z); group.add(m); }
    if (L.spire === 'volcano') { add(coneG, M({ color: L.spireC }), 1.5, 2.2, 1.5, w.x, 1.1, w.z); add(coneG, glowMat(L.spireTop), 0.42, 0.3, 0.42, w.x, 2.1, w.z); add(ball, M({ color: 0x8a8478, transparent: true, opacity: 0.55 }), 0.5, 0.35, 0.5, w.x + 0.1, 2.6, w.z); }
    else { add(cyl, M({ color: L.spireC }), 0.5, 2.2, 0.5, w.x, 1.1, w.z); add(coneG, M({ color: L.spireTop }), 0.5, 0.6, 0.5, w.x, 2.5, w.z); for (let k = 0; k < 3; k++) { const a = k * 2.094; add(box, M({ color: L.track }), 0.06, 0.5, 0.35, w.x + Math.sin(a) * 0.3, 0.25, w.z + Math.cos(a) * 0.3, a); } }
    const lamp = glowMat(L.bulb); add(ball, lamp, 0.12, 0.12, 0.12, w.x + 0.5, 1.15, w.z + 0.5); add(ball, lamp, 0.12, 0.12, 0.12, w.x - 0.5, 1.15, w.z - 0.5);
    const cars = []; for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(logG, carMat); c.scale.set(0.3, 0.24, 0.46); group.add(c); cars.push(c); }
    const r = { type: 'coaster', name: 'Roller coaster', pos: new THREE.Vector3(w.x, 0, w.z), speed: 1, curve, cars, u: 0 }; placeCoasterCars(r); rides.push(r);
    sign(w.x + 0.2, w.z + 1.3, 0); sign(w.x + 1.3, w.z + 0.2, Math.PI / 2); }
  else { slab(L.slab, 0.06);
    const platform = new THREE.Group(); platform.position.set(w.x, 0.12, w.z); group.add(platform);
    platform.add(mesh(cyl, M({ color: L.base }), 2.4, 0.12, 2.4, 0, 0, 0)); const pole = M({ color: L.pole }); platform.add(mesh(cyl, pole, 0.18, 1.7, 0.18, 0, 0.85, 0)); const horses = [];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; platform.add(mesh(cyl, pole, 0.05, 1.5, 0.05, Math.cos(a) * 0.85, 0.75, Math.sin(a) * 0.85));
      const h = new THREE.Group(); h.position.set(Math.cos(a) * 0.85, 0.55, Math.sin(a) * 0.85); h.rotation.y = -a + Math.PI / 2; const hm = M({ color: L.beasts[i] });
      if (L.beast === 'dino') { /* a carved long-neck: body, neck up and forward, small head, tail, four stumpy legs */ h.add(mesh(ball, hm, 0.26, 0.24, 0.46, 0, 0, 0)); const nk = mesh(box, hm, 0.08, 0.36, 0.08, 0, 0.2, 0.22); nk.rotation.x = 0.5; h.add(nk); h.add(mesh(box, hm, 0.11, 0.09, 0.16, 0, 0.36, 0.33));
        const tl = mesh(box, hm, 0.06, 0.06, 0.3, 0, 0.02, -0.33); tl.rotation.x = -0.3; h.add(tl); for (const [lx, lz] of [[-0.08, 0.12], [0.08, 0.12], [-0.08, -0.12], [0.08, -0.12]]) h.add(mesh(box, hm, 0.06, 0.2, 0.06, lx, -0.16, lz)); }
      else { /* a floating pod: a round seat with a fin and a glowing ring under it (nothing touches the floor) */ h.add(mesh(ball, hm, 0.3, 0.24, 0.42, 0, 0, 0)); h.add(mesh(box, hm, 0.04, 0.16, 0.16, 0, 0.14, -0.14)); const rg = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 4, 14), glowMat(L.bulb)); rg.rotation.x = Math.PI / 2; rg.position.y = -0.16; h.add(rg); }
      platform.add(h); horses.push(h); }
    const roof = L.roofGlass ? mesh(domeG, M({ color: 0xcfe8f0, transparent: true, opacity: 0.4, depthWrite: false }), 1.4, 0.9, 1.4, 0, 1.62, 0) : mesh(coneG, M({ color: L.roof }), 2.8, 0.8, 2.8, 0, 2.0, 0); platform.add(roof);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.05, 6, 24), M({ color: L.trim })); trim.rotation.x = Math.PI / 2; trim.position.y = 1.62; platform.add(trim);
    const bulbs = glowMat(L.bulb); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; platform.add(mesh(ball, bulbs, 0.09, 0.09, 0.09, Math.cos(a) * 1.35, 1.62, Math.sin(a) * 1.35)); }
    rides.push({ type: 'carousel', name: 'Carousel', pos: new THREE.Vector3(w.x, 0, w.z), speed: 1, platform, horses });
    sign(w.x + 0.2, w.z + 1.3, 0); sign(w.x + 1.3, w.z + 0.2, Math.PI / 2); }
  for (const c of group.children.slice(n0)) c.traverse((m) => { if (m.isMesh) m.userData.eraKeep = 1; }); /* (city.js's colour pass leaves them be) */ }
/* the new eras' power plant and water station (the 'power' and 'water' hazards): same cell, same hazard, their own build.
   Stone Age: a fire pit in a ring of rocks with a log pile and a steaming geyser mound; a clay cistern, a hide water bag hung from a log tripod and a stone trough.
   Mars: a reactor dome with an orange band, radiator fins and an amber ring; a water-ice tank on legs with orange bands, a pump hut and a pool of ice. */
function eraPlant(type, look, group, w, M, add, slab, glowMat) {
  const n0 = group.children.length, steamM = () => new THREE.MeshLambertMaterial({ color: 0xe8eef0, transparent: true, opacity: 0.5, depthWrite: false });
  if (look === 'stone' && type === 'power') { slab(0x9a7a52, 0.06); const cx = w.x - 0.3, cz = w.z - 0.25, rk = [0x9a948a, 0x8a8478, 0xa8a090];
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; add(ball, M({ color: rk[i % 3] }), 0.36, 0.3, 0.32, cx + Math.cos(a) * 0.82, 0.15, cz + Math.sin(a) * 0.82, a); }
    for (const s of [-1, 1]) { const l = add(cyl, M({ color: 0x6a4428 }), 0.14, 1.2, 0.14, cx, 0.35, cz); l.rotation.z = s * 1.0; }
    add(coneG, glowMat(0xff6a2a), 0.9, 1.4, 0.9, cx, 0.75, cz); add(coneG, glowMat(0xffc040), 0.5, 1.0, 0.5, cx, 0.6, cz);
    const sm = new THREE.Mesh(ball, new THREE.MeshLambertMaterial({ color: 0x6a6460, transparent: true, opacity: 0.45, depthWrite: false })); sm.scale.set(0.9, 0.6, 0.9); sm.position.set(cx, 2.4, cz); group.add(sm);
    add(coneG, M({ color: 0xb0a080 }), 1.1, 0.55, 1.1, w.x + 0.75, 0.27, w.z + 0.7); add(cyl, glowMat(0x9ad8e0), 0.22, 0.06, 0.22, w.x + 0.75, 0.56, w.z + 0.7);
    const col = new THREE.Mesh(cyl, steamM()); col.scale.set(0.28, 1.8, 0.28); col.position.set(w.x + 0.75, 1.45, w.z + 0.7); group.add(col); const top = new THREE.Mesh(ball, steamM()); top.scale.set(0.8, 0.5, 0.8); top.position.set(w.x + 0.75, 2.5, w.z + 0.7); group.add(top);
    for (let i = 0; i < 3; i++) { const l = add(cyl, M({ color: i % 2 ? 0x7a5232 : 0x8a5a32 }), 0.2, 1.0, 0.2, w.x - 0.75, 0.12 + (i === 2 ? 0.17 : 0), w.z + 0.95 + (i === 2 ? 0 : (i - 0.5) * 0.22)); l.rotation.z = Math.PI / 2; } }
  else if (look === 'stone') { slab(0x9a7a52, 0.06); const cx = w.x - 0.45, cz = w.z - 0.35;
    add(cyl, M({ color: 0xa8603a }), 1.3, 1.0, 1.3, cx, 0.5, cz); add(cyl, M({ color: 0x8a4a2a }), 1.38, 0.12, 1.38, cx, 1.0, cz); add(cyl, new THREE.MeshLambertMaterial({ color: 0x3fb8c8, emissive: 0x0a3a4a }), 1.12, 0.04, 1.12, cx, 1.02, cz);
    const tx = w.x + 0.7, tz = w.z - 0.4, apex = new THREE.Vector3(tx, 2.4, tz);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, foot = new THREE.Vector3(tx + Math.cos(a) * 0.6, 0, tz + Math.sin(a) * 0.6), mid = foot.clone().add(apex).multiplyScalar(0.5), len = foot.distanceTo(apex);
      const l = new THREE.Mesh(cyl, M({ color: 0x7a5232 })); l.scale.set(0.12, len + 0.2, 0.12); l.position.copy(mid); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), apex.clone().sub(foot).normalize()); group.add(l); }
    add(cyl, M({ color: 0x6a4428 }), 0.06, 0.4, 0.06, tx, 2.15, tz); add(ball, M({ color: 0xb07a4a }), 0.7, 0.8, 0.7, tx, 1.6, tz); add(ball, M({ color: 0x8a5a32 }), 0.3, 0.16, 0.3, tx, 1.98, tz);
    add(box, M({ color: 0x9a948a }), 1.9, 0.3, 0.7, w.x + 0.1, 0.15, w.z + 0.8); add(box, new THREE.MeshLambertMaterial({ color: 0x3fb8c8, emissive: 0x0a3a4a }), 1.7, 0.04, 0.5, w.x + 0.1, 0.31, w.z + 0.8); }
  else if (type === 'power') { slab(0x5a4a48, 0.06); const cx = w.x - 0.25, cz = w.z - 0.25;
    add(cyl, M({ color: 0x8a8a92 }), 2.0, 0.35, 2.0, cx, 0.17, cz); add(domeG, M({ color: 0xf0e8dc }), 0.85, 0.95, 0.85, cx, 0.34, cz);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.07, 6, 24), M({ color: 0xff7a2a })); band.rotation.x = Math.PI / 2; band.position.set(cx, 0.6, cz); group.add(band);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 18), glowMat(0xffb84a)); ring.rotation.x = Math.PI / 2; ring.position.set(cx, 1.22, cz); group.add(ring); add(cyl, M({ color: 0x6a6670 }), 0.05, 0.7, 0.05, cx, 1.6, cz); add(ball, glowMat(0xff3a2a), 0.12, 0.12, 0.12, cx, 1.98, cz);
    for (let i = 0; i < 4; i++) { add(box, M({ color: 0x3a3236 }), 0.06, 0.9, 0.55, w.x + 0.95, 0.45, w.z - 0.9 + i * 0.6); add(box, glowMat(0xffb84a), 0.07, 0.05, 0.55, w.x + 0.95, 0.92, w.z - 0.9 + i * 0.6); }
    add(box, M({ color: 0xe8e0d4 }), 0.8, 0.6, 0.6, w.x - 0.6, 0.3, w.z + 0.95); add(box, M({ color: 0xff7a2a }), 0.3, 0.42, 0.04, w.x - 0.6, 0.21, w.z + 1.26); }
  else { slab(0x5a4a48, 0.06); const cx = w.x - 0.5, cz = w.z - 0.4;
    for (const [lx, lz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) add(box, M({ color: 0xb8b4ac }), 0.1, 2.4, 0.1, cx + lx, 1.2, cz + lz);
    add(cyl, M({ color: 0xd8eef4 }), 1.25, 0.9, 1.25, cx, 2.85, cz); for (const y of [2.6, 3.1]) add(cyl, M({ color: 0xff7a2a }), 1.29, 0.1, 1.29, cx, y, cz);
    add(domeG, M({ color: 0xf0f4f6 }), 0.62, 0.3, 0.62, cx, 3.3, cz); add(ball, glowMat(0xffb84a), 0.14, 0.14, 0.14, cx, 3.66, cz);
    add(box, M({ color: 0xe8e0d4 }), 0.9, 0.8, 0.8, w.x + 0.65, 0.4, w.z - 0.5); add(box, M({ color: 0xff7a2a }), 1.0, 0.1, 0.9, w.x + 0.65, 0.84, w.z - 0.5);
    add(box, M({ color: 0x8a8a92 }), 1.9, 0.18, 0.95, w.x + 0.1, 0.09, w.z + 0.75); add(box, new THREE.MeshLambertMaterial({ color: 0xcfe8f0, emissive: 0x1a3a44 }), 1.75, 0.05, 0.8, w.x + 0.1, 0.19, w.z + 0.75); }
  for (const c of group.children.slice(n0)) c.traverse((m) => { if (m.isMesh) m.userData.eraKeep = 1; }); }
/* the new eras' other town sites (the 'weather', 'radio', 'police', 'firestation', 'nuclear', 'sewage' and 'cemetery' hazards): the same cell, hazard
   and spinners as the classic ones, built in the era's own way. Words on signs become a carved slab (Stone Age) or an amber screen (Mars).
   Stone Age: a weather totem with a spinning feather charm and a hide drum; a signal-drum tower with a smoke fire; a log stockade with a lookout and
   beast carts; a water-bag hut with a log cart; a smoking volcano vent and a fire temple; mud pits stirred by turning logs; standing stones and cairns in a bone fence.
   Mars: a white sensor dome on an orange mast; a comms dish tower; a security post with rovers; a hangar with a tank rover; a finned reactor with an orange glow;
   recycler tanks with turning rotors; memorial pylons. */
const SITE_TYPES = ['weather', 'radio', 'police', 'firestation', 'nuclear', 'sewage', 'cemetery'];
const UP = new THREE.Vector3(0, 1, 0), CORN = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const bowlG = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, 0.95), hangarG = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2); /* (a half barrel on the ground, its length along z) */
function eraSite(type, look, group, w, M, add, slab, glowMat) {
  const n0 = group.children.length, S = look === 'stone', x0 = w.x, z0 = w.z, c = (color) => M({ color });
  const ROCKS = [0x9a948a, 0x8a8478, 0xa8a090], LOGC = 0x7a5232, MUD = 0xa8784a, THATCHC = 0xc8a050, BONEC = 0xeee0c0, SOOTC = 0x1e1610;
  const strut = (mat, ax, ay, az, bx, by, bz, r) => { const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz), m = new THREE.Mesh(cyl, mat); m.scale.set(r, a.distanceTo(b), r); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); group.add(m); return m; };
  const puff = (color, op, x, y, z, s) => add(ball, new THREE.MeshLambertMaterial({ color, transparent: true, opacity: op, depthWrite: false }), s, s * 0.7, s, x, y, z);
  const plate = (x, y, z, ry, wd = 1.2) => { const ox = Math.cos(ry), oz = -Math.sin(ry), fx = Math.sin(ry) * 0.05, fz = Math.cos(ry) * 0.05;
    if (S) { add(box, c(0x8a8478), wd, 0.32, 0.1, x, y, z, ry); for (let i = 0; i < 3; i++) add(box, c(i === 1 ? BONEC : 0xc0643a), 0.18, i === 1 ? 0.18 : 0.12, 0.04, x + ox * (i - 1) * wd * 0.3 + fx, y, z + oz * (i - 1) * wd * 0.3 + fz, ry); }
    else { add(box, c(0x3a3236), wd, 0.3, 0.06, x, y, z, ry); add(box, glowMat(0xffb84a), wd * 0.7, 0.05, 0.03, x - ox * wd * 0.05 + fx, y + 0.06, z - oz * wd * 0.05 + fz, ry); add(box, glowMat(0xff8a3a), wd * 0.45, 0.05, 0.03, x - ox * wd * 0.17 + fx, y - 0.06, z - oz * wd * 0.17 + fz, ry); } };
  const kid = (g, geo, mat, sx, sy, sz, px, py, pz) => { const k = new THREE.Mesh(geo, mat); k.scale.set(sx, sy, sz); k.position.set(px, py, pz); g.add(k); return k; };
  const holder = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g); return g; };
  const beast = (x, z, ry, col) => { /* a small long-neck beast that pulls a cart, its head along ry's z */ const g = holder(x, z, ry), m = c(col);
    kid(g, ball, m, 0.3, 0.26, 0.42, 0, 0.32, 0); kid(g, box, m, 0.08, 0.3, 0.08, 0, 0.5, 0.2).rotation.x = 0.5; kid(g, box, m, 0.1, 0.09, 0.15, 0, 0.64, 0.3); kid(g, box, m, 0.06, 0.06, 0.24, 0, 0.32, -0.28).rotation.x = -0.3;
    for (const [lx, lz] of [[-0.08, 0.1], [0.08, 0.1], [-0.08, -0.1], [0.08, -0.1]]) kid(g, box, m, 0.06, 0.2, 0.06, lx, 0.1, lz); return g; };
  const cart = (x, z, ry, len) => { /* a log cart on stone wheels, its length along ry's z */ const g = holder(x, z, ry), lm = c(0x8a5a32), wm = c(0x8a8478);
    kid(g, box, lm, 0.44, 0.12, len, 0, 0.3, 0); for (const sx of [-1, 1]) kid(g, box, lm, 0.06, 0.12, len, sx * 0.2, 0.4, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kid(g, cyl, wm, 0.3, 0.07, 0.3, sx * 0.26, 0.16, sz * len * 0.32).rotation.z = Math.PI / 2; return g; };
  const rover = (x, z, ry, tank) => { /* a six-wheeled rover, its cab along ry's z; tank: an orange water tank on its back */ const g = holder(x, z, ry), wm = c(0x3a3236);
    kid(g, box, c(0xf0e8dc), 0.42, 0.18, 0.82, 0, 0.3, 0); kid(g, box, c(0x3a4a5a), 0.36, 0.16, 0.26, 0, 0.47, 0.22); kid(g, box, glowMat(0xffb84a), 0.3, 0.05, 0.06, 0, 0.57, 0.22);
    for (const sx of [-1, 1]) for (const sz of [-0.3, 0, 0.3]) kid(g, cyl, wm, 0.2, 0.08, 0.2, sx * 0.24, 0.12, sz).rotation.z = Math.PI / 2;
    if (tank) { kid(g, logG, c(0xff7a2a), 0.34, 0.34, 0.5, 0, 0.55, -0.14); kid(g, box, glowMat(0xff3a2a), 0.12, 0.06, 0.1, 0, 0.6, 0.36); }
    else kid(g, box, c(0x2a3a5a), 0.38, 0.03, 0.34, 0, 0.4, -0.2); /* (a solar panel) */ return g; };
  if (type === 'weather') {
    if (S) { slab(0x8a7a50, 0.05); const tx = x0 + 0.55, tz = z0 - 0.5, seg = [0x8a5a32, 0xa86a3a, 0x7a5232];
      for (let i = 0; i < 3; i++) { const y = i * 0.68; add(cyl, c(seg[i]), 0.5, 0.66, 0.5, tx, 0.33 + y, tz); for (const s of [-1, 1]) add(ball, c(BONEC), 0.1, 0.1, 0.06, tx + s * 0.09, 0.42 + y, tz + 0.24); add(box, c(SOOTC), 0.2, 0.05, 0.04, tx, 0.22 + y, tz + 0.25); }
      add(box, c(0xc0643a), 1.1, 0.1, 0.2, tx, 1.95, tz); add(coneG, c(0xd8b040), 0.22, 0.3, 0.22, tx, 2.19, tz); add(cyl, c(0x6a4428), 0.06, 0.5, 0.06, tx, 2.5, tz);
      const charm = new THREE.Group(); charm.position.set(tx, 2.75, tz); group.add(charm); const bone = c(BONEC), fc = [0xc0443a, 0xf0f0e8, 0xd8b040];
      for (let i = 0; i < 3; i++) { const a = i * 2.094, arm = kid(charm, box, bone, 0.36, 0.04, 0.04, Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18); arm.rotation.y = -a; kid(charm, coneG, c(fc[i]), 0.1, 0.32, 0.1, Math.cos(a) * 0.38, -0.08, Math.sin(a) * 0.38).rotation.z = Math.PI; }
      spinners.push({ obj: charm, speed: 6 });
      const dx = x0 - 0.6, dz = z0 + 0.45; for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; strut(c(0x6a4428), dx + Math.cos(a) * 0.38, 0, dz + Math.sin(a) * 0.38, dx + Math.cos(a) * 0.22, 0.42, dz + Math.sin(a) * 0.22, 0.06); }
      add(cyl, c(0x8a5a32), 0.8, 0.45, 0.8, dx, 0.62, dz); add(cyl, c(0xe0cca0), 0.84, 0.04, 0.84, dx, 0.86, dz); for (const s of [-1, 1]) add(cyl, c(BONEC), 0.05, 0.5, 0.05, dx + s * 0.25, 1.0, dz + 0.3).rotation.x = 0.9;
      add(coneG, c(0xc8a878), 0.7, 0.9, 0.7, x0 - 0.8, 0.45, z0 - 0.7); add(box, c(SOOTC), 0.16, 0.3, 0.02, x0 - 0.8, 0.2, z0 - 0.42); add(coneG, c(0xc0443a), 0.06, 0.3, 0.06, x0 - 0.8, 1.0, z0 - 0.7);
      plate(x0 - 0.4, 0.22, z0 + 1.15, 0, 0.9); }
    else { slab(0x5a4a48, 0.05); const white = c(0xf0e8dc), orange = c(0xff7a2a), dark = c(0x3a3236);
      add(box, orange, 0.45, 1.9, 0.45, x0 + 0.55, 0.95, z0 - 0.5); add(new THREE.SphereGeometry(0.5, 16, 12), white, 1.3, 1.3, 1.3, x0 + 0.55, 2.4, z0 - 0.5);
      const rg = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.04, 6, 24), glowMat(0xffb84a)); rg.rotation.x = Math.PI / 2; rg.position.set(x0 + 0.55, 2.4, z0 - 0.5); group.add(rg);
      add(box, white, 1.1, 0.7, 0.9, x0 - 0.6, 0.35, z0 + 0.55); add(box, orange, 1.12, 0.08, 0.92, x0 - 0.6, 0.66, z0 + 0.55); add(domeG, white, 0.4, 0.3, 0.4, x0 - 0.6, 0.7, z0 + 0.55);
      for (const [lx, lz] of [[-0.12, -0.1], [0.12, -0.1], [0, 0.12]]) add(box, dark, 0.04, 0.6, 0.04, x0 - 0.8 + lx, 0.3, z0 - 0.7 + lz); add(ball, white, 0.36, 0.3, 0.36, x0 - 0.8, 0.72, z0 - 0.7);
      add(box, dark, 0.05, 2.5, 0.05, x0 - 0.05, 1.25, z0 - 1.05);
      const cups = new THREE.Group(); cups.position.set(x0 - 0.05, 2.5, z0 - 1.05); group.add(cups); const cg = new THREE.SphereGeometry(0.07, 6, 4);
      for (let i = 0; i < 3; i++) { const a = i * 2.094; kid(cups, box, dark, 0.34, 0.02, 0.02, Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17).rotation.y = -a; kid(cups, cg, orange, 1, 1, 1, Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34); }
      spinners.push({ obj: cups, speed: 6 }); plate(x0 - 0.6, 0.36, z0 + 1.03, 0, 0.9); } }
  else if (type === 'radio') {
    if (S) { slab(0x9a7a52, 0.06); const cx = x0 + 0.3, cz = z0 - 0.3, H = 5.6, lg = c(LOGC), pl = c(0x8a5a32);
      for (const [sx, sz] of CORN) strut(lg, cx + sx * 0.55, 0, cz + sz * 0.55, cx + sx * 0.24, H, cz + sz * 0.24, 0.13);
      for (const y of [1.3, 2.6, 3.9]) { const h = 0.55 - 0.31 * y / H; for (const s of [-1, 1]) { add(box, pl, 2 * h + 0.12, 0.08, 0.08, cx, y, cz + s * h); add(box, pl, 0.08, 0.08, 2 * h + 0.12, cx + s * h, y, cz); } }
      add(box, pl, 0.72, 0.1, 0.72, cx, H, cz); add(cyl, c(0x8a5a32), 0.42, 0.4, 0.42, cx - 0.14, H + 0.25, cz + 0.1); add(cyl, c(0xe0cca0), 0.44, 0.03, 0.44, cx - 0.14, H + 0.46, cz + 0.1);
      add(cyl, c(0x8a8478), 0.34, 0.16, 0.34, cx + 0.16, H + 0.13, cz - 0.12); add(coneG, glowMat(0xff6a2a), 0.3, 0.42, 0.3, cx + 0.16, H + 0.4, cz - 0.12); add(coneG, glowMat(0xffc040), 0.16, 0.28, 0.16, cx + 0.16, H + 0.36, cz - 0.12);
      for (const [y, s, ox] of [[H + 1.0, 0.5, 0], [H + 1.6, 0.7, 0.15], [H + 2.3, 0.9, 0.3]]) puff(0x6a6460, 0.5, cx + 0.16 + ox, y, cz - 0.12, s);
      const hx = x0 - 0.65, hz = z0 + 0.6; add(domeG, c(MUD), 0.5, 0.65, 0.45, hx, 0, hz); add(coneG, c(THATCHC), 0.6, 0.3, 0.55, hx, 0.75, hz); add(box, c(SOOTC), 0.22, 0.34, 0.03, hx, 0.17, hz + 0.44);
      plate(hx + 0.05, 0.22, z0 + 1.2, 0, 0.9); }
    else { slab(0x5a4a48, 0.06); const grey = c(0xb8b4ac), orange = c(0xff7a2a), white = c(0xf0e8dc), H = 7.0, b0 = 0.42, b1 = 0.1, cx = x0 + 0.3, cz = z0 - 0.3, tilt = Math.atan2(b0 - b1, H);
      for (const [sx, sz] of CORN) { const leg = add(box, grey, 0.07, H / Math.cos(tilt), 0.07, cx + sx * (b0 + b1) / 2, H / 2, cz + sz * (b0 + b1) / 2); leg.rotation.set(-sz * tilt, 0, sx * tilt); }
      for (let i = 0; i < 6; i++) { const y = 0.55 + i * 1.1, s = 2 * (b0 - (b0 - b1) * y / H); add(box, i % 2 ? grey : orange, s + 0.08, 0.1, s + 0.08, cx, y, cz); }
      add(box, white, 0.4, 0.12, 0.4, cx, H, cz); add(cyl, grey, 0.08, 0.5, 0.08, cx, H + 0.3, cz);
      const dish = new THREE.Mesh(bowlG, M({ color: 0xf0e8dc, side: THREE.DoubleSide })); dish.scale.setScalar(0.8); dish.rotation.set(Math.PI - 0.6, 0.6, 0); dish.position.set(cx, H + 1.25, cz); group.add(dish);
      add(ball, glowMat(0xffb84a), 0.12, 0.12, 0.12, cx, H + 0.9, cz); add(box, grey, 0.04, 1.2, 0.04, cx + 0.17, H + 0.6, cz + 0.17); add(ball, glowMat(0xff2a2a), 0.16, 0.16, 0.16, cx + 0.17, H + 1.25, cz + 0.17);
      for (const [y, ry] of [[5.0, 0.4], [3.6, 2.2]]) { const d = add(cyl, white, 0.6, 0.12, 0.6, cx + Math.sin(ry) * 0.3, y, cz + Math.cos(ry) * 0.3); d.rotation.set(Math.PI / 2, 0, ry, 'YXZ'); }
      add(box, white, 1.0, 0.8, 0.8, x0 - 0.65, 0.4, z0 + 0.6); add(box, orange, 1.1, 0.08, 0.9, x0 - 0.65, 0.84, z0 + 0.6); plate(x0 - 0.65, 0.45, z0 + 1.03, 0, 0.9); } }
  else if (type === 'police') {
    if (S) { slab(0x9a7a52, 0.06); const lg = c(LOGC), tip = c(0x6a4428), posts = [];
      for (let x = -1.2; x <= 1.21; x += 0.3) posts.push([x, -1.2]); for (let z = -0.9; z <= 0.11; z += 0.3) { posts.push([-1.2, z]); posts.push([1.2, z]); } for (const x of [-1.2, -0.9, -0.6, 0.6, 0.9, 1.2]) posts.push([x, 0.2]);
      for (const [px, pz] of posts) { add(cyl, lg, 0.18, 0.95, 0.18, x0 + px, 0.47, z0 + pz); add(coneG, tip, 0.18, 0.22, 0.18, x0 + px, 1.06, z0 + pz); }
      for (const s of [-1, 1]) { add(cyl, lg, 0.22, 1.3, 0.22, x0 + s * 0.36, 0.65, z0 + 0.2); add(ball, c(BONEC), 0.2, 0.18, 0.2, x0 + s * 0.36, 1.38, z0 + 0.2); }
      const tx = x0 + 0.8, tz = z0 - 0.8; for (const [sx, sz] of CORN) add(cyl, lg, 0.1, 2.6, 0.1, tx + sx * 0.28, 1.3, tz + sz * 0.28);
      add(box, c(0x8a5a32), 0.8, 0.08, 0.8, tx, 2.2, tz); for (const s of [-1, 1]) { add(box, lg, 0.8, 0.25, 0.05, tx, 2.36, tz + s * 0.38); add(box, lg, 0.05, 0.25, 0.8, tx + s * 0.38, 2.36, tz); }
      add(coneG, c(THATCHC), 1.1, 0.6, 1.1, tx, 2.85, tz); add(coneG, glowMat(0xff6a2a), 0.14, 0.24, 0.14, tx, 3.27, tz);
      add(box, c(MUD), 1.1, 0.75, 0.8, x0 - 0.45, 0.38, z0 - 0.6); add(coneG, c(THATCHC), 1.5, 0.5, 1.15, x0 - 0.45, 1.0, z0 - 0.6); add(box, c(SOOTC), 0.3, 0.45, 0.03, x0 - 0.45, 0.23, z0 - 0.19);
      for (const dx of [-0.6, 0.6]) { cart(x0 + dx, z0 + 0.62, 0, 0.45); beast(x0 + dx, z0 + 1.0, 0, dx < 0 ? 0x6a9a4a : 0xc8783a); }
      plate(x0 - 0.95, 0.22, z0 + 0.36, 0, 0.55); }
    else { slab(0x5a4a48, 0.06); const white = c(0xf0e8dc), orange = c(0xff7a2a), dark = c(0x3a3236);
      add(box, white, 2.3, 1.4, 1.4, x0, 0.7, z0 - 0.5); add(box, orange, 2.33, 0.2, 1.43, x0, 1.1, z0 - 0.5); add(box, dark, 2.4, 0.1, 1.5, x0, 1.45, z0 - 0.5);
      for (const wx of [-0.8, -0.4, 0.4, 0.8]) add(box, glowMat(0xffb84a), 0.3, 0.3, 0.05, x0 + wx, 0.65, z0 + 0.21);
      add(box, dark, 0.5, 0.8, 0.06, x0, 0.4, z0 + 0.22); add(domeG, white, 0.45, 0.4, 0.45, x0 + 0.6, 1.5, z0 - 0.7);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 6, 20), glowMat(0xffb84a)); ring.rotation.x = Math.PI / 2; ring.position.set(x0 + 0.6, 1.55, z0 - 0.7); group.add(ring);
      add(box, dark, 0.05, 1.3, 0.05, x0 - 0.85, 2.1, z0 - 0.9); add(ball, glowMat(0xff3a2a), 0.12, 0.12, 0.12, x0 - 0.85, 2.8, z0 - 0.9);
      for (const dx of [-0.6, 0.6]) rover(x0 + dx, z0 + 0.85, 0, false);
      plate(x0, 1.1, z0 + 0.25, 0, 1.0); } }
  else if (type === 'firestation') {
    if (S) { slab(0x9a7a52, 0.06); const lg = c(LOGC), bag = c(0xb08850), hx = x0 - 0.3;
      add(box, c(MUD), 1.8, 1.2, 1.3, hx, 0.6, z0 - 0.55); add(coneG, c(THATCHC), 2.2, 0.8, 1.8, hx, 1.6, z0 - 0.55);
      for (const dx of [-0.45, 0.45]) { add(box, c(SOOTC), 0.6, 0.8, 0.04, hx + dx, 0.4, z0 + 0.11); add(box, lg, 0.72, 0.1, 0.08, hx + dx, 0.84, z0 + 0.12); }
      const rx = x0 + 1.05, rz = z0 - 0.85; for (const s of [-1, 1]) add(cyl, lg, 0.12, 2.6, 0.12, rx, 1.3, rz + s * 0.4); add(cyl, lg, 0.1, 0.95, 0.1, rx, 2.45, rz).rotation.x = Math.PI / 2;
      for (const s of [-1, 0, 1]) { add(cyl, c(0x6a4428), 0.02, 0.3, 0.02, rx, 2.28, rz + s * 0.28); add(ball, bag, 0.3, 0.42, 0.3, rx, 1.95, rz + s * 0.28); }
      add(coneG, glowMat(0xff6a2a), 0.14, 0.24, 0.14, rx, 2.72, rz - 0.4);
      cart(x0 - 0.45, z0 + 0.85, Math.PI / 2, 1.2); add(ball, bag, 0.95, 0.55, 0.45, x0 - 0.45, 0.68, z0 + 0.85); add(coneG, bag, 0.12, 0.25, 0.12, x0 - 0.94, 0.75, z0 + 0.85).rotation.z = Math.PI / 2;
      beast(x0 + 0.62, z0 + 0.85, Math.PI / 2, 0x4a8a8a);
      plate(hx, 1.02, z0 + 0.15, 0, 0.9); }
    else { slab(0x5a4a48, 0.06); const white = c(0xf0e8dc), orange = c(0xff7a2a), dark = c(0x3a3236);
      add(hangarG, white, 1.0, 0.95, 1.35, x0 - 0.25, 0.06, z0 - 0.55); add(hangarG, orange, 1.03, 0.98, 0.12, x0 - 0.25, 0.06, z0 + 0.06);
      add(box, dark, 1.0, 0.7, 0.04, x0 - 0.25, 0.41, z0 + 0.13); add(box, orange, 1.06, 0.06, 0.05, x0 - 0.25, 0.78, z0 + 0.13);
      add(box, white, 0.3, 2.9, 0.3, x0 + 1.0, 1.45, z0 - 0.85); add(box, orange, 0.34, 0.12, 0.34, x0 + 1.0, 2.0, z0 - 0.85); add(ball, glowMat(0xff3a2a), 0.18, 0.18, 0.18, x0 + 1.0, 3.0, z0 - 0.85);
      rover(x0 - 0.2, z0 + 0.85, Math.PI / 2, true);
      plate(x0 + 0.85, 0.22, z0 + 0.3, 0, 0.6); } }
  else if (type === 'nuclear') {
    if (S) { slab(0x6a5a4a, 0.06); const vx = x0 - 0.45, vz = z0 - 0.45;
      add(coneG, c(0x5a4a3e), 1.7, 3.0, 1.7, vx, 1.5, vz); add(coneG, glowMat(0xff6a2a), 0.5, 0.42, 0.5, vx, 2.85, vz);
      for (let i = 0; i < 3; i++) { const a = 0.6 + i * 2.1; strut(glowMat(0xff5a1a), vx + Math.cos(a) * 0.2, 2.4, vz + Math.sin(a) * 0.2, vx + Math.cos(a) * 0.88, 0.08, vz + Math.sin(a) * 0.88, 0.08); }
      for (const [s, y, ox] of [[1.1, 3.6, 0], [0.9, 4.3, 0.3], [0.7, 4.9, 0.55]]) puff(0x5a5450, 0.55, vx + ox, y, vz, s);
      const fx = x0 + 0.68, fz = z0 + 0.55; add(box, c(0x8a8478), 1.0, 0.25, 1.0, fx, 0.125, fz); add(box, c(0x9a948a), 0.76, 0.25, 0.76, fx, 0.375, fz);
      for (const [sx, sz] of CORN) add(box, c(0xa8a090), 0.13, 0.9, 0.13, fx + sx * 0.3, 0.95, fz + sz * 0.3);
      for (const s of [-1, 1]) { add(box, c(0x8a8478), 0.76, 0.12, 0.13, fx, 1.46, fz + s * 0.3); add(box, c(0x8a8478), 0.13, 0.12, 0.76, fx + s * 0.3, 1.46, fz); }
      add(cyl, c(0x6a6460), 0.4, 0.14, 0.4, fx, 0.57, fz); add(coneG, glowMat(0xff6a2a), 0.36, 0.6, 0.36, fx, 0.94, fz); add(coneG, glowMat(0xffc040), 0.2, 0.4, 0.2, fx, 0.84, fz);
      add(box, c(0x8a8478), 0.7, 0.55, 0.6, x0 + 0.95, 0.275, z0 - 0.85); add(box, c(0x6a6460), 0.8, 0.08, 0.7, x0 + 0.95, 0.59, z0 - 0.85);
      add(box, glowMat(0xff6a2a), 0.9, 0.04, 0.12, fx, 0.08, z0 + 1.2); plate(x0 - 0.5, 0.22, z0 + 1.15, 0, 0.7); }
    else { slab(0x5a4a48, 0.06); const vx = x0 - 0.45, vz = z0 - 0.45, white = c(0xe8e0d4), grey = c(0x8a8a92), orange = c(0xff7a2a);
      add(cyl, white, 1.1, 2.6, 1.1, vx, 1.3, vz); for (const y of [0.9, 1.7]) add(cyl, glowMat(0xff8a2a), 1.14, 0.12, 1.14, vx, y, vz);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; add(box, grey, 0.06, 2.0, 0.34, vx + Math.cos(a) * 0.68, 1.1, vz + Math.sin(a) * 0.68, Math.PI / 2 - a); }
      add(domeG, white, 0.55, 0.35, 0.55, vx, 2.6, vz); add(ball, glowMat(0xffb84a), 0.3, 0.3, 0.3, vx, 2.98, vz); puff(0xffb84a, 0.3, vx, 3.45, vz, 0.7);
      const fx = x0 + 0.68, fz = z0 + 0.55; add(cyl, white, 1.0, 1.0, 1.0, fx, 0.5, fz); add(domeG, white, 0.5, 0.5, 0.5, fx, 1.0, fz); add(cyl, orange, 1.04, 0.12, 1.04, fx, 0.78, fz);
      add(box, grey, 0.8, 0.75, 0.6, x0 + 0.85, 0.38, z0 - 0.8); add(box, orange, 0.86, 0.06, 0.66, x0 + 0.85, 0.78, z0 - 0.8);
      plate(fx, 0.42, z0 + 1.09, 0, 0.6); add(box, glowMat(0xffb84a), 0.5, 0.06, 0.06, fx, 0.2, z0 + 1.08); } }
  else if (type === 'sewage') {
    if (S) { slab(0x8a7a50, 0.06); const mud = c(0x6a5030), rk = c(0x8a8478), lg = c(0x7a5232);
      for (const px of [-0.62, 0.62]) { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(ball, c(ROCKS[i % 3]), 0.26, 0.24, 0.26, x0 + px + Math.cos(a) * 0.48, 0.14, z0 - 0.68 + Math.sin(a) * 0.48); }
        add(cyl, mud, 0.92, 0.1, 0.92, x0 + px, 0.1, z0 - 0.68);
        const arm = new THREE.Group(); arm.position.set(x0 + px, 0.2, z0 - 0.68); group.add(arm); kid(arm, box, lg, 0.85, 0.08, 0.08, 0, 0, 0); kid(arm, ball, rk, 0.16, 0.16, 0.16, 0, 0, 0); spinners.push({ obj: arm, speed: 0.6 }); }
      add(box, rk, 2.3, 0.22, 0.8, x0 - 0.1, 0.11, z0 + 0.68); add(box, mud, 2.15, 0.04, 0.66, x0 - 0.1, 0.23, z0 + 0.68);
      for (let i = 0; i < 6; i++) add(ball, c(0x8a7a4a), 0.12, 0.06, 0.12, x0 - 0.95 + i * 0.34, 0.26, z0 + 0.68 + (i % 2 ? 0.15 : -0.15));
      add(cyl, lg, 0.14, 1.4, 0.14, x0, 0.2, z0 - 0.05).rotation.z = Math.PI / 2;
      add(domeG, c(MUD), 0.3, 0.45, 0.3, x0 + 1.05, 0, z0 - 0.05); add(coneG, c(THATCHC), 0.66, 0.25, 0.66, x0 + 1.05, 0.52, z0 - 0.05);
      plate(x0 - 0.1, 0.22, z0 + 1.17, 0, 0.9); }
    else { slab(0x5a4a48, 0.06); const white = c(0xf0e8dc), orange = c(0xff7a2a), dark = c(0x3a3236);
      for (const px of [-0.62, 0.62]) { add(cyl, white, 1.0, 0.6, 1.0, x0 + px, 0.3, z0 - 0.68); add(cyl, orange, 1.03, 0.1, 1.03, x0 + px, 0.45, z0 - 0.68); add(cyl, c(0x7a6a3a), 0.9, 0.03, 0.9, x0 + px, 0.61, z0 - 0.68);
        add(domeG, M({ color: 0xcfe8f0, transparent: true, opacity: 0.35, depthWrite: false }), 0.5, 0.35, 0.5, x0 + px, 0.6, z0 - 0.68);
        const arm = new THREE.Group(); arm.position.set(x0 + px, 0.66, z0 - 0.68); group.add(arm); kid(arm, box, glowMat(0xffb84a), 0.85, 0.04, 0.06, 0, 0, 0); kid(arm, cyl, dark, 0.12, 0.12, 0.12, 0, 0, 0); spinners.push({ obj: arm, speed: 0.6 }); }
      add(logG, white, 0.6, 0.6, 2.1, x0 - 0.1, 0.36, z0 + 0.68, Math.PI / 2); for (const dx of [-0.6, 0.4]) add(logG, orange, 0.63, 0.63, 0.1, x0 - 0.1 + dx, 0.36, z0 + 0.68, Math.PI / 2);
      add(cyl, orange, 0.12, 1.4, 0.12, x0, 0.25, z0 - 0.05).rotation.z = Math.PI / 2; add(cyl, orange, 0.12, 0.6, 0.12, x0 + 1.2, 0.3, z0 + 0.2);
      add(box, white, 0.42, 0.55, 0.4, x0 + 1.12, 0.28, z0 - 0.05); add(box, orange, 0.48, 0.06, 0.46, x0 + 1.12, 0.58, z0 - 0.05);
      plate(x0 - 0.1, 0.22, z0 + 1.15, 0, 0.9); } }
  else {
    if (S) { slab(0x5a6a40, 0.05); const bone = c(BONEC);
      for (let i = 0; i < 10; i++) { const a = i * 0.63, px = x0 + Math.cos(a) * 1.25, pz = z0 + Math.sin(a) * 1.25; add(cyl, bone, 0.06, 0.75, 0.06, px, 0.38, pz); add(ball, bone, 0.15, 0.13, 0.15, px, 0.8, pz); }
      for (let i = 0; i < 6; i++) add(ball, c(ROCKS[i % 3]), 0.3, 0.62, 0.18, x0 - 0.9 + (i % 3) * 0.6, 0.3, z0 - 0.2 + Math.floor(i / 3) * 0.7).rotation.z = i % 2 ? 0.08 : -0.06;
      for (const dx of [-0.9, 0, 0.9]) { add(ball, c(0x8a8478), 0.6, 0.36, 0.6, x0 + dx, 0.18, z0 - 0.9); add(ball, c(0x9a948a), 0.44, 0.3, 0.44, x0 + dx, 0.45, z0 - 0.9); add(ball, c(0xa8a090), 0.28, 0.24, 0.28, x0 + dx, 0.68, z0 - 0.9); }
      add(cyl, c(0x6a6460), 0.3, 0.1, 0.3, x0, 0.85, z0 - 0.9); add(coneG, glowMat(0xff8a2a), 0.22, 0.36, 0.22, x0, 1.08, z0 - 0.9);
      plate(x0, 0.22, z0 + 1.0, 0, 0.8); }
    else { slab(0x4a3e3c, 0.05); const white = c(0xf0e8dc), orange = c(0xff7a2a), amber = glowMat(0xffb84a);
      for (let i = 0; i < 10; i++) { const a = i * 0.63, px = x0 + Math.cos(a) * 1.25, pz = z0 + Math.sin(a) * 1.25; add(box, orange, 0.05, 0.5, 0.05, px, 0.25, pz); add(ball, amber, 0.08, 0.08, 0.08, px, 0.54, pz); }
      for (let i = 0; i < 6; i++) { const px = x0 - 0.9 + (i % 3) * 0.6, pz = z0 - 0.2 + Math.floor(i / 3) * 0.7; add(box, white, 0.16, 0.6, 0.16, px, 0.3, pz); add(coneG, white, 0.16, 0.18, 0.16, px, 0.69, pz); add(box, amber, 0.1, 0.05, 0.02, px, 0.42, pz + 0.085); }
      for (const dx of [-0.9, 0, 0.9]) { add(box, white, 0.3, 1.1, 0.3, x0 + dx, 0.55, z0 - 0.9); add(box, orange, 0.32, 0.1, 0.32, x0 + dx, 0.8, z0 - 0.9); add(ball, amber, 0.16, 0.16, 0.16, x0 + dx, 1.2, z0 - 0.9); }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 20), amber); ring.rotation.x = Math.PI / 2; ring.position.set(x0, 1.55, z0 - 0.9); group.add(ring);
      plate(x0, 0.22, z0 + 1.0, 0, 0.8); } }
  for (const ch of group.children.slice(n0)) ch.traverse((m) => { if (m.isMesh) m.userData.eraKeep = 1; }); }
const signMesh = (text, bg, fg, w, h, pw, ph, font) => new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: textTexture(text, bg, fg, w, h, font), side: THREE.DoubleSide }));

export function buildLandmark(type, group, w, rng, M, add, look = null) {
  const F = CELL - 0.3;
  const slab = (color, h = 0.08) => add(box, M({ color }), F, h, F, w.x, h / 2, w.z);
  const glowMat = (color) => new THREE.MeshBasicMaterial({ color });
  const ridesSign = (x, z, ry, cs) => { const s = signMesh('RIDES OPEN', cs ? cs[0] : '#ffe27a', cs ? cs[1] : '#6a3f8a', 320, 64, 1.6, 0.32, 'bold 44px sans-serif'); s.position.set(x, 0.95, z); s.rotation.y = ry; group.add(s); };
  if (look && RIDE_LOOK[look] && (type === 'ferris' || type === 'coaster' || type === 'carousel')) { eraRide(type, RIDE_LOOK[look], group, w, M, add, slab, glowMat, ridesSign); return; }
  if (look && RIDE_LOOK[look] && (type === 'power' || type === 'water')) { eraPlant(type, look, group, w, M, add, slab, glowMat); return; }
  if (look && RIDE_LOOK[look] && SITE_TYPES.includes(type)) { eraSite(type, look, group, w, M, add, slab, glowMat); return; }

  if (type === 'gas') {
    slab(0x56707a, 0.06);
    const post = M({ color: 0x9aa7ab });
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(cyl, post, 0.12, 2.2, 0.12, w.x + dx * 1.05, 1.1, w.z + dz * 0.8);
    add(box, M({ color: 0xd8dde0 }), F, 0.18, 2.2, w.x, 2.25, w.z); add(box, M({ color: 0xc23b3b }), F, 0.1, 2.25, w.x, 2.38, w.z);
    const pump = M({ color: 0x7a3f8a });
    for (const dx of [-0.6, 0.6]) { add(box, pump, 0.4, 0.9, 0.3, w.x + dx, 0.45, w.z); add(box, glowMat(0xffe27a), 0.25, 0.2, 0.05, w.x + dx, 0.7, w.z + 0.16); }
    const sign = signMesh('GAS-CO', '#c23b3b', '#111', 256, 64, 1.8, 0.5); sign.position.set(w.x, 2.75, w.z + 0.95); group.add(sign);
    add(cyl, post, 0.1, 3.4, 0.1, w.x - 1.1, 1.7, w.z + 1.1);
    const top = signMesh('GAS', '#111', '#ffe27a', 256, 64, 1.2, 0.6); top.position.set(w.x - 1.1, 3.6, w.z + 1.1); top.rotation.y = Math.PI / 4; group.add(top);
  } else if (type === 'ferris') {
    slab(0x3e5a5a, 0.06);
    const frame = M({ color: 0x6a3f8a });
    for (const dx of [-0.5, 0.5]) { const leg = add(box, frame, 0.12, 3.2, 0.12, w.x + dx, 1.5, w.z - 0.9 + (dx > 0 ? 0.45 : -0.45)); leg.rotation.x = dx > 0 ? -0.28 : 0.28; }
    const wheel = new THREE.Group(); wheel.position.set(w.x, 2.1, w.z - 0.9); group.add(wheel);
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 6, 24), frame));
    for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(box, frame); sp.scale.set(0.05, 2.9, 0.05); sp.rotation.z = i * Math.PI / 8; wheel.add(sp); }
    const cab = M({ color: 0x8c2d6b }), cab2 = M({ color: 0x2f8a6c });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const cm = new THREE.Mesh(box, i % 2 ? cab : cab2); cm.scale.set(0.42, 0.38, 0.35); cm.position.set(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0); wheel.add(cm); }
    rides.push({ type: 'ferris', name: 'Ferris wheel', pos: new THREE.Vector3(w.x, 0, w.z), speed: 1, wheel });
    add(box, M({ color: 0x9a3a4a }), 1.0, 0.7, 0.6, w.x + 0.9, 0.35, w.z + 0.8);
    const bulbs = glowMat(0xffe27a); for (let i = 0; i < 6; i++) add(ball, bulbs, 0.12, 0.12, 0.12, w.x - 1.2 + i * 0.48, 1.1, w.z + 1.25);
    ridesSign(w.x + 0.9, w.z + 1.12, 0); ridesSign(w.x + 1.32, w.z + 0.8, Math.PI / 2);
  } else if (type === 'coaster') {
    // the poster's coaster: purple track with ties on dark tower supports, looping round a dark spire
    slab(0x2d3a4a, 0.06);
    const track = M({ color: 0x8a4fb8 }), tie = M({ color: 0x5a2f80 }), tower = M({ color: 0x1b2238 }), carMat = M({ color: 0x9a3fa0 });
    const pts = [[-1.15, 0.5, -1.1], [-0.2, 1.9, -1.25], [1.05, 1.0, -1.05], [1.25, 1.6, 0.1], [0.95, 0.5, 1.1], [-0.2, 1.75, 1.15], [-1.25, 0.9, 0.45]].map(([x, y, z]) => new THREE.Vector3(w.x + x, y, w.z + z));
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.6);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.045, 6, true), track));
    for (let i = 0; i < 56; i++) { const u = i / 56; const p = curve.getPointAt(u), t = curve.getTangentAt(u); const m = new THREE.Mesh(box, tie); m.scale.set(0.3, 0.04, 0.09); m.position.copy(p); m.position.y -= 0.03; m.rotation.y = Math.atan2(t.x, t.z); group.add(m); }
    for (let i = 0; i < 9; i++) { const p = curve.getPointAt(i / 9); const m = new THREE.Mesh(box, tower); m.scale.set(0.14, p.y, 0.14); m.position.set(p.x, p.y / 2, p.z); group.add(m); }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.8, 5), tower); spire.position.set(w.x, 1.4, w.z); group.add(spire);
    add(box, tower, 0.9, 1.1, 0.9, w.x, 0.55, w.z);
    const lamp = glowMat(0xffe27a); add(ball, lamp, 0.12, 0.12, 0.12, w.x + 0.5, 1.15, w.z + 0.5); add(ball, lamp, 0.12, 0.12, 0.12, w.x - 0.5, 1.15, w.z - 0.5);
    const cars = []; for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(box, carMat); c.scale.set(0.3, 0.22, 0.42); group.add(c); cars.push(c); }
    const r = { type: 'coaster', name: 'Roller coaster', pos: new THREE.Vector3(w.x, 0, w.z), speed: 1, curve, cars, u: 0 }; placeCoasterCars(r); rides.push(r);
    ridesSign(w.x + 0.2, w.z + 1.3, 0); ridesSign(w.x + 1.3, w.z + 0.2, Math.PI / 2);
  } else if (type === 'carousel') {
    slab(0x3e5a5a, 0.06);
    const platform = new THREE.Group(); platform.position.set(w.x, 0.12, w.z); group.add(platform);
    const base = new THREE.Mesh(cyl, M({ color: 0xd04a7a })); base.scale.set(2.4, 0.12, 2.4); platform.add(base);
    const pole = M({ color: 0xffd24a }); const cp = new THREE.Mesh(cyl, pole); cp.scale.set(0.16, 1.7, 0.16); cp.position.y = 0.85; platform.add(cp);
    const horseC = [0xf0f0f0, 0x4f8fd6, 0xe85aa0, 0x3fbf4a, 0xff8a2a, 0x9a3fa0]; const horses = [];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const hp = new THREE.Mesh(cyl, pole); hp.scale.set(0.05, 1.5, 0.05); hp.position.set(Math.cos(a) * 0.85, 0.75, Math.sin(a) * 0.85); platform.add(hp);
      const h = new THREE.Group(); h.position.set(Math.cos(a) * 0.85, 0.55, Math.sin(a) * 0.85); h.rotation.y = -a + Math.PI / 2; const hm = M({ color: horseC[i] });
      const bd = new THREE.Mesh(box, hm); bd.scale.set(0.22, 0.22, 0.5); h.add(bd); const hd = new THREE.Mesh(box, hm); hd.scale.set(0.16, 0.22, 0.2); hd.position.set(0, 0.2, 0.3); h.add(hd);
      for (const [lx, lz] of [[-0.07, 0.18], [0.07, 0.18], [-0.07, -0.18], [0.07, -0.18]]) { const lg = new THREE.Mesh(box, hm); lg.scale.set(0.05, 0.24, 0.05); lg.position.set(lx, -0.2, lz); h.add(lg); }
      platform.add(h); horses.push(h); }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.7, 12), new THREE.MeshLambertMaterial({ color: 0xe8445a, transparent: true, opacity: 0.72 })); roof.position.y = 1.95; platform.add(roof);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.05, 6, 24), pole); trim.rotation.x = Math.PI / 2; trim.position.y = 1.62; platform.add(trim);
    const bulbs = glowMat(0xffe27a); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; const b = new THREE.Mesh(ball, bulbs); b.scale.setScalar(0.09); b.position.set(Math.cos(a) * 1.35, 1.62, Math.sin(a) * 1.35); platform.add(b); }
    rides.push({ type: 'carousel', name: 'Carousel', pos: new THREE.Vector3(w.x, 0, w.z), speed: 1, platform, horses });
    ridesSign(w.x + 0.2, w.z + 1.3, 0); ridesSign(w.x + 1.3, w.z + 0.2, Math.PI / 2);
  } else if (type === 'base') {
    // the office: the survivors' base, with the mission computer glowing out front
    slab(0x56707a, 0.06);
    add(box, M({ color: 0x5a6a7c }), 2.3, 2.6, 1.6, w.x, 1.3, w.z - 0.4); add(box, M({ color: 0x8aa0a4 }), 2.45, 0.12, 1.75, w.x, 2.62, w.z - 0.4);
    for (const wx of [-0.7, 0, 0.7]) for (const wy of [0.8, 1.7]) add(box, glowMat(0xffe27a), 0.4, 0.4, 0.05, w.x + wx, wy, w.z + 0.43);
    add(box, M({ color: 0x2a3438 }), 0.7, 0.5, 0.5, w.x, 0.25, w.z + 0.95); add(box, glowMat(0x7dff3a), 0.5, 0.35, 0.06, w.x, 0.7, w.z + 0.98);
    const sign = signMesh('BASE', '#1a0f2e', '#7dff3a', 256, 64, 1.4, 0.4); sign.position.set(w.x, 2.9, w.z + 0.4); group.add(sign);
  } else if (type === 'cemetery') {
    slab(0x2f4a38, 0.05);
    const stone = M({ color: 0x8a9298 }), iron = M({ color: 0x2a2e33 });
    for (let i = 0; i < 10; i++) { const a = i * 0.63; add(box, iron, 0.05, 0.8, 0.05, w.x + Math.cos(a) * 1.25, 0.4, w.z + Math.sin(a) * 1.25); }
    for (let i = 0; i < 6; i++) add(box, stone, 0.3, 0.5, 0.1, w.x - 0.9 + (i % 3) * 0.6, 0.25, w.z - 0.2 + Math.floor(i / 3) * 0.7);
    for (const dx of [-0.9, 0, 0.9]) { add(box, M({ color: 0x6a7278 }), 0.6, 0.7, 0.6, w.x + dx, 0.35, w.z - 0.9); add(box, iron, 0.3, 0.4, 0.06, w.x + dx, 0.3, w.z - 0.58); }
    add(ball, glowMat(0x7dff3a), 0.3, 0.3, 0.3, w.x, 1.2, w.z - 0.9);
    const sign = signMesh('CEMETERY', '#1a0f2e', '#c9a6ff', 256, 64, 1.5, 0.4); sign.position.set(w.x, 1.9, w.z + 1.2); group.add(sign);
  } else if (type === 'power') {
    // power plant: turbine hall, two cooling towers venting steam, a striped smokestack and a transformer yard
    slab(0x4a5458, 0.06);
    add(box, M({ color: 0x9aa4a8 }), 1.3, 1.4, 1.1, w.x - 0.55, 0.7, w.z + 0.55); add(box, M({ color: 0x6a7478 }), 1.4, 0.12, 1.2, w.x - 0.55, 1.42, w.z + 0.55);
    for (const wx of [-0.9, -0.55, -0.2]) add(box, glowMat(0xffe27a), 0.2, 0.3, 0.05, w.x + wx, 0.9, w.z + 1.11);
    const tower = new THREE.LatheGeometry([0.62, 0.5, 0.42, 0.4, 0.44, 0.5].map((r, i) => new THREE.Vector2(r, i * 0.42)), 16);
    for (const [tx, tz] of [[0.55, -0.6], [-0.45, -0.75]]) { const t = new THREE.Mesh(tower, M({ color: 0xc9cfd2, side: THREE.DoubleSide })); t.position.set(w.x + tx, 0, w.z + tz); group.add(t); const steam = new THREE.Mesh(ball, new THREE.MeshLambertMaterial({ color: 0xe8eef0, transparent: true, opacity: 0.55, depthWrite: false })); steam.scale.set(0.9, 0.5, 0.9); steam.position.set(w.x + tx, 2.4, w.z + tz); group.add(steam); }
    for (let i = 0; i < 4; i++) add(cyl, M({ color: i % 2 ? 0xe8e8e8 : 0xc23b3b }), 0.24, 0.65, 0.24, w.x + 0.8, 0.33 + i * 0.65, w.z + 0.6);
    for (const dx of [0.35, 0.75]) { add(box, M({ color: 0x5a6a50 }), 0.25, 0.4, 0.25, w.x + dx, 0.2, w.z + 1.05); add(box, M({ color: 0x2a2e33 }), 0.04, 0.6, 0.04, w.x + dx, 0.6, w.z + 1.05); }
    const sign = signMesh('POWER PLANT', '#1a0f2e', '#ffe27a', 320, 64, 1.8, 0.36, 'bold 38px sans-serif'); sign.position.set(w.x - 0.55, 1.75, w.z + 1.12); group.add(sign);
  } else if (type === 'water') {
    // water station: a tall tank on legs, a pump house and a treatment pool
    slab(0x3e5a62, 0.06);
    for (const [lx, lz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) add(box, M({ color: 0x6a7a80 }), 0.08, 2.4, 0.08, w.x - 0.5 + lx, 1.2, w.z - 0.4 + lz);
    add(cyl, M({ color: 0x4f8fd6 }), 1.25, 0.9, 1.25, w.x - 0.5, 2.85, w.z - 0.4); add(new THREE.ConeGeometry(0.66, 0.4, 12), M({ color: 0x3a6a9a }), 1, 1, 1, w.x - 0.5, 3.5, w.z - 0.4);
    const tankSign = signMesh('WATER', '#4f8fd6', '#ffffff', 256, 64, 0.9, 0.24); tankSign.position.set(w.x - 0.5, 2.9, w.z + 0.24); group.add(tankSign);
    add(box, M({ color: 0xd8d0c0 }), 0.9, 0.8, 0.8, w.x + 0.65, 0.4, w.z - 0.5); add(box, M({ color: 0x7a3f3a }), 1.0, 0.12, 0.9, w.x + 0.65, 0.84, w.z - 0.5);
    add(box, M({ color: 0x8a9298 }), 1.9, 0.18, 0.95, w.x + 0.1, 0.09, w.z + 0.75); add(box, new THREE.MeshLambertMaterial({ color: 0x3fb8e8, emissive: 0x0a3a5a }), 1.75, 0.04, 0.8, w.x + 0.1, 0.18, w.z + 0.75);
    add(box, M({ color: 0x5a6a70 }), 0.1, 0.1, 0.9, w.x + 0.45, 0.2, w.z + 0.1);
  } else if (type === 'firestation') {
    // fire station: red-brick engine hall with two bay doors, a hose-drying tower and an engine parked on the apron
    slab(0x5a5a5e, 0.06);
    const brick = M({ color: 0xa8382e }), trim = M({ color: 0xe8e2d0 }), dark = M({ color: 0x22262a }), red = M({ color: 0xd42a20 }), steel = M({ color: 0xc8ccd0 });
    add(box, brick, 2.2, 1.5, 1.4, w.x - 0.15, 0.75, w.z - 0.5); add(box, trim, 2.3, 0.12, 1.5, w.x - 0.15, 1.52, w.z - 0.5);
    for (const dx of [-0.65, 0.35]) { add(box, trim, 0.82, 1.02, 0.04, w.x - 0.15 + dx, 0.51, w.z + 0.21); add(box, steel, 0.7, 0.92, 0.05, w.x - 0.15 + dx, 0.46, w.z + 0.22); for (let r = 0; r < 3; r++) add(box, dark, 0.66, 0.03, 0.06, w.x - 0.15 + dx, 0.2 + r * 0.25, w.z + 0.23); }
    add(box, brick, 0.55, 2.9, 0.55, w.x + 1.0, 1.45, w.z - 0.85); add(box, trim, 0.66, 0.1, 0.66, w.x + 1.0, 2.92, w.z - 0.85); add(box, glowMat(0xff3a3a), 0.16, 0.16, 0.16, w.x + 1.0, 3.06, w.z - 0.85);
    add(box, red, 1.4, 0.42, 0.55, w.x - 0.35, 0.34, w.z + 0.85); add(box, red, 0.42, 0.34, 0.55, w.x + 0.48, 0.5, w.z + 0.85); add(box, M({ color: 0x3a5a6a }), 0.04, 0.2, 0.46, w.x + 0.7, 0.55, w.z + 0.85);
    add(box, steel, 1.15, 0.06, 0.28, w.x - 0.42, 0.6, w.z + 0.85); add(box, glowMat(0xff2a2a), 0.12, 0.07, 0.4, w.x + 0.48, 0.71, w.z + 0.85);
    for (const dx of [-0.8, 0.0, 0.48]) for (const dz of [-0.29, 0.29]) add(cyl, dark, 0.24, 0.1, 0.24, w.x + dx, 0.12, w.z + 0.85 + dz).rotation.x = Math.PI / 2;
    const sign = signMesh('FIRE STATION', '#a8382e', '#ffffff', 320, 64, 1.7, 0.32, 'bold 38px sans-serif'); sign.position.set(w.x - 0.15, 1.25, w.z + 0.22); group.add(sign);
  } else if (type === 'police') {
    // police station: concrete block with a blue band, lit windows, two cruisers out front, a flag and a radio mast
    slab(0x56606a, 0.06);
    const wall = M({ color: 0xc9ccd0 }), blue = M({ color: 0x2a4a8a }), dark = M({ color: 0x22262a }), lit = glowMat(0xf6e94a), white = M({ color: 0xf0f0f0 });
    add(box, wall, 2.3, 1.8, 1.4, w.x, 0.9, w.z - 0.5); add(box, blue, 2.33, 0.24, 1.43, w.x, 1.42, w.z - 0.5); add(box, dark, 2.4, 0.1, 1.5, w.x, 1.84, w.z - 0.5);
    for (const wx of [-0.8, -0.4, 0.4, 0.8]) add(box, lit, 0.3, 0.35, 0.05, w.x + wx, 0.8, w.z + 0.21);
    add(box, blue, 0.5, 0.85, 0.06, w.x, 0.43, w.z + 0.22); add(box, dark, 0.05, 1.3, 0.05, w.x + 0.85, 2.5, w.z - 0.9); add(box, dark, 0.4, 0.04, 0.04, w.x + 0.85, 2.9, w.z - 0.9);
    for (const dx of [-0.6, 0.6]) { add(box, white, 0.46, 0.22, 0.9, w.x + dx, 0.2, w.z + 0.85); add(box, dark, 0.42, 0.16, 0.45, w.x + dx, 0.38, w.z + 0.8); add(box, glowMat(0xff2a2a), 0.12, 0.06, 0.1, w.x + dx - 0.08, 0.49, w.z + 0.8); add(box, glowMat(0x2a6aff), 0.12, 0.06, 0.1, w.x + dx + 0.08, 0.49, w.z + 0.8); }
    add(cyl, M({ color: 0x9aa7ab }), 0.05, 2.3, 0.05, w.x - 1.2, 1.15, w.z + 1.15); add(box, blue, 0.5, 0.3, 0.02, w.x - 0.94, 2.1, w.z + 1.15);
    const sign = signMesh('POLICE', '#2a4a8a', '#ffffff', 256, 64, 1.2, 0.3); sign.position.set(w.x, 1.42, w.z + 0.23); group.add(sign);
  } else if (type === 'weather') {
    // weather station: a radar dome on a tower, an instrument hut, a Stevenson screen and a spinning anemometer
    slab(0x3f6a48, 0.05);
    const white = M({ color: 0xeef0f2 }), grey = M({ color: 0xa8b0b4 }), dark = M({ color: 0x2a2e33 });
    add(box, grey, 0.55, 1.9, 0.55, w.x + 0.55, 0.95, w.z - 0.5); add(new THREE.SphereGeometry(0.5, 16, 12), white, 1.3, 1.3, 1.3, w.x + 0.55, 2.4, w.z - 0.5);
    add(box, white, 1.1, 0.8, 0.9, w.x - 0.6, 0.4, w.z + 0.55); add(box, grey, 1.2, 0.08, 1.0, w.x - 0.6, 0.83, w.z + 0.55); add(box, glowMat(0xf6e94a), 0.3, 0.25, 0.05, w.x - 0.6, 0.5, w.z + 1.01);
    for (const [lx, lz] of [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]]) add(box, white, 0.04, 0.6, 0.04, w.x - 0.8 + lx, 0.3, w.z - 0.7 + lz);
    add(box, white, 0.38, 0.32, 0.3, w.x - 0.8, 0.75, w.z - 0.7);
    add(box, dark, 0.05, 2.5, 0.05, w.x - 0.05, 1.25, w.z - 1.05);
    const cups = new THREE.Group(); cups.position.set(w.x - 0.05, 2.5, w.z - 1.05); group.add(cups); const cg = new THREE.SphereGeometry(0.07, 6, 4);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; const arm = new THREE.Mesh(box, dark); arm.scale.set(0.34, 0.02, 0.02); arm.position.set(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17); arm.rotation.y = -a; cups.add(arm); const c = new THREE.Mesh(cg, white); c.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34); cups.add(c); }
    spinners.push({ obj: cups, speed: 6 });
    const sign = signMesh('WEATHER STATION', '#1a3a4a', '#9fd6ff', 320, 64, 1.5, 0.3, 'bold 36px sans-serif'); sign.position.set(w.x - 0.6, 1.1, w.z + 1.02); group.add(sign);
  } else if (type === 'radio') {
    // radio tower: a tall red-and-white lattice mast with dishes and a blinking light, a transmitter hut at its foot
    slab(0x4a5458, 0.06);
    const red = M({ color: 0xd43a2a }), white = M({ color: 0xf0f0f0 }), dark = M({ color: 0x2a2e33 }), H = 8.8, b0 = 0.42, b1 = 0.08, cx = w.x + 0.3, cz = w.z - 0.3, tilt = Math.atan2(b0 - b1, H);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = add(box, dark, 0.07, H / Math.cos(tilt), 0.07, cx + sx * (b0 + b1) / 2, H / 2, cz + sz * (b0 + b1) / 2); leg.rotation.set(-sz * tilt, 0, sx * tilt); }
    for (let i = 0; i < 8; i++) { const y = 0.55 + i * 1.1, s = 2 * (b0 - (b0 - b1) * y / H); add(box, i % 2 ? white : red, s + 0.08, 0.1, s + 0.08, cx, y, cz); }
    add(box, red, 0.06, 1.4, 0.06, cx, H + 0.7, cz); add(box, glowMat(0xff2a2a), 0.18, 0.18, 0.18, cx, H + 1.45, cz);
    for (const [y, ry] of [[6.2, 0.4], [4.6, 2.2]]) { const d = add(cyl, white, 0.6, 0.12, 0.6, cx + Math.sin(ry) * 0.3, y, cz + Math.cos(ry) * 0.3); d.rotation.set(Math.PI / 2, 0, ry, 'YXZ'); }
    add(box, M({ color: 0xd8d0c0 }), 1.0, 0.8, 0.8, w.x - 0.65, 0.4, w.z + 0.6); add(box, dark, 1.1, 0.08, 0.9, w.x - 0.65, 0.84, w.z + 0.6);
    const sign = signMesh('RADIO 101.9 FM', '#1a0f2e', '#ff7ab8', 320, 64, 1.4, 0.28, 'bold 38px sans-serif'); sign.position.set(w.x - 0.65, 0.55, w.z + 1.01); group.add(sign);
  } else if (type === 'sewage') {
    // sewage plant: two round settling tanks with turning skimmer arms, an aeration basin, pipes and a pump hut
    slab(0x4a5048, 0.06);
    const conc = M({ color: 0x8a9298 }), brown = M({ color: 0x6a5626 }), murk = M({ color: 0x5a6a32 }), dark = M({ color: 0x2a2e33 }), pipe = M({ color: 0x3a6a8a });
    for (const cx of [-0.62, 0.62]) { add(cyl, conc, 1.05, 0.36, 1.05, w.x + cx, 0.18, w.z - 0.68); add(cyl, brown, 0.92, 0.04, 0.92, w.x + cx, 0.37, w.z - 0.68);
      const arm = new THREE.Group(); arm.position.set(w.x + cx, 0.42, w.z - 0.68); group.add(arm); const a = new THREE.Mesh(box, dark); a.scale.set(0.95, 0.05, 0.08); arm.add(a); const hub = new THREE.Mesh(cyl, dark); hub.scale.set(0.14, 0.14, 0.14); arm.add(hub); spinners.push({ obj: arm, speed: 0.6 }); }
    add(box, conc, 2.3, 0.3, 0.8, w.x - 0.1, 0.15, w.z + 0.68); add(box, murk, 2.15, 0.04, 0.66, w.x - 0.1, 0.31, w.z + 0.68);
    for (let i = 0; i < 6; i++) add(ball, M({ color: 0x8a8a5a }), 0.12, 0.05, 0.12, w.x - 0.95 + i * 0.34, 0.34, w.z + 0.68 + (i % 2 ? 0.15 : -0.15));
    add(cyl, pipe, 0.12, 1.4, 0.12, w.x, 0.25, w.z - 0.05).rotation.z = Math.PI / 2; add(cyl, pipe, 0.12, 0.6, 0.12, w.x + 1.2, 0.3, w.z + 0.2);
    add(box, M({ color: 0xd8d0c0 }), 0.42, 0.55, 0.4, w.x + 1.12, 0.28, w.z - 0.05); add(box, dark, 0.48, 0.06, 0.46, w.x + 1.12, 0.58, w.z - 0.05);
    const sign = signMesh('SEWAGE PLANT', '#4a3a1a', '#e8d08a', 320, 64, 1.4, 0.28, 'bold 38px sans-serif'); sign.position.set(w.x - 0.1, 0.62, w.z + 1.1); group.add(sign); add(cyl, M({ color: 0x9aa7ab }), 0.05, 0.5, 0.05, w.x - 0.1, 0.25, w.z + 1.12);
  } else if (type === 'nuclear') {
    // nuclear plant: one huge cooling tower venting steam, a domed reactor building and a turbine hall
    slab(0x4a5458, 0.06);
    const conc = M({ color: 0xc9cfd2, side: THREE.DoubleSide }), wall = M({ color: 0xd8dde0 }), grey = M({ color: 0x9aa4a8 }), dark = M({ color: 0x2a2e33 });
    const tower = new THREE.LatheGeometry([0.88, 0.72, 0.58, 0.52, 0.55, 0.63].map((r, i) => new THREE.Vector2(r, i * 0.66)), 18);
    const t = new THREE.Mesh(tower, conc); t.position.set(w.x - 0.45, 0, w.z - 0.45); group.add(t);
    const steam = new THREE.MeshLambertMaterial({ color: 0xeef2f4, transparent: true, opacity: 0.6, depthWrite: false }); for (const [s, y, ox] of [[1.3, 3.8, 0], [1.0, 4.5, 0.3], [0.7, 5.1, 0.55]]) add(ball, steam, s, s * 0.7, s, w.x - 0.45 + ox, y, w.z - 0.45);
    add(cyl, wall, 1.0, 1.0, 1.0, w.x + 0.68, 0.5, w.z + 0.55); add(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), wall, 1, 1, 1, w.x + 0.68, 1.0, w.z + 0.55);
    add(box, grey, 0.8, 0.75, 0.6, w.x + 0.85, 0.38, w.z - 0.8); add(box, dark, 0.86, 0.06, 0.66, w.x + 0.85, 0.78, w.z - 0.8);
    for (let i = 0; i < 3; i++) add(cyl, M({ color: i % 2 ? 0xe8e8e8 : 0xc23b3b }), 0.16, 0.5, 0.16, w.x + 1.1, 1.0 + i * 0.5, w.z - 0.95);
    const sign = signMesh('NUCLEAR', '#ffd21a', '#111111', 256, 64, 0.9, 0.24); sign.position.set(w.x + 0.68, 0.55, w.z + 1.06); group.add(sign);
    add(box, glowMat(0x7dff3a), 0.5, 0.06, 0.06, w.x + 0.68, 0.25, w.z + 1.06);
  } else if (type === 'lab') {
    slab(0x4a5a60, 0.06);
    add(box, M({ color: 0xd8dde0 }), 2.3, 2.0, 1.8, w.x, 1.0, w.z - 0.3);
    for (const dx of [-0.75, 0.75]) { add(cyl, new THREE.MeshLambertMaterial({ color: 0x3fdf6a, transparent: true, opacity: 0.6 }), 0.5, 1.4, 0.5, w.x + dx, 0.7, w.z + 0.9); add(cyl, M({ color: 0x2a3438 }), 0.56, 0.12, 0.56, w.x + dx, 1.45, w.z + 0.9); }
    add(box, glowMat(0x3fdf6a), 1.0, 0.3, 0.05, w.x, 1.5, w.z + 0.62);
    const sign = signMesh('LAB', '#1a0f2e', '#3fdf6a', 256, 64, 1.2, 0.4); sign.position.set(w.x, 2.3, w.z + 0.5); group.add(sign);
  } else if (type === 'slime') {
    slab(0x2a4a44, 0.04);
    const glow = glowMat(0x6fff3a);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(1.05, 18), glow); pond.rotation.x = -Math.PI / 2; pond.position.set(w.x - 0.2, 0.06, w.z + 0.1); pond.scale.set(1.15, 0.8, 1); group.add(pond);
    const stream = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.2), glow); stream.rotation.x = -Math.PI / 2; stream.rotation.z = 0.6; stream.position.set(w.x + 0.8, 0.06, w.z - 0.6); group.add(stream);
    for (let i = 0; i < 5; i++) add(ball, glow, 0.14, 0.1, 0.14, w.x - 0.9 + rng() * 1.6, 0.1, w.z - 0.5 + rng() * 1.2);
    const barrel = M({ color: 0x1b2428 });
    for (let i = 0; i < 3; i++) { const bx = w.x + 0.8 + (rng() - 0.5) * 0.5, bz = w.z + 0.9 + (rng() - 0.5) * 0.4; add(cyl, barrel, 0.42, 0.6, 0.42, bx, 0.3, bz); add(cyl, glow, 0.3, 0.04, 0.3, bx, 0.62, bz); }
    const warn = signMesh('TOXIC SLUDGE', '#2f8a6c', '#dfffe0', 256, 64, 1.0, 0.32, 'bold 34px sans-serif'); warn.position.set(w.x - 0.9, 0.7, w.z - 1.1); group.add(warn);
    add(cyl, M({ color: 0x9aa7ab }), 0.06, 0.6, 0.06, w.x - 0.9, 0.3, w.z - 1.12);
  } else if (type === 'school') {
    add(box, M({ color: 0x5a6a7c }), F, 2.3, F, w.x, 1.15, w.z);
    add(box, M({ color: 0x8aa0a4 }), F + 0.15, 0.12, F + 0.15, w.x, 2.32, w.z);
    const winMat = glowMat(0xf6e94a), dark = M({ color: 0x34506e });
    for (const [dx, dz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]]) for (const row of [0.6, 1.6]) for (const off of [-0.8, 0, 0.8]) {
      add(box, rng() < 0.45 ? winMat : dark, 0.45, 0.55, 0.06, w.x + dx * (F / 2 + 0.03) + (dz ? off : 0), row, w.z + dz * (F / 2 + 0.03) + (dx ? off : 0), ry);
    }
    const sign = signMesh('ASHFORD HIGH SCHOOL', '#3e5a5a', '#dfe8e8', 512, 80, 2.4, 0.4, 'bold 44px sans-serif'); sign.position.set(w.x, 2.0, w.z + F / 2 + 0.05); group.add(sign);
    add(cyl, M({ color: 0x9aa7ab }), 0.06, 3.2, 0.06, w.x + 1.1, 1.6, w.z + 1.1); add(box, M({ color: 0xc23b3b }), 0.5, 0.3, 0.02, w.x + 1.35, 3.0, w.z + 1.1);
    add(box, M({ color: 0x2a3a40 }), 0.8, 1.0, 0.1, w.x, 0.5, w.z + F / 2 + 0.02);
  } else if (type === 'skate') {
    slab(0x7f9396, 0.1);
    const conc = M({ color: 0x8fa3a6 });
    for (const dx of [-1, 1]) { const ramp = add(box, conc, 0.6, 0.6, 1.2, w.x + dx * 0.9, 0.3, w.z); ramp.rotation.z = dx > 0 ? 0.6 : -0.6; }
    const rail = M({ color: 0x9aa7ab }); add(box, rail, 1.6, 0.05, 0.05, w.x, 0.5, w.z + 0.9); add(box, rail, 0.05, 0.45, 0.05, w.x - 0.75, 0.25, w.z + 0.9); add(box, rail, 0.05, 0.45, 0.05, w.x + 0.75, 0.25, w.z + 0.9);
    const bowl = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16), M({ color: 0x6b7f82 })); bowl.rotation.x = -Math.PI / 2; bowl.position.set(w.x, 0.11, w.z - 0.7); group.add(bowl);
    const fence = M({ color: 0x4a5a5e }); for (let i = -3; i <= 3; i++) add(box, fence, 0.05, 0.6, 0.05, w.x + i * 0.42, 0.3, w.z - 1.3); add(box, fence, 2.6, 0.04, 0.04, w.x, 0.55, w.z - 1.3);
  }
}
