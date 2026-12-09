// Each skin's nuke (nukeShows.js): its colours, its headline word, its sounds and its finale, the big idea in the middle of
// the blast. The finales follow Sean's Beam 'Em Up! nuke ideas, theme for theme, so a skin's nuke looks the same family in
// both games. fin(K, x, z, u, R): u the size (1 for Zombie Air Raid's nuke), R the blast radius. LOOKS ONLY: the kit's
// looks, never its hit, status or push.
const { cos, sin, min, max, atan2, PI } = Math, rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const ease = (k) => k * k * (3 - 2 * k);
const around = (n, r, f, a0 = rnd(0, 6.28)) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + rnd(-0.12, 0.12); f(cos(a) * r, sin(a) * r, i, a); } };
const nn = (K, n) => max(2, Math.round(n * K.detail));

export const ICE = [0xffffff, 0xdcf2ff, 0xbfe8ff];
const FIRE = [0xff7a1a, 0xffa040, 0xffd24a], ACID = [0x7dff3a, 0xb8ff3a, 0x3aff7a], PASTEL = [0xffb0d8, 0xb0e8ff, 0xfff0a0, 0xc8ffc0, 0xe0c8ff];
const RWB = [0xff2a3a, 0xffffff, 0x3a6aff], CONF = [0xff3a5a, 0xffe24a, 0x3a8aff, 0x7dff7a, 0xff8ad8], GLITTER = [0xff6ad8, 0x6ad8ff, 0xffe24a, 0xffffff];
const RGB = [0xff2a4a, 0x2aff6a, 0x3a6aff], GOLD = [0xffd24a, 0xfff0a0, 0xd8a020], CANDY = [0xff3a5a, 0xffffff, 0xff8ab8, 0x7dff9a], LAVA = [0xff3a0a, 0xff7a1a, 0xffc04a];
const BIT = [0xffe24a, 0xff3a3a, 0x3a8aff, 0x7dff3a];

// ---- little helpers, all looks ----
// a see-through dome over the blast that swells to r, holds and fades (the snow globe, the aquarium, the bubble)
const dome = (K, x, z, r, c, life, grow = 0.35) => K.domes.add({ x, y: 0, z, s: 0, c, life, f(it) { const k = it.t / life; it.s = r * ease(min(1, k / grow)) * (k > 0.85 ? max(0, (1 - k) / 0.15) : 1); return true; } });
// n of a prop flying out of the middle of the blast: up and out, falling back if g (bats, ghosts, sharks leaping, fedoras)
function flyOut(K, name, size, x, y, z, n, o = {}) { const L = o.life || 2.4; around(nn(K, n), 1, (dx, dz) => { const sp = rnd(o.s0 || 2, o.s1 || 5); let vy = rnd(o.vy0 == null ? 2 : o.vy0, o.vy1 == null ? 5 : o.vy1);
  K.prop(name, size, { x: x + dx * 0.6, y, z: z + dz * 0.6, ry: atan2(dx, dz) + (o.ry || 0), s: 0, f(it, dt) { const t = it.t; it.x += dx * sp * dt; it.z += dz * sp * dt; vy -= (o.g || 0) * dt; it.y = max(o.floor || 0.1, it.y + vy * dt);
    it.s = t < 0.2 ? t / 0.2 : t > L - 0.3 ? max(0, (L - t) / 0.3) : 1; if (o.spin) it.rx += dt * o.spin; if (o.yaw) it.ry += dt * o.yaw; if (o.flap) it.rz = sin(t * o.flap) * 0.35; if (o.leap) it.rx = -atan2(vy, sp) ; return t < L; } }, o.stand); }); }
// glowing pixel cubes bursting out and bouncing (the 8-bit nuke, the grid's voxels, the candy)
function cubesOut(K, x, y, z, n, cols, size = 0.2, sp = 4) { for (let i = 0; i < nn(K, n); i++) { const a = rnd(0, 6.28), v = rnd(0.5, 1) * sp; let vy = rnd(3, 7); const vx = cos(a) * v, vz = sin(a) * v;
  K.cubes.add({ x, y, z, s: size, c: pick(cols), rx: rnd(0, 3), ry: rnd(0, 3), life: 1.8, f(it, dt) { vy -= 9 * dt; it.x += vx * dt; it.z += vz * dt; it.y = max(size * 0.5, it.y + vy * dt); if (it.y <= size * 0.5 && vy < 0) vy = -vy * 0.35; it.rx += dt * 4; it.s = it.t > 1.4 ? size * max(0, (1.8 - it.t) / 0.4) : size; return true; } }); } }
// a glowing ribbon sweeping round (x, z): the slasher's knife swipes, the grid's scan
const sweep = (K, x, z, L, w, c, life, a0, spin, y = 0.6) => K.glowBars.add({ x, y, z, sx: w, sy: 0.08, sz: L, ry: a0, c, life, f(it, dt) { const k = it.t / life; it.ry += dt * spin; it.x = x + sin(it.ry) * L * 0.5; it.z = z + cos(it.ry) * L * 0.5; it.s = k < 0.15 ? ease(k / 0.15) : k > 0.75 ? max(0, (1 - k) / 0.25) : 1; return true; } });
// a ring of a prop standing round the blast
const ringOf = (K, name, size, x, z, n, r, life, o = {}) => around(nn(K, n), r, (dx, dz, i) => K.popProp(name, size, x + dx, z + dz, life, Object.assign({ stand: true, delay: i * (o.gap || 0.05), ry: o.face ? atan2(-dx, -dz) : undefined }, o)));

// ---- the themes ----
// c: the fireball and sparks; stem / cap: the mushroom cloud's column and cap; ring: the shockwave rings; scorch: the burnt
// ground; light: the glow on the town; word / fill / ink: the headline; snd: its sounds; pop: the sound of the giant bomb bursting
const THEMES = {
  poo: { c: [0xb8c84a, 0x9a8a2a, 0xd8e06a], stem: [0x7a6a1a, 0x8a7a2a, 0x6a5a1a], cap: [0x9ad83a, 0x8a7a2a, 0xb8c84a], ring: [0x9ad83a, 0x7a6a1a, 0xb8a83a], scorch: 0x2a200a, light: 0x9ad83a,
    word: 'KER-PLOOSH!', fill: '#b8e04a', ink: '#3a2a0a', snd: ['flush', 'fart'], pop: 'splat',
    fin(K, x, z, u, R) { K.pool(x, z, R * 0.8, 0x7a6a1a, 5, 0.55); K.gdecal('swirl', x, z, R * 1.2, 0x8a6a2a, 3.4, { spin: -5, grow: 0.3 });
      K.later(0.5, () => { K.snd('flush'); K.popProp('toilet', 1.4 * u, x, z, 3, { grow: 0.7, ry: 0.6, stand: true, s: 1.6 }); });
      K.later(1.7, () => { K.snd('fart'); K.cloudMound(x, z, R * 0.6, nn(K, 12), [0x9ad83a, 0xb8c84a], { h: 1.5 * u, size: 2 * u, life: 2.2, out: 0.8 }); }); } },
  halloween: { c: [0xff8a1a, 0xffb04a, 0x8a3aff], stem: [0x3a1a5a, 0x5a2a8a, 0x2a0a3a], cap: [0xff8a1a, 0x8a3aff, 0x3aff6a], ring: [0xff8a1a, 0x8a3aff, 0x3aff6a], scorch: 0x1a0a20, light: 0xff8a1a,
    word: 'BOO-OOM!', fill: '#ff9a2a', ink: '#2a0a3a', snd: ['cackle', 'creak'], pop: 'cackle',
    fin(K, x, z, u, R) { ringOf(K, 'pumpkin', 0.45 * u, x, z, 10, R * 0.75, 2.8, { s: 2, grow: 0.4 }); K.later(0.3, () => flyOut(K, 'bat', 0.5 * u, x, 2 * u, z, 14, { s0: 2, s1: 4, vy0: 2, vy1: 4, flap: 16, life: 2.6 }));
      K.later(2.2, () => { K.ringAt(x, z, 1, R * 1.2, 1.2, 0xff8a1a); K.snd('cackle'); }); } },
  christmas: { c: [0xffffff, 0xff3a4a, 0x3aff7a], stem: ICE, cap: [0xffffff, 0xdcf2ff, 0xff8a9a], ring: [0xffffff, 0xff3a4a, 0x3aff7a], scorch: 0x8ab8d8, light: 0xbfe8ff,
    word: 'SNOW-BOOM!', fill: '#ffffff', ink: '#c8102e', snd: ['chime', 'S:jingle'], pop: 'chime',
    fin(K, x, z, u, R) { dome(K, x, z, R * 0.55, 0xdff4ff, 3.4, 0.3); ringOf(K, 'snowman', 0.5 * u, x, z, 6, R * 0.32, 3, { s: 1.6, face: true });
      K.sparkle(x, 0, z, nn(K, 40), R * 0.55, [0xffffff, 0xdcf2ff], { h: 5 * u, size: 0.35, life: 2.6, rise: -1.4, spread: 1.6 });
      K.later(3, () => { K.S('freeze'); K.spray(x, 2 * u, z, nn(K, 40), ICE, { speed: 7, up: [3, 7], life: 1, size: 0.12 }); K.ringAt(x, z, R * 0.5, R * 1.1, 0.8, 0xffffff); }); } },
  fire: { c: FIRE, stem: [0x5a2a1a, 0xff7a1a, 0x3a2a20], cap: [0xff7a1a, 0xffa040, 0xffd24a], ring: [0xffd24a, 0xff7a1a, 0xff3a0a], scorch: 0x1a0804, light: 0xff7a1a,
    word: 'INFERNO!', fill: '#ffd24a', ink: '#8a1a00', snd: ['S:roar', 'flame'], pop: 'flame',
    fin(K, x, z, u, R) { K.fireRing(x, z, R * 0.85, 26, 2.2 * u, 2.8, { c: FIRE }); K.later(0.4, () => K.fireRing(x, z, R * 0.45, 14, 1.6 * u, 2.4, { c: FIRE }));
      K.later(0.6, () => K.rain('fireball', 0.45 * u, x, z, nn(K, 8), { r0: 2, r1: R * 0.8, gap: 0.12, dust: 0x3a2a20, keep: false, land: (lx, lz) => K.flame(lx, lz, 1.2 * u, 0xffa040, 1) })); } },
  shark: { c: [0x3ab8ff, 0xbff4ff, 0xffffff], stem: [0x3ab8ff, 0x1a6aaa, 0xbff4ff], cap: [0xbff4ff, 0x3ab8ff, 0xffffff], ring: [0x3ab8ff, 0xbff4ff, 0x1a6aaa], scorch: 0x0a2a4a, light: 0x3ab8ff,
    word: 'CHOMP-ALYPSE!', fill: '#bff4ff', ink: '#0a3a6a', snd: ['surf', 'S:splash'], pop: 'S:splash',
    fin(K, x, z, u, R) { dome(K, x, z, R * 0.6, 0x3ab8ff, 3, 0.35); K.pool(x, z, R * 0.7, 0x3ab8ff, 4, 0.5);
      K.later(0.5, () => flyOut(K, 'shark', 0.8 * u, x, 0.3, z, 6, { s0: 2.5, s1: 4, vy0: 6, vy1: 8, g: 9, leap: true, life: 1.8, floor: 0.1 }));
      K.later(2, () => { K.S('splash'); K.ringAt(x, z, 2, R * 1.2, 1.2, 0xbff4ff); around(nn(K, 12), R * 0.7, (dx, dz) => K.splash(x + dx, z + dz, 2 * u, 0xd8f6ff, 0.9)); }); } },
  easter: { c: PASTEL, stem: [0xffd8ec, 0xd8f0ff, 0xfff4c8], cap: PASTEL, ring: [0xff8ac8, 0x8ad8ff, 0xffe08a], scorch: 0x6a5a6a, light: 0xffb0d8,
    word: 'EGG-SPLOSION!', fill: '#fff09a', ink: '#d84a9a', snd: ['boing', 'popper'], pop: 'boing',
    fin(K, x, z, u, R) { K.later(0.4, () => { K.picture('bunny', x, 3 * u, z, 4 * u, 4 * u, 2.8); K.snd('boing'); });
      K.later(0.8, () => K.rain('egg', 0.35 * u, x, z, nn(K, 14), { r0: 2, r1: R * 0.9, gap: 0.1, dust: 0xffe0f0, stand: true, stay: 1.4 }));
      K.sparkle(x, 0.5, z, nn(K, 30), R * 0.7, PASTEL, { h: 3 * u, size: 0.45, life: 2, spread: 1.4 }); } },
  acid: { c: ACID, stem: [0x3a8a1a, 0x7dff3a, 0x2a5a1a], cap: ACID, ring: [0xb8ff3a, 0x7dff3a, 0x3aff7a], scorch: 0x0a2a0a, light: 0x7dff3a,
    word: 'MELTDOWN!', fill: '#b8ff3a', ink: '#0a3a0a', snd: ['S:fizz', 'whirr'], pop: 'S:fizz',
    fin(K, x, z, u, R) { K.pool(x, z, R * 0.9, 0x5aff2a, 5, 0.6); K.later(0.5, () => { around(4, R * 0.5, (dx, dz) => K.twister(x + dx, z + dz, 5 * u, 1.2 * u, 0x9dff3a, 3, { puff: [0xb8ff3a, 0x7dff3a] })); K.snd('whirr'); });
      K.every(nn(K, 14), 0.18, () => { const a = rnd(0, 6.28), r = rnd(0, R * 0.8); K.spray(x + cos(a) * r, 0.2, z + sin(a) * r, 4, ACID, { speed: 1, up: [2, 4], life: 0.7, size: 0.14, grav: 4 }); }, 0.3); } },
  july4: { c: RWB, stem: [0xffffff, 0xff2a3a, 0x3a6aff], cap: RWB, ring: [0xff2a3a, 0xffffff, 0x3a6aff], scorch: 0x1a1a2a, light: 0xffffff,
    word: 'FREEDOM BOOM!', fill: '#ffffff', ink: '#c8102e', snd: ['fuse', 'popper'], pop: 'popper',
    fin(K, x, z, u, R) { ringOf(K, 'flag', 0.6 * u, x, z, 8, R * 0.7, 3, { s: 1.4 });
      K.later(1, () => K.every(nn(K, 12), 0.16, (i) => { const a = rnd(0, 6.28), r = rnd(1, R * 0.8); K.burst(x + cos(a) * r, rnd(5, 9) * u, z + sin(a) * r, 4 * u, RWB[i % 3], 1, { fw: true }); K.snd('popper'); })); } },
  clown: { c: CONF, stem: [0xffffff, 0xffe24a, 0xff8ad8], cap: CONF, ring: [0xff3a5a, 0xffe24a, 0x3a8aff], scorch: 0x2a1a2a, light: 0xffe24a,
    word: 'HONK HONK BOOM!', fill: '#ffe24a', ink: '#ff2a6a', snd: ['S:honk', 'popper'], pop: 'S:honk',
    fin(K, x, z, u, R) { for (let i = 0; i < 3; i++) { const a = i * 2.1; K.beam(x + cos(a) * R * 0.5, z + sin(a) * R * 0.5, 0.9 * u, 9 * u, CONF[i], 3, { a: 0.5, delay: 0.3 }); }
      K.later(0.6, () => K.rain('pie', 0.4 * u, x, z, nn(K, 12), { r0: 2, r1: R * 0.85, gap: 0.1, dust: 0xffffff, land: (lx, lz) => K.pool(lx, lz, 0.6, 0xffffff, 2, 0.8) }));
      K.later(1.8, () => { K.S('honk'); K.snd('popper'); K.spray(x, 1, z, nn(K, 70), CONF, { speed: 9, up: [5, 11], size: 0.1, life: 1.6 }); }); } },
  zombie: { c: [0x9affb0, 0x5a8a5a, 0xc8ffc8], stem: [0x4a5a4a, 0x3a6a3a, 0x6a7a6a], cap: [0x7dff9a, 0x4a6a4a, 0x9affb0], ring: [0x7dff9a, 0x3a8a4a, 0xb8ffc8], scorch: 0x0a1a0a, light: 0x7dff9a,
    word: 'GRAVE NEWS!', fill: '#9affb0', ink: '#0a2a0a', snd: ['knock', 'dig'], pop: 'dig',
    fin(K, x, z, u, R) { ringOf(K, 'tomb', 0.5 * u, x, z, 12, R * 0.75, 3, { s: 1.4, face: true });
      K.later(0.9, () => around(nn(K, 8), R * 0.42, (dx, dz, i) => K.popProp('hand', 0.55 * u, x + dx, z + dz, 2.2, { stand: true, s: 1.6, delay: i * 0.08, grow: 0.5, tick: (it, dt, t) => { it.rz = sin(t * 9) * 0.25; } })));
      K.later(2.4, () => K.snd('dig')); } },
  ghost: { c: [0x9affd8, 0xffffff, 0xc8fff0], stem: [0xc8fff0, 0x9affd8, 0xffffff], cap: [0xffffff, 0x9affd8, 0xc8fff0], ring: [0x9affd8, 0xffffff, 0xc8fff0], scorch: 0x1a3a3a, light: 0x9affd8,
    word: 'BOO!', fill: '#e8fff8', ink: '#2a6a5a', snd: ['woo'], pop: 'woo',
    fin(K, x, z, u, R) { dome(K, x, z, R * 0.6, 0x9affd8, 3, 0.4); K.later(0.4, () => flyOut(K, 'ghost', 0.7 * u, x, 0.5, z, 10, { s0: 1, s1: 2.5, vy0: 1.5, vy1: 3, life: 2.8, flap: 5, stand: true }));
      K.later(1.5, () => { K.snd('woo'); K.ringAt(x, z, 1, R * 1.2, 1.4, 0xc8fff0); }); } },
  mallow: { c: [0xfff0e0, 0xd8a86a, 0xffffff], stem: [0xfff0e0, 0xf0d8b8, 0xd8a86a], cap: [0xfff0e0, 0xffffff, 0xd8a86a], ring: [0xd8a86a, 0xfff0e0, 0x5a2a10], scorch: 0x2a1408, light: 0xffb86a,
    word: "S'MORE-MAGEDDON!", fill: '#fff0e0', ink: '#5a2a10', snd: ['splat'], pop: 'splat',
    fin(K, x, z, u, R) { K.pool(x, z, R * 0.9, 0x5a2a10, 5, 0.7); K.later(0.3, () => { K.popProp('mallow', 1.2 * u, x, z, 3, { grow: 0.8, s: 3, stand: true }); K.snd('splat'); });
      K.later(0.6, () => { ringOf(K, 'cracker', 0.6 * u, x, z, 4, R * 0.45, 2.4, { s: 1.4, gap: 0.1 }); ringOf(K, 'choc', 0.6 * u, x, z, 4, R * 0.62, 2.4, { s: 1.4, gap: 0.1 }); });
      K.later(1.2, () => K.fireRing(x, z, R * 0.3, 10, 1.2 * u, 2, { c: [0xffa040, 0xffc860] })); } },
  planet: { c: [0xb86aff, 0xffd24a, 0x6a3aff], stem: [0x3a1a6a, 0x6a3aff, 0x2a1a4a], cap: [0xb86aff, 0x6a3aff, 0xffd24a], ring: [0xb86aff, 0xffd24a, 0x6a3aff], scorch: 0x0a0618, light: 0xb86aff,
    word: 'PLANET POP!', fill: '#ffd24a', ink: '#3a1a6a', snd: ['hum', 'boom8'], pop: 'boom8',
    fin(K, x, z, u, R) { K.later(0.3, () => K.prop('planet', 2.6 * u, { x, y: 12 * u, z, f(it, dt) { const k = min(1, it.t / 1.4); it.y = 12 * u - 9 * u * ease(k); it.ry += dt * 0.8; it.s = it.t > 2.4 ? max(0, (2.7 - it.t) / 0.3) : 1; return it.t < 2.7; } }));
      K.later(0.9, () => K.rain('meteor', 0.4 * u, x, z, nn(K, 8), { r0: 2, r1: R * 0.85, gap: 0.12, dust: 0x6a5a8a, keep: false, land: (lx, lz) => K.flash(lx, lz, 1, 0xffd24a) }));
      K.later(1.7, () => { K.snd('boom8'); K.ringAt(x, z, 2, R * 1.3, 1.2, 0xb86aff); K.ringAt(x, z, 2, R * 1.1, 1.4, 0xffd24a); }); } },
  wormhole: { c: [0x3af0ff, 0xff3ad8, 0xffffff], stem: [0x5a0a5a, 0x3af0ff, 0x8a3aff], cap: [0x3af0ff, 0xff3ad8, 0x8a3aff], ring: [0x3af0ff, 0xff3ad8, 0x8a3aff], scorch: 0x0a0618, light: 0x8a3aff,
    word: 'WARP OUT!', fill: '#3af0ff', ink: '#5a0a5a', snd: ['warp', 'suck'], pop: 'warp',
    fin(K, x, z, u, R) { K.gdecal('swirl', x, z, R * 1.4, 0x3af0ff, 3.2, { spin: 6, grow: 0.3 }); K.later(0.2, () => K.gdecal('swirl', x, z, R * 0.9, 0xff3ad8, 3, { spin: -8, grow: 0.3, flip: true }));
      K.later(0.6, () => around(6, R * 0.6, (dx, dz, i) => K.later(i * 0.08, () => K.beam(x + dx, z + dz, 0.6 * u, 7 * u, i % 2 ? 0xff3ad8 : 0x3af0ff, 2, { a: 0.6 }))));
      K.later(2.6, () => { K.snd('suck'); K.ringAt(x, z, R * 1.2, 0.5, 0.6, 0xff3ad8); K.ringAt(x, z, R, 0.5, 0.7, 0x3af0ff); K.flare(x, 1.5, z, 5 * u, 0xffffff, 0.6); }); } },
  grid: { c: [0x3af0ff, 0xffffff, 0x0a6aff], stem: [0x0a2a4a, 0x3af0ff, 0x0a4a6a], cap: [0x3af0ff, 0x0a2a4a, 0xffffff], ring: [0x3af0ff, 0xffffff, 0x0a6aff], scorch: 0x001a2a, light: 0x3af0ff,
    word: 'DELETED!', fill: '#3af0ff', ink: '#001a2a', snd: ['scan', 'glitch'], pop: 'glitch',
    fin(K, x, z, u, R) { K.later(0.5, () => { K.snd('scan'); for (const s of [1, -1]) K.glowBars.add({ x: x - R * s, y: 1.2 * u, z, sx: 0.15, sy: 2.4 * u, sz: R * 2, c: 0x3af0ff, life: 1.8, f(it) { it.x = x - R * s + 2 * R * s * ease(min(1, it.t / 1.6)); return true; } }); });
      for (let i = -3; i <= 3; i++) for (const ax of [0, 1]) K.glowBars.add({ x: x + (ax ? 0 : i * R * 0.28), y: 0.14, z: z + (ax ? i * R * 0.28 : 0), sx: ax ? R * 1.7 : 0.06, sy: 0.02, sz: ax ? 0.06 : R * 1.7, c: 0x3af0ff, s: 0, life: 3, f(it) { it.s = it.t < 0.3 ? it.t / 0.3 : it.t > 2.5 ? max(0, (3 - it.t) / 0.5) : 1; return true; } });
      K.later(1.4, () => cubesOut(K, x, 1, z, 50, [0x3af0ff, 0xffffff, 0x0a6aff], 0.22, 5)); } },
  void: { c: [0x8a3aff, 0xc89aff, 0x2a0a4a], stem: [0x0a0612, 0x2a0a4a, 0x1a0a2a], cap: [0x2a0a4a, 0x8a3aff, 0x0a0612], ring: [0x8a3aff, 0xc89aff, 0xffd24a], scorch: 0x000000, light: 0x8a3aff,
    word: 'TOTAL ECLIPSE!', fill: '#c89aff', ink: '#0a0612', snd: ['bass'], pop: 'bass',
    fin(K, x, z, u, R) { K.discAt(x, z, R * 0.9, 0x0a0612, 3.4); K.gdecal('swirl', x, z, R * 1.6, 0x8a3aff, 3.2, { spin: 4, grow: 0.3 });
      K.later(2.4, () => { K.snd('bass'); K.ringAt(x, z, 2, R * 1.4, 1.6, 0xffd24a); K.flare(x, 3 * u, z, 9 * u, 0xffe08a, 1); }); } },
  glitch: { c: RGB, stem: [0x2a3aff, 0xff2a4a, 0x2aff6a], cap: [0xffffff, 0x2a3aff, 0xff2a4a], ring: RGB, scorch: 0x0a0a2a, light: 0x2a3aff,
    word: 'FATAL ERROR!', fill: '#ffffff', ink: '#2a3aff', snd: ['glitch', 'ding'], pop: 'glitch',
    fin(K, x, z, u, R) { K.discAt(x, z, R * 0.85, 0x2a3aff, 3.2); K.later(0.4, () => K.picture('error', x, 3 * u, z, 4 * u, 3 * u, 2.6));
      K.later(0.7, () => around(nn(K, 6), R * 0.6, (dx, dz, i) => K.popProp('errPanel', 0.8 * u, x + dx, z + dz, 2, { stand: true, s: 1.4, delay: i * 0.1, ry: atan2(-dx, -dz) })));
      K.every(nn(K, 10), 0.2, (i) => { const y = rnd(0.5, 5) * u; K.glowBars.add({ x: x + rnd(-2, 2), y, z, sx: R * 1.2, sy: 0.25, sz: 0.1, ry: rnd(0, 3), c: RGB[i % 3], life: 0.25 }); K.snd('glitch'); }, 0.3);
      K.later(2.6, () => { K.snd('ding'); K.ringAt(x, z, 1, R * 1.3, 1, 0xffffff); }); } },
  toon: { c: [0xffe24a, 0xff3a3a, 0x3a6aff], stem: [0xffffff, 0xffe24a, 0xff8a3a], cap: [0xffe24a, 0xff3a3a, 0xffffff], ring: [0xffe24a, 0xff3a3a, 0x3a6aff], scorch: 0x1a1a1a, light: 0xffe24a,
    word: 'KA-BLAMMO!', fill: '#ffe24a', ink: '#3a6aff', snd: ['whistleDown', 'boing'], pop: 'boing',
    fin(K, x, z, u, R) { K.later(0.5, () => K.rain('anvil', 0.45 * u, x, z, nn(K, 7), { r0: 2, r1: R * 0.8, gap: 0.2, land: (lx, lz) => { K.comic(lx, lz, pick(['CLANG!', 'BONK!', 'THUD!']), '#ffffff', '#ff3a3a', 1, 1.2); K.sparkle(lx, 1.2, lz, 4, 0.6, [0xffe24a, 0xffffff], { h: 0.3, size: 0.5, life: 0.8 }); } }));
      K.later(0.2, () => around(nn(K, 6), R * 0.55, (dx, dz, i) => K.popProp('star', 0.7 * u, x + dx, z + dz, 2.6, { y: 2 * u, spin: 4, delay: i * 0.06, s: 1.4 }))); } },
  noir: { c: [0xffffff, 0xc8c8c8, 0x8a8a8a], stem: [0x2a2a2a, 0x5a5a5a, 0x3a3a3a], cap: [0x8a8a8a, 0xc8c8c8, 0x4a4a4a], ring: [0xffffff, 0x8a8a8a, 0x2a2a2a], scorch: 0x0a0a0a, light: 0xfff8e0,
    word: 'FADE OUT.', fill: '#ffffff', ink: '#111111', snd: ['jazz', 'shutter'], pop: 'shutter',
    fin(K, x, z, u, R) { K.discAt(x, z, R * 0.9, 0x8a8a8a, 3.4); for (let i = 0; i < 3; i++) { const a = i * 2.1; K.beam(x + cos(a) * R * 0.5, z + sin(a) * R * 0.5, 1.2 * u, 9 * u, 0xfff8e0, 3, { a: 0.55 }); }
      K.later(0.5, () => flyOut(K, 'fedora', 0.5 * u, x, 1.5 * u, z, 8, { s0: 1.5, s1: 3, vy0: 3, vy1: 5, g: 4, yaw: 6, life: 2.4 }));
      K.later(2.6, () => { K.snd('shutter'); K.flash(x, z, 5 * u, 0xffffff, 3 * u); }); } },
  slasher: { c: [0xff1a2a, 0xffffff, 0x8a0a14], stem: [0x3a0a10, 0x1a0408, 0x5a0a14], cap: [0xff1a2a, 0x3a0a10, 0x8a0a14], ring: [0xff1a2a, 0xffffff, 0x3a0a10], scorch: 0x1a0004, light: 0xff1a2a,
    word: 'THE END?', fill: '#ff3a4a', ink: '#0a0004', snd: ['synth'], pop: 'synth',
    fin(K, x, z, u, R) { for (let i = 0; i < 6; i++) K.later(i * 0.12, () => sweep(K, x, z, R * 1.1, 0.35, i % 2 ? 0x3a0a10 : 0xff1a2a, 1.8, i, 4 + i, 0.6 + i * 0.25 * u));
      K.later(0.8, () => around(nn(K, 6), R * 0.55, (dx, dz, i) => K.popProp(i % 2 ? 'cleaver' : 'saw', 0.6 * u, x + dx, z + dz, 2.4, { stand: true, s: 1.5, delay: i * 0.1, rz: 0.3 }))); } },
  disco: { c: GLITTER, stem: [0x8a3aff, 0xff6ad8, 0x3a1a8a], cap: GLITTER, ring: [0xff6ad8, 0x6ad8ff, 0xffe24a], scorch: 0x1a0a2a, light: 0xff6ad8,
    word: 'BOOGIE BOMB!', fill: '#ff6ad8', ink: '#2a0a5a', snd: ['funk', 'bass'], pop: 'bass',
    fin(K, x, z, u, R) { K.later(0.3, () => K.prop('mirrorball', 2.4 * u, { x, y: 12 * u, z, f(it, dt) { it.y = max(5 * u, it.y - dt * 6 * u); it.ry += dt * 1.8; it.s = it.t > 3.1 ? max(0, (3.4 - it.t) / 0.3) : 1; return it.t < 3.4; } }));
      for (let i = 0; i < 6; i++) K.beam(x + cos(i) * R * 0.6, z + sin(i) * R * 0.6, 0.5 * u, 9 * u, GLITTER[i % 4], 3, { a: 0.6, delay: 0.7 });
      K.later(1, () => K.sparkle(x, 0.5, z, nn(K, 40), R * 0.8, GLITTER, { h: 5 * u, size: 0.5, life: 2, spread: 1.6 })); } },
  bit: { c: BIT, stem: [0x3a8aff, 0xffe24a, 0x2a2a6a], cap: BIT, ring: BIT, scorch: 0x0a0a1a, light: 0xffe24a,
    word: 'GAME OVER!', fill: '#ffe24a', ink: '#2a0a3a', snd: ['jump8', 'jackpot'], pop: 'jump8',
    fin(K, x, z, u, R) { K.later(0.3, () => cubesOut(K, x, 2 * u, z, 60, BIT, 0.32, 6)); K.later(0.6, () => around(nn(K, 5), R * 0.45, (dx, dz, i) => K.popProp('star', 0.7 * u, x + dx, z + dz, 2.4, { y: 1, spin: 5, delay: i * 0.1, s: 1.3, tick: (it, dt, t) => { it.y = 1 + Math.abs(sin(t * 5)) * 1.5 * u; } })));
      K.later(1.4, () => { K.snd('jackpot'); K.rain('coin', 0.3 * u, x, z, nn(K, 16), { r0: 1, r1: R * 0.9, gap: 0.06 }); }); } },
  cat: { c: [0xff9ad8, 0xffffff, 0xffb04a], stem: [0xffd0ec, 0xffffff, 0xffb04a], cap: [0xff9ad8, 0xffffff, 0xffb04a], ring: [0xff9ad8, 0xffb04a, 0xffffff], scorch: 0x2a1a2a, light: 0xff9ad8,
    word: 'CAT-ASTROPHE!', fill: '#ffb0e0', ink: '#6a1a4a', snd: ['meow'], pop: 'meow',
    fin(K, x, z, u, R) { K.later(0.3, () => { K.picture('paw', x, 3 * u, z, 4.5 * u, 4.5 * u, 2.4); K.popProp('yarn', 2 * u, x, z, 2.8, { stand: true, grow: 0.5, spin: 2 }); });
      K.later(0.9, () => { K.snd('meow'); K.rain('cat', 0.45 * u, x, z, nn(K, 6), { r0: 2, r1: R * 0.8, gap: 0.18, stand: true, stay: 1.4, spin: 3 }); }); } },
  cash: { c: GOLD, stem: [0x2a6a2a, 0xffd24a, 0x1a4a1a], cap: GOLD, ring: [0xffd24a, 0x3aff7a, 0xfff0a0], scorch: 0x1a1a08, light: 0xffd24a,
    word: 'JACKPOT!', fill: '#ffd24a', ink: '#1a4a1a', snd: ['kaching', 'jackpot'], pop: 'kaching',
    fin(K, x, z, u, R) { K.later(0.4, () => K.prop('coin', 2.6 * u, { x, y: 4 * u, z, rx: PI / 2, f(it, dt) { it.ry += dt * 4; it.s = it.t < 0.3 ? ease(it.t / 0.3) : it.t > 2.7 ? max(0, (3 - it.t) / 0.3) : 1; return it.t < 3; } }));
      K.later(0.7, () => K.rain('coin', 0.3 * u, x, z, nn(K, 16), { r0: 1, r1: R * 0.9, gap: 0.06 })); K.later(1.2, () => K.rain('cash', 0.35 * u, x, z, nn(K, 8), { r0: 2, r1: R * 0.8, gap: 0.12, spin: 2 }));
      K.later(1.6, () => K.popProp('piggy', 1.2 * u, x + R * 0.3, z + R * 0.3, 2, { stand: true, grow: 0.4 })); } },
  duck: { c: [0xffe24a, 0xdff4ff, 0x7ad8ff], stem: [0xdff4ff, 0xffffff, 0x7ad8ff], cap: [0xffffff, 0xdff4ff, 0xffe24a], ring: [0xffe24a, 0x7ad8ff, 0xffffff], scorch: 0x1a2a3a, light: 0xffe24a,
    word: 'MEGA QUACK!', fill: '#ffe24a', ink: '#1a4a8a', snd: ['S:splash', 'squeak'], pop: 'squeak',
    fin(K, x, z, u, R) { dome(K, x, z, R * 0.55, 0xdff4ff, 3, 0.35); K.pool(x, z, R * 0.7, 0x7ad8ff, 4, 0.5); K.later(0.3, () => { K.popProp('duck', 2.4 * u, x, z, 3, { stand: true, grow: 0.6, bob: 3 }); K.snd('squeak'); });
      K.sparkle(x, 0.3, z, nn(K, 36), R * 0.6, [0xffffff, 0xdff4ff, 0x9ae0ff], { h: 4 * u, size: 0.5, life: 1.8, rise: 1.2, spread: 2 }); } },
  cow: { c: [0xffffff, 0x2a2a2a, 0xffd0e0], stem: [0xffffff, 0x2a2a2a, 0xffffff], cap: [0xffffff, 0x2a2a2a, 0xffffff], ring: [0xffffff, 0x2a2a2a, 0xffd0e0], scorch: 0x1a1a0a, light: 0xfff0d0,
    word: 'MOO-CLEAR!', fill: '#ffffff', ink: '#2a2a2a', snd: ['moo'], pop: 'moo',
    fin(K, x, z, u, R) { K.later(0.6, () => { K.snd('moo'); K.rain('cow', 0.5 * u, x, z, nn(K, 5), { r0: 2, r1: R * 0.75, gap: 0.25, stand: true, stay: 1.4, spin: 2 }); });
      K.later(1, () => K.rain('hay', 0.4 * u, x, z, nn(K, 6), { r0: 2, r1: R * 0.85, gap: 0.15, dust: 0xe8c86a, stand: true })); K.later(2, () => K.snd('moo')); } },
  doodle: { c: [0xf8f8f4, 0x3a3a8a, 0xffffff], stem: [0xf8f8f4, 0xe8e8f0, 0xffffff], cap: [0xf8f8f4, 0xffffff, 0xd8d8e8], ring: [0x3a3a8a, 0x2a2a2a, 0x3a3a8a], scorch: 0x2a2a3a, light: 0xffffff,
    word: 'SCRIBBLE BOOM!', fill: '#f8f8f4', ink: '#2a2a6a', snd: ['pencil', 'rip'], pop: 'rip',
    fin(K, x, z, u, R) { K.discAt(x, z, R * 0.9, 0xf8f8f4, 3.6); K.later(0.4, () => { K.picture('monster', x, 0.6 * u, z, 3.6 * u, 3.6 * u, 3); K.snd('pencil'); });
      K.later(0.8, () => K.rain('pencil', 0.4 * u, x, z, nn(K, 8), { r0: 2, r1: R * 0.8, gap: 0.12, stand: true })); K.later(2.8, () => K.snd('rip')); } },
};
// the walker's own looks where its skin isn't the saucer's (Candy Stilts, Lava Legs, the Void Walker)
const WALKER = {
  christmas: { c: CANDY, stem: [0xff8ab8, 0xffffff, 0xff3a5a], cap: CANDY, ring: [0xff3a5a, 0xffffff, 0x7dff9a], scorch: 0x3a0a1a, light: 0xff8ab8, word: 'SUGAR RUSH!', fill: '#ff8ab8', ink: '#7a0a2a', snd: ['chime', 'popper'], pop: 'popper', fin: null },
  fire: { c: LAVA, stem: [0x3a1a0a, 0xff3a0a, 0x2a1a10], cap: LAVA, ring: [0xffc04a, 0xff7a1a, 0xff3a0a], scorch: 0x1a0402, light: 0xff5a1a, word: 'ERUPTION!', fill: '#ffc04a', ink: '#5a0a00', snd: ['S:roar', 'flame'], pop: 'flame', fin: null },
  void: { word: 'INTO THE VOID!' },
};

export function theme(key, craft) { const T = THEMES[key]; if (!T) return null; return craft === 'walker' && WALKER[key] ? Object.assign({}, T, WALKER[key]) : T; }
export const THEME_KEYS = Object.keys(THEMES);
