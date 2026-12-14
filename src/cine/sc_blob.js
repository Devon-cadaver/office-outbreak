/* Blob Unleashed! cinematics: 06 It Came From Outer Space, 07 The All-You-Can-Eat Buffet, 08 Science Gone Wrong. The blob is the
   game's own creature (kit K.goo: blob.js, the black liquid with its tendrils, strands and fanged mouths), driven as the game drives
   it: it crawls, grows, raises a mouth to look or bite, and takes things in. (Dec 14, Sean: "The Blob needs to look like the blob in
   the game") see director.js. */
import { V, rnd, span, ease, clamp } from './kit.js';

const NIGHT = [[0, '#03020a'], [0.3, '#0c0a24'], [0.46, '#241a4a'], [0.52, '#3a2a5a'], [1, '#0a100a']];
const EVE = [[0, '#1a1030'], [0.35, '#5a3a6a'], [0.48, '#e08a6a'], [0.55, '#ffd08a'], [1, '#2a2a22']];

/* something too big to swallow whole (a building): it sinks into the blob over `d` seconds from `t0` */
function sink(list, o, t0, d = 0.5) { list.push({ o, t0, d, p: o.position.clone(), s: o.scale.clone() }); }
function sinkTick(list, B, t) { for (const G of list) { const k = clamp((t - G.t0) / G.d); if (k <= 0) continue; const c = B.at; G.o.position.set(G.p.x + (c.x - G.p.x) * ease.in(k), G.p.y - k * 0.6, G.p.z + (c.z - G.p.z) * ease.in(k)); G.o.scale.set(G.s.x * (1 - k * 0.9), G.s.y * Math.max(0.001, 1 - k), G.s.z * (1 - k * 0.9)); if (k >= 1) G.o.visible = false; } }

export default {
  /* ---------- 06 IT CAME FROM OUTER SPACE: two sweethearts in a car on the hill, under the stars. A meteor comes down in the field.
     They poke at the crater with a stick: out of it crawls a little puddle of black goo. A mouth rises out of it and looks at them.
     Then it opens, and keeps opening, and the goo swells as big as a house. They run. It eats the car. From inside it: honk ---------- */
  outer(K) {
    K.sky(NIGHT); K.fog(0x0c0a1c, 20, 90); K.light({ sky: 0x9a9ae0, ground: 0x18200e, hemi: 1.35, sun: 0xb8c0ff, sunK: 0.8, at: [6, 10, 6] }); const fx = K.fires();
    K.ground(0x2a3a22, 240, 240, -0.02); K.town({ cols: 9, rows: 5, seed: 66 }); for (let i = 0; i < 40; i++) K.ball(0.08, 0.08, 0.08, K.mat(0xffffff, { basic: true }), rnd(-40, 40), rnd(14, 30), rnd(-60, -30));
    const car = K.car(0xd84a7a, V(0, 0, 12)); car.rotation.y = Math.PI; K.rebase(car); const him = K.person('suit', { at: V(-0.16, -0.02, 12.15) }), her = K.person('pink', { at: V(0.16, -0.02, 12.15) }); /* sitting in the open car */ him.rotation.y = her.rotation.y = Math.PI; him.scale.setScalar(0.24); her.scale.setScalar(0.24);
    const met = K.ball(0.5, 0.5, 0.5, K.mat(0xffd080, { basic: true }), -30, 22, -20), C = V(1.2, 0, 7.5);
    const stick = K.box(0.03, 0.03, 0.7, 0x6a4a2a, 0, 0, 0); stick.visible = false;
    const B = K.goo({ x: C.x, z: C.z, R: 0.22 }); B.show(false);
    return { dur: 18, logo: { at: 15.6, style: 'goo' },
      shots: [
        { at: 0, p0: [0.1, 0.55, 10.8], p1: [0.1, 0.5, 11.2], l0: [0, 0.45, 12.1], fov0: 36 },
        { at: 2.6, p0: [1.6, 0.4, 13.8], l0: [-6, 8, -8], l1: [2, 1, 6], fov0: 50, e: 'in' },
        { at: 4.8, p0: [3, 1.2, 12], p1: [2.6, 0.9, 10.5], l0: [1.2, 0.2, 7.5], fov0: 40 },
        { at: 7.4, p0: [3.3, 0.6, 8.9], p1: [3.1, 0.55, 8.7], l0: [1.0, 0.3, 7.9], fov0: 42 }, /* from beside the crater: the two of them poking it, then up it comes */
        { at: 9.6, p0: [3.6, 0.7, 11.8], p1: [3.9, 0.9, 13.2], l0: [1.2, 0.6, 7.5], l1: [1.2, 1.6, 7.6], fov0: 50, e: 'out' },
        { at: 12.2, p0: [-5.6, 2.8, 17.2], p1: [-5.0, 3.0, 17.8], l0: [0.3, 0.7, 11.2], fov0: 46 },
        { at: 15.6, p0: [0, 2.5, 18], p1: [0, 4, 23], l0: [0.4, 1.2, 11], l1: [0.4, 2.4, 8], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.3, () => K.say(him, 'man', 4, { vowel: 'o', slow: 1.3 })], [1.5, () => K.say(her, 'woman', 3, { vowel: 'o', slow: 1.3 })], [2.6, () => K.snd.fx.whistleFall(0.7)],
        [4.6, () => { fx.explode(V(C.x, 0.4, C.z), 3); fx.ignite(V(C.x, 0.1, C.z), 0.5, 1.6); K.snd.game('boom'); K.flash(0.5); K.shake(0.8); K.cyl(1.3, 0.06, 1.3, 0x1a140a, C.x, 0.02, C.z); }],
        [5.2, () => { K.say(him, 'man', 3, { shout: true }); }], [6.4, () => { him.position.set(0.6, 0, 8.6); her.position.set(1.0, 0, 8.9); him.scale.setScalar(0.3); her.scale.setScalar(0.3); stick.visible = true; }],
        [7.5, () => { K.snd.fx.tick(); }], [7.9, () => { B.show(true); B.look(0.8, 8.7, 1.3, 0.35, 0.8); K.snd.say('blob', 3, { ask: true }); K.snd.game('bubble'); }], [8.7, () => K.say(her, 'woman', 2, { pitch: 1.3, vowel: 'e' })],
        [9.6, () => { B.size(1.6); B.look(0.8, 8.8, 1.7, 0.6, 1.0); K.snd.fx.gulp(); K.snd.say('blob', 4, { slow: 1.5, pitch: 0.6 }); }], [10.4, () => K.snd.fx.rumble(2)], [11.4, () => { K.say(him, 'man', 3, { shout: true, pitch: 1.6 }); K.say(her, 'woman', 3, { shout: true, pitch: 1.4 }); K.walk(him, 2); K.walk(her, 2); }],
        [12.2, () => B.go(0.1, 11.2)], [12.8, () => B.bite(0, 12, 0.3, 0.9)], [13.0, () => { B.eat(car, 'car'); K.snd.fx.gulp(); }], [13.6, () => K.snd.game('crunch')], [14.1, () => { K.snd.fx.burp(); B.look(0, 16, 1.2, 0.8, 0.8); }], [14.8, () => K.snd.game('honk')],
      ],
      update(t, dt) {
        if (t > 2.6 && t < 4.6) { const k = (t - 2.6) / 2; met.position.set(-30 + (C.x + 30) * k, 22 * (1 - k * k), -20 + (C.z + 20) * k); if (Math.random() < 0.8) fx.puff('flame', met.position, 1.4); } else met.visible = false;
        if (t > 6.4 && t < 11.4) { him.rotation.y = 2.6; her.rotation.y = 2.7; stick.position.set(0.85, 0.22, 8.2); stick.rotation.set(0.5 + Math.sin(t * 6) * 0.15, -0.5, 0); }
        if (t > 11.4) { stick.visible = false; for (const p of [him, her]) { p.rotation.y = 0.3; p.position.z += dt * 2.2; p.position.x -= dt * 0.6; } }
      } };
  },

  /* ---------- 07 THE ALL-YOU-CAN-EAT BUFFET: the diner's sign says ALL YOU CAN EAT. The blob comes crawling up the road. A mouth rises and
     reads the sign, twice. The owner nods: all you can eat. It eats the tables, the customers' lunches, and then the diner. The owner
     hands it the bill; it spits out one coin. The sign flips to CLOSED ---------- */
  buffet(K) {
    K.sky(EVE); K.fog(0x8a6a6a, 24, 100); K.light({ sky: 0xffe0c8, ground: 0x3a2a2a, hemi: 1.5, sun: 0xffc890, sunK: 1.1, at: [-6, 6, 8] });
    K.ground(0x5a6a4a, 240, 240, -0.02); K.town({ cols: 9, rows: 7, seed: 23, rows0: [3] }); const sunk = [];
    const D = K.group(0, 0, 13), walls = K.mat(0xf2e2c8), red = K.mat(0xd8483a); K.box(4, 1.3, 2.2, walls, 0, 0.65, 0, D); K.box(4.1, 0.14, 2.3, red, 0, 1.36, 0, D); K.box(0.5, 0.8, 0.04, 0x6a4a2a, -1.4, 0.4, 1.11, D);
    for (const x of [-0.5, 0.6, 1.5]) K.box(0.7, 0.45, 0.04, K.mat(0xffe8a0, { glow: 0x5a4a20 }), x, 0.8, 1.11, D);
    const signA = K.sign(['ALL YOU', 'CAN EAT!', '$9.99'], 1.8, 1.2, { bg: '#ffd24a', fg: '#a8180a', border: '#a8180a', size: 0.3 }), signB = K.sign(['SORRY', "WE'RE", 'CLOSED'], 1.8, 1.2, { bg: '#2a2a3a', fg: '#ff5a5a', border: '#ff5a5a', size: 0.3 });
    const post = K.group(2.9, 0, 14.4); K.box(0.08, 1.6, 0.08, 0x555560, 0, 0.8, 0, post); post.add(signA, signB); signA.position.y = signB.position.y = 2.0; signB.visible = false;
    const tables = []; for (const [x, z] of [[-1.1, 14.6], [-0.2, 14.9], [0.9, 14.7]]) { const g = K.group(x, 0, z); K.cyl(0.6, 0.04, 0.6, 0xffffff, 0, 0.42, 0, g); K.cyl(0.06, 0.42, 0.06, 0x888888, 0, 0.21, 0, g); for (let i = 0; i < 3; i++) K.cyl(0.16, 0.03, 0.16, i % 2 ? 0xff7a3a : 0xf2d24a, rnd(-0.18, 0.18), 0.47, rnd(-0.18, 0.18), g); tables.push(g); }
    const diners = [K.person('plaid', { at: V(-1.1, 0, 15.1) }), K.person('hoodie', { at: V(0.9, 0, 15.2) })]; const owner = K.person('worker', { at: V(-1.8, 0, 14.1) }); K.box(0.6, 0.7, 0.05, 0xffffff, 0, 1.3, 0.32, owner);
    const bill = K.sign(['BILL', '$9.99'], 0.5, 0.4, { bg: '#fff', fg: '#222', size: 0.14, double: true }); bill.visible = false; owner.add(bill); bill.position.set(0.45, 1.45, 0.75); bill.scale.setScalar(1 / 0.3 * 0.55); /* (in his hand) */ const coin = K.cyl(0.12, 0.02, 0.12, K.mat(0xffd24a, { glow: 0x5a4a00 }), 0, 0, 0); coin.visible = false; coin.rotation.x = Math.PI / 2;
    const B = K.goo({ x: -7, z: 16.4, R: 0.55 });
    return { dur: 17, logo: { at: 15.0, style: 'goo' },
      shots: [
        { at: 0, p0: [4.8, 1.0, 18.5], p1: [4.2, 1.2, 17.4], l0: [2.9, 1.9, 14.4], l1: [1, 1, 14], fov0: 40 },
        { at: 2.8, pos: () => V(B.at.x + 1.6, 0.7, 18.6), look: () => V(B.at.x, 0.35, B.at.z), fov0: 40 },
        { at: 5.0, p0: [4.8, 0.85, 18.8], p1: [4.6, 0.9, 18.4], l0: [2.2, 1.2, 15.4], fov0: 46 },
        { at: 6.2, p0: [0.4, 0.6, 16.9], l0: [-1.8, 0.75, 14.1], fov0: 34 },
        { at: 7.5, p0: [3.4, 0.8, 18.4], p1: [3.2, 0.85, 18.1], l0: [-0.2, 0.6, 15.2], fov0: 46 },
        { at: 8.8, p0: [-1, 2.6, 20], p1: [0, 3.2, 21], l0: [0, 0.6, 14.5], fov0: 44 },
        { at: 12.6, p0: [-0.6, 1.3, 19.2], p1: [-0.5, 1.25, 18.7], l0: [-0.6, 1.0, 15.6], fov0: 40 },
        { at: 15.0, p0: [0.5, 2.2, 21], p1: [0.5, 3.8, 26], l0: [0, 1.4, 14], l1: [0, 2.2, 12], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.3, () => K.say(diners[0], 'man', 3, { vowel: 'o' })], [0.4, () => B.go(1.8, 16.2)], [1.2, () => K.say(diners[1], 'kid', 3)], [2.9, () => { K.snd.fx.squeak(); K.snd.say('blob', 3); }],
        [5.0, () => { B.look(2.9, 14.5, 0.9, 1.9, 0.75); K.snd.say('blob', 2, { ask: true }); }], [5.9, () => { B.look(2.9, 14.5, 0.7, 1.7, 0.75); K.snd.say('blob', 2, { ask: true, pitch: 1.3 }); }],
        [6.3, () => K.say(owner, 'man', 5, { vowel: 'a', pitch: 1.1 })], [7.7, () => { K.snd.fx.slide(true); B.look(-1.8, 14.2, 0.8, 0.7, 0.8); }],
        [8.9, () => { for (const p of diners) { K.walk(p, 2); p.userData.run = 1; } K.say(diners[0], 'man', 3, { shout: true, pitch: 1.5 }); B.size(1.0); B.go(0.6, 15.6); }],
        ...tables.map((g, i) => [9.2 + i * 0.55, () => { B.bite(g.position.x, g.position.z, 0.45, 0.8); }]), ...tables.map((g, i) => [9.45 + i * 0.55, () => { B.eat(g, 'item'); K.snd.fx.gulp(); }]),
        [10.8, () => { B.size(1.7); B.go(0, 14.6); B.engulf(0, 13, 4, 1.4); sink(sunk, D, 10.9, 1.4); K.snd.game('crunch', true); K.shake(0.5); }], [11.5, () => K.snd.game('crunch', true)],
        [12.6, () => { bill.visible = true; K.say(owner, 'man', 3, { ask: true }); }], [13.5, () => B.look(-1.0, 15.4, 1.0, 1.0, 0.9)], [13.7, () => { K.snd.fx.burp(); coin.visible = true; }], [14.2, () => K.snd.game('coin')], [14.4, () => { signA.visible = false; signB.visible = true; K.snd.fx.bonk(); }],
      ],
      update(t, dt) {
        sinkTick(sunk, B, t); for (const p of diners) if (p.userData.run) { p.rotation.y = 0; p.position.z += dt * 2.6; }
        if (bill.visible) { owner.position.set(-1.5, 0, 16.4); owner.rotation.y = 2.45; }
        if (coin.visible) { const k = span(t, 13.7, 14.3, ease.out), c = B.at; coin.position.set(c.x + (-1.1 - c.x) * k, 0.8 + Math.sin(k * Math.PI) * 0.9 - k * 0.2, c.z + (16.1 - c.z) * k); coin.rotation.z += dt * 12; }
      } };
  },

  /* ---------- 08 SCIENCE GONE WRONG: the lab at night. In its glass tank a small black blob; the scientist gives it a zap, and writes it
     down. The clipboard says HUNGRY. A mouth rises and presses at the glass. The glass cracks; it gets out, eats the lab; the scientist
     runs. Then, up on a tendril of goo, the clipboard: STILL HUNGRY ---------- */
  science(K) {
    K.scene.background = null; K.sky([[0, '#0a1418'], [1, '#0a1418']]); K.fog(0x0a1418, 10, 40); K.light({ sky: 0xb8f0e8, ground: 0x1a2428, hemi: 1.3, sun: 0xd0fff0, sunK: 0.9, at: [2, 6, 6] });
    K.ground(0x3a4448, 40, 40, 0); K.box(14, 5, 0.2, 0x4a5a60, 0, 2.5, -2.5); K.box(0.2, 5, 10, 0x40505a, -5, 2.5, 2);
    const benchM = K.mat(0x6a7a80); K.box(3.0, 0.9, 1, benchM, -3.0, 0.45, -1.6); K.box(1.2, 0.9, 3, benchM, 2.6, 0.45, 0);
    const beakers = []; for (let i = 0; i < 6; i++) { const c = [0x7dff3a, 0xff5ae0, 0x3af0ff][i % 3], b = K.cyl(0.18, 0.34, 0.18, K.mat(c, { glow: c, op: 0.75 }), -4.2 + i * 0.4, 1.07, -1.6); beakers.push(b); }
    const lamp = K.box(0.4, 0.4, 0.05, K.mat(0xff2020, { basic: true }), 0, 3.8, -2.38); lamp.visible = false; const lights = []; for (const x of [-2, 2]) { const l = K.box(1.6, 0.05, 0.3, K.mat(0xf0fff8, { basic: true }), x, 4.6, 0); lights.push(l); }
    /* the tank: a glass drum on the floor with a zapper over it */
    const TK = V(-0.4, 0, -1.2), glass = K.cyl(1.5, 1.15, 1.5, K.mat(0x9af0ff, { op: 0.2 }), TK.x, 0.58, TK.z), rimTop = K.cyl(1.56, 0.08, 1.56, 0x2a3438, TK.x, 1.18, TK.z); K.cyl(1.6, 0.1, 1.6, 0x2a3438, TK.x, 0.05, TK.z);
    const zapper = K.group(TK.x, 1.9, TK.z); K.cyl(0.1, 0.6, 0.1, 0x8a9aa0, 0, 0.3, 0, zapper); K.cone(0.3, 0.3, 0.3, 0x5a6a70, 0, -0.1, 0, zapper).rotation.x = Math.PI;
    const B = K.goo({ x: TK.x, z: TK.z, R: 0.32 }); B.b.tune.length = 0.4; B.b.tune.spread = 0.5; /* (its reach kept inside the glass until it breaks) */
    const sci = K.person('suit', { at: V(1.1, 0, -0.2) }); sci.rotation.y = -1.6;
    const clip = K.group(0, 0, 0), page = K.sign(['EXPERIMENT 7', 'MOOD:', 'HUNGRY'], 0.3, 0.4, { bg: '#fffff0', fg: '#1a1a6a', size: 0.075 }), page2 = K.sign(['EXPERIMENT 7', 'MOOD:', 'STILL', 'HUNGRY'], 0.3, 0.4, { bg: '#fffff0', fg: '#a8180a', size: 0.07 });
    K.box(0.34, 0.46, 0.02, 0xa8784a, 0, 0, 0, clip); clip.add(page, page2); page.position.z = page2.position.z = 0.012; page2.visible = false; const fx = K.fires(); let out = false;
    return { dur: 16, logo: { at: 13.4, style: 'goo' },
      shots: [
        { at: 0, p0: [3, 2.4, 5], p1: [2.4, 2, 4.2], l0: [-0.4, 0.6, -1.2], fov0: 42 },
        { at: 2.6, p0: [-0.3, 1.0, 1.0], p1: [-0.35, 0.95, 0.7], l0: [TK.x, 0.35, TK.z], fov0: 38 },
        { at: 4.6, p0: [0.55, 1.35, 0.55], l0: [0.95, 1.0, -0.15], fov0: 28 },
        { at: 6.2, p0: [-0.35, 0.55, 0.55], p1: [-0.38, 0.5, 0.35], l0: [TK.x, 0.45, TK.z], fov0: 36 },
        { at: 8.0, p0: [3.4, 1.6, 4], p1: [2.6, 1.4, 4.4], l0: [-0.4, 0.6, -0.6], fov0: 46 },
        { at: 11.4, p0: [1.7, 1.6, 4.6], p1: [1.6, 1.55, 4.3], l0: [-0.1, 1.2, 0.1], fov0: 40 },
        { at: 13.4, p0: [2.5, 2.4, 6], p1: [2.8, 3.2, 8.5], l0: [0, 1.0, -1], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.4, () => K.snd.game('bubble')], [1.0, () => K.say(sci, 'old', 4, { vowel: 'e' })], [2.7, () => { fx.zap(V(TK.x, 0.6, TK.z), 0x7dff3a); K.snd.game('zap'); K.flash(0.15); B.size(0.42); }], [3.2, () => { B.look(TK.x + 0.4, TK.z + 0.6, 0.9, 0.5, 0.7); K.snd.say('blob', 3); }],
        [4.0, () => { fx.zap(V(TK.x, 0.6, TK.z), 0xff5ae0); K.snd.game('zap'); B.size(0.5); }], [4.7, () => K.snd.fx.tick()], [5.0, () => K.snd.fx.tick()], [5.3, () => K.snd.fx.tick()],
        [6.3, () => { K.snd.fx.squeak(); B.look(TK.x + 0.05, TK.z + 1.4, 1.4, 0.55, 0.85); K.snd.say('blob', 2, { pitch: 0.8 }); }], [7.4, () => { K.snd.game('iceCrack'); }],
        [8.0, () => { K.snd.game('shatter'); lamp.visible = true; K.snd.game('alarm'); glass.visible = false; rimTop.visible = false; out = true; B.b.tune.length = 1; B.b.tune.spread = 1; for (let i = 0; i < 8; i++) fx.puff('dust', V(TK.x + rnd(-0.7, 0.7), 0.5, TK.z + rnd(-0.7, 0.7)), 0.6); B.size(0.9); B.go(-2.4, -0.9); }],
        [8.4, () => { K.say(sci, 'old', 4, { shout: true, pitch: 1.6 }); K.walk(sci, 2); }], ...beakers.map((b, i) => [9.0 + i * 0.28, () => { if (i % 2 === 0) B.bite(b.position.x, b.position.z, 1.07, 0.6); B.eat(b, 'item'); }]), [9.3, () => K.snd.fx.gulp()], [10, () => K.snd.fx.gulp()], [10.6, () => { K.snd.fx.gulp(); B.go(-0.2, 0.0); B.size(1.1); }],
        [11.5, () => { page.visible = false; page2.visible = true; K.snd.say('blob', 3, { pitch: 0.8 }); B.look(0.6, 2.6, 1.8, 1.2, 0.8); }], [12.6, () => K.snd.fx.burp()],
      ],
      update(t, dt) {
        glass.position.x = TK.x + (t > 7.4 && t < 8 ? Math.sin(t * 60) * 0.02 : 0);
        if (t < 8.4) { clip.position.set(0.98, 0.98, -0.05); clip.rotation.set(-0.9, -1.4, 0); } else if (t < 11.4) { clip.position.set(0.2, 0.02, 0.9); clip.rotation.set(-Math.PI / 2, 0, 0.3); } else { const c = B.at; clip.position.set(c.x + 0.25, 0.9 + B.R * 0.9 + Math.sin(t * 3) * 0.04, c.z + 0.5); clip.rotation.set(-0.15, 0, 0.1 + Math.sin(t * 2) * 0.05); }
        if (t > 8.4) { sci.rotation.y = 0.6; sci.position.x += dt * 1.6; sci.position.z += dt * 2.0; }
        lamp.material.color.setHex(Math.sin(t * 10) > 0 ? 0xff2020 : 0x400808); for (const l of lights) l.visible = !(t > 8 && Math.sin(t * 23) > 0.6);
        if (!out) { const c = B.at, dx = c.x - TK.x, dz = c.z - TK.z, d = Math.hypot(dx, dz), lim = 0.72 - B.R * 0.5; if (d > lim) B.place(TK.x + dx / d * lim, TK.z + dz / d * lim); } /* (inside the glass until it breaks) */
      } };
  },
};
