/* Blob Unleashed!'s film: 02 Science Gone Wrong. The blob is the game's own creature (kit K.goo: blob.js, the black liquid with
   its tendrils, strands and fanged mouths), driven as the game drives it: it crawls, grows, raises a mouth to look or bite, and
   takes things in. (Dec 14, Sean: "The Blob needs to look like the blob in the game") see director.js. */
import { V, rnd, span, ease, clamp } from './kit.js';
import { CHAR_SKINS } from '../skins.js';

/* something too big to swallow whole (a building): it sinks into the blob over `d` seconds from `t0` */
function sink(list, o, t0, d = 0.5) { list.push({ o, t0, d, p: o.position.clone(), s: o.scale.clone() }); }
function sinkTick(list, B, t) { for (const G of list) { const k = clamp((t - G.t0) / G.d); if (k <= 0) continue; const c = B.at; G.o.position.set(G.p.x + (c.x - G.p.x) * ease.in(k), G.p.y - k * 0.6, G.p.z + (c.z - G.p.z) * ease.in(k)); G.o.scale.set(G.s.x * (1 - k * 0.9), G.s.y * Math.max(0.001, 1 - k), G.s.z * (1 - k * 0.9)); if (k >= 1) G.o.visible = false; } }

export default {
  /* ---------- 02 SCIENCE GONE WRONG: the lab at night, seen from above like a doll's house with two walls standing. In its glass tank
     a small black blob in green liquid. The scientist pulls the lever: zap, zap, it grows. He writes it down: MOOD: HUNGRY. A mouth
     rises and presses at the glass; the glass cracks, once, twice, three times, and bursts: shards, the lid, the liquid all over
     the floor. Alarm. The scientist gets out of the door; the lab hand does not. It eats the bench. Then, held up on a stalk of
     goo, the clipboard: STILL HUNGRY. (Dec 14, Sean: "clean it up, add more detail to it. It looks a little plain in the little
     laboratory ... when it breaks out of the glass, just make it look better") ---------- */
  science(K) {
    const YAW = 36, yr = YAW * Math.PI / 180, CAM = [Math.sin(yr), Math.cos(yr)], sh = K.sh, M = K.mat, PI = Math.PI, T0 = 8.0, FONT = 'px system-ui, sans-serif';
    K.scene.background = null; K.sky([[0, '#060b10'], [1, '#0a1318']]); K.fog(0x0a1318, 45, 120); K.light({ sky: 0xc8f4ec, ground: 0x26343c, hemi: 1.5, sun: 0xe8fff4, sunK: 1.05, at: [6, 10, 8] });
    /* (Dec 14 2026, Sean: "have the blob eat everything in the lab, then show outside in a mega city, where the blob eats the entire building, growing to full size and eating multiple buildings, then have the logo come in") the big city is built now and kept out of sight until the cut outside */
    const TC = 13.1, hadT = new Set(K.scene.children); K.ground(0x26303a, 500, 500, -0.5); const city = K.town({ cols: 29, rows: 19, seed: 77, rows0: [9, 4, 14], cols0: [14, 7, 21] }); if (city.detail && city.detail.sky) city.detail.sky(false, false);
    const townObjs = K.scene.children.filter((c) => !hadT.has(c) && c.visible); for (const c of townObjs) c.visible = false; const had0 = new Set(K.scene.children);
    /* (Dec 15 2026, Sean: "have the blob get bigger a little bit slower, and have buildings explode around him, and have airplanes and helicopters come in shooting at him, just to make it more cinematic and epic") four bombers and two helicopters, out of sight until the city */
    const PL = [0, 1, 2, 3].map(() => { const p = K.plane({ s: 1.1 }); p.visible = false; return p; }), HE = [0, 1].map(() => { const h = K.heli({ s: 1.1 }); h.visible = false; return h; });
    /* the room: a slab of tiled floor, the back wall and the left wall */
    K.box(13.8, 0.6, 9.8, 0x1a2228, 0, -0.31, 0);
    K.paint(1, 1, (x, w, h) => { x.fillStyle = '#44525a'; x.fillRect(0, 0, w, h); x.fillStyle = '#62737a'; x.fillRect(2, 2, w - 4, h - 4); x.fillStyle = '#6a7b82'; x.fillRect(5, 5, w - 10, h * 0.42); }, { rep: [13, 9], lit: true, flat: true, at: [0, 0.004, 0], px: 64 });
    const wallA = 0x50646c, wallB = 0x475a62, dado = 0x36464e, dark = 0x262f35, bench = 0x586a72, top = 0xccd8dc, steel = 0x6a7a82;
    K.box(13.8, 4.2, 0.4, wallA, 0, 2.1, -4.7); K.box(13.8, 0.08, 0.44, 0xa8bcc2, 0, 4.24, -4.7); K.box(13.0, 1.0, 0.04, dado, 0, 0.5, -4.49); K.box(13.0, 0.07, 0.05, 0xe8c83a, 0, 1.04, -4.485);
    K.box(0.4, 4.2, 9.4, wallB, -6.7, 2.1, 0.2); K.box(0.44, 0.08, 9.4, 0xa8bcc2, -6.7, 4.24, 0.2); K.box(0.04, 1.0, 9.0, dado, -6.49, 0.5, 0); K.box(0.05, 0.07, 9.0, 0xe8c83a, -6.485, 1.04, 0);
    /* back wall: light bars, pipes, the blackboard, shelves of jars over a bench, the incident board, a poster, alarm lamps */
    const bars = [-3.2, 3.0].map((x) => K.box(2.8, 0.12, 0.1, M(0xeafff6, { basic: true }), x, 4.0, -4.46));
    const pipe = (y, r, c) => { K.cyl(r, 13.0, r, c, 0, y, -4.36).rotation.z = PI / 2; }; pipe(3.66, 0.2, 0xb0703a); pipe(3.4, 0.12, 0x3a8a9a); for (const x of [-5.6, -2.2, 1.4, 5.2]) K.box(0.12, 0.6, 0.2, dark, x, 3.54, -4.4);
    K.ring(0.2, 0.04, 0xd8281e, 1.9, 3.66, -4.2).rotation.x = 0;
    K.box(3.7, 1.9, 0.06, 0x6a4a2a, -0.5, 2.2, -4.48);
    K.box(3.5, 1.7, 0.02, 0x1c3a2e, -0.5, 2.2, -4.44);
    const JARC = [0x7dff3a, 0xff5ae0, 0x3af0ff, 0xffd23a, 0xb07aff];
    for (const sy of [1.75, 2.6]) { K.box(2.9, 0.07, 0.5, 0x8a9aa2, -4.5, sy, -4.25); for (let i = 0; i < 5; i++) { const c = JARC[(i + (sy > 2 ? 2 : 0)) % 5], j = K.group(-5.6 + i * 0.55, sy + 0.035, -4.25); K.cyl(0.3, 0.42, 0.3, M(c, { glow: c, op: 0.8 }), 0, 0.21, 0, j); K.cyl(0.32, 0.06, 0.32, dark, 0, 0.45, 0, j); if (i % 2) K.ball(0.16, 0.16, 0.16, 0x0a0a10, 0, 0.16, 0, j); } }
    K.box(3.0, 0.55, 0.9, bench, -4.3, 0.275, -3.98); K.box(3.1, 0.06, 1.0, top, -4.3, 0.58, -3.98); K.box(0.7, 0.1, 0.2, dark, -5.2, 0.66, -3.9); for (let i = 0; i < 5; i++) { const c = JARC[i % 3]; K.cyl(0.07, 0.3, 0.07, M(c, { glow: c, op: 0.8 }), -5.46 + i * 0.13, 0.82, -3.9); }
    K.cyl(0.5, 0.3, 0.5, 0xd8e0e4, -4.3, 0.76, -3.95); K.cyl(0.36, 0.04, 0.36, 0x3a8a9a, -4.3, 0.93, -3.95); K.box(0.3, 0.06, 0.36, dark, -3.4, 0.64, -3.9); K.box(0.08, 0.4, 0.08, dark, -3.4, 0.84, -4.02); K.cyl(0.1, 0.3, 0.1, 0xe8e8e8, -3.4, 0.95, -3.9).rotation.x = 0.5;
    const beaconM = M(0x4a0c0d, { basic: true }); for (const x of [-2.75, 3.85]) { K.cyl(0.36, 0.08, 0.36, dark, x, 3.0, -4.44).rotation.x = PI / 2; K.ball(0.3, 0.3, 0.26, beaconM, x, 3.0, -4.4); }
    for (const z of [-4.0, -3.4]) { K.cyl(0.42, 1.5, 0.42, z < -3.6 ? 0x3a8a4a : 0xc8501e, 6.05, 0.75, z); K.cyl(0.16, 0.2, 0.16, dark, 6.05, 1.6, z); } K.cyl(0.2, 0.5, 0.2, 0xd8281e, 3.75, 0.72, -4.36); K.cyl(0.08, 0.14, 0.08, dark, 3.75, 1.04, -4.36);
    /* left wall: the console bank with its three screens and its buttons, the way out */
    K.box(1.0, 0.9, 3.6, 0x5a6c74, -5.98, 0.45, -1.6); K.box(0.3, 0.9, 3.6, 0x2c383e, -6.33, 1.35, -1.6); K.box(1.04, 0.05, 3.64, 0x8fa2a8, -5.98, 0.92, -1.6);
    let alarm = false, ph = 0, scrT = 0; const scr = [0, 1, 2].map((i) => { const s = K.paint(1.0, 0.6, (x, w, h) => { x.fillStyle = alarm ? '#2a0606' : '#04140c'; x.fillRect(0, 0, w, h); x.strokeStyle = alarm ? '#ff4a3a' : '#3aff7a'; x.lineWidth = 2; x.beginPath();
      for (let k = 0; k <= 24; k++) { const y = h / 2 + Math.sin(k * (0.5 + i * 0.3) + ph * (2 + i)) * h * (alarm ? 0.4 : 0.16 + 0.08 * i) * (i === 1 ? Math.sin(k * 0.26) : 1); if (k) x.lineTo(k * w / 24, y); else x.moveTo(0, y); } x.stroke();
      }, { at: [-6.17, 1.36, -2.8 + i * 1.2], px: 90 }); s.rotation.y = PI / 2; return s; });
    const btn = []; for (let i = 0; i < 12; i++) btn.push(K.box(0.12, 0.05, 0.12, M([0xff4a3a, 0x3aff7a, 0xffd23a, 0x3ac8ff][i % 4], { basic: true }), -5.75 - (i % 2) * 0.3, 0.97, -3.15 + (i >> 1) * 0.58));
    K.box(0.1, 2.5, 1.7, dark, -6.47, 1.25, 3.0); K.box(0.02, 2.3, 1.4, M(0x04070a, { basic: true }), -6.41, 1.15, 3.0); const door = K.group(-6.36, 1.15, 3.0); K.box(0.08, 2.3, 1.4, 0x93a4ac, 0, 0, 0, door); K.box(0.02, 0.5, 0.6, M(0xbfe8ff, { basic: true }), 0.045, 0.55, 0, door); K.box(0.02, 0.2, 1.4, 0xe8c83a, 0.045, -0.95, 0, door);
    K.cyl(0.44, 0.4, 0.44, 0xa8643a, -5.9, 0.2, 4.2); K.ball(0.8, 0.9, 0.8, 0x3a9a4a, -5.9, 0.8, 4.2);
    /* the tank in the middle of the room: a hazard ring on the floor, a glass drum of green liquid, a lid, a zapper on a gantry over it */
    const TK = V(-0.2, 0, -0.4), GR = 0.95;
    K.cyl(4.0, 0.03, 4.0, 0x3a474e, TK.x, 0.016, TK.z);
    K.paint(4.0, 4.0, (x, w) => { const c = w / 2; for (let i = 0; i < 28; i++) { x.fillStyle = i % 2 ? '#15191c' : '#f2c81e'; x.beginPath(); x.arc(c, c, c * 0.97, i * PI / 14, (i + 1) * PI / 14); x.arc(c, c, c * 0.83, (i + 1) * PI / 14, i * PI / 14, true); x.closePath(); x.fill(); } }, { flat: true, clear: true, at: [TK.x, 0.034, TK.z], px: 70 });
    K.ring(GR + 0.12, 0.13, dark, TK.x, 0.12, TK.z); const leds = [0, 1, 2, 3, 4, 5].map((i) => K.box(0.1, 0.08, 0.1, M(0x7dff3b, { basic: true }), TK.x + Math.sin(i * PI / 3 + 0.3) * (GR + 0.29), 0.14, TK.z + Math.cos(i * PI / 3 + 0.3) * (GR + 0.29)));
    const glassM = M(0x9af0ff, { op: 0.26 }), glass = K.cyl(GR * 2, 1.55, GR * 2, glassM, TK.x, 0.9, TK.z), liquid = K.cyl(GR * 1.9, 1.05, GR * 1.9, M(0x5aff6a, { op: 0.16, glow: 0x1a6a2a }), TK.x, 0.65, TK.z);
    const bub = []; for (let i = 0; i < 8; i++) bub.push(K.ball(0.07, 0.07, 0.07, M(0xd8ffe0, { op: 0.6 }), TK.x, 0.3, TK.z));
    /* the cracks: three stages, drawn round the glass from where the mouth presses (the side the camera is on) */
    let crackN = 0; const CR = []; { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; /* (the same cracks every time) */
      for (const [st, n, len, seg] of [[1, 5, 0.3, 3], [2, 8, 0.7, 4], [3, 12, 1.5, 6]]) for (let i = 0; i < n; i++) { let a = (i + r() * 0.7) / n * PI * 2, x = Math.cos(a) * 0.04 * st, y = Math.sin(a) * 0.04 * st; const pts = [[x, y]];
        for (let k = 0; k < seg; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * len / seg; y += Math.sin(a) * len / seg * 0.7; pts.push([x, y]); if (st > 1 && r() < 0.4) { const b = a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.5), l = len / seg * (0.5 + r()); CR.push({ st, w: 1.2, pts: [[x, y], [x + Math.cos(b) * l, y + Math.sin(b) * l * 0.7]] }); } } CR.push({ st, w: st === 1 ? 2.2 : 1.8, pts }); } }
    const CW = PI * 2 * (GR + 0.012), crack = K.paint(CW, 1.55, (x, w, h) => { const u = w / CW, cx = w * YAW / 360, cy = h * 0.6; x.lineCap = 'round'; x.lineJoin = 'round';
      for (const pass of [0, 1]) for (const c of CR) { if (c.st > crackN) continue; x.strokeStyle = pass ? '#ffffff' : 'rgba(150,240,255,0.5)'; x.lineWidth = pass ? c.w : c.w * 3; for (const off of [-w, 0, w]) { x.beginPath(); c.pts.forEach(([px, py], i) => { const X = cx + off + px * u, Y = cy - py * u; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }); x.stroke(); } } }, { tube: [GR + 0.012, 1.55], clear: true, at: [TK.x, 0.9, TK.z], px: 70 });
    const cap = K.group(TK.x, 1.76, TK.z); K.cyl(GR * 2.16, 0.18, GR * 2.16, dark, 0, 0, 0, cap); K.cyl(0.7, 0.14, 0.7, 0x56666e, 0, 0.14, 0, cap); for (const a of [0.6, 2.7, 4.6]) K.cyl(0.16, 0.22, 0.16, 0xb0703a, Math.sin(a) * 0.7, 0.18, Math.cos(a) * 0.7, cap);
    for (const sx of [-1, 1]) { K.box(0.18, 3.1, 0.18, steel, TK.x + sx * 1.62, 1.55, TK.z); K.box(0.4, 0.1, 0.4, dark, TK.x + sx * 1.62, 0.05, TK.z); } K.box(3.5, 0.18, 0.24, steel, TK.x, 3.12, TK.z);
    const zapG = K.group(TK.x, 3.03, TK.z); K.cyl(0.34, 0.3, 0.34, 0x56666e, 0, -0.15, 0, zapG); for (let i = 0; i < 4; i++) K.cyl(0.3 - i * 0.03, 0.07, 0.3 - i * 0.03, 0xb0703a, 0, -0.36 - i * 0.1, 0, zapG); K.cone(0.2, 0.26, 0.2, 0x8a9aa0, 0, -0.8, 0, zapG).rotation.x = PI;
    const tip = K.ball(0.14, 0.14, 0.14, M(0xaaffc8, { basic: true }), 0, -0.95, 0, zapG), TIP = V(TK.x, 2.08, TK.z);
    const cable = (ax, az, bx, bz, c) => { const dx = bx - ax, dz = bz - az; K.box(Math.hypot(dx, dz) + 0.06, 0.05, 0.09, c, (ax + bx) / 2, 0.04, (az + bz) / 2).rotation.y = -Math.atan2(dz, dx); };
    cable(-5.48, -2.2, -3.4, -2.2, 0xc8281e); cable(-3.4, -2.2, -1.25, -1.0, 0xc8281e); cable(-5.48, -1.4, -3.0, -1.4, 0x2a6ac8); cable(-3.0, -1.4, -1.3, -0.7, 0x2a6ac8); cable(-5.48, -3.0, -2.4, -3.0, 0xe8c83a); cable(-2.4, -3.0, -0.6, -1.5, 0xe8c83a);
    K.box(0.5, 0.75, 0.5, 0x5a6c74, -2.4, 0.375, -0.4); K.box(0.56, 0.06, 0.56, 0x2c383e, -2.4, 0.78, -0.4); const lever = K.group(-2.4, 0.8, -0.4); K.cyl(0.06, 0.5, 0.06, 0xd8e0e4, 0, 0.25, 0, lever); K.ball(0.16, 0.16, 0.16, 0xd8281e, 0, 0.52, 0, lever);
    /* the right of the room: the island bench with its beakers, two more specimens in their tubes */
    const isl = K.group(3.7, 0, 1.7); K.box(3.2, 0.55, 1.1, bench, 0, 0.275, 0, isl); K.box(3.3, 0.06, 1.2, top, 0, 0.58, 0, isl); K.box(0.6, 0.03, 0.4, dark, 1.15, 0.63, 0.1, isl); K.box(0.6, 0.4, 0.03, M(0x8ad8ff, { basic: true }), 1.15, 0.83, -0.12, isl);
    const beakers = []; for (let i = 0; i < 7; i++) { const c = JARC[i % 3]; beakers.push(K.cyl(0.2, 0.34, 0.2, M(c, { glow: c, op: 0.78 }), 2.4 + i * 0.32, 0.78, 1.5 + (i % 2) * 0.3)); }
    K.cyl(0.4, 0.06, 0.4, 0xd8281e, 5.3, 0.45, 0.6); K.cyl(0.08, 0.45, 0.08, 0x8a9aa0, 5.3, 0.22, 0.6);
    const spec = [-2.7, -1.2].map((z, i) => { const g = K.group(5.6, 0, z); K.cyl(1.0, 0.2, 1.0, dark, 0, 0.1, 0, g); K.cyl(0.8, 1.5, 0.8, glassM, 0, 0.95, 0, g); K.cyl(0.7, 1.3, 0.7, M(i ? 0xff5ae0 : 0x3af0ff, { op: 0.3, glow: i ? 0x6a1a5a : 0x1a5a6a }), 0, 0.88, 0, g); g.userData.pet = K.ball(0.3, 0.3, 0.3, 0x0a0a10, 0, 0.7, 0, g); K.cyl(1.0, 0.16, 1.0, dark, 0, 1.78, 0, g); return g; });
    const tl = K.lamp(0x6aff7a, 6, 7, TK.x, 1.2, TK.z), al = K.lamp(0xff2a20, 0, 18, 0.5, 3.6, 0.5);
    const labObjs = K.scene.children.filter((c) => !had0.has(c));
    /* the cast */
    const B = K.goo({ x: TK.x, z: TK.z, R: 0.34 }); B.b.tune.length = 0.4; B.b.tune.spread = 0.5; /* (its reach kept inside the glass until it breaks) */
    const sci = K.person('worker', { at: V(-3.05, 0, -0.4), s: 0.36, skin: { outfit: { shirt: 0xf6f6f0, pants: 0x3a4250, hair: 0xe4e4e4, tie: 0x2a8a5a } } }); sci.rotation.y = PI / 2;
    const hand = K.person('worker', { at: V(3.6, 0, 0.85), s: 0.36, skin: CHAR_SKINS.hazmat });
    const clip = K.group(0, 0, 0), page = K.sign(['EXPERIMENT 7', 'MOOD:', 'HUNGRY'], 0.3, 0.4, { bg: '#fffff0', fg: '#1a1a6a', size: 0.075, px: 600 }), page2 = K.sign(['EXPERIMENT 7', 'MOOD:', 'STILL', 'HUNGRY'], 0.3, 0.4, { bg: '#fffff0', fg: '#a8180a', size: 0.07, px: 600 });
    K.box(0.34, 0.46, 0.02, 0xa8784a, 0, 0, 0, clip); K.box(0.14, 0.05, 0.03, 0x8a9aa0, 0, 0.2, 0.012, clip); clip.add(page, page2); page.position.z = page2.position.z = 0.012; page2.visible = false; clip.rotation.order = 'YXZ'; page.visible = false; /* (Dec 14 2026, Sean: "Remove the signs": the notes are a plain clipboard, and the wall signs are gone) */
    const stalk = K.cyl(0.1, 1, 0.1, 0x08080c); stalk.visible = false;
    let hold = false; K.pose(sci, (u) => { if (hold && u.armL && u.armR) u.armL.rotation.x = u.armR.rotation.x = -1.1; });
    /* the break-out: shards of glass and the lid, thrown and left lying */
    const fx = K.fires(), shards = [], sinks = [], capV = V(), CF = V(-2.75, 0.03, 0.2), P = V(), L = V(); let out = false, capOn = false, zapK = 0, handGone = false;
    for (let i = 0; i < (K.lite ? 22 : 44); i++) { const m = K.cone(rnd(0.12, 0.34), rnd(0.18, 0.5), 0.025, M(0xe8fcff, { basic: true, op: 0.78 })); m.visible = false; shards.push({ m, v: V(), on: false, sp: V(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)) }); }
    const zap = (c) => { zapK = 1; const b = B.at; for (let i = 0; i < 3; i++) K.ray(TIP, V(b.x + rnd(-0.25, 0.25), 0.3, b.z + rnd(-0.25, 0.25)), c, 0.28, 0.05); fx.zap(V(b.x, 0.3, b.z), c); K.snd.game('zap'); K.flash(0.12); };
    const cracks = (n, sk) => { crackN = n; crack.userData.redraw(); K.snd.game('iceCrack'); K.shake(sk); fx.sparks(V(TK.x + CAM[0] * GR, 0.75, TK.z + CAM[1] * GR), 5 + n * 3, { c: [0xffffff, 0x9af0ff], speed: 3, up: 2, life: 0.4 }); };
    const smash = () => { out = true; glass.visible = crack.visible = liquid.visible = false; for (const b of bub) b.visible = false; const c = V(TK.x, 0.5, TK.z);
      shards.forEach((s, i) => { const a = i < shards.length * 0.64 ? yr + rnd(-1.5, 1.5) : rnd(0, 6.28), sp = rnd(2.5, 7.5); s.m.position.set(TK.x + Math.sin(a) * GR, rnd(0.25, 1.6), TK.z + Math.cos(a) * GR); s.v.set(Math.sin(a) * sp, rnd(0.5, 5.5), Math.cos(a) * sp); s.m.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); s.m.visible = true; s.on = true; });
      capV.set(-0.8, 6.4, -2.4); capOn = true; K.snd.game('shatter'); K.snd.game('blast'); K.snd.game('splat'); K.flash(0.4); K.shake(0.55);
      fx.spray(c, 46, { c: [0x8dff7a, 0x3ac84a, 0xc8ffd0], pick: true, soft: true, speed: 7, up: [2, 7], size: 0.17, life: 1.1 }); fx.sparks(V(TK.x, 1.0, TK.z), 30, { c: [0xffffff, 0x9af0ff], speed: 9, up: 6, life: 0.7 }); fx.shock(c, 4.2, 0x8dff7a, 0.5); fx.pool(c, 2.6, 0x3ac84a, 12, 0.45); fx.fog(c, 2.2, { c: [0x9aff6a, 0x3a8a3a], n: 12, a: 0.5, life: 2.2, plume: 4 });
      for (let i = 0; i < 7; i++) { const a = yr + rnd(-1.8, 1.8), d = rnd(1.4, 3.4); B.b.splat(TK.x + Math.sin(a) * d, TK.z + Math.cos(a) * d, rnd(0.4, 0.9)); B.b.drop(V(TK.x, 0.6, TK.z), V(Math.sin(a) * rnd(2, 5), rnd(3, 6), Math.cos(a) * rnd(2, 5)), rnd(0.07, 0.14)); }
      B.b.tune.length = 1; B.b.tune.spread = 1; B.size(0.95); B.go(0.9, 1.3); };
    /* run along a list of [x, z] points; true once there */
    const run = (c, pts, sp, dt) => { const u = c.userData, p = pts[u.wp || 0]; if (!p) { K.walk(c, 0); return true; } const dx = p[0] - c.position.x, dz = p[1] - c.position.z, d = Math.hypot(dx, dz), st = sp * dt; c.rotation.y = Math.atan2(dx, dz); if (d <= st) { c.position.x = p[0]; c.position.z = p[1]; u.wp = (u.wp || 0) + 1; } else { c.position.x += dx / d * st; c.position.z += dz / d * st; } K.walk(c, sp); return false; };
    const CL = [-3.05 + CAM[0] * 0.32, 0.56, -0.4 + CAM[1] * 0.32];
    /* everything in the lab goes into it: benches, tubes, consoles, the tank's frame, then the floor and the walls */
    const eatLab = () => { const big = (o) => Math.max(o.scale.x, o.scale.z) > 8, list = [...labObjs, clip, ...shards.map((q) => q.m)].filter((o) => o.visible && o.parent && !o.isLight), small = list.filter((o) => !big(o)).sort((a, b) => Math.hypot(a.position.x, a.position.z + 0.5) - Math.hypot(b.position.x, b.position.z + 0.5)), bigs = list.filter(big);
      small.forEach((o, i) => sink(sinks, o, 11.05 + 1.35 * i / small.length, 0.45)); bigs.forEach((o, i) => sink(sinks, o, 12.35 + 0.5 * i / Math.max(1, bigs.length), 0.5)); for (const q of shards) q.on = false; };
    /* outside: the lab is one building of the big city. It shakes, and goes into the blob whole; then the blob takes the street */
    const LB = city.blds.slice().sort((a, b) => Math.hypot(a.pos.x - 4.5, a.pos.z - 4.5) - Math.hypot(b.pos.x - 4.5, b.pos.z - 4.5))[0], LBp = LB.obj.position.clone(); let outside = false, eatT = 0, grown = 1.5, goT = 0;
    const eatB = (b, t, d) => { b.done = true; sink(sinks, b.obj, t, d); if (b.obj === b.b) for (const m of (b.b.userData.extras || [])) if (m.parent) sink(sinks, m, t, d); if (b.b.userData.edges) b.b.userData.edges.visible = false; };
    const goOut = () => { outside = true; for (const o of labObjs) o.visible = false; clip.visible = false; for (const q of shards) q.m.visible = false; for (const c of townObjs) c.visible = true; K.fog(0x0a1318, 70, 240); B.snap(1.5); B.place(LB.pos.x, LB.pos.z); B.halt(); eatB(LB, 13.9, 1.0); };
    /* the air attack: the bombers make passes over it, guns going; the helicopters come in and circle it, firing; what misses, and what they fire wide, breaks and burns the buildings round it (the real buildings, torn open: no box debris) */
    const AT = 15.3, PASS = [[16.3, 0.3], [17.8, 2.5], [19.5, 4.2], [21.2, 5.7]], A1 = V(), A2 = V(); let shotT = 0, exT = 0.4, gunT = 0;
    const air = (t, dt) => { if (t < AT) return; shotT -= dt; exT -= dt; gunT -= dt; const guns = [];
      PASS.forEach(([tc, a], i) => { const p = PL[i], s = (t - tc) * 24, dx = Math.sin(a), dz = Math.cos(a); p.visible = Math.abs(s) < 95; if (!p.visible) return; p.position.set(B.at.x + dx * s, 8.2 + Math.sin(t * 1.3 + i) * 0.15, B.at.z + dz * s); p.rotation.set(0, a, Math.sin(t + i) * 0.07); if (s > -27 && s < -4) guns.push(p); });
      HE.forEach((h, i) => { const k = span(t, AT, AT + 2.4, ease.out), ang = i * Math.PI + 0.9 + (t - AT) * 0.32, r = B.R + 9 + (1 - k) * 70; h.visible = true; h.position.set(B.at.x + Math.sin(ang) * r, 5.6 + Math.sin(t * 2 + i * 2) * 0.2, B.at.z + Math.cos(ang) * r); h.rotation.set(0.14, ang + Math.PI, 0); if (k >= 1 && Math.sin(t * 2.6 + i * 2.2) > -0.3) guns.push(h); });
      if (shotT <= 0 && guns.length) { shotT = 0.11; for (const g of guns) { A1.copy(g.position); A1.y -= 0.35; A2.set(B.at.x + rnd(-0.5, 0.5) * B.R, 0.3 + Math.random() * B.R * 0.5, B.at.z + rnd(-0.5, 0.5) * B.R); K.ray(A1.clone(), A2.clone(), 0xffd24a, 0.1, 0.03); if (Math.random() < 0.25) fx.puff('dust', A2, 0.5); } if (gunT <= 0) { gunT = 0.16; K.snd.game('gun'); } }
      if (exT <= 0 && t < 23.4) { exT = rnd(0.4, 0.75); const c = B.at, near = city.blds.filter((b) => { if (b.done) return false; const d = Math.hypot(b.pos.x - c.x, b.pos.z - c.z); return d > B.R + 2.5 && d < B.R + 14; }); if (near.length) { const b = near[(Math.random() * near.length) | 0], p = b.pos, h = HE[(Math.random() * 2) | 0];
          K.ray(h.position.clone(), V(p.x, 1, p.z), 0xff8a3a, 0.22, 0.07); K.tear(b, null, { collapse: true, now: true, from: V(p.x + rnd(-2, 2), 1, p.z + rnd(-2, 2)), power: 1.5 }); fx.ignite(V(p.x, 0.3, p.z), 1.8, 9); fx.puff('dust', V(p.x, 1, p.z), 2.2); K.flash(0.22); K.shake(0.6); K.snd.game('boom'); } } };
    const street = (t, dt) => { if (!outside) return; if (t < 13.9) { LB.obj.position.x = LBp.x + Math.sin(t * 60) * 0.05 * span(t, TC, 13.9); return; }
      eatT -= dt; goT -= dt; const c = B.at; let next = null, nd = 1e9; for (const b of city.blds) { if (b.done) continue; const d = Math.hypot(b.pos.x - c.x, b.pos.z - c.z); if (d < nd) { nd = d; next = b; } }
      air(t, dt);
      if (next && nd < B.R + 1.6 && eatT <= 0 && t < 23.6) { eatT = 0.34; eatB(next, t, 0.7); grown = Math.min(6.6, grown + 0.2); B.size(grown); B.bite(next.pos.x, next.pos.z, 1.5, 0.9); K.snd.fx.gulp(); K.shake(0.25); }
      else if (t > 14.2 && t < 15 && grown < 2.2) { grown = 2.2; B.size(grown); }
      if (next && goT <= 0) { goT = 0.4; B.go(next.pos.x, next.pos.z); } };
    return { dur: 25.4, logo: { at: 22.6, style: 'goo' },
      shots: [
        sh(0, [-0.2, 0.9, -0.2], [30, 40, 30], [-0.2, 0.8, -0.3], [36, 37, 25], 27), /* the whole lab from above */
        sh(2.3, [-0.9, 1.1, -0.4], [42, 31, 12.5], [-0.7, 1.0, -0.4], [38, 33, 10.5], 27), /* the lever, the zapper, the tank */
        sh(4.6, [TK.x, 0.8, TK.z], [YAW, 30, 7.4], [TK.x, 0.8, TK.z], [YAW + 6, 32, 6.4], 27), /* it grows; he notes it down */
        sh(6.2, [TK.x + 0.2, 0.8, TK.z + 0.3], [30, 24, 6.4], [TK.x + 0.2, 0.8, TK.z + 0.3], [36, 26, 5.2], 27), /* a mouth at the glass; the cracks */
        sh(T0 - 0.02, [-1.0, 0.6, 0.3], [38, 40, 19], [-1.2, 0.6, 0.5], [34, 43, 21.5], 27), /* it bursts; he runs for the door */
        sh(9.6, [1.6, 0.7, 1.2], [42, 38, 15], [2.2, 0.7, 1.0], [47, 36, 13], 27), /* the lab hand, the bench */
        sh(11.0, [0, 0.8, -0.4], [34, 44, 25], [0, 0.6, -0.4], [28, 48, 29], 27), /* everything in the lab goes in */
        { at: TC, fov0: 28, pos: (tt, k) => { L.set(LB.pos.x, 1.5, LB.pos.z); return P.set(...K.iso(L.x, L.y, L.z, 32 - 6 * k, 38, 30 - 6 * k)); }, look: () => L }, /* outside: the big city at night, one building shaking */
        { at: 15.0, fov0: 28, pos: (tt, k) => { L.set(B.at.x, 1.5, B.at.z); return P.set(...K.iso(L.x, L.y, L.z, 26 + 8 * k, 42, 32 + 12 * k)); }, look: () => L }, /* down the street: building after building */
        { at: 16.6, fov0: 30, pos: (tt, k) => { L.set(B.at.x, 3, B.at.z); return P.set(...K.iso(L.x, L.y, L.z, 70 - 30 * k, 22 + 4 * k, 40 + 6 * k)); }, look: () => L }, /* lower: the bombers and helicopters coming in over the rooftops, guns going */
        { at: 19.6, fov0: 28, pos: (tt, k) => { L.set(B.at.x, 1.5, B.at.z); return P.set(...K.iso(L.x, L.y, L.z, 34 + 6 * k, 44 + 4 * k, 64 + 16 * k)); }, look: () => L }, /* from above again: fires all round it, and it is still growing */
        { at: 22.6, fov0: 28, pos: (tt, k) => { L.set(B.at.x, 1.5, B.at.z); return P.set(...K.iso(L.x, L.y, L.z, 40 + 4 * k, 48, 82 + 8 * k)); }, look: () => L },
      ],
      ev: [
        [0.3, () => K.snd.game('bubble')], [0.9, () => K.say(sci, 'old', 4, { vowel: 'e' })], [2.45, () => K.snd.fx.tick()], [2.7, () => { zap(0x7dff3a); B.size(0.44); }], [3.2, () => { B.look(-3.05, -0.4, 0.9, 0.5, 0.7); K.snd.say('blob', 3); }],
        [3.75, () => K.snd.fx.tick()], [4.0, () => { zap(0xff5ae0); B.size(0.54); }], [4.45, () => { hold = true; }], [4.9, () => K.snd.fx.tick()], [5.2, () => K.snd.fx.tick()], [5.5, () => K.snd.fx.tick()], [5.7, () => K.snd.game('bubble')],
        [6.25, () => { K.snd.fx.squeak(); B.look(TK.x + CAM[0] * 1.5, TK.z + CAM[1] * 1.5, 1.9, 0.7, 0.95); K.snd.say('blob', 2, { pitch: 0.8 }); }], [6.9, () => cracks(1, 0.08)], [7.35, () => cracks(2, 0.12)],
        [7.7, () => { cracks(3, 0.18); fx.pool(V(TK.x + CAM[0] * 1.2, 0, TK.z + CAM[1] * 1.2), 0.5, 0x3ac84a, 12, 0.45); }], [T0, smash], [8.15, () => { alarm = true; K.snd.game('alarm'); }], [8.3, () => { K.snd.fx.bell(); }],
        [8.35, () => { hold = false; sci.userData.panic = true; K.say(sci, 'old', 4, { shout: true, pitch: 1.6 }); }], [8.5, () => { hand.userData.panic = true; }], [9.55, () => K.snd.game('scream')],
        [9.75, () => { handGone = true; B.bite(hand.position.x, hand.position.z, 0.5, 0.7); B.eat(hand, 'person'); B.size(1.1); }], [9.92, () => K.snd.fx.bonk()], [10.0, () => B.go(2.5, 0.7)],
        ...beakers.map((b, i) => [10.25 + i * 0.12, () => { if (i % 2 === 0) B.bite(b.position.x, b.position.z, 0.8, 0.6); B.eat(b, 'item'); }]), [10.35, () => K.snd.fx.gulp()], [10.75, () => { sink(sinks, isl, 10.75, 0.7); K.snd.fx.gulp(); B.size(1.45); }], [11.1, () => { K.snd.fx.gulp(); B.go(1.2, 1.2); }],
        [11.0, () => { eatLab(); B.size(2.4); B.go(0, -0.5); K.snd.say('blob', 3, { pitch: 0.8 }); }], [11.6, () => { K.snd.fx.gulp(); B.size(3.0); }], [12.2, () => { K.snd.fx.gulp(); B.size(3.6); }], [12.8, () => K.snd.fx.burp()],
        [TC, goOut], [13.4, () => { K.snd.fx.rumble(2, 1); K.shake(0.25); }], [14.0, () => { K.snd.game('crunch', true); K.snd.fx.gulp(); K.shake(0.5); }], [15.0, () => K.snd.say('blob', 3, { pitch: 0.6 })], [15.4, () => K.snd.game('whoosh')], [17.2, () => K.snd.say('blob', 2, { pitch: 0.55 })], [19.4, () => K.snd.game('whoosh')], [20.6, () => K.snd.say('blob', 3, { pitch: 0.5 })], [22.4, () => K.snd.fx.burp()],
      ],
      update(t, dt) {
        street(t, dt);
        /* the tank: bubbles, the lamps, the glass shaking as it cracks */
        const sk = t > 6.9 && t < T0 ? 0.008 + 0.03 * span(t, 6.9, T0, ease.lin) : 0; glass.position.x = crack.position.x = TK.x + Math.sin(t * 70) * sk; glass.position.z = crack.position.z = TK.z + Math.cos(t * 53) * sk;
        bub.forEach((b, i) => { const k = (t * 0.45 + i / bub.length) % 1; b.position.set(TK.x + Math.sin(i * 2.4) * 0.6, 0.2 + k * 1.0, TK.z + Math.cos(i * 2.4) * 0.6); });
        zapK = Math.max(0, zapK - dt * 4); tl.intensity = (out ? 2 : 6) + zapK * 30; tip.scale.setScalar(0.14 * (1 + zapK * 2 + (out ? Math.random() * 0.7 : 0))); leds.forEach((l, i) => { l.visible = out ? Math.sin(t * 16 + i) > 0 : Math.sin(t * 3 - i) > -0.5; });
        lever.rotation.z = 0.6 - 1.2 * (span(t, 2.45, 2.65) - span(t, 3.0, 3.3) + span(t, 3.75, 3.95) - span(t, 4.25, 4.5));
        scrT += dt; if (scrT > 0.16) { scrT = 0; ph += 0.16; for (const s of scr) s.userData.redraw(); } btn.forEach((b, i) => { b.visible = alarm ? Math.sin(t * 14 + i) > 0 : Math.sin(t * (1.5 + i % 3) + i * 1.7) > -0.4; });
        spec.forEach((g, i) => { g.userData.pet.position.set(Math.sin(t * (out ? 9 : 1.3) + i) * 0.08, 0.7 + Math.sin(t * 1.7 + i * 2) * 0.12, Math.cos(t * (out ? 7 : 1.1) + i) * 0.08); });
        /* the alarm: red lamps turning, the light bars flickering */
        const red = out && t > 8.15 && t < TC; al.intensity = red ? 11 * (0.5 + 0.5 * Math.sin(t * 8)) : 0; beaconM.color.setHex(red && Math.sin(t * 8) > 0 ? 0xff3a2a : 0x4a0c0d); K.hemi.intensity = t >= TC ? 1.7 : out ? 1.1 : 1.5; for (const l of bars) l.visible = !(out && t < T0 + 2.6 && Math.sin(t * 23) > 0.5);
        if (out && t < 13 && Math.random() < dt * 2.5) fx.sparks(Math.random() < 0.5 ? TIP : V(-5.9, 1.3, rnd(-3, 0)), 6, { c: [0xffffff, 0x9affc8], speed: 4, up: 2, life: 0.4 });
        /* glass and lid */
        for (const s of shards) if (s.on) { const p = s.m.position; s.v.y -= 14 * dt; p.addScaledVector(s.v, dt); s.m.rotation.x += s.sp.x * dt; s.m.rotation.y += s.sp.y * dt; s.m.rotation.z += s.sp.z * dt;
          if (p.y < 0.03 && Math.abs(p.x) < 6.5 && Math.abs(p.z) < 4.5) { p.y = 0.03; s.on = false; s.m.rotation.set(PI / 2, 0, s.m.rotation.z); } else if (p.y < -5) { s.on = false; s.m.visible = false; } }
        if (capOn) { capV.y -= 14 * dt; cap.position.addScaledVector(capV, dt); cap.rotation.x += dt * 7; cap.rotation.z += dt * 3; if (cap.position.y < 0.1) { cap.position.y = 0.1; cap.rotation.set(0, 0, 0); capOn = false; K.snd.fx.bonk(); K.shake(0.15); } }
        if (!out) { const c = B.at, dx = c.x - TK.x, dz = c.z - TK.z, d = Math.hypot(dx, dz), lim = Math.max(0.05, 0.62 - B.R * 0.5); if (d > lim) B.place(TK.x + dx / d * lim, TK.z + dz / d * lim); } /* (inside the glass until it breaks) */
        sinkTick(sinks, B, t);
        /* the scientist: at the lever, then his notes, then out of the door, which shuts behind him */
        if (t < 8.35) sci.rotation.y = PI / 2 + (yr - PI / 2) * span(t, 4.3, 4.7); else if (sci.visible && run(sci, [[-5.6, 3.0], [-7.4, 3.0]], 4.4, dt)) sci.visible = false; if (sci.position.x < -6.6) sci.visible = false;
        door.position.z = 3.0 - 1.4 * (span(t, 8.75, 9.0) - span(t, 9.72, 9.92));
        if (t > 8.5 && !handGone) run(hand, [[1.7, 3.0], [-5.6, 3.0]], 3.3, dt);
        /* the clipboard: at his side, held up to write on, dropped, then held up by the blob */
        const sp = sci.position, c = B.at;
        if (t < 4.45) { clip.position.set(sp.x + 0.05, 0.42, sp.z + 0.24); clip.rotation.set(-0.2, yr, 0); clip.scale.setScalar(1); }
        else if (t < 8.35) { const k = span(t, 4.45, 4.75); clip.position.set(sp.x + CAM[0] * 0.32 * k + 0.05 * (1 - k), 0.42 + 0.14 * k + Math.sin(t * 9) * 0.004, sp.z + CAM[1] * 0.32 * k + 0.24 * (1 - k)); clip.rotation.set(-0.2 - 0.39 * k, yr, Math.sin(t * 2) * 0.02); clip.scale.setScalar(1 + 0.3 * k); }
        else if (t < 11.0) { const k = span(t, 8.35, 8.7, ease.in); clip.position.set(-2.73 + (CF.x + 2.73) * k, 0.56 + (CF.y - 0.56) * k, -0.14 + (CF.z + 0.14) * k); clip.rotation.set(-0.59 + (-PI / 2 + 0.59) * k, yr + 0.5 * k, 0); clip.scale.setScalar(1.3 - 0.3 * k); }
        else if (K.never) { const k = span(t, 11.45, 12.0, ease.out), ux = c.x + CAM[0] * B.R * 0.3, uz = c.z + CAM[1] * B.R * 0.3, uy = 1.15 + B.R * 0.95 + Math.sin(t * 3) * 0.05; clip.position.set(CF.x + (ux - CF.x) * k, CF.y + (uy - CF.y) * k, CF.z + (uz - CF.z) * k); clip.rotation.set(-PI / 2 + (PI / 2 - 0.45) * k, yr + 0.5 * (1 - k), Math.sin(t * 2) * 0.06 * k); clip.scale.setScalar(1 + 1.3 * k);
          stalk.visible = k > 0.5; const y1 = clip.position.y - 0.45; stalk.position.set(ux, y1 / 2 + 0.1, uz - 0.03); stalk.scale.set(0.1, Math.max(0.01, y1 - 0.2), 0.1); }
      } };
  },
  /* ---------- end of the blob films ---------- */
};
