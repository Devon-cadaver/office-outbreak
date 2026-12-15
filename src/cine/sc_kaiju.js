/* Kaiju Madness's film: 07 Fight Night. The game's own kaiju (cartoon finish and all), its town and people, the way its buildings
   break; see director.js. */
import * as THREE from 'three';
import { V, rnd, span, ease, clamp } from './kit.js';

const DUSK = [[0, '#141030'], [0.32, '#4a2a62'], [0.47, '#d8765a'], [0.54, '#ffc27a'], [1, '#2a2a2a']];

export default {
  /* ---------- 07 FIGHT NIGHT (re-shot Dec 14 to Sean's brief: Scorchback versus Mike Ferguson, "put the ring inside of the big city",
     "better animation, like they're getting into the ring", and Mike "grabbed [him] once we're in the ring, and they spin him around
     and throws him, and then show it taking out buildings", "just like we have in the game"). A square of the big city roped off as
     a ring at dusk: light towers, a billboard, the town round it. The two giants come down the avenue from either end and step in
     over the ropes. The tiny referee rings the bell and runs. Scorchback charges, misses, and bounces off the ropes into Mike's
     boot. Mike takes him by the tail: the game's own Spin & Throw, five turns, faster and faster, the crowd ducking as he goes over.
     The song (Tatsumaki Justice from its start, Sean, Dec 14 2026; Stomp the Block before) drops out at 13.3 s and comes back in full at 15.6 s: that is the first building he goes through (so the spin is 3.9 s, was 5.3) ---------- */
  fight(K) {
    const PI = Math.PI, sh = K.sh, RX = 7.5, RZ = -7.5, HR = 4.2, FY = 0.45; /* the ring: its middle, half its side, the height of the mat */
    const TG = 10.2, TL = 10.75, TS = 11.2, TR = 15.06, TF = 2.5, TE = TR + TF, HAND = 2.7, R1 = 1.45, HALF = 2.0, ZL = -10.6, X1 = -21.3; /* the grab, the lift, the spin, the let-go, the flight and where it ends */
    const W0 = 1.6, W1 = (PI * 10 - W0 * (TR - TS)) * 2.5 / (TR - TS), angAt = (t) => { const D = TR - TS, k = clamp((t - TS) / D); return -PI / 2 - W0 * D * k - W1 * D / 2.5 * k ** 2.5; }; /* five turns, speeding up, let go heading west, into the city */
    K.sky(DUSK); K.fog(0x5a3a5a, 80, 250); K.light({ sky: 0xe8d8ff, ground: 0x4a3a40, hemi: 1.75, sun: 0xffc890, sunK: 1.3, at: [-8, 10, 9] });
    K.ground(0x3a4a3a, 500, 500, -0.5); const solid = []; for (const cx of [5, 6, 8, 9, 10, 11, 12, 13]) for (const cy of [5, 6]) solid.push([cx, cy]); /* the two rows he is thrown through: all buildings */
    const city = K.town({ cols: 29, rows: 19, seed: 61, rows0: [9, 4, 14], cols0: [14, 7, 21], solid }); const fx = K.fires(); if (city.detail && city.detail.sky) city.detail.sky(false, false);
    /* the avenue is theirs to walk down; the square (lots cleared and paved) is the ring's */
    const inSq = (x, z) => x > 1.5 && x < 13.5 && z > -13.5 && z < -1.5, inRow = (x, z) => x > -28.6 && x < -1.6 && z > -13.4 && z < -7.6;
    for (const p of city.props) if (Math.abs(p.z) < 1.45 || inSq(p.x, p.z)) p.g.visible = false; K.clear(-44, 44, -1.45, 1.45); K.clear(1.4, 13.6, -13.6, -1.4); K.clear(-28.6, -1.6, -13.4, -7.6); for (const b of city.blds) if (inSq(b.pos.x, b.pos.z)) K.hide(b);
    const marks = (city.hazards || []).filter((hz) => hz.parts && inRow(hz.pos.x, hz.pos.z)); for (const hz of city.hazards || []) if (hz.parts && inSq(hz.pos.x, hz.pos.z)) for (const m of hz.parts) m.visible = false; /* (a landmark is not one of the town's buildings: a fairground ride in the ring, a gas station in his way) */
    K.box(12, 0.12, 12, 0x8a8f98, RX, 0.045, RZ); K.paint(1, 1, (x, w, h) => { x.fillStyle = '#7a8088'; x.fillRect(0, 0, w, h); x.fillStyle = '#a2a8b0'; x.fillRect(2, 2, w - 4, h - 4); }, { rep: [12, 12], lit: true, flat: true, at: [RX, 0.108, RZ], px: 64 });
    /* the ring: apron, mat, four posts with their corner pads, three ropes a side that bend and twang */
    const ring = K.group(RX, 0, RZ); K.box(9.1, FY - 0.1, 9.1, 0x1e2a5a, 0, 0.1 + (FY - 0.1) / 2, 0, ring); K.box(9.3, 0.06, 9.3, 0xd8dce4, 0, FY - 0.04, 0, ring);
    K.paint(8.9, 8.9, (x, w, h) => { x.fillStyle = '#ece6d6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c8281e'; x.lineWidth = w * 0.02; x.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92); x.beginPath(); x.arc(w / 2, h / 2, w * 0.2, 0, 7); x.fillStyle = '#1e2a5a'; x.fill(); x.lineWidth = w * 0.014; x.strokeStyle = '#ffd24a'; x.stroke();
      x.fillStyle = '#ffd24a'; x.font = '900 ' + w * 0.08 + 'px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FIGHT', w / 2, h * 0.455); x.fillText('NIGHT', w / 2, h * 0.548); }, { lit: true, flat: true, at: [0, FY + 0.006, 0], par: ring, px: 56 });
    for (const [sx, sz, c] of [[1, 1, 0xc8281e], [-1, 1, 0x2a5ac8], [1, -1, 0xc8281e], [-1, -1, 0x2a5ac8]]) { K.cyl(0.3, 2.2, 0.3, 0xd8dce4, sx * HR, FY + 1.1, sz * HR, ring); for (const y of [0.62, 1.2, 1.78]) K.box(0.5, 0.26, 0.5, c, sx * (HR - 0.12), FY + y, sz * (HR - 0.12), ring); }
    const ROPE = [0.62, 1.2, 1.78], RC3 = [0xc8281e, 0xf4f4f4, 0x2a5ac8], sides = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([nx, nz]) => ({ nx, nz, d: 0, v: 0, dip: 0, at: 0, segs: ROPE.map((y, i) => [0, 1].map(() => K.box(1, 0.07, 0.07, RC3[i], 0, FY + y, 0, ring))) })); /* south, north, east, west */
    const ropes = (dt) => { for (const s of sides) { s.v += (-s.d * 110 - s.v * 5) * dt; s.d += s.v * dt; const tx = -s.nz, tz = s.nx;
      s.segs.forEach((pair, i) => { const y0 = FY + ROPE[i], mx = s.nx * (HR + s.d) + tx * s.at, mz = s.nz * (HR + s.d) + tz * s.at, dy = -s.dip * (i + 1) / 3 * (ROPE[i] - 0.25);
        pair.forEach((m, j) => { const e = j ? 1 : -1, ax = s.nx * HR + tx * HR * e, az = s.nz * HR + tz * HR * e, dx = mx - ax, dz = mz - az, hz = Math.hypot(dx, dz); m.position.set((ax + mx) / 2, y0 + dy / 2, (az + mz) / 2); m.scale.x = Math.hypot(hz, dy); m.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(dy, hz), 'YZX'); }); }); } };
    const twang = (i, v, at) => { sides[i].v += v; if (at != null) sides[i].at = at; };
    /* four light towers and their shafts of light, a lamp over the mat, the billboard */
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = RX + sx * 5.75, z = RZ + sz * 5.75; K.cyl(0.16, 6, 0.16, 0x3a3a44, x, 3, z); const hd = K.group(x, 6.15, z); hd.rotation.y = Math.atan2(-sx, -sz); K.box(1.3, 0.7, 0.25, 0x2a2a30, 0, 0, 0, hd);
      for (const lx of [-0.4, 0, 0.4]) for (const ly of [-0.17, 0.17]) K.box(0.3, 0.26, 0.06, 0xfff4c8, lx, ly, 0.14, hd, { basic: true });
      if (!K.lite) { const a = V(x, 6.1, z), b = V(RX + sx * 1.2, FY, RZ + sz * 1.2), cone = K.cone(6.4, a.distanceTo(b), 6.4, 0xfff0c0, 0, 0, 0, undefined, { basic: true, op: 0.055 }); cone.position.copy(a).add(b).multiplyScalar(0.5); cone.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize()); } }
    K.lamp(0xfff0d0, 10, 17, RX, 5.6, RZ);
    for (const sx of [-2.9, 2.9]) K.cyl(0.2, 4.8, 0.2, 0x3a3a44, RX + sx, 2.4, RZ - 6.4); K.box(7.3, 2.4, 0.16, 0x1a1a22, RX, 5.8, RZ - 6.4);
    K.paint(7.0, 2.1, (x, w, h) => { x.fillStyle = '#14102a'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8281e'; x.fillRect(0, 0, w, h * 0.07); x.fillRect(0, h * 0.93, w, h * 0.07); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffd24a'; x.font = '900 ' + h * 0.4 + 'px system-ui, sans-serif'; x.fillText('FIGHT NIGHT', w / 2, h * 0.36, w * 0.94);
      x.fillStyle = '#ffffff'; x.font = '900 ' + h * 0.2 + 'px system-ui, sans-serif'; x.fillText('SCORCHBACK  vs  MIKE FERGUSON', w / 2, h * 0.72, w * 0.94); }, { at: [RX, 5.8, RZ - 6.31], px: 72 });
    /* the timekeeper's table and bell */
    K.box(0.8, 0.42, 0.5, 0x6a4a2a, RX + 5.3, 0.31, RZ + 5.35); const bell = K.group(RX + 5.3, 0.62, RZ + 5.35); K.ball(0.34, 0.3, 0.34, 0xffd24a, 0, 0, 0, bell); K.person('suit', { at: V(RX + 5.3, 0.1, RZ + 5.75), s: 0.3 }).rotation.y = PI;
    /* the town round the ring (two gaps in the front row where the giants step in) */
    const NF = K.lite || K.rm ? 30 : 66, fans = [], aisle = (x) => Math.abs(x - 10.0) < 1.3 || Math.abs(x - 4.9) < 1.3;
    for (let i = 0; fans.length < NF && i < 600; i++) { const sd = i % 4, a = rnd(-5.5, 5.5), d = rnd(4.95, 5.8); let x, z; if (sd === 0) { x = RX + a; z = RZ + rnd(4.95, 5.95); if (aisle(x) || (x > RX + 4.6 && z > RZ + 4.9)) continue; } else if (sd === 1) { x = RX + a; z = RZ - d; } else { x = RX + (sd === 2 ? d : -d); z = RZ + a; }
      if (Math.abs(x - RX - 5.3) < 0.7 && Math.abs(z - RZ - 5.5) < 0.8) continue; if (fans.some((f) => Math.hypot(f.position.x - x, f.position.z - z) < 0.42)) continue; const p = K.person(undefined, { at: V(x, 0.1, z), s: 0.3 }); p.rotation.y = Math.atan2(RX - x, RZ - z); p.userData.ph = rnd(0, 6); p.userData.ang = Math.atan2(z - RZ, x - RX); fans.push(p); }
    /* the two giants (Kaiju Madness's own) and the referee */
    const A = K.kaiju('godzilly', { h: 4.4 }), B = K.kaiju('mike', { h: 4.1 }); const ref = K.person('worker', { at: V(RX + 0.3, FY, RZ + 1.7), s: 0.42, skin: { outfit: { shirt: 0xffffff, pants: 0x16161c, hair: 0x2a2a2a, tie: 0x16161c } } }); let refArm = 0; K.pose(ref, (u) => { if (u.armR) u.armR.rotation.x = refArm; });
    /* where each stands and which way it faces, second by second: [t, x, z, facing, ease] */
    const TA = [[0, 24, 0, -PI / 2], [2.3, 10.1, 0, -PI / 2], [2.75, 10.1, -2.5, -PI], [3.25, 9.9, -5.4, -PI], [3.6, 9.9, -5.4, -0.55, 'io'], [4.5, 9.9, -5.4, -0.55], [5.3, 10.0, -7.5, -PI / 2, 'io'], [7.8, 10.0, -7.5, -PI / 2], [8.5, 9.1, -8.3, -1.1, 'io'], [9.05, 4.3, -6.9, -1.25, 'in'], [9.45, 6.6, -7.9, -1.25, 'out'], [9.95, 7.5, -9.2, -PI, 'out'], [99, 7.5, -9.2, -PI]];
    const TB = [[0, -16, 0, PI / 2], [3.4, -4.6, 0, PI / 2], [5.2, 4.9, 0, PI / 2], [5.6, 4.9, -2.5, PI], [6.1, 5.1, -5.4, PI], [6.4, 5.1, -5.4, 0.5, 'io'], [6.95, 5.1, -5.4, 0.5], [7.6, 5.0, -7.5, PI / 2, 'io'], [7.8, 5.0, -7.5, PI / 2], [8.5, 5.9, -6.7, 2.03, 'io'], [8.95, 6.4, -5.6, 2.6, 'io'], [9.05, 6.4, -5.6, 4.16], [9.45, 6.4, -5.7, 3.1], [9.6, 6.4, -5.7, PI], [10.15, 7.5, -7.45, PI, 'io'], [99, 7.5, -7.45, PI]];
    const trk = (keys, t) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], k = span(t, a[0], b[0], ease[b[4] || 'lin']); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * span(t, a[0], b[0])]; };
    const hop = (t, a, b) => (t < a ? 0 : t < b ? FY * span(t, a, b, ease.lin) + Math.sin(PI * span(t, a, b, ease.lin)) * 0.8 : FY);
    const walk = (R, x, z, yaw, dt, hgt) => { const g = R.g, dx = x - g.position.x, dz = z - g.position.z, sp = Math.hypot(dx, dz) / Math.max(dt, 1e-3), fwd = dx * Math.sin(yaw) + dz * Math.cos(yaw) < -0.001 ? -1 : 1; g.position.x = x; g.position.z = z; g.rotation.set(0, yaw, 0); R.move += (clamp(sp / (hgt * 0.62), 0, 1.5) * fwd - R.move) * Math.min(1, dt * 9); };
    A.g.position.set(24, 0, 0); B.g.position.set(-16, 0, 0);
    /* the throw: the wreckage he leaves, the stars round his head at the end */
    const X = V(), Y = V(), Z = V(), U = V(), T = V(), UP = V(0, 1, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), c = V(RX, HAND, -10.95), L = V(), P = V(), wrecks = []; let turns = 0, lastCr = -9, lastW = 0, landed = false, step = 0;
    const REST = new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(V(0.95, 0, 0.3).normalize(), V(0.3, 0, -0.95).normalize(), V(0, 1, 0)));
    const stars = [0, 1, 2, 3].map(() => { const s = K.paint(0.5, 0.5, (x, w, h) => { x.fillStyle = '#ffe24a'; x.strokeStyle = '#c88a1a'; x.lineWidth = w * 0.05; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = (i % 2 ? 0.2 : 0.46) * w; x.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); }, { clear: true, double: true, px: 96 }); s.visible = false; return s; });
    const smash = (b, t) => { const p = b.pos; K.tear(b, null, { collapse: true, now: true, from: V(p.x + 3, 1, ZL), power: 1.7 }); wrecks.push(p.clone()); fx.puff('smoke', V(p.x, 0.8, p.z), 1.2 + b.h * 0.15); for (let i = 0; i < 5; i++) fx.dust(V(p.x + rnd(-0.8, 0.8), 0, p.z + rnd(-0.8, 0.8)), 0.9 + b.h * 0.12, rnd(-4, -1.5), rnd(-1.5, 1.5)); fx.sparks(V(p.x, Math.min(2, b.h * 0.5), p.z), 5, { speed: 4, up: 3, life: 0.45 });
      K.shake(0.55); if (t - lastCr > 0.1) { lastCr = t; K.snd.game('crunch', b.h > 3); if (wrecks.length === 1 || b.h > 4) K.snd.game('boom'); } };
    const mouthAt = (R) => (R.rig.mouth ? R.rig.mouth.getWorldPosition(V()) : R.g.position.clone().setY(3.4));
    const ev = [[0.3, () => K.snd.game('whoop')], [3.25, () => { K.snd.game('stomp'); K.shake(0.7); twang(0, 7, -2.5); for (let i = 0; i < 6; i++) fx.dust(V(9.9 + rnd(-0.8, 0.8), FY, -5.4 + rnd(-0.6, 0.6)), 0.8, rnd(-2, 2), rnd(-2, 2)); }],
      [3.55, () => { A.rig.act('cast'); K.snd.game('roar'); K.say(A.g, 'kaiju', 3, { node: A.head || A.g, amt: 0.3 }); }], [4.3, () => K.snd.game('whoop')],
      [6.1, () => { K.snd.game('stomp'); K.shake(0.55); twang(0, 6, 2.4); for (let i = 0; i < 5; i++) fx.dust(V(5.1 + rnd(-0.7, 0.7), FY, -5.4 + rnd(-0.6, 0.6)), 0.7, rnd(-2, 2), rnd(-2, 2)); }], [6.25, () => { B.rig.act('win'); K.snd.game('whoop'); K.say(B.g, 'man', 2, { shout: true, pitch: 0.6, node: B.head || B.g, amt: 0.2 }); }],
      [6.8, () => { A.rig.act('cast'); K.snd.game('roar'); }], [7.45, () => { K.snd.fx.bell(1); }], [7.68, () => { K.snd.fx.bell(1, 1400); K.snd.game('whoop'); }], [8.55, () => { A.rig.act('hit'); K.snd.game('roar'); }], [8.8, () => K.snd.game('whoosh')],
      [9.05, () => { K.snd.fx.boing(1); K.shake(0.35); twang(3, 9, -0.6); }], [9.22, () => B.rig.act('kick')], [9.45, () => { K.snd.game('hit'); K.snd.fx.bonk(); K.shake(0.55); K.flash(0.12); fx.sparks(V(6.6, 2.4, -7.5), 10, { speed: 5, up: 3, life: 0.4 }); A.rig.act('hit'); }],
      [10.0, () => K.say(A.g, 'kaiju', 1, { node: A.head || A.g, slow: 1.3 })], [TG, () => { B.rig.act('grab'); K.snd.fx.squeak(0.8); }], [TL, () => { A.rig.act('cast'); K.snd.game('whoosh'); K.say(A.g, 'kaiju', 2, { node: A.head || A.g, amt: 0.3 }); }],
      [TR, () => { K.snd.game('whoosh'); K.snd.fx.whistleFall(0.9); K.shake(0.3); }], [TE, () => { K.snd.game('boom'); K.snd.game('stomp'); K.shake(1); K.flash(0.18); for (let i = 0; i < 14; i++) fx.dust(V(X1 + rnd(-1.6, 1.6), 0, ZL + rnd(-1.6, 1.6)), 1.4, rnd(-3, 3), rnd(-3, 3)); fx.puff('smoke', V(X1, 0.8, ZL), 2.2); }],
      [TE + 0.7, () => K.say(A.g, 'kaiju', 2, { node: A.head || A.g, slow: 1.5 })], [TE + 1.05, () => { K.snd.fx.bell(1); B.rig.act('win'); K.snd.game('whoop'); }], [TE + 1.3, () => K.snd.fx.bell(1, 1400)], [TE + 1.55, () => K.snd.fx.bell(1)], [TE + 2.5, () => { B.rig.act('win'); K.snd.game('whoop'); }]];
    for (let t = 0.25; t < 2.7; t += 0.44) ev.push([t, () => { K.snd.game('stomp'); K.shake(0.2); }]); for (let t = 3.5; t < 5.6; t += 0.4) ev.push([t, () => K.shake(0.12)]); ev.sort((a, b) => a[0] - b[0]);
    return { dur: 22.5, logo: { at: 19.9, style: 'stomp' },
      shots: [
        sh(0, [RX - 1, 0.5, -3], [24, 44, 60], [RX, 1, -5], [18, 38, 32], 28), /* the big city at dusk, the ring lit in its square, the two of them coming down the avenue */
        sh(2.3, [10.0, 2.0, -4.0], [-24, 27, 16], [9.9, 2.3, -5.2], [-15, 29, 13.5], 28), /* Scorchback over the ropes, the landing, the roar */
        { at: 4.5, fov0: 28, pos: (tt, k) => { L.set(clamp(B.g.position.x + 1.4, -2, 5.6), 2.0, Math.min(-1.6, B.g.position.z - 1.6)); return P.set(...K.iso(L.x, L.y, L.z, 26 - 12 * k, 30, 16 - 2 * k)); }, look: () => L }, /* Mike Ferguson down the avenue and in */
        sh(7.0, [RX + 0.2, 0.9, RZ + 1.2], [20, 30, 11.5], [RX + 0.2, 0.9, RZ + 1.2], [14, 32, 10], 28), /* the referee between them: the bell */
        sh(7.9, [RX - 0.3, 1.6, RZ], [32, 40, 20], [RX - 0.6, 1.7, RZ], [23, 42, 18], 28), /* the charge, the ropes, the boot */
        sh(10.1, [RX, 2.2, RZ - 0.6], [-30, 30, 14], [RX, 2.4, RZ], [-16, 36, 15.5], 28), /* by the tail, and up */
        { at: 12.5, fov0: 28, pos: (tt, k) => { L.set(RX, 2.2, RZ); return P.set(...K.iso(RX, 2.2, RZ, 16 + 34 * k, 50, 20)); }, look: () => L }, /* round and round */
        sh(14.8, [RX, 1.5, RZ], [38, 66, 25], [RX, 1.5, RZ], [28, 70, 21], 28), /* from right above: the crowd ducks as he goes over */
        { at: TR, fov0: 30, pos: (tt, k) => { L.set(c.x - 2 + 2 * k, 1.4, ZL + 0.3); return P.set(...K.iso(L.x, L.y, L.z, -4 - 10 * k, 72 - 8 * k, 27 - 3 * k)); }, look: () => L }, /* through the city, from right above */
        sh(TE + 0.06, [X1 + 0.6, 0.9, ZL], [16, 56, 14], [X1 + 0.3, 0.9, ZL], [8, 60, 11.5], 28), /* flat out on the far avenue, the hole he made behind him */
        sh(TE + 1.05, [RX, 2.2, RZ], [22, 34, 17], [RX - 10, 1, RZ - 1], [12, 47, 60], 28, { e: 'out' }), /* the winner, and the hole in the city */
      ],
      ev,
      update(t, dt) {
        ropes(dt); const a = angAt(t);
        /* Scorchback: down the avenue, over the ropes, the charge, the ropes, the boot; then he is Mike's to swing */
        if (t < TL) { const [x, z, yaw] = trk(TA, t); walk(A, x, z, yaw, dt, 4.4); A.g.position.y = hop(t, 2.75, 3.25); if (t > 2.75 && t < 3.25) { sides[0].at = -2.5; sides[0].dip = Math.sin(PI * span(t, 2.75, 3.25, ease.lin)); } else if (t < 5) sides[0].dip *= 0.8;
          if (t > 3.6 && t < 4.3 && Math.random() < dt * 22) fx.puff('flame', mouthAt(A), 0.55); if (t > 9.05 && t < 9.2) sides[3].d = Math.max(sides[3].d, 0.7 * span(t, 9.05, 9.2)); if (t > 9.95) { A.g.rotation.z = Math.sin(t * 9) * 0.07; A.move = 0; } }
        else if (t < TR) { const k = span(t, TL, TS), ph = t < TS ? PI / 2 + (-0.42 - PI / 2) * k : -0.42 + 0.52 * span(t, TS, TS + 3.2), rho = k * PI / 2, dist = 1.75 + (R1 - 1.75) * k, y = FY + (HAND - FY) * k; U.set(Math.cos(a), 0, Math.sin(a)); T.set(Math.sin(a), 0, -Math.cos(a)); /* (T: the way he is moving; he goes round clockwise seen from above) */
          Y.copy(U).multiplyScalar(Math.cos(ph)).addScaledVector(UP, Math.sin(ph)); Z.copy(U).multiplyScalar(Math.sin(ph) * Math.cos(rho)).addScaledVector(UP, -Math.cos(ph) * Math.cos(rho)).addScaledVector(T, Math.sin(rho)); X.crossVectors(Y, Z); A.g.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z));
          A.g.position.set(B.g.position.x + U.x * dist, y, B.g.position.z + U.z * dist); A.rig.shadow.visible = false; A.move = 0.9; if (!A.rig.acting) A.rig.act(Math.random() < 0.5 ? 'hit' : 'cast');
          const n = Math.floor((-PI / 2 - a) / (PI * 2)); if (n > turns) { turns = n; K.snd.game('whoosh'); K.shake(0.12 + 0.05 * n); } }
        else if (t < TE) { const k = (t - TR) / TF, q = 1 - k; c.set(RX + (X1 - RX) * (1 - q ** 1.6), 2.9 - 0.5 * k - 1.6 * span(k, 0.8, 1, ease.in), -10.95 + (ZL + 10.95) * Math.min(1, k * 3));
          M4.makeBasis(V(0, 1, 0), V(0, 0, -1), V(-1, 0, 0)); A.g.quaternion.setFromRotationMatrix(M4).premultiply(Q.setFromAxisAngle(UP, 10.5 * TF * (k - 0.36 * k * k))).premultiply(Q2.setFromAxisAngle(X.set(1, 0, 0), Math.sin(k * 11) * 0.28));
          Y.set(0, 1, 0).applyQuaternion(A.g.quaternion); A.g.position.copy(c).addScaledVector(Y, -HALF); A.move = 1.2; if (!A.rig.acting) A.rig.act('cast');
          for (const b of city.blds) if (!b.done && inRow(b.pos.x, b.pos.z) && Math.abs(b.pos.x - c.x) < 1.9) smash(b, t); for (const p of city.props) if (p.g.visible && inRow(p.x, p.z) && Math.abs(p.x - c.x) < 1.6) p.g.visible = false;
          for (const hz of marks) if (!hz.gone && Math.abs(hz.pos.x - c.x) < 1.7) { hz.gone = true; for (const m of hz.parts) m.visible = false; wrecks.push(hz.pos.clone()); fx.puff('smoke', V(hz.pos.x, 0.8, hz.pos.z), 1.6); for (let i = 0; i < 6; i++) fx.dust(V(hz.pos.x + rnd(-1, 1), 0, hz.pos.z + rnd(-1, 1)), 1.1, rnd(-4, -1.5), rnd(-1.5, 1.5)); K.shake(0.5); K.snd.game('crunch', true); }
          if (c.x < -1.6 && Math.random() < dt * 30) fx.dust(V(c.x + 1, 0, ZL + rnd(-1.5, 1.5)), 1.1, rnd(-3, -1), rnd(-1, 1)); }
        else { if (!landed) { landed = true; Q.copy(A.g.quaternion); } const k = span(t, TE, TE + 0.3, ease.out); A.g.quaternion.copy(Q).slerp(REST, k); c.set(X1, 0.95 - 0.1 * k, ZL); Y.set(0, 1, 0).applyQuaternion(A.g.quaternion); A.g.position.copy(c).addScaledVector(Y, -HALF);
          A.move = 0.5 * Math.max(0, Math.sin((t - TE) * 5)) * Math.max(0, 1 - (t - TE) / 2.2); /* a last kick or two at the sky */
          const hd = A.head ? A.head.getWorldPosition(P) : P.copy(c); stars.forEach((s, i) => { const sa = t * 3.2 + i * PI / 2; s.visible = t > TE + 0.35; s.position.set(hd.x + Math.cos(sa) * 0.95, hd.y + 1.1 + Math.sin(t * 5 + i) * 0.08, hd.z + Math.sin(sa) * 0.95); s.quaternion.copy(K.cam.quaternion); }); }
        /* the wreckage smokes on */
        if (wrecks.length && t - lastW > 0.16) { lastW = t; const w = wrecks[(Math.random() * wrecks.length) | 0]; fx.puff('smoke', V(w.x + rnd(-0.5, 0.5), 0.5, w.z + rnd(-0.5, 0.5)), rnd(0.7, 1.2)); }
        /* Mike Ferguson: down the avenue, over the ropes, arms up to the town, the sidestep, the boot, the Spin & Throw, the winner */
        if (t < TG) { const [x, z, yaw] = trk(TB, t); walk(B, x, z, yaw, dt, 4.1); B.g.position.y = hop(t, 5.6, 6.1); if (t > 5.6 && t < 6.1) { sides[0].at = 2.6; sides[0].dip = Math.sin(PI * span(t, 5.6, 6.1, ease.lin)); } else if (t > 6.1 && t < 7) sides[0].dip *= 0.8; }
        else if (t < TR) { B.move = t < TS ? 0 : 0.5; B.g.rotation.set(0, PI / 2 - a, 0); if (B.rig.acting !== 'grab') B.rig.act('grab'); }
        else { if (B.rig.acting === 'grab') B.rig.act(null); B.move = t < TR + 0.5 ? -0.6 : 0; B.g.rotation.set(0, PI + PI / 2 * span(t, TR, TR + 0.5) + (0.35 + PI / 2) * span(t, TE + 0.7, TE + 1.2), Math.sin(t * 7) * 0.06 * Math.max(0, 1 - (t - TR) / 1.2)); }
        /* the referee: the rules, the bell, and out under the ropes at a run */
        refArm = t > 7.3 && t < 7.8 ? -2.9 : 0; if (t > 7.75 && t < 8.6) { const k = span(t, 7.75, 8.6, ease.lin); ref.position.set(RX + 0.3 + 0.9 * k, t > 8.4 ? 0.1 : FY, RZ + 1.7 + 3.6 * k); ref.rotation.y = 0.25; K.walk(ref, 3); } else if (t >= 8.6) { K.walk(ref, 0); ref.rotation.y = PI; ref.position.y = 0.1 + (t > TE + 1 ? Math.abs(Math.sin(t * 9)) * 0.1 : 0); }
        bell.rotation.z = (t > 7.45 && t < 8.2) || (t > TE + 1.05 && t < TE + 2) ? Math.sin(t * 40) * 0.3 : 0;
        /* the town: bobbing, jumping at the big moments, ducking in a wave as he comes round over their heads */
        const loud = t < 3.2 ? 0.4 : (t > 3.25 && t < 4.4) || (t > 6.1 && t < 7) || (t > 9.4 && t < 10) || t > TE + 1 ? 1 : 0.5, low = t > TS + 0.6 && t < TR;
        for (const p of fans) { const u = p.userData; let dk = 0; if (low) { let d = (a - u.ang) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; dk = Math.max(0, 1 - Math.abs(d - 0.25) / 0.75); } if (t > TR && t < TR + 0.7 && p.position.x < RX - 4.5) dk = 1; /* (and under him as he leaves) */ K.squash(p, 0.45 * dk); p.position.y = 0.1 + (dk > 0 ? 0 : Math.abs(Math.sin(t * (7 + loud * 3) + u.ph)) * 0.09 * loud); }
        if (t > 3.5 && t < 5.5 && (step += dt) > 0.4) { step = 0; K.snd.game('stomp'); }
      } };
  },
};
