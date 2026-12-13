/* Sculpted low-poly people (proof of concept for the character overhaul, see CHARACTER-DESIGN.md).
   Each person is ONE skinned mesh (one draw call) with a small skeleton: hips, thighs, knees, shoulders, elbows, head, jaw.
   Detail comes from faceted shapes and colour baked into the vertices (lighter tops, darker undersides and recesses), all
   with one shared material, so a detailed figure costs fewer draws than today's capsule people (about 7 each).
   The bones are named and placed like today's groups (body, legL, legR, armL, armR, head), so animateWalk drives them as it
   is; animateJoints adds knees, elbows, the jaw and the skeleton rattle on top. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const { PI, sin, cos, abs, max, min, atan2, sqrt } = Math;

/* ---------- the skeleton: [parent, x, y, z] relative to the parent; model space matches today's people (feet at 0, head top ~2.5) ---------- */
const BONES = ['body', 'legL', 'knL', 'legR', 'knR', 'armL', 'elL', 'armR', 'elR', 'head', 'jaw'];
const REST = [[-1, 0, 0, 0], [0, -0.16, 0.95, 0], [1, 0, -0.46, 0], [0, 0.16, 0.95, 0], [3, 0, -0.46, 0], [0, -0.43, 1.64, 0], [5, 0, -0.32, 0], [0, 0.43, 1.64, 0], [7, 0, -0.32, 0], [0, 0, 1.74, 0], [9, 0, 0.2, 0.1]];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));

/* ---------- base shapes, unit sized, faceted ---------- */
const bases = new Map();
function base(kind) { let g = bases.get(kind); if (g) return g;
  if (kind === 'box') g = new RoundedBoxGeometry(1, 1, 1, 1, 0.16); /* one bevel facet on every edge */
  else if (kind === 'cube') g = new THREE.BoxGeometry(1, 1, 1);
  else if (kind === 'limb') g = new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1);
  else if (kind === 'limb8') g = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1);
  else if (kind === 'ico') g = new THREE.IcosahedronGeometry(0.5, 0);
  else if (kind === 'ico1') g = new THREE.IcosahedronGeometry(0.5, 1);
  else if (kind === 'head') g = new THREE.SphereGeometry(0.5, 8, 6);
  else if (kind === 'gourd') g = new THREE.SphereGeometry(0.5, 16, 7);
  else if (kind === 'dome') g = new THREE.SphereGeometry(0.5, 8, 4, 0, 2 * PI, 0, PI * 0.56);
  else if (kind === 'cone') g = new THREE.ConeGeometry(0.5, 1, 6);
  else if (kind === 'spike') g = new THREE.ConeGeometry(0.5, 1, 4);
  else if (kind === 'tri') { g = new THREE.CylinderGeometry(0.5, 0.5, 1, 3); g.rotateX(PI / 2); } /* a triangular plate facing +z, point up */
  else if (kind === 'rib') { g = new THREE.TorusGeometry(0.5, 0.075, 3, 7, PI * 0.9); g.rotateX(PI / 2); } /* a half hoop lying flat, from +x round through +z */
  else if (kind === 'disc') g = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1);
  /* for vehicles (vehicle2.js): shapes with rings or cuts along their length, so a sculpt() can give them a profile */
  else if (kind === 'tube') g = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 8);
  else if (kind === 'tube6') g = new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 6);
  else if (kind === 'slab') g = new THREE.BoxGeometry(1, 1, 1, 8, 1, 2);
  else if (kind === 'fin') g = new THREE.BoxGeometry(1, 1, 1, 1, 4, 2);
  else if (kind === 'wheel') { g = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1); g.rotateZ(PI / 2); } /* axle along x */
  else if (kind === 'ball') g = new THREE.SphereGeometry(0.5, 10, 7);
  g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a);
  bases.set(kind, g); return g; }

/* ---------- one figure's geometry: parts are given in model space with the bone that carries them ---------- */
const tc = new THREE.Color(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3();
export function kit(lod = false) {
  const P = [], N = [], C = [], GL = [], SI = [], SL = []; let gAll = 0;
  /* add(kind, bone, colour, [w, h, d], [x, y, z], { rx, ry, rz, taper: [bottom, top], sculpt(v), tint(v), glow, flat }) */
  function add(kind, bone, col, s, p, o = {}) { if (lod) { if (o.glow !== true && max(s[0], s[1], s[2]) < 0.075) return; kind = { ico1: 'ico', box: 'cube', limb8: 'limb', gourd: 'head' }[kind] || kind; } /* far stand-ins: no small bits, fewer facets */
    const src = (typeof kind === 'string' ? base(kind) : kind).attributes.position, n = src.count, /* kind: a base shape's name, or a ready non-indexed geometry (a vehicle's wing outline) */ bi = typeof bone === 'number' ? bone : BI[bone];
    eu.set(o.rx || 0, o.ry || 0, o.rz || 0); m4.makeRotationFromEuler(eu); const slot = typeof col === 'object' ? col.s : 0; if (slot) tc.setRGB(col.f, col.f, col.f); else tc.setHex(col); const r0 = tc.r, g0 = tc.g, b0 = tc.b, start = P.length / 3, TY = new Float32Array(n), TI = new Float32Array(n);
    for (let i = 0; i < n; i++) { v3.fromBufferAttribute(src, i); TY[i] = v3.y + 0.5; TI[i] = o.tint ? o.tint(v3) : 1; const ty = TY[i]; if (o.sculpt) o.sculpt(v3);
      if (o.taper) { const k = o.taper[0] + (o.taper[1] - o.taper[0]) * min(1, max(0, ty)); v3.x *= k; v3.z *= k; }
      v3.set(v3.x * s[0], v3.y * s[1], v3.z * s[2]).applyMatrix4(m4); P.push(v3.x + p[0], v3.y + p[1], v3.z + p[2]); SI.push(bi, 0, 0, 0); SL.push(slot); GL.push(o.glow === true ? 1 : max(o.glow || 0, gAll)); }
    for (let i = 0; i < n; i += 3) { const a = (start + i) * 3, ax = P[a + 3] - P[a], ay = P[a + 4] - P[a + 1], az = P[a + 5] - P[a + 2], bx = P[a + 6] - P[a], by = P[a + 7] - P[a + 1], bz = P[a + 8] - P[a + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      const jit = 1 + (((start + i) * 2654435761 >>> 0) % 1000 / 1000 - 0.5) * 0.07; /* neighbouring facets differ a touch */
      for (let k = 0; k < 3; k++) { const ty = TY[i + k]; N.push(nx, ny, nz);
        let f = o.glow ? 1 : (1 + 0.12 * ny - 0.3 * max(0, -ny)) * (o.flat ? 1 : 0.8 + 0.2 * min(1, max(0, ty))) * jit * TI[i + k]; /* tops lighter, undersides and lower ends darker */
        C.push(r0 * f, g0 * f, b0 * f); } } }
  /* both sides at once: x is the left one (negative), bone names ending L become R */
  const sym = (kind, bone, col, s, p, o = {}) => { add(kind, bone, col, s, p, o); add(kind, typeof bone === 'string' && /L$/.test(bone) ? bone.slice(0, -1) + 'R' : bone, col, s, [-p[0], p[1], p[2]], { ...o, ry: -(o.ry || 0), rz: -(o.rz || 0) }); };
  function build() { const g = new THREE.BufferGeometry(), cols = C;
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setAttribute('aGlow', new THREE.Float32BufferAttribute(GL, 1)); g.setAttribute('aSlot', new THREE.Float32BufferAttribute(SL, 1)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SI.map((_, i) => (i % 4 ? 0 : 1)), 4));
    g.computeBoundingSphere(); g.boundingSphere.radius += 0.8; return g; }
  return { add, sym, build, ghost: (x) => { gAll = x; } };
}

/* ---------- one shared material: flat shaded, vertex colours, and aGlow parts that ignore the light (eyes, carvings) ---------- */
/* one material per figure (they all share one shader program): its uniforms are that person's four colours */
const VS = (sh) => sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; attribute float aSlot; varying float vGlow; uniform vec3 uCol[4];').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;')
  .replace('#include <color_vertex>', '#include <color_vertex>\nif (aSlot > 0.5) vColor.rgb *= uCol[int(aSlot + 0.5) - 1];');
const FS = (sh) => sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vColor.rgb * 1.25, vGlow);\n#include <opaque_fragment>');
export function figMat(cols = [0x4f8fd6, 0x3b3f55, 0xf0c9a6, 0x5a3a22]) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), U = { value: cols.map((c) => new THREE.Color(c ?? 0x5a3a22)) };
  m.onBeforeCompile = (sh) => { sh.uniforms.uCol = U; sh.vertexShader = VS(sh); sh.fragmentShader = FS(sh); }; m.customProgramCacheKey = () => 'fig2'; m.userData.uCol = U; return m; }
/* recolour a figure (a horde skin swap, frozen, burnt...) */
export function setFigCols(g, cols) { const U = g.userData.mesh && g.userData.mesh.material.userData.uCol; if (!U) return; cols.forEach((c, i) => { if (c != null) U.value[i].setHex(c); }); g.userData.cols = cols.slice(); }

/* ---------- colour helpers ---------- */
const sh = (c, f) => (typeof c === 'object' ? { s: c.s, f: c.f * f } : tc.setHex(c).multiplyScalar(f).getHex());
const mix = (a, b, k) => { if (typeof a === 'object') { tc.setHex(b); return { s: a.s, f: a.f * (1 - k) + k * Math.max(tc.r, tc.g, tc.b) * 1.3 }; } return new THREE.Color(a).lerp(new THREE.Color(b), k).getHex(); };
const SL1 = { s: 1, f: 1 }, SL2 = { s: 2, f: 1 }, SL3 = { s: 3, f: 1 }, SL4 = { s: 4, f: 1 };
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/* ---------- a person ---------- */
/* o: { shirt, pants, skin, hair, shoes, belt, hands }   v: { hair: 'short'|'long'|'bun'|'spiky'|'bald'|'none', face, beard, stache, zombie, seed, build } */
function human(K, o, v) { const { add, sym } = K, z = !!v.zombie, R = rng((v.seed || 7) * 7919 + 13), B = v.build || 1, skin = o.skin, sk2 = sh(skin, 0.82);
  const shirt = o.shirt, pants = o.pants, shoes = o.shoes ?? 0x2a2420, hair = o.hair;
  /* legs: thigh, knee, shin, cuff; shoes with a sole, an upper and a toe */
  sym('limb', 'legL', pants, [0.29 * B, 0.48, 0.3], [-0.16, 0.72, 0], { taper: [0.82, 1] });
  sym('ico', 'knL', sh(pants, 0.9), [0.23, 0.2, 0.24], [-0.16, 0.49, 0.01]);
  const bareR = z && R() < 0.5, shortL = z && R() < 0.6;
  for (const sd of [-1, 1]) { const kb = sd < 0 ? 'knL' : 'knR', x = 0.16 * sd, shortLeg = sd < 0 && shortL;
    add('limb', kb, pants, [0.23, shortLeg ? 0.17 : 0.36, 0.24], [x, shortLeg ? 0.41 : 0.31, 0], { taper: [0.82, 1] });
    if (shortLeg) { add('limb', kb, skin, [0.15, 0.2, 0.16], [x, 0.22, 0], { taper: [0.9, 1] }); for (let i = 0; i < 3; i++) add('spike', kb, pants, [0.08, 0.09, 0.06], [x - 0.07 + i * 0.07, 0.3, 0.1], { rx: PI }); }
    else add('limb', kb, sh(pants, 0.72), [0.26, 0.05, 0.27], [x, 0.15, 0]);
    if (o.boots) { add('limb', kb, o.boots, [0.25, 0.26, 0.27], [x, 0.17, 0.01], { taper: [1, 0.95] }); add('limb', kb, o.bootBand ?? 0xffe27a, [0.27, 0.04, 0.29], [x, 0.24, 0.01]); }
    if (sd > 0 && bareR) { add('box', kb, skin, [0.16, 0.1, 0.32], [x, 0.06, 0.05]); for (let i = 0; i < 3; i++) add('ico', kb, sk2, [0.05, 0.05, 0.06], [x - 0.05 + i * 0.05, 0.05, 0.21]); }
    else { add('box', kb, sh(shoes, 0.6), [0.25, 0.06, 0.43], [x, 0.03, 0.05], { flat: true }); add('box', kb, shoes, [0.22, 0.13, 0.33], [x, 0.12, 0.03], { taper: [1, 0.78] }); add('ico', kb, sh(shoes, 1.15), [0.21, 0.12, 0.17], [x, 0.1, 0.19]); } }
  /* hips, belt and buckle */
  add('box', 'body', pants, [0.56 * B, 0.27, 0.37], [0, 0.99, 0]);
  if (!o.noBelt) { add('box', 'body', o.belt ?? 0x2a1d16, [0.6 * B, 0.07, 0.4], [0, 1.1, 0], { flat: true }); add('box', 'body', o.buckle ?? 0xd8b040, [0.11, 0.08, 0.04], [0, 1.1, 0.2], { flat: true }); }
  /* torso: narrow waist, broad sloped chest; placket, pocket panel, collar */
  add('box', 'body', shirt, [0.72 * B, 0.6, 0.41], [0, 1.41, 0], { taper: [0.84, 1] });
  sym('ico1', 'body', shirt, [0.26, 0.2, 0.32], [-0.35 * B, z && false ? 1.57 : 1.6, 0]);
  if (!o.noCollar) { sym('box', 'body', o.collar ?? sh(shirt, 1.25), [0.15, 0.09, 0.07], [-0.07, 1.69, 0.17], { rz: -0.55 }); add('box', 'body', sh(shirt, 0.8), [0.05, 0.5, 0.02], [0, 1.42, 0.205], { flat: true }); }
  if (!o.noPocket) add('box', 'body', sh(shirt, 0.84), [0.14, 0.12, 0.02], [-0.17, 1.52, 0.2], { flat: true });
  add('limb', 'body', skin, [0.17, 0.13, 0.17], [0, 1.72, 0]);
  /* arms: upper arm with a rolled sleeve, elbow, forearm, a mitten hand with a thumb */
  const tornR = z && R() < 0.7, bigH = z ? 1.3 : 1;
  for (const sd of [-1, 1]) { const ab = sd < 0 ? 'armL' : 'armR', eb = sd < 0 ? 'elL' : 'elR', x = 0.43 * sd, torn = sd > 0 && tornR, sl = o.sleeve ?? shirt;
    add('limb', ab, torn ? skin : sl, [0.19, 0.32, 0.2], [x, 1.48, 0], { taper: [0.84, 1] });
    if (torn) for (let i = 0; i < 3; i++) add('spike', ab, shirt, [0.09, 0.12, 0.07], [x - 0.06 + i * 0.06, 1.57, 0.05 - i * 0.04], { rx: PI });
    else if (!o.longSleeve) add('limb', ab, sh(sl, 1.18), [0.21, 0.06, 0.22], [x, 1.35, 0]);
    const fore = o.longSleeve && !torn ? sl : skin;
    add('ico', eb, fore, [0.15, 0.13, 0.15], [x, 1.32, 0]); add('limb', eb, fore, [0.15, 0.25, 0.16], [x, 1.19, 0], { taper: [0.84, 1] });
    if (o.longSleeve && !torn) add('limb', eb, o.cuff ?? sh(sl, 1.2), [0.17, 0.05, 0.18], [x, 1.08, 0]);
    const hc = o.hands ?? skin; add('box', eb, hc, [0.14 * bigH, 0.15 * bigH, 0.11 * bigH], [x, 1.0 - (bigH - 1) * 0.06, 0]); add('box', eb, sh(hc, 0.92), [0.05, 0.08, 0.05], [x - sd * 0.06, 1.03, 0.06]);
    if (z) for (let i = 0; i < 3; i++) add('spike', eb, sh(hc, 0.75), [0.04, 0.08, 0.04], [x - 0.05 + i * 0.05, 0.89, 0.03], { rx: PI }); }
  const HY = 2.12, F = 0.33;
  if (!v.noHead) {
  /* head: faceted skull with a narrower lower face, brow, cheeks, chin; ears, nose */
  add('head', 'head', skin, [0.72, 0.76, 0.68], [0, HY, 0], { sculpt: (p) => { if (p.y < 0) { const k = 1 - min(1, -p.y * 2) * 0.28; p.x *= k; if (p.z > 0) p.z *= 1 - min(1, -p.y * 2) * 0.1; } if (p.z > 0.25 && p.y > 0.04 && p.y < 0.22) p.z += 0.035; if (z && p.z > 0.15 && p.y < 0 && p.y > -0.3 && abs(p.x) > 0.18) p.x *= 0.92; } });
  sym('ico', 'head', sk2, [0.08, 0.16, 0.12], [-0.35, 2.1, 0]);
  add('ico', 'head', sh(skin, 0.9), [0.1, 0.13, 0.12], [0, 2.07, F + 0.03]);
  const face = v.face || 'surprise', hc = hair ?? sh(skin, 0.6);
  if (!z) { /* eyes looking a touch up at the camera, brows and mouth by expression */
    const big = face === 'panic' || face === 'surprise' || face === 'fear' ? 1.25 : 1;
    sym('box', 'head', 0xffffff, [0.095 * big, 0.1 * big, 0.03], [-0.135, 2.17, F], { flat: true, rx: -0.2 }); sym('box', 'head', 0x1d1a22, [0.055, 0.08 * big, 0.03], [-0.13, 2.17, F + 0.012], { flat: true, rx: -0.2 });
    const bz = { panic: 0.35, fear: 0.3, surprise: -0.05, determined: -0.4, confused: 0, concern: 0.25 }[face] || 0, by = face === 'surprise' || face === 'panic' ? 2.3 : 2.27;
    sym('box', 'head', hc, [0.15, 0.04, 0.04], [-0.135, by, F + 0.02], { rz: bz, flat: true }); if (face === 'confused') add('box', 'head', hc, [0.15, 0.04, 0.04], [0.135, by + 0.03, F + 0.02], { rz: 0.3, flat: true });
    const mo = { panic: [0.13, 0.12], fear: [0.14, 0.06], surprise: [0.08, 0.09], determined: [0.16, 0.03], confused: [0.1, 0.03], concern: [0.12, 0.035] }[face] || [0.1, 0.04];
    add('box', 'head', 0x5a1e22, [mo[0], mo[1], 0.04], [face === 'confused' ? 0.04 : 0, 1.97, F - 0.01], { flat: true, rz: face === 'confused' ? 0.2 : 0 });
    if (v.blush) sym('box', 'head', mix(skin, 0xff6a6a, 0.45), [0.1, 0.05, 0.02], [-0.21, 2.05, F - 0.03], { flat: true }); }
  else { /* zombie face: heavy brow, sunken cheeks, two different glowing eyes in dark sockets, a hanging jaw with teeth */
    const eye = v.eye ?? 0xb4ff5a, sock = 0x1a1414;
    add('box', 'head', sh(skin, 0.86), [0.58, 0.09, 0.1], [0, 2.26, F - 0.01], { rz: 0.08 });
    sym('box', 'head', sh(skin, 0.62), [0.11, 0.12, 0.03], [-0.23, 2.0, F - 0.05], { flat: true });
    add('box', 'head', sock, [0.17, 0.15, 0.04], [-0.135, 2.16, F - 0.005], { flat: true }); add('box', 'head', sock, [0.16, 0.09, 0.04], [0.14, 2.15, F - 0.005], { flat: true, rz: -0.15 });
    add('ico', 'head', eye, [0.1, 0.1, 0.05], [-0.135, 2.16, F + 0.02], { glow: true }); add('box', 'head', eye, [0.11, 0.04, 0.03], [0.14, 2.15, F + 0.02], { glow: true, rz: -0.15 });
    add('box', 'head', 0x220a0a, [0.3, 0.07, 0.05], [0, 1.99, F - 0.03], { flat: true }); for (const [x, h] of [[-0.08, 0.07], [0.01, 0.05], [0.08, 0.08]]) add('spike', 'head', 0xe4ddb8, [0.05, h, 0.04], [x, 1.985, F - 0.01], { rx: PI });
    add('box', 'jaw', sk2, [0.4, 0.11, 0.27], [0, 1.92, 0.12], { taper: [0.8, 1] }); for (const x of [-0.07, 0.06]) add('spike', 'jaw', 0xe4ddb8, [0.05, 0.06, 0.04], [x, 1.97, 0.24]);
  } }
  if (z) { const shirt2 = shirt;
    for (let i = 0; i < 5; i++) add('spike', 'body', shirt2, [0.13, 0.1 + R() * 0.08, 0.08], [-0.26 + i * 0.13, 1.12, 0.17 - (i % 2) * 0.34], { rx: PI });
    add('box', 'body', 0x3a1416, [0.2, 0.22, 0.02], [0.16, 1.35, 0.205], { flat: true }); for (let i = 0; i < 2; i++) add('box', 'body', 0xe4ddb8, [0.17, 0.035, 0.02], [0.16, 1.31 + i * 0.08, 0.215], { flat: true });
    add('box', 'body', 0x6a1418, [0.12, 0.16, 0.02], [-0.2, 1.24, 0.205], { flat: true }); }
  /* townsfolk extras: a tie, a long coat or skirt, a backpack, a bag in one hand */
  if (!z && o.tie != null) { add('box', 'body', o.tie, [0.09, 0.4, 0.03], [0, 1.43, 0.215], { taper: [1.4, 0.7] }); add('box', 'body', sh(o.tie, 1.1), [0.1, 0.07, 0.04], [0, 1.65, 0.215]); }
  if (v.coat) add('box', 'body', sh(shirt, 0.92), [0.74 * B, 0.46, 0.46], [0, 0.93, 0], { taper: [1.18, 1] });
  if (v.pack != null) { add('box', 'body', v.pack, [0.46, 0.52, 0.22], [0, 1.4, -0.33]); add('box', 'body', sh(v.pack, 0.8), [0.36, 0.2, 0.07], [0, 1.27, -0.46]); sym('box', 'body', sh(v.pack, 0.7), [0.06, 0.5, 0.03], [-0.2, 1.45, 0.205], { flat: true }); }
  if (v.bag != null) { add('box', 'elL', v.bag, [0.1, 0.26, 0.32], [-0.48, 0.86, 0]); add('box', 'elL', 0x2a2a2a, [0.02, 0.14, 0.12], [-0.48, 1.04, 0]); }
  /* hats */
  if (!v.noHead && v.cap) { add('dome', 'head', sh(shirt, 1.05), [0.8, 0.52, 0.78], [0, 2.28, -0.02]); add('box', 'head', sh(shirt, 0.9), [0.48, 0.04, 0.3], [0, 2.33, 0.38], { rx: -0.1 }); }
  if (!v.noHead && v.hat) { add('dome', 'head', 0x2a2a30, [0.74, 0.6, 0.72], [0, 2.33, -0.02]); add('disc', 'head', 0x2a2a30, [1.0, 0.04, 1.0], [0, 2.34, -0.02]); add('disc', 'head', 0x8a2a2a, [0.75, 0.07, 0.73], [0, 2.39, -0.02]); }
  /* hair, beards */
  if (!v.noHead && hair != null && v.hair !== 'none' && !v.hat) { const hs = v.hair || 'short';
    if (hs !== 'bald' && hs !== 'none' && !v.cap) { add('dome', 'head', hair, [0.8, 0.62, 0.76], [0, 2.23, -0.03], { sculpt: (p) => { if (p.z > 0.2) p.y += 0.02; } });
      add('box', 'head', hair, [0.5, 0.11, 0.12], [0.05, 2.42, 0.27], { rz: 0.14 }); sym('box', 'head', hair, [0.05, 0.14, 0.08], [-0.34, 2.17, 0.1]); }
    if (hs === 'long') add('box', 'head', hair, [0.66, 0.5, 0.16], [0, 2.02, -0.28], { taper: [0.9, 1] });
    if (hs === 'bun') add('ico1', 'head', hair, [0.26, 0.24, 0.26], [0, 2.55, -0.18]);
    if (hs === 'spiky') for (let i = 0; i < 5; i++) add('spike', 'head', hair, [0.14, 0.22, 0.14], [-0.24 + i * 0.12, 2.52 - abs(i - 2) * 0.03, -0.02], { rz: (i - 2) * 0.25 });
    if (v.stache) add('box', 'head', hair, [0.22, 0.05, 0.05], [0, 2.02, F + 0.02], { taper: [1, 0.8] });
    if (v.beard) add('box', 'head', hair, [0.44, 0.24, 0.22], [0, 1.9, 0.18], { taper: [0.55, 1] }); }
}

/* ---------- a skeleton: no body under the bones; ribs, spine and pelvis are open so the street shows through ---------- */
function skeleton(K, v) { const { add, sym } = K, bad = !!v.sinister, R = rng((v.seed || 3) * 104729 + 7);
  const IV = v.bone ?? 0xe6d9bb, AG = sh(IV, 0.82), HI = mix(IV, 0xffffff, 0.35), RE = 0x5e5446, ARM = bad ? sh(IV, 0.78) : IV;
  for (const sd of [-1, 1]) { const lb = sd < 0 ? 'legL' : 'legR', kb = sd < 0 ? 'knL' : 'knR', ab = sd < 0 ? 'armL' : 'armR', eb = sd < 0 ? 'elL' : 'elR', x = 0.16 * sd, ax = 0.42 * sd, col = sd > 0 ? ARM : IV;
    /* leg: femur with knobs, knee cap, two shin bones, a bony foot with toes */
    add('limb', lb, IV, [0.09, 0.44, 0.09], [x, 0.72, 0]); add('ico', lb, HI, [0.14, 0.13, 0.14], [x, 0.92, 0]); add('ico1', kb, IV, [0.16, 0.15, 0.16], [x, 0.49, 0.01]);
    add('limb', kb, IV, [0.07, 0.36, 0.07], [x - 0.03 * sd, 0.3, 0.01]); add('limb', kb, AG, [0.05, 0.34, 0.05], [x + 0.035 * sd, 0.3, -0.02]); add('ico', kb, IV, [0.12, 0.1, 0.12], [x, 0.11, 0]);
    add('box', kb, IV, [0.17, 0.06, 0.24], [x, 0.04, 0.04]); for (let i = 0; i < 3; i++) add('box', kb, i === 1 ? HI : AG, [0.04, 0.045, 0.1], [x - 0.05 + i * 0.05, 0.025, 0.2]);
    /* arm: shoulder knob, upper bone, elbow knob, paired forearm bones, palm and grouped fingers */
    add('ico1', ab, col, [0.16, 0.15, 0.16], [ax, 1.62 + (bad && sd > 0 ? -0.05 : 0), 0]); add('limb', ab, col, [0.075, 0.3, 0.075], [ax, 1.47, 0]); add('ico', eb, col, [0.13, 0.12, 0.13], [ax, 1.32, 0]);
    add('limb', eb, col, [0.05, 0.25, 0.05], [ax - 0.025, 1.19, 0.01]); add('limb', eb, sh(col, 0.85), [0.045, 0.25, 0.045], [ax + 0.025, 1.19, -0.01]);
    add('box', eb, col, [0.13, 0.09, 0.06], [ax, 1.03, 0]); for (let i = 0; i < 3; i++) add('box', eb, i === 1 ? HI : col, [0.035, 0.12, 0.04], [ax - 0.04 + i * 0.04, 0.93, 0.01]); add('box', eb, col, [0.035, 0.08, 0.04], [ax - sd * 0.07, 1.0, 0.04], { rz: sd * 0.5 });
    /* clavicle */ add('limb', 'body', IV, [0.05, 0.32, 0.05], [0.17 * sd, 1.66, 0.07], { rz: sd * (PI / 2 - 0.25) }); }
  /* pelvis: two wings, sacrum, a bar across the front */
  sym('box', 'body', IV, [0.25, 0.22, 0.06], [-0.15, 1.0, 0], { ry: 0.45, rz: 0.3, taper: [0.7, 1] }); add('box', 'body', AG, [0.13, 0.2, 0.09], [0, 0.98, -0.06], { taper: [0.5, 1] });
  add('box', 'body', IV, [0.2, 0.045, 0.05], [0, 0.9, 0.08]); sym('ico', 'body', RE, [0.08, 0.08, 0.05], [-0.15, 0.95, 0.04]);
  /* spine, sternum, ribs (an open cage, narrowing downwards) */
  for (let i = 0; i < 7; i++) add('box', 'body', i % 2 ? AG : IV, [0.09, 0.07, 0.09], [0, 1.08 + i * 0.085, -0.13], { flat: true });
  add('box', 'body', IV, [0.07, 0.3, 0.05], [0, 1.47, 0.17]);
  const miss = bad ? [[2, -1], [3, 1]] : [];
  for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { if (miss.some(([a, b]) => a === i && b === sd)) { if (sd > 0) add('rib', 'body', AG, [0.3, 0.3, 0.2], [0.02, 1.56 - i * 0.1, -0.02], { ry: PI / 2 }); continue; }
    add('rib', 'body', i % 2 ? AG : IV, [0.62 - i * 0.07, 0.36, 0.36 - i * 0.03], [0, 1.58 - i * 0.1, 0.02], { ry: sd > 0 ? PI / 2 : -PI / 2 }); }
  add('limb', 'body', AG, [0.08, 0.12, 0.08], [0, 1.72, -0.02]);
  /* skull: big cranium, cheekbones, upper jaw, dark sockets, nose hole, teeth; the lower jaw hangs on its own bone */
  add('head', 'head', IV, [0.78, 0.7, 0.74], [0, 2.2, 0], { sculpt: (p) => { if (p.y < -0.1) { p.x *= 0.82; p.z *= 0.92; } if (bad && p.z > 0.2 && p.y > 0.05 && p.y < 0.2) p.z += 0.03; }, tint: (p) => (p.y > 0.3 ? 1.06 : 1) });
  add('box', 'head', IV, [0.46, 0.18, 0.36], [0, 1.98, 0.14], { taper: [0.8, 1] }); sym('ico', 'head', HI, [0.15, 0.1, 0.12], [-0.21, 2.04, 0.24]);
  const sockS = bad ? [0.21, 0.17] : [0.22, 0.23]; for (const sd of [-1, 1]) { const goofy = !bad && sd > 0 ? 0.88 : 1;
    add('ico1', 'head', 0x241d18, [sockS[0] * goofy, sockS[1] * goofy, 0.12], [0.14 * sd, 2.14, 0.32], { rz: bad ? sd * 0.3 : 0 });
    if (bad) add('ico', 'head', v.eye ?? 0x8fd4ff, [0.08, 0.06, 0.04], [0.14 * sd, 2.13, 0.375], { glow: true }); else add('ico', 'head', 0xfff8e8, [0.05, 0.05, 0.03], [0.14 * sd + 0.03, 2.17, 0.375], { glow: true }); }
  if (bad) sym('box', 'head', AG, [0.22, 0.06, 0.08], [-0.13, 2.27, 0.32], { rz: -0.4 }); else add('box', 'head', IV, [0.56, 0.06, 0.08], [0, 2.28, 0.31]);
  add('tri', 'head', 0x241d18, [0.11, 0.12, 0.04], [0, 2.03, 0.33], { rz: PI });
  add('box', 'head', 0x1d1612, [0.32, 0.07, 0.05], [0, 1.92, 0.27], { flat: true });
  for (let i = 0; i < 5; i++) { if (bad && i === 3) continue; add('box', 'head', i % 2 ? IV : HI, [0.05, 0.06 + (i * 37 % 3) * 0.012, 0.04], [-0.12 + i * 0.06, 1.925, 0.3], { flat: true }); }
  if (bad) for (const [x, y, r] of [[0.12, 2.42, 0.5], [0.17, 2.35, -0.3]]) add('box', 'head', RE, [0.13, 0.02, 0.02], [x, y, 0.3], { rz: r, flat: true });
  add('box', 'jaw', IV, [0.42, 0.09, 0.3], [0, 1.85, 0.12], { taper: [0.75, 1], rz: bad ? 0.12 : 0 }); for (let i = 0; i < 4; i++) add('box', 'jaw', i % 2 ? HI : IV, [0.05, 0.05, 0.04], [-0.09 + i * 0.06, 1.9, 0.26], { flat: true });
  void R;
}

/* ---------- a pumpkin head on a scarecrow-ish farmhand zombie ---------- */
function gourd(K, o, v) { const { add, sym } = K;
  human(K, { ...o, hair: null }, { ...v, zombie: true, hair: 'none', noHead: true });
  /* the lobed pumpkin replaces the head: grooves are deeper and darker; stem, leaf; carved face glows from inside */
  const OR = v.rind ?? 0xe8781a, lob = (p) => abs(sin(4 * atan2(p.z, p.x)));
  add('gourd', 'head', OR, [0.92, 0.74, 0.88], [0, 2.14, 0], { sculpt: (p) => { const k = 0.88 + 0.12 * sqrt(lob(p)); p.x *= k; p.z *= k; if (p.y > 0.35) p.y -= 0.05; }, tint: (p) => 0.68 + 0.32 * lob(p) });
  add('limb', 'head', 0x5a5a24, [0.09, 0.2, 0.09], [0.03, 2.56, 0], { taper: [1, 0.55], rz: -0.35 }); add('box', 'head', 0x4a7a2a, [0.2, 0.025, 0.11], [0.14, 2.52, 0.03], { ry: 0.6, rz: 0.2 });
  const G = v.eye ?? 0xffb030, DK = 0x2a1406, F = 0.42;
  for (const sd of [-1, 1]) { add('tri', 'head', DK, [0.2, 0.18, 0.04], [0.16 * sd, 2.2, F - 0.005], { rz: sd * 0.35 }); add('tri', 'head', G, [0.15, 0.13, 0.04], [0.16 * sd, 2.195, F + 0.005], { rz: sd * 0.35, glow: true }); }
  add('tri', 'head', DK, [0.1, 0.09, 0.04], [0, 2.07, F + 0.01], { rz: PI }); add('tri', 'head', G, [0.07, 0.06, 0.04], [0, 2.07, F + 0.02], { rz: PI, glow: true });
  add('box', 'head', DK, [0.46, 0.13, 0.04], [0, 1.95, F - 0.03], { flat: true }); add('box', 'head', G, [0.41, 0.09, 0.04], [0, 1.95, F - 0.02], { glow: true, flat: true });
  for (const [x, up] of [[-0.12, 0], [0.02, 0], [0.13, 0], [-0.05, 1], [0.08, 1]]) add('tri', 'head', OR, [0.09, 0.07, 0.045], [x, up ? 1.925 : 1.975, F - 0.005], { rz: up ? 0 : PI });
  /* overall bib and straps over the shirt */
  add('box', 'body', o.pants, [0.42, 0.32, 0.03], [0, 1.42, 0.205], { flat: true }); sym('box', 'body', o.pants, [0.07, 0.36, 0.03], [-0.17, 1.6, 0.205], { flat: true, rz: -0.12 }); sym('box', 'body', 0xd8b040, [0.06, 0.06, 0.03], [-0.17, 1.55, 0.22], { flat: true });
}

/* ---------- the firefighter: helmet with a long back brim and crest, bulky banded coat, gloves, boots, air tank, axe ---------- */
function firefighter(K, v) { const { add, sym } = K, coat = 0xc9a35a, RED = 0xc62828, Y = 0xffe27a, S = 0xd6d6e0;
  human(K, { shirt: coat, pants: coat, skin: 0xf0c9a6, hair: 0x2a1a10, shoes: 0x1e1e22, boots: 0x1e1e22, bootBand: Y, hands: 0x2b2b2b, longSleeve: true, cuff: Y, noPocket: true, collar: sh(coat, 0.85), belt: 0x2a2a2a, buckle: S }, { ...v, build: 1.1, hair: 'bald' });
  for (const y of [1.2, 1.5]) { add('limb8', 'body', Y, [0.74, 0.045, 0.43], [0, y, 0], { flat: true }); add('limb8', 'body', S, [0.745, 0.02, 0.435], [0, y + 0.035, 0], { flat: true }); }
  for (const sd of [-1, 1]) { add('limb', sd < 0 ? 'elL' : 'elR', Y, [0.17, 0.04, 0.18], [0.43 * sd, 1.22, 0], { flat: true }); add('limb', sd < 0 ? 'knL' : 'knR', Y, [0.26, 0.04, 0.27], [0.16 * sd, 0.4, 0], { flat: true }); }
  /* air tank and straps */ add('limb8', 'body', S, [0.22, 0.5, 0.22], [0, 1.42, -0.3]); add('ico', 'body', RED, [0.1, 0.08, 0.1], [0, 1.7, -0.3]); sym('box', 'body', 0x2a2a2a, [0.06, 0.55, 0.03], [-0.16, 1.42, 0.21], { flat: true });
  /* helmet: dome, long rear brim, crest, front shield */
  add('dome', 'head', RED, [0.8, 0.66, 0.78], [0, 2.2, -0.02]); add('disc', 'head', RED, [0.92, 0.05, 1.04], [0, 2.22, -0.1], { rx: 0.12 }); add('box', 'head', sh(RED, 1.2), [0.08, 0.1, 0.62], [0, 2.52, -0.04]);
  add('box', 'head', Y, [0.2, 0.17, 0.04], [0, 2.4, 0.37], { rx: -0.3, flat: true }); add('box', 'head', 0x2a1a10, [0.05, 0.03, 0.03], [0, 2.41, 0.39], { rx: -0.3, flat: true });
  /* axe in the right hand */ add('limb', 'elR', 0x6a4426, [0.05, 0.72, 0.05], [0.43, 1.0, 0.16], { rx: PI / 2 - 0.3 }); add('box', 'elR', RED, [0.04, 0.2, 0.26], [0.43, 1.12, 0.47], { flat: true }); add('box', 'elR', S, [0.045, 0.2, 0.06], [0.43, 1.12, 0.6], { flat: true });
}

/* ---------- the zombie skins (hordeSkins.js LOOKS): v.look picks one; o carries that horde's colours, v.eye its eye glow ---------- */
function zbody(K, o, v) { const { add, sym } = K, L = v.look || 'classic', Z = { ...v, zombie: true }, F = 0.33;
  if (L === 'bones') return skeleton(K, { ...v, sinister: true, bone: o.skin });
  if (L === 'gourd') return gourd(K, o, { ...v, rind: o.hair });
  if (L === 'vamp') { /* pale, slicked back with a widow's peak, fangs, a tall collar and a cape lined red */
    human(K, { ...o, noPocket: true, collar: 0x8a1020 }, { ...Z, hair: 'short' });
    add('tri', 'head', o.hair, [0.16, 0.14, 0.04], [0, 2.36, F + 0.02], { rz: PI }); for (const x of [-0.06, 0.06]) add('spike', 'head', 0xffffff, [0.04, 0.09, 0.04], [x, 1.97, F + 0.005], { rx: PI });
    add('box', 'body', 0x14080e, [0.86, 1.25, 0.06], [0, 1.08, -0.26], { taper: [1.35, 0.95], rx: 0.08 }); add('box', 'body', 0x8a1020, [0.8, 1.18, 0.03], [0, 1.1, -0.22], { taper: [1.3, 0.95], rx: 0.08 });
    add('box', 'body', 0x14080e, [0.8, 0.42, 0.05], [0, 1.9, -0.18], { rx: 0.35, taper: [0.75, 1.25] }); add('box', 'body', 0x8a1020, [0.74, 0.38, 0.03], [0, 1.9, -0.15], { rx: 0.35, taper: [0.75, 1.25] }); return; }
  if (L === 'orc') { /* broad, green, tusks up out of the jaw, pointed ears, a topknot, a fur shoulder pad and a bone necklace */
    human(K, { ...o, noCollar: true }, { ...Z, build: 1.15, hair: 'bald' });
    for (const sd of [-1, 1]) { add('cone', 'jaw', 0xf0e8c8, [0.07, 0.2, 0.07], [0.13 * sd, 2.0, 0.28], { rz: -0.25 * sd }); add('spike', 'head', o.skin, [0.08, 0.26, 0.13], [0.42 * sd, 2.22, -0.02], { rz: -1.15 * sd }); }
    add('ico1', 'head', o.hair, [0.2, 0.24, 0.2], [0, 2.52, -0.12]); add('limb', 'head', 0xc8a060, [0.12, 0.05, 0.12], [0, 2.42, -0.11]);
    add('ico1', 'armL', 0x6a4a2a, [0.36, 0.22, 0.38], [-0.48, 1.7, 0]); for (let i = 0; i < 3; i++) add('spike', 'armL', 0xe8dcc0, [0.06, 0.16, 0.06], [-0.58 + i * 0.1, 1.84, 0], { rz: 0.3 - i * 0.3 });
    for (let i = 0; i < 5; i++) add('spike', 'body', 0xe8dcc0, [0.05, 0.11, 0.05], [-0.16 + i * 0.08, 1.64 - abs(i - 2) * 0.03, 0.22], { rx: PI }); return; }
  if (L === 'mummy') { /* wrapped from head to foot: dark gaps between the bands, a loose end trailing, one eye showing */
    human(K, { ...o, noBelt: true, noCollar: true, noPocket: true, longSleeve: true, cuff: o.shirt, shoes: o.pants }, { ...Z, hair: 'none' });
    const gap = sh(o.shirt, 0.62);
    for (let i = 0; i < 6; i++) add('limb8', 'body', gap, [0.74 - (i < 2 ? 0.1 : 0), 0.025, 0.43], [0, 0.98 + i * 0.13, 0], { rz: (i % 2 ? 0.12 : -0.1), flat: true });
    for (const sd of [-1, 1]) for (const [b, y, w] of [[sd < 0 ? 'armL' : 'armR', 1.48, 0.2], [sd < 0 ? 'elL' : 'elR', 1.18, 0.17], [sd < 0 ? 'legL' : 'legR', 0.75, 0.3], [sd < 0 ? 'knL' : 'knR', 0.3, 0.25]]) add('limb8', b, gap, [w, 0.025, w], [(b.startsWith('leg') || b.startsWith('kn') ? 0.16 : 0.43) * sd, y, 0], { rz: 0.2 * sd, flat: true });
    for (const [y, r] of [[2.3, 0.15], [2.0, -0.1], [2.42, -0.2]]) add('limb8', 'head', gap, [0.72, 0.025, 0.68], [0, y, 0], { rz: r, flat: true });
    add('box', 'elL', o.shirt, [0.07, 0.5, 0.02], [-0.47, 0.82, -0.06], { rz: 0.25 }); add('box', 'body', o.shirt, [0.07, 0.4, 0.02], [0.2, 0.82, -0.2], { rz: -0.2, rx: 0.3 }); return; }
  if (L === 'wolf') { /* a snout with a black nose, tall ears, fur tufts at the shoulders, cheeks and calves, a bushy tail */
    human(K, { ...o, noCollar: true }, { ...Z, hair: 'spiky' });
    add('box', 'head', sh(o.skin, 0.92), [0.28, 0.2, 0.26], [0, 2.03, 0.38], { taper: [0.85, 1] }); add('ico', 'head', 0x141414, [0.1, 0.08, 0.08], [0, 2.1, 0.52]);
    for (const sd of [-1, 1]) { add('spike', 'head', o.hair, [0.17, 0.32, 0.11], [0.25 * sd, 2.52, -0.03], { rz: -0.3 * sd }); add('spike', 'head', mix(o.hair, 0xffaaaa, 0.3), [0.08, 0.18, 0.05], [0.25 * sd, 2.5, 0.02], { rz: -0.3 * sd });
      for (let i = 0; i < 3; i++) add('spike', sd < 0 ? 'armL' : 'armR', o.hair, [0.1, 0.18, 0.1], [0.5 * sd, 1.74 - i * 0.07, -0.08 + i * 0.08], { rz: -1.2 * sd });
      add('spike', 'head', o.hair, [0.12, 0.2, 0.1], [0.34 * sd, 1.98, 0.1], { rz: -2 * sd }); add('spike', sd < 0 ? 'knL' : 'knR', o.hair, [0.1, 0.16, 0.1], [0.2 * sd, 0.3, -0.06], { rz: -1.5 * sd }); }
    for (let i = 0; i < 3; i++) add('ico1', 'body', i === 2 ? mix(o.hair, 0xffffff, 0.4) : o.hair, [0.22 - i * 0.03, 0.22 - i * 0.03, 0.26], [0, 0.98 - i * 0.12, -0.32 - i * 0.18]); return; }
  if (L === 'frost') { /* blue-white skin, frosted hair, a cap of snow, icicles off the chin, elbows and hem, ice crystals at the shoulders */
    human(K, o, { ...Z, hair: 'short' });
    add('dome', 'head', 0xf4fbff, [0.84, 0.36, 0.8], [0, 2.38, -0.03]);
    for (const [b, x, y, z, h] of [['jaw', -0.06, 1.86, 0.22, 0.16], ['jaw', 0.06, 1.86, 0.22, 0.12], ['elL', -0.43, 1.18, -0.08, 0.2], ['elR', 0.43, 1.18, -0.08, 0.16], ['body', -0.25, 1.12, 0.18, 0.2], ['body', 0.1, 1.12, 0.2, 0.26], ['body', 0.28, 1.12, 0.12, 0.16]]) add('spike', b, 0xd8f4ff, [0.06, h, 0.06], [x, y - h / 2, z], { rx: PI, glow: 0.5 });
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) add('spike', sd < 0 ? 'armL' : 'armR', 0xc8f0ff, [0.09, 0.26, 0.09], [0.46 * sd, 1.78, -0.06 + i * 0.07], { rz: (-0.4 + i * 0.4) * sd, glow: 0.4 }); return; }
  if (L === 'clown') { /* a big red nose, puffs of bright hair, a ruffle collar, pom buttons, oversized shoes */
    human(K, { ...o, noCollar: true, noPocket: true, shoes: 0xe83030 }, { ...Z, hair: 'none' });
    add('ico1', 'head', 0xff2a2a, [0.15, 0.15, 0.15], [0, 2.07, F + 0.07]); add('box', 'head', 0xffffff, [0.36, 0.05, 0.03], [0, 1.99, F + 0.01], { flat: true });
    for (const sd of [-1, 1]) { add('ico1', 'head', o.hair, [0.34, 0.32, 0.34], [0.36 * sd, 2.3, -0.05]); add('box', sd < 0 ? 'knL' : 'knR', 0xe83030, [0.28, 0.14, 0.56], [0.16 * sd, 0.08, 0.14]); }
    add('ico1', 'head', o.hair, [0.26, 0.2, 0.26], [0, 2.48, -0.06]);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; add('ico', 'body', i % 2 ? 0xffffff : 0xffd020, [0.16, 0.1, 0.16], [cos(a) * 0.22, 1.74, sin(a) * 0.2]); }
    for (const [y, c] of [[1.5, 0xff3a5a], [1.32, 0x3a7aff], [1.16, 0x4ad04a]]) add('ico1', 'body', c, [0.11, 0.11, 0.08], [0, y, 0.22]); return; }
  if (L === 'gummy') { /* one candy colour all over, a sheen and sugar sparkles, a gumdrop top */
    human(K, { ...o, noBelt: true, noCollar: true, noPocket: true, shoes: sh(o.shirt, 0.8), hands: o.shirt }, { ...Z, hair: 'none' });
    add('dome', 'head', mix(o.skin, 0xffffff, 0.15), [0.82, 0.5, 0.78], [0, 2.26, -0.02]);
    for (const [b, x, y, z] of [['head', -0.15, 2.38, 0.28], ['body', -0.22, 1.56, 0.21], ['armL', -0.47, 1.52, 0.09], ['head', 0.2, 2.45, 0.15]]) add('box', b, 0xffffff, [0.1, 0.04, 0.02], [x, y, z], { glow: 0.7, rz: 0.5, flat: true });
    const R = rng(31); for (let i = 0; i < 14; i++) add('ico', i < 5 ? 'head' : 'body', 0xffffff, [0.035, 0.035, 0.035], i < 5 ? [(R() - 0.5) * 0.6, 2.2 + R() * 0.3, 0.2 + R() * 0.12] : [(R() - 0.5) * 0.6, 1.05 + R() * 0.65, 0.2], { glow: 0.8 }); return; }
  if (L === 'bot') { /* a scrap robot: a box head with a visor and an antenna, a grille jaw, a chest panel with lights, rivets, pipe limbs */
    human(K, { ...o, noCollar: true, noPocket: true, longSleeve: true, cuff: 0x5a6068, hands: 0x5a6068, shoes: 0x3a3e44 }, { ...Z, noHead: true });
    add('box', 'head', o.skin, [0.62, 0.52, 0.56], [0, 2.18, 0]); add('box', 'head', 0x2a2e34, [0.5, 0.14, 0.04], [0, 2.22, 0.28], { flat: true }); add('box', 'head', v.eye ?? 0xff3a2a, [0.2, 0.08, 0.04], [-0.08, 2.22, 0.3], { glow: true, flat: true });
    add('limb', 'head', 0x5a6068, [0.04, 0.3, 0.04], [0.18, 2.58, 0]); add('ico', 'head', v.eye ?? 0xff3a2a, [0.09, 0.09, 0.09], [0.18, 2.75, 0], { glow: true }); sym('limb8', 'head', 0x5a6068, [0.12, 0.06, 0.12], [-0.33, 2.18, 0], { rz: PI / 2 });
    add('box', 'jaw', sh(o.skin, 0.8), [0.46, 0.14, 0.4], [0, 1.88, 0.05]); for (let i = 0; i < 4; i++) add('box', 'jaw', 0x2a2e34, [0.04, 0.09, 0.02], [-0.12 + i * 0.08, 1.88, 0.255], { flat: true });
    add('box', 'body', 0x3a3e44, [0.36, 0.26, 0.03], [0, 1.45, 0.21], { flat: true }); for (const [x, c] of [[-0.1, 0x4aff6a], [0, 0xffd040], [0.1, 0xff3a2a]]) add('ico', 'body', c, [0.06, 0.06, 0.04], [x, 1.49, 0.23], { glow: true });
    for (const [x, y] of [[-0.3, 1.66], [0.3, 1.66], [-0.28, 1.2], [0.28, 1.2], [-0.27, 2.38], [0.27, 2.38]]) add('ico', y > 2 ? 'head' : 'body', 0xc8ccd0, [0.05, 0.05, 0.04], [x, y, y > 2 ? 0.28 : 0.21]); return; }
  if (L === 'sea') { /* a drowned sailor: striped shirt, square collar, a white cap, seaweed hanging off, barnacles, a starfish */
    human(K, { ...o, noPocket: true, collar: 0x2a3a6a }, { ...Z, hair: 'short' });
    for (const y of [1.22, 1.36, 1.5]) add('limb8', 'body', 0x2a3a6a, [0.72, 0.035, 0.43], [0, y, 0], { flat: true });
    add('box', 'body', 0x2a3a6a, [0.6, 0.34, 0.03], [0, 1.6, -0.22], { flat: true, rx: -0.1 }); add('box', 'body', 0xffffff, [0.5, 0.02, 0.035], [0, 1.5, -0.225], { flat: true });
    add('limb8', 'head', 0xffffff, [0.66, 0.16, 0.66], [0, 2.44, -0.02]); add('limb8', 'head', 0xf0f0f0, [0.74, 0.04, 0.74], [0, 2.36, -0.02]);
    for (const [b, x, y, z, h] of [['head', -0.3, 2.2, 0.1, 0.42], ['armR', 0.47, 1.45, 0.08, 0.36], ['body', -0.22, 1.05, 0.2, 0.32], ['elL', -0.45, 1.1, 0.07, 0.3]]) add('box', b, 0x2f6a3a, [0.05, h, 0.02], [x, y - h / 2, z], { rz: 0.15 });
    for (const [b, x, y, z] of [['knL', -0.2, 0.3, 0.1], ['knR', 0.12, 0.22, 0.12], ['legL', -0.22, 0.75, 0.1], ['armL', -0.5, 1.4, 0.05]]) add('ico', b, 0xb8b0a0, [0.07, 0.05, 0.07], [x, y, z]);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; add('box', 'body', 0xff8a3a, [0.035, 0.11, 0.02], [0.18 + sin(a) * 0.05, 1.3 + cos(a) * 0.05, 0.225], { rz: -a, flat: true }); } return; }
  if (L === 'haunt') { /* pale and faintly glowing, a tattered sheet hem, chains on the wrists, hollow purple eyes */
    K.ghost(0.35); human(K, { ...o, noBelt: true, noCollar: true, noPocket: true, shoes: o.pants }, { ...Z, hair: 'long' });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; add('spike', 'body', o.shirt, [0.16, 0.3 + (i % 3) * 0.08, 0.1], [cos(a) * 0.32, 0.88 - (i % 3) * 0.04, sin(a) * 0.24], { rx: PI, ry: -a }); }
    add('box', 'body', o.shirt, [0.8, 0.5, 0.48], [0, 1.0, 0], { taper: [1.25, 0.95] });
    K.ghost(0); for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) add('limb8', sd < 0 ? 'elL' : 'elR', 0x4a4a52, [0.12, 0.03, 0.06], [0.43 * sd + (i % 2 ? 0.03 : 0), 1.06 - i * 0.06, 0.1 + i * 0.02], { rx: i % 2 ? 0.3 : PI / 2, flat: true });
    return; }
  human(K, o, Z); }

/* ---------- Horde Havoc's mutations: an ordinary zombie that has turned into something worse; v.mut picks which ---------- */
function mutant(K, o, v) { const { add, sym } = K, m = v.mut, Z = { ...v, zombie: true };
  const T = (c) => (!v.gland || !v.look || v.look === 'classic' ? c : mix(c, v.gland, 0.55));
  if (m === 'giant') { zbody(K, { ...o, noPocket: true, noCollar: true }, { ...Z, build: 1.45 });
    /* slab shoulders, a huge chest, fists like bricks, iron plates and a chain */
    sym('ico1', 'body', sh(o.skin, 0.9), [0.42, 0.34, 0.44], [-0.44, 1.62, 0]); add('box', 'body', sh(o.skin, 0.95), [0.7, 0.3, 0.16], [0, 1.58, 0.17], { taper: [0.8, 1] });
    sym('box', 'armL', 0x3a3438, [0.36, 0.12, 0.42], [-0.5, 1.78, 0], { rz: -0.35 }); sym('ico', 'armL', 0x8a8f99, [0.07, 0.07, 0.07], [-0.5, 1.84, 0.15]);
    for (const sd of [-1, 1]) { const eb = sd < 0 ? 'elL' : 'elR'; add('box', eb, sh(o.skin, 0.85), [0.26, 0.24, 0.22], [0.43 * sd, 0.98, 0]); add('limb8', eb, 0x6a6a72, [0.22, 0.07, 0.22], [0.43 * sd, 1.12, 0], { flat: true }); }
    for (let i = 0; i < 6; i++) add('ico', 'body', 0x8a8f99, [0.09, 0.07, 0.05], [-0.36 + i * 0.14, 1.66 - i * 0.1, 0.25 - (i % 2) * 0.02]);
    return; }
  zbody(K, { ...o, longSleeve: m === 'reanimator' }, { ...Z, build: m === 'exploder' || m === 'stinker' ? 1.15 : m === 'screamer' ? 0.9 : 1, hair: m === 'screamer' ? 'long' : m === 'party' || m === 'charger' || m === 'shocker' ? 'none' : v.hair });
  if (m === 'spitter') { /* a swollen glowing throat sac, puffed cheeks, green drool and splashes */
    add('ico1', 'body', T(0x3a8a1a), [0.5, 0.42, 0.34], [0, 1.72, 0.2]); add('ico1', 'body', T(0x7dff3a), [0.44, 0.36, 0.3], [0, 1.73, 0.27], { glow: true }); for (const [x, y] of [[-0.12, 1.8], [0.1, 1.66], [0.16, 1.82]]) add('ico', 'body', T(0x3a8a1a), [0.07, 0.07, 0.05], [x, y, 0.41]);
    sym('ico1', 'head', T(0x9adf5a), [0.2, 0.18, 0.15], [-0.22, 1.99, 0.25], { glow: 0.6 });
    for (const [x, h] of [[-0.06, 0.18], [0.05, 0.26], [0.12, 0.12]]) add('spike', 'jaw', T(0x9dff5a), [0.05, h, 0.05], [x, 1.68 - h / 2, 0.24], { rx: PI, glow: true });
    for (const [x, y] of [[-0.18, 1.45], [0.1, 1.3], [0.2, 1.52]]) add('box', 'body', T(0x6adf2a), [0.13, 0.1, 0.02], [x, y, 0.21], { flat: true, glow: true }); }
  if (m === 'exploder') { /* a bloated belly glowing orange through cracks, boils, tiny arms of fuse wire */
    add('ico1', 'body', T(0xd86a2a), [0.86, 0.72, 0.68], [0, 1.3, 0.1]);
    for (const [x, y, r] of [[-0.18, 1.42, 0.6], [0.12, 1.25, -0.4], [0.05, 1.5, 0.1], [-0.08, 1.15, 1.2], [0.25, 1.38, 0.9]]) add('box', 'body', T(0xffc04a), [0.2, 0.035, 0.03], [x, y, 0.44], { rz: r, glow: true, flat: true });
    for (const [x, y, z] of [[-0.3, 1.45, 0.3], [0.32, 1.2, 0.3], [0.1, 1.62, 0.3], [-0.25, 1.1, 0.33]]) add('ico', 'body', T(0xffe04a), [0.09, 0.09, 0.07], [x, y, z], { glow: true });
    add('limb', 'body', 0x2a2a2a, [0.03, 0.3, 0.03], [0.2, 1.75, -0.2], { rz: -0.5 }); add('ico', 'body', T(0xffe04a), [0.08, 0.08, 0.08], [0.33, 1.88, -0.2], { glow: true }); }
  if (m === 'screamer') { /* gaunt, a gaping black mouth ringed red, the jaw hanging to the chest, hair wild */
    add('box', 'head', 0x0a0404, [0.26, 0.3, 0.06], [0, 1.94, 0.3], { taper: [0.7, 1] }); add('box', 'head', T(0xff3a6a), [0.3, 0.035, 0.04], [0, 2.1, 0.31], { glow: true });
    add('box', 'jaw', 0x0a0404, [0.24, 0.2, 0.06], [0, 1.78, 0.26]); add('box', 'jaw', T(0xff3a6a), [0.26, 0.035, 0.04], [0, 1.68, 0.27], { glow: true });
    for (let i = 0; i < 3; i++) { const r = 0.2 + i * 0.12; add('rib', 'head', T(0xff3a6a), [r, r, r * 0.5], [0, 1.94, 0.45 + i * 0.12], { glow: true, rx: -PI / 2, ry: -PI * 0.45 }); }
    for (let i = 0; i < 5; i++) add('spike', 'head', o.hair ?? 0x2a2a2a, [0.12, 0.3, 0.12], [-0.28 + i * 0.14, 2.45, -0.1], { rz: (i - 2) * 0.45, rx: -0.3 }); }
  if (m === 'crawler') { /* a row of purple spines down the back, long clawed fingers, a lizard tail */
    for (let i = 0; i < 6; i++) add('spike', i < 2 ? 'head' : 'body', T(0xb04aff), [0.2, 0.46 - i * 0.03, 0.2], [0, i < 2 ? 2.42 - i * 0.12 : 1.78 - (i - 2) * 0.16, i < 2 ? -0.28 - i * 0.04 : -0.25], { rx: -0.75, glow: i % 2 === 0 ? true : 0.4 });
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) add('spike', sd < 0 ? 'elL' : 'elR', 0xd8c8ff, [0.05, 0.2, 0.05], [0.43 * sd - 0.05 + i * 0.05, 0.84, 0.03], { rx: PI });
    for (let i = 0; i < 4; i++) add('limb', 'body', i % 2 ? T(0x8a3ad0) : T(0x9a4ae0), [0.2 - i * 0.04, 0.3, 0.2 - i * 0.04], [0, 0.95 - i * 0.12, -0.3 - i * 0.22], { rx: -1.1 - i * 0.15 }); }
  if (m === 'charger') { /* ram horns, a bone plate on the brow, steel shoulder plates, head down */
    for (const sd of [-1, 1]) { for (let i = 0; i < 8; i++) { const a = -0.6 + i * 0.72, r = 0.17 - i * 0.014; add('ico1', 'head', i === 7 ? 0xf0e6c8 : i % 2 ? 0x7a6a4a : 0x8a7a58, [r, r, r], [sd * (0.33 + i * 0.022), 2.22 + cos(a) * 0.2, -0.02 - sin(a) * 0.2]); }
      add('box', 'armL', 0x8a8f99, [0.34, 0.12, 0.4], [-0.47, 1.76, 0], { rz: -0.4 }); }
    add('box', 'head', 0xcfc8b4, [0.5, 0.12, 0.12], [0, 2.32, 0.3], { rx: -0.3 }); add('box', 'body', 0x8a8f99, [0.7, 0.4, 0.06], [0, 1.45, 0.22], { taper: [0.8, 1] }); }
  if (m === 'stinker') { /* a sagging belly, yellow-brown stains, a ring of stink lumps round the middle and a buzz of flies */
    add('ico1', 'body', sh(o.shirt, 0.9), [0.78, 0.55, 0.56], [0, 1.18, 0.07]);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; add('ico1', 'body', i % 2 ? 0x9a8a2a : 0x7a7a2a, [0.22, 0.18, 0.22], [cos(a) * 0.52, 0.95 + (i % 3) * 0.06, sin(a) * 0.45]); }
    for (const [x, y] of [[-0.15, 1.3], [0.2, 1.1]]) add('box', 'body', 0x8a7a1a, [0.18, 0.15, 0.02], [x, y, 0.36], { flat: true });
    for (const [x, y, z] of [[0.3, 2.5, 0.2], [-0.35, 2.4, 0.1], [0.1, 2.65, -0.15], [-0.15, 2.7, 0.25]]) add('ico', 'head', 0x111111, [0.05, 0.04, 0.05], [x, y, z]); }
  if (m === 'shocker') { /* three glowing lightning rods out of the skull, a battery pack, cyan cracks and sparks at the fingertips */
    for (const [x, h, r] of [[-0.2, 0.5, 0.35], [0, 0.65, 0], [0.2, 0.5, -0.35]]) { add('limb', 'head', 0x5a5a62, [0.06, h, 0.06], [x, 2.4 + h / 2, 0], { rz: r }); add('ico', 'head', T(0x4ae8ff), [0.12, 0.12, 0.12], [x - sin(r) * h, 2.4 + h * cos(r), 0], { glow: true }); }
    add('box', 'body', 0x3a3a44, [0.42, 0.46, 0.2], [0, 1.42, -0.3]); add('box', 'body', T(0x4ae8ff), [0.3, 0.06, 0.02], [0, 1.5, -0.41], { glow: true }); add('box', 'body', T(0x4ae8ff), [0.3, 0.06, 0.02], [0, 1.36, -0.41], { glow: true });
    for (const [x, y, r] of [[-0.15, 1.5, 0.8], [0.1, 1.3, -0.6], [0.2, 1.55, 0.3]]) add('box', 'body', T(0x4ae8ff), [0.18, 0.03, 0.02], [x, y, 0.215], { rz: r, glow: true, flat: true });
    for (const sd of [-1, 1]) add('ico', sd < 0 ? 'elL' : 'elR', T(0x9af4ff), [0.12, 0.12, 0.12], [0.43 * sd, 0.86, 0], { glow: true }); }
  if (m === 'party') { /* a striped party hat with a pom, a glow necklace, a disco shirt, a party horn */
    add('cone', 'head', 0xff4ad8, [0.42, 0.62, 0.42], [0.04, 2.72, -0.02], { rz: -0.15 }); for (const y of [2.55, 2.75]) add('limb8', 'head', 0xffe24a, [0.4 - (y - 2.5) * 1.1, 0.04, 0.4 - (y - 2.5) * 1.1], [0.04 + (2.55 - y) * 0.15, y, -0.02], { rz: -0.15, glow: true });
    add('ico1', 'head', 0xffe24a, [0.16, 0.16, 0.16], [0.13, 3.04, -0.02], { glow: true });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; add('ico', 'body', [0x4affe0, 0xff4ad8, 0xffe24a][i % 3], [0.07, 0.07, 0.07], [cos(a) * 0.2, 1.7, sin(a) * 0.2 + 0.03], { glow: true }); }
    for (const [x, y, c] of [[-0.2, 1.5, 0xffe24a], [0.15, 1.35, 0x4affe0], [-0.05, 1.22, 0xff4ad8], [0.22, 1.55, 0xff4ad8]]) add('box', 'body', c, [0.08, 0.08, 0.02], [x, y, 0.21], { flat: true, glow: true });
    add('cone', 'jaw', 0xffe24a, [0.08, 0.34, 0.08], [0.05, 1.92, 0.42], { rx: PI / 2 }); }
  if (m === 'reanimator') { /* a stained lab coat, goggles, a glowing purple brain jar floating overhead, vials on the belt */
    add('box', 'body', 0xe8e8ee, [0.78, 0.62, 0.44], [0, 1.42, 0], { taper: [0.92, 1] }); sym('box', 'body', 0xe8e8ee, [0.3, 0.5, 0.46], [-0.18, 0.92, 0], { taper: [1.1, 1] });
    add('box', 'body', T(0x8a3ad0), [0.16, 0.12, 0.02], [0.18, 1.25, 0.23], { flat: true });
    add('box', 'head', 0x3a3a44, [0.72, 0.07, 0.06], [0, 2.18, 0.3], { flat: true }); sym('limb8', 'head', T(0xc04aff), [0.15, 0.06, 0.15], [-0.14, 2.18, 0.34], { rx: PI / 2, glow: true });
    add('ico1', 'head', T(0xc04aff), [0.42, 0.34, 0.4], [0, 3.02, 0], { glow: true }); add('box', 'head', sh(T(0xc04aff), 0.6), [0.03, 0.3, 0.38], [0, 3.06, 0], { flat: true }); add('limb8', 'head', 0x5a5a62, [0.36, 0.06, 0.36], [0, 2.82, 0]);
    for (const [x, c] of [[-0.25, T(0x7dff3a)], [-0.12, T(0xc04aff)], [0.25, T(0x4ae8ff)]]) add('limb', 'body', c, [0.06, 0.14, 0.06], [x, 1.05, 0.22], { glow: true }); }
  if (m === 'lobber') { /* one massive throwing arm with a boulder, a sling of rocks over the back */
    add('ico1', 'armR', sh(o.skin, 0.9), [0.34, 0.42, 0.34], [0.5, 1.48, 0]); add('ico1', 'elR', sh(o.skin, 0.85), [0.3, 0.36, 0.3], [0.48, 1.18, 0]);
    add('ico', 'elR', 0x8a8a8a, [0.6, 0.55, 0.6], [0.5, 0.82, 0.05]); add('ico', 'elR', 0x6a6a6a, [0.3, 0.25, 0.3], [0.62, 0.9, 0.2]);
    add('box', 'body', 0x6a4426, [0.08, 0.9, 0.04], [0, 1.4, 0.22], { rz: 0.7, flat: true }); for (const [x, y] of [[-0.18, 1.45], [0.05, 1.55], [-0.05, 1.28]]) add('ico', 'body', 0x7a7a7a, [0.24, 0.22, 0.22], [x, y, -0.32]); }
  if (m === 'sticky') { /* glowing lime goo slopping off the back, arm and head, with drips */
    add('ico1', 'body', T(0xb6ff3a), [0.8, 0.95, 0.4], [0, 1.45, -0.3], { glow: true }); add('ico1', 'head', T(0xb6ff3a), [0.5, 0.3, 0.5], [0.08, 2.4, -0.08], { glow: true });
    add('ico1', 'elL', T(0xb6ff3a), [0.26, 0.4, 0.26], [-0.43, 1.1, 0], { glow: true });
    for (const [b, x, y, z, h] of [['body', -0.25, 1.0, -0.3, 0.3], ['body', 0.2, 0.95, -0.28, 0.24], ['head', -0.2, 2.3, 0.22, 0.2], ['elL', -0.43, 0.85, 0, 0.2]]) add('spike', b, T(0xc6ff5a), [0.08, h, 0.08], [x, y - h / 2, z], { rx: PI, glow: true }); }
  }

/* ---------- the far stand-in (crowd.js, Air Raid's horde): the same design with fewer facets and no small bits, drawn
   instanced: aPart = (colour slot, limb), aCol = the shade (slot parts) or the colour (fixed parts), aGlow. Limbs: 1/2 thighs,
   5/6 shins (they bend at the knee), 3/4 upper arms, 7/8 forearms, 9 head. One draw for hundreds of people. ---------- */
export const SCULPT = typeof location === 'undefined' || !/[?&]fig=old/.test(location.search);
const LIMB = { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, knL: 5, knR: 6, elL: 7, elR: 8, head: 9, jaw: 9 }, cgCache = new Map();
export function crowdGeo(design, v = {}) { const k0 = { ...v }; for (const c of COLKEYS) delete k0[c]; const key = design + JSON.stringify(k0); let out = cgCache.get(key); if (out) return out;
  const K = kit(true); DESIGNS[design](K, v); const g = K.build(), n = g.attributes.position.count, sl = g.attributes.aSlot.array, si = g.attributes.skinIndex.array, ap = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { ap[i * 2] = sl[i] > 0.5 ? sl[i] - 1 : 5; ap[i * 2 + 1] = LIMB[BONES[si[i * 4]]]; }
  out = new THREE.BufferGeometry(); out.setAttribute('position', g.attributes.position); out.setAttribute('normal', g.attributes.normal); out.setAttribute('aCol', g.attributes.color); out.setAttribute('aGlow', g.attributes.aGlow); out.setAttribute('aPart', new THREE.BufferAttribute(ap, 2));
  out.computeBoundingSphere(); cgCache.set(key, out); return out; }
/* its shader (for createCrowd's opt.shader): iAnim = (step phase, stride, arms: 0 swinging, 1 held out, 2 up in the air) */
export function sculptCrowdShader(sh) { sh.vertexShader = sh.vertexShader
  .replace('#include <common>', `#include <common>
attribute vec2 aPart; attribute vec3 aCol; attribute float aGlow; attribute vec3 iShirt; attribute vec3 iPants; attribute vec3 iSkin; attribute vec3 iHair; attribute vec3 iAnim; varying float vGlow;
vec3 rotX(vec3 p, float py, float a) { float c = cos(a), s = sin(a), dy = p.y - py; return vec3(p.x, py + dy * c - p.z * s, dy * s + p.z * c); }`)
  .replace('#include <begin_vertex>', `#include <begin_vertex>
  vGlow = aGlow; float ph = iAnim.x, st = iAnim.y, zm = iAnim.z, sw = sin(ph) * st, L = aPart.y;
  if (L > 0.5 && L < 8.5) { bool leg = L < 2.5 || (L > 4.5 && L < 6.5); float s1 = (L < 1.5 || (L > 2.5 && L < 3.5) || (L > 4.5 && L < 5.5) || (L > 6.5 && L < 7.5)) ? 1.0 : -1.0;
    if (leg) { if (L > 4.5) transformed = rotX(transformed, 0.49, 0.08 + max(0.0, -cos(ph) * s1) * 1.3 * st); transformed = rotX(transformed, 0.95, sw * s1); }
    else { float ang = zm > 1.5 ? -2.7 + sin(ph * 1.7 + L * 1.3) * 0.4 : mix(-sw * s1 * 0.8, -1.35 + sin(ph + L) * 0.15, min(zm, 1.0));
      if (L > 6.5) transformed = rotX(transformed, 1.32, zm > 0.5 && zm < 1.5 ? -0.22 : -0.5); transformed = rotX(transformed, 1.64, ang); } }
  if (L > 8.5) transformed = rotX(transformed, 1.74, sin(ph * 0.5) * 0.1);
  transformed.y += abs(sin(ph)) * 0.06 * st;`)
  .replace('#include <color_vertex>', '#include <color_vertex>\n  vColor.rgb = aPart.x < 0.5 ? iShirt * aCol : aPart.x < 1.5 ? iPants * aCol : aPart.x < 2.5 ? iSkin * aCol : aPart.x < 3.5 ? iHair * aCol : aCol;');
  sh.fragmentShader = FS(sh); }

/* ---------- making one ---------- */
export const DESIGNS = {
  civilian: (K, v) => human(K, { shirt: SL1, pants: SL2, skin: SL3, hair: v.bald ? null : SL4, shoes: 0x3a2a22, tie: v.tie }, v),
  zombie: (K, v) => human(K, zcols(v), { ...v, zombie: true }),
  skeleton: (K, v) => skeleton(K, v),
  rattlebones: (K, v) => skeleton(K, { ...v, sinister: true }),
  gourd: (K, v) => gourd(K, { shirt: 0x8a4a2a, pants: 0x3a4a6a, skin: 0x7a8a4a, shoes: 0x3a2a1a }, v),
  firefighter: (K, v) => firefighter(K, v),
  mutant: (K, v) => mutant(K, zcols(v), v),
  horde: (K, v) => zbody(K, zcols(v), v),
};
const zcols = (v) => ({ shirt: SL1, pants: SL2, skin: SL3, hair: v.bald ? null : SL4, shoes: 0x2a2a22 });
const COLKEYS = ['shirt', 'pants', 'skin', 'hairC'], DEF = { civilian: [0x4f8fd6, 0x3b3f55, 0xf0c9a6, 0x5a3a22], zombie: [0x55704a, 0x34422a, 0x9cd87a, 0x2a3a1e] };
const geoCache = new Map();
export function figureGeo(design, v = {}) { const k = { ...v }; for (const c of COLKEYS) delete k[c]; delete k.panic; const key = design + JSON.stringify(k); let g = geoCache.get(key); if (g) return g; const K = kit(); DESIGNS[design](K, v); g = K.build(); geoCache.set(key, g); return g; }
export function makeFigure(design, v = {}) {
  const d = DEF[design] || DEF.zombie, cols = COLKEYS.map((c, i) => v[c] ?? d[i]), geo = figureGeo(design, v), mesh = new THREE.SkinnedMesh(geo, figMat(cols)), bones = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
  REST.forEach(([par, x, y, z], i) => { bones[i].position.set(x, y, z); if (par >= 0) bones[par].add(bones[i]); });
  const g = new THREE.Group(); g.add(mesh); mesh.add(bones[0]); g.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.frustumCulled = false;
  const u = Object.fromEntries(BONES.map((n, i) => [n, bones[i]])), zombie = design === 'zombie' || design === 'rattlebones' || design === 'gourd' || design === 'mutant' || design === 'horde';
  g.userData = { ...u, mesh, cols, fd: design, fv: v, zombie, bony: design === 'skeleton' || design === 'rattlebones' || v.look === 'bones', rattle: design === 'rattlebones' || v.look === 'bones', phase: Math.random() * 6, idle: Math.random() * 6, lean: zombie ? 0.12 + Math.random() * 0.12 : 0, limp: 0.5 + Math.random() * 0.5,
    tilt: (Math.random() - 0.5) * 0.4, armOff: (Math.random() - 0.5) * 0.5, stride: 0.92 + Math.random() * 0.16, panic: !!v.panic };
  if (zombie) { u.armL.rotation.x = -1.3; u.armR.rotation.x = -1.3; }
  return g;
}

/* ---------- on top of animateWalk: knees, elbows, jaw, skeleton rattle (absolute values, so it never drifts) ---------- */
export function animateJoints(g) { const u = g.userData; if (!u.knL) return; const sp = Math.max(u.sp ?? 1, 0), ph = u.phase, c = cos(ph), t = u.idle;
  if (u.zombie) { const lim = u.limp || 0.7; u.knL.rotation.x = 0.22 + max(0, c) * 0.7 * sp; u.knR.rotation.x = 0.1 + max(0, -cos(ph + 0.7)) * 0.25 * lim * sp; /* one knee stiff: that foot drags */
    u.elL.rotation.x = -0.18 - sin(ph + 1) * 0.12; u.elR.rotation.x = -0.32 + sin(ph) * 0.12; u.armR.rotation.x += u.armOff || 0; u.armL.rotation.z += 0.05; u.armR.rotation.z -= 0.08;
    u.head.rotation.z += u.tilt || 0; if (sin(t * 0.37 + u.limp * 9) > 0.93) u.head.rotation.x -= 0.25; /* now and then it looks up */
    u.jaw.rotation.x = 0.22 + max(0, sin(ph * 1.6)) * 0.3; }
  else { const run = sp > 1.05, K = run ? 1.6 : 0.95; u.knL.rotation.x = 0.06 + max(0, -c) * K * min(sp, 1.2); u.knR.rotation.x = 0.06 + max(0, c) * K * min(sp, 1.2);
    const el = u.panic ? -0.5 : run ? -1.35 : -0.35; u.elL.rotation.x = el - max(0, sin(ph)) * 0.25; u.elR.rotation.x = el - max(0, -sin(ph)) * 0.25; u.jaw.rotation.x = 0; }
  if (u.bony) { u.jaw.rotation.x = (u.rattle ? 0.1 : 0.05) + abs(sin(ph * 1.3 + t)) * (u.rattle ? 0.4 : 0.3); u.head.rotation.z += sin(t * 37) * (u.rattle ? 0.05 : 0.02); u.head.rotation.x += sin(t * 29) * 0.02;
    u.knL.rotation.x *= 1.25; u.knR.rotation.x *= 1.25; if (u.rattle) { u.armL.rotation.z += sin(t * 31) * 0.05; u.armR.rotation.y = sin(t * 23) * 0.12; } }
}

/* the sculpted finish for models built from merged parts (the Grave Giants): shapes pushed in and out a little so they look
   hand-carved, and shading baked into the vertex colours: lighter towards the top and on upward faces, darker underneath,
   neighbouring facets a touch different. */
const _lp = new THREE.Vector3();
export function lumpy(g, amt, bulge = 0) { g = g.clone(); const P = g.attributes.position; if (!g.attributes.normal) g.computeVertexNormals(); const N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) { _lp.fromBufferAttribute(P, i); const h = Math.sin(_lp.x * 37.1 + _lp.y * 91.7 + _lp.z * 53.3) * 43758.5453, r = (h - Math.floor(h)) - 0.5, b = bulge ? 1 + bulge * Math.cos(Math.min(1, Math.abs(_lp.y) / 0.5) * Math.PI / 2) : 1;
    P.setXYZ(i, _lp.x * b + N.getX(i) * r * amt, _lp.y + N.getY(i) * r * amt, _lp.z * b + N.getZ(i) * r * amt); } g.computeVertexNormals(); return g; }
export function sculptBake(root) { root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root), y0 = bb.min.y, hh = (bb.max.y - bb.min.y) || 1, inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), NM = new THREE.Matrix3(), v = new THREE.Vector3(), nv = new THREE.Vector3();
  root.traverse((m) => { if (!m.isMesh || !m.geometry.attributes.color || m.userData.baked) return; let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); /* (its smooth normals stay: the outline follows them; the paint is flat-shaded anyway) */ M.multiplyMatrices(inv, m.matrixWorld); NM.getNormalMatrix(M);
    const P = g.attributes.position, N = g.attributes.normal, Cc = g.attributes.color;
    for (let i = 0; i < P.count; i += 3) { let cy = 0; for (let k = 0; k < 3; k++) cy += v.fromBufferAttribute(P, i + k).applyMatrix4(M).y / 3; const ny = nv.fromBufferAttribute(N, i).applyMatrix3(NM).normalize().y || 0, h = Math.min(1, Math.max(0, (cy - y0) / hh));
      const hj = Math.sin((i + 7) * 12.9898) * 43758.5453, jit = (hj - Math.floor(hj)) - 0.5, f = (0.72 + 0.3 * Math.sqrt(h)) * (1 + 0.16 * ny - 0.32 * Math.max(0, -ny)) * (1 + jit * 0.13);
      for (let k = 0; k < 3; k++) Cc.setXYZ(i + k, Cc.getX(i + k) * f, Cc.getY(i + k) * f, Cc.getZ(i + k) * f); }
    m.geometry = g; m.userData.baked = true; }); return root; }
