/* Horde Havoc! collections, part 5: animals (The Quacken, Trash Pandas, Meowtbreak, Moo-tants, Dino-mites).
   v.vari is the variant (data.js names them); SL1-SL4 are the zombie's palette colours (shirt, trousers, skin, hair). */
import { X, sh, mix, SL1, SL2, SL3, SL4, HY, F } from './kitx.js';
const { PI, sin, cos, abs } = Math;
const BLACK = 0x161416, BONE = 0xe8e2cf, GOLD = 0xe8c040, ORANGE = 0xff8a1a;

export const LOOKS5 = {
  /* THE QUACKEN: undead rubber ducks: a big yellow duck head with a cracked orange beak, hollow eyes, stuffing showing through
     a tear, a sailor hat, webbed feet */
  duck(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, D = SL3, skel = n === 4;
    x.body({ shirt: SL1, pants: SL2, skin: skel ? BONE : D, hands: skel ? BONE : D, shoes: ORANGE, noBelt: true });
    for (const sd of [-1, 1]) add('box', sd < 0 ? 'knL' : 'knR', ORANGE, [0.36, 0.05, 0.5], [0.16 * sd, 0.03, 0.12], { taper: [1, 0.6], sculpt: (p) => { if (p.z > 0.3) p.x *= 1 + sin(p.x * 30) * 0.2; } });
    add('ico1', 'body', skel ? BONE : D, [0.84, 0.6, 0.8], [0, 1.4, -0.06]); add('box', 'body', skel ? BONE : D, [0.3, 0.26, 0.3], [0, 1.45, -0.46], { rx: -0.6, taper: [1, 0.3] });
    x.neck(skel ? BONE : D, 0.2); add('ico1', 'head', skel ? BONE : D, [0.8, 0.78, 0.76], [0, HY + 0.06, 0]);
    add('box', 'head', ORANGE, [0.42, 0.1, 0.34], [0, HY - 0.06, F + 0.12], { taper: [0.85, 1] }); add('box', 'jaw', sh(ORANGE, 0.85), [0.38, 0.08, 0.3], [0, HY - 0.16, F + 0.1], { taper: [0.85, 1] });
    if (n === 2) { x.cracks(0x2a2420, 5); add('box', 'head', BLACK, [0.03, 0.12, 0.02], [0.08, HY - 0.06, F + 0.29], { flat: true, rz: 0.6 }); }
    for (const sd of [-1, 1]) { add('ico1', 'head', 0x070507, [0.16, 0.18, 0.06], [0.16 * sd, HY + 0.14, F + 0.02]); add('ico', 'head', x.eye === 0x1a1a1a ? 0xffffff : x.eye, [0.04, 0.04, 0.03], [0.16 * sd, HY + 0.15, F + 0.05], { glow: true }); }
    if (!skel) { add('box', 'head', 0x070507, [0.2, 0.16, 0.04], [0.3, HY + 0.08, 0.2], { flat: true, ry: 0.9 }); for (let i = 0; i < 4; i++) add('ico1', 'head', 0xf4f0e8, [0.08, 0.08, 0.08], [0.32 + (i % 2) * 0.03, HY + 0.04 + i * 0.03, 0.18 + (i % 2) * 0.05]); }
    if (skel) { x.ribs(0x070507, 1.38); x.cracks(0x2a2420, 4); }
    if (n === 1) x.hat('sailor', 0xf4f4f0, 0x2a3a7a); if (n === 5) { x.hat('crown', GOLD, 0xff3a8a); for (let i = 0; i < 6; i++) add('ico1', 'body', 0xd8f0ff, [0.1, 0.1, 0.1], [cos(i) * 0.6, 2.4 + sin(i * 2) * 0.3, sin(i) * 0.4], { glow: 0.4 }); }
    add('tri', 'head', skel ? BONE : D, [0.06, 0.18, 0.16], [0, HY + 0.46, -0.04], { ry: PI / 2 }); },

  /* TRASH PANDAS: undead raccoons: grey fur, a black bandit mask, a striped bushy tail, big paws, a bin lid for a hat, banana
     peels, pizza crusts and bin bags */
  coon(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, FUR = SL3, king = n === 5;
    x.body({ build: n === 4 ? 1.1 : 1, shirt: SL1, pants: SL2, skin: FUR, hands: 0x2a2a2a, shoes: 0x2a2a2a, noBelt: true });
    x.gloves(0x3a3a3a, 1.25); x.tail('bushy', FUR, BLACK);
    x.neck(FUR); add('ico1', 'head', FUR, [0.72, 0.62, 0.66], [0, HY, 0]); add('box', 'head', 0xd8d4cc, [0.3, 0.2, 0.36], [0, HY - 0.1, F], { taper: [0.7, 1] }); add('ico', 'head', BLACK, [0.1, 0.08, 0.08], [0, HY - 0.04, F + 0.18]);
    add('box', 'head', BLACK, [0.66, 0.16, 0.06], [0, HY + 0.06, F - 0.02], { flat: true, sculpt: (p) => { p.y += abs(p.x) * 0.3; } }); add('box', 'head', 0xf4f0e8, [0.6, 0.05, 0.05], [0, HY + 0.17, F - 0.03], { flat: true });
    for (const sd of [-1, 1]) add('ico', 'head', x.eye, [0.07, 0.07, 0.03], [0.14 * sd, HY + 0.07, F + 0.02], { glow: true });
    x.ears('bear', FUR, BLACK); x.mouth('teeth', { y: HY - 0.2, w: 0.2 });
    if (n === 4) for (let i = 0; i < 8; i++) add('spike', i % 2 ? 'head' : 'body', FUR, [0.08, 0.2, 0.08], [cos(i) * 0.3, i % 2 ? HY + 0.32 : 1.65, sin(i) * 0.2], { rz: cos(i) });
    if (n === 1 || king) { add('limb8', 'head', 0x8a9098, [0.84, 0.36, 0.84], [0, HY + 0.34, -0.02], { taper: [1, 1.05] }); add('disc', 'head', 0x9aa0a8, [0.9, 0.06, 0.9], [0, HY + 0.54, -0.02]); add('box', 'head', 0x7a8088, [0.3, 0.06, 0.06], [0, HY + 0.6, -0.02]); for (let i = 0; i < 5; i++) add('box', 'head', 0x6a7078, [0.02, 0.34, 0.02], [cos(i * 0.6 - 1.2) * 0.42, HY + 0.34, sin(i * 0.6 - 1.2) * 0.42], { flat: true }); }
    if (n === 2) x.inHand(1, (b, hx) => { add('tri', b, 0xf0c040, [0.36, 0.42, 0.05], [hx, 0.96, 0.2], { rx: -1.2 }); add('ico', b, 0xb02818, [0.08, 0.03, 0.08], [hx, 1.0, 0.25]); });
    if (n === 3) { add('ico1', 'body', 0x1a1a1e, [0.86, 1.0, 0.6], [0, 1.25, 0]); add('limb', 'body', 0x1a1a1e, [0.08, 0.2, 0.08], [0, 1.82, 0], { rz: 0.4 }); }
    add('box', 'body', 0xf0d040, [0.08, 0.26, 0.04], [0.22, 1.55, 0.22], { rz: 0.5 }); add('box', 'body', 0xf0d040, [0.06, 0.2, 0.04], [0.28, 1.5, 0.22], { rz: -0.4 });
    if (king) { x.hat('crown', GOLD, 0x5ad83a); x.cape(0x3a5a2a, 0x6a6a6a, { collar: true }); for (let i = 0; i < 3; i++) add('box', 'body', [0xe83a3a, 0x3a8ad8, 0xffd020][i], [0.14, 0.18, 0.1], [-0.2 + i * 0.2, 0.9, 0.3], { rz: i - 1 }); } },

  /* MEOWTBREAK: undead house cats: big pointed ears, a twitching tail, ribs showing, bald patches, a fishbone, glowing cat eyes */
  cat(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, FUR = SL3, skel = n === 4, fluff = n === 5;
    x.body({ build: fluff ? 1.25 : 0.95, tidy: true, shirt: SL1, pants: SL1, skin: FUR, hands: FUR, shoes: FUR, noBelt: true });
    if (n === 2) { add('box', 'body', 0xf4f4f0, [0.34, 0.5, 0.03], [0, 1.38, 0.21], { flat: true, taper: [0.6, 1] }); for (const sd of [-1, 1]) add('box', sd < 0 ? 'knL' : 'knR', 0xf4f4f0, [0.26, 0.14, 0.36], [0.16 * sd, 0.08, 0.05]); }
    if (n === 3) for (let i = 0; i < 4; i++) add('ico', i % 2 ? 'body' : 'head', i % 2 ? 0x1a1a1e : 0xe8862a, [0.26, 0.2, 0.08], [cos(i * 2) * 0.22, i % 2 ? 1.3 + i * 0.1 : HY + 0.2, i % 2 ? 0.2 : 0.28]);
    if (n === 1) for (let i = 0; i < 4; i++) add('box', 'body', 0xc86a1a, [0.7, 0.05, 0.42], [0, 1.2 + i * 0.13, 0], { taper: [0.9, 1] });
    if (skel) x.ribs(0x2a2a2a, 1.42); else { x.ribs(0xd8c8b8, 1.38); x.patch(0xe8a8a0, 0.2, 1.55, 0.14, 0.12); }
    if (fluff) { add('ico1', 'body', FUR, [1.1, 1.0, 0.9], [0, 1.4, 0]); for (let i = 0; i < 8; i++) add('spike', 'body', FUR, [0.16, 0.22, 0.12], [cos(i * 0.8) * 0.5, 1.4 + sin(i * 1.3) * 0.35, sin(i * 0.8) * 0.4], { rz: cos(i * 0.8) * 1.4 }); }
    x.neck(FUR); add('ico1', 'head', FUR, [0.76, 0.66, 0.68], [0, HY, 0]); add('ico1', 'head', mix(FUR, 0xffffff, 0.3), [0.34, 0.22, 0.2], [0, HY - 0.12, F - 0.02]); add('tri', 'head', 0xff8aa0, [0.08, 0.06, 0.03], [0, HY - 0.04, F + 0.06], { rz: PI });
    for (const sd of [-1, 1]) { add('ico1', 'head', x.eye, [0.17, 0.16, 0.06], [0.15 * sd, HY + 0.08, F], { glow: true }); add('box', 'head', BLACK, [0.03, 0.12, 0.03], [0.15 * sd, HY + 0.08, F + 0.03], { flat: true }); for (let i = 0; i < 3; i++) add('box', 'head', 0xf4f4f0, [0.22, 0.012, 0.01], [0.28 * sd, HY - 0.1 + i * 0.03, F - 0.02], { flat: true, rz: (i - 1) * 0.2 * sd }); }
    x.ears('cat', FUR, 0xff8aa0); x.mouth('fangs', { y: HY - 0.2, w: 0.16 }); x.tail(fluff ? 'bushy' : 'thin', FUR, n === 2 ? 0xf4f4f0 : null);
    if (skel) { x.cracks(0x2a2a2a, 4); add('box', 'head', 0x070507, [0.2, 0.1, 0.03], [0, HY - 0.08, F + 0.02], { flat: true }); }
    x.inHand(-1, (b, hx) => { add('limb', b, BONE, [0.03, 0.4, 0.03], [hx, 0.98, 0.15], { rx: PI / 2 }); for (let i = 0; i < 3; i++) add('limb', b, BONE, [0.02, 0.16, 0.02], [hx, 0.98, 0.05 + i * 0.09], { rz: PI / 2 }); add('tri', b, BONE, [0.12, 0.12, 0.02], [hx, 0.98, 0.38], { rx: -PI / 2 }); }); },

  /* MOO-TANTS: undead dairy cows: a big cow head with a pink muzzle, patches, little horns, a swinging cowbell, ribs, hooves,
     green glowing eyes */
  cow(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, C = SL3, bull = n === 2, skel = n === 4, gold = n === 5;
    x.body({ build: bull ? 1.25 : 1.1, tidy: true, shirt: C, pants: C, skin: C, hands: 0x2a2420, shoes: 0x2a2420, noBelt: true });
    for (const sd of [-1, 1]) { add('box', sd < 0 ? 'knL' : 'knR', 0x2a2420, [0.24, 0.14, 0.28], [0.16 * sd, 0.07, 0.03]); add('box', sd < 0 ? 'elL' : 'elR', 0x2a2420, [0.17, 0.12, 0.17], [0.43 * sd, 0.93, 0]); }
    if (!skel && !gold) for (let i = 0; i < 4; i++) add('ico', i < 2 ? 'body' : i === 2 ? 'armL' : 'knR', SL4, [0.26, 0.22, 0.06], [i < 2 ? -0.15 + i * 0.3 : i === 2 ? -0.43 : 0.16, i < 2 ? 1.3 + i * 0.15 : i === 2 ? 1.5 : 0.35, i < 2 ? 0.2 : 0.1], { flat: true });
    if (skel) x.ribs(0x2a2a2a, 1.42); else x.ribs(sh(C, 0.75), 1.38); add('box', 'body', 0xffa0b0, [0.3, 0.14, 0.2], [0, 1.08, 0.18]);
    x.neck(C, 0.2); add('box', 'head', C, [0.62, 0.6, 0.64], [0, HY + 0.06, -0.02], { taper: [0.85, 1] }); add('box', 'head', skel ? 0x2a2420 : 0xffa0b0, [0.54, 0.32, 0.28], [0, HY - 0.16, F + 0.04], { taper: [0.9, 1] });
    sym('ico', 'head', 0x2a1a1a, [0.08, 0.06, 0.04], [-0.12, HY - 0.14, F + 0.19]); if (!skel && !gold) add('ico', 'head', SL4, [0.3, 0.26, 0.04], [0.14, HY + 0.2, F + 0.0], { flat: true });
    for (const sd of [-1, 1]) add('ico', 'head', x.eye, [0.08, 0.08, 0.04], [0.18 * sd, HY + 0.12, F], { glow: true });
    x.horns(bull ? 'big' : 'cow', bull ? 0xe8dcc0 : 0xd8d0c0); x.ears('flap', C); add('ico1', 'head', SL4, [0.2, 0.1, 0.12], [0, HY + 0.38, 0.1]);
    if (bull) { add('rib', 'head', 0xd8d8d8, [0.16, 0.2, 0.16], [0, HY - 0.18, F + 0.2], { rx: PI / 2 }); x.brow(0x2a1a1a, { y: HY + 0.2, w: 0.5, rz: 0 }); }
    if (n === 3) { x.glowBits(0x7aff3a, 5, { y: 1.5, r: 0.5, s: 0.07 }); add('ico1', 'body', 0x7aff3a, [0.14, 0.14, 0.14], [0.2, 1.5, 0.22], { glow: true }); }
    add('limb8', 'body', 0x5a3a24, [0.36, 0.06, 0.32], [0, 1.72, 0]); add('limb8', 'body', gold ? 0xfff0a0 : 0xd8a030, [0.16, 0.2, 0.16], [0, 1.58, 0.22], { taper: [1.2, 0.8] }); add('ico', 'body', 0x2a2a2a, [0.05, 0.05, 0.05], [0, 1.47, 0.22]);
    x.tail('thin', C, 0x2a2420); },

  /* DINO-MITES: little undead dinosaurs, one kind per variant: T-Rex (huge jaw, tiny arms), raptor (sickle claws, crest),
     triceratops (frill and three horns), stegosaurus (back plates, tail spikes), long-neck, and the rare fossil skeleton */
  dino(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, D = SL3, D2 = sh(SL3, 0.8), bony = n === 5, BEL = bony ? D : mix(SL3, 0xf4ecd8, 0.4);
    for (const sd of [-1, 1]) { const lb = sd < 0 ? 'legL' : 'legR', kb = sd < 0 ? 'knL' : 'knR'; add('ico1', lb, D, [0.36, 0.56, 0.44], [0.2 * sd, 0.78, -0.04]); add('limb', kb, D, [0.18, 0.42, 0.2], [0.2 * sd, 0.3, -0.04], { taper: [0.8, 1] }); add('box', kb, D2, [0.3, 0.1, 0.36], [0.2 * sd, 0.05, 0.08]); for (let i = 0; i < 3; i++) add('spike', kb, 0xe8dcc0, [0.05, 0.1, 0.05], [0.2 * sd + (i - 1) * 0.08, 0.06, 0.28], { rx: PI / 2 }); }
    add('ico1', 'body', D, [0.82, 0.9, 1.0], [0, 1.25, -0.1]); add('ico1', 'body', BEL, [0.58, 0.7, 0.4], [0, 1.2, 0.22]);
    for (let i = 0; i < 4; i++) add('cone', 'body', D, [0.4 - i * 0.08, 0.38, 0.4 - i * 0.08], [0, 1.0 - i * 0.12, -0.55 - i * 0.3], { rx: -1.75 });
    if (bony) for (let i = 0; i < 6; i++) add('box', 'body', 0x070507, [0.62, 0.04, 0.06], [0, 1.0 + i * 0.1, 0.32], { flat: true });
    const arm = (b, sx) => { add('limb', b, D, [0.1, 0.24, 0.1], [sx, 1.32, 0.3], { rx: -0.6 }); for (let i = 0; i < 2; i++) add('spike', b, 0xe8dcc0, [0.03, 0.08, 0.03], [sx + (i - 0.5) * 0.04, 1.2, 0.42], { rx: 2.2 }); };
    arm('elL', -0.24); arm('elR', 0.24);
    const head = (len, w, hy, hz) => { add('box', 'head', D, [w, 0.36, len], [0, hy, hz], { taper: [0.9, 1] }); add('box', 'jaw', D2, [w * 0.9, 0.14, len * 0.92], [0, hy - 0.24, hz + 0.02]); for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) add('spike', 'jaw', 0xf4f0e0, [0.04, 0.08, 0.04], [sd * w * 0.38, hy - 0.15, hz + len * 0.4 - i * len * 0.16]);
      for (const sd of [-1, 1]) add('ico', 'head', x.eye, [0.08, 0.08, 0.04], [sd * w * 0.48, hy + 0.1, hz + len * 0.15], { glow: true }); add('box', 'head', D2, [w * 0.7, 0.06, len * 0.5], [0, hy + 0.2, hz - len * 0.1]); };
    if (n === 4) { for (let i = 0; i < 5; i++) add('limb', 'head', D, [0.22 - i * 0.015, 0.3, 0.22 - i * 0.015], [0, 1.6 + i * 0.26, 0.08 + i * 0.05], { rx: 0.15 }); head(0.44, 0.3, 2.95, 0.4); return; }
    if (n === 0 || bony) head(0.72, 0.5, 2.05, 0.38);
    if (n === 1) { head(0.6, 0.34, 2.0, 0.38); for (let i = 0; i < 4; i++) add('spike', 'head', 0xd83a3a, [0.04, 0.2, 0.12], [0, 2.26, 0.3 - i * 0.12], { rx: -0.5 }); for (const sd of [-1, 1]) add('spike', sd < 0 ? 'knL' : 'knR', 0xf4f0e0, [0.05, 0.2, 0.05], [0.2 * sd, 0.12, 0.28], { rx: 2.3 }); }
    if (n === 2) { head(0.56, 0.46, 2.0, 0.36); add('disc', 'head', D2, [0.95, 0.06, 0.8], [0, 2.18, 0.08], { rx: PI / 2 - 0.3 }); for (const [hx, hy, l] of [[-0.14, 2.24, 0.36], [0.14, 2.24, 0.36], [0, 2.0, 0.2]]) add('cone', 'head', 0xf4ecd8, [0.08, l, 0.08], [hx, hy, 0.62], { rx: 1.2 }); for (let i = 0; i < 7; i++) add('spike', 'head', 0xf4ecd8, [0.06, 0.12, 0.04], [cos(i * 0.5 - 1.5) * 0.46, 2.2 + sin(i * 0.5 - 1.5) * 0.4 + 0.2, 0.0], { rz: -(i * 0.5 - 1.5) }); }
    if (n === 3) { head(0.46, 0.3, 1.8, 0.42); for (let i = 0; i < 6; i++) add('tri', 'body', i % 2 ? 0xd85a2a : D2, [0.05, 0.36 - abs(i - 2.5) * 0.06, 0.3], [0, 1.72 - abs(i - 2.5) * 0.05, 0.2 - i * 0.18], { ry: PI / 2 }); for (const sd of [-1, 1]) add('spike', 'body', 0xf4ecd8, [0.05, 0.26, 0.05], [0.12 * sd, 0.7, -1.4], { rz: -1.2 * sd }); }
    if (bony) { x.ribs(0x070507, 1.4); for (let i = 0; i < 4; i++) add('box', 'head', 0x070507, [0.04, 0.24, 0.04], [0, 2.05, 0.2 + i * 0.12], { flat: true }); }
    if (n !== 4) for (let i = 0; i < 3; i++) add('spike', 'body', 0xf4ecd8, [0.16, 0.12, 0.12], [cos(i * 2.1) * 0.25, 0.08, sin(i * 2.1) * 0.25 + 0.5], { rx: 0.3 }); },
};
