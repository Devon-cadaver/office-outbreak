// Zombie Air Raid: THE MACHINE GUNS (Dec 2026, Sean's 56 designs). The nose gun fires exactly as it always did (air/main.js
// noseShot: its rate, damage, range, cone, lock-on and hits are its own and unchanged). This file only draws and sounds each
// round the way the aircraft's skin would:
//   muzzle   an effect at the gun as the round leaves
//   round    a themed little model or picture flying the shot's own line to the point it hit (it follows the target, so it
//            lands on it); the hit itself was already counted the moment the gun fired
//   tracer   a line or trail from the gun to the target
//   impact   a small show where the round lands (nothing at all when the target blocked it: shields, armour)
//   finisher a bigger one when that round was the one that brought the target down
// Nothing here touches the game: no damage, no hits, no statuses, no points, no money. The looks are in gunLooks.js (one entry
// per skin, 'plain' for the craft's own look); the sounds in audio.js (sfx.gunfx). Built on the skins' effects kit (skinFx.js):
// everything is pooled in instanced batches with caps, and the EFFECTS setting (BIG / MEDIUM / CALM) and LITE scale it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GUNS, MODELS, PICS } from './gunLooks.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0], ease = (k) => k * k * (3 - 2 * k);
const pop = (k) => (k < 0.7 ? ease(k / 0.7) * 1.18 : 1.18 - 0.18 * ease((k - 0.7) / 0.3));
const FWD = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0), Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion(), EU = new THREE.Euler();
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
const colOf = (c, i = 0, n = 1) => (typeof c === 'function' ? c(i, n) : Array.isArray(c) ? c[i % c.length] : c == null ? 0xffffff : c);
// point an item along d (a unit vector), then turn it by spin (local x, y, z): the Euler angles the kit's batches take
function aim(it, d, spin) { Qa.setFromUnitVectors(FWD, d); if (spin) Qa.multiply(Qb.setFromEuler(EU.set(spin[0], spin[1], spin[2]))); EU.setFromQuaternion(Qa, 'XYZ'); it.rx = EU.x; it.ry = EU.y; it.rz = EU.z; }

// ---- pictures drawn in code ----
const texs = new Map();
function tex(key, w, h, draw) { let t = texs.get(key); if (t) return t; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texs.set(key, t); return t; }
const T0 = {
  dot: () => tex('gdot', 64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }),
  puff: () => tex('gpuff', 64, 64, (g) => { for (const [x, y, r] of [[32, 38, 20], [20, 40, 13], [45, 40, 13], [26, 28, 13], [40, 26, 12]]) { const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(225,225,235,0.95)'); gr.addColorStop(1, 'rgba(200,200,215,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } }),
  star: () => tex('gstar', 64, 64, (g) => { g.translate(32, 32); const c = g.createRadialGradient(0, 0, 0, 0, 0, 12); c.addColorStop(0, 'rgba(255,255,255,1)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(-32, -32, 64, 64); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 - Math.PI / 2, r = i % 2 ? 4 : 30; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }),
  ring: () => tex('gring', 128, 128, (g) => { g.translate(64, 64); const c = g.createRadialGradient(0, 0, 40, 0, 0, 62); c.addColorStop(0, 'rgba(255,255,255,0)'); c.addColorStop(0.45, 'rgba(255,255,255,1)'); c.addColorStop(0.7, 'rgba(255,255,255,0.6)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(-64, -64, 128, 128); }),
};

// ---- the little models: a list of parts [shape, colour, sx, sy, sz, x, y, z, rx, ry, rz], merged into one mesh with its colours
// in the vertices (one draw call per kind of round). Low poly on purpose: the game's own look. +z is the way it flies ----
const GEO = { b: new THREE.BoxGeometry(1, 1, 1), s: new THREE.SphereGeometry(0.5, 8, 6), c: new THREE.CylinderGeometry(0.5, 0.5, 1, 8), k: new THREE.ConeGeometry(0.5, 1, 8), t: new THREE.TorusGeometry(0.4, 0.12, 6, 14),
  o: new THREE.OctahedronGeometry(0.5), i: new THREE.IcosahedronGeometry(0.5, 0), d: new THREE.DodecahedronGeometry(0.5, 0), h: new THREE.SphereGeometry(0.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), y: new THREE.CylinderGeometry(0.5, 0.5, 1, 6), q: new THREE.TetrahedronGeometry(0.5) };
const CL = new THREE.Color(), MX = new THREE.Matrix4(), QM = new THREE.Quaternion();
function modelGeo(name) { const d = MODELS[name], parts = d.parts || d, geos = [];
  for (const [k, c, sx, sy, sz, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) { let g = GEO[k].clone(); if (g.index) g = g.toNonIndexed(); g.applyMatrix4(MX.compose(V1.set(x, y, z), QM.setFromEuler(EU.set(rx, ry, rz)), V2.set(sx, sy, sz)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3); CL.set(c); for (let i = 0; i < n; i++) { a[i * 3] = CL.r; a[i * 3 + 1] = CL.g; a[i * 3 + 2] = CL.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); geos.push(g); }
  return mergeGeometries(geos); }
// lit from inside a little by their own colours, so they read at night and over the dark town
const glowMat = (k, o = {}) => { const m = new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o)); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vColor.rgb * ' + k + ';'); }; m.customProgramCacheKey = () => 'gunfx-' + k + (o.transparent ? 't' : ''); return m; };

export function createGunFx(env) { const K = env.kit.K, B = K.batch, MAT = glowMat('0.55'), SEE = glowMat('0.85', { transparent: true, opacity: 0.5, depthWrite: false });
  const D = () => K.detail, nP = (n) => Math.max(1, Math.round(n * D()));
  const BMk = (map, add, two) => new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, depthWrite: false }, add ? { blending: THREE.AdditiveBlending } : {}, two ? { side: THREE.DoubleSide } : {})); /* (two-sided: a picture turned round to face the way it goes) */
  const plane = () => new THREE.PlaneGeometry(1, 1);
  const dotsB = B(plane(), BMk(T0.dot(), 1), 600, { bill: true, color: true, alpha: true, order: 21 });
  const puffsB = B(plane(), BMk(T0.puff()), 260, { bill: true, color: true, alpha: true, order: 12 });
  const starsB = B(plane(), BMk(T0.star(), 1), 240, { bill: true, color: true, alpha: true, order: 22 });
  const ringsB = B(plane(), BMk(T0.ring(), 1), 80, { bill: true, color: true, alpha: true, order: 22 });
  const glowB = B(new THREE.BoxGeometry(1, 1, 1), BMk(null, 1), 220, { color: true, alpha: true, order: 20 });
  const inkB = B(new THREE.BoxGeometry(1, 1, 1), BMk(null, 0), 180, { color: true, alpha: true, order: 19 });
  const mbs = new Map(), pbs = new Map();
  const mb = (name) => { let b = mbs.get(name); if (!b && MODELS[name]) mbs.set(name, (b = B(modelGeo(name), MODELS[name].see ? SEE : MAT, 64, { color: true, order: MODELS[name].see ? 19 : 0 }))); return b; };
  const pb = (key) => { let b = pbs.get(key); const p = PICS[key]; if (!b && p) pbs.set(key, (b = B(plane(), BMk(tex('g:' + key, p[0], p[1], p[2]), p[3], true), 96, { bill: true, color: true, alpha: true, order: p[3] ? 23 : 24 }))); return b; };
  const asp = (key) => PICS[key][0] / PICS[key][1];

  // ---- where the gun is (the round leaves from here: the nose, as in noseShot) ----
  const Vm = new THREE.Vector3();
  const muz = (out = Vm) => { const c = env.craft(); if (!c) return out; return out.set(c.pos.x + Math.sin(c.head) * 0.9, c.pos.y, c.pos.z + Math.cos(c.head) * 0.9); };
  const head = () => { const c = env.craft(); return c ? V3.set(Math.sin(c.head), 0, Math.cos(c.head)) : V3.set(0, 0, 1); };
  const at = (P) => (typeof P === 'function' ? P : () => P);
  // a live spot on a target (it moves): obj's position plus where on it (P - its position now)
  const follow = (obj, P) => { if (!obj) return at(P); const off = P.clone().sub(obj.position), v = new THREE.Vector3(); return () => v.copy(obj.position).add(off); };

  // ---- one item of any batch: starts at P (a point, or a function for a live one) and moves by its own velocity
  // o: v [x,y,z] velocity, grav, drag, l [x,y,z] start offset, grow (x size over its life), inT (pop in), pop (overshoot),
  // fade (alpha out over the last part of its life, 0..1), shrink (size out at the end), spin (picture turn, rad/s),
  // spin3 [x,y,z] (a model's turn), dir (a model points this way), sq [amount, speed] (squash and stretch), tick(it, dt, k)
  function item(Bt, P, s, c, life, o = {}) { if (!Bt) return null; const base = at(P), v = o.v ? o.v.slice() : null, l = o.l ? o.l.slice() : [0, 0, 0], g = o.grav || 0, inT = o.inT == null ? 0.05 : o.inT, fd = o.fade == null ? 0.6 : o.fade, ph = rnd(0, 6.28), d = o.dir ? o.dir.clone() : null;
    const it = Bt.add({ s: 0, c: colOf(c), life, rz: o.rz == null ? (o.spin ? rnd(0, 6.28) : 0) : o.rz, f(it, dt) { const k = Math.min(1, it.t / life);
      if (v) { v[1] -= g * dt; if (o.drag) { const q = Math.max(0, 1 - o.drag * dt); v[0] *= q; v[1] *= q; v[2] *= q; } l[0] += v[0] * dt; l[1] += v[1] * dt; l[2] += v[2] * dt; }
      const b0 = base(); it.x = b0.x + l[0]; it.y = b0.y + l[1]; it.z = b0.z + l[2]; if (o.floor != null && it.y < o.floor) { it.y = o.floor; if (v) { v[1] = Math.abs(v[1]) * (o.bounce || 0); v[0] *= 0.6; v[2] *= 0.6; } l[1] = it.y - b0.y; }
      let sc = s * (o.grow ? 1 + o.grow * k : 1); if (it.t < inT) sc *= o.pop ? pop(it.t / inT) : 0.35 + 0.65 * it.t / inT; else if (o.pop && it.t < inT * 2) sc *= pop(Math.min(1, it.t / inT));
      if (o.shrink !== false && (o.shrink || !Bt.alpha) && k > 1 - (o.shrink || 0.3)) sc *= Math.max(0, (1 - k) / (o.shrink || 0.3));
      it.s = sc; it.a = (o.a == null ? 1 : o.a) * (k > 1 - fd ? Math.max(0, (1 - k) / fd) : 1);
      if (o.spin) it.rz += o.spin * dt; if (o.sq) { const w = 1 + o.sq[0] * Math.sin(it.t * o.sq[1] + ph); it.sx = (o.sx || 1) * w; it.sy = (o.sy || 1) / w; } else { if (o.sx) it.sx = o.sx; if (o.sy) it.sy = o.sy; }
      if (d || o.spin3) aim(it, d || FWD, o.spin3 ? [o.spin3[0] * it.t + ph, o.spin3[1] * it.t, o.spin3[2] * it.t + ph] : null);
      if (o.tick) o.tick(it, dt, k); return true; } });
    it.f(it, 0); return it; }
  dotsB.alpha = puffsB.alpha = starsB.alpha = ringsB.alpha = true;
  const dot = (P, c, s, life, o) => item(dotsB, P, s, c, life, o), puff = (P, c, s, life, o) => item(puffsB, P, s, c, life, Object.assign({ fade: 0.6, rz: rnd(-0.5, 0.5) }, o)), star = (P, c, s, life, o) => item(starsB, P, s, c, life, Object.assign({ spin: rnd(-3, 3) }, o));
  const pic = (key, P, s, life, o = {}) => { const b = pb(key); if (!b) return null; b.alpha = true; return item(b, P, s, o.c, life, Object.assign({}, o, { sx: (o.sx || 1) * asp(key) })); };
  const mdl = (name, P, s, life, o = {}) => { const b = mb(name); if (!b) return null; b.alpha = false; return item(b, P, s, o.c, life, Object.assign({ fade: 0 }, o)); };
  // a ring facing the camera that grows from r0 to r1 (r1 < r0: it closes in)
  const ring = (P, c, r0, r1, life, o = {}) => { const it = item(ringsB, P, r0, c, life, Object.assign({ inT: 0, fade: o.fade == null ? 0.7 : o.fade }, o, { tick(it, dt, k) { it.s = r0 + (r1 - r0) * ease(k); if (o.tick) o.tick(it, dt, k); } })); return it; };
  // a ring lying flat at P's height (a shockwave spreading round the target)
  const hring = (P, c, r0, r1, life) => K.rings.add({ x: P.x, y: P.y, z: P.z, s: r0, c, k: 1, life, f(it) { const k = it.t / life; it.s = r0 + (r1 - r0) * ease(k); it.k = 1 - k; return true; } });
  // a straight bar from A to B (points or live functions): glow (bright, seen in the dark) or ink (o.ink: solid, a pencil line)
  // o.grow: seconds to reach out from A to B; o.flick: flickers; o.w1: width at the end of its life
  function line(A, B0, c, w, life, o = {}) { const a = at(A), b = at(B0), Bt = o.ink ? inkB : glowB;
    return Bt.add({ s: 1, c: colOf(c), life, f(it) { const k = it.t / life, p = a(), q = b(), g = o.grow ? Math.min(1, it.t / o.grow) : 1; V1.subVectors(q, p); const L = V1.length() * g || 0.001; V1.multiplyScalar(1 / (V1.length() || 1));
      it.x = p.x + V1.x * L / 2; it.y = p.y + V1.y * L / 2; it.z = p.z + V1.z * L / 2; aim(it, V1); const ww = w + ((o.w1 == null ? w : o.w1) - w) * k; it.sx = it.sy = ww; it.sz = L; it.a = (o.a || 1) * (1 - Math.pow(k, o.ease || 2)) * (o.flick ? 0.55 + 0.45 * Math.random() : 1); return true; } }); }
  // a chain of n pieces along the line from A to B: o.k 'dot' | 'puff' | 'star' | 'seg' (glow bars between neighbours) | 'ink'
  // (solid bars) | 'pic:key' | 'mdl:name'; o.off(u, t, i) -> [sideways, up] offset; o.prog: they appear as the round passes
  // (over T seconds); o.life after appearing; o.c a colour, a list or (i, n) -> colour; o.s size or width; o.n how many
  function chain(A, B0, T, o = {}) { const a = at(A), b = at(B0), n = Math.max(3, Math.round((o.n || 8) * (o.keep ? 1 : Math.max(0.5, D())))), life = o.life || 0.25, k0 = o.k || 'dot', segs = k0 === 'seg' || k0 === 'ink', out = [];
    const side = new THREE.Vector3(), up2 = new THREE.Vector3(), d = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
    const posAt = (u, t, i, outV) => { const p = a(), q = b(); d.subVectors(q, p); const L = d.length() || 0.001; d.multiplyScalar(1 / L); side.crossVectors(d, UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up2.crossVectors(side, d);
      outV.copy(p).addScaledVector(d, L * u); if (o.off) { const f = o.off(u, t, i); outV.addScaledVector(side, f[0]).addScaledVector(up2, f[1]); } return outV; };
    for (let i = 0; i < (segs ? n - 1 : n); i++) { const u = segs ? i / (n - 1) : n === 1 ? 1 : i / (n - 1), u1 = (i + 1) / (n - 1), t0 = o.prog ? u * T : 0, c = colOf(o.c, i, n), s = (o.s || 0.3) * (o.taper ? 1 - o.taper * (1 - u) : 1);
      if (segs) { out.push((k0 === 'ink' ? inkB : glowB).add({ s: 0, c, life: life + t0, f(it) { const t = it.t - t0; if (t < 0) { it.s = 0; return true; } posAt(u, it.t, i, p0); posAt(u1, it.t, i, p1); V1.subVectors(p1, p0); const L = V1.length() || 0.001; V1.multiplyScalar(1 / L);
        it.x = (p0.x + p1.x) / 2; it.y = (p0.y + p1.y) / 2; it.z = (p0.z + p1.z) / 2; aim(it, V1); const k = t / life; it.s = 1; it.sx = it.sy = s * (o.w1 == null ? 1 : 1 + (o.w1 - 1) * k); it.sz = L * (o.gap ? 1 - o.gap : 1.05); it.a = (o.a || 1) * (1 - k * k) * (o.flick ? 0.5 + 0.5 * Math.random() : 1); return true; } })); continue; }
      const P = new THREE.Vector3(), live = () => posAt(u, clockNow(), i, P);
      const make = () => { const oo = Object.assign({ fade: 0.7 }, o.each || {}, o.v ? { v: [rnd(-o.v, o.v), rnd(-o.v, o.v) + (o.rise || 0), rnd(-o.v, o.v)] } : {}); const Pp = o.stay ? live().clone() : live;
        return k0 === 'dot' ? dot(Pp, c, s, life, oo) : k0 === 'puff' ? puff(Pp, c, s, life, oo) : k0 === 'star' ? star(Pp, c, s, life, oo) : k0.startsWith('pic:') ? pic(k0.slice(4), Pp, s, life, Object.assign({ c }, oo)) : k0.startsWith('mdl:') ? mdl(k0.slice(4), Pp, s, life, Object.assign({ c, dir: d.clone() }, oo)) : null; };
      if (t0 <= 0.001) out.push(make()); else later(t0, () => out.push(make())); }
    return out; }
  // a spray of n pieces bursting out of P (o.k as chain's; o.sp speed, o.up, o.grav, o.life, o.s, o.c; o.dir: thrown mostly that
  // way; o.in: they start o.r out and rush in to P instead (a collapse))
  function burst(P, n, c, o = {}) { const m = o.keep ? n : nP(n), k0 = o.k || 'dot', out = [];
    for (let i = 0; i < m; i++) { const a = rnd(0, 6.283), e = rnd(-1, 1), r = Math.sqrt(1 - e * e), dir = [Math.cos(a) * r, e, Math.sin(a) * r]; if (o.dir) { dir[0] += o.dir.x * (o.bias || 1.2); dir[1] += o.dir.y * (o.bias || 1.2); dir[2] += o.dir.z * (o.bias || 1.2); }
      const sp = (o.sp || 4) * rnd(0.5, 1.1), life = (o.life || 0.45) * rnd(0.7, 1.2), s = (o.s || 0.2) * rnd(0.7, 1.3), col = Array.isArray(c) ? pick(c) : colOf(c, i, m);
      const oo = Object.assign({}, o.each || {}, o.in ? { l: [dir[0] * (o.r || 1.2), dir[1] * (o.r || 1.2), dir[2] * (o.r || 1.2)], v: [-dir[0] * (o.r || 1.2) / life, -dir[1] * (o.r || 1.2) / life, -dir[2] * (o.r || 1.2) / life], fade: 0.25 } : { v: [dir[0] * sp, dir[1] * sp + (o.up || 0), dir[2] * sp], grav: o.grav == null ? 0 : o.grav, drag: o.drag });
      if (k0 === 'cube') { const Q = typeof P === 'function' ? P().clone() : P.clone(), vv = oo.v || [0, 0, 0], gg = oo.grav || 0; out.push(K.cubes.add({ x: Q.x, y: Q.y, z: Q.z, s, c: col, life, rx: rnd(0, 6), ry: rnd(0, 6), f(q, dt) { vv[1] -= gg * dt; if (oo.drag) { const z = Math.max(0, 1 - oo.drag * dt); vv[0] *= z; vv[1] *= z; vv[2] *= z; } q.x += vv[0] * dt; q.y += vv[1] * dt; q.z += vv[2] * dt; q.rx += dt * 7; q.rz += dt * 5; if (q.t > life * 0.6) q.s = s * Math.max(0, (life - q.t) / (life * 0.4)); return true; } })); continue; }
      out.push(k0 === 'dot' ? dot(P, col, s, life, oo) : k0 === 'puff' ? puff(P, col, s, life, oo) : k0 === 'star' ? star(P, col, s, life, oo) : k0.startsWith('pic:') ? pic(k0.slice(4), P, s, life, Object.assign({ c: col, spin: rnd(-4, 4) }, oo)) : mdl(k0.slice(4), P, s, life, Object.assign({ c: o.tint ? col : 0xffffff, spin3: [rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)] }, oo))); }
    return out; }
  // at the gun: a glow (or a picture) that rides along with the aircraft for its short life; off: how far ahead of the nose
  const flash = (c, s, life, o = {}) => { const off = o.off || 0.15, v = new THREE.Vector3(); return dot(() => { muz(v); const h = head(); return v.addScaledVector(h, off); }, c, s, life, Object.assign({ inT: 0.02, fade: 0.8 }, o)); };
  const mpic = (key, s, life, o = {}) => { const off = o.off || 0.35, v = new THREE.Vector3(); return pic(key, () => { muz(v); const h = head(); return v.addScaledVector(h, off); }, s, life, Object.assign({ inT: 0.03, pop: true }, o)); };

  // ---- the rounds in flight ----
  // spec: m (model) or pic (picture), s size, c tint, len (stretched along the way it flies), spin [x,y,z] (a model's turn,
  // rad/s; z is a roll round its path) or spin (a picture's), flip (a coin turning over), wob [amount, speed] (it wobbles),
  // st (squash and stretch), wig [width, speed] (it swims from side to side), sp [radius, speed] (a corkscrew round its path),
  // arc (lobbed), grow (bigger by the end), hide [k0, k1] (gone between, the portal), glow [colour, size] (a halo), tr (its
  // trail: see emit), on(G, it, k, P, d, dt) (anything else, every frame)
  function fly(spec, a0, end, T, o = {}) { const a = a0.clone(), Pn = new THREE.Vector3(), d = new THREE.Vector3(), side = new THREE.Vector3(), up2 = new THREE.Vector3(), ph = rnd(0, 6.28), s0 = (spec.s || 0.45) * (o.big ? 1.3 : 1);
    const isPic = !!spec.pic, Bt = isPic ? pb(spec.pic) : mb(spec.m); if (!Bt) { if (o.hit) later(T, () => o.hit(end().clone(), V1.subVectors(end(), a).normalize().clone())); return null; } const ap = isPic ? asp(spec.pic) : 1;
    let tr = 0, halo = null, shell = null;
    const it = Bt.add({ x: a.x, y: a.y, z: a.z, s: 0, c: colOf(spec.c, o.n || 0), life: T + 1, f(it, dt) { const k = Math.min(1, it.t / T), E0 = end(); d.subVectors(E0, a); const L = d.length() || 0.001; d.multiplyScalar(1 / L);
      Pn.copy(a).addScaledVector(d, L * k); const en = Math.sin(Math.PI * k); if (spec.arc) Pn.y += spec.arc * en;
      if (spec.wig || spec.sp) { side.crossVectors(d, UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up2.crossVectors(side, d); if (spec.wig) Pn.addScaledVector(side, spec.wig[0] * Math.sin(it.t * spec.wig[1] + ph) * en);
        if (spec.sp) { const q = it.t * spec.sp[1] + ph; Pn.addScaledVector(side, Math.cos(q) * spec.sp[0] * en).addScaledVector(up2, Math.sin(q) * spec.sp[0] * en); } }
      it.x = Pn.x; it.y = Pn.y; it.z = Pn.z; const hide = spec.hide && k > spec.hide[0] && k < spec.hide[1];
      const wb = spec.wob ? 1 + spec.wob[0] * Math.sin(it.t * spec.wob[1] + ph) : 1; it.s = hide ? 0 : s0 * (1 + (spec.grow || 0) * k) * Math.min(1, 0.35 + it.t / 0.05);
      if (isPic) { it.sx = ap * (spec.len || 1) * (spec.flip ? Math.cos(it.t * spec.flip + ph) : 1) * wb; it.sy = 1 / wb; it.rz = spec.spin ? it.t * spec.spin + ph : spec.rz || 0; if (spec.face) { const q = scr(d); if (Math.cos(q) < 0) { it.sx = -it.sx; it.rz += q + Math.PI; } else it.rz += q; } }
      else { const st = spec.st ? spec.st * Math.sin(it.t * (spec.stF || 18) + ph) : 0, sp = spec.spin; it.sz = (spec.len || 1) * (1 + st) * wb; it.sx = it.sy = 1 / Math.sqrt(Math.max(0.3, (1 + st) * wb)); const wy = spec.wig ? Math.cos(it.t * spec.wig[1] + ph) * 0.6 : 0;
        const rk = spec.rock ? spec.rock[0] * Math.sin(it.t * spec.rock[1] + ph) : 0; aim(it, d, sp || wy || rk ? [(sp ? sp[0] * it.t + (sp[0] ? ph : 0) : 0) + rk, (sp ? sp[1] * it.t : 0) + wy, sp ? sp[2] * it.t + (sp[2] ? ph : 0) : 0] : null); }
      if (halo) { halo.x = it.x; halo.y = it.y; halo.z = it.z; halo.s = hide ? 0 : spec.glow[1] * s0 * (0.85 + 0.15 * Math.sin(it.t * 40)); }
      if (shell) { shell.x = it.x; shell.y = it.y; shell.z = it.z; shell.s = hide ? 0 : spec.shell[1] * s0 * (1 + (spec.shell[2] || 0) * k); shell.sx = asp(spec.shell[0]); }
      if (spec.tr && !hide && (tr -= dt) <= 0) { tr = (spec.tr.every || 0.03) / Math.max(0.35, D()); emit(spec.tr, Pn, d, it); }
      if (spec.on) spec.on(G, it, k, Pn, d, dt);
      if (k >= 1) { if (halo) halo.life = halo.t + 0.001; if (shell) shell.life = shell.t + 0.001; if (o.hit) o.hit(Pn.clone(), d.clone()); return false; } return true; } });
    if (spec.glow) halo = dotsB.add({ x: a.x, y: a.y, z: a.z, s: 0, c: spec.glow[0], life: T + 1 });
    if (spec.shell && pb(spec.shell[0])) shell = pb(spec.shell[0]).add({ x: a.x, y: a.y, z: a.z, s: 0, c: spec.shell[3] == null ? 0xffffff : spec.shell[3], a: spec.shell[4] == null ? 1 : spec.shell[4], life: T + 1 });
    it.end = end; it.T = T; it.f(it, 0); return it; }
  // a round's trail, one puff of it at P: tr.k 'dot' | 'puff' | 'star' | 'flame' | 'pic:key' | 'mdl:name' | a function (G, P, d, it);
  // tr.c colours, tr.s size, tr.life, tr.v (how far the bits scatter), tr.back (blown back along the path), tr.rise, tr.grav, tr.n
  function emit(tr, P, d, it) { if (typeof tr === 'function') return tr(G, P, d, it); if (tr.p && Math.random() > tr.p) return; const n = tr.n || 1;
    for (let i = 0; i < n; i++) { const c = Array.isArray(tr.c) ? pick(tr.c) : colOf(tr.c), s = (tr.s || 0.22) * rnd(0.75, 1.25), life = (tr.life || 0.35) * rnd(0.8, 1.2), vv = tr.v || 0.4, bk = tr.back || 0;
      const o = Object.assign({ v: [rnd(-vv, vv) - d.x * bk, rnd(-vv, vv) - d.y * bk + (tr.rise || 0), rnd(-vv, vv) - d.z * bk], grav: tr.grav || 0, drag: tr.drag }, tr.o || {}), Q = P.clone();
      if (tr.k === 'flame') K.flame(Q.x, Q.z, s * 2.2, c, life, { y: Q.y - s * 0.6, w: s * 1.1 });
      else if (tr.k === 'puff') puff(Q, c, s, life, Object.assign({ grow: 0.8 }, o));
      else if (tr.k === 'star') star(Q, c, s, life, o);
      else if (tr.k && tr.k.startsWith('pic:')) pic(tr.k.slice(4), Q, s, life, Object.assign({ c, spin: rnd(-3, 3) }, o));
      else if (tr.k && tr.k.startsWith('mdl:')) mdl(tr.k.slice(4), Q, s, life, Object.assign({ c: tr.tint ? c : 0xffffff, spin3: [rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)] }, o));
      else if (tr.k === 'cube') K.cubes.add({ x: Q.x, y: Q.y, z: Q.z, s, c, life, f(q, dt) { q.y -= dt * 0.6; q.rx += dt * 4; if (q.t > life * 0.6) q.s = s * Math.max(0, (life - q.t) / (life * 0.4)); return true; } });
      else dot(Q, c, s, life, o); } }

  // ---- little steps in game time, and changing a target's look for a moment (restored after) ----
  let clock = 0; const clockNow = () => clock, steps = []; const later = (t, f) => steps.push({ t: clock + t, f });
  const morphs = [];
  function morph(obj, T, fn) { if (!obj) return; if (morphs.some((m) => m.obj === obj)) return; morphs.push({ obj, T, t: 0, s0: obj.scale.clone(), fn }); }

  // ---- the skin's gun ----
  let nShot = 0, lastShot = -9, lastHit = -9, firing = false, accT = 1, wordT = -9, lightT = -9, sid = '', S = env.sfx || {};
  const cfgOf = () => { const kind = (env.kind && env.kind()) || 'bomber', key = (env.key && env.key()) || 'plain', T = GUNS[kind] || GUNS.bomber; const k2 = T[key] ? key : 'plain'; sid = kind + ':' + k2; return T[k2]; };
  const snd = (part, id, n) => { if (S.gunfx) S.gunfx(part, id, n); };
  function word(P, w, fill = '#ffe24a', ink = '#ff2a2a', size = 0.55) { K.comic(P.x, P.z, w, fill, ink, size, P.y + 0.8); }
  function light(P, c, p = 0.5, life = 0.3) { if (clock - lightT < 0.45) return; lightT = clock; K.light(P.x, P.z, c, p, life, { y: P.y }); }
  // a round fired by the nose gun: from the gun, at the point it hit (obj: the target, so the round follows it). Returns a
  // handle: the caller says what the hit did (res: 'hit' | 'block' | 'kill'; obj for a kill) before the round gets there
  let warmed = '';
  function shot(from, P, obj) { const C = cfgOf(); if (!C) return null; if (sid !== warmed) { warmed = sid; api.warm(); } const id = sid, n = ++nShot, big = n % 8 === 0, h = { res: 'hit', obj: null, n };
    const end = follow(obj, P), L = from.distanceTo(P), T = Math.max(0.06, Math.min(0.42, L / (C.v || 46))), d = P.clone().sub(from).normalize();
    if (clock - lastShot > 0.35) snd('start', id, n); snd('shot', id, n); lastShot = clock; if (!firing) { firing = true; accT = rnd(0.5, 1.2); }
    if (C.m) C.m(G, from, d, n, big); const specs = C.p, spec = Array.isArray(specs) ? (C.mix ? pick(specs) : specs[(n - 1) % specs.length]) : specs;
    if (C.line) C.line(G, from.clone(), end, T, n, spec);
    fly(spec, from, end, T, { big, n, hit: (Q, dd) => land(C, id, h, Q, dd, n, big) }); return h; }
  function land(C, id, h, P, d, n, big) { if (h.res === 'block') return; if (clock - lastHit > 0.16) { lastHit = clock; snd('hit', id, n); }
    if (C.h) C.h(G, P, d, n, big); if (C.w && clock - wordT > 1.4 && Math.random() < (C.wp || 0.08)) { wordT = clock; const w = pick(C.w); word(P, w[0], w[1], w[2]); }
    if (C.l && (big || h.res === 'kill')) light(P, C.l, h.res === 'kill' ? 0.9 : 0.4, h.res === 'kill' ? 0.5 : 0.25);
    if (h.res === 'kill') { snd('kill', id, n); if (C.k) C.k(G, P, d, h.obj); else { burst(P, 16, 0xffe08a, { sp: 6, life: 0.6, s: 0.3 }); ring(P, 0xffffff, 0.3, 2.4, 0.4); } } }

  const scr = (d) => { if (!env.cam) return 0; V2.set(1, 0, 0).applyQuaternion(env.cam.quaternion); V3.set(0, 1, 0).applyQuaternion(env.cam.quaternion); return Math.atan2(d.x * V3.x + d.y * V3.y + d.z * V3.z, d.x * V2.x + d.y * V2.y + d.z * V2.z); };
  const side = (d) => { if (!env.cam) return 1; V2.set(1, 0, 0).applyQuaternion(env.cam.quaternion); return d.x * V2.x + d.y * V2.y + d.z * V2.z >= 0 ? 1 : -1; };
  const G = { K, env, side, scr, rnd, pick, ease, pop, n: nP, get detail() { return D(); }, get clock() { return clock; }, muz: () => muz(new THREE.Vector3()), head: () => head().clone(), at, follow,
    item, dot, puff, star, pic, mdl, ring, hring, line, chain, burst, flash, mpic, fly, emit, later, morph, word, light, aim };
  const api = {
    shot,
    // the round's models and pictures made now, so the first shot does not stutter (on a new round and a skin change)
    warm() { const C = cfgOf(); if (!C) return; const src = [C.m, C.line, C.h, C.k, ...[].concat(C.p || []).flatMap((s) => [s.tr, s.on])].filter((f) => typeof f === 'function').map(String).join(' ');
      const names = new Set((src.match(/['"](?:pic:|mdl:)?[A-Za-z0-9_]+['"]/g) || []).map((q) => q.slice(1, -1).replace(/^(pic|mdl):/, '')));
      for (const s of [].concat(C.p || [])) { if (s.m) names.add(s.m); if (s.pic) names.add(s.pic); if (s.shell) names.add(s.shell[0]); if (s.tr && s.tr.k) names.add(String(s.tr.k).replace(/^(pic|mdl):/, '')); }
      for (const k of names) { if (MODELS[k]) mb(k); else if (PICS[k]) pb(k); } },
    tick(dt) { clock += dt; for (let i = steps.length - 1; i >= 0; i--) if (steps[i].t <= clock) { const s = steps[i]; steps.splice(i, 1); s.f(); }
      if (firing && clock - lastShot > 0.25) { firing = false; snd('end', sid); } else if (firing && (accT -= dt) <= 0) { accT = rnd(0.9, 1.9); snd('accent', sid); }
      for (let i = morphs.length - 1; i >= 0; i--) { const m = morphs[i]; m.t += dt; const k = Math.min(1, m.t / m.T); m.obj.scale.copy(m.s0); if (k < 1) m.fn(m.obj, k, m.s0); else morphs.splice(i, 1); } },
    clear() { steps.length = 0; for (const m of morphs) m.obj.scale.copy(m.s0); morphs.length = 0; if (firing) { firing = false; } nShot = 0; lastShot = lastHit = wordT = lightT = -9; },
    get firing() { return firing; }, G, list: (kind) => Object.keys(GUNS[kind] || {}),
    // (the test pages: how many bits are on screen now, so the caps and the clean-up can be checked)
    stats() { const n = (b) => b.items.length; let m = 0, pc = 0; for (const b of mbs.values()) m += n(b); for (const b of pbs.values()) pc += n(b); return { dots: n(dotsB), puffs: n(puffsB), stars: n(starsB), rings: n(ringsB), glow: n(glowB), ink: n(inkB), models: m, pics: pc, modelKinds: mbs.size, picKinds: pbs.size, steps: steps.length, morphs: morphs.length }; },
  };
  return api;
}
