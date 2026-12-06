// Beam 'Em Up!: what each saucer and walker skin's death ray does where it lands (Sean's 45 concepts, Dec 2026; the design
// notes are Concepts/UFO Beam Concepts/Beam_Em_Up_Claude_Implementation.md). One entry per skin, keyed like
// craftSkinData.js; 'plain' is the craft's own look. Each is (K, C, x, z, S): K the kit (../air/skinFx.js), C { lv: 0 a
// tapped shot, 1 a mini nuke, 2 the big nuke; main: the middle of it }, S how big (1 a tapped shot; the nukes play it
// bigger, and more of it round about). The walker's shows are the saucer's of the same set, but for its own three.
// The shows are looks and short holds on the townsfolk (holds: frozen, dizzy, dancing, floating, pushed, lured...: a second
// or two, a few people at most). The damage is the ray's and the nukes' own; the skin specials are untouched.
// Also here: AUTO (the small hit of an automatic shot), CAP (how the beamed-up rise), FOOT (the walker's footprints).
import * as THREE from 'three';

const { cos, sin, abs, min, max, PI } = Math, rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = (k) => k * k * (3 - 2 * k);
const SLUDGE = [0x9a8a2a, 0xb8a83a, 0x6a5a1a], PASTEL = [0xff9ad8, 0x9ad8ff, 0xfff09a, 0xb4f0dc, 0xd8b4ff], RWB = [0xff2a3a, 0xffffff, 0x3a6aff], CREAM = [0xffffff, 0xfff0e0, 0xffd0e0];
const GLITTER = [0xff6ad8, 0x6ad8ff, 0xffe24a, 0xffffff], RGB = [0xff2a4a, 0x2aff6a, 0x3a6aff], GOLD = [0xffd24a, 0xfff0a0, 0xd8a020], ICE = [0xffffff, 0xdcf2ff, 0xbfe8ff];
const CONF = [0xff3a5a, 0xffe24a, 0x3a8aff, 0x7dff7a, 0xff8ad8], FIRE = [0xff7a1a, 0xffa040, 0xffd24a], ACID = [0x7dff3a, 0xb8ff3a, 0x3aff7a], CANDY = [0xff3a5a, 0xffffff, 0xff8ab8, 0x7dff9a];
const LAVA = [0xff3a0a, 0xff7a1a, 0xffc04a], VOIDC = [0x8a3aff, 0x3a1a6a, 0xc89aff], GREEN = [0x7dff9a, 0x3a8a4a, 0xb8ffc8], HAY = [0xe8c86a, 0xd8a84a, 0xfff0b0];
// a hold on the townsfolk within r (scaled), a few at most (more for a bigger show)
const hold = (K, x, z, r, k, secs, d, S, o = {}) => K.status(x, z, r * S, k, secs, d || {}, Object.assign({ max: Math.round(9 * S) }, o));
const B = (S) => min(1.7, S); // props, words and pictures grow less than the ground does
const word = (K, x, z, w, fill, ink, S) => K.comic(x, z, w, fill, ink, 1.9 * B(S), 2.5 + 0.6 * S);
const nn = (K, n, S) => max(1, Math.round(n * min(S, 2) * K.detail)); // how many props (fewer on CALM)
const around = (n, r, f, a0 = rnd(0, 6.28)) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + rnd(-0.12, 0.12); f(cos(a) * r, sin(a) * r, i, a); } };
const finale = (C) => C.lv === 2 && C.main; // the big nuke's middle: a giant last piece

// a glowing bar that sweeps round (x, z): the slasher's ribbons
const sweep = (K, x, z, L, w, c, life, a0, spin, y = 0.6) => K.glowBars.add({ x, y, z, sx: w, sy: 0.08, sz: L, ry: a0, c, life, f(it, dt) { const k = it.t / life; it.ry += dt * spin; it.x = x + sin(it.ry) * L * 0.5; it.z = z + cos(it.ry) * L * 0.5; it.s = k < 0.15 ? ease(k / 0.15) : k > 0.75 ? max(0, (1 - k) / 0.25) : 1; return true; } });
// little cubes flying out of a spot (bits of a voxel, pixels, candy shards)
function cubesOut(K, x, y, z, n, cols, size = 0.12, sp = 3) { for (let i = 0; i < max(2, Math.round(n * K.detail)); i++) { const a = rnd(0, 6.28), v = rnd(0.5, 1) * sp; let vy = rnd(2, 5); const vx = cos(a) * v, vz = sin(a) * v; K.cubes.add({ x, y, z, s: size, c: pick(cols), rx: rnd(0, 3), ry: rnd(0, 3), life: 1.1, f(it, dt) { vy -= 9 * dt; it.x += vx * dt; it.y = max(0.05, it.y + vy * dt); it.z += vz * dt; it.rx += dt * 6; if (it.t > 0.8) it.s = size * max(0, (1.1 - it.t) / 0.3); return true; } }); } }
// a prop flying up and bursting overhead (a firework rocket)
function rocketUp(K, name, size, x, z, h, T, onTop) { const dx = rnd(-0.5, 0.5), dz = rnd(-0.5, 0.5); return K.prop(name, size, { x, y: 0.2, z, rx: -PI / 2, f(it) { const k = min(1, it.t / T); it.y = 0.2 + ease(k) * h; it.x = x + dx * k; it.z = z + dz * k; if (Math.random() < 0.5) K.sparks(it.x, it.y - 0.2, it.z, 1, [0xffe24a, 0xffffff], { speed: 0.8, up: -1, life: 0.35 }); if (k >= 1) { onTop(it.x, it.y, it.z); return false; } return true; } }); }

export const SHOWS = {
  ufo: {
    // S28. NO SKIN: a bright plasma ring, a column of dust and a clean last pulse
    plain(K, C, x, z, S = 1) { K.snd('hum'); K.light(x, z, 0x7df0ff, 1.2 * S, 2); K.flash(x, z, 1.1 * B(S), 0xbffaff);
      for (let i = 0; i < 3; i++) K.later(i * 0.14, () => K.ringAt(x, z, 0.3, (1.3 + i * 0.9) * S, 0.6, i % 2 ? 0xff7ae0 : 0x7df0ff));
      K.beam(x, z, 0.5 * S, 5 * S, 0x9afaff, 1.0); K.gdecal('cracks', x, z, 3.6 * S, 0x7df0ff, 1.8, { grow: 0.3 });
      K.cloudMound(x, z, 1.3 * S, 10, [0xd8d0c8, 0xb8b0a8, 0xe8e0d8], { h: 2.2 * S, size: 1.5 * B(S), life: 1.6, out: 0.25, each: { rise: 1.4 } });
      K.later(0.7, () => { K.snd('bass'); K.ringAt(x, z, 0.5, 3.4 * S, 0.5, 0xffffff); K.burst(x, 1.2, z, 3.5 * B(S), 0xbffaff, 0.4); K.punch(0.04 * S); hold(K, x, z, 2.4, 'stun', 1, { stars: true }, S); });
      if (finale(C)) K.later(0.3, () => { K.domes.add({ x, y: 0, z, s: 0, c: 0x7df0ff, life: 2.6, f(it) { const k = it.t / 2.6; it.s = 8 * ease(min(1, k * 2.5)) * (k > 0.8 ? max(0, (1 - k) / 0.2) : 1); return true; } }); K.snd('warp'); });
      return false; },
    // S01. SEWER SAUCER: a manhole flies off, sludge geysers shoot up and merge into a rolling wave that drains away
    poo(K, C, x, z, S = 1) { K.snd('plunger'); K.later(0.2, () => K.snd('gurgle'));
      K.popProp('hole', 0.9 * S, x, z, 3, { y: 0.02, ry: 0 }); K.toss('manhole', 0.6 * B(S), { x, y: 0.05, z }, x + rnd(-1.6, 1.6) * S, z + rnd(-1.6, 1.6) * S, 0.9, 2.4 * S, (lx, lz) => { K.snd('clunk'); K.popProp('manhole', 0.6 * B(S), lx, lz, 2.2, { y: 0.04, ry: 0 }); }, { spin: 14 });
      K.light(x, z, 0x9ad83a, 1.2 * S, 3); K.pool(x, z, 1.4 * S, 0x6a5a1a, 4, 0.85);
      const g = [[0, 0]]; around(3, 1.4 * S, (dx, dz) => g.push([dx, dz]));
      g.forEach(([dx, dz], i) => K.later(0.15 + i * 0.16, () => { const gx = x + dx, gz = z + dz, h = (i ? 3.2 : 4.6) * S; K.snd('burp');
        K.columns.add({ x: gx, y: 0, z: gz, c: 0x9a8a2a, sx: 0.7 * B(S), sz: 0.7 * B(S), sy: 0, life: 1.1, f(it) { it.sy = sin(it.t / 1.1 * PI) * h; return true; } });
        K.spray(gx, 0.4, gz, 16, SLUDGE, { up: [6, 9], speed: 2, soft: true, life: 1.1, size: 0.15 }); K.cloud(gx, h * 0.9, gz, 1.8 * B(S), 0xb8c84a, { life: 1.3, rise: 0.6, a: 0.85 }); K.jolt(0.08); }));
      K.later(0.85, () => { K.snd('surf'); K.ringAt(x, z, 0.6, 3.6 * S, 0.9, 0x8a7a22); K.pool(x, z, 3.4 * S, 0x7a6a1a, 3.5, 0.7); K.cloudMound(x, z, 3.2 * S, 16, [0x9aa83a, 0x7a8a2a, 0xb8c84a, 0x8a7a2a], { h: 0.8 * S, size: 2.1 * B(S), life: 1.6, out: 1.8 });
        K.pushOut(x, z, 3.3 * S, 3, { t: 0.9, d: { spin: 8 }, max: Math.round(10 * S) }); word(K, x, z, 'SPLOOSH!', '#b8e84a', '#3a2a08', S); K.punch(0.05 * S); });
      K.later(1.6, () => hold(K, x, z, 3, 'stun', 1.3, { icon: '🤢' }, S, { fresh: true }));
      K.later(2.0, () => { K.snd('drain'); K.gdecal('swirl', x, z, 3.6 * S, 0x8a7a22, 1.3, { spin: -7 }); });
      if (finale(C)) K.later(0.5, () => { K.snd('flush'); K.popProp('toilet', 1.4 * B(S), x, z, 3.2, { grow: 0.8, ry: 0.6, stand: true, s: 1.6 }); K.light(x, z, 0x9ad83a, 2, 3);
        K.later(1.4, () => { K.S('splash'); K.snd('flush'); K.gdecal('swirl', x, z, 18, 0x9a8a2a, 2.2, { spin: -9, grow: 0.4 }); K.ringAt(x, z, 8, 0.5, 1.6, 0x8a7a22); K.comic(x, z, 'FLUSH!', '#b8e84a', '#3a2a08', 3.2, 5); }); });
      return false; },
    // S02. HALLOWSAUCER: a giant jack-o'-lantern swells, vines unfurl and hold them, and it bursts into orange stars
    halloween(K, C, x, z, S = 1) { K.snd('creak'); K.later(0.1, () => K.snd('cackle'));
      K.popProp('pumpkin', 0.5 * B(S), x, z, 1.6, { grow: 0.9, s: 5, ry: 0, stand: true, tick(it, dt) { if (Math.random() < dt * 12 * K.detail) K.fx.puff('flame', V(x + rnd(-0.7, 0.7) * S, 0.3 + it.s * 0.35 * B(S), z + rnd(-0.7, 0.7) * S), 0.8); } });
      K.light(x, z, 0xff7a1a, 1.5 * S, 2.6, { flicker: 0.3 }); K.glow(x, z, 2.4 * S, 0xff8a1a, 1.6, 0.5); K.gdecal('cracks', x, z, 7 * S, 0xff7a1a, 2.4, { grow: 0.5 });
      K.later(0.35, () => { K.snd('creak'); const n = nn(K, 9, S); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(-0.15, 0.15), r = rnd(1.6, 2.4) * S; K.popProp('vine', 0.7, x + cos(a) * r, z + sin(a) * r, 1.4, { stand: true, s: rnd(1.4, 2.2) * B(S), rz: rnd(-0.3, 0.3), delay: i * 0.03 }); }
        K.ringAt(x, z, 0.4, 2.6 * S, 0.5, 0x5ab83a); hold(K, x, z, 2.8, 'root', 1.5, { icon: '🌿' }, S); });
      K.later(1.6, () => { K.snd('thud'); K.snd('poof'); K.fx.explode(V(x, 0.5, z), 1.2 * B(S)); K.burst(x, 2, z, 8 * B(S), 0xffa040, 0.6); K.sparkle(x, 0.6, z, 26, 3 * S, [0xffa040, 0xffd24a, 0xffffff], { h: 3 * S, rise: 1.4, size: 0.6, life: 1.1, spread: 0.2 });
        K.spray(x, 0.6, z, 24, [0xff8a1a, 0xffd27a, 0x3a6a2a], { speed: 6, up: [3, 7] }); word(K, x, z, 'BOO!', '#ff9a3a', '#2a0a3a', S); K.punch(0.06 * S); K.jolt(0.2); });
      if (finale(C)) K.later(0.2, () => { around(10, 7, (dx, dz) => K.popProp('pumpkin', 0.45, x + dx, z + dz, 2.6, { stand: true, s: 2, grow: 0.4 })); K.later(1.7, () => K.ringAt(x, z, 1, 11, 1.2, 0xff8a1a)); });
      return false; },
    // S03. SNOW GLOBE: frost races out, crystals burst out of the street, everyone near freezes; then it all shatters into glitter
    christmas(K, C, x, z, S = 1) { K.S('freeze'); K.light(x, z, 0x9ad8ff, 1.4 * S, 2.6); K.ringAt(x, z, 0.3, 3.6 * S, 0.45, 0xdff4ff); K.pool(x, z, 3.2 * S, 0xdcf2ff, 5, 0.55); K.gdecal('cracks', x, z, 7.5 * S, 0xbfe8ff, 2.4, { grow: 0.3 });
      K.cloudMound(x, z, 3.4 * S, 12, ICE, { h: 0.6, size: 2.1 * B(S), life: 2, out: 0.8, each: { a: 0.7, rise: 0.2 } });
      for (const [rr, n, h, dl] of [[0.3, 4, 3.2, 0.06], [1.3, 7, 2.3, 0.18], [2.3, 10, 1.5, 0.3], [3.2, 12, 0.9, 0.42]]) { const m = nn(K, n, S); for (let i = 0; i < m; i++) { const a = i / m * 6.283 + rnd(-0.2, 0.2), r = rr * S + rnd(-0.2, 0.2); K.crystal(x + cos(a) * r, z + sin(a) * r, h * rnd(0.75, 1.15) * B(S), 0.15 + rr * 0.16, dl + rnd(0, 0.05), 1.7 - dl); } }
      K.later(0.1, () => hold(K, x, z, 3.2, 'freeze', 1.8, {}, S, { max: Math.round(12 * S) }));
      K.later(1.35, () => K.S('iceCrack'));
      K.later(1.75, () => { K.S('shatter'); K.shatterAll(x, z, 3.6 * S); K.burst(x, 1.6, z, 7.5 * B(S), 0xdff4ff, 0.5); K.sparkle(x, 0.4, z, 30, 3.4 * S, [0xffffff, 0xbfe8ff, 0xffe8ff], { h: 3 * S, rise: 1, size: 0.6, life: 1, spread: 0.2 }); word(K, x, z, 'SHATTER!', '#dff4ff', '#1a4a8a', S); K.punch(0.05 * S); K.jolt(0.2); });
      if (finale(C)) { K.snd('chime'); K.domes.add({ x, y: 0, z, s: 0, c: 0xdff4ff, life: 3.6, f(it) { const k = it.t / 3.6; it.s = 8.5 * ease(min(1, k * 3)) * (k > 0.86 ? max(0, (1 - k) / 0.14) : 1); return true; } });
        K.every(Math.round(12 * K.detail), 0.25, () => K.sparkle(x, 0, z, 14, 7.5, [0xffffff, 0xdcf2ff], { h: 7, rise: -1.6, size: 0.55, life: 1.4 }));
        K.later(3.1, () => { K.S('shatter'); K.ringAt(x, z, 8.5, 12, 0.6, 0xffffff); K.comic(x, z, 'CRACK!', '#dff4ff', '#1a4a8a', 3.2, 5); K.sparkle(x, 2, z, 40, 8, ICE, { h: 6, rise: -0.5, size: 0.7, life: 1.2 }); }); }
      return false; },
    // S04. EMBER SAUCER: a ring of fire, a flame serpent chasing round it, then it falls in on itself in a cloud of cinders
    fire(K, C, x, z, S = 1) { K.S('roar'); K.later(0.15, () => K.snd('crackle')); const R = 2.6 * S;
      K.light(x, z, 0xff6a1a, 1.6 * S, 2.8, { flicker: 0.4 }); K.gdecal('cracks', x, z, 6.5 * S, 0xff6a1a, 2.6, { grow: 0.4 }); K.ringAt(x, z, 0.4, R, 0.4, 0xffa040);
      K.fireRing(x, z, R, 18, 1.3 * B(S), 1.6, { c: FIRE });
      const segs = nn(K, 9, S); for (let i = 0; i < segs; i++) { const lag = i * 0.11, w = 0.9 - i * 0.04; K.flame(x + R, z, (1.9 - i * 0.1) * B(S), i ? 0xff8a2a : 0xffe24a, 1.7, { w, delay: 0.25, move(it) { const a = (it.t - 0.25 - lag) * 3.4; it.x = x + cos(a) * R * 0.85; it.z = z + sin(a) * R * 0.85; it.y = 0.15 + abs(sin(a * 2 + i * 0.5)) * 0.45 * B(S); } }); }
      K.later(0.3, () => hold(K, x, z, R + 0.6, 'flee', 1.4, { x, z, icon: '🔥' }, S));
      K.later(2.0, () => { K.snd('thud'); K.fx.explode(V(x, 0.4, z), 1.2 * B(S)); K.cloudMound(x, z, R * 0.8, 12, [0x3a2a22, 0x5a4a40, 0x2a1a12], { h: 1.6 * S, size: 2 * B(S), life: 1.8, out: 0.8 }); K.spray(x, 0.6, z, 26, [0xffa040, 0xff5a1a, 0x3a2a22], { speed: 5, up: [2, 6] }); word(K, x, z, 'WHOOSH!', '#ffb04a', '#5a1a08', S); K.punch(0.06 * S); K.jolt(0.25); });
      if (finale(C)) { K.fireRing(x, z, 8, 30, 2.4, 2.6, { c: FIRE }); K.later(0.4, () => K.ringAt(x, z, 2, 11, 1.4, 0xff7a1a)); }
      return false; },
    // S05. FISHBOWL: a water dome swells and pops, the street floods, and cartoon sharks leap through it
    shark(K, C, x, z, S = 1) { K.snd('glass'); K.light(x, z, 0x3ad8ff, 1.3 * S, 2.6);
      K.domes.add({ x, y: 0, z, s: 0, c: 0x5ad8ff, life: 0.7, f(it) { it.s = 2.3 * S * ease(min(1, it.t / 0.6)); return true; } });
      K.later(0.7, () => { K.S('splash'); K.snd('surf'); K.pool(x, z, 3.4 * S, 0x2ab8d8, 4, 0.6); K.ringAt(x, z, 1, 3.8 * S, 0.6, 0xbff4ff); around(nn(K, 8, S), 2.2 * S, (dx, dz, i) => K.splash(x + dx, z + dz, rnd(1.2, 2) * B(S), 0xd8f6ff, 0.8, { delay: i * 0.03 }));
        K.sparkle(x, 0.1, z, 20, 3 * S, [0xffffff, 0xbff4ff], { h: 1.5, rise: 1.2, size: 0.4, life: 1.2 }); K.pushOut(x, z, 3.2 * S, 2.6, { t: 0.8, d: { spin: 6 }, max: Math.round(9 * S) }); K.punch(0.04 * S); });
      const n = nn(K, 3, S); for (let i = 0; i < n; i++) K.later(0.95 + i * 0.32, () => { const a = rnd(0, 6.28), r = rnd(0.6, 2) * S, sx = x + cos(a) * r, sz = z + sin(a) * r, ex = sx + cos(a + 1.6) * 2 * S, ez = sz + sin(a + 1.6) * 2 * S; K.snd('chomp');
        K.splash(sx, sz, 1.4 * B(S), 0xd8f6ff, 0.6); K.toss('shark', 0.8 * B(S), { x: sx, y: -0.3, z: sz }, ex, ez, 0.75, 2 * B(S), (lx, lz) => { K.splash(lx, lz, 1.5 * B(S), 0xd8f6ff, 0.7); K.S('splash'); hold(K, lx, lz, 1.2, 'stun', 1, { icon: '🦈' }, S); }, { spin: 0 }); });
      K.later(1.2, () => word(K, x, z, 'CHOMP!', '#7ae8ff', '#0a2a5a', S));
      if (finale(C)) K.later(0.5, () => { K.domes.add({ x, y: 0, z, s: 0, c: 0x3ab8ff, life: 2.2, f(it) { const k = it.t / 2.2; it.s = 9 * ease(min(1, k * 2)); return k < 0.9; } }); K.later(2, () => { K.S('splash'); K.ringAt(x, z, 4, 12, 1.2, 0xbff4ff); around(14, 9, (dx, dz) => K.splash(x + dx, z + dz, 2.2, 0xd8f6ff, 0.9)); }); });
      return false; },
    // S06. EGGSHIP: a giant egg wobbles and cracks, yolk spills out, and spring bunnies bounce out in pastel rings
    easter(K, C, x, z, S = 1) { K.snd('boing'); K.light(x, z, 0xffb0e0, 1.2 * S, 2.6);
      K.popProp('egg', 0.5 * B(S), x, z, 1.0, { grow: 0.5, s: 4.5, stand: true, ry: 0, tick(it, dt, t) { it.rz = sin(t * 22) * 0.12 * min(1, t * 2); } });
      K.later(1.0, () => { K.snd('snap'); K.snd('popper'); K.burst(x, 1.4, z, 6 * B(S), 0xfff0a0, 0.5); K.spray(x, 1, z, 26, PASTEL, { speed: 5, up: [3, 6], size: 0.12 }); K.pool(x, z, 1.8 * S, 0xffd21a, 4, 0.85); K.pool(x, z, 0.8 * S, 0xffb01a, 4, 0.9); word(K, x, z, 'BOING!', '#ffd0f0', '#8a2a6a', S); K.punch(0.04 * S);
        for (let ring = 0; ring < 2; ring++) { const m = nn(K, 5 + ring * 2, S); K.later(ring * 0.35, () => { K.ringAt(x, z, 0.4, (2.2 + ring) * S, 0.6, pick(PASTEL)); around(m, 1, (dx, dz) => K.run('bunny', 0.45 * B(S), [{ x, z }, { x: x + dx * (2.4 + ring) * S, z: z + dz * (2.4 + ring) * S }], 2.6, { stand: true, bob: 9, bobH: 0.5 * B(S) })); }); }
        hold(K, x, z, 3, 'hop', 1.4, { h: 0.35, icon: '🐰' }, S); });
      if (finale(C)) K.later(0.4, () => { K.picture('bunny', x, 4, z, 6, 6, 2.6); K.rain('egg', 0.35, x, z, 10, { r0: 2, r1: 8, gap: 0.12, dust: 0xffe0f0 }); });
      return false; },
    // S07. ACID SAUCER: a bubbling pool, glowing tendrils creeping out, and an acid geyser (its baby twister every 14 s is its own)
    acid(K, C, x, z, S = 1) { K.S('fizz'); K.light(x, z, 0x7dff3a, 1.4 * S, 2.8); K.pool(x, z, 2.4 * S, 0x5aff2a, 4, 0.75); K.glow(x, z, 2.6 * S, 0x9dff3a, 2, 0.5);
      K.sparkle(x, 0.05, z, 24, 2.2 * S, ACID, { h: 0.6, rise: 1, size: 0.4, life: 1.4, spread: 1.2 });
      const arms = nn(K, 7, S); for (let i = 0; i < arms; i++) { let a = i / arms * 6.283 + rnd(-0.2, 0.2), px = x, pz = z; for (let j = 0; j < 4; j++) { const L = rnd(0.5, 0.8) * S, nx = px + cos(a) * L, nz = pz + sin(a) * L; const p0 = { x: px, z: pz }, p1 = { x: nx, z: nz }; K.later(0.08 + j * 0.12, () => K.barAt(p0, p1, 0.13 * B(S), 0x7dff3a, 1.8 - j * 0.1, { glow: true })); px = nx; pz = nz; a += rnd(-0.5, 0.5); } }
      K.later(0.8, () => { K.snd('sizzle'); K.S('fizz'); K.beam(x, z, 0.6 * B(S), 6 * S, 0x9dff3a, 1.2); K.columns.add({ x, y: 0, z, c: 0x7dff3a, sx: 0.8 * B(S), sz: 0.8 * B(S), sy: 0, life: 1.2, f(it) { it.sy = sin(it.t / 1.2 * PI) * 5 * S; return true; } });
        K.spray(x, 0.5, z, 26, ACID, { up: [7, 10], speed: 2, life: 1.2, size: 0.13 }); K.cloud(x, 4.5 * S, z, 2 * B(S), 0xb8ff3a, { life: 1.4, rise: 0.6, a: 0.8 }); word(K, x, z, 'FZZZT!', '#b8ff3a', '#0a3a08', S); K.punch(0.05 * S); K.jolt(0.15);
        hold(K, x, z, 2.6, 'spin', 1.1, { spin: 9, icon: '💫' }, S); });
      if (finale(C)) K.later(0.6, () => { K.pool(x, z, 8, 0x5aff2a, 5, 0.6); around(4, 4.5, (dx, dz) => K.twister(x + dx, z + dz, 5, 1.4, 0x9dff3a, 3, { puff: [0xb8ff3a, 0x7dff3a] })); K.snd('whirr'); });
      return false; },
    // S08. LIBERTY SAUCER: a star-shaped flash, then a ring of rockets that burst overhead one after another
    july4(K, C, x, z, S = 1) { K.snd('fuse'); K.light(x, z, 0xffffff, 1.2 * S, 3); K.burst(x, 0.4, z, 3 * B(S), 0xffffff, 0.4);
      for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * 2 * PI / 5; K.flare(x + cos(a) * 1.3 * S, 0.2, z + sin(a) * 1.3 * S, 1.2 * B(S), pick(RWB), 1.2); K.barAt({ x, z }, { x: x + cos(a) * 1.5 * S, z: z + sin(a) * 1.5 * S }, 0.25 * B(S), i % 2 ? 0x3a6aff : 0xff2a3a, 1.6, { glow: true }); }
      const n = nn(K, 6, S); around(n, 1.1 * S, (dx, dz, i) => K.later(0.25 + i * 0.12, () => { K.snd('whistleUp'); rocketUp(K, 'rk:july4', 0.35 * B(S), x + dx, z + dz, rnd(4.5, 6.5) * B(S), 0.7, (bx, by, bz) => { K.snd('popper'); const c = RWB[i % 3]; K.burst(bx, by, bz, 3.4 * B(S), c, 0.9, { fw: true }); K.sparkle(bx, by - 1, bz, 10, 1.6 * B(S), [c, 0xffffff], { h: 1, rise: -1.2, size: 0.4, life: 1 }); }); }));
      K.later(0.4, () => hold(K, x, z, 3, 'stun', 1.4, { icon: '✨' }, S));
      K.later(1.4, () => { word(K, x, z, 'KABOOM!', '#ffffff', '#ff2a3a', S); K.snd('crackle'); K.punch(0.04 * S); });
      if (finale(C)) K.later(1.2, () => { K.every(Math.round(10 * K.detail), 0.16, (i) => { const a = rnd(0, 6.28), r = rnd(2, 8); K.burst(x + cos(a) * r, rnd(6, 10), z + sin(a) * r, 5, RWB[i % 3], 1, { fw: true }); K.snd('popper'); }); K.later(2, () => { K.snd('bass'); K.flash(x, z, 3, 0xffffff, 4); }); });
      return false; },
    // S09. BIG TOP: a circus ring, a giant pie slams down, cream flies and juggling props bounce out (its pies every 4 s are its own)
    clown(K, C, x, z, S = 1) { K.S('honk'); K.light(x, z, 0xff5a5a, 1.2 * S, 2.6);
      K.discAt(x, z, 2.9 * S, 0xff3a3a, 2.6); K.discAt(x, z, 2.5 * S, 0xffffff, 2.6, { y: 0.125 }); K.discAt(x, z, 2.1 * S, 0xffd24a, 2.6, { y: 0.13 }); K.ringAt(x, z, 2.9 * S, 3.1 * S, 2.4, 0xffffff, { pulse: true });
      K.later(0.15, () => K.snd('whistleDown'));
      K.toss('pie', 0.9 * B(S), { x: x - 1.5, y: 8, z: z + 1.5 }, x, z, 0.5, 0, () => { K.snd('splat'); K.jolt(0.2); K.punch(0.05 * S); K.popProp('pie', 0.9 * B(S), x, z, 1.6, { ry: 0, tick(it, dt, t) { it.sy = 1 - 0.35 * max(0, 1 - t * 4); } }); K.cloudMound(x, z, 2 * S, 12, CREAM, { h: 1 * S, size: 1.8 * B(S), life: 1.6, out: 1.2 });
        K.spray(x, 0.5, z, 30, CREAM, { speed: 6, up: [2, 5], size: 0.15, soft: true }); word(K, x, z, 'SPLAT!', '#fff6ea', '#ff2a5a', S); hold(K, x, z, 2.8, 'stun', 1.6, { mark: 'cream' }, S);
        const m = nn(K, 5, S); around(m, 1, (dx, dz, i) => { const tx = x + dx * 2.6 * S, tz = z + dz * 2.6 * S; K.toss(pick(['drum', 'star', 'pie']), 0.3 * B(S), { x, y: 0.6, z }, tx, tz, 0.6, 1.8, (lx, lz) => K.toss(pick(['drum', 'star']), 0.3 * B(S), { x: lx, y: 0.1, z: lz }, lx + dx, lz + dz, 0.4, 0.8, null, { spin: 9 }), { spin: 12 }); }); K.snd('boing'); });
      if (finale(C)) K.later(0.6, () => { K.rain('pie', 0.4, x, z, 12, { r0: 2, r1: 8, gap: 0.1, dust: 0xffffff }); K.later(1.6, () => { K.snd('popper'); K.spray(x, 1, z, 60, CONF, { speed: 9, up: [5, 10], size: 0.1 }); }); });
      return false; },
    // S10. GRAVE SAUCER: a coffin rises, gravestones pop up, ghostly hands wave, and a green pulse goes out (its zombies are its own)
    zombie(K, C, x, z, S = 1) { K.snd('knock'); K.light(x, z, 0x7dff9a, 1.2 * S, 2.8); K.glow(x, z, 2.4 * S, 0x3aff7a, 2, 0.4); K.gdecal('cracks', x, z, 5.5 * S, 0x5aff8a, 2.6, { grow: 0.5 });
      K.popProp('coffinUp', 1.0 * B(S), x, z, 2.4, { grow: 0.7, stand: true, s: 1.5, ry: rnd(-0.4, 0.4) }); K.cloudMound(x, z, 1.4 * S, 8, [0x6a5a3a, 0x4a3a2a], { h: 0.4, size: 1.2 * B(S), life: 1.2, out: 0.6 });
      around(nn(K, 6, S), 1.9 * S, (dx, dz, i) => K.popProp('tomb', 0.55 * B(S), x + dx, z + dz, 2.1, { stand: true, delay: 0.2 + i * 0.06, ry: rnd(-0.3, 0.3) }));
      around(nn(K, 5, S), 1.1 * S, (dx, dz, i) => K.popProp('hand', 0.5 * B(S), x + dx, z + dz, 1.8, { stand: true, delay: 0.4 + i * 0.08, tick(it, dt, t) { it.rz = sin(t * 9 + i) * 0.35; } }));
      K.later(0.5, () => { K.snd('choir'); hold(K, x, z, 2.8, 'stun', 1.5, { icon: '😱', flip: true }, S); });
      K.later(1.3, () => { K.snd('organ'); K.ringAt(x, z, 0.4, 3.6 * S, 0.7, 0x7dff9a); K.ringAt(x, z, 0.2, 2.6 * S, 0.8, 0x3aff7a); K.burst(x, 1.4, z, 5 * B(S), 0x9dffb0, 0.5); K.cloudMound(x, z, 2.6 * S, 12, [0x7aff9a, 0x3a8a4a, 0x9adf8a], { h: 1.2 * S, size: 1.8 * B(S), life: 1.6, out: 1 }); word(K, x, z, 'GROAN!', '#9dffb0', '#0a3a1a', S); K.punch(0.04 * S); });
      if (finale(C)) K.later(0.3, () => { around(14, 7, (dx, dz, i) => K.popProp('tomb', 0.5, x + dx, z + dz, 2.6, { stand: true, s: 1.4, delay: i * 0.05 })); K.later(2.4, () => K.snd('dig')); });
      return false; },
    // S11. SPOOK SAUCER: a column of ghosts rises, ghost faces circle it, and a ghostly wave ripples out (its COME CLOSER is its own)
    ghost(K, C, x, z, S = 1) { K.snd('woo'); K.later(0.3, () => K.snd('whisper')); K.light(x, z, 0x9affd8, 1.2 * S, 2.8);
      K.beam(x, z, 0.9 * B(S), 7 * S, 0xc8fff0, 2.0); K.glow(x, z, 2.4 * S, 0x7dffd0, 2.2, 0.45);
      const n = nn(K, 5, S); for (let i = 0; i < n; i++) K.prop('ghost', 0.55 * B(S), { x, y: 0.5, z, s: 0, f(it) { const a = it.t * 2.4 + i * 6.28 / n, k = it.t / 2.4; it.x = x + cos(a) * 1.7 * S; it.z = z + sin(a) * 1.7 * S; it.y = 0.5 + it.t * 1.2 * B(S) + sin(it.t * 3 + i) * 0.2; it.ry = -a; it.s = k < 0.15 ? ease(k / 0.15) : k > 0.8 ? max(0, (1 - k) / 0.2) : 1; return k < 1; } });
      for (let i = 0; i < 3; i++) K.later(0.4 + i * 0.4, () => { K.ringAt(x, z, 0.4, (2.6 + i * 0.8) * S, 0.9, 0xc8fff0); if (i === 0) K.snd('revChime'); });
      K.later(0.5, () => C.flee ? hold(K, x, z, 3.2, 'flee', 1.5, { x, z, icon: '👻' }, S) : hold(K, x, z, 3.4, 'lure', 1.6, { x, z, v: 0.6, icon: '💤' }, S));
      K.later(1.7, () => { K.snd('poof'); K.cloudMound(x, z, 2 * S, 10, [0xe8fff8, 0xc8fff0], { h: 1.4 * S, size: 1.7 * B(S), life: 1.4, out: 1.2, each: { a: 0.6 } }); word(K, x, z, 'BOO!', '#d8fff0', '#0a3a2a', S); });
      if (finale(C)) K.later(0.4, () => { K.domes.add({ x, y: 0, z, s: 0, c: 0x9affd8, life: 3, f(it) { const k = it.t / 3; it.s = 9 * ease(min(1, k * 2.5)) * (k > 0.8 ? max(0, (1 - k) / 0.2) : 1); return true; } }); K.later(1.5, () => K.ringAt(x, z, 1, 12, 1.4, 0xc8fff0)); });
      return false; },
    // S12. S'MORE SAUCER: a chocolate splash, marshmallow strings stretch out, crackers tumble and the goo settles (its 7 s glue is its own)
    mallow(K, C, x, z, S = 1) { K.snd('splat'); K.later(0.25, () => K.snd('stretch')); K.light(x, z, 0xffc88a, 1.1 * S, 2.6);
      K.pool(x, z, 2.4 * S, 0x5a2a10, 4, 0.85); K.spray(x, 0.4, z, 24, [0x5a2a10, 0x7a4a22, 0xfff0e0], { speed: 5, up: [2, 5], soft: true, size: 0.13 });
      K.popProp('mallow', 0.6 * B(S), x, z, 2.0, { grow: 0.4, s: 2.4, stand: true, tick(it, dt, t) { it.sy = 1 + sin(t * 6) * 0.15; } });
      const m = nn(K, 6, S); around(m, 2.4 * S, (dx, dz, i) => K.later(0.15 + i * 0.05, () => { K.barAt({ x, z }, { x: x + dx, z: z + dz }, 0.12 * B(S), 0xfff4e8, 1.8, { y: 0.35, h: 0.1 }); K.popProp('mallow', 0.35 * B(S), x + dx, z + dz, 1.7, { stand: true }); }));
      K.later(0.5, () => { K.snd('crunch8'); around(nn(K, 4, S), 1.6 * S, (dx, dz) => K.toss('cracker', 0.5 * B(S), { x, y: 2, z }, x + dx, z + dz, 0.6, 1.6, (lx, lz) => K.popProp('cracker', 0.5 * B(S), lx, lz, 1.4, { y: 0.05 }), { spin: 10 })); hold(K, x, z, 2.8, 'root', 1.6, { icon: '👟' }, S); });
      K.later(1.4, () => { K.snd('squish'); K.pool(x, z, 3 * S, 0xfff0e0, 3, 0.7); word(K, x, z, 'GLOOP!', '#fff0e0', '#5a2a10', S); });
      if (finale(C)) K.later(0.3, () => { K.pool(x, z, 9, 0x5a2a10, 5, 0.7); K.popProp('mallow', 1.2, x, z, 3, { grow: 0.8, s: 3, stand: true }); K.cloudMound(x, z, 2.5, 10, [0xfff0e0, 0xd8a86a], { h: 3, size: 2.6, life: 2.4, out: 0.4 }); });
      return false; },
    // S13. LITTLE PLANET: little planets orbit, rubble floats up in low gravity, then a crater pulse (its moon every 20 s is its own)
    planet(K, C, x, z, S = 1) { K.snd('hum'); K.light(x, z, 0xb86aff, 1.3 * S, 2.8); K.ringAt(x, z, 0.3, 2.4 * S, 0.5, 0xb86aff);
      const n = nn(K, 4, S); for (let i = 0; i < n; i++) K.prop('planet', 0.5 * B(S), { x, y: 1.4, z, s: 0, f(it) { const a = it.t * 2.2 + i * 6.28 / n, k = it.t / 2; it.x = x + cos(a) * 1.9 * S; it.z = z + sin(a) * 1.9 * S; it.y = (1.3 + sin(a * 2) * 0.4) * B(S); it.ry += 0.05; it.s = k < 0.15 ? ease(k / 0.15) : k > 0.85 ? max(0, (1 - k) / 0.15) : 1; return k < 1; } });
      K.ringAt(x, z, 1.9 * S, 1.9 * S, 2, 0xd8b4ff, { pulse: true });
      const r = nn(K, 8, S); for (let i = 0; i < r; i++) { const a = rnd(0, 6.28), d = rnd(0.4, 2.2) * S, px = x + cos(a) * d, pz = z + sin(a) * d, top = rnd(1, 2.4) * B(S); K.prop('rubble', 0.4 * B(S), { x: px, y: 0, z: pz, rx: rnd(0, 3), f(it, dt) { const k = it.t / 1.8; it.y = k < 0.8 ? top * ease(min(1, k / 0.6)) : top * (1 - ease((k - 0.8) / 0.2)); it.rx += dt * 1.5; it.ry += dt; return k < 1; } }); }
      K.later(0.2, () => hold(K, x, z, 2.8, 'float', 1.6, { h: 0.7 }, S));
      K.later(1.8, () => { K.snd('bass'); K.gdecal('cracks', x, z, 5 * S, 0xb86aff, 2.2, { grow: 0.2 }); K.ringAt(x, z, 0.4, 3.4 * S, 0.5, 0xffffff); K.cloudMound(x, z, 2.4 * S, 12, [0x8a7a9a, 0xb8a8c8, 0x6a5a7a], { h: 0.8, size: 1.8 * B(S), life: 1.4, out: 1.4 }); K.burst(x, 0.8, z, 4.5 * B(S), 0xd8b4ff, 0.4); word(K, x, z, 'THOOM!', '#d8b4ff', '#2a0a4a', S); K.jolt(0.25); K.punch(0.05 * S); });
      if (finale(C)) K.later(0.3, () => { K.prop('planet', 3, { x, y: 12, z, f(it) { const k = min(1, it.t / 1.4); it.y = 12 - 9.5 * ease(k); it.ry += 0.02; return it.t < 2.6; } }); K.later(1.4, () => { K.snd('boom8'); K.ringAt(x, z, 2, 12, 1.2, 0xb86aff); K.ringAt(x, z, 2, 10, 1.4, 0xffd24a); }); });
      return false; },
    // S14. WARP RING: two portals open, junk blinks from one to the other, then they snap shut
    wormhole(K, C, x, z, S = 1) { K.snd('warp'); const b = K.spotFrom(x, z, 2.6 * S, 4 * S); K.light(x, z, 0x3a7aff, 1.2 * S, 2.6);
      for (const [px, pz] of [[x, z], [b.x, b.z]]) { K.popProp('portal', 1.1 * B(S), px, pz, 2.2, { y: 0.1, ry: 0, spin: 3, grow: 0.3 }); K.glow(px, pz, 1.5 * S, 0x3a7aff, 2.2, 0.5); K.gdecal('swirl', px, pz, 2.6 * S, 0xff9a3a, 2.2, { spin: 5 }); }
      K.every(nn(K, 6, S), 0.22, (i) => { const fromA = i % 2 === 0, f = fromA ? { x, z } : b, t = fromA ? b : { x, z }; K.snd('tpPop'); K.toss(pick(['chair', 'table', 'cube', 'tp', 'drum']), 0.35 * B(S), { x: f.x, y: 0.2, z: f.z }, t.x, t.z, 0.4, 1.4, (lx, lz) => K.sparks(lx, 0.3, lz, 5, [0x3a7aff, 0xff9a3a]), { spin: 8 }); }, 0.3);
      K.later(0.3, () => hold(K, x, z, 2.6, 'glitch', 1.4, { icon: '❓' }, S));
      K.later(1.95, () => { K.snd('suck'); for (const [px, pz] of [[x, z], [b.x, b.z]]) { K.ringAt(px, pz, 2 * S, 0.1, 0.35, 0x3a7aff); K.burst(px, 0.6, pz, 3 * B(S), 0xff9a3a, 0.35); } word(K, x, z, 'ZWOOP!', '#9ad0ff', '#8a3a0a', S); });
      if (finale(C)) K.later(0.3, () => { const pts = []; around(6, 7, (dx, dz) => pts.push([x + dx, z + dz])); pts.forEach(([px, pz], i) => K.popProp('portal', 1, px, pz, 2.6, { y: 0.1, spin: 4, delay: i * 0.08 })); K.later(2.6, () => { K.snd('suck'); K.ringAt(x, z, 9, 0.5, 0.6, 0xff9a3a); }); });
      return false; },
    // S15. WIREFRAME: the street turns to a glowing grid, a scan sweeps across, and cubes break off and float up
    grid(K, C, x, z, S = 1) { K.snd('scan'); K.light(x, z, 0x3af0ff, 1.2 * S, 2.6); const g = 0.6 * S, N = 4;
      for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const d = Math.hypot(i, j); if (d > N + 0.3 || Math.random() > K.detail + 0.2) continue; K.tiles.add({ x: x + i * g, y: 0.14, z: z + j * g, s: g * 0.86, c: 0x3af0ff, life: 2, k: 0, f(it) { const t = it.t - d * 0.06; it.k = t < 0 ? 0 : t < 0.15 ? t / 0.15 : max(0, 1 - (t - 0.15) / 1.5) * (0.6 + 0.4 * sin(it.t * 14 + d)); return true; } }); }
      const W = N * g * 2; K.glowBars.add({ x: x - W / 2, y: 0.8, z, sx: 0.12, sy: 1.6 * B(S), sz: W, c: 0x9afaff, life: 1.2, f(it) { it.x = x - W / 2 + W * ease(min(1, it.t / 1.1)); return true; } });
      K.later(0.3, () => { K.snd('delete'); for (let i = 0; i < nn(K, 14, S); i++) { const px = x + rnd(-2, 2) * S, pz = z + rnd(-2, 2) * S, vy = rnd(0.8, 1.6); K.cubes.add({ x: px, y: 0.2, z: pz, s: rnd(0.12, 0.26) * B(S), c: pick([0x3af0ff, 0x1a8aaa, 0xffffff]), life: 1.8, f(it, dt) { it.y += vy * dt; it.ry += dt * 3; if (it.t > 1.4) it.s *= 0.9; return true; } }); } hold(K, x, z, 2.6, 'glitch', 1.3, {}, S); });
      K.later(1.3, () => { K.snd('bass'); K.ringAt(x, z, 0.3, 3.2 * S, 0.45, 0x3af0ff); word(K, x, z, 'DELETED!', '#9afaff', '#0a3a4a', S); });
      if (finale(C)) K.later(0.5, () => { for (const s of [1, -1]) K.glowBars.add({ x: x - 9 * s, y: 1, z, sx: 0.2, sy: 4, sz: 18, c: 0x3af0ff, life: 1.8, f(it) { it.x = x - 9 * s + 18 * s * ease(min(1, it.t / 1.6)); return true; } }); K.snd('scan'); });
      return false; },
    // S16. ECLIPSE: a dark ring blooms, the light goes, a golden rim spreads, and it lets go in a flare (its stealth is its own)
    void(K, C, x, z, S = 1) { K.snd('bass'); K.later(0.1, () => K.snd('hum'));
      K.discAt(x, z, 3 * S, 0x0a0612, 2.4); K.discAt(x, z, 2 * S, 0x000000, 2.4, { y: 0.125 }); K.ringAt(x, z, 0.4, 3 * S, 1.2, 0xffd24a); K.ringAt(x, z, 2.9 * S, 3.2 * S, 2.2, 0xffe08a, { pulse: true });
      K.later(0.3, () => hold(K, x, z, 3, 'stun', 1.2, { icon: '😎' }, S));
      K.later(1.5, () => { K.snd('chime'); K.flare(x, 1.6, z, 5 * B(S), 0xffd24a, 0.8); K.burst(x, 1.2, z, 7 * B(S), 0xffe08a, 0.6); K.ringAt(x, z, 1, 4.2 * S, 0.6, 0xffd24a); K.sparkle(x, 0.5, z, 24, 3.4 * S, [0xffd24a, 0xffffff, 0x8a5aff], { h: 2.6 * S, rise: 0.8, size: 0.5, life: 1.2 }); word(K, x, z, 'FLARE!', '#ffe08a', '#1a0a2a', S); K.punch(0.05 * S); K.jolt(0.2); hold(K, x, z, 3.4, 'flee', 1.2, { x, z }, S, { fresh: true }); });
      if (finale(C)) K.later(0.3, () => { K.discAt(x, z, 9, 0x0a0612, 3.2); K.later(2.4, () => { K.ringAt(x, z, 2, 13, 1.6, 0xffd24a); K.flare(x, 3, z, 10, 0xffe08a, 1); }); });
      return false; },
    // S17. TOON SAUCER: a giant anvil drops, the street squashes flat and springs back, stars pop out (BONK!)
    toon(K, C, x, z, S = 1) { K.snd('whistleDown'); K.light(x, z, 0xffe24a, 1.1 * S, 2.6); K.ringAt(x, z, 1.6 * S, 1.6 * S, 0.5, 0x1a1a1a, { pulse: true });
      K.toss('anvil', 0.9 * B(S), { x, y: 10, z }, x, z, 0.5, 0, () => { K.snd('clang'); K.jolt(0.3); K.punch(0.06 * S); K.popProp('anvil', 0.9 * B(S), x, z, 1.6, { ry: 0, stand: true, tick(it, dt, t) { it.sy = 1 - 0.4 * max(0, 1 - t * 3) * abs(cos(t * 18)); } });
        K.discAt(x, z, 2.6 * S, 0x1a1a1a, 0.7, { tick(it) { it.sx = it.sz = 1 + sin(it.t * 14) * 0.15; } }); K.ringAt(x, z, 0.5, 3.2 * S, 0.45, 0xffe24a); K.cloudMound(x, z, 1.8 * S, 10, [0xffffff, 0xe8e0d8], { h: 0.4, size: 1.4 * B(S), life: 1, out: 1.6 });
        word(K, x, z, 'BONK!', '#ffe24a', '#ff2a2a', S); K.sparkle(x, 1.5, z, 16, 1.2 * S, [0xffe24a, 0xffffff], { h: 1, size: 0.6, life: 1 }); hold(K, x, z, 2.6, 'stun', 1.5, { stars: true }, S);
        around(nn(K, 5, S), 1, (dx, dz, i) => K.picture('star', x + dx * 1.2 * S, 0.6, z + dz * 1.2 * S, 0.6 * B(S), 0.6 * B(S), 0.9, { delay: i * 0.05 })); });
      K.later(1.0, () => { K.snd('boing'); K.ringAt(x, z, 0.3, 2.4 * S, 0.4, 0xff2a2a); });
      if (finale(C)) K.later(0.5, () => { K.comic(x, z, 'KA-BLAM!', '#ffe24a', '#3a6aff', 4, 6); K.rain('anvil', 0.4, x, z, 6, { r0: 2, r1: 7, gap: 0.2 }); });
      return false; },
    // S18. NOIR SAUCER: the street goes black and white under a spotlight, a detective's shadow, a flashbulb and a chalk outline
    noir(K, C, x, z, S = 1) { K.snd('jazz'); K.later(0.2, () => K.snd('rain')); K.light(x, z, 0xffffff, 1.4 * S, 2.6);
      K.discAt(x, z, 3.2 * S, 0x8a8a8a, 2.6); K.beam(x, z, 1.2 * B(S), 7 * S, 0xfff8e0, 2.2, { a: 0.7 }); K.picture('detective', x + 1.2 * S, 0, z - 0.6 * S, 1.2 * B(S), 2.4 * B(S), 2.2);
      K.sparkle(x, 0, z, 30, 3 * S, [0xd8d8d8, 0xffffff], { h: 5, rise: -3, size: 0.25, life: 0.8, spread: 1.6 });
      K.later(0.2, () => hold(K, x, z, 3, 'freeze', 1.6, { noBlock: true, icon: '❗', cols: [0x9a9a9a, 0x5a5a5a, 0xc8c8c8, 0x3a3a3a] }, S));
      K.later(1.3, () => { K.snd('shutter'); K.flash(x, z, 2.4 * B(S), 0xffffff, 1.5); K.burst(x, 1.5, z, 5 * B(S), 0xffffff, 0.3); K.decal('chalk', x, z, 1.6 * B(S), 2.4, rnd(-0.4, 0.4)); for (const o of K.near(x, z, 2.6 * S).slice(0, 3)) K.decal('chalk', o.position.x, o.position.z, 1.1, 2); word(K, x, z, 'SNAP!', '#e8e8e8', '#0a0a0a', S); });
      if (finale(C)) K.later(0.4, () => { K.discAt(x, z, 9, 0x8a8a8a, 3.4); for (let i = 0; i < 3; i++) { const a = i * 2.1; K.beam(x + cos(a) * 4, z + sin(a) * 4, 1.4, 9, 0xfff8e0, 3, { a: 0.6 }); } K.later(2.6, () => { K.snd('shutter'); K.flash(x, z, 5, 0xffffff, 3); }); });
      return false; },
    // S19. SLASHER SAUCER: three red-black ribbons sweep round, leaving grooves, and a horror-movie title bursts out
    slasher(K, C, x, z, S = 1) { K.snd('synth'); K.later(0.1, () => K.snd('swish')); K.light(x, z, 0xff1a2a, 1.3 * S, 2.6, { flicker: 0.2 });
      for (let i = 0; i < 3; i++) K.later(i * 0.18, () => { K.snd('swish'); sweep(K, x, z, 3 * S, 0.22 * B(S), i === 1 ? 0x3a0a10 : 0xff1a2a, 1.1, i * 2.1, 6 + i, 0.5 + i * 0.3); const a = rnd(0, 6.28), L = 2.6 * S; K.barAt({ x: x - cos(a) * L / 2, z: z - sin(a) * L / 2 }, { x: x + cos(a) * L / 2, z: z + sin(a) * L / 2 }, 0.14 * B(S), 0x1a0408, 2.4); });
      K.later(0.3, () => hold(K, x, z, 3, 'flee', 1.4, { x, z, icon: '😱' }, S));
      K.later(1.2, () => { K.snd('cymbal'); K.burst(x, 1.4, z, 6 * B(S), 0xff1a2a, 0.5); cubesOut(K, x, 0.6, z, 14, [0xff1a2a, 0x1a0408, 0xff6a6a], 0.12 * B(S), 4); word(K, x, z, 'EEEK!', '#ff3a4a', '#0a0004', S); K.punch(0.05 * S); });
      if (finale(C)) K.later(0.3, () => { for (let i = 0; i < 6; i++) K.later(i * 0.12, () => sweep(K, x, z, 9, 0.35, i % 2 ? 0x3a0a10 : 0xff1a2a, 1.8, i, 4 + i, 0.6 + i * 0.25)); K.later(1.8, () => K.comic(x, z, 'THE END?', '#ff3a4a', '#0a0004', 3.4, 5)); });
      return false; },
    // S20. DISCO SAUCER: a mirror ball comes down, the street lights up in tiles, everyone dances, and a bass pulse throws stars
    disco(K, C, x, z, S = 1) { K.snd('funk'); K.later(1.2, () => K.snd('funk')); K.light(x, z, 0xff6ad8, 1.4 * S, 3);
      K.prop('mirrorball', 0.8 * B(S), { x, y: 7 * S, z, f(it, dt) { it.y = max(2.6 * B(S), it.y - dt * 7); it.ry += dt * 2.5; if (Math.random() < dt * 10 * K.detail) K.sparkle(it.x, it.y, it.z, 1, 1.2, GLITTER, { h: 0.5, size: 0.4, life: 0.5 }); return it.t < 2.6; } });
      const g = 0.62 * S, N = 3; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { if (Math.hypot(i, j) > N + 0.4 || Math.random() > K.detail + 0.25) continue; const c0 = (i + j + 9) % 4; K.tiles.add({ x: x + i * g, y: 0.14, z: z + j * g, s: g * 0.88, c: GLITTER[c0], life: 2.6, f(it) { const ph = Math.floor(it.t * 4); it.c = GLITTER[(c0 + ph) % 4]; it.k = it.t < 0.2 ? it.t / 0.2 : it.t > 2.2 ? max(0, (2.6 - it.t) / 0.4) : 0.8; return true; } }); }
      for (let i = 0; i < 3; i++) K.beam(x + cos(i * 2.1) * 1.4 * S, z + sin(i * 2.1) * 1.4 * S, 0.35 * B(S), 6 * S, GLITTER[i], 2.4, { a: 0.6, delay: 0.3 });
      K.later(0.4, () => hold(K, x, z, 3.2, 'dance', 2, { icon: '🎵' }, S));
      for (let i = 0; i < 3; i++) K.later(0.6 + i * 0.6, () => { K.snd('bass'); K.ringAt(x, z, 0.4, 3 * S, 0.5, GLITTER[i]); K.sparkle(x, 0.3, z, 12, 2.8 * S, GLITTER, { h: 2, size: 0.5, life: 0.7 }); });
      K.later(1.0, () => word(K, x, z, 'GROOVY!', '#ff8ae0', '#1a0a4a', S));
      if (finale(C)) K.later(0.3, () => { K.prop('mirrorball', 3, { x, y: 14, z, f(it, dt) { it.y = max(6, it.y - dt * 6); it.ry += dt * 1.5; return it.t < 3.4; } }); for (let i = 0; i < 6; i++) K.beam(x + cos(i) * 6, z + sin(i) * 6, 0.6, 10, GLITTER[i % 4], 3, { a: 0.6, delay: 0.6 }); });
      return false; },
    // S21. BIT SAUCER: a mystery block drops and jumps, bursts into blocky rings and coins, and the score pops up
    bit(K, C, x, z, S = 1) { K.snd('jump8'); K.light(x, z, 0x3a8aff, 1.2 * S, 2.6);
      K.toss('qblock', 0.7 * B(S), { x, y: 8, z }, x, z, 0.45, 0, () => { K.snd('clunk'); K.jolt(0.15); K.popProp('qblock', 0.7 * B(S), x, z, 1.0, { ry: 0, stand: true, tick(it, dt, t) { it.y = abs(sin(t * 7)) * 0.8 * B(S) * max(0, 1 - t); } });
        K.later(0.9, () => { K.snd('boom8'); K.snd('coin8'); for (let r = 1; r <= 3; r++) { const n = nn(K, 8 + r * 4, S), R = r * 0.9 * S; K.later(r * 0.08, () => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; K.cubes.add({ x: x + cos(a) * 0.3, y: 0.25, z: z + sin(a) * 0.3, s: 0.2 * B(S), c: r % 2 ? 0x3a6aff : 0xffd24a, life: 0.6, f(it) { const k = it.t / 0.6; it.x = x + cos(a) * R * ease(k); it.z = z + sin(a) * R * ease(k); it.s = 0.2 * B(S) * (1 - k * 0.7); return true; } }); } }); }
          around(nn(K, 6, S), 1, (dx, dz) => K.toss('coin', 0.3 * B(S), { x, y: 1, z }, x + dx * 2 * S, z + dz * 2 * S, 0.6, 1.8, (lx, lz) => K.sparkle(lx, 0.3, lz, 3, 0.3, GOLD, { h: 0.4, size: 0.4, life: 0.5 }), { yaw: 12 }));
          word(K, x, z, pick(['+100', '1UP!', 'COMBO!']), '#ffd24a', '#1a1a6a', S); K.punch(0.04 * S); hold(K, x, z, 2.6, 'hop', 1.2, { h: 0.4, icon: '⭐' }, S); }); });
      if (finale(C)) K.later(0.5, () => { K.popProp('qblock', 2.4, x, z, 2.4, { stand: true, grow: 0.5 }); K.later(2.2, () => { K.snd('jackpot'); K.rain('coin', 0.3, x, z, 16, { r0: 1, r1: 8, gap: 0.06 }); }); });
      return false; },
    // S22. CAT SAUCER: a giant ball of yarn unrolls through the street, cats pounce on it, and the yarn snaps away
    cat(K, C, x, z, S = 1) { K.snd('meow'); K.light(x, z, 0xffb06a, 1.1 * S, 2.8); const [a, b] = K.lane(x, z, 4.5 * S), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L;
      const pts = []; for (let i = 0; i <= 6; i++) { const k = i / 6, w = sin(k * PI * 3) * 0.9 * S; pts.push({ x: a.x + dx * k + px * w, z: a.z + dz * k + pz * w }); }
      K.run('yarn', 0.7 * B(S), pts, 4, { stand: true, spin: 8, point(i) { const p0 = pts[i - 1], p1 = pts[i]; if (p0 && p1) K.barAt(p0, p1, 0.1 * B(S), 0xff6aa8, 2.4 - i * 0.12, { y: 0.16, h: 0.06 }); } });
      for (let i = 0; i < nn(K, 3, S); i++) K.later(0.5 + i * 0.3, () => { const t = pick(pts), f = K.spotFrom(t.x, t.z, 1.4, 2.4); K.snd('meow'); K.toss('cat', 0.55 * B(S), { x: f.x, y: 0, z: f.z }, t.x, t.z, 0.55, 1.4, (lx, lz) => { K.popProp('cat', 0.55 * B(S), lx, lz, 1, { stand: true }); hold(K, lx, lz, 1.2, 'stun', 1, { icon: '😺' }, S); }); });
      K.later(0.4, () => hold(K, (a.x + b.x) / 2, (a.z + b.z) / 2, 2.6, 'root', 1.6, { icon: '🧶' }, S));
      K.later(2.0, () => { K.snd('twang'); for (const p of pts) K.sparkle(p.x, 0.3, p.z, 3, 0.4, [0xff6aa8, 0xffc0dc], { h: 0.5, size: 0.4, life: 0.5 }); word(K, x, z, 'MEOW!', '#ffc0dc', '#5a1a3a', S); });
      if (finale(C)) K.later(0.3, () => { K.picture('paw', x, 3, z, 7, 7, 2.2); K.popProp('yarn', 2.4, x, z, 2.6, { stand: true, grow: 0.5, spin: 2 }); });
      return false; },
    // S23. GOLD SAUCER: a golden pillar bursts up, coins fountain out and spin in a ring, and people reach for them
    cash(K, C, x, z, S = 1) { K.snd('kaching'); K.later(0.3, () => K.snd('coins')); K.light(x, z, 0xffd24a, 1.5 * S, 2.8);
      K.beam(x, z, 0.7 * B(S), 7 * S, 0xffd24a, 2); K.columns.add({ x, y: 0, z, c: 0xffd24a, sx: 0.9 * B(S), sz: 0.9 * B(S), sy: 0, life: 2, f(it) { const k = it.t / 2; it.sy = 4 * S * (k < 0.2 ? ease(k / 0.2) : k > 0.8 ? max(0, (1 - k) / 0.2) : 1); return true; } });
      K.every(nn(K, 12, S), 0.07, () => { const a = rnd(0, 6.28), r = rnd(1, 3) * S; K.toss('coin', 0.28 * B(S), { x, y: 4 * S, z }, x + cos(a) * r, z + sin(a) * r, 0.7, 1.2, (lx, lz) => K.sparkle(lx, 0.2, lz, 2, 0.3, GOLD, { h: 0.3, size: 0.4, life: 0.5 }), { yaw: 14 }); }, 0.2);
      const n = nn(K, 10, S); for (let i = 0; i < n; i++) K.prop('coin', 0.3 * B(S), { x, y: 1.2, z, s: 0, f(it) { const a = it.t * 2.6 + i * 6.28 / n, k = it.t / 2.2; it.x = x + cos(a) * 1.8 * S; it.z = z + sin(a) * 1.8 * S; it.y = 1.2 * B(S) + sin(a * 3) * 0.15; it.ry = a * 3; it.s = k < 0.15 ? ease(k / 0.15) : k > 0.85 ? max(0, (1 - k) / 0.15) : 1; return k < 1; } });
      K.later(0.4, () => hold(K, x, z, 4, 'lure', 1.6, { x, z, v: 0.9, icon: '🤑' }, S));
      K.later(1.6, () => { K.snd('jackpot'); K.burst(x, 1.4, z, 6 * B(S), 0xffd24a, 0.5); K.picture('dollar', x, 2.6 * B(S), z, 1.4 * B(S), 1.4 * B(S), 1.2); word(K, x, z, 'JACKPOT!', '#ffd24a', '#3a2a00', S); K.punch(0.04 * S); });
      if (finale(C)) K.later(0.4, () => { K.prop('coin', 3, { x, y: 4, z, rx: PI / 2, f(it, dt) { it.ry += dt * 4; return it.t < 3; } }); K.rain('coin', 0.3, x, z, 18, { r0: 1, r1: 9, gap: 0.06 }); });
      return false; },
    // S24. BATH SAUCER: a giant rubber duck bounces in a ring of foam, and bubbles swell and pop in waves
    duck(K, C, x, z, S = 1) { K.S('splash'); K.snd('squeak'); K.light(x, z, 0x9ad8ff, 1.1 * S, 2.6);
      K.popProp('duck', 0.7 * B(S), x, z, 2.2, { stand: true, s: 2.2, ry: rnd(0, 6.28), tick(it, dt, t) { it.y = abs(sin(t * 5)) * 1.1 * B(S) * max(0, 1 - t / 2); } });
      K.pool(x, z, 2.6 * S, 0xd8f0ff, 3.4, 0.6); around(nn(K, 10, S), 2.3 * S, (dx, dz, i) => K.cloud(x + dx, 0.3, z + dz, 1.4 * B(S), pick([0xffffff, 0xe8f8ff]), { life: 2, rise: 0.15, a: 0.95, delay: i * 0.02 }));
      for (let w = 0; w < 3; w++) K.later(0.3 + w * 0.5, () => { K.snd('quack'); for (let i = 0; i < nn(K, 6, S); i++) { const a = rnd(0, 6.28), r = rnd(0.5, 2.6) * S, sz = rnd(0.4, 0.8) * B(S); K.flares.add({ x: x + cos(a) * r, y: rnd(0.3, 1.2), z: z + sin(a) * r, s: 0, c: pick([0xdff4ff, 0xffd0f0, 0xffffff]), k: 0.6, life: 0.9, f(it, dt) { const k = it.t / 0.9; it.s = sz * ease(min(1, k * 1.4)); it.y += dt * 0.6; if (k > 0.9 && !it.p) { it.p = 1; K.sparks(it.x, it.y, it.z, 3, [0xffffff], { speed: 2, up: 1, life: 0.3 }); } return true; } }); } });
      K.later(0.4, () => K.pushOut(x, z, 2.8 * S, 2.2, { t: 1, d: { spin: 10 }, max: Math.round(9 * S) }));
      K.later(0.9, () => word(K, x, z, 'SQUEAK!', '#fff07a', '#ff7a1a', S));
      if (finale(C)) K.later(0.3, () => { K.popProp('duck', 3, x, z, 3, { stand: true, grow: 0.6 }); K.domes.add({ x, y: 0, z, s: 0, c: 0xdff4ff, life: 3, f(it) { const k = it.t / 3; it.s = 8 * ease(min(1, k * 2)) * (k > 0.85 ? max(0, (1 - k) / 0.15) : 1); return true; } }); });
      return false; },
    // S25. MOO SAUCER: hay bales roll out, a herd of cows charges through the street, and they vanish in a cloud of dust
    cow(K, C, x, z, S = 1) { K.snd('moo'); K.later(0.2, () => K.snd('cowbell')); K.light(x, z, 0xfff0c0, 1.1 * S, 2.8);
      around(nn(K, 4, S), 1, (dx, dz) => K.run('hay', 0.5 * B(S), [{ x, z }, { x: x + dx * 3 * S, z: z + dz * 3 * S }], 3.5, { stand: true, spin: 6, end: (it) => K.cloud(it.x, 0.3, it.z, 1, 0xe8c86a, { life: 0.8, rise: 0.4 }) }));
      K.spray(x, 0.4, z, 20, HAY, { speed: 4, up: [2, 4], size: 0.1 });
      K.later(0.4, () => { K.snd('hooves'); const [a, b] = K.lane(x, z, 6 * S), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L, back = { x: a.x - dx / L * 3 * S, z: a.z - dz / L * 3 * S };
        for (let i = 0; i < nn(K, 4, S); i++) { const off = (i - 1.5) * 0.7 * S; K.later(i * 0.1, () => K.run('cow', 0.85 * B(S), [{ x: back.x + px * off, z: back.z + pz * off }, { x: b.x + px * off, z: b.z + pz * off }], 6, { stand: true, bob: 12, bobH: 0.12, move(it) { if (Math.random() < 0.3 * K.detail) K.cloud(it.x, 0.2, it.z, 0.9, 0xd8c8a0, { life: 0.8, rise: 0.4, a: 0.7 }); }, end: (it) => { K.cloud(it.x, 0.4, it.z, 1.6, 0xe8e0c8, { life: 1, rise: 0.6 }); K.snd('poof'); } })); }
        K.later(0.3, () => hold(K, (a.x + b.x) / 2, (a.z + b.z) / 2, 2.4, 'push', 0.8, { vx: px * 2.5, vz: pz * 2.5, hop: 0.4, spin: 6 }, S)); });
      K.later(1.4, () => word(K, x, z, 'MOOO!', '#ffffff', '#3a2a1a', S));
      if (finale(C)) K.later(0.3, () => { K.cloudMound(x, z, 3, 14, [0xffffff, 0x2a2a2a, 0xffffff], { h: 6, size: 3, life: 3, out: 0.2 }); K.later(1, () => K.snd('moo')); });
      return false; },
    // S26. DOODLE SAUCER: the street turns to paper, a pencil draws a monster, scribbled hands pop out, and it is all rubbed out
    doodle(K, C, x, z, S = 1) { K.snd('pencil'); K.light(x, z, 0xffffff, 1.1 * S, 2.8); K.discAt(x, z, 3 * S, 0xf8f8f4, 2.8);
      const R = 2.6 * S, N = 16, pts = []; for (let i = 0; i <= N; i++) { const a = i / N * 6.283; pts.push({ x: x + cos(a) * R * rnd(0.95, 1.05), z: z + sin(a) * R * rnd(0.95, 1.05) }); }
      K.run('pencil', 0.6 * B(S), pts, 9, { stand: true, point(i) { if (pts[i - 1]) K.barAt(pts[i - 1], pts[i], 0.09 * B(S), 0x1a3aa8, 2.4 - i * 0.05, { y: 0.15, h: 0.03 }); } });
      K.later(0.5, () => { K.snd('scratch'); K.picture('monster', x, 0, z, 2.4 * B(S), 2.4 * B(S), 1.8); hold(K, x, z, R, 'freeze', 1.5, { noBlock: true, icon: '✏️' }, S); });
      K.later(0.9, () => around(nn(K, 3, S), 1.6 * S, (dx, dz, i) => K.picture('hand', x + dx, 0.2, z + dz, 0.8 * B(S), 0.8 * B(S), 1, { delay: i * 0.1 })));
      K.later(2.0, () => { K.snd('rip'); K.run('eraser', 0.5 * B(S), [{ x: x - R, z }, { x: x + R, z }], 9, { stand: true }); K.cloudMound(x, z, R, 10, [0xffc0c8, 0xffffff], { h: 0.4, size: 1.2 * B(S), life: 0.8, out: 0.6 }); word(K, x, z, 'SCRIBBLE!', '#ffffff', '#1a3aa8', S); });
      if (finale(C)) K.later(0.4, () => { K.discAt(x, z, 9, 0xf8f8f4, 3.6); K.picture('monster', x, 0, z, 6, 6, 3); K.later(2.8, () => K.snd('rip')); });
      return false; },
    // S27. SAUCER NOT FOUND: error windows pop up, colour bands ripple, missing-texture tiles, and a CRASH! clears it all
    glitch(K, C, x, z, S = 1) { K.snd('glitch'); K.later(0.2, () => K.snd('error')); K.light(x, z, 0xff2ad0, 1.2 * S, 2.6);
      for (let i = 0; i < nn(K, 6, S); i++) K.later(i * 0.12, () => { K.snd('error'); const a = rnd(0, 6.28), r = rnd(0.4, 2.2) * S; K.picture(pick(['error', 'e404', 'nan']), x + cos(a) * r, rnd(0.4, 1.6) * B(S), z + sin(a) * r, 1.3 * B(S), 1 * B(S), 1.8 - i * 0.12); });
      RGB.forEach((c, i) => K.later(0.1 + i * 0.07, () => K.ringAt(x + (i - 1) * 0.15, z, 0.3, 3 * S, 0.7, c)));
      const g = 0.55 * S; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if (Math.random() > 0.55 * (K.detail + 0.3)) continue; K.tiles.add({ x: x + i * g, y: 0.14, z: z + j * g, s: g * 0.9, c: (i + j) % 2 ? 0xff2ad0 : 0x3a6aff, life: 1.7, f(it) { it.k = (Math.floor(it.t * 8 + i) % 3 ? 0.85 : 0.2) * (it.t > 1.4 ? max(0, (1.7 - it.t) / 0.3) : 1); return true; } }); }
      K.later(0.3, () => hold(K, x, z, 2.8, 'glitch', 1.5, { cols: [0xff2a4a, 0x2aff6a, 0x3a6aff, 0xffffff] }, S));
      K.later(1.6, () => { K.snd('stamp'); K.flash(x, z, 1.6 * B(S), 0xff2ad0); cubesOut(K, x, 0.5, z, 16, RGB, 0.12 * B(S), 4); K.comic(x, z, 'CRASH!', '#ff2a4a', '#ffffff', 2.2 * B(S), 2.6 + 0.6 * S); K.punch(0.04 * S); });
      K.later(2.1, () => K.snd('boot'));
      if (finale(C)) K.later(0.3, () => { K.discAt(x, z, 8, 0x2a3aff, 3); K.picture('error', x, 3, z, 6, 4.5, 2.6); K.later(2.6, () => { K.snd('ding'); K.ringAt(x, z, 1, 11, 1, 0xffffff); }); });
      return false; },
  },
  walker: {},
};
// the walker's shows: the saucer's of the same set, but for its own three (Candy Stilts, Lava Legs, Void Walker) and its ghosts
// (people run from the Spook Walker rather than walk to it)
const W = SHOWS.walker;
for (const k of Object.keys(SHOWS.ufo)) W[k] = SHOWS.ufo[k];
Object.assign(W, {
  // W00. THE WALKER'S OWN LOOK: a heavy pulse and a ring of dust
  plain(K, C, x, z, S = 1) { SHOWS.ufo.plain(K, C, x, z, S); K.gdecal('cracks', x, z, 4.4 * S, 0xb8a888, 2.2, { grow: 0.2 }); K.cloudMound(x, z, 2.4 * S, 10, [0xd8d0c8, 0xb8b0a8], { h: 0.4, size: 1.4 * B(S), life: 1.2, out: 1.6 }); return false; },
  // W03. CANDY STILTS: a slab of hard candy cracks, a gum bubble swells and pops, rainbow shards everywhere
  christmas(K, C, x, z, S = 1) { K.snd('crunch8'); K.light(x, z, 0xff6a9a, 1.3 * S, 2.6);
    for (let i = 0; i < 4; i++) K.discAt(x, z, (2.8 - i * 0.6) * S, i % 2 ? 0xffffff : 0xff3a5a, 2.4, { y: 0.12 + i * 0.004 }); K.gdecal('cracks', x, z, 6 * S, 0xffffff, 2.2, { grow: 0.2 });
    K.later(0.2, () => { K.snd('stretch'); K.domes.add({ x, y: 0, z, s: 0, c: 0xff8ac8, life: 1.2, f(it) { it.s = 2.3 * S * ease(min(1, it.t / 1.1)) * (1 + sin(it.t * 14) * 0.03); return true; } }); hold(K, x, z, 2.6, 'root', 1.4, { icon: '🍬' }, S); });
    K.later(1.4, () => { K.snd('popper'); K.burst(x, 1, z, 6 * B(S), 0xff8ac8, 0.4); K.spray(x, 1, z, 30, [0xff8ac8, 0xffc0e0, 0xffffff], { speed: 6, up: [2, 5], size: 0.14, soft: true }); cubesOut(K, x, 0.6, z, 18, [0xff3a5a, 0xffe24a, 0x7dff9a, 0x3a8aff, 0xffffff], 0.13 * B(S), 5); word(K, x, z, 'POP!', '#ffc0e0', '#8a0a3a', S); K.punch(0.04 * S); });
    if (finale(C)) K.later(0.3, () => { K.domes.add({ x, y: 0, z, s: 0, c: 0xff8ac8, life: 2.4, f(it) { it.s = 8 * ease(min(1, it.t / 2.2)); return it.t < 2.3; } }); K.later(2.3, () => { K.snd('popper'); K.ringAt(x, z, 6, 12, 1, 0xff8ac8); cubesOut(K, x, 2, z, 40, CANDY, 0.3, 9); }); });
    return false; },
  // W04. LAVA LEGS: a magma pillar bursts up, lava vents open, glowing cracks run out across the street
  fire(K, C, x, z, S = 1) { K.snd('rumble'); K.later(0.2, () => K.snd('sizzle')); K.light(x, z, 0xff4a1a, 1.7 * S, 3, { flicker: 0.35 });
    K.gdecal('cracks', x, z, 8 * S, 0xff5a1a, 2.8, { grow: 0.6 }); K.pool(x, z, 1.6 * S, 0x6a1a08, 4, 0.85);
    K.columns.add({ x, y: 0, z, c: 0xff5a1a, sx: 0.9 * B(S), sz: 0.9 * B(S), sy: 0, life: 1.4, f(it) { it.sy = sin(it.t / 1.4 * PI) * 5 * S; return true; } }); K.beam(x, z, 0.7 * B(S), 6 * S, 0xff7a1a, 1.4); K.spray(x, 0.6, z, 26, LAVA, { up: [7, 10], speed: 2, life: 1.2, size: 0.14 });
    around(nn(K, 5, S), 2.2 * S, (dx, dz, i) => K.later(0.3 + i * 0.12, () => { K.snd('flame'); K.glow(x + dx, z + dz, 0.9 * B(S), 0xff5a1a, 1.8, 0.6); K.flame(x + dx, z + dz, 1.4 * B(S), 0xff7a1a, 1.5, { w: 0.7 }); K.spray(x + dx, 0.3, z + dz, 8, LAVA, { up: [4, 6], speed: 1.5, size: 0.1 }); }));
    K.later(0.3, () => hold(K, x, z, 3, 'flee', 1.4, { x, z, icon: '🔥' }, S));
    K.later(1.2, () => { word(K, x, z, 'KA-BLOOM!', '#ffb04a', '#5a0a08', S); K.jolt(0.25); K.punch(0.05 * S); K.cloudMound(x, z, 1.6 * S, 8, [0x3a2a22, 0x5a4a40], { h: 2.4 * S, size: 1.8 * B(S), life: 2, out: 0.3, each: { rise: 1 } }); });
    if (finale(C)) K.later(0.3, () => { K.domes.add({ x, y: 0, z, s: 0, c: 0xff5a1a, life: 2.6, f(it) { const k = it.t / 2.6; it.s = 4 * ease(min(1, k * 2)) * (k > 0.8 ? max(0, (1 - k) / 0.2) : 1); return true; } }); K.fireRing(x, z, 8, 30, 2, 2.6, { c: LAVA }); });
    return false; },
  // W16. VOID WALKER: a little gravity well opens, junk circles and falls in, and it collapses in a purple ring
  void(K, C, x, z, S = 1) { K.snd('suck'); K.later(0.1, () => K.snd('bass')); K.light(x, z, 0x8a3aff, 1.3 * S, 2.6);
    K.discAt(x, z, 2.4 * S, 0x0a0614, 2.4); K.gdecal('swirl', x, z, 5 * S, 0x8a3aff, 2.2, { spin: 6 }); K.gdecal('arrows', x, z, 6 * S, 0xc89aff, 2, { spin: 2 });
    const n = nn(K, 9, S); for (let i = 0; i < n; i++) { const a0 = rnd(0, 6.28), r0 = rnd(1.6, 2.8) * S; K.prop(pick(['rubble', 'chair', 'cube', 'tp']), 0.3 * B(S), { x, y: 0.4, z, f(it, dt) { const k = min(1, it.t / 1.7), a = a0 + it.t * 4, r = r0 * (1 - ease(k)); it.x = x + cos(a) * r; it.z = z + sin(a) * r; it.y = 0.3 + sin(k * PI) * 1.2; it.rx += dt * 5; it.s = 1 - k * 0.8; return k < 1; } }); }
    K.later(0.2, () => hold(K, x, z, 3, 'spiral', 1.4, { x, z, v: 1.2 }, S));
    K.later(1.7, () => { K.snd('bass'); K.ringAt(x, z, 3.4 * S, 0.2, 0.4, 0x8a3aff); K.later(0.4, () => { K.burst(x, 1, z, 6 * B(S), 0xc89aff, 0.5); K.ringAt(x, z, 0.3, 3.8 * S, 0.6, 0xc89aff); word(K, x, z, 'VWOOMP!', '#c89aff', '#12061e', S); K.punch(0.05 * S); }); });
    if (finale(C)) K.later(0.3, () => { K.discAt(x, z, 7, 0x0a0614, 3); K.gdecal('swirl', x, z, 16, 0x8a3aff, 3, { spin: 4 }); K.later(2.6, () => { K.flare(x, 2, z, 9, 0xc89aff, 0.9); K.ringAt(x, z, 1, 12, 1.2, 0xc89aff); }); });
    return false; },
  // W11. SPOOK WALKER: the saucer's ghosts, but people scatter
  ghost(K, C, x, z, S = 1) { return SHOWS.ufo.ghost(K, Object.assign({}, C, { flee: true }), x, z, S); },
});

// ---- an automatic shot's small hit: the skin's colours (c), and now and then a little more (f) ----
const tiny = (name, s) => (K, x, y, z, m) => K.popProp(name, s * m, x, z, 0.45, { y: max(0, y - 0.2), grow: 0.12 });
export const AUTO = {
  ufo: {
    plain: { c: [0xffffff, 0xff7ae0, 0x7df0ff] },
    poo: { c: SLUDGE, f: (K, x, y, z, m) => K.spray(x, y, z, 6 * m, SLUDGE, { soft: true, speed: 2, up: [1, 3], life: 0.5, size: 0.1 }) },
    halloween: { c: [0xff8a1a, 0xffd24a], f: tiny('pumpkin', 0.16) },
    christmas: { c: ICE, f: (K, x, y, z, m) => { K.ringAt(x, z, 0.2, 0.7 * m, 0.3, 0xdff4ff); K.sparkle(x, y, z, 3 * m, 0.4, [0xffffff], { h: 0.3, rise: -0.5, size: 0.3, life: 0.5 }); } },
    fire: { c: FIRE, f: (K, x, y, z, m) => K.flame(x, z, 0.5 * m, 0xffa040, 0.45, { y: max(0, y - 0.3), w: 0.35 }) },
    shark: { c: [0x5ad8ff, 0xffffff], f: (K, x, y, z, m) => K.splash(x, z, 0.45 * m, 0xd8f6ff, 0.45) },
    easter: { c: PASTEL, f: (K, x, y, z, m) => K.spray(x, y, z, 6 * m, PASTEL, { speed: 2.5, up: [1, 3], life: 0.5, size: 0.08 }) },
    acid: { c: ACID, f: (K, x, y, z, m) => K.spray(x, y, z, 6 * m, ACID, { speed: 1.5, up: [0, 2], life: 0.6, size: 0.08 }) },
    july4: { c: RWB, f: (K, x, y, z, m) => K.burst(x, y, z, 0.7 * m, pick(RWB), 0.3) },
    clown: { c: [0xffffff, 0xff3a5a, 0xffe24a], f: (K, x, y, z, m) => K.spray(x, y, z, 6 * m, CONF, { speed: 2.5, up: [1, 3], life: 0.5, size: 0.07 }) },
    zombie: { c: GREEN, f: (K, x, y, z, m) => K.cloud(x, y, z, 0.6 * m, 0x7a9a5a, { life: 0.7, rise: 0.4, a: 0.6 }) },
    ghost: { c: [0xd8fff0, 0xffffff], f: (K, x, y, z, m) => K.cloud(x, y, z, 0.6 * m, 0xd8fff0, { life: 0.8, rise: 0.8, a: 0.5 }) },
    mallow: { c: [0xfff0e0, 0xffd27a, 0x7a4a22], f: (K, x, y, z, m) => K.sparks(x, y, z, 4 * m, [0xffd27a, 0xffffff], { speed: 2, up: 2, life: 0.4 }) },
    planet: { c: [0xb86aff, 0xffd24a], f: (K, x, y, z, m) => K.sparkle(x, y, z, 3 * m, 0.4, [0xb86aff, 0xffd24a], { h: 0.3, size: 0.35, life: 0.5 }) },
    wormhole: { c: [0x3a7aff, 0xff9a3a], f: (K, x, y, z, m) => { K.ringAt(x, z, 0.1, 0.6 * m, 0.3, 0x3a7aff); K.ringAt(x, z, 0.1, 0.45 * m, 0.3, 0xff9a3a); } },
    grid: { c: [0x3af0ff, 0xffffff], f: (K, x, y, z, m) => cubesOut(K, x, y, z, 3 * m, [0x3af0ff, 0x1a8aaa], 0.07, 1.6) },
    void: { c: [0x5a2a8a, 0xffd24a], f: (K, x, y, z, m) => K.ringAt(x, z, 0.7 * m, 0.1, 0.3, 0xffd24a) },
    toon: { c: [0xffe24a, 0xff2a2a, 0x3a6aff], f: (K, x, y, z, m) => (m > 1 ? K.comic(x, z, pick(['POW!', 'ZAP!', 'BAM!']), '#ffe24a', '#ff2a2a', 0.8, y + 0.8) : K.burst(x, y, z, 0.6, 0xffe24a, 0.25)) },
    noir: { c: [0xd8d8d8, 0xffffff], f: (K, x, y, z, m) => K.flash(x, z, 0.5 * m, 0xffffff, y) },
    slasher: { c: [0xff1a2a, 0x3a0a10], f: (K, x, y, z, m) => { const a = rnd(0, 6.28); K.glowBars.add({ x, y, z, sx: 0.06, sy: 0.06, sz: 0.9 * m, ry: a, rx: rnd(-0.6, 0.6), c: 0xff1a2a, life: 0.25 }); } },
    disco: { c: GLITTER, f: (K, x, y, z, m) => K.sparkle(x, y, z, 3 * m, 0.4, GLITTER, { h: 0.4, size: 0.4, life: 0.5 }) },
    bit: { c: [0x3a6aff, 0xffd24a], f: (K, x, y, z, m) => cubesOut(K, x, y, z, 4 * m, [0x3a6aff, 0xffd24a], 0.07, 1.6) },
    cat: { c: [0xffb06a, 0xffe0c0], f: (K, x, y, z, m) => K.decal('paw', x + rnd(-0.3, 0.3), z + rnd(-0.3, 0.3), 0.5 * m, 1.4) },
    cash: { c: GOLD, f: (K, x, y, z, m) => K.sparkle(x, y, z, 3 * m, 0.4, GOLD, { h: 0.3, size: 0.4, life: 0.5 }) },
    duck: { c: [0xffffff, 0xdff4ff], f: (K, x, y, z, m) => K.flare(x, y, z, 0.45 * m, 0xdff4ff, 0.5) },
    cow: { c: [0xe8c86a, 0xffffff], f: (K, x, y, z, m) => K.spray(x, y, z, 5 * m, HAY, { speed: 2, up: [1, 3], life: 0.5, size: 0.08 }) },
    doodle: { c: [0x1a3aa8, 0x3a3a3a], f: (K, x, y, z, m) => { const a = rnd(0, 6.28), L = 0.5 * m; K.barAt({ x: x - cos(a) * L, z: z - sin(a) * L }, { x: x + cos(a) * L, z: z + sin(a) * L }, 0.06, 0x1a3aa8, 0.8, { y: max(0.15, y), h: 0.03 }); } },
    glitch: { c: RGB, f: (K, x, y, z, m) => cubesOut(K, x, y, z, 4 * m, RGB, 0.07, 1.6) },
  },
  walker: {
    christmas: { c: CANDY, f: (K, x, y, z, m) => cubesOut(K, x, y, z, 3 * m, CANDY, 0.07, 1.6) },
    fire: { c: LAVA, f: (K, x, y, z, m) => K.flame(x, z, 0.5 * m, 0xff5a1a, 0.45, { y: max(0, y - 0.3), w: 0.35 }) },
    void: { c: VOIDC, f: (K, x, y, z, m) => K.ringAt(x, z, 0.7 * m, 0.1, 0.3, 0x8a3aff) },
  },
};

// ---- how the beamed-up rise: a glowing bubble round each (c), sparkles trailing (trail), or inside a prop (p, ps size) ----
export const CAP = {
  ufo: {
    plain: { c: 0x7df0ff, trail: [0xffffff, 0x7df0ff] }, poo: { c: 0x9ab83a, trail: SLUDGE }, halloween: { c: 0xff8a1a, p: 'pumpkin', ps: 0.5, trail: [0xff8a1a, 0xffd24a] },
    christmas: { c: 0xcfeeff, trail: ICE }, fire: { c: 0xff7a2a, trail: FIRE }, shark: { c: 0x5ad8ff, trail: [0xffffff, 0xbff4ff] }, easter: { c: 0xffc0e8, p: 'egg', ps: 0.55, trail: PASTEL },
    acid: { c: 0x7dff3a, trail: ACID }, july4: { c: 0xffffff, trail: RWB }, clown: { c: 0xff5a7a, trail: CONF }, zombie: { c: 0x7dff9a, trail: GREEN }, ghost: { c: 0xd8fff0, trail: [0xffffff, 0xc8fff0] },
    mallow: { c: 0xfff0e0, trail: [0xfff0e0, 0xffd27a] }, planet: { c: 0xb86aff, trail: [0xb86aff, 0xffd24a] }, wormhole: { c: 0x3a7aff, trail: [0x3a7aff, 0xff9a3a] }, grid: { c: 0x3af0ff, trail: [0x3af0ff, 0xffffff] },
    void: { c: 0xffd24a, trail: [0x8a5aff, 0xffd24a] }, toon: { c: 0xffe24a, trail: [0xffe24a, 0xff2a2a, 0x3a6aff] }, noir: { c: 0xe8e8e8, trail: [0xd8d8d8, 0xffffff] }, slasher: { c: 0xff2a3a, trail: [0xff1a2a, 0x3a0a10] },
    disco: { c: 0xff6ad8, trail: GLITTER }, bit: { c: 0xffd24a, p: 'coin', ps: 0.4, spin: 8, trail: [0x3a6aff, 0xffd24a] }, cat: { c: 0xff9ac8, p: 'yarn', ps: 0.55, trail: [0xff6aa8, 0xffc0dc] },
    cash: { c: 0xffd24a, p: 'coin', ps: 0.45, spin: 8, trail: GOLD }, duck: { c: 0xe8f8ff, trail: [0xffffff, 0xdff4ff] }, cow: { c: 0xe8c86a, p: 'hay', ps: 0.55, trail: HAY },
    doodle: { c: 0xffffff, trail: [0x1a3aa8, 0x3a3a3a] }, glitch: { c: 0xff2a4a, trail: RGB },
  },
  walker: { christmas: { c: 0xff8ac8, trail: CANDY }, fire: { c: 0xff5a1a, trail: LAVA }, void: { c: 0x8a3aff, trail: VOIDC } },
};

// ---- the walker's footprints: one each time a foot comes down (kept light: it walks all round) ----
const tile4 = (K, x, z, cols) => { for (let i = 0; i < 4; i++) K.tiles.add({ x: x + ((i & 1) - 0.5) * 0.44, y: 0.13, z: z + ((i >> 1) - 0.5) * 0.44, s: 0.4, c: pick(cols), life: 1.6, f(it) { it.k = max(0, 1 - it.t / 1.6); return true; } }); };
export const FOOT = {
  plain: (K, x, z) => K.ringAt(x, z, 0.2, 0.9, 0.35, 0xb8a888),
  poo: (K, x, z) => { K.pool(x, z, 0.55, 0x6a5a1a, 3.5, 0.75); if (Math.random() < 0.5) K.cloud(x, 0.3, z, 0.9, 0x9aa83a, { life: 1.2, rise: 0.5, a: 0.6 }); },
  halloween: (K, x, z) => { K.pool(x, z, 0.5, 0xff7a1a, 3, 0.55); if (Math.random() < 0.4) K.popProp('vine', 0.5, x + rnd(-0.4, 0.4), z + rnd(-0.4, 0.4), 1.2, { stand: true, s: 1.2 }); },
  christmas: (K, x, z) => { K.pool(x, z, 0.55, 0xff8ab8, 3.5, 0.7); K.spray(x, 0.2, z, 6, CANDY, { speed: 2, up: [1, 3], life: 0.5, size: 0.07 }); },
  fire: (K, x, z) => { K.gdecal('cracks', x, z, 1.6, 0xff5a1a, 2.4); K.glow(x, z, 0.7, 0xff6a1a, 1.4, 0.5); if (Math.random() < 0.5) K.flame(x, z, 0.6, 0xffa040, 0.7, { w: 0.4 }); },
  shark: (K, x, z) => { K.ringAt(x, z, 0.2, 1.1, 0.45, 0x8ae8ff); K.splash(x, z, 0.5, 0xd8f6ff, 0.5); },
  easter: (K, x, z) => { K.pool(x, z, 0.45, 0xffd21a, 3, 0.75); K.spray(x, 0.2, z, 5, PASTEL, { speed: 2, up: [1, 3], life: 0.5, size: 0.08 }); },
  acid: (K, x, z) => { K.pool(x, z, 0.6, 0x5aff2a, 3.5, 0.7); K.sparkle(x, 0.1, z, 3, 0.4, [0xb8ff3a], { h: 0.5, rise: 0.8, size: 0.3, life: 0.8 }); },
  july4: (K, x, z) => { K.burst(x, 0.3, z, 0.9, pick(RWB), 0.35); K.sparkle(x, 0.1, z, 3, 0.5, RWB, { h: 0.6, size: 0.35, life: 0.7 }); },
  clown: (K, x, z) => { K.pool(x, z, 0.5, 0xfff6ea, 3, 0.8); K.spray(x, 0.2, z, 5, CONF, { speed: 2.5, up: [1, 3], life: 0.6, size: 0.07 }); },
  zombie: (K, x, z) => { K.cloud(x, 0.3, z, 0.9, 0x7a9a5a, { life: 1, rise: 0.5, a: 0.6 }); if (Math.random() < 0.35) K.popProp('hand', 0.35, x + rnd(-0.5, 0.5), z + rnd(-0.5, 0.5), 1.2, { stand: true }); },
  ghost: (K, x, z) => K.cloud(x, 0.2, z, 1.1, 0xd8fff0, { life: 1.3, rise: 0.3, a: 0.5 }),
  mallow: (K, x, z) => K.pool(x, z, 0.55, 0xfff0e0, 3.5, 0.85),
  planet: (K, x, z) => { K.ringAt(x, z, 0.2, 1, 0.4, 0xb86aff); if (Math.random() < 0.5) K.toss('rubble', 0.25, { x, y: 0.1, z }, x + rnd(-0.8, 0.8), z + rnd(-0.8, 0.8), 1.1, 0.9, null, { spin: 3 }); },
  wormhole: (K, x, z) => { K.ringAt(x, z, 0.6, 0.15, 0.5, 0x3a7aff); K.ringAt(x, z, 0.45, 0.1, 0.5, 0xff9a3a); },
  grid: (K, x, z) => tile4(K, x, z, [0x3af0ff, 0x1a8aaa]),
  void: (K, x, z) => { K.discAt(x, z, 0.6, 0x120a1a, 2.4); K.ringAt(x, z, 0.9, 0.2, 0.6, 0x8a5aff); },
  glitch: (K, x, z) => tile4(K, x, z, [0xff2ad0, 0x2aff6a, 0x3a6aff]),
};
