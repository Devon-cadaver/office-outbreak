// The countryside round a town: what shows past the last street when the camera pulls back or the storm is at the edge.
// Fields, a ring road with country roads running out from the avenues, woods, farms with a light on, ponds and a ring of
// low hills on the horizon. It is scenery only (nothing here can be wrecked or walked on), it never moves, and the whole
// of it is four meshes (the land, the trees as one batch, the buildings and hills, the lit windows), so it costs a phone
// next to nothing. The Wild West gets scrub, cactus and mesas; the Future gets glowing field lines and spires.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CELL, NIGHT, mulberry32 } from './city.js';
import { isPast, isFuture } from './era.js';
import { townLook } from './eras/townLooks.js';

let last = null;
/* the new eras' countryside shapes (src/eras/townLooks.js outskirts: tree, hillShape), white so each tree takes its leaf colour */
const TREE_SHAPES = {
  cycad: (piece) => { const l = [piece(new THREE.CylinderGeometry(0.2, 0.26, 1.2, 6), 0x9a7a5a, 0, 0.6, 0)];
    for (let i = 0; i < 7; i++) { const f = new THREE.ConeGeometry(0.16, 1.4, 4); f.rotateZ(-Math.PI / 2 + 0.35); f.translate(0.62, 0, 0); f.rotateY(i / 7 * Math.PI * 2); l.push(piece(f, 0xffffff, 0, 1.3, 0)); } return mergeGeometries(l); },
  crystal: (piece) => mergeGeometries([[0, 0, 1.6, 0.42], [0.35, 0.15, 1.0, 0.3], [-0.3, -0.2, 1.2, 0.32], [0.05, -0.38, 0.8, 0.25]].map(([x, z, h, r]) => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(r, h / 2, r); g.rotateZ(x * 0.6); g.rotateX(z * 0.6); return piece(g, 0xffffff, x, h * 0.45, z); })),
};
const PAL = {
  now: { ground: NIGHT.ground, fields: [0x2c5a44, 0x356a4c, 0x3f6238, 0x525f33, 0x22503f, 0x44503a, 0x5e6e38, 0x2a5a58], wood: 0x1f4238, road: 0x1c2628, dash: 0xb8a850, verge: 0x2f4f48, water: 0x2a6a8a, shore: 0x1c3c3c, leaf: [NIGHT.leaves, 0x246b50, 0x3a8a4a], trunk: NIGHT.trunk, hill: [0x1c3836, 0x2c5450], barn: [0x7a2a22, 0x6a3a2a, 0x8a8f96], roof: 0x2a2a30, house: 0xb0a890, yard: 0x4a4a38, lamp: 0xf6e94a },
  past: { ground: 0x8a6a44, fields: [0x7a6a3c, 0x93744a, 0x80603c, 0x6f6a40, 0x9a7a4c], wood: 0x7a5c38, road: 0x6a4f30, dash: null, verge: 0x7c5e3c, water: 0x3a7a8a, shore: 0x6a5a3a, leaf: [0x4a7a3a, 0x5a8a44, 0x3f6a36], trunk: 0x4a7a3a, hill: [0x7a4a30, 0x9a6a44], barn: [0x6a4a2c, 0x7a5a36, 0x5a4028], roof: 0x3a2a1c, house: 0x9a8260, yard: 0x7a5c38, lamp: 0xffb24a },
  future: { ground: NIGHT.ground, fields: [0x1f3f50, 0x234a5a, 0x1d3a44, 0x2a4460, 0x1a3440], wood: 0x183038, road: 0x101820, dash: 0x3af0ff, verge: 0x1c3a44, water: 0x2ad0e0, shore: 0x1a4a54, leaf: [0x2ea0a0, 0x2a8a9a, 0x3ab8a8], trunk: 0x3a4a5a, hill: [0x14222c, 0x2a6a7a], barn: [0xc8d0d8, 0x9aa6b4, 0xe0e6ec], roof: 0x2a3a4a, house: 0xd8dee6, yard: 0x223844, lamp: 0x3af0ff },
};

/* plan: a designed town (src/town): the countryside carries it on (a road out from each of its exits, the railway, rivers and the sea
   running on to the horizon, no ring road), and the fields start right at its edge. Without one: exactly as before. */
export function buildOutskirts(scene, cols, rows, seed = 1, plan = null) {
  if (last) { if (last.parent) last.parent.remove(last); last.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); last = null; }
  const rng = mulberry32((seed | 0) * 31 + cols * 7 + 5), R = (a, b) => a + rng() * (b - a), pick = (l) => l[(rng() * l.length) | 0];
  const PAST = isPast(), FUT = isFuture(), TL = townLook(), O = TL ? TL.outskirts : null; let pal = O || (PAST ? PAL.past : FUT ? PAL.future : PAL.now); /* (O: an era with a countryside of its own) */
  if (plan && O) pal = { ...pal, ...O.designed };
  else if (plan) pal = { ...pal, wood: PAST ? 0x6a5232 : FUT ? 0x183038 : 0x1b3a2c, hedge: PAST ? 0x5a4a2a : FUT ? 0x1a5a66 : 0x1a3628, sand: PAST ? 0x5e4c34 : FUT ? 0x3d7f8c : 0x7a7358, wetSand: PAST ? 0x4a3e2c : FUT ? 0x2a6a7a : 0x4a5048 }; /* (a designed town: woods, hedges and river banks in the ground painter's colours, src/town/ground.js) */
  if (plan && plan.frozen) { const sn = new THREE.Color(TL ? TL.frost.c : 0xc6ced2), k = TL ? TL.frost.k : PAST ? 0.22 : 0.3, wz = (h, kk = k) => new THREE.Color(h).lerp(sn, kk).getHex(); pal = { ...pal, fields: pal.fields.map((h) => wz(h)), wood: wz(pal.wood, k * 0.6), verge: wz(pal.verge), yard: wz(pal.yard), hedge: wz(pal.hedge), sand: wz(pal.sand) }; } /* a designed town at Christmas: the fields round it as frosted as the ones in it (src/town/ground.js) */
  const hx = cols * CELL / 2, hz = rows * CELL / 2, EDGE = plan ? 0 : 8.5, REACH = 78, FAR = 340, RING = EDGE + 3.2, RW = 1.5; // EDGE: how far the town's own ground reaches. REACH: how far out the detail goes. RING: the ring road
  const g = new THREE.Group(); g.name = 'outskirts';

  // ---------- the land: every flat thing (ground, fields, roads, water) in one mesh, coloured by vertex ----------
  const P = [], C = [], col = new THREE.Color();
  const quad = (x0, z0, x1, z1, y, hex, shade = 1) => { col.setHex(hex).multiplyScalar(shade); for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]) { P.push(x, y, z); C.push(col.r, col.g, col.b); } };
  const disc = (cx, cz, rx, rz, y, hex, n = 14, wob = 0) => { col.setHex(hex); const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, k = 1 + (wob ? Math.sin(a * 3 + cx) * wob : 0); pts.push([cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k]); }
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; P.push(cx, y, cz, b[0], y, b[1], a[0], y, a[1]); for (let k = 0; k < 3; k++) C.push(col.r, col.g, col.b); } };
  quad(-FAR, -FAR, FAR, FAR, -0.09, plan && plan.groundBase != null ? new THREE.Color(plan.groundBase).getHex() : pal.ground); /* (a designed town: the painter's commonest field colour) */
  // roads: a ring round the town, and a country road straight out from the end of each avenue
  const mid = (cols - 1) / 2, lines = [mid, ...(cols >= 33 ? [Math.round((cols - 1) / 4) | 1, Math.round((cols - 1) * 3 / 4) | 1] : [])].map((q) => (q - mid) * CELL);
  const rx = hx + RING, rz = hz + RING, roads = []; // [x0, z0, x1, z1]
  const rails = [], wet = [], outRoads = [], flows = [], banks = [], corners = [], BK = 1.5;
  /* plan.keepClear: [{ x, z, hw, hd }] world rectangles a game needs open (Air Raid's airfields): no farm, tree, woods, pond or hill touches one (grown by 1.5); fields and water still run under */
  const clr = (plan && Array.isArray(plan.keepClear) && plan.keepClear.length) ? plan.keepClear : null, hitClear = (x0, z0, x1, z1) => !!clr && clr.some((c) => x1 > c.x - c.hw - 1.5 && x0 < c.x + c.hw + 1.5 && z1 > c.z - c.hd - 1.5 && z0 < c.z + c.hd + 1.5);
  const rect = (vert, u0, u1, t0, t1) => (vert ? [u0, Math.min(t0, t1), u1, Math.max(t0, t1)] : [Math.min(t0, t1), u0, Math.max(t0, t1), u1]); /* (a strip across u0..u1, along t0..t1; vert: running north-south) */ /* designed towns: tracks, water and the roads out of town ([x0, z0, x1, z1], plus { a, alongX, s, hw } for a road) */
  if (plan) { const at = (x, y) => [(x - (cols - 1) / 2) * CELL, (y - (rows - 1) / 2) * CELL];
    for (const e of plan.exits || []) { const i = e.y * cols + e.x, rail = plan.kind[i] === 5, hw = rail ? 1.1 : plan.rank[i] === 3 ? 1.75 : RW, [wx, wz] = at(e.x, e.y);
      const r = e.dir === 'N' ? [wx - hw, -FAR, wx + hw, -hz] : e.dir === 'S' ? [wx - hw, hz, wx + hw, FAR] : e.dir === 'W' ? [-FAR, wz - hw, -hx, wz + hw] : [hx, wz - hw, FAR, wz + hw];
      if (rail) rails.push(Object.assign(r, { alongX: e.dir === 'E' || e.dir === 'W', a: e.dir === 'E' || e.dir === 'W' ? wz : wx })); else { roads.push(r); outRoads.push({ a: e.dir === 'E' || e.dir === 'W' ? wz : wx, alongX: e.dir === 'E' || e.dir === 'W', s: e.dir === 'N' || e.dir === 'W' ? -1 : 1, hw }); } }
    /* water that reaches the edge carries on (src/town/water.js wets the ring cell beside it, so it runs off the side at the width it has there):
       a river crossing the edge (a run of 4 cells or fewer along the side) runs straight on to the horizon at that width, banks and all; the sea
       (a longer run, on average more than 3.5 cells deep) fills on out, its corners too; a river running along the edge gets its far bank just outside */
    const isW = (x, y) => x > 0 && y > 0 && x < cols - 1 && y < rows - 1 && (plan.kind[y * cols + x] === 6 || !!plan.bridge[y * cols + x]);
    const SD = { N: [(k) => [k, 1], 0, 1, cols], S: [(k) => [k, rows - 2], 0, -1, cols], W: [(k) => [1, k], 1, 0, rows], E: [(k) => [cols - 2, k], -1, 0, rows] }, seaAt = { N: [], S: [], W: [], E: [] };
    for (const [sd, [atK, ix, iy, len]] of Object.entries(SD)) { let k = 1; while (k < len - 1) { if (!isW(...atK(k))) { k++; continue; } let k2 = k, dep = 0;
        while (k2 < len - 1 && isW(...atK(k2))) { let [cx, cy] = atK(k2), d = 0; while (isW(cx, cy) && d < 12) { d++; cx += ix; cy += iy; } dep += d; k2++; }
        const a = k === 1 ? 0 : k, b = k2 - 1 === len - 2 ? len - 1 : k2 - 1, L = k2 - k, sea = L > 4 && dep / L > 3.5; /* (a..b: the cells it covers along the side, the ring's corner cell included where it reaches it) */
        const lo = -len * CELL / 2 + a * CELL, hi = -len * CELL / 2 + (b + 1) * CELL, vert = sd === 'N' || sd === 'S', sg = sd === 'N' || sd === 'W' ? -1 : 1, e = vert ? hz : hx;
        if (L <= 4 || sea) { flows.push({ vert, sg, e, lo, hi, bLo: a > 0, bHi: b < len - 1 }); if (sea) seaAt[sd].push([a, b]); } else banks.push({ vert, sg, e, lo, hi });
        k = k2; } }
    const reach = (l, end) => l.some(([a, b]) => (end ? b === (l === seaAt.N || l === seaAt.S ? cols : rows) - 1 : a === 0));
    if (reach(seaAt.N, 0) && reach(seaAt.W, 0)) corners.push([-FAR, -FAR, -hx, -hz]); if (reach(seaAt.N, 1) && reach(seaAt.E, 0)) corners.push([hx, -FAR, FAR, -hz]);
    if (reach(seaAt.S, 0) && reach(seaAt.W, 1)) corners.push([-FAR, hz, -hx, FAR]); if (reach(seaAt.S, 1) && reach(seaAt.E, 1)) corners.push([hx, hz, FAR, FAR]);
    for (const f of flows) wet.push(rect(f.vert, f.lo - (f.bLo ? BK : 0), f.hi + (f.bHi ? BK : 0), f.sg * f.e, f.sg * FAR)); for (const b of banks) wet.push(rect(b.vert, b.lo, b.hi, b.sg * b.e, b.sg * (b.e + BK))); for (const c of corners) wet.push(c); }
  else roads.push([-rx - RW, -rz - RW, rx + RW, -rz + RW], [-rx - RW, rz - RW, rx + RW, rz + RW], [-rx - RW, -rz, -rx + RW, rz], [rx - RW, -rz, rx + RW, rz]);
  if (!plan) for (const a of lines) roads.push([a - RW, -FAR, a + RW, -rz], [a - RW, rz, a + RW, FAR], [-FAR, a - RW, -rx, a + RW], [rx, a - RW, FAR, a + RW]);
  const onRoad = (x, z, pad) => roads.some((r) => x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad) || rails.some((r) => x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad) || wet.some((r) => x > r[0] - pad - 1 && x < r[2] + pad + 1 && z > r[1] - pad - 1 && z < r[3] + pad + 1);
  const WP = [], WC = []; /* the water out of town: its own unlit mesh, coloured like src/town/water.js's water at rest (shallow at the banks, deep in the middle, a foam line on the bank; ice at Christmas) */
  if (plan) { const LK = TL ? TL.water : PAST ? { deep: 0x284f45, shal: 0x4c806c, foam: 0xece8d2, ice: 0xd2dcd4, iceDeep: 0x92a89c } : FUT ? { deep: 0x064a6a, shal: 0x1fb8cc, foam: 0xe8ffff, ice: 0xbff0ff, iceDeep: 0x6ac8e0 } : { deep: 0x123a56, shal: 0x2a6f90, foam: 0xe6f6ff, ice: 0xc8dee8, iceDeep: 0x86a8bc };
    const C3 = (h) => new THREE.Color(h), cD = C3(LK.deep), cS = C3(LK.shal), cF = C3(LK.foam), cI = C3(LK.ice), cID = C3(LK.iceDeep), glow = C3(0x4af4ff), white = C3(0xffffff), sst = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const wcol = (d) => { const dp = sst(0.2, 1.7, d), sf = 1 - sst(0.14, 0.2, d); if (plan.frozen || plan.iceWater) return cI.clone().lerp(cID, dp * 0.55).lerp(white, sf); const c = cS.clone().lerp(cD, dp).lerp(cF, sf * 0.92); if (FUT && !TL) c.add(glow.clone().multiplyScalar(0.12 + sf * 0.4)); return c; };
    const wv = (vert, u, t, c) => { if (vert) WP.push(u, -0.035, t); else WP.push(t, -0.035, u); WC.push(c.r, c.g, c.b); };
    const STA = [0, 0.14, 0.2, 0.3, 0.5, 0.8, 1.1, 1.4, 1.7];
    for (const f of flows) { const Lc = (f.hi - f.lo) / CELL, us = new Set([0, Lc]); for (const v of STA) { if (v < Lc) us.add(v); if (Lc - v > 0) us.add(Lc - v); } const u = [...us].sort((p, q) => p - q), t0 = f.sg * f.e, t1 = f.sg * FAR;
      const dAt = (v) => Math.min(f.bLo ? v : 99, f.bHi ? Lc - v : 99);
      for (let i = 0; i + 1 < u.length; i++) { const ua = f.lo + u[i] * CELL, ub = f.lo + u[i + 1] * CELL, ca = wcol(dAt(u[i])), cb = wcol(dAt(u[i + 1])); wv(f.vert, ua, t0, ca); wv(f.vert, ua, t1, ca); wv(f.vert, ub, t0, cb); wv(f.vert, ub, t0, cb); wv(f.vert, ua, t1, ca); wv(f.vert, ub, t1, cb); }
      for (const [on, side] of [[f.bLo, -1], [f.bHi, 1]]) if (on) { const u0 = side < 0 ? f.lo : f.hi; const r1 = rect(f.vert, Math.min(u0, u0 + side * BK), Math.max(u0, u0 + side * BK), t0, t1), r2 = rect(f.vert, Math.min(u0, u0 + side * 0.5), Math.max(u0, u0 + side * 0.5), t0, t1); quad(r1[0], r1[1], r1[2], r1[3], -0.05, pal.sand); quad(r2[0], r2[1], r2[2], r2[3], -0.045, pal.wetSand); } }
    for (const b of banks) { const r1 = rect(b.vert, b.lo, b.hi, b.sg * b.e, b.sg * (b.e + BK)), r2 = rect(b.vert, b.lo, b.hi, b.sg * b.e, b.sg * (b.e + 0.5)); quad(r1[0], r1[1], r1[2], r1[3], -0.05, pal.sand); quad(r2[0], r2[1], r2[2], r2[3], -0.045, pal.wetSand); }
    for (const c of corners) { const cc = wcol(99); wv(true, c[0], c[1], cc); wv(true, c[0], c[3], cc); wv(true, c[2], c[1], cc); wv(true, c[2], c[1], cc); wv(true, c[0], c[3], cc); wv(true, c[2], c[3], cc); }
    for (const r of rails) { quad(r[0], r[1], r[2], r[3], -0.04, O ? O.rails : PAST ? 0x7a6a50 : FUT ? 0x2a3440 : 0x5a5650); const L0 = r.alongX ? r[0] : r[1], L1 = r.alongX ? r[2] : r[3], a = r.a;
      for (let d = L0; d < L1; d += 0.6) { if (Math.abs(d) > Math.max(hx, hz) + REACH + 30) continue; if (r.alongX) quad(d, a - 0.75, d + 0.22, a + 0.75, -0.035, 0x3a2a1e); else quad(a - 0.75, d, a + 0.75, d + 0.22, -0.035, 0x3a2a1e); }
      for (const o of [-0.4, 0.4]) { if (r.alongX) quad(r[0], a + o - 0.04, r[2], a + o + 0.04, -0.03, O ? O.railLine : FUT ? 0x8af4ff : 0xa8aeb2); else quad(a + o - 0.04, r[1], a + o + 0.04, r[3], -0.03, O ? O.railLine : FUT ? 0x8af4ff : 0xa8aeb2); } } }
  for (const r of roads) { quad(r[0] - 0.5, r[1] - 0.5, r[2] + 0.5, r[3] + 0.5, -0.05, pal.verge); quad(r[0], r[1], r[2], r[3], -0.04, pal.road); }
  if (pal.dash && plan) for (const o of outRoads) for (let d = 3; d < REACH + 30; d += 4.5) { const t = (o.alongX ? hx : hz) + d; if (o.alongX) quad(o.s * t - 0.7, o.a - 0.09, o.s * t + 0.7, o.a + 0.09, -0.03, pal.dash, 0.8); else quad(o.a - 0.09, o.s * t - 0.7, o.a + 0.09, o.s * t + 0.7, -0.03, pal.dash, 0.8); }
  if (pal.dash && !plan) for (const a of lines) for (let d = 3; d < REACH + 30; d += 4.5) for (const s of [-1, 1]) { quad(a - 0.09, s * (rz + d) - 0.7, a + 0.09, s * (rz + d) + 0.7, -0.03, pal.dash, 0.8); quad(s * (rx + d) - 0.7, a - 0.09, s * (rx + d) + 0.7, a + 0.09, -0.03, pal.dash, 0.8); }
  const EL = O && O.edgeLine ? O.edgeLine : 0x3af0ff, ELK = O ? 0.45 : 0.7; /* (a dim amber line on Mars) */
  if (O ? O.edgeLine : FUT) for (const r of roads) { const lon = r[3] - r[1] > r[2] - r[0]; if (lon) for (const x of [r[0], r[2]]) quad(x - 0.06, r[1], x + 0.06, r[3], -0.03, EL, ELK); else for (const z of [r[1], r[3]]) quad(r[0], z - 0.06, r[2], z + 0.06, -0.03, EL, ELK); }
  // fields: a patchwork of plots out to REACH, some striped with crop rows, some left as woods or meadow
  const S = plan ? 2 * hx / Math.max(1, Math.round(2 * hx / 13)) : 13, Sz = plan ? 2 * hz / Math.max(1, Math.round(2 * hz / 13)) : 13, IN = plan ? 0.35 : 0.6, spots = { wood: [], lone: [], farm: [], pond: [] }, n0 = Math.ceil((Math.max(hx, hz) + REACH) / S) + (plan ? 1 : 0);
  for (let gz = -n0; gz <= n0; gz++) for (let gx = -n0; gx <= n0; gx++) { const cx = plan ? (gx + 0.5) * S - hx : gx * S + ((gz & 1) ? S * 0.5 : 0), cz = plan ? (gz + 0.5) * Sz - hz : gz * S; // every other row is half a plot along, so it does not read as a grid (a designed town: plots on a grid that meets its edge)
    if (plan ? Math.abs(cx) < hx && Math.abs(cz) < hz : Math.abs(cx) < hx + EDGE + S * 0.5 && Math.abs(cz) < hz + EDGE + S * 0.5) continue; const out = Math.max(Math.abs(cx) - hx, Math.abs(cz) - hz); if (out > REACH) continue;
    const x0 = cx - S / 2 + IN, x1 = cx + S / 2 - IN, z0 = cz - Sz / 2 + IN, z1 = cz + Sz / 2 - IN, k0 = rng(), k = plan && out < S ? k0 * 0.56 : k0, near = onRoad(cx, cz, S * 0.5); /* (the plots next to a designed town are all fields, like its own edge) */
    if (k < 0.56) { const hex = pick(pal.fields), sh = plan ? R(0.88, 1.08) : R(0.82, 1.12); if (plan) quad(cx - S / 2, cz - Sz / 2, cx + S / 2, cz + Sz / 2, -0.075, pal.hedge); quad(x0, z0, x1, z1, -0.07, hex, sh);
      if (rng() < 0.45) { const rowsN = 6, alongX = rng() < 0.5; for (let i = 0; i < rowsN; i++) { if (i & 1) continue; const a = i / rowsN, b = (i + 1) / rowsN; if (alongX) quad(x0, z0 + (z1 - z0) * a, x1, z0 + (z1 - z0) * b, -0.06, hex, sh * 0.8); else quad(x0 + (x1 - x0) * a, z0, x0 + (x1 - x0) * b, z1, -0.06, hex, sh * 0.8); } }
      if (FUT && !O) { const ne = (v, h) => plan && Math.abs(Math.abs(v) - h) < 0.6; /* (no glowing line on a plot's side against a designed town: it drew a frame round it) */ for (const [a, b, c2, d, t] of [[x0, z0, x1, z0 + 0.1, ne(z0, hz) && Math.abs(cx) < hx], [x0, z1 - 0.1, x1, z1, ne(z1, hz) && Math.abs(cx) < hx], [x0, z0, x0 + 0.1, z1, ne(x0, hx) && Math.abs(cz) < hz], [x1 - 0.1, z0, x1, z1, ne(x1, hx) && Math.abs(cz) < hz]]) if (!t) quad(a, b, c2, d, -0.055, 0x3af0ff, 0.35); }
      if (!near && rng() < 0.17) spots.farm.push([cx, cz]); else if (rng() < 0.5) spots.lone.push([x0 + 0.5, z0 + 0.5], [x1 - 0.5, z1 - 0.5]); }
    else if (k < 0.76 && !hitClear(x0 - IN, z0 - IN, x1 + IN, z1 + IN)) { quad(x0 - IN, z0 - IN, x1 + IN, z1 + IN, -0.07, pal.wood); if (!near) spots.wood.push([cx, cz]); else spots.lone.push([cx + R(-3, 3), cz + R(-3, 3)]); }
    else if (k < 0.8 && !near && out > 14) spots.pond.push([cx, cz]);
    else for (let i = 0; i < 2; i++) spots.lone.push([cx + R(-5, 5), cz + R(-5, 5)]); }
  for (const [cx, cz] of spots.pond.slice(0, O ? O.ponds : PAST ? 1 : 5)) { const a = R(3.4, 5.4), b = R(2.6, 4.4); if (hitClear(cx - a - 0.7, cz - b - 0.7, cx + a + 0.7, cz + b + 0.7)) continue; disc(cx, cz, a + 0.7, b + 0.7, -0.07, pal.shore, 14, 0.08); disc(cx, cz, a, b, -0.06, pal.water, 14, 0.08); }
  if (O && O.craters) for (const [cx, cz] of spots.lone.slice(0, O.craters)) { const a = R(1.6, 3.4); if (onRoad(cx, cz, a + 1) || hitClear(cx - a - 1, cz - a - 1, cx + a + 1, cz + a + 1)) continue; disc(cx, cz, a + 0.7, a + 0.7, -0.066, O.hill[1], 14, 0.12); disc(cx, cz, a, a, -0.064, O.hill[0], 14, 0.1); } /* Mars: craters, a pale rim round a dark floor */
  // ---------- trees: one batch. Woods, loners along the field edges, and a row down each country road ----------
  const tint = (geo, hex, hex2) => { const c = new THREE.Color(hex), c2 = hex2 == null ? c : new THREE.Color(hex2), pos = geo.attributes.position, n = pos.count, arr = new Float32Array(n * 3); geo.computeBoundingBox(); const y0 = geo.boundingBox.min.y, yh = Math.max(1e-3, geo.boundingBox.max.y - y0);
    for (let i = 0; i < n; i++) { const t = (pos.getY(i) - y0) / yh; arr[i * 3] = c.r + (c2.r - c.r) * t; arr[i * 3 + 1] = c.g + (c2.g - c.g) * t; arr[i * 3 + 2] = c.b + (c2.b - c.b) * t; } geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return geo; };
  const piece = (geo, hex, x = 0, y = 0, z = 0, hex2) => { const q = geo.index ? geo.toNonIndexed() : geo; q.deleteAttribute('uv'); q.translate(x, y, z); q.computeVertexNormals(); return tint(q, hex, hex2); };
  const treeGeo = O && TREE_SHAPES[O.tree] ? TREE_SHAPES[O.tree](piece) : PAST
    ? mergeGeometries([piece(new THREE.CylinderGeometry(0.2, 0.22, 2, 6), 0xffffff, 0, 1, 0), piece(new THREE.CylinderGeometry(0.13, 0.13, 0.9, 5), 0xffffff, 0.45, 1.5, 0), piece(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 5).rotateZ(Math.PI / 2), 0xffffff, 0.25, 1.1, 0), piece(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 5), 0xffffff, -0.42, 1.15, 0), piece(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 5).rotateZ(Math.PI / 2), 0xffffff, -0.22, 0.85, 0)]) // a cactus
    : mergeGeometries([piece(new THREE.CylinderGeometry(0.11, 0.16, 1.1, 5), 0x8a7a5a, 0, 0.55, 0), piece(new THREE.IcosahedronGeometry(0.85, 0), 0xffffff, 0, 1.75, 0), piece(new THREE.IcosahedronGeometry(0.55, 0), 0xffffff, 0.35, 2.35, 0.2)]); // a round-headed tree
  const trees = [];
  const tree = (x, z, s) => { if (trees.length >= 1100 || onRoad(x, z, 1) || hitClear(x - 1, z - 1, x + 1, z + 1) || (Math.abs(x) < hx + EDGE + 1 && Math.abs(z) < hz + EDGE + 1)) return; trees.push([x, z, s]); };
  for (const [cx, cz] of spots.wood) { const n = O ? O.woodsN + ((rng() * 4) | 0) : PAST ? 4 : 12 + ((rng() * 9) | 0); for (let i = 0; i < n; i++) tree(cx + R(-6, 6), cz + R(-6, 6), R(0.6, 1.1)); }
  for (const [x, z] of spots.lone) if (rng() < (O ? O.loneTreeP : PAST ? 0.35 : 0.7)) tree(x + R(-0.6, 0.6), z + R(-0.6, 0.6), R(0.55, 0.95));
  if ((O ? O.roadTrees : !PAST) && plan) for (const [ax, sg] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { const e = ax ? hx : hz, L = ax ? hz : hx; for (let d = -L + 1; d < L - 1; d += 2.1) if (Math.sin(d * 0.19 + sg * 1.7 + ax * 2.9 + seed) + Math.sin(d * 0.07 + seed * 0.3) > 0.9 && rng() < 0.75) { const o = e + 1.25 + rng() * 0.5; if (ax) tree(sg * o, d, R(0.6, 0.85)); else tree(d, sg * o, R(0.6, 0.85)); } } /* (a hedge line with a few trees: the town's edge, and the fields' first hedge) */
  if ((O ? O.roadTrees : !PAST) && plan) for (const o of outRoads) for (let d = 5; d < REACH; d += 6.5) { const side = ((d / 6.5) & 1) ? 1 : -1, t = (o.alongX ? hx : hz) + d; if (o.alongX) tree(o.s * t, o.a + side * (o.hw + 1.3), R(0.7, 0.9)); else tree(o.a + side * (o.hw + 1.3), o.s * t, R(0.7, 0.9)); }
  if ((O ? O.roadTrees : !PAST) && !plan) for (const a of lines) for (let d = 5; d < REACH; d += 6.5) for (const s of [-1, 1]) { const side = ((d / 6.5) & 1) ? 1 : -1; tree(a + side * (RW + 1.3), s * (rz + d), R(0.7, 0.9)); tree(s * (rx + d), a + side * (RW + 1.3), R(0.7, 0.9)); }
  if (trees.length) { const im = new THREE.InstancedMesh(treeGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), trees.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    trees.forEach(([x, z, s], i) => { e.set(0, rng() * 6.28, 0); q.setFromEuler(e); p.set(x, -0.05, z); sc.set(s, s * R(0.9, 1.25), s); m4.compose(p, q, sc); im.setMatrixAt(i, m4); im.setColorAt(i, col.setHex(pick(pal.leaf)).multiplyScalar(R(0.8, 1.1))); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.frustumCulled = false; g.add(im); }

  // ---------- farms and hills: one mesh; the lit windows: another ----------
  const solid = [], lit = [], box = (w, h, d, hex, x, y, z, ry = 0) => { const q = piece(new THREE.BoxGeometry(w, h, d).rotateY(ry), hex, x, y, z); solid.push(q); return q; };
  const gable = (w, h, d, hex, x, y, z, ry) => { if (O && O.farmRoof === 'dome') { solid.push(piece(new THREE.SphereGeometry(0.5, 10, 4, 0, 6.2832, 0, Math.PI / 2).scale(w, h * 1.6, d), hex, x, y - 0.05, z)); return; }
    if (O && O.farmRoof === 'cone') { solid.push(piece(new THREE.ConeGeometry(0.66, 1, 8).scale(w, h * 1.5, d), hex, x, y + h * 0.75, z)); return; } /* (a dome on Mars, a thatch cone in the Stone Age) */ const s = w / Math.SQRT2, q = new THREE.BoxGeometry(s, s, d + 0.2).rotateZ(Math.PI / 4).scale(1, h / (w / 2), 1).rotateY(ry); solid.push(piece(q, hex, x, y, z)); }; // a square bar on its edge, its lower half inside the walls: a pitched roof
  const pane = (x, y, z, ry, w = 0.34, h = 0.3) => { const q = new THREE.PlaneGeometry(w, h).rotateY(ry); q.deleteAttribute('uv'); q.deleteAttribute('normal'); q.translate(x, y, z); lit.push(q.toNonIndexed()); };
  for (const [cx, cz] of spots.farm.slice(0, 26)) { if (hitClear(cx - 4.6, cz - 4.6, cx + 4.6, cz + 4.6)) continue; const ry = (rng() * 4 | 0) * Math.PI / 2, c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [cx + dx * c + dz * s, cz - dx * s + dz * c];
    quad(cx - 4.6, cz - 4.2, cx + 4.6, cz + 4.2, -0.055, pal.yard); // the farmyard (the land mesh is put together after the farms for this)
    const [bx, bz] = at(-1.8, -0.6); box(2.6, 1.9, 3.6, pal.barn[0], bx, 0.95, bz, ry); gable(2.6, 1.0, 3.6, pal.roof, bx, 1.9, bz, ry);
    const [sx, sz] = at(-3.4, 1.6); solid.push(piece(new THREE.CylinderGeometry(0.62, 0.62, 2.8, 8), pal.barn[2], sx, 1.4, sz), piece(new THREE.SphereGeometry(0.62, 8, 4, 0, 6.2832, 0, Math.PI / 2), pal.barn[2], sx, 2.8, sz));
    const [ox, oz] = at(2, 0.8); box(1.9, 1.5, 2.2, pal.house, ox, 0.75, oz, ry); gable(1.9, 0.8, 2.2, pal.barn[1], ox, 1.5, oz, ry);
    for (const dz of [-0.5, 0.5]) { const [wx, wz] = at(2 + 0.96, 0.8 + dz); pane(wx, 0.85, wz, ry + Math.PI / 2); } { const [wx, wz] = at(2, 0.8 + 1.11); pane(wx, 0.85, wz, ry); }
    if (rng() < 0.6) { const [tx, tz] = at(0.4, -2.6); box(1.2, 0.5, 0.7, pal.barn[1], tx, 0.25, tz, ry); } }
  { const far0 = REACH + 8, n = 34; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + R(-0.07, 0.07), d = R(far0, far0 + 46), ex = hx + d, ez = hz + d, k = 1 / Math.max(Math.abs(Math.cos(a)) / ex, Math.abs(Math.sin(a)) / ez), x = Math.cos(a) * k, z = Math.sin(a) * k, r = R(9, 19), h = R(4, 10); // a ring of them, following the town's square outline
      if (hitClear(x - r, z - r, x + r, z + r)) continue; const HS = O && O.hillShape, geo = HS === 'volcano' ? new THREE.ConeGeometry(r * 0.75, h * 1.7, 9, 2) : HS === 'mesa' ? new THREE.CylinderGeometry(r * 0.6, r * 0.75, h * 0.8, 8, 3) : PAST ? new THREE.CylinderGeometry(r * R(0.45, 0.7), r, h * 0.9, 7, 1) : FUT ? new THREE.ConeGeometry(r * 0.35, h * 2.6, 4, 1) : new THREE.ConeGeometry(r, h, 7, 2);
      if (!PAST && !FUT) geo.scale(1, 1, R(0.7, 1.3)); solid.push(piece(geo.rotateY(rng() * 6.28), pal.hill[0], x, (HS === 'volcano' ? h * 0.85 : HS === 'mesa' ? h * 0.4 : PAST ? h * 0.45 : FUT ? h * 1.3 : h / 2) - 0.1, z, pal.hill[1]));
      if (HS === 'volcano') { const cap = new THREE.ConeGeometry(r * 0.16, h * 0.22, 9).toNonIndexed(); cap.deleteAttribute('uv'); cap.deleteAttribute('normal'); cap.translate(x, h * 1.7 - h * 0.11 - 0.09, z); lit.push(cap); } } } /* (a volcano's top glows with the lamp colour) */
  const land = new THREE.BufferGeometry(); land.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); land.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  { const nrm = new Float32Array(P.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1; land.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); }
  g.add(new THREE.Mesh(land, new THREE.MeshLambertMaterial({ vertexColors: true })));
  if (WP.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(WC, 3)); g.add(new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))); }

  if (solid.length) g.add(new THREE.Mesh(mergeGeometries(solid), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  if (lit.length) g.add(new THREE.Mesh(mergeGeometries(lit), new THREE.MeshBasicMaterial({ color: pal.lamp, side: THREE.DoubleSide })));
  g.traverse((m) => { m.matrixAutoUpdate = false; m.updateMatrix(); }); g.updateMatrixWorld(true);
  scene.add(g); last = g; return g;
}
