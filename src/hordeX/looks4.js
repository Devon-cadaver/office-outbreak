/* Horde Havoc! collections, part 4: supernatural (Hellraisers, The Fallen, Gargoyles, Candleheads, Wendigos, Reapers).
   v.vari is the variant (data.js names them); SL1-SL4 are the zombie's palette colours (shirt, trousers, skin, hair). */
import { X, sh, mix, SL1, SL2, SL3, SL4, HY, F } from './kitx.js';
const { PI, sin, cos, abs } = Math;
const BLACK = 0x161416, LAVA = 0xff6a1a, GOLD = 0xe8c040, BONE = 0xe8e2cf, WAX = 0xf4ecd8;

export const LOOKS4 = {
  /* HELLRAISERS: red and charcoal demons with curled horns, a pointed tail, little bat wings, hooves and molten cracks */
  hell(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, imp = n === 0, king = n === 5, lava = n === 3;
    x.body({ build: imp ? 0.85 : king ? 1.15 : 1.05, shirt: SL1, pants: SL2, skin: SL3, hands: SL3, noBelt: true, shoes: 0x1a1010 });
    for (const sd of [-1, 1]) { add('box', sd < 0 ? 'knL' : 'knR', 0x1a1010, [0.22, 0.14, 0.26], [0.16 * sd, 0.07, 0.04], { taper: [1.1, 0.8] }); add('box', sd < 0 ? 'knL' : 'knR', 0x0a0606, [0.03, 0.14, 0.27], [0.16 * sd, 0.07, 0.04], { flat: true }); }
    if (lava || n === 4) for (let i = 0; i < 6; i++) add('box', i % 2 ? 'body' : (i % 4 ? 'armL' : 'armR'), LAVA, [0.03, 0.2, 0.02], [i % 2 ? -0.2 + i * 0.06 : (i % 4 ? -0.43 : 0.43), i % 2 ? 1.3 + (i % 3) * 0.1 : 1.5, 0.21], { glow: true, rz: (i - 3) * 0.4 });
    x.neck(SL3); x.head(SL3, [0.72, 0.74, 0.68]); x.eyes('slits', 0xffe020); x.brow(sh(SL3, 0.6), { rz: 0 }); x.mouth('fangs');
    add('box', 'head', 0x1a1010, [0.12, 0.2, 0.08], [0, HY - 0.32, F - 0.1], { taper: [0.3, 1] });
    if (imp) x.horns('small', 0x2a1a1a); else if (n === 1 || king) x.horns('curl', 0x2a1e1a); else x.horns('straight', 0x2a1e1a);
    x.tail('devil', SL3, 0x1a1010);
    if (n === 2 || king || imp) x.wings('bat', 0x3a1414, null, { s: imp ? 0.7 : king ? 1.3 : 1.1 });
    if (king) { x.hat('crown', 0x1a1010, LAVA); x.cape(0x1a0a0a, 0x8a1010, { collar: true }); x.pads(0x2a1a1a, 'spike'); }
    if (lava) { x.glowBits(LAVA, 5, { y: 1.3, r: 0.5, s: 0.07 }); for (let i = 0; i < 3; i++) add('ico', 'head', LAVA, [0.08, 0.08, 0.03], [-0.15 + i * 0.15, HY + 0.28, 0.25], { glow: true }); } },

  /* THE FALLEN: corrupted angels: cracked marble faces, a broken halo, blackened feathered wings, torn robes with golden cracks */
  fallen(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, six = n === 5, stone = n === 4, W = stone ? 0x7a7a72 : 0x1e1a1e;
    x.body({ tidy: true, longSleeve: true, shirt: SL1, pants: SL1, skin: SL3, hands: SL3, shoes: SL3, noBelt: true }); x.robe(SL1, { top: 1.22, w: 0.76, flare: 1.4, d: 0.5 });
    for (let i = 0; i < 5; i++) add('spike', 'body', SL1, [0.16, 0.22, 0.1], [-0.4 + i * 0.2, 0.06, (i % 2 ? 0.25 : -0.25)], { rx: PI }); add('box', 'body', GOLD, [0.06, 0.6, 0.02], [0, 1.4, 0.21], { flat: true });
    for (let i = 0; i < 3; i++) add('box', 'body', GOLD, [0.02, 0.22, 0.02], [-0.18 + i * 0.16, 0.6 + i * 0.15, 0.36], { glow: true, rz: (i - 1) * 0.8 });
    x.neck(SL3); x.head(SL3, [0.68, 0.74, 0.66]); x.hair('long', SL4);
    if (n === 3) { add('box', 'head', SL3, [0.5, 0.4, 0.06], [0, HY, F + 0.02]); add('ico', 'head', GOLD, [0.06, 0.06, 0.03], [0, HY + 0.02, F + 0.06], { glow: true }); }
    else { x.eyes('pair', 0xffe080, { gap: 0.12 }); x.mouth('flat', { y: HY - 0.17, w: 0.18 }); }
    x.cracks(GOLD, 3, F + 0.015); if (stone) x.cracks(0x3a3a34, 4, F + 0.01);
    for (let i = 0; i < 7; i++) { if (n !== 4 && i % 3 === 1) continue; const a = i / 7 * PI * 2; add('box', 'head', GOLD, [0.16, 0.05, 0.05], [cos(a) * 0.36, HY + 0.62, sin(a) * 0.36 - 0.1], { ry: -a, glow: 0.8 }); }
    if (n === 2) { add('box', 'body', W, [0.22, 0.6, 0.06], [-0.38, 1.4, -0.32], { rz: 0.9, taper: [0.3, 1] }); x.wings('feather', W, 0x3a343a, { s: 1.0 }); }
    else x.wings('feather', W, stone ? 0x8a8a82 : 0x3a343a, { s: six ? 1.35 : 1.15 });
    if (six) { x.wings('feather', W, 0x3a343a, { y: 1.15, s: 0.9 }); x.wings('feather', 0x3a343a, W, { y: 1.95, s: 0.75 }); for (let i = 0; i < 4; i++) add('ico', 'head', 0xffe080, [0.06, 0.06, 0.03], [-0.2 + i * 0.13, HY + 0.24, 0.3], { glow: true }); } },

  /* GARGOYLES: living cathedral sculptures in faceted stone: big folded wings, pointed ears, horns, a huge jaw, moss and cracks */
  garg(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, gd = n === 5, ST = SL3, MO = 0x4a7a2a;
    x.body({ build: 1.15, tidy: true, shirt: ST, pants: ST, skin: ST, hands: ST, shoes: ST, noBelt: true });
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) add('spike', sd < 0 ? 'elL' : 'elR', sh(ST, 0.8), [0.05, 0.14, 0.05], [0.43 * sd + (i - 1) * 0.05, 0.86, 0.06], { rx: PI - 0.3 });
    add('ico1', 'body', sh(ST, 0.9), [0.6, 0.5, 0.4], [0, 1.6, -0.15]);
    x.neck(ST); add('ico1', 'head', ST, [0.7, 0.66, 0.7], [0, HY + 0.02, 0.02]); add('box', 'head', ST, [0.5, 0.26, 0.36], [0, HY - 0.12, 0.3], { taper: [0.8, 1] });
    add('box', 'jaw', sh(ST, 0.85), [0.52, 0.14, 0.42], [0, HY - 0.3, 0.28]); for (let i = 0; i < 5; i++) add('spike', 'jaw', 0xd8d4c8, [0.05, 0.1, 0.04], [-0.18 + i * 0.09, HY - 0.2, 0.46]); sym('spike', 'head', 0xd8d4c8, [0.06, 0.16, 0.05], [-0.18, HY - 0.08, 0.46], { rx: PI });
    x.eyes('slits', x.eye, { y: HY + 0.1, z: F + 0.05 }); x.brow(sh(ST, 0.7), { y: HY + 0.18, w: 0.6, rz: 0 }); x.ears('point', ST); x.horns(n === 1 ? 'curl' : 'big', sh(ST, 0.8));
    x.wings('stone', ST, null, { y: 1.5, s: gd ? 1.35 : 1.1 }); x.tail('thick', ST);
    if (n === 2 || n === 3) x.cracks(0x2a2a26, 5); if (n === 2 || gd) for (let i = 0; i < 6; i++) add('ico', i % 2 ? 'head' : 'body', MO, [0.16, 0.06, 0.14], [cos(i * 1.9) * 0.3, i % 2 ? HY + 0.3 : 1.7 + (i % 3) * 0.1, sin(i * 1.9) * 0.2]);
    if (gd) { x.hat('crown', 0x8a8a7a, 0xff8a2a); add('box', 'elR', 0x8a8a7a, [0.06, 1.1, 0.04], [0.46, 1.0, 0.2], { rx: PI / 2 - 0.2 }); add('box', 'elR', 0x8a8a7a, [0.3, 0.06, 0.04], [0.46, 1.06, 0.7]); } },

  /* CANDLEHEADS: living wax: the head is a candle melting down over the face, a little flame on the wick (no light of its own,
     just a glow), drips everywhere, eyes glowing inside */
  candle(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, CW = SL3, gold = n === 5;
    x.body({ shirt: SL1, pants: SL2, skin: CW, hands: CW });
    const can = (cx, h, s = 1) => { add('limb8', 'head', CW, [0.6 * s, h, 0.58 * s], [cx, HY - 0.1 + h / 2, 0], { taper: [1, 0.95] }); add('dome', 'head', mix(CW, 0xffffff, 0.2), [0.62 * s, 0.14, 0.6 * s], [cx, HY - 0.12 + h, 0]); for (let i = 0; i < 5; i++) add('limb', 'head', CW, [0.08 * s, 0.14 + (i % 3) * 0.1, 0.08 * s], [cx + cos(i * 1.4) * 0.26 * s, HY - 0.12 + h - 0.08 - (i % 3) * 0.05, sin(i * 1.4) * 0.25 * s], { taper: [0.4, 1] });
      add('limb', 'head', BLACK, [0.03, 0.1, 0.03], [cx, HY + h - 0.04, 0]); add('cone', 'head', 0xffa020, [0.14 * s, 0.26 * s, 0.14 * s], [cx, HY + h + 0.12 * s, 0], { glow: true }); add('cone', 'head', 0xfff0a0, [0.07 * s, 0.14 * s, 0.07 * s], [cx, HY + h + 0.07 * s, 0.01], { glow: true }); };
    if (n === 3) { can(-0.24, 0.5, 0.55); can(0.24, 0.42, 0.55); can(0, 0.62, 0.6); } else if (n === 4) can(0, 0.38, 1.05); else can(0, 0.62);
    x.eyes(n === 4 ? 'uneven' : 'pair', 0xffa020, { y: HY + 0.06, z: 0.3 }); x.mouth('o', { y: HY - 0.04 + 0.0, z: 0.3 });
    if (n === 4) for (let i = 0; i < 4; i++) add('limb', 'body', CW, [0.1, 0.3, 0.1], [-0.2 + i * 0.13, 1.6, 0.2], { taper: [0.4, 1] });
    if (gold) { add('limb8', 'body', GOLD, [0.6, 0.06, 0.06], [0, 1.82, -0.25], { rz: PI / 2 }); for (const sd of [-1, 1]) { add('limb', 'body', GOLD, [0.06, 0.4, 0.06], [0.3 * sd, 2.0, -0.25]); add('limb8', 'body', WAX, [0.12, 0.32, 0.12], [0.3 * sd, 2.34, -0.25]); add('cone', 'body', 0xffa020, [0.08, 0.16, 0.08], [0.3 * sd, 2.58, -0.25], { glow: true }); } }
    else { x.inHand(1, (b, hx) => { add('disc', b, n === 2 ? 0x5a5a5a : 0xb8903a, [0.3, 0.04, 0.3], [hx, 0.94, 0.1]); add('limb', b, n === 2 ? 0x5a5a5a : 0xb8903a, [0.05, 0.16, 0.05], [hx, 1.02, 0.1]); }); } },

  /* WENDIGOS: gaunt forest things: a long skull-like head deep with glowing eyes, branching antlers, shaggy dark fur, thin limbs */
  wendi(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, FUR = SL1, king = n === 5, snow = n === 0;
    x.body({ build: 0.88, tidy: true, shirt: FUR, pants: FUR, skin: SL3, hands: 0x3a3028, shoes: 0x2a2420, noBelt: true });
    for (let i = 0; i < 9; i++) add('spike', i < 5 ? 'body' : (i % 2 ? 'armL' : 'armR'), sh(FUR, 1.1), [0.14, 0.3, 0.1], [i < 5 ? -0.3 + i * 0.15 : (i % 2 ? -0.43 : 0.43), i < 5 ? 1.1 : 1.45, i < 5 ? 0.18 - (i % 2) * 0.36 : 0.1], { rx: PI });
    add('ico1', 'body', FUR, [0.84, 0.4, 0.6], [0, 1.72, -0.06]);
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) add('spike', sd < 0 ? 'elL' : 'elR', BONE, [0.03, 0.2, 0.03], [0.43 * sd + (i - 1) * 0.04, 0.84, 0.04], { rx: PI - 0.15 });
    x.neck(0x3a3028, 0.2); add('box', 'head', BONE, [0.4, 0.42, 0.7], [0, HY, 0.15], { taper: [0.65, 1], sculpt: (p) => { if (p.z > 0.1) { p.x *= 1 - (p.z - 0.1) * 0.8; p.y *= 1 - (p.z - 0.1) * 0.6; } } });
    for (const sd of [-1, 1]) { add('box', 'head', 0x070507, [0.13, 0.12, 0.04], [0.11 * sd, HY + 0.08, 0.38], { flat: true, ry: 0.3 * sd }); add('ico', 'head', x.eye, [0.05, 0.05, 0.03], [0.11 * sd, HY + 0.08, 0.4], { glow: true }); }
    for (let i = 0; i < 4; i++) add('spike', 'jaw', BONE, [0.04, 0.1, 0.04], [-0.08 + i * 0.05, HY - 0.16, 0.38], { rx: PI }); add('box', 'jaw', sh(BONE, 0.85), [0.26, 0.08, 0.36], [0, HY - 0.22, 0.24]);
    if (n === 3) { add('limb', 'head', 0x6a5a40, [0.05, 0.5, 0.05], [-0.22, HY + 0.52, -0.05], { rz: 0.35 }); add('limb', 'head', 0x6a5a40, [0.05, 0.2, 0.05], [0.22, HY + 0.36, -0.05], { rz: -0.35 }); add('box', 'head', 0x4a3a2a, [0.08, 0.04, 0.08], [0.25, HY + 0.47, -0.05], { flat: true }); }
    else { x.horns('antler', king ? 0x8a7a5a : 0x6a5a40); if (king) { add('limb', 'head', 0x8a7a5a, [0.04, 0.4, 0.04], [-0.5, HY + 0.95, -0.05], { rz: 0.6 }); add('limb', 'head', 0x8a7a5a, [0.04, 0.4, 0.04], [0.5, HY + 0.95, -0.05], { rz: -0.6 }); for (let i = 0; i < 6; i++) add('ico', 'head', i % 2 ? 0x4a7a2a : 0xd83a3a, [0.09, 0.09, 0.09], [cos(i) * 0.4, HY + 0.7 + (i % 3) * 0.12, -0.05]); } }
    if (snow) for (let i = 0; i < 5; i++) add('ico', i % 2 ? 'head' : 'body', 0xffffff, [0.14, 0.06, 0.12], [cos(i * 1.7) * 0.28, i % 2 ? HY + 0.26 : 1.9, sin(i * 1.7) * 0.2]);
    if (n === 2) for (let i = 0; i < 7; i++) add('ico', i % 2 ? 'head' : 'body', 0x4a7a2a, [0.2, 0.07, 0.16], [cos(i * 1.3) * 0.3, i % 2 ? HY + 0.18 : 1.75 + (i % 3) * 0.1, sin(i * 1.3) * 0.22]);
    if (n === 4) x.glowBits(0x0e0a10, 6, { y: 1.6, r: 0.55, s: 0.14 }); },

  /* REAPERS: small hooded collectors of souls: a deep hood with a skull inside, tattered robes floating over the ground, a
     floating hourglass, a scythe, a wisp of black smoke */
  reaper(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, R0 = SL1, gold = n === 5;
    x.body({ tidy: true, longSleeve: true, shirt: R0, pants: R0, skin: BONE, hands: BONE, shoes: R0, noBelt: true, build: 0.9 });
    add('cone', 'body', R0, [0.95, 1.5, 0.85], [0, 0.85, 0], { taper: [1, 0.7] }); for (let i = 0; i < 7; i++) add('spike', 'body', R0, [0.18, 0.3, 0.12], [cos(i * 0.9) * 0.4, 0.15, sin(i * 0.9) * 0.36], { rx: PI });
    x.neck(R0); add('ico1', 'head', BONE, [0.56, 0.58, 0.54], [0, HY - 0.02, 0.06]); add('dome', 'head', R0, [0.92, 1.0, 0.92], [0, HY - 0.16, -0.06], { rx: -0.25 }); add('limb8', 'head', R0, [0.84, 0.4, 0.8], [0, HY - 0.22, -0.06], { taper: [1.1, 1] });
    if (n === 4) add('ico1', 'head', 0x070507, [0.5, 0.52, 0.12], [0, HY - 0.02, 0.28]); else { x.eyes('hollow', 0x070507, { gap: 0.11, z: 0.33 }); for (const sd of [-1, 1]) add('ico', 'head', x.eye, [0.05, 0.05, 0.03], [0.11 * sd, HY + 0.04, 0.35], { glow: true }); for (let i = 0; i < 4; i++) add('box', 'head', 0x2a2420, [0.02, 0.06, 0.02], [-0.06 + i * 0.04, HY - 0.18, 0.32], { flat: true }); }
    x.inHand(1, (b, hx) => { add('limb', b, gold ? GOLD : 0x3a2a1a, [0.04, 1.6, 0.04], [hx, 1.1, 0.12], { rx: 0.15 }); add('box', b, gold ? 0xfff0a0 : 0xc8ccd4, [0.06, 0.12, 0.7], [hx, 1.86, -0.15], { rx: 0.4, taper: [0.2, 1] }); });
    const hg = gold ? GOLD : 0xb8903a; add('disc', 'body', hg, [0.18, 0.03, 0.18], [-0.55, 2.35, 0.1]); add('disc', 'body', hg, [0.18, 0.03, 0.18], [-0.55, 2.0, 0.1]); add('cone', 'body', 0xd8f0ff, [0.14, 0.15, 0.14], [-0.55, 2.26, 0.1], { glow: 0.2 }); add('cone', 'body', 0xd8f0ff, [0.14, 0.15, 0.14], [-0.55, 2.09, 0.1], { rx: PI, glow: 0.2 }); add('cone', 'body', 0xe8d090, [0.1, 0.06, 0.1], [-0.55, 2.05, 0.1], { glow: 0.4 });
    if (n === 3) for (let i = 0; i < 6; i++) add('limb8', 'body', 0x8a8a8a, [0.1, 0.04, 0.1], [cos(i * 0.6) * 0.32, 1.25 - i * 0.08, sin(i * 0.6) * 0.3 + 0.05], { rx: PI / 2, rz: i * 0.6 });
    for (let i = 0; i < 4; i++) add('ico', 'body', 0x1a1a1e, [0.16 - i * 0.02, 0.16 - i * 0.02, 0.16 - i * 0.02], [0.1 + sin(i) * 0.1, 2.6 + i * 0.16, -0.3]); },
};
