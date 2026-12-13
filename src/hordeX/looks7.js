/* Horde Havoc! collections, part 7: the ten secret ones, won only by achievements (Golden Ghouls, The Forgotten, The Gluttons,
   Speed Demons, The Architects, The Hive Mind, Rainbow Rot, The Megadead, The Developers, The Original Dead). Grander than the
   shop ones, still one mesh each. v.vari is the variant (data.js); SL1-SL4 the palette (shirt, trousers, skin, hair). */
import { X, sh, mix, SL1, SL2, SL3, SL4, HY, F } from './kitx.js';
const { PI, sin, cos, abs } = Math;
const BLACK = 0x161416, BONE = 0xe8e2cf, GOLD = 0xe8c040, LAVA = 0xff6a1a, STONE = 0x8a8a80, MOSS = 0x4a7a2a;

export const LOOKS7 = {
  /* GOLDEN GHOULS: solid gold zombies: gem eyes, a crown, chains, gold teeth, sparkles */
  gold(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, G = SL3, dia = n === 5, gem = [0x3affff, 0xff3a5a, 0x5aff5a, 0x3a8aff, 0xff5aff, 0xffffff][n];
    x.body({ shirt: SL1, pants: SL2, skin: G, hands: G, shoes: G, boots: G, bootBand: sh(G, 1.2), belt: sh(G, 0.8), buckle: gem });
    x.neck(G); x.head(G); x.brow(sh(G, 0.85)); for (const sd of [-1, 1]) add('ico1', 'head', gem, [0.13, 0.13, 0.08], [0.135 * sd, HY + 0.04, F + 0.02], { glow: 0.8 }); x.mouth('jaw', { tooth: 0xfff0a0 }); x.mouth('grin', { tooth: 0xfff0a0, y: HY - 0.13 });
    x.hat('crown', sh(G, 1.15), gem); for (let i = 0; i < 2; i++) add('rib', 'body', sh(G, 1.2), [0.42 + i * 0.12, 0.3, 0.34 + i * 0.08], [0, 1.66 - i * 0.1, 0.06], { rx: PI / 2 + 0.5, glow: 0.3 });
    if (n === 2 || dia) for (let i = 0; i < 6; i++) add('ico1', 'body', [0x3affff, 0xff3a5a, 0x5aff5a][i % 3], [0.1, 0.1, 0.06], [cos(i * 1.1) * 0.25, 1.25 + (i % 3) * 0.14, 0.22], { glow: 0.7 });
    if (n === 3) x.cracks(0x5a4010, 6); if (n === 1) for (let i = 0; i < 5; i++) add('ico', i % 2 ? 'head' : 'body', 0x5a7a3a, [0.14, 0.06, 0.1], [cos(i * 2) * 0.3, i % 2 ? HY + 0.2 : 1.3 + i * 0.1, 0.22]);
    for (let i = 0; i < (dia ? 10 : 5); i++) add('ico', i % 2 ? 'head' : 'body', 0xffffff, [0.05, 0.05, 0.05], [cos(i * 2.3) * 0.45, i % 2 ? HY + 0.2 + (i % 3) * 0.1 : 1.2 + (i % 4) * 0.2, sin(i * 2.3) * 0.35], { glow: true }); x.cape(sh(G, 0.75), 0x8a1a2a, { collar: true }); },

  /* THE FORGOTTEN: old graveyard statues come to life: mossy stone, broken faces, ivy on the limbs, a worn inscription, pale eyes */
  forgot(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, S = SL3, skel = n === 2;
    x.body({ tidy: true, longSleeve: true, shirt: SL1, pants: SL2, skin: skel ? BONE : S, hands: S, shoes: S, noBelt: true });
    if (n === 1 || n === 3) x.robe(SL1, { top: 1.2, w: 0.74, flare: 1.35 });
    if (skel) x.ribs(BONE, 1.4);
    for (let i = 0; i < 8; i++) add('limb', i % 2 ? (i % 4 === 1 ? 'armL' : 'knR') : 'body', MOSS, [0.04, 0.3, 0.04], [i % 2 ? (i % 4 === 1 ? -0.46 : 0.18) : cos(i) * 0.3, i % 2 ? (i % 4 === 1 ? 1.5 : 0.35) : 1.1 + i * 0.08, 0.2], { rz: i * 0.8 }), add('ico', 'body', 0x5a9a3a, [0.08, 0.04, 0.06], [cos(i) * 0.32, 1.15 + i * 0.08, 0.23]);
    x.neck(S); if (skel) { add('ico1', 'head', BONE, [0.64, 0.66, 0.66], [0, HY, 0]); x.eyes('hollow'); } else { x.head(S); add('box', 'head', 0x3a3a34, [0.3, 0.3, 0.06], [0.14, HY - 0.06, F - 0.01], { flat: true, rz: 0.4 }); x.eyes('dots', x.eye, { gap: 0.13 }); }
    for (const sd of [-1, 1]) add('ico', 'head', x.eye, [0.05, 0.05, 0.03], [0.13 * sd, HY + 0.04, F + 0.02], { glow: true });
    x.cracks(0x3a3a34, 5); for (let i = 0; i < 5; i++) add('ico', 'head', MOSS, [0.2, 0.07, 0.16], [cos(i * 1.4) * 0.26, HY + 0.3, sin(i * 1.4) * 0.22]);
    if (n === 1) for (let i = 0; i < 2; i++) add('limb', 'head', 0x3a4a5a, [0.03, 0.2, 0.03], [0.13 * (i ? 1 : -1), HY - 0.1, F + 0.01], { glow: 0.3 });
    if (n === 3) x.wings('feather', STONE, sh(STONE, 0.8), { s: 1.1 });
    if (n === 4) { x.hat('helmet', STONE, 0x3a3a34); x.inHand(1, (b, hx) => add('box', b, STONE, [0.06, 1.0, 0.03], [hx, 1.0, 0.4], { rx: PI / 2 })); }
    if (n === 5) { x.cape(0x3a3a34, MOSS, { collar: true }); x.inHand(-1, (b, hx) => { add('limb', b, 0x5a4a3a, [0.04, 0.5, 0.04], [hx, 0.95, 0.15]); add('box', b, 0x3a3a3a, [0.18, 0.2, 0.18], [hx, 0.68, 0.15]); add('ico', b, 0xfff0a0, [0.1, 0.12, 0.1], [hx, 0.68, 0.15], { glow: true }); }); }
    add('box', 'body', sh(S, 0.8), [0.4, 0.14, 0.02], [0, 1.38, 0.212], { flat: true }); for (let i = 0; i < 4; i++) add('box', 'body', 0x3a3a34, [0.05, 0.06, 0.02], [-0.12 + i * 0.08, 1.38, 0.222], { flat: true }); },

  /* THE GLUTTONS: round greedy zombies that are mostly mouth: a huge stretching jaw, giant teeth, tiny eyes, crumbs */
  glut(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, big = n === 5 ? 1.25 : n === 4 ? 1.15 : 1;
    x.stubLegs(SL2, 0x2a2420); x.stubArms(SL3, SL3);
    add('ico1', 'body', SL1, [1.3 * big, 1.1 * big, 1.15 * big], [0, 1.25, 0]); add('ico1', 'body', mix(SL1, 0xffffff, 0.2), [0.8 * big, 0.7, 0.4], [0, 1.15, 0.38 * big]);
    const H = 1.95; add('ico1', 'head', SL3, [1.1 * big, 0.62, 0.95 * big], [0, H + 0.2, 0]); add('ico1', 'jaw', SL3, [1.05 * big, 0.36, 0.92 * big], [0, H - 0.18, 0.02]);
    add('box', 'head', 0x5a0a14, [0.86 * big, 0.08, 0.6], [0, H + 0.0, 0.12]); add('ico1', 'jaw', 0xd83a5a, [0.5, 0.12, 0.4], [0, H - 0.12, 0.15]);
    for (let i = 0; i < 7; i++) { add('box', 'head', 0xfff8e8, [0.1, 0.16, 0.06], [(i - 3) * 0.13 * big, H - 0.04, 0.42 * big - abs(i - 3) * 0.04], { taper: [0.6, 1] }); add('box', 'jaw', 0xfff8e8, [0.1, 0.14, 0.06], [(i - 3) * 0.13 * big, H - 0.04, 0.42 * big - abs(i - 3) * 0.04], { taper: [1, 0.6] }); }
    for (const sd of [-1, 1]) add('ico', 'head', x.eye, [0.07, 0.07, 0.04], [0.14 * sd, H + 0.42, 0.34], { glow: true });
    for (let i = 0; i < 6; i++) add('ico', 'body', [0xc88a3a, 0xd83a3a, 0x5ac83a][i % 3], [0.07, 0.05, 0.05], [cos(i * 2.2) * 0.4, 1.4 + (i % 3) * 0.12, 0.5], { glow: 0.2 });
    if (n === 1) add('ico1', 'jaw', SL3, [0.8, 0.3, 0.7], [0, H - 0.36, 0.05]);
    if (n === 2) x.inHand(1, (b, hx) => { add('limb', b, 0xd8a050, [0.12, 0.3, 0.12], [hx, 1.0, 0.18], { rx: 1.2 }); add('ico1', b, 0xd83a3a, [0.18, 0.14, 0.18], [hx, 1.0, 0.36]); });
    if (n === 5) x.hat('crown', GOLD, 0xff3a5a); },

  /* SPEED DEMONS: flaming skeleton racers: racing stripes, wheels for shoulder pads, fire for hair, a racing helmet, a flame trail */
  speed(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, FL = n === 3 ? 0x3ac8ff : LAVA, FL2 = n === 3 ? 0xc8f0ff : 0xffe040;
    x.body({ tidy: true, longSleeve: true, shirt: SL1, pants: SL2, skin: BONE, hands: 0x1a1a1a, boots: 0x1a1a1a, bootBand: FL, noBelt: true });
    for (const sd of [-1, 0, 1]) add('box', 'body', 0xf4f4f0, [0.05, 0.62, 0.02], [sd * 0.1, 1.41, 0.212], { flat: true }); add('box', 'body', FL, [0.05, 0.62, 0.02], [0, 1.41, 0.214], { glow: 0.6, flat: true });
    for (const sd of [-1, 1]) { add('wheel', sd < 0 ? 'armL' : 'armR', 0x1a1a1a, [0.14, 0.34, 0.34], [0.5 * sd, 1.66, 0], { rz: PI / 2 * 0 }); add('wheel', sd < 0 ? 'armL' : 'armR', 0xc8ccd4, [0.15, 0.16, 0.16], [0.5 * sd, 1.66, 0]); for (let i = 0; i < 3; i++) add('spike', sd < 0 ? 'elL' : 'elR', FL, [0.1, 0.3, 0.1], [0.43 * sd, 1.1 + i * 0.1, -0.15 - i * 0.08], { rx: -1.3, glow: true }); }
    x.neck(BONE); add('ico1', 'head', BONE, [0.64, 0.68, 0.64], [0, HY, 0]); x.eyes('hollow'); for (const sd of [-1, 1]) add('ico', 'head', FL2, [0.06, 0.06, 0.03], [0.135 * sd, HY + 0.04, F + 0.01], { glow: true }); x.mouth('teeth', { tooth: BONE });
    if (n === 2 || n === 5) { add('ico1', 'head', SL1, [0.86, 0.8, 0.86], [0, HY + 0.08, -0.02], { sculpt: (p) => { if (p.z > 0.2 && p.y < 0.2) p.z = 0.2; } }); add('box', 'head', 0x1a1a2a, [0.56, 0.16, 0.04], [0, HY + 0.06, F + 0.02], { glow: 0.2 }); add('box', 'head', 0xf4f4f0, [0.08, 0.06, 0.8], [0, HY + 0.46, -0.02]); }
    else for (let i = 0; i < 7; i++) { add('cone', 'head', FL, [0.18, 0.5 - abs(i - 3) * 0.06, 0.18], [(i - 3) * 0.09, HY + 0.46, -0.1 - abs(i - 3) * 0.03], { rx: -0.7, glow: true }); add('cone', 'head', FL2, [0.09, 0.3 - abs(i - 3) * 0.04, 0.09], [(i - 3) * 0.09, HY + 0.4, -0.06], { rx: -0.7, glow: true }); }
    for (let i = 0; i < 4; i++) add('cone', 'body', i % 2 ? FL2 : FL, [0.3 - i * 0.05, 0.5, 0.3 - i * 0.05], [0, 0.9 + i * 0.1, -0.5 - i * 0.18], { rx: -1.4, glow: true });
    if (n === 5) { x.cape(0x1a1a1a, FL, { collar: true }); x.hat('crown', GOLD, FL); } if (n === 4) x.glowBits(0x3a3a3a, 6, { y: 1.0, r: 0.5, s: 0.16 }); },

  /* THE ARCHITECTS: undead builders: a hard hat, concrete for a torso, brick shoulders, a traffic cone, scaffolding, a little ruin */
  arch(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, BR = 0xb84a2a, CON = 0xa8a49a;
    x.body({ build: 1.1, shirt: SL1, pants: SL2, skin: SL3, hands: 0x8a6a3a, boots: 0x5a3a1a, bootBand: 0x3a2a1a, belt: 0x3a2a1a, buckle: 0x9a9aa0 });
    for (let i = 0; i < 3; i++) add('box', 'body', 0xe8e840, [0.76, 0.05, 0.43], [0, 1.2 + i * 0.18, 0], { flat: true, taper: [0.9, 1] });
    if (n === 2 || n === 5) { add('box', 'body', CON, [0.78, 0.66, 0.46], [0, 1.41, 0], { taper: [0.86, 1] }); x.cracks(0x5a5a54, 3); for (let i = 0; i < 3; i++) add('limb', 'body', 0x6a4a3a, [0.02, 0.3, 0.02], [-0.2 + i * 0.2, 1.8, 0.1], { rz: (i - 1) * 0.4 }); }
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) add('box', sd < 0 ? 'armL' : 'armR', i % 2 ? BR : sh(BR, 0.85), [0.16, 0.1, 0.18], [0.46 * sd + (i % 2 ? 0.05 : -0.05) * sd, 1.66 + (i >> 1) * 0.1, (i % 2) * 0.08 - 0.04]);
    x.neck(); x.head(SL3); x.eyes('uneven'); x.mouth('jaw');
    if (n === 3) { add('cone', 'head', 0xff6a1a, [0.6, 0.8, 0.6], [0, HY + 0.5, -0.02]); for (let i = 0; i < 2; i++) add('limb8', 'head', 0xf4f4f0, [0.44 - i * 0.12, 0.08, 0.44 - i * 0.12], [0, HY + 0.4 + i * 0.2, -0.02]); }
    else x.hat('hard', n === 5 ? 0xf4f4f0 : 0xffd020, BLACK);
    if (n === 1) x.inHand(1, (b, hx) => { for (let i = 0; i < 3; i++) add('box', b, BR, [0.26, 0.1, 0.14], [hx, 0.92 + i * 0.11, 0.18]); });
    if (n === 4) { for (const sd of [-1, 1]) add('limb', 'body', 0x9aa0a8, [0.05, 1.6, 0.05], [0.36 * sd, 1.6, -0.4]); for (let i = 0; i < 3; i++) add('limb', 'body', 0x9aa0a8, [0.04, 0.8, 0.04], [0, 1.0 + i * 0.5, -0.4], { rz: PI / 2 }); add('box', 'body', 0x8a6a3a, [0.8, 0.05, 0.3], [0, 2.3, -0.4]); }
    if (n === 5) { x.inHand(1, (b, hx) => { add('limb', b, 0x3a3a3a, [0.04, 0.8, 0.04], [hx, 1.2, 0.3], { rx: 0.5 }); add('ico1', b, 0x3a3a3a, [0.36, 0.36, 0.36], [hx, 1.5, 0.6]); }); x.cape(0xff8a1a, 0xe8e840, { collar: false }); }
    if (n === 0 || n === 5) { add('box', 'body', 0x8a8a8a, [0.3, 0.42, 0.3], [-0.55, 2.4, -0.1]); for (let i = 0; i < 4; i++) add('box', 'body', 0x2a3a5a, [0.06, 0.08, 0.02], [-0.6 + (i % 2) * 0.1, 2.3 + (i >> 1) * 0.14, 0.06], { flat: true, glow: 0.4 }); add('spike', 'body', 0x8a8a8a, [0.3, 0.14, 0.3], [-0.55, 2.66, -0.1]); } },

  /* THE HIVE MIND: black-purple alien bodies with glowing nerve lines, crystal growths, one shared eye colour, an energy node
     floating over the head */
  hive(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, E = SL4;
    x.body({ build: n === 3 ? 1.12 : 0.95, tidy: true, longSleeve: true, shirt: SL1, pants: SL2, skin: SL3, hands: SL3, shoes: SL3, noBelt: true });
    for (let i = 0; i < 8; i++) add('box', i % 2 ? 'body' : (i % 4 ? 'armL' : 'knR'), E, [0.02, 0.3, 0.02], [i % 2 ? -0.2 + i * 0.05 : (i % 4 ? -0.43 : 0.16), i % 2 ? 1.2 + (i % 3) * 0.12 : (i % 4 ? 1.5 : 0.3), 0.22], { glow: true, rz: sin(i * 1.7) * 0.8 });
    x.neck(SL3); add('head', 'head', SL3, [0.7, 0.92, 0.74], [0, HY + 0.12, -0.04], { sculpt: (p) => { if (p.y > 0.1) p.z -= (p.y - 0.1) * 0.5; } });
    for (let i = 0; i < 4; i++) add('box', 'head', E, [0.02, 0.36, 0.02], [-0.18 + i * 0.12, HY + 0.32, 0.22 - i * 0.02], { glow: true, rx: -0.6 });
    x.eyes(n === 4 ? 'three' : 'pair', E, { y: HY + 0.02 }); x.mouth('flat', { w: 0.16 });
    const cry = n === 2 ? 7 : 3; for (let i = 0; i < cry; i++) add('spike', i % 2 ? 'head' : 'body', mix(E, 0xffffff, 0.3), [0.1, 0.3, 0.1], [cos(i * 1.9) * 0.3, i % 2 ? HY + 0.45 : 1.75, sin(i * 1.9) * 0.2 - 0.15], { rz: cos(i * 1.9) * 0.7, glow: 0.5 });
    add('ico1', 'head', E, [n === 5 ? 0.36 : 0.22, n === 5 ? 0.36 : 0.22, n === 5 ? 0.36 : 0.22], [0, HY + 0.95, 0], { glow: true }); if (n === 5) for (let i = 0; i < 3; i++) add('rib', 'head', E, [0.6, 0.3, 0.6], [0, HY + 0.95, 0], { ry: i * 2.1, rz: 0.5, glow: true });
    if (n === 3) x.cape(SL1, E, { collar: true }); },

  /* RAINBOW ROT: psychedelic zombies in clashing neon colours, bright bones, neon eye rings, kaleidoscope patterns. The colours
     shift in waves across the whole horde (fx.js shares one colour animation over them all) */
  rainbow(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, NE = [0xff3a5a, 0xffe03a, 0x3ad8ff, 0x9a5aff, 0x5aff5a, 0xff8a2a];
    x.body({ shirt: SL1, pants: SL2, skin: SL3, hands: SL3 });
    for (let i = 0; i < 6; i++) add(n % 2 ? 'ico' : 'tri', 'body', NE[(i + n) % 6], [0.16, 0.16, 0.02], [cos(i * 1.05) * 0.2, 1.41 + sin(i * 1.05) * 0.18, 0.214], { glow: 0.8, rz: i * 1.05 });
    x.ribs(0xffffff, 1.38); x.neck(); x.head(SL3); x.hair(['spiky', 'afro', 'mohawk', 'curls', 'pigtails', 'mane'][n], SL4);
    for (const sd of [-1, 1]) { add('rib', 'head', NE[(n + (sd > 0 ? 2 : 0)) % 6], [0.22, 0.3, 0.22], [0.135 * sd, HY + 0.04, F + 0.02], { rx: PI / 2, glow: true }); add('rib', 'head', NE[(n + (sd > 0 ? 2 : 0)) % 6], [0.22, 0.3, 0.22], [0.135 * sd, HY + 0.04, F + 0.02], { rx: -PI / 2, glow: true }); add('ico', 'head', 0xffffff, [0.07, 0.07, 0.03], [0.135 * sd, HY + 0.04, F + 0.02], { glow: true }); }
    x.mouth('grin', { tooth: 0xffffff });
    if (n === 3) for (let i = 0; i < 4; i++) add('limb', i % 2 ? 'elL' : 'elR', NE[i], [0.04, 0.4, 0.04], [i % 2 ? -0.46 : 0.46, 0.9, 0.1], { glow: true, rx: 0.5 });
    if (n === 5) { x.glowBits(0xffffff, 8, { y: 1.6, r: 0.6, s: 0.06 }); x.cape(0x9a5aff, 0x3ad8ff, { collar: true }); } },

  /* THE MEGADEAD: crowned demon royalty: huge horns, broken armour floating round it, molten cracks, skeletal wings, a royal cape */
  mega(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, M = SL3, AR = 0x3a3a44;
    x.body({ build: 1.15, tidy: true, longSleeve: true, shirt: SL1, pants: SL2, skin: M, hands: AR, boots: AR, bootBand: LAVA, noBelt: true });
    for (let i = 0; i < 8; i++) add('box', i % 2 ? 'body' : (i % 4 ? 'armL' : 'knL'), LAVA, [0.03, 0.22, 0.02], [i % 2 ? -0.24 + i * 0.06 : (i % 4 ? -0.43 : -0.16), i % 2 ? 1.25 + (i % 3) * 0.12 : (i % 4 ? 1.5 : 0.4), 0.22], { glow: true, rz: sin(i * 2.3) });
    x.pads(AR, 'spike'); add('box', 'body', AR, [0.5, 0.3, 0.05], [0, 1.52, 0.23], { taper: [0.7, 1] });
    for (let i = 0; i < 4; i++) add('box', 'body', AR, [0.22, 0.16, 0.05], [cos(i * 1.57 + 0.6) * 0.72, 1.4 + (i % 2) * 0.4, sin(i * 1.57 + 0.6) * 0.5], { rz: i, rx: i * 0.7 });
    x.neck(M); x.head(M, [0.74, 0.78, 0.7]); x.eyes('slits', 0xff3a1a); x.brow(0x1a1010, { rz: 0 }); x.mouth('fangs'); x.cracks(LAVA, 3, F + 0.015);
    if (n === 1) { add('ico1', 'head', BONE, [0.76, 0.8, 0.72], [0, HY, 0]); x.eyes('hollow'); for (const sd of [-1, 1]) add('ico', 'head', 0xff3a1a, [0.06, 0.06, 0.03], [0.135 * sd, HY + 0.04, F + 0.01], { glow: true }); }
    x.horns('big', 0x2a2020); if (n === 5) x.horns('curl', 0x3a2a2a);
    x.hat('crown', n === 4 ? 0xc8c8d8 : GOLD, LAVA); x.cape(0x3a0a14, 0x8a1a2a, { collar: true, len: 1.4 });
    x.wings('bone', BONE, null, { s: n === 3 || n === 5 ? 1.4 : 1.1 });
    if (n === 2) x.glowBits(LAVA, 6, { y: 1.4, r: 0.5, s: 0.07 }); if (n === 4) x.hair('long', 0xc8c8d8);
    x.inHand(1, (b, hx) => { add('limb', b, AR, [0.05, 1.3, 0.05], [hx, 1.1, 0.15]); add('ico1', b, LAVA, [0.16, 0.16, 0.16], [hx, 1.8, 0.15], { glow: true }); add('spike', b, GOLD, [0.08, 0.2, 0.08], [hx, 1.95, 0.15]); }); },

  /* THE DEVELOPERS: zombies that were never finished: wireframe outlines, an outline box round them, checker test patterns,
     missing-texture purple, coordinate axes, a floating label. The rare one is a walking cube with a face and an error sign */
  dev(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, MAG = 0xff00ff;
    const frame = (b, cx, cy, cz, w, h, d, c) => { for (const [ox, oy, oz, sx, sy, sz] of [[0, h / 2, d / 2, w, 0.02, 0.02], [0, -h / 2, d / 2, w, 0.02, 0.02], [0, h / 2, -d / 2, w, 0.02, 0.02], [0, -h / 2, -d / 2, w, 0.02, 0.02], [w / 2, 0, d / 2, 0.02, h, 0.02], [-w / 2, 0, d / 2, 0.02, h, 0.02], [w / 2, 0, -d / 2, 0.02, h, 0.02], [-w / 2, 0, -d / 2, 0.02, h, 0.02], [w / 2, h / 2, 0, 0.02, 0.02, d], [-w / 2, h / 2, 0, 0.02, 0.02, d], [w / 2, -h / 2, 0, 0.02, 0.02, d], [-w / 2, -h / 2, 0, 0.02, 0.02, d]]) add('box', b, c, [sx, sy, sz], [cx + ox, cy + oy, cz + oz], { glow: true }); };
    if (n === 5) { x.stubLegs(0xc8c8c8, 0x5a5a5a); x.stubArms(0xc8c8c8); add('cube', 'body', 0xc8c8c8, [1.1, 1.1, 1.1], [0, 1.5, 0]); for (const sd of [-1, 1]) add('box', 'body', BLACK, [0.14, 0.2, 0.03], [0.22 * sd, 1.65, 0.56], { flat: true }); add('box', 'body', BLACK, [0.4, 0.05, 0.03], [0, 1.3, 0.56], { flat: true });
      add('box', 'body', 0xd82020, [1.0, 0.26, 0.04], [0, 2.4, 0], { glow: true }); add('box', 'body', 0xffffff, [0.7, 0.05, 0.05], [0.1, 2.4, 0.02], { glow: true }); add('ico1', 'body', 0xffd020, [0.18, 0.18, 0.05], [-0.38, 2.4, 0.03], { glow: true }); frame('body', 0, 1.5, 0, 1.2, 1.2, 1.2, 0x3aff3a); return; }
    const look = n === 1 ? MAG : SL3, shirt = n === 1 ? MAG : SL1;
    x.body({ tidy: true, shirt, pants: n === 1 ? BLACK : SL2, skin: look, hands: look, shoes: 0x5a5a5a, noBelt: true });
    x.neck(look); x.boxHead(look, [0.66, 0.7, 0.62]); x.eyes('dots', 0x3aff3a); x.mouth('flat');
    if (n === 2 || n === 1) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) add('box', 'body', n === 1 ? BLACK : 0x5a5a5a, [0.16, 0.14, 0.02], [-0.25 + i * 0.16, 1.2 + j * 0.14, 0.212], { flat: true });
    if (n === 2) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) add('box', 'head', 0x5a5a5a, [0.2, 0.2, 0.02], [-0.21 + i * 0.21, HY - 0.2 + j * 0.21, 0.32], { flat: true });
    if (n === 3) { frame('body', 0, 1.41, 0, 0.74, 0.62, 0.43, 0x3aff3a); frame('head', 0, HY, 0, 0.68, 0.72, 0.64, 0x3aff3a); }
    frame('body', 0, 1.25, 0, 1.1, 2.6, 0.8, n === 3 ? 0x3affff : 0xffe03a);
    if (n === 4 || n === 0) { add('limb', 'body', 0xff3a3a, [0.03, 0.6, 0.03], [0.3, 2.9, 0], { rz: PI / 2 }); add('cone', 'body', 0xff3a3a, [0.08, 0.14, 0.08], [0.62, 2.9, 0], { rz: -PI / 2, glow: true }); add('limb', 'body', 0x3aff3a, [0.03, 0.6, 0.03], [0, 3.2, 0], { glow: true }); add('cone', 'body', 0x3aff3a, [0.08, 0.14, 0.08], [0, 3.52, 0], { glow: true }); add('limb', 'body', 0x3a5aff, [0.03, 0.6, 0.03], [0, 2.9, 0.3], { rx: PI / 2, glow: true }); add('cone', 'body', 0x3a5aff, [0.08, 0.14, 0.08], [0, 2.9, 0.62], { rx: PI / 2, glow: true }); }
    if (n === 4) for (let i = 0; i < 3; i++) add('cone', 'body', 0xffe03a, [0.1, 0.4, 0.1], [cos(i * 2) * 0.7, 1.2 + i * 0.3, sin(i * 2) * 0.5], { rz: i * 2, glow: true });
    add('box', 'head', 0x1a1a1a, [0.7, 0.14, 0.02], [0, HY + 0.62, 0], { glow: 0.1 }); for (let i = 0; i < 6; i++) add('box', 'head', 0x3aff3a, [0.06, 0.06, 0.02], [-0.26 + i * 0.1, HY + 0.62, 0.015], { glow: true }); },

  /* THE ORIGINAL DEAD: black-and-white old-time cartoon zombies: pie-cut eyes, a big grin, white gloves, big round shoes,
     rubber-hose arms and legs */
  orig(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, INK = 0x1a1a1a, PAPER = 0xf4f0e4;
    for (const sd of [-1, 1]) { add('limb', sd < 0 ? 'legL' : 'legR', INK, [0.1, 0.55, 0.1], [0.14 * sd, 0.72, 0]); add('limb', sd < 0 ? 'knL' : 'knR', INK, [0.1, 0.42, 0.1], [0.14 * sd, 0.3, 0]); add('ico1', sd < 0 ? 'knL' : 'knR', INK, [0.34, 0.2, 0.46], [0.14 * sd, 0.08, 0.1]);
      add('limb', sd < 0 ? 'armL' : 'armR', INK, [0.08, 0.36, 0.08], [0.4 * sd, 1.46, 0]); add('limb', sd < 0 ? 'elL' : 'elR', INK, [0.08, 0.3, 0.08], [0.4 * sd, 1.16, 0]); add('ico1', sd < 0 ? 'elL' : 'elR', 0xffffff, [0.28, 0.26, 0.22], [0.4 * sd, 0.96, 0.02]); add('limb', sd < 0 ? 'elL' : 'elR', 0xffffff, [0.18, 0.08, 0.18], [0.4 * sd, 1.1, 0]); }
    add('ico1', 'body', INK, [0.7, 0.86, 0.58], [0, 1.32, 0]); add('limb8', 'body', 0x8a8a8a, [0.62, 0.34, 0.54], [0, 0.98, 0], { taper: [1.15, 1] }); for (let i = 0; i < 4; i++) add('box', 'body', INK, [0.03, 0.32, 0.02], [-0.22 + i * 0.15, 0.98, 0.285], { flat: true }); for (const sd of [-1, 1]) add('box', 'body', PAPER, [0.06, 0.62, 0.02], [0.15 * sd, 1.42, 0.29], { flat: true }); add('box', 'body', PAPER, [0.16, 0.14, 0.02], [-0.12, 1.25, 0.29], { flat: true, rz: 0.3 }); add('box', 'body', INK, [0.1, 0.02, 0.02], [-0.12, 1.25, 0.3], { flat: true, rz: 0.3 });
    x.neck(INK, 0.16); add('ico1', 'head', INK, [0.78, 0.74, 0.72], [0, HY + 0.02, 0]); add('ico1', 'head', PAPER, [0.6, 0.5, 0.3], [0, HY - 0.06, 0.24]);
    for (const sd of [-1, 1]) { add('ico1', 'head', 0xffffff, [0.18, 0.28, 0.08], [0.12 * sd, HY + 0.14, 0.34]); add('ico1', 'head', INK, [0.1, 0.18, 0.06], [0.12 * sd, HY + 0.12, 0.38]); add('tri', 'head', 0xffffff, [0.06, 0.06, 0.02], [0.12 * sd + 0.02, HY + 0.18, 0.41], { rz: 0.5 }); }
    add('box', 'head', INK, [0.4, 0.08, 0.04], [0, HY - 0.16, 0.37], { flat: true, sculpt: (p) => { p.y += p.x * p.x * 2.4; } }); for (let i = 0; i < 4; i++) add('box', 'head', 0xffffff, [0.06, 0.05, 0.03], [-0.09 + i * 0.06, HY - 0.14, 0.39], { flat: true });
    add('ico', 'head', 0x8a8a8a, [0.1, 0.08, 0.08], [0, HY - 0.02, 0.4]); add('box', 'jaw', PAPER, [0.32, 0.1, 0.2], [0, HY - 0.3, 0.26]); add('spike', 'jaw', 0xffffff, [0.05, 0.08, 0.04], [0.06, HY - 0.22, 0.36]); x.stitches(HY - 0.02, 0.16, 0.3, 0.33, INK, -0.3); for (const sd of [-1, 1]) add('box', 'head', PAPER, [0.12, 0.16, 0.06], [0.38 * sd, HY + 0.02, 0], { rz: 0.3 * sd }); /* (no round ears, no buttoned shorts: these must not look like any famous cartoon) */
    if (n === 0 || n === 4) { add('spike', 'head', INK, [0.1, 0.3, 0.1], [0.04, HY + 0.48, 0.02], { rz: -0.4 }); add('ico', 'head', INK, [0.12, 0.12, 0.12], [0.14, HY + 0.6, 0.02]); } if (n === 1) for (let i = 0; i < 3; i++) add('spike', 'head', INK, [0.06, 0.2, 0.06], [-0.1 + i * 0.1, HY + 0.42, 0], { rz: (i - 1) * 0.4 });
    if (n === 2) { x.hat('cap', 0x8a8a8a, INK); x.collar(PAPER, 1.3); x.inHand(1, (b, hx) => add('limb', b, 0xffffff, [0.03, 0.6, 0.03], [hx, 1.2, 0.2], { rx: 0.6 })); }
    if (n === 3) x.hat('bowler', INK, INK); if (n === 5) { x.bowtie(0xffffff, 1.68); x.hat('top', INK, 0xffffff); for (let i = 0; i < 6; i++) add('ico', 'body', 0xffffff, [0.04, 0.04, 0.03], [cos(i) * 0.6, 1.6 + sin(i * 2) * 0.5, sin(i) * 0.4], { glow: true }); }
    if (n === 4) { add('limb', 'elL', INK, [0.08, 0.5, 0.08], [-0.4, 0.7, 0]); add('ico1', 'elL', 0xffffff, [0.28, 0.26, 0.22], [-0.4, 0.46, 0.02]); } },
};
