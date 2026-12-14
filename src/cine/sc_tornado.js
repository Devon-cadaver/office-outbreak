/* Tornado Time! cinematics: 01 We're Not in Kansas Anymore, 02 Storm Chasers. Built from the game's own town, twister, people and
   storm chaser truck; see director.js for how a cinematic is played (shots, events, update, logo). */
import * as THREE from 'three';
import { V, rnd, span, ease, clamp } from './kit.js';
import { makeChaser } from '../ally/units.js';

const DUSK = [[0, '#0d0820'], [0.25, '#2a1a4a'], [0.42, '#8a5a7a'], [0.5, '#e0a070'], [1, '#2a3a2a']];
const STORMY = [[0, '#07040f'], [0.2, '#1c0f33'], [0.36, '#4a3f6a'], [0.46, '#6a6a7a'], [1, '#22302a']];

/* the twister's run: wreck what it passes (a couple of buildings a frame at most) */
function wreckAlong(K, pos, T, reach = 2.6) { let n = 0; for (const x of K.city.blds) { if (x.done || Math.hypot(x.pos.x - pos.x, x.pos.z - pos.z) > reach) continue; K.tear(x, T); if (x.h > 3) K.fires().explode(V(x.pos.x, 1, x.pos.z), 1); K.snd.game('crunch', x.h > 3); K.shake(0.35); if (++n >= 2) break; } }
/* a little barn with a porch post */
function barn(K, x, z) { const g = K.group(x, 0, z), red = K.mat(0xa8322a), wood = K.mat(0xe8dcc0); K.box(2.2, 1.3, 1.6, red, 0, 0.65, 0, g); const roof = K.box(1.25, 1.25, 1.7, K.mat(0x4a2a22), 0, 1.3, 0, g); roof.rotation.z = Math.PI / 4; roof.scale.set(1.25, 1.25, 1.7);
  K.box(0.9, 0.9, 0.04, wood, 0, 0.45, 0.81, g); K.box(0.06, 0.95, 0.06, wood, -0.65, 0.47, 1.25, g); K.box(0.06, 0.95, 0.06, wood, 0.65, 0.47, 1.25, g); K.box(1.5, 0.06, 0.6, K.mat(0x6a4a2a), 0, 0.98, 1.05, g); return g; }

export default {
  /* ---------- 01 WE'RE NOT IN KANSAS ANYMORE: a quiet farm, a cow, a farmer on his porch. The twister takes the town, the cow goes
     round and round and up, the farmer hangs on to his post like a flag. Then the cow is put back exactly where she was, still chewing ---------- */
  kansas(K) {
    K.sky(DUSK); K.fog(0x6a5070, 30, 110); K.light({ sky: 0xffd8c8, ground: 0x3a3a2a, hemi: 1.5, sun: 0xffc890, sunK: 1.1, at: [-8, 6, 10] });
    K.ground(0x5a7a3a, 240, 240, -0.02); const city = K.town({ cols: 9, rows: 7, seed: 31, rows0: [3], rain: true }); void city;
    barn(K, 3.4, 13.6); const F = V(1.6, 0, 15.1), C0 = V(-0.9, 0, 15.3);
    const farmer = K.person('plaid', { at: F }), hat = K.cyl(0.36, 0.1, 0.36, 0xd8b060, 0, 0, 0); hat.add(K.cyl(0.2 / 0.36, 1.6, 0.2 / 0.36, 0xc8a050, 0, 0.6, 0, hat)); farmer.rotation.y = -0.3;
    const cow = K.cow({ s: 0.42 }); cow.position.copy(C0); cow.rotation.y = -1.1; K.rebase(cow); /* (facing the camera) */
    for (let i = 0; i < 7; i++) K.box(0.06, 0.4, 0.06, 0xc8b890, -4 + i * 0.9, 0.2, 13.0); K.box(5.6, 0.05, 0.04, 0xc8b890, -1.3, 0.32, 13.0); /* the fence: behind the farm */
    const tw = K.twisters(), storm = tw.make(true, [], null), T = storm.userData.twister; storm.scale.setScalar(0.001); storm.position.set(-17, 0, -5); K.scene.add(storm);
    const runners = []; for (let i = 0; i < 5; i++) { const c = K.person(undefined, { at: V(-9 - i * 1.3, 0, 9 + rnd(-0.6, 0.6)), sp: 0, panic: true }); c.rotation.y = Math.PI / 2; runners.push(c); }
    const path = (t) => { const k = span(t, 5, 10.4, ease.io); return k < 1 ? V(-17 + 15 * k, 0, -5 + 16.5 * k) : t < 13.2 ? V(-2 + Math.sin(t * 2) * 0.4, 0, 11.5) : V(-2 + (t - 13.2) * 4.5, 0, 11.5 - (t - 13.2) * 2); };
    let cowUp = 0;
    return { dur: 17, music: ['drama', 14.4], logo: { at: 14.6, style: 'spin' },
      shots: [
        { at: 0, p0: [-2.5, 2.4, 25], p1: [-1.2, 1.6, 21], l0: [0, 1.3, 9], l1: [0, 1, 12.5], fov0: 42 },
        { at: 3.0, p0: [-0.1, 0.62, 16.9], p1: [-0.3, 0.55, 16.5], l0: [-0.9, 0.42, 15.3], fov0: 34 },
        { at: 4.4, p0: [0.4, 0.22, 17.4], p1: [0.3, 0.3, 17.2], l0: [-8, 4, 2], l1: [-10, 6, -2], fov0: 52, fov1: 46 },
        { at: 6.2, p0: [1.45, 0.76, 17.0], p1: [1.5, 0.7, 16.6], l0: [1.55, 0.55, 15.1], fov0: 30 },
        { at: 7.7, pos: (t) => V(-3 + (t - 7.7) * 1.2, 2.6, 21.5), look: () => V(storm.position.x * 0.7, 3, storm.position.z * 0.7), fov0: 46 },
        { at: 10.3, pos: () => V(cow.position.x + 4.2, Math.max(0.8, cow.position.y - 0.4), cow.position.z + 5.6), look: () => cow.position.clone(), fov0: 42, hand: 0.05 },
        { at: 12.0, p0: [4.6, 0.9, 18.2], p1: [4.2, 0.85, 17.8], l0: [1.6, 0.75, 15.1], fov0: 36 },
        { at: 13.3, p0: [-0.5, 0.75, 17.4], p1: [-0.6, 0.6, 17.0], l0: [-0.9, 0.45, 15.3], fov0: 36 },
        { at: 14.6, p0: [0.2, 2.2, 20], p1: [0.4, 4.4, 27], l0: [0, 1.4, 12], l1: [0, 2.6, 8], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.4, () => K.snd.fx.moo(0.6)], [2.0, () => K.say(farmer, 'old', 3, { slow: 1.3, vol: 0.7 })],
        [3.3, () => { cow.userData.chew = false; K.snd.fx.moo(0.9); }], [4.0, () => { hat.userData.fly = 1; K.snd.game('whoosh'); }],
        [4.6, () => { K.snd.game('thunder'); K.flash(0.35); }], [5.4, () => K.snd.fx.rumble(3, 0.8)],
        [6.3, () => K.say(farmer, 'old', 6, { ask: true, shout: true })], [7.8, () => { K.snd.game('thunder'); K.flash(0.3); for (const c of runners) K.walk(c, 1.8); }],
        [8.6, () => K.say(runners[0], 'woman', 3, { shout: true })], [10.3, () => { cowUp = 1; K.snd.fx.moo(1.2); K.snd.game('whoosh'); }], [11.4, () => K.snd.fx.moo(1)],
        [12.1, () => K.say(farmer, 'old', 4, { shout: true, pitch: 1.3 })], [13.3, () => { cowUp = 2; K.snd.fx.whistleFall(0.8); }], [14.0, () => { K.snd.fx.boing(0.9); K.shake(0.25); }],
        [14.3, () => K.say(farmer, 'old', 2, { slow: 1.6 })], [15.4, () => K.snd.fx.moo(0.8)],
      ],
      update(t, dt) {
        const g = clamp((t - 4.6) / 1.6); storm.scale.setScalar(Math.max(0.001, g * 0.85)); storm.position.copy(path(t)); if (t > 5.8 && t < 13.6) wreckAlong(K, storm.position, T);
        if (t > 5 && Math.random() < dt * 0.8) { const a = Math.random() * 6.28, p = V(storm.position.x + Math.cos(a) * 5, 0.05, storm.position.z + Math.sin(a) * 3); tw.strikeAt(T, p); K.fires().zap(p, 0xb8c8ff); }
        /* the farmer: rocks, points, then hangs off his post in the wind like a flag */
        if (t < 10) { farmer.rotation.z = 0; farmer.position.y = Math.abs(Math.sin(t * 1.6)) * 0.02; if (t > 6.2) farmer.rotation.y = -0.3 - span(t, 6.2, 7) * 0.9; }
        else if (t < 13.4) { const k = span(t, 10, 10.6); farmer.position.set(F.x + 0.2 + 0.25 * k, 0.45 * k, F.z); farmer.rotation.set(0, -Math.PI / 2, -k * 1.45 + Math.sin(t * 22) * 0.08 * k); }
        else { const k = span(t, 13.4, 13.8, ease.bounce); farmer.position.set(F.x, 0, F.z); farmer.rotation.set(0, -0.2, (1 - k) * -1.2); K.squash(farmer, Math.sin(clamp((t - 13.8) * 6) * Math.PI) * 0.2); }
        if (hat.userData.fly) { const k = t - 4; hat.position.set(F.x - k * 2.5, 0.8 + k * 1.6 + Math.sin(k * 5) * 0.3, F.z - k * 1.2); hat.rotation.set(k * 6, k * 3, k * 4); } else { hat.position.set(F.x, 0.66 + farmer.position.y, F.z); }
        /* the cow: chews, looks up, goes round and up, comes back down exactly where she was */
        const head = cow.userData.head; head.rotation.z = t < 3.3 ? Math.sin(t * 7) * 0.05 : t < 10 ? 0.4 : 0; head.rotation.y = t > 13.8 ? Math.sin(t * 7) * 0.08 : 0;
        if (cowUp === 1) { const k = t - 10.3, r = Math.max(0.6, 1.6 - k * 0.4), a = k * 5.5; cow.position.set(storm.position.x + Math.cos(a) * r, Math.min(7, k * k * 1.3), storm.position.z + Math.sin(a) * r); cow.rotation.set(k * 2, a, k * 1.3); }
        else if (cowUp === 2) { const k = span(t, 13.3, 14.0, ease.in); cow.position.set(C0.x, 6.5 * (1 - k), C0.z); cow.rotation.set(0, -1.1, 0); if (k >= 1) K.squash(cow, Math.max(0, Math.sin(clamp((t - 14) * 5) * Math.PI) * 0.35)); }
        for (const c of runners) if (c.userData.cSp) c.position.x += dt * 2.6;
      } };
  },

  /* ---------- 02 STORM CHASERS: the chaser truck races in, the reporter does her piece to camera while the twister grows behind
     her, everybody runs, the truck goes up in the twister, and comes down on its wheels right in front of the camera. She carries on ---------- */
  chasers(K) {
    K.sky(STORMY); K.fog(0x4a4660, 26, 100); K.light({ sky: 0xb8c4e0, ground: 0x2a2a30, hemi: 1.4, sun: 0xdde0ff, sunK: 0.8 });
    K.ground(0x4f6a3a, 240, 240, -0.02); K.town({ cols: 9, rows: 7, seed: 57, rows0: [3], rain: true });
    const road = K.box(80, 0.02, 1.8, 0x3a3a40, 0, 0.0, 13.2); void road; for (let i = -20; i < 20; i++) K.box(0.6, 0.025, 0.08, 0xe3c84f, i * 1.6, 0.01, 13.2);
    const truck = makeChaser(); K.fit(truck, 1.5); K.scene.add(truck); truck.rotation.y = Math.PI / 2; K.rebase(truck);
    const rep = K.person('pink', { at: V(0.6, 0, 14.6) }), crew = K.person('hivis', { at: V(1.3, 0, 16.2) }); rep.visible = crew.visible = false; crew.rotation.y = Math.PI;
    const tri = K.group(1.3, 0, 15.8); for (const a of [0, 2.1, 4.2]) { const l = K.box(0.03, 0.62, 0.03, 0x222222, Math.cos(a) * 0.12, 0.3, Math.sin(a) * 0.12, tri); l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }
    K.box(0.22, 0.16, 0.3, 0x2a2a2a, 0, 0.66, 0, tri); K.cyl(0.1, 0.1, 0.1, 0x111111, 0, 0.66, -0.18, tri).rotation.x = Math.PI / 2; const rec = K.ball(0.04, 0.04, 0.04, K.mat(0xff2020, { basic: true }), 0.08, 0.76, 0.1, tri); tri.visible = false;
    const tw = K.twisters(), storm = tw.make(true, [], null), T = storm.userData.twister; storm.scale.setScalar(0.001); storm.position.set(-6, 0, -2); K.scene.add(storm);
    let tx = -16, tUp = 0;
    return { dur: 15, music: ['tension', 12.8], logo: { at: 13.0, style: 'drop' },
      shots: [
        { at: 0, pos: () => V(truck.position.x - 2.2, 0.35, 14.9), look: () => V(truck.position.x + 0.6, 0.45, 13.2), fov0: 40, hand: 0.05 },
        { at: 2.4, p0: [-3, 1.4, 19], p1: [-2.4, 1.1, 18], l0: [0, 0.5, 13.5], fov0: 42 },
        { at: 4.6, p0: [1.45, 0.62, 16.6], p1: [1.4, 0.64, 16.3], l0: [0.5, 0.9, 12], l1: [0.4, 1.6, 9], fov0: 40 },
        { at: 7.6, p0: [2.6, 0.5, 15.6], l0: [0.6, 0.55, 14.6], fov0: 34 },
        { at: 9.0, pos: (t) => V(truck.position.x - 4, 1.6, 19.5), look: () => V(truck.position.x, 1.5, 12.5), fov0: 46 },
        { at: 10.6, pos: () => V(truck.position.x + 3, Math.max(1, truck.position.y - 1), truck.position.z + 4), look: () => truck.position.clone(), fov0: 44, hand: 0.06 },
        { at: 12.0, p0: [0.4, 0.6, 17.4], p1: [0.4, 0.75, 17.8], l0: [0.2, 0.45, 13.4], fov0: 40 },
        { at: 13.0, p0: [0.4, 1.6, 19.5], p1: [0.4, 3.2, 24], l0: [0.2, 1.2, 12], l1: [0, 2.4, 9], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.2, () => K.snd.game('honk')], [2.0, () => { K.snd.game('slide'); }], [2.6, () => { rep.visible = crew.visible = tri.visible = true; K.snd.fx.boing(0.5); }],
        [3.0, () => K.say(crew, 'woman', 3, {})], [4.7, () => K.say(rep, 'woman', 9, { vowel: 'a' })], [5.2, () => K.snd.fx.rumble(3)],
        [6.6, () => { K.say(crew, 'man', 4, { shout: true }); }], [7.7, () => K.say(rep, 'woman', 2, { shout: true, pitch: 1.4 })], [8.3, () => { K.snd.game('thunder'); K.flash(0.3); }],
        [8.6, () => { rep.visible = crew.visible = false; tri.visible = false; K.snd.fx.slide(true); }], [9.0, () => K.snd.game('honk')], [10.6, () => { tUp = 1; K.snd.game('whoosh'); }],
        [11.2, () => K.say(rep, 'woman', 4, { shout: true, pitch: 1.5 })], [12.0, () => { tUp = 2; K.snd.fx.whistleFall(); }], [12.45, () => { K.snd.game('crunch', true); K.shake(0.6); K.snd.fx.boing(); }],
        [12.7, () => { rep.visible = true; rep.position.set(0.25, 0.62, 13.6); rep.rotation.y = 0.2; K.say(rep, 'woman', 6, { vowel: 'a', slow: 1.1 }); }],
      ],
      update(t, dt) {
        /* the truck: races in, brakes (squash), flees, goes up, comes down */
        if (t < 2.3) { tx = -16 + 16 * ease.out(t / 2.3); truck.position.set(tx, 0, 13.2); K.squash(truck, t > 1.8 ? -Math.sin((t - 1.8) / 0.5 * Math.PI) * 0.12 : 0); truck.rotation.z = Math.sin(t * 30) * 0.01; }
        else if (t < 8.8) { truck.position.set(0, 0, 13.2); K.squash(truck, 0); }
        else if (!tUp) { tx = ease.in(clamp((t - 8.8) / 1.8)) * 7; truck.position.set(tx, 0, 13.2); }
        else if (tUp === 1) { const k = t - 10.6, a = k * 6; truck.position.set(storm.position.x + Math.cos(a) * 1.2, Math.min(6, k * k * 2.2 + 0.3), storm.position.z + Math.sin(a) * 1.2); truck.rotation.set(k * 3, a, k * 2); }
        else { const k = span(t, 12.0, 12.45, ease.in); truck.position.set(0.2 + (1 - k) * 2, 6 * (1 - k), 13.4); truck.rotation.set(0, Math.PI / 2, 0); if (k >= 1) K.squash(truck, Math.max(0, Math.sin(clamp((t - 12.45) * 5) * Math.PI) * 0.3)); }
        /* the twister: grows behind her, then comes for the truck */
        storm.scale.setScalar(Math.max(0.001, span(t, 4.8, 8, ease.out) * 0.85)); if (t < 9) storm.position.set(-4 + Math.sin(t) * 0.5, 0, -1 + span(t, 4.8, 9) * 6); else if (t < 12) { storm.position.lerp(V(tx + 1, 0, 12.6), Math.min(1, dt * 1.6)); } else storm.position.lerp(V(18, 0, 2), dt * 0.6);
        if (t > 6 && t < 12.2) wreckAlong(K, storm.position, T, 2.4);
        rep.rotation.y = t < 7.7 ? 0.1 : t < 8.6 ? Math.PI - 0.3 : rep.rotation.y; if (t > 6.6 && t < 8.6) { crew.position.y = Math.abs(Math.sin(t * 9)) * 0.12; }
        rec.visible = Math.sin(t * 8) > 0;
      } };
  },
};
