/* Horde Havoc! collections: the cosmetic personality layer (Dec 13 2026, Sean's zombie collection expansion).
   Nothing here touches where a zombie is, how fast it goes, what it bites or the game's random numbers: it only adds small
   offsets to the drawn figure (u.mesh, a child of the zombie's group, and its bones after the walk has posed them), puts a short
   themed puff where a townsperson turns, and now and then gives the zombies of one collection a little moment together.
     pers(Z, dt, played, posed): the walk personality (HX[id].anim), only for zombies drawn close up (not the far crowd), and
       never while a power-up, ability or gag has them in a special pose
     conv(id, pos): the turning effect (HX[id].conv), 0.2 to 0.6 s, out of a shared budget so a mass bite never floods the screen;
       it is called after the new zombie is already in the horde, so it never holds the turning up
     tick(dt, horde): the shared event timer (HX[id].ev): every 14 to 24 s one collection in view does its thing for ~2.4 s */
import { HX } from './data.js';
import { xSound } from './sound.js';
const { sin, abs, min, max, round } = Math;

/* the layer's own random numbers (xorshift), so the game's Math.random sequence is the same with or without it */
let rs = 0x2f6b4c1d; const cr = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; };
const P = (p, y) => ({ x: p.x, y, z: p.z });

/* ---------------- turning effects: small, quick, in the collection's colours ---------------- */
const confetti = (f, p, c, n = 10, o = {}) => f.spray(P(p, 0.25), n, { c, pick: 1, speed: 1.8, up: [1.4, 2.8], life: 0.55, size: 0.1, ...o });
const blobs = (f, p, c, n = 8) => f.spray(P(p, 0.2), n, { c, pick: 1, speed: 1.2, up: [1, 2.2], life: 0.5, size: 0.14, soft: 1 });
const rise = (f, p, c, n = 8, soft = 1) => f.spray(P(p, 0.15), n, { c, pick: 1, speed: 0.35, up: [0.9, 1.8], life: 0.6, size: 0.15, grav: -1.5, soft, spread: 0.18 });
const drift = (f, p, c, n = 9) => f.spray(P(p, 0.45), n, { c, pick: 1, speed: 1.1, up: [0.6, 1.4], life: 0.6, size: 0.11, grav: 1.6, drag: 2.5, soft: 1 });
const ring = (f, p, c, r = 0.9, life = 0.35) => f.shock(p, r, c, life);
const burst = (f, p, c, n = 8) => f.sparks(P(p, 0.3), n, { c: [c[1] ?? c[0], c[0]], speed: 2.4, up: 2.4, life: 0.4, size: 0.085 });
const glowp = (f, p, c, r = 0.7) => f.glow(p, r, c, 0.4, 0.6);
const bits = (f, p, c, n = 3) => { for (let i = 0; i < n; i++) f.bit(P(p, 0.3), 0.35, c[i % c.length], 3); };
const flash = (f, p, c) => f.flash(P(p, 0.35), 0.13, c);
const CONV = {
  beam: (f, p, c) => { glowp(f, p, c[0], 0.8); rise(f, p, c, 8, 0); },
  bin: (f, p, c) => { bits(f, p, [c[0]], 2); blobs(f, p, [c[1]], 5); },
  bloom: (f, p, c) => { confetti(f, p, c, 12); ring(f, p, c[0], 0.7); },
  bricks: (f, p, c) => { bits(f, p, c, 4); f.dust(p, 0.35, 0, 0, c[1]); },
  bubble: (f, p, c) => { rise(f, p, [c[0]], 9, 0); ring(f, p, c[1], 0.6); },
  camera: (f, p, c) => { flash(f, p, c[0]); ring(f, p, c[1], 0.8, 0.25); },
  drop: (f, p, c) => { blobs(f, p, [c[0]], 7); ring(f, p, c[1], 0.6); },
  dust: (f, p, c) => { for (let i = 0; i < 3; i++) f.dust(p, 0.35, 0, 0, c[0]); glowp(f, p, c[1], 0.5); },
  egg: (f, p, c) => { bits(f, p, [c[0]], 3); ring(f, p, c[1], 0.6); },
  eyes: (f, p, c) => confetti(f, p, c, 10, { size: 0.06 }),
  fade: (f, p, c) => { rise(f, p, [c[0]], 7); ring(f, p, c[0], 0.6); },
  feathers: (f, p, c) => drift(f, p, c, 10),
  flames: (f, p, c) => { burst(f, p, c, 9); f.ember(P(p, 0.2), 0.4); f.ember(P(p, 0.2), 0.4); },
  flash: (f, p, c) => { flash(f, p, c[1]); ring(f, p, c[0], 0.9); },
  food: (f, p, c) => confetti(f, p, c, 11, { soft: 1 }),
  fur: (f, p, c) => drift(f, p, c, 8),
  glaze: (f, p, c) => { ring(f, p, c[0], 0.8); flash(f, p, c[1]); },
  gold: (f, p, c) => { burst(f, p, c, 10); ring(f, p, c[0], 1); glowp(f, p, c[0], 0.6); },
  goo: (f, p, c) => { blobs(f, p, [c[0]], 8); f.pool(p, 0.28, c[0], 3, 0.45); },
  gulp: (f, p, c) => { ring(f, p, c[0], 0.8); blobs(f, p, c, 6); },
  headdrop: (f, p, c) => bits(f, p, [c[0]], 2),
  ignite: (f, p, c) => { burst(f, p, c, 7); f.ember(P(p, 0.2), 0.4); glowp(f, p, c[0], 0.6); },
  implode: (f, p, c) => { ring(f, p, c[1], 1.1, 0.3); glowp(f, p, c[1], 0.5); },
  ink: (f, p, c) => { blobs(f, p, [c[0]], 7); f.pool(p, 0.3, c[0], 3, 0.5); },
  leaves: (f, p, c) => drift(f, p, c, 10),
  milk: (f, p, c) => { blobs(f, p, c, 7); f.pool(p, 0.28, c[0], 3, 0.45); },
  mist: (f, p, c) => rise(f, p, c, 9),
  pillar: (f, p, c) => { f.spray(P(p, 0.1), 10, { c: c[0], speed: 0.25, up: [4, 6], life: 0.45, size: 0.08 }); ring(f, p, c[0], 0.8); },
  pixels: (f, p, c) => confetti(f, p, c, 12, { shape: 0, stretch: 1, size: 0.07 }),
  poses: (f, p, c) => flash(f, p, c[0]),
  pulse: (f, p, c) => { ring(f, p, c[0], 0.7, 0.3); ring(f, p, c[1], 1.1, 0.45); },
  shadow: (f, p, c) => { rise(f, p, [c[0]], 7); glowp(f, p, c[1], 0.4); },
  smoke: (f, p, c) => { f.puff('smoke', P(p, 0.3), 0.4); burst(f, p, [c[1]], 5); },
  sparkle: (f, p, c) => { confetti(f, p, c, 10); burst(f, p, c, 5); },
  splash: (f, p, c) => { blobs(f, p, c, 8); ring(f, p, c[0], 0.7); },
  sprout: (f, p, c) => { confetti(f, p, c, 9, { soft: 1 }); },
  static: (f, p, c) => { burst(f, p, c, 7); flash(f, p, c[0]); },
  stone: (f, p, c) => { bits(f, p, c, 3); f.dust(p, 0.35, 0, 0, c[1]); },
  strings: (f, p, c) => f.spray(P(p, 0.3), 8, { c, pick: 1, speed: 0.3, up: [2.5, 4], life: 0.4, size: 0.04, stretch: 6 }),
  swarm: (f, p, c) => f.spray(P(p, 0.3), 12, { c, pick: 1, speed: 2.4, up: [0.5, 1.6], life: 0.5, size: 0.04, grav: -1 }),
  swell: (f, p, c) => { ring(f, p, c[0], 1); glowp(f, p, c[0], 0.5); },
  wings: (f, p, c) => drift(f, p, c, 8),
  wisp: (f, p, c) => { rise(f, p, [c[0]], 8, 0); ring(f, p, c[0], 0.6); },
  zap: (f, p, c) => { flash(f, p, c[1]); burst(f, p, c, 8); },
};

/* ---------------- horde events: a moment the zombies of one collection in view share ---------------- */
const EV_POSE = { roar: 'roar', call: 'roar', chant: 'roar', toll: 'roar', dance: 'dance', stampede: 'dance', headbang: 'bang', freeze: 'freeze', tilt: 'tilt', wave: 'wave', selfie: 'selfie', snap: 'snap', chomp: 'snap', glitch: 'jit', jolt: 'jit', skitter: 'jit', jiggle: 'jig', stomp: 'stomp', think: 'think', yank: 'yank', rev: 'jit', headturn: 'turn', waddle: 'waddle', drift: 'drift', rummage: 'rummage', blink: 'turn', grin: 'tilt', arch: 'roar', sync: 'dance' };
const EV_FX = { glow: 1, flare: 1, shine: 1, halo: 1, pulse: 1, spores: 1, crows: 1, buzz: 1, broadcast: 1, blink: 1, arch: 1, grin: 1 };

/* every collection's walk flags as one object shape (all flags, 0 when unused): the per-zombie checks below stay fast */
const FLAGS = [...new Set(Object.values(HX).flatMap((H) => Object.keys(H.anim || {})))], normed = new Map();
const norm = (id, A) => { let o = normed.get(id); if (!o) { o = {}; for (const f of FLAGS) o[f] = A[f] || 0; normed.set(id, o); } return o; };
export function hxFx(fx) {
  let bud = 4, ev = null, evT = 12, sndT = 0;
  function init(Z) { const H = HX[Z.look]; Z.xa = H && H.anim ? norm(Z.look, H.anim) : null; Z.xo = cr() * 60; Z.xk = 0.8 + cr() * 0.4; Z.xs = cr() < 0.5 ? -1 : 1; Z.xpose = [-0.4 - cr() * 2.2, cr() * 0.8, -0.2 - cr() * 2.4, -cr() * 0.8]; return Z.xa; }
  function unset(Z, m) { if (!Z.xm) return; Z.xm = 0; m.scale.setScalar(1); m.rotation.y = 0; if (!m.rotation.x && !m.rotation.z) m.position.set(0, 0, 0); }
  function pers(Z, dt, played, posed) {
    const u = Z.g.userData, m = u.mesh; if (!m) return; const A = Z.xa !== undefined ? Z.xa : init(Z);
    if (!A || u.far || posed || Z.mode !== 'go') { unset(Z, m); return; }
    const t = played + Z.xo, ph = u.phase || 0, s = sin(ph), k = Z.xk, mv = Z.sp > 0.3, freeHead = !(Z.backT > 0) && !Z.gag;
    const b = u.body, h = u.head, aL = u.armL, aR = u.armR, lL = u.legL, lR = u.legR; let my = 0, mx = 0, ry = 0, sc = 1, sy = 1, legK = 1;
    const cyc = (rate, from) => (t * rate) % 1 > from;
    if (A.lurch) b.rotation.z += sin(ph * 0.5) * 0.14 * A.lurch * k;
    if (A.twitch && cyc(0.9, 0.9)) h.rotation.z += sin(t * 45) * 0.35 * A.twitch;
    if (A.jolt && cyc(0.37, 0.95)) { b.rotation.x -= 0.25; aL.rotation.x -= 0.4; }
    if (A.stiff) { const q = 1 - 0.8 * A.stiff; aL.rotation.z *= q; aR.rotation.z *= q; b.rotation.z *= q; h.rotation.z *= q; }
    if (A.headTurn && freeHead) h.rotation.y = sin(t * 0.5) * 0.8;
    if (A.delay && freeHead) h.rotation.y = sin(t * 0.35) * 0.45;
    if (A.jerk) { aL.rotation.x = round(aL.rotation.x * 4) / 4; aR.rotation.x = round(aR.rotation.x * 4) / 4; lL.rotation.x = round(lL.rotation.x * 5) / 5; lR.rotation.x = round(lR.rotation.x * 5) / 5; my += abs(s) * 0.06; }
    if (A.swingArms && mv) { aL.rotation.x += s * 0.5; aR.rotation.x -= s * 0.5; }
    if (A.sway) b.rotation.z += sin(t * 1.3) * 0.1 * A.sway;
    if (A.tilt) h.rotation.z += 0.3 * A.tilt * Z.xs;
    if (A.tall) sy *= 1.05;
    if (A.stretch) sy *= 1.06 + sin(t * 1.2) * 0.03;
    if (A.floppy) { aL.rotation.z += sin(ph * 2 + 1) * 0.35; aR.rotation.z -= sin(ph * 2) * 0.35; h.rotation.z += s * 0.25; }
    if (A.stiffLegs || A.robe) legK *= 0.35;
    if ((A.pose || A.statue) && cyc(A.statue ? 0.15 : 0.22, A.statue ? 0.88 : 0.85)) { /* a sudden stop, held like a shop dummy or a statue */ aL.rotation.x = Z.xpose[0]; aL.rotation.z = Z.xpose[1]; aR.rotation.x = Z.xpose[2]; aR.rotation.z = Z.xpose[3]; legK = 0; b.rotation.z = 0; h.rotation.z = 0; }
    if (A.low) { b.rotation.x += 0.2; my -= 0.05; }
    if (A.scuttle && mv) { lL.rotation.x = sin(ph * 2) * 0.7; lR.rotation.x = -sin(ph * 2) * 0.7; }
    if (A.scurry && mv) { lL.rotation.x = sin(ph * 2.2) * 0.6; lR.rotation.x = -sin(ph * 2.2) * 0.6; b.rotation.x += 0.15; }
    if (A.hover) { my += (0.16 + sin(t * 2) * 0.05) * A.hover; legK *= 1 - 0.5 * A.hover; }
    if (A.float) { my += (0.22 + sin(t * 1.6) * 0.07) * A.float; legK *= 1 - 0.8 * A.float; }
    if (A.wobble) { b.rotation.z += sin(t * 5) * 0.07 * A.wobble; b.rotation.x += sin(t * 4.3) * 0.04 * A.wobble; }
    if (A.bubble) sc *= 1 + sin(t * 7) * 0.02;
    if (A.buzz) { mx += sin(t * 61) * 0.02 * A.buzz; h.rotation.z += sin(t * 53) * 0.05; }
    if (A.pulse) sc *= 1 + sin(t * 3.2) * 0.035 * A.pulse;
    if (A.bob) my += abs(s) * 0.08 * A.bob;
    if (A.rub && !mv) { aL.rotation.x = aR.rotation.x = -1.4; aL.rotation.z = 0.55 + sin(t * 22) * 0.15; aR.rotation.z = -0.55 - sin(t * 22) * 0.15; }
    if (A.squash) { const q = abs(s); sy *= 1 - q * 0.1; sc *= 1 + q * 0.05; }
    if (A.petals) h.rotation.z += sin(t * 0.8) * 0.1;
    if (A.blink && cyc(0.5, 0.94)) h.rotation.x += 0.2;
    if (A.heavy) { my -= abs(s) * 0.04; b.rotation.z += s * 0.06; legK *= 1.15; }
    if (A.tail) b.rotation.y = s * 0.14 * A.tail;
    if (A.tailSwing) b.rotation.y = s * 0.2;
    if (A.wings) { const w = (0.3 + abs(sin(t * 7)) * 0.5) * A.wings; aL.rotation.z += w; aR.rotation.z -= w; }
    if (A.flicker && ((t * 3.1) | 0) % 7 === 0) sc *= 0.97;
    if (A.stalk) { b.rotation.x += 0.22; h.rotation.x -= 0.25; }
    if (A.snapHead && freeHead && cyc(0.4, 0.92)) h.rotation.y = Z.xs * 1.3;
    if (A.snap && cyc(0.6, 0.9)) h.rotation.x -= 0.35 * A.snap;
    if (A.waddle) { b.rotation.z += s * 0.16 * A.waddle; legK *= 0.7; }
    if (A.rummage && !mv) { b.rotation.x += 0.5; h.rotation.x += 0.3; aL.rotation.x = -0.6 + sin(t * 9) * 0.4; aR.rotation.x = -0.6 - sin(t * 9) * 0.4; }
    if (A.prowl) { b.rotation.x += 0.15; h.rotation.x -= 0.2; }
    if (A.bounce) my += abs(s) * 0.14 * A.bounce;
    if (A.stomp) { legK *= 1.25; my -= abs(s) * 0.03; }
    if (A.moon) { my += abs(sin(ph * 0.5)) * 0.32 * A.moon; legK *= 0.6; }
    if (A.orbit) ry = sin(t * 0.9) * 0.5;
    if (A.skip && cyc(1.7, 0.96)) mx += 0.18 * Z.xs;
    if (A.antenna) h.rotation.z += sin(t * 6) * 0.08;
    if (A.tentacles) { aL.rotation.z += sin(t * 3) * 0.4; aR.rotation.z -= sin(t * 3 + 1) * 0.4; }
    if (A.headbang) h.rotation.x = -0.2 + abs(sin(t * 9)) * 0.7 * A.headbang;
    if (A.groove) { b.rotation.y = sin(t * 4) * 0.3 * A.groove; my += abs(sin(t * 8)) * 0.05 * A.groove; }
    if (A.chew) h.rotation.x += sin(t * 14) * 0.06;
    if (A.wave && cyc(0.2, 0.7)) { aR.rotation.x = -2.8; aR.rotation.z = -0.4 + sin(t * 9) * 0.4; }
    if (A.selfie && cyc(0.16, 0.7)) { aL.rotation.x = -2.2; aL.rotation.z = 0.7; h.rotation.z = 0.3; }
    if (A.strut) { b.rotation.x -= 0.12; h.rotation.x -= 0.15; if (mv) { aL.rotation.x += s * 0.4; aR.rotation.x -= s * 0.4; } }
    if (A.run && mv) { legK *= 1.3; aL.rotation.x = -0.3 + s * 1.0; aR.rotation.x = -0.3 - s * 1.0; }
    if (A.sync) b.rotation.z += sin(played * 6) * 0.1;
    if (A.hose) { aR.rotation.x = -1.5 + sin(t * 3) * 0.08; aR.rotation.z = 0; }
    if (A.tpose && cyc(0.2, 0.88)) { aL.rotation.x = aR.rotation.x = 0; aL.rotation.z = 1.55; aR.rotation.z = -1.55; legK = 0; }
    /* the shared moment, when this zombie's collection has one going */
    if (ev && ev.look === Z.look && ev.pose) { const e = ev.t - (Z.xo % 0.5); if (e > 0 && e < ev.dur) { const q = min(1, e * 4, (ev.dur - e) * 4), T = played * 10;
      switch (ev.pose) {
        case 'roar': h.rotation.x -= 0.7 * q; aL.rotation.x = aR.rotation.x = -2.8; aL.rotation.z = 0.4; aR.rotation.z = -0.4; break;
        case 'dance': b.rotation.y = sin(T * 0.5) * 0.6; aL.rotation.x = -2.6 + sin(T) * 0.6; aR.rotation.x = -1.2 - sin(T) * 0.6; my += abs(sin(T)) * 0.07; break;
        case 'bang': h.rotation.x = abs(sin(T * 1.2)) * 0.8 - 0.3; break;
        case 'freeze': aL.rotation.x = aR.rotation.x = -1.2; aL.rotation.z = aR.rotation.z = 0; legK = 0; b.rotation.z = 0; break;
        case 'tilt': h.rotation.z = 0.6 * q; break;
        case 'wave': aR.rotation.x = -2.8; aR.rotation.z = -0.4 + sin(T) * 0.4; break;
        case 'selfie': aL.rotation.x = -2.2; aL.rotation.z = 0.7; h.rotation.z = 0.3; break;
        case 'snap': h.rotation.x -= abs(sin(T * 1.4)) * 0.4; break;
        case 'jit': mx += sin(T * 7) * 0.05; h.rotation.z += sin(T * 5) * 0.2; break;
        case 'jig': sc *= 1 + sin(T * 2) * 0.05; break;
        case 'stomp': my -= abs(sin(T)) * 0.05; legK *= 1.5; break;
        case 'think': aR.rotation.x = -2.4; aR.rotation.z = -0.8; h.rotation.z = 0.3; break;
        case 'yank': my += abs(sin(T * 0.6)) * 0.3; aL.rotation.x = aR.rotation.x = -3; break;
        case 'turn': if (freeHead) h.rotation.y = Z.xs * 1.2 * q; break;
        case 'waddle': b.rotation.z += sin(T * 0.8) * 0.25; break;
        case 'drift': my += 0.3 * q; break;
        case 'rummage': b.rotation.x += 0.5; aL.rotation.x = -0.6 + sin(T) * 0.4; aR.rotation.x = -0.6 - sin(T) * 0.4; break;
      } } }
    if (legK !== 1) { lL.rotation.x *= legK; lR.rotation.x *= legK; }
    if (my || mx || ry || sc !== 1 || sy !== 1 || Z.xm) { m.position.x = mx; m.position.y = my; m.rotation.y = ry; m.scale.set(sc, sc * sy, sc); Z.xm = 1; }
  }
  function conv(id, pos) { const H = HX[id]; if (!H || !H.conv) return; if (bud >= 1 && fx.count < 700) { bud -= 1; const f = CONV[H.conv.k]; if (f) f(fx, pos, H.conv.c); }
    if (sndT <= 0) { sndT = 0.3; xSound(H.snd, 0.7); } }
  function tick(dt, horde) { bud = min(5, bud + dt * 4); sndT -= dt; if (ev) { ev.t += dt; if (ev.t > ev.dur + 0.6) ev = null; }
    evT -= dt; if (evT > 0 || !horde.length) return; evT = 14 + cr() * 10;
    /* the collection with the most zombies drawn close up gets the moment (a small horde: whoever is there) */
    const n = new Map(); for (const Z of horde) if (Z.look && HX[Z.look] && HX[Z.look].ev && !Z.g.userData.far) n.set(Z.look, (n.get(Z.look) || 0) + 1);
    if (!n.size) return; let tot = 0; for (const v of n.values()) tot += v; let r = cr() * tot, look = null; for (const [kk, v] of n) { r -= v; if (r <= 0) { look = kk; break; } } if (!look) look = n.keys().next().value;
    const H = HX[look], k = H.ev; ev = { look, k, pose: EV_POSE[k] || null, t: 0, dur: 2.4 }; xSound(H.snd, 1);
    if (EV_FX[k] || !ev.pose) { let c = 0; const C = (H.conv && H.conv.c) || [H.eye || 0xffffff]; for (const Z of horde) { if (Z.look !== look || Z.g.userData.far) continue; const p = Z.g.position;
      if (k === 'crows' || k === 'buzz' || k === 'spores') rise(fx, p, k === 'crows' ? [0x141414] : C, 5, 0); else if (k === 'arch') bits(fx, p, C, 2); else { glowp(fx, p, C[0], 0.6); burst(fx, p, C, 4); }
      if (++c >= 6) break; } } }
  function reset() { ev = null; evT = 12; bud = 4; } /* poke: the next frame has a horde moment (test kit) */
  function poke() { evT = 0; }
  return { pers, conv, tick, reset, poke, get event() { return ev; } };
}
