/* Horde Havoc! collections: the shared parts library (Dec 13 2026, Sean's zombie collection expansion).
   Every collection is built from these on figure2's kit: one merged skinned mesh per zombie (one draw), parts riding the same
   11 bones (body, legL/R, knL/R, armL/R, elL/R, head, jaw), colours baked into the vertices except the four colour slots
   (shirt, trousers, skin, hair: SL1-SL4) that each zombie gets from its collection's palette. Parts are unit shapes from
   figure2 (box, cube, limb, limb8, ico, ico1, head, gourd, dome, cone, spike, tri, rib, disc, tube, ball, wheel), so no new
   geometry is kept: a shape is made once per look and variant and cached by figure2.
   Model space: feet at y 0, hips ~1.0, chest 1.41, shoulders 1.64 (x +-0.43), neck 1.72, head centre 2.12 (half size ~0.37),
   face front z 0.33, back is -z. Zombie arms reach forward (the arm bones turn them), so hand parts sit at y ~1.0 on elL/elR. */
import { human, sh, mix, rng, SL1, SL2, SL3, SL4 } from '../figure2.js';

const { PI, sin, cos, abs, min, max } = Math;
export const HY = 2.12, F = 0.33;
export { sh, mix, SL1, SL2, SL3, SL4 };

/* X(K, o, v): the helpers for one figure. o: its colours (slot objects or fixed hex), v: { vari, seed, eye, ... } */
export function X(K, o, v) { const { add, sym } = K, R = rng((v.seed || 1) * 7907 + (v.vari || 0) * 131 + 17), eye = v.eye ?? 0xb4ff5a;
  const x = { add, sym, R, eye, o, v, PI, sin, cos, abs, min, max, HY, F };
  const pick = (a) => a[(R() * a.length) | 0]; x.pick = pick;

  /* ---------- bodies ---------- */
  /* a humanoid from the neck down (figure2's person: legs, boots, hips, torso, sleeves, mitten hands, torn zombie hems).
     opt: build (width), shirt/pants/skin/shoes/boots/belt/hands colours, longSleeve, noBelt, noCollar, noPocket, tidy (no torn bits) */
  x.body = (opt = {}) => human(K, { shirt: opt.shirt ?? SL1, pants: opt.pants ?? SL2, skin: opt.skin ?? SL3, hair: null, shoes: opt.shoes ?? 0x2a2420, boots: opt.boots, bootBand: opt.bootBand, belt: opt.belt, buckle: opt.buckle, hands: opt.hands,
    longSleeve: opt.longSleeve, sleeve: opt.sleeve, cuff: opt.cuff, noBelt: opt.noBelt, noCollar: opt.noCollar ?? true, noPocket: opt.noPocket ?? true, collar: opt.collar },
    { zombie: !opt.tidy, noHead: true, build: opt.build || 1, seed: v.seed || 1 });
  /* a long robe or dress over the legs, flaring to the ground */
  x.robe = (col, { top = 1.12, w = 0.78, flare = 1.45, d = 0.52, hem = null } = {}) => { add('box', 'body', col, [w, top, d], [0, top / 2 - 0.02, 0], { taper: [flare, 1] }); if (hem != null) add('box', 'body', hem, [w * flare + 0.02, 0.07, d * flare * 0.9], [0, 0.05, 0], { flat: true }); };
  /* a round blob body (slimes, burgers): one big faceted ball on the hips with stubby legs under it */
  x.ball = (col, { r = 0.62, y = 1.2, sq = 1, kind = 'ico1' } = {}) => add(kind, 'body', col, [r * 2, r * 2 * sq, r * 1.8], [0, y, 0]);
  x.stubLegs = (col, shoe = 0x2a2420) => { for (const sd of [-1, 1]) { const kb = sd < 0 ? 'knL' : 'knR'; add('limb', sd < 0 ? 'legL' : 'legR', col, [0.22, 0.5, 0.22], [0.17 * sd, 0.72, 0]); add('limb', kb, col, [0.2, 0.4, 0.2], [0.17 * sd, 0.3, 0]); add('box', kb, shoe, [0.24, 0.14, 0.36], [0.17 * sd, 0.07, 0.05]); } };
  x.stubArms = (col, hand = null) => { for (const sd of [-1, 1]) { add('limb', sd < 0 ? 'armL' : 'armR', col, [0.16, 0.34, 0.16], [0.46 * sd, 1.48, 0]); add('limb', sd < 0 ? 'elL' : 'elR', col, [0.14, 0.3, 0.14], [0.46 * sd, 1.18, 0]); add('box', sd < 0 ? 'elL' : 'elR', hand ?? col, [0.15, 0.15, 0.12], [0.46 * sd, 1.0, 0]); } };

  /* ---------- heads (on the head bone, centred HY) ---------- */
  x.head = (col = SL3, s = [0.72, 0.76, 0.68], y = HY, z = 0) => add('head', 'head', col, s, [0, y, z], { sculpt: (p) => { if (p.y < 0) { const k = 1 - min(1, -p.y * 2) * 0.28; p.x *= k; } if (p.z > 0.25 && p.y > 0.04 && p.y < 0.22) p.z += 0.035; } });
  x.bigHead = (col = SL3, k = 1.3) => x.head(col, [0.72 * k, 0.76 * k, 0.68 * k], HY + 0.1 * (k - 1));
  x.boxHead = (col = SL3, s = [0.7, 0.66, 0.62], y = HY) => add('box', 'head', col, s, [0, y, 0]);
  x.longHead = (col = SL3) => add('head', 'head', col, [0.6, 0.98, 0.62], [0, HY + 0.12, 0], { sculpt: (p) => { if (p.y < 0) p.x *= 1 - min(1, -p.y * 2) * 0.35; } });
  x.egg = (col = SL3, s = 1) => add('head', 'head', col, [0.64 * s, 0.84 * s, 0.6 * s], [0, HY + 0.06, 0], { sculpt: (p) => { if (p.y < 0) { p.x *= 1 - min(1, -p.y * 2) * 0.22; p.z *= 1 - min(1, -p.y * 2) * 0.12; } } });
  x.neck = (col = SL3, h = 0.18) => add('limb', 'body', col, [0.17, h, 0.17], [0, 1.72, 0]);
  x.ears = (kind, col = SL3, inner = null) => { for (const sd of [-1, 1]) {
    if (kind === 'round') add('ico1', 'head', col, [0.12, 0.16, 0.08], [0.37 * sd, HY, 0]);
    else if (kind === 'point') add('spike', 'head', col, [0.08, 0.3, 0.12], [0.4 * sd, HY + 0.08, -0.02], { rz: -1.25 * sd });
    else if (kind === 'cat') { add('spike', 'head', col, [0.2, 0.3, 0.12], [0.22 * sd, HY + 0.42, -0.02], { rz: -0.25 * sd }); if (inner != null) add('spike', 'head', inner, [0.11, 0.18, 0.05], [0.22 * sd, HY + 0.4, 0.03], { rz: -0.25 * sd }); }
    else if (kind === 'bunny') { add('box', 'head', col, [0.13, 0.52, 0.08], [0.15 * sd, HY + 0.58, -0.04], { rz: -0.15 * sd, taper: [0.8, 0.9] }); if (inner != null) add('box', 'head', inner, [0.07, 0.4, 0.03], [0.15 * sd, HY + 0.58, 0.0], { rz: -0.15 * sd }); }
    else if (kind === 'bear') { add('ico1', 'head', col, [0.2, 0.2, 0.1], [0.3 * sd, HY + 0.34, -0.04]); if (inner != null) add('ico', 'head', inner, [0.11, 0.11, 0.04], [0.3 * sd, HY + 0.34, 0.01]); }
    else if (kind === 'flap') add('box', 'head', col, [0.34, 0.42, 0.06], [0.42 * sd, HY - 0.02, -0.02], { ry: -0.5 * sd, rz: 0.2 * sd, taper: [0.7, 1] });
    else if (kind === 'fin') add('tri', 'head', col, [0.08, 0.3, 0.22], [0.4 * sd, HY + 0.05, 0], { ry: PI / 2, rz: -0.6 * sd }); } };

  /* ---------- faces ---------- */
  /* eyes: pair | one | three | slits | x (stitched shut) | none | dots | big | uneven ; col: glow colour ; y: eye line */
  x.eyes = (kind = 'pair', col = eye, { y = HY + 0.04, z = F, sock = 0x1a1414, gap = 0.135, size = 1 } = {}) => {
    const one = (ex, s) => { add('box', 'head', sock, [0.17 * s, 0.15 * s, 0.04], [ex, y, z - 0.005], { flat: true }); add('ico', 'head', col, [0.1 * s, 0.1 * s, 0.05], [ex, y, z + 0.02], { glow: true }); };
    if (kind === 'pair') { one(-gap, size); one(gap, size); }
    else if (kind === 'uneven') { one(-gap, size * 1.2); add('box', 'head', sock, [0.15, 0.08, 0.04], [gap, y - 0.01, z - 0.005], { flat: true, rz: -0.15 }); add('box', 'head', col, [0.1, 0.035, 0.03], [gap, y - 0.01, z + 0.02], { glow: true, rz: -0.15 }); }
    else if (kind === 'one') { add('box', 'head', sock, [0.26 * size, 0.24 * size, 0.04], [0, y, z - 0.005], { flat: true }); add('ico1', 'head', 0xffffff, [0.2 * size, 0.2 * size, 0.08], [0, y, z + 0.02]); add('ico', 'head', col, [0.09 * size, 0.09 * size, 0.05], [0, y, z + 0.06], { glow: true }); }
    else if (kind === 'big') for (const sd of [-1, 1]) { add('ico1', 'head', 0xffffff, [0.22 * size, 0.24 * size, 0.08], [sd * gap * 1.1, y, z + 0.01]); add('ico', 'head', col, [0.1 * size, 0.12 * size, 0.05], [sd * gap * 1.1, y - 0.01, z + 0.05], { glow: true }); }
    else if (kind === 'three') { one(-gap * 1.2, 0.8); one(gap * 1.2, 0.8); one(0, 0.85); }
    else if (kind === 'slits') for (const sd of [-1, 1]) add('box', 'head', col, [0.16, 0.035, 0.03], [sd * gap, y, z + 0.015], { glow: true, rz: 0.25 * sd });
    else if (kind === 'dots') for (const sd of [-1, 1]) add('ico', 'head', col, [0.07, 0.07, 0.04], [sd * gap, y, z + 0.015], { glow: true });
    else if (kind === 'x') for (const sd of [-1, 1]) { add('box', 'head', sock, [0.15, 0.03, 0.03], [sd * gap, y, z + 0.01], { flat: true, rz: 0.75 }); add('box', 'head', sock, [0.15, 0.03, 0.03], [sd * gap, y, z + 0.01], { flat: true, rz: -0.75 }); }
    else if (kind === 'hollow') for (const sd of [-1, 1]) add('box', 'head', 0x070507, [0.16, 0.17, 0.04], [sd * gap, y, z - 0.005], { flat: true }); };
  /* mouths: teeth | grin | fangs | stitch | o | flat | jaw (a hanging jaw with teeth on the jaw bone) */
  x.mouth = (kind = 'teeth', { y = HY - 0.13, z = F, w = 0.3, tooth = 0xe4ddb8, dark = 0x220a0a } = {}) => {
    if (kind === 'none') return;
    if (kind === 'grin') { add('box', 'head', dark, [w * 1.4, 0.09, 0.04], [0, y + 0.01, z - 0.02], { flat: true }); for (let i = 0; i < 6; i++) add('box', 'head', tooth, [w * 0.2, 0.05, 0.03], [(i - 2.5) * w * 0.23, y + 0.03, z], { flat: true }); return; }
    if (kind === 'stitch') { add('box', 'head', dark, [w * 1.2, 0.025, 0.03], [0, y, z], { flat: true }); for (let i = 0; i < 5; i++) add('box', 'head', 0xd8d0b8, [0.025, 0.09, 0.03], [(i - 2) * w * 0.27, y, z + 0.01], { flat: true }); return; }
    if (kind === 'o') { add('ico', 'head', dark, [0.12, 0.14, 0.05], [0, y, z - 0.01], { flat: true }); return; }
    if (kind === 'flat') { add('box', 'head', dark, [w, 0.035, 0.03], [0, y, z], { flat: true }); return; }
    add('box', 'head', dark, [w, 0.07, 0.05], [0, y, z - 0.03], { flat: true });
    for (const [tx, h] of [[-0.08, 0.07], [0.01, 0.05], [0.08, 0.08]]) add('spike', 'head', tooth, [0.05, h, 0.04], [tx * w / 0.3, y - 0.005, z - 0.01], { rx: PI });
    if (kind === 'fangs') for (const sd of [-1, 1]) add('spike', 'head', 0xffffff, [0.045, 0.11, 0.04], [0.07 * sd, y - 0.04, z], { rx: PI });
    if (kind === 'jaw') { add('box', 'jaw', sh(o.skin ?? 0x888888, 0.82), [0.4, 0.11, 0.27], [0, HY - 0.2, 0.12], { taper: [0.8, 1] }); for (const tx of [-0.07, 0.06]) add('spike', 'jaw', tooth, [0.05, 0.06, 0.04], [tx, HY - 0.15, 0.24]); } };
  x.brow = (col, { y = HY + 0.14, w = 0.58, rz = 0.08 } = {}) => add('box', 'head', col, [w, 0.09, 0.1], [0, y, F - 0.01], { rz });
  x.nose = (col, kind = 'nub') => { if (kind === 'nub') add('ico', 'head', col, [0.1, 0.13, 0.12], [0, HY - 0.05, F + 0.03]); else if (kind === 'ball') add('ico1', 'head', col, [0.16, 0.16, 0.16], [0, HY - 0.04, F + 0.07]); else if (kind === 'long') add('spike', 'head', col, [0.08, 0.26, 0.08], [0, HY - 0.04, F + 0.12], { rx: PI / 2 }); };
  x.cheeks = (col) => sym('box', 'head', col, [0.11, 0.06, 0.02], [-0.21, HY - 0.07, F - 0.03], { flat: true });
  x.stitches = (y, x0, x1, z = F + 0.005, col = 0x2a1a1a, rz = 0) => { const n = max(2, Math.round(abs(x1 - x0) / 0.07)); add('box', 'head', col, [abs(x1 - x0), 0.02, 0.02], [(x0 + x1) / 2, y, z], { flat: true, rz }); for (let i = 0; i <= n; i++) add('box', 'head', col, [0.02, 0.07, 0.02], [x0 + (x1 - x0) * i / n, y + (x1 - x0) * i / n * Math.tan(rz), z + 0.005], { flat: true }); };
  x.cracks = (col = 0x2a2420, n = 3, z = F + 0.01) => { for (let i = 0; i < n; i++) add('box', 'head', col, [0.02, 0.14 + R() * 0.12, 0.02], [(R() - 0.5) * 0.4, HY + 0.05 + (R() - 0.3) * 0.25, z], { flat: true, rz: (R() - 0.5) * 1.6 }); };

  /* ---------- hair and hats ---------- */
  x.hair = (kind, col = SL4) => {
    if (kind === 'none' || kind === 'bald') return;
    if (kind === 'mop' || kind === 'long' || kind === 'bob') { add('dome', 'head', col, [0.8, 0.62, 0.76], [0, HY + 0.11, -0.03]); add('box', 'head', col, [0.5, 0.11, 0.12], [0.05, HY + 0.3, 0.27], { rz: 0.14 }); sym('box', 'head', col, [0.06, 0.2, 0.1], [-0.35, HY + 0.02, 0.08]); }
    if (kind === 'long') add('box', 'head', col, [0.7, 0.62, 0.18], [0, HY - 0.16, -0.28], { taper: [0.85, 1] });
    if (kind === 'bob') sym('box', 'head', col, [0.12, 0.32, 0.5], [-0.36, HY - 0.06, -0.02]);
    if (kind === 'mane') { add('dome', 'head', col, [0.84, 0.66, 0.8], [0, HY + 0.11, -0.04]); for (let i = 0; i < 5; i++) add('box', 'head', col, [0.18, 0.95 - abs(i - 2) * 0.1, 0.12], [(i - 2) * 0.15, HY - 0.32, -0.3 + abs(i - 2) * 0.03], { taper: [0.55, 1], rz: (i - 2) * 0.06 }); sym('box', 'head', col, [0.13, 0.7, 0.18], [-0.38, HY - 0.2, 0.04], { taper: [0.6, 1] }); }
    if (kind === 'spiky') for (let i = 0; i < 5; i++) add('spike', 'head', col, [0.14, 0.24, 0.14], [-0.24 + i * 0.12, HY + 0.4 - abs(i - 2) * 0.03, -0.02], { rz: (i - 2) * 0.25 });
    if (kind === 'mohawk') { for (let i = 0; i < 5; i++) add('spike', 'head', col, [0.08, 0.3, 0.16], [0, HY + 0.42, 0.2 - i * 0.12], { rx: -0.2 + i * 0.12 }); }
    if (kind === 'afro') add('ico1', 'head', col, [1.05, 0.9, 0.98], [0, HY + 0.24, -0.06]);
    if (kind === 'bun') { add('dome', 'head', col, [0.78, 0.6, 0.74], [0, HY + 0.11, -0.03]); add('ico1', 'head', col, [0.26, 0.24, 0.26], [0, HY + 0.43, -0.18]); }
    if (kind === 'pigtails') { add('dome', 'head', col, [0.78, 0.6, 0.74], [0, HY + 0.11, -0.03]); sym('ico1', 'head', col, [0.2, 0.36, 0.2], [-0.42, HY - 0.08, -0.08]); }
    if (kind === 'slick') { add('dome', 'head', col, [0.76, 0.56, 0.74], [0, HY + 0.12, -0.05]); add('tri', 'head', col, [0.16, 0.14, 0.04], [0, HY + 0.24, F + 0.02], { rz: PI }); }
    if (kind === 'curls') for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; add('ico', 'head', col, [0.22, 0.22, 0.22], [cos(a) * 0.3, HY + 0.3 + sin(i * 1.7) * 0.04, sin(a) * 0.28 - 0.04]); } };
  x.hat = (kind, col = 0x2a2a30, band = 0x8a2a2a) => {
    if (kind === 'top') { add('disc', 'head', col, [0.95, 0.04, 0.95], [0, HY + 0.3, -0.02]); add('limb8', 'head', col, [0.56, 0.5, 0.56], [0, HY + 0.56, -0.02], { taper: [1, 1.1] }); add('limb8', 'head', band, [0.58, 0.08, 0.58], [0, HY + 0.36, -0.02]); }
    else if (kind === 'brim') { add('disc', 'head', col, [1.2, 0.04, 1.2], [0, HY + 0.28, -0.02]); add('dome', 'head', col, [0.72, 0.5, 0.7], [0, HY + 0.25, -0.02]); add('limb8', 'head', band, [0.72, 0.07, 0.7], [0, HY + 0.32, -0.02]); }
    else if (kind === 'floppy') { add('disc', 'head', col, [1.25, 0.05, 1.15], [0, HY + 0.27, -0.02], { rz: 0.12, rx: -0.08 }); add('dome', 'head', col, [0.7, 0.52, 0.68], [0, HY + 0.24, -0.02], { rz: 0.15 }); }
    else if (kind === 'cap') { add('dome', 'head', col, [0.8, 0.52, 0.78], [0, HY + 0.16, -0.02]); add('box', 'head', band, [0.48, 0.04, 0.3], [0, HY + 0.21, 0.38], { rx: -0.1 }); }
    else if (kind === 'cone') add('cone', 'head', col, [0.5, 0.7, 0.5], [0, HY + 0.62, -0.03]);
    else if (kind === 'crown') { add('limb8', 'head', col, [0.6, 0.16, 0.58], [0, HY + 0.4, -0.02]); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; add('spike', 'head', col, [0.1, 0.18, 0.06], [cos(a) * 0.28, HY + 0.55, sin(a) * 0.27 - 0.02]); } add('ico', 'head', band, [0.08, 0.08, 0.05], [0, HY + 0.4, 0.3], { glow: true }); }
    else if (kind === 'hard') { add('dome', 'head', col, [0.84, 0.5, 0.82], [0, HY + 0.18, -0.02]); add('disc', 'head', col, [0.98, 0.04, 0.98], [0, HY + 0.2, 0.02]); add('box', 'head', sh(col, 0.85), [0.1, 0.12, 0.7], [0, HY + 0.36, -0.02]); }
    else if (kind === 'beanie') { add('dome', 'head', col, [0.8, 0.56, 0.78], [0, HY + 0.15, -0.02]); add('limb8', 'head', band, [0.8, 0.1, 0.78], [0, HY + 0.2, -0.02]); add('ico1', 'head', band, [0.16, 0.16, 0.16], [0, HY + 0.47, -0.02]); }
    else if (kind === 'sailor') { add('limb8', 'head', 0xf4f4f0, [0.64, 0.18, 0.62], [0, HY + 0.32, -0.02], { taper: [1, 1.2] }); add('disc', 'head', 0xf4f4f0, [0.72, 0.05, 0.72], [0, HY + 0.4, -0.02]); add('limb8', 'head', 0x2a3a7a, [0.66, 0.05, 0.64], [0, HY + 0.28, -0.02]); }
    else if (kind === 'bowler') { add('disc', 'head', col, [0.92, 0.04, 0.92], [0, HY + 0.27, -0.02]); add('dome', 'head', col, [0.66, 0.6, 0.64], [0, HY + 0.26, -0.02]); }
    else if (kind === 'helmet') { add('ico1', 'head', col, [0.98, 0.96, 0.96], [0, HY + 0.04, -0.02]); add('box', 'head', band, [0.66, 0.4, 0.08], [0, HY + 0.02, F + 0.12], { glow: 0.35 }); } };

  /* ---------- extras ---------- */
  x.horns = (kind, col = 0xe8dcc0) => { for (const sd of [-1, 1]) {
    if (kind === 'curl') for (let i = 0; i < 5; i++) add('ico1', 'head', i === 4 ? sh(col, 1.2) : col, [0.15 - i * 0.02, 0.15 - i * 0.02, 0.15 - i * 0.02], [sd * (0.32 + i * 0.07), HY + 0.32 + i * 0.07 - i * i * 0.012, -0.02 - i * 0.03]);
    else if (kind === 'straight') add('cone', 'head', col, [0.1, 0.34, 0.1], [sd * 0.24, HY + 0.46, 0], { rz: -0.35 * sd });
    else if (kind === 'big') { add('cone', 'head', col, [0.16, 0.56, 0.16], [sd * 0.42, HY + 0.4, 0], { rz: -0.9 * sd }); add('cone', 'head', sh(col, 0.8), [0.1, 0.3, 0.1], [sd * 0.66, HY + 0.68, 0], { rz: -0.1 * sd }); }
    else if (kind === 'small') add('cone', 'head', col, [0.08, 0.18, 0.08], [sd * 0.2, HY + 0.38, 0.05], { rz: -0.3 * sd });
    else if (kind === 'cow') add('cone', 'head', col, [0.08, 0.24, 0.08], [sd * 0.4, HY + 0.24, 0], { rz: -1.1 * sd });
    else if (kind === 'antler') { add('limb', 'head', col, [0.05, 0.5, 0.05], [sd * 0.22, HY + 0.52, -0.05], { rz: -0.35 * sd }); for (const [h, a, l] of [[0.2, 0.9, 0.24], [0.36, 0.5, 0.2], [0.5, 1.2, 0.18]]) add('limb', 'head', col, [0.04, l, 0.04], [sd * (0.22 + h * 0.36 + l * 0.3), HY + 0.32 + h + l * 0.3, -0.05], { rz: -a * sd }); } } };
  x.wings = (kind, col, inner = null, { y = 1.55, s = 1 } = {}) => { for (const sd of [-1, 1]) {
    if (kind === 'bat') { add('tri', 'body', col, [0.7 * s, 0.6 * s, 0.04], [sd * 0.45 * s, y + 0.12, -0.28], { rz: -1.2 * sd, ry: 0.3 * sd }); add('limb', 'body', sh(col, 0.7), [0.04, 0.6 * s, 0.04], [sd * 0.45 * s, y + 0.3, -0.29], { rz: -1.0 * sd }); }
    else if (kind === 'feather') for (let i = 0; i < 4; i++) add('box', 'body', i % 2 && inner != null ? inner : col, [0.18, (0.9 - i * 0.16) * s, 0.05], [sd * (0.32 + i * 0.13) * s, y + 0.05 - i * 0.05, -0.3 - i * 0.02], { rz: -(0.55 + i * 0.3) * sd, taper: [0.45, 1] });
    else if (kind === 'bug') add('box', 'body', col, [0.24 * s, 0.62 * s, 0.03], [sd * 0.2, y, -0.3], { rz: -0.55 * sd, taper: [0.4, 1], glow: 0.25 });
    else if (kind === 'stone') { add('box', 'body', col, [0.3 * s, 0.9 * s, 0.1], [sd * 0.34, y + 0.15, -0.3], { rz: -0.3 * sd, taper: [0.4, 1] }); add('box', 'body', sh(col, 0.8), [0.2 * s, 0.7 * s, 0.08], [sd * 0.5, y + 0.05, -0.32], { rz: -0.75 * sd, taper: [0.35, 1] }); }
    else if (kind === 'bone') { for (let i = 0; i < 3; i++) add('limb', 'body', col, [0.04, (0.7 - i * 0.12) * s, 0.04], [sd * (0.32 + i * 0.12) * s, y + 0.15 - i * 0.06, -0.3], { rz: -(0.5 + i * 0.4) * sd }); } } };
  x.tail = (kind, col, tip = null) => {
    if (kind === 'devil') { for (let i = 0; i < 4; i++) add('limb', 'body', col, [0.06, 0.2, 0.06], [0, 0.98 - i * 0.12, -0.32 - i * 0.12], { rx: 0.9 + i * 0.25 }); add('spike', 'body', tip ?? col, [0.16, 0.18, 0.05], [0, 0.6, -0.78], { rx: 2.4 }); }
    else if (kind === 'bushy') for (let i = 0; i < 4; i++) add('ico1', 'body', i % 2 && tip != null ? tip : col, [0.26 - i * 0.02, 0.26 - i * 0.02, 0.3], [0, 0.98 - i * 0.1, -0.32 - i * 0.17]);
    else if (kind === 'thin') for (let i = 0; i < 5; i++) add('limb', 'body', i === 4 && tip != null ? tip : col, [0.07, 0.18, 0.07], [0, 0.98 + i * 0.05, -0.34 - i * 0.12], { rx: 1.1 - i * 0.18 });
    else if (kind === 'thick') for (let i = 0; i < 4; i++) add('cone', 'body', col, [0.3 - i * 0.06, 0.32, 0.3 - i * 0.06], [0, 0.9 - i * 0.08, -0.35 - i * 0.24], { rx: -1.75 }); };
  x.antennae = (col = 0x2a2a2a, tip = eye, { y = HY + 0.32, spread = 0.16, len = 0.36 } = {}) => { for (const sd of [-1, 1]) { add('limb', 'head', col, [0.035, len, 0.035], [sd * spread, y + len / 2 - 0.05, 0], { rz: -0.3 * sd }); add('ico', 'head', tip, [0.08, 0.08, 0.08], [sd * (spread + len * 0.29), y + len - 0.07, 0], { glow: true }); } };
  x.cape = (col, lining = null, { collar = false, w = 0.86, len = 1.2 } = {}) => { add('box', 'body', col, [w, len, 0.06], [0, 1.78 - len / 2, -0.27], { taper: [1.35, 0.95], rx: 0.08 }); if (lining != null) add('box', 'body', lining, [w - 0.06, len - 0.07, 0.03], [0, 1.8 - len / 2, -0.23], { taper: [1.3, 0.95], rx: 0.08 });
    if (collar) { add('box', 'body', col, [0.8, 0.42, 0.05], [0, 1.9, -0.18], { rx: 0.35, taper: [0.75, 1.25] }); if (lining != null) add('box', 'body', lining, [0.74, 0.38, 0.03], [0, 1.9, -0.15], { rx: 0.35, taper: [0.75, 1.25] }); } };
  x.pack = (col, { w = 0.46, h = 0.52, y = 1.4 } = {}) => { add('box', 'body', col, [w, h, 0.24], [0, y, -0.34]); add('box', 'body', sh(col, 0.8), [w * 0.8, h * 0.4, 0.07], [0, y - h * 0.25, -0.47]); };
  x.glasses = (col = 0x1a1a1a, lens = 0x1a1a1a, { y = HY + 0.04, big = 1 } = {}) => { for (const sd of [-1, 1]) add('box', 'head', lens, [0.2 * big, 0.14 * big, 0.04], [sd * 0.15, y, F + 0.04], { flat: true }); add('box', 'head', col, [0.5 * big, 0.03, 0.04], [0, y + 0.05, F + 0.05], { flat: true }); };
  x.bowtie = (col, y = 1.7) => { sym('tri', 'body', col, [0.14, 0.16, 0.05], [-0.08, y, 0.22], { rz: PI / 2 }); add('ico', 'body', sh(col, 0.8), [0.06, 0.06, 0.05], [0, y, 0.24]); };
  x.buttons = (col, n = 3, { x0 = 0, y0 = 1.55, dy = 0.14, s = 0.07 } = {}) => { for (let i = 0; i < n; i++) add('disc', 'body', col, [s, 0.02, s], [x0, y0 - i * dy, 0.215], { rx: PI / 2 }); };
  x.collar = (col, big = 1) => { for (const sd of [-1, 1]) add('tri', 'body', col, [0.22 * big, 0.22 * big, 0.04], [0.12 * sd, 1.68, 0.2], { rz: PI - 0.5 * sd }); };
  x.pads = (col, kind = 'round') => { for (const sd of [-1, 1]) { const ab = sd < 0 ? 'armL' : 'armR'; if (kind === 'round') add('ico1', ab, col, [0.34, 0.2, 0.36], [0.46 * sd, 1.7, 0]); else if (kind === 'spike') { add('ico1', ab, col, [0.32, 0.18, 0.34], [0.46 * sd, 1.7, 0]); for (let i = 0; i < 3; i++) add('spike', ab, 0xd8d8d8, [0.05, 0.14, 0.05], [0.46 * sd + (i - 1) * 0.08, 1.82, 0], { rz: (1 - i) * 0.3 }); } else if (kind === 'box') add('box', ab, col, [0.3, 0.16, 0.34], [0.47 * sd, 1.72, 0]); } };
  x.scarf = (col, tail = true) => { add('limb8', 'body', col, [0.36, 0.12, 0.34], [0, 1.72, 0]); if (tail) add('box', 'body', col, [0.1, 0.4, 0.04], [0.12, 1.5, 0.22], { rz: 0.1 }); };
  x.belt = (col, buckle = 0xd8b040, y = 1.1) => { add('box', 'body', col, [0.62, 0.08, 0.42], [0, y, 0], { flat: true }); add('box', 'body', buckle, [0.12, 0.09, 0.04], [0, y, 0.21], { flat: true }); };
  x.inHand = (side, fn) => fn(side < 0 ? 'elL' : 'elR', 0.46 * side); /* something held: (bone, x) at the hand (y ~1.0) */
  x.gloves = (col, big = 1.3) => { for (const sd of [-1, 1]) add('ico1', sd < 0 ? 'elL' : 'elR', col, [0.24 * big, 0.22 * big, 0.2 * big], [0.46 * sd, 0.98, 0.02]); };
  x.bigShoes = (col, s = 1.3) => { for (const sd of [-1, 1]) add('box', sd < 0 ? 'knL' : 'knR', col, [0.28 * s, 0.16, 0.46 * s], [0.16 * sd, 0.08, 0.1]); };
  x.bolts = (col = 0x9aa0a8) => { for (const sd of [-1, 1]) add('limb', 'body', col, [0.07, 0.24, 0.07], [0.13 * sd, 1.74, 0], { rz: PI / 2 }); };
  x.strings = (col = 0xe8e8e8) => { for (const [bx, b, y] of [[-0.46, 'elL', 1.0], [0.46, 'elR', 1.0], [0, 'head', HY + 0.36]]) add('limb', b, col, [0.012, 1.0, 0.012], [bx, y + 0.52, 0.02], { glow: 0.5 }); };
  x.glowBits = (col, n, { y = 1.5, r = 0.55, s = 0.07, bone = 'body' } = {}) => { for (let i = 0; i < n; i++) { const a = R() * PI * 2; add('ico', bone, col, [s, s, s], [cos(a) * r, y + (R() - 0.5) * 0.6, sin(a) * r], { glow: true }); } };
  x.ribs = (col = 0xe8dcc0, y = 1.4) => { for (let i = 0; i < 3; i++) add('box', 'body', col, [0.4 - i * 0.04, 0.035, 0.02], [0, y + 0.12 - i * 0.1, 0.215], { flat: true }); add('box', 'body', col, [0.04, 0.34, 0.02], [0, y + 0.02, 0.22], { flat: true }); };
  x.patch = (col, x0, y0, w = 0.16, h = 0.14, bone = 'body', z = 0.215) => add('box', bone, col, [w, h, 0.02], [x0, y0, z], { flat: true });
  return x; }
