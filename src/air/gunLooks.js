// Zombie Air Raid: what each aircraft skin's NOSE GUN looks like (Dec 2026, Sean's 56 designs: 28 bombers, 28 helicopters,
// Plain included). Only looks: the gun itself (rate, damage, range, lock-on, what it hits) is air/main.js noseShot and is the
// same for every skin. gunFx.js plays these; the sounds are in audio.js (sfx.gunfx).
// One entry per skin:
//   p     the round: a model (m) or a picture (pic) and how it flies (see gunFx fly); a list = they take turns (mix: at random)
//   v     how fast the round seems to fly (it lands on the target either way: the hit was counted the moment the gun fired)
//   m     at the gun as each round leaves        (G, from, dir, n, big)        n: the round's number, big: every 8th
//   line  the tracer, from the gun to the target  (G, from, end(), T, n, spec)  T: how long the round takes
//   h     where a round lands                     (G, P, dir, n, big)           never on a shield or armour that blocked it
//   k     the round that brings a target down     (G, P, dir, target)
//   w     comic words now and then where rounds land, wp how often; l the colour of the light a big round or a kill throws
// Originals only: no lookalikes of anything (no famous portals, crash screens, cartoon brands or game blocks).
const H = Math.PI / 2, TAU = Math.PI * 2;
const RWB = [0xff2a3a, 0xffffff, 0x3a6aff], RAIN = [0xff3a6a, 0xffa020, 0xffe040, 0x4aff7a, 0x3ac8ff, 0xb04aff], PAST = [0xffb0d8, 0xb0e8ff, 0xfff0a0, 0xc8ffc0, 0xe0c8ff];
const CONF = [0xff3a6a, 0x3ac8ff, 0xffe040, 0x4aff7a, 0xb04aff, 0xffffff], YARN = [0xff6aa0, 0x6ac8ff, 0xffd04a, 0x9aff6a], CRAY = [0xff3a3a, 0x3a8aff, 0x4ad83a, 0xffb020, 0xb04aff];
const GLITCH = [0xff2ad0, 0x2af0ff, 0x4aff7a, 0xffffff, 0x101010];

// ---- the little models (low poly, the game's own look): parts [shape, colour, sx, sy, sz, x, y, z, rx, ry, rz]; shapes b box,
// s sphere, c cylinder (upright), k cone (point up), t ring (round the z axis), o octahedron, i icosahedron, d dodecahedron,
// h half sphere, y six-sided cylinder, q tetrahedron. +z is the way it flies. see: see-through ----
const saw = () => { const p = [['y', 0xc8d0e0, 1, 0.07, 1], ['c', 0x5a6070, 0.28, 0.1, 0.28]]; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; p.push(['k', 0xf4f6ff, 0.14, 0.24, 0.07, Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55, 0, -a, -H]); } return p; };
const legs = (c, y, s, z) => [[0.2, z], [-0.2, z], [0.2, -z], [-0.2, -z]].map(([x, zz]) => ['b', c, s, 0.36, s, x, y, zz]);
export const MODELS = {
  casing: [['c', 0xd8a030, 0.12, 0.34, 0.12, 0, 0, 0, H, 0, 0]],
  casingG: [['c', 0x9a9aa0, 0.12, 0.34, 0.12, 0, 0, 0, H, 0, 0]],
  streak: [['b', 0xffffff, 0.15, 0.15, 1]],
  orb: [['s', 0xffffff, 1, 1, 1]],
  fwball: [['i', 0xffffff, 1, 1, 1]],
  chunk: [['d', 0xffffff, 1, 1, 1]],
  pea: [['s', 0x5ad84a, 1, 1, 1]],
  thorn: [['k', 0x2a5a1a, 0.14, 0.34, 0.14, 0, 0, 0.17, H, 0, 0]],
  glob: [['s', 0x6b8a2a, 1, 0.9, 1.1], ['s', 0x8fb33a, 0.45, 0.45, 0.45, 0.3, 0.25, 0.1], ['s', 0x4a5e1c, 0.4, 0.4, 0.4, -0.28, -0.2, -0.3], ['s', 0xa8c84a, 0.25, 0.25, 0.25, -0.2, 0.32, 0.25]],
  tp: [['c', 0xffffff, 0.8, 0.9, 0.8, 0, 0, 0, 0, 0, H], ['c', 0xb8986a, 0.3, 0.92, 0.3, 0, 0, 0, 0, 0, H], ['b', 0xf0f0ec, 0.8, 0.04, 0.9, 0, -0.38, -0.45]],
  pumpkin: [['s', 0xff7a12, 1, 0.8, 1], ['s', 0xff8a28, 0.55, 0.78, 1.02, 0.28, 0, 0], ['s', 0xff8a28, 0.55, 0.78, 1.02, -0.28, 0, 0], ['c', 0x3a7a1a, 0.12, 0.3, 0.12, 0, 0.48, 0],
    ['b', 0xffe040, 0.2, 0.16, 0.07, 0.2, 0.1, 0.49], ['b', 0xffe040, 0.2, 0.16, 0.07, -0.2, 0.1, 0.49], ['b', 0xffe040, 0.44, 0.09, 0.07, 0, -0.15, 0.48]],
  icecr: { see: true, parts: [['o', 0xbfefff, 0.45, 0.45, 1.5], ['o', 0xe8fbff, 1.3, 0.35, 0.35], ['o', 0x9fdfff, 0.35, 1.3, 0.35]] },
  icicle: { see: true, parts: [['k', 0xcff4ff, 0.32, 1.4, 0.32, 0, 0, 0, H, 0, 0], ['k', 0xffffff, 0.18, 0.8, 0.18, 0, 0.04, -0.1, H, 0, 0]] },
  icespike: { see: true, parts: [['k', 0xcff4ff, 0.35, 1, 0.35, 0, 0, 0.5, H, 0, 0]] },
  iceblk: { see: true, parts: [['b', 0xbfefff, 1, 1.2, 1, 0, 0, 0, 0, 0.4, 0], ['o', 0xe8fbff, 0.9, 1.5, 0.9, 0, 0, 0, 0, 0.9, 0]] },
  shard: { see: true, parts: [['q', 0xdff6ff, 0.5, 0.9, 0.3]] },
  snowball: [['i', 0xffffff, 1, 1, 1], ['i', 0xe0f0ff, 0.5, 0.5, 0.5, 0.25, 0.25, 0.1]],
  fireball: [['s', 0xff5a10, 1, 1, 1.2], ['s', 0xffd050, 0.7, 0.7, 0.7, 0, 0.05, 0.22], ['k', 0xff3a00, 0.8, 1.1, 0.8, 0, 0, -0.7, -H, 0, 0]],
  shark: [['s', 0x8aa4b8, 0.7, 0.6, 1.6], ['s', 0xf0f0f0, 0.55, 0.35, 1.3, 0, -0.15, 0.05], ['k', 0x7a94a8, 0.08, 0.45, 0.35, 0, 0.42, -0.05], ['b', 0x7a94a8, 0.06, 0.62, 0.25, 0, 0.05, -0.85, 0.3, 0, 0],
    ['b', 0xff4a6a, 0.4, 0.07, 0.1, 0, -0.12, 0.72], ['b', 0xffffff, 0.38, 0.05, 0.05, 0, -0.07, 0.76], ['b', 0x101010, 0.08, 0.1, 0.08, 0.28, 0.12, 0.5], ['b', 0x101010, 0.08, 0.1, 0.08, -0.28, 0.12, 0.5]],
  piranha: [['s', 0xffffff, 0.5, 0.8, 1], ['k', 0xffd0a0, 0.06, 0.6, 0.5, 0, 0, -0.65, H, 0, 0], ['b', 0xffffff, 0.3, 0.06, 0.06, 0, -0.12, 0.48], ['b', 0x101010, 0.1, 0.12, 0.1, 0.22, 0.12, 0.25], ['b', 0x101010, 0.1, 0.12, 0.1, -0.22, 0.12, 0.25]],
  egg: [['s', 0xffffff, 0.78, 0.78, 1.05], ['c', 0xff8ad0, 0.8, 0.12, 0.8, 0, 0, 0.15, H, 0, 0], ['c', 0x8ad8ff, 0.78, 0.1, 0.78, 0, 0, -0.18, H, 0, 0]],
  eshell: [['h', 0xfff0f8, 0.6, 0.5, 0.6]],
  carrot: [['k', 0xff8a1a, 0.4, 1.3, 0.4, 0, 0, 0, H, 0, 0], ['k', 0x3ac83a, 0.12, 0.55, 0.12, 0.08, 0.06, -0.85, -H, 0, 0], ['k', 0x2aa82a, 0.12, 0.55, 0.12, -0.08, 0.04, -0.85, -H, 0.3, 0], ['k', 0x4ad84a, 0.1, 0.45, 0.1, 0, -0.08, -0.8, -H, 0, 0]],
  acid: { see: true, parts: [['s', 0x9aff3a, 1, 1, 1], ['s', 0xeaffa0, 0.4, 0.4, 0.4, 0.15, 0.1, 0.1]] },
  vial: [['c', 0xddeeff, 0.35, 1, 0.35, 0, 0, 0, H, 0, 0], ['c', 0x6aff3a, 0.37, 0.55, 0.37, 0, 0, -0.2, H, 0, 0], ['c', 0x8a5a2a, 0.26, 0.2, 0.26, 0, 0, 0.56, H, 0, 0]],
  glass: { see: true, parts: [['q', 0xe8f4ff, 0.4, 0.6, 0.2]] },
  brocket: [['c', 0xffffff, 0.24, 0.8, 0.24, 0, 0, 0, H, 0, 0], ['k', 0xffe040, 0.26, 0.3, 0.26, 0, 0, 0.55, H, 0, 0], ['c', 0x8a6a3a, 0.05, 1, 0.05, 0.14, 0, -0.6, H, 0, 0]],
  pie: [['c', 0xd8a050, 1, 0.22, 1, 0, 0, 0, H, 0, 0], ['h', 0xffffff, 0.96, 0.55, 0.96, 0, 0, 0.1, H, 0, 0], ['s', 0xff2040, 0.22, 0.22, 0.22, 0, 0, 0.4]],
  tin: [['c', 0xc8ccd8, 1, 0.15, 1]],
  nose: [['s', 0xff1a2a, 1, 1, 1], ['s', 0xffffff, 0.25, 0.25, 0.25, 0.18, 0.22, 0.3]],
  conf3: [['b', 0xff3a6a, 0.4, 0.4, 0.08, 0, 0, 0, 0.3, 0, 0], ['b', 0x3ac8ff, 0.4, 0.4, 0.08, 0.3, 0.2, 0, 0, 0.8, 0], ['b', 0xffe040, 0.4, 0.4, 0.08, -0.25, -0.2, 0.1, 0.6, 0, 0.5], ['b', 0x5aff7a, 0.35, 0.35, 0.08, 0.05, 0.3, -0.3, 0, 0.4, 0.9]],
  skull: [['s', 0xf4f0e0, 0.9, 0.85, 0.95], ['b', 0xe8e2d0, 0.55, 0.25, 0.5, 0, -0.4, 0.12], ['b', 0x3aff5a, 0.22, 0.2, 0.08, 0.2, 0.05, 0.42], ['b', 0x3aff5a, 0.22, 0.2, 0.08, -0.2, 0.05, 0.42],
    ['b', 0x202020, 0.1, 0.12, 0.06, 0, -0.14, 0.45], ['b', 0x202020, 0.4, 0.04, 0.06, 0, -0.36, 0.38]],
  bone: [['c', 0xf4f0e0, 0.16, 1, 0.16, 0, 0, 0, H, 0, 0], ['s', 0xf4f0e0, 0.24, 0.24, 0.24, 0.1, 0, 0.5], ['s', 0xf4f0e0, 0.24, 0.24, 0.24, -0.1, 0, 0.5], ['s', 0xf4f0e0, 0.24, 0.24, 0.24, 0.1, 0, -0.5], ['s', 0xf4f0e0, 0.24, 0.24, 0.24, -0.1, 0, -0.5]],
  choc: [['b', 0x5a2a10, 0.9, 0.22, 0.9], ['b', 0x6e3a1c, 0.38, 0.08, 0.38, 0.22, 0.13, 0.22], ['b', 0x6e3a1c, 0.38, 0.08, 0.38, -0.22, 0.13, 0.22], ['b', 0x6e3a1c, 0.38, 0.08, 0.38, 0.22, 0.13, -0.22], ['b', 0x6e3a1c, 0.38, 0.08, 0.38, -0.22, 0.13, -0.22]],
  cracker: [['b', 0xd8a060, 1, 0.14, 1], ['b', 0x9a6a3a, 0.04, 0.16, 0.9], ['b', 0x9a6a3a, 0.9, 0.16, 0.04], ['b', 0x8a5a2a, 0.07, 0.16, 0.07, 0.25, 0, 0.25], ['b', 0x8a5a2a, 0.07, 0.16, 0.07, -0.25, 0, 0.25], ['b', 0x8a5a2a, 0.07, 0.16, 0.07, 0.25, 0, -0.25], ['b', 0x8a5a2a, 0.07, 0.16, 0.07, -0.25, 0, -0.25]],
  mallow: [['c', 0xfffaf2, 0.8, 0.85, 0.8], ['c', 0xd89a50, 0.82, 0.12, 0.82, 0, 0.38, 0]],
  planet: [['s', 0xffffff, 1, 1, 1], ['c', 0xe0c8a0, 1.02, 0.15, 1.02], ['t', 0xffe6a8, 1.7, 1.7, 0.5, 0, 0, 0, H, 0, 0.35]],
  meteor: [['d', 0x5a4030, 1, 1, 1], ['d', 0xff7a2a, 0.75, 0.75, 0.75, 0, 0, -0.25]],
  moon: [['s', 0xd8d8e8, 1, 1, 1]],
  drill: [['k', 0xb8c0d0, 0.6, 1.3, 0.6, 0, 0, 0.1, H, 0, 0], ['t', 0x7a8292, 0.55, 0.55, 0.8, 0, 0, -0.2], ['t', 0x7a8292, 0.35, 0.35, 0.8, 0, 0, 0.15], ['t', 0x7a8292, 0.18, 0.18, 0.8, 0, 0, 0.45], ['c', 0xffc030, 0.55, 0.35, 0.55, 0, 0, -0.65, H, 0, 0]],
  cube: { see: true, parts: [['b', 0x2af0ff, 1, 1, 1], ['b', 0xffffff, 0.45, 0.45, 0.45]] },
  gbolt: [['o', 0xffffff, 0.5, 0.5, 1.6]],
  bhole: [['s', 0x050008, 1, 1, 1], ['t', 0xb04aff, 1.6, 1.6, 0.6, 0, 0, 0, H, 0, 0], ['t', 0xff8af0, 1.25, 1.25, 0.4, 0, 0, 0, H, 0, 0.3]],
  dshard: [['o', 0x1a0a2a, 0.45, 0.45, 1.7], ['o', 0x9a4aff, 0.22, 0.22, 1.9]],
  anvil: [['b', 0x40404e, 0.9, 0.32, 0.55, 0, 0.22, 0], ['k', 0x40404e, 0.3, 0.55, 0.3, 0, 0.22, 0.55, H, 0, 0], ['b', 0x34343e, 0.4, 0.3, 0.4, 0, -0.08, 0], ['b', 0x40404e, 0.9, 0.2, 0.6, 0, -0.3, 0]],
  glove: [['s', 0xe82020, 0.9, 0.8, 1], ['s', 0xe82020, 0.38, 0.38, 0.42, 0.4, 0.12, 0.05], ['c', 0xffffff, 0.62, 0.38, 0.62, 0, 0, -0.55, H, 0, 0], ['b', 0xffb0b0, 0.3, 0.06, 0.3, 0, 0.4, 0.05]],
  hammer: [['c', 0xb07040, 0.7, 1.1, 0.7, 0, 0, 0.1, 0, 0, H], ['c', 0x904a20, 0.72, 0.12, 0.72, 0.42, 0, 0.1, 0, 0, H], ['c', 0x904a20, 0.72, 0.12, 0.72, -0.42, 0, 0.1, 0, 0, H], ['c', 0xe0c080, 0.14, 1.1, 0.14, 0, 0, -0.6, H, 0, 0]],
  bigbullet: [['c', 0xe0a020, 0.55, 0.8, 0.55, 0, 0, -0.1, H, 0, 0], ['k', 0xe0e0e8, 0.55, 0.55, 0.55, 0, 0, 0.57, H, 0, 0], ['s', 0xffffff, 0.16, 0.16, 0.16, 0.12, 0.14, 0.42], ['s', 0xffffff, 0.16, 0.16, 0.16, -0.12, 0.14, 0.42],
    ['s', 0x101010, 0.07, 0.07, 0.07, 0.13, 0.15, 0.5], ['s', 0x101010, 0.07, 0.07, 0.07, -0.13, 0.15, 0.5]],
  paper: [['c', 0xeeeee6, 0.42, 1.3, 0.42, 0, 0, 0, H, 0, 0], ['c', 0xd03030, 0.44, 0.12, 0.44, 0, 0, 0, H, 0, 0], ['b', 0x404040, 0.05, 0.02, 0.9, 0, 0.21, 0]],
  cleaver: [['b', 0xd8dce8, 0.06, 0.75, 1, 0, 0.12, 0.15], ['b', 0xffffff, 0.07, 0.07, 1, 0, -0.24, 0.15], ['c', 0x3a1a10, 0.16, 0.6, 0.16, 0, 0.3, -0.6, H, 0, 0], ['s', 0x202020, 0.12, 0.12, 0.12, 0, 0.38, 0.5]],
  saw: saw(),
  mball: [['s', 0xd8e4ff, 1, 1, 1], ['b', 0xff4ad0, 0.2, 0.2, 0.2, 0.42, 0.15, 0], ['b', 0x4ad0ff, 0.2, 0.2, 0.2, -0.3, 0.3, 0.2], ['b', 0xffe04a, 0.2, 0.2, 0.2, 0.1, -0.35, 0.3], ['b', 0x6aff6a, 0.2, 0.2, 0.2, -0.2, -0.2, -0.38], ['b', 0xffffff, 0.2, 0.2, 0.2, 0.2, 0.35, -0.25]],
  vinyl: [['c', 0x18181c, 1, 0.05, 1], ['c', 0xffffff, 0.36, 0.07, 0.36], ['t', 0x34343c, 0.85, 0.85, 0.2, 0, 0, 0, H, 0, 0]],
  yarn: [['s', 0xffffff, 1, 1, 1], ['t', 0xd8d8d8, 1.15, 1.15, 1.15, 0, 0, 0, 0.4, 0, 0], ['t', 0xd8d8d8, 1.15, 1.15, 1.15, 0, 0, 0, 0, H, 0.5], ['t', 0xd8d8d8, 1.15, 1.15, 1.15, 0, 0, 0, H, 0.3, 0]],
  cash: [['b', 0x5ab84a, 1, 0.28, 0.55], ['b', 0x8ad87a, 0.96, 0.04, 0.5, 0, 0.15, 0], ['b', 0xf0e0a0, 0.18, 0.3, 0.57]],
  coin: [['c', 0xffd030, 0.8, 0.12, 0.8, 0, 0, 0, H, 0, 0], ['c', 0xffe880, 0.55, 0.14, 0.55, 0, 0, 0, H, 0, 0]],
  piggy: [['s', 0xffa8c8, 0.85, 0.75, 1], ['c', 0xff80a8, 0.32, 0.16, 0.32, 0, 0, 0.52, H, 0, 0], ['k', 0xff80a8, 0.16, 0.22, 0.1, 0.22, 0.38, 0.22], ['k', 0xff80a8, 0.16, 0.22, 0.1, -0.22, 0.38, 0.22],
    ...legs(0xff90b0, -0.38, 0.13, 0.25), ['b', 0x602040, 0.26, 0.04, 0.07, 0, 0.38, 0], ['b', 0x202020, 0.07, 0.09, 0.05, 0.15, 0.14, 0.45], ['b', 0x202020, 0.07, 0.09, 0.05, -0.15, 0.14, 0.45]],
  duck: [['s', 0xffd820, 0.9, 0.72, 1.1], ['s', 0xffd820, 0.6, 0.6, 0.6, 0, 0.42, 0.32], ['b', 0xff8a1a, 0.3, 0.1, 0.28, 0, 0.36, 0.68], ['s', 0x101010, 0.09, 0.11, 0.09, 0.17, 0.52, 0.53], ['s', 0x101010, 0.09, 0.11, 0.09, -0.17, 0.52, 0.53], ['k', 0xffd820, 0.2, 0.32, 0.2, 0, 0.25, -0.56, -0.8, 0, 0]],
  hay: [['b', 0xe8c860, 1, 0.66, 0.7], ['b', 0xa07a30, 0.05, 0.68, 0.72, 0.25, 0, 0], ['b', 0xa07a30, 0.05, 0.68, 0.72, -0.25, 0, 0], ['b', 0xf8dc80, 1.02, 0.1, 0.5, 0, 0.3, 0]],
  straw: [['b', 0xf0d070, 0.05, 0.05, 0.7]],
  cow: [['b', 0xffffff, 0.62, 0.5, 1], ['b', 0x202020, 0.3, 0.3, 0.32, 0.17, 0.12, 0.1], ['b', 0x202020, 0.25, 0.25, 0.3, -0.18, 0.05, -0.25], ['b', 0xffffff, 0.42, 0.4, 0.45, 0, 0.22, 0.68], ['b', 0xffb0c0, 0.44, 0.2, 0.16, 0, 0.1, 0.92],
    ['b', 0x202020, 0.07, 0.08, 0.05, 0.12, 0.32, 0.91], ['b', 0x202020, 0.07, 0.08, 0.05, -0.12, 0.32, 0.91], ['c', 0xf0e8c8, 0.06, 0.22, 0.06, 0.16, 0.48, 0.66, 0, 0, -0.5], ['c', 0xf0e8c8, 0.06, 0.22, 0.06, -0.16, 0.48, 0.66, 0, 0, 0.5],
    ...legs(0xffffff, -0.4, 0.13, 0.35), ['b', 0x404040, 0.05, 0.05, 0.4, 0, 0.18, -0.62, -0.6, 0, 0]],
  milk: [['s', 0xffffff, 0.8, 0.8, 0.9], ['k', 0xffffff, 0.56, 0.7, 0.56, 0, 0, -0.5, -H, 0, 0]],
  pencil: [['y', 0xffd020, 0.26, 1.1, 0.26, 0, 0, 0, H, 0, 0], ['k', 0xf0c890, 0.26, 0.32, 0.26, 0, 0, 0.71, H, 0, 0], ['k', 0x303038, 0.1, 0.12, 0.1, 0, 0, 0.84, H, 0, 0], ['c', 0xc0c0c8, 0.27, 0.12, 0.27, 0, 0, -0.6, H, 0, 0], ['c', 0xff8aa0, 0.26, 0.2, 0.26, 0, 0, -0.75, H, 0, 0]],
  crayon: [['y', 0xffffff, 0.3, 1, 0.3, 0, 0, 0, H, 0, 0], ['k', 0xffffff, 0.3, 0.35, 0.3, 0, 0, 0.67, H, 0, 0], ['c', 0x202020, 0.31, 0.08, 0.31, 0, 0, 0.2, H, 0, 0], ['c', 0x202020, 0.31, 0.08, 0.31, 0, 0, -0.3, H, 0, 0]],
  eraser: [['b', 0xff8aa0, 0.5, 0.3, 0.9], ['b', 0x3a6aff, 0.52, 0.32, 0.36, 0, 0, -0.2]],
  pblock: [['b', 0x2ad8a0, 1, 1, 1], ['b', 0x9affe0, 0.7, 1.02, 0.7], ['b', 0x9affe0, 1.02, 0.7, 0.7], ['b', 0x9affe0, 0.7, 0.7, 1.02]],
};

// ---- the pictures, drawn in code: [width, height, draw(g, w, h), additive (glows)] ----
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const ov = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const starP = (g, x, y, n, r1, r2, rot = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
const px = (rows, pal) => (g, w, h) => { const cw = w / rows[0].length, ch = h / rows.length; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c) { g.fillStyle = c; g.fillRect(Math.floor(x * cw), Math.floor(y * ch), Math.ceil(cw), Math.ceil(ch)); } } }); };
const txt = (g, t, x, y, size, fill, ink, lw = 6) => { g.font = '900 ' + size + 'px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (ink) { g.lineWidth = lw; g.strokeStyle = ink; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); };
// hand-drawn wobble, seeded so a picture comes out the same every time
let seed = 1; const sr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const sketch = (g, pts, close, n = 2, j = 2.5) => { for (let p = 0; p < n; p++) { g.beginPath(); pts.forEach(([x, y], i) => { const X = x + (sr() - 0.5) * j * 2, Y = y + (sr() - 0.5) * j * 2; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); if (close) g.closePath(); g.stroke(); } };
const elP = (cx, cy, rx, ry, a0 = 0, a1 = TAU, n = 24) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; };
const blob = (g, x, y, r, n, j) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r + (sr() - 0.3) * j; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } g.beginPath(); for (let i = 0; i <= n; i++) { const A = p[i % n], B = p[(i + 1) % n], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(A[0], A[1], mx, my); } g.closePath(); };
const fillPts = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
// a little program window (original style: purple frame, coloured title bar)
const win = (t, bar) => [128, 88, (g) => { g.fillStyle = '#16102a'; rr(g, 2, 2, 124, 84, 9); g.fill(); g.fillStyle = '#efeaf8'; rr(g, 6, 6, 116, 76, 6); g.fill(); g.fillStyle = bar; rr(g, 6, 6, 116, 22, 6); g.fill(); g.fillRect(6, 18, 116, 10);
  g.fillStyle = '#fff'; rr(g, 100, 10, 16, 14, 3); g.fill(); g.strokeStyle = bar; g.lineWidth = 2.5; g.beginPath(); g.moveTo(104, 13); g.lineTo(112, 21); g.moveTo(112, 13); g.lineTo(104, 21); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(12, 14, 40, 5); txt(g, t, 64, 56, t.length > 4 ? 24 : 32, '#ff2a6a', null); }];
export const PICS = {
  bubble: [64, 64, (g) => { const r = g.createRadialGradient(32, 32, 10, 32, 32, 30); r.addColorStop(0, 'rgba(200,235,255,0.1)'); r.addColorStop(0.8, 'rgba(200,235,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0.9)'); g.fillStyle = r; circ(g, 32, 32, 29); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#fff'; ov(g, 22, 20, 7, 4, -0.7); }],
  stink: [64, 64, (g) => { g.lineCap = 'round'; for (const [lw, c] of [[9, '#2a3a0a'], [5, '#ffffff']]) { g.lineWidth = lw; g.strokeStyle = c; for (const x of [16, 32, 48]) { g.beginPath(); for (let y = 58; y >= 8; y -= 2) g.lineTo(x + Math.sin(y * 0.18 + x) * 5, y); g.stroke(); } } }],
  splat: [128, 128, (g) => { seed = 7; g.fillStyle = '#c8c8c8'; blob(g, 64, 64, 40, 12, 12); g.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + sr() * 0.4, r = 46 + sr() * 10; circ(g, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 5 + sr() * 5); g.fill(); }
    seed = 7; g.fillStyle = '#ffffff'; blob(g, 64, 64, 36, 12, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; ov(g, 50, 48, 10, 6, -0.6); }],
  ghostface: [64, 80, (g) => { g.fillStyle = 'rgba(255,255,255,0.95)'; g.strokeStyle = '#6a7ab0'; g.lineWidth = 3; g.beginPath(); g.moveTo(6, 74); g.lineTo(6, 32); g.arc(32, 32, 26, Math.PI, 0); g.lineTo(58, 74); for (let i = 0; i < 4; i++) g.quadraticCurveTo(58 - i * 13 - 6.5, 64, 58 - (i + 1) * 13, 74); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#1a1030'; ov(g, 22, 34, 5, 8); ov(g, 42, 34, 5, 8); ov(g, 32, 54, 6, 9); }],
  ghost: [128, 64, (g) => { const gr = g.createLinearGradient(0, 0, 100, 0); gr.addColorStop(0, 'rgba(210,225,255,0)'); gr.addColorStop(0.55, 'rgba(230,238,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(2, 34); g.bezierCurveTo(30, 22, 50, 10, 86, 9); g.arc(94, 32, 24, -1.9, 1.9); g.bezierCurveTo(60, 58, 40, 44, 22, 48); g.quadraticCurveTo(14, 38, 2, 34); g.closePath(); g.fill(); g.fillStyle = '#1a1030'; ov(g, 96, 24, 4.5, 7); ov(g, 110, 24, 4, 6.5); ov(g, 104, 42, 6, 8); }],
  flake: [64, 64, (g) => { g.translate(32, 32); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -27); g.moveTo(0, -14); g.lineTo(-7, -21); g.moveTo(0, -14); g.lineTo(7, -21); g.moveTo(0, -22); g.lineTo(-4, -26); g.moveTo(0, -22); g.lineTo(4, -26); g.stroke(); } }, 1],
  dragon: [128, 96, (g) => { g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#3a0804'; const fl = g.createLinearGradient(96, 0, 128, 0); fl.addColorStop(0, '#ffe060'); fl.addColorStop(1, 'rgba(255,90,16,0)'); g.fillStyle = fl; g.beginPath(); g.moveTo(92, 56); g.lineTo(128, 44); g.lineTo(122, 58); g.lineTo(128, 72); g.closePath(); g.fill();
    fillPts(g, [[8, 44], [28, 24], [22, 4], [44, 18], [54, 8], [60, 22], [104, 34], [118, 46], [98, 52], [66, 52], [96, 64], [104, 76], [76, 76], [46, 72], [24, 82], [12, 64]], '#d0381a'); g.stroke();
    fillPts(g, [[30, 60], [60, 62], [44, 70]], '#ff8a3a'); g.fillStyle = '#ffe040'; ov(g, 64, 32, 7, 5); g.fillStyle = '#1a0a00'; ov(g, 65, 32, 2, 4.5);
    g.fillStyle = '#fff'; for (let x = 70; x < 100; x += 8) { g.beginPath(); g.moveTo(x, 52); g.lineTo(x + 4, 58); g.lineTo(x + 8, 52); g.closePath(); g.fill(); } g.fillStyle = '#3a0804'; ov(g, 108, 40, 2.5, 2); }],
  wave: [96, 48, (g) => { g.fillStyle = '#3a9aff'; g.strokeStyle = '#0a3a8a'; g.lineWidth = 3; g.beginPath(); g.moveTo(2, 46); g.quadraticCurveTo(30, 40, 50, 18); g.quadraticCurveTo(66, 0, 84, 8); g.quadraticCurveTo(94, 14, 86, 22); g.quadraticCurveTo(74, 14, 68, 26); g.quadraticCurveTo(64, 40, 94, 46); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(54, 18); g.quadraticCurveTo(68, 2, 84, 8); g.quadraticCurveTo(70, 8, 60, 22); g.closePath(); g.fill(); }],
  bite: [96, 80, (g) => { g.fillStyle = '#8a0a2a'; g.strokeStyle = '#2a0610'; g.lineWidth = 4; ov(g, 48, 40, 44, 34); g.stroke(); g.fillStyle = '#fff'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const x = 13 + i * 14; g.beginPath(); g.moveTo(x - 7, 14 + Math.abs(i - 2.5) * 2.5); g.lineTo(x, 36); g.lineTo(x + 7, 14 + Math.abs(i - 2.5) * 2.5); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - 7, 66 - Math.abs(i - 2.5) * 2.5); g.lineTo(x, 44); g.lineTo(x + 7, 66 - Math.abs(i - 2.5) * 2.5); g.closePath(); g.fill(); g.stroke(); } }],
  bunnyS: [64, 96, (g) => { g.fillStyle = '#ffb0d8'; g.strokeStyle = '#fff'; g.lineWidth = 4; for (const x of [22, 42]) { ov(g, x, 30, 8, 26, (x - 32) * 0.02); g.stroke(); } ov(g, 32, 68, 22, 20); g.stroke(); g.fillStyle = '#ff7ab8'; for (const x of [22, 42]) ov(g, x, 30, 3.5, 18, (x - 32) * 0.02);
    g.fillStyle = '#5a1a3a'; ov(g, 24, 64, 3, 4); ov(g, 40, 64, 3, 4); g.fillStyle = '#ff5a9a'; ov(g, 32, 74, 4, 3); }],
  ears: [64, 64, (g) => { for (const x of [22, 42]) { g.fillStyle = '#ffffff'; g.strokeStyle = '#c86a9a'; g.lineWidth = 3; ov(g, x, 32, 9, 28, (x - 32) * 0.03); g.stroke(); g.fillStyle = '#ffa0d0'; ov(g, x, 34, 4, 19, (x - 32) * 0.03); } }],
  spring: [48, 96, (g) => { g.lineCap = g.lineJoin = 'round'; for (const [lw, c] of [[8, '#3a3a48'], [4, '#e8e8f0']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); for (let i = 0; i <= 10; i++) g.lineTo(i % 2 ? 40 : 8, 6 + i * 8.4); g.stroke(); } }],
  leaf: [48, 48, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#1a5a0a'; g.lineWidth = 3; g.beginPath(); g.moveTo(4, 44); g.quadraticCurveTo(6, 6, 44, 4); g.quadraticCurveTo(42, 42, 4, 44); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(6, 42); g.lineTo(34, 14); g.stroke(); }],
  star5: [64, 64, (g) => { starP(g, 32, 34, 5, 29, 12); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(60,40,0,0.7)'; g.stroke(); }],
  flower: [64, 64, (g) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.fillStyle = i % 2 ? '#ff3a6a' : '#ffe04a'; ov(g, 32 + Math.cos(a) * 17, 32 + Math.sin(a) * 17, 12, 8, a); } g.fillStyle = '#ffffff'; circ(g, 32, 32, 10); g.fill(); g.fillStyle = '#3ac8ff'; circ(g, 32, 32, 5); g.fill(); }],
  soul: [48, 64, (g) => { const r = g.createRadialGradient(24, 22, 2, 24, 26, 24); r.addColorStop(0, 'rgba(220,255,230,1)'); r.addColorStop(0.6, 'rgba(90,255,140,0.7)'); r.addColorStop(1, 'rgba(40,200,90,0)'); g.fillStyle = r;
    g.beginPath(); g.moveTo(24, 2); g.bezierCurveTo(48, 6, 46, 40, 30, 50); g.quadraticCurveTo(26, 56, 34, 62); g.quadraticCurveTo(16, 60, 18, 48); g.bezierCurveTo(2, 38, 2, 6, 24, 2); g.fill(); g.fillStyle = '#000'; ov(g, 18, 22, 3, 5); ov(g, 30, 22, 3, 5); ov(g, 24, 34, 3, 4); }, 1],
  skhand: [80, 64, (g) => { const c = 'rgba(120,255,190,0.85)'; g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round'; circ(g, 30, 34, 15); g.fill(); g.lineWidth = 8; for (const [y, l] of [[22, 30], [31, 36], [40, 33], [49, 26]]) { g.beginPath(); g.moveTo(36, y); g.lineTo(36 + l, y); g.stroke(); }
    g.beginPath(); g.moveTo(30, 22); g.lineTo(46, 6); g.stroke(); const w = g.createLinearGradient(0, 0, 24, 0); w.addColorStop(0, 'rgba(120,255,190,0)'); w.addColorStop(1, c); g.fillStyle = w; g.fillRect(0, 26, 24, 16); }, 1],
  note: [48, 64, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#1a1030'; g.lineWidth = 3; ov(g, 16, 50, 11, 8, -0.4); g.stroke(); g.fillRect(24, 8, 5, 42); g.strokeRect(24, 8, 5, 42); g.beginPath(); g.moveTo(29, 8); g.quadraticCurveTo(44, 16, 40, 32); g.quadraticCurveTo(38, 22, 29, 20); g.closePath(); g.fill(); g.stroke(); }],
  cursor: [48, 64, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#101018'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(6, 4); g.lineTo(6, 50); g.lineTo(17, 40); g.lineTo(25, 58); g.lineTo(33, 54); g.lineTo(25, 37); g.lineTo(40, 36); g.closePath(); g.fill(); g.stroke(); }],
  redx: [64, 64, (g) => { g.lineCap = 'round'; for (const [lw, c] of [[16, '#2a0008'], [10, '#ff2a3a']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(12, 12); g.lineTo(52, 52); g.moveTo(52, 12); g.lineTo(12, 52); g.stroke(); } }],
  spinner: [64, 64, (g) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.fillStyle = 'rgba(255,255,255,' + (0.25 + i * 0.1) + ')'; circ(g, 32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22, 4 + i * 0.6); g.fill(); } }],
  w_err: win('ERROR', '#7a3aff'), w_404: win('404', '#ff2ad0'), w_nan: win('NaN', '#2a9aff'), w_crash: win('CRASH', '#ff5a2a'),
  crashwin: [160, 112, (g) => { seed = 31; g.fillStyle = '#1a0a2a'; rr(g, 2, 2, 156, 108, 10); g.fill(); g.fillStyle = '#2a1450'; rr(g, 7, 7, 146, 98, 7); g.fill(); g.fillStyle = '#ff2ad0'; rr(g, 7, 7, 146, 22, 7); g.fill(); g.fillRect(7, 19, 146, 10);
    txt(g, 'bug.exe', 44, 18, 13, '#fff', null); txt(g, 'x_x', 80, 56, 34, '#8af8ff', null); txt(g, 'FATAL BUG', 80, 88, 18, '#ffe04a', null); for (let i = 0; i < 6; i++) { g.fillStyle = ['#ff2ad0', '#2af0ff', '#4aff7a'][i % 3]; g.fillRect(sr() * 120 + 10, sr() * 80 + 30, sr() * 30 + 6, 3); } }],
  d0: [32, 48, (g) => txt(g, '0', 16, 25, 40, '#ffffff', null), 1], d1: [32, 48, (g) => txt(g, '1', 16, 25, 40, '#ffffff', null), 1],
  wire: [64, 64, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(8, 18, 36, 36); g.strokeRect(20, 8, 36, 36); g.beginPath(); for (const [x, y] of [[8, 18], [44, 18], [8, 54], [44, 54]]) { g.moveTo(x, y); g.lineTo(x + 12, y - 10); } g.stroke(); }, 1],
  grid: [128, 128, (g) => { const r = g.createRadialGradient(64, 64, 10, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = r; g.lineWidth = 2.5; g.beginPath(); for (let i = 8; i < 128; i += 16) { g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); } g.stroke(); }, 1],
  pixbolt: [64, 64, px(['....YY..', '...YY...', '..YYY...', '.YYYYYY.', '...YYY..', '...YY...', '..YY....', '.YY.....'], { Y: '#ffe04a' })],
  pixstar: [72, 72, px(['....Y....', '....Y....', '...YYY...', 'YYYYYYYYY', '.YYYYYYY.', '..YYYYY..', '..YY.YY..', '.YY...YY.', 'YY.....YY'], { Y: '#ffe86a' })],
  pixcoin: [64, 64, px(['..KKKK..', '.KYYYYK.', 'KYYWYYOK', 'KYYWYYOK', 'KYYWYYOK', 'KYYWYYOK', '.KOOOOK.', '..KKKK..'], { K: '#5a3a00', Y: '#ffd020', W: '#fff8c0', O: '#e09a10' })],
  pixboom: [64, 64, px(['R..R..R.', '.RYYYR..', '..YWWY.R', 'RYWWWWYR', '.YWWWWY.', 'R.YWWY..', '..RYYR.R', '.R..R...'], { R: '#ff3a1a', Y: '#ffb020', W: '#fff6c0' })],
  tangle: [96, 96, (g) => { seed = 11; g.lineCap = 'round'; const pts = []; for (let i = 0; i < 26; i++) { const a = sr() * TAU, r = 14 + sr() * 24; pts.push([48 + Math.cos(a) * r * 1.2, 48 + Math.sin(a) * r * 1.2, 48 + Math.cos(a + 1) * r, 48 + Math.sin(a + 1) * r]); }
    for (const [lw, c] of [[6, 'rgba(40,10,30,0.5)'], [3.5, '#ffffff']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(48, 48); for (const [a, b, x, y] of pts) g.quadraticCurveTo(a, b, x, y); g.stroke(); } }],
  paw: [64, 64, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(90,30,70,0.8)'; g.lineWidth = 3; ov(g, 32, 42, 15, 13); g.stroke(); for (const [x, y] of [[13, 24], [25, 13], [39, 13], [51, 24]]) { ov(g, x, y, 6.5, 8, (x - 32) * 0.03); g.stroke(); } }],
  catface: [80, 72, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#3a1a3a'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(10, 30); g.lineTo(14, 4); g.lineTo(30, 18); g.lineTo(50, 18); g.lineTo(66, 4); g.lineTo(70, 30); g.bezierCurveTo(74, 62, 6, 62, 10, 30); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#3ac85a'; ov(g, 28, 34, 6, 7); ov(g, 52, 34, 6, 7); g.fillStyle = '#101010'; ov(g, 28, 34, 2, 6); ov(g, 52, 34, 2, 6); fillPts(g, [[36, 44], [44, 44], [40, 49]], '#ff8ab0'); g.lineWidth = 2; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(40 + s * 8, 48); g.lineTo(40 + s * 30, 44); g.moveTo(40 + s * 8, 51); g.lineTo(40 + s * 30, 55); } g.stroke(); }],
  catS: [128, 80, (g) => { g.fillStyle = 'rgba(220,190,255,0.9)'; g.beginPath(); g.moveTo(4, 30); g.quadraticCurveTo(20, 20, 30, 34); g.quadraticCurveTo(50, 26, 78, 30); g.lineTo(92, 24); g.lineTo(96, 12); g.lineTo(102, 22); g.lineTo(110, 20); g.lineTo(114, 10); g.lineTo(116, 26); g.quadraticCurveTo(124, 34, 114, 42);
    g.lineTo(96, 46); g.lineTo(122, 60); g.lineTo(118, 64); g.lineTo(88, 52); g.quadraticCurveTo(66, 54, 50, 50); g.lineTo(26, 68); g.lineTo(22, 64); g.lineTo(38, 46); g.quadraticCurveTo(26, 40, 26, 38); g.quadraticCurveTo(18, 30, 6, 36); g.closePath(); g.fill(); g.fillStyle = '#000'; ov(g, 108, 30, 2.5, 3); }, 1],
  bill: [96, 48, (g) => { g.fillStyle = '#5ab84a'; g.strokeStyle = '#1a4a1a'; g.lineWidth = 3; rr(g, 3, 3, 90, 42, 4); g.fill(); g.stroke(); g.strokeStyle = '#a8e898'; g.lineWidth = 2; rr(g, 9, 8, 78, 32, 3); g.stroke(); g.fillStyle = '#a8e898'; circ(g, 48, 24, 12); g.fill(); txt(g, '$', 48, 25, 18, '#1a5a1a', null); }],
  dollar: [48, 64, (g) => txt(g, '$', 24, 34, 56, '#ffd030', '#5a3a00', 6)],
  hoof: [48, 48, (g) => { g.fillStyle = '#4a3020'; for (const s of [-1, 1]) ov(g, 24 + s * 8, 26, 8, 16, s * 0.15); }],
  cowS: [128, 80, (g) => { const c = 'rgba(220,235,255,0.85)'; g.fillStyle = c; rr(g, 24, 22, 70, 34, 12); g.fill(); rr(g, 86, 14, 30, 26, 8); g.fill(); for (const x of [30, 44, 74, 86]) g.fillRect(x, 50, 8, 24); g.fillRect(92, 8, 4, 8); g.fillRect(106, 8, 4, 8);
    g.beginPath(); g.moveTo(24, 28); g.quadraticCurveTo(10, 30, 8, 50); g.lineWidth = 3; g.strokeStyle = c; g.stroke(); g.fillStyle = '#000'; ov(g, 98, 24, 2.5, 3); ov(g, 108, 24, 2.5, 3); ov(g, 50, 34, 9, 7); ov(g, 70, 44, 7, 5); }, 1],
  scribble: [64, 64, (g) => { seed = 3; const p = []; for (let i = 0; i < 30; i++) { const a = i * 2.2 + sr(), r = 6 + sr() * 22; p.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r]); } g.lineCap = g.lineJoin = 'round';
    for (const [lw, c] of [[6, 'rgba(20,20,30,0.6)'], [3, '#ffffff']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(32, 32); for (const [x, y] of p) g.lineTo(x, y); g.stroke(); } }],
  sboom: [128, 128, (g) => { seed = 5; const p = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = i % 2 ? 30 : 58; p.push([64 + Math.cos(a) * r, 64 + Math.sin(a) * r]); } fillPts(g, p, 'rgba(255,255,255,0.92)'); g.strokeStyle = '#2a2a3a'; g.lineWidth = 3; g.lineJoin = 'round'; sketch(g, p, true, 2, 2.5);
    g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(44 + sr() * 40, 44 + sr() * 40); for (let j = 0; j < 4; j++) g.lineTo(44 + sr() * 40, 44 + sr() * 40); g.stroke(); } }],
  dstar: [64, 64, (g) => { seed = 9; const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 12 : 28; p.push([32 + Math.cos(a) * r, 34 + Math.sin(a) * r]); } fillPts(g, p, '#fff6a0'); g.strokeStyle = '#2a2a3a'; g.lineWidth = 2.5; g.lineJoin = 'round'; sketch(g, p, true, 2, 1.8); }],
  dbolt: [48, 80, (g) => { seed = 13; const p = [[30, 2], [8, 42], [24, 42], [14, 78], [42, 30], [26, 30], [36, 2]]; fillPts(g, p, '#fff6a0'); g.strokeStyle = '#2a2a3a'; g.lineWidth = 2.5; g.lineJoin = 'round'; sketch(g, p, true, 2, 1.8); }],
  outline: [128, 96, (g) => { seed = 17; g.fillStyle = 'rgba(255,255,255,0.85)'; ov(g, 64, 56, 58, 16); g.beginPath(); g.ellipse(64, 46, 26, 22, 0, Math.PI, TAU); g.fill(); g.strokeStyle = '#2a2a3a'; g.lineWidth = 3; g.lineCap = 'round';
    sketch(g, elP(64, 56, 58, 16), false, 2, 2); sketch(g, elP(64, 46, 26, 22, Math.PI, TAU), false, 2, 2); for (const x of [34, 64, 94]) sketch(g, elP(x, 58, 5, 4, 0, TAU, 10), false, 1, 1); sketch(g, [[40, 70], [30, 90]], false, 2, 1.5); sketch(g, [[88, 70], [98, 90]], false, 2, 1.5); }],
  smon: [96, 96, (g) => { seed = 21; g.fillStyle = 'rgba(255,255,255,0.9)'; g.strokeStyle = '#2a2a3a'; g.lineWidth = 3; g.lineJoin = g.lineCap = 'round'; ov(g, 48, 52, 32, 30); sketch(g, elP(48, 52, 32, 30), true, 2, 2.5);
    sketch(g, [[24, 28], [16, 8], [34, 24]], false, 2, 1.5); sketch(g, [[72, 28], [80, 8], [62, 24]], false, 2, 1.5); for (const x of [36, 60]) { g.fillStyle = '#fff'; ov(g, x, 44, 8, 8); sketch(g, elP(x, 44, 8, 8, 0, TAU, 12), true, 1, 1); g.fillStyle = '#2a2a3a'; ov(g, x + 2, 46, 3, 3); }
    sketch(g, [[30, 64], [36, 72], [42, 64], [48, 72], [54, 64], [60, 72], [66, 64]], false, 2, 1.2); sketch(g, [[16, 56], [4, 44]], false, 2, 1.5); sketch(g, [[80, 56], [92, 44]], false, 2, 1.5); }],
  page: [64, 80, (g) => { g.fillStyle = '#f2efe6'; g.fillRect(4, 4, 56, 72); g.strokeStyle = '#6a6a6a'; g.lineWidth = 2; g.strokeRect(4, 4, 56, 72); g.fillStyle = '#1a1a1a'; g.fillRect(9, 9, 46, 9); g.fillStyle = '#7a7a7a'; for (let y = 24; y < 72; y += 6) { g.fillRect(9, y, 21, 3); g.fillRect(34, y, 21, 3); } g.fillStyle = '#a8a8a8'; g.fillRect(34, 24, 21, 16); }],
  slashX: [96, 96, (g) => { const sl = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + nx * 7, (y0 + y1) / 2 + ny * 7, x1, y1); g.quadraticCurveTo((x0 + x1) / 2 - nx * 2, (y0 + y1) / 2 - ny * 2, x0, y0); g.fill(); };
    g.fillStyle = '#ffffff'; sl(10, 14, 86, 82); sl(84, 12, 12, 84); sl(26, 8, 92, 60); }, 1],
  arc: [128, 64, (g) => { const r = g.createLinearGradient(0, 0, 128, 0); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(4, 50); g.quadraticCurveTo(64, -14, 124, 50); g.quadraticCurveTo(64, 14, 4, 50); g.fill(); }, 1],
  cracks: [96, 96, (g) => { seed = 29; g.strokeStyle = '#ffffff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 3.5; for (let i = 0; i < 7; i++) { let x = 48, y = 48, a = i / 7 * TAU + sr() * 0.5; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += (sr() - 0.5); const l = 8 + sr() * 6; x += Math.cos(a) * l; y += Math.sin(a) * l; g.lineTo(x, y); } g.stroke(); } }, 1],
  vortex: [96, 96, (g) => { g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineWidth = 5; for (let arm = 0; arm < 3; arm++) { g.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30, a = arm * TAU / 3 + t * 5, r = 4 + t * 40; g.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } g.stroke(); }
    const r = g.createRadialGradient(48, 48, 0, 48, 48, 18); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 96, 96); }, 1],
  portal: [96, 96, (g) => { const r = g.createRadialGradient(48, 48, 18, 48, 48, 46); r.addColorStop(0, 'rgba(255,255,255,0.15)'); r.addColorStop(0.7, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; circ(g, 48, 48, 46); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(48, 48, 24 + k * 4, k, k + 2.2); g.stroke(); } }, 1],
  dark: [64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(8,0,16,1)'); r.addColorStop(0.55, 'rgba(10,0,20,0.85)'); r.addColorStop(1, 'rgba(10,0,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }],
  dfloor: [96, 96, (g) => { const C = ['#ff3a8a', '#3ac8ff', '#ffe04a', '#4aff7a', '#b04aff', '#ff8a2a']; for (let i = 0; i < 9; i++) { g.fillStyle = C[(i * 4) % 6]; g.fillRect(4 + (i % 3) * 30, 4 + ((i / 3) | 0) * 30, 27, 27); } }, 1],
  swave: [64, 64, (g) => { g.strokeStyle = '#ffffff'; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.lineWidth = 5 - i; g.beginPath(); g.arc(8, 32, 14 + i * 14, -0.8, 0.8); g.stroke(); } }, 1],
  zap: [64, 64, (g) => { starP(g, 32, 32, 9, 30, 11, 0.2); g.fillStyle = '#fff3a0'; g.fill(); starP(g, 32, 32, 9, 16, 7); g.fillStyle = '#ffffff'; g.fill(); }, 1],
};

// ---- shared bits of the shows ----
const TR = (f, every) => Object.assign(f, { every }); /* a round's trail drawn by a function, every so often (seconds) */
const right = (G) => { const h = G.head(); return h.set(h.z, 0, -h.x); }; /* the aircraft's right */
const camR = (G) => { const v = G.muz().set(1, 0, 0); return G.env.cam ? v.applyQuaternion(G.env.cam.quaternion) : v; }; /* right across the screen */
const near = (G, P, r, up = 0.5) => P.clone().add(P.clone().set(G.rnd(-r, r), G.rnd(-up, up), G.rnd(-r, r)));
// a picture turned to the way d goes on the screen (mirrored, never upside down, going left)
const faceO = (G, d, o = {}) => { const q = G.scr(d), l = Math.cos(q) < 0; return Object.assign(o, { rz: l ? q + Math.PI : q, sx: (o.sx || 1) * (l ? -1 : 1) }); };
// a spent shell case thrown out of the gun's side
const casing = (G, s = 0.26, m = 'casing') => { const r = right(G), h = G.head(); G.mdl(m, G.muz(), s, 0.75, { v: [r.x * 2.4 - h.x * 1.2 + G.rnd(-0.4, 0.4), G.rnd(1.8, 2.8), r.z * 2.4 - h.z * 1.2 + G.rnd(-0.4, 0.4)], grav: 13, spin3: [G.rnd(9, 15), G.rnd(-5, 5), 0], inT: 0 }); };
// little pictures circling round P (ghosts, dizzy stars); close: they spiral in
const swirl = (G, P, key, n, r, s, life, spd, o = {}) => { const t0 = G.clock, c = P.clone(); for (let i = 0; i < n; i++) { const a0 = i / n * TAU, V = P.clone();
  G.pic(key, () => { const k = (G.clock - t0) / life, t = (G.clock - t0) * spd + a0, q = r * (o.close ? 1 - 0.75 * k : 1); return V.set(c.x + Math.cos(t) * q, c.y + 0.25 + Math.sin(t * 2) * 0.15, c.z + Math.sin(t) * q); }, s, life, Object.assign({ pop: true, inT: 0.12 }, o)); } };
// thorny vines reaching out of P
const tendrils = (G, P, n, c, len = 1.1) => { for (let i = 0; i < G.n(n); i++) { const a = Math.random() * TAU, e = Math.random() * 1.4 - 0.7, E = P.clone().add(P.clone().set(Math.cos(a) * len, e * len, Math.sin(a) * len)), w = Math.random() * 6;
  G.chain(P, E, 0.15, { k: 'ink', n: 6, c, s: 0.06, prog: true, life: 0.55, keep: true, off: (u) => [Math.sin(u * 7 + w) * 0.18, 0] }); G.mdl('thorn', E, 0.35, 0.55, { dir: E.clone().sub(P).normalize() }); } };
// a little mushroom of flame: a stem, a cap, smoke and embers
const mushroom = (G, P, s) => { G.dot(P, 0xffd060, s * 1.2, 0.1); G.puff(P, 0xff8a20, s * 0.45, 0.45, { v: [0, s * 1.6, 0], drag: 3, grow: 0.6 });
  G.later(0.1, () => { const Q = P.clone(); Q.y += s * 0.5; G.puff(Q, 0xffa030, s * 0.8, 0.55, { grow: 0.9, v: [0, 0.6, 0] }); G.puff(Q, 0x4a3a30, s * 0.7, 0.8, { grow: 1.2, v: [0, 0.9, 0], a: 0.6 }); });
  G.burst(P, Math.round(4 + s * 4), [0xffb040, 0xff6a10, 0xffe080], { sp: 3 * s, up: 1.5, grav: 4, life: 0.7, s: 0.09 }); };
// two little planets fly in from the sides and crash together over P
const collide = (G, P, s = 1) => { const r = right(G); for (const k of [-1, 1]) { const A = P.clone().addScaledVector(r, 1.6 * k * s); A.y += 0.3; G.fly({ m: 'planet', s: 0.45 * s, c: k > 0 ? 0x8ac8ff : 0xff9a7a, spin: [0, 8, 0] }, A, () => P, 0.22); }
  G.later(0.22, () => { G.dot(P, 0xffffff, 1.6 * s, 0.12); G.ring(P, 0xffd08a, 0.3, 2 * s, 0.4); G.burst(P, Math.round(10 * s), [0xb04aff, 0xff8a2a, 0xffffff], { k: 'mdl:chunk', tint: true, sp: 5, grav: 6, life: 0.7, s: 0.16 }); }); };
// glitchy bars across the screen at P
const bars = (G, P) => { const r = camR(G); for (let i = 0; i < 3; i++) { const y = G.rnd(-0.45, 0.45), A = P.clone().addScaledVector(r, -G.rnd(0.3, 0.9)), B = P.clone().addScaledVector(r, G.rnd(0.3, 0.9)); A.y += y; B.y += y; G.line(A, B, G.pick([0xff2ad0, 0x2af0ff, 0x4aff7a]), 0.07, 0.12, { flick: true }); } };
const fountain = (G, P, n) => G.burst(P, n, 0xffffff, { k: 'pic:bill', sp: 1.5, up: 5, grav: 7, drag: 0.5, life: 1.2, s: 0.32 });
// the dance floor keeps time: 120 beats a minute
const beat = (G) => 1 + 0.35 * Math.pow(Math.max(0, Math.cos(G.clock * Math.PI * 4)), 4);
// the Bitcopter's combo count (words only: no points)
let cN = 0, cT = -9; const combo = (G, P) => { if (G.clock - cT > 0.8) cN = 0; cT = G.clock; cN++; if (cN % 8 === 0) G.word(P, 'COMBO x' + Math.min(5, cN / 8 + 1), '#ffd020', '#1a2a8a', 0.45); };
const puffs = (G, P, n, cs, s, life, sp = 1, o = {}) => { for (let i = 0; i < G.n(n); i++) G.puff(P, G.pick(cs), s, life, Object.assign({ v: [G.rnd(-sp, sp), G.rnd(0.2, 1) * sp, G.rnd(-sp, sp)], grow: 1.4, drag: 1.8, a: 0.7 }, o)); };
const rnd = (a, b) => a + Math.random() * (b - a);

// ==== THE BOMBERS ====
const BOMBER = {
  plain: { p: { m: 'streak', s: 0.5, len: 2.6, c: [0xffd060, 0xff8a30], glow: [0xffa040, 1.3] }, v: 62, l: 0xffa040,
    m: (G, a, d, n, big) => { G.flash(n % 2 ? 0xffd860 : 0xff8a30, big ? 1.2 : 0.8, 0.06); G.star(G.muz(), 0xfff2b0, big ? 0.9 : 0.6, 0.05, { spin: 0 }); if (n % 3 === 0) G.puff(G.muz(), 0xa0a0a0, 0.3, 0.6, { v: [rnd(-0.3, 0.3), 0.7, rnd(-0.3, 0.3)], grow: 1.6, a: 0.45 }); casing(G); },
    line: (G, a, e, T, n) => G.line(a, e, n % 2 ? 0xffe08a : 0xff9a40, 0.055, 0.09, { flick: true }),
    h: (G, P, d, n, big) => { G.dot(P, 0xffc060, big ? 1.3 : 0.8, 0.08); G.burst(P, big ? 10 : 6, [0xffe08a, 0xffb040, 0xffffff], { sp: 6, life: 0.32, s: 0.14, dir: d.clone().negate(), bias: 0.9, grav: 9 }); if (n % 3 === 0) G.puff(P, 0x6a6a6a, 0.45, 0.6, { v: [0, 0.9, 0], grow: 1.3, a: 0.55 }); } },
  /* the Stone Age's own bomber and heli (their DEFAULT look): sling stones; Mars: short orange bolts (air/craft.js eraCraft) */
  stone: { p: { m: 'chunk', s: 0.45, spin: [9, 6, 0], c: [0x9a8a78, 0x8a7a6a, 0xa89880] }, v: 44, l: 0xc8a070,
    m: (G, a, d, n, big) => { if (n % 2 === 0) G.puff(G.muz(), 0xb8a888, 0.22, 0.35, { v: [d.x * 1.5, d.y * 1.5 + 0.3, d.z * 1.5], grow: 1.3, a: 0.45 }); },
    h: (G, P, d, n, big) => { G.burst(P, big ? 9 : 5, [0x8a7a6a, 0xa08a70, 0xc8b090], { sp: 4, life: 0.45, s: 0.13, grav: 10, up: 1.5 }); if (n % 2) G.puff(P, 0xb8a888, 0.4, 0.6, { v: [0, 0.8, 0], grow: 1.4, a: 0.5 }); } },
  mars: { p: { m: 'streak', s: 0.36, len: 1.6, c: [0xff5a1a, 0xff8a3a], glow: [0xff5a1a, 1.4] }, v: 70, l: 0xff5a1a,
    m: (G, a, d, n, big) => G.flash(0xff6a2a, big ? 1 : 0.7, 0.05),
    line: (G, a, e, T, n) => G.line(a, e, 0xff6a2a, 0.04, 0.07, { flick: true }),
    h: (G, P, d, n, big) => { G.dot(P, 0xff8a3a, big ? 1.1 : 0.7, 0.08); G.burst(P, big ? 8 : 4, [0xffb060, 0xff5a1a, 0xffffff], { sp: 5, life: 0.25, s: 0.11, dir: d.clone().negate(), bias: 0.9, grav: 6 }); } },
  poo: { p: { m: 'glob', s: 0.62, wob: [0.2, 24], spin: [4, 3, 0], tr: TR((G, P) => { G.puff(P.clone(), G.pick([0x8aa83a, 0x6f8f2a, 0xa0b84a]), 0.3, 0.55, { v: [rnd(-0.3, 0.3), 0.5, rnd(-0.3, 0.3)], grow: 1.2, a: 0.55 }); if (Math.random() < 0.3) G.pic('bubble', P.clone(), 0.2, 0.5, { c: 0xd8f0a0, v: [rnd(-0.4, 0.4), 0.9, rnd(-0.4, 0.4)] }); }, 0.035) },
    v: 40, l: 0x9acb3a, w: [['PEW!', '#c8f04a', '#3a4a10'], ['GROSS!', '#c8f04a', '#6a3a10']], wp: 0.1,
    m: (G, a, d, n, big) => { G.flash(0x9acb3a, big ? 1 : 0.7, 0.07); G.puff(G.muz(), 0x7a9a2a, 0.3, 0.35, { v: [d.x * 2, d.y * 2 + 0.3, d.z * 2], grow: 1 }); },
    h: (G, P, d, n, big) => { G.pic('splat', P, big ? 1.3 : 0.9, 0.5, { c: 0x7a8a2a, pop: true, inT: 0.08, rz: rnd(0, 6) }); G.burst(P, big ? 9 : 5, [0x5a6a1a, 0x8a7a2a, 0x9ab03a], { sp: 3.5, life: 0.55, s: 0.16, grav: 9, up: 1 }); if (n % 2) G.pic('stink', P, 0.55, 0.8, { c: 0xb0e050, v: [0, 1.1, 0], inT: 0.15 }); },
    k: (G, P) => { puffs(G, P, 6, [0x8aa83a, 0x6f8f2a, 0xb0c050], 0.7, 1.3, 1, { grow: 1.6, drag: 1.5 }); for (let i = 0; i < 3; i++) G.pic('stink', P, 0.8, 1.2, { c: 0xc8f050, v: [rnd(-0.6, 0.6), 1.3, rnd(-0.6, 0.6)], inT: 0.2 }); G.pic('splat', P, 1.9, 0.8, { c: 0x6a7a20, pop: true }); G.word(P, 'GROSS!', '#c8f04a', '#6a3a10'); } },
  halloween: { p: { m: 'pumpkin', s: 0.62, spin: [0, 0, 7], glow: [0xff8a20, 1.5], tr: { k: 'flame', c: [0xff8a20, 0xffc040], s: 0.18, life: 0.22, every: 0.04 } }, v: 42, l: 0xff8a20, w: [['BOO!', '#ff9a2a', '#2a0a3a']],
    m: (G, a, d, n, big) => { G.flash(0xff8a20, big ? 1.1 : 0.75, 0.07); G.burst(G.muz(), 2, 0xffd060, { sp: 3, life: 0.2, s: 0.1, dir: d, bias: 1.5 }); if (n % 6 === 0) G.mpic('ghostface', 0.6, 0.35, { c: 0xe8f0ff, a: 0.8 }); },
    h: (G, P, d, n, big) => { G.burst(P, big ? 8 : 5, 0xff7a12, { k: 'mdl:chunk', tint: true, sp: 4, life: 0.5, s: 0.16, grav: 10 }); G.burst(P, big ? 8 : 5, 0xfff2c8, { sp: 3, life: 0.45, s: 0.08, grav: 8, up: 1 }); G.burst(P, 4, [0xffb040, 0xff5a10], { k: 'star', sp: 5, life: 0.25, s: 0.25 }); if (n % 3 === 0) G.pic('ghostface', P, 0.6, 0.8, { c: 0xe8f0ff, v: [0, 1.4, 0], a: 0.85, inT: 0.12 }); },
    k: (G, P) => { G.pic('ghostface', P, 1.4, 1.1, { v: [0, 1.6, 0], pop: true, inT: 0.15, sq: [0.12, 10] }); G.burst(P, 14, 0xff7a12, { k: 'mdl:chunk', tint: true, sp: 6, life: 0.7, s: 0.22, grav: 10 }); G.ring(P, 0xff8a20, 0.3, 2.2, 0.4); G.word(P, 'BOO!', '#ff9a2a', '#2a0a3a'); } },
  christmas: { p: { m: 'icecr', s: 0.6, spin: [6, 9, 4], glow: [0x9fdfff, 1.3], tr: { k: 'pic:flake', c: 0xe8f8ff, s: 0.2, life: 0.45, v: 0.35, every: 0.04 } }, v: 44, l: 0x9fdfff, w: [['FREEZE!', '#bff0ff', '#1a4a8a']],
    m: (G, a, d, n, big) => { G.flash(0xbff0ff, big ? 1 : 0.7, 0.07); G.puff(G.muz(), 0xe8f8ff, 0.25, 0.4, { v: [d.x * 1.5, 0.3, d.z * 1.5], a: 0.6 }); },
    line: (G, a, e) => G.line(a, e, 0xbff0ff, 0.035, 0.12),
    h: (G, P, d, n, big) => { for (let i = 0; i < (big ? 5 : 3); i++) G.mdl('icespike', P, rnd(0.35, 0.6) * (big ? 1.3 : 1), 0.35, { dir: P.clone().set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize(), inT: 0.12, pop: true, shrink: 0.01 });
      G.later(0.3, () => G.burst(P, big ? 8 : 5, 0xdff6ff, { k: 'mdl:shard', sp: 4.5, grav: 10, life: 0.5, s: 0.2 })); G.puff(P, 0xe8f8ff, 0.5, 0.5, { grow: 1, a: 0.6 }); },
    k: (G, P) => { G.mdl('iceblk', P, 2.2, 0.7, { inT: 0.15, pop: true, shrink: 0.01, spin3: [0, 0.6, 0] }); G.later(0.55, () => { G.burst(P, 16, 0xdff6ff, { k: 'mdl:shard', sp: 7, grav: 9, life: 0.8, s: 0.3 }); G.burst(P, 10, 0xffffff, { k: 'pic:flake', sp: 4, life: 0.8, s: 0.3 }); G.ring(P, 0xbff0ff, 0.4, 2.6, 0.45); }); G.word(P, 'FREEZE!', '#bff0ff', '#1a4a8a'); } },
  fire: { p: { m: 'fireball', s: 0.6, spin: [0, 0, 10], glow: [0xff6a10, 1.8], tr: TR((G, P) => { G.K.flame(P.x, P.z, 0.55, G.pick([0xff8a20, 0xffc040, 0xff5a10]), 0.25, { y: P.y - 0.2, w: 0.3 }); if (Math.random() < 0.45) G.puff(P.clone(), 0x3a3030, 0.25, 0.6, { v: [rnd(-0.2, 0.2), 0.7, rnd(-0.2, 0.2)], grow: 1.4, a: 0.5 }); }, 0.035) },
    v: 40, l: 0xff6a10, w: [['WHOOSH!', '#ffb030', '#8a1a00']],
    m: (G, a, d, n, big) => { const M = G.muz(); G.flash(0xff7a20, big ? 1.2 : 0.8, 0.07); G.K.flame(M.x, M.z, 0.6, 0xffa030, 0.12, { y: M.y - 0.2, w: 0.35 }); },
    h: (G, P, d, n, big) => mushroom(G, P, big ? 1.3 : 0.8),
    k: (G, P) => { mushroom(G, P, 2); G.ring(P, 0xff8a20, 0.3, 2.6, 0.45); G.hring(P, 0xff6a10, 0.3, 2.4, 0.5); G.word(P, 'WHOOSH!', '#ffb030', '#8a1a00'); } },
  shark: { p: { m: 'shark', s: 0.8, wig: [0.25, 22], tr: TR((G, P) => { if (Math.random() < 0.5) G.pic('wave', P.clone(), 0.35, 0.4, { a: 0.85, inT: 0.08 }); G.dot(P.clone(), 0x9ae0ff, 0.12, 0.35, { v: [rnd(-0.5, 0.5), rnd(0, 0.6), rnd(-0.5, 0.5)], grav: 5 }); }, 0.035) },
    v: 38, l: 0x3ac8ff, w: [['CHOMP!', '#8ae0ff', '#0a2a6a'], ['SPLASH!', '#8ae0ff', '#0a2a6a']], wp: 0.1,
    m: (G, a, d, n, big) => { G.flash(0x6ac8ff, big ? 1 : 0.7, 0.07); G.burst(G.muz(), 3, 0xbff0ff, { sp: 3, life: 0.3, s: 0.1, dir: d, bias: 1.4, grav: 6 }); },
    h: (G, P, d, n, big) => { G.pic('bite', P, big ? 1.1 : 0.8, 0.3, { pop: true, inT: 0.06, sq: [0.35, 40] }); G.burst(P, big ? 10 : 6, [0x6ac8ff, 0xffffff, 0x3a9aff], { sp: 4, up: 2, grav: 10, life: 0.55, s: 0.14 }); G.ring(P, 0xbff0ff, 0.2, 1, 0.25); },
    k: (G, P) => { G.pic('bite', P, 1.8, 0.5, { pop: true, inT: 0.08, sq: [0.4, 30] }); G.burst(P, 18, [0x6ac8ff, 0xffffff, 0x3a9aff], { sp: 6, up: 3, grav: 10, life: 0.8, s: 0.2 }); G.hring(P, 0x8ae0ff, 0.4, 2.6, 0.5); G.word(P, 'CHOMP!', '#8ae0ff', '#0a2a6a'); } },
  easter: { p: { m: 'egg', s: 0.55, c: PAST, spin: [0, 0, 8], wob: [0.08, 16] }, v: 40, l: 0xffb0d8, w: [['BOING!', '#ffd0f0', '#8a2a6a']],
    m: (G, a, d, n) => G.flash(PAST[n % PAST.length], 0.65, 0.07),
    h: (G, P, d, n, big) => { G.burst(P, 4, PAST[n % PAST.length], { k: 'mdl:eshell', tint: true, sp: 3.5, grav: 9, life: 0.5, s: 0.22 }); G.burst(P, big ? 14 : 8, PAST.concat([0xffffff]), { k: 'cube', sp: 3.5, up: 1.5, grav: 4, drag: 1.5, life: 0.7, s: 0.09 });
      if (n % 3 === 0) G.pic('bunnyS', P, 0.6, 0.6, { v: [0, 1.2, 0], pop: true, inT: 0.1 }); else if (n % 5 === 1) G.pic('spring', P, 0.55, 0.45, { sq: [0.35, 30], pop: true }); },
    k: (G, P) => { G.pic('bunnyS', P, 1.5, 1, { v: [0, 1.2, 0], pop: true, inT: 0.15, sq: [0.12, 12] }); G.burst(P, 22, PAST.concat([0xffffff]), { k: 'cube', sp: 5, up: 3, grav: 6, drag: 1, life: 1, s: 0.12 }); G.burst(P, 6, PAST, { k: 'mdl:eshell', tint: true, sp: 5, grav: 9, life: 0.7, s: 0.3 }); G.word(P, 'BOING!', '#ffd0f0', '#8a2a6a'); } },
  acid: { p: { m: 'acid', s: 0.6, wob: [0.25, 30], spin: [3, 5, 0], glow: [0x7aff2a, 1.5], tr: TR((G, P) => { G.dot(P.clone(), 0x9aff3a, 0.14, 0.5, { v: [rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4)], grav: 9 }); if (Math.random() < 0.3) G.pic('bubble', P.clone(), 0.18, 0.4, { c: 0xc8ff8a, v: [0, 0.8, 0] }); }, 0.035) },
    v: 38, l: 0x7aff2a, w: [['SIZZLE!', '#c8ff5a', '#1a4a0a']],
    m: (G) => G.flash(0x9aff3a, 0.7, 0.07),
    // half way it splits: two little drops peel off and fly on beside it
    line: (G, a, e, T) => G.later(T * 0.45, () => { const M = a.clone().lerp(e(), 0.45); for (const s of [-1, 1]) { const off = M.clone().sub(a).cross(M.clone().set(0, 1, 0)).normalize().multiplyScalar(0.35 * s); G.fly({ m: 'acid', s: 0.28, wob: [0.3, 40] }, M, () => e().clone().add(off), T * 0.55); } }),
    h: (G, P, d, n, big) => { G.puff(P, 0x9aff3a, 0.45, 0.7, { v: [0, 1, 0], grow: 1.4, a: 0.5 }); G.burst(P, big ? 7 : 4, 0xc8ff8a, { k: 'pic:bubble', sp: 2, up: 1, life: 0.5, s: 0.16 }); G.burst(P, big ? 8 : 5, [0x7aff2a, 0xd8ff6a], { sp: 3, up: 3, grav: 10, life: 0.6, s: 0.12 }); },
    // the target melts down to a dark shape in green steam (only for a moment: its own fall takes over)
    k: (G, P, d, obj) => { G.morph(obj, 0.6, (o, k, s0) => o.scale.set(s0.x * (1 - 0.35 * k), s0.y * (1 - 0.7 * k), s0.z * (1 - 0.35 * k))); G.pic('dark', P, 1.6, 0.8, { a: 0.7, inT: 0.2 }); for (let i = 0; i < 6; i++) G.puff(P, G.pick([0x7aff2a, 0x4a8a2a, 0xc8ff8a]), 0.6, 1.2, { v: [rnd(-0.6, 0.6), rnd(0.8, 1.6), rnd(-0.6, 0.6)], grow: 1.5, a: 0.6, drag: 1 }); G.burst(P, 12, [0x7aff2a, 0xd8ff6a], { sp: 4, up: 4, grav: 10, life: 0.8, s: 0.16 }); G.word(P, 'SIZZLE!', '#c8ff5a', '#1a4a0a'); } },
  july4: { p: { m: 'fwball', s: 0.38, c: RWB, glow: [0xfff0d0, 1.2], tr: TR((G, P, d, it) => G.star(P.clone(), it.c, 0.22, 0.3, { v: [rnd(-0.5, 0.5), rnd(-0.5, 0.2), rnd(-0.5, 0.5)] }), 0.03) }, v: 42, l: 0xffffff, w: [['BOOM!', '#ffffff', '#c8102e']],
    m: (G, a, d, n) => G.flash(RWB[n % 3], 0.7, 0.07),
    h: (G, P, d, n, big) => { const c = RWB[n % 3]; G.pic('star5', P, big ? 1.1 : 0.7, 0.4, { c, pop: true, inT: 0.08, spin: 2 }); G.burst(P, big ? 12 : 7, c, { k: 'star', sp: 5, drag: 2.5, grav: 2, life: 0.6, s: 0.22 }); G.ring(P, c, 0.2, 1.2, 0.3); },
    k: (G, P) => { for (let i = 0; i < 3; i++) G.later(i * 0.12, () => { const Q = near(G, P, 0.8, 0.4); G.pic('star5', Q, 1.3, 0.5, { c: RWB[i], pop: true, spin: 2 }); G.burst(Q, 12, RWB[i], { k: 'star', sp: 6, drag: 2, grav: 2, life: 0.8, s: 0.25 }); }); G.word(P, 'BOOM!', '#ffffff', '#c8102e'); } },
  clown: { p: { m: 'pie', s: 0.62, spin: [0, 0, 9], wob: [0.15, 18] }, v: 38, l: 0xff6ab0, w: [['SPLAT!', '#ffffff', '#ff2a6a'], ['HONK!', '#ffe04a', '#ff2a6a']], wp: 0.1,
    m: (G) => G.flash(0xffe0f0, 0.65, 0.07),
    h: (G, P, d, n, big) => { G.pic('splat', P, big ? 1.4 : 1, 0.55, { c: 0xfff8f0, pop: true, inT: 0.07, rz: rnd(0, 6) }); G.burst(P, big ? 10 : 6, [0xffffff, 0xffd0e0, 0xff2040], { sp: 3.5, up: 1, grav: 9, life: 0.55, s: 0.13 }); if (n % 3 === 0) G.mdl('tin', P, 0.5, 0.9, { v: [rnd(-1, 1), 1.5, rnd(-1, 1)], grav: 10, spin3: [8, 2, 5] }); },
    k: (G, P) => { G.pic('splat', P, 2.2, 0.8, { c: 0xfff8f0, pop: true, inT: 0.1 }); G.burst(P, 16, [0xffffff, 0xffd0e0], { sp: 5, up: 2, grav: 8, life: 0.8, s: 0.18 }); G.word(P, 'SPLAT!', '#ffffff', '#ff2a6a'); } },
  zombie: { p: { m: 'skull', s: 0.6, wob: [0.08, 30], glow: [0x4aff6a, 1.6], tr: TR((G, P) => { G.K.flame(P.x, P.z, 0.5, G.pick([0x4aff6a, 0x9aff4a]), 0.22, { y: P.y - 0.2, w: 0.3 }); if (Math.random() < 0.35) G.puff(P.clone(), 0x8ab09a, 0.25, 0.6, { v: [0, 0.3, 0], grow: 1.2, a: 0.4 }); }, 0.035) },
    v: 40, l: 0x4aff6a, w: [['BRAINS!', '#9aff6a', '#1a3a1a']],
    m: (G, a, d, n, big) => G.flash(0x4aff6a, big ? 1 : 0.7, 0.07),
    h: (G, P, d, n, big) => { G.burst(P, big ? 6 : 3, 0xf4f0e0, { k: 'mdl:bone', sp: 4, grav: 10, life: 0.55, s: 0.18 }); G.puff(P, 0x8ab09a, 0.5, 0.7, { grow: 1.3, a: 0.5 }); if (n % 2) G.pic('soul', P, 0.55, 0.9, { v: [rnd(-0.3, 0.3), 1.5, rnd(-0.3, 0.3)], inT: 0.12, sq: [0.15, 12] }); G.burst(P, 4, 0x4aff6a, { k: 'star', sp: 4, life: 0.25, s: 0.2 }); },
    k: (G, P) => { for (let i = 0; i < 4; i++) G.pic('soul', P, 0.8, 1.3, { v: [rnd(-1, 1), rnd(1.2, 2), rnd(-1, 1)], inT: 0.15, sq: [0.15, 10] }); G.burst(P, 10, 0xf4f0e0, { k: 'mdl:bone', sp: 6, grav: 10, life: 0.8, s: 0.24 }); G.ring(P, 0x4aff6a, 0.3, 2.2, 0.45); G.word(P, 'BRAINS!', '#9aff6a', '#1a3a1a'); } },
  // screaming ghosts drawn out along their flight, with faded copies trailing behind, that swirl round what they hit
  ghost: { p: { pic: 'ghost', s: 0.75, len: 1.5, face: true, tr: TR((G, P, d, it) => G.pic('ghost', P.clone(), it.s, 0.2, { a: 0.35, rz: it.rz, sx: Math.sign(it.sx || 1) * 1.5, inT: 0, fade: 1 }), 0.05) }, v: 36, l: 0xb0c8ff, w: [['BOO!', '#e8f0ff', '#3a2a6a']],
    m: (G, a, d, n, big) => { G.flash(0xd8e0ff, 0.6, 0.08); if (big) G.mpic('ghostface', 0.6, 0.3, { a: 0.8 }); },
    h: (G, P, d, n, big) => { swirl(G, P, 'ghost', big ? 3 : 2, 0.7, 0.35, 0.5, 9, { a: 0.7, close: true }); G.puff(P, 0xd8e0ff, 0.4, 0.4, { a: 0.4, grow: 1 }); },
    k: (G, P) => { swirl(G, P, 'ghost', 5, 1.2, 0.5, 0.9, 7, { a: 0.8, close: true }); G.ring(P, 0xc8d8ff, 0.3, 2.2, 0.5); G.word(P, 'BOO!', '#e8f0ff', '#3a2a6a'); } },
  mallow: { p: [{ m: 'choc', s: 0.55, spin: [7, 4, 0] }, { m: 'cracker', s: 0.55, spin: [0, 8, 6] }, { m: 'mallow', s: 0.5, spin: [5, 0, 0], glow: [0xff9a3a, 1.2], tr: { k: 'flame', c: [0xff9a3a, 0xffc860], s: 0.14, life: 0.2, every: 0.04 } }], v: 40, l: 0xffa04a, w: [['GOOEY!', '#fff0d8', '#6a3a1a']],
    m: (G, a, d, n) => G.flash([0x8a5a3a, 0xe8b070, 0xffa04a][(n - 1) % 3], 0.65, 0.07),
    h: (G, P, d, n, big) => { const t = (n - 1) % 3; G.burst(P, big ? 8 : 5, [0xfff8f0, 0xf0e0c8], { sp: 3, grav: 7, drag: 2, life: 0.7, s: 0.16 }); G.burst(P, 4, [0xd89a50, 0x8a5a2a], { sp: 4, grav: 9, life: 0.5, s: 0.08 });
      if (t === 2) G.K.flame(P.x, P.z, 0.55, 0xff9a3a, 0.35, { y: P.y - 0.25, w: 0.3 }); else G.burst(P, 3, t ? 0xd8a060 : 0x5a2a10, { k: 'cube', sp: 3.5, grav: 10, life: 0.5, s: 0.12 }); },
    k: (G, P) => { G.pic('splat', P, 1.9, 0.8, { c: 0xfff0d8, pop: true }); G.K.flame(P.x, P.z, 1.2, 0xff9a3a, 0.6, { y: P.y - 0.4, w: 0.6 }); G.burst(P, 12, [0xfff8f0, 0xd89a50, 0x5a2a10], { sp: 5, grav: 8, life: 0.8, s: 0.18 }); G.word(P, 'GOOEY!', '#fff0d8', '#6a3a1a'); } },
  planet: { p: [{ m: 'planet', s: 0.6, c: [0xffc880, 0x8ac8ff, 0xff9a7a], spin: [0, 6, 0], tr: { k: 'flame', c: [0xff8a20, 0xffc040], s: 0.16, life: 0.25, every: 0.04 } },
    { m: 'meteor', s: 0.5, spin: [6, 7, 0], glow: [0xff6a20, 1.3], tr: TR((G, P) => { G.K.flame(P.x, P.z, 0.5, 0xff7a20, 0.22, { y: P.y - 0.2, w: 0.3 }); G.puff(P.clone(), 0x8a6a8a, 0.2, 0.5, { a: 0.4, grow: 1 }); }, 0.035) }], v: 40, l: 0xb07aff, w: [['KABLAM!', '#ffd08a', '#3a1a6a']],
    m: (G, a, d, n, big) => G.flash(n % 2 ? 0xff9a4a : 0xb07aff, big ? 1 : 0.7, 0.07),
    h: (G, P, d, n, big) => { G.hring(P, 0xb07aff, 0.2, big ? 2 : 1.3, 0.35); G.ring(P, 0xffd08a, 0.2, big ? 1.4 : 0.9, 0.25); G.burst(P, big ? 8 : 5, [0xffffff, 0xffe08a, 0xb07aff], { k: 'star', sp: 4, drag: 1.5, life: 0.5, s: 0.18 }); G.puff(P, 0x8a6a9a, 0.4, 0.6, { grow: 1.2, a: 0.5 }); },
    k: (G, P) => { G.hring(P, 0xb07aff, 0.3, 3.2, 0.6); G.ring(P, 0xffd08a, 0.3, 2.6, 0.45); G.burst(P, 16, [0xffffff, 0xffe08a, 0xb07aff], { k: 'star', sp: 6, drag: 1, life: 0.9, s: 0.28 }); G.word(P, 'KABLAM!', '#ffd08a', '#3a1a6a'); } },
  // into a portal at the gun, out of another part way along (just a look: the round goes where it always went)
  wormhole: { p: { m: 'orb', s: 0.36, c: [0x2af0ff, 0xff2ad0], glow: [0xffffff, 1.3], hide: [0.1, 0.45] }, v: 40, l: 0xff2ad0, w: [['WARPED!', '#8af8ff', '#6a0a5a']],
    m: (G, a, d, n) => G.flash(n % 2 ? 0xff2ad0 : 0x2af0ff, 0.6, 0.06),
    line: (G, a, e, T, n) => { const E = e(), c1 = n % 2 ? 0xff2ad0 : 0x2af0ff, c2 = n % 2 ? 0x2af0ff : 0xff2ad0, X = a.clone().lerp(E, 0.45); G.pic('portal', a.clone().lerp(E, 0.1), 0.7, T * 0.6 + 0.12, { c: c1, spin: 9, pop: true, inT: 0.05 });
      G.later(T * 0.3, () => G.pic('portal', X, 0.7, T * 0.5 + 0.15, { c: c2, spin: -9, pop: true, inT: 0.05 })); G.later(T * 0.45, () => G.line(X, e, c2, 0.04, T * 0.6 + 0.05, { grow: T * 0.55 })); },
    h: (G, P, d, n, big) => { const c = n % 2 ? 0x2af0ff : 0xff2ad0; G.ring(P, c, big ? 1.6 : 1.1, 0.05, 0.28); G.later(0.08, () => G.ring(P, c === 0x2af0ff ? 0xff2ad0 : 0x2af0ff, big ? 1.2 : 0.8, 0.05, 0.22)); G.dot(P, 0xffffff, 0.5, 0.1); },
    k: (G, P) => { for (let i = 0; i < 4; i++) G.later(i * 0.07, () => G.ring(P, i % 2 ? 0x2af0ff : 0xff2ad0, 2.6 - i * 0.3, 0.05, 0.35)); G.burst(P, 14, [0x2af0ff, 0xff2ad0, 0xffffff], { in: true, r: 2.2, life: 0.4, s: 0.16 });
      G.later(0.4, () => { G.dot(P, 0xffffff, 2, 0.15); G.burst(P, 12, [0x2af0ff, 0xff2ad0], { k: 'star', sp: 6, life: 0.5, s: 0.25 }); }); G.word(P, 'WARPED!', '#8af8ff', '#6a0a5a'); } },
  grid: { p: { m: 'cube', s: 0.45, spin: [5, 7, 0], glow: [0x2af0ff, 1.3], tr: { k: 'cube', c: [0x2af0ff, 0x1a8aff], s: 0.1, life: 0.4, v: 0.15, every: 0.05 } }, v: 44, l: 0x2af0ff,
    m: (G) => G.flash(0x2af0ff, 0.6, 0.06),
    line: (G, a, e, T) => G.chain(a, e, T, { k: 'seg', n: 10, gap: 0.45, c: 0x2af0ff, s: 0.035, prog: true, life: 0.3 }),
    h: (G, P, d, n, big) => { G.pic('wire', P, big ? 1.1 : 0.75, 0.3, { c: 0x2af0ff, pop: true, inT: 0.05 }); G.burst(P, big ? 10 : 6, [0x2af0ff, 0x1a8aff, 0xffffff], { k: 'cube', sp: 3.5, grav: 6, life: 0.5, s: 0.11 }); },
    k: (G, P) => { G.pic('grid', P, 2.2, 0.6, { c: 0x2af0ff, inT: 0.1 }); G.burst(P, 26, [0x2af0ff, 0x1a8aff, 0xffffff], { k: 'cube', sp: 4, grav: 7, life: 0.9, s: 0.16 }); if (Math.random() < 0.4) G.word(P, 'DELETED', '#2af0ff', '#05202a'); } },
  void: { p: { m: 'bhole', s: 0.55, spin: [0, 12, 0], tr: TR((G, P) => G.burst(P.clone(), 1, [0xb04aff, 0xffffff], { in: true, r: 0.7, life: 0.2, s: 0.1, keep: true }), 0.04) }, v: 36, l: 0x8a3aff,
    m: (G) => { G.flash(0x8a3aff, 0.6, 0.07); G.mpic('dark', 0.6, 0.1, { a: 0.6 }); },
    h: (G, P, d, n, big) => { G.burst(P, big ? 14 : 9, [0xb04aff, 0xffffff, 0x6a2aff], { in: true, r: big ? 1.8 : 1.3, life: 0.3, s: 0.12 }); G.ring(P, 0x8a3aff, big ? 1.4 : 1, 0.05, 0.3); G.pic('dark', P, big ? 1.4 : 1, 0.35, { a: 0.75, tick: (it, dt, k) => { it.s *= 1 - 0.6 * k; } }); },
    k: (G, P) => { G.pic('dark', P, 2.6, 0.55, { a: 0.85, tick: (it, dt, k) => { it.s *= 1 - 0.8 * k; } }); G.burst(P, 24, [0xb04aff, 0xffffff, 0x6a2aff], { in: true, r: 2.6, life: 0.5, s: 0.16 }); G.later(0.5, () => { G.dot(P, 0xffffff, 2.2, 0.15); G.ring(P, 0xd0a0ff, 0.2, 2.4, 0.4); }); } },
  // little program windows, shaking, with red and blue copies dragging behind (all in the town: the real buttons never glitch)
  glitch: { mix: true, p: ['w_err', 'w_404', 'w_nan', 'w_crash'].map((k) => ({ pic: k, s: 0.6, on: (G, it) => { if (Math.random() < 0.2) it.x += rnd(-0.15, 0.15); },
    tr: TR((G, P) => { for (const c of [0xff2a5a, 0x2af0ff]) G.pic(k, near(G, P, 0.12, 0.06), 0.6, 0.09, { c, a: 0.5, inT: 0, fade: 1 }); }, 0.045) })), v: 36, l: 0xff2ad0, w: [['ERROR!', '#ff4a8a', '#1a0a2a'], ['NaN!', '#8af8ff', '#1a0a2a']],
    m: (G, a, d, n) => G.flash(n % 2 ? 0xff2a5a : 0x2af0ff, 0.6, 0.05),
    h: (G, P, d, n, big) => { G.burst(P, big ? 12 : 7, GLITCH, { k: 'cube', sp: 3, grav: 3, life: 0.45, s: 0.12 }); if (n % 3 === 0) G.pic('redx', P, 0.5, 0.3, { pop: true }); bars(G, P); },
    k: (G, P) => { G.pic('crashwin', P, 1.5, 0.9, { pop: true, inT: 0.08, tick: (it) => { if (Math.random() < 0.3) it.x += rnd(-0.1, 0.1); } }); G.burst(P, 20, GLITCH, { k: 'cube', sp: 4, grav: 4, life: 0.8, s: 0.15 }); bars(G, P); } },
  toon: { p: [{ m: 'anvil', s: 0.55, rock: [0.3, 10] }, { m: 'glove', s: 0.55, spin: [0, 0, 4] }, { m: 'hammer', s: 0.55, spin: [12, 0, 0] }, { m: 'bigbullet', s: 0.5 }], v: 38, l: 0xffe04a, w: [['POW!', '#ffe04a', '#ff2a2a'], ['BAM!', '#ffe04a', '#2a4aff'], ['BONK!', '#ffe04a', '#ff2a2a']], wp: 0.16,
    m: (G, a, d, n, big) => { G.flash(0xffffff, big ? 1 : 0.7, 0.06); G.puff(G.muz(), 0xffffff, 0.3, 0.35, { v: [d.x * 2, d.y * 2, d.z * 2], drag: 4 }); },
    h: (G, P, d, n, big) => { G.burst(P, big ? 6 : 4, 0xffe04a, { k: 'pic:star5', sp: 3.5, up: 1, grav: 3, life: 0.5, s: 0.3 }); G.puff(P, 0xffffff, 0.55, 0.5, { grow: 1.1 }); },
    k: (G, P) => { swirl(G, P, 'star5', 5, 0.8, 0.35, 1.1, 8, { c: 0xffe04a }); puffs(G, P, 5, [0xffffff], 0.7, 0.8, 1.5, { grow: 1.2, drag: 2.5, a: 1 }); G.word(P, 'KAPOW!', '#ffe04a', '#ff2a2a'); } },
  noir: { p: { m: 'streak', s: 0.45, len: 2.2, c: 0xf0f0f0, glow: [0xffffff, 1] }, v: 60, l: 0xffffff, w: [['BANG!', '#ffffff', '#141414']],
    m: (G, a, d, n, big) => { G.flash(0xffffff, big ? 1.2 : 0.85, 0.05); G.star(G.muz(), 0xffffff, 0.7, 0.05, { spin: 0 }); if (n % 2) G.puff(G.muz(), 0x9a9a9a, 0.3, 0.7, { v: [rnd(-0.3, 0.3), 0.6, rnd(-0.3, 0.3)], grow: 1.6, a: 0.5 }); casing(G, 0.24, 'casingG'); },
    line: (G, a, e, T, n) => G.line(a, e, n % 2 ? 0xffffff : 0x9a9a9a, 0.05, 0.08),
    h: (G, P, d, n, big) => { G.star(P, 0xffffff, big ? 1.2 : 0.7, 0.08, { spin: 0 }); G.puff(P, 0x8a8a8a, 0.45, 0.7, { v: [0, 0.6, 0], grow: 1.4, a: 0.6 }); G.burst(P, 4, 0xe0e0e0, { sp: 5, life: 0.25, s: 0.1, grav: 8 }); },
    k: (G, P) => { G.dot(P, 0xffffff, 2.4, 0.1); G.ring(P, 0xffffff, 0.3, 2, 0.25); puffs(G, P, 6, [0x6a6a6a, 0x9a9a9a, 0x404040], 0.8, 1.2); G.word(P, 'BANG!', '#ffffff', '#141414'); } },
  slasher: { p: { m: 'cleaver', s: 0.6, spin: [18, 0, 0], tr: TR((G, P) => G.pic('arc', P.clone(), 0.55, 0.15, { c: 0xff2a2a, rz: rnd(0, 6), a: 0.7 }), 0.05) }, v: 40, l: 0xff2a2a, w: [['SLASH!', '#ff3a3a', '#140608']],
    m: (G) => G.flash(0xff3a3a, 0.6, 0.06),
    h: (G, P, d, n, big) => { G.pic('slashX', P, big ? 1.2 : 0.8, 0.4, { c: 0xff2a2a, rz: rnd(-0.4, 0.4), pop: true, inT: 0.05 }); G.puff(P, 0x2a1a1e, 0.45, 0.6, { v: [0, 0.6, 0], grow: 1.3, a: 0.65 }); G.burst(P, big ? 8 : 5, [0xff3a2a, 0xff8a4a], { k: 'star', sp: 5, grav: 6, life: 0.3, s: 0.16 }); },
    k: (G, P) => { G.pic('slashX', P, 2.2, 0.7, { c: 0xff2a2a, pop: true }); G.later(0.1, () => G.pic('slashX', P, 1.8, 0.6, { c: 0xffffff, rz: 0.8, pop: true, a: 0.7 })); puffs(G, P, 4, [0x2a1a1e], 0.8, 1); G.word(P, 'SLASH!', '#ff3a3a', '#140608'); } },
  disco: { p: [{ m: 'mball', s: 0.5, spin: [0, 10, 0], tr: { k: 'star', c: RAIN, s: 0.18, life: 0.3, v: 0.5, every: 0.05 } }, { m: 'orb', s: 0.4, c: RAIN, glow: [0xffffff, 1.2] }], v: 42, l: 0xff4ad0, w: [['GROOVY!', '#ff8ae0', '#2a0a5a']],
    m: (G, a, d, n) => G.flash(RAIN[n % 6], 0.65, 0.06),
    line: (G, a, e, T, n) => G.line(a, e, RAIN[n % 6], 0.05, 0.1),
    h: (G, P, d, n, big) => { const b = beat(G); G.pic('dfloor', P, (big ? 1.3 : 0.85) * b, 0.3, { pop: true, inT: 0.05, rz: rnd(-0.3, 0.3) }); G.ring(P, RAIN[n % 6], 0.2, 1.1 * b, 0.25); },
    k: (G, P) => { G.pic('dfloor', P, 2.4, 0.7, { pop: true, spin: 2 }); G.burst(P, 14, RAIN, { k: 'star', sp: 5, life: 0.6, s: 0.25 }); G.word(P, 'GROOVY!', '#ff8ae0', '#2a0a5a'); } },
  bit: { p: [{ pic: 'pixbolt', s: 0.5 }, { m: 'pblock', s: 0.4, spin: [6, 6, 0] }], v: 44, l: 0xffe04a,
    m: (G) => G.flash(0xffe04a, 0.55, 0.05),
    h: (G, P, d, n, big) => { G.pic('pixboom', P, 0.5, 0.3, { tick: (it, dt, k) => { it.s = (big ? 0.7 : 0.45) * (1 + Math.floor(k * 4) * 0.45); } }); G.burst(P, big ? 5 : 3, 0xffffff, { k: 'pic:pixstar', sp: 3, up: 1, grav: 4, life: 0.5, s: 0.25 }); },
    k: (G, P) => { G.pic('pixboom', P, 1, 0.5, { tick: (it, dt, k) => { it.s = 1 + Math.floor(k * 5) * 0.4; } }); G.burst(P, 10, 0xffffff, { k: 'pic:pixstar', sp: 4, up: 1.5, grav: 4, life: 0.8, s: 0.35 }); G.word(P, 'K.O.!', '#ffe04a', '#2a1a6a'); } },
  cat: { p: { m: 'yarn', s: 0.55, c: YARN, spin: [10, 6, 0] }, v: 38, l: 0xff8ad0, w: [['MEOW!', '#ffc0e8', '#5a1a4a']],
    m: (G, a, d, n) => G.flash(YARN[n % 4], 0.55, 0.06),
    // the ball unwinds as it goes: a strand of its yarn back to the gun
    line: (G, a, e, T, n) => G.chain(a, e, T, { k: 'ink', n: 12, c: YARN[n % 4], s: 0.05, prog: true, life: 0.35, off: (u) => [Math.sin(u * 19) * 0.12, Math.cos(u * 13) * 0.1] }),
    h: (G, P, d, n, big) => { G.pic('tangle', P, big ? 1 : 0.7, 0.5, { c: YARN[n % 4], pop: true, spin: 2 }); for (let i = 0; i < (big ? 3 : 1); i++) G.pic('paw', near(G, P, 0.6, 0.4), 0.3, 0.6, { c: 0xffc0e8, pop: true, rz: rnd(-0.6, 0.6) }); if (n % 4 === 0) G.pic('catface', P, 0.6, 0.7, { v: [0, 1, 0], pop: true, inT: 0.1 }); },
    k: (G, P) => { G.pic('catface', P, 1.5, 1, { v: [0, 0.8, 0], pop: true, inT: 0.15 }); for (let i = 0; i < 6; i++) G.pic('paw', P.clone().add(P.clone().set(Math.cos(i) * 1.1, rnd(-0.3, 0.6), Math.sin(i) * 1.1)), 0.4, 0.9, { c: 0xffc0e8, pop: true, rz: i }); G.burst(P, 6, YARN, { k: 'pic:tangle', sp: 3, grav: 4, life: 0.8, s: 0.4 }); G.word(P, 'MEOW!', '#ffc0e8', '#5a1a4a'); } },
  cash: { p: { m: 'cash', s: 0.55, spin: [0, 0, 8], rock: [0.4, 14], tr: TR((G, P) => { if (Math.random() < 0.4) G.pic('bill', P.clone(), 0.3, 0.6, { v: [rnd(-0.4, 0.4), -0.4, rnd(-0.4, 0.4)], spin: rnd(-4, 4), sq: [0.3, 12] }); }, 0.05) }, v: 40, l: 0xffd030, w: [['$$$!', '#ffe060', '#1a5a1a']],
    m: (G) => G.flash(0xffe060, 0.6, 0.06),
    h: (G, P, d, n, big) => { G.burst(P, big ? 8 : 5, 0xffffff, { k: 'pic:bill', sp: 2.5, up: 1, grav: 2, drag: 1.5, life: 0.9, s: 0.32 }); G.burst(P, 5, [0xffe060, 0xffd030], { k: 'star', sp: 4, life: 0.3, s: 0.18 }); if (n % 3 === 0) G.pic('dollar', P, 0.5, 0.8, { v: [0, 1.3, 0], pop: true }); if (big) fountain(G, P, 8); },
    k: (G, P) => { fountain(G, P, 18); G.pic('dollar', P, 1.2, 1, { v: [0, 1.3, 0], pop: true }); G.burst(P, 10, [0xffe060, 0xffd030], { k: 'star', sp: 5, life: 0.5, s: 0.25 }); G.word(P, '$$$!', '#ffe060', '#1a5a1a'); } },
  duck: { p: { m: 'duck', s: 0.6, rock: [0.35, 14], tr: TR((G, P) => { if (Math.random() < 0.5) G.pic('bubble', P.clone(), 0.2, 0.5, { c: 0xe8f8ff, v: [rnd(-0.4, 0.4), 0.7, rnd(-0.4, 0.4)] }); G.dot(P.clone(), 0x8ad0ff, 0.1, 0.35, { v: [rnd(-0.5, 0.5), 0.3, rnd(-0.5, 0.5)], grav: 6 }); }, 0.04) }, v: 36, l: 0x8ad0ff, w: [['SQUEAK!', '#fff07a', '#1a4a8a']],
    m: (G) => G.flash(0xfff07a, 0.6, 0.06),
    h: (G, P, d, n, big) => { G.mdl('duck', P, 0.65, 0.3, { dir: d, tick: (it, dt, k) => { const q = Math.sin(k * Math.PI); it.sy = 1 - 0.5 * q; it.sx = 1 + 0.35 * q; } }); G.burst(P, big ? 10 : 6, [0x8ad0ff, 0xffffff], { sp: 3.5, up: 2, grav: 10, life: 0.5, s: 0.13 }); G.burst(P, 3, 0xe8f8ff, { k: 'pic:bubble', sp: 2, up: 1, life: 0.5, s: 0.18 }); },
    k: (G, P) => { G.burst(P, 6, 0xffffff, { k: 'mdl:duck', sp: 4, up: 3, grav: 9, life: 0.9, s: 0.3 }); G.burst(P, 16, [0x8ad0ff, 0xffffff], { sp: 5, up: 3, grav: 10, life: 0.7, s: 0.16 }); G.burst(P, 8, 0xe8f8ff, { k: 'pic:bubble', sp: 3, up: 1.5, life: 0.8, s: 0.3 }); G.word(P, 'SQUEAK!', '#fff07a', '#1a4a8a'); } },
  cow: { p: { m: 'hay', s: 0.55, spin: [9, 0, 0], tr: { k: 'mdl:straw', c: 0xffffff, s: 0.35, life: 0.45, v: 0.6, grav: 4, every: 0.04 } }, v: 38, l: 0xffd860, w: [['MOO!', '#ffffff', '#3a2a1a']],
    m: (G) => G.flash(0xffe08a, 0.55, 0.06),
    h: (G, P, d, n, big) => { G.burst(P, big ? 12 : 7, 0xffffff, { k: 'mdl:straw', sp: 3.5, up: 1, grav: 6, life: 0.7, s: 0.35 }); G.puff(P, 0xd8c08a, 0.5, 0.6, { grow: 1.2, a: 0.6 }); if (n % 5 === 0) G.pic('cowS', P, 0.9, 1, { v: [0, 1.3, 0], a: 0.7, inT: 0.15 }); },
    k: (G, P) => { G.pic('cowS', P, 1.8, 1.3, { v: [0, 1.5, 0], a: 0.8, pop: true, inT: 0.2 }); G.burst(P, 20, 0xffffff, { k: 'mdl:straw', sp: 5, up: 2, grav: 6, life: 1, s: 0.45 }); G.word(P, 'MOO!', '#ffffff', '#3a2a1a'); } },
  doodle: { p: [{ pic: 'scribble', s: 0.55, c: 0x4a4a5a, spin: 8 }, { m: 'pencil', s: 0.55, spin: [0, 0, 6] }, { m: 'eraser', s: 0.42, spin: [6, 6, 0] }], v: 40, l: 0xffffff, w: [['SCRIBBLE!', '#ffffff', '#2a2a3a']],
    m: (G) => G.puff(G.muz(), 0xffffff, 0.25, 0.2),
    // the tracer is a wobbly pencil line, as if drawn by hand
    line: (G, a, e, T) => { const j = [...Array(10)].map(() => [rnd(-0.12, 0.12), rnd(-0.1, 0.1)]); G.chain(a, e, T, { k: 'ink', n: 10, c: 0x2a2a3a, s: 0.045, prog: true, life: 0.4, off: (u) => j[Math.min(9, Math.round(u * 9))] }); },
    h: (G, P, d, n, big) => { G.pic('sboom', P, big ? 1.3 : 0.85, 0.4, { pop: true, inT: 0.06, rz: rnd(-0.4, 0.4) }); G.burst(P, big ? 4 : 2, 0xffffff, { k: 'pic:dstar', sp: 3, up: 1, grav: 3, life: 0.5, s: 0.3 }); },
    // a pencil outline of what was hit, then an eraser rubs it out from one side
    k: (G, P) => { const s = 1.9, cr = camR(G), t0 = G.clock, L = 1.1, hw = s * 1.333 / 2, f = () => Math.max(0, Math.min(1, 1 - ((G.clock - t0) / L - 0.4) / 0.5));
      G.pic('outline', P, s, L, { pop: true, inT: 0.1, fade: 0.1, tick: (it) => { const q = f(), sh = (1 - q) * hw; it.sx = 1.333 * q; it.x += cr.x * sh; it.y += cr.y * sh; it.z += cr.z * sh; } });
      const V = P.clone(); G.later(0.4 * L, () => G.mdl('eraser', () => V.copy(P).addScaledVector(cr, hw - 2 * hw * f()), 0.55, 0.6 * L, { sq: [0.15, 30] })); G.burst(P, 6, 0xffffff, { k: 'pic:dstar', sp: 3, life: 0.8, s: 0.35 }); G.word(P, 'ERASED!', '#ffffff', '#2a2a3a'); } },
};

// ==== THE HELICOPTERS ====
const HELI = {
  // a rotary gun: the flash jumps round its barrels, hot bits drop off it
  plain: { p: { m: 'streak', s: 0.42, len: 2.2, c: [0xffe080, 0xffb040, 0xff7a20], glow: [0xffb040, 1.1] }, v: 66, l: 0xffb040,
    m: (G, a, d, n, big) => { const r = right(G), q = n * 2.09, o = 0.14; G.flash(0xffd040, (n % 3 ? 0.55 : 0.85) * (big ? 1.4 : 1), 0.05, { l: [r.x * Math.cos(q) * o, Math.sin(q) * o, r.z * Math.cos(q) * o] }); if (n % 2) G.dot(G.muz(), 0xff7a20, 0.12, 0.6, { v: [rnd(-1, 1), rnd(0.5, 1.5), rnd(-1, 1)], grav: 10, fade: 0.3 }); },
    line: (G, a, e, T, n) => { G.line(a, e, 0xffe08a, 0.045, 0.07); if (n % 2) G.line(near(G, a, 0.1, 0.08), e, 0xffa040, 0.03, 0.06); },
    h: (G, P, d, n, big) => { G.dot(P, 0xffc060, big ? 1 : 0.6, 0.07); G.burst(P, big ? 8 : 4, [0xffe08a, 0xffb040], { sp: 6, life: 0.25, s: 0.12, dir: d.clone().negate(), bias: 0.9, grav: 9 }); } },
  stone: { p: { m: 'chunk', s: 0.39, spin: [9, 6, 0], c: [0x9a8a78, 0x8a7a6a, 0xa89880] }, v: 48, l: 0xc8a070,
    m: (G, a, d, n, big) => { if (n % 2 === 0) G.puff(G.muz(), 0xb8a888, 0.22, 0.35, { v: [d.x * 1.5, d.y * 1.5 + 0.3, d.z * 1.5], grow: 1.3, a: 0.45 }); },
    h: (G, P, d, n, big) => { G.burst(P, big ? 9 : 5, [0x8a7a6a, 0xa08a70, 0xc8b090], { sp: 4, life: 0.45, s: 0.13, grav: 10, up: 1.5 }); if (n % 2) G.puff(P, 0xb8a888, 0.4, 0.6, { v: [0, 0.8, 0], grow: 1.4, a: 0.5 }); } },
  mars: { p: { m: 'streak', s: 0.3, len: 1.4, c: [0xff5a1a, 0xff8a3a], glow: [0xff5a1a, 1.4] }, v: 74, l: 0xff5a1a,
    m: (G, a, d, n, big) => G.flash(0xff6a2a, big ? 1 : 0.7, 0.05),
    line: (G, a, e, T, n) => G.line(a, e, 0xff6a2a, 0.04, 0.07, { flick: true }),
    h: (G, P, d, n, big) => { G.dot(P, 0xff8a3a, big ? 1.1 : 0.7, 0.08); G.burst(P, big ? 8 : 4, [0xffb060, 0xff5a1a, 0xffffff], { sp: 5, life: 0.25, s: 0.11, dir: d.clone().negate(), bias: 0.9, grav: 6 }); } },
  poo: { p: { m: 'tp', s: 0.5, spin: [16, 0, 0] }, v: 38, l: 0x6ab0ff, w: [['FLUSH!', '#8ad0ff', '#1a3a8a']], wp: 0.06,
    m: (G) => G.flash(0xffffff, 0.55, 0.06),
    // the roll unwinds behind itself: a paper streamer back to the gun
    line: (G, a, e, T) => G.chain(a, e, T, { k: 'ink', n: 11, c: 0xf6f6f0, s: 0.075, prog: true, life: 0.4, off: (u, t) => [Math.sin(u * 13 + t * 18) * 0.28 * u, Math.cos(u * 9 + t * 12) * 0.16 * u] }),
    h: (G, P, d, n, big) => { G.burst(P, big ? 10 : 6, [0x8a7a4a, 0x7aa0c8, 0xa08a5a], { sp: 4, life: 0.5, s: 0.15, grav: 10, up: 1.5 }); G.burst(P, big ? 6 : 3, 0xffffff, { k: 'cube', sp: 3, life: 0.6, s: 0.12, grav: 4, drag: 2 }); G.pic('splat', P, 0.7, 0.4, { c: 0x9a8a5a, pop: true, rz: rnd(0, 6) }); },
    k: (G, P) => { G.pic('vortex', P, 2.2, 0.9, { c: 0x5aa0ff, spin: -14, shrink: 0.6, inT: 0.1 }); G.burst(P, 16, [0x6ab0ff, 0xffffff, 0x8a7a4a], { in: true, r: 1.8, life: 0.6, s: 0.16 }); G.ring(P, 0x8ac8ff, 2, 0.1, 0.7); G.word(P, 'FLUSH!', '#8ad0ff', '#1a3a8a'); } },
  // green vines carry flaming pumpkins along; where they land, thorny tendrils reach out
  halloween: { p: { m: 'pumpkin', s: 0.45, spin: [0, 0, 5], glow: [0xff8a20, 1.3], tr: { k: 'flame', c: [0xff8a20, 0xffb030], s: 0.14, life: 0.2, every: 0.05 } }, v: 36, l: 0x8aff3a,
    m: (G) => G.flash(0x8aff3a, 0.6, 0.07),
    line: (G, a, e, T) => { const off = (u) => [Math.sin(u * 11 + 1) * 0.3 * Math.sin(u * Math.PI), Math.cos(u * 8) * 0.18 * Math.sin(u * Math.PI)]; G.chain(a, e, T, { k: 'ink', n: 8, c: 0x2f7a1f, s: 0.1, prog: true, life: 0.4, off }); G.chain(a, e, T, { k: 'pic:leaf', n: 4, c: 0x5ad83a, s: 0.24, prog: true, life: 0.45, off }); },
    h: (G, P, d, n, big) => { tendrils(G, P, big ? 4 : 2, 0x2f6a1f); G.burst(P, 4, [0xff8a20, 0xffd040], { k: 'star', sp: 4, life: 0.25, s: 0.22 }); },
    k: (G, P) => { tendrils(G, P, 8, 0x2f6a1f, 1.8); G.burst(P, 10, 0xff7a12, { k: 'mdl:chunk', tint: true, sp: 6, life: 0.7, s: 0.2, grav: 10 }); G.K.flame(P.x, P.z, 1.4, 0xff8a20, 0.6, { y: P.y - 0.4 }); G.word(P, 'THORNED!', '#9aff6a', '#1a3a0a'); } },
  // icicles and snowballs in turn, spiralling
  christmas: { p: [{ m: 'icicle', s: 0.55, sp: [0.4, 20], tr: { k: 'pic:flake', c: 0xe8f8ff, s: 0.16, life: 0.4, v: 0.3, every: 0.05 } }, { m: 'snowball', s: 0.4, sp: [0.4, 20], spin: [9, 0, 0], tr: { k: 'puff', c: 0xffffff, s: 0.18, life: 0.35, v: 0.2, every: 0.04 } }], v: 40, l: 0xbff0ff,
    m: (G, a, d, n) => G.flash(n % 2 ? 0xffffff : 0xbff0ff, 0.6, 0.06),
    h: (G, P, d, n, big) => { G.pic('flake', P, big ? 1.1 : 0.7, 0.45, { c: 0xe8f8ff, spin: 3, pop: true, inT: 0.1 }); G.puff(P, 0xdff0ff, 0.6, 0.6, { grow: 1.2, a: 0.5 }); G.burst(P, big ? 8 : 5, 0xffffff, { sp: 3, life: 0.5, s: 0.1, grav: 3 }); },
    k: (G, P) => { G.pic('flake', P, 2, 0.8, { c: 0xe8f8ff, spin: 2, pop: true, inT: 0.15 }); puffs(G, P, 5, [0xdff0ff], 0.7, 1, 1.2, { a: 0.55, drag: 2 }); G.burst(P, 14, 0xffffff, { k: 'pic:flake', sp: 3.5, life: 0.9, s: 0.25 }); G.word(P, 'BRRR!', '#bff0ff', '#1a4a8a'); } },
  // a fire stream that snakes like a serpent, a dragon's head roaring at the gun, magma cracks where it lands
  fire: { p: { m: 'fireball', s: 0.36, wig: [0.4, 28], tr: { k: 'flame', c: [0xff8a20, 0xffc040, 0xff4a10], s: 0.17, life: 0.2, every: 0.03 } }, v: 34, l: 0xff5a10,
    m: (G, a, d, n, big) => { if (n % 3 === 1 || big) G.mpic('dragon', big ? 1.4 : 1.05, 0.16, faceO(G, d, { off: 0.6 })); G.flash(0xff7a20, 0.6, 0.06); },
    line: (G, a, e, T) => G.chain(a, e, T, { k: 'dot', n: 10, c: [0xff8a20, 0xffc040, 0xff5a10], s: 0.3, prog: true, life: 0.18, off: (u, t) => [Math.sin(u * 16 - t * 30) * 0.35 * u, 0] }),
    h: (G, P, d, n, big) => { G.pic('cracks', P, big ? 1.3 : 0.85, 0.6, { c: 0xff6a10, rz: rnd(0, 6), inT: 0.08 }); G.burst(P, big ? 7 : 4, [0xffb040, 0xff5a10], { sp: 3, up: 2, grav: 6, life: 0.6, s: 0.1 }); G.K.flame(P.x, P.z, 0.7, 0xff7a20, 0.3, { y: P.y - 0.3, w: 0.35 }); },
    k: (G, P) => { G.pic('cracks', P, 2.2, 0.9, { c: 0xff6a10, rz: rnd(0, 6), pop: true, inT: 0.12 }); mushroom(G, P, 1.6); G.word(P, 'ROAR!', '#ffb030', '#8a1a00'); } },
  shark: { p: { m: 'piranha', s: 0.5, c: [0xff4a8a, 0xffa020, 0x3ac8ff, 0xb04aff, 0x4aff7a], wig: [0.32, 32], tr: { k: 'pic:bubble', c: 0xd8f4ff, s: 0.16, life: 0.45, v: 0.4, rise: 0.6, every: 0.06 } }, v: 36, l: 0x3ac8ff,
    m: (G) => G.flash(0x8ae0ff, 0.55, 0.06),
    h: (G, P, d, n, big) => { G.pic('bite', P, big ? 0.8 : 0.5, 0.22, { pop: true, inT: 0.05, sq: [0.4, 50] }); G.burst(P, big ? 7 : 4, 0xd8f4ff, { k: 'pic:bubble', sp: 2, up: 1.2, life: 0.6, s: 0.18 }); },
    k: (G, P) => { G.burst(P, 8, [0xff4a8a, 0xffa020, 0x3ac8ff, 0xb04aff, 0x4aff7a], { k: 'mdl:piranha', tint: true, in: true, r: 2, life: 0.45, s: 0.4 }); G.later(0.45, () => { G.pic('bite', P, 1.6, 0.45, { pop: true, sq: [0.4, 30] }); G.burst(P, 12, 0xd8f4ff, { k: 'pic:bubble', sp: 3, up: 1.5, life: 0.8, s: 0.25 }); }); G.word(P, 'SNAP!', '#ff8ac8', '#3a0a3a'); } },
  easter: { p: { m: 'carrot', s: 0.6, spin: [0, 0, 12], glow: [0xff9a2a, 1.2], tr: { k: 'pic:leaf', c: 0x6ad84a, s: 0.18, life: 0.45, v: 0.5, every: 0.05 } }, v: 40, l: 0xff9a2a,
    m: (G) => G.flash(0xffb04a, 0.6, 0.07),
    h: (G, P, d, n, big) => { G.burst(P, big ? 8 : 5, [0xff8a1a, 0x5ad84a, 0xffe060, 0xb04aff], { k: 'mdl:chunk', tint: true, sp: 4, grav: 10, life: 0.55, s: 0.13 }); G.burst(P, 4, 0x5ad84a, { k: 'mdl:pea', sp: 3, grav: 10, life: 0.5, s: 0.12 });
      if (n % 2) G.pic('ears', P, 0.55, 0.7, { v: [rnd(-0.5, 0.5), 3, rnd(-0.5, 0.5)], grav: 9, floor: P.y - 0.4, bounce: 0.6, sq: [0.2, 20] }); },
    k: (G, P) => { G.pic('ears', P, 1.2, 1.1, { v: [0, 4, 0], grav: 9, floor: P.y - 0.4, bounce: 0.6, sq: [0.2, 14], pop: true }); G.burst(P, 16, [0xff8a1a, 0x5ad84a, 0xffe060, 0xb04aff], { k: 'mdl:chunk', tint: true, sp: 6, grav: 10, life: 0.8, s: 0.18 }); G.word(P, 'CRUNCH!', '#ffb04a', '#2a5a0a'); } },
  acid: { p: { m: 'vial', s: 0.5, spin: [16, 0, 0], tr: { k: 'dot', c: [0x7aff2a, 0xc84aff], s: 0.13, life: 0.4, v: 0.25, grav: 3, every: 0.035 } }, v: 38, l: 0xb04aff,
    m: (G, a, d, n) => G.flash(n % 2 ? 0x7aff2a : 0xc84aff, 0.55, 0.06),
    h: (G, P, d, n, big) => { const c = [0x7aff2a, 0xc84aff, 0xffe04a][n % 3]; G.burst(P, 5, 0xe8f4ff, { k: 'mdl:glass', sp: 4, grav: 10, life: 0.45, s: 0.14 }); G.puff(P, c, 0.5, 0.55, { grow: 1.3, v: [0, 0.8, 0], a: 0.7 }); G.burst(P, big ? 7 : 4, c, { k: 'pic:bubble', sp: 2.5, up: 1, life: 0.5, s: 0.15 });
      if (big) { G.pic('vortex', P, 1.4, 0.7, { c: 0x7aff2a, spin: -12, inT: 0.1 }); G.burst(P, 10, [0x7aff2a, 0xc84aff], { in: true, r: 1.5, life: 0.5, s: 0.12 }); } },
    k: (G, P) => { G.pic('vortex', P, 2.2, 1, { c: 0x9aff3a, spin: -10, inT: 0.12, pop: true }); G.burst(P, 16, [0x7aff2a, 0xc84aff, 0xffe04a], { in: true, r: 2, life: 0.6, s: 0.16 }); G.later(0.55, () => G.burst(P, 14, [0x7aff2a, 0xc84aff, 0xffe04a], { sp: 6, life: 0.6, s: 0.2, k: 'star' })); G.word(P, 'FIZZ!', '#c8ff5a', '#3a0a5a'); } },
  july4: { p: { m: 'brocket', s: 0.5, c: RWB, wig: [0.15, 40], tr: TR((G, P, d, it) => { G.puff(P.clone(), it.c, 0.2, 0.45, { v: [rnd(-0.2, 0.2), 0.3, rnd(-0.2, 0.2)], grow: 1.2, a: 0.6 }); G.dot(P.clone(), 0xffd060, 0.16, 0.12); }, 0.03) }, v: 38, l: 0xff2a3a,
    m: (G, a, d, n) => G.mpic('star5', 0.55, 0.12, { c: RWB[n % 3], spin: 6 }),
    h: (G, P, d, n, big) => { const c = RWB[n % 3]; G.burst(P, big ? 10 : 6, c, { k: 'star', sp: 4, drag: 2, grav: 2, life: 0.45, s: 0.18 }); G.burst(P, 4, 0xffe080, { sp: 5, life: 0.15, s: 0.1 }); G.dot(P, 0xffffff, 0.6, 0.06); },
    k: (G, P) => { for (let i = 0; i < 5; i++) G.later(i * 0.08, () => { const Q = near(G, P, 1, 0.6); G.burst(Q, 8, RWB[i % 3], { k: 'star', sp: 4, drag: 2, life: 0.5, s: 0.2 }); G.dot(Q, 0xffffff, 0.8, 0.08); }); G.word(P, 'POP POP!', '#ffffff', '#1a3a9a'); } },
  // pies, rubber noses and confetti in turn, out of a circus flower
  clown: { p: [{ m: 'pie', s: 0.45, spin: [0, 0, 10] }, { m: 'nose', s: 0.38, wob: [0.25, 26] }, { m: 'conf3', s: 0.5, spin: [9, 7, 5] }], v: 38, l: 0xffe04a, w: [['HONK!', '#ffe04a', '#ff2a6a']], wp: 0.08,
    m: (G) => G.mpic('flower', 0.6, 0.14, { spin: 8 }),
    h: (G, P, d, n, big) => { const t = (n - 1) % 3; if (t === 0) G.pic('splat', P, 0.8, 0.45, { c: 0xfff8f0, pop: true, rz: rnd(0, 6) }); else if (t === 1) G.mdl('nose', P, 0.38, 0.9, { v: [-d.x * 2 + rnd(-1, 1), 3, -d.z * 2 + rnd(-1, 1)], grav: 10, spin3: [6, 6, 0] });
      G.burst(P, big ? 14 : 8, CONF, { k: 'cube', sp: 3.5, up: 1.5, grav: 4, drag: 1.5, life: 0.7, s: 0.09 }); },
    k: (G, P) => { puffs(G, P, 6, [0xfffaf5], 0.8, 1, 1.2, { a: 1, drag: 2 }); swirl(G, P, 'star5', 4, 0.9, 0.35, 1, 6, { c: 0xffe04a }); G.word(P, 'HONK!', '#ffe04a', '#ff2a6a'); } },
  zombie: { p: [{ m: 'bone', s: 0.5, spin: [0, 16, 0] }, { pic: 'skhand', s: 0.7, face: true, glow: [0x4affa0, 1.2] }], v: 38, l: 0x4aff8a,
    m: (G) => G.flash(0x6affa0, 0.55, 0.06),
    h: (G, P, d, n, big) => { G.burst(P, big ? 6 : 4, 0xf4f0e0, { k: 'mdl:bone', sp: 4.5, grav: 10, life: 0.5, s: 0.15 }); G.pic('cracks', P, big ? 1.1 : 0.7, 0.5, { c: 0x4aff6a, rz: rnd(0, 6), inT: 0.06 }); },
    // a heap of bones drops to the street below and lies there a moment
    k: (G, P) => { G.burst(P, 12, 0xf4f0e0, { k: 'mdl:bone', sp: 3, up: 1, grav: 12, life: 2.2, s: 0.24, each: { floor: 0.15, bounce: 0.25 } }); G.pic('cracks', P, 2, 0.8, { c: 0x4aff6a, pop: true }); G.word(P, 'RATTLE!', '#9affc8', '#1a3a2a'); } },
  // pulses with ghost faces, pulling a stream of sparks along behind
  ghost: { p: { pic: 'ghostface', s: 0.5, glow: [0xb0a0ff, 1.9], wob: [0.15, 20], tr: { k: 'dot', c: [0xc0b0ff, 0x80f0ff], s: 0.14, life: 0.35, v: 0.9, every: 0.025 } }, v: 34, l: 0xb0a0ff,
    m: (G) => { G.flash(0xb0a0ff, 0.6, 0.08); G.ring(G.muz(), 0xb0a0ff, 0.1, 0.6, 0.18); },
    h: (G, P, d, n, big) => { G.ring(P, 0xb0a0ff, 0.2, big ? 1.4 : 0.9, 0.3); G.burst(P, big ? 10 : 6, [0xc0b0ff, 0x80f0ff], { in: true, r: 1.2, life: 0.3, s: 0.12 }); },
    k: (G, P) => { G.pic('ghostface', P, 1.6, 1, { v: [0, 1.2, 0], pop: true, inT: 0.15, a: 0.9 }); G.burst(P, 18, [0xc0b0ff, 0x80f0ff, 0xffffff], { in: true, r: 2.2, life: 0.5, s: 0.15 }); G.word(P, 'WOOO!', '#e0d8ff', '#2a1a5a'); } },
  // marshmallows that bounce and stretch as they go and squash flat where they land
  mallow: { p: { m: 'mallow', s: 0.55, st: 0.35, stF: 22, arc: 0.7, spin: [4, 0, 0] }, v: 30, l: 0xfff0d8,
    m: (G) => G.puff(G.muz(), 0xffffff, 0.3, 0.3, { a: 0.7 }),
    h: (G, P, d, n, big) => { G.mdl('mallow', P, 0.6, 0.35, { tick: (it, dt, k) => { it.sy = 0.3 + 0.7 * k * k; it.sx = it.sz = 1.7 - 0.7 * k * k; } }); G.puff(P, 0xffffff, 0.45, 0.4, { grow: 1, a: 0.6 }); G.burst(P, big ? 6 : 3, 0xfff8f0, { sp: 2.5, up: 1.5, grav: 8, life: 0.5, s: 0.12 }); },
    k: (G, P) => { puffs(G, P, 7, [0xfffaf5], 0.9, 1.1, 1.5, { a: 1, grow: 1.3, drag: 2 }); G.burst(P, 8, 0xffffff, { k: 'mdl:mallow', sp: 4, up: 3, grav: 10, life: 1, s: 0.3 }); G.word(P, 'SQUISH!', '#fff0d8', '#c86a9a'); } },
  // meteor bits with two little moons going round them, and now and then two planets crashing together
  planet: { p: { m: 'meteor', s: 0.4, spin: [8, 6, 0], tr: { k: 'dot', c: [0xb04aff, 0xff8a2a], s: 0.18, life: 0.3, v: 0.3, every: 0.03 },
    on: (G, it) => { if (it.mo) return; it.mo = 1; for (let i = 0; i < 2; i++) { const V = G.muz(); G.mdl('moon', () => { const t = G.clock * 16 + i * Math.PI; return V.set(it.x + Math.cos(t) * 0.42, it.y + Math.sin(t) * 0.25, it.z + Math.sin(t) * 0.42); }, 0.16, it.T, { c: i ? 0xd8d8ff : 0xffd8a8 }); } } }, v: 38, l: 0xb04aff,
    m: (G, a, d, n) => G.flash(n % 2 ? 0xb04aff : 0xff8a2a, 0.6, 0.06),
    h: (G, P, d, n, big) => { G.burst(P, big ? 10 : 6, [0xb04aff, 0xff8a2a, 0xffd0a0], { sp: 4, drag: 2, life: 0.4, s: 0.16 }); G.ring(P, 0xc87aff, 0.2, 0.9, 0.25); if (big) collide(G, P); },
    k: (G, P) => { collide(G, P, 1.6); G.hring(P, 0xff8a2a, 0.3, 2.8, 0.55); G.word(P, 'CRASH!', '#ffd08a', '#3a1a6a'); } },
  wormhole: { p: { m: 'drill', s: 0.55, spin: [0, 0, 30], sp: [0.12, 30] }, v: 38, l: 0x9a7aff,
    m: (G) => G.flash(0x9a7aff, 0.6, 0.06),
    line: (G, a, e, T) => G.chain(a, e, T, { k: 'dot', n: 16, c: [0x9a7aff, 0x2af0ff, 0xff2ad0], s: 0.13, prog: true, life: 0.28, off: (u, t) => [Math.cos(u * 28 - t * 20) * 0.3, Math.sin(u * 28 - t * 20) * 0.3] }),
    h: (G, P, d, n, big) => { G.pic('vortex', P, big ? 1.2 : 0.8, 0.4, { c: 0x9a7aff, spin: -16, inT: 0.06 }); G.burst(P, big ? 8 : 5, [0x9a7aff, 0x2af0ff], { in: true, r: 1.2, life: 0.3, s: 0.12 }); G.burst(P, 3, 0xb8c0d0, { k: 'mdl:chunk', tint: true, sp: 4, grav: 10, life: 0.4, s: 0.1 }); },
    k: (G, P) => { G.pic('vortex', P, 2.4, 0.9, { c: 0x9a7aff, spin: -14, pop: true }); G.burst(P, 18, [0x9a7aff, 0x2af0ff, 0xff2ad0], { in: true, r: 2.4, life: 0.6, s: 0.16 }); G.word(P, 'DRILLED!', '#c8b8ff', '#2a0a5a'); } },
  grid: { p: [{ pic: 'd1', s: 0.45, c: 0x8affff, glow: [0x2af0ff, 1.2] }, { pic: 'd0', s: 0.45, c: 0x8affff, glow: [0x2af0ff, 1.2] }, { m: 'gbolt', s: 0.5, c: 0x2af0ff, spin: [0, 0, 12] }], v: 42, l: 0x2af0ff,
    m: (G) => G.flash(0x2af0ff, 0.5, 0.06),
    h: (G, P, d, n, big) => { G.pic('grid', P, 0.3, 0.4, { c: 0x2af0ff, grow: big ? 6 : 4, inT: 0 }); G.burst(P, big ? 5 : 3, 0x8affff, { k: n % 2 ? 'pic:d0' : 'pic:d1', sp: 2.5, up: 0.8, life: 0.5, s: 0.22 }); },
    k: (G, P) => { G.pic('grid', P, 0.4, 0.7, { c: 0x2af0ff, grow: 7 }); G.burst(P, 10, 0x8affff, { k: 'pic:d1', sp: 4, life: 0.8, s: 0.3 }); G.burst(P, 10, 0x8affff, { k: 'pic:d0', sp: 4, life: 0.8, s: 0.3 }); G.word(P, 'OFFLINE', '#2af0ff', '#05202a'); } },
  // dark streaks; where they land the town goes dark for a blink, then a white flash
  void: { p: { m: 'dshard', s: 0.5, len: 1.7, glow: [0x6a2aff, 0.9] }, v: 50, l: 0xffffff,
    m: (G) => G.flash(0x6a2aff, 0.5, 0.05),
    line: (G, a, e) => { G.line(a, e, 0x14081e, 0.07, 0.12, { ink: true }); G.line(a, e, 0x8a3aff, 0.03, 0.1); },
    h: (G, P, d, n, big) => { G.pic('dark', P, big ? 2.4 : 1.6, 0.22, { a: 0.8, inT: 0.03 }); G.later(0.12, () => { G.dot(P, 0xffffff, big ? 1.4 : 0.9, 0.08); G.star(P, 0xe0d0ff, big ? 0.9 : 0.6, 0.1); }); },
    k: (G, P) => { G.pic('dark', P, 3.6, 0.4, { a: 0.85, inT: 0.05 }); G.later(0.3, () => { G.dot(P, 0xffffff, 2.6, 0.15); G.ring(P, 0xffffff, 0.3, 2.6, 0.35); G.burst(P, 12, [0xffffff, 0xb04aff], { k: 'star', sp: 6, life: 0.4, s: 0.25 }); }); G.word(P, 'LIGHTS OUT!', '#d0b0ff', '#14081e'); } },
  glitch: { p: [{ pic: 'cursor', s: 0.5 }, { pic: 'redx', s: 0.45, spin: 10 }, { pic: 'spinner', s: 0.5, spin: -12, c: 0x8affff }], v: 40, l: 0x2af0ff,
    m: (G, a, d, n) => G.flash(n % 2 ? 0xff2a5a : 0x2af0ff, 0.5, 0.05),
    h: (G, P, d, n, big) => { G.burst(P, big ? 10 : 6, GLITCH, { k: 'cube', sp: 2.5, grav: 2, life: 0.4, s: 0.12 }); bars(G, P); },
    // a pretend crash, only on the target: a little stopped window and broken pixels
    k: (G, P) => { G.pic('crashwin', P, 1.7, 1, { pop: true, inT: 0.08, tick: (it) => { if (Math.random() < 0.3) it.x += rnd(-0.1, 0.1); } }); G.burst(P, 20, GLITCH, { k: 'cube', sp: 4, grav: 4, life: 0.9, s: 0.15 }); bars(G, P); bars(G, P); } },
  // spring gloves (the spring reaches out with them), mallets and bursts; a finished target squashes flat as a pancake
  toon: { p: [{ m: 'glove', s: 0.48 }, { m: 'hammer', s: 0.48, spin: [14, 0, 0] }, { pic: 'zap', s: 0.6, spin: 8, glow: [0xffe04a, 1.2] }], v: 40, l: 0xffe04a, w: [['BOING!', '#ffe04a', '#2a4aff'], ['WHAM!', '#ffe04a', '#ff2a2a']], wp: 0.12,
    m: (G) => G.flash(0xffffff, 0.55, 0.05),
    line: (G, a, e, T, n, spec) => { if (spec.m === 'glove') G.chain(a, e, T, { k: 'ink', n: 18, c: 0xb8b8c4, s: 0.05, prog: true, life: 0.12, keep: true, off: (u) => [Math.round(u * 17) % 2 ? 0.16 : -0.16, 0] }); },
    h: (G, P, d, n, big) => { G.burst(P, big ? 5 : 3, 0xffe04a, { k: 'pic:star5', sp: 3, up: 1, grav: 3, life: 0.45, s: 0.26 }); G.dot(P, 0xffe04a, big ? 1 : 0.6, 0.1); if ((n - 1) % 3 === 2) G.burst(P, 6, [0xffe04a, 0xffffff], { k: 'star', sp: 5, life: 0.3, s: 0.2 }); },
    k: (G, P, d, obj) => { G.morph(obj, 0.8, (o, k, s0) => { const f = k < 0.15 ? k / 0.15 : 1; o.scale.set(s0.x * (1 + 0.6 * f), s0.y * (1 - 0.82 * f), s0.z * (1 + 0.6 * f)); }); swirl(G, P, 'star5', 4, 0.8, 0.3, 1, 8, { c: 0xffe04a }); G.word(P, 'SPLAT!', '#ffe04a', '#ff2a2a'); } },
  noir: { p: { m: 'paper', s: 0.55, spin: [0, 0, 10], rock: [0.3, 12] }, v: 38, l: 0xffffff, w: [['EXTRA!', '#ffffff', '#1a1a1a']], wp: 0.12,
    m: (G) => G.flash(0xffffff, 0.55, 0.05),
    h: (G, P, d, n, big) => { G.burst(P, big ? 6 : 4, 0xffffff, { k: 'pic:page', sp: 2.5, up: 1, grav: 2, drag: 1.5, life: 0.9, s: 0.35 }); G.puff(P, 0x8a8a8a, 0.35, 0.5, { a: 0.5 }); },
    k: (G, P) => { G.burst(P, 12, 0xffffff, { k: 'pic:page', sp: 4, up: 1.5, grav: 1.5, drag: 1.2, life: 1.3, s: 0.45 }); G.dot(P, 0xffffff, 1.8, 0.1); G.word(P, 'EXTRA!', '#ffffff', '#1a1a1a'); } },
  slasher: { p: { m: 'saw', s: 0.55, spin: [0, 30, 0], glow: [0xff3a2a, 1.2], tr: { k: 'star', c: [0xffb040, 0xff5a2a], s: 0.15, life: 0.2, v: 1.5, every: 0.04 } }, v: 38, l: 0xff5a2a,
    m: (G) => G.flash(0xff5a2a, 0.55, 0.06),
    h: (G, P, d, n, big) => { G.pic('arc', P, big ? 1.2 : 0.8, 0.25, { c: 0xff3a2a, spin: 18, pop: true }); G.burst(P, big ? 10 : 6, [0xffd060, 0xff7a2a], { k: 'star', sp: 6, grav: 8, life: 0.3, s: 0.14, dir: d.clone().negate() }); },
    k: (G, P) => { G.pic('arc', P, 2, 0.5, { c: 0xff3a2a, spin: 14, pop: true }); G.pic('slashX', P, 1.6, 0.6, { c: 0xff2a2a, pop: true }); G.burst(P, 16, [0xffd060, 0xff7a2a], { k: 'star', sp: 7, grav: 6, life: 0.5, s: 0.2 }); G.word(P, 'BZZZT!', '#ff7a3a', '#140608'); } },
  disco: { p: { m: 'vinyl', s: 0.55, spin: [0, 22, 0], c: RAIN, tr: { k: 'pic:note', c: RAIN, s: 0.26, life: 0.5, v: 0.3, rise: 0.7, every: 0.06 } }, v: 38, l: 0xb04aff,
    m: (G, a, d, n) => G.flash(RAIN[n % 6], 0.55, 0.06),
    h: (G, P, d, n, big) => { G.pic('swave', P, big ? 1.1 : 0.75, 0.3, { c: RAIN[n % 6], pop: true, rz: G.scr(d) }); if (n % 4 === 0 || big) G.hring(P, RAIN[n % 6], 0.2, 1.8 * beat(G), 0.4); },
    k: (G, P) => { for (let i = 0; i < 3; i++) G.later(i * 0.1, () => G.hring(P, RAIN[i * 2], 0.2, 3, 0.5)); G.burst(P, 10, RAIN, { k: 'pic:note', sp: 3, up: 1.5, life: 0.9, s: 0.35 }); G.word(P, 'DROP IT!', '#c8a0ff', '#2a0a5a'); } },
  bit: { p: { pic: 'pixcoin', s: 0.42, flip: 18, tr: { k: 'cube', c: [0x3a8aff, 0xffd020], s: 0.11, life: 0.35, v: 0.05, every: 0.04 } }, v: 40, l: 0xffd020,
    m: (G) => G.flash(0xffd020, 0.5, 0.05),
    h: (G, P, d, n, big) => { G.burst(P, big ? 5 : 3, 0xffffff, { k: 'pic:pixstar', sp: 3, up: 1, grav: 4, life: 0.45, s: 0.22 }); G.burst(P, 4, [0x3a8aff, 0xffd020], { k: 'cube', sp: 3, grav: 6, life: 0.4, s: 0.1 }); combo(G, P); },
    k: (G, P) => { G.burst(P, 8, 0xffffff, { k: 'pic:pixcoin', sp: 4, up: 2, grav: 8, life: 0.8, s: 0.35 }); G.burst(P, 8, 0xffffff, { k: 'pic:pixstar', sp: 4, up: 1.5, grav: 4, life: 0.8, s: 0.3 }); G.word(P, 'PERFECT!', '#ffd020', '#1a2a8a'); } },
  // glowing paws, and see-through cats that leap at the target
  cat: { p: [{ pic: 'paw', s: 0.45, c: 0xffb0e8, glow: [0xff8ad0, 1.3] }, { pic: 'catS', s: 0.75, face: true, arc: 0.7, glow: [0xc89aff, 1] }], v: 36, l: 0xff8ad0, w: [['MEOW!', '#ffc0e8', '#5a1a4a']], wp: 0.12,
    m: (G) => G.flash(0xff8ad0, 0.55, 0.06),
    h: (G, P, d, n, big) => { G.pic('paw', P, big ? 0.8 : 0.5, 0.5, { c: 0xffc0e8, pop: true, rz: rnd(-0.5, 0.5) }); G.burst(P, big ? 6 : 3, [0xff8ad0, 0xc89aff], { k: 'star', sp: 3, life: 0.35, s: 0.18 }); },
    k: (G, P) => { G.pic('catS', P, 1.6, 0.8, { pop: true, v: [0, 1.4, 0], a: 0.9 }); G.pic('catface', P, 1.2, 1, { c: 0xe0c8ff, pop: true, a: 0.85 }); G.burst(P, 10, 0xffc0e8, { k: 'pic:paw', sp: 3.5, life: 0.8, s: 0.3 }); G.word(P, 'MEOW!', '#ffc0e8', '#5a1a4a'); } },
  cash: { p: { m: 'piggy', s: 0.55, wob: [0.1, 20] }, v: 38, l: 0xffd030, w: [['KA-CHING!', '#ffe060', '#1a5a1a']], wp: 0.12,
    m: (G) => G.flash(0xffb0d0, 0.55, 0.06),
    h: (G, P, d, n, big) => { G.burst(P, big ? 8 : 5, 0xffd030, { k: 'mdl:coin', sp: 4, up: 2, grav: 10, life: 0.6, s: 0.22 }); G.burst(P, 4, 0xffa8c8, { k: 'mdl:chunk', tint: true, sp: 4, grav: 10, life: 0.45, s: 0.14 }); G.burst(P, 4, 0xffe060, { k: 'star', sp: 3, life: 0.3, s: 0.16 }); },
    k: (G, P) => { G.burst(P, 16, 0xffd030, { k: 'mdl:coin', sp: 5, up: 3, grav: 10, life: 0.9, s: 0.28 }); G.burst(P, 8, 0xffa8c8, { k: 'mdl:chunk', tint: true, sp: 5, grav: 10, life: 0.6, s: 0.2 }); G.word(P, 'KA-CHING!', '#ffe060', '#1a5a1a'); } },
  // ducks riding inside soap bubbles that grow as they go and pop on the target
  duck: { p: { m: 'duck', s: 0.42, shell: ['bubble', 2.2, 0.5, 0xe8f8ff, 0.85], rock: [0.3, 10] }, v: 32, l: 0x8ad0ff, w: [['QUACK!', '#fff07a', '#1a4a8a']], wp: 0.14,
    m: (G) => G.pic('bubble', G.muz(), 0.3, 0.2, { c: 0xe8f8ff }),
    h: (G, P, d, n, big) => { G.ring(P, 0xe8f8ff, 0.4, 1.2, 0.2); G.burst(P, big ? 10 : 6, [0xbfe8ff, 0xffffff], { sp: 4, life: 0.35, s: 0.12, grav: 4 }); G.mdl('duck', P, 0.42, 0.7, { v: [rnd(-1, 1), 2.5, rnd(-1, 1)], grav: 10, spin3: [5, 3, 0] }); },
    k: (G, P) => { G.burst(P, 14, 0xe8f8ff, { k: 'pic:bubble', sp: 3.5, up: 1, life: 0.8, s: 0.35 }); G.ring(P, 0xe8f8ff, 0.4, 2.4, 0.35); G.word(P, 'QUACK!', '#fff07a', '#1a4a8a'); } },
  cow: { p: [{ m: 'cow', s: 0.6, rock: [0.3, 24] }, { m: 'milk', s: 0.38, tr: { k: 'dot', c: 0xffffff, s: 0.12, life: 0.3, v: 0.2, grav: 4, every: 0.04 } }], v: 34, l: 0xffffff, w: [['MOO!', '#ffffff', '#3a2a1a']], wp: 0.08,
    m: (G) => G.flash(0xffffff, 0.5, 0.05),
    h: (G, P, d, n, big) => { G.burst(P, big ? 12 : 7, [0xffffff, 0xf4f4ff], { sp: 4, up: 2, grav: 10, life: 0.55, s: 0.15 }); G.pic('splat', P, big ? 0.9 : 0.6, 0.35, { c: 0xffffff, pop: true, rz: rnd(0, 6) }); G.burst(P, 3, 0xffffff, { k: 'mdl:straw', sp: 3, grav: 6, life: 0.6, s: 0.3 });
      if (n % 2) G.pic('hoof', near(G, P, 0.5, 0.3), 0.3, 0.6, { pop: true, rz: rnd(-0.5, 0.5) }); },
    k: (G, P) => { G.pic('splat', P, 1.8, 0.8, { c: 0xffffff, pop: true }); G.burst(P, 18, [0xffffff, 0xf4f4ff], { sp: 6, up: 3, grav: 10, life: 0.8, s: 0.2 }); for (let i = 0; i < 4; i++) G.pic('hoof', P.clone().add(P.clone().set(Math.cos(i * 1.6) * 0.9, 0, Math.sin(i * 1.6) * 0.9)), 0.4, 0.9, { pop: true, rz: i }); G.word(P, 'MOO!', '#ffffff', '#3a2a1a'); } },
  // pencils and crayons that draw their own streak behind them; scribbles, drawn lightning and a quick sketch monster
  doodle: { p: [{ m: 'pencil', s: 0.5 }, { m: 'crayon', s: 0.5, c: CRAY }], v: 38, l: 0xffffff,
    m: (G) => G.puff(G.muz(), 0xffffff, 0.22, 0.2),
    line: (G, a, e, T, n, spec) => G.chain(a, e, T, { k: 'ink', n: 9, c: spec.m === 'pencil' ? 0x3a3a4a : CRAY[n % CRAY.length], s: 0.07, prog: true, life: 0.45, off: (u) => [Math.sin(u * 9) * 0.06, 0] }),
    h: (G, P, d, n, big) => { G.pic('scribble', P, big ? 0.9 : 0.6, 0.4, { c: n % 2 ? 0x5a5a6a : CRAY[n % CRAY.length], spin: 3, pop: true }); if (n % 3 === 0) G.pic('dbolt', P, 0.7, 0.35, { pop: true, rz: rnd(-0.5, 0.5) }); if (big) G.pic('smon', P, 1.4, 0.6, { pop: true, inT: 0.1, sq: [0.1, 14] }); },
    k: (G, P) => { G.pic('smon', P, 2, 0.9, { pop: true, inT: 0.12, sq: [0.12, 12] }); G.burst(P, 6, 0xffffff, { k: 'pic:dstar', sp: 3, life: 0.8, s: 0.4 }); G.word(P, 'DOODLED!', '#ffffff', '#2a2a3a'); } },
};

export const GUNS = { bomber: BOMBER, heli: HELI };
