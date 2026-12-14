/* Blob Unleashed! cinematics: 06 It Came From Outer Space, 07 The All-You-Can-Eat Buffet, 08 Science Gone Wrong. The blob here is
   the kit's wobbling goo (purple-black, like the game's), with big eyes and a mouth that talks in bubbles; see director.js. */
import { V, rnd, span, ease, clamp } from './kit.js';

const NIGHT = [[0, '#03020a'], [0.3, '#0c0a24'], [0.46, '#241a4a'], [0.52, '#3a2a5a'], [1, '#0a100a']];
const EVE = [[0, '#1a1030'], [0.35, '#5a3a6a'], [0.48, '#e08a6a'], [0.55, '#ffd08a'], [1, '#2a2a22']];

/* swallow something: it shrinks into the blob's mouth over `d` seconds from `t0` */
function gulp(list, o, t0, d = 0.5) { list.push({ o, t0, d, p: o.position.clone(), s: o.scale.clone() }); }
function gulpTick(list, B, t) { const m = V(); B.mouth.getWorldPosition(m); for (const G of list) { const k = clamp((t - G.t0) / G.d); if (k <= 0) continue; G.o.position.lerpVectors(G.p, m, ease.in(k)); G.o.scale.copy(G.s).multiplyScalar(Math.max(0.001, 1 - k)); G.o.rotation.y += 0.3; if (k >= 1) G.o.visible = false; } }

export default {
  /* ---------- 06 IT CAME FROM OUTER SPACE: two sweethearts in a car on the hill, under the stars. A meteor comes down in the field.
     They poke at the crater with a stick: out crawls a tiny blob with big eyes. Bloop? It opens its mouth, and keeps opening it, and
     grows as big as a house. They run. It eats the car, and burps out the steering wheel. Honk ---------- */
  outer(K) {
    K.sky(NIGHT); K.fog(0x0c0a1c, 20, 90); K.light({ sky: 0x8a8ad8, ground: 0x10140a, hemi: 1.1, sun: 0xb0b8ff, sunK: 0.5, at: [6, 10, 4] }); const fx = K.fires();
    K.ground(0x2a3a22, 240, 240, -0.02); K.town({ cols: 9, rows: 5, seed: 66 }); for (let i = 0; i < 40; i++) K.ball(0.08, 0.08, 0.08, K.mat(0xffffff, { basic: true }), rnd(-40, 40), rnd(14, 30), rnd(-60, -30));
    const car = K.car(0xd84a7a, V(0, 0, 12)); car.rotation.y = Math.PI; K.rebase(car); const him = K.person('suit', { at: V(-0.16, -0.02, 12.15) }), her = K.person('pink', { at: V(0.16, -0.02, 12.15) }); /* sitting in the open car */ him.rotation.y = her.rotation.y = Math.PI; him.scale.setScalar(0.24); her.scale.setScalar(0.24);
    const met = K.ball(0.5, 0.5, 0.5, K.mat(0xffd080, { basic: true }), -30, 22, -20), C = V(1.2, 0, 7.5); let crater = null;
    const stick = K.box(0.03, 0.03, 0.7, 0x6a4a2a, 0, 0, 0); stick.visible = false;
    const B = K.blob({ r: 0.12 }); B.g.position.set(C.x, -0.2, C.z); B.g.visible = false; const eaten = [];
    return { dur: 18, music: ['space', 15.4], logo: { at: 15.6, style: 'goo' },
      shots: [
        { at: 0, p0: [0.1, 0.55, 10.8], p1: [0.1, 0.5, 11.2], l0: [0, 0.45, 12.1], fov0: 36 },
        { at: 2.6, p0: [1.6, 0.4, 13.8], l0: [-6, 8, -8], l1: [2, 1, 6], fov0: 50, e: 'in' },
        { at: 4.8, p0: [3, 1.2, 12], p1: [2.6, 0.9, 10.5], l0: [1.2, 0.2, 7.5], fov0: 40 },
        { at: 7.4, p0: [1.5, 0.55, 5.9], p1: [1.45, 0.5, 6.1], l0: [0.9, 0.35, 8.2], fov0: 40 }, /* from across the crater: the two of them poking it with a stick, then up it comes */
        { at: 9.6, p0: [3.4, 0.6, 12.4], p1: [3.6, 0.8, 13.6], l0: [1.2, 0.6, 7.5], l1: [1.2, 2.4, 7.3], fov0: 52, e: 'out' },
        { at: 12.2, p0: [-3.4, 2.2, 14], p1: [-3, 2.5, 15], l0: [0.6, 1.6, 10], fov0: 44 },
        { at: 14.0, p0: [1.4, 1.8, 14.5], l0: [1.2, 2.2, 10.6], fov0: 38 },
        { at: 15.6, p0: [0, 2.5, 18], p1: [0, 4, 23], l0: [0.6, 2, 9], l1: [0.4, 3, 7], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.3, () => K.say(him, 'man', 4, { vowel: 'o', slow: 1.3 })], [1.5, () => K.say(her, 'woman', 3, { vowel: 'o', slow: 1.3 })], [2.6, () => K.snd.fx.whistleFall(0.7)],
        [4.6, () => { fx.explode(V(C.x, 0.4, C.z), 3); fx.ignite(V(C.x, 0.1, C.z), 0.5, 1.6); K.snd.game('boom'); K.flash(0.5); K.shake(0.8); crater = K.cyl(1.3, 0.06, 1.3, 0x1a140a, C.x, 0.02, C.z); }],
        [5.2, () => { K.say(him, 'man', 3, { shout: true }); }], [6.4, () => { him.position.set(0.6, 0, 8.6); her.position.set(1.0, 0, 8.9); him.scale.setScalar(0.3); her.scale.setScalar(0.3); stick.visible = true; }],
        [7.5, () => { K.snd.fx.tick(); }], [7.9, () => { B.g.visible = true; K.say2(B, 'blob', 3, { ask: true }); }], [8.7, () => K.say(her, 'woman', 2, { pitch: 1.3, vowel: 'e' })],
        [9.6, () => { K.snd.fx.gulp(); K.say2(B, 'blob', 4, { slow: 1.5, pitch: 0.6 }); }], [10.4, () => K.snd.fx.rumble(2)], [11.4, () => { K.say(him, 'man', 3, { shout: true, pitch: 1.6 }); K.say(her, 'woman', 3, { shout: true, pitch: 1.4 }); K.walk(him, 2); K.walk(her, 2); }],
        [12.4, () => { gulp(eaten, car, 12.4, 0.7); K.snd.fx.gulp(); }], [13.3, () => K.snd.game('crunch')], [14.1, () => { K.snd.fx.burp(); B.open = 1; }], [14.6, () => K.snd.game('honk')],
      ],
      update(t, dt) {
        if (t > 2.6 && t < 4.6) { const k = (t - 2.6) / 2; met.position.set(-30 + (C.x + 30) * k, 22 * (1 - k * k), -20 + (C.z + 20) * k); if (Math.random() < 0.8) fx.puff('flame', met.position, 1.4); } else met.visible = t < 2.6 && false;
        if (t > 6.4) { him.rotation.y = 2.6; her.rotation.y = 2.7; stick.position.set(0.85, 0.22, 8.2); stick.rotation.set(0.5 + Math.sin(t * 6) * 0.15, -0.5, 0); }
        if (t > 11.4) { stick.visible = false; for (const p of [him, her]) { p.rotation.y = 0.3; p.position.z += dt * 2.2; p.position.x -= dt * 0.6; } }
        /* the blob: peeks up, looks round, then grows and grows */
        const r = t < 9.6 ? 0.12 : 0.12 + span(t, 9.6, 11.6, ease.back) * 1.5; B.g.scale.setScalar(r); B.g.position.y = t < 8 ? -0.2 + span(t, 7.8, 8.6) * 0.2 : 0; B.look = t < 9.6 ? Math.sin(t * 2) * 0.6 : 0; if (t > 9.6 && t < 11.6) B.open = Math.max(B.open, span(t, 9.6, 10.6) * 0.9);
        B.wob = t > 9.6 && t < 12 ? 1.8 : 1; if (t > 12) B.g.position.z = C.z + span(t, 12, 12.8) * 2.4; gulpTick(eaten, B, t);
        if (t > 14.1 && t < 14.9) { B.g.scale.setScalar(r * (1 + Math.sin((t - 14.1) * 9) * 0.06)); }
      } };
  },

  /* ---------- 07 THE ALL-YOU-CAN-EAT BUFFET: the diner's sign says ALL YOU CAN EAT. The blob squeezes in through the door. It reads the
     sign twice. The owner nods: all you can eat. It eats the plates, the tables, the customers' lunches, and then the diner. The owner
     hands it the bill; it burps up one coin. The sign flips to CLOSED ---------- */
  buffet(K) {
    K.sky(EVE); K.fog(0x8a6a6a, 24, 100); K.light({ sky: 0xffe0c8, ground: 0x3a2a2a, hemi: 1.5, sun: 0xffc890, sunK: 1.1, at: [-6, 6, 8] });
    K.ground(0x5a6a4a, 240, 240, -0.02); K.town({ cols: 9, rows: 7, seed: 23, rows0: [3] }); const eaten = [];
    const D = K.group(0, 0, 13), walls = K.mat(0xf2e2c8), red = K.mat(0xd8483a); K.box(4, 1.3, 2.2, walls, 0, 0.65, 0, D); K.box(4.1, 0.14, 2.3, red, 0, 1.36, 0, D); K.box(0.5, 0.8, 0.04, 0x6a4a2a, -1.4, 0.4, 1.11, D);
    for (const x of [-0.5, 0.6, 1.5]) K.box(0.7, 0.45, 0.04, K.mat(0xffe8a0, { glow: 0x5a4a20 }), x, 0.8, 1.11, D);
    const signA = K.sign(['ALL YOU', 'CAN EAT!', '$9.99'], 1.8, 1.2, { bg: '#ffd24a', fg: '#a8180a', border: '#a8180a', size: 0.3 }), signB = K.sign(['SORRY', "WE'RE", 'CLOSED'], 1.8, 1.2, { bg: '#2a2a3a', fg: '#ff5a5a', border: '#ff5a5a', size: 0.3 });
    const post = K.group(2.9, 0, 14.4); K.box(0.08, 1.6, 0.08, 0x555560, 0, 0.8, 0, post); post.add(signA, signB); signA.position.y = signB.position.y = 2.0; signB.visible = false;
    const tables = []; for (const [x, z] of [[-1.1, 14.6], [-0.2, 14.9], [0.9, 14.7]]) { const g = K.group(x, 0, z); K.cyl(0.6, 0.04, 0.6, 0xffffff, 0, 0.42, 0, g); K.cyl(0.06, 0.42, 0.06, 0x888888, 0, 0.21, 0, g); for (let i = 0; i < 3; i++) K.cyl(0.16, 0.03, 0.16, i % 2 ? 0xff7a3a : 0xf2d24a, rnd(-0.18, 0.18), 0.47, rnd(-0.18, 0.18), g); tables.push(g); }
    const diners = [K.person('plaid', { at: V(-1.1, 0, 15.1) }), K.person('hoodie', { at: V(0.9, 0, 15.2) })]; const owner = K.person('worker', { at: V(-1.8, 0, 14.1) }); K.box(0.6, 0.7, 0.05, 0xffffff, 0, 1.3, 0.32, owner);
    const bill = K.sign(['BILL', '$9.99'], 0.5, 0.4, { bg: '#fff', fg: '#222', size: 0.14 }); bill.visible = false; K.scene.add(bill); const coin = K.cyl(0.12, 0.02, 0.12, K.mat(0xffd24a, { glow: 0x5a4a00 }), 0, 0, 0); coin.visible = false; coin.rotation.x = Math.PI / 2;
    const B = K.blob({ r: 0.4 }); B.g.position.set(-6, 0, 15.6);
    return { dur: 17, music: ['lounge', 14.8], logo: { at: 15.0, style: 'goo' },
      shots: [
        { at: 0, p0: [4.8, 1.0, 18.5], p1: [4.2, 1.2, 17.4], l0: [2.9, 1.9, 14.4], l1: [1, 1, 14], fov0: 40 },
        { at: 2.8, pos: () => V(B.g.position.x + 1.4, 0.5, 17.4), look: () => B.g.position.clone().add(V(0, 0.4, 0)), fov0: 40 },
        { at: 5.0, p0: [2.0, 0.7, 15.4], l0: [2.9, 2.0, 14.4], fov0: 34 },
        { at: 6.2, p0: [0.4, 0.6, 16.6], l0: [-1.8, 0.75, 14.1], fov0: 34 },
        { at: 7.6, p0: [1.8, 0.45, 16.2], p1: [1.5, 0.42, 15.9], l0: [2.0, 0.45, 15.2], fov0: 30 },
        { at: 8.8, p0: [-1, 2.6, 20], p1: [0, 3.2, 21], l0: [0, 0.6, 14.5], fov0: 44 },
        { at: 12.6, p0: [-0.5, 1.4, 18.6], p1: [-0.4, 1.3, 18], l0: [-0.4, 1.2, 15.2], fov0: 38 },
        { at: 15.0, p0: [0.5, 2.2, 21], p1: [0.5, 3.8, 26], l0: [0, 1.8, 14], l1: [0, 2.6, 12], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.3, () => K.say(diners[0], 'man', 3, { vowel: 'o' })], [1.2, () => K.say(diners[1], 'kid', 3)], [2.9, () => { K.snd.fx.squeak(); K.say2(B, 'blob', 3); }], [5.1, () => K.say2(B, 'blob', 2, { ask: true })], [5.7, () => K.say2(B, 'blob', 2, { ask: true, pitch: 1.3 })],
        [6.3, () => K.say(owner, 'man', 5, { vowel: 'a', pitch: 1.1 })], [7.7, () => { K.snd.fx.slide(true); B.open = 0.6; }],
        [8.9, () => { tables.forEach((g, i) => gulp(eaten, g, 9 + i * 0.5, 0.45)); for (const p of diners) { K.walk(p, 2); p.userData.run = 1; } K.say(diners[0], 'man', 3, { shout: true, pitch: 1.5 }); }],
        [9.2, () => K.snd.fx.gulp()], [9.7, () => K.snd.fx.gulp()], [10.2, () => K.snd.fx.gulp()], [10.8, () => { gulp(eaten, D, 10.8, 1.2); K.snd.game('crunch', true); K.shake(0.5); }], [11.5, () => K.snd.game('crunch', true)],
        [12.6, () => { bill.visible = true; K.say(owner, 'man', 3, { ask: true }); }], [13.6, () => { K.snd.fx.burp(); B.open = 1; coin.visible = true; }], [14.2, () => K.snd.game('coin')], [14.4, () => { signA.visible = false; signB.visible = true; K.snd.fx.bonk(); }],
      ],
      update(t, dt) {
        /* the blob slides up the road, squeezes through (squash/stretch), then sits and eats */
        if (t < 5) { B.g.position.x = -6 + 7.4 * span(t, 0.5, 4.6); B.g.scale.set(0.4 * (1 + Math.sin(t * 6) * 0.12), 0.4 * (1 - Math.sin(t * 6) * 0.12), 0.4); } else if (t < 9) { B.g.position.set(1.4, 0, 15.6); B.look = t < 6.2 ? 0.9 : -0.5; }
        else { const r = 0.4 + span(t, 9, 12, ease.out) * 1.3; B.g.scale.setScalar(r); B.g.position.set(1.4 - span(t, 9, 12) * 1.5, 0, 15.6 - span(t, 9, 12) * 1.2); B.look = 0; B.open = Math.max(B.open, t < 12 ? 0.7 : 0); B.wob = 1.5; }
        gulpTick(eaten, B, t); for (const p of diners) if (p.userData.run) { p.rotation.y = 0; p.position.z += dt * 2.6; }
        if (bill.visible) { bill.position.set(-1.0, 0.8, 15.4); bill.rotation.y = 0.6; owner.position.set(-1.5, 0, 15.2); owner.rotation.y = 0.9; }
        if (coin.visible) { const k = span(t, 13.6, 14.2, ease.out); coin.position.set(-0.3 - k * 0.6, 1.4 + Math.sin(k * Math.PI) * 0.8 - k * 0.5, 15.2); coin.rotation.z += dt * 12; }
      } };
  },

  /* ---------- 08 SCIENCE GONE WRONG: the lab at night. The scientist feeds the tiny blob in its tank a zap, and writes it down. The clipboard
     says HUNGRY. The blob presses its face to the glass. The glass cracks; it gets out, eats the lab; the scientist runs. Then the blob holds
     the clipboard: STILL HUNGRY ---------- */
  science(K) {
    K.scene.background = null; K.sky([[0, '#0a1418'], [1, '#0a1418']]); K.fog(0x0a1418, 10, 40); K.light({ sky: 0xb8f0e8, ground: 0x1a2428, hemi: 1.2, sun: 0xd0fff0, sunK: 0.8, at: [2, 6, 6] });
    K.ground(0x3a4448, 40, 40, 0); K.box(14, 5, 0.2, 0x4a5a60, 0, 2.5, -2.5); K.box(0.2, 5, 10, 0x40505a, -5, 2.5, 2);
    const benchM = K.mat(0x6a7a80); K.box(4.2, 0.9, 1, benchM, -1.6, 0.45, -1.6); K.box(1.2, 0.9, 3, benchM, 2.6, 0.45, 0);
    const beakers = []; for (let i = 0; i < 6; i++) { const c = [0x7dff3a, 0xff5ae0, 0x3af0ff][i % 3], b = K.cyl(0.18, 0.34, 0.18, K.mat(c, { glow: c, op: 0.75 }), -3.2 + i * 0.5, 1.07, -1.6); beakers.push(b); }
    const lamp = K.box(0.4, 0.4, 0.05, K.mat(0xff2020, { basic: true }), 0, 3.8, -2.38); lamp.visible = false; const lights = []; for (const x of [-2, 2]) { const l = K.box(1.6, 0.05, 0.3, K.mat(0xf0fff8, { basic: true }), x, 4.6, 0); lights.push(l); }
    const tank = K.group(-0.6, 0.9, -1.6), glass = K.box(1.1, 0.9, 0.8, K.mat(0x9af0ff, { op: 0.22 }), 0, 0.45, 0, tank); K.box(1.15, 0.06, 0.85, 0x2a3438, 0, 0.92, 0, tank); K.box(1.15, 0.06, 0.85, 0x2a3438, 0, 0.0, 0, tank);
    const B = K.blob({ r: 0.16 }); tank.add(B.g); B.g.position.set(0, 0.02, 0); B.g.scale.setScalar(0.16);
    const sci = K.person('suit', { at: V(0.9, 0, -0.4) }); K.box(0.95, 0.9, 0.7, 0xf4f4f4, 0, 1.25, 0, sci).scale.set(0.95, 0.9, 0.7); sci.rotation.y = -1.6;
    const clip = K.group(0, 0, 0), board = K.box(0.34, 0.46, 0.02, 0xa8784a, 0, 0, 0, clip), page = K.sign(['EXPERIMENT 7', 'MOOD:', 'HUNGRY'], 0.3, 0.4, { bg: '#fffff0', fg: '#1a1a6a', size: 0.075 }), page2 = K.sign(['EXPERIMENT 7', 'MOOD:', 'STILL', 'HUNGRY'], 0.3, 0.4, { bg: '#fffff0', fg: '#a8180a', size: 0.07 });
    clip.add(page, page2); page.position.z = page2.position.z = 0.012; page2.visible = false; void board; const fx = K.fires(); const eaten = [];
    return { dur: 16, music: ['lab', 13.2], logo: { at: 13.4, style: 'goo' },
      shots: [
        { at: 0, p0: [3, 2.4, 5], p1: [2.4, 2, 4.2], l0: [-0.5, 1, -1.5], fov0: 42 },
        { at: 2.6, p0: [-0.6, 1.25, -0.3], p1: [-0.6, 1.2, -0.6], l0: [-0.6, 1.05, -1.6], fov0: 34 },
        { at: 4.6, p0: [0.5, 1.3, 0.2], l0: [0.85, 0.95, -0.15], fov0: 26 },
        { at: 6.2, p0: [-0.6, 1.2, -0.85], p1: [-0.6, 1.15, -0.95], l0: [-0.6, 1.1, -1.6], fov0: 30 },
        { at: 8.0, p0: [3.4, 1.6, 4], p1: [2.6, 1.4, 4.4], l0: [-0.4, 1, -1], fov0: 46 },
        { at: 11.4, p0: [0.4, 1.2, 1.2], l0: [0.1, 1.0, 0.2], fov0: 32 },
        { at: 13.4, p0: [2.5, 2.4, 6], p1: [2.8, 3.2, 8.5], l0: [0, 1.6, -1], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.4, () => K.snd.game('bubble')], [1.0, () => K.say(sci, 'old', 4, { vowel: 'e' })], [2.7, () => { fx.zap(V(-0.6, 1.4, -1.6), 0x7dff3a); K.snd.game('zap'); K.flash(0.15); }], [3.2, () => K.say2(B, 'blob', 3)],
        [4.0, () => { fx.zap(V(-0.6, 1.4, -1.6), 0xff5ae0); K.snd.game('zap'); }], [4.7, () => K.snd.fx.tick()], [5.0, () => K.snd.fx.tick()], [5.3, () => K.snd.fx.tick()],
        [6.3, () => { K.snd.fx.squeak(); K.say2(B, 'blob', 2, { pitch: 0.8 }); }], [7.4, () => { K.snd.game('iceCrack'); }], [8.0, () => { K.snd.game('shatter'); lamp.visible = true; K.snd.game('alarm'); glass.visible = false; tank.remove(B.g); K.scene.add(B.g); B.g.position.set(-0.6, 0, -0.7); }],
        [8.4, () => { K.say(sci, 'old', 4, { shout: true, pitch: 1.6 }); K.walk(sci, 2); }], [9.0, () => beakers.forEach((b, i) => gulp(eaten, b, 9 + i * 0.25, 0.35))], [9.3, () => K.snd.fx.gulp()], [10, () => K.snd.fx.gulp()], [10.6, () => K.snd.fx.gulp()],
        [11.5, () => { page.visible = false; page2.visible = true; K.say2(B, 'blob', 3, { pitch: 0.8 }); }], [12.6, () => K.snd.fx.burp()],
      ],
      update(t, dt) {
        const r = t < 2.7 ? 0.16 : t < 8 ? 0.16 + span(t, 2.7, 4.2, ease.back) * 0.08 : 0.24 + span(t, 8, 11, ease.out) * 0.6; B.g.scale.setScalar(r); B.wob = t > 7 ? 1.6 : 1;
        if (t > 6.2 && t < 8) { B.g.position.z = span(t, 6.2, 6.8) * 0.18; B.g.scale.z = r * 0.7; B.open = 0.6; }
        glass.position.x = t > 7.4 && t < 8 ? Math.sin(t * 60) * 0.02 : 0;
        if (t < 8.4) { clip.position.set(0.82, 0.98, -0.12); clip.rotation.set(-0.9, -1.4, 0); } else if (t < 11.4) { clip.position.set(0, 0.02, 1.0); clip.rotation.set(-Math.PI / 2, 0, 0.3); } else { const m = V(); B.face.getWorldPosition(m); clip.position.copy(m).add(V(0.15, 0.25, 0.25)); clip.rotation.set(-0.2, 0, 0.1); }
        if (t > 8.4) { sci.rotation.y = 0.6; sci.position.x += dt * 1.6; sci.position.z += dt * 2.0; }
        if (t > 8) { B.g.position.x = -0.6 + span(t, 8, 11) * 0.6; B.g.position.z = -0.7 + span(t, 8, 11) * 0.8; B.open = Math.max(B.open, t < 11 ? 0.7 : 0.2); }
        lamp.material.color.setHex(Math.sin(t * 10) > 0 ? 0xff2020 : 0x400808); for (const l of lights) l.visible = !(t > 8 && Math.sin(t * 23) > 0.6);
        gulpTick(eaten, B, t);
      } };
  },
};
