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
    K.paint(3.5, 1.7, (x, w) => { const u = w / 3.5, ink = (c) => { x.strokeStyle = c; x.fillStyle = c; }; x.fillStyle = '#1c3a2e'; x.fillRect(0, 0, w, 1.7 * u); x.lineWidth = 2.4; x.lineCap = 'round'; x.textBaseline = 'middle'; ink('#e8f0e0'); x.font = '700 ' + 0.2 * u + FONT; x.fillText('EXPERIMENT 7', 0.12 * u, 0.2 * u);
      x.beginPath(); x.arc(0.4 * u, 0.78 * u, 0.13 * u, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(0.62 * u, 0.78 * u); x.lineTo(0.95 * u, 0.78 * u); x.lineTo(0.87 * u, 0.71 * u); x.moveTo(0.95 * u, 0.78 * u); x.lineTo(0.87 * u, 0.85 * u); x.stroke(); x.font = '700 ' + 0.12 * u + FONT; x.fillText('ZAP', 0.66 * u, 0.64 * u);
      x.beginPath(); x.arc(1.38 * u, 0.78 * u, 0.3 * u, 0, 6.3); x.stroke(); x.beginPath(); for (let i = 0; i < 5; i++) { x.moveTo((1.16 + i * 0.09) * u, 0.8 * u); x.lineTo((1.205 + i * 0.09) * u, 0.91 * u); x.lineTo((1.25 + i * 0.09) * u, 0.8 * u); } x.stroke(); x.fillRect(1.24 * u, 0.62 * u, 0.06 * u, 0.06 * u); x.fillRect(1.46 * u, 0.62 * u, 0.06 * u, 0.06 * u);
      x.beginPath(); x.moveTo(2.05 * u, 0.25 * u); x.lineTo(2.05 * u, 1.08 * u); x.lineTo(3.35 * u, 1.08 * u); x.stroke(); ink('#ffb0c8'); x.beginPath(); x.moveTo(2.05 * u, 1.02 * u); x.quadraticCurveTo(2.95 * u, 1.0 * u, 3.28 * u, 0.2 * u); x.stroke(); x.font = '700 ' + 0.15 * u + FONT; x.fillText('HUNGER', 2.2 * u, 0.42 * u);
      ink('#ffe36a'); x.font = '900 ' + 0.24 * u + FONT; x.fillText('DO NOT FEED!!', 0.2 * u, 1.4 * u); x.beginPath(); x.moveTo(0.2 * u, 1.56 * u); x.lineTo(1.95 * u, 1.56 * u); x.stroke(); }, { at: [-0.5, 2.2, -4.44], px: 110 });
    const JARC = [0x7dff3a, 0xff5ae0, 0x3af0ff, 0xffd23a, 0xb07aff];
    for (const sy of [1.75, 2.6]) { K.box(2.9, 0.07, 0.5, 0x8a9aa2, -4.5, sy, -4.25); for (let i = 0; i < 5; i++) { const c = JARC[(i + (sy > 2 ? 2 : 0)) % 5], j = K.group(-5.6 + i * 0.55, sy + 0.035, -4.25); K.cyl(0.3, 0.42, 0.3, M(c, { glow: c, op: 0.8 }), 0, 0.21, 0, j); K.cyl(0.32, 0.06, 0.32, dark, 0, 0.45, 0, j); if (i % 2) K.ball(0.16, 0.16, 0.16, 0x0a0a10, 0, 0.16, 0, j); } }
    K.box(3.0, 0.55, 0.9, bench, -4.3, 0.275, -3.98); K.box(3.1, 0.06, 1.0, top, -4.3, 0.58, -3.98); K.box(0.7, 0.1, 0.2, dark, -5.2, 0.66, -3.9); for (let i = 0; i < 5; i++) { const c = JARC[i % 3]; K.cyl(0.07, 0.3, 0.07, M(c, { glow: c, op: 0.8 }), -5.46 + i * 0.13, 0.82, -3.9); }
    K.cyl(0.5, 0.3, 0.5, 0xd8e0e4, -4.3, 0.76, -3.95); K.cyl(0.36, 0.04, 0.36, 0x3a8a9a, -4.3, 0.93, -3.95); K.box(0.3, 0.06, 0.36, dark, -3.4, 0.64, -3.9); K.box(0.08, 0.4, 0.08, dark, -3.4, 0.84, -4.02); K.cyl(0.1, 0.3, 0.1, 0xe8e8e8, -3.4, 0.95, -3.9).rotation.x = 0.5;
    const dayA = K.sign(['DAYS WITHOUT', 'AN INCIDENT', '3'], 1.5, 1.1, { bg: '#f4f0d8', fg: '#1a2a3a', size: 0.2, border: '#2a6a3a' }), dayB = K.sign(['DAYS WITHOUT', 'AN INCIDENT', '0'], 1.5, 1.1, { bg: '#f4f0d8', fg: '#c8201a', size: 0.2, border: '#c8201a' }); for (const d of [dayA, dayB]) { d.position.set(2.6, 2.4, -4.46); K.scene.add(d); } dayB.visible = false;
    K.paint(1.3, 1.6, (x, w, h) => { x.fillStyle = '#f2c81e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#141414'; x.lineWidth = w * 0.05; x.strokeRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08); const cx = w / 2, cy = h * 0.4, r = w * 0.16; x.lineWidth = w * 0.06; for (let i = 0; i < 3; i++) { const a = -PI / 2 + i * PI * 2 / 3; x.beginPath(); x.arc(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, r, 0, 6.3); x.stroke(); }
      x.fillStyle = '#141414'; x.beginPath(); x.arc(cx, cy, r * 0.42, 0, 6.3); x.fill(); x.textAlign = 'center'; x.font = '900 ' + w * 0.17 + FONT; x.fillText('CAUTION', cx, h * 0.8); x.font = '900 ' + w * 0.1 + FONT; x.fillText('HUNGRY SPECIMEN', cx, h * 0.92, w * 0.84); }, { at: [4.9, 2.3, -4.46], px: 110 });
    const beaconM = M(0x4a0c0d, { basic: true }); for (const x of [-2.75, 3.85]) { K.cyl(0.36, 0.08, 0.36, dark, x, 3.0, -4.44).rotation.x = PI / 2; K.ball(0.3, 0.3, 0.26, beaconM, x, 3.0, -4.4); }
    for (const z of [-4.0, -3.4]) { K.cyl(0.42, 1.5, 0.42, z < -3.6 ? 0x3a8a4a : 0xc8501e, 6.05, 0.75, z); K.cyl(0.16, 0.2, 0.16, dark, 6.05, 1.6, z); } K.cyl(0.2, 0.5, 0.2, 0xd8281e, 3.75, 0.72, -4.36); K.cyl(0.08, 0.14, 0.08, dark, 3.75, 1.04, -4.36);
    /* left wall: the console bank with its three screens and its buttons, the way out */
    K.box(1.0, 0.9, 3.6, 0x5a6c74, -5.98, 0.45, -1.6); K.box(0.3, 0.9, 3.6, 0x2c383e, -6.33, 1.35, -1.6); K.box(1.04, 0.05, 3.64, 0x8fa2a8, -5.98, 0.92, -1.6);
    let alarm = false, ph = 0, scrT = 0; const scr = [0, 1, 2].map((i) => { const s = K.paint(1.0, 0.6, (x, w, h) => { x.fillStyle = alarm ? '#2a0606' : '#04140c'; x.fillRect(0, 0, w, h); x.strokeStyle = alarm ? '#ff4a3a' : '#3aff7a'; x.lineWidth = 2; x.beginPath();
      for (let k = 0; k <= 24; k++) { const y = h / 2 + Math.sin(k * (0.5 + i * 0.3) + ph * (2 + i)) * h * (alarm ? 0.4 : 0.16 + 0.08 * i) * (i === 1 ? Math.sin(k * 0.26) : 1); if (k) x.lineTo(k * w / 24, y); else x.moveTo(0, y); } x.stroke();
      if (alarm && Math.sin(ph * 6) > 0) { x.fillStyle = '#ff4a3a'; x.font = '900 ' + h * 0.4 + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DANGER', w / 2, h / 2); } }, { at: [-6.17, 1.36, -2.8 + i * 1.2], px: 90 }); s.rotation.y = PI / 2; return s; });
    const btn = []; for (let i = 0; i < 12; i++) btn.push(K.box(0.12, 0.05, 0.12, M([0xff4a3a, 0x3aff7a, 0xffd23a, 0x3ac8ff][i % 4], { basic: true }), -5.75 - (i % 2) * 0.3, 0.97, -3.15 + (i >> 1) * 0.58));
    K.box(0.1, 2.5, 1.7, dark, -6.47, 1.25, 3.0); K.box(0.02, 2.3, 1.4, M(0x04070a, { basic: true }), -6.41, 1.15, 3.0); const door = K.group(-6.36, 1.15, 3.0); K.box(0.08, 2.3, 1.4, 0x93a4ac, 0, 0, 0, door); K.box(0.02, 0.5, 0.6, M(0xbfe8ff, { basic: true }), 0.045, 0.55, 0, door); K.box(0.02, 0.2, 1.4, 0xe8c83a, 0.045, -0.95, 0, door);
    const exit = K.sign(['EXIT'], 0.8, 0.3, { bg: '#0a3a1a', fg: '#7dff9a', size: 0.22 }); exit.position.set(-6.4, 2.75, 3.0); exit.rotation.y = PI / 2; K.scene.add(exit);
    K.paint(2.4, 0.7, (x, w, h) => { x.fillStyle = 'rgba(232,200,58,0.85)'; x.beginPath(); x.moveTo(w * 0.04, h / 2); x.lineTo(w * 0.2, h * 0.12); x.lineTo(w * 0.2, h * 0.36); x.lineTo(w * 0.42, h * 0.36); x.lineTo(w * 0.42, h * 0.64); x.lineTo(w * 0.2, h * 0.64); x.lineTo(w * 0.2, h * 0.88); x.closePath(); x.fill(); x.font = '900 ' + h * 0.6 + FONT; x.textBaseline = 'middle'; x.fillText('EXIT', w * 0.48, h * 0.54); }, { flat: true, clear: true, at: [-4.3, 0.012, 3.0], px: 80 });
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
    /* the cast */
    const B = K.goo({ x: TK.x, z: TK.z, R: 0.34 }); B.b.tune.length = 0.4; B.b.tune.spread = 0.5; /* (its reach kept inside the glass until it breaks) */
    const sci = K.person('worker', { at: V(-3.05, 0, -0.4), s: 0.36, skin: { outfit: { shirt: 0xf6f6f0, pants: 0x3a4250, hair: 0xe4e4e4, tie: 0x2a8a5a } } }); sci.rotation.y = PI / 2;
    const hand = K.person('worker', { at: V(3.6, 0, 0.85), s: 0.36, skin: CHAR_SKINS.hazmat });
    const clip = K.group(0, 0, 0), page = K.sign(['EXPERIMENT 7', 'MOOD:', 'HUNGRY'], 0.3, 0.4, { bg: '#fffff0', fg: '#1a1a6a', size: 0.075, px: 600 }), page2 = K.sign(['EXPERIMENT 7', 'MOOD:', 'STILL', 'HUNGRY'], 0.3, 0.4, { bg: '#fffff0', fg: '#a8180a', size: 0.07, px: 600 });
    K.box(0.34, 0.46, 0.02, 0xa8784a, 0, 0, 0, clip); K.box(0.14, 0.05, 0.03, 0x8a9aa0, 0, 0.2, 0.012, clip); clip.add(page, page2); page.position.z = page2.position.z = 0.012; page2.visible = false; clip.rotation.order = 'YXZ';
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
    return { dur: 16, logo: { at: 13.4, style: 'goo' },
      shots: [
        sh(0, [-0.2, 0.9, -0.2], [30, 40, 30], [-0.2, 0.8, -0.3], [36, 37, 25], 27), /* the whole lab from above */
        sh(2.3, [-0.9, 1.1, -0.4], [42, 31, 12.5], [-0.7, 1.0, -0.4], [38, 33, 10.5], 27), /* the lever, the zapper, the tank */
        sh(4.6, CL, [YAW, 34, 3.5], CL, [YAW, 34, 3.0], 27), /* the clipboard */
        sh(6.2, [TK.x + 0.2, 0.8, TK.z + 0.3], [30, 24, 6.4], [TK.x + 0.2, 0.8, TK.z + 0.3], [36, 26, 5.2], 27), /* a mouth at the glass; the cracks */
        sh(T0 - 0.02, [-1.0, 0.6, 0.3], [38, 40, 19], [-1.2, 0.6, 0.5], [34, 43, 21.5], 27), /* it bursts; he runs for the door */
        sh(9.6, [1.6, 0.7, 1.2], [42, 38, 15], [2.2, 0.7, 1.0], [47, 36, 13], 27), /* the lab hand, the bench */
        { at: 11.4, fov0: 27, pos: (tt, k) => { L.set(B.at.x + CAM[0] * 0.4, 1.9 + k * 0.3, B.at.z + CAM[1] * 0.4); return P.set(...K.iso(L.x, L.y, L.z, YAW, 24 + 3 * k, 7.6 - 1.4 * k)); }, look: () => L }, /* STILL HUNGRY */
        sh(13.4, [0.4, 0.9, 0], [36, 38, 21], [0, 0.9, -0.3], [30, 44, 31], 27, { e: 'out' }),
      ],
      ev: [
        [0.3, () => K.snd.game('bubble')], [0.9, () => K.say(sci, 'old', 4, { vowel: 'e' })], [2.45, () => K.snd.fx.tick()], [2.7, () => { zap(0x7dff3a); B.size(0.44); }], [3.2, () => { B.look(-3.05, -0.4, 0.9, 0.5, 0.7); K.snd.say('blob', 3); }],
        [3.75, () => K.snd.fx.tick()], [4.0, () => { zap(0xff5ae0); B.size(0.54); }], [4.45, () => { hold = true; }], [4.9, () => K.snd.fx.tick()], [5.2, () => K.snd.fx.tick()], [5.5, () => K.snd.fx.tick()], [5.7, () => K.snd.game('bubble')],
        [6.25, () => { K.snd.fx.squeak(); B.look(TK.x + CAM[0] * 1.5, TK.z + CAM[1] * 1.5, 1.9, 0.7, 0.95); K.snd.say('blob', 2, { pitch: 0.8 }); }], [6.9, () => cracks(1, 0.08)], [7.35, () => cracks(2, 0.12)],
        [7.7, () => { cracks(3, 0.18); fx.pool(V(TK.x + CAM[0] * 1.2, 0, TK.z + CAM[1] * 1.2), 0.5, 0x3ac84a, 12, 0.45); }], [T0, smash], [8.15, () => { alarm = true; K.snd.game('alarm'); }], [8.3, () => { dayA.visible = false; dayB.visible = true; K.snd.fx.bell(); }],
        [8.35, () => { hold = false; sci.userData.panic = true; K.say(sci, 'old', 4, { shout: true, pitch: 1.6 }); }], [8.5, () => { hand.userData.panic = true; }], [9.55, () => K.snd.game('scream')],
        [9.75, () => { handGone = true; B.bite(hand.position.x, hand.position.z, 0.5, 0.7); B.eat(hand, 'person'); B.size(1.1); }], [9.92, () => K.snd.fx.bonk()], [10.0, () => B.go(2.5, 0.7)],
        ...beakers.map((b, i) => [10.25 + i * 0.12, () => { if (i % 2 === 0) B.bite(b.position.x, b.position.z, 0.8, 0.6); B.eat(b, 'item'); }]), [10.35, () => K.snd.fx.gulp()], [10.75, () => { sink(sinks, isl, 10.75, 0.7); K.snd.fx.gulp(); B.size(1.45); }], [11.1, () => { K.snd.fx.gulp(); B.go(1.2, 1.2); }],
        [11.45, () => { page.visible = false; page2.visible = true; K.snd.say('blob', 3, { pitch: 0.8 }); }], [12.6, () => K.snd.fx.burp()], [13.8, () => { B.look(5.6, -1.9, 1.6, 0.9, 0.85); K.snd.say('blob', 2, { pitch: 0.7 }); }],
      ],
      update(t, dt) {
        /* the tank: bubbles, the lamps, the glass shaking as it cracks */
        const sk = t > 6.9 && t < T0 ? 0.008 + 0.03 * span(t, 6.9, T0, ease.lin) : 0; glass.position.x = crack.position.x = TK.x + Math.sin(t * 70) * sk; glass.position.z = crack.position.z = TK.z + Math.cos(t * 53) * sk;
        bub.forEach((b, i) => { const k = (t * 0.45 + i / bub.length) % 1; b.position.set(TK.x + Math.sin(i * 2.4) * 0.6, 0.2 + k * 1.0, TK.z + Math.cos(i * 2.4) * 0.6); });
        zapK = Math.max(0, zapK - dt * 4); tl.intensity = (out ? 2 : 6) + zapK * 30; tip.scale.setScalar(0.14 * (1 + zapK * 2 + (out ? Math.random() * 0.7 : 0))); leds.forEach((l, i) => { l.visible = out ? Math.sin(t * 16 + i) > 0 : Math.sin(t * 3 - i) > -0.5; });
        lever.rotation.z = 0.6 - 1.2 * (span(t, 2.45, 2.65) - span(t, 3.0, 3.3) + span(t, 3.75, 3.95) - span(t, 4.25, 4.5));
        scrT += dt; if (scrT > 0.16) { scrT = 0; ph += 0.16; for (const s of scr) s.userData.redraw(); } btn.forEach((b, i) => { b.visible = alarm ? Math.sin(t * 14 + i) > 0 : Math.sin(t * (1.5 + i % 3) + i * 1.7) > -0.4; });
        spec.forEach((g, i) => { g.userData.pet.position.set(Math.sin(t * (out ? 9 : 1.3) + i) * 0.08, 0.7 + Math.sin(t * 1.7 + i * 2) * 0.12, Math.cos(t * (out ? 7 : 1.1) + i) * 0.08); });
        /* the alarm: red lamps turning, the light bars flickering */
        const red = out && t > 8.15; al.intensity = red ? 11 * (0.5 + 0.5 * Math.sin(t * 8)) : 0; beaconM.color.setHex(red && Math.sin(t * 8) > 0 ? 0xff3a2a : 0x4a0c0d); K.hemi.intensity = out ? 1.1 : 1.5; for (const l of bars) l.visible = !(out && t < T0 + 2.6 && Math.sin(t * 23) > 0.5);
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
        else if (t < 11.45) { const k = span(t, 8.35, 8.7, ease.in); clip.position.set(-2.73 + (CF.x + 2.73) * k, 0.56 + (CF.y - 0.56) * k, -0.14 + (CF.z + 0.14) * k); clip.rotation.set(-0.59 + (-PI / 2 + 0.59) * k, yr + 0.5 * k, 0); clip.scale.setScalar(1.3 - 0.3 * k); }
        else { const k = span(t, 11.45, 12.0, ease.out), ux = c.x + CAM[0] * B.R * 0.3, uz = c.z + CAM[1] * B.R * 0.3, uy = 1.15 + B.R * 0.95 + Math.sin(t * 3) * 0.05; clip.position.set(CF.x + (ux - CF.x) * k, CF.y + (uy - CF.y) * k, CF.z + (uz - CF.z) * k); clip.rotation.set(-PI / 2 + (PI / 2 - 0.45) * k, yr + 0.5 * (1 - k), Math.sin(t * 2) * 0.06 * k); clip.scale.setScalar(1 + 1.3 * k);
          stalk.visible = k > 0.5; const y1 = clip.position.y - 0.45; stalk.position.set(ux, y1 / 2 + 0.1, uz - 0.03); stalk.scale.set(0.1, Math.max(0.01, y1 - 0.2), 0.1); }
      } };
  },
  /* ---------- end of the blob films ---------- */
};
