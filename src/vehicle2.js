/* Sculpted vehicles (Dec 2026 overhaul, VEHICLE-OVERHAUL.md). Built with the same shape kit as the sculpted people
   (figure2.js kit: faceted shapes, shading baked into the vertex colours, aGlow parts that ignore the light), so each
   vehicle body is ONE mesh and ONE draw, plus its moving parts. Paint comes in five slots (body, wing, glass, accent,
   dark) held as uniforms, so a skin's colours are a uniform change, not a rebuild; a skin with its own design
   (the Chomp Bomber's shark, the Hallowbomber's bat) gets its own geometry, built once and shared.
   ?vsculpt=0 brings back the old box models. */
import * as THREE from 'three';
import { kit } from './figure2.js';

const { PI, abs, min, max, sin, cos, sqrt, atan2, pow } = Math;
export const VSCULPT = (() => { try { return !/[?&]vsculpt=0/.test(location.search); } catch { return true; } })();
/* paint slots (the bomber's and the heli's skin paint names share them): 1 body, 2 wing / belly, 3 glass, 4 sand / stripe, 5 dark, 6 fin, 7 tip */
export const SLOT = { body: 1, wing: 2, belly: 2, glass: 3, sand: 4, stripe: 4, dark: 5, fin: 6, tip: 7 };
const S = (k, f = 1) => ({ s: SLOT[k], f });

/* ---------- the material: flat shaded, vertex colours times the slot paint, glowing parts ---------- */
const VS = (sh) => sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; attribute float aSlot; varying float vGlow; uniform vec3 uCol[7];').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;')
  .replace('#include <color_vertex>', '#include <color_vertex>\nif (aSlot > 0.5) vColor.rgb *= uCol[int(aSlot + 0.5) - 1];');
const FS = (sh) => sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uGlowK;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vColor.rgb * 1.25 * uGlowK, vGlow);\n#include <opaque_fragment>');
export function vMat(paint) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), U = { value: [0, 1, 2, 3, 4, 5, 6].map(() => new THREE.Color(0x888888)) }; for (const [k, c] of Object.entries(paint)) if (SLOT[k] && c != null) U.value[SLOT[k] - 1].setHex(c);
  const GK = { value: 1 }; m.userData.glowK = GK; m.onBeforeCompile = (sh) => { sh.uniforms.uCol = U; sh.uniforms.uGlowK = GK; sh.vertexShader = VS(sh); sh.fragmentShader = FS(sh); }; m.customProgramCacheKey = () => 'veh2'; m.userData.uCol = U; return m; }
export function setVPaint(mat, paint) { const U = mat && mat.userData.uCol; if (!U) return; for (const [k, c] of Object.entries(paint)) if (SLOT[k] && c != null) U.value[SLOT[k] - 1].setHex(c); }

/* ---------- helpers ---------- */
const gcache = new Map(), once = (k, make) => { if (!gcache.has(k)) gcache.set(k, make()); return gcache.get(k); };
/* a flat outline (THREE.Shape, x across, y backwards) made into a slab lying flat, ready for kit.add (non-indexed, position only) */
function flatShape(shape, depth, bevel = 0.02, mirror = false) { let g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 4 });
  g.rotateX(-PI / 2); g.translate(0, -depth / 2, 0); g = g.toNonIndexed(); for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a);
  if (mirror) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, -P.getX(i)); for (let i = 0; i < P.count; i += 3) { const x = P.getX(i + 1), y = P.getY(i + 1), z = P.getZ(i + 1); P.setXYZ(i + 1, P.getX(i + 2), P.getY(i + 2), P.getZ(i + 2)); P.setXYZ(i + 2, x, y, z); } }
  return g; }
/* a part pointing from a to b (both [x, y, z]): a limb, a strut, a finger bone */
function strut(K, kind, col, w, a, b, o = {}) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = sqrt(dx * dx + dy * dy + dz * dz), h = sqrt(dx * dx + dz * dz);
  K.add(kind, 0, col, [w, L, w], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], { ...o, rx: 0, rz: Math.acos(dy / L), ry: h < 1e-6 ? 0 : atan2(dz, -dx) }); } /* (the kit turns z then y: y axis -> (-sin rz cos ry, cos rz, sin rz sin ry)) */
/* the fuselage profile (ty 0 = tail, 1 = nose): fat middle, a thin tail boom that sweeps up, a rounded nose */
const fuseR = (ty) => ty < 0.18 ? 0.34 + ty / 0.18 * 0.36 : ty < 0.62 ? 0.7 + 0.3 * sin((ty - 0.18) / 0.44 * PI / 2) : 1 - ((ty - 0.62) / 0.38) ** 2 * 0.62;
const sym = (K, kind, col, s, p, o = {}) => { K.add(kind, 0, col, s, p, o); K.add(kind, 0, col, s, [-p[0], p[1], p[2]], { ...o, ry: -(o.ry || 0), rz: -(o.rz || 0) }); };

/* ---------- the Napalm Bomber, its default design: a chubby twin-engined army bomber, olive over a pale belly ---------- */
/* (same size as the box bomber it replaces: fuselage 2.4 long along z, nose at +z, wings 3.4 across at z 0.1, engines at
   x 0.9, canisters under the wings at the old spots) */
function bomberBody(K, o = {}) { const silver = 0xc4c9cf, white = 0xf2f0e6, ink = 0x1a1d20;
  /* fuselage: an eight-sided tube whose radius follows fuseR; the tail sweeps up, the belly is flatter */
  K.add('tube', 0, S('body'), [0.5, 2.5, 0.5], [0, 0.02, -0.06], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = o.fuse ? o.fuse(ty) : fuseR(ty); v.x *= r; v.z *= r * (v.z > 0 ? 0.86 : 1); if (ty < 0.35) v.z -= (0.35 - ty) ** 2 * 1.6; } });
  K.add('tube', 0, S('body', 0.82), [0.36, 1.5, 0.2], [0, -0.13, 0.05], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5; v.x *= 0.6 + 0.4 * sin(ty * PI); v.z *= 0.6 + 0.4 * sin(ty * PI); } }); /* a paler keel under the belly */
  for (const z of [0.42, -0.38]) K.add('tube', 0, S('dark', 0.9), [0.51, 0.02, 0.5], [0, 0.03 + (z < 0 ? 0.01 : 0), z], { rx: PI / 2, sculpt: (v) => { const r = fuseR(z < 0 ? 0.37 : 0.66); v.x *= r; v.z *= r * (v.z > 0 ? 0.86 : 1); } }); /* panel seams */
  K.add('tube', 0, S('sand'), [0.5, 0.1, 0.48], [0, 0.03, 0.86], { rx: PI / 2, sculpt: (v) => { v.x *= fuseR(0.86); v.z *= fuseR(0.86) * (v.z > 0 ? 0.86 : 1); } }); /* the sand nose band */
  K.add('ball', 0, S('glass', 0.85), [0.24, 0.22, 0.24], [0, 0.04, 1.13], { tint: (v) => 0.75 + 0.6 * max(0, v.y) }); /* the glazed bomb-aimer's nose */
  for (const a of [-0.5, 0, 0.5]) K.add('box', 0, ink, [0.015, 0.2, 0.02], [sin(a) * 0.11, 0.05, 1.13 + cos(a) * 0.1], { ry: a });
  /* the cockpit: a raised canopy, dark frame, a bright glint */
  K.add('box', 0, S('body'), [0.3, 0.1, 0.62], [0, 0.2, 0.52]);
  K.add('dome', 0, S('glass'), [0.3, 0.3, 0.56], [0, 0.22, 0.54], { tint: (v) => 0.6 + 1.0 * max(0, v.y) });
  for (const z of [0.36, 0.56, 0.74]) K.add('box', 0, ink, [0.31, 0.035, 0.03], [0, 0.31 - abs(z - 0.55) * 0.3, z]);
  K.add('box', 0, ink, [0.03, 0.03, 0.5], [0, 0.375, 0.54]);
  K.add('box', 0, 0xffffff, [0.04, 0.015, 0.16], [0.07, 0.355, 0.62], { glow: 0.65, ry: 0.15 });
  /* the wings: tapered, swept a touch, tips raised; a darker strip of flaps at the back; yellow tips; white stars */
  if (o.wing !== false) {
  K.add('slab', 0, S('wing'), [3.5, 0.08, 0.64], [0, 0.03, 0.12], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.45 * ax) - ax * 0.12; v.y += ax * 1.2; if (v.y > 0) v.z -= 0.04; } });
  sym(K, 'box', S('dark', 1.3), [1.0, 0.025, 0.09], [0.82, 0.12, -0.13], { rz: -0.055 });
  sym(K, 'box', 0xf2c430, [0.14, 0.1, 0.33], [1.72, 0.13, 0.05], { rz: -0.055 });
  sym(K, 'disc', white, [0.24, 0.015, 0.24], [1.18, 0.155, 0.13], { rz: -0.055 }); sym(K, 'disc', 0x2a4a8a, [0.12, 0.02, 0.12], [1.18, 0.16, 0.13], { rz: -0.055 });
  sym(K, 'box', S('sand'), [0.1, 0.02, 0.46], [1.47, 0.16, 0.1], { rz: -0.055 }); /* identification stripes */ }
  /* engines: fat nacelles with a silver ring and a dark intake, cooling fins on top, an exhaust stub */
  sym(K, 'tube', S('body'), [0.28, 0.78, 0.28], [0.9, 0.0, 0.3], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = ty > 0.86 ? 0.95 : 0.55 + 0.45 * sin(min(1, ty / 0.86) * PI / 2); v.x *= r; v.z *= r; } });
  sym(K, 'disc', silver, [0.3, 0.06, 0.3], [0.9, 0.0, 0.69], { rx: PI / 2 }); sym(K, 'disc', ink, [0.21, 0.02, 0.21], [0.9, 0.0, 0.725], { rx: PI / 2 });
  for (const dz of [0.1, 0.2, 0.3]) sym(K, 'box', S('dark'), [0.05, 0.04, 0.05], [0.9, 0.13, dz + 0.1]);
  sym(K, 'limb', ink, [0.05, 0.16, 0.05], [1.02, -0.06, 0.02], { rx: PI / 2 });
  /* the tail: tapered stabilisers and a swept fin with a sand tip */
  if (o.tail !== false) {
  K.add('slab', 0, S('wing'), [1.4, 0.05, 0.42], [0, 0.2, -1.12], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.4 * ax) - ax * 0.08; } });
  K.add('fin', 0, S('body'), [0.06, 0.58, 0.5], [0, 0.46, -1.12], { sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.5 * hy) - hy * 0.28; } });
  K.add('box', 0, S('sand'), [0.07, 0.12, 0.24], [0, 0.69, -1.25]); }
  K.add('box', 0, S('dark'), [0.3, 0.18, 1.1], [0, -0.24, 0.05]); /* the belly pannier the canisters feed from */
}

/* CHOMP BOMBER: a shark that grew wings. The body IS the shark: a pointed snout with a gaping jaw full of teeth, angry
   eyes, gill slits, a tall dorsal fin where the canopy was (the canopy sits in front of it, small), pectoral-fin wings
   swept back, a crescent tail fin, a pale belly. */
function sharkBody(K) { const white = 0xf4f4f0, ink = 0x14181c, gum = 0x8a2a3a, belly = 0xe4ece8;
  const sharkR = (ty) => ty < 0.25 ? 0.25 + ty / 0.25 * 0.5 : ty < 0.7 ? 0.75 + 0.25 * sin((ty - 0.25) / 0.45 * PI / 2) : 1 - ((ty - 0.7) / 0.3) ** 1.6 * 0.7;
  K.add('tube', 0, S('body'), [0.56, 2.7, 0.52], [0, 0.03, -0.02], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = sharkR(ty); v.x *= r; v.z *= r * (v.z > 0 ? 0.9 : 1); if (ty > 0.85) v.z += (ty - 0.85) * 0.5; } });
  K.add('tube', 0, belly, [0.42, 2.0, 0.26], [0, -0.12, 0.12], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5; v.x *= 0.45 + 0.55 * sin(ty * PI); v.z *= 0.45 + 0.55 * sin(ty * PI); } }); /* white belly */
  /* the open mouth: a dark wedge under the snout, upper and lower rows of teeth, gums */
  K.add('box', 0, gum, [0.34, 0.12, 0.34], [0, -0.06, 1.02], { taper: [1, 0.8] });
  for (let i = 0; i < 7; i++) { const a = (i - 3) / 3, x = a * 0.16, z = 1.2 - a * a * 0.17; K.add('spike', 0, white, [0.055, 0.11, 0.05], [x, 0.0, z], { rx: PI, ry: atan2(x, 0.4) }); K.add('spike', 0, white, [0.05, 0.1, 0.05], [x * 0.9, -0.13, z - 0.04]); }
  /* eyes: white with a black pupil and a heavy angry brow */
  sym(K, 'ball', white, [0.1, 0.1, 0.08], [0.2, 0.12, 0.86], { glow: 0.3 }); sym(K, 'ball', ink, [0.06, 0.07, 0.05], [0.235, 0.115, 0.88]);
  sym(K, 'box', S('dark'), [0.16, 0.04, 0.1], [0.18, 0.2, 0.86], { rz: -0.45, ry: 0.3 });
  for (let i = 0; i < 4; i++) sym(K, 'box', S('dark', 0.7), [0.02, 0.18 - i * 0.015, 0.03], [0.26, 0.04, 0.58 - i * 0.08], { rz: -0.2 }); /* gills */
  /* the dorsal fin, tall and hooked back, with the little canopy in front of it */
  K.add('fin', 0, S('body'), [0.07, 0.72, 0.6], [0, 0.55, -0.05], { sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.82 * hy) - hy * hy * 0.42; } });
  K.add('dome', 0, S('glass'), [0.24, 0.2, 0.36], [0, 0.2, 0.5], { tint: (v) => 0.6 + max(0, v.y) });
  K.add('box', 0, 0xffffff, [0.03, 0.012, 0.1], [0.05, 0.29, 0.52], { glow: 0.6 });
  /* pectoral-fin wings, swept back like a shark's, darker on the trailing edge, pale tips */
  const pec = new THREE.Shape(); pec.moveTo(0.18, -0.32); pec.quadraticCurveTo(1.0, -0.3, 1.78, 0.38); pec.quadraticCurveTo(1.3, 0.28, 0.9, 0.3); pec.quadraticCurveTo(0.5, 0.3, 0.18, 0.28); pec.closePath();
  K.add(once('pecR', () => flatShape(pec, 0.07, 0.015)), 0, S('wing'), [1, 1, 1], [0, 0.05, 0.14], { sculpt: (v) => { v.y += abs(v.x) * 0.06; } }); K.add(once('pecL', () => flatShape(pec, 0.07, 0.015, true)), 0, S('wing'), [1, 1, 1], [0, 0.05, 0.14], { sculpt: (v) => { v.y += abs(v.x) * 0.06; } });
  sym(K, 'box', belly, [0.2, 0.03, 0.12], [1.62, 0.17, -0.18], { ry: -0.7 });
  /* engines as fin-pods: grey, with a pale ring */
  sym(K, 'tube', S('body', 0.9), [0.24, 0.7, 0.24], [0.9, 0.0, 0.3], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = 0.5 + 0.5 * sin(min(1, ty / 0.86) * PI / 2); v.x *= r; v.z *= r; } });
  sym(K, 'disc', belly, [0.26, 0.05, 0.26], [0.9, 0.0, 0.66], { rx: PI / 2 }); sym(K, 'disc', ink, [0.17, 0.02, 0.17], [0.9, 0.0, 0.69], { rx: PI / 2 });
  /* the crescent tail: a big upper lobe and a small lower one, and two little rear fins */
  K.add('fin', 0, S('body'), [0.07, 0.7, 0.4], [0, 0.42, -1.28], { sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.7 * hy) - hy * 0.38; } });
  K.add('fin', 0, S('body'), [0.07, 0.36, 0.3], [0, -0.1, -1.24], { rx: PI, sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.7 * hy) + hy * 0.22; } });
  K.add('slab', 0, S('wing'), [1.0, 0.04, 0.3], [0, 0.08, -0.98], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.6 * ax) - ax * 0.12; } });
  K.add('box', 0, S('dark'), [0.28, 0.16, 0.9], [0, -0.24, 0.05]);
}

/* HALLOWBOMBER: a giant bat with a jack-o'-lantern for a head. Bat wings with finger bones and scalloped edges (the
   shadow says BAT), pointed ears, a carved pumpkin nose glowing from inside, little pumpkin engines, a curly tail. */
function batBody(K) { const ink = 0x0e0a12, glow = 0xffa52a, pump = 0xff7a1a, stem = 0x3a6a2a, bone = 0x2a1e34;
  K.add('tube', 0, S('body'), [0.46, 2.0, 0.44], [0, 0.03, -0.18], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = ty < 0.3 ? 0.3 + ty / 0.3 * 0.55 : 0.85 + 0.15 * sin((ty - 0.3) / 0.7 * PI); v.x *= r; v.z *= r; } });
  for (let i = 0; i < 5; i++) K.add('tube6', 0, S('dark', 1.2), [0.42 - i * 0.03, 0.04, 0.4 - i * 0.03], [0, 0.04, 0.4 - i * 0.22], { rx: PI / 2 }); /* furry ridges */
  /* the head: a ribbed jack-o'-lantern with a carved face that glows, a stem, and two bat ears on top */
  K.add('gourd', 0, pump, [0.62, 0.52, 0.56], [0, 0.08, 0.98], { sculpt: (v) => { const a = atan2(v.x, v.z), k = 0.9 + 0.1 * sqrt(abs(cos(a * 4))); v.x *= k; v.z *= k; }, tint: (v) => 0.75 + 0.5 * max(0, v.y) });
  sym(K, 'tri', glow, [0.13, 0.1, 0.02], [0.1, 0.16, 1.25], { glow: 1, rz: 0.3 }); K.add('tri', 0, glow, [0.08, 0.07, 0.02], [0, 0.07, 1.27], { glow: 1 });
  K.add('box', 0, glow, [0.3, 0.06, 0.03], [0, -0.03, 1.25], { glow: 1 }); for (const x of [-0.08, 0.04]) K.add('box', 0, pump, [0.04, 0.05, 0.035], [x, -0.01, 1.26]);
  K.add('limb', 0, stem, [0.05, 0.12, 0.05], [0, 0.38, 0.98], { rz: 0.3 });
  sym(K, 'spike', S('body'), [0.14, 0.36, 0.08], [0.2, 0.38, 0.86], { rz: -0.35 }); sym(K, 'spike', 0x5a2a4a, [0.07, 0.22, 0.03], [0.2, 0.36, 0.9], { rz: -0.35 });
  /* bat wings: outline with three scallops, finger bones on top */
  const w = new THREE.Shape(); w.moveTo(0.18, -0.26); w.lineTo(0.95, -0.36); w.lineTo(1.82, -0.12); w.lineTo(1.66, 0.3);
  w.quadraticCurveTo(1.45, 0.08, 1.24, 0.38); w.quadraticCurveTo(1.0, 0.12, 0.76, 0.42); w.quadraticCurveTo(0.52, 0.16, 0.36, 0.36); w.quadraticCurveTo(0.26, 0.2, 0.18, 0.26); w.closePath();
  K.add(once('batR', () => flatShape(w, 0.05, 0.012)), 0, S('wing'), [1, 1, 1], [0, 0.06, 0.12], { sculpt: (v) => { v.y += abs(v.x) * 0.08; } }); K.add(once('batL', () => flatShape(w, 0.05, 0.012, true)), 0, S('wing'), [1, 1, 1], [0, 0.06, 0.12], { sculpt: (v) => { v.y += abs(v.x) * 0.08; } });
  for (const s of [-1, 1]) for (const [x, z] of [[1.82, -0.12], [1.66, 0.3], [1.24, 0.38], [0.76, 0.42]]) strut(K, 'limb', bone, 0.035, [s * 0.3, 0.1, 0.0], [s * x, 0.1 + x * 0.08, 0.12 - z]);
  sym(K, 'spike', bone, [0.06, 0.16, 0.06], [1.84, 0.26, 0.26], { rx: PI / 2 }); /* a thumb claw at the wrist */
  /* little pumpkin engines with glowing slits */
  sym(K, 'gourd', pump, [0.3, 0.26, 0.34], [0.9, 0.0, 0.42], { sculpt: (v) => { const a = atan2(v.x, v.y), k = 0.88 + 0.12 * sqrt(abs(cos(a * 3))); v.x *= k; v.y *= k; } });
  sym(K, 'box', glow, [0.16, 0.03, 0.03], [0.9, 0.0, 0.6], { glow: 1 }); sym(K, 'disc', ink, [0.18, 0.02, 0.18], [0.9, 0.0, 0.62], { rx: PI / 2 });
  /* a curly tail, two tail flaps like a bat's */
  for (let i = 0; i < 6; i++) { const a = i * 0.9; K.add('ball', 0, S('body'), [0.1 - i * 0.008, 0.1 - i * 0.008, 0.12], [sin(a) * 0.1 * (i / 5), 0.1 + cos(a) * 0.1 * (i / 5) + i * 0.02, -1.18 - i * 0.06]); }
  const tf = new THREE.Shape(); tf.moveTo(0, 0); tf.lineTo(0.55, 0.12); tf.quadraticCurveTo(0.4, 0.2, 0.42, 0.36); tf.quadraticCurveTo(0.2, 0.25, 0, 0.3); tf.closePath();
  K.add(once('tfR', () => flatShape(tf, 0.04, 0.01)), 0, S('wing'), [1, 1, 1], [0, 0.12, -0.98]); K.add(once('tfL', () => flatShape(tf, 0.04, 0.01, true)), 0, S('wing'), [1, 1, 1], [0, 0.12, -0.98]);
  K.add('dome', 0, S('glass'), [0.26, 0.22, 0.4], [0, 0.2, 0.42], { tint: (v) => 0.6 + max(0, v.y) }); K.add('box', 0, glow, [0.02, 0.02, 0.36], [0, 0.31, 0.42], { glow: 0.8 }); /* a gothic canopy with an orange spine */
  K.add('box', 0, S('dark'), [0.28, 0.16, 0.9], [0, -0.22, 0.0]);
}

const BOMBER_DESIGNS = { default: bomberBody, shark: sharkBody, halloween: batBody, poo: stinkBody, christmas: frostBody, fire: blazeBody, easter: bunnyBody, acid: acidBody };
export const ownDesign = (kind, key) => key !== 'default' && (kind === 'bomber' ? !!BOMBER_DESIGNS[key] : kind === 'heli' ? !!HELI_DESIGNS[key] : false) || ((kind === 'bomber' || kind === 'heli') && !!THEMES[key]); /* a skin built as its own shape: its old stuck-on parts are not needed */
export const bomberDesign = (key) => BOMBER_DESIGNS[key] ? key : 'default';
export function bomberGeo(key = 'default') { const k = bomberDesign(key); return once('bomber:' + k, () => { const K = kit(); BOMBER_DESIGNS[k](K); return K.build(); }); }

/* propellers: three shaped blades round a spinner, tips painted; one geometry, spun about z */
export function propGeo(tip = 0xf2c430, blade = 0x2a2e33, hub = 0xc4c9cf) { return once('prop' + tip + blade + hub, () => { const K = kit();
  K.add('cone', 0, hub, [0.12, 0.16, 0.12], [0, 0, 0.06], { rx: PI / 2 });
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3, c = cos(a), s = sin(a);
    K.add('box', 0, blade, [0.075, 0.36, 0.022], [-s * 0.22, c * 0.22, 0], { rz: a, ry: 0.35, taper: [1, 0.7] });
    K.add('box', 0, tip, [0.06, 0.08, 0.024], [-s * 0.43, c * 0.43, 0], { rz: a, ry: 0.35 }); }
  return K.build(); }); }

export const BOMBER_PAINT = { body: 0x56653a, wing: 0x46552e, glass: 0x5a8aa8, sand: 0xc8b070, dark: 0x2a3020 };
/* a whole sculpted bomber (body + two propellers in their own groups), in a key's design and the given paint */
export function sculptBomber(key = 'default', paint = BOMBER_PAINT) { const g = new THREE.Group(), mat = vMat({ ...BOMBER_PAINT, ...paint });
  const body = new THREE.Mesh(bomberGeo(key), mat); body.name = 'v2body'; g.add(body); const props = [];
  for (const x of [-0.9, 0.9]) { const pv = new THREE.Group(); pv.position.set(x, 0, 0.76); g.add(pv); const p = new THREE.Mesh(propGeo(), mat); pv.add(p); props.push(p); }
  g.userData.props = props; g.userData.v2 = { kind: 'bomber', body, mat, key: bomberDesign(key) }; return g; }
/* a skin on an existing sculpted bomber: its design's body and its paint (the skin's other parts are added by dressCraft) */
export function reshapeBomber(g, key, paint) { const v = g.userData.v2; if (!v) return; const k = bomberDesign(key); if (k !== v.key) { v.body.geometry = bomberGeo(k); v.key = k; const xr = g.getObjectByName('xray'), xb = xr && xr.getObjectByName('v2body'); if (xb) xb.geometry = v.body.geometry; /* the gold see-through copy takes the new shape too */ } setVPaint(v.mat, { ...BOMBER_PAINT, ...paint }); if (k === 'halloween') flicker(g, v.mat); if (key === 'poo') stinkBubbles(g); addTheme(g, 'bomber', k === 'default' ? key : null); }

/* ---------- the Rocket Heli: same size and hard points as the box gunship (cabin 1.5 long, nose at +z, rotor at y 0.42
   about 3.3 across, tail rotor at (0.1, 0.36, -1.82), stub wings 1.7 across with rocket pods at x 0.72) ---------- */
function heliBody(K) { const ink = 0x15191c, silver = 0xb8bec4;
  K.add('tube', 0, S('body'), [0.66, 1.62, 0.58], [0, 0.0, 0.14], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = ty < 0.3 ? 0.55 + ty / 0.3 * 0.45 : ty < 0.72 ? 1 : 1 - ((ty - 0.72) / 0.28) ** 2 * 0.45; v.x *= r; v.z *= r * (v.z > 0 ? 0.8 : 1); } });
  K.add('tube', 0, S('belly'), [0.5, 1.3, 0.22], [0, -0.22, 0.12], { rx: PI / 2, sculpt: (v) => { const k = 0.6 + 0.4 * sin((v.y + 0.5) * PI); v.x *= k; v.z *= k; } });
  /* a big bubble canopy, framed, with a glint */
  K.add('ball', 0, S('glass'), [0.54, 0.44, 0.62], [0, 0.06, 0.74], { tint: (v) => 0.55 + 1.1 * max(0, v.y + 0.1) });
  K.add('box', 0, ink, [0.56, 0.035, 0.035], [0, 0.17, 0.72], { rx: -0.2 }); K.add('box', 0, ink, [0.035, 0.035, 0.5], [0, 0.27, 0.78]); K.add('box', 0, ink, [0.5, 0.03, 0.03], [0, -0.06, 0.98]);
  K.add('box', 0, 0xffffff, [0.05, 0.015, 0.18], [0.1, 0.27, 0.84], { glow: 0.6, ry: 0.2 });
  sym(K, 'box', S('glass', 0.8), [0.02, 0.16, 0.24], [0.33, 0.06, 0.25]); /* side windows */
  sym(K, 'box', S('dark', 1.2), [0.015, 0.3, 0.02], [0.335, -0.02, -0.02]); /* the door seam */
  /* the engine housing on top: a hump with vents and two exhausts, and the rotor mast */
  K.add('box', 0, S('body', 0.9), [0.44, 0.2, 0.72], [0, 0.3, -0.04], { taper: [1, 0.8] });
  for (const z of [-0.2, -0.1, 0.0]) sym(K, 'box', ink, [0.03, 0.08, 0.05], [0.2, 0.3, z]);
  sym(K, 'limb', silver, [0.07, 0.14, 0.07], [0.16, 0.33, -0.42], { rx: PI / 2 + 0.3 });
  K.add('limb', 0, ink, [0.1, 0.16, 0.1], [0, 0.44, 0.1]);
  K.add('tube6', 0, S('stripe'), [0.67, 0.12, 0.6], [0, 0.02, -0.46], { rx: PI / 2, sculpt: (v) => { v.x *= 0.6; v.z *= 0.6 * 0.8; } }); /* the sand band */
  /* the tail: a tapering boom, a swept fin, a tailplane, a band near the end */
  K.add('tube6', 0, S('body'), [0.22, 1.42, 0.22], [0, 0.12, -1.2], { rx: PI / 2, taper: [0.5, 1] });
  K.add('tube6', 0, S('stripe'), [0.17, 0.12, 0.17], [0, 0.12, -1.6], { rx: PI / 2 });
  K.add('fin', 0, S('fin'), [0.06, 0.56, 0.36], [0, 0.36, -1.84], { sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.45 * hy) - hy * 0.2; } });
  K.add('slab', 0, S('body'), [0.64, 0.05, 0.22], [0, 0.14, -1.74], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.4 * ax) - ax * 0.05; } });
  /* stub wings and rocket pods with glowing tips */
  K.add('slab', 0, S('belly'), [1.7, 0.07, 0.34], [0, -0.1, 0.1], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z *= 1 - 0.35 * ax; v.y -= ax * 0.4; } });
  sym(K, 'tube', S('dark'), [0.2, 0.62, 0.2], [0.72, -0.24, 0.12], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5; if (ty > 0.9) { v.x *= 0.85; v.z *= 0.85; } } });
  for (const [dx, dy] of [[-0.04, 0.04], [0.04, 0.04], [-0.04, -0.04], [0.04, -0.04]]) sym(K, 'disc', S('tip'), [0.05, 0.02, 0.05], [0.72 + dx, -0.24 + dy, 0.44], { rx: PI / 2, glow: 1 });
  /* skids on struts, curled up at the front */
  for (const x of [-0.32, 0.32]) { K.add('limb', 0, ink, [0.05, 1.2, 0.05], [x, -0.52, 0.12], { rx: PI / 2 }); K.add('limb', 0, ink, [0.05, 0.2, 0.05], [x, -0.46, 0.78], { rx: PI / 2 - 0.9 });
    for (const z of [-0.25, 0.5]) K.add('limb', 0, ink, [0.04, 0.26, 0.04], [x * 0.85, -0.4, z], { rz: x > 0 ? -0.35 : 0.35 }); }
}
/* JACK-O'-COPTER: a carved pumpkin that flies. The cabin is the pumpkin (ribbed, carved face glowing where the windscreen
   was), the rotor hub is its curly stem, the blades are leaves, the tail boom a twisting vine ending in a leaf fin. */
function pumpkinHeli(K) { const pump = 0xff7a1a, glow = 0xffb02a, vine = 0x3a7a2a, ink = 0x1a1210;
  K.add('gourd', 0, pump, [0.9, 0.74, 0.92], [0, 0.04, 0.2], { sculpt: (v) => { const a = atan2(v.x, v.z), k = 0.86 + 0.14 * sqrt(abs(cos(a * 4))); v.x *= k; v.z *= k; if (abs(v.y) > 0.35) v.y *= 0.9; }, tint: (v) => 0.7 + 0.55 * max(0, v.y + 0.1) });
  /* the face: two slanted eyes, a nose, a toothy grin, all glowing */
  sym(K, 'tri', glow, [0.2, 0.16, 0.03], [0.16, 0.14, 0.64], { glow: 1, rz: 0.35, ry: 0.25 }); K.add('tri', 0, glow, [0.1, 0.09, 0.03], [0, 0.02, 0.66], { glow: 1 });
  K.add('box', 0, glow, [0.44, 0.08, 0.03], [0, -0.12, 0.63], { glow: 1, sculpt: (v) => { v.y -= v.x * v.x * 0.8; } }); for (const x of [-0.12, 0.0, 0.12]) K.add('box', 0, pump, [0.05, 0.05, 0.04], [x, -0.1 - x * x * 0.8 + 0.02, 0.645]);
  K.add('limb', 0, vine, [0.1, 0.2, 0.1], [0, 0.42, 0.1], { rz: 0.2, taper: [1, 0.7] }); /* the stem that holds the rotor */
  for (let i = 0; i < 10; i++) { const k = i / 9, a = k * PI * 3; K.add('ball', 0, vine, [0.13 - k * 0.05, 0.13 - k * 0.05, 0.2], [sin(a) * 0.05, 0.12 + cos(a) * 0.05 + k * 0.06, -0.3 - k * 1.45]); } /* the vine tail, twisting */
  const lf = new THREE.Shape(); lf.moveTo(0, 0); lf.quadraticCurveTo(0.22, 0.12, 0.16, 0.42); lf.lineTo(0.06, 0.34); lf.lineTo(0, 0.5); lf.lineTo(-0.06, 0.34); lf.lineTo(-0.16, 0.42); lf.quadraticCurveTo(-0.22, 0.12, 0, 0);
  const leaf = once('leafV', () => { const g = flatShape(lf, 0.03, 0.008); g.rotateX(PI / 2); return g; }); K.add(leaf, 0, vine, [1, 1, 1], [0, 0.2, -1.86], { ry: PI }); /* a leaf for a tail fin */
  sym(K, 'gourd', pump, [0.24, 0.22, 0.3], [0.72, -0.22, 0.12], { sculpt: (v) => { const a = atan2(v.x, v.y), k = 0.86 + 0.14 * sqrt(abs(cos(a * 3))); v.x *= k; v.y *= k; } }); /* little pumpkin rocket pods */
  sym(K, 'disc', glow, [0.08, 0.02, 0.08], [0.72, -0.22, 0.27], { rx: PI / 2, glow: 1 });
  K.add('slab', 0, vine, [1.5, 0.05, 0.16], [0, -0.14, 0.12], { sculpt: (v) => { v.y -= abs(v.x) * 0.6; } });
  for (const x of [-0.32, 0.32]) { K.add('limb', 0, ink, [0.05, 1.1, 0.05], [x, -0.5, 0.15], { rx: PI / 2 }); K.add('limb', 0, ink, [0.05, 0.2, 0.05], [x, -0.44, 0.76], { rx: PI / 2 - 0.9 }); K.add('limb', 0, ink, [0.04, 0.24, 0.04], [x * 0.8, -0.38, 0.15], { rz: x > 0 ? -0.4 : 0.4 }); }
}
const HELI_DESIGNS = { default: heliBody, halloween: pumpkinHeli, poo: toiletHeli, christmas: snowHeli, fire: fireHeli, shark: sharkHeli };
const heliDesign = (key) => HELI_DESIGNS[key] ? key : 'default';
export function heliGeo(key = 'default') { const k = heliDesign(key); return once('heli:' + k, () => { const K = kit(); HELI_DESIGNS[k](K); return K.build(); }); }
/* the main rotor: four tapered blades with painted tips round a hub (spun about y); leaves for the pumpkin */
export function rotorGeo(key = 'default') { const leafy = key === 'halloween'; return once('rotor:' + (leafy ? 'leaf' : 'std'), () => { const K = kit();
  K.add('disc', 0, 0x2a2e33, [0.24, 0.08, 0.24], [0, 0, 0]); K.add('cone', 0, leafy ? 0x3a7a2a : 0xb8bec4, [0.12, 0.14, 0.12], [0, 0.1, 0]);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, c = cos(a), s = sin(a);
    if (leafy) K.add('box', 0, 0x4a9a32, [0.34, 0.025, 1.5], [s * 0.86, 0.01, c * 0.86], { ry: a, sculpt: (v) => { v.x *= 0.35 + 0.65 * sin((v.z + 0.5) * PI); } });
    else { K.add('box', 0, S('dark'), [0.15, 0.025, 1.4], [s * 0.82, 0.01, c * 0.82], { ry: a, taper: [1, 1], sculpt: (v) => { v.x *= 1 - (v.z + 0.5) * 0.3; } }); K.add('box', 0, S('stripe'), [0.11, 0.03, 0.16], [s * 1.58, 0.012, c * 1.58], { ry: a }); } }
  return K.build(); }); }
export function tailRotorGeo() { return once('tailrotor', () => { const K = kit(); K.add('disc', 0, 0x2a2e33, [0.08, 0.05, 0.08], [0, 0, 0], { rz: PI / 2 });
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; K.add('box', 0, 0x2a2e33, [0.02, 0.34, 0.06], [0, cos(a) * 0.17, sin(a) * 0.17], { rx: -a }); K.add('box', 0, S('stripe'), [0.025, 0.06, 0.065], [0, cos(a) * 0.33, sin(a) * 0.33], { rx: -a }); }
  return K.build(); }); }
export const HELI_PAINT = { body: 0x55643c, belly: 0x2c3422, stripe: 0xc8b070, fin: 0x46552e, tip: 0xff8a3a, dark: 0x15191c, glass: 0x6ab0c8 };
/* the rotor's blur: not a disc over the whole heli, only a faint ring where the blade tips run */
const blurGeo = once('blurRing', () => new THREE.RingGeometry(1.42, 1.68, 40));
export function sculptHeli(key = 'default', paint = HELI_PAINT) { const g = new THREE.Group(), mat = vMat({ ...HELI_PAINT, ...paint });
  const body = new THREE.Mesh(heliGeo(key), mat); body.name = 'v2body'; g.add(body);
  const rotor = new THREE.Group(); rotor.position.set(0, 0.48, 0.1); g.add(rotor); const blades = new THREE.Mesh(rotorGeo(key), mat); blades.name = 'v2rotor'; rotor.add(blades);
  const blur = new THREE.Mesh(blurGeo, new THREE.MeshBasicMaterial({ color: 0xdfeaf2, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide })); blur.rotation.x = -PI / 2; blur.position.set(0, 0.49, 0.1); g.add(blur);
  const tail = new THREE.Group(); tail.position.set(0.1, 0.36, -1.82); g.add(tail); tail.add(new THREE.Mesh(tailRotorGeo(), mat));
  g.userData.props = [rotor]; g.userData.tail = tail; g.userData.strip = [blur]; g.userData.v2 = { kind: 'heli', body, blades, mat, key: heliDesign(key) }; g.scale.setScalar(0.95); return g; }
export function reshapeHeli(g, key, paint) { const v = g.userData.v2; if (!v) return; const k = heliDesign(key);
  if (k !== v.key) { v.body.geometry = heliGeo(k); v.blades.geometry = rotorGeo(k); v.key = k; const xr = g.getObjectByName('xray'); if (xr) { const xb = xr.getObjectByName('v2body'), xo = xr.getObjectByName('v2rotor'); if (xb) xb.geometry = v.body.geometry; if (xo) xo.geometry = v.blades.geometry; } }
  setVPaint(v.mat, { ...HELI_PAINT, ...paint }); if (k === 'halloween') flicker(g, v.mat); addTheme(g, 'heli', k === 'default' ? key : null); }

/* ---------- saucers (Beam 'Em Up!): a sculpted hull for every skin that keeps the usual one ----------
   A faceted lathe with a bevelled lower lip and rim, a raised step and a collar round the dome (same outline and size as
   the old smooth disc), and on top of it one mesh of detail in the hull's own colour, darker or lighter: radial panel ribs,
   seam rings, vents, rim segments, and layered rings with fins underneath. The skin's hull paint (colour, glow, pictures)
   still goes on the hull; the detail mesh takes a darker copy of it. */
const SAUCER_PROF = [[0, -0.34], [0.5, -0.36], [0.62, -0.3], [1.2, -0.24], [1.86, -0.09], [1.99, -0.06], [2.07, 0.02], [2.0, 0.1], [1.86, 0.13], [1.76, 0.17], [1.22, 0.27], [1.1, 0.31], [0.9, 0.34], [0.82, 0.4], [0.78, 0.42], [0, 0.42]];
export const saucerHullGeo = () => once('saucerHull', () => new THREE.LatheGeometry(SAUCER_PROF.map(([x, y]) => new THREE.Vector2(x, y)), 24));
const hullY = (r) => { for (let i = 9; i < SAUCER_PROF.length - 1; i++) { const [r0, y0] = SAUCER_PROF[i], [r1, y1] = SAUCER_PROF[i + 1]; if (r <= r0 && r >= r1) return y0 + (y1 - y0) * (r0 - r) / ((r0 - r1) || 1); } return 0.42; };
const hullYb = (r) => { for (let i = 0; i < 6; i++) { const [r0, y0] = SAUCER_PROF[i], [r1, y1] = SAUCER_PROF[i + 1]; if (r >= r0 && r <= r1) return y0 + (y1 - y0) * (r - r0) / ((r1 - r0) || 1); } return -0.06; };
export function saucerDetailGeo() { return once('saucerDetail', () => { const K = kit();
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, c = cos(a), s = sin(a), r0 = 1.24, r1 = 1.74, rm = (r0 + r1) / 2; /* radial ribs on the upper hull, raised, catching the light */
    K.add('box', 0, 0xf4f4f4, [0.06, 0.04, r1 - r0], [s * rm, hullY(rm) + 0.02, c * rm], { ry: a, rx: atan2(hullY(r0) - hullY(r1), r1 - r0) }); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 * PI, r = 1.48; K.add('box', 0, 0x3a3a44, [0.16, 0.03, 0.07], [sin(a) * r, hullY(r) + 0.015, cos(a) * r], { ry: a, rx: 0.17 }); } /* vents */
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; K.add('box', 0, i % 2 ? 0x8a8a96 : 0xffffff, [0.5, 0.07, 0.06], [sin(a) * 2.03, 0.02, cos(a) * 2.03], { ry: a }); } /* rim segments, alternating */
  for (const [r, y] of [[1.2, 0.28], [0.86, 0.4]]) for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; K.add('box', 0, 0xb0b0bc, [r * 0.27, 0.03, 0.03], [sin(a) * r, y + 0.005, cos(a) * r], { ry: a }); } /* seam rings */
  for (const [r, y, h] of [[0.72, -0.42, 0.08], [0.95, -0.36, 0.05]]) K.add('disc', 0, 0x9a9aa6, [r * 2, h, r * 2], [0, y, 0]); /* layered rings underneath */
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, r = 1.32; K.add('box', 0, 0xa0a0aa, [0.05, 0.08, 0.6], [sin(a) * r, hullYb(r) - 0.03, cos(a) * r], { ry: a, rx: -0.15 }); } /* fins underneath */
  return K.build(); }); }
/* put the sculpted hull on a saucer whose hull is the usual lathe (hm: its paint) */
export function sculptSaucer(body, hull, hm, key) { if (!hull) return; const B = SAUCER_BESPOKE[key];
  hull.geometry = B && B.prof ? once('sh:' + key, () => new THREE.LatheGeometry(B.prof.map(([x, y]) => new THREE.Vector2(x, y)), 24)) : saucerHullGeo(); if (hm) { hm.flatShading = true; if (B && B.hull) { hm.color.setHex(B.hull); hm.map = null; } hm.needsUpdate = true; }
  const old = body.getObjectByName('v2detail'); if (old) old.parent.remove(old);
  const c = hm && hm.color ? hm.color : new THREE.Color(0xa47cff), dm = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: hm && hm.map ? 0x9a9aa8 : c.clone(), emissive: hm && hm.emissive ? hm.emissive.clone().multiplyScalar(0.6) : 0 });
  const d = B ? new THREE.Mesh(once('sd:' + key, () => { const K = kit(); B.detail(K); return K.build(); }), vMat({})) : new THREE.Mesh(saucerDetailGeo(), dm); d.name = 'v2detail'; hull.parent.add(d); d.position.copy(hull.position); return d; }

/* ---------- Longshanks walkers: heavy legs for every skin ----------
   Each leg part becomes an eight-sided armoured sleeve (wider at the top) with a hydraulic ram along its outer side (a
   cylinder and a bright rod that stretch with the leg, so the ram slides as the leg reaches); the hips and knees become
   faceted joint housings, and the ball feet become heavy three-toed pads that turn to point the way the leg reaches. The
   shapes change, never the materials: a skin still repaints the sleeve, the joints (the rams take the joint paint) and the
   feet. */
import { mergeGeometries as mergeG } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const flatNI = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') n.deleteAttribute(a); n.computeVertexNormals(); return n; };
const legSleeveGeo = (top, bot) => once('sleeve' + top + bot, () => flatNI(new THREE.CylinderGeometry(top, bot, 1, 8, 3).translate(0, -0.5, 0)));
const ramGeo = () => once('ram', () => flatNI(mergeG([
  new THREE.CylinderGeometry(0.5, 0.5, 0.46, 6).translate(2.05, -0.3, 0), new THREE.CylinderGeometry(0.26, 0.26, 0.44, 6).translate(2.05, -0.74, 0),
  new THREE.BoxGeometry(1.0, 0.1, 0.7).translate(1.6, -0.07, 0), new THREE.BoxGeometry(0.9, 0.09, 0.6).translate(1.6, -0.95, 0)].map((g) => g.toNonIndexed()))));
const collarGeo = () => once('collar', () => flatNI(new THREE.TorusGeometry(1.42, 0.16, 4, 8)));
const jointGeo = () => once('joint', () => flatNI(new THREE.IcosahedronGeometry(1, 1)));
const footGeo = () => once('foot3', () => { const parts = [new THREE.CylinderGeometry(1.3, 1.6, 0.8, 6).translate(0, -0.4, 0), new THREE.SphereGeometry(0.85, 8, 5, 0, PI * 2, 0, PI / 2), new THREE.CylinderGeometry(0.55, 0.7, 0.5, 6).translate(0, 0.7, 0)];
  for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.75, t = new THREE.CylinderGeometry(0.3, 0.5, 0.9, 5); t.rotateX(PI / 2).translate(0, -0.4, 1.35).rotateY(a); parts.push(t); }
  const h = new THREE.CylinderGeometry(0.08, 0.36, 0.8, 5); h.rotateX(-PI / 2).translate(0, -0.45, -1.3); parts.push(h); /* a heel spur */
  return flatNI(mergeG(parts.map((g) => g.toNonIndexed()))); });
export function heavyLegs(g) { const u = g.userData, jm = u.mats.darkM;
  for (const l of u.legs) { l.pistons = [];
    for (const [p, top, bot] of [[l.thigh, 1.7, 1.25], [l.shin, 1.75, 1.15]]) { const t = p.userData.tube; t.geometry = legSleeveGeo(top, bot); for (const r of p.userData.rings) r.geometry = collarGeo(); const r = new THREE.Mesh(ramGeo(), jm); r.rotation.y = l.a; t.add(r); l.pistons.push(r); }
    for (const b of [l.hip.children[0], l.knee.children[0]]) { b.geometry = jointGeo(); b.scale.multiplyScalar(1.55); }
    l.foot.geometry = footGeo(); l.foot.scale.set(0.27, 0.2, 0.27); l.heavy = true; } }

/* ---------- cars and rides (every skin): chamfered panels and real tyres ----------
   Every unit box of a car becomes a chamfered box (still a BoxGeometry to the code that finds legs to walk), and every
   wheel a rounder tyre with a silver hub that pokes out both sides (still a turned CylinderGeometry, so the wheels still
   spin, and hover mode still hides them). Shapes only: every skin's colours and parts stay as they are. */
import { RoundedBoxGeometry as RBox } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const carBoxGeo = () => once('carBox', () => new RBox(1, 1, 1, 1, 0.11));
const tyreGeo = () => once('tyre', () => new THREE.CylinderGeometry(0.5, 0.5, 1, 14));
const hubGeo = () => once('hub', () => new THREE.CylinderGeometry(0.27, 0.3, 1.1, 8));
let hubMat = null;
export function sculptCar(g) { if (!hubMat) hubMat = new THREE.MeshLambertMaterial({ color: 0xc4c9cf }); const list = [];
  g.traverse((m) => { if (m.isMesh && m.geometry) list.push(m); });
  for (const m of list) { const gm = m.geometry, p = gm.parameters || {};
    if (gm.type === 'BoxGeometry' && p.width === 1 && p.height === 1 && p.depth === 1 && !(p.widthSegments > 1)) m.geometry = carBoxGeo();
    else if (gm.type === 'CylinderGeometry' && abs(m.rotation.z - PI / 2) < 0.01 && m.scale.x === m.scale.z && p.radialSegments <= 12) { const r = p.radiusTop || 0.5; m.geometry = tyreGeo(); m.scale.x *= r / 0.5; m.scale.z *= r / 0.5; m.scale.y *= p.height || 1;
      const h = new THREE.Mesh(hubGeo(), hubMat); m.add(h); } }
  return g; }

/* ---------- car trim, bespoke ride details and little moving parts ----------
   carTrim: bumpers, grille, plates, mirrors, pillars and seams on the ordinary car (under any skin that keeps the car).
   carExtras: bespoke parts for some rides, built with the same part() the skins use, and a small animation for each ride
   that has one (returned; the car's animateCar runs it, and so does the shop preview). Parts are found by their paint. */
const unitBox = new THREE.BoxGeometry(1, 1, 1), unitCone = new THREE.ConeGeometry(0.5, 1, 6), unitSph = new THREE.SphereGeometry(0.5, 10, 8), unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
export function carTrim(part, color) { const dk = 0x22252b, ch = 0xc4c9cf;
  for (const z of [0.97, -0.97]) part(unitBox, dk, 1.0, 0.1, 0.1, 0, 0.25, z); /* bumpers */
  part(unitBox, 0x15171b, 0.42, 0.1, 0.04, 0, 0.44, 0.955); for (const hx of [-0.32, 0.32]) part(unitBox, ch, 0.23, 0.15, 0.03, hx, 0.44, 0.955); /* grille, headlamp bezels */
  part(unitBox, 0xf2f0e4, 0.24, 0.09, 0.03, 0, 0.36, -0.97); /* number plate */
  for (const sx of [-1, 1]) { part(unitBox, color, 0.1, 0.07, 0.12, sx * 0.5, 0.68, 0.3); part(unitBox, dk, 0.02, 0.05, 0.62, sx * 0.475, 0.21, 0); part(unitBox, 0x15171b, 0.012, 0.3, 0.012, sx * 0.478, 0.39, 0.02); part(unitBox, ch, 0.012, 0.025, 0.08, sx * 0.48, 0.47, -0.08); }
  part(unitBox, color, 0.84, 0.36, 0.07, 0, 0.72, -0.12); /* the pillar between the windows */ }
const byCol = (g, hex) => { const out = []; g.traverse((m) => { if (m.isMesh && m.material && m.material.color && m.material.color.getHex() === hex) out.push(m); }); return out; };
const treadGeo = () => once('tread', () => { const gs = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, b = new THREE.BoxGeometry(0.1, 1.04, 0.07); b.translate(0, 0, 0.5); b.rotateY(a); gs.push(b.toNonIndexed()); } return mergeG(gs); });
const springGeo = () => once('spring', () => { const gs = []; for (let i = 0; i < 5; i++) { const t = new THREE.TorusGeometry(0.5, 0.12, 4, 10); t.rotateX(PI / 2); t.translate(0, i * 0.22 - 0.44, 0); gs.push(t.toNonIndexed()); } return mergeG(gs); });
export function carExtras(g, skin, part) { const name = skin && skin.name; let anim = null;
  if (name === 'Police cruiser') { const dk = 0x1a1a1e;
    for (const x of [-0.3, 0.3]) part(unitBox, dk, 0.06, 0.3, 0.06, x, 0.4, 1.02); part(unitBox, dk, 0.72, 0.06, 0.06, 0, 0.5, 1.03); part(unitBox, dk, 0.72, 0.06, 0.06, 0, 0.3, 1.03); /* push bar */
    part(unitBox, dk, 0.74, 0.05, 0.18, 0, 0.94, -0.15); part(unitBox, 0xf4f4f4, 0.12, 0.08, 0.12, 0, 0.98, -0.15); /* light bar */
    for (const sx of [-1, 1]) { const b = part(unitBox, 0xffd24a, 0.02, 0.11, 0.11, sx * 0.49, 0.42, 0.05); b.rotation.x = PI / 4; } /* door stars */
    part(unitCyl, dk, 0.015, 0.5, 0.015, -0.35, 1.18, -0.55); part(unitCyl, 0xc4c9cf, 0.08, 0.1, 0.08, -0.46, 0.8, 0.32); /* aerial, spotlight */
    const R = byCol(g, 0xff3a3a).filter((m) => m.position.y > 0.9)[0], B = byCol(g, 0x3a7aff)[0]; if (R && B) { R.material = R.material.clone(); B.material = B.material.clone();
      anim = (dt, t) => { const on = (t * 4) % 2 < 1; R.material.emissive.setHex(on ? 0xc01010 : 0); B.material.emissive.setHex(on ? 0 : 0x1040d0); }; } }
  if (name === 'Monster truck') { const sp = 0xffd24a, dk = 0x2a2a2e;
    for (const [x, z] of [[-0.42, 0.65], [0.42, 0.65], [-0.42, -0.65], [0.42, -0.65]]) { const s = new THREE.Mesh(springGeo(), new THREE.MeshLambertMaterial({ color: sp })); s.scale.set(0.16, 0.5, 0.16); s.position.set(x, 0.85, z); g.add(s); }
    for (const x of [-0.38, 0.38]) part(unitBox, dk, 0.07, 0.4, 0.07, x, 1.6, -0.75); part(unitBox, dk, 0.83, 0.07, 0.07, 0, 1.8, -0.75); /* roll bar */
    for (const x of [-0.46, 0.46]) { part(unitCyl, 0xc4c9cf, 0.07, 0.6, 0.07, x, 1.65, -0.45); part(unitCyl, 0x2a2a2e, 0.08, 0.04, 0.08, x, 1.96, -0.45); } /* exhaust stacks */
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const f = part(unitBox, i === 1 ? 0xffd24a : 0xff6a1a, 0.02, 0.1, 0.5 - i * 0.1, sx * 0.48, 1.08 + i * 0.07, 0.45 - i * 0.05); f.rotation.x = 0.35; } /* flames */
    g.traverse((m) => { if (m.isMesh && m.geometry.type === 'CylinderGeometry' && abs(m.rotation.z - PI / 2) < 0.01 && m.scale.x > 0.45) m.add(new THREE.Mesh(treadGeo(), m.material)); }); }
  if (name === 'Small dragon') { const wings = byCol(g, 0x1f5a2f), eyes = byCol(g, 0xffd24a), tail = byCol(g, 0x2f8a3f).filter((m) => m.position.z < -0.9);
    for (const w of wings) for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color: 0x163f22 })); s.scale.set(0.9, 1.6, 0.05); s.position.set(0, 0, -0.3 + i * 0.3); s.rotation.y = (i - 1) * 0.35; w.add(s); }
    part(unitBox, 0xc9e06a, 0.44, 0.06, 1.0, 0, 0.47, -0.1); for (const x of [-0.08, 0.08]) { const t = part(unitCone, 0xf4f0e0, 0.05, 0.1, 0.05, x, 0.72, 1.18); t.rotation.x = PI; } /* belly plate, fangs */
    for (const x of [-0.07, 0.07]) part(unitSph, 0x163f22, 0.05, 0.04, 0.03, x, 0.85, 1.2); /* nostrils */
    const base = new Map(); let blink = 2;
    anim = (dt, t, moving) => { for (const w of wings) { if (!base.has(w)) base.set(w, w.rotation.z); w.rotation.z = base.get(w) + Math.sin(t * (moving ? 7 : 2.5)) * 0.35 * Math.sign(w.position.x); }
      blink -= dt; const sq = blink < 0.12 ? 0.15 : 1; if (blink < 0) blink = 2 + Math.random() * 3; for (const e of eyes) { if (!base.has(e)) base.set(e, e.scale.y); e.scale.y = base.get(e) * sq; }
      tail.forEach((c, i) => { if (!base.has(c)) base.set(c, c.position.x); c.position.x = base.get(c) + Math.sin(t * 3 - i * 0.8) * 0.06 * (i + 1); c.rotation.z = Math.sin(t * 3 - i * 0.8) * 0.3; }); }; }
  if (name === 'Reindeer') { const nose = byCol(g, 0xff3a3a)[0], ears = [];
    for (const sx of [-1, 1]) { const e = part(unitCone, 0x8a5a3a, 0.1, 0.22, 0.06, sx * 0.21, 1.52, 0.68); e.rotation.z = -sx * 1.1; ears.push(e); }
    if (nose) nose.material = nose.material.clone(); let tw = 1;
    anim = (dt, t) => { if (nose) { const k = 0.5 + 0.5 * Math.sin(t * 4); nose.material.emissive.setRGB(0.6 * k, 0.05 * k, 0.05 * k); nose.scale.setScalar(0.16 * (1 + 0.12 * k)); }
      tw -= dt; for (const e of ears) e.rotation.x = tw < 0.2 ? Math.sin(tw * 60) * 0.5 : 0; if (tw < 0) tw = 1.5 + Math.random() * 2.5; }; }
  if (name === 'Getaway Van') { const bags = [...byCol(g, 0x5a3a22), ...byCol(g, 0x2a4a6a)], base = new Map();
    anim = (dt, t, moving) => bags.forEach((b, i) => { if (!base.has(b)) base.set(b, b.position.y); const k = moving ? abs(Math.sin(t * 9 + i * 1.7)) * 0.06 : 0; b.position.y = base.get(b) + k; b.rotation.z = moving ? Math.sin(t * 7 + i) * 0.06 : 0; }); }
  if (name === 'Hearse') { const c = new THREE.Group(); c.position.set(0, 0.62, -1.02); g.add(c); const wood = new THREE.MeshLambertMaterial({ color: 0x4a2a16 }), gold = new THREE.MeshLambertMaterial({ color: 0xc9a35a });
    const box = new THREE.Mesh(unitBox, wood); box.scale.set(0.34, 0.16, 0.5); c.add(box); const lidP = new THREE.Group(); lidP.position.set(0, 0.08, 0.25); c.add(lidP);
    const lid = new THREE.Mesh(unitBox, wood); lid.scale.set(0.38, 0.05, 0.54); lid.position.set(0, 0.025, -0.27); lidP.add(lid); const cr = new THREE.Mesh(unitBox, gold); cr.scale.set(0.05, 0.02, 0.24); cr.position.set(0, 0.06, -0.27); lidP.add(cr);
    const eyes = new THREE.MeshBasicMaterial({ color: 0xfff27a }); for (const x of [-0.06, 0.06]) { const e = new THREE.Mesh(unitSph, eyes); e.scale.setScalar(0.05); e.position.set(x, 0.06, -0.12); c.add(e); }
    anim = (dt, t) => { const k = (t % 6) / 6, open = k > 0.7 ? Math.sin((k - 0.7) / 0.3 * PI) : 0; lidP.rotation.x = -open * 0.7; }; }
  return anim; }

/* ---------- little moving details on the aircraft (chained onto the craft's skinAnim, which the games and the menu run) ---------- */
function chainAnim(g, f) { const prev = g.userData.skinAnim; g.userData.skinAnim = prev ? (dt, t) => { prev(dt, t); f(dt, t); } : f; }
/* a carved face that flickers like a candle (Hallowbomber's pumpkin head, the Jack-o'-Copter) */
export function flicker(g, mat) { const K = mat && mat.userData.glowK; if (!K) return; let dip = 0; chainAnim(g, (dt, t) => { dip = Math.max(0, dip - dt * 4); if (Math.random() < dt * 0.8) dip = 0.5; K.value = 0.85 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23.7) * 0.07 - dip; }); }
/* the Stink Bomber: green bubbles that well up behind it, swell and pop */
let stinkM = null; const stinkG = new THREE.IcosahedronGeometry(0.5, 1);
export function stinkBubbles(g) { if (g.getObjectByName('stink')) return; if (!stinkM) stinkM = new THREE.MeshLambertMaterial({ color: 0x9dbf3a, emissive: 0x2a3a08, transparent: true, opacity: 0.6, depthWrite: false });
  const grp = new THREE.Group(); grp.name = 'stink'; g.add(grp); const B = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(stinkG, stinkM); grp.add(m); B.push({ m, k: i / 9, x: (Math.random() - 0.5) * 0.7, s: 0.08 + Math.random() * 0.1 }); }
  chainAnim(g, (dt) => { for (const b of B) { b.k += dt * 0.45; if (b.k > 1) { b.k -= 1; b.x = (Math.random() - 0.5) * 0.7; b.s = 0.08 + Math.random() * 0.1; } const k = b.k; b.m.position.set(b.x + Math.sin(k * 9 + b.s * 40) * 0.06, 0.1 + k * 0.7, -0.9 - k * 0.9); b.m.scale.setScalar(b.s * (k > 0.9 ? (1 - k) * 10 * 1.4 : 0.4 + k)); } }); }

/* Candy Stilts: a peppermint wheel on each knee, turning */
let mintT = null; function mintTex() { if (mintT) return mintT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#e8202a'; x.beginPath(); x.moveTo(32, 32); x.arc(32, 32, 32, i / 8 * 2 * PI, (i + 1) / 8 * 2 * PI); x.closePath(); x.fill(); } x.fillStyle = '#ffffff'; x.beginPath(); x.arc(32, 32, 7, 0, 2 * PI); x.fill();
  mintT = new THREE.CanvasTexture(c); mintT.colorSpace = THREE.SRGBColorSpace; return mintT; }
export function peppermints(g) { const u = g.userData, mats = [new THREE.MeshLambertMaterial({ color: 0xf4f4f4 }), new THREE.MeshLambertMaterial({ map: mintTex() }), new THREE.MeshLambertMaterial({ map: mintTex() })], geo = new THREE.CylinderGeometry(0.5, 0.5, 0.25, 20), wheels = [];
  for (const l of u.legs) { const p = new THREE.Group(); p.rotation.y = l.a; l.knee.add(p); const w = new THREE.Mesh(geo, mats); w.scale.set(0.72, 0.5, 0.72); w.rotation.x = PI / 2; w.position.z = 0.24; p.add(w); wheels.push(w); }
  return (dt) => { for (const w of wheels) w.rotation.y += dt * 3; }; }
/* Lava Legs: the joints throb like hot coals */
export function lavaJoints(g) { const u = g.userData; return (dt, t) => { const m = u.legs[0] && u.legs[0].knee.children[0].material; if (!m || !m.color) return; const k = 0.5 + 0.5 * Math.sin(t * 3.2); m.color.setRGB(1, 0.3 + 0.35 * k, 0.05 + 0.1 * k); if (m.emissive) m.emissive.setRGB(0.6 * k, 0.15 * k, 0); }; }

/* ---------- more bombers that are their own shape (the skin's paint goes in the slots; fixed colours are the theme's) ---------- */
/* STINK BOMBER: a lumpy, swirled brown body like soft-serve gone wrong, droopy patched wings with drips, toilet-roll engines
   trailing a sheet, a soft-serve swirl for a nose, a toilet-seat ring round the canopy, a plunger for a tail fin */
function stinkBody(K) { const paper = 0xf4f2ea, ink = 0x1a1410, red = 0xc23b3b, wood = 0x8a5a2a;
  K.add('tube', 0, S('body'), [0.5, 2.3, 0.5], [0, 0.02, -0.1], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = fuseR(ty) * (1 + 0.1 * sin(ty * 34 + atan2(v.x, v.z) * 1)); v.x *= r; v.z *= r * (v.z > 0 ? 0.9 : 1); if (ty < 0.35) v.z -= (0.35 - ty) ** 2 * 1.4; }, tint: (v) => 0.85 + 0.3 * max(0, v.z) });
  for (let i = 0; i < 4; i++) K.add('tube6', 0, S('body', 1.1 - i * 0.05), [0.42 - i * 0.09, 0.12, 0.4 - i * 0.09], [0, 0.04 + i * 0.03, 1.0 + i * 0.09], { rx: PI / 2 }); /* the swirled nose */
  K.add('cone', 0, S('body', 0.9), [0.12, 0.2, 0.12], [0, 0.14, 1.36], { rx: 1.1 });
  K.add('dome', 0, S('glass'), [0.3, 0.28, 0.5], [0, 0.2, 0.42], { tint: (v) => 0.6 + max(0, v.y) }); K.add('tube6', 0, paper, [0.42, 0.06, 0.62], [0, 0.21, 0.42], { sculpt: (v) => { const r = sqrt(v.x * v.x + v.z * v.z); if (r < 0.4) { v.x *= 1.25; v.z *= 1.25; } } }); /* toilet-seat ring */
  K.add('slab', 0, S('wing'), [3.3, 0.08, 0.6], [0, 0.02, 0.1], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.3 * ax) - ax * 0.05; v.y -= ax * ax * 1.6; } }); /* droopy wings */
  for (const [x, z, a] of [[0.7, 0.18, 0.3], [-1.05, 0.05, -0.2], [1.3, 0.0, 0.6]]) K.add('box', 0, S('sand'), [0.26, 0.02, 0.2], [x, 0.07 - (abs(x) / 1.65) ** 2 * 0.13, z], { ry: a, rz: -Math.sign(x) * 0.15 }); /* patches */
  for (const [x, l] of [[0.5, 0.2], [0.95, 0.32], [1.4, 0.24], [-0.6, 0.28], [-1.1, 0.22], [-1.5, 0.3]]) K.add('spike', 0, S('wing', 0.9), [0.08, l, 0.08], [x, -0.03 - (abs(x) / 1.65) ** 2 * 0.13 - l / 2, -0.12], { rx: PI }); /* drips */
  sym(K, 'tube', paper, [0.3, 0.6, 0.3], [0.9, -0.04, 0.38], { rx: PI / 2 }); sym(K, 'disc', 0xb89a6a, [0.14, 0.62, 0.14], [0.9, -0.04, 0.38], { rx: PI / 2 }); /* toilet-roll engines */
  sym(K, 'slab', paper, [0.26, 0.02, 0.5], [0.9, -0.2, -0.1], { rx: -0.5, sculpt: (v) => { v.y += sin(v.z * 9) * 0.6; } }); /* the sheet trailing */
  K.add('limb', 0, wood, [0.05, 0.56, 0.05], [0, 0.42, -1.08]); K.add('dome', 0, red, [0.34, 0.24, 0.34], [0, 0.68, -1.08], { rx: PI }); K.add('disc', 0, red, [0.36, 0.04, 0.36], [0, 0.57, -1.08]); /* plunger */
  K.add('slab', 0, S('wing'), [1.2, 0.05, 0.36], [0, 0.18, -1.1], { sculpt: (v) => { const ax = abs(v.x) * 2; v.y -= ax * 1.2; } });
  K.add('box', 0, S('dark'), [0.3, 0.16, 1.0], [0, -0.24, 0.05]);
  for (const [x, y, z] of [[0.3, 0.5, 0.1], [-0.4, 0.45, -0.3], [0.15, 0.6, -0.6]]) { K.add('ball', 0, ink, [0.05, 0.05, 0.07], [x, y, z]); for (const d of [-1, 1]) K.add('box', 0, 0xdfe8ee, [0.06, 0.01, 0.04], [x + d * 0.04, y + 0.03, z], { rz: d * 0.4 }); } } /* flies */
/* FROST BOMBER: an ice bomber. The usual body in frosty paint, but the wings are jagged ice crystals with snow piled on
   top and icicles hanging under, more icicles under the nose, and a snowflake for a tail fin */
function frostBody(K) { const snow = 0xffffff, ice = 0xbfe8ff;
  bomberBody(K, { wing: false, tail: false });
  const w = new THREE.Shape(); w.moveTo(0.2, -0.3); w.lineTo(0.7, -0.36); w.lineTo(0.9, -0.5); w.lineTo(1.05, -0.32); w.lineTo(1.5, -0.24); w.lineTo(1.95, -0.4); w.lineTo(1.82, 0.0); w.lineTo(1.98, 0.22);
  w.lineTo(1.5, 0.12); w.lineTo(1.3, 0.34); w.lineTo(1.08, 0.14); w.lineTo(0.75, 0.3); w.lineTo(0.55, 0.12); w.lineTo(0.2, 0.26); w.closePath();
  for (const m of [false, true]) K.add(once('iceW' + m, () => flatShape(w, 0.08, 0.02, m)), 0, S('wing'), [1, 1, 1], [0, 0.04, 0.12], { sculpt: (v) => { v.y += abs(v.x) * 0.07; }, tint: (v) => 0.85 + 0.5 * max(0, v.y) });
  for (const s of [-1, 1]) for (const [x, z, l] of [[0.6, 0.12, 0.5], [1.0, 0.0, 0.4], [1.4, -0.02, 0.35]]) K.add('box', 0, snow, [l, 0.06, 0.24], [s * x, 0.1 + x * 0.07, z], { sculpt: (v) => { v.y *= 1 + 0.6 * cos(v.x * PI); } }); /* snow on top */
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = 0.35 + i * 0.22, l = 0.12 + ((i * 7) % 4) * 0.06; K.add('spike', 0, ice, [0.06, l, 0.06], [s * x, -0.02 + x * 0.07 - l / 2, -0.2 + (i % 2) * 0.08], { rx: PI, glow: 0.25 }); }
  for (let i = 0; i < 5; i++) K.add('spike', 0, ice, [0.06, 0.16 + (i % 2) * 0.1, 0.06], [(i - 2) * 0.09, -0.26 - (i % 2) * 0.05, 0.85], { rx: PI, glow: 0.25 }); /* icicles under the nose */
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; K.add('box', 0, S('wing', 1.2), [0.05, 0.3, 0.05], [0, 0.62 + cos(a) * 0.15, -1.18 + sin(a) * 0.15], { rx: -a });
    K.add('box', 0, S('wing', 1.2), [0.05, 0.1, 0.05], [0, 0.62 + cos(a) * 0.25, -1.18 + sin(a) * 0.25], { rx: -a + 0.6 }); K.add('box', 0, S('wing', 1.2), [0.05, 0.1, 0.05], [0, 0.62 + cos(a) * 0.25, -1.18 + sin(a) * 0.25], { rx: -a - 0.6 }); } /* the snowflake fin */
  K.add('limb', 0, S('wing'), [0.06, 0.3, 0.06], [0, 0.32, -1.18]);
  const tp = new THREE.Shape(); tp.moveTo(0, -0.18); tp.lineTo(0.3, -0.24); tp.lineTo(0.62, -0.1); tp.lineTo(0.42, 0.04); tp.lineTo(0.55, 0.2); tp.lineTo(0.2, 0.1); tp.lineTo(0, 0.18); tp.closePath();
  for (const m of [false, true]) K.add(once('iceT' + m, () => flatShape(tp, 0.05, 0.012, m)), 0, S('wing'), [1, 1, 1], [0, 0.2, -1.12]); }
/* BLAZE BOMBER: a phoenix. A beaked bird's head with burning eyes and a crest of flame, wings of flame feathers that glow
   at the tips, cracks of fire down the body, three long flame plumes for a tail, jet flames out of the engines */
function blazeBody(K) { const gold = 0xffd24a, hot = 0xff6a1a, ink = 0x140806;
  K.add('tube', 0, S('body'), [0.48, 2.2, 0.46], [0, 0.03, -0.05], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = ty < 0.25 ? 0.3 + ty / 0.25 * 0.55 : ty < 0.75 ? 0.85 + 0.15 * sin((ty - 0.25) / 0.5 * PI) : 0.85 - (ty - 0.75) * 1.6; v.x *= r; v.z *= r; } });
  K.add('ball', 0, S('body'), [0.44, 0.4, 0.46], [0, 0.12, 1.0]); K.add('cone', 0, gold, [0.2, 0.34, 0.14], [0, 0.06, 1.3], { rx: PI / 2 + 0.25 }); /* head and beak */
  sym(K, 'tri', gold, [0.12, 0.08, 0.03], [0.15, 0.2, 1.17], { glow: 1, rz: -0.4, ry: 0.4 }); sym(K, 'box', ink, [0.03, 0.06, 0.03], [0.16, 0.2, 1.19], { ry: 0.4 });
  for (let i = 0; i < 5; i++) K.add('spike', 0, i % 2 ? hot : gold, [0.08, 0.3 - i * 0.03, 0.06], [0, 0.36 + (i % 2) * 0.02, 1.02 - i * 0.1], { rx: -0.6 - i * 0.12, glow: 0.7 }); /* crest */
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.add('box', 0, S('sand'), [0.02, 0.04, 0.24], [s * 0.235, 0.03 + (i % 2) * 0.05, 0.5 - i * 0.26], { rx: (i % 2 ? 0.5 : -0.5), glow: 0.85 }); /* cracks of fire */
  K.add('dome', 0, S('glass'), [0.26, 0.22, 0.4], [0, 0.2, 0.52], { tint: (v) => 0.7 + max(0, v.y), glow: 0.3 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 0.32 + i * 0.27, l = 0.5 + (i < 4 ? i * 0.08 : (6 - i) * 0.12);
    K.add('fin', 0, S('wing', 1 - i * 0.03), [0.05, 0.26, l], [s * x, 0.05 + i * 0.03, 0.1 - l * 0.35], { rz: s * PI / 2, ry: s * (0.12 + i * 0.05), sculpt: (v) => { const hy = v.y + 0.5; v.z -= sin(hy * PI) * 0.05; } });
    K.add('spike', 0, i % 2 ? gold : hot, [0.12, 0.26, 0.04], [s * (x + 0.02), 0.06 + i * 0.03, 0.1 - l * 0.85 - 0.08], { rx: -PI / 2, glow: 1 }); } /* flame feathers */
  sym(K, 'tube', S('dark'), [0.28, 0.66, 0.28], [0.9, -0.02, 0.36], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = 0.6 + 0.4 * sin(min(1, ty / 0.8) * PI / 2); v.x *= r; v.z *= r; } });
  sym(K, 'disc', gold, [0.3, 0.05, 0.3], [0.9, -0.02, 0.7], { rx: PI / 2 }); sym(K, 'cone', hot, [0.2, 0.36, 0.2], [0.9, -0.02, -0.12], { rx: -PI / 2, glow: 1 }); sym(K, 'cone', gold, [0.1, 0.26, 0.1], [0.9, -0.02, -0.12], { rx: -PI / 2, glow: 1 }); /* jet flames */
  for (const [a, l, c] of [[0.35, 1.0, gold], [0, 1.2, hot], [-0.35, 1.0, gold]]) { K.add('fin', 0, S('wing'), [0.06, 0.24, l], [sin(a) * 0.3, 0.14, -1.2 - l * 0.3], { rz: PI / 2, ry: a, sculpt: (v) => { const k = v.z + 0.5; v.y *= 1 - 0.3 * k; v.x += sin(k * 6) * 0.3; } }); K.add('spike', 0, c, [0.14, 0.34, 0.05], [sin(a) * (0.3 + l * 0.5), 0.16, -1.2 - l * 0.85], { rx: -PI / 2, glow: 1 }); } /* flame plumes */
  K.add('box', 0, S('dark'), [0.28, 0.16, 0.9], [0, -0.22, 0.05]); }
/* BUNNY BOMBER: an Easter egg with wings. A painted egg for a body (zigzag band, spots), a bunny face at the front (eyes,
   pink nose, whiskers, buck teeth), two long ears standing up at the back for tail fins, a cotton tail, carrot engines */
function bunnyBody(K) { const white = 0xfafaf4, ink = 0x1a1420, pink = 0xff8ab0, carrot = 0xff8a2a, leaf = 0x4ab83a;
  K.add('tube', 0, S('body'), [0.84, 2.0, 0.8], [0, 0.06, -0.05], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = pow(max(0, sin(ty * PI)), 0.55) * (1 - (ty - 0.5) * 0.25); v.x *= r; v.z *= r; }, tint: (v) => 0.8 + 0.35 * max(0, v.z) });
  K.add('tube', 0, S('sand'), [0.85, 0.24, 0.81], [0, 0.06, 0.05], { rx: PI / 2, sculpt: (v) => { const a = atan2(v.x, v.z); v.y += sin(a * 6) * 0.35; const r = 0.99; v.x *= r; v.z *= r; } }); /* the zigzag band */
  for (const [x, y, z] of [[0.3, 0.25, -0.4], [-0.28, 0.3, -0.5], [0.0, 0.42, -0.2], [0.36, -0.05, 0.42], [-0.36, 0.0, 0.4], [0.1, 0.4, 0.55]]) K.add('disc', 0, S('wing'), [0.12, 0.03, 0.12], [x, y, z], { rx: atan2(z, 1) * 0.3 + (y > 0.3 ? 0 : PI / 2), rz: -x * 2 });
  sym(K, 'ball', ink, [0.1, 0.12, 0.06], [0.17, 0.2, 0.86], {}); sym(K, 'ball', white, [0.035, 0.04, 0.02], [0.15, 0.24, 0.89], { glow: 0.5 });
  K.add('ball', 0, pink, [0.12, 0.09, 0.08], [0, 0.07, 0.95]); sym(K, 'box', white, [0.06, 0.09, 0.03], [0.035, -0.07, 0.94]);
  for (const a of [-0.2, 0.15]) sym(K, 'box', ink, [0.32, 0.012, 0.012], [0.22, 0.06 + a * 0.2, 0.9], { rz: a, ry: -0.3 }); /* whiskers */
  sym(K, 'gourd', S('body'), [0.2, 0.9, 0.1], [0.16, 0.8, -0.55], { rz: -0.15, rx: -0.4 }); sym(K, 'gourd', pink, [0.11, 0.7, 0.04], [0.16, 0.8, -0.5], { rz: -0.15, rx: -0.4 }); /* the ears: tail fins */
  K.add('ball', 0, white, [0.3, 0.28, 0.28], [0, 0.12, -1.05], { sculpt: (v) => { const k = 1 + 0.12 * sin(v.x * 30) * sin(v.y * 30); v.x *= k; v.y *= k; } }); /* cotton tail */
  K.add('dome', 0, S('glass'), [0.3, 0.24, 0.4], [0, 0.4, 0.3], { tint: (v) => 0.6 + max(0, v.y) });
  K.add('slab', 0, S('wing'), [3.3, 0.08, 0.62], [0, 0.0, 0.1], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.35 * ax * ax); v.y += ax * 0.8; } });
  sym(K, 'disc', S('sand'), [0.3, 0.1, 0.3], [1.5, 0.08, 0.1], { rz: -0.06 });
  sym(K, 'cone', carrot, [0.26, 0.74, 0.26], [0.9, -0.04, 0.34], { rx: PI / 2, sculpt: (v) => { const k = 1 + 0.06 * sin(v.y * 40); v.x *= k; v.z *= k; } }); /* carrot engines */
  for (const a of [-0.5, 0, 0.5]) sym(K, 'spike', leaf, [0.08, 0.3, 0.04], [0.9 + sin(a) * 0.08, -0.04 + cos(a) * 0.06, -0.12], { rx: -PI / 2 + 0.4 * cos(a), rz: a });
  K.add('slab', 0, S('wing'), [1.1, 0.05, 0.3], [0, 0.1, -0.85], { sculpt: (v) => { v.z *= 1 - abs(v.x); } });
  K.add('box', 0, S('dark'), [0.3, 0.14, 0.8], [0, -0.32, 0.05]); }
/* ACID BOMBER: a toxic tanker. A ribbed barrel body with hazard stripes round the nose, glowing green portholes, a tank of
   bubbling goo on its back, corroded wings with goo dripping off, barrel engines, radiation marks */
function acidBody(K) { const ink = 0x14140e, goo = 0x7dff3a, yel = 0xd8c81a;
  K.add('tube', 0, S('body'), [0.56, 2.3, 0.56], [0, 0.03, -0.05], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = ty < 0.15 ? 0.45 + ty / 0.15 * 0.55 : ty > 0.86 ? 1 - (ty - 0.86) * 2.4 : 1; v.x *= r; v.z *= r; } });
  for (let i = 0; i < 6; i++) K.add('tube6', 0, S('dark', 1.3), [0.6, 0.06, 0.6], [0, 0.03, -0.75 + i * 0.3], { rx: PI / 2 }); /* barrel ribs */
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; K.add('box', 0, i % 2 ? ink : yel, [0.14, 0.04, 0.16], [sin(a) * 0.28, 0.03 + cos(a) * 0.28, 1.0], { rz: -a }); } /* hazard band */
  K.add('ball', 0, S('glass'), [0.3, 0.28, 0.2], [0, 0.03, 1.2], { glow: 0.6 });
  sym(K, 'disc', goo, [0.1, 0.02, 0.1], [0.285, 0.05, 0.6], { rz: PI / 2, glow: 0.9 }); sym(K, 'disc', goo, [0.1, 0.02, 0.1], [0.285, 0.05, 0.3], { rz: PI / 2, glow: 0.9 }); sym(K, 'tube6', ink, [0.13, 0.03, 0.13], [0.28, 0.05, 0.6], { rz: PI / 2 }); /* portholes */
  K.add('tube', 0, S('glass', 0.8), [0.34, 0.5, 0.34], [0, 0.4, -0.2], { glow: 0.45 }); K.add('disc', 0, ink, [0.38, 0.05, 0.38], [0, 0.66, -0.2]); K.add('disc', 0, ink, [0.38, 0.05, 0.38], [0, 0.16, -0.2]);
  for (const [x, y, z] of [[0.05, 0.5, -0.15], [-0.07, 0.38, -0.26], [0.08, 0.3, -0.12]]) K.add('ball', 0, 0xd8ff6a, [0.07, 0.07, 0.07], [x, y, z], { glow: 1 }); /* bubbles in the tank */
  K.add('slab', 0, S('wing'), [3.3, 0.08, 0.6], [0, 0.03, 0.1], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.4 * ax) - ax * 0.1; v.y += ax * 0.5; if (v.z < 0) v.z += 0.04 * sin(v.x * 40); } });
  for (const [x, l] of [[0.6, 0.3], [1.0, 0.2], [1.35, 0.38], [-0.7, 0.26], [-1.2, 0.34], [-1.5, 0.18]]) { K.add('spike', 0, goo, [0.07, l, 0.07], [x, 0.0 + abs(x) * 0.025 - l / 2, -0.12], { rx: PI, glow: 0.8 }); K.add('ball', 0, goo, [0.07, 0.07, 0.07], [x, abs(x) * 0.025 - l, -0.12], { glow: 0.8 }); }
  for (const s of [-1, 1]) { K.add('disc', 0, yel, [0.34, 0.02, 0.34], [s * 1.15, 0.1, 0.12]); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; K.add('tri', 0, ink, [0.12, 0.12, 0.02], [s * 1.15 + sin(a) * 0.08, 0.115, 0.12 + cos(a) * 0.08], { rx: -PI / 2, rz: 0, ry: a + PI }); } }
  sym(K, 'tube', S('sand'), [0.3, 0.62, 0.3], [0.9, 0.0, 0.38], { rx: PI / 2 }); for (const z of [0.2, 0.38, 0.56]) sym(K, 'tube6', ink, [0.32, 0.04, 0.32], [0.9, 0.0, z], { rx: PI / 2 });
  K.add('slab', 0, S('wing'), [1.3, 0.05, 0.38], [0, 0.18, -1.12], { sculpt: (v) => { const ax = abs(v.x) * 2; v.z = v.z * (1 - 0.4 * ax) - ax * 0.08; } });
  K.add('fin', 0, S('body'), [0.06, 0.5, 0.44], [0, 0.42, -1.12], { sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.5 * hy) - hy * 0.22; } });
  K.add('limb', 0, ink, [0.07, 0.3, 0.07], [0.12, 0.55, -0.9], { rx: -0.3 }); K.add('ball', 0, goo, [0.1, 0.1, 0.1], [0.12, 0.72, -0.95], { glow: 1 }); /* a vent pipe, smoking */
  K.add('box', 0, S('dark'), [0.3, 0.16, 1.0], [0, -0.26, 0.05]); }

/* ---------- more helis that are their own shape (rotor at y 0.48 z 0.1, tail rotor at (0.1, 0.36, -1.82), pods at x 0.72) ---------- */
const skids = (K, ink = 0x15191c) => { for (const x of [-0.32, 0.32]) { K.add('limb', 0, ink, [0.05, 1.1, 0.05], [x, -0.52, 0.15], { rx: PI / 2 }); K.add('limb', 0, ink, [0.05, 0.2, 0.05], [x, -0.46, 0.76], { rx: PI / 2 - 0.9 }); K.add('limb', 0, ink, [0.04, 0.26, 0.04], [x * 0.85, -0.4, 0.15], { rz: x > 0 ? -0.35 : 0.35 }); } };
/* FLUSH: the heli is a toilet. The bowl is the cabin (glass inside it where the water would be), the seat ring round it,
   the lid stands up behind like a backrest, the cistern is the engine (rotor on top, a silver flush handle), a bent
   drain pipe is the tail boom with a plunger cup for a fin, toilet rolls for rocket pods */
function toiletHeli(K) { const china = 0xf4f2ea, silver = 0xc4c9cf, red = 0xc23b3b, ink = 0x1a1410;
  K.add('gourd', 0, china, [0.78, 0.6, 0.96], [0, -0.02, 0.3], { sculpt: (v) => { if (v.y < 0) { v.x *= 0.7 + 0.3 * (1 + v.y * 2); v.z *= 0.7 + 0.3 * (1 + v.y * 2); } }, tint: (v) => 0.8 + 0.3 * max(0, v.y) });
  K.add('disc', 0, S('glass'), [0.62, 0.04, 0.78], [0, 0.26, 0.32], { glow: 0.2 }); /* the water is the windscreen */
  K.add('tube6', 0, S('body'), [0.8, 0.08, 0.98], [0, 0.29, 0.31], { sculpt: (v) => { const r = sqrt(v.x * v.x + v.z * v.z); if (r < 0.4) { v.x *= 1.22; v.z *= 1.22; } } }); /* seat */
  K.add('box', 0, S('body'), [0.7, 0.62, 0.06], [0, 0.6, -0.16], { rx: -0.25, sculpt: (v) => { v.x *= 1 - max(0, v.y) * 0.25; } }); /* lid up */
  K.add('box', 0, china, [0.66, 0.5, 0.34], [0, 0.18, -0.38]); K.add('box', 0, china, [0.7, 0.06, 0.38], [0, 0.45, -0.38]); /* cistern */
  K.add('box', 0, silver, [0.04, 0.04, 0.14], [0.36, 0.34, -0.26], { rz: -0.4 }); K.add('ball', 0, silver, [0.05, 0.05, 0.05], [0.37, 0.36, -0.2]);
  K.add('limb', 0, ink, [0.1, 0.12, 0.1], [0, 0.46, 0.1]);
  for (let i = 0; i < 8; i++) { const k = i / 7, y = 0.0 - sin(k * PI) * 0.12, z = -0.55 - k * 1.3; K.add('tube6', 0, silver, [0.16, 0.2, 0.16], [0, y + 0.1, z], { rx: PI / 2 - cos(k * PI) * 0.35 }); } /* the drain-pipe boom with a U-bend */
  K.add('tube6', 0, S('stripe'), [0.2, 0.06, 0.2], [0, 0.12, -1.55], { rx: PI / 2 });
  K.add('dome', 0, red, [0.36, 0.28, 0.36], [0, 0.42, -1.86], { rz: 0 }); K.add('limb', 0, 0x8a5a2a, [0.05, 0.3, 0.05], [0, 0.24, -1.86]); /* plunger fin */
  K.add('slab', 0, S('belly'), [1.5, 0.05, 0.16], [0, -0.12, 0.12], { sculpt: (v) => { v.y -= abs(v.x) * 0.5; } });
  sym(K, 'tube', china, [0.24, 0.5, 0.24], [0.72, -0.24, 0.12], { rx: PI / 2 }); sym(K, 'disc', 0xb89a6a, [0.1, 0.52, 0.1], [0.72, -0.24, 0.12], { rx: PI / 2 }); /* toilet rolls */
  sym(K, 'disc', S('tip'), [0.06, 0.02, 0.06], [0.72, -0.24, 0.38], { rx: PI / 2, glow: 1 });
  skids(K, silver); }
/* FLURRY: a snowman that flies. The cabin is a big snowball, its head sits in front with coal eyes, a carrot nose and a coal
   smile, a top hat is the engine (the rotor comes out of it), a red scarf round the neck, stick arms with mittens hold the
   rocket pods, the tail is a candy cane with a holly-leaf fin */
function snowHeli(K) { const snow = 0xf6f8fc, coal = 0x1a1a1e, carrot = 0xff8a2a, wood = 0x6a4a2a, holly = 0x2a8a3a;
  const lump = (v) => { const k = 1 + 0.05 * sin(v.x * 23 + v.y * 11) * sin(v.z * 17); v.x *= k; v.y *= k; v.z *= k; };
  K.add('ball', 0, snow, [0.96, 0.86, 0.96], [0, -0.04, 0.0], { sculpt: lump, tint: (v) => 0.82 + 0.25 * max(0, v.y) });
  K.add('ball', 0, snow, [0.6, 0.56, 0.58], [0, 0.18, 0.62], { sculpt: lump, tint: (v) => 0.82 + 0.25 * max(0, v.y) });
  sym(K, 'ball', coal, [0.07, 0.08, 0.05], [0.12, 0.28, 0.89]); K.add('cone', 0, carrot, [0.1, 0.34, 0.1], [0, 0.2, 1.04], { rx: PI / 2, sculpt: (v) => { v.y += v.x * 0; } });
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.3; K.add('ball', 0, coal, [0.04, 0.04, 0.04], [sin(a) * 0.17, 0.06 - cos(a) * 0.05 + 0.04, 0.88 - abs(a) * 0.06]); }
  K.add('tube', 0, S('body'), [0.62, 0.12, 0.62], [0, 0.0, 0.42], { rx: 0.7 }); K.add('box', 0, S('body'), [0.14, 0.42, 0.06], [0.22, -0.12, 0.66], { rz: 0.2 }); /* scarf */
  K.add('disc', 0, coal, [0.66, 0.04, 0.66], [0, 0.38, 0.02]); K.add('tube', 0, coal, [0.42, 0.34, 0.42], [0, 0.55, 0.06]); K.add('tube', 0, S('body'), [0.43, 0.07, 0.43], [0, 0.45, 0.06]); /* top hat */
  K.add('ball', 0, S('glass'), [0.3, 0.2, 0.1], [0.3, 0.06, 0.38], { ry: 0.8, tint: (v) => 0.6 + max(0, v.y) }); K.add('ball', 0, S('glass'), [0.3, 0.2, 0.1], [-0.3, 0.06, 0.38], { ry: -0.8, tint: (v) => 0.6 + max(0, v.y) }); /* round side windows */
  for (let i = 0; i < 7; i++) K.add('tube6', 0, i % 2 ? S('body') : snow, [0.15, 0.2, 0.15], [0, 0.1, -0.5 - i * 0.18], { rx: PI / 2 }); /* candy-cane tail */
  for (let i = 0; i < 4; i++) { const a = i / 3 * PI; K.add('tube6', 0, i % 2 ? S('body') : snow, [0.15, 0.14, 0.15], [0, 0.18 + sin(a) * 0.14, -1.78 - (1 - cos(a)) * 0.0 + cos(a) * 0.12], { rx: PI / 2 - a }); }
  const hl = new THREE.Shape(); hl.moveTo(0, 0); hl.lineTo(0.1, 0.08); hl.lineTo(0.18, 0.04); hl.lineTo(0.2, 0.16); hl.lineTo(0.3, 0.18); hl.lineTo(0.22, 0.28); hl.lineTo(0.26, 0.4); hl.lineTo(0, 0.48); hl.lineTo(-0.26, 0.4); hl.lineTo(-0.22, 0.28); hl.lineTo(-0.3, 0.18); hl.lineTo(-0.2, 0.16); hl.lineTo(-0.18, 0.04); hl.lineTo(-0.1, 0.08); hl.closePath();
  K.add(once('hollyV', () => { const g = flatShape(hl, 0.03, 0.008); g.rotateX(PI / 2); g.rotateY(PI / 2); return g; }), 0, holly, [1, 1, 1], [0, 0.3, -1.9]); for (const [y, z] of [[0.34, -1.82], [0.3, -1.76], [0.38, -1.76]]) K.add('ball', 0, 0xd8202a, [0.06, 0.06, 0.06], [0.03, y, z], { glow: 0.3 });
  for (const s of [-1, 1]) { strut(K, 'limb', wood, 0.05, [s * 0.42, 0.0, 0.1], [s * 0.72, -0.12, 0.12]); strut(K, 'limb', wood, 0.03, [s * 0.6, -0.05, 0.11], [s * 0.66, 0.1, 0.2]); }
  sym(K, 'ball', S('body'), [0.26, 0.24, 0.4], [0.72, -0.24, 0.12]); sym(K, 'ball', S('body'), [0.1, 0.12, 0.1], [0.84, -0.18, 0.2]); sym(K, 'disc', snow, [0.27, 0.05, 0.27], [0.72, -0.24, -0.05], { rx: PI / 2 }); /* mittens */
  sym(K, 'disc', S('tip'), [0.06, 0.02, 0.06], [0.72, -0.24, 0.32], { rx: PI / 2, glow: 1 });
  skids(K, wood); }
/* SCORCHER: a heli on fire. The cabin is a lump of cooling lava rock with glowing cracks, flames licking up its back,
   two horns, an amber canopy like a glowing eye, a tail of flame tongues ending in a flame fin, fireball rocket pods */
function fireHeli(K) { const ink = 0x140806, hot = 0xff6a1a, gold = 0xffd24a;
  K.add('tube', 0, S('belly'), [0.7, 1.6, 0.62], [0, 0.0, 0.14], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = (ty < 0.3 ? 0.55 + ty / 0.3 * 0.45 : ty < 0.72 ? 1 : 1 - ((ty - 0.72) / 0.28) ** 2 * 0.4) * (1 + 0.1 * sin(v.x * 19 + ty * 13) * sin(v.z * 15)); v.x *= r; v.z *= r * (v.z > 0 ? 0.82 : 1); } });
  for (let i = 0; i < 10; i++) { const a = i * 2.4, y = -0.1 + (i % 3) * 0.12, z = 0.6 - i * 0.12; K.add('box', 0, S('stripe'), [0.02, 0.03, 0.22], [sin(a) * 0.33, y, z], { ry: (i % 2 ? 0.6 : -0.6), glow: 1 }); } /* cracks */
  K.add('ball', 0, S('glass'), [0.5, 0.4, 0.56], [0, 0.06, 0.74], { glow: 0.45, tint: (v) => 0.7 + 0.8 * max(0, v.y) });
  K.add('box', 0, ink, [0.5, 0.06, 0.08], [0, 0.24, 0.84], { rx: -0.5 }); /* a heavy brow over the canopy */
  sym(K, 'spike', 0x3a2a20, [0.1, 0.34, 0.1], [0.22, 0.42, 0.5], { rz: -0.5, rx: -0.3 });
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.09, h = 0.28 + (3 - abs(i - 3)) * 0.07; K.add('spike', 0, i % 2 ? gold : S('fin'), [0.12, h, 0.08], [x, 0.3 + h / 2 - 0.05, -0.2 - abs(i - 3) * 0.04], { rx: -0.4, glow: 1 }); } /* flames up its back */
  K.add('limb', 0, ink, [0.1, 0.16, 0.1], [0, 0.44, 0.1]);
  for (let i = 0; i < 8; i++) { const k = i / 7; K.add('cone', 0, i % 2 ? S('fin') : S('body'), [0.24 - k * 0.12, 0.3, 0.24 - k * 0.12], [sin(k * 9) * 0.04, 0.12 + sin(k * 7) * 0.03, -0.5 - k * 1.25], { rx: -PI / 2, glow: 0.5 + k * 0.5 }); } /* flame tail */
  const fl = new THREE.Shape(); fl.moveTo(0, 0); fl.quadraticCurveTo(0.2, 0.15, 0.12, 0.45); fl.quadraticCurveTo(0.06, 0.3, 0.02, 0.6); fl.quadraticCurveTo(-0.04, 0.36, -0.12, 0.5); fl.quadraticCurveTo(-0.18, 0.2, 0, 0);
  K.add(once('flameV', () => { const g = flatShape(fl, 0.04, 0.01); g.rotateX(PI / 2); g.rotateY(PI / 2); return g; }), 0, gold, [1, 1, 1], [0, 0.2, -1.88], { glow: 1 });
  K.add('slab', 0, S('belly'), [1.6, 0.07, 0.3], [0, -0.1, 0.1], { sculpt: (v) => { v.y -= abs(v.x) * 0.5; v.z *= 1 - abs(v.x) * 0.5; } });
  sym(K, 'ball', hot, [0.28, 0.28, 0.32], [0.72, -0.24, 0.12], { glow: 0.7, sculpt: (v) => { const k = 1 + 0.15 * sin(v.x * 30) * sin(v.y * 30); v.x *= k; v.y *= k; } }); sym(K, 'cone', gold, [0.16, 0.36, 0.16], [0.72, -0.24, -0.15], { rx: -PI / 2, glow: 1 }); /* fireball pods */
  skids(K, ink); }
/* CHOMP COPTER: a hammerhead shark. The cabin is the shark's body, the hammer reaches out at the front with an eye on each
   end and a toothy grin under it, gills, a small dorsal fin under the rotor, pectoral fins for stub wings, and the
   boom tapers into the shark's tail with a crescent fin */
function sharkHeli(K) { const white = 0xf4f4f0, ink = 0x14181c, gum = 0x8a2a3a;
  K.add('tube', 0, S('body'), [0.62, 1.7, 0.56], [0, 0.0, 0.1], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5, r = ty < 0.3 ? 0.5 + ty / 0.3 * 0.5 : ty < 0.7 ? 1 : 1 - ((ty - 0.7) / 0.3) ** 1.5 * 0.45; v.x *= r; v.z *= r * (v.z > 0 ? 0.85 : 1); } });
  K.add('tube', 0, S('belly'), [0.48, 1.3, 0.24], [0, -0.16, 0.12], { rx: PI / 2, sculpt: (v) => { const k = 0.55 + 0.45 * sin((v.y + 0.5) * PI); v.x *= k; v.z *= k; } });
  K.add('slab', 0, S('body'), [1.1, 0.16, 0.3], [0, 0.04, 0.92], { sculpt: (v) => { v.z *= 1 - abs(v.x) * 0.4; v.z -= v.x * v.x * 0.5; } }); /* the hammer */
  sym(K, 'ball', white, [0.12, 0.12, 0.1], [0.56, 0.06, 0.86], { glow: 0.3 }); sym(K, 'ball', ink, [0.06, 0.07, 0.05], [0.6, 0.06, 0.86]); sym(K, 'box', S('dark'), [0.16, 0.04, 0.1], [0.54, 0.14, 0.88], { rz: -0.35 });
  K.add('box', 0, gum, [0.36, 0.08, 0.1], [0, -0.1, 0.86]); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.06; K.add('spike', 0, white, [0.04, 0.08, 0.04], [x, -0.07, 0.9], { rx: PI }); K.add('spike', 0, white, [0.04, 0.07, 0.04], [x, -0.13, 0.89]); }
  K.add('dome', 0, S('glass'), [0.36, 0.24, 0.42], [0, 0.18, 0.55], { tint: (v) => 0.6 + max(0, v.y) }); K.add('box', 0, 0xffffff, [0.04, 0.012, 0.12], [0.06, 0.28, 0.58], { glow: 0.6 });
  for (let i = 0; i < 4; i++) sym(K, 'box', S('dark', 0.8), [0.02, 0.2 - i * 0.02, 0.03], [0.3, 0.0, 0.42 - i * 0.07], { rz: -0.15 }); /* gills */
  K.add('fin', 0, S('fin'), [0.06, 0.26, 0.4], [0, 0.32, -0.25], { sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.7 * hy) - hy * 0.16; } });
  K.add('limb', 0, ink, [0.1, 0.16, 0.1], [0, 0.44, 0.1]);
  K.add('tube', 0, S('body'), [0.3, 1.3, 0.3], [0, 0.1, -1.18], { rx: PI / 2, sculpt: (v) => { const ty = v.y + 0.5; const r = 0.35 + ty * 0.65; v.x *= r; v.z *= r; v.x += sin(ty * 3) * 0.04; } });
  K.add('fin', 0, S('fin'), [0.06, 0.6, 0.36], [0, 0.4, -1.84], { sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.7 * hy) - hy * 0.3; } }); K.add('fin', 0, S('fin'), [0.06, 0.32, 0.28], [0, -0.1, -1.82], { rx: PI, sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.7 * hy) + hy * 0.18; } });
  const pec = new THREE.Shape(); pec.moveTo(0.18, -0.16); pec.quadraticCurveTo(0.6, -0.16, 0.95, 0.22); pec.quadraticCurveTo(0.6, 0.12, 0.18, 0.16); pec.closePath();
  for (const m of [false, true]) K.add(once('hpec' + m, () => flatShape(pec, 0.06, 0.012, m)), 0, S('fin'), [1, 1, 1], [0, -0.14, 0.12], { sculpt: (v) => { v.y -= abs(v.x) * 0.25; } });
  sym(K, 'tube', S('dark'), [0.18, 0.56, 0.18], [0.72, -0.3, 0.12], { rx: PI / 2 }); sym(K, 'disc', S('tip'), [0.08, 0.02, 0.08], [0.72, -0.3, 0.41], { rx: PI / 2, glow: 1 });
  skids(K); }

/* ---------- saucers with a hull of their own (the skin's dome, pilot and rim stay; the hull's shape and its detail change).
   prof: the hull's outline (still a lathe, so the game finds it); hull: its colour when the theme needs one; detail(K): the
   parts built into one mesh in fixed colours (glow works) ---------- */
/* a real ring (a torus lying flat, radius 1), for kit.add with a scale */
const torG = (r) => once('tor' + r, () => { const g = new THREE.TorusGeometry(1, r, 5, 28).toNonIndexed(); g.rotateX(PI / 2); for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a); return g; });
const ring = (n, f) => { for (let i = 0; i < n; i++) f(i / n * 2 * PI, i); };
const SAUCER_BESPOKE = {
  /* SNOW GLOBE: the hull is the globe's wooden base, a stepped plinth with gold trim, a plaque at the front, brass feet */
  christmas: { hull: 0x6a3a1e, prof: [[0, -0.4], [1.42, -0.4], [1.5, -0.34], [1.52, -0.14], [1.86, -0.1], [2.0, -0.04], [2.04, 0.04], [1.96, 0.12], [1.5, 0.18], [1.3, 0.24], [1.24, 0.34], [0, 0.36]],
    detail(K) { const gold = 0xe8b84a; K.add(torG(0.025), 0, gold, [2.03, 2.03, 2.03], [0, 0.04, 0]);
      K.add('disc', 0, gold, [2.56, 0.04, 2.56], [0, 0.35, 0]); K.add('disc', 0, gold, [3.06, 0.04, 3.06], [0, -0.13, 0]);
      K.add('box', 0, gold, [0.5, 0.18, 0.04], [0, 0.02, 2.0], { rx: -0.3 }); K.add('box', 0, 0x3a2010, [0.4, 0.04, 0.03], [0, 0.03, 2.02], { rx: -0.3 });
      ring(4, (a) => K.add('ball', 0, gold, [0.26, 0.18, 0.26], [sin(a + PI / 4) * 1.2, -0.44, cos(a + PI / 4) * 1.2])); } },
  /* SEWER SAUCER: a manhole cover that took off: a flat heavy disc, rivets round the rim, a grid of raised bars on top,
     rusty pipes sticking out underneath dripping slime */
  poo: { prof: [[0, -0.28], [1.9, -0.28], [2.02, -0.18], [2.06, 0.04], [1.96, 0.14], [1.0, 0.2], [0.9, 0.3], [0, 0.32]],
    detail(K) { const iron = 0x3a3a34, rust = 0x8a4a22, slime = 0x9dff3a;
      ring(24, (a) => K.add('ball', 0, iron, [0.09, 0.06, 0.09], [sin(a) * 1.94, 0.15, cos(a) * 1.94]));
      for (let i = -2; i <= 2; i++) { if (!i) continue; const x = i * 0.36, L = 2 * sqrt(max(0.1, 1.75 * 1.75 - x * x)); K.add('box', 0, iron, [0.06, 0.05, L], [x, 0.2, 0]); K.add('box', 0, iron, [L, 0.05, 0.06], [0, 0.2, x]); }
      for (const [a, l] of [[0.4, 0.5], [2.3, 0.4], [4.2, 0.6]]) { const x = sin(a) * 1.1, z = cos(a) * 1.1; strut(K, 'tube6', rust, 0.16, [x, -0.3, z], [x * 1.25, -0.3 - l, z * 1.25]); K.add('tube6', 0, rust, [0.2, 0.06, 0.2], [x * 1.25, -0.3 - l, z * 1.25]);
        K.add('spike', 0, slime, [0.1, 0.3, 0.1], [x * 1.25, -0.48 - l, z * 1.25], { rx: PI, glow: 0.8 }); } } },
  /* EMBER SAUCER: a chunk of lava rock: lumps of rock round the rim with glowing cracks between, lava dripping off below */
  fire: { detail(K) { const rock = 0x2a1a14, hot = 0xff6a14, gold = 0xffd24a;
      ring(14, (a, i) => { const r = 1.86; K.add('ico1', 0, rock, [0.42 + (i % 3) * 0.08, 0.26, 0.36], [sin(a) * r, 0.06 + (i % 2) * 0.04, cos(a) * r], { ry: a + i }); K.add('box', 0, i % 2 ? hot : gold, [0.03, 0.2, 0.06], [sin(a + 0.22) * (r + 0.05), 0.08, cos(a + 0.22) * (r + 0.05)], { ry: a, glow: 1 }); });
      ring(10, (a, i) => { const r = 1.25 + (i % 3) * 0.2; K.add('box', 0, hot, [0.04, 0.02, 0.36], [sin(a) * r, hullY(r) + 0.02, cos(a) * r], { ry: a + 0.4, glow: 1 }); });
      ring(8, (a, i) => { const r = 1.5, l = 0.2 + (i % 3) * 0.12; K.add('spike', 0, i % 2 ? hot : gold, [0.1, l, 0.1], [sin(a) * r, hullYb(r) - l / 2, cos(a) * r], { rx: PI, glow: 1 }); }); } },
  /* ACID SAUCER: a leaking toxic drum: hazard stripes round the rim, barrel hoops, goo dripping off the edge, vent pipes */
  acid: { prof: [[0, -0.36], [1.6, -0.36], [1.7, -0.3], [1.72, 0.18], [1.62, 0.24], [1.0, 0.28], [0.9, 0.36], [0, 0.38]],
    detail(K) { const yel = 0xd8c81a, ink = 0x14140e, goo = 0x7dff3a;
      ring(20, (a, i) => K.add('box', 0, i % 2 ? ink : yel, [0.55, 0.16, 0.04], [sin(a) * 1.73, 0.08, cos(a) * 1.73], { ry: a, rz: 0.5 }));
      for (const y of [-0.22, 0.2]) K.add(torG(0.025), 0, ink, [1.74, 1.74, 1.74], [0, y, 0]);
      ring(9, (a, i) => { const l = 0.2 + (i % 4) * 0.1; K.add('spike', 0, goo, [0.12, l, 0.12], [sin(a) * 1.7, -0.36 - l / 2, cos(a) * 1.7], { rx: PI, glow: 0.8 }); K.add('ball', 0, goo, [0.12, 0.1, 0.12], [sin(a) * 1.7, -0.32, cos(a) * 1.7], { glow: 0.8 }); });
      for (const a of [0.8, 3.9]) { strut(K, 'tube6', ink, 0.12, [sin(a) * 1.3, 0.26, cos(a) * 1.3], [sin(a) * 1.4, 0.7, cos(a) * 1.4]); K.add('ball', 0, goo, [0.14, 0.14, 0.14], [sin(a) * 1.4, 0.78, cos(a) * 1.4], { glow: 1 }); } } },
  /* EGGSHIP: the hull is the broken bottom half of a giant egg: a jagged cracked edge stands up round the dome, painted spots */
  easter: { detail(K) { const shell = 0xfaf4ea;
      ring(16, (a, i) => { const r = 0.95, h = 0.3 + (i % 3) * 0.12; K.add('tri', 0, shell, [0.4, h, 0.05], [sin(a) * r, 0.34 + h / 2, cos(a) * r], { ry: a }); });
      K.add('tube6', 0, shell, [2.0, 0.08, 2.0], [0, 0.36, 0]);
      ring(10, (a, i) => { const r = 1.4 + (i % 2) * 0.25; K.add('disc', 0, [0xff9ad8, 0x9ae8d0, 0xfff09a][i % 3], [0.24, 0.03, 0.24], [sin(a) * r, hullY(r) + 0.01, cos(a) * r], { rx: -0.2 * cos(a), rz: 0.2 * sin(a) }); }); } },
  /* LIBERTY SAUCER: a crown of rays round the dome and white stars round the rim */
  july4: { detail(K) { const gold = 0xe8c84a, white = 0xffffff;
      ring(7, (a) => K.add('spike', 0, gold, [0.16, 0.7, 0.16], [sin(a) * 0.9, 0.62, cos(a) * 0.9], { rx: 0.5 * cos(a), rz: -0.5 * sin(a) }));
      K.add('tube6', 0, gold, [1.9, 0.1, 1.9], [0, 0.38, 0]);
      ring(10, (a) => { for (let k = 0; k < 5; k++) { const b = k / 5 * 2 * PI; K.add('tri', 0, white, [0.09, 0.14, 0.03], [sin(a) * 1.55 + sin(b) * 0.06 * cos(a), hullY(1.55) + 0.04 + cos(b) * 0.06, cos(a) * 1.55 - sin(b) * 0.06 * sin(a)], { ry: a, rz: -b }); } }); } },
  /* FISHBOWL: gravel and waving weed round the bowl's foot, a treasure chest, little shells */
  shark: { detail(K) { const weed = 0x2a9a4a;
      ring(30, (a, i) => K.add('ball', 0, [0xd8b07a, 0x8a6a4a, 0xf4e8d0, 0x5a8ab0][i % 4], [0.14, 0.09, 0.14], [sin(a) * (1.0 + (i % 3) * 0.1), 0.36, cos(a) * (1.0 + (i % 3) * 0.1)]));
      ring(5, (a, i) => K.add('fin', 0, weed, [0.04, 0.5 + (i % 2) * 0.2, 0.14], [sin(a) * 1.15, 0.6, cos(a) * 1.15], { ry: a, sculpt: (v) => { v.z += sin((v.y + 0.5) * 7) * 0.5; } }));
      K.add('box', 0, 0x8a5a2a, [0.26, 0.16, 0.18], [0.7, 0.46, -0.9], { ry: 0.6 }); K.add('box', 0, 0xe8b84a, [0.27, 0.03, 0.19], [0.7, 0.5, -0.9], { ry: 0.6 }); } },
};
export const saucerBespoke = (key) => !!SAUCER_BESPOKE[key];

/* ---------- Longshanks bodies of their own: parts built onto the shell (an egg of radii sh round (0, 0.8, 0) in the head) ---------- */
const onShell = (sh, th, ph, out = 1) => [sin(th) * cos(ph) * sh[0] * out, 0.8 + sin(ph) * sh[1] * out, cos(th) * cos(ph) * sh[2] * out];
const WALKER_BESPOKE = {
  /* SHARK STILTS: a jaw of teeth across the front, gills, angry brows, a tail fin out the back */
  shark: (K, sh) => { const white = 0xf4f4f0, gum = 0x8a2a3a, ink = 0x14203a;
    for (let i = 0; i < 9; i++) { const th = (i - 4) * 0.17, p = onShell(sh, th, -0.32, 1.0); K.add('box', 0, gum, [0.16, 0.08, 0.06], [p[0], p[1] + 0.02, p[2]], { ry: th }); K.add('spike', 0, white, [0.07, 0.14, 0.05], [p[0], p[1] - 0.02, p[2] + 0.01], { rx: PI, ry: th }); K.add('spike', 0, white, [0.06, 0.12, 0.05], [p[0] * 0.98, p[1] - 0.16, p[2] * 0.98], { ry: th }); }
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const p = onShell(sh, s * (1.25 + i * 0.16), 0.0, 1.01); K.add('box', 0, ink, [0.03, 0.26, 0.05], p, { ry: s * (1.25 + i * 0.16), rx: 0.15 }); }
      const e = onShell(sh, s * 0.45, 0.3, 1.0); K.add('box', 0, ink, [0.24, 0.06, 0.08], [e[0], e[1] + 0.1, e[2]], { ry: s * 0.45, rz: -s * 0.4 }); }
    K.add('fin', 0, 0x2a6ad8, [0.07, 0.6, 0.4], [0, 0.6, -sh[2] - 0.22], { rx: -PI / 2 + 0.4, sculpt: (v) => { const hy = v.y + 0.5; v.z = v.z * (1 - 0.6 * hy) + hy * 0.2; } }); K.add('fin', 0, 0x2a6ad8, [0.07, 0.4, 0.3], [0, 0.95, -sh[2] - 0.18], { rx: -0.6 }); },
  /* LAVA LEGS: slabs of cooling rock on the shell with glowing seams between, a smoking vent on top with flames */
  fire: (K, sh) => { const rock = 0x2a1a14, hot = 0xff6a14, gold = 0xffd24a;
    for (let i = 0; i < 16; i++) { const th = i * 2.4, ph = -0.5 + ((i * 0.37) % 1) * 1.2, p = onShell(sh, th, ph, 1.02); K.add('ico1', 0, rock, [0.36, 0.22, 0.3], p, { ry: th, rx: -ph }); const q = onShell(sh, th + 0.3, ph + 0.1, 1.03); K.add('box', 0, hot, [0.03, 0.03, 0.26], q, { ry: th + 1.2, glow: 1 }); }
    K.add('tube6', 0, rock, [0.34, 0.2, 0.34], [0, 0.8 + sh[1] * 0.96, -0.25], { taper: [1, 0.7] }); for (let i = 0; i < 5; i++) K.add('spike', 0, i % 2 ? gold : hot, [0.1, 0.24 + (i % 3) * 0.08, 0.08], [(i - 2) * 0.05, 0.8 + sh[1] + 0.14, -0.25 + (i % 2) * 0.05], { glow: 1 }); },
  /* SEWER STILTS: a manhole lid worn like a hat, rivets round the waist, pipes out the back dripping slime */
  poo: (K, sh) => { const iron = 0x3a3a34, rust = 0x8a4a22, slime = 0x9dff3a;
    const bk = onShell(sh, PI, 0.15, 1.04); K.add('disc', 0, iron, [1.2, 0.1, 1.2], bk, { rx: PI / 2 - 0.15 }); for (let i = -2; i <= 2; i++) { K.add('box', 0, 0x24241e, [0.04, 0.9 - abs(i) * 0.15, 0.04], [bk[0] + i * 0.2, bk[1], bk[2] - 0.06], { rx: -0.15 }); K.add('box', 0, 0x24241e, [0.9 - abs(i) * 0.15, 0.04, 0.04], [bk[0], bk[1] + i * 0.2, bk[2] - 0.06 + i * 0.03], { rx: -0.15 }); } /* the manhole lid, worn on its back like a shell */
    for (let i = 0; i < 18; i++) K.add('ball', 0, iron, [0.08, 0.08, 0.08], onShell(sh, i / 18 * 2 * PI, -0.2, 1.0));
    for (let i = 0; i < 5; i++) { const p = onShell(sh, (i - 2) * 0.16, -0.45, 1.0); K.add('box', 0, 0x14140e, [0.05, 0.3, 0.06], p, { ry: (i - 2) * 0.16, rx: 0.4 }); } { const p = onShell(sh, 0, -0.45, 0.99); K.add('box', 0, iron, [0.9, 0.06, 0.08], [p[0], p[1] + 0.15, p[2]]); K.add('box', 0, iron, [0.9, 0.06, 0.08], [p[0], p[1] - 0.15, p[2] - 0.08]); K.add('spike', 0, slime, [0.08, 0.3, 0.08], [0.1, p[1] - 0.35, p[2]], { rx: PI, glow: 0.8 }); } /* a drain grate for a mouth, slime running out */
    for (const s of [-1, 1]) { const a = onShell(sh, PI + s * 0.5, 0.1, 0.9), b = [a[0] * 1.5, a[1] - 0.1, a[2] * 1.4]; strut(K, 'tube6', rust, 0.14, a, b); K.add('tube6', 0, rust, [0.18, 0.06, 0.18], b, { rz: s * 1.2 }); K.add('spike', 0, slime, [0.08, 0.26, 0.08], [b[0], b[1] - 0.18, b[2]], { rx: PI, glow: 0.8 }); } },
  /* ACID STILTS: barrel hoops round the body, a hazard trefoil on the front, goo dripping off the skirt */
  acid: (K, sh) => { const ink = 0x0a0c08, yel = 0xd8c81a, goo = 0xb8ff1a;
    for (const ph of [-0.45, 0.0, 0.45]) { const r = cos(ph); K.add(torG(0.05), 0, ink, [sh[0] * r + 0.03, 0.8, sh[2] * r + 0.03], [0, 0.8 + sin(ph) * sh[1], 0]); }
    const f = onShell(sh, 0, 0.22, 1.02); K.add('disc', 0, yel, [0.4, 0.02, 0.4], f, { rx: PI / 2 - 0.2 }); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; K.add('tri', 0, ink, [0.13, 0.13, 0.02], [f[0] + sin(a) * 0.09, f[1] + cos(a) * 0.09, f[2] + 0.02], { rz: -a + PI }); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, l = 0.16 + (i % 3) * 0.1; K.add('spike', 0, goo, [0.08, l, 0.08], [sin(a) * 0.9, -0.12 - l / 2, cos(a) * 0.9], { rx: PI, glow: 0.8 }); } },
  /* EGG LEGS: the egg has cracked open at the top: a jagged edge of shell round the dome */
  easter: (K, sh) => { const shell = 0xfaf4ea; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, h = 0.16 + (i % 3) * 0.09, p = onShell(sh, a, 1.0, 1.0); K.add('tri', 0, shell, [0.22, h, 0.04], [p[0], p[1] + h / 2, p[2]], { ry: a, rx: -0.3 }); } },
  /* LIBERTY LEGS: a crown of rays round the top */
  july4: (K, sh) => { const gold = 0xe8c84a; K.add('tube6', 0, gold, [1.1, 0.08, 1.1], [0, 0.8 + sh[1] * 0.86, 0]); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.4, p = onShell(sh, a, 1.05, 0.98); K.add('spike', 0, gold, [0.12, 0.5, 0.12], [p[0], p[1] + 0.2, p[2]], { rx: 0.5 * cos(a), rz: -0.5 * sin(a) }); } },
};
export function walkerBespoke(head, key, sh) { const B = WALKER_BESPOKE[key]; if (!B) return null; const old = head.getObjectByName('v2wbody'); if (old) old.parent.remove(old);
  const m = new THREE.Mesh(once('wb:' + key + sh.join(','), () => { const K = kit(); B(K, sh); return K.build(); }), vMat({})); m.name = 'v2wbody'; head.add(m); return m; }

/* ---------- every other skin on the bomber and the heli: the base shape in the skin's paint, plus its theme's own parts,
   built round a few anchor points so one theme fits both (nose, top, tail, tail top, wing tips, belly, size). On the heli
   nothing goes above the rotor. One merged mesh per craft and skin ('v2theme'); fixed colours, glow where it should. ---------- */
const ANCHOR = {
  bomber: { nose: [0, 0.04, 1.2], top: [0, 0.38, 0.5], tail: [0, 0.22, -1.3], fin: [0, 0.74, -1.25], tip: [1.72, 0.16, 0.05], belly: [0, -0.34, 0.1], eng: [0.9, 0, 0.3], r: 0.27, s: 1, low: 9 },
  heli: { nose: [0, 0.02, 1.03], top: [0, 0.4, -0.25], tail: [0, 0.14, -1.7], fin: [0, 0.62, -1.95], tip: [0.86, -0.24, 0.12], belly: [0, -0.36, 0.15], eng: [0.72, -0.24, 0.12], r: 0.33, s: 0.85, low: 0.42 } };
const add3 = (p, x = 0, y = 0, z = 0) => [p[0] + x, p[1] + y, p[2] + z];
const mir = (p) => [-p[0], p[1], p[2]];
const THEMES = {
  july4: (K, A) => { const gold = 0xffd24a, R = 0xd8182a, W = 0xffffff, B = 0x2a3ad8;
    for (let k = 0; k < 5; k++) { const b = k / 5 * 2 * PI; K.add('spike', 0, gold, [0.08 * A.s, 0.16 * A.s, 0.04], add3(A.nose, sin(b) * 0.08 * A.s, cos(b) * 0.08 * A.s, 0.04), { rz: -b, glow: 0.4 }); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = [s * (A.tip[0] * (0.45 + i * 0.16)), A.tip[1] - 0.18, A.tip[2] - 0.05]; K.add('tube', 0, [R, W, B][i], [0.09, 0.42, 0.09], p, { rx: PI / 2 }); K.add('cone', 0, [B, R, W][i], [0.1, 0.14, 0.1], add3(p, 0, 0, 0.28), { rx: PI / 2 }); }
    for (const [i, c] of [[-1, R], [0, W], [1, B]]) K.add('slab', 0, c, [0.08, 0.02, 0.9], add3(A.tail, i * 0.1, 0, -0.45), { sculpt: (v) => { v.x += sin(v.z * 9 + i) * 0.4; } }); },
  clown: (K, A) => { const red = 0xff2a3a, hair = 0xff8a1a, cols = [0xff3a5a, 0xffd24a, 0x3ad0ff, 0x7dff3a, 0xb07aff];
    K.add('ball', 0, red, [0.26 * A.s, 0.26 * A.s, 0.26 * A.s], add3(A.nose, 0, 0, 0.08), { glow: 0.2 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; K.add('cone', 0, cols[i % 5], [0.16 * A.s, 0.14 * A.s, 0.06], add3(A.top, sin(a) * A.r * 1.2, -0.14 + cos(a) * 0.06, -0.3 + cos(a) * A.r * 0.4), { rx: PI / 2 * 0, rz: -a }); } /* ruffle */
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.add('ball', 0, hair, [0.13 * A.s, 0.12 * A.s, 0.13 * A.s], [s * (A.r + 0.06 + (i % 2) * 0.06), A.top[1] - 0.08 + (i >> 1) * 0.09, A.top[2] - 0.2 - (i % 2) * 0.08]);
    for (const s of [-1, 1]) { K.add('gourd', 0, red, [0.22 * A.s, 0.14 * A.s, 0.46 * A.s], [s * 0.3, A.belly[1] - 0.12, A.belly[2] + 0.12]); K.add('limb', 0, 0xf4f4f4, [0.04, 0.2, 0.04], [s * 0.3, A.belly[1] + 0.02, A.belly[2]]); } /* big shoes for wheels */
    K.add('ball', 0, 0xffd24a, [0.12 * A.s, 0.12 * A.s, 0.12 * A.s], add3(A.fin, 0, 0.06, 0)); },
  zombie: (K, A) => { const skin = 0x7aa05a, bone = 0xe8e2c8, ink = 0x1a1a14, blood = 0x6a1a14;
    for (let i = 0; i < 6; i++) { const z = A.top[2] - 0.2 - i * 0.18; K.add('box', 0, ink, [0.02, 0.02, 0.18], [0, A.top[1] - 0.06, z]); K.add('box', 0, ink, [0.14, 0.015, 0.02], [0, A.top[1] - 0.05, z + 0.04]); } /* stitches along the back */
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.add('tube6', 0, bone, [0.04, 0.3 * A.s, 0.04], [s * (A.r + 0.01), 0.0, A.top[2] - 0.25 - i * 0.14], { rz: s * 0.4, rx: 0.2 }); /* ribs showing */
    strut(K, 'limb', skin, 0.08 * A.s, [A.tip[0] * 0.6, A.tip[1] - 0.05, A.tip[2]], [A.tip[0] * 0.62, A.tip[1] - 0.55 * A.s, A.tip[2] - 0.1]); K.add('ball', 0, skin, [0.13 * A.s, 0.1, 0.13 * A.s], [A.tip[0] * 0.62, A.tip[1] - 0.6 * A.s, A.tip[2] - 0.1]); /* a dangling arm */
    for (const [x, z] of [[0.12, 0.2], [-0.1, -0.3]]) K.add('disc', 0, blood, [0.1, 0.02, 0.14], [x, A.top[1] - 0.04, A.top[2] + z]);
    K.add('ball', 0, 0xf4f4ea, [0.12 * A.s, 0.12 * A.s, 0.12 * A.s], add3(A.nose, 0.12, 0.12, -0.06)); K.add('ball', 0, ink, [0.05, 0.05, 0.03], add3(A.nose, 0.13, 0.13, 0.0)); },
  ghost: (K, A) => { const sheet = 0xf4f6ff, ink = 0x1a1a24;
    for (let i = -2; i <= 2; i++) K.add('fin', 0, sheet, [0.05, 0.3 * A.s, 0.9], add3(A.tail, i * 0.12, 0, -0.35), { rz: PI / 2, sculpt: (v) => { v.x += sin(v.z * 8 + i) * 0.8; v.y *= 1 - (v.z + 0.5) * 0.6; } }); /* sheet trails */
    for (const s of [-1, 1]) K.add('ball', 0, ink, [0.1 * A.s, 0.16 * A.s, 0.05], add3(A.nose, s * 0.11 * A.s, 0.12 * A.s, -0.04)); K.add('ball', 0, ink, [0.08 * A.s, 0.11 * A.s, 0.05], add3(A.nose, 0, -0.06, -0.02));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.add('tube6', 0, 0x8a8a9a, [0.06, 0.05, 0.1], [s * A.tip[0] * 0.8, A.tip[1] - 0.06 - i * 0.07, A.tip[2]], { rx: i % 2 ? 0 : PI / 2 }); /* chains */ },
  mallow: (K, A) => { const m = 0xfaf6ee, toast = 0xc8904a, wood = 0x8a5a2a;
    const mallow = (p, k = 1) => { K.add('tube', 0, m, [0.26 * k * A.s, 0.24 * k * A.s, 0.26 * k * A.s], p, { sculpt: (v) => { v.x *= 1 + 0.06 * sin(v.y * 9); } }); K.add('disc', 0, toast, [0.27 * k * A.s, 0.04, 0.27 * k * A.s], add3(p, 0, 0.12 * k * A.s, 0)); };
    for (const s of [-1, 1]) mallow([s * A.tip[0], A.tip[1] + 0.12, A.tip[2]]); mallow(add3(A.nose, 0, 0.02, 0.12), 1.2); mallow(add3(A.fin, 0, 0.0, 0), 0.9);
    strut(K, 'limb', wood, 0.04, add3(A.top, 0.3, 0.02, 0.5), add3(A.top, -0.35, 0.02, -0.9)); for (const z of [0.2, -0.5]) mallow(add3(A.top, 0, 0.06, z), 0.8); },
  planet: (K, A) => { const ring = 0xe8c87a, crater = 0x5a4a6a;
    { const q = A.r * 2.3; K.add(torG(0.05), 0, ring, [q, q, q], add3(A.top, 0, -A.r * 0.9, -0.3), { rx: 0.25, rz: 0.3 }); } /* a planet's ring round the body */
    for (let i = 0; i < 6; i++) { const a = i * 2.1; K.add('disc', 0, crater, [0.12 * A.s, 0.03, 0.12 * A.s], [sin(a) * A.r * 0.95, A.top[1] - 0.12 + cos(a) * 0.05, A.top[2] - 0.2 - i * 0.12], { rz: -sin(a) * 1.2 }); }
    for (const s of [-1, 1]) { K.add('ball', 0, 0xb07aff, [0.16 * A.s, 0.16 * A.s, 0.16 * A.s], [s * A.tip[0], A.tip[1] + 0.12, A.tip[2]], { glow: 0.2 }); K.add(torG(0.08), 0, ring, [0.16 * A.s, 0.16 * A.s, 0.16 * A.s], [s * A.tip[0], A.tip[1] + 0.12, A.tip[2]], { rz: 0.4 }); } },
  wormhole: (K, A) => { const v1 = 0xb07aff, v2 = 0x3ad0ff;
    for (let i = 0; i < 4; i++) K.add('tube6', 0, i % 2 ? v1 : v2, [0.5 - i * 0.1, 0.03, 0.5 - i * 0.1].map((x, j) => j === 1 ? x : x * A.s), add3(A.tail, 0, 0.0, -0.12 - i * 0.06), { rx: PI / 2, ry: i * 0.4, glow: 0.8 }); /* a swirl behind */
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.add('tube6', 0, i % 2 ? v2 : v1, [0.26 - i * 0.06, 0.02, 0.26 - i * 0.06], [s * A.eng[0], A.eng[1], A.eng[2] - 0.4 - i * 0.04], { rx: PI / 2, glow: 0.9 });
    for (let i = 0; i < 8; i++) { const a = i * 2.3; K.add('spike', 0, 0xffffff, [0.04, 0.12, 0.04], [sin(a) * 0.8, 0.3 + cos(a) * 0.2, -0.4 - i * 0.1], { rz: a, glow: 1 }); } },
  grid: (K, A) => { const c = 0x3af0ff, m = 0xff2ad0;
    for (const s of [-1, 1]) { K.add('box', 0, c, [A.tip[0] * 0.9, 0.025, 0.025], [s * A.tip[0] * 0.5, A.tip[1] + 0.02, A.tip[2] + 0.18], { glow: 1, rz: -s * 0.05 }); K.add('box', 0, m, [A.tip[0] * 0.9, 0.025, 0.025], [s * A.tip[0] * 0.5, A.tip[1] + 0.0, A.tip[2] - 0.22], { glow: 1, rz: -s * 0.05 }); K.add('box', 0, c, [0.025, 0.025, 2.0 * A.s], [s * (A.r + 0.01), 0.0, -0.1], { glow: 1 }); }
    K.add('box', 0, c, [0.025, 0.025, 1.8 * A.s], [0, A.top[1] - 0.02, -0.2], { glow: 1 });
    for (let i = 0; i < 4; i++) K.add('cube', 0, i % 2 ? c : m, [0.1, 0.1, 0.1], [(i - 1.5) * 0.25, A.belly[1] - 0.12, A.belly[2] - 0.3 + (i % 2) * 0.2], { glow: 0.7, ry: 0.6, rx: 0.6 }); },
  void: (K, A) => { const shard = 0x14101e, glowC = 0xb07aff;
    for (let i = 0; i < 9; i++) { const a = i * 2.2, r = A.r + 0.35 + (i % 3) * 0.12; K.add('ico', 0, shard, [0.12, 0.22, 0.1], [sin(a) * r, 0.1 + cos(a) * r * 0.7, 0.4 - i * 0.18], { rx: a, rz: i }); K.add('box', 0, glowC, [0.02, 0.16, 0.02], [sin(a) * r, 0.1 + cos(a) * r * 0.7, 0.4 - i * 0.18], { rx: a, rz: i, glow: 1 }); }
    K.add('ball', 0, 0xffffff, [0.2 * A.s, 0.14 * A.s, 0.08], add3(A.nose, 0, 0.08, -0.02), { glow: 0.6 }); K.add('ball', 0, glowC, [0.1 * A.s, 0.12 * A.s, 0.06], add3(A.nose, 0, 0.08, 0.02), { glow: 1 }); /* one eye */ },
  toon: (K, A) => { const key = 0xc4c9cf, red = 0xff3a3a, ink = 0x1a1a1e;
    K.add('limb', 0, key, [0.05, 0.22, 0.05], add3(A.top, 0, 0.02, -0.45)); for (const s of [-1, 1]) K.add('gourd', 0, key, [0.26 * A.s, 0.2 * A.s, 0.05], add3(A.top, s * 0.13, 0.14, -0.45), { rz: s * 0.3 }); /* a wind-up key */
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) K.add('tube6', 0, ink, [0.06, 0.02, 0.06], [s * A.tip[0] * 0.75, A.tip[1] + 0.02 + i * 0.04, A.tip[2]], { ry: i }); K.add('ball', 0, red, [0.12, 0.12, 0.12], [s * A.tip[0] * 0.75, A.tip[1] + 0.3, A.tip[2]]); } /* springs with balls */
    for (let i = 0; i < 6; i++) K.add('disc', 0, 0xfff27a, [0.07, 0.02, 0.07], [A.r * (i % 2 ? 1 : -1), 0.08, 0.5 - i * 0.25], { rz: PI / 2 }); /* bolts */
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.add('box', 0, 0xffffff, [0.02, 0.02, 0.4], [s * (A.r + 0.25 + i * 0.08), -0.05 + i * 0.1, -1.0], { glow: 0.5 }); /* speed lines */ },
  noir: (K, A) => { const felt = 0x2a2620, band = 0x0a0a0a, coat = 0x8a7a5a;
    const hat = A.kind === 'heli' ? add3(A.nose, 0, 0.26, -0.15) : add3(A.top, 0, 0.0, -0.1);
    K.add('disc', 0, felt, [0.62 * A.s, 0.03, 0.62 * A.s], hat); K.add('tube', 0, felt, [0.36 * A.s, 0.2 * A.s, 0.36 * A.s], add3(hat, 0, 0.1 * A.s, 0), { taper: [1, 0.85], sculpt: (v) => { if (v.y > 0.4) v.y -= abs(v.x) * 0.2; } }); K.add('tube', 0, band, [0.37 * A.s, 0.05, 0.37 * A.s], add3(hat, 0, 0.04, 0)); /* a fedora */
    for (const s of [-1, 1]) K.add('slab', 0, coat, [0.3, 0.03, 0.4], [s * (A.r + 0.08), A.top[1] - 0.15, A.top[2] - 0.15], { rz: s * 1.0 }); /* coat collar */
    strut(K, 'limb', 0x6a4a2a, 0.04, add3(A.nose, 0.2, -0.05, -0.2), add3(A.nose, 0.36, -0.2, 0.1)); K.add('tube6', 0, 0x3a3a3a, [0.22, 0.03, 0.22], add3(A.nose, 0.4, -0.12, 0.2), { rx: PI / 2 }); K.add('disc', 0, 0xbfe6ff, [0.18, 0.02, 0.18], add3(A.nose, 0.4, -0.12, 0.2), { rx: PI / 2, glow: 0.4 }); /* a magnifying glass */ },
  slasher: (K, A) => { const steel = 0xb8bec4, dark = 0x3a3a3a, red = 0x8a1a1a;
    const saw = (p, r) => { K.add('disc', 0, steel, [r, 0.03, r], p, { rz: PI / 2 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; K.add('tri', 0, steel, [0.06, 0.06, 0.03], [p[0], p[1] + cos(a) * r * 0.52, p[2] + sin(a) * r * 0.52], { rx: -a, ry: PI / 2 }); } K.add('disc', 0, dark, [r * 0.25, 0.05, r * 0.25], p, { rz: PI / 2 }); };
    for (const s of [-1, 1]) saw([s * A.tip[0], A.tip[1], A.tip[2]], 0.4 * A.s); saw(add3(A.nose, 0, -0.05, 0.1), 0.34 * A.s);
    for (let i = 0; i < 5; i++) K.add('spike', 0, dark, [0.06, 0.18, 0.06], add3(A.top, 0, 0.0, -0.2 - i * 0.18), { rx: -0.3 });
    for (const [x, z] of [[0.1, 0.1], [-0.15, -0.4]]) K.add('disc', 0, red, [0.14, 0.02, 0.1], [x, A.top[1] - 0.04, A.top[2] + z]); },
  disco: (K, A) => { const cols = [0xff3a8a, 0x3ad0ff, 0xffd24a, 0x7dff3a, 0xb07aff];
    K.add('ico1', 0, 0xd8dde4, [0.4 * A.s, 0.4 * A.s, 0.4 * A.s], add3(A.belly, 0, -0.24, 0)); K.add('limb', 0, 0x8a8f96, [0.02, 0.14, 0.02], add3(A.belly, 0, -0.02, 0));
    for (let i = 0; i < 8; i++) { const a = i * 0.8; K.add('box', 0, 0xffffff, [0.05, 0.05, 0.01], add3(A.belly, sin(a) * 0.19 * A.s, -0.24 + cos(a) * 0.19 * A.s, 0.12), { glow: 1, ry: a }); } /* the mirror ball and its glints */
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.add('box', 0, cols[i], [0.14, 0.03, 0.14], [s * A.tip[0] * (0.35 + i * 0.13), A.tip[1] + 0.03 - i * 0.01, A.tip[2]], { glow: 0.9 }); /* light-up tiles */
    for (let i = 0; i < 5; i++) K.add('spike', 0, cols[i], [0.05, 0.16, 0.05], add3(A.fin, (i - 2) * 0.1, 0.02, 0), { glow: 1, rz: (i - 2) * 0.3 }); },
  bit: (K, A) => { const c = [0x3ad0ff, 0xff3a8a, 0xffd24a, 0x7dff3a];
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) K.add('cube', 0, c[i % 4], [0.12, 0.12, 0.12], [s * (A.tip[0] - (i % 3) * 0.12), A.tip[1] + 0.06 + (i >> 1 & 1) * 0.12, A.tip[2] - 0.1 + (i % 2) * 0.12]);
    for (let i = 0; i < 7; i++) K.add('cube', 0, i % 2 ? 0xff6a1a : 0xffd24a, [0.12, 0.12, 0.12], add3(A.tail, (i % 3 - 1) * 0.12, (i % 2) * 0.1, -0.15 - i * 0.12), { glow: 1 }); /* pixel flame */
    for (let i = 0; i < 3; i++) K.add('cube', 0, 0xff2a3a, [0.08, 0.08, 0.08], add3(A.top, (i - 1) * 0.08, 0.06 + (i === 1 ? -0.04 : 0), -0.2)); },
  cat: (K, A) => { const fur = 0xe8a050, pink = 0xff9ab0, ink = 0x1a1414;
    const ear = A.kind === 'heli' ? add3(A.nose, 0, 0.3, -0.3) : add3(A.top, 0, -0.04, 0.4);
    for (const s of [-1, 1]) { K.add('spike', 0, fur, [0.2 * A.s, 0.28 * A.s, 0.1], add3(ear, s * 0.18 * A.s, 0.06, 0), { rz: -s * 0.3 }); K.add('spike', 0, pink, [0.1 * A.s, 0.16 * A.s, 0.04], add3(ear, s * 0.18 * A.s, 0.05, 0.04), { rz: -s * 0.3 }); }
    K.add('tri', 0, pink, [0.1, 0.07, 0.03], add3(A.nose, 0, 0.02, 0.04), { rz: PI }); for (const s of [-1, 1]) for (const a of [-0.15, 0.1]) K.add('box', 0, ink, [0.34, 0.012, 0.012], add3(A.nose, s * 0.2, -0.02 + a * 0.3, -0.05), { rz: s * a });
    for (let i = 0; i < 9; i++) { const k = i / 8; K.add('ball', 0, fur, [0.1, 0.1, 0.12].map((x) => x * A.s * (1 - k * 0.3)), add3(A.tail, 0, sin(k * PI * 0.9) * 0.6, -0.1 - k * 0.5 + (k > 0.6 ? (k - 0.6) * 0.8 : 0))); } /* a curling tail */ },
  cash: (K, A) => { const bill = 0x5aa05a, dark = 0x2a6a2a, gold = 0xffd24a, sack = 0xc8a870;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.add('disc', 0, gold, [0.18, 0.04, 0.18], [s * A.tip[0] * 0.78, A.tip[1] + 0.04 + i * 0.045, A.tip[2] + (i % 2) * 0.01]); /* coin stacks */
    for (let i = 0; i < 3; i++) { K.add('box', 0, bill, [0.34, 0.08, 0.18], add3(A.top, 0, -0.04 + i * 0.08, -0.5 - i * 0.02), { ry: i * 0.2 }); K.add('box', 0, dark, [0.35, 0.02, 0.06], add3(A.top, 0, -0.04 + i * 0.08, -0.5 - i * 0.02), { ry: i * 0.2 }); } /* a bundle of notes */
    for (const s of [-1, 1]) { const p = [s * A.eng[0] * 0.6, A.belly[1] - 0.12, A.belly[2] - 0.2]; K.add('gourd', 0, sack, [0.3, 0.32, 0.3], p); K.add('tube6', 0, 0x8a5a2a, [0.12, 0.06, 0.12], add3(p, 0, 0.16, 0)); K.add('disc', 0, gold, [0.12, 0.02, 0.12], add3(p, 0, 0, 0.15), { rx: PI / 2 }); }
    for (let i = 0; i < 4; i++) K.add('slab', 0, bill, [0.2, 0.01, 0.1], add3(A.tail, (i - 1.5) * 0.3, 0.1 + i * 0.08, -0.2 - i * 0.15), { ry: i, rz: 0.5 }); /* notes blowing off */ },
  duck: (K, A) => { const bill = 0xff9a1a, ink = 0x1a1a14, white = 0xffffff;
    K.add('slab', 0, bill, [0.4 * A.s, 0.08, 0.34 * A.s], add3(A.nose, 0, -0.04, 0.12), { sculpt: (v) => { v.x *= 1 - max(0, v.z) * 0.5; v.y += v.z * 0.3; } }); K.add('slab', 0, bill, [0.34 * A.s, 0.05, 0.26 * A.s], add3(A.nose, 0, -0.1, 0.08));
    for (const s of [-1, 1]) { K.add('ball', 0, white, [0.12 * A.s, 0.14 * A.s, 0.06], add3(A.nose, s * 0.14 * A.s, 0.14 * A.s, -0.08)); K.add('ball', 0, ink, [0.06, 0.08, 0.04], add3(A.nose, s * 0.14 * A.s, 0.14 * A.s, -0.05)); }
    for (let i = -1; i <= 1; i++) K.add('spike', 0, 0xffd24a, [0.12, 0.3 * A.s, 0.06], add3(A.tail, i * 0.08, 0.12, -0.05), { rx: -0.6, rz: i * 0.4 }); /* tail tuft */
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.add('spike', 0, 0xffd24a, [0.12, 0.24, 0.04], [s * (A.tip[0] - 0.05), A.tip[1], A.tip[2] - 0.12 - i * 0.1], { rx: -PI / 2 + 0.2, rz: s * 0.2 }); },
  cow: (K, A) => { const horn = 0xf4eedc, pink = 0xffa8b8, bell = 0xe8b84a, ink = 0x1a1a14;
    const head = A.kind === 'heli' ? add3(A.nose, 0, 0.22, -0.25) : add3(A.top, 0, -0.02, 0.55);
    for (const s of [-1, 1]) { K.add('cone', 0, horn, [0.08, 0.3 * A.s, 0.08], add3(head, s * 0.24 * A.s, 0.1, 0), { rz: -s * 1.1 }); K.add('gourd', 0, 0x1a1a1a, [0.2 * A.s, 0.08, 0.12], add3(head, s * 0.34 * A.s, -0.04, -0.06), { rz: s * 0.4 }); }
    K.add('ball', 0, pink, [0.3 * A.s, 0.2 * A.s, 0.16], add3(A.nose, 0, -0.06, 0.06)); for (const s of [-1, 1]) K.add('ball', 0, ink, [0.05, 0.05, 0.03], add3(A.nose, s * 0.06, -0.04, 0.13));
    K.add('tube6', 0, 0xc8a050, [0.16, 0.03, 0.16], add3(A.nose, 0, -0.08, 0.15), { rx: PI / 2 }); /* nose ring */
    K.add('gourd', 0, pink, [0.3 * A.s, 0.2 * A.s, 0.26 * A.s], add3(A.belly, 0, -0.08, -0.3)); for (const [x, z] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) K.add('limb', 0, pink, [0.04, 0.1, 0.04], add3(A.belly, x, -0.2, -0.3 + z)); /* udder */
    K.add('cone', 0, bell, [0.14, 0.16, 0.14], add3(A.belly, 0, -0.12, 0.45)); K.add('ball', 0, ink, [0.05, 0.05, 0.05], add3(A.belly, 0, -0.21, 0.45));
    for (let i = 0; i < 5; i++) K.add('ball', 0, 0x6a4a2a, [0.05, 0.05, 0.08], add3(A.tail, 0, -0.06 - i * 0.07, -0.04 - i * 0.02)); K.add('ball', 0, ink, [0.1, 0.12, 0.1], add3(A.tail, 0, -0.44, -0.14)); },
  doodle: (K, A) => { const wood = 0xffd24a, tip = 0xf4d8a8, lead = 0x2a2a2a, pinkE = 0xff9ab0, metal = 0xb8bec4;
    const pencil = (a, b, w) => { strut(K, 'tube6', wood, w, a, b); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2), n = d.map((x) => x / L); const t = [b[0] + n[0] * 0.12, b[1] + n[1] * 0.12, b[2] + n[2] * 0.12]; strut(K, 'cone', tip, w, b, t); K.add('ball', 0, lead, [w * 0.4, w * 0.4, w * 0.4], t); const e = [a[0] - n[0] * 0.08, a[1] - n[1] * 0.08, a[2] - n[2] * 0.08]; strut(K, 'tube6', metal, w * 1.05, a, e); strut(K, 'tube6', pinkE, w, e, [e[0] - n[0] * 0.08, e[1] - n[1] * 0.08, e[2] - n[2] * 0.08]); };
    for (const s of [-1, 1]) pencil([s * A.tip[0] * 0.6, A.tip[1] - 0.15, A.tip[2] - 0.4], [s * A.tip[0] * 0.6, A.tip[1] - 0.15, A.tip[2] + 0.4], 0.09);
    pencil(add3(A.tail, 0, 0.1, -0.1), add3(A.fin, 0, 0.1, 0.1), 0.1);
    for (let i = 0; i < 3; i++) K.add('tube6', 0, metal, [0.16, 0.02, 0.32], add3(A.top, 0.0, -0.02, -0.4 - i * 0.03), { rz: 0, ry: 0.3, sculpt: (v) => { const q = sqrt(v.x * v.x + v.z * v.z); if (q < 0.4) { v.x *= 1.2; v.z *= 1.2; } } }); /* a paper clip */ },
  glitch: (K, A) => { const c = [0xff2ad0, 0x2af0ff, 0x2a6aff, 0xffffff];
    for (let i = 0; i < 14; i++) { const a = i * 1.9, r = A.r + 0.2 + (i % 4) * 0.12; K.add('cube', 0, c[i % 4], [0.06 + (i % 3) * 0.05, 0.04 + (i % 2) * 0.06, 0.12], [sin(a) * r, 0.1 + cos(a) * r * 0.6, 0.6 - i * 0.14], { glow: 0.9 }); }
    for (const s of [-1, 1]) K.add('box', 0, c[s > 0 ? 0 : 1], [A.tip[0] * 0.5, 0.02, 0.06], [s * A.tip[0] * 0.6, A.tip[1] + 0.03, A.tip[2] + 0.1], { glow: 1 }); },
};
export const hasTheme = (key) => !!THEMES[key];
export function addTheme(g, kind, key) { const old = g.getObjectByName('v2theme'); if (old) old.parent.remove(old); const T = THEMES[key]; if (!T) return;
  const A = { ...ANCHOR[kind], kind }; A.tip = A.tip; const geo = once('th:' + kind + ':' + key, () => { const K = kit(); T(K, A); return K.build(); });
  const m = new THREE.Mesh(geo, vMat({})); m.name = 'v2theme'; g.add(m); }
