// BLOB UNLEASHED! the creature: a living thing MADE of black liquid strands. Nothing in it is a model and nothing keeps its
// shape: every part is rebuilt each frame from a few moving points, and all of it is drawn in the same wet black skin.
//   the pool: a thin sheet of liquid on the street under it, with a ragged edge that creeps out ahead and trails behind
//   the masses: one to seven soft heaps (more as it grows), each on its own spring, so the lead one goes first and the
//     others lag, stretch away and catch up. A heap is a few low melted-together balls (marching cubes) that bind it
//   the ropes: thick cords of liquid muscle piled over each heap and running out along the street as fingers, each
//     sliding, swelling and creeping on its own time; more cords sag between the heaps and thin as they pull apart
//   the tendrils: tapered limbs grown from the heaps. legs reach ahead, stick and haul; arches plant a tip on the ground
//     and step; crawlers feel along the street; curlers rise and coil; a grab tendril lashes out and reels its catch in
//   the strands: thin sticky threads between tendrils, ropes, heaps and the ground, thinner as they stretch, until they snap
//   droplets and residue: bits thrown off that crawl back in; black slime and pulsing veins on the street behind it
// The skin (skins.js) is what all of it is made of. Feeding and collision use one plain circle (G.c, G.R); the look is free.
import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { BLOB_SKINS } from './skins.js';
import { createHead } from './head.js';
import { createOoze } from './ooze.js';
import { isLite } from '../lite.js';

const { min, max, sin, cos, sqrt, abs, PI, exp, hypot, atan2 } = Math, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (k) => k * k * (3 - 2 * k), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ISO = 80, SUB = 22, INF = sqrt((ISO + SUB) / SUB); /* a ball of radius r reaches out to r * INF */
export const massToR = (m) => 0.5 * Math.cbrt(m / 2), rToMass = (R) => 2 * (R / 0.5) ** 3;
export const STAGES = [[0, 'SPAWN'], [0.85, 'STALKER'], [1.45, 'HUNTER'], [2.3, 'ABOMINATION'], [3.4, 'APEX']];
export const stageOf = (R) => { let i = 0; while (i + 1 < STAGES.length && R >= STAGES[i + 1][0]) i++; return i; };
// per stage: legs, feelers, cords in the heaps, how many of those cords lie over the heap (the rest are ground fingers), strands
const LEGS = [2, 3, 4, 5, 6], FEEL = [3, 5, 6, 7, 9], NRS = [5, 9, 13, 20, 26], ARCF = [0.15, 0.45, 0.62, 0.78, 0.5], STR = [10, 24, 40, 56, 80];
/* per stage: how long and how thick the feelers are, and how far the pool spreads */
const FLK = [0.6, 1.35, 1, 1.05, 1.3], FTK = [0.6, 0.8, 1, 1.25, 1.15], PSP = [1.35, 1, 1, 1.05, 1.25];
// the heaps of each stage: [angle from the way it is heading, distance out, size, height], in body sizes. A different
// silhouette each stage: a low puddle, a long stalker, three joined masses, then raised heaps over a sprawl
const CLD = [
  [[0, 0.05, 1, 0.4], [2.7, 0.7, 0.45, 0.22]],
  [[0, 0.55, 0.72, 0.95], [PI, 0.3, 0.6, 0.5], [PI - 0.25, 1.1, 0.4, 0.3]],
  [[0.2, 0.3, 0.8, 1], [2.3, 0.74, 0.55, 0.75], [-2.5, 0.8, 0.5, 0.6]],
  [[0.3, 0.2, 0.86, 1.55], [-1.3, 0.8, 0.6, 1.15], [2.0, 0.9, 0.55, 0.8], [3.3, 1.0, 0.45, 0.5], [0.95, 1.05, 0.36, 0.45]],
  [[0, 0.1, 0.78, 1.3], [0.9, 1.15, 0.46, 0.7], [2.0, 1.3, 0.5, 0.95], [3.1, 1.2, 0.46, 0.55], [-2.2, 1.35, 0.5, 0.8], [-1.1, 1.15, 0.44, 0.6], [0.0, 1.6, 0.34, 0.4]]];

// ---------- the skin: wet black tar. Smooth, black, a clear wet coat on top; a slow flowing change in its sheen, thin
// veins that glow on the heartbeat, and a faint cold rim so it reads against a dark street ----------
const NOISE = `
vec3 m289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;} vec4 m289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 perm(vec4 x){return m289(((x*34.0)+1.0)*x);} vec4 tis(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){ const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
 vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx); vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy; i=m289(i);
 vec4 p=perm(perm(perm(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
 float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx; vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
 vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y); vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
 vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0)); vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
 vec4 nr=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3))); p0*=nr.x; p1*=nr.y; p2*=nr.z; p3*=nr.w;
 vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
 return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3))); }`;
const HEAD = `uniform vec3 uCenter; uniform float uR; uniform float uTime; uniform float uFlow; uniform float uBeat; uniform float uAgit; uniform vec3 uCol; uniform vec3 uCol2; uniform vec3 uRim; uniform vec3 uVein; uniform float uGlow; uniform float uIrid; uniform float uRimK; varying vec3 vGP;
#ifdef TUBE
varying vec4 vFib;
#endif
vec3 blobEm; float bN;
`;
// one slow noise, running along a cord (or drifting through the masses). It only shifts the colour and the sheen a little
// and draws the veins; the surface itself stays smooth, so the light runs along it in clean streaks
const SKIN = `
#ifdef TUBE
  vec3 fq = vec3(vFib.xy * 0.55, vFib.z * 0.3 - uFlow);
#else
  vec3 fq = (vGP - uCenter) / max(uR, 0.001) * 0.9 + vec3(0.0, uTime * 0.1, 0.0);
#endif
float bn = snoise(fq); bN = bn * 0.5 + 0.5;
diffuseColor.rgb = mix(uCol, uCol2, smoothstep(0.5, 0.95, bN) * 0.35);
blobEm = uVein * pow(clamp(1.0 - abs(bn) * 2.2, 0.0, 1.0), 6.0) * uGlow * (0.08 + 0.92 * uBeat);
`;
const FINISH = `
{ float fres = pow(1.0 - clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0), 3.0);
  vec3 film = 0.5 + 0.5 * cos(6.2832 * (fres * 1.2 + bN * 0.6 + vec3(0.0, 0.33, 0.67)));
  gl_FragColor.rgb += (uRim * fres * uRimK + film * fres * uIrid) * POOLK; }
`;
// what the wet skin mirrors: a dark sky with a few long strip lights. Black skin shows them as long bright streaks that
// run along every cord, and stays black everywhere else. The strips sit on the far side of the sky from the camera, off
// the one spot that flat ground mirrors, so the pool does not turn white
function wetEnv(renderer) { const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const lit = (r, g, b, az, el, len, wid, roll = 0, dist = 12) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) })), ce = cos(el); m.position.set(cos(az) * ce * dist, sin(el) * dist, sin(az) * ce * dist); m.lookAt(0, 0, 0); m.rotateZ(roll); m.scale.set(len, wid, 0.05); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.022, 0.04), side: THREE.BackSide })));
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(40, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.04, 0.05, 0.045) })); gnd.rotation.x = -PI / 2; gnd.position.y = -3; s.add(gnd);
  const far = PI * 1.25;
  lit(110, 110, 120, far, 1.02, 10, 0.5); lit(1.5, 1.35, 3.8, far, 1.02, 12, 1.0, 0, 12.6);
  lit(60, 66, 80, far, 0.4, 12, 0.45); lit(1.2, 1.1, 3.0, far, 0.4, 13, 0.9, 0, 12.6);
  lit(70, 70, 80, far + 0.85, 0.7, 6, 0.45, PI / 2); lit(60, 58, 72, far - 0.85, 0.7, 6, 0.45, PI / 2);
  lit(2.5, 2, 6, far + PI, 0.25, 10, 1);
  const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(s, 0, 0.1, 100).texture; pm.dispose(); return tex; }

// tubes: every tendril, strand and cord lives in one mesh, rebuilt each frame from a few points
const NT = 28, TS = 14, TR = 8, NS = 96, SS = 6, SR = 4, NR = 46, RS = 16, RR = 8;
const TV = (TS + 1) * TR, SV = (SS + 1) * SR, RV = (RS + 1) * RR, SB = NT * TV, RB = SB + NS * SV, NV = RB + NR * RV;
const RING = { 8: Array.from({ length: 8 }, (_, j) => [cos(j / 8 * TAU), sin(j / 8 * TAU)]), 4: Array.from({ length: 4 }, (_, j) => [cos(j / 4 * TAU), sin(j / 4 * TAU)]) };

export function createBlob(scene, renderer, world, on = () => {}) {
  // what the test area's sliders move (1 = as designed). rough / coat follow the skin until a slider moves them
  const TUNE = { tendrils: 1, length: 1, thick: 1, strands: 1, spread: 1, elastic: 1, rough: 0.3, coat: 0.75, reflect: 1, rim: 1, under: 0.07 };
  const ENV = wetEnv(renderer), C = () => ({ value: new THREE.Color() }), F = (v) => ({ value: v });
  const U = { uCenter: { value: V3() }, uR: F(1), uTime: F(0), uFlow: F(0), uBeat: F(0), uAgit: F(0), uCol: C(), uCol2: C(), uRim: C(), uVein: C(), uGlow: F(0.3), uIrid: F(0.05), uRimK: F(0.2) };
  function skinMat(tube, pool) { const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.3, clearcoat: 0.75, clearcoatRoughness: 0.1, specularIntensity: 0.12, envMap: ENV, envMapIntensity: 1 }); if (tube) m.defines = { ...m.defines, TUBE: 1 }; if (pool) m.defines = { ...m.defines, POOL: 1 }; /* the pool: far less vein glow and rim light, so a big pool stays black */
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vGP;\n#ifdef TUBE\nattribute vec4 fib; varying vec4 vFib;\n#endif\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vGP = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#ifdef TUBE\n vFib = fib;\n#endif');
      sh.fragmentShader = '#ifdef POOL\n#define POOLK 0.3\n#else\n#define POOLK 1.0\n#endif\n' + HEAD + NOISE + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + SKIN).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * (0.8 + 0.45 * bN), 0.04, 1.0);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += blobEm * POOLK * POOLK;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + FINISH); };
    m.customProgramCacheKey = () => 'blob2' + (tube ? 't' : 'b'); m.stencilWrite = true; m.stencilRef = 1; m.stencilZPass = THREE.ReplaceStencilOp; return m; }
  const bodyMat = skinMat(false), tubeMat = skinMat(true);

  // ---------- the surface of the masses, and its faint outline where a building hides it ----------
  let RES = 48; const mc = new MarchingCubes(RES, bodyMat, false, false, 60000); mc.isolation = ISO; mc.frustumCulled = false; scene.add(mc);
  const xrayMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false, depthFunc: THREE.GreaterDepth, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc }), xray = new THREE.Mesh(mc.geometry, xrayMat);
  xrayMat.onBeforeCompile = (sh) => { sh.vertexShader = 'varying float vY;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vY = (modelMatrix * vec4(transformed, 1.0)).y;'); sh.fragmentShader = 'varying float vY;\n' + sh.fragmentShader.replace('void main() {', 'void main() { if (vY < 0.08) discard;'); };
  xrayMat.customProgramCacheKey = () => 'blobXray'; xray.frustumCulled = false; xray.renderOrder = 5; mc.add(xray);

  // ---------- the tube mesh ----------
  const tp = new Float32Array(NV * 3), tn = new Float32Array(NV * 3), tf = new Float32Array(NV * 4), ti = [];
  const quads = (base, seg, rad) => { for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = base + i * rad + j, b = base + i * rad + (j + 1) % rad, c = a + rad, d = b + rad; ti.push(a, b, c, b, d, c); } };
  for (let i = 0; i < NT; i++) quads(i * TV, TS, TR); for (let i = 0; i < NS; i++) quads(SB + i * SV, SS, SR); for (let i = 0; i < NR; i++) quads(RB + i * RV, RS, RR);
  for (let i = 0; i < NV; i++) tp[i * 3 + 1] = -60;
  const tubeG = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(tp, 3), aN = new THREE.BufferAttribute(tn, 3), aF = new THREE.BufferAttribute(tf, 4);
  for (const a of [aP, aN, aF]) a.setUsage(THREE.DynamicDrawUsage); tubeG.setAttribute('position', aP); tubeG.setAttribute('normal', aN); tubeG.setAttribute('fib', aF); tubeG.setIndex(ti);
  const tubes = new THREE.Mesh(tubeG, tubeMat); tubes.frustumCulled = false; scene.add(tubes);
  const PT = new Float32Array((RS + 1) * 3), RD = new Float32Array(RS + 1), FY = new Float32Array(RS + 1).fill(1), FW = new Float32Array(RS + 1).fill(1);
  // write one tube (seg + 1 points in PT, their radii in RD) into the mesh at vertex `base`. flat: squash each ring by FY
  // (height) and FW (width), for the cords that lie on the ground
  function tube(base, seg, rad, fs, flat) { const ring = RING[rad]; let nx = 0, ny = 0, nz = 0, al = 0;
    for (let i = 0; i <= seg; i++) { const i0 = max(0, i - 1) * 3, i1 = min(seg, i + 1) * 3, o3 = i * 3; let tx = PT[i1] - PT[i0], ty = PT[i1 + 1] - PT[i0 + 1], tz = PT[i1 + 2] - PT[i0 + 2]; const tl = hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      if (i === 0) { if (abs(ty) < 0.9) { nx = tz; ny = 0; nz = -tx; } else { nx = 1; ny = 0; nz = 0; } } else al += hypot(PT[o3] - PT[o3 - 3], PT[o3 + 1] - PT[o3 - 2], PT[o3 + 2] - PT[o3 - 1]);
      const dn = nx * tx + ny * ty + nz * tz; nx -= tx * dn; ny -= ty * dn; nz -= tz * dn; const nl = hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, r = RD[i], px = PT[o3], py = PT[o3 + 1], pz = PT[o3 + 2], o0 = (base + i * rad) * 3;
      for (let j = 0; j < rad; j++) { const c = ring[j][0], s = ring[j][1], o = o0 + j * 3, ox = c * nx + s * bx, oy = c * ny + s * by, oz = c * nz + s * bz;
        if (flat) { const fy = FY[i], fw = FW[i], ax = ox / fw, ay = oy / fy, az = oz / fw, il = 1 / (hypot(ax, ay, az) || 1); tp[o] = px + ox * fw * r; tp[o + 1] = py + oy * fy * r; tp[o + 2] = pz + oz * fw * r; tn[o] = ax * il; tn[o + 1] = ay * il; tn[o + 2] = az * il; }
        else { tp[o] = px + ox * r; tp[o + 1] = py + oy * r; tp[o + 2] = pz + oz * r; tn[o] = ox; tn[o + 1] = oy; tn[o + 2] = oz; } const q = (base + i * rad + j) * 4; tf[q] = c; tf[q + 1] = s; tf[q + 2] = al * fs; tf[q + 3] = r; } } }
  const hideTube = (base, n) => { for (let i = base * 3, e = (base + n) * 3; i < e; i += 3) { tp[i] = 0; tp[i + 1] = -60; tp[i + 2] = 0; } };

  // ---------- state ----------
  const G = { c: V3(), y: 0, v: V3(), m: 3, R: 0.57, hp: 100, t: 0, face: V3(0, 0, 1), move: null, stage: 0, surge: 0, agit: 0, cower: 0, gulp: 0, splatT: 0, squash: 0, air: 0, slam: 0, pounce: null, zip: null, beat: 0, skin: 'blob', S: BLOB_SKINS.blob, eng: [], lag: V3(), turnT: 0, prey: null, preyT: 0, probeT: 1, legI: 0, shedT: 2, webT: 0, hd: 0, gait: 0, grinT: 4, light: 1, shudder: 0, nS: 0, flow: 0 };
  let body = [], CL = [];
  const T = Array.from({ length: NT }, (_, i) => ({ i, on: false, drawn: false, kind: i < 6 ? 'leg' : i < 15 ? 'feel' : i < 17 ? 'grab' : 'temp', st: 'idle', t: 0, next: 0, ball: null, root: V3(), tip: V3(), tv: V3(), c1: V3(), c2: V3(), to: V3(), pl: V3(), plT: 0, landed: true, role: 1, curlK: 0, pts: [V3(), V3(), V3()], p2: V3(), len: 1, r0: 0.05, ph: rnd(0, TAU), f: rnd(0.7, 1.4), a: 0, wig: 0.05, arch: 0.15, arcH: 0, dur: 0.1, hold: 1, walk: false, grab: null, wrap: 0, coil: null, side: i % 2 ? 1 : -1, init: false, pickT: 0, fat: rnd(0.75, 1.3), rf: null, rdur: 0.3 }));
  for (const td of T) td.mid = td.pts[1];
  const S = Array.from({ length: NS }, (_, i) => ({ i, on: false, drawn: false, a: null, b: null, own: V3(), r: 0.02, maxL: 1, t: 0, life: 9, snap: 0, sag: 0.2, drop: false, ok: null }));
  // cords. type 1: lies over its heap from one side to the other, both ends running out on the street. 2: a finger, out of
  // the heap and away along the street. 3: sags between two heaps, thinner the further they pull apart. 4: a mouth's neck
  const RP = Array.from({ length: NR }, (_, i) => ({ i, on: false, drawn: false, type: 0, cl: null, b: null, th: 0, span: PI, bow: 0, off: 0, e0: 1, e1: 1, x0: 1, x1: 1, r0: 0.2, lift: 0, ph: rnd(0, TAU), f: rnd(0.6, 1.4), sway: 0.1, swirl: 0, curl: 0, L0: 0, pts: [V3(), V3(), V3()] }));
  const D = [], items = [];

  // the heaps of this stage, the balls that bind each one, and the cords laid over and between them
  function relayout() { const st = G.stage, oldC = CL, old = body, P3 = () => V3(rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)), F3 = () => V3(rnd(0.6, 1.4), rnd(0.6, 1.4), rnd(0.6, 1.4));
    CL = CLD[st].map(([a, d, s, h], i) => ({ i, a, d, s, h, p: oldC[i] ? oldC[i].p : V3(G.c.x + rnd(-0.1, 0.1), 0, G.c.z + rnd(-0.1, 0.1)), v: oldC[i] ? oldC[i].v : V3(), ph: rnd(0, TAU), f: rnd(0.7, 1.3) }));
    body = []; for (const c of CL) { body.push({ cl: c, a: 0, d: 0, r: 0.38, yk: 1 }); const n = c.i === 0 ? 4 : 3; for (let j = 0; j < n; j++) body.push({ cl: c, a: j / n * TAU + rnd(-0.4, 0.4), d: rnd(0.3, 0.46), r: rnd(0.24, 0.31), yk: rnd(0.7, 1) });
      if (c.h >= 0.9) body.push({ cl: c, a: rnd(0, TAU), d: 0.16, r: 0.3, yk: 1.22, tall: true }); }
    for (let i = 0; i < body.length; i++) { const b = body[i]; b.ph = P3(); b.f = F3(); b.bud = 0; b.rr = b.r * b.cl.s * G.R; b.p = old[i] ? old[i].p : V3(b.cl.p.x, 0.1 * G.R, b.cl.p.z); b.v = old[i] ? old[i].v : V3(); }
    for (const td of T) { td.ball = null; if (td.kind === 'feel') td.role = st === 0 ? 1 : (td.i - 6) % 3; }
    const tot = NRS[st], sum = CL.reduce((a, c) => a + c.s, 0); let k = 0;
    for (const c of CL) { const n = max(2, Math.round(tot * c.s / sum)); let layer = 0; for (let j = 0; j < n && k < NR - 3; j++) { const rp = RP[k++], arc = (j * 0.618 + c.i * 0.37) % 1 < ARCF[st];
        rp.on = true; rp.cl = c; rp.b = null; rp.type = arc ? 1 : 2; rp.th = j / n * TAU + rnd(-0.4, 0.4); rp.span = PI + rnd(-0.9, 0.9); rp.bow = rnd(-0.45, 0.45); rp.off = rnd(-0.2, 0.2); rp.sway = rnd(0.05, 0.16); rp.swirl = rnd(-0.7, 0.7); rp.curl = rnd(-1.1, 1.1);
        rp.r0 = (arc ? rnd(0.17, 0.26) : rnd(0.12, 0.2)) * (0.6 + 0.4 * min(1, c.h)); rp.lift = arc ? 0.02 + 0.05 * layer++ : 0;
        if (arc) { rp.e0 = rnd(0.85, 1.45); rp.e1 = rnd(0.85, 1.6); rp.x0 = rp.e0 * 0.5; rp.x1 = rp.e1 * 0.5; } else { rp.e0 = rnd(0.05, 0.32); rp.e1 = rnd(1.15, 2.0) * (j % 4 === 0 ? 1.3 : 1); rp.x1 = rp.e1 * 0.4; } } }
    for (const c of CL) { if (c.i === 0) continue; for (let j = 0; j < 2 && k < NR - 3; j++) { const rp = RP[k++]; rp.on = true; rp.type = 3; rp.cl = c; rp.b = j === 0 || c.i < 2 ? CL[0] : CL[c.i - 1]; rp.th = rnd(0, TAU); rp.span = rnd(0, TAU); rp.r0 = rnd(0.13, 0.2); rp.sway = rnd(0.04, 0.12); rp.L0 = 0; } }
    for (; k < NR - 3; k++) RP[k].on = false; }
  relayout();
  // how high the top of the bound masses is over a spot on the street (0 where there is none): what the cords lie on
  function envY(x, z) { let y = 0; for (let i = 0; i < body.length; i++) { const b = body[i], dx = x - b.p.x, dz = z - b.p.z, rr = b.rr * 1.08, q = rr * rr - dx * dx - dz * dz; if (q > 0) { const h = b.p.y + sqrt(q); if (h > y) y = h; } } return y; }
  function jiggle(k) { for (const b of body) { b.v.x += rnd(-1, 1) * k * 3 * G.R; b.v.y += rnd(-0.4, 1) * k * 3 * G.R; b.v.z += rnd(-1, 1) * k * 3 * G.R; } for (const c of CL) { c.v.x += rnd(-1, 1) * k * 1.5 * G.R; c.v.z += rnd(-1, 1) * k * 1.5 * G.R; } }
  function frontBall(dx, dz) { let best = body[0], bd = -1e9; for (const b of body) { const d = (b.p.x - G.c.x) * dx + (b.p.z - G.c.z) * dz; if (d > bd) { bd = d; best = b; } } return best; }
  function rootOf(td, out) { const b = td.ball || body[0]; let dx = td.tip.x - b.p.x, dz = td.tip.z - b.p.z; const d = hypot(dx, dz) || 1; dx /= d; dz /= d; return out.set(b.p.x + dx * b.rr * 0.4, max(0.04, b.p.y + b.rr * 0.5), b.p.z + dz * b.rr * 0.4); }

  // ---------- droplets, strands, residue ----------
  const sphG = new THREE.IcosahedronGeometry(1, 2), DN = 56, dMat = new THREE.MeshPhysicalMaterial({ color: 0x08090f, roughness: 0.25, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.1, specularIntensity: 0.12, envMap: ENV, envMapIntensity: 1 }), drops = new THREE.InstancedMesh(sphG, dMat, DN); drops.frustumCulled = false; drops.count = 0; scene.add(drops);
  function drop(p, v, r, mass = 0) { if (D.length >= DN) D.shift(); const d = { p: p.clone(), v, r, st: 'air', t: 0, ph: rnd(0, TAU), mass, yaw: 0, pulse: 0 }; D.push(d); return d; }
  function addStrand(a, b, r, maxL, life, o = {}) { const s = S.find((x) => !x.on); if (!s) return null; s.on = true; s.a = a; if (o.fixed) { s.own.copy(b); s.b = s.own; } else s.b = b; s.r = r; s.maxL = maxL; s.life = life; s.t = 0; s.snap = 0; s.sag = o.sag ?? rnd(0.08, 0.3); s.drop = !!o.drop; s.ok = o.ok || null; return s; }
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.translate(128, 128); x.beginPath(); const n = 26;
    for (let i = 0; i < n; i++) { const a = i / n * TAU, a2 = (i + 0.5) / n * TAU, spike = Math.random() < 0.4 ? rnd(72, 122) : rnd(44, 70), dip = rnd(30, 46); x.lineTo(cos(a) * spike, sin(a) * spike); x.quadraticCurveTo(cos(a2) * dip * 0.9, sin(a2) * dip * 0.9, cos(a2) * dip, sin(a2) * dip); }
    x.closePath(); x.fill(); for (let i = 0; i < 40; i++) { const a = rnd(0, TAU), d = rnd(60, 124), r = rnd(1.2, 5); x.beginPath(); x.arc(cos(a) * d, sin(a) * d, r, 0, TAU); x.fill(); }
    return new THREE.CanvasTexture(c); })();
  const veinTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.lineCap = 'round'; x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 5;
    const twig = (px, py, a, len, w, depth) => { let q = px, r = py; x.lineWidth = w; x.beginPath(); x.moveTo(q, r); for (let i = 0; i < 5; i++) { a += rnd(-0.5, 0.5); q += cos(a) * len / 5; r += sin(a) * len / 5; x.lineTo(q, r); if (depth && Math.random() < 0.45) { x.stroke(); twig(q, r, a + rnd(0.5, 1.1) * (Math.random() < 0.5 ? -1 : 1), len * 0.55, w * 0.6, depth - 1); x.lineWidth = w; x.beginPath(); x.moveTo(q, r); } } x.stroke(); };
    for (let i = 0; i < 7; i++) twig(64, 64, i / 7 * TAU + rnd(-0.3, 0.3), rnd(34, 52), 2.4, 2); return new THREE.CanvasTexture(c); })();
  function decals(tex, n, additive) { const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float aA; varying float vA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vA = aA;'); sh.fragmentShader = 'varying float vA;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vA;'); }; m.customProgramCacheKey = () => 'blobDecal' + (additive ? 'a' : 'n');
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), m, n); im.frustumCulled = false; im.renderOrder = additive ? 1 : 0; const aA = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); aA.setUsage(THREE.DynamicDrawUsage); im.geometry.setAttribute('aA', aA); scene.add(im);
    const d = Array.from({ length: n }, () => ({ x: 0, z: 0, s: 0, r: 0, life: 0, max: 1, a: 0 })); for (let i = 0; i < n; i++) im.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); return { im, m, aA, d, n, next: 0 }; }
  const slime = decals(blobTex, 170, false), veins = decals(veinTex, 70, true);
  const put = (K, x, z, s, a, life) => { const d = K.d[K.next]; K.next = (K.next + 1) % K.n; d.x = x; d.z = z; d.s = s; d.r = rnd(0, TAU); d.life = d.max = life; d.a = a; };
  const ooze = createOoze(scene, renderer, isLite()); /* the stain that stays (ooze.js): every bit of slime leaves one */
  function splat(x, z, s, a = 0.8, life = 9) { put(slime, x, z, s * 1.7, a, life); ooze.stamp(x, z, s * 0.75); }
  const softTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const flatG = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
  const glowM = new THREE.MeshBasicMaterial({ map: softTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.2 }), glow = new THREE.Mesh(flatG, glowM); glow.renderOrder = 0; glow.position.y = 0.135; scene.add(glow); /* its heartbeat, as a faint light on the street under it */
  const shadeM = new THREE.MeshBasicMaterial({ map: softTex, color: 0x000000, transparent: true, depthWrite: false, opacity: 0.5 }), shade = new THREE.Mesh(flatG, shadeM); shade.renderOrder = -1; shade.position.y = 0.115; scene.add(shade); /* the dark it casts on the street, so it sits on the ground */
  const holder = new THREE.Group(); scene.add(holder);

  // ---------- the pool: a thin sheet of liquid under it. Its edge is a ring of points that ease toward where they should
  // be, the ones behind more slowly, so it creeps out ahead of the creature and is dragged along after it ----------
  const NPU = 96, PRING = [0.5, 0.8, 0.92, 0.98, 1], PSLOPE = [0.03, 0.14, 0.4, 0.9, 1.8], NRG = PRING.length, PKW = [1, 8, 28, 56, 70, 56, 28, 8, 1].map((w) => w / 256), prg = Array.from({ length: NPU }, () => [Math.random() < 0.3 ? rnd(0.5, 1) : rnd(0, 0.35), rnd(0.2, 0.7), rnd(0, TAU)]), pv = 1 + NPU * NRG, pp = new Float32Array(pv * 3), pn = new Float32Array(pv * 3), pix = [], pux = new Float32Array(NPU), puz = new Float32Array(NPU), psx = new Float32Array(NPU), psz = new Float32Array(NPU), pwl = new Float32Array(NPU).fill(1e9); let pInit = false, pwk = 0;
  for (let i = 0; i < NPU; i++) { const j = (i + 1) % NPU; pix.push(0, 1 + j, 1 + i); for (let r = 0; r < NRG - 1; r++) { const a = 1 + r * NPU + i, b = 1 + r * NPU + j, c = a + NPU, d = b + NPU; pix.push(a, b, c, b, d, c); } }
  const poolG = new THREE.BufferGeometry(), aPP = new THREE.BufferAttribute(pp, 3), aPN = new THREE.BufferAttribute(pn, 3); aPP.setUsage(THREE.DynamicDrawUsage); aPN.setUsage(THREE.DynamicDrawUsage); poolG.setAttribute('position', aPP); poolG.setAttribute('normal', aPN); poolG.setIndex(pix);
  const poolMat = skinMat(false, true), pool = new THREE.Mesh(poolG, poolMat); pool.frustumCulled = false; scene.add(pool); for (let p = 0; p < 4; p++) { const r0 = prg.map((q) => q[0]); for (let i = 0; i < NPU; i++) prg[i][0] = 0.25 * r0[(i + NPU - 1) % NPU] + 0.5 * r0[i] + 0.25 * r0[(i + 1) % NPU]; }

  function setSkin(key) { if (!BLOB_SKINS[key]) key = 'blob'; G.skin = key; const K = (G.S = BLOB_SKINS[key]);
    U.uCol.value.setHex(K.col); U.uCol2.value.setHex(K.col2); U.uRim.value.setHex(K.rim); U.uVein.value.setHex(K.vein); U.uGlow.value = K.glow; U.uIrid.value = K.irid; TUNE.rough = K.rough; TUNE.coat = K.coat;
    dMat.color.setHex(K.col).lerp(new THREE.Color(K.col2), 0.3); slime.m.color.setHex(K.trail); ooze.setColor(K.trail); veins.m.color.setHex(K.vein); glowM.color.setHex(K.vein); xrayMat.color.setHex(K.rim); eyeMat.color.setHex(K.eye); for (const m of MW) if (m.head) m.head.setSkin(K); jiggle(0.6); G.agit = max(G.agit, 0.6); }

  // ---------- tendrils ----------
  const tA = V3(), tB = V3(), tC = V3(), tD = V3(), camV = V3(0.5, 0.6, 0.5);
  const legReach = () => 1.1 * G.R + 0.65, reach = () => 1.2 * G.R + 0.9; /* short: it has to get close to its food */
  const freeTemp = () => T.find((td) => td.kind === 'temp' && !td.on);
  // send a tendril out to a point, to stick there for a while
  function shoot(td, to, dur, hold, o = {}) { td.on = true; td.st = 'reach'; td.t = 0; td.to.copy(to); td.dur = dur; td.hold = hold; td.walk = !!o.walk; td.grab = null; td.wrap = 0; td.curlK = 0;
    const dx = to.x - G.c.x, dz = to.z - G.c.z, d = hypot(dx, dz) || 1; td.ball = frontBall(dx / d, dz / d); td.tip.copy(to); rootOf(td, td.root); td.tip.copy(td.root); td.c1.copy(td.root); td.c2.copy(td.root); td.p2.copy(td.root);
    td.len = max(0.3, td.root.distanceTo(to)); td.arcH = o.arc ?? 0.22 * td.len; td.r0 = (0.03 + 0.085 * G.R) * (o.fat ?? td.fat) * TUNE.thick; td.wig = 0.03; td.arch = o.low ? 0.1 : 0.3; return td; }
  function tendrils(dt) { const R = G.R, st = G.stage, t = G.t, moving = !!G.move && !G.pounce && !G.zip;
    // legs: while it moves they reach ahead and stick, one after another; while it rests they feel about
    let reaching = 0; for (let i = 0; i < 6; i++) if (T[i].on && T[i].st === 'reach') reaching++;
    if (moving && reaching < (R > 2 ? 2 : 1)) { for (let k = 0; k < LEGS[st]; k++) { const td = T[(G.legI + k) % LEGS[st]]; if (td.on || td.next > t) continue; G.legI = (td.i + 1) % LEGS[st];
        const a = atan2(G.move.y, G.move.x) + td.side * rnd(0.1, 0.85), d = legReach() * rnd(0.8, 1.08) + G.v.length() * 0.1; tA.set(G.c.x + cos(a) * d, 0.03, G.c.z + sin(a) * d);
        const w = world.wall(G.c.x, G.c.z, tA.x, tA.z, R); if (w) tA.set(w.x, min(w.h * 0.8, 0.7 * R + 0.5) * rnd(0.35, 1), w.z); shoot(td, tA, 0.09 + d * 0.016, 1.5, { walk: true }); on('reach', { big: R }); break; } }
    else if (!moving && !G.pounce && (G.probeT -= dt) < 0) { G.probeT = rnd(0.45, 1.7) / (1 + G.agit); const td = T[(Math.random() * LEGS[st]) | 0]; if (!td.on) { let a = rnd(0, TAU), d = legReach() * rnd(0.55, 1.05); if (G.prey && Math.random() < 0.6) a = atan2(G.prey.z - G.c.z, G.prey.x - G.c.x) + rnd(-0.5, 0.5);
        tA.set(G.c.x + cos(a) * d, 0.03, G.c.z + sin(a) * d); const w = world.wall(G.c.x, G.c.z, tA.x, tA.z, R); if (w) tA.set(w.x, min(w.h * 0.8, 0.7 * R + 0.5) * rnd(0.3, 1), w.z); shoot(td, tA, rnd(0.2, 0.34), rnd(0.8, 2.8)); } }
    for (const td of T) { if (!td.on) continue; td.t += dt;
      if (td.kind === 'feel' || td.st === 'coil') continue;
      if (td.st === 'reach') { const k = min(1, td.t / td.dur), e = 1 - (1 - k) * (1 - k); td.tip.lerpVectors(td.root, td.to, e); td.tip.y += 4 * td.arcH * k * (1 - k);
        if (td.kind === 'grab' && k > 0.25 && k < 1 && td.tip.y < 1.2 + 0.4 * R) { const g = world.pick(td.tip.x, td.tip.z, 0.2 + 0.1 * R, R); if (g) { caught(td, g); continue; } }
        if (k >= 1) { td.t = 0; if (td.kind === 'grab') { const g = world.pick(td.to.x, td.to.z, 0.32 + 0.15 * R, R, true); if (g) { caught(td, g); continue; } td.st = 'zip'; G.zip = td; td.d0 = hypot(td.to.x - G.c.x, td.to.z - G.c.z); } else td.st = 'stuck';
          if (td.to.y < 0.3) splat(td.to.x, td.to.z, R * rnd(0.3, 0.5) + 0.1, 0.8, 6); if (td.walk) G.surge = 1; on('land', { big: R, soft: td.kind !== 'grab' }); } }
      else if (td.st === 'stuck' || td.st === 'zip') { td.tip.copy(td.to); const dx = td.to.x - G.c.x, dz = td.to.z - G.c.z, d = hypot(dx, dz); let rel = td.t > td.hold || d < 0.34 * R;
        if (td.st === 'zip') rel = d < 0.45 * R + 0.1 || td.t > 0.9 || G.pounce != null;
        else if (td.walk && G.move && dx * G.move.x + dz * G.move.y < -0.1 * R) rel = true;
        if (d > td.len * 1.6 + 0.9 * R + 0.4) { drop(td.to, V3(0, 1.5, 0), td.r0 * 1.3 + 0.02); td.on = false; td.st = 'idle'; td.next = t + 0.1; on('snap', { big: R }); }
        else if (rel) { if (G.zip === td) G.zip = null; td.st = 'release'; td.t = 0; if (Math.random() < 0.5) addStrand(frontBall(dx / (d || 1), dz / (d || 1)).p, td.to, 0.012 + 0.02 * R, d + 0.5 * R + 0.3, 2.5, { fixed: true, drop: true }); } }
      else if (td.st === 'wrap') { td.wrap = min(1, td.t / 0.14); td.tip.copy(td.grab.o.position); td.tip.y = 0.1; if (td.wrap >= 1) { /* it hoists them up and whirls them round overhead before it reels them in, so you can see it has someone */ const car = td.grab.kind === 'car', fx0 = td.tip.x - td.root.x, fz0 = td.tip.z - td.root.z, fd = hypot(fx0, fz0) || 1;
          td.st = 'fling'; td.t = 0; td.fd = car ? 0.75 : 0.62; td.loops = car ? 0.55 : 1.3; td.fdir = V3(fx0 / fd, 0, fz0 / fd); td.piv = V3(td.root.x + fx0 * 0.35, td.root.y + 0.8 * R + 0.7, td.root.z + fz0 * 0.35); td.f0 = td.tip.clone(); td.frr = (car ? 0.45 : 0.6) * R + 0.45;
          const q = td.f0.clone().sub(td.piv); td.fa0 = atan2(q.y, q.x * td.fdir.x + q.z * td.fdir.z); td.fr0 = q.length(); on('fling', { kind: td.grab.kind, big: R }); } }
      else if (td.st === 'fling') { const k = min(1, td.t / td.fd), e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k), a = td.fa0 + e * TAU * td.loops, rr = td.fr0 + (td.frr - td.fr0) * min(1, k / 0.3), g = td.grab;
        td.tip.set(td.piv.x + td.fdir.x * cos(a) * rr, max(0.15, td.piv.y + sin(a) * rr), td.piv.z + td.fdir.z * cos(a) * rr);
        if (g.o) { g.o.position.set(td.tip.x, max(0, td.tip.y - 0.15), td.tip.z); if (g.kind !== 'car') { g.o.rotation.x += dt * 16; g.o.rotation.z += dt * 9; } else g.o.rotation.z = sin(a) * 0.6; }
        if (k >= 1) { td.st = 'reel'; td.t = 0; td.rf = td.tip.clone(); td.rdur = (g.kind === 'car' ? 0.35 : 0.16) + td.root.distanceTo(td.tip) * 0.03; } }
      else if (td.st === 'reel') { const k = min(1, td.t / td.rdur), e = k * k, g = td.grab; td.tip.lerpVectors(td.rf, td.root, e); td.tip.y = max(0.13, td.tip.y);
        if (g.o) { g.o.position.set(td.tip.x + (g.kind === 'car' ? rnd(-0.03, 0.03) : 0), max(0, td.tip.y - 0.1) + (g.kind === 'car' ? 0 : sin(k * PI) * 0.25 * R), td.tip.z); if (g.kind === 'car' && Math.random() < 0.4) on('drag', { x: td.tip.x, z: td.tip.z }); }
        if (k >= 1) { td.st = 'release'; td.t = 0; td.to.copy(td.tip); if (td.coil) { td.coil.on = false; td.coil.st = 'idle'; td.coil = null; } td.grab = null; td.wrap = 0; world.eaten(g); swallow(g.o, g.kind, g.mass); } }
      else if (td.st === 'release') { const k = min(1, td.t / 0.14); td.tip.lerpVectors(td.to, td.root, k * k); if (k >= 1) { td.on = false; td.st = 'idle'; td.next = t + rnd(0.02, 0.14); } } }
    // feelers: always out, each on its own time. An arch plants its tip on the street (or a wall) and steps to a new spot
    // now and then; a crawler feels along the ground; a curler rises and rolls its tip up; the nearest stretch toward food
    const nF = clamp(Math.round(FEEL[st] * TUNE.tendrils), 1, 9);
    for (let i = 0; i < 9; i++) { const td = T[6 + i]; if (i >= nF) { td.on = false; td.init = false; continue; }
      if (!td.init) { td.init = td.on = true; td.st = 'feel'; td.a = i / nF * TAU + rnd(-0.4, 0.4); td.fl = rnd(0.6, 1.3); td.fr = rnd(0.55, 1.5); td.hook = rnd(0.15, 0.6); td.tip.set(G.c.x, 0.3 * R, G.c.z); td.root.copy(td.tip); td.c1.copy(td.tip); td.c2.copy(td.tip); td.p2.copy(td.tip); td.tv.set(0, 0, 0); td.pickT = 0; td.plT = 0; td.wig = rnd(0.05, 0.13); }
      const role = td.role; td.len = ((1.1 + 0.1 * st) * R * td.fl + 0.35) * FLK[st] * TUNE.length * (role === 1 ? 1.15 : 1); td.r0 = ((0.03 + 0.07 * R) * FTK[st] * td.fr * (role === 1 ? 0.75 : 1) + 0.01) * TUNE.thick;
      const a = td.a + 0.7 * sin(t * 0.4 * td.f + td.ph) + 0.25 * sin(t * 1.3 * td.f + td.ph * 2), el = role === 2 ? 0.4 + 0.3 * sin(t * 0.55 * td.f + td.ph * 2.3) : 0, Lr = td.len * (0.6 + 0.4 * sin(t * 0.8 * td.f + td.ph * 3)) * (1 - 0.75 * G.cower) * (G.pounce ? 0.5 : 1), ce = cos(el), far = 0.45 * R + Lr;
      tA.set(G.c.x + cos(a) * ce * far, role === 2 ? G.y + G.air + 0.18 * R + sin(el) * Lr : 0.05 + 0.02 * R + G.air, G.c.z + sin(a) * ce * far); let hunting = false;
      if (G.prey && i < 2 + (st >> 1) && !G.cower) { const dx = G.prey.x - G.c.x, dz = G.prey.z - G.c.z, d = hypot(dx, dz) || 1, far2 = min(d - 0.15, 0.45 * R + td.len * 1.5); tA.set(G.c.x + dx / d * far2 + rnd(-0.04, 0.04), 0.12 + 0.1 * R + 0.05 * sin(t * 9 + td.ph), G.c.z + dz / d * far2 + rnd(-0.04, 0.04)); hunting = true; }
      else if (role === 0 && !G.pounce && !G.cower) { td.plT -= dt * (moving ? 2.6 : 1); const pdx = td.pl.x - td.root.x, pdz = td.pl.z - td.root.z;
        if (td.plT < 0 || hypot(pdx, pdz) > 1.5 * td.len + 0.3 * R || (moving && pdx * G.move.x + pdz * G.move.y < -0.2 * R)) { let a2 = td.a + rnd(-0.5, 0.5); if (moving) a2 = atan2(G.move.y, G.move.x) + td.side * rnd(0.2, 1.3); const d2 = 0.5 * R + td.len * rnd(0.7, 1);
          td.pl.set(G.c.x + cos(a2) * d2 + (moving ? G.v.x * 0.25 : 0), 0.03, G.c.z + sin(a2) * d2 + (moving ? G.v.z * 0.25 : 0)); const wl = world.wall(G.c.x, G.c.z, td.pl.x, td.pl.z, R); if (wl) td.pl.set(wl.x, min(wl.h * 0.8, 0.5 * R + 0.4) * rnd(0.4, 1), wl.z);
          td.plT = rnd(1.6, 3.8); td.tv.y += 2.5 + 1.5 * R; td.a = atan2(td.pl.z - G.c.z, td.pl.x - G.c.x); td.landed = false; }
        tA.copy(td.pl); if (!td.landed && td.tip.distanceTo(td.pl) < 0.12 * R + 0.05) { td.landed = true; if (td.pl.y < 0.2) splat(td.pl.x, td.pl.z, R * rnd(0.25, 0.4) + 0.08, 0.75, 6); on('land', { big: R, soft: true }); } }
      td.tv.x += ((tA.x - td.tip.x) * 34 - td.tv.x * 5.5) * dt; td.tv.y += ((tA.y - td.tip.y) * 34 - td.tv.y * 5.5) * dt; td.tv.z += ((tA.z - td.tip.z) * 34 - td.tv.z * 5.5) * dt; td.tip.addScaledVector(td.tv, dt); if (td.tip.y < 0.13) { td.tip.y = 0.13; td.tv.y = abs(td.tv.y) * 0.3; }
      td.arch = hunting ? 0.2 : role === 0 ? 0.42 : role === 1 ? 0.05 : 0.1 + 0.25 * max(0, sin(el)); const ck = role === 2 && !hunting ? 3.2 + 1.3 * sin(t * 0.6 * td.f + td.ph) : 0; td.curlK += (ck - td.curlK) * min(1, dt * 3);
      if ((td.pickT -= dt) < 0 || !td.ball) { td.pickT = rnd(0.6, 1.2); td.ball = frontBall(cos(td.a), sin(td.a)); } }
    // every tendril: its root rides the mass, and the two bends of its curve trail a little behind, so it swings and whips
    for (const td of T) { if (!td.on || td.st === 'coil') continue; rootOf(td, tA); td.root.lerp(tA, min(1, dt * 16)); const r = td.root, tip = td.tip, L = r.distanceTo(tip), slack = clamp(1 - L / max(0.01, td.len), 0, 1), up = (td.arch + 0.5 * slack) * max(L, 0.3 * td.len);
      if (td.kind !== 'feel') { tB.lerpVectors(r, tip, 0.33); tB.y += up; tC.lerpVectors(r, tip, 0.7); tC.y += up * 0.75; }
      else if (td.role === 0) { tB.lerpVectors(r, tip, 0.25); tB.y += up * 1.9 + 0.2 * L; tC.lerpVectors(r, tip, 0.92); tC.y += up * 1.5 + 0.25 * L; }
      else if (td.role === 1) { tB.lerpVectors(r, tip, 0.3); tB.y += up * 0.6; tC.lerpVectors(r, tip, 0.7); tC.y = max(0.12, tC.y - 0.1 * L); const sx = -(tip.z - r.z), sz = tip.x - r.x, sw = 0.22 * sin(G.t * 0.7 * td.f + td.ph); tB.x += sx * sw; tB.z += sz * sw; tC.x -= sx * sw; tC.z -= sz * sw; }
      else { tB.lerpVectors(r, tip, 0.15); tB.y += up * 1.6 + 0.2 * L; tC.copy(tip); tC.x += (tip.x - r.x) * td.hook; tC.z += (tip.z - r.z) * td.hook; tC.y += up * 1.2 + td.hook * L * 0.6; }
      const fast = td.st === 'reach' || td.st === 'release' || td.st === 'reel'; td.c1.lerp(tB, min(1, dt * (fast ? 40 : 15))); td.c2.lerp(tC, min(1, dt * (fast ? 30 : 9))); } }
  // its tip splits into threads round the catch: the coil, and two thin strands from further back along the tendril
  function caught(td, g) { td.st = 'wrap'; td.t = 0; td.grab = g; td.wrap = 0; td.to.copy(td.tip); const c = freeTemp(); if (c) { c.on = true; c.st = 'coil'; c.owner = td; td.coil = c; }
    if (g.o) for (let i = 0; i < 2; i++) addStrand(td.pts[1 + i], g.o.position, 0.012 + 0.012 * G.R, 3 * G.R + 3, 1.2, { ok: () => td.grab === g, sag: rnd(0.05, 0.2) }); on('grab', { kind: g.kind }); }
  // tap: a tendril strikes at that spot. It coils round whoever is there and reels them in; if nobody is, it sticks and hauls the body over
  function strike(x, z) { if (G.pounce) return null; const td = T[15].on ? (T[16].on ? null : T[16]) : T[15]; if (!td) return null; const dx = x - G.c.x, dz = z - G.c.z, d0 = hypot(dx, dz) || 1, d = min(d0, reach());
    tA.set(G.c.x + dx / d0 * d, 0.13, G.c.z + dz / d0 * d); const w = world.wall(G.c.x, G.c.z, tA.x, tA.z, G.R); if (w) tA.set(w.x, min(w.h * 0.8, 0.6 * G.R + 0.4), w.z);
    shoot(td, tA, clamp(0.09 + d * 0.022, 0.1, 0.28), 1, { fat: 1.25 }); G.face.set(dx / d0, 0, dz / d0); on('strike', { big: G.R }); jiggle(0.1); return td; }
  // flick: it coils, springs, stretches through the air and comes down with a splash
  function pounce(dx, dz, dist) { const d = hypot(dx, dz); if (!d || G.pounce) return; if (G.zip) G.zip = null; G.pounce = { st: 'coil', t: 0, dir: V3(dx / d, 0, dz / d), dist: dist || 2.4 * G.R + 2.6 }; G.face.copy(G.pounce.dir); on('coil', { big: G.R }); }
  function land() { const R = G.R; G.pounce = null; G.air = 0; G.splatT = 0.55; G.slam = 0.25; G.v.multiplyScalar(0.25); world.push(G.c, R, false, 0);
    for (const b of body) { const dx = b.p.x - G.c.x, dz = b.p.z - G.c.z, d = hypot(dx, dz) || 1, k = rnd(3, 7) * R; b.v.x += dx / d * k; b.v.z += dz / d * k; b.v.y -= rnd(2, 4) * R; }
    for (const c of CL) { const dx = c.p.x - G.c.x, dz = c.p.z - G.c.z, d = hypot(dx, dz) || 1, k = rnd(2, 4) * R; c.v.x += dx / d * k; c.v.z += dz / d * k; }
    const n = 5 + G.stage * 2; for (let i = 0; i < n; i++) { const td = freeTemp(); if (!td) break; const a = i / n * TAU + rnd(-0.3, 0.3), d = rnd(1.1, 2) * R + 0.5; shoot(td, tA.set(G.c.x + cos(a) * d, 0.03, G.c.z + sin(a) * d), rnd(0.07, 0.13), rnd(0.12, 0.55), { arc: 0.08, fat: rnd(0.6, 1.3), low: true }); }
    for (let i = 0; i < 6 + G.stage * 2; i++) { const a = rnd(0, TAU), s = rnd(3, 7); drop(tA.set(G.c.x, 0.4 * R, G.c.z), V3(cos(a) * s, rnd(3, 7), sin(a) * s), rnd(0.05, 0.1) * R + 0.02); }
    splat(G.c.x, G.c.z, R * 2.8, 0.85, 11); put(veins, G.c.x, G.c.z, R * 4.2, 0.22, 8); for (let i = 0; i < 6; i++) { const a = rnd(0, TAU); splat(G.c.x + cos(a) * R * 1.1, G.c.z + sin(a) * R * 1.1, R * rnd(0.5, 0.9), 0.8); } on('splat', { big: R }); }

  // ---------- feeding, being hurt ----------
  const anyRope = () => { for (let i = 0; i < 6; i++) { const rp = RP[(Math.random() * (NR - 3)) | 0]; if (rp.on && rp.drawn) return rp; } return null; };
  // swallow: o is a real thing from the town. It is dragged under the surface and is gone; the body swells and shudders,
  // and sticky threads hold on to it as it goes
  function swallow(o, kind, mass, o2 = {}) { const wp = o.getWorldPosition(V3()); holder.attach(o); const bld = kind === 'building';
    const it = { o, kind, s0: o.scale.clone(), from: bld && o2.off ? wp.clone().add(o2.off) : wp.clone(), y0: wp.y, h: o2.h || 2, off: o2.off || null, age: 0, dur: kind === 'person' ? 0.45 : kind === 'car' ? 0.8 : 1.7, spin: V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(bld ? 0.1 : 3), ph: rnd(0, TAU) }; items.push(it);
    if (!bld) for (let i = 0; i < 2; i++) { const rp = anyRope(); if (rp) addStrand(rp.pts[1], o.position, 0.012 + 0.014 * G.R, 3 * G.R + 3, it.dur, { ok: () => items.includes(it), sag: rnd(0.05, 0.25) }); }
    if (!o2.noMaw && G.stage >= 1 && (kind !== 'person' || Math.random() < 0.35)) maw(wp.x, wp.z, { fast: true, mode: 'snap', hold: 0.15, y: 0.2 });
    G.m += mass; G.hp = min(100, G.hp + mass * 1.5); G.gulp = 1; G.agit = min(1, G.agit + 0.15); jiggle(0.2 + min(1, mass * 0.03)); on('gulp', { kind, mass }); }
  function engulf(x, z, w, h) { G.eng.push({ x, z, w, h, t: 0, a: rnd(0, TAU) }); jiggle(0.6); for (let i = 0; i < 4; i++) { const td = freeTemp(); if (!td) break; const a = i * PI / 2 + rnd(0, 0.6); shoot(td, tA.set(x + cos(a) * w * 0.4, h * rnd(0.6, 1), z + sin(a) * w * 0.4), rnd(0.1, 0.2), rnd(0.9, 1.5), { fat: 1.2 }); } }
  // hurt: a blast or a burn. The masses are knocked apart, bits are thrown clear on stretching strands, and they crawl
  // back with most of what was lost
  function hurt(amount, x, z) { const R = G.R, lost = min(G.m - 2, G.m * 0.012 * amount), n = clamp(4 + (amount >> 1), 5, 14); G.hp = max(0, G.hp - amount); G.m -= lost; G.agit = 1; G.cower = 1; G.shudder = 0.5;
    let dx = G.c.x - x, dz = G.c.z - z; const d = hypot(dx, dz) || 1; dx /= d; dz /= d;
    for (const b of body) { const k = rnd(5, 11) * (0.5 + 0.5 * R); b.v.x += (dx + rnd(-0.7, 0.7)) * k; b.v.z += (dz + rnd(-0.7, 0.7)) * k; b.v.y += rnd(1, 5) * R; }
    for (const c of CL) { const k = rnd(3, 6) * (0.5 + 0.5 * R); c.v.x += (dx + rnd(-0.8, 0.8)) * k; c.v.z += (dz + rnd(-0.8, 0.8)) * k; }
    for (let i = 0; i < n; i++) { const a = atan2(dz, dx) + rnd(-1.5, 1.5), s = rnd(3, 7.5), b = body[(Math.random() * body.length) | 0], dr = drop(tA.set(b.p.x, max(0.1, b.p.y + 0.1), b.p.z), V3(cos(a) * s, rnd(2.5, 6), sin(a) * s), rnd(0.07, 0.13) * R + 0.03, lost * 0.75 / n); if (i % 2 === 0) addStrand(b.cl.p, dr.p, 0.014 + 0.03 * R, rnd(1.4, 2.6) * R + 0.8, 1.2); }
    for (const td of T) if (td.kind === 'leg' && td.on && td.st !== 'release') { td.st = 'release'; td.t = 0; td.to.copy(td.tip); } on('hurt', { big: R, amount }); }

  // ---------- the web: thin sticky threads strung between whatever parts of it are near each other, and down to the street ----------
  const onT = [], onR = [], pick3 = (o) => o.pts[(Math.random() * 3) | 0], any = (L) => L[(Math.random() * L.length) | 0];
  function web(R, moving) { const k = Math.random(), thin = (0.014 + 0.02 * R) * rnd(0.7, 1.6);
    if (k < 0.34 && onT.length > 1) { const a = any(onT), pa = pick3(a); for (let i = 0; i < 4; i++) { const b = any(onT); if (b === a) continue; const pb = pick3(b), d = pa.distanceTo(pb); if (d < 0.9 * R + 0.5 && d > 0.05 * R) { addStrand(pa, pb, thin, d * 1.8 + 0.3 * R + 0.2, rnd(1.5, 5), { ok: () => a.on && b.on, sag: rnd(0.1, 0.45) }); return; } } }
    else if (k < 0.6 && onT.length) { const a = any(onT), pa = pick3(a); if (pa.y > 0.1 * R + 0.06) addStrand(pa, tA.set(pa.x + rnd(-0.2, 0.2) * R, 0.03, pa.z + rnd(-0.2, 0.2) * R), thin, pa.y * 2.4 + 0.3 * R, rnd(1.5, 4), { fixed: true, drop: Math.random() < 0.4, ok: () => a.on, sag: 0.03 }); }
    else if (k < 0.7 && onT.length && onR.length) { const a = any(onT), b = any(onR), pa = a.pts[0], pb = pick3(b), d = pa.distanceTo(pb); if (d < 0.7 * R + 0.2 && d > 0.05 * R) addStrand(pa, pb, thin * 1.2, d * 1.8 + 0.3 * R, rnd(2, 6), { ok: () => a.on && b.on, sag: rnd(0.05, 0.3) }); }
    else if (k < 0.82 && onR.length > 1 ) { const a = any(onR), pa = pick3(a); for (let i = 0; i < 4; i++) { const b = any(onR); if (b === a) continue; const pb = pick3(b), d = pa.distanceTo(pb); if (d < 0.5 * R + 0.2 && d > 0.08 * R) { addStrand(pa, pb, thin, d * 1.9 + 0.25 * R, rnd(2, 7), { ok: () => a.on && b.on, sag: rnd(0.08, 0.4) }); return; } } }
    else if (onR.length) { const a = any(onR), pa = pick3(a), c = a.cl, dx = pa.x - c.p.x, dz = pa.z - c.p.z, d = hypot(dx, dz) || 1, o = rnd(0.12, 0.45) * R; if (pa.y > 0.07 * R + 0.05) addStrand(pa, tA.set(pa.x + dx / d * o + rnd(-0.1, 0.1) * R, 0.03, pa.z + dz / d * o + rnd(-0.1, 0.1) * R), thin, hypot(pa.y, o) * (moving ? 3.5 : 2.2) + 0.25 * R, rnd(1.5, 5), { fixed: true, drop: Math.random() < 0.3, ok: () => a.on, sag: rnd(0, 0.15) }); } }

  // ---------- mouths: a head pushes up out of one of the heaps on a neck of the same stuff, opens with threads strung
  // between its jaws, lunges, bites and melts back into the heap. mode 'bite' takes what is there, 'snap' is the bite on
  // something it is already swallowing, 'look' only rises, hisses at its prey and sinks again ----------
  const MW = [0, 1, 2].map((i) => ({ i, head: null, st: 0, t: 0, cl: null, base: V3(), pos: V3(), to: V3(), size: 1, open: 0, em: 0, ext: 0, o6: 0, e6: 0, mode: 'bite', hold: 0.25, fast: false, rim: Array.from({ length: 8 }, () => V3()), rope: RP[NR - 3 + i] }));
  const mM = new THREE.Matrix4(), mZ = V3(), mX = V3(), mY = V3(), mP = V3(), RIMK = [0.25, 0.42, 0.58, 0.75];
  function maw(x, z, o = {}) { const m = MW.find((q) => !q.st); if (!m || G.pounce) return null; if (!m.head) { m.head = createHead(scene, { skin: tubeMat, seed: 11 + m.i * 7 }); m.head.setSkin(G.S); }
    const R = G.R, dx = x - G.c.x, dz = z - G.c.z, d = hypot(dx, dz) || 1; let best = CL[0], bd = -1e9; for (const c of CL) { if (MW.some((q) => q.st && q.cl === c)) continue; const sc2 = ((c.p.x - G.c.x) * dx + (c.p.z - G.c.z) * dz) / d + c.s * R; if (sc2 > bd) { bd = sc2; best = c; } }
    m.cl = best; m.st = 1; m.t = 0; m.mode = o.mode || 'bite'; m.hold = o.hold ?? 0.25; m.fast = !!o.fast; m.to.set(x, o.y ?? 0.25 * R, z); m.size = (o.size ?? 0.62) * R * (0.75 + 0.3 * best.s); m.open = 0; m.em = 0; m.ext = 0;
    if (m.mode !== 'snap') G.face.set(dx / d, 0, dz / d); G.agit = min(1, G.agit + 0.3); on('maw', { big: R }); return m; }
  function maws(dt) { const R = G.R, t = G.t, fs = 2 / max(0.3, R);
    for (const m of MW) { if (!m.st) continue; m.t += dt; const c = m.cl, rp = m.rope, T1 = m.fast ? 0.08 : 0.26, T2 = m.fast ? 0.14 : 0.3;
      if (m.st === 1) { m.em = 0.4 * min(1, m.t / T1); if (m.t >= T1) { m.st = 2; m.t = 0; for (let j = 0; j < 4; j++) addStrand(m.rim[j], m.rim[4 + j], 0.01 + 0.03 * m.size, m.size * rnd(0.3, 0.75), 2, { ok: () => m.st > 0 && m.st < 6, sag: 0.02 }); } }
      else if (m.st === 2) { const k = min(1, m.t / T2); m.em = 0.4 + 0.6 * k; m.open = ease(k); m.ext = 0.3 * k; if (k >= 1) { m.t = 0; m.st = m.mode === 'look' ? 5 : 3; } }
      else if (m.st === 3) { const k = min(1, m.t / 0.13); m.ext = 0.3 + 0.7 * k * k; if (k >= 1) { m.st = 4; m.t = 0; } }
      else if (m.st === 4) { const k = min(1, m.t / 0.08); m.open = 1 - k; if (k >= 1) { m.st = 5; m.t = 0; on('bite', { big: R, x: m.to.x, z: m.to.z }); jiggle(0.15);
          if (m.mode === 'bite') { const g = world.pick(m.to.x, m.to.z, 0.5 * m.size + 0.3, R, true); if (g) { world.eaten(g); swallow(g.o, g.kind, g.mass, { noMaw: true }); } } } }
      else if (m.st === 5) { if (m.mode === 'look') { m.open = 0.5 + 0.35 * sin(m.t * 5); if (G.prey) { m.to.x += (G.prey.x - m.to.x) * min(1, dt * 4); m.to.z += (G.prey.z - m.to.z) * min(1, dt * 4); } } else m.open = 0.12 * abs(sin(m.t * 22)); if (m.t >= m.hold) { m.st = 6; m.t = 0; m.o6 = m.open; m.e6 = m.ext; } }
      else { const k = min(1, m.t / 0.4); m.open = m.o6 * (1 - k); m.ext = m.e6 * (1 - k); m.em = 1 - k; if (k >= 1) { m.st = 0; m.head.group.visible = false; rp.on = false; continue; } }
      let dx = m.to.x - c.p.x, dz = m.to.z - c.p.z; const d = hypot(dx, dz) || 1; dx /= d; dz /= d; const q = c.s * R, sz = m.size * (0.5 + 0.5 * ease(m.em)), e = m.ext, a0 = 0.3 * q, a = a0 + (max(a0, min(d - 0.6 * m.size, 1.5 * R + 0.8)) - a0) * e;
      m.base.set(c.p.x + dx * 0.2 * q, 0.13, c.p.z + dz * 0.2 * q); const top = envY(m.base.x, m.base.z), y0 = top + 0.35 * m.size * m.em;
      m.pos.set(c.p.x + dx * a, G.air + y0 + (m.to.y + 0.3 * m.size - y0) * e, c.p.z + dz * a);
      mZ.set(m.to.x - m.pos.x, (m.to.y - m.pos.y) * (0.3 + 0.7 * e), m.to.z - m.pos.z).normalize(); mX.set(mZ.z, 0, -mZ.x); if (mX.lengthSq() < 1e-6) mX.set(1, 0, 0); mX.normalize(); mY.crossVectors(mZ, mX); mM.makeBasis(mX, mY, mZ);
      const hg = m.head.group; hg.visible = true; hg.position.copy(m.pos); hg.quaternion.setFromRotationMatrix(mM); hg.scale.setScalar(sz); m.head.update(dt, t, { open: m.open, emerge: m.em, agit: max(G.agit, 0.4) });
      for (let j = 0; j < 4; j++) { m.head.rim(1, RIMK[j], m.rim[j]); m.head.rim(-1, RIMK[j], m.rim[4 + j]); }
      /* the neck: thick where it leaves the heap, into the back of the skull */
      m.head.neck(mP); const L = m.base.distanceTo(mP), nr = m.head.neckR * sz, c1x = m.base.x, c1y = m.base.y + 0.6 * L, c1z = m.base.z, c2x = mP.x - mZ.x * 0.45 * sz, c2y = mP.y - mZ.y * 0.45 * sz, c2z = mP.z - mZ.z * 0.45 * sz;
      for (let i = 0; i <= RS; i++) { const u = i / RS, v = 1 - u, b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u, o = i * 3; PT[o] = b0 * m.base.x + b1 * c1x + b2 * c2x + b3 * mP.x; PT[o + 1] = b0 * m.base.y + b1 * c1y + b2 * c2y + b3 * mP.y; PT[o + 2] = b0 * m.base.z + b1 * c1z + b2 * c2z + b3 * mP.z; RD[i] = nr * (1 + 0.8 * v * v) * (1 + 0.06 * sin(u * 8 - t * 6)); }
      fb(m.base.x, top * 0.5, m.base.z, nr * 1.7 * min(1, m.em * 2)); fb(PT[12], PT[13], PT[14], nr * 1.25 * min(1, m.em * 2));
      rp.on = true; rp.type = 4; rp.cl = c; for (let j = 0; j < 3; j++) { const o = (4 + j * 4) * 3; rp.pts[j].set(PT[o], PT[o + 1], PT[o + 2]); } tube(RB + rp.i * RV, RS, RR, fs, false); rp.drawn = true; } }

  // ---------- eyes: small pale slits that open on top of its cords, turn to its prey, blink, close and open somewhere else ----------
  const NE = 8, EYEN = [2, 4, 6, 8, 8], eyeMat = new THREE.MeshBasicMaterial({ color: 0xdcd6ff, toneMapped: false }), pupMat = new THREE.MeshBasicMaterial({ color: 0x050308 }), eyesM = new THREE.InstancedMesh(sphG, eyeMat, NE), pupM = new THREE.InstancedMesh(sphG, pupMat, NE);
  for (const m of [eyesM, pupM]) { m.frustumCulled = false; scene.add(m); }
  const EY = Array.from({ length: NE }, (_, i) => ({ i, rp: null, j: 1, k: 0, st: 0, t: rnd(0.3, 3), life: 0, bl: -1, nb: rnd(1, 4), sz: 1, lx: 0, ly: 0 }));
  const eN = V3(), eX = V3(), eY = V3(), eP = V3(), eM = new THREE.Matrix4();
  function eyesUp(dt, air) { const R = G.R, want = min(NE, EYEN[G.stage] + (G.prey ? 0 : -1));
    for (const e of EY) { e.t -= dt;
      if (e.st === 0) { if (e.t < 0 && e.i < want && !air && onR.length) { const rp = any(onR); if (rp.type === 3 || EY.some((q) => q.st && q.rp === rp)) { e.t = 0.2; } else { e.rp = rp; e.j = rp.type === 1 ? 1 : 0; e.st = 1; e.k = 0; e.life = rnd(3, 9); e.sz = (0.125 * R + 0.04) * rnd(0.7, 1.25) * (rp.type === 1 ? 1 : 0.75); e.bl = -1; e.nb = rnd(1, 4); } } }
      else if (e.st === 1) { e.k = min(1, e.k + dt / 0.3); if (e.k >= 1) e.st = 2; }
      else if (e.st === 2) { e.life -= dt; if (e.life < 0 || !e.rp.on || air || e.i >= want + 1) e.st = 3; if (e.bl < 0) { if ((e.nb -= dt) < 0) { e.bl = 0; e.nb = rnd(1.5, 5); } } else if ((e.bl += dt / 0.16) >= 1) e.bl = -1; }
      else { e.k -= dt / 0.2; if (e.k <= 0) { e.k = 0; e.st = 0; e.t = rnd(0.4, 2.5); e.rp = null; } }
      if (!e.st || !e.rp.drawn) { eyesM.setMatrixAt(e.i, ZERO); pupM.setMatrixAt(e.i, ZERO); continue; }
      const rp = e.rp, c = rp.pts[e.j], lid = ease(e.k) * (e.bl < 0 ? 1 : 1 - sin(PI * e.bl)) * (1 + 0.25 * G.agit), sx = e.sz, sy = e.sz * 0.42 * max(0.04, lid), sd = e.sz * 0.22;
      eN.set(camV.x * 0.5, camV.y * 0.5 + 0.75, camV.z * 0.5).normalize(); eX.subVectors(rp.pts[2], rp.pts[0]); eX.addScaledVector(eN, -eX.dot(eN)); if (eX.lengthSq() < 1e-8) eX.set(1, 0, 0); eX.normalize(); eY.crossVectors(eN, eX);
      eP.copy(c).addScaledVector(eN, 0.3 * (rp.rt ? rp.rt[e.j] : 0) + sd * 0.45); eM.set(eX.x * sx, eY.x * sy, eN.x * sd, eP.x, eX.y * sx, eY.y * sy, eN.y * sd, eP.y, eX.z * sx, eY.z * sy, eN.z * sd, eP.z, 0, 0, 0, 1); eyesM.setMatrixAt(e.i, eM);
      /* the slit in it turns to whatever it is hunting */
      let tx = 0, ty = 0; if (G.prey) { const dx = G.prey.x - c.x, dz = G.prey.z - c.z, d = hypot(dx, dz) || 1; tx = (dx * eX.x + dz * eX.z) / d; ty = (dx * eY.x + dz * eY.z) / d; } else { tx = 0.6 * sin(G.t * 0.7 + e.i * 2.1); ty = 0.3 * sin(G.t * 0.5 + e.i); }
      e.lx += (tx - e.lx) * min(1, dt * 7); e.ly += (ty - e.ly) * min(1, dt * 7); const px = sx * 0.24, py = sy * 0.96, pd = sd * 1.5;
      eP.addScaledVector(eX, e.lx * sx * 0.42).addScaledVector(eY, e.ly * sy * 0.08); eM.set(eX.x * px, eY.x * py, eN.x * pd, eP.x, eX.y * px, eY.y * py, eN.y * pd, eP.y, eX.z * px, eY.z * py, eN.z * pd, eP.z, 0, 0, 0, 1); pupM.setMatrixAt(e.i, eM); }
    eyesM.instanceMatrix.needsUpdate = pupM.instanceMatrix.needsUpdate = true; }

  // ---------- each frame ----------
  const q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), sc = V3(), upV = V3(0, 1, 0), lastT = V3(1e9, 0, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const FB = []; let fN = 0; const fb = (x, y, z, r) => { let f = FB[fN]; if (!f) FB[fN] = f = [0, 0, 0, 0]; f[0] = x; f[1] = y; f[2] = z; f[3] = r; fN++; };
  function update(dt, cam) { dt = min(dt, 0.05); G.t += dt; const t = G.t; if (cam) cam.getWorldDirection(camV).negate();
    const Rw = massToR(G.m); G.R += (Rw - G.R) * min(1, dt * 2.5); const R = G.R, st = stageOf(R);
    if (st !== G.stage) { const up = st > G.stage; G.stage = st; relayout(); if (up) { jiggle(1.3); G.agit = 1; on('stage', { name: STAGES[st][1], i: st }); maw(G.c.x + G.face.x * 3 * R, G.c.z + G.face.z * 3 * R, { mode: 'look', hold: 1.1, size: 0.8 }); } }
    G.agit = max(0, G.agit - dt * 0.3); G.cower = max(0, G.cower - dt * 0.8); G.gulp = max(0, G.gulp - dt * 2.4); G.surge = max(0, G.surge - dt * 3.5); G.splatT = max(0, G.splatT - dt); G.slam = max(0, G.slam - dt); G.shudder = max(0, G.shudder - dt); G.flow += G.agit * dt;
    const bp = 1.15 - 0.45 * G.agit, bx = (t % bp) / bp; G.beat = exp(-(((bx - 0.08) / 0.05) ** 2)) + 0.7 * exp(-(((bx - 0.3) / 0.06) ** 2));
    if ((G.preyT -= dt) < 0) { G.preyT = 0.2; G.prey = world.sniff ? world.sniff(G.c.x, G.c.z, 2 * R + 2.6) : null; }
    if (st >= 1 && G.prey && !G.pounce && (G.grinT -= dt) < 0) { G.grinT = rnd(5, 10) / (1 + 0.3 * st); maw(G.prey.x, G.prey.z, { mode: 'look', hold: rnd(1.2, 2.2) }); }
    for (const m of [bodyMat, tubeMat, dMat]) { m.roughness = TUNE.rough; m.clearcoat = TUNE.coat; m.specularIntensity = TUNE.under; m.envMapIntensity = G.S.env * TUNE.reflect * (0.6 + 0.4 * G.light); } poolMat.roughness = 0.5; poolMat.clearcoat = TUNE.coat * 0.25; poolMat.specularIntensity = 0.04; poolMat.envMapIntensity = bodyMat.envMapIntensity * 0.35; U.uRimK.value = 0.22 * TUNE.rim * (1.7 - 0.7 * G.light);

    // --- moving ---
    const mv = G.move, sp0 = 3.1 + 1.6 * R, P = G.pounce;
    if (P) { P.t += dt;
      if (P.st === 'coil') { G.v.multiplyScalar(exp(-12 * dt)); G.squash = min(1, P.t / 0.11); if (P.t >= 0.13) { P.st = 'air'; P.t = 0; P.from = G.c.clone(); let d = P.dist; const w = world.wall(G.c.x, G.c.z, G.c.x + P.dir.x * d, G.c.z + P.dir.z * d, R); if (w) d = max(0.4, hypot(w.x - G.c.x, w.z - G.c.z) - 0.55 * R);
          P.to = V3(G.c.x + P.dir.x * d, 0, G.c.z + P.dir.z * d); P.dur = 0.3 + d * 0.03; P.h = 0.5 + 0.2 * d; on('pounce', { big: R }); for (const td of T) if (td.on && td.kind !== 'feel' && (td.st === 'stuck' || td.st === 'zip')) { td.st = 'release'; td.t = 0; } } }
      else { const k = min(1, P.t / P.dur); G.c.lerpVectors(P.from, P.to, k); G.air = 4 * P.h * k * (1 - k); G.squash = 0; G.v.copy(P.dir).multiplyScalar(P.to.distanceTo(P.from) / P.dur); if (k >= 1) land(); } }
    else { G.squash = max(0, G.squash - dt * 8); const zip = G.zip && G.zip.st === 'zip' ? G.zip : (G.zip = null);
      if (zip) { const dx = zip.to.x - G.c.x, dz = zip.to.z - G.c.z, d = hypot(dx, dz) || 1, want = min(7 + 3 * R, d * 8); tA.set(dx / d * want, 0, dz / d * want); G.v.lerp(tA, min(1, dt * 10)); }
      else if (mv) { const s = sp0 * (0.72 + 0.4 * G.surge) * (1 - 0.5 * G.cower), sp = G.v.length();
        if (sp > 0.6 * sp0 && G.turnT <= 0 && (G.v.x * mv.x + G.v.z * mv.y) / sp < 0.1) { G.turnT = 0.8; for (let i = 0; i < 2 + (st >> 1); i++) drop(tB.set(G.c.x + G.v.x / sp * 0.5 * R, 0.25 * R, G.c.z + G.v.z / sp * 0.5 * R), V3(G.v.x * rnd(0.7, 1.1) + rnd(-1, 1), rnd(1.5, 3), G.v.z * rnd(0.7, 1.1) + rnd(-1, 1)), rnd(0.05, 0.09) * R + 0.02); }
        tA.set(mv.x * s, 0, mv.y * s); G.v.lerp(tA, min(1, dt * 7)); G.face.set(mv.x, 0, mv.y); }
      else if (G.drive) G.v.copy(G.drive); /* a climb over a building steers it */ else G.v.multiplyScalar(exp(-6 * dt));
      G.turnT -= dt; G.c.x += G.v.x * dt; G.c.z += G.v.z * dt; const hit = world.push(G.c, R, false, G.v.length()); if (hit && hit.nx != null) { const vn = G.v.x * hit.nx + G.v.z * hit.nz; if (vn < 0) { G.v.x -= hit.nx * vn; G.v.z -= hit.nz * vn; } }
      if (lastT.distanceTo(G.c) > 0.36 * R) { lastT.copy(G.c); splat(G.c.x + rnd(-0.12, 0.12) * R, G.c.z + rnd(-0.12, 0.12) * R, R * rnd(1.0, 1.4), 0.75); if (Math.random() < 0.4) put(veins, G.c.x, G.c.z, R * rnd(2.2, 3.2), 0.13, 7); } }
    // now and then a bit of it drips off and has to crawl home
    if ((G.shedT -= dt * (1 + G.agit * 2)) < 0 && !P) { G.shedT = rnd(1.5, 4.5) / (1 + 0.25 * st); const a = rnd(0, TAU), s = rnd(1.5, 3); drop(tA.set(G.c.x + cos(a) * 0.5 * R, 0.25 * R, G.c.z + sin(a) * 0.5 * R), V3(cos(a) * s, rnd(1.5, 3), sin(a) * s), rnd(0.04, 0.08) * R + 0.02); }

    tendrils(dt);

    // --- the heaps: each follows its own place round the centre on its own spring. It turns toward the way it is going,
    // the lead heap first; the others trail, are stretched out behind, and catch up when it stops. As it travels the heaps
    // surge and wait in turn, like something hauling itself along ---
    const sp = G.v.length(), air = !!P && P.st === 'air', str = air ? 1 : min(1, sp / (4 + 2 * R)) * 0.55, vdx = sp > 0.01 ? G.v.x / sp : 0, vdz = sp > 0.01 ? G.v.z / sp : 0, moving = !!mv && !P;
    const flat = G.splatT > 0 ? G.splatT / 0.55 : 0, sq = G.squash, gul = sin(G.gulp * PI) * 0.12, shud = G.shudder > 0 ? sin(t * 70) * 0.06 * (G.shudder / 0.5) : 0, spreadK = TUNE.spread;
    if (sp > 0.4) { let dh = atan2(G.v.z, G.v.x) - G.hd; dh = atan2(sin(dh), cos(dh)); G.hd += dh * min(1, dt * 3.5); } else G.hd += 0.06 * sin(t * 0.13) * dt;
    G.gait += sp * dt / (0.5 * R + 0.35) * 2.2;
    for (const c of CL) { const w = (t + 0.6 * G.flow) * c.f, a = G.hd + c.a + 0.18 * sin(w * 0.23 + c.ph), d = c.d * spreadK * (1 + 0.1 * sin(w * 0.37 + c.ph * 2)) * (1 - 0.35 * G.cower) * (air ? 0.55 : 1) * (1 + 0.3 * flat);
      let ox = cos(a) * d, oz = sin(a) * d; if (str > 0.001) { const al = ox * vdx + oz * vdz, px = ox - vdx * al, pz = oz - vdz * al; ox = vdx * al * (1 + 0.55 * str) + px * (1 - 0.18 * str); oz = vdz * al * (1 + 0.55 * str) + pz * (1 - 0.18 * str); }
      if (sp > 0.3 && !air) { const wv = 0.17 * min(1, sp / 3) * sin(G.gait - c.i * 1.9); ox += vdx * wv; oz += vdz * wv; }
      const k = (c.i === 0 ? 60 : 26 - 2 * (c.i % 3)) / (0.7 + 0.35 * R) / TUNE.elastic * (air ? 3 : 1), zeta = c.i === 0 ? 0.6 : 0.45, cd = 2 * sqrt(k) * zeta, lead = c.i === 0 ? cd / k : 0;
      const tx = G.c.x + ox * R + G.v.x * lead, tz = G.c.z + oz * R + G.v.z * lead; c.v.x += (k * (tx - c.p.x) - cd * c.v.x) * dt; c.v.z += (k * (tz - c.p.z) - cd * c.v.z) * dt; c.p.x += c.v.x * dt; c.p.z += c.v.z * dt; c.p.y = 0; if (!air && world.block) world.block(c.p, c.s * R * 0.4, G.c); }
    // --- the balls that bind each heap: each springs toward its place in its heap, swelling and sinking on its own time ---
    const K0 = 80 / (0.7 + 0.35 * R) / TUNE.elastic, amp = 0.04 + 0.015 * st + 0.08 * G.agit;
    for (let i = 0; i < body.length; i++) { const b = body[i], c = b.cl, q = c.s * R, w = t + G.flow; b.bud = max(0, b.bud - dt * 1.3);
      const a = b.a + 0.3 * sin(w * 0.3 * b.f.z + b.ph.z), d = b.d * (1 + 0.18 * sin(w * 0.6 * b.f.x + b.ph.x)); let hk = c.h * b.yk * (1 + 0.14 * sin(w * 0.8 * b.f.y + b.ph.y) + 0.05 * G.beat); if (b.tall) hk *= 0.7 + 0.5 * max(0, sin(w * 0.4 * b.f.x + b.ph.x));
      let ox = cos(a) * d + sin(w * b.f.x + b.ph.x) * amp + shud, oz = sin(a) * d + sin(w * b.f.z + b.ph.z) * amp - shud, oy = b.r * (hk * (1 - 0.5 * flat) * (1 - 0.5 * sq) * (1 - 0.3 * str) - 1) + sin(w * b.f.y + b.ph.y) * amp * 0.4;
      const grow = 1 + gul + flat * 0.4 + sq * 0.3; ox *= grow; oz *= grow;
      if (str > 0.001) { const al = ox * vdx + oz * vdz, px = ox - vdx * al, pz = oz - vdz * al, nar = air ? 0.7 : 1 - 0.12 * str; ox = vdx * al * (1 + 0.5 * str) + px * nar; oz = vdz * al * (1 + 0.5 * str) + pz * nar; }
      const tx = c.p.x + ox * q, ty = G.y + G.air + oy * q, tz = c.p.z + oz * q, k = K0, cd = 2 * sqrt(k) * 0.42;
      b.v.x += (k * (tx - b.p.x) - cd * b.v.x) * dt; b.v.y += (k * (ty - b.p.y) - cd * b.v.y) * dt; b.v.z += (k * (tz - b.p.z) - cd * b.v.z) * dt; b.p.addScaledVector(b.v, dt);
      b.rr = b.r * q * (1 + 0.05 * G.beat + 0.4 * sin(b.bud * PI)) * (G.thin || 1); if (!air && world.block) world.block(b.p, b.rr * 0.5, G.c);
      const fl = G.y + (air ? G.air * 0.5 : 0) - b.rr * 0.85; if (b.p.y < fl) { b.p.y = fl; if (b.v.y < 0) b.v.y *= -0.3; } }

    // --- everything that is part of the one melted surface this frame ---
    fN = 0; for (const b of body) fb(b.p.x, b.p.y, b.p.z, b.rr); maws(dt);
    for (const td of T) if (td.on && td.st !== 'coil') { fb(td.root.x, td.root.y, td.root.z, td.r0 * 1.7 + 0.02); if (td.drawn) fb(td.p2.x, td.p2.y, td.p2.z, td.r0 * 1.15 + 0.01); }
    for (let i = G.eng.length - 1; i >= 0; i--) { const e = G.eng[i]; e.t += dt; if (e.t > 1.6) { G.eng.splice(i, 1); continue; } const k2 = sin(min(1, e.t / 1.6) * PI); for (let j = 0; j < 4; j++) { const a = e.a + j * 1.57; fb(e.x + cos(a) * e.w * 0.32, e.h * (0.4 + 0.17 * j) * k2, e.z + sin(a) * e.w * 0.32, 0.3 * R * k2 + 0.05); } }
    if (G.ext) G.ext(fb, R, dt); /* goo lent out to a wave over a building */
    for (const d of D) if (d.st === 'crawl' && hypot(d.p.x - G.c.x, d.p.z - G.c.z) < 1.1 * R) fb(d.p.x, d.p.y, d.p.z, d.r * 1.15);
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < fN; i++) { const f = FB[i], e = f[3] * INF; if (f[0] - e < x0) x0 = f[0] - e; if (f[0] + e > x1) x1 = f[0] + e; if (f[1] - e < y0) y0 = f[1] - e; if (f[1] + e > y1) y1 = f[1] + e; if (f[2] - e < z0) z0 = f[2] - e; if (f[2] + e > z1) z1 = f[2] + e; }
    y0 = max(y0, G.y - 0.12 * R); /* nothing to draw under the street */
    const ext = max(x1 - x0, y1 - y0, z1 - z0) / 2 * (1 + 4 / RES), H = Math.pow(1.07, Math.ceil(Math.log(max(0.05, ext)) / Math.log(1.07))), cell = 2 * H / RES;
    const cx = Math.round((x0 + x1) / 2 / cell) * cell, cy = Math.round((y0 + y1) / 2 / cell) * cell, cz = Math.round((z0 + z1) / 2 / cell) * cell;
    mc.reset(); const inv = 1 / (2 * H), minR = cell * 0.75;
    for (let i = 0; i < fN; i++) { const f = FB[i], rn = max(f[3], minR) * inv; mc.addBall((f[0] - cx) * inv + 0.5, (f[1] - cy) * inv + 0.5, (f[2] - cz) * inv + 0.5, (ISO + SUB) * rn * rn, SUB); }
    mc.update(); mc.position.set(cx, cy, cz); mc.scale.setScalar(H);
    U.uTime.value = t; U.uFlow.value = t * 0.3 + G.flow * 0.5; U.uBeat.value = G.beat; U.uAgit.value = G.agit; U.uCenter.value.set(G.c.x, G.y + G.air + 0.2 * R, G.c.z); U.uR.value = R;
    glow.position.x = G.c.x; glow.position.z = G.c.z; glow.scale.setScalar(R * 4.6 + 1.2); glowM.opacity = (0.1 + 0.16 * G.beat) * min(1.5, G.S.glow + 0.3);

    // --- the pool ---
    let pcx = 0, pcz = 0, psum = 0; for (const c of CL) { pcx += c.p.x * c.s; pcz += c.p.z * c.s; psum += c.s; } pcx /= psum; pcz /= psum;
    const hP = (0.05 * R + 0.035) * (air ? 0.4 : 1), airK = 1 - 0.7 * min(1, G.air);
    for (let i = 0; i < NPU; i++) { const th = i / NPU * TAU, ct = cos(th), sn = sin(th); let rt = 0.45 * R;
      for (const c of CL) { const ox = c.p.x - pcx, oz = c.p.z - pcz, al = ox * ct + oz * sn, rho = (0.62 * c.s + 0.16) * R, q = rho * rho - (ox * ox + oz * oz - al * al); if (q > 0) rt = max(rt, al + sqrt(q)); }
      const rg = prg[i]; rt = rt * spreadK * PSP[G.stage] * (1 + 0.1 * sin(3 * th + t * 0.31) + 0.07 * sin(5 * th - t * 0.23 + 1.3) + 0.5 * rg[0] * (0.55 + 0.45 * sin(t * rg[1] + rg[2]))) + R * (0.2 * Math.pow(max(0, sin(th * 2 + t * 0.13 + 0.7)), 3) + 0.15 * Math.pow(max(0, sin(th * 3 - t * 0.19 + 2.1)), 4));
      const cv = ct * vdx + sn * vdz; rt = (rt * (1 - 0.25 * str * max(0, cv)) + R * 1.1 * str * max(0, -cv) * max(0, -cv)) * airK * (1 + 0.5 * flat) * (1 - 0.3 * G.cower); /* the pool stops at a wall: an eighth of the edge is checked each frame */ if (world.wall && i % 8 === pwk % 8) { const far = rt + 2 * R + 2, w = world.wall(pcx, pcz, pcx + ct * far, pcz + sn * far, 0); pwl[i] = w ? max(0.2 * R, hypot(w.x - pcx, w.z - pcz) - 0.15) : 1e9; } rt = min(rt, pwl[i]);
      const tx = pcx + ct * rt, tz = pcz + sn * rt, rate = air ? 9 : 2 + 3 * max(0, cv) * min(1, sp); if (!pInit) { pux[i] = tx; puz[i] = tz; } else { pux[i] += (tx - pux[i]) * min(1, dt * rate); puz[i] += (tz - puz[i]) * min(1, dt * rate); } }
    pInit = true; pwk++; pp[0] = pcx; pp[1] = 0.125 + hP; pp[2] = pcz; pn[0] = 0; pn[1] = 1; pn[2] = 0;
    /* a soft outline: the edge points are averaged with their neighbours, and the rim leans the way the outline faces */ for (let i = 0; i < NPU; i++) { let sx2 = 0, sz2 = 0; for (let k = -4; k <= 4; k++) { const j = (i + NPU + k) % NPU, w = PKW[k + 4]; sx2 += pux[j] * w; sz2 += puz[j] * w; } psx[i] = sx2; psz[i] = sz2; }
    for (let i = 0; i < NPU; i++) { const dx = psx[i] - pcx, dz = psz[i] - pcz, a1 = (i + NPU - 1) % NPU, b1 = (i + 1) % NPU; let ux = psz[b1] - psz[a1], uz = psx[a1] - psx[b1]; const dl = hypot(ux, uz) || 1; ux /= dl; uz /= dl; if (ux * dx + uz * dz < 0) { ux = -ux; uz = -uz; } for (let r = 0; r < NRG; r++) { const o = (1 + r * NPU + i) * 3, f = PRING[r], s = PSLOPE[r], il = 1 / hypot(s, 1); pp[o] = pcx + dx * f; pp[o + 1] = 0.125 + hP * sqrt(max(0, 1 - f * f)); pp[o + 2] = pcz + dz * f; pn[o] = ux * s * il; pn[o + 1] = il; pn[o + 2] = uz * s * il; } }
    aPP.needsUpdate = aPN.needsUpdate = true; shade.position.x = pcx; shade.position.z = pcz; shade.scale.setScalar((3.6 * R * spreadK + 1) * airK); shadeM.opacity = 0.5 * airK;

    // --- the tubes: tendrils, the coil round a catch, strands ---
    const fs = 2 / max(0.3, R); onT.length = 0;
    for (const td of T) { const base = td.i * TV; if (!td.on) { if (td.drawn) { hideTube(base, TV); td.drawn = false; } continue; }
      if (td.st === 'coil') { const ow = td.owner, g = ow && ow.grab; if (!g || !g.o) { td.on = false; td.st = 'idle'; hideTube(base, TV); td.drawn = false; continue; } const car = g.kind === 'car', pr = (car ? 0.5 : 0.13) * (1.3 - 0.3 * ow.wrap), ph = car ? 0.42 : 0.4, gp = g.o.position, rr = ow.r0 * 0.6;
        for (let i = 0; i <= TS; i++) { const u = i / TS, a = ow.ph + u * TAU * 2.2 * ow.wrap + t * 2, o = i * 3; PT[o] = gp.x + cos(a) * pr; PT[o + 1] = gp.y + 0.05 + ph * u * ow.wrap; PT[o + 2] = gp.z + sin(a) * pr; RD[i] = rr * (1 - 0.5 * u) * (0.3 + 0.7 * ow.wrap) + 0.004; } tube(base, TS, TR, fs); td.drawn = true; continue; }
      const r = td.root, tip = td.tip, L = max(0.05, r.distanceTo(tip)), dx = (tip.x - r.x) / L, dz = (tip.z - r.z) / L, stuck = td.st === 'stuck' || td.st === 'zip' || td.st === 'wrap' || td.st === 'reel', planted = td.kind === 'feel' && td.role === 0 && td.landed, wig = td.wig * (stuck || planted ? 0.3 : 1) * L, rr = td.r0 * clamp(sqrt(td.len / L), 0.5, 1.35), wp = t * (3 + 3 * td.f) + 6 * G.flow;
      for (let i = 0; i <= TS; i++) { const u = i / TS, v = 1 - u, b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u, o = i * 3, env = sin(u * PI), w = wig * env * sin(u * 6.5 - wp + td.ph), wy = wig * 0.6 * env * cos(u * 5.2 - wp * 0.8 + td.ph);
        PT[o] = b0 * r.x + b1 * td.c1.x + b2 * td.c2.x + b3 * tip.x - dz * w; PT[o + 1] = max(0.12, b0 * r.y + b1 * td.c1.y + b2 * td.c2.y + b3 * tip.y + wy); PT[o + 2] = b0 * r.z + b1 * td.c1.z + b2 * td.c2.z + b3 * tip.z + dx * w;
        RD[i] = rr * ((1 - 0.8 * Math.pow(u, 1.15)) * (1 + 1.1 * v * v * v * v) * (1 + 0.14 * sin(u * 9 - t * 5 + td.ph)) + (stuck || planted ? 0.7 * clamp((u - 0.86) / 0.14, 0, 1) : 0)) + 0.004; }
      if (td.curlK > 0.05) { const i0 = TS - 6, o0 = i0 * 3, ox = PT[o0], oy = PT[o0 + 1], oz = PT[o0 + 2]; /* its tip rolls up, in the plane it lies in */
        for (let i = i0 + 1; i <= TS; i++) { const s = (i - i0) / 6, a = td.curlK * s * s, o = i * 3, ax = PT[o] - ox, ay = PT[o + 1] - oy, az = PT[o + 2] - oz, h = ax * dx + az * dz, ca = cos(a), sa = sin(a), h2 = h * ca - ay * sa, y2 = h * sa + ay * ca; PT[o] = ox + ax + dx * (h2 - h); PT[o + 1] = max(0.12, oy + y2); PT[o + 2] = oz + az + dz * (h2 - h); } }
      if (!stuck && !planted) RD[TS] *= 0.25; td.pts[0].set(PT[9], PT[10], PT[11]); td.pts[1].set(PT[21], PT[22], PT[23]); td.pts[2].set(PT[33], PT[34], PT[35]); td.p2.set(PT[6], PT[7], PT[8]); tube(base, TS, TR, fs); td.drawn = true; onT.push(td); }
    let nS = 0;
    for (const s of S) { const base = SB + s.i * SV; if (!s.on) { if (s.drawn) { hideTube(base, SV); s.drawn = false; } continue; } s.t += dt; const a = s.a, L = a.distanceTo(s.b);
      if (s.snap > 0) { s.snap += dt / 0.13; if (s.snap >= 1) { s.on = false; hideTube(base, SV); s.drawn = false; continue; } }
      else if (L > s.maxL || s.t > s.life || (s.ok && !s.ok())) { s.snap = 0.001; if (L > s.maxL) { if (s.drop) drop(s.b, V3(0, 0.5, 0), s.r * 1.6 + 0.015); on('snap', { big: R, thin: true }); } }
      nS++; const k = s.snap, ex = s.b.x + (a.x - s.b.x) * k, ey = s.b.y + (a.y - s.b.y) * k, ez = s.b.z + (a.z - s.b.z) * k, born = min(1, s.t / 0.25), thin = clamp(1.35 - L / s.maxL, 0.22, 1) * (1 - 0.6 * k) * born, sag = s.sag * L * (1 - k) * (1 + 0.2 * sin(t * 8 + s.i));
      for (let i = 0; i <= SS; i++) { const u = i / SS, o = i * 3, e2 = 2 * u - 1; PT[o] = a.x + (ex - a.x) * u; PT[o + 1] = max(0.02, a.y + (ey - a.y) * u - sag * 4 * u * (1 - u)); PT[o + 2] = a.z + (ez - a.z) * u; RD[i] = s.r * thin * (0.6 + 0.9 * e2 * e2) + 0.003; }
      tube(base, SS, SR, fs); s.drawn = true; }
    G.nS = nS;

    // --- the cords: over the heaps, out along the street, between the heaps ---
    const floorY = G.y + (air ? G.air * 0.75 : 0.1), thk = 0.7 + 0.3 * TUNE.thick; onR.length = 0;
    for (const rp of RP) { const base = RB + rp.i * RV; if (!rp.on) { if (rp.drawn) { hideTube(base, RV); rp.drawn = false; } continue; } if (rp.type === 4) continue;
      const c = rp.cl, q = c.s * R, ccx = c.p.x, ccz = c.p.z, w = t * rp.f, lyr = rp.lift * q * c.h * (1 - 0.5 * flat);
      if (rp.type === 3) { const b = rp.b, bq = b.s * R, ax = ccx + cos(rp.th) * 0.22 * q, az = ccz + sin(rp.th) * 0.22 * q, bx2 = b.p.x + cos(rp.span) * 0.22 * bq, bz2 = b.p.z + sin(rp.span) * 0.22 * bq, L = hypot(bx2 - ax, bz2 - az) || 0.01; if (!rp.L0) rp.L0 = L; rp.L0 += (L - rp.L0) * min(1, dt * 0.3);
        const nx = -(bz2 - az) / L, nz = (bx2 - ax) / L, r0 = rp.r0 * (q + bq) * 0.5 * clamp(sqrt(rp.L0 / L), 0.4, 1.3) * thk;
        for (let i = 0; i <= RS; i++) { const u = i / RS, o = i * 3, e2 = 2 * u - 1, sw = rp.sway * L * sin(u * PI) * sin(u * 4 + w * 0.5 + rp.ph), x = ax + (bx2 - ax) * u + nx * sw, z = az + (bz2 - az) * u + nz * sw, e = envY(x, z), g = clamp((e - floorY) / (0.15 * R), 0, 1);
          const rad = r0 * (0.5 + 0.5 * e2 * e2) * (1 + 0.12 * sin(u * 6 - w * 1.2 + rp.ph)) + 0.004; FY[i] = 0.75 + 0.2 * g; FW[i] = 1.12 - 0.12 * g; PT[o] = x; PT[o + 1] = max(e, floorY) + rad * FY[i] * 0.9; PT[o + 2] = z; RD[i] = rad; } }
      else if (rp.type === 1) { const th1 = rp.th + rp.span + 0.2 * sin(w * 0.17 + rp.ph), th0 = rp.th + 0.2 * sin(w * 0.2 + rp.ph * 1.3), dA = cos(th0) * vdx + sin(th0) * vdz, dB = cos(th1) * vdx + sin(th1) * vdz;
        let w0 = rp.e0 * (0.78 + 0.22 * sin(w * 0.31 + rp.ph)), w1 = rp.e1 * (0.78 + 0.22 * sin(w * 0.27 + rp.ph * 1.7)); if (sp > 0.5) { w0 *= 1 - 0.45 * str * dA; w1 *= 1 - 0.45 * str * dB; } const kk = (1 - 0.4 * G.cower) * spreadK * (air ? 0.7 : 1) * (1 + 0.25 * flat); rp.x0 += (w0 * kk - rp.x0) * min(1, dt * 3); rp.x1 += (w1 * kk - rp.x1) * min(1, dt * 3);
        const ax = cos(th0) * rp.x0 * q, az = sin(th0) * rp.x0 * q, bx2 = cos(th1) * rp.x1 * q, bz2 = sin(th1) * rp.x1 * q, L = hypot(bx2 - ax, bz2 - az) || 1, nx = -(bz2 - az) / L, nz = (bx2 - ax) / L;
        const kx = 2 * (nx * rp.bow * q + cos(rp.ph) * rp.off * q) - (ax + bx2) / 2, kz = 2 * (nz * rp.bow * q + sin(rp.ph) * rp.off * q) - (az + bz2) / 2, r0 = rp.r0 * q * thk;
        for (let i = 0; i <= RS; i++) { const u = i / RS, v = 1 - u, o = i * 3, sn = sin(u * PI), sw = rp.sway * q * sn * sin(u * 5 + w * 0.5 + rp.ph), x = ccx + v * v * ax + 2 * v * u * kx + u * u * bx2 + nx * sw, z = ccz + v * v * az + 2 * v * u * kz + u * u * bz2 + nz * sw, e = envY(x, z), g = clamp((e - floorY) / (0.15 * R), 0, 1);
          const rad = r0 * Math.pow(sn, 0.55) * (1 + 0.16 * sin(u * 7 - w * 1.4 + rp.ph)) + 0.004; FY[i] = 0.72 + 0.23 * g; FW[i] = 1.15 - 0.15 * g; PT[o] = x; PT[o + 1] = max(e, floorY) + lyr * Math.pow(sn, 1.4) + rad * FY[i] * 0.9; PT[o + 2] = z; RD[i] = rad; } }
      else { const dF = cos(rp.th) * vdx + sin(rp.th) * vdz; let want = rp.e1 * (0.6 + 0.4 * sin(w * 0.33 + rp.ph)) * (1 - 0.45 * G.cower) * (1 + 0.25 * flat) * spreadK; if (sp > 0.5) want *= 1 - 0.5 * str * dF; if (air) want *= 0.7; rp.x1 += (want - rp.x1) * min(1, dt * 3.5);
        const trail = dF < 0 ? -dF * str * 0.9 : 0, r0 = rp.r0 * q * thk;
        for (let i = 0; i <= RS; i++) { const u = i / RS, o = i * 3, sR = (rp.e0 + (rp.x1 - rp.e0) * Math.pow(u, 0.85)) * q, th = rp.th + rp.swirl * (1 - u) + rp.sway * 3 * sin(u * 3.2 + w * 0.6 + rp.ph) * u + rp.curl * u * u * u * sin(w * 0.37 + rp.ph * 2);
          const x = ccx + cos(th) * sR - vdx * trail * u * u * R, z = ccz + sin(th) * sR - vdz * trail * u * u * R, e = envY(x, z), g = clamp((e - floorY) / (0.15 * R), 0, 1);
          const rad = r0 * (1 - 0.9 * Math.pow(u, 1.6)) * (1 + 0.14 * sin(u * 8 - w * 2.5 + rp.ph)) + 0.004; FY[i] = 0.6 + 0.35 * g; FW[i] = 1.25 - 0.25 * g; PT[o] = x; PT[o + 1] = max(e, floorY) + rad * FY[i] * 0.9; PT[o + 2] = z; RD[i] = rad; } }
      for (let pass = 0; pass < 2; pass++) for (let i = 1; i < RS; i++) PT[i * 3 + 1] = 0.5 * PT[i * 3 + 1] + 0.25 * (PT[i * 3 - 2] + PT[i * 3 + 4]);
      for (let j = 0; j < 3; j++) { const i = 4 + j * 4, o = i * 3; rp.pts[j].set(PT[o], PT[o + 1] + RD[i] * FY[i] * 0.8, PT[o + 2]); (rp.rt || (rp.rt = [0, 0, 0]))[j] = RD[i] * FY[i]; }
      tube(base, RS, RR, fs, true); rp.drawn = true; onR.push(rp); }
    aP.needsUpdate = aN.needsUpdate = aF.needsUpdate = true; eyesUp(dt, air);
    // --- the web keeps itself strung: new threads wherever two parts are close ---
    const wantS = min(NS - 10, STR[st] * TUNE.strands * (1 + 0.4 * G.agit)); G.webT -= dt; let tries = 0; while (G.webT < 0 && tries++ < 4) { G.webT += 0.05; if (G.nS + tries <= wantS && !air) web(R, moving); } if (G.webT < 0) G.webT = 0;

    // --- droplets: thrown clear, then crawling home in little surges and melting back in ---
    for (let i = D.length - 1; i >= 0; i--) { const d = D[i]; d.t += dt;
      if (d.st === 'air') { d.v.y -= 20 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < d.r * 0.5 && d.v.y < 0) { d.p.y = d.r * 0.5; d.st = 'crawl'; d.t = 0; splat(d.p.x, d.p.z, d.r * 4.5, 0.8, 6); on('drip', { big: R }); } }
      else { const dx = G.c.x - d.p.x, dz = G.c.z - d.p.z, dist = hypot(dx, dz) || 1; d.pulse = max(0, sin(d.t * 7 + d.ph)); const s = (1.3 + 0.7 * R + (d.t > 5 ? 3 : 0)) * (0.25 + 1.1 * d.pulse) * (d.t < 0.35 ? 0 : 1); d.p.x += dx / dist * s * dt; d.p.z += dz / dist * s * dt; d.yaw = atan2(dx, dz);
        if (Math.random() < dt * 2.5) splat(d.p.x, d.p.z, d.r * 2.6, 0.6, 4);
        if (dist < 0.5 * R + d.r || d.t > 12) { G.m += d.mass; let nb = body[0], nd = 1e9; for (const b of body) { const q = hypot(b.p.x - d.p.x, b.p.z - d.p.z); if (q < nd) { nd = q; nb = b; } } nb.bud = 1; D.splice(i, 1); on('rejoin', { big: R }); } } }
    for (let i = 0; i < D.length; i++) { const d = D[i], da = d.st === 'air', sy = da ? 1 + min(1, abs(d.v.y) * 0.08) : 0.62, sz = da ? 1 : 1 + 0.6 * d.pulse; m4.compose(d.p, q1.setFromAxisAngle(upV, d.yaw), sc.set(d.r * (da ? 1 : 1.1 - 0.2 * d.pulse), d.r * sy, d.r * sz)); drops.setMatrixAt(i, m4); }
    drops.count = D.length; drops.instanceMatrix.needsUpdate = true;

    // --- what it is swallowing: dragged in under the surface, shrinking as it goes ---
    for (let i = items.length - 1; i >= 0; i--) { const it = items[i], o = it.o; it.age += dt; const k = min(1, it.age / it.dur), e = ease(k), sh = 1 - ease(clamp((k - 0.3) / 0.7, 0, 1));
      if (it.kind === 'building') { o.position.set(it.from.x - (it.off ? it.off.x : 0), it.y0 - e * 0.98 * it.h, it.from.z - (it.off ? it.off.z : 0)); o.scale.set(it.s0.x * (1 - 0.22 * e), it.s0.y, it.s0.z * (1 - 0.22 * e)); o.rotation.z = sin(it.age * 9) * 0.02 * (1 - k); }
      else { o.position.set(it.from.x + (G.c.x - it.from.x) * e, max(0.05, it.from.y + (0.22 * R - it.from.y) * e), it.from.z + (G.c.z - it.from.z) * e); o.scale.copy(it.s0).multiplyScalar(max(0.0001, sh)); o.rotation.x += it.spin.x * dt; o.rotation.y += it.spin.y * dt; o.rotation.z += it.spin.z * dt;
        if (it.kind === 'person' && o.userData.armL) { const u = o.userData; u.armL.rotation.x = -2.7 + sin(t * 14 + it.ph) * 0.6; u.armR.rotation.x = -2.7 + sin(t * 14 + it.ph + 1.3) * 0.6; } }
      if (k >= 1) { holder.remove(o); items.splice(i, 1); on('gone', { o, kind: it.kind }); } }

    // --- residue: slime that dries away, veins that pulse with the heartbeat ---
    ooze.update();
    for (const K of [slime, veins]) { const pulse = K === veins ? 0.35 + 0.65 * G.beat : 1; for (let i = 0; i < K.n; i++) { const d = K.d[i]; if (d.life <= 0) { if (K.aA.array[i] !== 0) { K.aA.array[i] = 0; K.im.setMatrixAt(i, ZERO); } continue; } d.life -= dt; K.aA.array[i] = d.a * min(1, d.life / (d.max * 0.5)) * pulse; m4.compose(sc.set(d.x, 0.108 + i * 0.00005, d.z), q1.setFromAxisAngle(upV, d.r), tD.set(d.s, 1, d.s)); K.im.setMatrixAt(i, m4); } K.aA.needsUpdate = true; K.im.instanceMatrix.needsUpdate = true; }
  }

  function setRes(n) { if (n === RES) return; RES = n; mc.init(n); }
  function teleport(x, z) { const dx = x - G.c.x, dz = z - G.c.z; G.c.x = x; G.c.z = z; G.v.set(0, 0, 0); G.pounce = null; G.zip = null; G.air = 0; for (const b of body) { b.p.x += dx; b.p.z += dz; } for (const c of CL) { c.p.x += dx; c.p.z += dz; } for (let i = 0; i < NPU; i++) { pux[i] += dx; puz[i] += dz; }
    for (const td of T) { if (td.kind === 'feel') { for (const v of [td.tip, td.root, td.c1, td.c2, td.pl, td.p2]) { v.x += dx; v.z += dz; } } else { td.on = false; td.st = 'idle'; } } for (const s of S) s.on && (s.snap = 0.9); D.length = 0; lastT.set(x, 0, z); }
  setSkin('blob');
  return { G, ooze, drop, tune: TUNE, update, strike, pounce, maw, MW, EY, swallow, hurt, engulf, setSkin, setRes, teleport, splat, reach, items, T, S, RP, D, mc, get res() { return RES; }, get R() { return G.R; }, setMass(m) { G.m = m; }, get busy() { return !!G.pounce; }, setLight(k) { G.light = clamp(k, 0, 1); }, get masses() { return CL; } };
}
