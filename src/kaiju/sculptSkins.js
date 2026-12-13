/* Kaiju Madness: the sculpted Halloween pieces (Dec 2026 overhaul, KSET.sculpt in kaijuStyle.js).
   A carved jack-o'-lantern head (ribbed lobes with deep grooves, a crooked stem with a curl of vine and a leaf, an angry
   carved face glowing from inside, flames out of the lid) and a crooked witch's hat (bent tip, wavy brim, orange band with
   a buckle) with scallop-winged bats. Shading is baked into the vertex colours like the sculpted people (figure2.js):
   lighter tops, darker undersides and grooves. Every piece is marked keepMat, so the cartoon finish outlines it but keeps
   its own colours. Shapes are built once and shared. */
import * as THREE from 'three';

const cache = new Map(), once = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
const C = new THREE.Color(), _v = new THREE.Vector3();
/* bake colours: col(x, y, z, ny) -> hex or [r, g, b]; flat facets, as the people */
function bake(g, col) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, A = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i += 3) { _v.set(0, 0, 0); for (let k = 0; k < 3; k++) _v.x += P.getX(i + k) / 3, _v.y += P.getY(i + k) / 3, _v.z += P.getZ(i + k) / 3;
    const c = col(_v.x, _v.y, _v.z, N.getY(i), i); if (Array.isArray(c)) C.setRGB(c[0], c[1], c[2]); else C.setHex(c);
    for (let k = 0; k < 3; k++) { A[(i + k) * 3] = C.r; A[(i + k) * 3 + 1] = C.g; A[(i + k) * 3 + 2] = C.b; } }
  g.setAttribute('color', new THREE.BufferAttribute(A, 3)); return g; }
const jit = (i) => { const h = Math.sin(i * 12.9898) * 43758.5453; return (h - Math.floor(h)) - 0.5; };
const shade = (hex, f) => { C.setHex(hex); return [C.r * f, C.g * f, C.b * f]; };
const mats = new Map(); const vmat = (glow = 0) => { const k = 'v' + glow; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: glow, side: THREE.DoubleSide })); return mats.get(k); };
const bmat = (c) => { const k = 'b' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); return mats.get(k); };
function mesh(parent, geo, mt, x = 0, y = 0, z = 0, line = true) { const m = new THREE.Mesh(geo, mt); m.position.set(x, y, z); m.userData.keepMat = true; if (!line) m.userData.noLine = true; parent.add(m); return m; }

/* ---------- the pumpkin ---------- */
const LOBES = 8, SY = 0.8, R = 0.31;
const lobeR = (th) => 0.88 + 0.12 * Math.sqrt(Math.abs(Math.cos(th * LOBES / 2))); /* 1 on a lobe, 0.88 in a groove */
function pumpkinGeo() { return once('pk', () => { const g = new THREE.SphereGeometry(R, LOBES * 4, 12), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i); const th = Math.atan2(_v.x, _v.z), lr = lobeR(th), yy = _v.y / R; /* dimple at the top and bottom, like a real pumpkin */
    const dip = Math.pow(Math.max(0, Math.abs(yy) - 0.55) / 0.45, 2) * 0.35 * Math.sign(yy); P.setXYZ(i, _v.x * lr, (_v.y - dip * R) * SY, _v.z * lr); }
  return bake(g, (x, y, z, ny, i) => { const th = Math.atan2(x, z), gr = Math.sqrt(Math.abs(Math.cos(th * LOBES / 2))), h = y / (R * SY);
    return shade(0xff7a1a, (0.62 + 0.38 * gr) * (0.8 + 0.28 * h + 0.12 * Math.max(0, ny)) * (1 + jit(i) * 0.08)); }); }); }
/* the carved face: flat shapes bent onto the front of the pumpkin. A dark rim (the cut wall) behind a hot glow. */
function bendOnto(g, push) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), r = R * 0.985, yy = y / SY; P.setZ(i, Math.sqrt(Math.max(0.0004, r * r - x * x - yy * yy)) + push); } g.computeVertexNormals(); return g; }
function faceShapes() { return once('face', () => { const eye = (s) => { const p = new THREE.Shape(); p.moveTo(s * 0.03, 0.035); p.lineTo(s * 0.135, 0.075); p.lineTo(s * 0.11, -0.03); p.lineTo(s * 0.045, -0.035); p.closePath(); return p; };
    const nose = new THREE.Shape(); nose.moveTo(0, 0.0); nose.lineTo(0.03, -0.055); nose.lineTo(-0.03, -0.055); nose.closePath();
    const mouth = new THREE.Shape(), mw = 0.19; mouth.moveTo(-mw, -0.07); /* a wide grin with three square teeth */
    mouth.quadraticCurveTo(0, -0.115, mw, -0.07); mouth.lineTo(mw * 0.7, -0.2); mouth.quadraticCurveTo(0.08, -0.25, 0.06, -0.235); mouth.lineTo(0.06, -0.19); mouth.lineTo(0.0, -0.185); mouth.lineTo(0.0, -0.24); mouth.lineTo(-0.06, -0.235); mouth.lineTo(-0.06, -0.18); mouth.lineTo(-0.1, -0.2); mouth.lineTo(-0.1, -0.235); mouth.quadraticCurveTo(-0.15, -0.23, -mw * 0.7, -0.2); mouth.closePath();
    const shapes = [eye(-1), eye(1), nose, mouth]; const geoOf = (grow, push) => { const gs = shapes.map((s) => new THREE.ShapeGeometry(s, 3)); const m = mergeShapes(gs); m.translate(0, 0.02, 0); if (grow !== 1) m.scale(grow, grow, 1); return bendOnto(m, push); };
    return { rim: geoOf(1.12, 0.004), glow: geoOf(1, 0.009), hot: (() => { const g = new THREE.ShapeGeometry([eye(-1), eye(1)].map((s) => s), 3); g.scale(0.55, 0.55, 1); g.translate(0, 0.04, 0); return bendOnto(g, 0.013); })() }; }); }
function mergeShapes(gs) { let n = 0; for (const g of gs) n += (g.index ? g.index.count : g.attributes.position.count); const pos = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { const ng = g.index ? g.toNonIndexed() : g; pos.set(ng.attributes.position.array, o); o += ng.attributes.position.array.length; } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return m; }
/* a crooked stem: a tapered six-sided column that leans and twists; a curl of vine; one leaf */
function stemGeo() { return once('stem', () => { const g = new THREE.CylinderGeometry(0.028, 0.05, 0.16, 6, 3), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i); const k = (_v.y + 0.08) / 0.16; P.setXYZ(i, _v.x + k * k * 0.05, _v.y, _v.z - k * k * 0.02); }
  return bake(g, (x, y, z, ny, i) => shade(0x6a7a2a, (0.7 + 0.5 * ((y + 0.08) / 0.16)) * (1 + jit(i) * 0.12))); }); }
function vineGeo() { return once('vine', () => { const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 3.2, r = 0.07 - i * 0.003; pts.push(new THREE.Vector3(Math.cos(a) * r, i * 0.006, Math.sin(a) * r)); }
  return bake(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 4), (x, y, z, ny) => shade(0x4a8a2a, 0.8 + 0.3 * Math.max(0, ny))); }); }
function leafGeo() { return once('leaf', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.05, 0.03, 0.06, 0.07); s.lineTo(0.035, 0.065); s.lineTo(0.03, 0.1); s.quadraticCurveTo(0, 0.08, -0.03, 0.1); s.lineTo(-0.035, 0.065); s.lineTo(-0.06, 0.07); s.quadraticCurveTo(-0.05, 0.03, 0, 0);
  const g = new THREE.ShapeGeometry(s, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.abs(P.getX(i)) * 0.5); return bake(g, (x, y) => shade(0x3a8a2a, 0.8 + y * 3)); }); }
function flameGeo() { return once('flame', () => { const g = new THREE.ConeGeometry(0.5, 1, 6, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i); const k = _v.y + 0.5; P.setX(i, _v.x + Math.sin(k * 5) * 0.08 * k); } g.computeVertexNormals(); return g; }); }

export function sculptPumpkin(head, fx, size) { const p = new THREE.Group(); p.position.set(0, 0.02, 0.04); p.scale.setScalar(size / 0.6); head.add(p);
  const glowMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x5a1e00 }); /* its own copy: the glow inside breathes */
  mesh(p, pumpkinGeo(), glowMat); const F = faceShapes(); mesh(p, F.rim, bmat(0x2a0e04), 0, 0, 0, false); const gl = mesh(p, F.glow, bmat(0xffa52a), 0, 0, 0, false); const hot = mesh(p, F.hot, bmat(0xfff2a0), 0, 0, 0, false);
  const st = mesh(p, stemGeo(), vmat(), 0, R * SY + 0.04, 0); st.rotation.y = 0.6; mesh(st, vineGeo(), vmat(), 0.02, -0.05, 0).rotation.z = 0.2; const lf = mesh(st, leafGeo(), vmat(), -0.03, -0.05, 0.02); lf.rotation.set(-1.0, 0.4, 0.6);
  const fl = [0xff4a12, 0xff9a22, 0xffe24a].map((c, i) => { const f = new THREE.Mesh(flameGeo(), bmat(c)); f.scale.set(0.2 - i * 0.05, 0.4, 0.2 - i * 0.05); f.position.set((i - 1) * 0.08, 0.36, (i - 1) * -0.02); f.userData.keepMat = true; f.userData.noLine = true; p.add(f); return f; });
  const base = new THREE.Color(0x5a1e00); fx.push((t) => { const k = 0.85 + 0.15 * Math.sin(t * 7) + 0.08 * Math.sin(t * 17.3); glowMat.emissive.copy(base).multiplyScalar(k); gl.material.color.setRGB(1, 0.55 + 0.1 * k, 0.12 + 0.05 * k); hot.scale.setScalar(0.9 + 0.12 * k);
    fl.forEach((f, i) => { f.scale.y = 0.32 + 0.12 * Math.sin(t * 13 + i * 2); f.position.y = 0.34 + 0.04 * Math.sin(t * 9 + i); f.rotation.y = t * (2 + i); }); });
  return p; }

/* ---------- the witch's hat ---------- */
function hatGeo() { return once('hat', () => { const g = new THREE.ConeGeometry(0.3, 0.9, 9, 8, true), P = g.attributes.position; /* crumpled cone that bends back at the tip */
  for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i); const k = (_v.y + 0.45) / 0.9, wob = 1 + 0.08 * Math.sin(Math.atan2(_v.x, _v.z) * 3 + k * 6);
    P.setXYZ(i, _v.x * wob + Math.pow(k, 3) * 0.26, _v.y - Math.pow(k, 4) * 0.12, _v.z * wob - Math.pow(k, 2.5) * 0.05); } g.translate(0, 0.45, 0);
  return bake(g, (x, y, z, ny, i) => shade(0x2a1a3a, (0.75 + 0.5 * Math.max(0, ny) + 0.25 * y) * (1 + jit(i) * 0.14))); }); }
function brimGeo() { return once('brim', () => { const g = new THREE.RingGeometry(0.22, 0.52, 18, 2), P = g.attributes.position; g.rotateX(-Math.PI / 2);
  for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i); const r = Math.hypot(_v.x, _v.z), a = Math.atan2(_v.z, _v.x), k = (r - 0.22) / 0.3; P.setY(i, Math.sin(a * 3) * 0.04 * k + k * k * 0.05); }
  return bake(g, (x, y, z, ny, i) => shade(0x24162e, (0.85 + 0.4 * Math.abs(ny) - 0.1 * Math.hypot(x, z)) * (1 + jit(i) * 0.12))); }); }
function bandGeo() { return once('band', () => bake(new THREE.CylinderGeometry(0.255, 0.285, 0.1, 9, 1, true), (x, y, z, ny) => shade(0xff7a1a, 0.9 + 0.2 * Math.max(0, z / 0.28)))); }
function buckleGeo() { return once('buckle', () => { const s = new THREE.Shape(); s.moveTo(-0.06, -0.05); s.lineTo(0.06, -0.05); s.lineTo(0.06, 0.05); s.lineTo(-0.06, 0.05); s.closePath(); const h = new THREE.Path(); h.moveTo(-0.03, -0.025); h.lineTo(-0.03, 0.025); h.lineTo(0.03, 0.025); h.lineTo(0.03, -0.025); h.closePath(); s.holes.push(h);
  return bake(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), (x, y, z, ny) => shade(0xffd24a, 0.85 + 0.3 * (z > 0.01 ? 1 : 0))); }); }
function batGeo() { return once('bat', () => { const s = new THREE.Shape(); s.moveTo(0, 0.02); s.lineTo(0.1, 0.05); s.lineTo(0.2, 0.03); s.quadraticCurveTo(0.17, 0, 0.16, -0.03); s.quadraticCurveTo(0.13, -0.01, 0.11, -0.04); s.quadraticCurveTo(0.08, -0.02, 0.05, -0.04); s.quadraticCurveTo(0.03, -0.01, 0, -0.02); s.closePath();
  const g = new THREE.ShapeGeometry(s, 2); g.rotateX(-Math.PI / 2); return bake(g, (x) => shade(0x2a1a30, 0.8 + x * 2)); }); }
function batBody() { return once('batb', () => { const g = new THREE.IcosahedronGeometry(0.045, 0); g.scale(0.8, 0.8, 1.3); return bake(g, (x, y, z, ny) => shade(0x1a1020, 0.8 + 0.6 * Math.max(0, ny))); }); }

export function sculptHat(parent, at, fx, size) { const h = new THREE.Group(); h.position.copy(at); h.scale.setScalar(size); h.rotation.z = 0.15; parent.add(h);
  mesh(h, brimGeo(), vmat()); mesh(h, hatGeo(), vmat()); mesh(h, bandGeo(), vmat(), 0, 0.08, 0); const bk = mesh(h, buckleGeo(), vmat(0x3a2a00), 0, 0.03, 0.27); bk.rotation.x = 0.1;
  const tipGlow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), bmat(0xffe24a)); tipGlow.position.set(0.26, 0.78, -0.05); tipGlow.userData.keepMat = true; tipGlow.userData.noLine = true; h.add(tipGlow); /* a little star on the bent tip */
  const bats = []; for (let i = 0; i < 4; i++) { const b = new THREE.Group(); h.add(b); mesh(b, batBody(), vmat(), 0, 0, 0, false); const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), bmat(0xff5a1a)); eyes.position.set(0, 0.012, 0.055); eyes.userData.keepMat = true; eyes.userData.noLine = true; b.add(eyes);
    const w = [-1, 1].map((s) => { const wg = new THREE.Group(); wg.position.x = s * 0.02; b.add(wg); const m = mesh(wg, batGeo(), vmat(), 0, 0, 0, false); m.scale.x = s; return wg; }); bats.push({ b, w, a: i / 4 * Math.PI * 2 }); }
  fx.push((t) => { for (const B of bats) { const a = B.a + t * 1.8; B.b.position.set(Math.cos(a) * 0.75, 0.55 + Math.sin(t * 3 + B.a) * 0.15, Math.sin(a) * 0.75); B.b.rotation.y = -a; const f = Math.sin(t * 22 + B.a) * 0.8; B.w[0].rotation.z = f; B.w[1].rotation.z = -f; } tipGlow.scale.setScalar(0.8 + 0.3 * Math.sin(t * 5)); });
  return h; }
