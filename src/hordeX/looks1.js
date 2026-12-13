/* Horde Havoc! collections, part 1: the first eight (Porcelain Dolls, Marionettes, Shroombies, Land Sharks, Tubeheads,
   Headbangers, Fast Foodies, Mascots). One builder per collection; v.vari picks the variant (data.js lists them with their
   names and how rare each is). SL1-SL4 are the zombie's own palette colours (shirt, trousers, skin, hair); hex colours are fixed. */
import { X, sh, mix, SL1, SL2, SL3, SL4, HY, F } from './kitx.js';
const { PI, sin, cos, abs } = Math;
const IVORY = 0xf4ead8, BLUSH = 0xf08a96, WOOD = 0xb07840, WOOD2 = 0x7a4a24, GOLD = 0xe8c040, BLACK = 0x1a1618, RED = 0xc8282a;

export const LOOKS1 = {
  /* PORCELAIN DOLLS: cracked ivory faces, painted cheeks and lashes, glass eyes (one missing), ringlets or a bob with a bow,
     Victorian dresses (or a little suit), wooden ball joints at elbows and knees */
  doll(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, gent = n === 4, shat = n === 5;
    if (gent) { x.body({ tidy: true, longSleeve: true, shoes: BLACK, boots: BLACK }); x.bowtie(RED); x.buttons(GOLD, 3); }
    else { x.body({ tidy: true, longSleeve: true, shoes: BLACK }); x.robe(SL1, { top: 1.18, w: 0.72, flare: 1.55, d: 0.5, hem: 0xfff4f0 }); add('box', 'body', 0xfff4f0, [0.3, 0.32, 0.03], [0, 1.5, 0.215], { flat: true }); sym('ico1', 'armL', 0xfff4f0, [0.32, 0.24, 0.32], [-0.45, 1.62, 0]); }
    for (const sd of [-1, 1]) { add('ico1', sd < 0 ? 'elL' : 'elR', WOOD, [0.16, 0.16, 0.16], [0.43 * sd, 1.32, 0]); add('ico1', sd < 0 ? 'knL' : 'knR', WOOD, [0.18, 0.18, 0.18], [0.16 * sd, 0.49, 0.02]); }
    x.neck(IVORY, 0.14); x.head(IVORY, [0.74, 0.78, 0.7]);
    x.cheeks(BLUSH); add('box', 'head', RED, [0.14, 0.03, 0.02], [0.03, HY - 0.13, F], { flat: true, rz: 0.18 }); add('box', 'head', RED, [0.05, 0.05, 0.02], [0.03, HY - 0.11, F], { flat: true });
    const lash = (sd) => { for (let i = 0; i < 3; i++) add('box', 'head', BLACK, [0.02, 0.06, 0.02], [sd * (0.08 + i * 0.05), HY + 0.14, F + 0.01], { flat: true, rz: (i - 1) * 0.4 * sd }); };
    if (n === 3) { x.eyes('hollow'); add('ico1', 'head', 0x7ab8f0, [0.12, 0.12, 0.05], [-0.135, HY + 0.04, F + 0.02]); add('ico', 'head', x.eye, [0.05, 0.05, 0.03], [-0.135, HY + 0.04, F + 0.05], { glow: true }); lash(-1); }
    else { for (const sd of [-1, 1]) { add('ico1', 'head', 0xffffff, [0.15, 0.15, 0.06], [0.135 * sd, HY + 0.04, F + 0.01]); add('ico', 'head', n === 1 ? 0x6a3a8a : 0x4a8ad8, [0.08, 0.08, 0.04], [0.135 * sd, HY + 0.03, F + 0.045], { glow: 0.4 }); lash(sd); } }
    if (n === 2 || shat) x.cracks(0x3a3028, shat ? 7 : 3);
    if (shat) { add('box', 'head', 0x1a1416, [0.2, 0.22, 0.04], [0.16, HY + 0.12, F - 0.01], { flat: true, rz: 0.4 }); add('box', 'body', 0x1a1416, [0.18, 0.2, 0.03], [-0.12, 1.45, 0.215], { flat: true, rz: 0.3 }); for (let i = 0; i < 4; i++) add('ico', 'head', IVORY, [0.09, 0.07, 0.05], [0.2 + i * 0.05, HY + 0.3 - i * 0.12, 0.25 - i * 0.03]); }
    if (gent) { x.hair('slick', SL4); x.hat('top', BLACK, RED); return; }
    if (n === 1) { x.hair('bob', SL4); } else x.hair('curls', SL4);
    if (n === 6) x.hat('floppy', 0xf6e6f0, RED); else { sym('tri', 'head', n === 1 ? RED : 0x7ac8f0, [0.18, 0.18, 0.06], [-0.13, HY + 0.38, -0.05], { rz: PI / 2 }); add('ico', 'head', 0xffffff, [0.07, 0.07, 0.06], [0, HY + 0.38, -0.05]); } },

  /* MARIONETTES: carved wooden heads with a hinged jaw and painted cheeks, big buttons, ball-jointed limbs and strings that
     rise out of sight. Jester, gentleman, ballerina, broken, tangled, and the rare golden one */
  puppet(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, gold = n === 5, wd = gold ? GOLD : SL3, wd2 = gold ? 0xb08820 : sh(SL3, 0.75);
    x.body({ tidy: true, skin: wd, hands: wd, shoes: wd2, noBelt: n === 2 });
    for (const sd of [-1, 1]) for (const [b, y, bx] of [[sd < 0 ? 'elL' : 'elR', 1.32, 0.43], [sd < 0 ? 'knL' : 'knR', 0.49, 0.16], [sd < 0 ? 'armL' : 'armR', 1.66, 0.43], [sd < 0 ? 'legL' : 'legR', 0.96, 0.16]]) add('ico1', b, wd2, [0.17, 0.17, 0.17], [bx * sd, y, 0.01]);
    x.neck(wd2, 0.16); add('box', 'head', wd, [0.6, 0.5, 0.56], [0, HY + 0.08, 0]); add('box', 'jaw', wd2, [0.46, 0.18, 0.5], [0, HY - 0.25, 0.02]); sym('limb', 'head', BLACK, [0.03, 0.2, 0.03], [-0.2, HY - 0.08, F - 0.01]);
    x.cheeks(gold ? 0xff8a40 : 0xe05050); x.eyes('dots', BLACK, { y: HY + 0.12, z: F - 0.02 }); for (const sd of [-1, 1]) add('ico', 'head', 0xffffff, [0.1, 0.1, 0.03], [0.135 * sd, HY + 0.12, F - 0.045], { flat: true }); add('box', 'head', RED, [0.2, 0.04, 0.02], [0, HY - 0.04, F - 0.01], { flat: true });
    x.buttons(gold ? 0xffffff : 0xe8c040, 3, { s: 0.11, dy: 0.16, y0: 1.56 });
    if (n === 0) { add('cone', 'head', SL4, [0.24, 0.46, 0.24], [-0.22, HY + 0.46, 0], { rz: 0.7 }); add('cone', 'head', SL1, [0.24, 0.46, 0.24], [0.22, HY + 0.46, 0], { rz: -0.7 }); sym('ico1', 'head', GOLD, [0.1, 0.1, 0.1], [-0.42, HY + 0.6, 0]); x.collar(SL4, 1.4); }
    if (n === 1 || gold) { x.hat(gold ? 'crown' : 'top', gold ? GOLD : BLACK, RED); x.bowtie(gold ? RED : SL4); }
    if (n === 2) { add('disc', 'body', 0xffd8e8, [1.1, 0.12, 1.0], [0, 1.08, 0], { flat: true }); add('disc', 'body', 0xffeaf2, [0.95, 0.08, 0.86], [0, 1.14, 0]); x.hair('bun', SL4); }
    if (n === 3) { x.cracks(0x2a1a10, 5); add('box', 'head', 0x2a1a10, [0.24, 0.2, 0.02], [0.14, HY + 0.18, F - 0.01], { flat: true, rz: 0.3 }); }
    if (n === 4) for (let i = 0; i < 4; i++) add('limb', i % 2 ? 'elL' : 'body', 0xe8e8e8, [0.012, 0.9, 0.012], [-0.3 + i * 0.2, 1.3 + i * 0.05, 0.1], { rz: 0.6 - i * 0.4, glow: 0.4 });
    if (n !== 3) x.strings(gold ? 0xfff0a0 : 0xe8e8e8); else for (const [bx, b, y] of [[0.46, 'elR', 1.0], [0, 'head', HY + 0.36]]) add('limb', b, 0xe8e8e8, [0.012, 1.0, 0.012], [bx, y + 0.52, 0.02], { glow: 0.5 }); },

  /* SHROOMBIES: mushroom caps bursting out of the skull, shelf fungus on the shoulders, roots and moss down the limbs */
  shroom(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, crown = n === 5, cap = [RED, 0x8a3ad8, 0xe8862a, 0x3a8af0, 0x5ab040, 0xc83a8a][n] ?? RED, dot = n === 1 || n === 3 ? x.eye : 0xfff8e8;
    x.body({ boots: 0x4a3a24 }); x.neck(); x.head(SL3); x.eyes(n === 2 ? 'uneven' : 'pair'); x.mouth('jaw'); x.brow(sh(SL3, 0.85));
    const r = crown ? 1.45 : n === 2 ? 0.8 : 1.05; add('limb', 'head', 0xf0e6d0, [0.22, 0.3, 0.22], [0, HY + 0.36, -0.02]); add('dome', 'head', cap, [1.1 * r, 0.62 * r, 1.05 * r], [0, HY + 0.42, -0.02], { glow: n === 1 || n === 3 ? 0.35 : 0 }); add('disc', 'head', sh(cap, 0.6), [1.0 * r, 0.04, 0.95 * r], [0, HY + 0.44, -0.02]);
    for (let i = 0; i < (crown ? 9 : 6); i++) { const a = i / (crown ? 9 : 6) * PI * 2 + 0.3; add('ico', 'head', dot, [0.1 * r, 0.06, 0.1 * r], [cos(a) * 0.3 * r, HY + 0.66 + abs(sin(a)) * 0.04, sin(a) * 0.28 * r - 0.02], { glow: n === 1 || n === 3 }); }
    if (crown) for (const sd of [-1, 1]) { add('limb', 'head', 0xf0e6d0, [0.1, 0.3, 0.1], [0.4 * sd, HY + 0.28, 0], { rz: -0.5 * sd }); add('dome', 'head', mix(cap, 0xffffff, 0.2), [0.42, 0.26, 0.42], [0.52 * sd, HY + 0.4, 0], { rz: -0.4 * sd }); }
    for (const sd of [-1, 1]) { const ab = sd < 0 ? 'armL' : 'armR'; add('disc', ab, n === 2 ? 0xe8862a : 0xc8a060, [0.34, 0.06, 0.26], [0.5 * sd, 1.72, -0.02], { rz: 0.25 * sd }); add('disc', ab, n === 2 ? 0xc86a1a : 0xa88040, [0.26, 0.05, 0.2], [0.52 * sd, 1.62, -0.02], { rz: 0.25 * sd }); }
    if (n === 3) for (let i = 0; i < 5; i++) add('spike', i % 2 ? 'armL' : 'body', 0x7ad0ff, [0.08, 0.22, 0.08], [-0.3 + i * 0.13, 1.7 + (i % 2) * 0.05, -0.2], { rz: (i - 2) * 0.3, glow: 0.5 });
    for (let i = 0; i < 4; i++) add('ico', 'body', 0x4a7a2a, [0.2, 0.1, 0.12], [(i - 1.5) * 0.18, 1.2 + (i % 2) * 0.25, 0.2], { flat: true });
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) add('limb', sd < 0 ? 'knL' : 'knR', 0x6a4a2a, [0.03, 0.24, 0.03], [0.16 * sd + (i - 1) * 0.06, 0.15, 0.12], { rz: (i - 1) * 0.5, rx: 0.4 });
    if (n === 4) x.glowBits(0xd8ff8a, 4, { y: 2.4, r: 0.5, s: 0.05 }); },

  /* LAND SHARKS: a big sculpted shark head with a snapping jaw full of teeth, a dorsal fin, gills, a loud beach shirt and
     swim shorts. Great white, hammerhead, tiger, blue, bony, and the rare prehistoric one */
  shark(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, bony = n === 4, big = n === 5 ? 1.18 : 1, top = SL3, belly = bony ? 0xe8dcc0 : 0xf2f0ea;
    x.body({ shoes: 0x3a6aa8, noBelt: true, skin: bony ? 0xe8dcc0 : SL3 }); for (let i = 0; i < 5; i++) add('ico', 'body', i % 2 ? 0xffe060 : 0xff6a9a, [0.12, 0.12, 0.04], [-0.24 + i * 0.12, 1.3 + (i % 3) * 0.13, 0.205], { flat: true });
    if (bony) { add('box', 'head', 0xe8dcc0, [0.5 * big, 0.36, 1.05 * big], [0, HY + 0.02, 0.2], { taper: [0.8, 1] }); for (let i = 0; i < 4; i++) add('box', 'body', 0xe8dcc0, [0.05, 0.3, 0.05], [0, 1.4 + i * 0.1, -0.24 - i * 0.04], { rx: -0.4 }); }
    else { add('box', 'head', top, [0.62 * big, 0.5 * big, 1.15 * big], [0, HY + 0.06, 0.2], { taper: [0.85, 1], sculpt: (p) => { if (p.z > 0.2) { const k = 1 - (p.z - 0.2) * 1.4; p.x *= k; p.y = p.y * k + 0.06; } } }); add('box', 'head', belly, [0.56 * big, 0.12, 0.9 * big], [0, HY - 0.16, 0.24], { taper: [1, 0.9] }); }
    add('box', 'jaw', bony ? 0xe8dcc0 : belly, [0.5 * big, 0.12, 0.8 * big], [0, HY - 0.28, 0.25]);
    for (let i = 0; i < 6; i++) { const tz = 0.05 + i * 0.12; for (const sd of [-1, 1]) { add('spike', 'head', 0xffffff, [0.05, 0.09, 0.05], [sd * (0.24 - i * 0.02) * big, HY - 0.19, tz * big], { rx: PI }); add('spike', 'jaw', 0xffffff, [0.05, 0.08, 0.05], [sd * (0.22 - i * 0.02) * big, HY - 0.2, tz * big]); } }
    for (const sd of [-1, 1]) { add('ico', 'head', bony ? 0x070507 : BLACK, [0.1, 0.1, 0.05], [sd * 0.29 * big, HY + 0.1, 0.42], { ry: sd * 1.2 }); add('ico', 'head', x.eye, [0.04, 0.04, 0.03], [sd * 0.31 * big, HY + 0.1, 0.44], { glow: true });
      if (!bony) for (let i = 0; i < 3; i++) add('box', 'head', sh(top, 0.6), [0.02, 0.14, 0.06], [sd * 0.31 * big, HY - 0.04, -0.12 - i * 0.07], { flat: true }); }
    if (n === 1) { add('box', 'head', top, [1.15, 0.16, 0.24], [0, HY + 0.12, 0.62]); sym('ico', 'head', BLACK, [0.1, 0.1, 0.1], [-0.56, HY + 0.12, 0.62]); }
    if (n === 2) for (let i = 0; i < 4; i++) add('box', 'head', 0x2a2a28, [0.64, 0.04, 0.07], [0, HY + 0.2, -0.15 + i * 0.18], { flat: true });
    add('tri', 'head', bony ? 0xe8dcc0 : top, [0.1, 0.5 * big, 0.42 * big], [0, HY + 0.45, -0.12], { ry: PI / 2, rx: -0.3 }); add('tri', 'body', top, [0.08, 0.42, 0.36], [0, 1.7, -0.34], { ry: PI / 2, rx: -0.5 });
    if (n === 3) x.glasses(0xff3a8a, 0x1a1a2a, { y: HY + 0.14, big: 1.1 }); if (n === 5) x.cracks(0x2a2a22, 4); },

  /* TUBEHEADS: a chunky CRT set for a head: wood or plastic case, a glowing screen (static, test bars, an eye, a grin, a skull,
     GAME OVER, an emergency warning, the rare scream), rabbit-ear aerials, dials and a speaker grille. The screen colour is
     the zombie's hair slot, so a horde-wide "broadcast" just recolours them all at once (fx.js) */
  tv(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, ca = n % 3 === 1 ? 0x2a2a2e : n % 3 === 2 ? 0xd8d0c0 : 0x8a5a2a, S = HY + 0.06, Z = 0.37, scr = SL4;
    x.body({ longSleeve: n === 1 || n === 4, shoes: BLACK }); if (n % 2) x.bowtie(RED); x.neck(0x3a3a3a, 0.2);
    add('box', 'head', ca, [0.96, 0.76, 0.7], [0, S, -0.04]); add('box', 'head', sh(ca, 0.75), [0.7, 0.56, 0.3], [0, S - 0.02, -0.46], { taper: [0.7, 1] });
    add('box', 'head', 0x101014, [0.7, 0.56, 0.04], [0, S + 0.02, Z - 0.03], { flat: true });
    const g = (c, s, p, o2 = {}) => add('box', 'head', c, [s[0], s[1], 0.02], [p[0], S + 0.02 + p[1], Z], { glow: true, flat: true, ...o2 });
    if (n === 0) { g(scr, [0.62, 0.48], [0, 0]); for (let i = 0; i < 10; i++) g(i % 2 ? 0x101014 : 0xffffff, [0.06 + (i % 3) * 0.04, 0.03], [((i * 37) % 11 / 11 - 0.5) * 0.5, ((i * 23) % 9 / 9 - 0.5) * 0.4], { flat: true }); }
    else if (n === 1) [0xffffff, 0xffe020, 0x20e0e0, 0x20e020, 0xe020e0, 0xe02020, 0x2020e0].forEach((c, i) => g(c, [0.088, 0.48], [-0.27 + i * 0.09, 0]));
    else if (n === 2) { g(scr, [0.62, 0.48], [0, 0]); add('ico1', 'head', 0xffffff, [0.36, 0.36, 0.05], [0, S + 0.02, Z + 0.02], { glow: true }); add('ico', 'head', 0x2a6ad8, [0.16, 0.16, 0.05], [0, S + 0.02, Z + 0.05], { glow: true }); add('ico', 'head', BLACK, [0.08, 0.08, 0.04], [0, S + 0.02, Z + 0.075]); }
    else if (n === 3) { g(scr, [0.62, 0.48], [0, 0]); add('box', 'head', 0x401010, [0.46, 0.16, 0.02], [0, S - 0.06, Z + 0.015], { flat: true }); for (let i = 0; i < 7; i++) g(0xffffff, [0.05, 0.07], [-0.18 + i * 0.06, -0.03], { flat: true }); }
    else if (n === 4) { g(scr, [0.62, 0.48], [0, 0]); for (const sd of [-1, 1]) add('box', 'head', BLACK, [0.13, 0.13, 0.02], [sd * 0.12, S + 0.08, Z + 0.015], { flat: true }); add('tri', 'head', BLACK, [0.08, 0.08, 0.02], [0, S - 0.02, Z + 0.015], { flat: true, rz: PI }); for (let i = 0; i < 4; i++) add('box', 'head', BLACK, [0.03, 0.08, 0.02], [-0.09 + i * 0.06, S - 0.13, Z + 0.015], { flat: true }); }
    else if (n === 5) { g(0x101820, [0.62, 0.48], [0, 0]); for (const [cx, cy, w, h] of [[-0.21, 0.08, 0.04, 0.14], [-0.15, 0.13, 0.08, 0.04], [-0.15, 0.03, 0.08, 0.04], [-0.12, 0.08, 0.02, 0.04], [-0.03, 0.08, 0.04, 0.14], [0.03, 0.13, 0.08, 0.04], [0.06, 0.08, 0.04, 0.14], [0.14, 0.08, 0.04, 0.14], [0.17, 0.13, 0.05, 0.04], [0.2, 0.08, 0.04, 0.14], [-0.15, -0.08, 0.12, 0.14], [0.02, -0.08, 0.04, 0.14], [0.08, -0.08, 0.1, 0.04], [0.19, -0.08, 0.1, 0.14]]) g(scr, [w, h], [cx, cy]); }
    else if (n === 6) { g(0xd82020, [0.62, 0.48], [0, 0]); g(0xffe020, [0.62, 0.1], [0, -0.17]); add('tri', 'head', 0xffe020, [0.26, 0.24, 0.02], [0, S + 0.06, Z + 0.015], { glow: true }); add('box', 'head', BLACK, [0.04, 0.1, 0.02], [0, S + 0.06, Z + 0.025], { flat: true }); }
    else { g(scr, [0.62, 0.48], [0, 0]); for (const sd of [-1, 1]) add('ico', 'head', BLACK, [0.1, 0.16, 0.02], [sd * 0.12, S + 0.1, Z + 0.015], { flat: true }); add('ico', 'head', BLACK, [0.18, 0.24, 0.02], [0, S - 0.1, Z + 0.015], { flat: true }); }
    sym('limb', 'head', 0xc8c8c8, [0.025, 0.5, 0.025], [-0.14, S + 0.6, -0.04], { rz: 0.55 }); sym('ico', 'head', 0xc8c8c8, [0.06, 0.06, 0.06], [-0.28, S + 0.82, -0.04]);
    add('box', 'head', sh(ca, 0.7), [0.14, 0.56, 0.04], [0.4, S, Z - 0.02], { flat: true }); for (let i = 0; i < 2; i++) add('disc', 'head', 0x2a2a2a, [0.08, 0.04, 0.08], [0.4, S + 0.14 - i * 0.14, Z + 0.02], { rx: PI / 2 });
    for (let i = 0; i < 3; i++) add('box', 'head', 0x2a2a2a, [0.1, 0.015, 0.02], [0.4, S - 0.12 - i * 0.04, Z + 0.005], { flat: true });
    add('limb', 'body', 0x1a1a1a, [0.03, 0.5, 0.03], [0.2, 1.62, -0.3], { rx: 0.4 }); },

  /* HEADBANGERS: long black manes, corpse paint, leather and denim, studded wristbands, ripped jeans, combat boots, tattoos,
     a made-up band's shirt, and their instruments. Metalhead, vocalist, guitarist, bald tattooed, industrial, drummer, star */
  metal(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, paint = n === 1 || n === 6, bald = n === 3;
    x.body({ boots: BLACK, bootBand: 0x9a9a9a, belt: BLACK, buckle: 0xd8d8d8, shoes: BLACK, sleeve: n === 0 || n === 2 ? 0x4a6a9a : SL1 });
    add('box', 'body', 0x101012, [0.36, 0.3, 0.02], [0, 1.42, 0.212], { flat: true }); for (const [px, py, s] of [[-0.08, 1.48, 0.1], [0.06, 1.45, 0.08], [0, 1.36, 0.12]]) add('spike', 'body', [0xd82020, 0xe8e8e8, 0xd8a020][(px * 100 + n) & 1 ? 0 : 1], [s, s, 0.02], [px, py, 0.222], { flat: true, rz: px * 6 });
    if (n === 0 || n === 2) sym('box', 'body', 0x4a6a9a, [0.2, 0.62, 0.43], [-0.27, 1.41, 0], { taper: [0.9, 1] });
    for (const sd of [-1, 1]) { add('limb', sd < 0 ? 'elL' : 'elR', BLACK, [0.17, 0.09, 0.18], [0.43 * sd, 1.1, 0]); for (let i = 0; i < 3; i++) add('ico', sd < 0 ? 'elL' : 'elR', 0xd8d8d8, [0.04, 0.04, 0.04], [0.43 * sd + (i - 1) * 0.05, 1.1, 0.09]); add('box', sd < 0 ? 'legL' : 'legR', SL3, [0.1, 0.08, 0.02], [0.16 * sd, 0.75, 0.15], { flat: true }); }
    x.neck(); x.head(paint ? 0xf2f0ea : SL3); x.eyes(n === 4 ? 'slits' : 'pair', x.eye); x.mouth(n === 1 ? 'o' : 'teeth'); x.brow(paint ? BLACK : sh(SL3, 0.85));
    if (paint) { for (const sd of [-1, 1]) add('box', 'head', BLACK, [0.2, 0.3, 0.02], [0.13 * sd, HY + 0.06, F + 0.012], { flat: true, rz: 0.2 * sd }); add('box', 'head', BLACK, [0.05, 0.22, 0.02], [0, HY - 0.16, F + 0.01], { flat: true }); }
    if (bald) { for (const [px, py] of [[-0.25, HY + 0.2], [0.2, HY + 0.28], [0.32, HY + 0.05]]) add('box', 'head', 0x2a4a7a, [0.12, 0.1, 0.02], [px, py, 0.28], { flat: true, rz: px * 3 }); for (const sd of [-1, 1]) add('box', sd < 0 ? 'armL' : 'armR', 0x2a4a7a, [0.21, 0.18, 0.21], [0.43 * sd, 1.5, 0]); }
    else if (n === 4) { x.hair('mohawk', SL4); x.glasses(0x4a4a4a, 0xd84020, { y: HY + 0.2 }); add('limb', 'body', 0x5a5a5a, [0.38, 0.06, 0.36], [0, 1.72, 0]); }
    else x.hair('mane', SL4);
    if (n === 1) x.inHand(1, (b, hx) => { add('limb', b, 0x3a3a3a, [0.05, 0.3, 0.05], [hx, 1.08, 0.08], { rx: 0.4 }); add('ico1', b, 0xa8a8a8, [0.11, 0.13, 0.11], [hx, 1.26, 0.16]); });
    if (n === 2 || n === 6) { const c = n === 6 ? 0xd82020 : 0x1a1a1a; add('tri', 'body', c, [0.5, 0.56, 0.08], [0.05, 1.18, 0.32], { rz: 0.6 + PI }); add('box', 'body', 0x3a2a1a, [0.06, 0.66, 0.05], [-0.3, 1.52, 0.33], { rz: 0.95 }); add('box', 'body', 0xd8d8d8, [0.12, 0.1, 0.05], [-0.58, 1.73, 0.33], { rz: 0.95 }); add('limb', 'body', 0x2a2a2a, [0.03, 0.9, 0.03], [0, 1.45, 0.2], { rz: 0.9 }); }
    if (n === 5) for (const sd of [-1, 1]) x.inHand(sd, (b, hx) => add('limb', b, 0xe8d8b0, [0.035, 0.42, 0.035], [hx, 1.08, 0.18], { rx: 1.0 }));
    if (n === 6) { x.horns('big', 0x2a2a2a); x.cape(BLACK, 0xa01818, { collar: true }); x.pads(BLACK, 'spike'); } },

  /* FAST FOODIES: whole walking meals. Burger (its top bun is the jaw that chomps), hot dog, pizza slice, fries, milkshake,
     taco, doughnut, and the rare giant stacked cheeseburger. Stubby legs, little arms, cartoon eyes and teeth */
  food(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, BUN = 0xd89040, BUN2 = 0xe8a850, eyesAt = (y, z, s = 1) => { for (const sd of [-1, 1]) { add('ico1', 'head', 0xffffff, [0.2 * s, 0.22 * s, 0.08], [0.14 * s * sd, y, z]); add('ico', 'head', x.eye, [0.08 * s, 0.09 * s, 0.05], [0.14 * s * sd, y - 0.01, z + 0.04], { glow: true }); add('box', 'head', BLACK, [0.16 * s, 0.035, 0.03], [0.15 * s * sd, y + 0.14 * s, z], { flat: true, rz: -0.35 * sd }); } };
    x.stubLegs(0xf0c9a6, n === 2 ? RED : 0xf4f4f4); x.stubArms(0xf0c9a6, 0xffffff); x.gloves(0xffffff, 1.0);
    if (n === 0 || n === 7) { const st = n === 7 ? 2 : 1; add('disc', 'body', BUN, [1.0, 0.24, 0.9], [0, 1.05, 0]); let y = 1.2;
      for (let i = 0; i < st; i++) { add('disc', 'body', 0x5a3018, [1.05, 0.22, 0.95], [0, y + 0.08, 0]); add('box', 'body', 0xffc820, [1.0, 0.04, 0.95], [0, y + 0.22, 0], { ry: PI / 4 }); add('disc', 'body', 0x5ac83a, [1.12, 0.05, 1.02], [0, y + 0.26, 0]); if (i < st - 1) add('disc', 'body', BUN, [1.0, 0.14, 0.9], [0, y + 0.36, 0]); y += 0.42; }
      const jy = n === 7 ? 2.0 : 1.62; add('dome', 'jaw', BUN2, [1.04, 0.66, 0.94], [0, jy, 0]); for (let i = 0; i < 7; i++) add('box', 'jaw', 0xfff0c0, [0.06, 0.03, 0.03], [cos(i * 2.4) * 0.3, jy + 0.2 + (i % 2) * 0.1, sin(i * 2.4) * 0.28 + 0.1], { flat: true, ry: i });
      for (let i = 0; i < 6; i++) add('spike', 'jaw', 0xffffff, [0.08, 0.1, 0.06], [-0.3 + i * 0.12, jy - 0.02, 0.4], { rx: PI }); eyesAt(jy + 0.36, 0.38, 0.9); return; }
    if (n === 1) { add('box', 'body', BUN, [0.66, 1.2, 0.5], [0, 1.42, -0.06]); add('limb8', 'body', 0xc8503a, [0.34, 1.5, 0.34], [0, 1.52, 0.12], { taper: [0.9, 0.9] }); for (let i = 0; i < 6; i++) add('box', 'body', 0xffd020, [0.14, 0.05, 0.03], [(i % 2 ? 0.05 : -0.05), 0.95 + i * 0.18, 0.3], { flat: true, rz: i % 2 ? 0.6 : -0.6 }); eyesAt(2.05, 0.3); x.mouth('grin', { y: 1.82, z: 0.3 }); return; }
    if (n === 2) { add('tri', 'body', 0xf0c040, [1.1, 1.5, 0.16], [0, 1.45, 0.04], { rz: PI }); add('box', 'body', 0xc87a30, [1.12, 0.16, 0.22], [0, 2.18, 0.02]); for (const [px, py] of [[-0.2, 1.75], [0.15, 1.85], [0, 1.4], [0.2, 2.0]]) add('disc', 'body', 0xb02818, [0.16, 0.03, 0.16], [px, py, 0.13], { rx: PI / 2 }); for (let i = 0; i < 3; i++) add('cone', 'body', 0xf8d860, [0.06, 0.18, 0.06], [-0.18 + i * 0.16, 1.05 + i * 0.12, 0.12], { rx: PI }); eyesAt(1.95, 0.13, 0.8); x.mouth('grin', { y: 1.66, z: 0.14, w: 0.2 }); return; }
    if (n === 3) { add('box', 'body', 0xd82020, [0.74, 0.9, 0.5], [0, 1.4, 0], { taper: [0.8, 1.1] }); add('box', 'body', 0xffd030, [0.3, 0.3, 0.02], [0, 1.42, 0.26], { flat: true }); for (let i = 0; i < 9; i++) add('box', 'body', 0xf8d050, [0.1, 0.5 + (i % 3) * 0.1, 0.1], [-0.28 + (i % 5) * 0.14, 2.05 + (i % 3) * 0.05, -0.1 + ((i / 5) | 0) * 0.16], { rz: (i - 4) * 0.06 }); eyesAt(1.62, 0.27, 0.85); x.mouth('teeth', { y: 1.28, z: 0.27 }); return; }
    if (n === 4) { add('limb8', 'body', 0xf4f0f0, [0.74, 1.0, 0.74], [0, 1.4, 0], { taper: [0.8, 1.05] }); add('limb8', 'body', 0xff8ab8, [0.76, 0.3, 0.76], [0, 1.75, 0]); add('dome', 'body', 0xfff4f8, [0.86, 0.5, 0.86], [0, 1.9, 0]); add('ico1', 'body', RED, [0.18, 0.18, 0.18], [0, 2.18, 0]); add('limb', 'body', 0x3ac8f0, [0.06, 0.8, 0.06], [0.15, 2.3, -0.05], { rz: -0.2 }); add('limb', 'body', 0x3ac8f0, [0.06, 0.3, 0.06], [0.3, 2.7, -0.05], { rz: -1.2 }); eyesAt(1.45, 0.4, 0.9); return; }
    if (n === 5) { add('disc', 'body', 0xe8b040, [1.2, 0.3, 1.2], [0, 1.6, 0], { rx: PI / 2, sculpt: (p) => { if (p.z < 0) p.z = 0; } }); add('box', 'body', 0x5ac83a, [0.9, 0.16, 0.24], [0, 1.65, 0]); add('box', 'body', 0x8a4a2a, [0.8, 0.12, 0.2], [0, 1.58, 0]); for (let i = 0; i < 4; i++) add('ico', 'body', RED, [0.12, 0.1, 0.12], [-0.3 + i * 0.2, 1.72, 0.05]); eyesAt(1.4, 0.18, 0.8); for (const sd of [-1, 1]) add('box', 'head', BLACK, [0.2, 0.04, 0.03], [0.16 * sd, 1.56, 0.18], { flat: true, rz: 0.5 * sd }); return; }
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; add('ico1', 'body', 0xd89050, [0.42, 0.42, 0.36], [cos(a) * 0.42, 1.5 + sin(a) * 0.42, 0]); add('ico1', 'body', [0xff8ac8, 0x8a5a3a, 0xf8f0f0][n % 3], [0.4, 0.4, 0.12], [cos(a) * 0.42, 1.5 + sin(a) * 0.42, 0.17]); }
    for (let i = 0; i < 8; i++) add('box', 'body', [0xff3a3a, 0x3ad8ff, 0xffe03a, 0x7aff5a][i % 4], [0.1, 0.03, 0.03], [cos(i * 0.8) * 0.45, 1.5 + sin(i * 0.8) * 0.45, 0.25], { flat: true, rz: i });
    eyesAt(1.95, 0.22, 0.75); x.mouth('grin', { y: 1.05, z: 0.22, w: 0.22 }); },

  /* MASCOTS: worn-out costumes from a made-up amusement park. Big grinning costume heads (bear, rabbit, dino, elephant, sun,
     chicken) with torn seams, missing fur and one droopy eye, a zombie face showing through the mouth, padded gloves, huge
     shoes. The rare one carries its own costume head under its arm */
  mascot(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, fur = SL3, fur2 = sh(SL3, 0.8), carry = n === 6;
    x.body({ tidy: true, skin: fur, hands: fur, shirt: SL1, longSleeve: true, sleeve: fur, cuff: fur, pants: fur, noBelt: true }); x.gloves(0xffffff, 1.5); x.bigShoes(SL2, 1.6);
    add('box', 'body', SL1, [0.7, 0.5, 0.44], [0, 1.32, 0], { taper: [1.1, 0.9] }); for (const [px, py] of [[-0.2, 1.2], [0.24, 1.5]]) x.patch(0x5a4a3a, px, py, 0.14, 0.12, 'body', 0.24); x.stitches(1.42, -0.3, 0.2, 0.24, 0x2a1a1a);
    if (carry) { x.neck(0x7aa070); x.head(0x7aa070); x.eyes('pair'); x.mouth('jaw'); x.hair('mop', 0x3a2a1a); x.inHand(-1, (b, hx) => { add('ico1', b, 0xa86a3a, [0.8, 0.78, 0.74], [hx - 0.1, 1.05, 0.3]); add('ico1', b, 0xf4e0c0, [0.36, 0.26, 0.2], [hx - 0.1, 0.95, 0.62]); for (const sd of [-1, 1]) add('ico1', b, 0xffffff, [0.18, 0.2, 0.08], [hx - 0.1 + 0.15 * sd, 1.18, 0.62]); sym('ico1', b, 0xa86a3a, [0.22, 0.22, 0.1], [hx - 0.1 - 0.3, 1.38, 0.3]); }); return; }
    const H = HY + 0.14, R = 0.5; add('ico1', 'head', fur, [R * 2, R * 1.9, R * 1.85], [0, H, 0]);
    const mo = (y, z) => { add('box', 'head', 0x1a0a0a, [0.36, 0.16, 0.05], [0, y, z], { flat: true }); add('ico', 'head', 0x7aa070, [0.18, 0.12, 0.05], [0, y + 0.01, z + 0.01], { glow: 0.15 }); for (const sd of [-1, 1]) add('ico', 'head', x.eye, [0.035, 0.035, 0.03], [0.05 * sd, y + 0.03, z + 0.025], { glow: true }); for (let i = 0; i < 4; i++) add('box', 'head', 0xffffff, [0.07, 0.05, 0.03], [-0.12 + i * 0.08, y + 0.07, z + 0.01], { flat: true }); };
    for (const sd of [-1, 1]) { const droop = sd > 0 ? -0.08 : 0; add('ico1', 'head', 0xffffff, [0.24, 0.26 + droop, 0.08], [0.18 * sd, H + 0.16 + droop, 0.44]); add('ico', 'head', BLACK, [0.1, 0.1, 0.05], [0.18 * sd, H + 0.12 + droop * 1.5, 0.49]); }
    add('box', 'head', fur2, [0.2, 0.16, 0.04], [-0.3, H + 0.3, 0.38], { flat: true, rz: 0.4 }); x.stitches(H - 0.05, 0.2, 0.42, 0.46, 0x2a1a1a, -0.4);
    if (n === 0) { add('ico1', 'head', 0xf4e0c0, [0.44, 0.32, 0.26], [0, H - 0.12, 0.42]); add('ico', 'head', BLACK, [0.12, 0.08, 0.08], [0, H - 0.04, 0.55]); x.ears('bear', fur, 0xf4c0a0); mo(H - 0.25, 0.5); }
    if (n === 1) { x.ears('bunny', fur, 0xffb0c8); add('ico', 'head', 0xff8ab0, [0.1, 0.08, 0.08], [0, H - 0.05, 0.52]); for (const sd of [-1, 1]) add('box', 'head', 0xffffff, [0.08, 0.14, 0.03], [0.045 * sd, H - 0.22, 0.5], { flat: true }); mo(H - 0.32, 0.46); }
    if (n === 2) { add('box', 'head', fur, [0.5, 0.36, 0.4], [0, H - 0.1, 0.5]); for (let i = 0; i < 4; i++) add('spike', 'head', 0xffa020, [0.14, 0.2, 0.1], [0, H + 0.45 - i * 0.1, -0.1 - i * 0.18], { rx: -0.4 - i * 0.3 }); mo(H - 0.2, 0.71); }
    if (n === 3) { for (let i = 0; i < 4; i++) add('limb', 'head', fur, [0.17 - i * 0.02, 0.2, 0.17 - i * 0.02], [0, H - 0.1 - i * 0.16, 0.5 + i * 0.03]); x.ears('flap', fur2); add('cone', 'head', 0xffffff, [0.06, 0.2, 0.06], [-0.2, H - 0.32, 0.4], { rx: 0.4 }); mo(H - 0.3, 0.42); }
    if (n === 4) { for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; add('spike', 'head', 0xffa020, [0.16, 0.3, 0.08], [cos(a) * 0.62, H + sin(a) * 0.6, -0.05], { rz: a - PI / 2 }); } add('box', 'head', 0xd82020, [0.4, 0.08, 0.04], [0, H - 0.2, 0.47], { flat: true, rz: 0 }); mo(H - 0.22, 0.48); }
    if (n === 5) { add('cone', 'head', 0xffa020, [0.26, 0.3, 0.26], [0, H - 0.05, 0.58], { rx: PI / 2 }); for (let i = 0; i < 3; i++) add('ico1', 'head', RED, [0.16, 0.22, 0.12], [0, H + 0.5, 0.15 - i * 0.14]); add('ico1', 'head', RED, [0.14, 0.2, 0.1], [0, H - 0.3, 0.5]); mo(H - 0.42, 0.4); } },
};
