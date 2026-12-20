/* Town water: rivers, ponds, reservoirs and the sea, as ONE flat surface over the cells that hold water, plus the storm's effect on it.
   Flat toy look: no reflections, no render targets. Everything is drawn by three draw calls at most:
     1. the surface (one mesh over the water cells, cut to a smooth outline by a mask texture; the storm, wading and hovering
        effects are drawn into it by the shader from a few uniforms, so they follow smoothly and cost nothing when absent),
     2. the rings (one InstancedMesh of flat ring decals from a fixed pool),
     3. the spray (one Points cloud from a fixed pool: drops, waterspout spray, ice chips and mist puffs).
   Nothing is allocated per frame. Every object made here sits in ONE group named 'water', marked userData.live.
   Plan fields used: cols, rows, kind (K.WATER = 6), bridge (1 on ROAD/RAIL cells over water). */
import * as THREE from 'three';

const WATER = 6, EDGE = 0, SLOTS = 6, HOLES = 8;

/* ---------- where the water is ---------- */
/* one byte per cell: 1 where there is water (water cells, bridge cells, and border cells whose inner neighbour is water, so a river
   or the sea runs off the side of the map instead of stopping one cell short) */
function wetGrid(plan) {
  const { cols, rows, kind } = plan, br = plan.bridge, w = new Uint8Array(cols * rows);
  const wet = (i) => kind[i] === WATER || (br && br[i] === 1);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x; if (wet(i)) { w[i] = 1; continue; }
    if (kind[i] === EDGE && (x === 0 || y === 0 || x === cols - 1 || y === rows - 1)) {
      const nx = Math.min(Math.max(x, 1), cols - 2), ny = Math.min(Math.max(y, 1), rows - 2); if (wet(ny * cols + nx)) w[i] = 1;
    }
  }
  return w;
}

/* separable box blur with clamped edges (running sums, so the cost does not grow with the radius) */
function blurH(src, dst, W, H, r) {
  const n = 2 * r + 1;
  for (let y = 0; y < H; y++) {
    const o = y * W; let s = 0;
    for (let k = -r; k <= r; k++) s += src[o + Math.min(Math.max(k, 0), W - 1)];
    for (let x = 0; x < W; x++) { dst[o + x] = s / n; s += src[o + Math.min(x + r + 1, W - 1)] - src[o + Math.max(x - r, 0)]; }
  }
}
function blurV(src, dst, W, H, r) {
  const n = 2 * r + 1;
  for (let x = 0; x < W; x++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += src[Math.min(Math.max(k, 0), H - 1) * W + x];
    for (let y = 0; y < H; y++) { dst[y * W + x] = s / n; s += src[Math.min(y + r + 1, H - 1) * W + x] - src[Math.max(y - r, 0) * W + x]; }
  }
}
const sstep = (a, b, v) => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/* the rounded water field at P pixels per cell: 0 dry, 1 wet, a soft step about two pixels wide on the bank. Cached per plan. */
const CACHE = new WeakMap();
function roundField(plan, P) {
  const wet = wetGrid(plan); let c = CACHE.get(plan); if (!c) CACHE.set(plan, (c = {}));
  const hit = c[P]; if (hit && hit.wet.length === wet.length && hit.wet.every((v, i) => v === wet[i])) return hit.f;
  const { cols, rows } = plan, W = cols * P, H = rows * P, a = new Float32Array(W * H), b = new Float32Array(W * H);
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) if (wet[cy * cols + cx]) for (let y = 0; y < P; y++) a.fill(1, (cy * P + y) * W + cx * P, (cy * P + y) * W + cx * P + P);
  const r = Math.max(1, Math.round(P * 0.42));
  blurH(a, b, W, H, r); blurV(b, a, W, H, r); blurH(a, b, W, H, r); blurV(b, a, W, H, r);
  for (let i = 0; i < a.length; i++) a[i] = sstep(0.42, 0.58, a[i]);
  c[P] = { wet, f: a }; return a;
}

function makeCanvas(w, h) {
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  return new OffscreenCanvas(w, h);
}

/* the smooth-edged picture of the water: cols*P x rows*P pixels, white on water (bridges count), black elsewhere, round banks.
   Pixel (px, py) belongs to cell (px / P, py / P): the canvas's x is the plan's x (world +x), its y is the plan's y (world +z).
   Deterministic; about 10-30 ms for a 57-cell town at P = 16 (cached per plan, so the ground painter and the water share it). */
export function waterMask(plan, P = 16) {
  const f = roundField(plan, P), W = plan.cols * P, H = plan.rows * P, cv = makeCanvas(W, H), g = cv.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  for (let i = 0, j = 0; i < f.length; i++, j += 4) { const v = Math.round(f[i] * 255); d[j] = d[j + 1] = d[j + 2] = v; d[j + 3] = 255; }
  g.putImageData(img, 0, 0); return cv;
}

/* ---------- looks ---------- */
const ERAS = {
  now: { deep: 0x123a56, shal: 0x2a6f90, foam: 0xe6f6ff, glow: 0x000000, emit: 0, ice: 0xc8dee8, iceDeep: 0x86a8bc },
  past: { deep: 0x284f45, shal: 0x4c806c, foam: 0xece8d2, glow: 0x000000, emit: 0, ice: 0xd2dcd4, iceDeep: 0x92a89c },
  future: { deep: 0x064a6a, shal: 0x1fb8cc, foam: 0xe8ffff, glow: 0x4af4ff, emit: 1, ice: 0xbff0ff, iceDeep: 0x6ac8e0 },
};

const VERT = /* glsl */`
uniform vec2 uHalf; uniform vec2 uSize;
varying vec2 vUv; varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vUv = (position.xz + uHalf) / uSize;
  vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz;
  vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
uniform sampler2D uMask; uniform float uTime; uniform float uFrozen; uniform float uEmit;
uniform vec3 uDeep; uniform vec3 uShal; uniform vec3 uFoam; uniform vec3 uGlow; uniform vec3 uIce; uniform vec3 uIceDeep;
uniform vec4 uStir[${SLOTS}]; uniform vec4 uStirB[${SLOTS}]; uniform vec4 uHole[${HOLES}];
varying vec2 vUv; varying vec3 vW;
#include <fog_pars_fragment>
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec4 m = texture2D(uMask, vUv);
  float a = smoothstep(0.42, 0.58, m.r);
  if (a < 0.02) discard;
  float dc = m.g * 2.5; vec2 p = vW.xz; float t = uTime;
  float deep = smoothstep(0.2, 1.7, dc);

  /* what the storms, waders and hovering craft do here */
  float dark = 0.0, foam = 0.0, lite = 0.0, pale = 0.0, calm = 1.0;
  for (int i = 0; i < ${SLOTS}; i++) {
    vec4 s = uStir[i]; if (s.w < 0.002) continue;
    vec4 b = uStirB[i]; vec2 dv = p - s.xy; float dist = length(dv); float r = s.z; float u = dist / r;
    if (u > 3.0) continue;
    float pw = s.w; float ang = atan(dv.y, dv.x);
    if (b.x < 0.5) {
      /* storm: dark dish, spinning white ring with spiral teeth, spiral streaks inside, broken chop outside */
      float arms = 0.5 + 0.5 * sin(ang * 4.0 + log(u + 0.08) * 5.0 - t * 7.0);
      float ringB = smoothstep(0.28, 0.48, u) * (1.0 - smoothstep(0.92, 1.3, u));
      foam = max(foam, smoothstep(0.0, 0.12, pw) * step(0.85 - 0.38 * pw, ringB * (0.3 + 0.7 * arms)));
      float spokes = step(0.8, 0.5 + 0.5 * sin(ang * 3.0 + log(u + 0.05) * 6.0 - t * 9.0));
      lite = max(lite, pw * 0.7 * spokes * (1.0 - smoothstep(0.1, 0.4, u)));
      float oc = smoothstep(0.95, 1.15, u) * (1.0 - smoothstep(1.4, 2.2, u));
      lite = max(lite, pw * oc * step(0.86, 0.5 + 0.5 * sin(ang * 12.0 + log(u) * 14.0 - t * 6.0)));
      dark = max(dark, pw * max(1.0 - smoothstep(0.12, 0.55, u), 0.5 * (1.0 - smoothstep(0.5, 1.6, u))));
      calm = min(calm, 1.0 - pw * (1.0 - smoothstep(1.0, 2.2, u)));
    } else if (b.x < 1.5) {
      /* wade: churned foam round the foot and a V wake behind it */
      float churn = step(0.45, 0.5 + 0.5 * sin(ang * 7.0 + t * 6.0 + dist * 3.0));
      float fr = smoothstep(0.7, 0.85, u) * (1.0 - smoothstep(1.05, 1.35, u));
      foam = max(foam, pw * fr * max(churn, 0.45));
      dark = max(dark, pw * 0.35 * (1.0 - smoothstep(0.2, 1.0, u)));
      vec2 v = b.yz; float sp = length(v);
      if (sp > 0.3) {
        vec2 dir = v / sp; float along = -dot(dv, dir); float side = abs(dv.x * dir.y - dv.y * dir.x); float L = r * (3.5 + sp * 0.5);
        if (along > 0.0 && along < L) {
          float k = along / L, arm = abs(side - (r * 0.75 + along * 0.42)), w = r * 0.22 * (1.0 + k);
          float edge = step(arm, w * (0.55 + 0.45 * (0.5 + 0.5 * sin(along * 4.0 - t * 8.0))));
          foam = max(foam, pw * min(1.0, sp * 0.4) * edge * (1.0 - k));
          if (side < r * 0.75 + along * 0.42) pale = max(pale, pw * 0.35 * (1.0 - k));
        }
      }
      calm = min(calm, 1.0 - pw * 0.6 * (1.0 - smoothstep(0.8, 2.0, u)));
    } else {
      /* hover: a flattened, paler disc with ripple rings blown outward */
      calm = min(calm, 1.0 - pw * (1.0 - smoothstep(0.8, 2.0, u)));
      float rp = fract(u * 2.2 - t * 2.4);
      lite = max(lite, pw * step(rp, 0.16) * (1.0 - smoothstep(1.3, 2.1, u)) * smoothstep(0.15, 0.3, u));
      pale = max(pale, pw * 0.45 * (1.0 - smoothstep(0.4, 1.4, u)));
    }
  }

  /* the water at rest: darker middle, wave bands, glints, foam along the bank */
  vec3 col = mix(uShal, uDeep, deep);
  float w = sin(p.x * 0.55 + p.y * 0.85 + 1.3 * sin(p.x * 0.31 - p.y * 0.23 + t * 0.5) - t * 0.9);
  float dash = smoothstep(0.1, 0.3, sin(p.x * 0.23 - p.y * 0.17 + 0.8 * sin(p.y * 0.4 + t * 0.3)));
  float band = smoothstep(0.9, 0.96, w) * dash * calm;
  col = mix(col, mix(uShal, uFoam, 0.3), band * 0.55);
  vec2 g = p * vec2(1.1, 2.2) + vec2(t * 0.35, t * 0.12); vec2 id = floor(g); float h = hash(id); vec2 f = fract(g) - 0.5;
  float tw = 0.5 + 0.5 * sin(t * 2.6 + h * 30.0);
  float glint = step(0.88, h) * (1.0 - step(0.2 * tw, length(f * vec2(1.0, 1.8)))) * calm;
  col = mix(col, uFoam, glint * 0.85);
  float fw = 0.17 + 0.06 * sin(t * 1.6 + p.x * 1.9 + p.y * 1.3);
  float sf = 1.0 - smoothstep(fw - 0.03, fw + 0.03, dc);
  float lp = 0.42 + 0.12 * sin(t * 1.2 + p.x * 0.7 + p.y * 0.4);
  float lap = (1.0 - smoothstep(0.02, 0.045, abs(dc - lp))) * (0.5 + 0.5 * sin(p.x * 1.3 - p.y * 0.9 + t * 0.6));
  col = mix(col, uShal * 1.3, pale);
  col = mix(col, uDeep * 0.35, dark * 0.85);
  col = mix(col, uFoam, max(sf * 0.92, lap * 0.45));
  col += uGlow * uEmit * (0.12 + band * 0.35 + glint * 0.6 + sf * 0.4 + lite * 0.4 + foam * 0.3);

  if (uFrozen > 0.5) {
    /* ice: pale sheet with cracks, a snow rim, and open holes that slowly close */
    vec3 ice = mix(uIce, uIceDeep, deep * 0.55);
    vec2 gq = p * 0.42; vec2 i0 = floor(gq); vec2 fq = fract(gq); float m1 = 8.0, m2 = 8.0;
    for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
      vec2 o = vec2(float(j), float(k)); vec2 pt = o + vec2(hash(i0 + o), hash(i0 + o + 17.3)); float dd = length(pt - fq);
      if (dd < m1) { m2 = m1; m1 = dd; } else if (dd < m2) m2 = dd;
    }
    ice = mix(ice, uIceDeep * 0.8, (1.0 - smoothstep(0.02, 0.05, m2 - m1)) * 0.75);
    ice = mix(ice, vec3(1.0), sf);
    float open = 0.0, rim = 0.0, crack = 0.0;
    for (int i = 0; i < ${HOLES}; i++) {
      vec4 hh = uHole[i]; if (hh.w <= 0.0) continue;
      vec2 dv = p - hh.xy; float dist = length(dv); float ang = atan(dv.y, dv.x);
      float hr = hh.z * (1.0 + 0.18 * sin(ang * 7.0 + hh.x) + 0.1 * sin(ang * 13.0 + hh.y));
      open = max(open, 1.0 - step(hr, dist));
      rim = max(rim, step(hr, dist) * (1.0 - step(hr + 0.25, dist)) * step(0.0, hh.z - 0.05));
      float cr = (1.0 - smoothstep(0.03, 0.08, abs(sin(ang * 3.0 + hh.x * 3.0 + dist * 0.4)))) * (1.0 - smoothstep(hh.z * 1.5, hh.z * 3.2 + 0.6, dist));
      crack = max(crack, cr * hh.w);
    }
    ice = mix(ice, uIceDeep * 0.45, crack * 0.85);
    ice = mix(ice, vec3(1.0), rim);
    col = mix(ice, col, open);
    col = mix(col, uIceDeep * 0.7, dark * 0.35 * (1.0 - open));
  }
  col = mix(col, uFoam, lite * 0.6);
  col = mix(col, uFoam, foam);
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const RING_VERT = /* glsl */`
uniform vec2 uHalf; uniform vec2 uSize;
attribute vec2 aRing;
varying vec2 vL; varying vec2 vUv; varying vec2 vR;
#include <fog_pars_vertex>
void main() {
  vL = position.xz; vR = aRing;
  vec4 lp = instanceMatrix * vec4(position, 1.0); vUv = (lp.xz + uHalf) / uSize;
  vec4 mvPosition = modelViewMatrix * lp; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const RING_FRAG = /* glsl */`
uniform sampler2D uMask; uniform vec3 uFoam;
varying vec2 vL; varying vec2 vUv; varying vec2 vR;
#include <fog_pars_fragment>
void main() {
  float rr = length(vL); float w = vR.y;
  float band = (1.0 - smoothstep(1.0 - w * 0.3, 1.0, rr)) * smoothstep(1.0 - w, 1.0 - w * 0.7, rr);
  float al = band * vR.x * smoothstep(0.42, 0.58, texture2D(uMask, vUv).r);
  if (al < 0.01) discard;
  gl_FragColor = vec4(uFoam, al);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const PT_VERT = /* glsl */`
uniform float uScale; uniform float uPersp;
attribute float aSize; attribute vec2 aA; attribute vec3 aCol;
varying vec2 vA; varying vec3 vC;
#include <fog_pars_vertex>
void main() {
  vA = aA; vC = aCol;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = clamp(aSize * uScale / (uPersp > 0.5 ? max(-mvPosition.z, 0.1) : 1.0), 1.0, 240.0);
  #include <fog_vertex>
}`;
const PT_FRAG = /* glsl */`
varying vec2 vA; varying vec3 vC;
#include <fog_pars_fragment>
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0; float r = dot(c, c);
  if (r > 1.0) discard;
  float al = vA.y > 0.5 ? vA.x * (1.0 - r) * (1.0 - r) : vA.x * (1.0 - smoothstep(0.7, 1.0, r));
  if (al < 0.01) discard;
  gl_FragColor = vec4(vC, al);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/* ---------- the water ---------- */
export function buildWater(group, plan, opts = {}) {
  const cell = opts.cell || 3, era = ERAS[opts.era] ? opts.era : 'now', lite = !!opts.lite, look = opts.look ? { ...ERAS[era], ...opts.look } : ERAS[era]; /* (opts.look: an era's own colours, src/eras/townLooks.js water) */
  const { cols, rows } = plan, wet = wetGrid(plan);
  let any = false; for (let i = 0; i < wet.length; i++) if (wet[i]) { any = true; break; }
  if (!any) return null;
  const halfW = cols * cell / 2, halfD = rows * cell / 2;

  /* the mask texture: R = rounded outline, G = distance in from the bank (chamfer distance transform, 0 on the bank, 1 at 2.5 cells) */
  const P = cols > 40 ? 6 : 8, f = roundField(plan, P), TW = cols * P, TH = rows * P, dist = new Float32Array(f.length), BIG = 1e6;
  for (let i = 0; i < f.length; i++) dist[i] = f[i] > 0.5 ? BIG : 0;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const i = y * TW + x; if (!dist[i]) continue; let v = dist[i];
    if (x > 0) v = Math.min(v, dist[i - 1] + 1); if (y > 0) { v = Math.min(v, dist[i - TW] + 1); if (x > 0) v = Math.min(v, dist[i - TW - 1] + 1.414); if (x < TW - 1) v = Math.min(v, dist[i - TW + 1] + 1.414); }
    dist[i] = v;
  }
  for (let y = TH - 1; y >= 0; y--) for (let x = TW - 1; x >= 0; x--) {
    const i = y * TW + x; if (!dist[i]) continue; let v = dist[i];
    if (x < TW - 1) v = Math.min(v, dist[i + 1] + 1); if (y < TH - 1) { v = Math.min(v, dist[i + TW] + 1); if (x < TW - 1) v = Math.min(v, dist[i + TW + 1] + 1.414); if (x > 0) v = Math.min(v, dist[i + TW - 1] + 1.414); }
    dist[i] = v;
  }
  const data = new Uint8Array(TW * TH * 4);
  for (let i = 0, j = 0; i < f.length; i++, j += 4) { data[j] = Math.round(f[i] * 255); data[j + 1] = Math.round(Math.min(1, dist[i] / (P * 2.5)) * 255); data[j + 3] = 255; }
  const maskTex = new THREE.DataTexture(data, TW, TH, THREE.RGBAFormat); maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; maskTex.generateMipmaps = false; maskTex.needsUpdate = true;

  /* the surface geometry: one quad for every cell that is water or touches water (so the rounded outline fits inside it) */
  const touches = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < cols && b < rows && wet[b * cols + a]) return true; } return false; };
  const pos = [], idx = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!touches(x, y)) continue;
    const x0 = x * cell - halfW, z0 = y * cell - halfD, x1 = x0 + cell, z1 = z0 + cell, n = pos.length / 3;
    pos.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1); idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeBoundingSphere();

  const col = (h) => new THREE.Color(h);
  const stirU = [], stirB = [], holeU = [];
  for (let i = 0; i < SLOTS; i++) { stirU.push(new THREE.Vector4()); stirB.push(new THREE.Vector4()); }
  for (let i = 0; i < HOLES; i++) holeU.push(new THREE.Vector4());
  const shared = { uMask: { value: maskTex }, uHalf: { value: new THREE.Vector2(halfW, halfD) }, uSize: { value: new THREE.Vector2(halfW * 2, halfD * 2) }, uFoam: { value: col(look.foam) } };
  const uni = Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), shared, {
    uTime: { value: 0 }, uFrozen: { value: opts.frozen ? 1 : 0 }, uEmit: { value: look.emit },
    uDeep: { value: col(look.deep) }, uShal: { value: col(look.shal) }, uGlow: { value: col(look.glow) }, uIce: { value: col(look.ice) }, uIceDeep: { value: col(look.iceDeep) },
    uStir: { value: stirU }, uStirB: { value: stirB }, uHole: { value: holeU },
  });
  const mat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  const root = new THREE.Group(); root.name = 'water'; root.userData.live = true;
  const mesh = new THREE.Mesh(geo, mat); mesh.position.y = 0.012; mesh.renderOrder = 2; mesh.userData.live = true; mesh.name = 'water-surface'; root.add(mesh);

  /* rings: a fixed pool of flat ring decals, one draw call */
  const RN = lite ? 12 : 24, ringGeo = new THREE.PlaneGeometry(2, 2); ringGeo.rotateX(-Math.PI / 2);
  const ringAttr = new THREE.InstancedBufferAttribute(new Float32Array(RN * 2), 2); ringAttr.setUsage(THREE.DynamicDrawUsage); ringGeo.setAttribute('aRing', ringAttr);
  const ringMat = new THREE.ShaderMaterial({ uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), shared), vertexShader: RING_VERT, fragmentShader: RING_FRAG, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  const rings = new THREE.InstancedMesh(ringGeo, ringMat, RN); rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage); rings.count = 0; rings.frustumCulled = false; rings.position.y = 0.016; rings.renderOrder = 3; rings.visible = false; rings.userData.live = true; rings.name = 'water-rings'; root.add(rings);
  const R = { x: new Float32Array(RN), z: new Float32Array(RN), r0: new Float32Array(RN), r1: new Float32Array(RN), age: new Float32Array(RN), life: new Float32Array(RN), w: new Float32Array(RN), a: new Float32Array(RN) }, RA = Object.values(R); let rn = 0;

  /* spray: drops, waterspout bits, ice chips and mist, one Points cloud, one draw call */
  const MIST = lite ? 0 : 14, PN = (lite ? 160 : 320) + MIST;
  const ptGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PN * 3), pSize = new Float32Array(PN), pA = new Float32Array(PN * 2), pCol = new Float32Array(PN * 3);
  const mk = (arr, n) => { const b = new THREE.BufferAttribute(arr, n); b.setUsage(THREE.DynamicDrawUsage); return b; };
  ptGeo.setAttribute('position', mk(pPos, 3)); ptGeo.setAttribute('aSize', mk(pSize, 1)); ptGeo.setAttribute('aA', mk(pA, 2)); ptGeo.setAttribute('aCol', mk(pCol, 3)); ptGeo.setDrawRange(0, 0);
  const ptUni = Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uScale: { value: 600 }, uPersp: { value: 1 } });
  const ptMat = new THREE.ShaderMaterial({ uniforms: ptUni, vertexShader: PT_VERT, fragmentShader: PT_FRAG, transparent: true, depthWrite: false, fog: true });
  const pts = new THREE.Points(ptGeo, ptMat); pts.frustumCulled = false; pts.renderOrder = 4; pts.visible = false; pts.userData.live = true; pts.name = 'water-spray'; root.add(pts);
  const vp = new THREE.Vector4();
  pts.onBeforeRender = (renderer, scene, camera) => {
    renderer.getCurrentViewport(vp); const h = vp.w || renderer.domElement.height;
    if (camera.isPerspectiveCamera) { ptUni.uScale.value = h * (camera.zoom || 1) / (2 * Math.tan(camera.fov * Math.PI / 360)); ptUni.uPersp.value = 1; }
    else { ptUni.uScale.value = h * camera.zoom / (camera.top - camera.bottom); ptUni.uPersp.value = 0; }
  };
  /* particle state (struct of arrays; the live ones are always 0..pn-1) */
  const S = { vx: new Float32Array(PN), vy: new Float32Array(PN), vz: new Float32Array(PN), age: new Float32Array(PN), life: new Float32Array(PN), s0: new Float32Array(PN), a0: new Float32Array(PN), ang: new Float32Array(PN), rad: new Float32Array(PN), kind: new Uint8Array(PN), slot: new Int8Array(PN) };
  const SA = Object.values(S); let pn = 0, mistN = 0;
  const KDROP = 0, KSPOUT = 1, KMIST = 2, KCHIP = 3;

  /* stir slots */
  const sl = { x: new Float32Array(SLOTS), z: new Float32Array(SLOTS), r: new Float32Array(SLOTS), p: new Float32Array(SLOTS), tgt: new Float32Array(SLOTS), hit: new Uint8Array(SLOTS), k: new Uint8Array(SLOTS), vx: new Float32Array(SLOTS), vz: new Float32Array(SLOTS), px: new Float32Array(SLOTS), pz: new Float32Array(SLOTS), tRing: new Float32Array(SLOTS), acc: new Float32Array(SLOTS), tMist: new Float32Array(SLOTS), tHole: new Float32Array(SLOTS), spin: new Float32Array(SLOTS) };
  const H = { x: new Float32Array(HOLES), z: new Float32Array(HOLES), r0: new Float32Array(HOLES), age: new Float32Array(HOLES), life: new Float32Array(HOLES) };
  let frozen = !!opts.frozen, time = 0, seed = 0x9e3779b9 ^ (cols * 7919 + rows);
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const foamC = col(look.foam), sprayC = col(look.foam).lerp(col(look.shal), 0.18), chipC = col(look.ice).lerp(col(0xffffff), 0.4), mistC = col(look.foam).lerp(col(look.shal), 0.1), snowC = col(0xffffff);

  function addRing(x, z, r0, r1, life, w, a, delay) {
    let i = rn; if (rn < RN) rn++; else { let o = 0; for (let j = 1; j < RN; j++) if (R.age[j] / R.life[j] > R.age[o] / R.life[o]) o = j; i = o; }
    R.x[i] = x; R.z[i] = z; R.r0[i] = r0; R.r1[i] = r1; R.life[i] = life; R.w[i] = w; R.a[i] = a; R.age[i] = -(delay || 0);
  }
  function addPt(kind, x, y, z, vx, vy, vz, life, size, alpha, c) {
    if (kind === KMIST) { if (mistN >= MIST) return -1; mistN++; } else if (pn - mistN >= PN - MIST) return -1;
    if (pn >= PN) return -1;
    const i = pn++; pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; S.vx[i] = vx; S.vy[i] = vy; S.vz[i] = vz; S.age[i] = 0; S.life[i] = life; S.s0[i] = size; S.a0[i] = alpha; S.kind[i] = kind; S.slot[i] = -1;
    pSize[i] = size; pA[i * 2] = 0; pA[i * 2 + 1] = kind === KMIST ? 1 : 0; pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b; return i;
  }
  function killPt(i) {
    if (S.kind[i] === KMIST) mistN--;
    const j = --pn; if (i === j) return;
    pPos[i * 3] = pPos[j * 3]; pPos[i * 3 + 1] = pPos[j * 3 + 1]; pPos[i * 3 + 2] = pPos[j * 3 + 2]; pSize[i] = pSize[j]; pA[i * 2] = pA[j * 2]; pA[i * 2 + 1] = pA[j * 2 + 1];
    pCol[i * 3] = pCol[j * 3]; pCol[i * 3 + 1] = pCol[j * 3 + 1]; pCol[i * 3 + 2] = pCol[j * 3 + 2];
    for (let q = 0; q < SA.length; q++) SA[q][i] = SA[q][j];
  }
  function addHole(x, z, r) {
    let o = 0; for (let j = 0; j < HOLES; j++) { if (H.life[j] <= 0) { o = j; break; } if (H.age[j] / H.life[j] > H.age[o] / H.life[o]) o = j; }
    H.x[o] = x; H.z[o] = z; H.r0[o] = r; H.age[o] = 0; H.life[o] = 12 + r * 2;
  }
  const kOf = (kind) => kind === 'wade' ? 1 : kind === 'hover' ? 2 : 0;

  function over(x, z) {
    const cx = Math.round(x / cell + (cols - 1) / 2), cy = Math.round(z / cell + (rows - 1) / 2);
    return cx >= 0 && cy >= 0 && cx < cols && cy < rows && wet[cy * cols + cx] === 1;
  }

  /* is there any water within r of this point? (cell test) */
  function near(x, z, r) {
    const c0 = Math.max(0, Math.floor((x - r) / cell + cols / 2)), c1 = Math.min(cols - 1, Math.floor((x + r) / cell + cols / 2));
    const r0 = Math.max(0, Math.floor((z - r) / cell + rows / 2)), r1 = Math.min(rows - 1, Math.floor((z + r) / cell + rows / 2));
    for (let y = r0; y <= r1; y++) for (let q = c0; q <= c1; q++) if (wet[y * cols + q]) return true;
    return false;
  }

  /* safe to call every frame from anywhere: it does nothing while no water is within reach */
  function stir(x, z, radius, power, kind) {
    const k = kOf(kind), rad = Math.max(0.2, radius || 1), pw = Math.min(1, Math.max(0, power == null ? 1 : power));
    if (pw <= 0 || !near(x, z, rad * 1.3)) return;
    let best = -1, bd = Infinity;
    for (let i = 0; i < SLOTS; i++) {
      if (sl.k[i] !== k || sl.hit[i] || sl.p[i] + sl.tgt[i] < 0.002) continue;
      const dx = sl.x[i] - x, dz = sl.z[i] - z, d2 = dx * dx + dz * dz, lim = Math.max(rad, sl.r[i]) * 1.5 + 2;
      if (d2 < lim * lim && d2 < bd) { bd = d2; best = i; }
    }
    if (best < 0) {
      for (let i = 0; i < SLOTS; i++) if (!sl.hit[i] && sl.p[i] < 0.002) { best = i; break; }
      if (best < 0) { let lo = Infinity; for (let i = 0; i < SLOTS; i++) if (!sl.hit[i] && sl.p[i] < lo) { lo = sl.p[i]; best = i; } }
      if (best < 0) return;
      sl.k[best] = k; sl.x[best] = sl.px[best] = x; sl.z[best] = sl.pz[best] = z; sl.r[best] = rad; sl.p[best] = 0; sl.vx[best] = sl.vz[best] = 0; sl.tRing[best] = 0; sl.acc[best] = 0; sl.tMist[best] = 0; sl.tHole[best] = 0.2;
    }
    sl.x[best] = x; sl.z[best] = z; sl.r[best] += (rad - sl.r[best]) * 0.25; sl.tgt[best] = pw; sl.hit[best] = 1;
  }

  /* returns false (and does nothing) when (x, z) is not over water */
  function splash(x, z, size) {
    if (!over(x, z)) return false;
    const s = Math.min(5, Math.max(0.1, size || 1)), n = Math.round(Math.min(70, 10 + s * 16) * (lite ? 0.5 : 1));
    for (let j = 0; j < n; j++) {
      const a = rnd() * 6.2832, crown = j % 2 === 0, hs = crown ? 1.2 + s * 0.7 + rnd() * 0.8 : rnd() * (0.4 + s * 0.25), vy = crown ? 2.5 + s * 1.1 + rnd() * 1.5 : 4.5 + s * 2.4 + rnd() * 2.5;
      const r0 = crown ? 0.15 + s * 0.2 : rnd() * 0.15 * s;
      addPt(frozen ? KCHIP : KDROP, x + Math.cos(a) * r0, 0.05, z + Math.sin(a) * r0, Math.cos(a) * hs, vy, Math.sin(a) * hs, 0.7 + s * 0.12 + rnd() * 0.4, (0.16 + s * 0.06) * (0.7 + rnd() * 0.6), 0.95, frozen ? chipC : sprayC);
    }
    if (frozen) { addHole(x, z, 0.35 + s * 0.45); return true; }
    const life = 1.0 + s * 0.25, w = 0.2 + s * 0.08;
    addRing(x, z, 0.15 + s * 0.2, 1.4 + s * 2.2, life, w, 0.95, 0);
    addRing(x, z, 0.1 + s * 0.12, 1.0 + s * 1.6, life, w * 0.8, 0.8, 0.2);
    if (s >= 0.8) addRing(x, z, 0.1, 0.7 + s * 1.1, life, w * 0.7, 0.65, 0.42);
    if (MIST && s >= 2) addPt(KMIST, x, 0.6, z, 0, 0.5, 0, 1.6, s * 1.6, 0.3, mistC);
    return true;
  }

  function update(dt) {
    dt = Math.min(Math.max(dt || 0, 0), 0.1); time += dt; uni.uTime.value = time;
    /* slots: ease in while called, die away when the calls stop */
    for (let i = 0; i < SLOTS; i++) {
      if (sl.hit[i]) sl.p[i] += (sl.tgt[i] - sl.p[i]) * Math.min(1, dt * 5); else { sl.p[i] = Math.max(0, sl.p[i] - dt * 0.7); sl.tgt[i] = 0; }
      if (dt > 0) { const e = Math.min(1, dt * 6); sl.vx[i] += ((sl.x[i] - sl.px[i]) / dt - sl.vx[i]) * e; sl.vz[i] += ((sl.z[i] - sl.pz[i]) / dt - sl.vz[i]) * e; }
      sl.px[i] = sl.x[i]; sl.pz[i] = sl.z[i]; sl.hit[i] = 0;
      const p = sl.p[i], r = sl.r[i], x = sl.x[i], z = sl.z[i], k = sl.k[i];
      stirU[i].set(x, z, r, p); stirB[i].set(k, sl.vx[i], sl.vz[i], 0);
      if (p < 0.03) continue;
      sl.tRing[i] -= dt; sl.tMist[i] -= dt; sl.tHole[i] -= dt;
      if (k === 0) {
        /* storm: rings racing out, spray climbing the base of the funnel, mist, and on ice: holes and chips */
        if (sl.tRing[i] <= 0) { sl.tRing[i] = 0.3; if (!frozen) addRing(x, z, r * 0.95, r * 2.8, 1.3, 0.35 + r * 0.08, 0.95 * p, 0); }
        sl.acc[i] += dt * (lite ? 70 : 140) * p * Math.min(2, Math.max(0.6, r / 3));
        while (sl.acc[i] >= 1) {
          sl.acc[i] -= 1; const a = rnd() * 6.2832, r0 = r * (0.5 + rnd() * 0.45);
          if (!over(x + Math.cos(a) * r0, z + Math.sin(a) * r0)) continue;
          if (frozen && rnd() < 0.5) { const hs = 2 + rnd() * 3; addPt(KCHIP, x + Math.cos(a) * r0, 0.1, z + Math.sin(a) * r0, Math.cos(a + 1.2) * hs, 3 + rnd() * 4, Math.sin(a + 1.2) * hs, 1 + rnd() * 0.5, 0.18 + rnd() * 0.14, 0.95, chipC); continue; }
          const j = addPt(KSPOUT, x + Math.cos(a) * r0, 0.05, z + Math.sin(a) * r0, 0, (1.6 + rnd() * 2.4) * (0.6 + r * 0.12), 0, 1.1 + rnd() * 0.8, (0.3 + rnd() * 0.3) * (0.8 + r * 0.08), 0.95, frozen ? snowC : sprayC);
          if (j >= 0) { S.slot[j] = i; S.ang[j] = a; S.rad[j] = r0; }
        }
        if (MIST && sl.tMist[i] <= 0 && p > 0.35) {
          sl.tMist[i] = 0.3; const a = rnd() * 6.2832, d = r * (0.6 + rnd() * 0.7);
          if (over(x + Math.cos(a) * d, z + Math.sin(a) * d))
          addPt(KMIST, x + Math.cos(a) * d, 0.3 + rnd() * 1.2, z + Math.sin(a) * d, Math.cos(a) * 0.6, 0.35, Math.sin(a) * 0.6, 2 + rnd(), r * (1.1 + rnd() * 0.6), 0.22 * p, frozen ? snowC : mistC);
        }
        if (frozen && sl.tHole[i] <= 0 && over(x, z)) { sl.tHole[i] = 0.55; const a = rnd() * 6.2832, d = r * rnd() * 0.6; if (over(x + Math.cos(a) * d, z + Math.sin(a) * d)) addHole(x + Math.cos(a) * d, z + Math.sin(a) * d, r * (0.25 + rnd() * 0.2)); }
      } else if (k === 1) {
        if (sl.tRing[i] <= 0) { sl.tRing[i] = 0.45; if (!frozen) addRing(x, z, r * 0.8, r * 2.4, 1.2, 0.22 + r * 0.04, 0.65 * p, 0); else if (over(x, z)) addHole(x, z, r * 0.9); }
        sl.acc[i] += dt * 14 * p * Math.min(2, 0.4 + Math.hypot(sl.vx[i], sl.vz[i]) * 0.3);
        while (sl.acc[i] >= 1) { sl.acc[i] -= 1; const a = rnd() * 6.2832; if (over(x + Math.cos(a) * r, z + Math.sin(a) * r)) addPt(frozen ? KCHIP : KDROP, x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, Math.cos(a) * 1.5, 2.5 + rnd() * 2.5, Math.sin(a) * 1.5, 0.7, 0.18 + rnd() * 0.12, 0.9, frozen ? chipC : sprayC); }
      } else {
        if (sl.tRing[i] <= 0) { sl.tRing[i] = 0.38; if (!frozen) addRing(x, z, r * 0.3, r * 1.9, 1.1, 0.18 + r * 0.03, 0.6 * p, 0); }
        sl.acc[i] += dt * 30 * p;
        while (sl.acc[i] >= 1) { sl.acc[i] -= 1; const a = rnd() * 6.2832, d = r * (0.5 + rnd() * 0.6), hs = 3 + rnd() * 2.5; if (over(x + Math.cos(a) * d, z + Math.sin(a) * d)) addPt(frozen ? KCHIP : KDROP, x + Math.cos(a) * d, 0.05, z + Math.sin(a) * d, Math.cos(a) * hs, 0.6 + rnd() * 1.2, Math.sin(a) * hs, 0.6 + rnd() * 0.3, 0.15 + rnd() * 0.1, 0.8, frozen ? snowC : sprayC); }
      }
    }
    /* holes in the ice close up slowly */
    for (let j = 0; j < HOLES; j++) {
      if (H.life[j] <= 0) { holeU[j].set(0, 0, 0, 0); continue; }
      H.age[j] += dt; const f = H.age[j] / H.life[j];
      if (f >= 1 || !frozen) { H.life[j] = 0; holeU[j].set(0, 0, 0, 0); continue; }
      holeU[j].set(H.x[j], H.z[j], H.r0[j] * Math.max(0, 1 - f * 1.4) * Math.min(1, H.age[j] * 8), 1 - f);
    }
    /* rings */
    const ma = rings.instanceMatrix.array, ra = ringAttr.array;
    for (let i = 0; i < rn;) {
      R.age[i] += dt;
      if (R.age[i] >= R.life[i]) { const j = --rn; if (i !== j) for (let q = 0; q < RA.length; q++) RA[q][i] = RA[q][j]; continue; }
      i++;
    }
    for (let i = 0; i < rn; i++) {
      const age = R.age[i], f = Math.max(0, age) / R.life[i], e = 1 - (1 - f) * (1 - f), rad = R.r0[i] + (R.r1[i] - R.r0[i]) * e, o = i * 16;
      ma[o] = rad; ma[o + 1] = 0; ma[o + 2] = 0; ma[o + 3] = 0; ma[o + 4] = 0; ma[o + 5] = 1; ma[o + 6] = 0; ma[o + 7] = 0; ma[o + 8] = 0; ma[o + 9] = 0; ma[o + 10] = rad; ma[o + 11] = 0; ma[o + 12] = R.x[i]; ma[o + 13] = 0; ma[o + 14] = R.z[i]; ma[o + 15] = 1;
      ra[i * 2] = age < 0 ? 0 : R.a[i] * Math.pow(1 - f, 1.5) * Math.min(1, age * 12); ra[i * 2 + 1] = Math.min(0.9, R.w[i] / Math.max(rad, 0.05));
    }
    rings.count = rn; rings.visible = rn > 0; rings.instanceMatrix.needsUpdate = true; ringAttr.needsUpdate = true;
    /* spray */
    for (let i = 0; i < pn;) {
      S.age[i] += dt; const f = S.age[i] / S.life[i], k = S.kind[i];
      if (f >= 1) { killPt(i); continue; }
      const o = i * 3;
      if (k === KSPOUT) {
        const s = S.slot[i], cx = sl.x[s], cz = sl.z[s], r = sl.r[s];
        if (!over(pPos[o], pPos[o + 2])) S.age[i] += dt * 3; /* the storm carried it over land: let it go quickly */
        S.ang[i] += dt * (2.5 + 5 * (1 - f)) * (3 / Math.max(1.5, S.rad[i]));
        const rad = S.rad[i] * (1 - 0.4 * Math.sin(f * 3.1416)) + f * f * r * 0.5;
        pPos[o] = cx + Math.cos(S.ang[i]) * rad; pPos[o + 2] = cz + Math.sin(S.ang[i]) * rad; pPos[o + 1] = S.vy[i] * S.age[i] * (1 - 0.45 * f);
        pSize[i] = S.s0[i] * (0.7 + f * 0.9); pA[i * 2] = S.a0[i] * Math.min(1, S.age[i] * 6) * (1 - f * f);
      } else if (k === KMIST) {
        pPos[o] += S.vx[i] * dt; pPos[o + 1] += S.vy[i] * dt; pPos[o + 2] += S.vz[i] * dt;
        pSize[i] = S.s0[i] * (0.8 + f * 0.6); pA[i * 2] = S.a0[i] * Math.sin(f * 3.1416);
      } else {
        S.vy[i] -= 13 * dt; pPos[o] += S.vx[i] * dt; pPos[o + 1] += S.vy[i] * dt; pPos[o + 2] += S.vz[i] * dt;
        if (pPos[o + 1] < 0) { killPt(i); continue; }
        pA[i * 2] = S.a0[i] * (1 - f * f);
      }
      i++;
    }
    ptGeo.setDrawRange(0, pn); pts.visible = pn > 0;
    const at = ptGeo.attributes; at.position.needsUpdate = at.aSize.needsUpdate = at.aA.needsUpdate = at.aCol.needsUpdate = true;
  }

  function setSeason(o = {}) {
    if (o.frozen != null) { frozen = !!o.frozen; uni.uFrozen.value = frozen ? 1 : 0; if (!frozen) for (let j = 0; j < HOLES; j++) H.life[j] = 0; }
  }

  function dispose() {
    if (root.parent) root.parent.remove(root);
    geo.dispose(); mat.dispose(); ringGeo.dispose(); ringMat.dispose(); ptGeo.dispose(); ptMat.dispose(); maskTex.dispose(); rings.dispose && rings.dispose();
  }

  group.add(root);
  return { mesh, group: root, update, over, near, stir, splash, setSeason, dispose, uniforms: uni };
}
