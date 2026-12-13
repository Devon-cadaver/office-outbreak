/* Horde Havoc! collections, part 3: mutants (Meltdowns, The Swarm, Brainiacs, Fly Guys, Slimeballs, Bloomers, Eyefulls).
   v.vari is the variant (data.js names them); SL1-SL4 are the zombie's palette colours (shirt, trousers, skin, hair). */
import { X, sh, mix, SL1, SL2, SL3, SL4, HY, F } from './kitx.js';
const { PI, sin, cos, abs } = Math;
const BLACK = 0x161416, TOXIC = 0x7aff3a, HAZ = 0xffd020, HONEY = 0xf0a020, PINK = 0xff9ab8, BONE = 0xe8e2cf;

export const LOOKS3 = {
  /* MELTDOWNS: glowing radioactive mutants: faces sliding off, bones showing, hazard stripes, glowing drips */
  melt(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, giant = n === 5, skel = n === 2, suit = n === 3;
    x.body({ build: giant ? 1.2 : 1, shirt: suit ? 0xffd020 : SL1, pants: suit ? 0xffd020 : SL2, skin: skel ? BONE : SL3, boots: suit ? 0x2a2a2a : 0x3a3a2a, bootBand: HAZ, longSleeve: suit });
    for (let i = 0; i < 4; i++) add('box', 'body', i % 2 ? BLACK : HAZ, [0.12, 0.08, 0.02], [-0.18 + i * 0.12, 1.15, 0.212], { flat: true, rz: 0.6 });
    if (skel) { x.ribs(BONE, 1.45); for (const sd of [-1, 1]) add('limb', sd < 0 ? 'knL' : 'knR', TOXIC, [0.06, 0.34, 0.06], [0.16 * sd, 0.3, 0.1], { glow: true }); }
    x.neck(skel ? BONE : SL3); x.head(skel ? BONE : SL3, [0.72, 0.8, 0.68], HY);
    if (!skel) { add('box', 'head', sh(SL3, 0.75), [0.5, 0.36, 0.1], [0.02, HY - 0.2, F - 0.02], { sculpt: (p) => { p.y -= abs(sin(p.x * 9)) * 0.3; } }); for (let i = 0; i < 4; i++) add('limb', 'head', SL3, [0.06, 0.16 + (i % 2) * 0.12, 0.06], [-0.18 + i * 0.12, HY - 0.36 - (i % 2) * 0.06, F - 0.05], { taper: [0.4, 1] }); }
    x.eyes(skel ? 'hollow' : 'uneven', TOXIC); if (skel) for (const sd of [-1, 1]) add('ico', 'head', TOXIC, [0.06, 0.06, 0.03], [0.135 * sd, HY + 0.04, F + 0.01], { glow: true }); x.mouth(skel ? 'teeth' : 'jaw');
    if (n === 1 || n === 4) x.patch(BONE, -0.12, HY + 0.24, 0.2, 0.16, 'head', 0.3);
    if (suit) { add('ico1', 'head', 0xffd020, [0.92, 0.92, 0.9], [0, HY + 0.04, -0.02]); add('box', 'head', 0x3a5a5a, [0.56, 0.34, 0.06], [0, HY + 0.04, F + 0.1], { glow: 0.2 }); add('box', 'head', BLACK, [0.04, 0.2, 0.04], [0.14, HY + 0.08, F + 0.14], { flat: true, rz: 0.6 }); add('disc', 'head', 0x2a2a2a, [0.22, 0.12, 0.22], [0, HY - 0.28, F + 0.08], { rx: PI / 2 }); }
    else if (n === 0) x.hat('hard', HAZ, BLACK);
    const bub = n === 4 ? 9 : giant ? 7 : 3; for (let i = 0; i < bub; i++) add('ico1', i % 2 ? 'body' : 'head', TOXIC, [0.1 + (i % 3) * 0.04, 0.1 + (i % 3) * 0.04, 0.1], [cos(i * 2.1) * 0.3, (i % 2 ? 1.3 + (i % 3) * 0.15 : HY + 0.1 + (i % 3) * 0.1), sin(i * 2.1) * 0.25 + 0.12], { glow: true });
    for (let i = 0; i < 3; i++) add('limb', 'body', TOXIC, [0.04, 0.12 + i * 0.05, 0.04], [-0.15 + i * 0.15, 1.08 - i * 0.03, 0.22], { glow: true, taper: [0.3, 1] });
    if (giant) { add('ico1', 'body', TOXIC, [0.3, 0.3, 0.3], [0, 1.45, 0.2], { glow: true }); for (const sd of [-1, 1]) add('ico1', sd < 0 ? 'armL' : 'armR', TOXIC, [0.26, 0.2, 0.26], [0.46 * sd, 1.66, 0], { glow: 0.6 }); } },

  /* THE SWARM: living beehives. Honeycomb heads dripping honey, bee stripes, small wings, big insect eyes, a few bees about */
  swarm(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, queen = n === 5, keeper = n === 2;
    x.body({ shirt: keeper ? 0xf4f0e0 : SL1, pants: keeper ? 0xf4f0e0 : SL2, skin: SL3, longSleeve: keeper, boots: keeper ? 0xf4f0e0 : undefined, bootBand: 0xd8d0c0, hands: keeper ? 0xf4f0e0 : SL3 });
    if (!keeper) for (let i = 0; i < 3; i++) add('box', 'body', BLACK, [0.74, 0.08, 0.43], [0, 1.22 + i * 0.16, 0], { taper: [0.9, 1] });
    x.neck(SL3);
    const hive = () => { for (let i = 0; i < 5; i++) add('limb', 'head', i % 2 ? HONEY : sh(HONEY, 0.85), [0.72 - abs(i - 2) * 0.1, 0.16, 0.66 - abs(i - 2) * 0.1], [0, HY - 0.26 + i * 0.15, 0], { taper: [0.92, 1.02] }); add('ico', 'head', 0x2a1a10, [0.16, 0.16, 0.06], [0, HY - 0.06, F + 0.03]); };
    if (n === 0 || n === 3 || n === 4 || queen) { hive(); for (let i = 0; i < 4; i++) add('limb', 'head', HONEY, [0.07, 0.16 + (i % 2) * 0.14, 0.07], [-0.22 + i * 0.15, HY - 0.4 - (i % 2) * 0.06, 0.2], { glow: 0.3, taper: [0.3, 1] }); x.eyes('pair', 0xffe040, { y: HY + 0.12, z: F + 0.02 }); }
    else { x.head(SL3); for (const sd of [-1, 1]) add('ico1', 'head', 0x2a1a10, [0.26, 0.32, 0.12], [0.15 * sd, HY + 0.06, F]); add('ico', 'head', 0xffffff, [0.06, 0.06, 0.03], [0.12, HY + 0.14, F + 0.06], { glow: true }); x.antennae(BLACK, BLACK, { y: HY + 0.3 }); x.mouth('fangs'); }
    if (keeper) { add('disc', 'head', 0xf4f0e0, [1.15, 0.04, 1.15], [0, HY + 0.3, -0.02]); add('dome', 'head', 0xf4f0e0, [0.7, 0.5, 0.68], [0, HY + 0.28, -0.02]); add('limb8', 'head', 0x3a3a3a, [0.86, 0.5, 0.82], [0, HY + 0.05, -0.02], { taper: [1.1, 1] }); add('box', 'head', 0x2a2a2a, [0.3, 0.2, 0.02], [0.18, HY + 0.12, F + 0.12], { flat: true, rz: 0.4 }); }
    if (n === 3) { x.ball(HONEY, { r: 0.5, y: 1.3 }); for (let i = 0; i < 5; i++) add('limb', 'body', HONEY, [0.08, 0.3, 0.08], [-0.3 + i * 0.15, 0.85, 0.2], { glow: 0.3, taper: [0.3, 1] }); }
    x.wings('bug', 0xd8f0ff, null, { y: 1.55, s: n === 4 || queen ? 1.4 : 0.9 }); if (queen) { x.hat('crown', 0xe8c040, 0xff3a8a); x.cape(0x5a1a6a, HONEY, { collar: true }); }
    const bee = (b, px, py, pz) => { add('ico1', b, HAZ, [0.1, 0.08, 0.13], [px, py, pz], { glow: 0.2 }); add('box', b, BLACK, [0.105, 0.03, 0.04], [px, py, pz], { flat: true }); add('box', b, 0xffffff, [0.08, 0.02, 0.05], [px, py + 0.06, pz], { glow: 0.4 }); };
    for (let i = 0; i < (n === 1 ? 2 : 4); i++) bee(i % 2 ? 'head' : 'body', cos(i * 1.7) * 0.55, i % 2 ? HY + 0.4 + i * 0.05 : 1.5 + i * 0.1, sin(i * 1.7) * 0.4); },

  /* BRAINIACS: a huge pink brain steering a tiny body, some in glass domes, some on clanking supports */
  brain(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, B = SL4, gold = n === 5, br = 1.5;
    x.body({ build: 0.82, shirt: SL1, pants: SL2, skin: SL3, tidy: true });
    x.neck(SL3, 0.12); add('head', 'head', SL3, [0.5, 0.36, 0.46], [0, HY - 0.18, 0.02]); x.eyes('big', x.eye, { y: HY - 0.16, z: F - 0.08, size: 0.8 }); x.mouth('o', { y: HY - 0.3, z: F - 0.1 });
    const lobe = (cx, s = 1) => { add('ico1', 'head', B, [0.62 * br * s, 0.5 * br * s, 0.78 * br * s], [cx, HY + 0.34 * s, -0.04], { glow: gold ? 0.25 : 0 }); for (let i = 0; i < 5; i++) add('box', 'head', sh(B, 0.7), [0.04, 0.035, 0.6 * br * s], [cx + (i - 2) * 0.08 * s, HY + 0.34 * s + 0.36 * s - abs(i - 2) * 0.06, -0.04], { flat: true, rz: (i - 2) * 0.35 }); for (let i = 0; i < 3; i++) add('box', 'head', sh(B, 0.7), [0.5 * br * s, 0.03, 0.04], [cx, HY + 0.2 + i * 0.16, F + 0.1], { flat: true, sculpt: (p) => { p.y += sin(p.x * 12 + i) * 0.4; } }); };
    if (n === 4) { lobe(-0.28, 0.75); lobe(0.28, 0.75); } else { lobe(-0.2); lobe(0.2); }
    if (n === 1) add('ico1', 'head', 0xc8f0ff, [1.5, 1.35, 1.45], [0, HY + 0.3, -0.04], { glow: 0.12 });
    if (n === 2) { for (const sd of [-1, 1]) { add('limb', 'body', 0x8a9098, [0.06, 0.8, 0.06], [0.3 * sd, 2.0, -0.2], { rz: 0.3 * sd }); add('ico1', 'head', 0x5a6068, [0.16, 0.16, 0.16], [0.5 * sd, HY + 0.36, -0.04]); } add('limb', 'head', 0x8a9098, [1.0, 0.07, 0.07], [0, HY + 0.08, F - 0.02], { rz: PI / 2 }); add('ico', 'head', 0xff3a3a, [0.08, 0.08, 0.08], [0.32, HY + 0.08, F + 0.02], { glow: true }); }
    if (n === 3) { add('box', 'head', BLACK, [0.9, 0.05, 0.9], [0, HY + 0.98, -0.04], { ry: PI / 4 }); add('limb8', 'head', BLACK, [0.4, 0.14, 0.4], [0, HY + 0.9, -0.04]); add('limb', 'head', 0xffd020, [0.02, 0.36, 0.02], [0.38, HY + 0.82, 0.2], { rz: 0.15 }); x.glasses(0x2a2a2a, 0x9ad8ff, { y: HY - 0.14, big: 0.75 }); }
    if (gold) x.glowBits(0xff8aff, 6, { y: HY + 0.3, r: 0.7, s: 0.07, bone: 'head' });
    if (n !== 2) for (let i = 0; i < 2; i++) add('ico1', 'body', 0xffffff, [0.14, 0.14, 0.14], [i ? 0.62 : -0.6, 2.4 + i * 0.25, 0.1]); },

  /* FLY GUYS: people turned flies: enormous compound eyes, twitching feelers, see-through wings, a proboscis, an extra pair of arms */
  fly(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, big = n === 4 ? 1.35 : n === 5 ? 1.15 : 1, EYE = n === 1 ? 0xd83a3a : n === 2 ? 0xd8603a : 0xb82a2a;
    x.body({ build: n === 5 ? 1.18 : 1, shirt: SL1, pants: SL2, skin: SL3, hands: SL3, longSleeve: true });
    if (n === 3) for (let i = 0; i < 3; i++) add('box', 'body', 0xe8c040, [0.74, 0.07, 0.43], [0, 1.2 + i * 0.17, 0], { taper: [0.9, 1] });
    for (const sd of [-1, 1]) { add('limb', 'body', SL3, [0.08, 0.42, 0.08], [0.32 * sd, 1.3, 0.18], { rz: 0.9 * sd, rx: -0.5 }); add('limb', 'body', SL3, [0.06, 0.36, 0.06], [0.5 * sd, 1.1, 0.34], { rz: -0.3 * sd, rx: -0.8 }); }
    x.neck(SL3); add('head', 'head', SL3, [0.56, 0.6, 0.56], [0, HY - 0.04, 0]);
    for (const sd of [-1, 1]) { add('ico1', 'head', EYE, [0.42 * big, 0.48 * big, 0.36 * big], [0.24 * big * sd, HY + 0.1, 0.16], { glow: 0.25 }); for (let i = 0; i < 5; i++) add('ico', 'head', 0xff8a8a, [0.05, 0.05, 0.03], [0.24 * big * sd + cos(i * 1.3) * 0.1 * big, HY + 0.1 + sin(i * 1.3) * 0.12 * big, 0.16 + 0.17 * big], { glow: true }); }
    add('limb', 'head', BLACK, [0.07, 0.3, 0.07], [0, HY - 0.3, 0.3], { rx: 0.6, taper: [0.5, 1] }); add('ico', 'head', 0x3a2a2a, [0.12, 0.08, 0.12], [0, HY - 0.42, 0.38]);
    x.antennae(BLACK, sh(SL3, 0.6), { y: HY + 0.3, spread: 0.1, len: 0.3 }); for (let i = 0; i < 6; i++) add('spike', 'head', BLACK, [0.03, 0.12, 0.03], [cos(i) * 0.2, HY + 0.3, sin(i) * 0.15 - 0.1], { rz: cos(i) * 0.5 });
    x.wings('bug', 0xc8e8ff, null, { y: 1.55, s: n === 5 ? 1.6 : 1.25 }); for (let i = 0; i < 6; i++) add('box', 'body', BLACK, [0.5, 0.025, 0.02], [0, 0.9 + i * 0.12, -0.38], { flat: true }); },

  /* SLIMEBALLS: wobbling blobs of bright goo on stubby legs, with eyeballs, bones and swallowed junk inside, dripping */
  slime(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, rain = n === 5;
    x.stubLegs(SL2, SL2); x.stubArms(SL1, SL1);
    add('ico1', 'body', SL1, [1.3, 1.5, 1.2], [0, 1.45, 0], { glow: 0.12, sculpt: (p) => { if (p.y < -0.3) { p.x *= 1.15; p.z *= 1.15; } p.x += sin(p.y * 9) * 0.02; } }); add('ico1', 'body', SL3, [1.0, 1.1, 0.95], [0, 1.5, 0.02], { glow: 0.3 });
    if (rain) for (let i = 0; i < 4; i++) add('ico1', 'body', [0xff3a5a, 0xffd020, 0x3ad8ff, 0x5aff5a][i], [0.6, 0.5, 0.6], [cos(i * 1.57) * 0.35, 1.3 + (i % 2) * 0.45, sin(i * 1.57) * 0.3], { glow: 0.3 });
    add('ico1', 'body', 0xffffff, [0.3, 0.3, 0.2], [-0.16, 1.82, 0.5]); add('ico', 'body', x.eye === 0xffffff ? 0x2a2a2a : x.eye, [0.12, 0.12, 0.06], [-0.16, 1.82, 0.6]); add('ico1', 'body', 0xffffff, [0.22, 0.22, 0.16], [0.2, 1.9, 0.48]); add('ico', 'body', 0x2a2a2a, [0.09, 0.09, 0.05], [0.2, 1.9, 0.56]);
    add('box', 'body', 0x1a0a0a, [0.4, 0.1, 0.04], [0, 1.45, 0.58], { flat: true, sculpt: (p) => { p.y += p.x * p.x * 2; } });
    add('limb', 'body', BONE, [0.05, 0.4, 0.05], [0.15, 1.2, 0.1], { rz: 0.8 }); add('ico1', 'body', BONE, [0.24, 0.22, 0.22], [-0.18, 1.12, -0.05]); add('box', 'body', [0x3a6ad8, 0xd83a3a, 0x8a8a8a][n % 3], [0.18, 0.12, 0.08], [0.25, 1.6, -0.12], { rz: 0.7 });
    for (let i = 0; i < 5; i++) add('limb', 'body', SL1, [0.08, 0.2 + (i % 2) * 0.15, 0.08], [cos(i * 1.3) * 0.5, 0.8 - (i % 2) * 0.07, sin(i * 1.3) * 0.45], { taper: [0.3, 1], glow: 0.12 }); },

  /* BLOOMERS: walking carnivorous flowers. The head is a flower whose centre snaps with cartoon teeth, petals all round,
     thorny vines down the body, leaves for arms, roots for feet */
  bloom(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, PET = SL4, wilt = n === 4, big = n === 5 ? 1.35 : 1, trap = n === 2;
    x.body({ shirt: SL1, pants: SL2, skin: SL3, hands: SL3, shoes: 0x5a3a1a, noBelt: true, tidy: true });
    for (let i = 0; i < 6; i++) add('limb', 'body', 0x2a6a1a, [0.05, 0.36, 0.05], [sin(i * 1.4) * 0.3, 1.2 + (i % 3) * 0.2, 0.2], { rz: 0.8 * (i % 2 ? 1 : -1) }), add('spike', 'body', 0xe8e0a0, [0.04, 0.08, 0.04], [sin(i * 1.4) * 0.3 + 0.06, 1.28 + (i % 3) * 0.2, 0.22], { rz: -1.2 });
    for (const sd of [-1, 1]) { add('box', sd < 0 ? 'armL' : 'armR', 0x4ab82a, [0.3, 0.08, 0.5], [0.5 * sd, 1.6, 0.05], { rz: 0.4 * sd, taper: [0.3, 1] }); add('box', sd < 0 ? 'elL' : 'elR', 0x4ab82a, [0.24, 0.06, 0.4], [0.5 * sd, 1.1, 0.08], { rz: -0.4 * sd, taper: [0.3, 1] }); for (let i = 0; i < 3; i++) add('limb', sd < 0 ? 'knL' : 'knR', 0x6a4a2a, [0.04, 0.24, 0.04], [0.16 * sd + (i - 1) * 0.08, 0.06, 0.08], { rz: (i - 1) * 1.1 }); }
    add('limb', 'body', 0x3a8a2a, [0.12, 0.42, 0.12], [0, 1.86, 0], { rz: wilt ? 0.5 : 0 });
    const H = HY + 0.08, droop = wilt ? -0.5 : 0, np = trap ? 0 : 10;
    for (let i = 0; i < np; i++) { const a = i / np * PI * 2; add('ico1', 'head', i % 2 ? PET : sh(PET, 0.85), [0.3 * big, 0.5 * big, 0.08], [cos(a) * 0.42 * big, H + sin(a) * 0.42 * big + droop * 0.2, -0.02], { rz: a - PI / 2 }); }
    if (trap) for (const sd of [-1, 1]) { add('dome', sd < 0 ? 'head' : 'jaw', 0x7ac83a, [0.7, 0.5, 0.7], [0, H + 0.02 * sd, 0.05], { rx: sd < 0 ? 0 : PI }); for (let i = 0; i < 7; i++) add('spike', sd < 0 ? 'head' : 'jaw', 0xf4f0c0, [0.04, 0.14, 0.04], [-0.27 + i * 0.09, H + 0.02 * sd - 0.08 * sd, 0.35], { rx: sd < 0 ? PI : 0 }); add('ico', 'head', 0xd83a5a, [0.5, 0.05, 0.5], [0, H, 0.05]); }
    else { add('ico1', 'head', n === 0 ? 0x5a3a1a : 0xffd040, [0.52 * big, 0.52 * big, 0.26], [0, H + droop * 0.2, 0.06]); add('box', 'jaw', 0x2a0a0a, [0.32, 0.12, 0.06], [0, H - 0.12, 0.2], { flat: true }); for (let i = 0; i < 5; i++) add('spike', 'jaw', 0xffffff, [0.05, 0.09, 0.04], [-0.12 + i * 0.06, H - 0.08, 0.22]); for (let i = 0; i < 5; i++) add('spike', 'head', 0xffffff, [0.05, 0.09, 0.04], [-0.12 + i * 0.06, H - 0.02, 0.2], { rx: PI }); x.eyes('slits', x.eye, { y: H + 0.08, z: 0.2, gap: 0.12 }); }
    if (wilt) for (let i = 0; i < 3; i++) add('ico1', 'body', sh(PET, 0.7), [0.22, 0.32, 0.06], [-0.3 + i * 0.3, 0.12, 0.3 - i * 0.2], { rx: PI / 2 }); },

  /* EYEFULLS: purple-pink monsters covered in eyeballs of every colour, some on stalks, a big one in the middle */
  eyes(K, o, v) { const x = X(K, o, v), { add, sym } = x, n = v.vari || 0, gold = n === 5, PUP = [0x3a8aff, 0x3ad83a, 0xd83a3a, 0xffa020, 0x8a3ad8];
    const eyeball = (b, px, py, pz, r, k = 0, ry = 0) => { add('ico1', b, 0xffffff, [r, r, r], [px, py, pz]); add('ico1', b, gold && k === 0 ? 0xffd040 : PUP[k % 5], [r * 0.55, r * 0.55, r * 0.2], [px + sin(ry) * r * 0.45, py, pz + cos(ry) * r * 0.45], { ry, glow: 0.3 }); add('ico', b, BLACK, [r * 0.25, r * 0.25, r * 0.1], [px + sin(ry) * r * 0.52, py, pz + cos(ry) * r * 0.52], { ry }); };
    if (n === 4) { x.stubLegs(SL2, SL2); add('ico1', 'body', SL3, [0.4, 0.5, 0.4], [0, 1.2, 0]); eyeball('head', 0, HY - 0.1, 0.05, 1.2, 0); for (let i = 0; i < 6; i++) add('limb', 'body', SL3, [0.07, 0.6, 0.07], [cos(i) * 0.25, 0.8, sin(i) * 0.2], { rz: cos(i) * 0.6, rx: sin(i) * 0.5, taper: [0.3, 1] }); add('box', 'head', SL3, [0.9, 0.1, 0.6], [0, HY + 0.44, 0.15], { rx: -0.2, sculpt: (p) => { p.y -= p.x * p.x * 1.2; } }); return; }
    x.body({ shirt: SL1, pants: SL2, skin: SL3, hands: SL3, noBelt: true });
    x.neck(SL3); x.head(SL3, [0.8, 0.82, 0.74]);
    if (n === 0 || gold) { eyeball('head', 0, HY + 0.06, 0.24, gold ? 0.62 : 0.52, 0); x.mouth('fangs', { y: HY - 0.26 }); }
    else if (n === 1) { eyeball('head', -0.17, HY + 0.04, 0.26, 0.3, 0, -0.2); eyeball('head', 0.17, HY + 0.04, 0.26, 0.3, 1, 0.2); eyeball('head', 0, HY + 0.3, 0.22, 0.26, 2); x.mouth('teeth', { y: HY - 0.22 }); }
    else if (n === 2) { for (let i = 0; i < 8; i++) eyeball('head', cos(i * 0.8) * 0.26, HY + 0.05 + sin(i * 1.7) * 0.22, 0.26 - abs(cos(i * 0.8)) * 0.08, 0.16 + (i % 3) * 0.05, i, cos(i * 0.8) * 0.5); x.mouth('grin', { y: HY - 0.28 }); }
    else { for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.5; add('limb', 'head', SL3, [0.06, 0.5, 0.06], [sin(a) * 0.25, HY + 0.55, -0.02], { rz: -a }); eyeball('head', sin(a) * 0.48, HY + 0.82 + cos(a) * 0.02, 0.0, 0.22, i, 0); } x.eyes('pair'); x.mouth('jaw'); }
    for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) eyeball(sd < 0 ? 'armL' : 'armR', 0.43 * sd, 1.68 - i * 0.16, 0.12, 0.12, i + 2, 0.4 * sd);
    for (let i = 0; i < 3; i++) eyeball('body', -0.18 + i * 0.18, 1.3 + (i % 2) * 0.18, 0.2, 0.12, i + 1, 0); },
};
