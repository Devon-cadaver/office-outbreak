/* Zombie Air Raid cinematics: 03 The Last Flight, 04 Apocalypse Chow, 05 The Wrong Airport. The game's own bomber (props spinning)
   and gunship, its zombies, fire and explosions; see director.js for how a cinematic is played. */
import { V, rnd, span, ease, clamp, pick, ZLOOKS } from './kit.js';

const DAWN = [[0, '#1a1030'], [0.3, '#4a2a5a'], [0.45, '#d07a5a'], [0.52, '#ffc070'], [1, '#2a2a2a']];
const NIGHT = [[0, '#05040c'], [0.3, '#120c26'], [0.48, '#2a2050'], [1, '#101418']];
const DAY = [[0, '#4a8ad8'], [0.45, '#9ac8f0'], [0.55, '#e8f0f0'], [1, '#6a7a5a']];

/* a shambling crowd of the game's zombies on a street; returns them */
function horde(K, n, x0, x1, z0, z1) { const out = []; for (let i = 0; i < n; i++) { const z = K.zombie({ at: V(rnd(x0, x1), 0, rnd(z0, z1)), sp: rnd(0.3, 0.6), kind: i % 5 < 2 ? ZLOOKS[i % ZLOOKS.length] : 'classic' }); /* (a mix of Horde Havoc!'s zombie kinds, not one look) */ z.rotation.y = rnd(-3, 3); z.userData.dir = z.rotation.y; out.push(z); } return out; }
/* a zombie thrown up by a blast: up, spinning, and down again */
function fling(z, t, from) { z.userData.fly = { t0: t, vx: (z.position.x - from.x) * rnd(1, 2) + rnd(-1, 1), vz: (z.position.z - from.z) * rnd(1, 2) + rnd(-1, 1), vy: rnd(4, 6.5), spin: rnd(6, 12) }; }
function flyTick(z, t, dt) { const f = z.userData.fly; if (!f) return; if (z.position.y <= 0 && t - f.t0 > 0.1) { z.position.y = 0; z.userData.fly = null; z.rotation.x = Math.PI / 2; z.userData.cSp = 0; return; } f.vy -= 14 * dt; z.position.x += f.vx * dt; z.position.z += f.vz * dt; z.position.y = Math.max(0, z.position.y + f.vy * dt); z.rotation.x += f.spin * dt; z.rotation.z += f.spin * 0.6 * dt; }
function shamble(z, dt) { if (z.userData.fly || z.rotation.x) return; const d = z.userData.dir; z.position.x += Math.sin(d) * dt * 0.18 * (z.userData.cSp || 0); z.position.z += Math.cos(d) * dt * 0.18 * (z.userData.cSp || 0); }

export default {
  /* ---------- 03 THE LAST FLIGHT: dawn, a street full of zombies. One looks up: the bomber comes in low over the hills, props spinning.
     Every head turns up at once. The bombs walk down the street and the horde goes up in the air. One sooty zombie is left, and waves.
     The bomber waggles its wings and drops him one last tiny bomb: it pops into confetti ---------- */
  lastflight(K) {
    K.sky(DAWN); K.fog(0x8a5a6a, 24, 100); K.light({ sky: 0xffd0b0, ground: 0x3a2a3a, hemi: 1.4, sun: 0xffb080, sunK: 1.2, at: [-10, 5, -6] });
    K.ground(0x4a5a3a, 240, 240, -0.02); const city = K.town({ cols: 11, rows: 7, seed: 77, rows0: [3] }); const fx = K.fires();
    const Z = horde(K, 22, -11, 11, -1.4, 1.4), hero = K.zombie({ at: V(1.2, 0, 0.6), sp: 0.4, outfit: 'suit' }); hero.rotation.y = 0.2;
    const plane = K.plane({ s: 0.9 }); plane.position.set(-40, 9, -14);
    const bombs = []; const ground = V(); let tiny = null;
    const planeAt = (t) => { const k = clamp((t - 3.2) / 7.5); return V(-34 + 70 * k, 7.5 - Math.sin(k * Math.PI) * 1.8, -9 + 9 * k); };
    const drop = (x, at) => { const b = K.cyl(0.14, 0.42, 0.14, 0x2a3020, 0, 0, 0); b.position.copy(plane.position); b.userData = { x, at, v: 0 }; bombs.push(b); };
    return { dur: 18, music: ['march', 15.6], logo: { at: 15.8, style: 'drop' },
      shots: [
        { at: 0, p0: [3, 0.45, 3.2], p1: [2.2, 0.4, 2.6], l0: [-2, 0.5, 0], l1: [-1, 0.6, 0], fov0: 40 },
        { at: 2.6, p0: [1.4, 0.35, 1.6], l0: [1.2, 0.6, 0.6], l1: [0.2, 3, -8], fov0: 34, e: 'out' },
        { at: 4.0, pos: () => plane.position.clone().add(V(0.4, 0.2, 2.8)), look: () => plane.position.clone(), fov0: 36, hand: 0.04 },
        { at: 6.2, p0: [0, 0.2, 5.5], p1: [0, 0.25, 4.6], l0: [0, 1.6, -2], fov0: 48 },
        { at: 7.8, pos: () => plane.position.clone().add(V(-3, -1.2, 3.5)), look: () => plane.position.clone().add(V(0, -2.5, 0)), fov0: 48 },
        { at: 9.0, p0: [-6, 3.5, 11], p1: [4, 3.2, 11], l0: [-5, 0.5, 0], l1: [5, 0.5, 0], fov0: 46, e: 'lin' },
        { at: 12.6, p0: [2.6, 0.5, 2.8], p1: [2.2, 0.45, 2.2], l0: [1.2, 0.55, 0.6], fov0: 36 },
        { at: 14.2, p0: [1.9, 0.4, 2.3], l0: [1.2, 0.4, 0.6], fov0: 32 },
        { at: 15.8, p0: [3, 1.2, 5], p1: [3.5, 3, 9.5], l0: [1.2, 0.6, 0.4], l1: [0, 2.2, -2], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.3, () => K.snd.game('groan')], [1.4, () => K.say(Z[2], 'zombie', 2)], [2.7, () => K.say(hero, 'zombie', 2, { ask: true })], [3.3, () => K.snd.fx.rumble(2.5, 0.6)],
        [4.0, () => K.snd.game('whoosh')], [6.3, () => { for (const z of [...Z, hero]) { z.userData.cSp = 0; z.userData.look = 1; } K.snd.fx.squeak(); }], [6.8, () => K.say(Z[5], 'zombie', 3, { pitch: 1.3 })],
        [7.9, () => { for (let i = 0; i < 7; i++) drop(-9 + i * 2.8, 9.2 + i * 0.45); K.snd.fx.whistleFall(); }],
        [12.6, () => { K.say(hero, 'zombie', 2, { slow: 1.4 }); }], [13.4, () => { tiny = K.ball(0.16, 0.2, 0.16, 0x2a3020, 0, 0, 0); tiny.position.set(1.4, 6, 0.4); K.snd.fx.whistleFall(0.6); }],
        [14.6, () => { K.snd.game('pop'); K.snd.fx.kazoo(); for (let i = 0; i < 30; i++) fx.puff('spark', V(1.4, 0.4, 0.5), 1.2); tiny.visible = false; K.squash(hero, 0.3); }],
        [15.0, () => K.say(hero, 'zombie', 3, { pitch: 1.4 })],
      ],
      update(t, dt) {
        plane.position.copy(planeAt(t)); plane.rotation.set(0, Math.PI / 2 - 0.3 + span(t, 3.2, 10.7) * 0.3, t > 12.2 && t < 14 ? Math.sin((t - 12.2) * 8) * 0.5 : -0.12);
        if (t > 12) { const k = t - 12; plane.position.set(36 - k * 14, 6 - k * 0.2, 6); plane.rotation.set(0, -Math.PI / 2, Math.sin(k * 8) * 0.45 * clamp(2 - k)); }
        for (const z of Z) { flyTick(z, t, dt); shamble(z, dt); if (z.userData.look && !z.userData.fly && !z.rotation.x) { z.rotation.y += (Math.atan2(plane.position.x - z.position.x, plane.position.z - z.position.z) - z.rotation.y) * Math.min(1, dt * 6); } }
        if (hero.userData.look) hero.rotation.y = 0.15; hero.rotation.z = t > 14.2 && t < 15.6 ? Math.sin(t * 9) * 0.1 : 0;
        for (const b of bombs) { if (!b.visible) continue; const u = b.userData; if (t < u.at - 1.2) { b.position.copy(plane.position).add(V(0, -0.3, 0)); continue; } u.v += 12 * dt; b.position.x += (u.x - b.position.x) * Math.min(1, dt * 3); b.position.z += (0 - b.position.z) * Math.min(1, dt * 3); b.position.y -= u.v * dt; b.rotation.z = 0.3;
          if (b.position.y <= 0.1) { b.visible = false; ground.set(u.x, 0.3, 0); fx.explode(ground, 2.2); fx.ignite(V(u.x, 0.1, rnd(-0.8, 0.8)), 1.2, 6); K.snd.game('boom'); K.shake(0.7); K.flash(0.18);
            for (const z of Z) if (Math.abs(z.position.x - u.x) < 2.2 && !z.userData.fly) fling(z, t, ground);
            for (const x of city.blds) if (!x.done && Math.hypot(x.pos.x - u.x, x.pos.z) < 2.6 && Math.random() < 0.5) { x.obj.rotation.z = rnd(-0.08, 0.08); } } }
        if (tiny && tiny.visible) { tiny.position.y = Math.max(0.15, 6 - (t - 13.4) * (t - 13.4) * 5); }
        if (t > 12.6 && t < 14.2) { hero.position.y = 0; K.squash(hero, Math.sin(t * 3) * 0.05); }
      } };
  },

  /* ---------- 04 APOCALYPSE CHOW: night at the CHOW diner. The cook serves the zombie queue, very nervously. The gunship rises behind
     the diner, searchlight on, rotor wash flattening everything. Guns, blasts, the sign comes down. Then the gunship hovers at the
     window and the cook hands up its takeaway bag ---------- */
  chow(K) {
    K.sky(NIGHT); K.fog(0x1a1430, 18, 80); K.light({ sky: 0x8a9ad8, ground: 0x1a1420, hemi: 1.0, sun: 0x9ab0ff, sunK: 0.5 });
    K.ground(0x2a3028, 240, 240, -0.02); K.town({ cols: 9, rows: 7, seed: 13, rows0: [3] }); const fx = K.fires();
    const D = K.group(0, 0, 13); K.box(3.4, 1.2, 0.8, 0xd8d0c0, 0, 0.6, -0.4, D); K.box(3.5, 0.12, 1.7, 0xd84a4a, 0, 1.26, 0, D); K.box(2.6, 0.5, 0.05, K.mat(0xfff0a0, { glow: 0x8a7a30 }), 0, 0.72, 0.02, D); /* the back of the diner; the cook stands in front of it, behind the counter */
    for (let i = 0; i < 6; i++) K.box(0.5, 0.12, 0.3, i % 2 ? 0xd84a4a : 0xffffff, -1.3 + i * 0.52, 1.36, 0.85, D).rotation.x = 0.4;
    K.box(1.6, 0.6, 0.32, 0xb0b0b8, 0, 0.3, 0.95, D); K.box(1.7, 0.05, 0.4, 0xe8e8f0, 0, 0.62, 0.95, D); const sign = K.sign(['CHOW', 'OPEN ALL NIGHT'], 2.2, 0.9, { bg: '#1a1a2a', fg: '#ff5ab0', border: '#7df0ff', size: 0.34 }); sign.position.set(-2.4, 2.1, 0.2); const pole = K.group(-2.4, 0, 13.2); K.box(0.1, 2.2, 0.1, 0x555560, 0, 1.0, 0, pole); pole.add(sign); sign.position.set(0, 2.4, 0);
    const cook = K.person('worker', { at: V(0.2, 0, 13.4) }); K.cyl(0.5, 0.4, 0.5, 0xffffff, 0, 2.55, 0, cook); /* his chef's hat */
    const Q = []; for (let i = 0; i < 6; i++) { const z = K.zombie({ at: V(0.25 + i * 0.05, 0, 14.4 + i * 0.75), sp: 0, kind: i % 2 ? ZLOOKS[(i * 3) % ZLOOKS.length] : 'classic' }); z.rotation.y = Math.PI; Q.push(z); }
    const heli = K.heli({ s: 1.2 }); heli.position.set(0, -3, 9.5); const lamp = K.cone(1.6, 6, 1.6, K.mat(0xfff8c0, { basic: true, op: 0.16 }), 0, 0, 0); lamp.visible = false;
    const tracers = []; const bag = K.box(0.25, 0.3, 0.18, 0xc89a5a, 0, 0, 0); bag.visible = false;
    return { dur: 18, music: ['surf', 15.4], logo: { at: 15.6, style: 'slam' },
      shots: [
        { at: 0, p0: [-4, 1.4, 20], p1: [-3, 1.2, 18], l0: [0, 1.2, 13], fov0: 42 },
        { at: 3.0, p0: [0.9, 0.85, 15.4], p1: [0.8, 0.8, 15], l0: [0.2, 0.75, 13.4], fov0: 32 },
        { at: 5.6, p0: [1.35, 0.3, 17.6], l0: [0, 1.5, 12], l1: [0, 3.2, 9.5], fov0: 50, e: 'out' },
        { at: 8.6, pos: () => heli.position.clone().add(V(-2.4, 0.4, 3)), look: () => heli.position.clone(), fov0: 40, hand: 0.05 },
        { at: 9.8, p0: [5, 2.4, 19], p1: [3, 2.2, 19.5], l0: [0, 0.8, 14], fov0: 46 },
        { at: 12.8, p0: [1.6, 1.0, 15.6], p1: [1.5, 1.5, 15.4], l0: [0.2, 1.2, 13.6], l1: [0.1, 2.4, 13.2], fov0: 40 },
        { at: 15.6, p0: [-1, 1.8, 19], p1: [-1, 3.4, 24], l0: [0, 1.8, 13], l1: [0, 2.6, 11], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.2, () => K.snd.game('groan')], [1.2, () => K.say(Q[0], 'zombie', 2)], [3.1, () => K.say(cook, 'man', 5, { pitch: 1.3, vowel: 'e' })], [4.4, () => K.say(Q[0], 'zombie', 3, { slow: 1.3 })],
        [5.4, () => K.snd.fx.rumble(3, 0.7)], [6.5, () => { lamp.visible = true; K.snd.game('alarm'); }], [7.4, () => { K.say(cook, 'man', 3, { shout: true, pitch: 1.5 }); }],
        [8.8, () => K.snd.game('gun')], [12.2, () => { pole.userData.fall = 1; K.snd.game('crunch', true); }], [12.9, () => K.say(cook, 'man', 4, { pitch: 1.2 })], [13.6, () => { bag.visible = true; K.snd.fx.squeak(); }], [14.6, () => K.snd.game('coin')],
      ],
      update(t, dt) {
        const hy = t < 5.6 ? -3 : t < 8.6 ? -3 + span(t, 5.6, 8.6, ease.out) * 7.2 : t < 13 ? 4.2 + Math.sin(t * 1.4) * 0.2 : 4.2 - span(t, 13, 14, ease.io) * 1.6 + Math.sin(t * 2) * 0.1;
        heli.position.set(t > 13 ? 0.6 : Math.sin(t * 0.7) * 0.6, hy, t > 13 ? 13.9 : 9.5); heli.rotation.set(t > 9.8 && t < 12.8 ? 0.2 : 0.05, 0, Math.sin(t * 1.1) * 0.06);
        lamp.position.copy(heli.position).add(V(0, -3, 1.5)); lamp.rotation.x = 0.35;
        cook.position.y = t > 7.4 && t < 9.6 ? Math.abs(Math.sin(t * 12)) * 0.12 : 0; cook.rotation.y = t > 6 && t < 12.8 ? Math.PI * 0.85 : 0;
        if (t > 9.8 && t < 12.6) { if (Math.random() < dt * 14) { const p = V(rnd(-3, 3), 0.1, rnd(14, 18)); fx.explode(p, 0.8); fx.puff('spark', p, 0.8); K.snd.game('gun'); K.shake(0.25); } for (const [i, z] of Q.entries()) { if (!z.userData.run) { z.userData.run = 1; K.walk(z, 1.1); z.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; } z.position.x += Math.sin(z.rotation.y) * dt * 1.4; } }
        if (t < 9.8) for (const z of Q) z.rotation.z = Math.sin(t * 2 + z.position.z) * 0.06;
        if (pole.userData.fall) pole.rotation.z = Math.min(Math.PI / 2, (t - 12.2) * (t - 12.2) * 4);
        if (bag.visible) { const k = span(t, 13.6, 14.6); bag.position.set(0.4, 0.9 + k * (heli.position.y - 1.3), 13.6 + k * 0.3); }
      } };
  },

  /* ---------- 05 THE WRONG AIRPORT: the tower talks the bomber down. It lands, bouncing. The ground crew wave it in with their batons:
     they're zombies. They all come for it; it guns the props and takes off over them, blowing them flat. One is still on the tail, waving ---------- */
  airport(K) {
    K.sky(DAY); K.fog(0xb8c8d8, 30, 120); K.light({ sky: 0xe0f0ff, ground: 0x4a4a3a, hemi: 1.6, sun: 0xfff4e0, sunK: 1.1 });
    K.ground(0x6a8a4a, 300, 300, -0.02); const rw = K.box(60, 0.02, 3.2, 0x44464c, 0, 0, 0); void rw; for (let i = -14; i < 15; i++) K.box(1.2, 0.025, 0.12, 0xf0f0f0, i * 2.2, 0.01, 0);
    const tower = K.group(-6, 0, -5); K.cyl(0.8, 4, 0.8, 0xd8d8d0, 0, 2, 0, tower); K.cyl(1.6, 0.9, 1.6, K.mat(0x6ab0d8, { glow: 0x10304a, op: 0.3 }), 0, 4.4, 0, tower); K.cyl(1.5, 0.05, 1.5, 0x555560, 0, 3.96, 0, tower); /* the glass cab, the controller inside */ K.cyl(1.8, 0.15, 1.8, 0x555560, 0, 4.9, 0, tower);
    const ctrl = K.person('suit', { at: V(-5.6, 4.05, -4.4) }); ctrl.rotation.y = 0.6; const hang = K.group(6, 0, -4); K.box(5, 2.4, 3, 0xa0a8b0, 0, 1.2, 0, hang); K.box(5.2, 0.3, 3.2, 0x6a7078, 0, 2.5, 0, hang);
    const crew = []; for (let i = 0; i < 9; i++) { const z = K.zombie({ at: V(3 + (i % 3) * 0.9, 0, 2.6 + ((i / 3) | 0) * 0.8), outfit: 'hivis', sp: 0, kind: i % 3 === 1 ? ZLOOKS[(i * 2) % ZLOOKS.length] : 'classic' }); z.rotation.y = Math.PI; crew.push(z); }
    for (const z of crew.slice(0, 2)) for (const s of [-1, 1]) { const w = K.cyl(0.08, 0.7, 0.08, K.mat(0xff7a1a, { glow: 0x7a2a00 }), s * 0.55, 1.4, 0.2, z); w.rotation.z = s * 0.8; }
    const plane = K.plane({ s: 1.0 }); let px = -30, py = 6, vx = 0;
    return { dur: 15, music: ['tension', 12.6], logo: { at: 12.8, style: 'slam' },
      shots: [
        { at: 0, p0: [-4.2, 4.6, -2.2], p1: [-4.4, 4.5, -2.6], l0: [-5.6, 4.6, -4.4], fov0: 34 },
        { at: 2.2, pos: () => V(plane.position.x + 3.2, 1.0, 4.5), look: () => plane.position.clone(), fov0: 42, hand: 0.04 },
        { at: 5.2, p0: [6.6, 0.55, 1.4], l0: [3.5, 0.7, 2.6], l1: [1, 0.7, 0.4], fov0: 38 },
        { at: 6.8, p0: [2.75, 0.55, 1.3], p1: [2.8, 0.55, 1.55], l0: [3.0, 0.6, 2.6], fov0: 34 },
        { at: 8.2, p0: [-1, 1.8, 8], p1: [2, 1.6, 8], l0: [1.5, 0.6, 1], fov0: 46 },
        { at: 10.6, pos: () => plane.position.clone().add(V(-2.6, 0.8, 2.4)), look: () => plane.position.clone().add(V(-0.8, 0, 0)), fov0: 40 },
        { at: 12.8, p0: [-2, 1.4, 9], p1: [-2, 2.6, 13], l0: [6, 3, 0], l1: [10, 5, -2], fov0: 46, e: 'out' },
      ],
      ev: [
        [0.2, () => K.say(ctrl, 'man', 7, { vowel: 'o', pitch: 1.1 })], [1.6, () => K.snd.fx.beep(1400, 0.08)], [2.3, () => K.snd.game('whoosh')], [4.4, () => { K.snd.game('slide'); K.shake(0.3); }],
        [5.3, () => K.snd.fx.boing(0.6)], [6.9, () => K.say(crew[0], 'zombie', 2)], [7.6, () => { K.say(ctrl, 'man', 3, { shout: true, pitch: 1.5 }); K.snd.game('groan'); }],
        [8.2, () => { for (const z of crew) K.walk(z, 0.8); K.snd.game('groan'); }], [9.6, () => { K.snd.game('power'); }], [10.2, () => K.snd.game('whoosh')], [11.6, () => K.say(crew[8], 'zombie', 3, { pitch: 1.4 })],
      ],
      update(t, dt) {
        /* landing: in from the left, down, three bounces, rolling to a stop by the crew; then full throttle and away */
        if (t < 4.4) { const k = span(t, 0, 4.4, ease.lin); px = -30 + 28 * ease.out(k); py = 6 * (1 - ease.io(k)) + 0.45; vx = 0; }
        else if (t < 6.4) { const k = (t - 4.4) / 2; px = -2 + 3.2 * ease.out(k); py = 0.45 + Math.abs(Math.sin(k * 9)) * 0.4 * (1 - k); }
        else if (t < 9.6) { py = 0.45; }
        else { vx += dt * 9; px += vx * dt; py = 0.45 + Math.max(0, (px - 3) * 0.35); }
        plane.position.set(px, py, 0.2); plane.rotation.set(t > 10 ? -Math.min(0.35, (t - 10) * 0.3) : 0, Math.PI / 2, 0); if (t > 4.4 && t < 6.4) K.squash(plane, Math.abs(Math.sin((t - 4.4) * 4.5)) * 0.12 * (6.4 - t) / 2);
        for (const [i, z] of crew.entries()) { if (t < 8.2) { if (i < 2) z.rotation.z = Math.sin(t * 5 + i) * 0.15; continue; }
          if (t < 10.2) { z.position.x += (px - z.position.x) * dt * 0.35; z.position.z += (0.9 - z.position.z) * dt * 0.4; }
          else if (i !== 8) { z.rotation.x = Math.min(Math.PI / 2, z.rotation.x + dt * 6); z.userData.cSp = 0; }
          else { z.position.set(px - 1.25, py + 0.35, 0.2); z.rotation.set(0, -Math.PI / 2, Math.sin(t * 10) * 0.3); } }
      } };
  },
};
