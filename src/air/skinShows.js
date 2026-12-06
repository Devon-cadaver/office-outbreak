// Zombie Air Raid: what each aircraft skin's bomb or rocket does where it lands (Sean's 56 concepts, Dec 2026). One entry
// per skin, keyed like craftSkinData.js; 'plain' is the craft's own look. Each is (K, C, x, z, p): K is the kit
// (skinFx.js), C what the skin code lends (drops(), shots(), babies, babyHit, metReady(), useMet(), rocketR).
// Return true when the show also did the skin's old special, kept exactly (craftSkins.js then skips its own):
//   Acid Bomber every 4th drum a baby twister; Pie Bomber three more pies; Grave Bomber the GROAN on every coffin; Spook
//   Bomber every 3rd jar possesses; Toxicopter every 6th rocket a baby twister; Honkcopter 3 s pied; Gravecopter the
//   groaning decoy; Spookcopter the 3 s lure; Orbitcopter the 30 s meteor. Left to craftSkins.js (return false): S'more
//   and Mallowcopter glue (people too for S'more), the Comet's 45 s meteor, Void and Blackout stealth.
// Extra kills are capped per show (the napalm and the rocket still do the real work); survivors get a status that runs out.
import * as THREE from 'three';

const { cos, sin, hypot, PI } = Math, rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const alive = (K, o) => o && o.userData.kind === 'z' && K.Zs().includes(o);
const far = (x, z) => (a, b) => hypot(b.position.x - x, b.position.z - z) - hypot(a.position.x - x, a.position.z - z);
const nearFirst = (x, z) => (a, b) => hypot(a.position.x - x, a.position.z - z) - hypot(b.position.x - x, b.position.z - z);
// defeats: a puff of the skin's own bits where a zombie went
const conf = (K, cols, n = 8, o = {}) => (P) => K.spray(P.x, 0.4, P.z, n, cols, Object.assign({ speed: 3.5, up: [2, 4], life: 0.7, size: 0.1 }, o));
function voxels(K, P, cols, n = 8, size = 0.09) { for (let i = 0; i < Math.max(2, Math.round(n * K.detail)); i++) { const vx = rnd(-2, 2), vz = rnd(-2, 2); let vy = rnd(2, 4); K.cubes.add({ x: P.x + rnd(-0.15, 0.15), y: 0.4 + rnd(0, 0.3), z: P.z + rnd(-0.15, 0.15), s: size, c: pick(cols), life: 0.9, f(it, dt) { vy -= 9 * dt; it.x += vx * dt; it.y = Math.max(0.05, it.y + vy * dt); it.z += vz * dt; it.rx += dt * 5; it.ry += dt * 4; it.s = size * (1 - it.t / 0.9); return true; } }); } }
const SLUDGE = [0x9a8a2a, 0xb8a83a, 0x6a5a1a], PASTEL = [0xff9ad8, 0x9ad8ff, 0xfff09a, 0xb4f0dc, 0xd8b4ff], RWB = [0xff2a3a, 0xffffff, 0x3a6aff], CREAM = [0xffffff, 0xfff0e0, 0xffd0e0], BROWN = [0x6a5a2a, 0x8a7a3a, 0x4a3a1a];
const GLITTER = [0xff6ad8, 0x6ad8ff, 0xffe24a, 0xffffff], RGB = [0xff2a4a, 0x2aff6a, 0x3a6aff], GOLD = [0xffd24a, 0xfff0a0, 0xd8a020];
const frozen = (o) => o.userData.fx && o.userData.fx.k === 'freeze';
const sideways = (K, it, dx, dz, pow = 3) => (o) => { const s = (o.position.x - it.x) * dz - (o.position.z - it.z) * dx > 0 ? 1 : -1; return { vx: dz * pow * s + dx * 1.5, vz: -dx * pow * s + dz * 1.5, spin: 9 }; };

export const SHOWS = {
  bomber: {
    // 1. STINK BOMBER: SEWER APOCALYPSE. A brown puddle that slows them, then manholes pop and three sludge geysers burst in turn
    poo(K, C, x, z) { K.snd('splat'); K.later(0.15, () => K.snd('fart'));
      K.pool(x, z, 2.3, 0x8a7a22, 6, 0.8); K.pool(x, z, 1.4, 0xa89a3a, 6, 0.6); K.glow(x, z, 2.4, 0xb8a83a, 1.6, 0.45); K.spray(x, 0.3, z, 22, BROWN, { soft: true, speed: 4, up: [2, 5] });
      K.later(0.2, () => K.status(x, z, 2.4, 'slow', 3.5, { mul: 0.45, icon: '🤢' }, { max: 40 }));
      const spots = []; for (let i = 0; i < 3; i++) spots.push(K.spotFrom(x, z, 0.9, 2.3, spots));
      spots.forEach((s, i) => { const t = 0.35 + i * 0.4;
        K.later(t - 0.15, () => { K.snd('clunk'); K.toss('manhole', 0.5, { x: s.x, y: 0.05, z: s.z }, s.x + rnd(-1.2, 1.2), s.z + rnd(-1.2, 1.2), 0.8, 1.8, (lx, lz) => K.popProp('manhole', 0.5, lx, lz, 2.5, { y: 0.04, ry: 0 }), { spin: 12 }); });
        K.later(t, () => { K.snd('burp'); K.columns.add({ x: s.x, y: 0, z: s.z, c: 0xb8a83a, sx: 0.7, sz: 0.7, sy: 0, life: 1.0, f(it) { it.sy = sin(it.t / 1.0 * PI) * 3.4; return true; } });
          K.spray(s.x, 0.4, s.z, 28, SLUDGE, { up: [6, 10], speed: 2, soft: true, life: 1.1, size: 0.16 }); K.hit(s.x, s.z, 0.75, { p: 0.6, max: 3, fx: conf(K, BROWN, 6, { soft: true }) }); K.pushOut(s.x, s.z, 1.5, 3.5, { d: { spin: 8 } }); K.jolt(0.15); }); });
      K.later(1.0, () => K.status(x, z, 2.2, 'spin', 0.8, { icon: '💫' }, { p: 0.3, max: 6, fresh: true })); /* some slip over */
      K.every(3, 0.5, () => K.snd('gurgle'), 1.6);
      return false; },
    // 2. HALLOWBOMBER: PUMPKIN PATCH FROM HELL. A grinning pumpkin swells, vines burst up in a ring and hold them, then it bursts
    halloween(K, C, x, z) { K.snd('thump'); K.later(0.1, () => K.snd('cackle'));
      K.popProp('pumpkin', 0.5, x, z, 1.55, { grow: 0.9, s: 3.6, ry: 0, stand: true, tick(it, dt) { if (Math.random() < dt * 16 * K.detail) K.fx.puff('flame', V(x + rnd(-0.4, 0.4), 0.3 + it.s * 0.3, z + rnd(-0.4, 0.4)), 0.8); } });
      K.glow(x, z, 2.6, 0xff8a1a, 1.6, 0.5);
      K.later(0.35, () => { K.snd('creak'); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28 + rnd(-0.15, 0.15), r = rnd(1.6, 2.5); K.popProp('vine', 0.75, x + cos(a) * r, z + sin(a) * r, 1.4, { stand: true, s: rnd(0.8, 1.3), rz: rnd(-0.3, 0.3), delay: i * 0.02 }); }
        K.ringAt(x, z, 0.5, 2.6, 0.5, 0xff8a1a); K.ringAt(x, z, 0.4, 2.2, 0.6, 0x5ab83a); K.status(x, z, 2.7, 'root', 1.6, { cols: [0x3a6a2a, 0x2a2a2a, 0xff8a1a, 0x3a2a10] }, { max: 35 }); });
      K.later(1.55, () => { K.snd('thud'); K.snd('organ'); K.fx.explode(V(x, 0.5, z), 1.4); K.spray(x, 0.6, z, 26, [0xfff0c8, 0xff8a1a, 0xffd27a], { speed: 6, up: [3, 7] }); K.flash(x, z, 1.4, 0xffa04a);
        K.hit(x, z, 1.9, { p: 0.6, max: 8, how: 'fire', fx: conf(K, [0xfff0c8, 0xff8a1a]) }); K.jolt(0.3); K.say(x, z, 'PUMPKIN PATCH!', '#ff9a3a'); });
      return false; },
    // 3. FROSTBOMBER: INSTANT ICE AGE. A freeze wave rolls out, rings of ice crystals erupt, every zombie in reach freezes; a
    // beat later it all cracks and shatters, and the frozen near the middle go with it
    christmas(K, C, x, z) { K.S('jingle'); K.sparks(x, 0.5, z, 18, [0xff2a2a, 0x2aff6a, 0xffd24a]);
      K.later(0.06, () => { K.S('freeze'); K.ring(x, z, 3.6, 0xbfe8ff, 0.5); K.flash(x, z, 1.2, 0x9ad8ff); K.pool(x, z, 3.1, 0xdcf2ff, 6, 0.55); K.jolt(0.25); });
      const R = 3.0; for (const [rr, n, h, dl] of [[0.35, 4, 1.7, 0.08], [1.25, 7, 1.25, 0.2], [2.2, 10, 0.85, 0.34]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-0.2, 0.2), r = rr + rnd(-0.2, 0.2); K.crystal(x + cos(a) * r, z + sin(a) * r, h * rnd(0.75, 1.15), 0.15 + rr * 0.16, dl + rnd(0, 0.05), 1.75 - dl); }
      for (const o of K.near(x, z, R)) { const d = hypot(o.position.x - x, o.position.z - z); K.later(0.06 + d / R * 0.3, () => K.horde.setStatus(o, 'freeze', rnd(2.0, 2.5))); }
      K.later(1.45, () => K.S('iceCrack'));
      K.later(1.82, () => { K.S('shatter'); K.jolt(0.35); K.shatterAll(x, z, R); K.spray(x, 0.5, z, 24, [0xffffff, 0xdcf2ff, 0x9ad8ff], { speed: 6, up: [2, 7], life: 1, size: 0.08, grav: 6, stretch: 0.8 });
        const n = K.hit(x, z, 1.9, { only: frozen, pow: 0.6, fx: (P) => voxels(K, P, [0xffffff, 0xbfe8ff], 5, 0.1) }); if (n > 1) K.say(x, z, 'SHATTERED x' + n + '!', '#bfe8ff'); });
      return false; },
    // 4. BLAZE BOMBER: INFERNO BOULEVARD. A rolling wall of flame sweeps out, the street splits with glowing cracks, fireballs pop
    fire(K, C, x, z) { K.snd('thud'); K.later(0.05, () => K.snd('flame'));
      const seen = new Set(); let n = 0; K.ringAt(x, z, 0.5, 3.3, 0.8, 0xff7a1a);
      K.every(8, 0.09, (i) => { const r = 0.6 + (i + 1) * 0.34, m = Math.round(6 + r * 4); for (let j = 0; j < m; j++) { if (Math.random() > K.detail) continue; const a = j / m * 6.28 + rnd(-0.1, 0.1); K.fx.puff('flame', V(x + cos(a) * r, 0.15, z + sin(a) * r), 1.2); }
        for (const o of K.near(x, z, r + 0.2)) { if (seen.has(o)) continue; seen.add(o); if (n < 6 && Math.random() < 0.28) { if (K.hitOne(o, { how: 'fire', fx: conf(K, [0x2a2a2a, 0x5a5a5a, 0xff7a1a], 6, { soft: true }) })) n++; } else K.horde.setStatus(o, 'panic', 1.6, { icon: '🔥' }); } }, 0.05);
      K.later(0.8, () => { K.snd('crackle'); for (let i = 0; i < 6; i++) { const a = rnd(0, 6.28), r = rnd(1.8, 2.9); K.barAt({ x, z }, { x: x + cos(a) * r, z: z + sin(a) * r }, 0.12, 0xff7a1a, 2.2, { glow: true, grow: 0.4 }); } });
      K.every(3, 0.3, () => { const s = K.spotFrom(x, z, 0.8, 2.6); K.fx.explode(V(s.x, 0.3, s.z), 0.9); K.snd('thump'); K.hit(s.x, s.z, 0.8, { p: 0.6, max: 2, how: 'fire' }); K.jolt(0.12); }, 1.15);
      K.later(2.0, () => K.snd('thud'));
      return false; },
    // 5. CHOMP BOMBER: STREET SHARK FEEDING FRENZY. The block floods, fins circle, sharks leap out at the zombies, it drains
    shark(K, C, x, z) { K.snd('surf'); K.spray(x, 0.3, z, 30, [0x3ad8e8, 0xffffff, 0x8af0ff], { up: [3, 7], speed: 5, soft: true, life: 1 });
      K.pool(x, z, 3, 0x2ab8d8, 4.5, 0.55); K.glow(x, z, 2.8, 0x3ac8e8, 3, 0.3);
      K.status(x, z, 2.8, 'push', 1.4, (o) => { const dx = o.position.x - x, dz = o.position.z - z, d = hypot(dx, dz) || 1; return { vx: -dz / d * 2.2 + dx / d * 0.4, vz: dx / d * 2.2 + dz / d * 0.4, drag: 1.2, icon: '💦' }; }, { max: 30 }); /* swept round by the current */
      for (let i = 0; i < 3; i++) { const a0 = i * 2.09; K.prop('fin', 0.5, { x, z, life: 1.3, f(it, dt) { const a = a0 + it.t * 4; it.x = x + cos(a) * 1.7; it.z = z + sin(a) * 1.7; it.ry = -a; if (Math.random() < dt * 12) K.spray(it.x, 0.1, it.z, 2, [0xffffff, 0x8af0ff], { up: [1, 2], speed: 1, life: 0.4, size: 0.08 }); return true; } }); }
      K.later(0.3, () => K.snd('rumble'));
      K.later(1.2, () => { const tg = []; for (const o of K.near(x, z, 3.2).sort(nearFirst(x, z))) { if (tg.length >= 4) break; if (tg.some((t) => hypot(t.position.x - o.position.x, t.position.z - o.position.z) < 0.8)) continue; tg.push(o); }
        while (tg.length < 3) tg.push(null);
        tg.forEach((o, i) => K.later(i * 0.15, () => { const a = rnd(0, 6.28), tx = alive(K, o) ? o.position.x : x + cos(a) * 1.5, tz = alive(K, o) ? o.position.z : z + sin(a) * 1.5;
          K.toss('shark', 0.9, { x: x + rnd(-1, 1), y: 0, z: z + rnd(-1, 1) }, tx, tz, 0.5, 1.6, (lx, lz) => { K.snd('chomp'); K.comic(lx, lz, 'CHOMP!', '#8af0ff', '#1a3a8a', 1.2); K.spray(lx, 0.2, lz, 14, [0xffffff, 0x8af0ff], { soft: true }); K.hit(lx, lz, 0.55, { p: 0.9, max: 2, fx: conf(K, [0xffffff, 0x8af0ff], 6, { soft: true }) }); }); })); });
      K.later(2.2, () => { K.snd('drain'); K.status(x, z, 2.6, 'slow', 3, { mul: 0.55, icon: '💧' }, { fresh: true, max: 30 }); });
      return false; },
    // 6. BUNNY BOMBER: EGGSPLOSION. The egg splits into four that bounce out and crack; bunnies spring out and hop away; a
    // bunny-shaped cloud of confetti ends it
    easter(K, C, x, z) { K.snd('snap');
      const spots = []; for (let i = 0; i < 4; i++) spots.push(K.spotFrom(x, z, 1.3, 2.8, spots));
      spots.forEach((s, i) => { const T = 0.55 + i * 0.08; K.ringAt(s.x, s.z, 0.6, 0.6, T, 0xff9ad8, { pulse: true });
        K.toss('egg', 0.4, { x, y: 0.3, z }, s.x, s.z, T, 1.4, (lx, lz) => { K.snd('snap'); K.snd('boing'); K.spray(lx, 0.3, lz, 12, PASTEL, { speed: 4 }); K.hit(lx, lz, 0.7, { p: 0.6, max: 3, fx: conf(K, PASTEL) }); K.pushOut(lx, lz, 1.3, 3, { d: { hop: 0.5 }, t: 0.8 });
          const a = rnd(0, 6.28); K.toss('bunny', 0.5, { x: lx, y: 0.1, z: lz }, lx + cos(a) * 1.8, lz + sin(a) * 1.8, 0.6, 1.1, (bx, bz) => K.toss('bunny', 0.5, { x: bx, y: 0.1, z: bz }, bx + cos(a) * 1.5, bz + sin(a) * 1.5, 0.5, 0.9, (cx, cz) => K.spray(cx, 0.3, cz, 10, PASTEL))); }, { spin: 9 }); });
      K.later(1.5, () => { K.snd('popper'); K.picture('bunny', x, 1.4, z, 3, 3, 1.2); K.spray(x, 1, z, 40, PASTEL, { up: [2, 6], speed: 6, grav: 4, life: 1.3, size: 0.1 }); K.say(x, z, 'EGGSPLOSION!', '#ff9ad8'); });
      return false; },
    // 7. ACID BOMBER: TOXIC TWISTER. Bubbling acid pools that melt what wades in, and (the old special, kept exactly) every
    // 4th drum a baby twister
    acid(K, C, x, z) { K.S('fizz'); K.spray(x, 0.3, z, 20, [0x7dff3a, 0xb8ff3a, 0x3aff8a], { speed: 4.5, up: [1.5, 4], size: 0.13, stretch: 1.3, soft: true });
      const pools = []; for (let i = 0; i < 4; i++) { const a = rnd(0, 6.28), r = i ? rnd(0.9, 2) : 0, px = x + cos(a) * r, pz = z + sin(a) * r; pools.push([px, pz]); K.pool(px, pz, rnd(0.55, 0.8), 0x5aff1a, 5.5, 0.62); K.glow(px, pz, 0.9, 0x7dff3a, 5, 0.35); }
      for (let k = 1; k <= 8; k++) K.later(k * 0.6, () => { for (const [px, pz] of pools) { if (Math.random() < 0.6) { K.sparks(px + rnd(-0.3, 0.3), 0.15, pz + rnd(-0.3, 0.3), 2, [0xb8ff3a, 0x7dff3a], { speed: 1, up: 2, life: 0.5, size: 0.09 }); if (Math.random() < 0.3) K.S('bubble'); }
        for (const o of K.near(px, pz, 0.62)) { K.fx.puff('smoke', V(o.position.x, 0.45, o.position.z), 0.3); if (Math.random() < 0.35) K.hitOne(o, { how: 'fire', pow: 0.4, fx: conf(K, [0x7dff3a, 0x3aff8a], 6, { soft: true }) }); } } });
      if (C.drops && C.drops() % 4 === 0 && C.babies && C.babies.add(x, z, 5, C.babyHit)) { K.say(x, z, 'BABY TWISTER!', '#b8ff3a'); K.S('whoosh'); K.later(0.4, () => K.S('fizz')); }
      return true; },
    // 8. LIBERTY BOMBER: GRAND FINALE. A fuse fizzes, three waves of red, white and blue starbursts, a giant star flash
    july4(K, C, x, z) { K.snd('fuse'); K.sparks(x, 0.3, z, 14, [0xffe24a, 0xffffff], { speed: 2, up: 3 }); let kills = 0;
      for (let w = 0; w < 3; w++) K.later(0.45 + w * 0.45, () => { K.snd('whistleUp'); for (let j = 0; j < 4; j++) { const a = rnd(0, 6.28), r = rnd(0.6, 2.6), px = x + cos(a) * r, pz = z + sin(a) * r;
        K.sparks(px, 0.2, pz, 4, [0xffe24a, 0xffffff], { speed: 0.4, up: 9, life: 0.25 }); K.later(0.25 + j * 0.07, () => { const c = pick(RWB); K.flare(px, 1.8, pz, 2.6, c, 0.6); K.sparks(px, 1.8, pz, 30, [c, 0xffffff], { speed: 8, up: 1, life: 0.9, grav: 4 }); K.flash(px, pz, 0.8, c, 1.2); K.S('pop'); if (kills < 6) kills += K.hit(px, pz, 0.6, { p: 0.35, max: 1, fx: conf(K, RWB) }); K.status(px, pz, 1.1, 'hop', 0.6, { stars: true }, { max: 6 }); }); } });
      K.later(1.95, () => { K.snd('brass'); K.decal('star', x, z, 4.5, 1.6, 0); K.flare(x, 1.2, z, 5, 0xffe24a, 0.7); K.flash(x, z, 2.2, 0xffffff); K.ring(x, z, 3.6, 0xffe24a); K.ring(x, z, 2.6, 0x3a6aff); K.hit(x, z, 2.0, { p: 0.4, max: 5, fx: conf(K, RWB) }); K.status(x, z, 3, 'stun', 1.2, null, { max: 20 }); K.say(x, z, 'GRAND FINALE!', '#ffe24a'); K.jolt(0.3); });
      return false; },
    // 9. PIE BOMBER: THE GREAT PIE MASSACRE. A giant pie lands face first; exactly three more pies arc out at zombies (the old
    // special): the pied wander blind for 3 s, into the fire as often as not; a cream geyser closes it
    clown(K, C, x, z) { K.snd('splat'); K.later(0.1, () => K.S('honk'));
      K.popProp('pie', 0.7, x, z, 2.2, { s: 2.2, y: 0.05, ry: 0, tick(it, dt, t) { it.sy = t < 0.12 ? 1 : 0.45; } }); K.spray(x, 0.3, z, 30, CREAM, { speed: 6, up: [2, 5], soft: true }); K.pool(x, z, 1.8, 0xf4ece0, 7, 0.7);
      const tg = []; for (const o of K.near(x, z, 3.2).sort(far(x, z))) { if (tg.length >= 3) break; if (hypot(o.position.x - x, o.position.z - z) < 1.2 || tg.some((t) => hypot(t.x - o.position.x, t.z - o.position.z) < 0.9)) continue; tg.push({ x: o.position.x, z: o.position.z }); }
      while (tg.length < 3) { const a = rnd(0, 6.28), r = rnd(1.8, 2.6); tg.push({ x: x + cos(a) * r, z: z + sin(a) * r }); }
      tg.forEach((t, i) => K.toss('pie', 0.4, { x, y: 0.6, z }, t.x, t.z, 0.45 + i * 0.05, 1.2, (px, pz) => { K.snd('splat'); K.spray(px, 0.3, pz, 10, CREAM, { speed: 3, up: [1, 3], soft: true }); K.pool(px, pz, 0.6, 0xf4ece0, 6, 0.6); K.status(px, pz, 1.1, 'daze', 3, { mark: 'cream' }); }, { spin: 6 }));
      K.later(0.5, () => K.status(x, z, 2.0, 'slow', 3, { mul: 0.5 }, { fresh: true }));
      K.later(1.5, () => { K.S('slide'); K.columns.add({ x, y: 0, z, c: 0xfff6ea, sx: 0.6, sz: 0.6, sy: 0, life: 0.9, f(it) { it.sy = sin(it.t / 0.9 * PI) * 2.4; return true; } }); K.spray(x, 0.4, z, 30, CREAM, { up: [6, 9], speed: 2, soft: true, life: 1.2 }); K.pushOut(x, z, 1.8, 3); K.say(x, z, 'CREAM GEYSER!', '#ffffff'); });
      return true; },
    // 10. GRAVE BOMBER: OPEN GRAVE. The coffin slams upright among rising gravestones; the GROAN (the old special: every coffin)
    // pulls the zombies in, hands reach up, then the lid slams
    zombie(K, C, x, z) { K.snd('knock'); K.popProp('coffinUp', 1.3, x, z, 2.6, { stand: true, ry: 0, grow: 0.2 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + 0.3, r = 1.7; K.popProp('tomb', 0.5, x + cos(a) * r, z + sin(a) * r, 2.4, { stand: true, delay: 0.1 + i * 0.06, ry: PI / 2 - a }); }
      K.glow(x, z, 2.4, 0x9dff3a, 2.4, 0.5); K.every(6, 0.35, () => K.sparks(x + rnd(-1, 1), 0.2, z + rnd(-1, 1), 6, [0x9dff3a, 0x3aff6a], { speed: 1.5, up: 3 }));
      K.S('groan', true); K.snd('choir'); K.ringAt(x, z, 0.5, 5.5, 0.7, 0x9dff3a);
      if (K.status(x, z, 5.5, 'lure', 2.2, () => ({ x: x + rnd(-0.4, 0.4), z: z + rnd(-0.4, 0.4), icon: '🌀' }))) K.say(x, z, 'GROAN!', '#9dff3a');
      K.every(6, 0.15, () => { const a = rnd(0, 6.28), r = rnd(0.5, 1.6); K.popProp('hand', 0.45, x + cos(a) * r, z + sin(a) * r, 1.2, { stand: true, y: -0.05 }); }, 0.6);
      K.later(2.3, () => { K.snd('slam'); K.ring(x, z, 2.2, 0x9dff3a); K.flash(x, z, 1.2, 0x9dff3a); K.hit(x, z, 1.4, { p: 0.6, max: 8, how: 'fire', fx: conf(K, [0x9dff3a, 0xd8ffd0, 0xf0ecd8]) }); K.jolt(0.3); K.say(x, z, 'SLAM!', '#9dff3a'); });
      return true; },
    // 11. SPOOK BOMBER: GHOST TAKEOVER. Spectral fire and little ghosts spiralling up; every 3rd jar (the old special) a big
    // ghost possesses the zombies round it and they march into the fire, glowing
    ghost(K, C, x, z) { K.snd('glass'); K.glow(x, z, 2, 0x5affd0, 1.5, 0.5); K.sparks(x, 0.3, z, 16, [0x7dffd0, 0xffffff], { speed: 3, up: 5 }); K.snd('woo');
      for (let i = 0; i < 4; i++) { const a0 = i * 1.57; K.prop('ghost', 0.35, { x, y: 0.2, z, life: 1.6, f(it) { const a = a0 + it.t * 4, r = 0.4 + it.t * 0.5; it.x = x + cos(a) * r; it.z = z + sin(a) * r; it.y = 0.2 + it.t * 1.4; it.ry = -a; it.s = Math.max(0, 1 - it.t / 1.6); return true; } }); }
      if (C.drops && C.drops() % 3 === 0) { K.snd('revChime'); K.popProp('ghost', 1.6, x, z, 1.4, { y: 1.0, bob: 3, ry: 0 });
        const n = K.status(x, z, 4.4, 'lure', 3, () => ({ x: x + rnd(-0.3, 0.3), z: z + rnd(-0.3, 0.3), cols: K.PAL.ghost, icon: '👻' }));
        for (const o of K.near(x, z, 4.4).slice(0, 10)) K.barAt({ x, z }, { x: o.position.x, z: o.position.z }, 0.05, 0x7dffd0, 0.5, { glow: true, y: 0.6 });
        if (n) K.say(x, z, 'POSSESSED!', '#b8ffd8'); K.later(0.5, () => { K.flash(x, z, 1.6, 0x7dffd0); K.ring(x, z, 4.4, 0x7dffd0); }); }
      return true; },
    // 12. S'MORE BOMBER: CHOCOLATE AVALANCHE. A glossy chocolate wave, marshmallows and crackers raining on it, then it toasts.
    // The glue itself (3 s, people too) is the old special in craftSkins.js
    mallow(K, C, x, z) { K.snd('splat'); K.later(0.2, () => K.snd('stretch'));
      K.every(5, 0.08, (i) => K.pool(x, z, 0.8 + i * 0.45, 0x8a4a1a, 6 - i * 0.2, 0.8)); K.later(0.45, () => { K.pool(x - 0.3, z - 0.3, 1.0, 0xc87a3a, 5, 0.5); K.glow(x, z, 2.6, 0xc87a3a, 1.5, 0.3); }); K.spray(x, 0.3, z, 20, [0x6a3a1a, 0x8a5a3a], { soft: true, speed: 4 });
      K.every(6, 0.1, (i) => { const a = rnd(0, 6.28), r = rnd(0.5, 2.2), m = i % 2 ? 'mallow' : 'cracker'; K.toss(m, 0.35, { x, y: 2.5, z }, x + cos(a) * r, z + sin(a) * r, 0.5, 0.6, (lx, lz) => { K.snd('squish'); K.popProp(m, 0.35, lx, lz, 3.2, { stand: true }); }, { spin: 5 }); }, 0.1);
      K.later(2.2, () => { K.snd('sizzle'); for (let i = 0; i < 4; i++) K.pool(x + rnd(-1.5, 1.5), z + rnd(-1.5, 1.5), rnd(0.4, 0.7), 0x3a2008, 3, 0.8); });
      K.later(3.0, () => { K.snd('toast'); K.fx.puff('smoke', V(x, 0.4, z), 1.2); K.hit(x, z, 1.4, { p: 0.4, max: 5, fx: conf(K, [0x8a5a3a, 0x6a3a1a], 6, { soft: true }) }); K.say(x, z, 'TOASTED!', '#ffb02a'); });
      return false; },
    // 13. COMET BOMBER: PLANETARY EXTINCTION. Mini planets orbit and fly off, a purple shock ring, low gravity: they float up
    // and drift out. The 45 s meteor on the biggest horde is the old special (craftSkins.js)
    planet(K, C, x, z) { K.snd('hum'); K.ring(x, z, 3, 0xb86aff, 0.6); K.glow(x, z, 2.8, 0xb86aff, 1.6, 0.55); K.flare(x, 0.8, z, 3.2, 0xb86aff, 0.6); K.ringAt(x, z, 0.6, 2.8, 0.7, 0xd8b8ff); K.sparks(x, 0.4, z, 14, [0xb86aff, 0xffffff]);
      for (let i = 0; i < 3; i++) { const a0 = i * 2.09; K.prop('planet', 0.35, { x, y: 0.6, z, life: 1.5, f(it, dt) { const a = a0 + it.t * 5, r = 0.6 + (it.t > 1 ? (it.t - 1) * 8 : 0); it.x = x + cos(a) * r; it.z = z + sin(a) * r; it.y = 0.6 + sin(it.t * 6) * 0.1; it.ry += dt * 3; if (it.t > 1.2) it.s = Math.max(0, 1 - (it.t - 1.2) / 0.3); return true; } }); }
      K.status(x, z, 2.6, 'float', 1.3, (o) => { const dx = o.position.x - x, dz = o.position.z - z, d = hypot(dx, dz) || 1; return { vx: dx / d * 0.8, vz: dz / d * 0.8, h: rnd(0.4, 0.8) }; }, { max: 24, fresh: true });
      K.later(1.3, () => { K.snd('thump'); K.hit(x, z, 1.2, { p: 0.35, max: 3, fx: conf(K, [0xb86aff, 0xffffff, 0xffd27a]) }); });
      return false; },
    // 14. WARP BOMBER: WRONG NEIGHBOURHOOD. Twin portals, here and on another knot of zombies; the two crowds swap and land
    // upside-down for a beat; the portals snap shut
    wormhole(K, C, x, z) { K.snd('warp'); const B = K.spotFrom(x, z, 4.5, 7.5);
      for (const [px, pz, c] of [[x, z, 0x3a7aff], [B.x, B.z, 0xff9a3a]]) { K.popProp('portal', 1.6, px, pz, 1.8, { y: 0.15, ry: 0, spin: 4, grow: 0.3 }); K.ring(px, pz, 2.2, c, 0.6); K.glow(px, pz, 1.6, c, 1.8, 0.4); }
      K.later(0.55, () => { K.snd('tpPop'); const a = K.near(x, z, 1.8).slice(0, 12), b = K.near(B.x, B.z, 1.8).slice(0, 12);
        const move = (list, fx0, fz0, tx, tz) => { for (const o of list) { const u = o.userData; if (u.kind !== 'z' || (u.st !== 'walk' && u.st !== 'feed')) continue; const nx = tx + (o.position.x - fx0), nz = tz + (o.position.z - fz0); if (!K.ground(nx, nz)) continue; o.position.x = nx; o.position.z = nz; K.horde.setStatus(o, 'stun', 0.9, { flip: true }); } };
        move(a, x, z, B.x, B.z); move(b, B.x, B.z, x, z); K.spray(x, 0.5, z, 16, [0x3a7aff, 0xff9a3a, 0xffffff], { stretch: 2 }); K.spray(B.x, 0.5, B.z, 16, [0x3a7aff, 0xff9a3a, 0xffffff], { stretch: 2 }); K.say(B.x, B.z, 'WRONG NEIGHBOURHOOD!', '#8ab8ff'); });
      K.later(1.6, () => { K.snd('snap'); for (const [px, pz] of [[x, z], [B.x, B.z]]) { K.flash(px, pz, 1, 0x8ab8ff); K.hit(px, pz, 1.1, { p: 0.4, max: 3, fx: conf(K, [0x3a7aff, 0xff9a3a], 6, { stretch: 2 }) }); } });
      return false; },
    // 15. GRID BOMBER: DELETE THE BLOCK. A cyan lattice lights tile by tile, the zombies on it turn to wireframes, then DELETED
    grid(K, C, x, z) { K.snd('boot'); const R = 2.6, g = 0.5;
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const cx = x + i * g, cz = z + j * g, d = hypot(cx - x, cz - z); if (d > R) continue; K.tiles.add({ x: cx, y: 0.13, z: cz, sx: g * 0.88, sz: g * 0.88, s: 0, c: 0x3af0ff, life: 2.2, f(it) { const t = it.t - d * 0.18; if (t < 0) { it.s = 0; return true; } it.s = Math.min(1, t * 6); it.k = (0.35 + 0.4 * Math.max(0, sin(t * 8))) * Math.min(1, (2.2 - it.t) * 3); return true; } }); }
      K.later(0.2, () => K.snd('scan'));
      K.later(0.5, () => K.status(x, z, R, 'freeze', 1.3, { cols: K.PAL.wire, noBlock: true }, { max: 30 }));
      K.later(1.4, () => { K.snd('crunch8'); K.snd('delete'); const n = K.hit(x, z, R, { p: 0.5, max: 10, fx: (P) => voxels(K, P, [0x3af0ff, 0x9afaff, 0xffffff], 9) }); if (n) K.comic(x, z, 'DELETED', '#0a1a2a', '#3af0ff', 1.6); });
      return false; },
    // 16. VOID BOMBER: EVENT HORIZON. A little gravity well: debris swirls in, the zombies lean and stumble toward it, a pop.
    // (Its stealth, the real special, is the craft's own: craftSkins.js)
    void(K, C, x, z) { K.snd('bass'); K.later(0.05, () => K.snd('suck'));
      K.ring(x, z, 2.8, 0x6a3aff, 0.5); K.glow(x, z, 2.6, 0x7a3aff, 1.6, 0.55); K.discAt(x, z, 1.1, 0x12061f, 1.6, { y: 0.14 }); K.ringAt(x, z, 1.9, 0.4, 1.4, 0xb88aff); K.ringAt(x, z, 2.6, 0.6, 1.2, 0x8a5aff);
      for (let i = 0; i < 9; i++) { const a0 = i * 0.7; K.flares.add({ x, y: 0.35, z, s: 0.7, c: 0x9a5aff, k: 1, life: 1.2, f(it) { const k = it.t / 1.2, a = a0 + it.t * 6, r = 2.5 * (1 - k); it.x = x + cos(a) * r; it.z = z + sin(a) * r; it.k = 1 - k * 0.4; return true; } }); }
      for (let i = 0; i < 10; i++) { const r0 = rnd(1.5, 2.6), a0 = rnd(0, 6.28); K.cubes.add({ x, y: 0.3, z, s: 0.17, c: pick([0x8a5aff, 0x5a3a8a, 0xd8b8ff]), life: 1.2, f(it, dt) { const k = it.t / 1.2, a = a0 + it.t * 5, r = r0 * (1 - k); it.x = x + cos(a) * r; it.z = z + sin(a) * r; it.y = 0.3 + sin(it.t * 4) * 0.2; it.rx += dt * 6; return true; } }); }
      K.status(x, z, 3, 'spiral', 1.1, { x, z, v: 1.4 }, { max: 20, fresh: true });
      K.later(1.25, () => { K.snd('poof'); K.flash(x, z, 1, 0xb86aff); K.flare(x, 0.6, z, 3.4, 0xb86aff, 0.5); K.hit(x, z, 0.9, { p: 0.5, max: 4, fx: (P) => K.sparks(P.x, 0.4, P.z, 6, [0xb86aff, 0x1a1024]) }); K.pool(x, z, 1.2, 0x0a0610, 10, 0.7); });
      return false; },
    // 17. BUG BOMBER: FATAL EXCEPTION. ERROR, 404 and NaN windows pop up round the block, the zombies stutter and step back,
    // two glitch pulses, a reset flash
    glitch(K, C, x, z) { K.snd('glitch'); K.sparks(x, 0.4, z, 18, RGB); K.popProp('errPanel', 1.4, x, z, 1.8, { y: 0.9, ry: 0 });
      ['error', 'e404', 'nan', 'error'].forEach((k, i) => K.later(0.15 + i * 0.18, () => { K.snd('error'); const a = rnd(0, 6.28), r = rnd(0.8, 2.2); K.picture(k, x + cos(a) * r, rnd(0.7, 1.2), z + sin(a) * r, 0.9, 0.68, 1.3); }));
      K.status(x, z, 2.6, 'glitch', 1.6, { cols: K.PAL.glitch }, { max: 30 });
      K.every(2, 0.5, () => { K.snd('glitch'); K.hit(x, z, 2.0, { p: 0.25, max: 3, fx: (P) => voxels(K, P, RGB, 8) }); }, 0.6);
      K.later(1.8, () => { K.snd('boot'); K.flash(x, z, 1.6, 0xffffff); K.ring(x, z, 2.6, 0xffffff, 0.3); K.say(x, z, 'FATAL EXCEPTION', '#ff4a6a'); });
      return false; },
    // 18. TOON BOMBER: SATURDAY MORNING SMASH. A giant anvil, POW, everyone squashed and seeing stars; it bounces once more, WHAM
    toon(K, C, x, z) { K.S('slide'); K.snd('clang'); K.comic(x, z, 'POW!');
      K.popProp('anvil', 0.8, x, z, 0.7, { s: 2.2, stand: true, ry: 0, tick(it, dt, t) { it.sy = 1 - 0.3 * Math.max(0, sin(t * 20)) * Math.max(0, 1 - t * 2); } });
      K.hit(x, z, 1.1, { p: 0.8, max: 7, fx: conf(K, [0xffe24a, 0xffffff], 6) }); K.status(x, z, 2.6, 'stun', 1.4, null, { max: 30 }); K.ring(x, z, 2.6, 0xffe24a); K.decal('star', x, z, 2.2, 3); K.jolt(0.35);
      K.words(x, z, ['BAM!', 'ZAP!'], 0.2, '#ffffff', '#3a6aff');
      K.later(0.55, () => { K.snd('boing'); const s = K.spotFrom(x, z, 2.2, 4.2); K.toss('anvil', 0.8, { x, y: 0.3, z }, s.x, s.z, 0.7, 2.2, (lx, lz) => { K.snd('clang'); K.snd('rimshot'); K.comic(lx, lz, 'WHAM!', '#ff3a3a', '#ffffff'); K.hit(lx, lz, 1.0, { p: 0.7, max: 5 }); K.status(lx, lz, 2, 'stun', 1.2); K.ring(lx, lz, 2, 0xffe24a); K.sparks(lx, 0.6, lz, 16, [0xffe24a, 0xffffff]); K.jolt(0.25); }, { s: 1.6, spin: 4 }); });
      return false; },
    // 19. NOIR BOMBER: THE CASE OF THE MISSING HORDE. A fedora spins down, the block goes black and white, the zombies freeze in a
    // pose, a detective in a spotlight, a camera flash: chalk outlines
    noir(K, C, x, z) { K.snd('jazz'); K.later(0.1, () => K.snd('rain'));
      K.prop('fedora', 0.7, { x, y: 2.4, z, s: 1.6, life: 2.6, f(it, dt) { const k = Math.min(1, it.t / 0.5); it.y = 2.4 - k * 2.3; it.ry += dt * (k < 1 ? 14 : 1); if (it.t > 2.2) it.s = 1.6 * Math.max(0, (2.6 - it.t) / 0.4); return true; } });
      K.discAt(x, z, 3, 0xb0b0b0, 2.6, { y: 0.118 }); K.status(x, z, 3, 'freeze', 1.5, { cols: K.PAL.grey, noBlock: true }, { max: 35 });
      K.later(0.3, () => { K.picture('detective', x + 1.2, 1.2, z - 1.2, 1.2, 2.4, 1.6); K.cones.add({ x: x + 1.2, y: 4, z: z - 1.2, sx: 2.2, sz: 2.2, sy: 4, c: 0xffffff, k: 0.6, life: 1.6 }); });
      K.later(1.4, () => { K.snd('shutter'); K.snd('cymbal'); K.flash(x, z, 3, 0xffffff, 0.8); K.ring(x, z, 3.2, 0xffffff, 0.35); K.hit(x, z, 2.2, { p: 0.5, max: 8, fx: (P) => K.decal('chalk', P.x, P.z, 0.9, 5) }); K.status(x, z, 3, 'stun', 0.9, { cols: K.PAL.grey }, { max: 30 }); K.say(x, z, 'CASE CLOSED', '#ffffff'); });
      return false; },
    // 20. SLASHER BOMBER: MIDNIGHT CHOP. Cleavers rain into the circle, two crossing comic slashes, a final CHOP
    slasher(K, C, x, z) { K.snd('synth'); const blocks = (P) => voxels(K, P, [0xc8102a, 0x1a0a0a, 0x6a0a1a], 8, 0.11);
      K.every(6, 0.07, () => { const a = rnd(0, 6.28), r = rnd(0.3, 2.2), px = x + cos(a) * r, pz = z + sin(a) * r; K.toss('cleaver', 0.45, { x: px + 1, y: 3, z: pz - 1 }, px, pz, 0.35, 0.2, (lx, lz) => { K.snd('ring'); K.popProp('cleaver', 0.45, lx, lz, 2.2, { stand: true, y: -0.1, rx: 0.3 }); K.sparks(lx, 0.1, lz, 4, [0xffffff, 0xff3a3a]); }, { spin: 14 }); });
      const a0 = rnd(0, PI);
      for (const [ang, t0] of [[a0, 0.45], [a0 + PI / 2, 0.8]]) K.later(t0, () => { K.snd('swish'); const dx = cos(ang), dz = sin(ang), L = 2.8, a = { x: x - dx * L, z: z - dz * L }, b = { x: x + dx * L, z: z + dz * L };
        K.barAt(a, b, 0.4, 0xff1a2a, 0.6, { glow: true, grow: 0.12, y: 0.5, h: 0.14 }); for (let k = 0; k <= 4; k++) K.later(k * 0.025, () => K.flare(a.x + (b.x - a.x) * k / 4, 0.5, a.z + (b.z - a.z) * k / 4, 1.3, 0xff2a3a, 0.4)); K.barAt(a, b, 0.1, 0x1a0a0a, 2.5, { y: 0.121, h: 0.01 }); let n = 0;
        for (const o of K.near(x, z, L)) { const px = o.position.x - x, pz = o.position.z - z; if (Math.abs(px * dz - pz * dx) > 0.45) continue; if (n < 5 && Math.random() < 0.6) { if (K.hitOne(o, { fx: blocks })) n++; } else K.horde.setStatus(o, 'spin', 0.8); } });
      K.later(1.25, () => { K.snd('chop'); K.comic(x, z, 'CHOP!', '#1a0a0a', '#ff2a2a', 1.6); K.hit(x, z, 0.9, { p: 0.7, max: 4, fx: blocks }); K.ring(x, z, 1.6, 0xff2a2a); K.jolt(0.25); });
      return false; },
    // 21. DISCO BOMBER: DANCE TILL YOU DROP. A mirror ball over a lit dance floor, spotlights sweeping, the zombies dance for a
    // few beats, then the bass drops
    disco(K, C, x, z) { K.snd('funk'); K.later(1.2, () => K.snd('funk')); K.later(0.3, () => K.snd('whistle'));
      const R = 2.6, g = 0.55, cols = [0xff2ad0, 0x3ad8ff, 0xffd24a, 0x7dff3a];
      K.popProp('mirrorball', 1.3, x, z, 2.9, { y: 2.6, spin: 2, grow: 0.4 });
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const cx = x + i * g, cz = z + j * g; if (hypot(cx - x, cz - z) > R) continue; K.tiles.add({ x: cx, y: 0.13, z: cz, sx: g * 0.92, sz: g * 0.92, s: 0, c: cols[(i + j + 20) & 3], life: 2.9, f(it) { it.c = cols[(i + j + 20 + Math.floor(K.clock * 3.3)) & 3]; it.k = 0.5; it.s = it.t < 0.2 ? it.t / 0.2 : it.t > 2.6 ? Math.max(0, (2.9 - it.t) / 0.3) : 1; return true; } }); }
      for (let i = 0; i < 2; i++) K.cones.add({ x, y: 3.5, z, sx: 1.2, sz: 1.2, sy: 3.6, c: i ? 0xff2ad0 : 0x3ad8ff, k: 0.7, life: 2.8, f(it) { const a = K.clock * 2 + i * PI; it.rx = cos(a) * 0.45; it.rz = sin(a) * 0.45; return true; } });
      K.status(x, z, R, 'dance', 2.6, { icon: '♪', iconC: '#ff6ad8' }, { max: 40 });
      K.every(4, 0.6, (i) => { K.snd('clap'); K.ring(x, z, R, i % 2 ? 0xff2ad0 : 0x3ad8ff, 0.3); K.hit(x, z, R, { p: 0.08, max: 1, fx: conf(K, GLITTER) }); }, 0.4);
      K.later(2.7, () => { K.snd('drop'); K.flash(x, z, 2.4, 0xff6ad8); K.ring(x, z, 3.4, 0xff2ad0); K.ring(x, z, 2.4, 0x3ad8ff); K.spray(x, 1.6, z, 40, GLITTER, { speed: 6, up: [1, 4], grav: 6, life: 1.2, size: 0.08 }); K.hit(x, z, 2.2, { p: 0.4, max: 7, fx: conf(K, GLITTER) }); K.jolt(0.35); K.say(x, z, 'DROP THE BASS!', '#ff6ad8'); });
      return false; },
    // 22. BIT BOMBER: BONUS LEVEL. Three ? blocks bounce out; each shows what it rolled (pixel burst, coin shower, extra
    // bounce) and does it; a blue and gold retro blast closes it
    bit(K, C, x, z) { K.snd('blip'); const ROLLS = [['pixels', '✦'], ['coins', '$'], ['bounce', '↑']], PIX = [0x3a6aff, 0xffd24a, 0xffffff];
      const spots = []; for (let i = 0; i < 3; i++) spots.push(K.spotFrom(x, z, 0.8, 2.2, spots));
      spots.forEach((s, i) => K.toss('qblock', 0.45, { x, y: 0.4, z }, s.x, s.z, 0.45 + i * 0.1, 1, (lx, lz) => { K.snd('jump8'); const roll = pick(ROLLS);
        K.popProp('qblock', 0.45, lx, lz, 0.9, { y: 0.25, ry: 0, tick(it, dt, t) { it.y = 0.25 + Math.abs(sin(t * 7)) * 0.25; } }); K.comic(lx, lz, roll[1], '#ffd24a', '#3a6aff', 0.7, 1.0); K.status(lx, lz, 1.4, 'hop', 0.8, { cols: K.PAL.pixel }, { max: 8 });
        K.later(0.6, () => { if (roll[0] === 'pixels') { K.snd('boom8'); voxels(K, { x: lx, z: lz }, PIX, 14, 0.12); K.hit(lx, lz, 1.0, { p: 0.6, max: 3, fx: (P) => voxels(K, P, PIX, 6) }); }
          else if (roll[0] === 'coins') { K.snd('coin8'); K.spray(lx, 0.6, lz, 24, GOLD, { speed: 4, up: [3, 6] }); K.hit(lx, lz, 0.7, { p: 0.5, max: 2, fx: conf(K, GOLD) }); }
          else { K.snd('jump8'); const t2 = K.spotFrom(lx, lz, 1, 2.2); K.toss('qblock', 0.45, { x: lx, y: 0.3, z: lz }, t2.x, t2.z, 0.45, 1.2, (bx, bz) => { K.snd('boom8'); voxels(K, { x: bx, z: bz }, PIX, 8); K.hit(bx, bz, 0.8, { p: 0.6, max: 2 }); }); } }); }));
      K.later(1.7, () => { K.snd('boom8'); K.ring(x, z, 2.4, 0x3a6aff); K.ring(x, z, 1.8, 0xffd24a); voxels(K, { x, z }, PIX, 20, 0.14); K.hit(x, z, 1.5, { p: 0.35, max: 4, fx: (P) => voxels(K, P, PIX, 6) }); K.say(x, z, 'BONUS LEVEL!', '#ffd24a'); });
      return false; },
    // 23. CAT BOMBER: CATASTROPHE. A huge yarn ball unravels, strings snag the zombies, cartoon cats chase the ends and pounce
    cat(K, C, x, z) { K.snd('zip'); K.popProp('yarn', 1.2, x, z, 2.6, { stand: true, spin: 6 });
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rnd(-0.2, 0.2), r = rnd(1.8, 2.8); K.barAt({ x, z }, { x: x + cos(a) * r, z: z + sin(a) * r }, 0.05, pick([0xff6aa8, 0xd84a8a]), 2.6, { grow: 0.35, y: 0.15, h: 0.05 }); }
      K.later(0.3, () => { K.snd('twang'); K.status(x, z, 2.8, 'root', 2.0, { cols: K.PAL.yarn, icon: '🧶' }, { max: 30 }); });
      for (let i = 0; i < 4; i++) K.later(0.4 + i * 0.18, () => { K.snd('meow'); const list = K.near(x, z, 2.8), o = list.length ? pick(list) : null, a = rnd(0, 6.28), sx = x + cos(a) * 3.6, sz = z + sin(a) * 3.6, tx = o ? o.position.x : x + rnd(-1, 1), tz = o ? o.position.z : z + rnd(-1, 1);
        K.run('cat', 0.45, [{ x: sx, z: sz }, { x: tx, z: tz }], 4.5, { bob: 14, bobH: 0.12, end: () => K.toss('cat', 0.45, { x: tx, y: 0.1, z: tz }, tx + rnd(-0.3, 0.3), tz + rnd(-0.3, 0.3), 0.3, 0.6, (lx, lz) => { K.snd('patter'); K.hit(lx, lz, 0.75, { p: 0.9, max: 2, fx: conf(K, [0xff6aa8, 0xffc0dc, 0xffffff], 7, { soft: true }) }); K.decal('paw', lx, lz, 0.6, 4);
          const b = rnd(0, 6.28); K.run('cat', 0.45, [{ x: lx, z: lz }, { x: lx + cos(b) * 4, z: lz + sin(b) * 4 }], 5, { bob: 14, bobH: 0.12 }); }) }); });
      K.later(2.2, () => K.snd('meow'));
      return false; },
    // 24. CASH BOMBER: MAKE IT RAIN. Bills and coins fly, a money vortex, the zombies grab for it, a giant $ flash
    cash(K, C, x, z) { K.snd('kaching'); K.later(0.15, () => K.snd('flutter'));
      K.spray(x, 0.6, z, 26, [0x5aa85a, 0xd8f0c0], { speed: 5, up: [3, 6], grav: 3, life: 1.6, size: 0.14, stretch: 0.2 });
      for (let i = 0; i < 10; i++) { const a0 = i / 10 * 6.28, r0 = rnd(1.2, 2.2), y0 = rnd(0.2, 1.4), bill = i % 3; K.prop(bill ? 'bill' : 'coin', bill ? 0.4 : 0.22, { x, y: y0, z, life: 2.2, f(it, dt) { const a = a0 + it.t * 5, r = r0 * (1 - it.t / 2.6); it.x = x + cos(a) * r; it.z = z + sin(a) * r; it.y = y0 + it.t * 0.4; it.ry = -a; it.rx += dt * 4; return true; } }); }
      K.later(0.2, () => { if (K.status(x, z, 4, 'lure', 1.9, () => ({ x: x + rnd(-0.5, 0.5), z: z + rnd(-0.5, 0.5), icon: '$', iconC: '#ffd24a' }), { max: 25 }) > 2) K.say(x, z, 'MAKE IT RAIN!', '#ffd24a'); });
      K.later(0.8, () => K.snd('coins'));
      K.later(2.1, () => { K.snd('jackpot'); K.picture('dollar', x, 1.3, z, 2.4, 2.4, 0.9); K.flash(x, z, 2, 0xffd24a); K.ring(x, z, 2.8, 0xffd24a); K.hit(x, z, 1.6, { p: 0.5, max: 7, fx: conf(K, [0x5aa85a, 0xffd24a]) }); K.jolt(0.25); });
      return false; },
    // 25. QUACK BOMBER: DUCKPOCALYPSE. A giant rubber duck in a splash, a ring of ducklings bouncing out, slippery water, QUACK
    duck(K, C, x, z) { K.S('splash'); K.snd('squeak'); const bub = conf(K, [0xffd21a, 0xffffff, 0x8ad8ff], 7, { soft: true });
      K.pool(x, z, 2.6, 0x3a8ad8, 5, 0.5); K.spray(x, 0.3, z, 26, [0x8ad8ff, 0xffffff], { soft: true, speed: 5 });
      K.popProp('duck', 1.6, x, z, 1.4, { stand: true, ry: rnd(0, 6.28), tick(it, dt, t) { it.sy = 1 - Math.max(0, sin(t * 9)) * 0.3 * Math.max(0, 1 - t); } }); K.pushOut(x, z, 1.6, 3.5, { d: { spin: 6 } });
      K.later(0.5, () => { K.snd('quack'); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, p1 = { x: x + cos(a) * 1.3, z: z + sin(a) * 1.3 }, p2 = { x: x + cos(a) * 2.5, z: z + sin(a) * 2.5 };
        K.toss('duck', 0.3, { x, y: 0.4, z }, p1.x, p1.z, 0.4, 0.8, (lx, lz) => { K.hit(lx, lz, 0.5, { p: 0.5, max: 1, fx: bub }); K.spray(lx, 0.1, lz, 6, [0x8ad8ff, 0xffffff], { soft: true, speed: 2 });
          K.toss('duck', 0.3, { x: lx, y: 0.1, z: lz }, p2.x, p2.z, 0.4, 0.6, (mx, mz) => { K.hit(mx, mz, 0.5, { p: 0.5, max: 1, fx: bub }); K.popProp('duck', 0.3, mx, mz, 1.4, { stand: true, ry: PI / 2 - a }); }); }); } });
      K.later(0.6, () => K.status(x, z, 2.6, 'spin', 0.7, { icon: '💦' }, { p: 0.35, max: 8, fresh: true }));
      K.later(1.6, () => { K.snd('quack'); K.snd('squeak'); K.comic(x, z, 'QUACK!', '#ffd21a', '#ff7a1a'); K.status(x, z, 2.2, 'stun', 1.0, null, { max: 25 }); K.later(0.6, () => K.snd('drain')); });
      return false; },
    // 26. MOO BOMBER: BARNYARD STAMPEDE. Hay bales burst into straw down the streets and cartoon cows charge along them
    cow(K, C, x, z) { K.snd('thump'); K.popProp('hay', 0.9, x, z, 2.4, { stand: true }); K.snd('cowbell'); K.spray(x, 0.4, z, 18, [0xe8c860, 0xc8a040], { speed: 4, stretch: 2 });
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => Math.random() - 0.5).slice(0, 3); let n = 0;
      dirs.forEach(([dx, dz], i) => K.later(0.35 + i * 0.25, () => { const L = 4.2, a = { x: x - dx * L, z: z - dz * L }, b = { x: x + dx * L, z: z + dz * L }, seen = new Set();
        K.barAt(a, b, 0.5, 0xe8c860, 2.2, { grow: 0.3, y: 0.12, h: 0.02 }); K.snd('moo'); K.snd('hooves');
        K.run('cow', 0.7, [a, b], 7, { bob: 18, bobH: 0.15, move: (it) => { if (Math.random() < 0.5) K.fx.dust(V(it.x, 0, it.z), 0.6); for (const o of K.near(it.x, it.z, 0.65)) { if (seen.has(o)) continue; seen.add(o); if (n < 6 && Math.random() < 0.5) { if (K.hitOne(o, { pow: 1.2, fx: conf(K, [0xe8c860, 0xc8a040], 7, { stretch: 2 }) })) n++; } else K.horde.setStatus(o, 'push', 0.8, Object.assign(sideways(K, it, dx, dz)(o), { icon: '🔔' })); } },
          end: (it) => { for (let k = 0; k < 5; k++) K.fx.dust(V(it.x + rnd(-0.5, 0.5), 0, it.z + rnd(-0.5, 0.5)), 1.2); } }); }));
      K.later(1.8, () => K.snd('moo'));
      return false; },
    // 27. DOODLE BOMBER: ERASE THE WORLD. An eraser rubs the block white, the zombies turn to sketches, a doodled monster
    // stomps, and they redraw
    doodle(K, C, x, z) { K.snd('squeak'); const off = rnd(-0.5, 0.5);
      K.run('eraser', 0.6, [{ x: x - 2.4, z: z + off }, { x: x + 2.4, z: z - off }], 6, { y: 0.15, move: (it) => { if (Math.random() < 0.6) K.spray(it.x, 0.1, it.z, 3, [0xffffff, 0xe8e8f0], { up: [1, 2], speed: 1, life: 0.6, size: 0.08 }); } });
      K.discAt(x, z, 2.8, 0xf4f4f0, 2.8, { y: 0.118 });
      K.later(0.3, () => { K.snd('pencil'); K.status(x, z, 2.8, 'stun', 1.8, { cols: K.PAL.sketch }, { max: 35 }); });
      K.later(0.6, () => { K.snd('rip'); K.ringAt(x, z, 1.4, 1.4, 0.8, 0x1a3aa8, { pulse: true }); K.picture('monster', x, 1.6, z, 3.2, 3.2, 1.6, { tick: (it) => { it.y = it.t < 0.8 ? 1.6 + Math.abs(sin(it.t * 6)) * 0.4 : 1.6; } }); });
      K.later(1.4, () => { K.snd('stamp'); K.jolt(0.35); K.ring(x, z, 2.4, 0x1a3aa8); K.hit(x, z, 1.4, { p: 0.7, max: 8, fx: conf(K, [0x5a5a6a, 0xd8d8e0, 0x1a3aa8]) }); K.comic(x, z, 'STOMP!', '#ffffff', '#1a3aa8'); });
      return false; },
    // 28. PLAIN BOMBER: CLASSIC FIRESTORM. The game's own bomb, made bigger: a fireball, a ring of dust, a smoke plume, the
    // ones at the edge knocked back. No more damage than before
    plain(K, C, x, z) { K.fx.explode(V(x, 0.4, z), 1.5); K.ring(x, z, 3.0, 0xffc27a, 0.5); K.flash(x, z, 1.2, 0xffd27a);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; K.fx.dust(V(x + cos(a) * 1.4, 0, z + sin(a) * 1.4), 0.8, cos(a) * 2, sin(a) * 2); }
      K.every(6, 0.25, () => K.fx.puff('smoke', V(x + rnd(-0.3, 0.3), 0.6, z + rnd(-0.3, 0.3)), 1.4), 0.2);
      K.later(0.1, () => K.pushOut(x, z, 2.6, 3, { fresh: true })); K.later(0.3, () => K.snd('rattle'));
      return false; },
  },

  heli: {
    // 1. FLUSHCOPTER: THE BIG FLUSH. Paper streamers, a toilet rises from the puddle and flushes; the zombies swirl in wrapped
    // like mummies; paper sprays back out
    poo(K, C, x, z) { K.snd('rip');
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + rnd(-0.2, 0.2); K.barAt({ x, z }, { x: x + cos(a) * 2.2, z: z + sin(a) * 2.2 }, 0.12, 0xf4f4f4, 2.2, { grow: 0.3, y: 0.14, h: 0.02 }); }
      K.pool(x, z, 1.9, 0x6a5a2a, 4, 0.7); const sw = K.decal('swirl', x, z, 2.6, 2.2, 0), f0 = sw.f; sw.f = (it, dt) => { it.ry += dt * 5; return f0(it, dt); };
      K.popProp('toilet', 1.6, x, z, 2.0, { stand: true, grow: 0.4, delay: 0.1, ry: rnd(0, 6.28) });
      K.later(0.4, () => { K.snd('flush'); K.status(x, z, 2.6, 'spiral', 1.3, { x, z, cols: K.PAL.tp, v: 2.4 }, { max: 25 }); });
      K.later(1.6, () => { K.snd('plunger'); K.hit(x, z, 1.0, { p: 0.65, max: 6, fx: conf(K, [0xffffff, 0xe0e0e0], 8, { stretch: 0.3 }) }); K.spray(x, 0.8, z, 30, [0xffffff, 0xf4f4f4], { up: [4, 8], speed: 4, grav: 5, life: 1.4, size: 0.14, stretch: 2 }); K.say(x, z, 'THE BIG FLUSH!', '#e8f4ff'); K.later(0.2, () => K.snd('gurgle')); });
      return false; },
    // 2. JACK-O'-COPTER: TRICK OR TREAT. The pumpkin rolls, grows a glowing face and spits exploding seeds at the zombies
    // near it, bursts, and the rest run off scared
    halloween(K, C, x, z) { K.snd('clunk'); const [, e] = K.lane(x, z, 1.2), px = e.x, pz = e.z;
      K.run('pumpkin', 0.45, [{ x, z }, e], 2.5, { y: 0.2, spin: 8, end: () => { K.snd('cackle'); K.popProp('pumpkin', 0.45, px, pz, 2.1, { stand: true, s: 2.2, ry: 0, tick(it, dt, t) { it.ry = sin(t * 3) * 0.6; } }); K.glow(px, pz, 1.2, 0xff8a1a, 2, 0.6);
        K.near(px, pz, 3.2).sort(nearFirst(px, pz)).slice(0, 5).forEach((o, i) => K.later(0.3 + i * 0.25, () => { if (!alive(K, o)) return; const tx = o.position.x, tz = o.position.z; K.S('pop');
          K.toss('seed', 0.18, { x: px, y: 0.5, z: pz }, tx, tz, 0.25, 0.4, (lx, lz) => { K.sparks(lx, 0.3, lz, 8, [0xff8a1a, 0xffe27a]); K.hit(lx, lz, 0.4, { p: 0.75, max: 1, how: 'fire', fx: conf(K, [0xfff0c8, 0xff8a1a], 6) }); }); }));
        K.later(1.8, () => { K.snd('splat'); K.fx.explode(V(px, 0.4, pz), 0.9); K.spray(px, 0.4, pz, 20, [0xff8a1a, 0xfff0c8], { speed: 5 }); K.hit(px, pz, 0.9, { p: 0.5, max: 3, how: 'fire' }); K.status(px, pz, 3.2, 'flee', 1.4, { x: px, z: pz, icon: '!', iconC: '#ff8a1a' }, { max: 25 }); K.say(px, pz, 'BOO!', '#ff8a1a'); }); } });
      return false; },
    // 3. FLURRYCOPTER: FROZEN DOMINOES. A line of ice spikes races from knot to knot of zombies, freezing them, then shatters in order
    christmas(K, C, x, z) { K.snd('ring');
      const pts = [{ x, z }]; for (let i = 0; i < 3; i++) { const p = pts[pts.length - 1], nx = K.cluster(p.x, p.z, 1.2, 4, pts); if (!nx) break; pts.push(nx); } if (pts.length === 1) pts.push(K.spotFrom(x, z, 2, 3.5));
      let t = 0.05; const segs = [];
      for (let i = 1; i < pts.length; i++) { const A = pts[i - 1], B = pts[i], L = hypot(B.x - A.x, B.z - A.z), n = Math.max(2, Math.round(L / 0.35)), ti = t, end = 1.5 + i * 0.25; segs.push({ A, B, n, end });
        for (let j = 1; j <= n; j++) { const k = j / n, d = ti + k * 0.35; K.crystal(A.x + (B.x - A.x) * k + rnd(-0.1, 0.1), A.z + (B.z - A.z) * k + rnd(-0.1, 0.1), rnd(0.5, 0.9), 0.2, d, end - d); }
        K.later(ti, () => K.snd('chime')); K.later(ti + 0.3, () => { for (let j = 0; j <= n; j++) { const k = j / n; K.status(A.x + (B.x - A.x) * k, A.z + (B.z - A.z) * k, 0.6, 'freeze', 2.4, null, { max: 4 }); } }); t += 0.4; }
      segs.forEach((s, i) => K.later(s.end, () => { K.S('iceCrack'); K.S('shatter'); for (let j = 0; j <= s.n; j++) { const k = j / s.n; K.shatterAll(s.A.x + (s.B.x - s.A.x) * k, s.A.z + (s.B.z - s.A.z) * k, 0.2); } K.hit(s.B.x, s.B.z, 1.0, { only: frozen, max: 4, pow: 0.6, fx: (P) => voxels(K, P, [0xffffff, 0xbfe8ff], 5, 0.1) }); if (i === segs.length - 1) K.say(s.B.x, s.B.z, 'DOMINOES!', '#bfe8ff'); }));
      return false; },
    // 4. SCORCHER: FIRE SERPENT. The fireball curls into a flame serpent that races along the street, turns once, and bursts
    fire(K, C, x, z) { K.S('roar'); K.later(0.2, () => K.snd('crackle'));
      const [, e1] = K.lane(x, z, 3.2), d1 = [Math.sign(e1.x - x), Math.sign(e1.z - z)], perp = Math.random() < 0.5 ? [d1[1], -d1[0]] : [-d1[1], d1[0]], [, e2] = K.lane(e1.x, e1.z, 2.4, perp);
      const seen = new Set(); let n = 0;
      K.run('fireball', 0.55, [{ x, z }, e1, e2], 5, { y: 0.35, move: (it, dt) => { if (Math.random() < dt * 40 * K.detail) K.fx.puff('flame', V(it.x, 0.2, it.z), 0.9); if ((it.sc = (it.sc || 0) + dt) > 0.1) { it.sc = 0; K.fx.scorch(V(it.x, 0, it.z), 0.4, 10); }
          for (const o of K.near(it.x, it.z, 0.6)) { if (seen.has(o)) continue; seen.add(o); if (n < 6 && Math.random() < 0.55) { if (K.hitOne(o, { how: 'fire', fx: conf(K, [0x2a2a2a, 0x5a5a5a], 6, { soft: true }) })) n++; } else K.horde.setStatus(o, 'flee', 1.2, { x: it.x, z: it.z, icon: '🔥' }); } },
        point: () => K.snd('flame'), end: (it) => { K.S('roar'); K.fx.explode(V(it.x, 0.4, it.z), 0.9); K.sparks(it.x, 0.5, it.z, 20, [0xffd27a, 0xff7a1a]); K.hit(it.x, it.z, 0.8, { p: 0.5, max: 2, how: 'fire' }); } });
      return false; },
    // 5. CHOMPCOPTER: LAND TORPEDO. A fin speeds along a wake to the nearest knot of zombies and the shark breaches: CHOMP
    shark(K, C, x, z) { K.snd('sonar'); K.pool(x, z, 1.2, 0x2ab8d8, 4, 0.55); K.spray(x, 0.3, z, 16, [0x8af0ff, 0xffffff], { soft: true }); K.later(0.2, () => K.snd('surf'));
      const tg = K.spotFrom(x, z, 1.8, 4.5);
      K.run('fin', 0.5, [{ x, z }, { x: tg.x, z: tg.z }], 5, { move: (it, dt) => { if ((it.pt = (it.pt || 0) + dt) > 0.12) { it.pt = 0; K.pool(it.x, it.z, 0.35, 0x3ac8e8, 2.5, 0.45); } K.spray(it.x, 0.1, it.z, 1, [0xffffff, 0x8af0ff], { up: [1, 2], speed: 1.5, life: 0.4, size: 0.08 }); K.status(it.x, it.z, 0.6, 'stun', 0.4, null, { max: 3, fresh: true }); },
        end: () => { K.snd('chomp'); K.S('splash'); K.toss('shark', 0.9, { x: tg.x - 0.4, y: 0, z: tg.z - 0.4 }, tg.x + 0.4, tg.z + 0.4, 0.6, 1.6, null);
          K.comic(tg.x, tg.z, 'CHOMP!', '#8af0ff', '#1a3a8a'); K.hit(tg.x, tg.z, 0.95, { p: 0.85, max: 5, fx: conf(K, [0xffffff, 0x8af0ff], 6, { soft: true }) }); K.pushOut(tg.x, tg.z, 1.8, 3); K.pool(tg.x, tg.z, 1.4, 0x2ab8d8, 4, 0.5); K.spray(tg.x, 0.3, tg.z, 24, [0xffffff, 0x8af0ff], { soft: true, up: [3, 6] });
          K.later(0.3, () => K.status(tg.x, tg.z, 1.6, 'slow', 2.5, { mul: 0.55 }, { fresh: true })); } });
      return false; },
    // 6. HOPCOPTER: RABBIT HOLE AMBUSH. The carrot plants itself, a rabbit hole opens, three bunnies hop from zombie to zombie
    easter(K, C, x, z) { K.snd('thump'); K.later(0.15, () => K.snd('dig'));
      K.popProp('rk:easter', 0.55, x, z, 2.2, { y: 0.25, rx: PI / 2, ry: 0 }); K.discAt(x, z, 0.5, 0x1a120a, 2.2, { y: 0.13 }); K.spray(x, 0.2, z, 10, [0x6a4a2a, 0x8a6a3a], { soft: true, speed: 2 });
      const used = [], CAR = [0xff8a1a, 0x3aa82a, 0xff9ad8];
      for (let b = 0; b < 3; b++) K.later(0.35 + b * 0.2, () => { const hops = []; let cur = { x, z }; for (let i = 0; i < 2; i++) { const nx = K.cluster(cur.x, cur.z, 0.8, 3, used) || K.spotFrom(cur.x, cur.z, 0.8, 2); used.push(nx); hops.push(nx); cur = nx; }
        const hop = (i, from) => { if (i >= hops.length) return; const h = hops[i]; K.ringAt(h.x, h.z, 0.5, 0.5, 0.45, 0xff9ad8, { pulse: true });
          K.toss('bunny', 0.45, { x: from.x, y: 0.1, z: from.z }, h.x, h.z, 0.45, 1.1, (lx, lz) => { K.snd('boing'); K.hit(lx, lz, 0.55, { p: 0.8, max: 2, fx: conf(K, CAR) }); K.status(lx, lz, 1.2, 'stun', 1.0, { icon: '🐰' }, { max: 6 }); hop(i + 1, { x: lx, z: lz }); }); };
        hop(0, { x, z }); });
      K.later(1.9, () => { K.S('pop'); K.spray(x, 0.4, z, 24, CAR, { speed: 5 }); });
      return false; },
    // 7. TOXICOPTER: ACID HIGHWAY. The vial's neon puddle crawls along the street, fizzing at what wades in; every 6th rocket
    // (the old special, kept exactly) a baby twister
    acid(K, C, x, z) { K.snd('glass'); K.later(0.1, () => K.snd('fizz'));
      const [a, b] = K.lane(x, z, 2.4), pts = []; for (let i = 0; i <= 4; i++) pts.push({ x: a.x + (b.x - a.x) * i / 4, z: a.z + (b.z - a.z) * i / 4 });
      pts.forEach((p, i) => K.later(i * 0.15, () => { K.pool(p.x, p.z, 0.55, 0x5aff1a, 4.5, 0.62); K.glow(p.x, p.z, 0.7, 0x7dff3a, 4, 0.35); }));
      K.every(4, 0.6, () => { for (const p of pts) { if (Math.random() < 0.4) K.sparks(p.x, 0.15, p.z, 2, [0xb8ff3a, 0x7dff3a], { speed: 1, up: 2, life: 0.5 }); K.status(p.x, p.z, 0.55, 'slow', 1, { mul: 0.6, cols: K.PAL.acid }, { fresh: true, max: 4 }); K.hit(p.x, p.z, 0.5, { p: 0.25, max: 1, how: 'fire', fx: conf(K, [0x7dff3a, 0x3aff8a], 6, { soft: true }) }); } }, 0.6);
      if (C.shots && C.shots() % 6 === 0 && C.babies && C.babies.add(x, z, 4, C.babyHit)) { K.say(x, z, 'BABY TWISTER!', '#b8ff3a'); K.snd('suck'); }
      return true; },
    // 8. FIRECRACKER: POPCORN PARADE. A string of little rockets hops down the street, pop pop pop, and a starburst at the end
    july4(K, C, x, z) { const hd = K.heading(x, z), dir = Math.abs(hd[0]) > Math.abs(hd[1]) ? [Math.sign(hd[0]) || 1, 0] : [0, Math.sign(hd[1]) || 1], [a, b] = K.lane(x, z, 4.2, dir), N = 6; let kills = 0;
      K.later(0.1, () => K.snd('whistleUp'));
      for (let i = 1; i <= N; i++) K.later(i * 0.14, () => { const k = i / N, px = a.x + (b.x - a.x) * k, pz = a.z + (b.z - a.z) * k, c = RWB[i % 3]; K.S('pop'); K.flare(px, 0.6, pz, 1.4, c, 0.4); K.sparks(px, 0.4, pz, 14, [c, 0xffffff], { speed: 4, up: 4 }); K.flash(px, pz, 0.4, c); if (kills < 5) kills += K.hit(px, pz, 0.55, { p: 0.4, max: 1, fx: conf(K, RWB) }); K.status(px, pz, 0.9, 'hop', 0.5, null, { fresh: true, max: 4 }); });
      K.later(N * 0.14 + 0.25, () => { K.snd('cymbal'); K.S('fwBang'); K.flare(b.x, 1.4, b.z, 3, 0xffffff, 0.6); K.sparks(b.x, 1.4, b.z, 34, RWB, { speed: 8, up: 2, life: 0.9, grav: 4 }); K.flash(b.x, b.z, 1, 0xffffff, 1); K.hit(b.x, b.z, 1.1, { p: 0.5, max: 3, fx: conf(K, RWB) }); K.say(b.x, b.z, 'POP POP POP!', '#ffe24a'); });
      return false; },
    // 9. HONKCOPTER: CLOWN CONTROL. A HONK and a great cream splat: every zombie it hits stops chasing people for 3 s (the old
    // special, kept exactly), wandering about with a face full of cream and a question mark
    clown(K, C, x, z) { const R = (C.rocketR || 1.75) + 1.4; K.S('honk'); K.later(0.15, () => K.S('splat')); K.later(0.5, () => K.S('slide'));
      K.spray(x, 0.4, z, 34, CREAM, { speed: 6, up: [2, 6], life: 0.9, size: 0.16, stretch: 1.4, soft: true }); K.pool(x, z, 1.9, 0xf4ece0, 7, 0.7); for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd(-0.3, 0.3), r = rnd(1.2, 2.2); K.pool(x + cos(a) * r, z + sin(a) * r, rnd(0.25, 0.45), 0xfff6ea, 6, 0.7); }
      const n = K.status(x, z, R, 'daze', 3, { mark: 'cream' }); if (n) K.say(x, z, n > 1 ? 'PIED x' + n + '!' : 'PIED!', '#ffffff');
      return true; },
    // 10. GRAVECOPTER: BAIT AND BURIAL. The bone puts itself together as a dancing skeleton: the groaning decoy (the old
    // special: every rocket). The next rocket near it brings it down in a heap of bones
    zombie(K, C, x, z) { const st = K.state; K.snd('rattle');
      const d = st.decoy; if (d && d.alive) { d.alive = false; d.it.life = d.it.t + 0.05; d.rg.life = d.rg.t + 0.05; if (hypot(d.x - x, d.z - z) < 2.6) K.later(0.1, () => { K.snd('xylo'); K.snd('rattle'); K.bits(d.x, 0.6, d.z, 14, [0xf0ecd8, 0xd8d0b0], 0.9, 7); K.ring(d.x, d.z, 2.2, 0x9dff3a); const n = K.hit(d.x, d.z, 1.9, { p: 0.7, max: 9, fx: conf(K, [0xf0ecd8, 0x9dff3a]) }); K.say(d.x, d.z, 'BONE COLLAPSE' + (n > 1 ? ' x' + n : '') + '!', '#9dff3a'); K.jolt(0.3); }); }
      const it = K.popProp('skeleton', 1.9, x, z, 7, { stand: true, tick(o, dt, t) { o.ry = sin(t * 6) * 0.5; o.y = Math.abs(sin(t * 6)) * 0.1; o.rz = sin(t * 3) * 0.15; } });
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; K.popProp('tomb', 0.4, x + cos(a) * 1.3, z + sin(a) * 1.3, 3, { stand: true, delay: 0.1 + i * 0.05, ry: PI / 2 - a }); }
      const rg = K.ringAt(x, z, 2.4, 2.4, 7, 0x9dff3a, { pulse: true, fade: false });
      const D = st.decoy = { x, z, alive: true, it, rg };
      const groan = () => { if (!D.alive) return; K.S('groan', true); K.glow(x, z, 2, 0x9dff3a, 1.2, 0.5); if (K.status(x, z, 4.5, 'lure', 2, () => ({ x: x + rnd(-0.3, 0.3), z: z + rnd(-0.3, 0.3), dance: true }))) K.say(x, z, 'GROAN!', '#9dff3a'); };
      groan(); K.later(2.4, groan); K.later(0.3, () => K.snd('xylo'));
      K.later(7, () => { if (st.decoy === D) st.decoy = null; D.alive = false; });
      return true; },
    // 11. SPOOKCOPTER: BOO PARADE. The ghost dives, swells into a big floating decoy and beckons: everyone near is lured to the
    // spot for 3 s (the old special, kept exactly); then it evaporates in a small pulse and they look about, lost
    ghost(K, C, x, z) { K.snd('woo');
      K.popProp('ghost', 2.0, x, z, 3.2, { y: 1.1, bob: 4, ry: 0, tick(it, dt, t) { it.rz = sin(t * 5) * 0.2; } }); K.glow(x, z, 1.6, 0x7dffd0, 3, 0.4); K.ringAt(x, z, 1.2, 1.2, 3, 0x7dffd0, { pulse: true });
      if (K.status(x, z, 4, 'lure', 3, () => ({ x: x + rnd(-0.3, 0.3), z: z + rnd(-0.3, 0.3) }))) K.say(x, z, 'LURED!', '#b8ffd8');
      K.later(0.5, () => K.snd('whisper'));
      K.later(3.0, () => { K.snd('poof'); K.snd('chime'); K.flash(x, z, 1.2, 0x7dffd0); K.ring(x, z, 2, 0x7dffd0);
        K.hit(x, z, 0.9, { p: 0.35, max: 3, fx: (P) => K.prop('ghost', 0.25, { x: P.x, y: 0.5, z: P.z, life: 1.2, f(it, dt) { it.y += dt * 1.2; it.s = 1 - it.t / 1.2; return true; } }) }); K.status(x, z, 2.2, 'stun', 0.7, { icon: '?' }, { max: 20 }); });
      return true; },
    // 12. MALLOWCOPTER: TOASTED TRAFFIC JAM. The marshmallow squashes into sticky goo with strands to the stuck, toasting golden
    // over the 4 s. The glue itself is the old special (craftSkins.js)
    mallow(K, C, x, z) { K.snd('squish');
      K.popProp('mallow', 0.6, x, z, 4.2, { stand: true, s: 1.8, tick(it, dt, t) { it.sy = Math.max(0.35, 1 - t * 3); it.sx = it.sz = 1 + Math.min(0.6, t * 2); } });
      K.pool(x, z, 1.8, 0xfff4e0, 4.2, 0.75); K.every(4, 1, (i) => K.pool(x + rnd(-0.6, 0.6), z + rnd(-0.6, 0.6), 0.6 + i * 0.25, [0xf0d8a0, 0xe0b060, 0xc08030, 0x8a5020][i], 4.2 - i, 0.55), 0.5);
      K.later(0.15, () => { K.snd('stretch'); for (const o of K.near(x, z, (C.rocketR || 1.75) + 1.6).slice(0, 8)) K.barAt({ x, z }, { x: o.position.x, z: o.position.z }, 0.04, 0xfff4e0, 3.6, { y: 0.3, h: 0.04 }); });
      K.later(2, () => K.snd('sizzle')); K.later(4, () => { K.snd('toast'); K.fx.puff('smoke', V(x, 0.4, z), 1.2); K.say(x, z, 'TOASTED!', '#ffb02a'); });
      return false; },
    // 13. ORBITCOPTER: ORBITAL FOLLOW-UP. Every 30 s a giant meteor arms (the old special, kept exactly) and follows the next
    // rocket down: a shadow grows and a red ring flashes where it will land, it roars in on a fiery trail, a crater
    planet(K, C, x, z) { if (!C.metReady || !C.metReady()) return false; C.useMet(); const R = 2.7, T = 1.15, from = V(x + 6, 14, z - 4); K.S('alarm'); K.later(0.35, () => K.S('roar')); K.say(x, z, '☄️ INCOMING!', '#ffb02a', 1.4);
      K.shadows.add({ x, y: 0.12, z, s: 0.01, f(it) { const k = Math.min(1, it.t / T); it.s = 0.3 + k * R; return it.t < T + 0.05; } });
      K.ringAt(x, z, R, R, T, 0xff3a3a, { pulse: true, fade: false });
      const glow = K.meteorGlow.add({ x: from.x, y: from.y, z: from.z, s: 1.05, f(it) { it.s = 1.0 + sin(it.t * 40) * 0.08; return it.t < T; } });
      K.meteorRock.add({ x: from.x, y: from.y, z: from.z, s: 0.72, f(it, dt) { const k = Math.min(1, it.t / T), q = k * k; it.x = from.x + (x - from.x) * q; it.y = from.y + (0.6 - from.y) * q; it.z = from.z + (z - from.z) * q; it.rx += dt * 3; it.rz += dt * 2; glow.x = it.x; glow.y = it.y; glow.z = it.z;
        if (Math.random() < dt * 45) { K.fx.puff('flame', V(it.x + rnd(-0.2, 0.2), it.y + 0.2, it.z + rnd(-0.2, 0.2)), 1.0); if (Math.random() < 0.5) K.fx.puff('smoke', V(it.x, it.y + 0.4, it.z), 0.9); } if (Math.random() < dt * 20) K.sparks(it.x, it.y, it.z, 2, [0xffd27a, 0xff7a1a], { speed: 2, up: 1, life: 0.4 }); return k < 1; } });
      K.later(T, () => { const at = V(x, 0.3, z); K.fx.explode(at, 2.4); K.flash(x, z, 3, 0xffd27a, 0.3); K.ring(x, z, 5.5, 0xff9a3a, 0.55); K.ring(x, z, 3.8, 0xb86aff, 0.45); K.fx.scorch(at, 2.8, 30); K.jolt(0.9); K.S('boom'); K.later(0.15, () => K.S('blast'));
        K.bits(x, 0.5, z, 16, [0x6a4a3a, 0x3a2a22, 0xff7a1a], 1.4, 10); K.spray(x, 0.6, z, 26, [0xffd27a, 0xb86aff, 0xffffff], { speed: 7, up: [2, 8], life: 1.1, size: 0.1, grav: 5 });
        const hit = K.horde.blast(x, z, R, 1.5, 'rocket', true); if (K.env.hitThings) K.env.hitThings(x, z, 'rocket'); if (hit && hit.nz > 1) K.say(x, z, 'METEOR x' + hit.nz + '!', '#ffb02a', 1);
        K.status(x, z, R + 1.6, 'stun', 1.5); });
      return true; },
    // 14. VORTEX COPTER: DIGGING FOR ZOMBIES. The drill bores in and opens a little sinkhole; the zombies spin round the edge and
    // fall in; it spits out rubble and seals
    wormhole(K, C, x, z) { K.snd('whirr');
      K.prop('rk:wormhole', 1.0, { x, y: 0.9, z, rx: PI / 2, life: 0.9, f(it, dt) { it.y = 0.9 - it.t * 1.2; it.ry += dt * 20; return true; } });
      K.later(0.5, () => { K.snd('grind'); K.discAt(x, z, 1.5, 0x0a0806, 1.6, { y: 0.13 }); K.ringAt(x, z, 1.6, 1.6, 1.4, 0xc88a4a, { pulse: true }); K.glow(x, z, 2.2, 0xc88a4a, 1.4, 0.4); K.flare(x, 0.4, z, 2.4, 0xffb06a, 0.4);
        for (let i = 0; i < 10; i++) { const a0 = i * 0.63, r0 = rnd(0.9, 1.6); K.prop('rubble', 0.4, { x, y: 0.15, z, life: 1.2, f(it, dt) { const a = a0 + it.t * 6, r = r0 * (1 - it.t / 1.4); it.x = x + cos(a) * r; it.z = z + sin(a) * r; it.ry += dt * 5; return true; } }); }
        K.snd('suck'); K.status(x, z, 2.8, 'spiral', 1.1, { x, z, v: 2.4 }, { max: 25 }); });
      K.later(1.7, () => { K.snd('clunk'); K.bits(x, 0.3, z, 16, [0x5a5a5e, 0x7a6a5a, 0x3a3a3a], 0.8, 7); K.hit(x, z, 0.9, { p: 0.8, max: 6, fx: (P) => K.fx.dust(V(P.x, 0, P.z), 0.8) }); K.pushOut(x, z, 2.2, 3.5, { d: { spin: 6 } }); K.say(x, z, 'SINKHOLE!', '#ffb06a'); });
      return false; },
    // 15. GRIDCOPTER: SELECT AND DELETE. A cyan selection box drawn along the rocket's way, everything in it a wireframe, then a
    // scan beam sweeps through deleting them in order
    grid(K, C, x, z) { K.snd('click'); const [hx, hz] = K.heading(x, z), W = 2.4, LG = 4, sx = -hz, sz = hx, pt = (u, v) => ({ x: x + hx * u + sx * v, z: z + hz * u + sz * v });
      const c = [pt(-0.6, -W / 2), pt(LG, -W / 2), pt(LG, W / 2), pt(-0.6, W / 2)]; for (let i = 0; i < 4; i++) K.barAt(c[i], c[(i + 1) % 4], 0.06, 0x3af0ff, 2.2, { glow: true, grow: 0.25, y: 0.16 });
      const uOf = (o) => (o.position.x - x) * hx + (o.position.z - z) * hz, vOf = (o) => (o.position.x - x) * sx + (o.position.z - z) * sz;
      const sel = K.Zs().filter((o) => { const u = uOf(o); return u > -0.6 && u < LG && Math.abs(vOf(o)) < W / 2; }).slice(0, 14); for (const o of sel) K.horde.setStatus(o, 'freeze', 2.0, { cols: K.PAL.wire, noBlock: true });
      K.later(0.4, () => K.snd('scan'));
      K.glowBars.add({ c: 0x3af0ff, s: 0, sx: 0.08, sy: 0.5, sz: W, ry: Math.atan2(sx, sz), y: 0.3, life: 1.5, f(it) { const k = Math.min(1, Math.max(0, it.t - 0.4) / 1.0), p = pt(-0.6 + (LG + 0.6) * k, 0); it.x = p.x; it.z = p.z; it.s = it.t < 0.4 ? 0 : 1; return true; } });
      let n = 0; const done = new Set();
      K.every(10, 0.1, (i) => { const u = -0.6 + (LG + 0.6) * (i + 1) / 10; for (const o of sel) { if (done.has(o) || !alive(K, o) || uOf(o) > u) continue; done.add(o); if (n < 10 && Math.random() < 0.75 && K.hitOne(o, { fx: (P) => voxels(K, P, [0x3af0ff, 0x9afaff, 0xffffff], 8) })) { n++; if (n <= 3) K.snd('delete'); } } }, 0.4);
      K.later(1.5, () => { if (n) K.comic(x + hx * 1.5, z + hz * 1.5, 'DELETED', '#0a1a2a', '#3af0ff', 1.6); });
      return false; },
    // 16. BLACKOUT COPTER: LIGHTS OUT. A small blackout dome: the zombies inside lose sight of everyone and wander, eyes
    // glowing; the light clicks back on. (Its stealth, the real special, is the craft's own)
    void(K, C, x, z) { K.S('powerdown'); K.ring(x, z, 2.6, 0x8a5aff, 0.5);
      K.domes.add({ x, y: 0, z, s: 0, sy: 0.55, c: 0x08040f, life: 1.8, f(it) { const out = 1.8 - it.t; it.s = 2.3 * (it.t < 0.2 ? it.t / 0.2 : out < 0.3 ? out / 0.3 : 1); return true; } });
      K.status(x, z, 2.4, 'daze', 1.8, { icon: '👀' }, { max: 25 });
      K.later(0.2, () => K.snd('steps')); K.later(1.8, () => { K.snd('click'); K.flash(x, z, 0.8, 0xb88aff); });
      return false; },
    // 17. GLITCHCOPTER: CLICK TO CRASH. A giant cursor clicks the spot, ERROR and 404 windows pop, cursor echoes click up to
    // three zombies who vanish in a 404 puff; the rest freeze like a hung program
    glitch(K, C, x, z) { K.snd('click');
      K.popProp('rk:glitch', 1.2, x + 0.3, z + 0.3, 0.7, { y: 1.0, ry: 0, tick(it, dt, t) { it.y = 1.0 - Math.abs(sin(t * 10)) * 0.4; } });
      ['error', 'e404'].forEach((k, i) => K.later(0.1 + i * 0.15, () => { K.snd('ding'); K.picture(k, x + rnd(-1.4, 1.4), rnd(0.8, 1.3), z + rnd(-1.4, 1.4), 0.9, 0.68, 1.4); }));
      const tg = []; for (const o of K.near(x, z, 3.6).sort(far(x, z))) { if (tg.length >= 3) break; if (tg.some((t) => hypot(t.position.x - o.position.x, t.position.z - o.position.z) < 1)) continue; tg.push(o); }
      tg.forEach((o, i) => K.later(0.3 + i * 0.3, () => { if (!alive(K, o)) return; const P = o.position; K.toss('rk:glitch', 0.5, { x, y: 1, z }, P.x, P.z, 0.25, 0.5, (lx, lz) => { K.snd('click'); K.hit(lx, lz, 0.5, { p: 0.85, max: 2, fx: (Q) => { voxels(K, Q, RGB, 8); K.say(Q.x, Q.z, '404', '#2aff6a'); } }); }); }));
      K.status(x, z, 2.2, 'glitch', 1.4, null, { max: 20, fresh: true });
      K.later(1.4, () => { K.snd('glitch'); K.later(0.2, () => K.snd('poof')); });
      return false; },
    // 18. TOONCOPTER: ANVIL PINBALL. POW, the anvil squashes them, bounces sideways like a rubber toy into the next knot: BAM
    toon(K, C, x, z) { K.snd('whistleDown'); K.snd('clang'); K.comic(x, z, 'POW!');
      K.popProp('anvil', 0.7, x, z, 0.6, { stand: true, s: 1.9, ry: 0 }); K.hit(x, z, 0.9, { p: 0.7, max: 4 }); K.status(x, z, 2.2, 'stun', 1.2, { icon: '✕', iconC: '#ff3a3a' }, { max: 20 }); K.decal('star', x, z, 1.6, 3); K.jolt(0.25);
      K.later(0.5, () => { K.snd('boing'); const s = K.spotFrom(x, z, 2.2, 4.4); K.toss('anvil', 0.7, { x, y: 0.4, z }, s.x, s.z, 0.6, 1.8, (lx, lz) => { K.snd('rimshot'); K.comic(lx, lz, 'BAM!', '#ffffff', '#3a6aff'); K.hit(lx, lz, 0.95, { p: 0.7, max: 5 }); K.status(lx, lz, 2, 'stun', 1.2, { icon: '✕', iconC: '#ff3a3a' }); K.sparks(lx, 0.6, lz, 18, [0xffe24a, 0xffffff]); K.ring(lx, lz, 1.8, 0xffe24a); K.jolt(0.2); }, { s: 1.4, spin: 6 }); });
      return false; },
    // 19. GUMSHOE COPTER: EXTRA! EXTRA! A swirl of newspapers, the zombies stop to read (grey, puzzled), a spotlight sweeps
    // across and whoever it finds is gone: chalk outlines; a camera flash
    noir(K, C, x, z) { K.snd('flutter'); K.later(0.2, () => K.snd('type')); K.later(0.3, () => K.snd('jazz'));
      for (let i = 0; i < 7; i++) { const a0 = i * 0.9, r0 = rnd(0.6, 1.8); K.prop('paper', 0.35, { x, y: 0.3, z, life: 2.2, f(it, dt) { const a = a0 + it.t * 3, r = r0 + it.t * 0.3; it.x = x + cos(a) * r; it.z = z + sin(a) * r; it.y = 0.3 + it.t * 0.6; it.ry = -a; it.rx += dt * 3; it.s = it.t > 1.9 ? Math.max(0, (2.2 - it.t) / 0.3) : 1; return true; } }); }
      K.discAt(x, z, 2.6, 0xb0b0b0, 2.4, { y: 0.118 }); K.status(x, z, 2.6, 'stun', 1.8, { cols: K.PAL.grey, icon: '?' }, { max: 30 });
      const ang = rnd(0, PI), hx = cos(ang), hz = sin(ang), a = { x: x - hx * 2.6, z: z - hz * 2.6 }, b = { x: x + hx * 2.6, z: z + hz * 2.6 }, done = new Set(); let n = 0;
      K.discs.add({ x: a.x, y: 0.14, z: a.z, s: 0, c: 0xfff8d0, life: 1.6, f(it) { const k = Math.min(1, Math.max(0, it.t - 0.5) / 1.0); it.x = a.x + (b.x - a.x) * k; it.z = a.z + (b.z - a.z) * k; it.s = it.t < 0.5 ? 0 : 0.9;
        if (it.t >= 0.5) for (const o of K.near(it.x, it.z, 0.9)) { if (done.has(o)) continue; done.add(o); if (n < 7 && Math.random() < 0.5 && K.hitOne(o, { fx: (P) => K.decal('chalk', P.x, P.z, 0.9, 5) })) n++; } return true; } });
      K.later(1.6, () => { K.snd('shutter'); K.flash(x, z, 2.2, 0xffffff, 0.8); K.say(x, z, 'EXTRA! EXTRA!', '#ffffff'); });
      return false; },
    // 20. CHOP CHOPPER: RICOCHET RIPPER. The saw blade bounces from knot to knot of zombies in a shower of sparks, CHOP
    slasher(K, C, x, z) { K.snd('whirr'); K.later(0.1, () => K.snd('sizzle')); const blocks = (P) => voxels(K, P, [0xc8102a, 0x1a0a0a, 0x6a0a1a], 8, 0.11);
      const pts = [{ x, z }]; for (let i = 0; i < 3; i++) { const p = pts[pts.length - 1]; pts.push(K.spotFrom(p.x, p.z, 1.2, 3.5, pts)); }
      const seen = new Set(); let n = 0;
      K.run('saw', 0.55, pts, 7, { y: 0.35, spin: 25, move: (it, dt) => { if (Math.random() < dt * 30 * K.detail) K.sparks(it.x, 0.2, it.z, 2, [0xffb02a, 0xffe27a], { speed: 3, up: 2, life: 0.3 }); if ((it.gt = (it.gt || 0) + dt) > 0.08) { it.gt = 0; K.fx.scorch(V(it.x, 0, it.z), 0.25, 8); }
          for (const o of K.near(it.x, it.z, 0.5)) { if (seen.has(o)) continue; seen.add(o); if (n < 8 && Math.random() < 0.65) { if (K.hitOne(o, { fx: blocks })) { n++; if (n % 3 === 1) K.comic(it.x, it.z, 'CHOP!', '#1a0a0a', '#ff2a2a', 1); } } else K.horde.setStatus(o, 'spin', 0.7); } },
        point: () => K.snd('ring'), end: (it) => { K.snd('chop'); K.sparks(it.x, 0.4, it.z, 20, [0xffb02a, 0xffffff]); } });
      return false; },
    // 21. DISCOPTER: SPIN CYCLE. The record lands spinning and drifts down the street as a little dance floor; the zombies conga
    // after it; it skips to a stop
    disco(K, C, x, z) { K.snd('scratch'); const [a, b] = K.lane(x, z, 2.6), at = { x, z }, T = 2.8, cols = [0xff2ad0, 0x3ad8ff, 0xffd24a];
      K.prop('record', 0.8, { x, y: 0.15, z, life: T, f(it, dt) { const k = Math.min(1, it.t / T); at.x = a.x + (b.x - a.x) * k; at.z = a.z + (b.z - a.z) * k; it.x = at.x; it.z = at.z; it.ry += dt * 8; return true; } });
      K.discs.add({ x, y: 0.125, z, s: 1.4, c: cols[0], life: T, f(it) { it.x = at.x; it.z = at.z; it.c = cols[Math.floor(K.clock * 3.3) % 3]; return true; } });
      K.later(0.2, () => { K.snd('funk'); K.status(x, z, 2.4, 'lure', T - 0.3, () => ({ at, ox: rnd(-0.6, 0.6), oz: rnd(-0.6, 0.6), v: 1.3, dance: true, icon: '♪', iconC: '#ff6ad8' }), { max: 25 }); });
      K.every(4, 0.65, (i) => { K.snd('clap'); K.ring(at.x, at.z, 2, i % 2 ? 0xff2ad0 : 0x3ad8ff, 0.35); K.hit(at.x, at.z, 1.0, { p: 0.15, max: 1, fx: (P) => K.say(P.x, P.z, '♫', '#ff6ad8') }); }, 0.5);
      K.later(T, () => { K.snd('recStop'); K.status(at.x, at.z, 2.6, 'stun', 0.6, { icon: '?' }, { max: 20 }); });
      return false; },
    // 22. BITCOPTER: COIN RICOCHET. The coin bounces from zombie to zombie, each one gone in pixel stars, the chime climbing
    bit(K, C, x, z) { K.snd('coin8'); K.sparks(x, 0.4, z, 14, [0x3a6aff, 0xffd24a]); const PIX = [0x3a6aff, 0xffd24a, 0xffffff]; let cur = { x, z }, i = 0; const used = [];
      const hop = () => { const cand = K.near(cur.x, cur.z, 2.4).filter((o) => !used.includes(o)).sort(nearFirst(cur.x, cur.z))[0];
        if (!cand || i >= 5) { K.snd('blip'); K.ring(cur.x, cur.z, 1, 0xffd24a, 0.3); voxels(K, cur, PIX, 8); return; }
        used.push(cand); const from = { x: cur.x, y: 0.4, z: cur.z }, tx = cand.position.x, tz = cand.position.z;
        K.toss('coin', 0.3, from, tx, tz, 0.22, 0.6, (lx, lz) => { i++; K.S('coin', i * 2); if (alive(K, cand) && K.hitOne(cand, { fx: (P) => voxels(K, P, PIX, 6) })) K.say(lx, lz, 'x' + i, '#ffd24a'); K.barAt(from, { x: lx, z: lz }, 0.05, 0xffd24a, 0.5, { glow: true, y: 0.4 }); cur = { x: lx, z: lz }; K.later(0.05, hop); }, { yaw: 20 }); };
      hop(); return false; },
    // 23. PURRCOPTER: KITTY COMMANDO. Cats float down on little parachutes, land, sprint and pounce on the nearest zombies,
    // then curl up and fade. (The cats come to no harm)
    cat(K, C, x, z) { K.snd('flutter'); const tg = []; for (const o of K.near(x, z, 3.2).sort(nearFirst(x, z))) { if (tg.length >= 3) break; if (tg.some((t) => hypot(t.position.x - o.position.x, t.position.z - o.position.z) < 0.8)) continue; tg.push(o); }
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + rnd(-0.3, 0.3), lx = x + cos(a) * 0.9, lz = z + sin(a) * 0.9;
        K.prop('chute', 0.6, { x: lx, y: 3.1, z: lz, life: 0.95, f(it) { it.y = 3.1 - Math.min(1, it.t / 0.9) * 2.6; it.rz = sin(it.t * 5) * 0.2; it.s = it.t > 0.8 ? Math.max(0, (0.95 - it.t) / 0.15) : 1; return true; } });
        K.prop('cat', 0.45, { x: lx, y: 2.6, z: lz, life: 0.9, f(it) { it.y = Math.max(0.1, 2.6 - Math.min(1, it.t / 0.9) * 2.6); it.rz = sin(it.t * 5) * 0.2; return true; } });
        K.later(0.9, () => { K.snd('meow'); const o = tg[i], tx = alive(K, o) ? o.position.x : lx + cos(a) * 1.5, tz = alive(K, o) ? o.position.z : lz + sin(a) * 1.5;
          K.run('cat', 0.45, [{ x: lx, z: lz }, { x: tx - (tx - lx) * 0.2, z: tz - (tz - lz) * 0.2 }], 5, { bob: 16, bobH: 0.1, end: (it) => K.toss('cat', 0.45, { x: it.x, y: 0.1, z: it.z }, tx, tz, 0.28, 0.6, (px, pz) => { K.snd('patter'); K.hit(px, pz, 0.6, { p: 0.85, max: 2, fx: conf(K, [0xe8862a, 0xfff0e0], 7, { soft: true }) }); K.status(px, pz, 1.2, 'stun', 1, null, { max: 4 }); K.decal('paw', px, pz, 0.6, 4);
            K.popProp('cat', 0.45, px, pz, 1.2, { stand: true, tick(c) { c.sy = 0.7; } }); K.later(0.3, () => K.snd('purr')); }) }); }); }
      return false; },
    // 24. CASHCOPTER: BREAK THE BANK. The piggy bank bounces and cracks, coins roll in to a pile, the zombies bend to grab them,
    // JACKPOT
    cash(K, C, x, z) { K.snd('snap');
      K.toss('piggy', 1.1, { x, y: 0.2, z }, x + rnd(-0.3, 0.3), z + rnd(-0.3, 0.3), 0.4, 0.8, () => { K.snd('kaching'); K.sparks(x, 0.4, z, 16, [0xff9ac8, 0xffc0dc]);
        for (let i = 0; i < 10; i++) { const a = i * 0.63, r = rnd(0.8, 1.8); K.prop('coin', 0.22, { x: x + cos(a) * r, y: 0.1, z: z + sin(a) * r, life: 2.3, f(it, dt) { const k = Math.min(1, it.t / 2); it.x = x + cos(a) * r * (1 - k * 0.8); it.z = z + sin(a) * r * (1 - k * 0.8); it.ry += dt * 6; return true; } }); }
        K.snd('rattle'); K.status(x, z, 3.5, 'lure', 1.9, () => ({ x: x + rnd(-0.5, 0.5), z: z + rnd(-0.5, 0.5), icon: '$', iconC: '#ffd24a' }), { max: 25 });
        K.later(2.0, () => { K.snd('jackpot'); K.picture('dollar', x, 1.1, z, 1.6, 1.6, 0.8); K.flash(x, z, 1.4, 0xffd24a); K.hit(x, z, 1.2, { p: 0.6, max: 6, fx: conf(K, GOLD) }); K.say(x, z, 'JACKPOT!', '#ffd24a'); }); }, { yaw: 6 });
      return false; },
    // 25. QUACKCOPTER: DUCK DERBY. A rubber duck grows and skids down the street squeaking, pushing a wave of zombies, then
    // splits into little floating ducks; QUACK
    duck(K, C, x, z) { K.S('splash'); const hd = K.heading(x, z), [a, b] = K.lane(x, z, 3.6, Math.abs(hd[0]) > Math.abs(hd[1]) ? [Math.sign(hd[0]) || 1, 0] : [0, Math.sign(hd[1]) || 1]), L = hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
      const seen = new Set(); let n = 0, sq = 0;
      K.run('duck', 1.3, [a, b], 4.2, { bob: 8, bobH: 0.08, move: (it, dt) => { if ((sq += dt) > 0.35) { sq = 0; K.snd('squeak'); } if (Math.random() < dt * 12) { K.pool(it.x, it.z, 0.45, 0x3a8ad8, 3, 0.5); K.spray(it.x + dx * 0.4, 0.1, it.z + dz * 0.4, 4, [0x8ad8ff, 0xffffff], { soft: true, speed: 2, up: [1, 2] }); }
          for (const o of K.near(it.x, it.z, 0.75)) { if (seen.has(o)) continue; seen.add(o); if (n < 4 && Math.random() < 0.35 && K.hitOne(o, { fx: conf(K, [0xffd21a, 0xffffff], 7, { soft: true }) })) n++; else K.horde.setStatus(o, 'push', 0.9, { vx: dx * 3.5 + rnd(-1, 1), vz: dz * 3.5 + rnd(-1, 1), spin: 6, icon: '🦆' }); } },
        end: (it) => { K.snd('quack'); for (let i = 0; i < 5; i++) { const a2 = rnd(0, 6.28); K.toss('duck', 0.25, { x: it.x, y: 0.3, z: it.z }, it.x + cos(a2) * 1.2, it.z + sin(a2) * 1.2, 0.4, 0.6, (lx, lz) => K.popProp('duck', 0.25, lx, lz, 1.2, { stand: true, bob: 6 })); } K.status(it.x, it.z, 1.6, 'stun', 0.9, null, { max: 15 }); K.comic(it.x, it.z, 'QUACK!', '#ffd21a', '#ff7a1a', 1.2); } });
      return false; },
    // 26. MOOCOPTER: UDDER CHAOS. A cartoon cow floats down safely onto a milk splash, then charges along the street. (The cow
    // comes to no harm)
    cow(K, C, x, z) { K.snd('moo'); const [a, b] = K.lane(x, z, 4), L = hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
      K.ringAt(x, z, 0.8, 0.8, 0.8, 0xffffff, { pulse: true });
      K.prop('cow', 0.75, { x, y: 3, z, life: 0.8, f(it) { it.y = 3 * (1 - Math.min(1, it.t / 0.75)); it.rz = sin(it.t * 8) * 0.2; return true; } });
      K.later(0.8, () => { K.snd('thump'); K.snd('cowbell'); K.spray(x, 0.3, z, 24, [0xffffff, 0xf4f0e8], { soft: true, speed: 4 }); K.pool(x, z, 1.1, 0xf8f8f0, 5, 0.7); K.pushOut(x, z, 1.4, 3); K.snd('hooves');
        const seen = new Set(); let n = 0;
        K.run('cow', 0.75, [a, b], 6.5, { bob: 18, bobH: 0.12, move: (it) => { if (Math.random() < 0.4) K.fx.dust(V(it.x, 0, it.z), 0.5); for (const o of K.near(it.x, it.z, 0.65)) { if (seen.has(o)) continue; seen.add(o); if (n < 4 && Math.random() < 0.5 && K.hitOne(o, { pow: 1.2, fx: conf(K, [0xe8c860, 0xc8a040], 7, { stretch: 2 }) })) n++; else K.horde.setStatus(o, 'push', 0.8, Object.assign(sideways(K, it, dx, dz)(o), { icon: '🔔' })); } },
          end: (it) => { K.snd('moo'); for (let i = 0; i < 6; i++) K.fx.dust(V(it.x + rnd(-0.5, 0.5), 0, it.z + rnd(-0.5, 0.5)), 1.2); } }); });
      return false; },
    // 27. DOODLECOPTER: DRAW YOUR DOOM. The pencil draws a glowing loop, drawn hands herd the zombies into it, a scribbled
    // starburst
    doodle(K, C, x, z) { K.snd('pencil'); const R = 2.0, N = 18;
      for (let i = 0; i < N; i++) K.later(i * 0.035, () => { const a1 = i / N * 6.28, a2 = (i + 1) / N * 6.28; K.barAt({ x: x + cos(a1) * R, z: z + sin(a1) * R }, { x: x + cos(a2) * R, z: z + sin(a2) * R }, 0.08, 0x3a6aff, 2.2 - i * 0.035, { glow: true, y: 0.15 }); });
      K.prop('pencil', 0.6, { x: x + R, y: 0.4, z, life: 0.7, f(it) { const a = Math.min(1, it.t / 0.63) * 6.28; it.x = x + cos(a) * R; it.z = z + sin(a) * R; it.rz = 0.5; it.ry = -a; return true; } });
      K.later(0.65, () => { K.snd('squeak'); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; K.picture('hand', x + cos(a) * (R + 0.4), 0.6, z + sin(a) * (R + 0.4), 0.8, 0.8, 1.2); }
        K.status(x, z, R + 0.6, 'lure', 1.2, () => ({ x: x + rnd(-0.3, 0.3), z: z + rnd(-0.3, 0.3), v: 1.6, cols: K.PAL.sketch }), { max: 25 }); });
      K.later(1.9, () => { K.snd('stamp'); K.snd('rip'); K.spray(x, 0.4, z, 30, [0x1a1a2a, 0x3a6aff, 0x5a5a6a], { stretch: 2, speed: 6, size: 0.08 }); K.ring(x, z, 2, 0x3a6aff); K.hit(x, z, 1.2, { p: 0.6, max: 7, fx: conf(K, [0x3a3a48, 0x8a8a98]) }); K.comic(x, z, 'SCRIBBLE!', '#ffffff', '#3a6aff', 1.6); });
      return false; },
    // 28. PLAIN HELI: CLASSIC ROCKET STRIKE. The game's own rocket, made bigger: a dust ring, a scorch mark, little after-pops,
    // the ones at the edge knocked back. No more damage than before
    plain(K, C, x, z) { const R = C.rocketR || 1.75; K.ring(x, z, R + 1, 0xffc27a, 0.4); K.fx.scorch(V(x, 0, z), R * 0.9, 14);
      for (let i = 0; i < 10; i++) { const a = i * 0.63; K.fx.dust(V(x + cos(a) * R * 0.8, 0, z + sin(a) * R * 0.8), 0.6, cos(a) * 2.5, sin(a) * 2.5); }
      K.every(3, 0.22, () => { K.fx.explode(V(x + rnd(-1, 1), 0.2, z + rnd(-1, 1)), 0.4); K.S('pop'); }, 0.3);
      K.pushOut(x, z, R + 1.2, 2.5, { fresh: true }); K.later(0.2, () => K.snd('rattle'));
      return false; },
  },
};
