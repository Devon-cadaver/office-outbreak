/* Camera & Cinematic Effects: the picture after it is drawn. The town is drawn once into an off-screen picture (with its depth), a small
   blurred copy is made (a quarter and an eighth of the size), and one last pass puts it together on the screen: miniature depth of
   field, contact shadows, bloom, flares, colour, film, vignette, and the distortions the game's events ask for. With every effect off
   none of this runs: the game draws straight to the screen as before. Only the effects that are on are compiled into the last pass.
   The page's own buttons and text are HTML over the canvas, so nothing here touches them. */
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/* 4 bilinear taps = a 4x4 box: halves the size twice over cheaply */
const DOWN = `uniform sampler2D tSrc; uniform vec2 texel; varying vec2 vUv;
void main() { vec3 c = texture2D(tSrc, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + texel * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + texel * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(min(c * 0.25, vec3(8.0)), 1.0); }`;
/* 9-tap gaussian in 5 fetches, one direction */
const BLUR = `uniform sampler2D tSrc; uniform vec2 dir; varying vec2 vUv;
void main() { vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270; vec2 o1 = dir * 1.3846153846, o2 = dir * 3.2307692308;
  c += (texture2D(tSrc, vUv + o1).rgb + texture2D(tSrc, vUv - o1).rgb) * 0.3162162162 + (texture2D(tSrc, vUv + o2).rgb + texture2D(tSrc, vUv - o2).rgb) * 0.0702702703; gl_FragColor = vec4(c, 1.0); }`;

const COMP = `#include <packing>
uniform sampler2D tCol, tDep, tB1, tB2; uniform vec2 res; uniform float near, far, uTime;
uniform float focusZ, band, fade, miniK; uniform float aoK, aoR, aoRange; uniform float bloomK, bloomT;
uniform vec4 uWave[4]; uniform vec4 uHeat[6]; uniform float heatK; uniform float uChroma; uniform float uRBlur; uniform vec2 uRCenter;
uniform vec4 uFlare[4]; uniform float uSat, uCon, uLift; uniform vec3 uTint; uniform float uFilm, uSeed, uFlick; uniform float uVig;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vz(vec2 uv) { float d = texture2D(tDep, uv).x;
#ifdef PERSP
  return -perspectiveDepthToViewZ(d, near, far);
#else
  return -orthographicDepthToViewZ(d, near, far);
#endif
}
void main() { vec2 uv = vUv; vec2 asp = vec2(res.x / res.y, 1.0);
#ifdef WAVE
  for (int i = 0; i < 4; i++) { vec4 w = uWave[i]; if (w.w <= 0.0) continue; vec2 d = (uv - w.xy) * asp; float r = length(d) + 1e-5; float x = (r - w.z) / 0.06; uv -= (d / r) / asp * exp(-x * x) * x * w.w * 0.018; }
#endif
#ifdef HEAT
  for (int i = 0; i < 6; i++) { vec4 h = uHeat[i]; if (h.w <= 0.0) continue; float dx = abs(uv.x - h.x) * asp.x, up = uv.y - h.y;
    float m = smoothstep(h.z, h.z * 0.3, dx) * smoothstep(-0.01, 0.03, up) * smoothstep(h.z * 5.0, h.z, up) * h.w * heatK;
    uv += vec2(sin(uv.y * 95.0 - uTime * 9.0 + h.x * 31.0), cos(uv.x * 80.0 - uTime * 7.0)) * vec2(0.0032, 0.0018) * m; }
#endif
  vec3 col;
#ifdef CHROMA
  if (uChroma > 0.001) { vec2 cd = (uv - 0.5) * uChroma * 0.014; col = vec3(texture2D(tCol, uv + cd).r, texture2D(tCol, uv).g, texture2D(tCol, uv - cd).b); } else col = texture2D(tCol, uv).rgb;
#else
  col = texture2D(tCol, uv).rgb;
#endif
#ifdef RBLUR
  if (uRBlur > 0.002) { vec2 st = (uv - uRCenter) * uRBlur * 0.05; vec3 acc = col; for (int i = 1; i < 8; i++) acc += texture2D(tCol, uv - st * float(i) / 7.0).rgb; col = acc / 8.0; }
#endif
#if defined(TILT) || defined(AO)
  float zc = vz(uv);
#endif
#ifdef AO
  { float occ = 0.0; vec2 px = aoR / res; float n = 0.0;
    for (int i = 0; i < AO_N; i++) { float a = float(i) * 3.14159265 / float(AO_N); vec2 d = vec2(cos(a), sin(a)) * px;
      for (int s = 1; s <= AO_S; s++) { vec2 o = d * float(s) / float(AO_S); float cr = zc - 0.5 * (vz(uv + o) + vz(uv - o));
        occ += clamp(cr / aoRange, 0.0, 1.0) * (1.0 - smoothstep(aoRange * 2.0, aoRange * 4.0, cr)); n += 1.0; } }
    col *= 1.0 - clamp(occ / n * 1.6, 0.0, 1.0) * aoK; }
#endif
#ifdef TILT
  { float coc = smoothstep(band, band + fade, abs(zc - focusZ)) * miniK; vec3 b1 = texture2D(tB1, uv).rgb, b2 = texture2D(tB2, uv).rgb;
    col = coc < 0.5 ? mix(col, b1, coc * 2.0) : mix(b1, b2, coc * 2.0 - 1.0); }
#endif
#ifdef BLOOM
  col += (max(texture2D(tB1, uv).rgb - bloomT, 0.0) * 0.8 + max(texture2D(tB2, uv).rgb - bloomT * 0.8, 0.0) * 1.3) * bloomK;
#endif
#ifdef FLARE
  for (int i = 0; i < 4; i++) { vec4 f = uFlare[i]; if (f.w <= 0.0) continue; vec2 ax = vec2(0.5) - f.xy;
    for (int g = 0; g < 4; g++) { float gp = 0.45 + float(g) * 0.5; vec2 c = f.xy + ax * gp * 2.0; float r = 0.018 + 0.022 * float(g); float dd = length((uv - c) * asp);
      col += vec3(1.0, 0.82 - 0.12 * float(g), 0.55 + 0.14 * float(g)) * smoothstep(r, r * 0.55, dd) * 0.07 * f.w; }
    float dd = length((uv - f.xy) * asp); col += vec3(1.0, 0.86, 0.62) * (exp(-dd * 13.0) * 0.45 + exp(-abs(uv.y - f.y) * 120.0) * exp(-abs(uv.x - f.x) * 2.5) * 0.22) * f.w; }
#endif
  vec3 c = linearToOutputTexel(vec4(col, 1.0)).rgb;
#ifdef GRADE
  { float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, uSat); c = (c - 0.5) * uCon + 0.5; c = c * uTint + uLift; }
#endif
#ifdef FILM
  { float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(c, vec3(l) * vec3(1.06, 0.97, 0.82), 0.5 * uFilm);
    c += (hash(vUv * res + fract(uTime) * 91.0) - 0.5) * 0.11 * uFilm;
    float sx = fract(uSeed * 3.17); c = mix(c, vec3(0.92, 0.88, 0.75), smoothstep(0.0012, 0.0, abs(vUv.x - sx)) * step(0.62, fract(uSeed * 7.3)) * 0.4 * uFilm);
    c *= 1.0 + uFlick * uFilm; }
#endif
#ifdef VIG
  { vec2 v = (vUv - 0.5) * vec2(asp.x * 0.8, 1.0); c *= 1.0 - uVig * smoothstep(0.32, 0.95, length(v) * 1.25); }
#endif
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`;

/* grades: saturation, contrast, tint, lift (in screen colour) */
const GRADES = { mini: [1.32, 1.1, [1.03, 1.0, 0.96], 0.01], cine: [1.12, 1.16, [1.04, 0.99, 0.93], -0.005], horror: [0.38, 1.14, [0.9, 1.02, 0.9], -0.02], arcade: [1.5, 1.12, [1.0, 1.0, 1.04], 0.0] };

export function createPost(renderer) {
  const gl = renderer.getContext(), stencil = !!(gl.getContextAttributes() || {}).stencil, aa = !!(gl.getContextAttributes() || {}).antialias;
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(geo); quad.frustumCulled = false;
  const mk = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false });
  const down = mk(DOWN, { tSrc: { value: null }, texel: { value: new THREE.Vector2() } }), blur = mk(BLUR, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } });
  const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4());
  const U = { tCol: { value: null }, tDep: { value: null }, tB1: { value: null }, tB2: { value: null }, res: { value: new THREE.Vector2() }, near: { value: 0.1 }, far: { value: 400 }, uTime: { value: 0 },
    focusZ: { value: 50 }, band: { value: 4 }, fade: { value: 8 }, miniK: { value: 0.7 }, aoK: { value: 0.5 }, aoR: { value: 6 }, aoRange: { value: 0.3 }, bloomK: { value: 0.5 }, bloomT: { value: 0.62 },
    uWave: { value: V4(4) }, uHeat: { value: V4(6) }, heatK: { value: 0.5 }, uChroma: { value: 0 }, uRBlur: { value: 0 }, uRCenter: { value: new THREE.Vector2(0.5, 0.5) }, uFlare: { value: V4(4) },
    uSat: { value: 1 }, uCon: { value: 1 }, uLift: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uFilm: { value: 0 }, uSeed: { value: 0 }, uFlick: { value: 0 }, uVig: { value: 0.3 } };
  const comp = mk(COMP, U); let defKey = '';
  let rt = null, rA = null, rB = null, rC = null, rD = null, rtKey = '';
  const sz = new THREE.Vector2();
  let rtW = 0, rtH = 0, rtS = -1;
  function targets(low, hq) { renderer.getDrawingBufferSize(sz); const w = Math.max(2, sz.x | 0), h = Math.max(2, sz.y | 0), samples = hq && !low && aa && renderer.capabilities.isWebGL2 ? 4 : 0, key = w + 'x' + h + 's' + samples;
    /* the games change their drawing size as the frame rate moves: the pictures are only made anew for a real change (a fifth or more), not every small step */
    if (key === rtKey || (rt && samples === rtS && Math.abs(w / rtW - 1) < 0.2 && Math.abs(h / rtH - 1) < 0.2 && !low === (rt.texture.type === THREE.HalfFloatType))) return; rtW = w; rtH = h; rtS = samples; rtKey = key; for (const r of [rt, rA, rB, rC, rD]) if (r) r.dispose();
    const dt = new THREE.DepthTexture(w, h); if (stencil) { dt.format = THREE.DepthStencilFormat; dt.type = THREE.UnsignedInt248Type; } else dt.type = THREE.UnsignedIntType;
    rt = new THREE.WebGLRenderTarget(w, h, { type: low ? THREE.UnsignedByteType : THREE.HalfFloatType, samples, depthBuffer: true, stencilBuffer: stencil, depthTexture: dt });
    const o = { type: THREE.HalfFloatType, depthBuffer: false }, w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2), w8 = Math.max(1, w >> 3), h8 = Math.max(1, h >> 3);
    rA = new THREE.WebGLRenderTarget(w4, h4, o); rB = new THREE.WebGLRenderTarget(w4, h4, o); rC = new THREE.WebGLRenderTarget(w8, h8, o); rD = new THREE.WebGLRenderTarget(w8, h8, o);
    for (const r of [rA, rB, rC, rD]) { r.texture.minFilter = r.texture.magFilter = THREE.LinearFilter; } U.res.value.set(w, h); }
  function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quad, quadCam); }
  function blurPair(a, b, w, h) { blur.uniforms.tSrc.value = a.texture; blur.uniforms.dir.value.set(1 / w, 0); pass(blur, b); blur.uniforms.tSrc.value = b.texture; blur.uniforms.dir.value.set(0, 1 / h); pass(blur, a); }
  /* on: which effects are compiled in ({ tilt, ao, bloom, flare, chroma, wave, rblur, film, heat, grade, vig, persp, aoN, aoS }). draw: draws the scene */
  function render(on, draw, cam) { const low = !!on.low; targets(low, !!on.hq);
    const key = Object.keys(on).filter((k) => on[k] && k !== 'low').map((k) => k + on[k]).join(',');
    if (key !== defKey) { defKey = key; const D = {}; if (on.tilt) D.TILT = 1; if (on.ao) { D.AO = 1; D.AO_N = on.aoN || 4; D.AO_S = on.aoS || 2; } if (on.bloom) D.BLOOM = 1; if (on.flare) D.FLARE = 1; if (on.chroma) D.CHROMA = 1; if (on.wave) D.WAVE = 1; if (on.rblur) D.RBLUR = 1; if (on.film) D.FILM = 1; if (on.heat) D.HEAT = 1; if (on.grade) D.GRADE = 1; if (on.vig) D.VIG = 1; if (on.persp) D.PERSP = 1; comp.defines = D; comp.needsUpdate = true; }
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); draw();
    if (on.tilt || on.bloom) { down.uniforms.tSrc.value = rt.texture; down.uniforms.texel.value.set(1 / rt.width, 1 / rt.height); pass(down, rA); blurPair(rA, rB, rA.width, rA.height);
      down.uniforms.tSrc.value = rA.texture; down.uniforms.texel.value.set(0.5 / rA.width, 0.5 / rA.height); pass(down, rC); blurPair(rC, rD, rC.width, rC.height); blurPair(rC, rD, rC.width, rC.height); }
    U.tCol.value = rt.texture; U.tDep.value = rt.depthTexture; U.tB1.value = rA.texture; U.tB2.value = rC.texture; U.near.value = cam.near; U.far.value = cam.far;
    pass(comp, was); }
  function dispose() { for (const r of [rt, rA, rB, rC, rD]) if (r) r.dispose(); rtKey = ''; comp.dispose(); down.dispose(); blur.dispose(); geo.dispose(); }
  return { render, U, GRADES, dispose };
}
export { GRADES };
