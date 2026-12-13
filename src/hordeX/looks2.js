/* Horde Havoc! collections, part 2: horror (Stitchlings, The Plague, The Faceless, Scarecrows, Mannequins, Crawlers, Nightmares).
   v.vari is the variant (data.js names them); SL1-SL4 are the zombie's palette colours (shirt, trousers, skin, hair). */
import { X, sh, mix, SL1, SL2, SL3, SL4, HY, F } from './kitx.js';
const { PI, sin, cos, abs } = Math;
const BLACK = 0x161416, STRAW = 0xe8c860, BURLAP = 0xc8a878, BRASS = 0xb8903a, IVORY = 0xece4d4;

export const LOOKS2 = {
  /* STITCHLINGS: patchwork lab monsters. A square forehead, neck bolts, stitched seams, uneven eyes, arms and legs in other
     people's colours, torn lab clothes, heavy boots */
  stitch(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, giant = n === 5, armC = [0x7a9ad8, 0xa88ad0, 0x8ac07a][n % 3], legC = [0xa88ad0, 0x8ac07a, 0x7a9ad8][n % 3];
    x.body({ build: giant ? 1.22 : 1.08, boots: 0x1e1a18, bootBand: 0x5a5a5a, longSleeve: n === 4, shirt: n === 4 ? 0xece8e0 : SL1 });
    add('limb', 'armL', armC, [0.2, 0.33, 0.21], [-0.43, 1.48, 0]); add('limb', 'elL', armC, [0.16, 0.27, 0.17], [-0.43, 1.19, 0]); add('box', 'elL', armC, [0.16, 0.17, 0.13], [-0.43, 1.0, 0]); x.stitches(1.62, -0.53, -0.33, 0.11, 0x1a1a1a);
    add('limb', 'knL', legC, [0.24, 0.2, 0.25], [-0.16, 0.38, 0]);
    if (n === 2) { add('limb', 'armR', 0x8ac07a, [0.3, 0.42, 0.3], [0.48, 1.44, 0]); add('limb', 'elR', 0x8ac07a, [0.27, 0.36, 0.28], [0.48, 1.14, 0]); add('box', 'elR', 0x7aa86a, [0.3, 0.28, 0.24], [0.48, 0.92, 0]); x.stitches(1.6, 0.34, 0.62, 0.16, 0x1a1a1a); }
    if (n === 3) { add('limb', 'legR', 0x8a9098, [0.2, 0.5, 0.2], [0.16, 0.72, 0]); add('limb', 'knR', 0x8a9098, [0.12, 0.4, 0.12], [0.16, 0.3, 0]); add('ico1', 'knR', 0x5a6068, [0.22, 0.22, 0.22], [0.16, 0.49, 0]); add('box', 'knR', 0x5a6068, [0.26, 0.1, 0.36], [0.16, 0.05, 0.04]); for (let i = 0; i < 2; i++) add('limb', 'legR', BRASS, [0.22, 0.04, 0.22], [0.16, 0.6 + i * 0.25, 0]); }
    x.neck(SL3, 0.2); x.bolts(giant ? 0xe8ff5a : 0x9aa0a8); if (giant) sym('ico', 'body', 0xe8ff5a, [0.08, 0.08, 0.08], [-0.27, 1.74, 0], { glow: true });
    x.boxHead(SL3, [0.68, 0.74, 0.62], HY + 0.02); add('box', 'head', sh(SL3, 0.8), [0.72, 0.1, 0.66], [0, HY + 0.24, 0.0]);
    if (n === 1) { add('dome', 'head', 0xe88a9a, [0.6, 0.3, 0.56], [0, HY + 0.38, 0]); x.stitches(HY + 0.42, -0.28, 0.28, 0.05, 0x1a1a1a); for (let i = 0; i < 4; i++) add('box', 'head', 0xc86a7a, [0.03, 0.06, 0.5], [-0.18 + i * 0.12, HY + 0.47, 0], { flat: true }); }
    else add('box', 'head', SL4, [0.72, 0.12, 0.64], [0, HY + 0.4, -0.01], { taper: [1, 0.95] });
    x.eyes('uneven'); x.mouth('stitch', { y: HY - 0.17 }); x.stitches(HY + 0.15, -0.3, 0.05, F + 0.005, 0x1a1a1a, -0.15); x.patch(sh(SL3, 0.7), 0.18, HY - 0.05, 0.16, 0.16, 'head', F + 0.002);
    if (n === 4) { x.glasses(0x3a3a3a, 0x9ad8ff, { y: HY + 0.3, big: 1.1 }); add('box', 'body', 0xece8e0, [0.78, 0.6, 0.46], [0, 0.95, 0], { taper: [1.15, 1] }); x.pack(0x9aa0a8, { w: 0.3, h: 0.3, y: 1.45 }); }
    if (giant) { x.glowBits(0xe8ff5a, 6, { y: 1.6, r: 0.6, s: 0.06 }); for (const sd of [-1, 1]) add('spike', 'head', 0xe8ff5a, [0.05, 0.3, 0.05], [0.25 * sd, HY + 0.55, 0], { rz: -0.4 * sd, glow: true }); } },

  /* THE PLAGUE: plague doctors. A long beaked mask with round green goggles, a broad hat, a dark robe, gloves, little bottles */
  plague(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, gold = n === 5, mask = n === 2 ? IVORY : gold ? 0xe8c040 : SL3, robe = gold ? 0x2a2214 : SL1;
    x.body({ tidy: true, longSleeve: true, shirt: robe, pants: SL2, hands: 0x2a1e18, shoes: 0x1a1410, boots: 0x2a1e18, bootBand: 0x2a1e18 }); x.robe(robe, { top: 1.2, w: 0.74, flare: 1.4, d: 0.52 });
    x.neck(robe, 0.22); add('ico1', 'head', mask, [0.66, 0.66, 0.62], [0, HY + 0.04, 0]);
    const bk = n === 3 ? 0.36 : 0.72; add('cone', 'head', mask, [0.26, bk, 0.24], [0, HY - 0.1, F + bk * 0.42], { rx: PI / 2 + 0.35 }); if (n === 3) { add('box', 'head', 0x1a1414, [0.06, 0.12, 0.02], [0.05, HY - 0.06, F + 0.25], { flat: true, rz: 0.5 }); x.cracks(0x2a1a14, 4); }
    for (const sd of [-1, 1]) { add('disc', 'head', BRASS, [0.2, 0.06, 0.2], [0.15 * sd, HY + 0.08, F - 0.02], { rx: PI / 2 }); add('disc', 'head', x.eye, [0.15, 0.04, 0.15], [0.15 * sd, HY + 0.08, F + 0.01], { rx: PI / 2, glow: true }); }
    if (n === 4) { add('dome', 'head', robe, [0.86, 0.86, 0.84], [0, HY - 0.02, -0.06], { rx: -0.25 }); add('box', 'body', robe, [0.7, 0.3, 0.5], [0, 1.74, -0.04], { taper: [1.3, 0.8] }); }
    else { add('disc', 'head', gold ? 0x1a1410 : BLACK, [1.35, 0.05, 1.3], [0, HY + 0.3, -0.02]); add('limb8', 'head', gold ? 0x1a1410 : BLACK, [0.66, 0.36, 0.64], [0, HY + 0.48, -0.02], { taper: [1, 0.92] }); add('limb8', 'head', gold ? 0xe8c040 : sh(robe, 1.6), [0.68, 0.06, 0.66], [0, HY + 0.34, -0.02]); }
    x.belt(0x2a1e18, BRASS, 1.1); for (let i = 0; i < 3; i++) { add('limb', 'body', [0x7ad83a, 0x3a8ad8, 0xc83a8a][i], [0.07, 0.14, 0.07], [-0.2 + i * 0.12, 1.0, 0.24], { glow: 0.5 }); add('limb', 'body', 0xd8c8a8, [0.04, 0.04, 0.04], [-0.2 + i * 0.12, 1.09, 0.24]); }
    x.inHand(1, (b, hx) => add('limb', b, 0x2a1a10, [0.04, 1.0, 0.04], [hx, 0.9, 0.12], { rx: 0.15 }));
    x.cape(robe, null, { collar: n !== 4, w: 0.8, len: 1.15 }); if (gold) for (let i = 0; i < 5; i++) add('box', 'body', 0xe8c040, [0.75, 0.04, 0.03], [0, 0.4 + i * 0.25, -0.3], { flat: true }); },

  /* THE FACELESS: too-thin people in dark formal clothes, a smooth pale egg for a head (no face at all), a long neck, long fingers */
  faceless(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0;
    x.body({ tidy: true, build: 0.84, longSleeve: true, shirt: SL1, pants: SL2, shoes: 0x0e0e10, cuff: 0xf4f4f0, hands: SL3, noCollar: false, collar: 0xf4f4f0 });
    add('box', 'body', 0xf4f4f0, [0.14, 0.4, 0.02], [0, 1.5, 0.207], { flat: true, taper: [0.5, 1] }); add('box', 'body', 0x2a0e12, [0.06, 0.34, 0.03], [0, 1.47, 0.215], { taper: [1.4, 0.7] });
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) add('limb', sd < 0 ? 'elL' : 'elR', SL3, [0.03, 0.26, 0.03], [0.43 * sd + (i - 1) * 0.04, 0.84, 0.02], { rx: 0.1 });
    add('limb', 'body', SL3, [0.12, 0.32, 0.12], [0, 1.82, 0]); x.egg(SL3, 1.05);
    if (n === 2) x.cracks(0x1a1416, 6, F + 0.02);
    if (n === 3) { for (let i = 0; i < 3; i++) add('box', 'head', 0xffffff, [0.08, 0.5, 0.02], [-0.12 + i * 0.12, HY + 0.08, F + 0.02], { glow: 0.6, rz: 0.4 }); }
    if (n === 4) { x.stitches(HY + 0.05, -0.2, 0.2, F + 0.02, 0x1a1416); x.stitches(HY - 0.15, -0.14, 0.14, F + 0.01, 0x1a1416); }
    if (n === 5) { add('ico1', 'head', 0x070508, [0.42, 0.5, 0.1], [0, HY + 0.04, F]); for (const sd of [-1, 1]) add('ico', 'head', 0xffffff, [0.04, 0.04, 0.03], [0.08 * sd, HY + 0.08, F + 0.06], { glow: true }); } },

  /* SCARECROWS: burlap sack heads with stitched mouths and button eyes, straw out of every joint, floppy hats, patched clothes,
     a wooden pole across the shoulders, crows */
  scare(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, burnt = n === 3, king = n === 5, sk = burnt ? 0x3a3028 : SL3, st = burnt ? 0x5a4a2a : STRAW;
    x.body({ shirt: SL1, pants: SL2, skin: sk, hands: st, shoes: 0x3a2a1a, noBelt: true }); x.belt(0x8a6a3a, 0x8a6a3a, 1.08);
    x.patch(burnt ? 0x2a2420 : 0xc8a050, -0.16, 1.45, 0.16, 0.16); x.patch(burnt ? 0x1a1410 : 0x5a8ac8, 0.18, 1.25, 0.14, 0.14); x.patch(0x8a3a2a, -0.16, 0.6, 0.1, 0.12, 'knL', 0.13);
    for (const sd of [-1, 1]) { for (let i = 0; i < 4; i++) add('spike', sd < 0 ? 'elL' : 'elR', st, [0.04, 0.22, 0.04], [0.43 * sd + (i - 1.5) * 0.04, 0.84, 0.02], { rx: PI - 0.2 + i * 0.1 }); for (let i = 0; i < 4; i++) add('spike', sd < 0 ? 'knL' : 'knR', st, [0.04, 0.2, 0.04], [0.16 * sd + (i - 1.5) * 0.05, 0.22, 0.12], { rx: PI - 0.3 }); }
    for (let i = 0; i < 6; i++) add('spike', 'body', st, [0.05, 0.2, 0.05], [(i - 2.5) * 0.07, 1.78, 0.08], { rz: (i - 2.5) * 0.3 });
    add('limb', 'body', 0x6a4a24, [0.07, 1.6, 0.07], [0, 1.6, -0.3], { rz: PI / 2 }); add('limb', 'body', 0x6a4a24, [0.08, 1.4, 0.08], [0, 1.4, -0.32]);
    const tilt = n === 1 ? 0.35 : 0; add('ico1', 'head', sk, [0.7, 0.76, 0.66], [0, HY, 0], { rz: tilt }); add('limb', 'head', sh(sk, 0.8), [0.4, 0.07, 0.4], [0, HY - 0.32, 0]);
    for (let i = 0; i < 5; i++) add('spike', 'head', st, [0.05, 0.16, 0.05], [(i - 2) * 0.08, HY - 0.42, 0.05 + abs(i - 2) * 0.03], { rx: PI });
    if (burnt) { x.eyes('pair', 0xff7a1a); x.cracks(0xff6a1a, 4); } else for (const sd of [-1, 1]) { add('disc', 'head', BLACK, [0.14, 0.04, 0.14], [0.14 * sd, HY + 0.06, F], { rx: PI / 2 }); add('box', 'head', 0xf4f0e0, [0.03, 0.08, 0.02], [0.14 * sd, HY + 0.06, F + 0.03], { flat: true, rz: 0.78 }); add('ico', 'head', x.eye, [0.04, 0.04, 0.03], [0.14 * sd, HY + 0.06, F + 0.035], { glow: true }); }
    x.mouth('stitch', { y: HY - 0.14, w: 0.36 }); if (n === 4) { x.stitches(HY + 0.2, -0.28, 0.22, F - 0.02, 0x2a1a10, 0.2); x.stitches(HY - 0.02, 0.18, 0.32, F - 0.03, 0x2a1a10, -0.5); x.patch(0xa83a2a, -0.2, HY + 0.2, 0.14, 0.12, 'head', F - 0.02); }
    const crow = (b, px, py, pz, ry = 0) => { add('ico1', b, BLACK, [0.16, 0.14, 0.24], [px, py, pz], { ry }); add('ico', b, BLACK, [0.11, 0.11, 0.11], [px, py + 0.09, pz + 0.1 * cos(ry)], { ry }); add('cone', b, 0xd8a020, [0.04, 0.1, 0.04], [px + 0.1 * sin(ry), py + 0.08, pz + 0.17 * cos(ry)], { rx: PI / 2, ry }); add('box', b, BLACK, [0.04, 0.03, 0.16], [px, py - 0.02, pz - 0.16], { ry }); add('ico', b, 0xffe040, [0.025, 0.025, 0.025], [px + 0.05, py + 0.12, pz + 0.12], { glow: true }); };
    if (king) { x.hat('crown', 0xc88a2a, 0xff8a1a); x.cape(0x8a2a1a, 0xd89a2a, { collar: true }); for (let i = 0; i < 3; i++) add('ico1', 'body', 0xff8a1a, [0.2, 0.18, 0.2], [-0.2 + i * 0.2, 1.08, 0.22]); }
    else if (n === 0) { add('disc', 'head', STRAW, [1.25, 0.04, 1.25], [0, HY + 0.32, -0.02]); add('dome', 'head', STRAW, [0.66, 0.44, 0.64], [0, HY + 0.3, -0.02]); add('limb8', 'head', 0xa83a2a, [0.66, 0.06, 0.64], [0, HY + 0.36, -0.02]); }
    else x.hat('floppy', burnt ? 0x2a2420 : SL4, SL4);
    if (n === 2) { crow('head', 0.12, HY + 0.62, -0.05, 0.4); crow('armL', -0.46, 1.86, 0, -0.5); crow('armR', 0.46, 1.86, 0, 0.6); } else if (n !== 5 && n !== 3) crow('armL', -0.46, 1.84, 0, -0.4); },

  /* MANNEQUINS: glossy plastic shop dummies. A blank egg head, painted-on hair, joint lines, odd bits of clothes, a price tag */
  manne(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, chrome = n === 5, pl = chrome ? 0xd8dce4 : SL3, ln = sh(pl, 0.7);
    x.body({ tidy: true, skin: pl, hands: pl, shoes: pl, shirt: n === 2 ? 0x3a8ac8 : SL1, pants: n === 2 ? pl : SL2, noBelt: n !== 1, longSleeve: n === 1 });
    if (n === 0) { add('box', 'body', SL1, [0.5, 0.06, 0.4], [0.05, 1.68, 0.02], { rz: -0.4 }); x.scarf(0xffd020); }
    if (n === 1) x.bowtie(BLACK);
    if (n === 2) { add('limb', 'head', 0xff3a5a, [0.76, 0.08, 0.72], [0, HY + 0.16, 0]); add('box', 'body', 0xf4f4f0, [0.08, 0.3, 0.02], [0.1, 1.4, 0.21], { flat: true, rz: 0.6 }); }
    for (const sd of [-1, 1]) { add('limb', sd < 0 ? 'armL' : 'armR', ln, [0.2, 0.025, 0.21], [0.43 * sd, 1.6, 0]); add('limb', sd < 0 ? 'elL' : 'elR', ln, [0.16, 0.025, 0.17], [0.43 * sd, 1.07, 0]); add('limb', sd < 0 ? 'knL' : 'knR', ln, [0.24, 0.025, 0.25], [0.16 * sd, 0.48, 0]); }
    add('limb', 'body', pl, [0.14, 0.24, 0.14], [0, 1.78, 0]); add('limb', 'body', ln, [0.15, 0.025, 0.15], [0, 1.74, 0]); x.egg(pl, 0.98);
    if (n !== 3 && n !== 5) add('dome', 'head', SL4, [0.7, 0.5, 0.68], [0, HY + 0.18, -0.04], { sculpt: (p) => { if (p.z > 0.25) p.y += 0.04; } });
    if (n === 0) x.glasses(0x1a1a1a, 0x1a1a1a, { y: HY + 0.06, big: 1.2 });
    if (n === 4) { x.cracks(0x2a2420, 5, F + 0.02); add('box', 'body', 0x1a1416, [0.2, 0.24, 0.02], [0.14, 1.5, 0.21], { flat: true, rz: 0.3 }); }
    add('limb', 'elR', 0xe8e8e8, [0.01, 0.16, 0.01], [0.46, 0.84, 0.12], { glow: 0.3 }); add('box', 'elR', 0xf4f0e0, [0.14, 0.09, 0.02], [0.46, 0.72, 0.12], { flat: true, rz: 0.2 }); add('box', 'elR', 0xd82a2a, [0.08, 0.025, 0.02], [0.46, 0.73, 0.135], { flat: true, rz: 0.2 });
    if (chrome) for (const sd of [-1, 1]) add('box', 'head', 0xffffff, [0.06, 0.3, 0.02], [0.14 * sd, HY + 0.1, F + 0.01], { glow: 0.7, rz: 0.5 }); },

  /* CRAWLERS: low, crooked things that scuttle on big forearms. The body is slung low between front and back legs (the front
     pair hangs from the leg bones too, crossed over, so they trot in step), long tangled hair over wide glowing eyes */
  crawl(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, sk = SL3, bony = n === 3, spider = n === 5, inv = n === 1, HB = 0.88, HZ = 0.62;
    const leg = (bone, sx, z, front) => { const k = front ? 1.25 : 1; add('limb', bone, front ? sk : SL2, [0.16 * k, 0.5, 0.17 * k], [sx, 0.62, z], { rz: -0.25 * Math.sign(sx), taper: [0.8, 1] }); add('limb', bone, sk, [0.13 * k, 0.45, 0.14 * k], [sx * 1.25, 0.22, z + (front ? 0.08 : -0.05)], { rz: 0.15 * Math.sign(sx), taper: [0.8, 1] });
      for (let i = 0; i < 3; i++) add('spike', bone, sh(sk, 0.8), [0.04, 0.12, 0.04], [sx * 1.25 + (i - 1) * 0.04, 0.03, z + 0.12 + (front ? 0.08 : 0)], { rx: 1.4 }); };
    leg('legL', -0.3, -0.38, false); leg('legR', 0.3, -0.38, false); leg('legR', -0.34, 0.42, true); leg('legL', 0.34, 0.42, true);
    if (spider) for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { const b = (sd < 0) === (i === 0) ? 'legL' : 'legR'; add('limb', b, sk, [0.07, 0.7, 0.07], [sd * (0.5 + i * 0.1), 0.62, 0.15 - i * 0.3], { rz: -1.0 * sd }); add('limb', b, sk, [0.06, 0.6, 0.06], [sd * (0.85 + i * 0.1), 0.35, 0.15 - i * 0.3], { rz: 0.5 * sd }); }
    add('box', 'body', inv ? SL1 : SL1, [0.62, 0.34, 1.0], [0, HB, 0.02], { rx: inv ? 0 : -0.12, taper: [0.9, 1.05] }); add('box', 'body', SL2, [0.54, 0.26, 0.34], [0, HB - 0.06, -0.48]);
    if (bony) { for (let i = 0; i < 5; i++) add('box', 'body', 0xe8e2cf, [0.56, 0.05, 0.06], [0, HB + 0.17, -0.3 + i * 0.15], { flat: true }); add('limb', 'body', 0xe8e2cf, [0.08, 0.9, 0.08], [0, HB + 0.19, 0], { rx: PI / 2 }); }
    if (n === 2) add('ico1', 'body', SL1, [0.6, 0.42, 0.6], [0, HB + 0.24, 0.0]);
    const hy = inv ? HB + 0.14 : HB + 0.08; add('ico1', 'body', sk, [0.5, 0.48, 0.5], [0, hy, HZ + 0.12], { rx: inv ? PI : 0 });
    const ez = HZ + 0.36, ey = inv ? hy - 0.02 : hy + 0.02; for (const sd of [-1, 1]) { add('box', 'body', 0x0e0c0e, [0.15, 0.13, 0.04], [0.11 * sd, ey, ez], { flat: true }); add('ico1', 'body', x.eye, [0.12, 0.12, 0.05], [0.11 * sd, ey, ez + 0.02], { glow: true }); add('ico', 'body', 0x0e0c0e, [0.04, 0.04, 0.03], [0.11 * sd, ey, ez + 0.05]); }
    add('box', 'body', 0x1a0a0a, [0.26, 0.08, 0.04], [0, inv ? ey + 0.15 : ey - 0.15, ez - 0.02], { flat: true }); for (let i = 0; i < 4; i++) add('spike', 'body', 0xe4ddb8, [0.04, 0.07, 0.03], [-0.09 + i * 0.06, inv ? ey + 0.13 : ey - 0.13, ez - 0.01], { rx: inv ? 0 : PI });
    if (n === 4 || n === 0 || inv) { const hl = n === 4 ? 0.9 : 0.55; for (let i = 0; i < 6; i++) add('box', 'body', SL4, [0.1, hl, 0.06], [(i - 2.5) * 0.08, hy - hl / 2 + 0.2, HZ + 0.36 + abs(i - 2.5) * 0.01], { rz: (i - 2.5) * 0.05, taper: [0.5, 1] }); add('dome', 'body', SL4, [0.56, 0.36, 0.56], [0, hy + 0.12, HZ + 0.1]); }
    else add('dome', 'body', SL4, [0.54, 0.34, 0.54], [0, hy + 0.12, HZ + 0.08]);
    if (spider) for (let i = 0; i < 4; i++) add('ico', 'body', x.eye, [0.06, 0.06, 0.04], [-0.12 + i * 0.08, hy + 0.16, ez - 0.03], { glow: true }); },

  /* NIGHTMARES: shadow bodies with an enormous glowing grin, crescent eyes, twisted horns, pointed fingers and scraps of shadow
     floating round them */
  night(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, G = n === 5 ? 0xffd040 : 0xfff070, sk = SL3;
    x.body({ tidy: true, shirt: SL1, pants: SL2, skin: sk, hands: sk, shoes: sk, noBelt: true, longSleeve: true });
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) add('spike', sd < 0 ? 'elL' : 'elR', sk, [0.04, 0.24, 0.04], [0.43 * sd + (i - 1) * 0.045, 0.82, 0.03], { rx: PI - 0.1 });
    x.robe(SL1, { top: 0.7, w: 0.66, flare: 1.35, d: 0.46 }); for (let i = 0; i < 6; i++) add('spike', 'body', SL1, [0.14, 0.24, 0.12], [-0.3 + i * 0.12, 0.05, (i % 2 ? 0.2 : -0.2)], { rx: PI });
    x.neck(sk); add('head', 'head', sk, [0.76, 0.8, 0.7], [0, HY + 0.04, 0]);
    add('box', 'head', 0x0a0608, [0.6, 0.2, 0.04], [0, HY - 0.12, F + 0.005], { flat: true, sculpt: (p) => { p.y += p.x * p.x * 1.6 - 0.1; } }); add('box', 'head', G, [0.56, 0.06, 0.04], [0, HY - 0.08, F + 0.02], { glow: true, sculpt: (p) => { p.y += p.x * p.x * 3.2 - 0.2; } });
    for (let i = 0; i < 7; i++) add('spike', 'head', G, [0.05, 0.08, 0.03], [-0.24 + i * 0.08, HY - 0.06 + abs(i - 3) * abs(i - 3) * 0.012, F + 0.02], { rx: PI, glow: true });
    const cres = (cx) => { add('box', 'head', G, [0.16, 0.035, 0.03], [cx, HY + 0.1, F + 0.02], { glow: true, sculpt: (p) => { p.y -= p.x * p.x * 3; } }); };
    if (n === 2) { add('ico1', 'head', G, [0.22, 0.22, 0.05], [0, HY + 0.12, F + 0.02], { glow: true }); add('box', 'head', 0x0a0608, [0.04, 0.16, 0.03], [0, HY + 0.12, F + 0.05], { flat: true }); } else { cres(-0.14); cres(0.14); }
    if (n === 1 || n === 5) x.horns('curl', 0x2a2030); else if (n !== 3) x.horns('small', 0x2a2030);
    if (n === 3) for (const sd of [-1, 1]) add('box', 'head', sk, [0.12, 0.7, 0.07], [0.2 * sd, HY + 0.66, -0.04], { rz: -0.2 * sd, taper: [0.7, 0.2] });
    if (n === 5) { x.hat('crown', 0x2a2030, G); x.cape(0x0e0a14, 0x3a1a5a, { collar: true }); }
    const bits = n === 4 ? 10 : 4; for (let i = 0; i < bits; i++) { const a = i / bits * PI * 2 + 0.5; add('ico', 'body', 0x0e0a14, [0.12, 0.12, 0.12], [cos(a) * 0.62, 1.3 + sin(i * 2.3) * 0.45 + (n === 4 ? 0.5 : 0), sin(a) * 0.45]); }
    if (n === 4) for (let i = 0; i < 5; i++) add('ico1', 'head', 0x14101c, [0.32 - i * 0.04, 0.26, 0.3 - i * 0.04], [sin(i) * 0.1, HY + 0.5 + i * 0.18, -0.06 - i * 0.04]); },
};
