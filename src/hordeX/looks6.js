/* Horde Havoc! collections, part 6: science fiction (The Visitors, Astronots, Black Holes, The Glitched, Cosmic Horrors) and the
   last of the comedy ones (Disco Dead, Influenzers). v.vari is the variant (data.js); SL1-SL4 the palette (shirt, trousers, skin, hair). */
import { X, sh, mix, SL1, SL2, SL3, SL4, HY, F } from './kitx.js';
const { PI, sin, cos, abs } = Math;
const BLACK = 0x161416, BONE = 0xe8e2cf, GOLD = 0xe8c040, CHROME = 0xd8dce4;

export const LOOKS6 = {
  /* THE VISITORS: grey aliens: a big tall head, huge glossy black eyes, a tiny mouth, thin limbs, a shiny suit, a little device */
  grey(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, cmd = n === 5;
    x.body({ build: 0.8, tidy: true, longSleeve: true, shirt: SL1, pants: SL2, skin: SL3, hands: SL3, shoes: sh(SL1, 0.7), noBelt: true, cuff: sh(SL1, 0.8) });
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) add('limb', sd < 0 ? 'elL' : 'elR', SL3, [0.03, 0.2, 0.03], [0.43 * sd + (i - 1) * 0.04, 0.86, 0.02]);
    add('box', 'body', 0x2a6a8a, [0.2, 0.2, 0.02], [0, 1.5, 0.212], { flat: true }); add('ico', 'body', 0x5affd8, [0.08, 0.08, 0.03], [0, 1.5, 0.225], { glow: true });
    add('limb', 'body', SL3, [0.1, 0.24, 0.1], [0, 1.8, 0]); add('head', 'head', SL3, [0.8, 1.0, 0.8], [0, HY + 0.2, 0], { sculpt: (p) => { if (p.y < 0) { const k = 1 - Math.min(1, -p.y * 2) * 0.62; p.x *= k; p.z *= 0.6 + k * 0.4; } } });
    for (const sd of [-1, 1]) { add('ico1', 'head', 0x0a0a10, [0.24, 0.34, 0.1], [0.17 * sd, HY + 0.08, 0.3], { rz: 0.5 * sd, ry: 0.25 * sd }); add('ico', 'head', 0xffffff, [0.05, 0.05, 0.03], [0.14 * sd, HY + 0.14, 0.35], { glow: true }); }
    add('box', 'head', 0x3a2a2a, [0.06, 0.015, 0.02], [0, HY - 0.16, 0.26], { flat: true });
    if (n === 4) { add('ico1', 'head', 0xc8f0ff, [1.0, 1.2, 1.0], [0, HY + 0.22, 0], { glow: 0.15 }); add('limb8', 'head', CHROME, [0.7, 0.1, 0.7], [0, HY - 0.32, 0]); }
    else x.antennae(CHROME, 0x5affd8, { y: HY + 0.6, spread: 0.12, len: 0.24 });
    if (n === 3) x.pads(CHROME, 'round');
    if (cmd) { x.cape(0x2a2a3a, 0x5affd8, { collar: true }); add('box', 'head', GOLD, [0.6, 0.06, 0.5], [0, HY + 0.62, -0.05]); for (let i = 0; i < 3; i++) add('ico', 'body', [0xff3a3a, 0x5affd8, GOLD][i], [0.06, 0.06, 0.03], [-0.2 + i * 0.07, 1.6, 0.215], { glow: true }); }
    x.inHand(1, (b, hx) => { add('box', b, CHROME, [0.08, 0.08, 0.3], [hx, 0.98, 0.16]); add('ico', b, 0x5affd8, [0.06, 0.06, 0.06], [hx, 0.98, 0.33], { glow: true }); }); },

  /* ASTRONOTS: undead astronauts: a big round helmet with a cracked visor and a skull inside, a puffy torn suit, an air pack,
     loose hoses, moon dust on the boots */
  astro(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, bare = n === 4, cosmic = n === 5;
    x.body({ build: 1.12, tidy: !bare, longSleeve: true, shirt: SL1, pants: SL2, skin: bare ? BONE : SL1, hands: 0xd8d8d8, boots: 0xd8d8d8, bootBand: 0x9a9a9a, noBelt: true, cuff: 0xc84a2a });
    for (const sd of [-1, 1]) { add('limb', sd < 0 ? 'armL' : 'armR', 0xc84a2a, [0.22, 0.05, 0.23], [0.43 * sd, 1.6, 0]); add('limb', sd < 0 ? 'knL' : 'knR', 0x9a9a9a, [0.27, 0.06, 0.28], [0.16 * sd, 0.45, 0]); }
    add('box', 'body', 0xc8ccd4, [0.36, 0.26, 0.04], [0, 1.45, 0.22]); for (let i = 0; i < 3; i++) add('ico', 'body', [0xff3a3a, 0x3aff5a, 0xffd020][i], [0.05, 0.05, 0.03], [-0.1 + i * 0.1, 1.45, 0.245], { glow: true }); add('box', 'body', 0x2a3a8a, [0.14, 0.1, 0.02], [-0.22, 1.6, 0.21], { flat: true });
    if (bare) { x.ribs(0x2a2a2a, 1.42); x.patch(0x2a2a2a, 0.2, 1.25, 0.2, 0.22); }
    x.pack(0xe8e8e4, { w: 0.56, h: 0.62, y: 1.42 }); for (let i = 0; i < 2; i++) add('limb', 'body', 0x9a9a9a, [0.05, 0.5, 0.05], [-0.18 + i * 0.36, 1.25, -0.3 + i * 0.05], { rz: 0.8 - i * 1.6, rx: 0.4 });
    x.neck(0xd8d8d8, 0.22); add('ico1', 'head', BONE, [0.5, 0.54, 0.5], [0, HY, 0]); x.eyes('hollow', 0x070507, { gap: 0.1, z: 0.24 }); for (const sd of [-1, 1]) add('ico', 'head', x.eye, [0.05, 0.05, 0.03], [0.1 * sd, HY + 0.04, 0.26], { glow: true }); for (let i = 0; i < 4; i++) add('box', 'head', 0x2a2420, [0.02, 0.05, 0.02], [-0.06 + i * 0.04, HY - 0.16, 0.23], { flat: true });
    if (n !== 4) { add('ico1', 'head', 0xf0f0ec, [1.0, 1.0, 0.98], [0, HY + 0.04, -0.04], { sculpt: (p) => { if (p.z > 0.2 && p.y > -0.3 && p.y < 0.3) p.z = 0.2; } }); add('box', 'head', cosmic ? 0x2a1a5a : 0x3a4a5a, [0.62, 0.46, 0.04], [0, HY + 0.02, 0.27], { glow: cosmic ? 0.3 : 0.12 });
      if (n === 3 || n === 0) for (let i = 0; i < 3; i++) add('box', 'head', 0xf4f4f4, [0.02, 0.24, 0.02], [0.08 + i * 0.05, HY + 0.06, 0.3], { glow: 0.6, rz: 0.6 - i * 0.7 }); if (n === 3) add('box', 'head', 0x070507, [0.2, 0.14, 0.02], [0.12, HY + 0.12, 0.295], { flat: true }); }
    if (cosmic) { x.glowBits(0xb88aff, 6, { y: 1.6, r: 0.6, s: 0.06 }); for (let i = 0; i < 6; i++) add('ico', 'head', 0xffffff, [0.03, 0.03, 0.02], [cos(i * 1.3) * 0.22, HY + 0.02 + sin(i * 2.1) * 0.16, 0.3], { glow: true }); }
    for (let i = 0; i < 4; i++) add('ico', i % 2 ? 'knL' : 'knR', 0xb8b0a0, [0.12, 0.05, 0.1], [i % 2 ? -0.16 : 0.16, 0.1, 0.12]); },

  /* BLACK HOLES: pitch-black figures speckled with stars, a glowing ring where a face should be, rocks in orbit round them */
  hole(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, RING = SL4, ecl = n === 5;
    x.body({ tidy: true, longSleeve: true, shirt: SL1, pants: SL2, skin: SL3, hands: SL3, shoes: SL3, noBelt: true });
    for (let i = 0; i < 14; i++) add('ico', i % 3 ? 'body' : (i % 2 ? 'knL' : 'armR'), 0xffffff, [0.03, 0.03, 0.02], [i % 3 ? cos(i * 2.3) * 0.25 : (i % 2 ? -0.16 : 0.43), i % 3 ? 1.1 + (i * 0.73 % 0.7) : (i % 2 ? 0.4 : 1.5), 0.215], { glow: true });
    for (let i = 0; i < 5; i++) add('ico', 'body', mix(RING, 0x000000, 0.4), [0.2, 0.2, 0.03], [cos(i * 1.7) * 0.18, 1.2 + i * 0.1, 0.21], { glow: 0.4, flat: true });
    x.neck(SL3); add('ico1', 'head', SL3, [0.74, 0.76, 0.7], [0, HY, 0]);
    add('rib', 'head', RING, [0.6, 0.6, 0.6], [0, HY, F + 0.02], { rx: PI / 2, glow: true }); add('rib', 'head', RING, [0.6, 0.6, 0.6], [0, HY, F + 0.02], { rx: -PI / 2, glow: true }); add('ico1', 'head', 0x000000, [0.46, 0.46, 0.06], [0, HY, F]);
    if (ecl) { add('ico1', 'head', 0xffffff, [0.62, 0.62, 0.04], [0, HY, F - 0.02], { glow: true }); }
    add('rib', 'body', mix(RING, 0xffffff, 0.3), [1.3, 0.3, 1.3], [0, 1.75, 0], { glow: 0.8, rz: 0.3 }); add('rib', 'body', mix(RING, 0xffffff, 0.3), [1.3, 0.3, 1.3], [0, 1.75, 0], { glow: 0.8, rz: 0.3, ry: PI });
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; add('ico', 'body', [0x8a7a6a, 0x6a6a6a, 0xa88a6a, 0x5a5a6a][i], [0.13, 0.11, 0.12], [cos(a) * 0.72, 1.75 + sin(a) * 0.2, sin(a) * 0.66]); }
    if (n === 4) for (let i = 0; i < 4; i++) add('box', i % 2 ? 'head' : 'body', RING, [0.02, 0.3, 0.02], [cos(i) * 0.25, i % 2 ? HY + 0.1 : 1.4, 0.3], { glow: true, rz: i * 0.9 });
    if (n === 3) x.hat('crown', GOLD, RING); },

  /* THE GLITCHED: corrupted zombie models: colour channels split into offset copies, chunks missing, pixel cubes floating off,
     checkerboard patches and a face drawn in the wrong place */
  glitch(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, wire = n === 4, err = n === 5;
    if (err) { x.stubLegs(0xff00ff, BLACK); add('box', 'body', 0xff00ff, [1.0, 1.0, 1.0], [0, 1.45, 0]); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) add('box', 'body', BLACK, [0.24, 0.24, 0.02], [-0.37 + i * 0.25, 1.08 + j * 0.25, 0.505], { flat: true });
      for (const sd of [-1, 1]) add('box', 'body', 0xffffff, [0.16, 0.16, 0.03], [0.2 * sd, 1.65, 0.52], { glow: true }); add('box', 'body', BLACK, [0.4, 0.06, 0.03], [0, 1.32, 0.52], { flat: true, rz: 0.15 });
      add('box', 'body', 0xffffff, [0.9, 0.22, 0.03], [0, 2.2, 0], { glow: true }); add('box', 'body', 0xd82020, [0.84, 0.16, 0.04], [0, 2.2, 0.0], { glow: true }); add('tri', 'body', 0xffd020, [0.22, 0.2, 0.04], [-0.32, 2.2, 0.03], { glow: true }); x.stubArms(0xff00ff); return; }
    x.body({ shirt: SL1, pants: SL2, skin: SL3, hands: SL3 });
    x.neck(); x.head(SL3); x.eyes('pair', x.eye, { y: HY + 0.1 }); x.mouth('teeth', { y: HY - 0.06 }); add('box', 'head', SL4, [0.8, 0.3, 0.7], [0.14, HY + 0.34, 0], { rz: 0.1 });
    const ghost = (c, dx, dy) => { add('box', 'body', c, [0.72, 0.6, 0.06], [dx, 1.41 + dy, -0.25], { glow: 0.7 }); add('ico1', 'head', c, [0.72, 0.74, 0.06], [dx, HY + dy, -0.36], { glow: 0.7 }); };
    if (n === 3) { ghost(0xff3a5a, -0.12, 0.04); ghost(0x3aff5a, 0.1, -0.03); ghost(0x3a5aff, 0.02, 0.08); } else ghost(n === 1 ? 0x3affff : n === 2 ? 0xff3aff : 0x3affff, 0.1, 0.05);
    for (let i = 0; i < 9; i++) add('box', i % 3 ? 'body' : 'head', [0xff3a5a, 0x3aff5a, 0x3a5aff, 0xffffff][i % 4], [0.1, 0.1, 0.1], [cos(i * 2.4) * 0.6, i % 3 ? 1.2 + (i % 4) * 0.25 : HY + 0.4 + (i % 2) * 0.2, sin(i * 2.4) * 0.4], { glow: 0.8 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) add('box', 'body', 0x0a0a0a, [0.1, 0.1, 0.02], [0.08 + i * 0.1, 1.3 + j * 0.1, 0.212], { flat: true }); else add('box', 'body', 0xff00ff, [0.1, 0.1, 0.02], [0.08 + i * 0.1, 1.3 + j * 0.1, 0.212], { flat: true, glow: 0.4 });
    add('box', 'head', 0x0a0a0a, [0.24, 0.3, 0.1], [-0.3, HY - 0.08, 0.14], { flat: true });
    if (wire) for (const [b, px, py, w, h] of [['body', 0, 1.41, 0.74, 0.62], ['head', 0, HY, 0.74, 0.78], ['knL', -0.16, 0.3, 0.26, 0.4], ['knR', 0.16, 0.3, 0.26, 0.4]]) for (const [ox, oy, ww, hh] of [[0, h / 2, w, 0.02], [0, -h / 2, w, 0.02], [w / 2, 0, 0.02, h], [-w / 2, 0, 0.02, h]]) add('box', b, x.eye, [ww, hh, 0.02], [px + ox, py + oy, 0.36], { glow: true }); },

  /* COSMIC HORRORS: ancient tentacled things: a squid-like head, tentacles hanging over the mouth, small extra eyes, glowing
     symbols on ceremonial robes */
  cosmic(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, SK = SL3, GL = SL4;
    x.body({ tidy: true, longSleeve: true, shirt: SL1, pants: SL1, skin: SK, hands: SK, shoes: SL2, noBelt: true }); x.robe(SL1, { top: 1.2, w: 0.74, flare: 1.4 });
    for (let i = 0; i < 4; i++) add(['tri', 'disc', 'box', 'ico'][i], 'body', GL, [0.12, 0.12, 0.02], [-0.18 + i * 0.12, 1.05 + (i % 2) * 0.3, 0.32], { glow: true, rx: i === 1 ? PI / 2 : 0, rz: i * 0.6 });
    x.cape(SL2, GL, { collar: true });
    x.neck(SK); add('head', 'head', SK, [0.74, 1.0, 0.8], [0, HY + 0.2, -0.04], { sculpt: (p) => { if (p.y > 0) { p.z -= p.y * 0.35; } } });
    for (let i = 0; i < 7; i++) { const tx = (i - 3) * 0.09, ln = 0.4 + (3 - abs(i - 3)) * 0.08; for (let j = 0; j < 3; j++) add('limb', j ? 'jaw' : 'head', mix(SK, 0x000000, j * 0.1), [0.07 - j * 0.015, ln / 3, 0.07 - j * 0.015], [tx * (1 + j * 0.15), HY - 0.18 - j * ln / 3, F - 0.04 + j * 0.03], { rx: 0.15 * j, rz: sin(i + j) * 0.2 }); }
    for (const sd of [-1, 1]) { add('ico1', 'head', n === 5 ? 0xffd040 : x.eye, [0.13, 0.11, 0.05], [0.15 * sd, HY + 0.1, F - 0.0], { glow: true }); add('ico', 'head', GL, [0.06, 0.06, 0.03], [0.25 * sd, HY + 0.3, F - 0.06], { glow: true }); }
    if (n === 4) x.cracks(0x5a5248, 4); },

  /* DISCO DEAD: undead disco dancers: huge afros, glittering suits with wide collars, flared trousers, platform shoes, gold
     chains, a mirror ball */
  disco(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, ball = n === 5;
    x.body({ tidy: true, longSleeve: true, shirt: SL1, pants: SL2, skin: SL3, hands: SL3, shoes: 0xf4f4f0, noBelt: false, belt: GOLD, buckle: 0xffffff });
    for (const sd of [-1, 1]) { add('box', sd < 0 ? 'knL' : 'knR', SL2, [0.36, 0.3, 0.38], [0.16 * sd, 0.24, 0], { taper: [1.3, 0.8] }); add('box', sd < 0 ? 'knL' : 'knR', n === 2 ? 0xf4f4f0 : GOLD, [0.28, 0.16, 0.36], [0.16 * sd, 0.06, 0.04]); }
    x.collar(0xf4f4f0, 1.6); add('box', 'body', SL3, [0.2, 0.3, 0.02], [0, 1.55, 0.208], { flat: true, taper: [0.2, 1] });
    for (let i = 0; i < 2; i++) add('rib', 'body', GOLD, [0.34 + i * 0.1, 0.3, 0.3 + i * 0.08], [0, 1.66 - i * 0.08, 0.05], { rx: PI / 2 + 0.5, glow: 0.3 });
    for (let i = 0; i < 10; i++) add('ico', 'body', 0xffffff, [0.03, 0.03, 0.02], [cos(i * 2.1) * 0.26, 1.2 + (i * 0.37 % 0.5), 0.215], { glow: true });
    x.neck(SL3);
    if (ball) { add('ico1', 'head', 0xd8dce4, [0.9, 0.9, 0.9], [0, HY + 0.08, 0], { tint: (p) => 0.7 + ((p.x * 13 + p.y * 7) % 1 + 1) % 1 * 0.6 }); for (let i = 0; i < 6; i++) add('box', 'head', 0xffffff, [0.08, 0.08, 0.02], [cos(i * 1.1) * 0.28, HY + 0.08 + sin(i * 1.9) * 0.28, 0.38], { glow: true }); add('limb', 'head', 0x9a9a9a, [0.03, 0.3, 0.03], [0, HY + 0.6, 0]); return; }
    x.head(SL3); x.eyes('pair'); x.mouth('grin'); x.hair('afro', SL4);
    if (n === 3) x.glasses(0xff3a8a, 0x3ae8e8, { y: HY + 0.06 }); if (n === 4) x.glasses(GOLD, 0x1a1a1a, { y: HY + 0.06, big: 1.2 });
    x.inHand(1, (b, hx) => add('limb', b, SL3, [0.05, 0.2, 0.05], [hx, 0.82, 0.08], { rx: 0.4 })); },

  /* INFLUENZERS: zombies glued to their phones: a phone held up, a selfie stick, giant sunglasses, a little ring light, loud
     fashion, styled hair and floating hearts */
  influ(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, star = n === 5;
    x.body({ tidy: n !== 4, shirt: SL1, pants: SL2, skin: SL3, hands: SL3, shoes: [0xffffff, 0xff3a8a, 0xffd020][n % 3], noBelt: true });
    x.neck(); x.head(SL3); x.eyes('pair'); x.mouth(n === 4 ? 'o' : 'grin', { w: 0.24 }); x.hair(['bun', 'bob', 'pigtails', 'mohawk', 'curls', 'slick'][n], SL4);
    x.glasses(star ? GOLD : 0x1a1a1a, star ? 0xff3a8a : 0x0a0a0a, { y: HY + 0.06, big: 1.35 });
    const phone = (b, hx, y, z, rx = 0) => { add('box', b, 0x1a1a1e, [0.16, 0.26, 0.03], [hx, y, z], { rx }); add('box', b, 0x9ad8ff, [0.13, 0.22, 0.01], [hx, y, z + 0.02], { glow: true, rx }); };
    if (n === 0) { add('limb', 'head', 0xff3a8a, [0.74, 0.07, 0.7], [0, HY + 0.2, 0]); x.inHand(-1, (b, hx) => add('limb', b, 0x5aaaff, [0.1, 0.4, 0.1], [hx, 0.98, 0.1], { rx: PI / 2 })); }
    if (n === 1) { x.scarf(0xffd020); x.inHand(-1, (b, hx) => add('box', b, 0xc83a8a, [0.3, 0.24, 0.1], [hx, 0.8, 0.05])); }
    if (n === 2) { x.pack(0x3a6a8a); x.hat('cap', 0xf4f4f0, 0x3a6ad8); }
    if (n === 3) { add('rib', 'body', 0x1a1a1e, [0.6, 0.6, 0.6], [0, HY + 0.05, 0], { rz: PI / 2 }); add('box', 'head', 0x2a2a2a, [0.06, 0.2, 0.06], [0.4, HY - 0.06, 0.16]); x.inHand(1, (b, hx) => { add('limb', b, 0x2a2a2a, [0.03, 0.4, 0.03], [hx, 1.0, 0.3], { rx: 1.2 }); add('rib', b, 0xffffff, [0.36, 0.3, 0.36], [hx, 1.12, 0.52], { rx: PI / 2 - 0.4, glow: true }); add('rib', b, 0xffffff, [0.36, 0.3, 0.36], [hx, 1.12, 0.52], { rx: -PI / 2 - 0.4, glow: true }); }); }
    if (n === 4 || star) x.inHand(1, (b, hx) => { add('limb', b, 0x9a9aa0, [0.03, 0.9, 0.03], [hx, 1.0, 0.4], { rx: 1.0 }); phone(b, hx, 1.38, 0.8, -0.6); });
    else phone('elR', 0.46, 1.08, 0.14, -0.8);
    if (star) { x.cape(0xff3a8a, GOLD, { collar: true }); x.hat('crown', GOLD, 0xff3a8a); for (let i = 0; i < 8; i++) add('ico', 'body', 0xffffff, [0.03, 0.03, 0.02], [cos(i) * 0.25, 1.2 + (i % 4) * 0.12, 0.215], { glow: true }); }
    const heart = (px, py, pz, s) => { for (const sd of [-1, 1]) add('ico1', 'head', 0xff3a6a, [0.09 * s, 0.09 * s, 0.04], [px + 0.035 * s * sd, py, pz], { glow: 0.7 }); add('tri', 'head', 0xff3a6a, [0.15 * s, 0.1 * s, 0.04], [px, py - 0.05 * s, pz], { rz: PI, glow: 0.7 }); };
    heart(0.36, HY + 0.6, 0.0, 1); heart(-0.3, HY + 0.82, 0.05, 0.8); if (star || n === 3) heart(0.05, HY + 0.98, -0.05, 1.2); },
};
