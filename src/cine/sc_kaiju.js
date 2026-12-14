/* Kaiju Madness cinematics: 18 King of the Suburbs, 19 Fight Night. The game's own kaiju (cartoon finish and all), its town and people;
   see director.js. */
import * as THREE from 'three';
import { V, rnd, span, ease, clamp } from './kit.js';

const SUNNY = [[0, '#3a7ad8'], [0.42, '#8ac0f0'], [0.52, '#f0f0e0'], [1, '#2a5a7a']];
const NIGHT = [[0, '#05030c'], [0.3, '#120a26'], [0.48, '#2a1a4a'], [0.55, '#3a2050'], [1, '#0a0a12']];

/* the sea: a wide plane that heaves (its vertices moved each frame) */
function sea(K, z0) { const geo = new THREE.PlaneGeometry(120, 60, 60, 30); geo.rotateX(-Math.PI / 2); const base = geo.attributes.position.array.slice(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2a7ab8, roughness: 0.25, metalness: 0.1, emissive: 0x0a2a4a, flatShading: true })); m.position.set(0, 0.02, z0); K.scene.add(m);
  const S = { m, swell: 0, at: V(), surge: -99 }; K.every((dt, t) => { const P = geo.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const x = base[i], z = base[i + 2], d = Math.hypot(x - S.at.x, z + z0 - S.at.z), wv = S.surge > -50 ? Math.exp(-((d - (t - S.surge) * 9) ** 2) / 6) * 1.2 * Math.max(0, 1 - (t - S.surge) / 4) : 0;
    P[i + 1] = Math.sin(x * 0.4 + t * 1.3) * 0.08 + Math.cos(z * 0.5 + t * 1.1) * 0.08 + S.swell * Math.exp(-(d * d) / 20) + wv; } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); }); return S; }

export default {
  /* ---------- 18 KING OF THE SUBURBS: the beach at the end of the suburb, a man fishing off the pier. His float bobs; bubbles; plates break
     the water. The kaiju rises, the sea pouring off it. It fills its lungs for the roar of the century... and coughs. And coughs. And
     coughs up a whole fishing boat, which lands next to the man. The wave from all that splashing comes for the camera ---------- */
  king(K) {
    K.sky(SUNNY); K.fog(0xc0d8f0, 30, 120); K.light({ sky: 0xffffff, ground: 0x4a5a6a, hemi: 1.5, sun: 0xfff4e0, sunK: 1.2, at: [-6, 10, 10] });
    K.ground(0x5a8a3a, 240, 60, -0.02).position.z = -10; K.town({ cols: 11, rows: 5, seed: 71 }); K.box(60, 0.04, 6, 0xe8d8a0, 0, 0.0, 10.5); const S = sea(K, 42);
    const pier = K.group(1.5, 0, 13); for (let i = 0; i < 6; i++) K.box(0.6, 0.06, 0.7, 0x8a6a4a, 0, 0.4, i * 0.7, pier); for (let i = 0; i < 6; i++) for (const x of [-0.25, 0.25]) K.box(0.06, 0.6, 0.06, 0x5a4a3a, x, 0.15, i * 0.7, pier);
    const man = K.person('plaid', { at: V(1.5, 0.43, 16.4) }); const rod = K.box(0.03, 0.03, 1.4, 0x3a2a1a, 0, 0, 0); const float = K.ball(0.08, 0.08, 0.08, 0xff3a2a, 1.7, 0.1, 20.5);
    const R = K.kaiju('godzilly', { h: 6 }), g = R.g; g.position.set(0, -7, 26); g.rotation.y = Math.PI; const boat = K.group(0, 0, 0); K.box(0.9, 0.3, 0.4, 0xffffff, 0, 0.15, 0, boat); K.box(0.4, 0.3, 0.3, 0x3a6ad8, -0.1, 0.4, 0, boat); K.box(0.03, 0.6, 0.03, 0x888888, 0.2, 0.6, 0, boat); boat.visible = false;
    const fx = K.fires();
    return { dur: 17, music: ['drama', 14.2], logo: { at: 14.4, style: 'rise' },
      shots: [
        { at: 0, p0: [4, 1.2, 14], p1: [3.6, 1.1, 14.6], l0: [1.5, 0.8, 17], l1: [1.5, 0.6, 19], fov0: 42 },
        { at: 2.6, p0: [1.9, 0.5, 19.4], l0: [1.7, 0.1, 20.5], fov0: 30 },
        { at: 4.4, p0: [0.5, 1.0, 13.2], l0: [0, 0.6, 24], fov0: 44 },
        { at: 6.0, p0: [3.4, 0.5, 15.4], p1: [3.2, 0.6, 15], l0: [0, 1.6, 25], l1: [0, 3.2, 25.5], fov0: 50, e: 'out' },
        { at: 9.0, p0: [0.8, 2.2, 20], p1: [0.6, 2.4, 20.6], l0: [0, 3.0, 25.5], fov0: 40 },
        { at: 11.4, p0: [3.6, 1.0, 13.8], p1: [3.2, 1.2, 13.4], l0: [1.4, 1.6, 17], l1: [1.6, 0.7, 16.4], fov0: 44 },
        { at: 13.2, p0: [2.6, 0.8, 18.6], l0: [1.6, 0.6, 16.4], fov0: 36 },
        { at: 14.4, p0: [0, 1.6, 12], p1: [0, 2.8, 8], l0: [0, 2.5, 24], l1: [0, 3, 26], fov0: 48, e: 'out' },
      ],
      ev: [
        [0.4, () => K.say(man, 'old', 3, { vowel: 'u', slow: 1.4 })], [2.6, () => K.snd.game('bubble')], [3.4, () => K.snd.game('bubble')], [4.4, () => { K.snd.fx.rumble(3, 1.2); S.swell = 0.4; S.at.set(0, 0, 26); }],
        [6.0, () => { K.snd.game('splash'); S.surge = K.t; K.shake(0.4); }], [7.2, () => K.say(man, 'old', 2, { shout: true, pitch: 1.6 })], [8.6, () => K.say(R.g, 'kaiju', 2, { node: R.head || R.g, amt: 0.25 })],
        [9.4, () => K.snd.fx.slide(true, 0.5)], [10.6, () => { K.snd.game('roar'); }], [10.9, () => { K.snd.fx.squeak(1.2); }], [11.2, () => K.snd.fx.cough(4, 1.2, 1.6)], [12.3, () => K.snd.fx.cough(2, 1.4, 1.8)],
        [12.6, () => { boat.visible = true; K.snd.fx.whistleFall(0.6); }], [13.3, () => { K.snd.game('crunch', true); K.shake(0.4); K.snd.fx.boing(0.8); }], [13.6, () => K.say(man, 'old', 2, { ask: true })], [14.0, () => { K.snd.game('splash'); S.surge = K.t; S.at.set(0, 0, 24); }],
      ],
      update(t, dt) {
        float.position.y = 0.1 + (t > 2.6 && t < 6 ? Math.abs(Math.sin(t * 9)) * -0.12 : Math.sin(t * 2) * 0.02); const tip = V(1.5, 1.45, 17.6); rod.position.lerpVectors(V(1.5, 0.95, 16.7), tip, 0.5); rod.lookAt(tip); rod.visible = t < 7.2;
        if (t > 2.6 && t < 6 && Math.random() < dt * 8) fx.puff('steam', V(rnd(-1, 1), 0.1, 26 + rnd(-1, 1)), 0.8);
        const rise = span(t, 6, 8.6, ease.out); g.position.y = -7 + rise * 5.4 - 0.4; /* (stands knee-deep in the lake, not on top of it) */ if (t > 6 && t < 9 && Math.random() < dt * 14) fx.puff('steam', V(rnd(-1.6, 1.6), rnd(0, 4), 25.4), 1.4);
        /* the big breath (leans back, swells), the roar, the coughing fit (jerks forward) */
        const inhale = span(t, 9.4, 10.6, ease.io), cough = t > 11.2 && t < 13 ? Math.max(0, Math.sin((t - 11.2) * 14)) : 0; g.rotation.x = -inhale * 0.25 + (t > 10.6 ? 0.25 : 0) + cough * 0.25; g.scale.setScalar(g.userData.s0 || (g.userData.s0 = g.scale.x)); g.scale.multiplyScalar(1 + inhale * 0.06 * (t < 10.8 ? 1 : 0));
        R.move = t > 6 && t < 8.6 ? 0.4 : 0.12;
        if (boat.visible) { const k = span(t, 12.6, 13.3, ease.in); boat.position.set(0.3 + k * 1.6, Math.sin(k * Math.PI) * 4 + 4.6 * (1 - k) + k * 0.05, 24 - k * 7.8); boat.rotation.set(k * 6, 0, k * 4); if (k >= 1) { boat.rotation.set(0, 0.4, 0.2); K.squash(boat, Math.max(0, Math.sin(clamp((t - 13.3) * 5) * Math.PI) * 0.3)); } }
        man.rotation.y = t < 6 ? Math.PI * 0 : t < 13.3 ? Math.PI * 0.05 : -0.8; man.position.y = 0.43 + (t > 7.2 && t < 8.2 ? Math.abs(Math.sin(t * 10)) * 0.12 : 0);
      } };
  },

  /* ---------- 19 FIGHT NIGHT: the town square roped off into a ring, the townsfolk round it, spotlights. Two kaiju climb in, roar and beat
     their chests. The tiny referee goes over the rules and rings the bell. They charge, and both trip over the bottom rope at once, flat
     on their faces. The referee counts them out, and raises his own hand. The footprints they leave spell out the logo ---------- */
  fight(K) {
    K.sky(NIGHT); K.fog(0x14102a, 22, 100); K.light({ sky: 0xb8a8ff, ground: 0x1a1420, hemi: 1.1, sun: 0xd8d0ff, sunK: 0.7, at: [3, 10, 6] });
    K.ground(0x2a2a32, 240, 240, -0.02); K.town({ cols: 11, rows: 7, seed: 12 }); K.box(10, 0.1, 7, 0x3a5aa8, 0, 0.05, 12);
    for (const [x, z] of [[-4.8, 8.6], [4.8, 8.6], [-4.8, 15.4], [4.8, 15.4]]) K.cyl(0.24, 1.6, 0.24, 0xd8d8e0, x, 0.8, z);
    for (const y of [0.45, 0.9, 1.35]) { K.box(9.6, 0.05, 0.05, 0xd83a3a, 0, y, 8.6); K.box(9.6, 0.05, 0.05, 0xd83a3a, 0, y, 15.4); K.box(0.05, 0.05, 6.8, 0xd83a3a, -4.8, y, 12); K.box(0.05, 0.05, 6.8, 0xd83a3a, 4.8, y, 12); }
    const fans = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, p = K.person(undefined, { at: V(Math.cos(a) * 6.6, 0, 12 + Math.sin(a) * 4.8) }); p.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); fans.push(p); }
    const A = K.kaiju('godzilly', { h: 3.6 }), Bk = K.kaiju('konk', { h: 3.4 }); A.g.position.set(-9, 0, 12); Bk.g.position.set(9, 0, 12); A.g.rotation.y = Math.PI / 2; Bk.g.rotation.y = -Math.PI / 2;
    const ref = K.person('suit', { at: V(0, 0.1, 12.4), s: 0.34 }); const bell = K.group(4.2, 1.0, 15.9); K.cyl(0.3, 0.2, 0.3, 0xffd24a, 0, 0, 0, bell); const prints = [];
    const step = (R, x) => { prints.push(K.cyl(0.5, 0.01, 0.35, 0x1a2a5a, x, 0.11, 12 + rnd(-0.3, 0.3))); };
    let lastA = 0, lastB = 0;
    return { dur: 18, music: ['fight', 15.2], logo: { at: 15.4, style: 'stomp' },
      shots: [
        { at: 0, p0: [0, 4.5, 24], p1: [0, 3.6, 21], l0: [0, 1, 12], fov0: 44 },
        { at: 2.6, pos: () => V(A.g.position.x + 2.6, 1.4, 15.6), look: () => A.g.position.clone().add(V(0, 1.8, 0)), fov0: 40 },
        { at: 4.4, pos: () => V(Bk.g.position.x - 2.6, 1.4, 15.6), look: () => Bk.g.position.clone().add(V(0, 1.8, 0)), fov0: 40 },
        { at: 6.0, p0: [0.4, 0.5, 14], p1: [0.3, 0.45, 13.6], l0: [0, 0.6, 12.4], fov0: 30 },
        { at: 8.0, p0: [4.6, 1.8, 17], l0: [4.2, 1.0, 15.9], fov0: 30 },
        { at: 8.6, p0: [0, 1.0, 18.5], p1: [0, 1.4, 19.5], l0: [0, 1.2, 12], fov0: 50 },
        { at: 11.4, p0: [1.6, 0.4, 14.6], p1: [1.4, 0.4, 14.2], l0: [0, 0.4, 12.2], fov0: 40 },
        { at: 13.2, p0: [0.6, 0.6, 14.2], p1: [0.5, 0.65, 13.8], l0: [0, 0.6, 12.4], fov0: 32 },
        { at: 15.4, p0: [0, 6, 18], p1: [0, 9, 20], l0: [0, 0, 12], l1: [0, 1, 9], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.4, () => K.snd.game('whoop')], [1.0, () => K.say(fans[3], 'man', 3, { shout: true })], [2.7, () => { K.snd.game('roar'); A.rig.act('cast'); }], [3.4, () => K.say(A.g, 'kaiju', 3, { node: A.head || A.g, amt: 0.3 })],
        [4.5, () => { K.snd.game('roar'); Bk.rig.act('cast'); }], [5.0, () => { K.snd.fx.bonk(); K.snd.fx.bonk(); }], [6.1, () => K.say(ref, 'man', 8, { vowel: 'e', pitch: 1.5 })], [8.1, () => { K.snd.fx.bell(1); }], [8.6, () => { K.snd.game('whoop'); }],
        [10.4, () => { K.snd.fx.slide(false); }], [10.8, () => { K.snd.game('stomp'); K.snd.game('crunch', true); K.shake(0.9); K.flash(0.2); }], [11.4, () => K.snd.fx.bonk()], [11.7, () => K.say(A.g, 'kaiju', 2, { node: A.head || A.g, slow: 1.4 })],
        [13.2, () => K.say(ref, 'man', 1, { pitch: 1.6 })], [13.7, () => K.say(ref, 'man', 1, { pitch: 1.6 })], [14.2, () => K.say(ref, 'man', 1, { pitch: 1.6 })], [14.7, () => { K.snd.fx.bell(1, 1400); K.snd.game('whoop'); K.say(ref, 'man', 2, { shout: true, pitch: 1.8 }); }],
      ],
      update(t, dt) {
        /* in through the ropes, taunts, the charge, the trip */
        const inA = span(t, 1.6, 3.4), inB = span(t, 3.2, 5.0); if (t < 8.6) { A.g.position.x = -9 + 5.4 * inA; Bk.g.position.x = 9 - 5.4 * inB; A.move = t > 1.6 && t < 3.4 ? 1 : 0.15; Bk.move = t > 3.2 && t < 5 ? 1 : 0.15; }
        else if (t < 10.4) { const k = span(t, 8.6, 10.4, ease.in); A.g.position.x = -3.6 + 2.6 * k; Bk.g.position.x = 3.6 - 2.6 * k; A.move = Bk.move = 1.4; if (A.g.position.x - lastA > 0.6) { step(A, A.g.position.x); lastA = A.g.position.x; } if (lastB - Bk.g.position.x > 0.6 || !lastB) { step(Bk, Bk.g.position.x); lastB = Bk.g.position.x; } }
        else { const k = span(t, 10.4, 10.8, ease.in); A.g.rotation.z = k * -1.45; Bk.g.rotation.z = k * 1.45; A.g.position.x = -1 + k * 0.4; Bk.g.position.x = 1 - k * 0.4; A.g.position.y = Bk.g.position.y = k * 0.35; A.move = Bk.move = 0; }
        if (t > 5 && t < 6 && Math.abs(Math.sin(t * 12)) > 0.9) K.shake(0.15);
        /* the referee: small, very serious; ducks as they fall; counts; then his own arm up */
        ref.rotation.y = t < 6 ? 0 : t < 8.6 ? Math.sin(t * 2) * 0.6 : 0; ref.position.y = 0.1 + (t > 10.2 && t < 10.9 ? -0.1 : 0) + (t > 14.7 ? Math.abs(Math.sin(t * 8)) * 0.12 : 0); if (t > 14.7) K.squash(ref, -0.1);
        for (const p of fans) p.position.y = t > 8.6 && t < 10.4 || t > 14.7 ? Math.abs(Math.sin(t * 10 + p.position.x)) * 0.1 : 0;
        bell.rotation.z = t > 8.1 && t < 9 ? Math.sin(t * 40) * 0.3 : 0;
      } };
  },
};
