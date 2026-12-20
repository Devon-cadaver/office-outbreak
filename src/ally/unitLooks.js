// Sculpted army and chaser vehicles for Tornado Time! (and the games that borrow them): the seeding plane, the army's tank,
// the storm cannon's horn truck, the gunship and the storm chaser, each in the Wild West, the Present and the Future. Built
// the way vehicle2.js builds the bombers and helis (Dec 13 2026, Sean: "the nado vehicles need the upgrades we did for the
// planes and heli ... for all eras"): one flat-shaded body per part from figure2.js's kit, painted by slot, so a mesh or two
// a vehicle. Sizes, attach points and the userData the games read (props, turret, horn, glow, mast, flash, tail, strip) are
// the old box models' own, so nothing that drives them changes. ?vsculpt=0 still shows the old models.
import * as THREE from 'three';
import { kit } from '../figure2.js';
import { vMat, setVPaint, SLOT, propGeo, sculptHeli } from '../vehicle2.js';

const { PI, sin, cos, abs, max, min } = Math;
const S = (k, f = 1) => ({ s: SLOT[k], f });
const gcache = new Map(), once = (k, make) => { if (!gcache.has(k)) gcache.set(k, make()); return gcache.get(k); };
const ink = 0x1a1d20, silver = 0xc4c9cf, skin = 0xf2c4a0, white = 0xf4f2ea;
/* a ready shape for the kit: non-indexed, position only */
const flat = (g) => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a); return g; };
const ringX = () => once('ringX', () => flat(new THREE.TorusGeometry(0.5, 0.09, 4, 18).rotateY(PI / 2))); /* a hoop with its axle along x */
const tube16 = () => once('tube16', () => flat(new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 10)));
const bell16 = () => once('bell16', () => flat(new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 10, true))); /* open at both ends: a horn's bell */
/* a spoked wheel, axle along x, at p, diameter d: an iron tyre, wooden spokes, a hub */
function spoked(K, p, d, wood, tyre = 0x2a2a2a, n = 8) { K.add(ringX(), 0, tyre, [0.12, d, d], p); K.add(ringX(), 0, wood, [0.1, d * 0.86, d * 0.86], p);
  for (let i = 0; i < n; i++) { const a = i * PI / n; K.add('box', 0, wood, [0.04, d * 0.84, 0.045], p, { rx: a }); } K.add('wheel', 0, wood, [0.12, d * 0.2, d * 0.2], p); }
/* a rubber tyre with a silver hub, axle along x */
function tyre(K, p, d, w, hub = silver) { K.add('wheel', 0, 0x1c1e20, [w, d, d], p); K.add('wheel', 0, 0x2c2e30, [w + 0.01, d * 0.78, d * 0.78], p); K.add('wheel', 0, hub, [w + 0.02, d * 0.42, d * 0.42], p); K.add('wheel', 0, ink, [w + 0.03, d * 0.12, d * 0.12], p); }

/* ======================================== THE SEEDING PLANE ======================================== */
/* (the box plane's size: fuselage 2.4 long along z, nose at +z, wings 3.4 across at z 0.1, engines at x 0.9, props at z 0.67) */
const fuse = (ty) => ty < 0.25 ? 0.32 + ty / 0.25 * 0.48 : ty < 0.7 ? 0.8 + 0.2 * sin((ty - 0.25) / 0.45 * PI / 2) : 1 - ((ty - 0.7) / 0.3) ** 2 * 0.55;
function seederPresent(K) {
  /* a chubby white twin with orange wings: the fuselage sweeps up to the tail */
  K.add('tube', 0, S('body'), [0.46, 2.5, 0.46], [0, 0, -0.05], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = fuse(ty); v.x *= r; v.z *= r * (v.z > 0 ? 0.88 : 1); if (ty < 0.3) v.z -= (0.3 - ty) ** 2 * 1.4; } });
  for (const [z, ty] of [[0.86, 0.85], [-0.45, 0.33]]) K.add('tube', 0, S('stripe'), [0.47, 0.09, 0.47], [0, 0, z], { rx: PI / 2, sculpt: (v) => { v.x *= fuse(ty); v.z *= fuse(ty) * (v.z > 0 ? 0.88 : 1); } }); /* orange bands */
  /* the weather probe on the nose: a striped boom with a red light at its tip */
  K.add('limb', 0, silver, [0.035, 0.5, 0.035], [0, -0.01, 1.42], { rx: PI / 2 }); for (const z of [1.3, 1.5]) K.add('limb', 0, S('stripe'), [0.045, 0.06, 0.045], [0, -0.01, z], { rx: PI / 2 });
  K.add('ball', 0, 0xff4a3a, [0.06, 0.06, 0.06], [0, -0.01, 1.68], { glow: true });
  /* the cockpit: a glass bubble with a dark frame and a glint */
  K.add('dome', 0, S('glass'), [0.3, 0.3, 0.52], [0, 0.13, 0.66], { tint: (v) => 0.6 + 1.0 * max(0, v.y) });
  for (const z of [0.52, 0.7]) K.add('box', 0, ink, [0.31, 0.03, 0.03], [0, 0.25 - abs(z - 0.62) * 0.4, z]); K.add('box', 0, 0xffffff, [0.04, 0.015, 0.14], [0.07, 0.27, 0.68], { glow: 0.6, ry: 0.15 });
  /* the wings: orange, a touch of dihedral, white tips; the seeding racks under them */
  K.add('slab', 0, S('wing'), [3.4, 0.07, 0.58], [0, 0.06, 0.1], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.35 * ax) - ax * 0.06; v.y += ax * 0.9; } });
  K.sym('box', 0, white, [0.2, 0.085, 0.4], [1.6, 0.15, 0.07], { rz: -0.05 });
  for (const s of [-1, 1]) { const x = s * 1.5; K.add('tube', 0, silver, [0.13, 0.42, 0.13], [x, -0.04, 0.06], { rx: PI / 2 }); K.add('cone', 0, S('stripe'), [0.13, 0.14, 0.13], [x, -0.04, 0.34], { rx: PI / 2 }); K.add('limb', 0, ink, [0.03, 0.1, 0.03], [x, -0.04, -0.2], { rx: PI / 2 }); /* spray pods at the wingtips */
    for (let i = 0; i < 4; i++) K.add('limb', 0, i % 2 ? S('stripe') : silver, [0.05, 0.24, 0.05], [s * (0.42 + i * 0.07), -0.07, 0.12], { rx: PI / 2 }); /* a rack of seeding flares */ }
  /* engines: white nacelles with an orange cowl ring and a dark intake */
  K.sym('tube', 0, S('body'), [0.25, 0.72, 0.25], [0.9, 0.0, 0.3], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = ty > 0.86 ? 0.95 : 0.55 + 0.45 * sin(min(1, ty / 0.86) * PI / 2); v.x *= r; v.z *= r; } });
  K.sym('disc', 0, S('stripe'), [0.27, 0.06, 0.27], [0.9, 0.0, 0.62], { rx: PI / 2 }); K.sym('disc', 0, ink, [0.19, 0.02, 0.19], [0.9, 0.0, 0.655], { rx: PI / 2 });
  /* the tail: a tailplane, an orange fin with a white stripe, a red beacon */
  K.add('slab', 0, S('wing'), [1.3, 0.05, 0.38], [0, 0.18, -1.08], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.4 * ax) - ax * 0.06; } });
  K.add('fin', 0, S('fin'), [0.06, 0.52, 0.44], [0, 0.42, -1.1], { sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.5 * hy) - hy * 0.24; } });
  K.add('box', 0, white, [0.07, 0.08, 0.3], [0, 0.42, -1.12]); K.add('ball', 0, 0xff3a2a, [0.07, 0.07, 0.07], [0, 0.69, -1.24], { glow: true });
  /* on top: a little weather dome and an aerial; underneath: a sensor pod */
  K.add('dome', 0, white, [0.2, 0.16, 0.2], [0, 0.17, -0.25]); K.add('limb', 0, ink, [0.015, 0.22, 0.015], [0, 0.25, -0.55], { rz: -0.3 });
  K.add('tube', 0, S('dark'), [0.14, 0.4, 0.12], [0, -0.22, 0.1], { rx: PI / 2, sculpt: (v) => { const r = 0.6 + 0.4 * sin((v.y + 0.5) * PI); v.x *= r; v.z *= r; } });
}
/* the Wild West: a canvas-and-wood biplane, one wooden propeller, an open cockpit with a goggled pilot and a keg of rain powder */
function seederPast(K) { const wood = 0x6a4428, dkWood = 0x3a2414, brass = 0xc89a3a;
  K.add('box', 0, S('body'), [0.44, 0.44, 2.1], [0, 0.02, -0.08], { sculpt: (v) => { const t = v.z + 0.5, r = t < 0.55 ? 0.42 + t / 0.55 * 0.58 : 1; v.x *= r; v.y = v.y * r + (1 - r) * 0.2; } });
  for (const z of [-0.8, -0.4, 0.0]) K.add('box', 0, S('dark'), [0.455, 0.455, 0.03], [0, 0.02 + (z < -0.5 ? 0.06 : 0), z], { sculpt: (v) => { const r = z < -0.5 ? 0.72 : z < -0.3 ? 0.9 : 1; v.x *= r; v.y *= r; } }); /* the frame showing through the canvas */
  K.add('disc', 0, silver, [0.5, 0.16, 0.5], [0, 0.02, 0.98], { rx: PI / 2 }); for (let i = 0; i < 7; i++) { const a = i * 2 * PI / 7; K.add('limb', 0, ink, [0.07, 0.12, 0.07], [cos(a) * 0.2, 0.02 + sin(a) * 0.2, 1.06], { rx: PI / 2 }); } /* the radial engine's cylinders */
  K.add('ball', 0, brass, [0.12, 0.12, 0.12], [0, 0.02, 1.1]);
  /* two red wings on wooden struts, with bracing wires */
  for (const [y, w, z] of [[-0.14, 3.0, 0.18], [0.58, 3.3, 0.24]]) { K.add('slab', 0, S('wing'), [w, 0.06, 0.6], [0, y, z], { sculpt: (v) => { v.y += abs(v.x) * 0.02; } }); K.sym('box', 0, white, [0.06, 0.07, 0.6], [w / 2 - 0.25, y, z]); }
  for (const x of [1.15, 0.45]) { K.sym('box', 0, wood, [0.04, 0.72, 0.05], [x, 0.22, 0.32]); K.sym('box', 0, wood, [0.04, 0.72, 0.05], [x, 0.22, 0.04]); }
  K.sym('box', 0, ink, [0.012, 0.98, 0.012], [0.8, 0.22, 0.18], { rz: 0.72 }); K.sym('box', 0, ink, [0.012, 0.98, 0.012], [0.8, 0.22, 0.18], { rz: -0.72 });
  /* the open cockpit: a padded rim, the pilot in a leather cap and goggles, a white scarf blowing back */
  K.add('disc', 0, dkWood, [0.34, 0.04, 0.4], [0, 0.245, 0.1]); K.add('ball', 0, skin, [0.17, 0.17, 0.17], [0, 0.34, 0.12]);
  K.add('dome', 0, 0x5a3a1a, [0.19, 0.14, 0.19], [0, 0.37, 0.11]); K.sym('disc', 0, S('glass'), [0.06, 0.02, 0.06], [0.04, 0.35, 0.205], { rx: PI / 2, glow: 0.3 }); K.add('box', 0, 0x5a3a1a, [0.17, 0.025, 0.02], [0, 0.35, 0.2]);
  K.add('box', 0, white, [0.05, 0.03, 0.34], [0.05, 0.28, -0.12], { ry: 0.25, rx: -0.15 });
  /* behind the pilot: the keg of rain powder with a funnel */
  K.add('tube', 0, wood, [0.2, 0.2, 0.2], [0, 0.3, -0.24], { sculpt: (v) => { const r = 0.85 + 0.15 * sin((v.y + 0.5) * PI); v.x *= r; v.z *= r; } }); for (const y of [0.24, 0.36]) K.add('tube', 0, ink, [0.205, 0.02, 0.205], [0, y, -0.24]);
  K.add('cone', 0, silver, [0.12, 0.12, 0.12], [0, 0.45, -0.24], { rx: PI });
  /* the landing gear: two spoked wheels on struts, and a tail skid */
  K.sym('box', 0, wood, [0.04, 0.4, 0.04], [0.18, -0.3, 0.52], { rz: 0.35 }); spoked(K, [0.28, -0.5, 0.52], 0.32, wood); spoked(K, [-0.28, -0.5, 0.52], 0.32, wood); K.add('limb', 0, ink, [0.03, 0.6, 0.03], [0, -0.5, 0.52], { rz: PI / 2 });
  K.add('box', 0, wood, [0.04, 0.24, 0.04], [0, -0.14, -1.05], { rx: -0.6 });
  /* the tail: red tailplane, a red fin with a cream stripe */
  K.add('slab', 0, S('wing'), [1.2, 0.05, 0.36], [0, 0.12, -1.06]); K.add('fin', 0, S('fin'), [0.05, 0.46, 0.42], [0, 0.34, -1.08], { sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.4 * hy) - hy * 0.12; } }); K.add('box', 0, S('body'), [0.06, 0.07, 0.36], [0, 0.34, -1.1]);
}
/* the Future: a sleek silver jet, no propellers. Neon edges, glowing engine pods, a glowing seeding dish underneath */
function seederFuture(K) { const neon = 0x3af0ff, pink = 0xff4fd8;
  K.add('tube', 0, S('body'), [0.42, 2.6, 0.36], [0, 0, -0.05], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = ty < 0.2 ? 0.55 + ty / 0.2 * 0.45 : ty < 0.6 ? 1 : 1 - ((ty - 0.6) / 0.4) ** 1.4 * 0.95; v.x *= r; v.z *= r * (v.z > 0 ? 0.7 : 1); } });
  K.add('dome', 0, S('glass'), [0.26, 0.22, 0.7], [0, 0.11, 0.55], { tint: (v) => 0.8 + 1.2 * max(0, v.y) }); K.add('box', 0, neon, [0.05, 0.015, 0.3], [0.06, 0.21, 0.6], { glow: true, ry: 0.1 });
  /* swept delta wings, a neon strip along each leading edge */
  K.add('slab', 0, S('wing'), [3.2, 0.06, 1.0], [0, -0.02, -0.1], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.75 * ax) - ax * 0.45; v.y -= ax * 0.05; } });
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const ax = (i + 0.5) / 6; K.add('box', 0, neon, [0.27, 0.03, 0.03], [s * ax * 1.6, 0.015 - ax * 0.05, 0.4 - ax * 0.62], { glow: true, ry: s * 0.37 }); } }
  /* engine pods where the propellers were: a cyan intake, a pink glow out the back */
  K.sym('tube', 0, S('dark'), [0.24, 0.8, 0.24], [0.9, 0.0, 0.15], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = 0.75 + 0.25 * sin(ty * PI); v.x *= r; v.z *= r; } });
  K.sym('disc', 0, neon, [0.22, 0.03, 0.22], [0.9, 0.0, 0.55], { rx: PI / 2, glow: true }); K.sym('disc', 0, pink, [0.2, 0.03, 0.2], [0.9, 0.0, -0.25], { rx: PI / 2, glow: true });
  K.sym('ball', 0, pink, [0.13, 0.13, 0.13], [0.9, 0.0, -0.3], { glow: true });
  /* twin canted tail fins with pink tips, a glowing exhaust */
  K.sym('fin', 0, S('fin'), [0.05, 0.46, 0.4], [0.2, 0.22, -1.05], { rz: -0.35, sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.6 * hy) - hy * 0.3; } }); K.sym('box', 0, pink, [0.06, 0.06, 0.14], [0.3, 0.43, -1.25], { rz: -0.35, glow: true });
  K.add('ball', 0, 0x8af4ff, [0.16, 0.12, 0.12], [0, 0.0, -1.38], { glow: true });
  K.add('disc', 0, neon, [0.3, 0.03, 0.3], [0, -0.16, 0.05], { glow: true }); K.add('disc', 0, S('dark'), [0.36, 0.04, 0.36], [0, -0.14, 0.05]);
}
const SEED = { present: seederPresent, past: seederPast, future: seederFuture };
const SEED_PAINT = { present: { body: 0xf2f2f2, wing: 0xf07a28, glass: 0x5a86a8, stripe: 0xf07a28, dark: 0x2a2e33, fin: 0xf07a28 },
  past: { body: 0xe8dcc0, wing: 0xa83a2a, glass: 0x8ad0e0, stripe: 0xa83a2a, dark: 0x8a7a5a, fin: 0xa83a2a },
  future: { body: 0xc8d0dc, wing: 0xb8c0cc, glass: 0x1a1e2a, stripe: 0x3af0ff, dark: 0x1a1e2a, fin: 0xc8d0dc } };
const seederGeo = (era) => once('seeder:' + era, () => { const K = kit(); SEED[era](K); return K.build(); });
/* a two-bladed wooden propeller for the biplane */
const woodPropGeo = () => once('woodProp', () => { const K = kit(); K.add('cone', 0, 0xc89a3a, [0.12, 0.14, 0.12], [0, 0, 0.05], { rx: PI / 2 });
  for (const s of [-1, 1]) K.add('box', 0, 0x7a4a24, [0.09, 0.5, 0.03], [0, s * 0.27, 0], { rz: 0, ry: s * 0.3, taper: s > 0 ? [1, 0.6] : [0.6, 1] }); return K.build(); });
/* the seeding plane: userData.props spin (rotation.z), userData.v3.setEra(era) rebuilds it for another time */
export function sculptSeeder(era = 'present') { const g = new THREE.Group(), mat = vMat(SEED_PAINT.present), body = new THREE.Mesh(seederGeo('present'), mat); body.name = 'v2body'; g.add(body); g.userData.props = [];
  const v = { kind: 'seeder', era: '', body, mat, pivots: [], setEra(e) { if (!SEED[e] || e === v.era) return g; v.era = e; body.geometry = seederGeo(e); setVPaint(mat, SEED_PAINT[e]); for (const p of v.pivots) g.remove(p); v.pivots = []; g.userData.props = [];
    const spots = e === 'past' ? [[0, 0.02, 1.2]] : e === 'future' ? [] : [[-0.9, 0, 0.68], [0.9, 0, 0.68]];
    for (const [x, y, z] of spots) { const pv = new THREE.Group(); pv.position.set(x, y, z); g.add(pv); const p = new THREE.Mesh(e === 'past' ? woodPropGeo() : propGeo(0xffffff, 0x2a2e33, 0xf07a28), mat); pv.add(p); v.pivots.push(pv); g.userData.props.push(p); }
    return g; } };
  g.userData.v3 = v; v.setEra(era); g.scale.setScalar(0.9); return g; }

/* ======================================== THE TANK ======================================== */
/* (the box tank's size: tracks at x 0.42, hull 0.98 across, turret pivot at (0, 0.62, -0.05), the gun to z 1.4 from it) */
function trackSide(K, s) { const x = s * 0.42, belt = 0x22261c;
  K.add('box', 0, belt, [0.26, 0.2, 1.3], [x, 0.15, 0]); for (const z of [-0.65, 0.65]) K.add('wheel', 0, belt, [0.26, 0.28, 0.28], [x, 0.15, z]);
  for (let i = 0; i < 11; i++) K.add('cube', 0, 0x3a3e34, [0.27, 0.025, 0.05], [x, 0.29, -0.6 + i * 0.12]); /* the cleats on top */
  for (const z of [-0.65, -0.33, 0, 0.33, 0.65]) { K.add('wheel', 0, S('dark'), [0.05, 0.22, 0.22], [s * 0.56, 0.15, z]); K.add('wheel', 0, silver, [0.06, 0.08, 0.08], [s * 0.565, 0.15, z]); } /* road wheels and hubs */
  K.add('box', 0, S('body'), [0.32, 0.05, 1.66], [x, 0.3, 0]); K.add('box', 0, S('body', 0.88), [0.04, 0.12, 1.36], [s * 0.575, 0.23, 0.02]); /* fender, side skirt */ }
function tankPresent(K) {
  for (const s of [-1, 1]) trackSide(K, s);
  K.add('box', 0, S('body'), [0.86, 0.24, 1.3], [0, 0.42, -0.06]); K.add('box', 0, S('wing'), [0.86, 0.06, 0.46], [0, 0.44, 0.66], { rx: 0.55 }); K.add('box', 0, S('body', 0.85), [0.86, 0.14, 0.18], [0, 0.31, 0.75]); /* hull, sloped nose plate */
  K.sym('disc', 0, 0xffe9a0, [0.1, 0.04, 0.1], [0.33, 0.46, 0.84], { rx: PI / 2 + 0.55, glow: true }); K.sym('disc', 0, ink, [0.13, 0.03, 0.13], [0.33, 0.46, 0.83], { rx: PI / 2 + 0.55 }); /* headlights */
  K.sym('limb', 0, ink, [0.03, 0.12, 0.03], [0.22, 0.3, 0.86], { rz: PI / 2 }); /* tow hooks */
  for (let i = 0; i < 4; i++) K.add('box', 0, S('dark'), [0.62, 0.02, 0.05], [0, 0.55, -0.3 - i * 0.1]); /* the engine grille */
  K.sym('limb', 0, S('dark'), [0.07, 0.22, 0.07], [0.3, 0.46, -0.76], { rx: PI / 2 }); K.sym('disc', 0, ink, [0.05, 0.02, 0.05], [0.3, 0.46, -0.875], { rx: PI / 2 }); /* exhausts */
  K.sym('box', 0, S('wing'), [0.12, 0.16, 0.08], [0.3, 0.6, -0.68]); /* jerrycans */
  K.sym('disc', 0, white, [0.02, 0.17, 0.17], [0.435, 0.42, 0.1], { rz: PI / 2 }); K.sym('disc', 0, S('body'), [0.025, 0.07, 0.07], [0.437, 0.42, 0.1], { rz: PI / 2 }); /* white roundels on the sides */
}
function turretPresent(K) {
  K.add('box', 0, S('body'), [0.62, 0.24, 0.7], [0, 0, 0], { taper: [1, 0.86] }); K.add('box', 0, S('stripe'), [0.6, 0.05, 0.68], [0, -0.06, 0], { taper: [1.02, 1.02] }); /* turret, a sand band */
  K.add('box', 0, S('wing'), [0.5, 0.16, 0.24], [0, -0.01, -0.44]); for (const x of [-0.18, 0, 0.18]) K.add('box', 0, S('dark'), [0.02, 0.17, 0.25], [x, -0.01, -0.44]); /* the stowage basket */
  K.add('box', 0, S('wing'), [0.4, 0.2, 0.16], [0, -0.01, 0.38]); /* mantlet */
  K.add('tube', 0, S('dark', 1.15), [0.09, 0.95, 0.09], [0, 0, 0.9], { rx: PI / 2 }); K.add('tube', 0, S('dark', 1.15), [0.13, 0.18, 0.13], [0, 0, 0.82], { rx: PI / 2 }); K.add('box', 0, S('dark'), [0.15, 0.1, 0.14], [0, 0, 1.36]); /* the gun, its fume bulge, the muzzle brake */
  K.add('disc', 0, S('wing'), [0.24, 0.1, 0.24], [-0.13, 0.16, -0.08]); K.add('disc', 0, S('body'), [0.22, 0.03, 0.22], [-0.13, 0.26, -0.24], { rx: -1.1 }); /* cupola, open hatch */
  K.add('ball', 0, skin, [0.12, 0.12, 0.12], [-0.13, 0.27, -0.06]); K.add('dome', 0, S('body', 0.8), [0.14, 0.1, 0.14], [-0.13, 0.3, -0.06]); K.add('box', 0, ink, [0.1, 0.025, 0.02], [-0.13, 0.28, 0.0]); /* the commander, helmet and goggles */
  K.add('limb', 0, ink, [0.03, 0.3, 0.03], [0.15, 0.17, 0.1], { rx: PI / 2 }); K.add('box', 0, ink, [0.06, 0.06, 0.08], [0.15, 0.15, -0.02]); /* machine gun */
  K.add('limb', 0, ink, [0.012, 0.66, 0.012], [0.22, 0.43, -0.3]); K.add('box', 0, 0xff7a2a, [0.006, 0.06, 0.1], [0.22, 0.73, -0.35]); /* aerial and its pennant */
  K.sym('limb', 0, S('dark'), [0.05, 0.12, 0.05], [0.3, 0.08, 0.2], { rx: PI / 2 - 0.5 }); K.sym('limb', 0, S('dark'), [0.05, 0.12, 0.05], [0.3, 0.02, 0.24], { rx: PI / 2 - 0.5 }); /* smoke dischargers */
}
/* the Future's tank: a silver-and-black wedge on four glowing hover pods, neon side strips, twin laser cannons */
function tankFuture(K) { const neon = 0x3af0ff, pink = 0xff4fd8;
  K.add('box', 0, S('wing'), [0.92, 0.2, 1.5], [0, 0.26, -0.02], { taper: [0.92, 1] }); K.add('box', 0, S('body'), [0.98, 0.18, 1.36], [0, 0.42, -0.06], { taper: [1, 0.86] }); K.add('box', 0, S('body'), [0.94, 0.06, 0.5], [0, 0.42, 0.64], { rx: 0.5 });
  K.sym('box', 0, neon, [0.03, 0.04, 1.25], [0.47, 0.4, 0], { glow: true }); K.add('box', 0, pink, [0.5, 0.03, 0.05], [0, 0.5, 0.82], { glow: true, rx: 0.5 });
  for (const s of [-1, 1]) for (const z of [-0.55, 0.55]) { K.add('disc', 0, S('wing'), [0.34, 0.12, 0.34], [s * 0.42, 0.13, z]); K.add('disc', 0, neon, [0.26, 0.03, 0.26], [s * 0.42, 0.06, z], { glow: true }); }
  K.sym('box', 0, pink, [0.1, 0.05, 0.03], [0.32, 0.42, 0.86], { glow: true });
}
function turretFuture(K) { const neon = 0x3af0ff, pink = 0xff4fd8;
  K.add('box', 0, S('body'), [0.62, 0.2, 0.74], [0, 0, -0.04], { taper: [1, 0.7] }); K.add('box', 0, S('wing'), [0.4, 0.14, 0.2], [0, 0, 0.36]);
  for (const x of [-0.12, 0.12]) { K.add('tube', 0, S('wing'), [0.07, 0.85, 0.07], [x, 0.02, 0.62], { rx: PI / 2 }); K.add('tube', 0, pink, [0.09, 0.1, 0.09], [x, 0.02, 1.05], { rx: PI / 2, glow: true }); for (const z of [0.45, 0.7]) K.add('tube', 0, neon, [0.085, 0.03, 0.085], [x, 0.02, z], { rx: PI / 2, glow: true }); }
  K.add('box', 0, neon, [0.4, 0.04, 0.04], [0, 0.11, 0.3], { glow: true }); K.add('dome', 0, S('glass'), [0.22, 0.12, 0.26], [-0.1, 0.1, -0.1], { tint: (v) => 0.7 + max(0, v.y) });
}
const TANK_PAINT = { present: { body: 0x4a5a32, wing: 0x5e6e40, dark: 0x2a3020, stripe: 0xc8b070, glass: 0x5a86a8 }, future: { body: 0xb8c0cc, wing: 0x1a1c26, dark: 0x1a1c26, stripe: 0x3af0ff, glass: 0x3af0ff } };
export const SHIELD_PAINT = { body: 0x2a3a6a, wing: 0x3a4a7a, dark: 0x141a2e, stripe: 0x9fd0ff, glass: 0x9fd0ff };
const tankGeo = (f) => once('tank:' + f, () => { const K = kit(); (f ? tankFuture : tankPresent)(K); return K.build(); }), turretGeo = (f) => once('turret:' + f, () => { const K = kit(); (f ? turretFuture : turretPresent)(K); return K.build(); });
/* the tank: hull and turret, two draws. userData.turret turns to aim. hover: the Future's hover tank (no tracks) */
export function sculptTank(hover = false, paint = null) { const g = new THREE.Group(), mat = vMat(paint || TANK_PAINT[hover ? 'future' : 'present']);
  const hull = new THREE.Mesh(tankGeo(hover), mat); hull.name = 'v2body'; g.add(hull); const turret = new THREE.Group(); turret.position.set(0, 0.62, -0.05); g.add(turret); turret.add(new THREE.Mesh(turretGeo(hover), mat));
  g.userData.turret = turret; g.userData.v3 = { kind: 'tank', mat, hover }; if (hover) g.userData.laser = true; return g; }

/* ---------- the Wild West's cannon: a bronze barrel on a wooden carriage with two big spoked wheels; userData.turret aims it ---------- */
const cannonGeo = () => once('cannon', () => { const K = kit(), wood = 0x5a3a24, dk = 0x3a2414;
  K.add('box', 0, wood, [0.32, 0.14, 1.3], [0, 0.32, -0.32], { rx: 0.22 }); K.sym('box', 0, wood, [0.07, 0.3, 0.5], [0.16, 0.5, 0.08]); K.add('box', 0, dk, [0.1, 0.08, 0.14], [0, 0.18, -0.92]); /* the trail to the ground, the cheeks, a spade at the end */
  K.add('limb', 0, 0x2a2a2a, [0.06, 0.9, 0.06], [0, 0.42, 0.1], { rz: PI / 2 }); spoked(K, [0.42, 0.42, 0.1], 0.84, 0x8a5a30, 0x2a2a2a, 6); spoked(K, [-0.42, 0.42, 0.1], 0.84, 0x8a5a30, 0x2a2a2a, 6);
  for (const [x, z] of [[0.55, -0.55], [0.7, -0.55], [0.62, -0.42]]) K.add('ball', 0, 0x1c1c1c, [0.13, 0.13, 0.13], [x, 0.07, z]); K.add('ball', 0, 0x1c1c1c, [0.13, 0.13, 0.13], [0.62, 0.17, -0.5]); /* a pile of cannonballs */
  K.add('tube', 0, 0x6a4428, [0.24, 0.3, 0.24], [-0.62, 0.15, -0.5], { sculpt: (v) => { const r = 0.85 + 0.15 * sin((v.y + 0.5) * PI); v.x *= r; v.z *= r; } }); for (const y of [0.06, 0.24]) K.add('tube', 0, ink, [0.245, 0.025, 0.245], [-0.62, y, -0.5]); /* a powder keg */
  return K.build(); });
const barrelGeo = () => once('barrel', () => { const K = kit(), bronze = 0xb8863a;
  K.add(tube16(), 0, bronze, [0.32, 1.3, 0.32], [0, 0.05, 0.4], { rx: PI / 2 - 0.12, sculpt: (v) => { const ty = v.y + 0.5, r = ty < 0.15 ? 1 : ty > 0.9 ? 0.88 : 1 - (ty - 0.15) * 0.4; v.x *= r; v.z *= r; } });
  for (const t of [0.1, 0.42, 0.96]) K.add('tube', 0, 0x9a6a2a, [0.36 - t * 0.08, 0.05, 0.36 - t * 0.08], [0, 0.05 + (t - 0.5) * 0.155, 0.4 + (t - 0.5) * 1.29], { rx: PI / 2 - 0.12 });
  K.add('disc', 0, ink, [0.17, 0.02, 0.17], [0, 0.13, 1.05], { rx: PI / 2 - 0.12 }); K.add('ball', 0, bronze, [0.12, 0.12, 0.12], [0, -0.03, -0.3]); K.sym('limb', 0, bronze, [0.06, 0.1, 0.06], [0.18, 0.05, 0.3], { rz: PI / 2 }); /* the bore, the knob at the back, trunnions */
  return K.build(); });
const cannonMat = () => once('cannonMat', () => vMat({}));
export function sculptCannon(g = new THREE.Group()) { const m = cannonMat(); g.add(new THREE.Mesh(cannonGeo(), m)); const turret = new THREE.Group(); turret.position.set(0, 0.62, 0.05); g.add(turret); turret.add(new THREE.Mesh(barrelGeo(), m)); g.userData.turret = turret; return g; }

/* ======================================== THE STORM CANNON'S HORN TRUCK ======================================== */
/* (the box truck's size: bed 0.95 x 2.3, cab at z 0.8, wheels at z 0.85, -0.3, -0.85 and x 0.46, the horn group at
   (0, 0.52, -0.35) with the horn's mouth (radius 0.66) at z 0.84 of it, facing +z, and the glow at z 0.8) */
const hornR = (ty) => 0.13 + 0.53 * ty ** 2.4;
function hornBell(K, col, band, o = {}) { K.add(bell16(), 0, col, [1, 1.05, 1], [0, 0.7, 0.32], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = hornR(ty) * 2; v.x *= r; v.z *= r; } });
  K.add('cone', 0, ink, [1.22, 0.62, 1.22], [0, 0.7, 0.5], { rx: -PI / 2 }); K.add('ball', 0, o.cap || silver, [0.16, 0.16, 0.1], [0, 0.7, 0.24]); /* the dark throat seen down the mouth, a dust cap */
  for (const t of [0.35, 0.72, 0.99]) K.add(tube16(), 0, band, [hornR(t) * 2 + 0.06, 0.05, hornR(t) * 2 + 0.06], [0, 0.7, 0.32 + (t - 0.5) * 1.05], { rx: PI / 2 }); }
function hornPresent(K) { /* the truck */
  K.add('box', 0, S('dark'), [0.7, 0.16, 2.1], [0, 0.26, 0]); K.add('box', 0, S('body'), [0.95, 0.18, 2.3], [0, 0.42, 0]); K.sym('box', 0, S('wing'), [0.05, 0.12, 1.4], [0.46, 0.56, -0.4]); /* chassis, bed, side rails */
  K.add('box', 0, S('wing'), [0.9, 0.5, 0.62], [0, 0.78, 0.8], { taper: [1, 0.9] }); K.add('box', 0, S('glass'), [0.78, 0.22, 0.05], [0, 0.88, 1.11], { rx: -0.25, tint: (v) => 0.8 + v.y * 0.6 }); K.add('box', 0, ink, [0.03, 0.24, 0.06], [0, 0.88, 1.12], { rx: -0.25 }); /* cab, split windscreen */
  K.add('box', 0, S('body'), [0.9, 0.26, 0.34], [0, 0.56, 1.2]); for (let i = 0; i < 5; i++) K.add('box', 0, ink, [0.05, 0.16, 0.02], [-0.24 + i * 0.12, 0.56, 1.375]); K.add('box', 0, S('dark'), [0.98, 0.1, 0.1], [0, 0.4, 1.38]); /* bonnet, grille, bumper */
  K.sym('disc', 0, 0xfff2c0, [0.12, 0.03, 0.12], [0.36, 0.6, 1.375], { rx: PI / 2, glow: true });
  for (let i = 0; i < 4; i++) K.add('box', 0, i % 2 ? 0xffa020 : 0xff5a2a, [0.16, 0.08, 0.1], [-0.27 + i * 0.18, 1.07, 0.72], { glow: true }); K.add('box', 0, ink, [0.8, 0.04, 0.14], [0, 1.03, 0.72]); /* the light bar */
  for (let i = 0; i < 5; i++) K.add('box', 0, i % 2 ? ink : S('stripe'), [0.19, 0.12, 0.04], [-0.38 + i * 0.19, 0.42, -1.16]); /* hazard stripes */
  K.add('box', 0, S('dark'), [0.5, 0.3, 0.32], [0, 0.66, -0.95]); K.add('limb', 0, ink, [0.06, 0.4, 0.06], [0.2, 0.95, -0.95]); K.add('limb', 0, 0xffd24a, [0.03, 0.7, 0.03], [-0.15, 0.52, -0.6], { rz: 0.15, rx: 1.3 }); /* the generator, its exhaust, a cable */
  for (const z of [0.85, -0.3, -0.85]) for (const s of [-1, 1]) tyre(K, [s * 0.46, 0.2, z], 0.42, 0.18); }
function hornPresentTop(K) { /* the horn on its turntable */
  K.add('disc', 0, S('dark'), [0.62, 0.14, 0.62], [0, 0.07, 0]); K.add('box', 0, S('dark'), [0.16, 0.5, 0.16], [0, 0.36, -0.1]); K.sym('box', 0, S('wing'), [0.06, 0.4, 0.3], [0.22, 0.46, 0]);
  K.sym('limb', 0, silver, [0.04, 0.4, 0.04], [0.16, 0.36, 0.14], { rx: 0.5 }); hornBell(K, S('tip'), S('dark')); K.add('box', 0, S('dark'), [0.3, 0.3, 0.3], [0, 0.7, -0.3]); K.add('box', 0, 0x7dff3a, [0.06, 0.06, 0.02], [0.08, 0.78, -0.455], { glow: true }); }
/* the Wild West: a steam wagon. A wooden bed on iron-tyred spoked wheels, a black boiler with brass bands and a tall stack */
function hornPast(K) { const wood = 0x6a4428, iron = 0x2a2a2a, brass = 0xc89a3a;
  K.add('box', 0, wood, [0.95, 0.16, 2.2], [0, 0.44, 0]); for (let i = 0; i < 6; i++) K.add('box', 0, 0x4a2e1a, [0.96, 0.165, 0.02], [0, 0.44, -1 + i * 0.4]); K.sym('box', 0, wood, [0.05, 0.16, 1.2], [0.46, 0.58, -0.5]);
  K.add('tube', 0, iron, [0.56, 0.9, 0.56], [0, 0.82, 0.75], { rx: PI / 2 }); for (const z of [0.45, 0.75, 1.05]) K.add('tube', 0, brass, [0.58, 0.05, 0.58], [0, 0.82, z], { rx: PI / 2 }); K.add('disc', 0, brass, [0.5, 0.04, 0.5], [0, 0.82, 1.21], { rx: PI / 2 });
  K.add('tube', 0, iron, [0.14, 0.7, 0.14], [0, 1.4, 1.0], { taper: [0.8, 1.3] }); K.add('tube', 0, brass, [0.24, 0.1, 0.24], [0, 1.78, 1.0]); /* the stack */
  K.add('box', 0, wood, [0.6, 0.3, 0.4], [0, 0.66, 0.15]); K.add('ball', 0, brass, [0.1, 0.1, 0.1], [0.2, 0.9, 0.15]); K.add('ball', 0, 0xffe9a0, [0.12, 0.12, 0.12], [0, 0.82, 1.27], { glow: true }); /* the driver's seat, a gauge, a lamp */
  for (const z of [0.85, -0.3, -0.85]) for (const s of [-1, 1]) spoked(K, [s * 0.48, 0.24, z], 0.5, wood, iron, 6); }
function hornPastTop(K) { const brass = 0xc89a3a, wood = 0x6a4428;
  K.add('disc', 0, wood, [0.6, 0.12, 0.6], [0, 0.06, 0]); K.add('box', 0, wood, [0.16, 0.5, 0.16], [0, 0.36, -0.1]); K.sym('box', 0, brass, [0.05, 0.36, 0.28], [0.2, 0.46, 0]);
  hornBell(K, brass, 0x9a6a2a, { cap: 0x6a4428 }); K.add('tube', 0, wood, [0.34, 0.3, 0.34], [0, 0.7, -0.3], { rx: PI / 2 }); K.add('box', 0, brass, [0.04, 0.2, 0.04], [0.2, 0.7, -0.3], { rz: 0.6 }); /* a gramophone horn on a wooden box with a crank */ }
/* the Future: a silver-and-black hover truck, the horn white with cyan rings */
function hornFuture(K) { const neon = 0x3af0ff, pink = 0xff4fd8;
  K.add('box', 0, S('wing'), [0.9, 0.18, 2.2], [0, 0.32, 0], { taper: [0.9, 1] }); K.add('box', 0, S('body'), [0.98, 0.16, 2.3], [0, 0.46, 0]); K.sym('box', 0, neon, [0.03, 0.04, 2.0], [0.49, 0.46, 0], { glow: true });
  K.add('box', 0, S('body'), [0.9, 0.46, 0.66], [0, 0.78, 0.8], { taper: [1, 0.8] }); K.add('box', 0, S('glass'), [0.8, 0.26, 0.05], [0, 0.86, 1.12], { rx: -0.5, tint: (v) => 0.8 + v.y }); K.add('box', 0, pink, [0.6, 0.04, 0.04], [0, 0.56, 1.17], { glow: true });
  for (const z of [0.85, -0.3, -0.85]) for (const s of [-1, 1]) { K.add('disc', 0, S('wing'), [0.36, 0.12, 0.36], [s * 0.4, 0.2, z]); K.add('disc', 0, neon, [0.28, 0.03, 0.28], [s * 0.4, 0.13, z], { glow: true }); } }
function hornFutureTop(K) { const neon = 0x3af0ff;
  K.add('disc', 0, S('wing'), [0.62, 0.12, 0.62], [0, 0.06, 0]); K.add('box', 0, S('wing'), [0.16, 0.5, 0.16], [0, 0.36, -0.1]); K.sym('box', 0, S('body'), [0.05, 0.36, 0.3], [0.22, 0.46, 0]);
  hornBell(K, S('body'), neon, { cap: neon }); K.add('box', 0, S('wing'), [0.3, 0.3, 0.3], [0, 0.7, -0.3]); }
/* the Stone Age: a low, shell-backed plant-eater with a log deck on its back, and on the deck a great horn of bone bound with rope
   (an original beast: stubby legs, a ridge of plates, a nose horn) */
function hornStone(K) { const wood = 0x96603a, dkWood = 0x5e3a22, rope = 0xd8ac68, bone = 0xffdcaa;
  K.add('ball', 0, S('body'), [1.0, 0.62, 2.1], [0, 0.36, -0.12]); K.add('ball', 0, S('body', 1.25), [0.82, 0.34, 1.8], [0, 0.22, -0.1]); /* the shell-back and its paler belly */
  for (let i = 0; i < 6; i++) K.sym('cone', 0, S('stripe', 0.85), [0.14, 0.2, 0.1], [0.42, 0.52, -0.95 + i * 0.32], { rz: -0.9 }); /* plates down each flank */
  K.add('ball', 0, S('body'), [0.46, 0.38, 0.5], [0, 0.42, 1.12]); K.add('ball', 0, S('body', 1.25), [0.34, 0.18, 0.32], [0, 0.32, 1.26]); K.add('cone', 0, bone, [0.1, 0.3, 0.1], [0, 0.66, 1.26], { rx: 0.45 });
  K.sym('ball', 0, 0xffffff, [0.09, 0.1, 0.06], [0.15, 0.5, 1.3], { glow: 0.3 }); K.sym('ball', 0, ink, [0.045, 0.06, 0.04], [0.15, 0.5, 1.33]);
  for (const [x, z] of [[-0.36, 0.55], [0.36, 0.55], [-0.36, -0.75], [0.36, -0.75]]) { K.add('limb', 0, S('body', 0.88), [0.22, 0.3, 0.22], [x, 0.15, z]); K.add('ball', 0, bone, [0.07, 0.05, 0.06], [x, 0.02, z + 0.1]); }
  K.add('cone', 0, S('body'), [0.2, 0.55, 0.2], [0, 0.3, -1.3], { rx: -PI / 2 - 0.25 }); /* the tail */
  K.add('cube', 0, wood, [0.9, 0.06, 1.2], [0, 0.49, -0.4]); for (let i = 0; i < 5; i++) K.add('cube', 0, dkWood, [0.92, 0.065, 0.03], [0, 0.49, -0.92 + i * 0.26]);
  K.sym('limb', 0, rope, [0.04, 0.5, 0.04], [0.44, 0.38, -0.4], { rz: 0.15 }); K.add('ball', 0, 0xd83a2a, [0.1, 0.1, 0.1], [0.3, 0.56, 0.2]); /* the deck's lashings, a red gourd */ }
function hornStoneTop(K) { const wood = 0x96603a, dkWood = 0x5e3a22;
  K.add('disc', 0, wood, [0.6, 0.12, 0.6], [0, 0.06, 0]); K.add('limb', 0, dkWood, [0.16, 0.5, 0.16], [0, 0.36, -0.1]); K.sym('box', 0, wood, [0.05, 0.36, 0.28], [0.2, 0.46, 0]);
  hornBell(K, S('tip'), 0xd8ac68, { cap: dkWood }); K.add('ball', 0, 0xd8903a, [0.42, 0.36, 0.4], [0, 0.7, -0.32]); /* a bone horn, and the hide bag that blows it */ }
/* Mars Colony: a six-wheeled siren rover, dust-white with orange stripes, a bubble cab, a beacon; the horn a white siren dish with orange rings */
function hornMars(K) {
  K.add('box', 0, S('dark'), [0.72, 0.14, 2.2], [0, 0.32, 0]); K.add('box', 0, S('body'), [0.95, 0.16, 2.3], [0, 0.44, 0]); K.sym('box', 0, S('stripe'), [0.03, 0.06, 2.1], [0.48, 0.44, 0], { flat: true });
  K.add('box', 0, S('body'), [0.92, 0.46, 0.62], [0, 0.76, 0.82], { taper: [1, 0.86] }); K.add('ball', 0, S('glass'), [0.72, 0.42, 0.36], [0, 0.84, 1.1], { tint: (v) => 0.8 + v.y * 0.6 }); K.add('box', 0, S('stripe'), [0.94, 0.06, 0.64], [0, 0.62, 0.82]);
  K.add('box', 0, 0xffe0a0, [0.6, 0.06, 0.05], [0, 0.56, 1.17], { glow: true }); K.add('ball', 0, 0xffb84a, [0.12, 0.12, 0.12], [0.3, 1.04, 0.72], { glow: true }); K.add('limb', 0, S('dark'), [0.02, 0.6, 0.02], [-0.32, 1.2, 0.62]);
  for (const z of [0.85, -0.3, -0.85]) for (const s of [-1, 1]) tyre(K, [s * 0.5, 0.24, z], 0.48, 0.26, 0xc8c2b8); }
function hornMarsTop(K) {
  K.add('disc', 0, S('dark'), [0.62, 0.12, 0.62], [0, 0.06, 0]); K.add('box', 0, S('dark'), [0.16, 0.5, 0.16], [0, 0.36, -0.1]); K.sym('box', 0, S('body'), [0.05, 0.36, 0.3], [0.22, 0.46, 0]);
  hornBell(K, S('body'), S('stripe'), { cap: 0xffb84a }); K.add('box', 0, S('dark'), [0.3, 0.3, 0.3], [0, 0.7, -0.3]); K.add('box', 0, 0xffb84a, [0.06, 0.06, 0.02], [0.08, 0.78, -0.455], { glow: true }); }
const HORN = { present: [hornPresent, hornPresentTop], past: [hornPast, hornPastTop], future: [hornFuture, hornFutureTop], stone: [hornStone, hornStoneTop], mars: [hornMars, hornMarsTop] };
const HORN_PAINT = { present: { body: 0x4a5a32, wing: 0x5e6e40, dark: 0x2a3020, glass: 0x3a5a6a, stripe: 0xf0b428, tip: 0x9aa2aa }, past: {}, future: { body: 0xe8eef6, wing: 0x1a1c26, glass: 0x3af0ff },
  stone: { body: 0x6ab06a, stripe: 0xf0b84c, tip: 0xffdcaa }, mars: { body: 0xece6dc, dark: 0x3a3236, glass: 0x5a7a9a, stripe: 0xff7a2a } };
const hornGeo = (era, top) => once('horn:' + era + top, () => { const K = kit(); HORN[era][top](K); return K.build(); });
/* the horn truck: userData.horn turns to aim, userData.glow lights in its mouth as it charges */
export function sculptHornTruck(era = 'present', look = 'present') { if (!HORN[era]) era = HORN[look] ? look : 'present'; /* (an era without a horn truck of its own: its look family's) */ const g = new THREE.Group(), mat = vMat(HORN_PAINT[era]);
  const body = new THREE.Mesh(hornGeo(era, 0), mat); body.name = 'v2body'; g.add(body); const horn = new THREE.Group(); horn.position.set(0, 0.52, -0.35); g.add(horn); horn.add(new THREE.Mesh(hornGeo(era, 1), mat));
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 18), new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); glow.position.set(0, 0.7, 0.86); horn.add(glow);
  g.userData.horn = horn; g.userData.glow = glow; g.userData.v3 = { kind: 'horn', era, mat }; g.scale.setScalar(1.3); return g; }

/* ======================================== THE GUNSHIP ======================================== */
/* the sculpted Rocket Heli (vehicle2.js) in the gunship's colours, era by era: grey with yellow bands and icy rocket tips;
   brass and varnished wood in the Wild West; silver, black and neon in the Future */
const GUN_PAINT = { present: { body: 0x6a7c8c, belly: 0x3a4650, stripe: 0xf0c020, fin: 0xc23b3b, tip: 0x9fe8ff, dark: 0x15191c, glass: 0x6ab0c8 },
  past: { body: 0x8a5a30, belly: 0x4a2e1a, stripe: 0xd8b04a, fin: 0xa83a2a, tip: 0xd8b04a, dark: 0x2a1a10, glass: 0x9ad0c0 },
  future: { body: 0xc8d0dc, belly: 0x1a1e2a, stripe: 0x3af0ff, fin: 0xff4fd8, tip: 0x3af0ff, dark: 0x1a1e2a, glass: 0x1a1e2a } };
export function sculptGunship(era = 'present') { return sculptHeli('default', GUN_PAINT[era] || GUN_PAINT.present); }

/* ======================================== THE STORM CHASER ======================================== */
/* (the box truck's size: hull 0.95 x 1.9 at y 0.42, cabin at z -0.15, wheels at z 0.6, -0.4, -0.72 and x 0.46, the mast group
   at (0, 1.12, -0.25), the camera flash at (0, 1, 0.4); scale 1.15). Its wheels stay their own meshes (CylinderGeometry
   turned on z), so the Future's hoverize() can hide them */
function chaserBody(K) {
  K.add('box', 0, S('body'), [0.95, 0.42, 1.9], [0, 0.42, 0]); K.add('box', 0, S('body', 0.9), [0.84, 0.34, 1.05], [0, 0.78, -0.15], { taper: [1, 0.9] }); /* hull, cabin */
  K.add('box', 0, S('glass'), [0.78, 0.05, 0.42], [0, 0.82, 0.52], { rx: -0.55, tint: (v) => 0.8 + v.y * 0.6 }); for (let i = 0; i < 4; i++) K.add('box', 0, S('dark'), [0.03, 0.06, 0.44], [-0.27 + i * 0.18, 0.84, 0.52], { rx: -0.55 }); /* sloped windscreen behind storm bars */
  K.sym('box', 0, S('glass'), [0.02, 0.18, 0.34], [0.425, 0.8, -0.08]); for (let i = 0; i < 6; i++) K.sym('ball', 0, S('dark'), [0.04, 0.04, 0.04], [0.48, 0.55, -0.75 + i * 0.3]); /* side windows, rivets */
  K.sym('box', 0, S('dark'), [0.07, 0.36, 1.76], [0.5, 0.32, 0.02]); K.sym('box', 0, S('stripe'), [0.075, 0.06, 1.76], [0.5, 0.48, 0.02]); /* armour skirts with a stripe */
  K.add('box', 0, S('dark'), [1.02, 0.36, 0.14], [0, 0.36, 1.0], { rx: 0.35 }); for (let i = 0; i < 5; i++) K.add('box', 0, i % 2 ? ink : S('stripe'), [0.2, 0.08, 0.02], [-0.4 + i * 0.2, 0.36, 1.07], { rx: 0.35 }); /* the plow and its chevrons */
  for (let i = 0; i < 5; i++) K.add('box', 0, 0xfff2c0, [0.09, 0.08, 0.04], [-0.24 + i * 0.12, 0.62, 0.96], { glow: true }); K.sym('box', 0, 0xffa020, [0.08, 0.06, 0.04], [0.4, 0.62, 0.96], { glow: true }); /* lamps */
  for (let i = 0; i < 4; i++) K.add('box', 0, i % 2 ? 0x3a8aff : 0xff4a3a, [0.14, 0.07, 0.1], [-0.24 + i * 0.16, 0.98, 0.32], { glow: true }); K.add('box', 0, ink, [0.68, 0.04, 0.14], [0, 0.95, 0.32]); /* the light bar */
  K.add('box', 0, S('body'), [0.44, 0.18, 0.42], [0, 1.03, -0.2]); K.add('dome', 0, S('glass'), [0.38, 0.18, 0.36], [0, 1.1, -0.2], { tint: (v) => 0.7 + max(0, v.y) }); /* the roof turret */
  K.add('tube', 0, 0x1c1e20, [0.34, 0.12, 0.34], [0, 0.55, -1.0], { rx: PI / 2 }); K.add('tube', 0, silver, [0.16, 0.13, 0.16], [0, 0.55, -1.0], { rx: PI / 2 }); /* the spare wheel */
  K.sym('limb', 0, S('dark'), [0.03, 0.5, 0.03], [0.4, 1.1, -0.6], { rx: -0.2 }); K.sym('ball', 0, 0xff4a3a, [0.05, 0.05, 0.05], [0.4, 1.35, -0.65], { glow: true }); /* whip aerials */ }
const chaserGeo = () => once('chaser', () => { const K = kit(); chaserBody(K); return K.build(); });
const mastGeo = () => once('mast', () => { const K = kit(); K.add('limb', 0, S('dark'), [0.04, 0.55, 0.04], [0, 0.28, 0]); K.add('limb', 0, S('dark'), [0.03, 0.6, 0.03], [0, 0.52, 0], { rz: PI / 2 });
  for (const a of [0, 2.1, 4.2]) { K.add('limb', 0, silver, [0.015, 0.1, 0.015], [-0.28 + cos(a) * 0.04, 0.6, sin(a) * 0.04], { rz: PI / 2, ry: -a }); K.add('dome', 0, silver, [0.07, 0.07, 0.07], [-0.28 + cos(a) * 0.09, 0.6, sin(a) * 0.09], { rz: PI / 2, ry: -a }); }
  K.add('box', 0, S('stripe'), [0.02, 0.12, 0.16], [0.28, 0.55, -0.06]); K.add('limb', 0, S('dark'), [0.02, 0.2, 0.02], [0.28, 0.55, 0.06], { rx: PI / 2 }); return K.build(); }); /* anemometer cups on one side, a wind vane on the other */
const CHASE_PAINT = { present: { body: 0x8a9096, dark: 0x4a5056, glass: 0x3a5a6a, stripe: 0xf07a28 }, future: { body: 0xd8dee8, dark: 0x1a1c26, glass: 0x3af0ff, stripe: 0xff4fd8 } };
const wheelGeo = () => once('chaseWheel', () => new THREE.CylinderGeometry(0.17, 0.17, 0.14, 14)), hubGeo = () => once('chaseHub', () => new THREE.CylinderGeometry(0.08, 0.08, 0.15, 8));
let tyreM = null, hubM = null;
export function sculptChaser() { const g = new THREE.Group(), mat = vMat(CHASE_PAINT.present); g.add(new THREE.Mesh(chaserGeo(), mat)); if (!tyreM) { tyreM = new THREE.MeshLambertMaterial({ color: 0x1a1a1c }); hubM = new THREE.MeshLambertMaterial({ color: silver }); }
  for (const z of [0.6, -0.4, -0.72]) for (const x of [-0.46, 0.46]) { const w = new THREE.Mesh(wheelGeo(), tyreM); w.rotation.z = PI / 2; w.position.set(x, 0.17, z); g.add(w); const h = new THREE.Mesh(hubGeo(), hubM); h.rotation.z = PI / 2; h.position.set(x, 0.17, z); g.add(h); }
  const mast = new THREE.Group(); mast.position.set(0, 1.12, -0.25); g.add(mast); mast.add(new THREE.Mesh(mastGeo(), mat)); g.userData.mast = mast;
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); flash.position.set(0, 1.0, 0.4); g.add(flash); g.userData.flash = flash;
  g.userData.v3 = { kind: 'chaser', mat, setEra(e) { if (CHASE_PAINT[e]) setVPaint(mat, CHASE_PAINT[e]); return g; } }; g.scale.setScalar(1.15); return g; }
