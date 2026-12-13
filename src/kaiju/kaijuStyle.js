// The kaiju's finish (Nov 2026; Sean picked 'angry', the grumpy cartoon, for the game). New finishes for the kaiju, laid over any rig after it is built, so one switch restyles all of them.
//   'giant'  the Grave Giant look from Zombie Air Raid: flat-shaded paint with no haze, and a thin near-black outline
//   'toon'   Saturday-morning cartoon: two-tone cel shading, brighter colours, a thick black outline
//   'vinyl'  a toy figure: smooth and glossy, outlined in a darker shade of each part's own colour
// All three fill the gaps at the joints (shoulders, elbows, hips, knees, tail) with a ball of the limb's own colour, so the
// monster reads as one body rather than a stack of parts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const ball = new THREE.SphereGeometry(0.5, 16, 12);
const ramps = new Map(), ramp = (a) => { const k = a.join(); let t = ramps.get(k); if (t) return t; const d = new Uint8Array(a.length * 4); a.forEach((v, i) => d.set([v, v, v, 255], i * 4)); t = new THREE.DataTexture(d, a.length, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; ramps.set(k, t); return t; };
/* the cartoon family: line (outline width, by height), lc (outline colour), ramp (the light bands), sat / lit (how much bolder and
   brighter the colours get), eyes ('round' | 'big' | 'angry'), head (head size), cheeks */
export const TOONS = {
  toon: { line: 0.03, lc: 0x0a0a10, ramp: [110, 210, 255], sat: 1.35, lit: 1.15, eyes: 'round' },
  big: { line: 0.03, lc: 0x0a0a10, ramp: [110, 210, 255], sat: 1.35, lit: 1.15, eyes: 'big', head: 1.3 },
  angry: { line: 0, lc: 0x0a0a10, /* (no outline since Dec 13 2026: Sean, the smoother monsters look better without it; it was 0.018) */ ramp: [70, 190, 255], sat: 1.3, lit: 1.05, eyes: 'angry' },
  ink: { line: 0.05, lc: 0x000000, ramp: [60, 255], sat: 1.55, lit: 1.2, eyes: 'round' },
  neon: { line: 0.036, lc: 0x2a0a4a, ramp: [140, 225, 255], sat: 1.8, lit: 1.3, eyes: 'round' },
  pastel: { line: 0.026, lc: 0x4a2a1c, ramp: [170, 230, 255], sat: 0.8, lit: 1.45, eyes: 'big', cheeks: true },
};
const cache = new Map();
const paint = (style, c, src = null) => { const map = src && src.map, k = style + c + (map ? map.uuid : '') + (src && src.vertexColors ? 'v' : '') + (src && src.side === THREE.DoubleSide ? 'd' : ''); let m = cache.get(k); if (m) return m; const col = new THREE.Color(c);
  if (style === 'giant') m = new THREE.MeshLambertMaterial({ color: col, emissive: col.clone().multiplyScalar(0.14), flatShading: true, fog: false });
  else if (TOONS[style]) { const T = TOONS[style], hsl = {}; col.getHSL(hsl); col.setHSL(hsl.h, Math.min(1, hsl.s * T.sat + 0.08), Math.min(T.lit > 1.3 ? 0.82 : 0.72, hsl.l * T.lit + 0.04)); m = new THREE.MeshToonMaterial({ color: col, gradientMap: ramp(T.ramp), fog: false }); }
  else m = new THREE.MeshPhongMaterial({ color: col, shininess: 90, specular: 0x666666, emissive: col.clone().multiplyScalar(0.22), fog: false });
  if (src) { if (map) { m.map = map; if (TOONS[style]) m.color.lerp(new THREE.Color(c), 0.5); } m.vertexColors = !!src.vertexColors; m.side = src.side; } /* keep a part's picture (a face, a shirt), its painted vertices and two-sidedness */
  cache.set(k, m); return m; };
const lineMat = new Map(), line = (c) => { let m = lineMat.get(c); if (!m) lineMat.set(c, (m = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide, fog: false }))); return m; };
// the outline: the shape pushed out along its surface and drawn from the inside (w is in world units, so a stretched part keeps an even line)
function hull(mesh, w) { const geo = mesh.geometry, P = geo.attributes.position, N = geo.attributes.nSmooth || geo.attributes.normal; if (!N) return null; mesh.updateWorldMatrix(true, false); const s = new THREE.Vector3(); mesh.getWorldScale(s); for (const k of ['x', 'y', 'z']) if (!(Math.abs(s[k]) > 1e-3)) s[k] = 1; /* (a part not placed yet, such as a witch hat's bats: no NaN) */
  const g = new THREE.BufferGeometry(), a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { a[i * 3] = P.getX(i) + N.getX(i) * w / Math.max(1e-3, s.x); a[i * 3 + 1] = P.getY(i) + N.getY(i) * w / Math.max(1e-3, s.y); a[i * 3 + 2] = P.getZ(i) + N.getZ(i) * w / Math.max(1e-3, s.z); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); if (geo.index) g.setIndex(geo.index); return g; }

/* cartoon eyes: each small glowing eye becomes a big white eye with a black pupil (eyes merged into one mesh are split left and right) */
/* the finish every kaiju gets in the game; ?kstyle=NAME tries another, ?kstyle=none the old look */
/* the sculpted pass (Dec 2026, the character overhaul): every painted part becomes faceted, with shading baked into it (lighter
   tops, darker undersides, darker towards the feet, neighbouring facets a touch different). The outline still follows the
   smooth shape (nSmooth), so it stays unbroken. KSET.sculpt switches it (?ksculpt=0 for the old smooth look) */
export const KSET = { sculpt: (() => { try { return new URLSearchParams(location.search).get('ksculpt') !== '0'; } catch { return true; } })() };
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
function sculptMesh(m, y0, hh, skin) { const mc = m.material.color, dark = mc && mc.r * 0.3 + mc.g * 0.59 + mc.b * 0.11 < 0.09; const src = m.geometry, g = src.index ? src.toNonIndexed() : src.clone(); if (!g.attributes.normal) return; g.setAttribute('nSmooth', g.attributes.normal.clone()); g.computeVertexNormals();
  m.updateWorldMatrix(true, false); _nm.getNormalMatrix(m.matrixWorld); const P = g.attributes.position, N = g.attributes.normal, old = g.attributes.color, n = P.count, C = new Float32Array(n * 3);
  const ember = skin === 'halloween' && dark, cx0 = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) { let cy = 0; cx0.set(0, 0, 0); for (let k = 0; k < 3; k++) { _v.fromBufferAttribute(P, i + k).applyMatrix4(m.matrixWorld); cy += _v.y / 3; cx0.addScaledVector(_v, 1 / 3); } let ny = _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize().y; if (!isFinite(ny)) ny = 0;
    const h = Math.min(1, Math.max(0, (cy - y0) / hh)), jit = ((((i + m.id * 977) * 2654435761) >>> 0) % 1000 / 1000 - 0.5) * 0.12;
    /* a dark body (black skins) cannot be darkened any further, so it is lit instead: lighter tops and a clear edge on every facet */
    let f = dark ? 0.9 + 0.5 * h + 0.55 * Math.max(0, ny) - 0.2 * Math.max(0, -ny) + jit * 3 : (0.76 + 0.24 * Math.sqrt(h)) * (1 + 0.16 * ny - 0.3 * Math.max(0, -ny)) * (1 + jit);
    if (!(f > 0 && f < 9)) f = 1;
    /* HALLOWEEN: the black hide is cracked, with embers glowing through (whole facets, so the cracks are jagged) */
    if (ember) { const q = Math.abs(Math.sin(cx0.x * 6.1 + Math.sin(cx0.y * 4.3) * 2.1 + cx0.z * 2.7) * Math.cos(cx0.y * 5.3 - cx0.z * 3.9 + Math.sin(cx0.x * 2.6) * 1.4)); if (q < 0.03) { const e = 1 - q / 0.03; for (let k = 0; k < 3; k++) { const j = (i + k) * 3; C[j] = 9 + 9 * e; C[j + 1] = 1.2 + 1.6 * e; C[j + 2] = 0.5; } continue; } }
    for (let k = 0; k < 3; k++) { const j = (i + k) * 3; C[j] = f * (old ? old.getX(i + k) : 1); C[j + 1] = f * (old ? old.getY(i + k) : 1); C[j + 2] = f * (old ? old.getZ(i + k) : 1); } }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); m.geometry = g; m.userData.vc = true; }
export const KAIJU_STYLE = (() => { try { const q = new URLSearchParams(location.search).get('kstyle'); return q === 'none' ? null : q || 'angry'; } catch { return 'angry'; } })();
function toonEyes(rig, H, T) { const head = rig.mouth && rig.mouth.parent; if (!head) return; const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), black = new THREE.MeshBasicMaterial({ color: 0x111118 }), pink = new THREE.MeshBasicMaterial({ color: 0xff8aa8, transparent: true, opacity: 0.75 }), K = T.eyes === 'big' ? 1.35 : 1;
  for (const m of head.children.slice()) { if (!m.isMesh || !m.material.isMeshBasicMaterial) continue; const c = m.material.color; if (c.r + c.g + c.b < 0.6) continue; m.updateMatrix(); const P = m.geometry.attributes.position, v = new THREE.Vector3(), sides = { '-1': new THREE.Box3(), '1': new THREE.Box3() };
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrix); sides[v.x < 0 ? '-1' : '1'].expandByPoint(v); }
    let n = 0; for (const b of Object.values(sides)) { if (b.isEmpty()) continue; const cc = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), r = Math.max(Math.max(s.x, s.y, s.z) * 2.0, H * 0.075) * K; if (r > H * 0.26) continue; n++; const sd = cc.x < 0 ? -1 : 1;
      const e = new THREE.Mesh(ball, white); e.scale.set(r, r * 1.15, r * 0.8); e.position.copy(cc); head.add(e); const pu = new THREE.Mesh(ball, black); pu.scale.set(r * 0.45, r * 0.55, r * 0.3); pu.position.copy(cc).add(new THREE.Vector3(0, T.eyes === 'angry' ? -r * 0.12 : 0, r * 0.32)); head.add(pu);
      if (T.eyes === 'angry') { const b = new THREE.Mesh(ball, black); b.scale.set(r * 1.25, r * 0.28, r * 0.4); b.position.copy(cc).add(new THREE.Vector3(0, r * 0.55, r * 0.15)); b.rotation.z = sd * 0.5; head.add(b); }
      if (T.cheeks) { const ch = new THREE.Mesh(ball, pink); ch.scale.set(r * 0.7, r * 0.42, r * 0.3); ch.position.copy(cc).add(new THREE.Vector3(sd * r * 0.45, -r * 0.85, r * 0.05)); head.add(ch); } }
    if (n) m.visible = false; } }

export function styleKaiju(rig, style) { if (!style) return rig; const root = rig.g; root.updateMatrixWorld(true); const hb = new THREE.Box3(); root.traverse((o) => { if (o.isMesh && !o.userData.keepMat) hb.expandByObject(o); }); const H = hb.getSize(new THREE.Vector3()).y || 2; /* the body's height (a skin's hat and bats left out) */
  const TS = TOONS[style], W = (TS ? TS.line : 0.02) * H; /* outline width, by the monster's height */
  const shown = (o) => { for (let x = o; x && x !== root; x = x.parent) if (!x.visible) return false; return true; };
  const meshes = []; root.traverse((o) => { if (o.isMesh && shown(o) && o !== rig.shadow && o.material && !o.material.transparent && o.geometry.attributes.normal && !o.userData.keepMat) meshes.push(o); });
  const kept = []; root.traverse((o) => { if (o.isMesh && o.userData.keepMat && shown(o) && !o.userData.outline) kept.push(o); }); /* sculpted pieces with their own material (a carved pumpkin): outlined, not repainted */
  // the joints: every limb pivot (a group holding parts of its own, inside another part) gets a ball as thick as that limb
  const groups = []; root.traverse((o) => { if (!o.isMesh && o !== root && o !== rig.body && o.parent && o.parent !== root) groups.push(o); });
  for (const g of groups) { const own = g.children.filter((c) => c.isMesh && !c.material.isMeshBasicMaterial && !c.material.transparent); if (!own.length) continue; let big = null, bv = 0, thin = Infinity;
    for (const c of own) { c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(c.scale), v = b.x * b.y * b.z; if (v > bv) { bv = v; big = c; } thin = Math.min(thin, Math.min(b.x, b.z)); }
    const r = Math.min(thin, 0.3); if (!(r >= 0.06)) continue; const j = new THREE.Mesh(ball, big.material); j.scale.setScalar(r * 0.95); j.userData.joint = true; g.add(j); meshes.push(j); }
  const head0 = rig.mouth && rig.mouth.parent, masked = head0 && head0.children.some((c) => c.isMesh && !c.visible); /* a pumpkin or skull over the head: no cartoon eyes */
  if (TS) { if (!masked) toonEyes(rig, H, TS); const head = rig.mouth && rig.mouth.parent; if (TS.head && head && head !== rig.body) head.scale.multiplyScalar(TS.head); root.updateMatrixWorld(true); }
  if (style === 'vinyl') { const head = rig.mouth && rig.mouth.parent;  root.updateMatrixWorld(true); }
  // paint, then outline. To keep the number of draws down, parts that never move on their own (the rig's merged parts, the joint balls)
  // are merged per limb and material, and their outlines merged per limb; a part the rig moves by itself (flames, a hammer) keeps its own
  // outline as a child, so the line follows it
  if (KSET.sculpt) { const bb = new THREE.Box3(); for (const m of meshes) bb.expandByObject(m); /* the body only: a witch hat's bats are left out */ const y0 = bb.min.y, hh = (bb.max.y - bb.min.y) || 1; for (const m of meshes) if (!m.material.isMeshBasicMaterial && !m.material.map) sculptMesh(m, y0, hh, root.userData.skin); }
  for (const m of meshes) { if (!m.material.isMeshBasicMaterial) m.material = paint(style, m.material.color ? m.material.color.getHex() : 0x888888, m.userData.vc ? { map: m.material.map, vertexColors: true, side: m.material.side } : m.material); }
  const strip = (m) => { m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'nSmooth'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g.applyMatrix4(m.matrix); };
  for (let i = meshes.length - 1; i >= 0; i--) if (!meshes[i].visible) meshes.splice(i, 1); /* (an eye the cartoon eyes replaced) */
  const still = new Set(meshes.filter((m) => m.userData.static || m.userData.joint));
  for (const grp of new Set([...still].map((m) => m.parent))) { const by = new Map(); for (const m of grp.children) if (still.has(m)) { if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); }
    for (const [mt, list] of by) { if (list.length < 2) continue; const merged = mergeGeometries(list.map(strip), false); if (!merged) continue; for (const m of list) { grp.remove(m); still.delete(m); meshes.splice(meshes.indexOf(m), 1); } const nm = new THREE.Mesh(merged, mt); nm.userData.static = true; grp.add(nm); still.add(nm); meshes.push(nm); } }
  const lines = new Map(); /* group -> line material -> hull geometries (in the group's space) */
  if (W > 0) for (const m of meshes) { const basic = m.material.isMeshBasicMaterial, c = m.material.color ? m.material.color.getHex() : 0x888888;
    const lc = style === 'vinyl' ? new THREE.Color(c).multiplyScalar(0.35).getHex() : TS ? TS.lc : 0x0a0a10, g = hull(m, basic ? W * 0.6 : W); if (!g) continue;
    if (still.has(m)) { m.updateMatrix(); g.applyMatrix4(m.matrix); const lm = line(lc); if (!lines.has(m.parent)) lines.set(m.parent, new Map()); const L = lines.get(m.parent); if (!L.has(lm)) L.set(lm, []); L.get(lm).push(g); }
    else { const o = new THREE.Mesh(g, line(lc)); o.userData.outline = true; m.add(o); } }
  if (W > 0) for (const m of kept) { if (m.userData.noLine) continue; const g = hull(m, W); if (g) { const o = new THREE.Mesh(g, line(TS ? TS.lc : 0x0a0a10)); o.userData.outline = true; m.add(o); } }
  for (const [grp, L] of lines) for (const [lm, gs] of L) { const merged = gs.length > 1 ? mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)), false) : gs[0]; if (!merged) continue; const o = new THREE.Mesh(merged, lm); o.userData.outline = true; grp.add(o); }
  return rig; }
