/* Camera & Cinematic Effects for every game (Dec 13 2026, Sean's brief). Each game keeps its own camera: it places the camera every
   frame as before, then hands it to CF.render, which adds the player's camera settings on top (follow smoothing, height, zoom,
   a brief tilt in huge moments, slow motion, a slow orbit on the end screen, framing for a big
   event, perspective) and draws the picture through the effects (post.js). The camera is left as it was drawn, so taps land where the
   player sees them; the game sets it afresh the next frame. Effects that are off cost nothing.
   Use: const CF = camFx(renderer); ... CF.render(scene, cam) instead of renderer.render; dt * CF.timeK(); shake * CF.shakeK();
   CF.view(cam) wherever a game turns a tap into a place or a place into the screen. */
import * as THREE from 'three';
import { createPost } from './post.js';
import { BUS } from './bus.js';
import { camSettings, onCamSettings, reducedMotion } from './settings.js';
import { isLite, onLite } from '../lite.js';

const V = () => new THREE.Vector3();
export function camFx(renderer) {
  let post = null; const pcam = new THREE.PerspectiveCamera(32, 1, 0.5, 600), hud = new Set();
  const fwd = V(), G = V(), sm = V(), smV = V(), off = V(), tmp = V(), tmp2 = V(), right = V(), up = V(), dirBias = V(), dirNow = V(), fp = V();
  let smOk = false, last = performance.now(), t = 0, lastG = V(), speed = 0;
  /* the event-driven state, each easing back to nothing */
  let act = 0, zoomNow = 1, chroma = 0, dutch = 0, dutchT = 0, dutchS = 1, slowT = 0, slowCd = 0, slowK = 1, orbitOn = false, orbitA = 0, orbitW = 0, dirT = 0, flick = 0, seed = 0;
  const waves = [], flares = [], heats = [];
  let focusPos = null, persp = false, pDelta = 0;
  const S = () => camSettings();
  onCamSettings(() => { smOk = false; });
  const lite = () => { try { return isLite(); } catch { return false; } };
  if (onLite) try { onLite(() => { smOk = false; }); } catch { /* ignore */ }
  const toUv = (x, y, z, cam, out) => { tmp.set(x, y, z).project(cam); out.x = tmp.x * 0.5 + 0.5; out.y = tmp.y * 0.5 + 0.5; out.z = tmp.z; return out; };
  /* what the game reported since the last frame */
  function events(cam, viewH) { const s = S(), rm = reducedMotion();
    for (const e of BUS.ev) { const k = e.kind === 'nuke' ? 6 : e.kind === 'crash' ? Math.min(3, e.k) : e.kind === 'zap' ? 0.8 : Math.max(0.2, e.k);
      if (e.kind === 'end') { orbitOn = true; continue; } if (e.kind === 'endclear') { orbitOn = false; continue; }
      const uv = e.has ? toUv(e.x, e.y + 0.4, e.z, cam, { x: 0.5, y: 0.5, z: 0 }) : { x: 0.5, y: 0.5, z: 0 }, onScr = uv.x > -0.1 && uv.x < 1.1 && uv.y > -0.1 && uv.y < 1.1;
      const near = e.has ? 1 / (1 + Math.hypot(e.x - G.x, e.z - G.z) / Math.max(4, viewH * 0.5)) : 1;
      act = Math.min(10, act + k * near);
      /* (no camera shake of its own here: the events used to add a jiggle on every hit, which made Sean dizzy, Dec 13 2026. The game's own shake still goes through the Shake slider, CF.shakeK) */
      if (onScr && k >= 1.1 && !rm) { waves.push({ x: uv.x, y: uv.y, r: 0, v: 0.35 + 0.12 * Math.min(4, k), s: Math.min(1, (k - 0.8) / 2.5) * near, t: 0 }); if (waves.length > 4) waves.shift(); }
      chroma = Math.min(1.6, chroma + 0.22 * k * near);
      if (onScr && (k >= 1.4 || e.kind === 'zap')) { flares.push({ x: uv.x, y: uv.y, s: Math.min(1.2, 0.35 * k) * near, t: 0 }); if (flares.length > 3) flares.shift(); }
      if (e.kind === 'boom' || e.kind === 'nuke') { heats.push({ x: e.x, y: e.y, z: e.z, k: Math.min(1.5, 0.5 + k * 0.3), life: 1.6 + k * 0.5 }); if (heats.length > 12) heats.shift(); }
      if (!rm && s.dutch && k >= 4 && dutchT <= 0) { dutchT = 1.4; dutchS = Math.random() < 0.5 ? -1 : 1; }
      if (!rm && s.slowmo && k >= 4.5 && slowCd <= 0) { slowT = 1.1; slowCd = 18; }
      if (s.director && k >= 2.2 && e.has && !rm) { dirBias.set(e.x - G.x, 0, e.z - G.z); const l = dirBias.length(), cap = viewH * 0.22; if (l > viewH * 0.15 && l < viewH * 1.4) { dirBias.multiplyScalar(Math.min(cap, l * 0.3) / l); dirT = 1.8; } } }
    BUS.ev.length = 0; }
  /* the camera: the game placed it; add the player's settings and the events */
  function rig(cam, dt) { const s = S(), rm = reducedMotion();
    cam.updateMatrixWorld(); fwd.set(0, 0, -1).applyQuaternion(cam.quaternion); const tt = fwd.y < -0.05 ? -cam.position.y / fwd.y : 60; G.copy(cam.position).addScaledVector(fwd, tt);
    if (!cam.isOrthographicCamera) { events(cam, 20); return cam; } /* (a game's own close-up camera: the events still count, the camera is the game's) */
    let viewH = cam.top - cam.bottom; const D = cam.position.distanceTo(G);
    events(cam, viewH);
    /* follow smoothing: a soft spring behind the game's own follow; a jump (new round, teleport) snaps */
    const sk = rm ? Math.max(0.5, s.smooth) : s.smooth;
    if (!smOk || sm.distanceTo(G) > viewH * 1.5 || sk <= 0.01) { sm.copy(G); smV.set(0, 0, 0); smOk = true; } else { const w = 2 / (0.05 + sk * 0.6), x = w * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x); tmp.copy(sm).sub(G); tmp2.copy(smV).addScaledVector(tmp, w).multiplyScalar(dt); smV.addScaledVector(tmp2, -w).multiplyScalar(ex); sm.copy(G).add(tmp.add(tmp2).multiplyScalar(ex)); }
    { const mv = lastG.distanceTo(G); speed += ((dt > 0 && mv < viewH * 0.5 ? mv / dt / Math.max(4, viewH) : 0) - speed) * Math.min(1, dt * 4); lastG.copy(G); } /* (a jump to a new place is not speed) */
    /* framing for a big event: lean the view toward it a little, then back */
    dirT -= dt; const dk = dirT > 0 ? Math.min(1, dirT / 0.4, (1.8 - dirT) / 0.5 + 0.0001) : 0; dirNow.lerp(tmp.copy(dirBias).multiplyScalar(Math.max(0, dk)), Math.min(1, dt * 3));
    off.copy(sm).sub(G).add(dirNow); const look = tmp2.copy(G).add(off);
    /* height (tilt up or down) and the end-screen orbit, both round the point looked at */
    if (orbitOn && s.orbit && !rm) orbitW = Math.min(1, orbitW + dt * 0.6); else orbitW = Math.max(0, orbitW - dt * 1.2);
    orbitA += dt * 0.22 * orbitW; if (orbitW <= 0) orbitA *= Math.max(0, 1 - dt * 3);
    tmp.copy(cam.position).sub(G); const el0 = Math.asin(Math.max(-1, Math.min(1, tmp.y / D))), az0 = Math.atan2(tmp.x, tmp.z), el = Math.max(0.35, Math.min(1.35, el0 + s.height * 0.3)), az = az0 + orbitA;
    cam.position.set(look.x + Math.sin(az) * Math.cos(el) * D, look.y + Math.sin(el) * D, look.z + Math.cos(az) * Math.cos(el) * D); cam.up.set(0, 1, 0); cam.lookAt(look);
    /* zoom: the player's own, plus a little wider when the action grows */
    act *= Math.exp(-dt * 0.45); const zw = s.dynZoom && !rm ? 1 + Math.min(0.28, act * 0.035) : 1; zoomNow += (zw - zoomNow) * Math.min(1, dt * (zw > zoomNow ? 0.9 : 0.5)); const zk = s.zoomK * zoomNow * (dirT > 0 ? 1.04 : 1);
    if (Math.abs(zk - 1) > 1e-4) { cam.left *= zk; cam.right *= zk; cam.top *= zk; cam.bottom *= zk; cam.updateProjectionMatrix(); } viewH = cam.top - cam.bottom;
    /* a brief tilt of the horizon in the biggest moments */
    dutchT -= dt; const dw = dutchT > 0 ? Math.sin(Math.min(1, (1.4 - dutchT) / 0.35) * Math.PI / 2) * Math.min(1, dutchT / 0.6) : 0; dutch += (dutchS * 0.06 * dw - dutch) * Math.min(1, dt * 6); if (Math.abs(dutch) > 1e-4) cam.rotateZ(dutch);
    cam.updateMatrixWorld(); return cam; }
  /* the perspective camera standing in for the game's: same place, same view height round the point looked at */
  function perspOf(cam) { const h = (cam.top - cam.bottom) / 2, fov = 32, d = h / Math.tan(fov * Math.PI / 360); pcam.fov = fov; pcam.aspect = (cam.right - cam.left) / (cam.top - cam.bottom || 1);
    fwd.set(0, 0, -1).applyQuaternion(cam.quaternion); const tt = fwd.y < -0.05 ? -cam.position.y / fwd.y : 60; tmp.copy(cam.position).addScaledVector(fwd, tt);
    right.set(1, 0, 0).applyQuaternion(cam.quaternion); up.set(0, 1, 0).applyQuaternion(cam.quaternion); tmp.addScaledVector(right, (cam.left + cam.right) / 2).addScaledVector(up, (cam.top + cam.bottom) / 2);
    pDelta = d - cam.position.distanceTo(tmp); pcam.position.copy(tmp).addScaledVector(fwd, -d); pcam.quaternion.copy(cam.quaternion); pcam.near = Math.max(0.5, d * 0.08); pcam.far = d + cam.far; pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(); return pcam; }
  /* the effects compiled in, from the settings and how busy the screen is */
  function wants(s, viewCam) { const rm = reducedMotion(), lo = s.quality === 'low' || (s.quality === 'auto' && lite());
    const on = { tilt: s.mini && s.miniK > 0.01, ao: s.ao && s.aoK > 0.01 && !lo, bloom: s.bloom && s.bloomK > 0.01, flare: s.flare && s.flareK > 0.01, chroma: s.chroma && s.chromaK > 0.01 && !rm, wave: s.wave && s.waveK > 0.01 && !rm, rblur: s.rblur && s.rblurK > 0.01 && !rm, film: s.film && s.filmK > 0.01, heat: s.heat && s.heatK > 0.01 && !rm, grade: s.grade !== 'none' && (s.gradeK > 0.01 || s.mini), vig: s.vig && s.vigK > 0.01, persp: !!viewCam.isPerspectiveCamera, low: lo, hq: s.quality === 'high' };
    if (on.ao) { on.aoN = on.hq ? 6 : 4; on.aoS = on.hq ? 3 : 1; } /* (HIGH: smoother edges and fuller shadows; AUTO stays light) */
    return on; }
  const anyOn = (on) => on.tilt || on.ao || on.bloom || on.flare || on.chroma || on.wave || on.rblur || on.film || on.heat || on.grade || on.vig;
  /* draw a frame */
  /* the camera for this frame, worked out once: the game may ask for it to cull the town before it draws (CF.cam) */
  let rigged = null, rigCam = null, rigView = null, fdt = 0;
  function camOf(cam0) { if (rigged === cam0 && rigView) return rigView; const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; fdt = dt;
    slowCd -= dt; if (slowT > 0) { slowT -= dt; slowK += (0.35 - slowK) * Math.min(1, dt * 10); } else slowK += (1 - slowK) * Math.min(1, dt * 4);
    const s0 = S(); /* nothing to add to the game's own camera (CLASSIC): leave it exactly as the game placed it */
    if (s0.smooth <= 0.01 && !s0.height && s0.zoomK === 1 && !s0.orbit && !s0.dynZoom && !s0.director && !s0.dutch && s0.proj !== 'persp' && !s0.wave && !s0.chroma && !s0.flare && !s0.heat && !s0.slowmo && !waves.length && !flares.length) { BUS.ev.length = 0; rigCam = cam0; rigView = cam0; persp = false; rigged = cam0; smOk = false; return cam0; }
    rigCam = rig(cam0, dt); persp = S().proj === 'persp' && rigCam.isOrthographicCamera; rigView = persp ? perspOf(rigCam) : rigCam; rigged = cam0; return rigView; }
  function render(scene, cam0) { if (typeof window !== 'undefined' && window.__cineHold) return; /* an ending film is playing on top (cine/ending.js): the game is not drawn under it */ const view = camOf(cam0), cam = rigCam, dt = fdt; rigged = null; const s = S();
    const on = wants(s, view), info = renderer.info, keepReset = info.autoReset;
    const hv = []; for (const o of hud) { hv.push(o.visible); o.visible = false; } /* (the world's own markers are drawn after the effects, sharp) */
    const fog = persp && scene.fog && scene.fog.isFog ? scene.fog : null; if (fog) { fog.near += pDelta; fog.far += pDelta; } /* (the fog is set by distance from the flat camera: the 3D one stands elsewhere) */
    if (!anyOn(on)) { renderer.render(scene, view); } else {
      if (!post) post = createPost(renderer); const U = post.U, viewH = cam.isOrthographicCamera ? cam.top - cam.bottom : 20, rm = reducedMotion();
      info.autoReset = false; info.reset();
      /* where to focus: the player, or the middle of the view */
      view.updateMatrixWorld(); fp.copy(focusPos || G); fp.applyMatrix4(view.matrixWorldInverse); U.focusZ.value = -fp.z;
      /* the sharp area never gets smaller than a street round you, however close the camera, and close up the blur is gentler: the
         characters stay crisp (Dec 13 2026, Sean: "this blur on the subjects should be WAY less") */
      const fw = 0.1 + s.focusW * 0.34; U.band.value = Math.max(viewH * fw, 3 + s.focusW * 5) * (persp ? 0.85 : 1); U.fade.value = Math.max(viewH * (0.25 + s.focusW * 0.25), 4); U.miniK.value = Math.min(1, s.miniK * (0.35 + 0.65 * Math.min(1, Math.max(0, (viewH - 6) / 14))));
      U.aoK.value = s.aoK * 0.85; U.aoR.value = Math.max(2, Math.min(14, 0.32 / viewH * U.res.value.y)); U.aoRange.value = Math.max(0.05, viewH * 0.012);
      U.bloomK.value = s.bloomK * 1.4; U.bloomT.value = 0.8; /* (only real lights and fire glow: pale zombies and white walls no longer go soft) */ U.uTime.value = t;
      chroma *= Math.exp(-dt * 3.2); U.uChroma.value = Math.min(1.2, chroma) * s.chromaK * 1.4 + (s.grade === 'arcade' ? 0.06 : 0);
      U.uRBlur.value = Math.max(0, Math.min(1, (speed - 0.35) * 1.2)) * s.rblurK; U.uRCenter.value.set(0.5, 0.5);
      for (let i = 0; i < 4; i++) { const w = waves[i], u = U.uWave.value[i]; if (w) { w.t += dt; w.r = w.t * w.v; const f = Math.max(0, 1 - w.t / 1.1); u.set(w.x, w.y, w.r, w.s * f * s.waveK * 1.6); } else u.set(0, 0, 0, 0); }
      for (let i = waves.length - 1; i >= 0; i--) if (waves[i].t > 1.1) waves.splice(i, 1);
      { let n = 0; const H = U.uHeat.value; for (let i = heats.length - 1; i >= 0; i--) { const h = heats[i]; h.life -= dt; if (h.life <= 0) { heats.splice(i, 1); continue; } }
        const cand = []; for (const h of heats) cand.push([h.x, h.y, h.z, h.k * Math.min(1, h.life)]); for (const L of BUS.fires) for (const f of L) if (cand.length < 40) cand.push([f.pos.x, f.pos.y, f.pos.z, Math.min(1.2, 0.45 + f.size * 0.35)]);
        const uv = { x: 0, y: 0, z: 0 }; for (const c of cand) { if (n >= 6) break; toUv(c[0], c[1] + 0.3, c[2], view, uv); if (uv.x < -0.05 || uv.x > 1.05 || uv.y < -0.05 || uv.y > 1.1) continue; H[n++].set(uv.x, uv.y, Math.max(0.012, 0.6 / viewH), c[3]); }
        for (; n < 6; n++) H[n].set(0, 0, 0, 0); U.heatK.value = s.heatK; }
      { const F = U.uFlare.value; F[0].set(-0.08, 1.12, 0, on.flare && !rm ? 0.3 * s.flareK : 0); /* the sun, up off the top left */
        for (let i = flares.length - 1; i >= 0; i--) { const f = flares[i]; f.t += dt; if (f.t > 0.9) flares.splice(i, 1); }
        for (let i = 1; i < 4; i++) { const f = flares[i - 1]; if (f) F[i].set(f.x, f.y, 0, f.s * s.flareK * Math.max(0, 1 - f.t / 0.9) * 1.6); else F[i].set(0, 0, 0, 0); } }
      { const g = post.GRADES[s.grade] || post.GRADES.mini, k = s.grade === 'none' ? (s.mini ? 0.5 * s.miniK : 0) : s.gradeK; U.uSat.value = 1 + (g[0] - 1) * k; U.uCon.value = 1 + (g[1] - 1) * k; U.uTint.value.set(1 + (g[2][0] - 1) * k, 1 + (g[2][1] - 1) * k, 1 + (g[2][2] - 1) * k); U.uLift.value = g[3] * k; }
      if (on.film) { if (Math.random() < dt * 9) seed = Math.random(); flick += ((Math.random() - 0.5) * 0.1 - flick) * Math.min(1, dt * 12); U.uSeed.value = seed; U.uFlick.value = rm ? 0 : flick; U.uFilm.value = s.filmK; }
      U.uVig.value = s.vigK * 0.85 + (s.film ? s.filmK * 0.25 : 0);
      post.render(on, () => renderer.render(scene, view), view); }
    if (hud.size) { const ac = renderer.autoClear; renderer.autoClear = false; info.autoReset = false; let i = 0; for (const o of hud) { o.visible = hv[i++]; if (o.parent && o.visible) renderer.render(o, view); } renderer.autoClear = ac; }
    if (fog) { fog.near -= pDelta; fog.far -= pDelta; } info.autoReset = keepReset; /* (the games read the draw count to pick how detailed the crowd is: it still counts the whole frame) */
    return view; }
  return {
    render, cam: camOf,
    /* slow motion: multiply the game's dt by this (1 almost always) */
    timeK: () => slowK,
    /* every game's own shake goes through the player's shake setting */
    shakeK: () => (reducedMotion() ? 0 : S().shake),
    /* the camera the player sees: for taps, markers and culling */
    view: (cam) => (persp && cam && cam.isOrthographicCamera ? pcam : cam),
    /* what to keep sharp: the player (a Vector3 that moves with it) */
    focus: (p) => { focusPos = p || null; },
    /* a marker drawn over the effects, never blurred (a beacon, an arrow on the ground) */
    hud: (o) => { if (o) hud.add(o); return o; }, unhud: (o) => hud.delete(o),
    get settings() { return camSettings(); },
  };
}
