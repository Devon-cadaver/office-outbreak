/* Horde Havoc! cinematics: 09 Monday Morning, 10 The Last Lawn Party, 11 The Great Wall of Dead. The game's own people and zombies;
   the wall of dead is one instanced crowd (crowd.js), hundreds of zombies in a single draw; see director.js. */
import * as THREE from 'three';
import { V, rnd, span, ease, clamp, pick, OUTFITS, ZLOOKS } from './kit.js';

const MORNING = [[0, '#6aa8e8'], [0.42, '#b8d8f0'], [0.52, '#fff0d8'], [1, '#5a6a5a']];
const NIGHT = [[0, '#04030a'], [0.3, '#0e0a20'], [0.48, '#2a1a40'], [0.55, '#3a2a4a'], [1, '#0a0e0a']];
const GREEN = [0x8ab86a, 0x9ac87a, 0x7aa85a, 0xa8c890];

/* a walk signal: a post with a lamp whose sign swaps between DON'T WALK and WALK */
function signal(K, x, z, ry = 0) { const g = K.group(x, 0, z); g.rotation.y = ry; K.box(0.08, 1.6, 0.08, 0x3a3a40, 0, 0.8, 0, g); K.box(0.42, 0.42, 0.16, 0x2a2a2e, 0, 1.5, 0, g);
  const no = K.sign(["DON'T", 'WALK'], 0.36, 0.36, { bg: '#1a0808', fg: '#ff4a2a', size: 0.11 }), go = K.sign(['WALK'], 0.36, 0.36, { bg: '#081a10', fg: '#f4fff4', size: 0.13 }); for (const s of [no, go]) { s.position.set(0, 1.5, 0.085); g.add(s); } go.visible = false;
  return { g, set(walk) { no.visible = !walk; go.visible = walk; } }; }

export default {
  /* ---------- 09 MONDAY MORNING: commuters at the crossing with their coffees, grumbling about Monday. One of them is a zombie with a
     briefcase, waiting as patiently as anyone. WALK. Halfway across he bites his neighbour, who bites hers, and so on all the way over.
     At the far side the whole crowd, every one a zombie now, waits politely for the next WALK ---------- */
  monday(K) {
    K.sky(MORNING); K.fog(0xc8d8e8, 26, 110); K.light({ sky: 0xffffff, ground: 0x5a5a5a, hemi: 1.6, sun: 0xfff0d8, sunK: 1.1, at: [-5, 9, 7] });
    K.ground(0x6a6a6a, 240, 240, -0.02); K.town({ cols: 9, rows: 7, seed: 41, rows0: [3], cols0: [4], solid: [[3, 2], [5, 2], [3, 4], [5, 4]] }); /* buildings on all four corners (no park trees in the way) */
    for (let i = 0; i < 7; i++) K.box(0.36, 0.02, 2.4, 0xf2f2f2, -0.85 + i * 0.3, 0.012, 0);
    const sA = signal(K, -1.3, 1.5, 0.3), sB = signal(K, 1.4, -1.6, Math.PI);
    K.clear(2.2, 4.2, -2.4, 1.4); K.clear(-1.9, 1.9, 2.6, 6.8); /* (the tracking shot's path and the opening shot) */
    const N = 7, folk = [], zom = [], DRESS = ['suit', 'pink', 'worker', 'vest', 'hoodie', 'suit', 'plaid']; for (let i = 0; i < N; i++) { const at = V(-0.9 + (i % 4) * 0.32 - (i > 3 ? 0.15 : 0), 0, 1.55 + (i > 3 ? 0.4 : 0)); const h = K.person(DRESS[i], { at }), z = K.zombie({ at, outfit: DRESS[i] }); h.rotation.y = z.rotation.y = Math.PI; z.visible = false; folk.push(h); zom.push(z);
      K.cyl(0.18, 0.3, 0.18, 0xffffff, 0.5, 1.3, 0.3, h); }
    const first = K.zombie({ at: V(0.45, 0, 1.6), outfit: 'suit' }); first.rotation.y = Math.PI; K.box(0.7, 0.5, 0.18, 0x4a2a1a, 0.45, 0.6, 0, first);
    const all = [first, ...zom]; let bitten = 0;
    const cars = [K.car(0xd8423a, V(-9, 0, -0.6)), K.car(0x3f6fd8, V(9, 0, 0.6))]; cars[0].rotation.y = Math.PI / 2; cars[1].rotation.y = -Math.PI / 2;
    return { dur: 18, music: ['march', 15.6], logo: { at: 15.8, style: 'stomp' },
      shots: [
        { at: 0, p0: [1.0, 1.5, 6.2], p1: [0.8, 1.2, 5.0], l0: [-0.2, 0.8, 1.4], fov0: 40 },
        { at: 2.6, p0: [-0.3, 0.75, 3.4], p1: [-0.1, 0.72, 3.0], l0: [-0.3, 0.6, 1.6], fov0: 34 },
        { at: 4.6, p0: [0.8, 0.62, 2.6], l0: [0.45, 0.6, 1.6], fov0: 28 },
        { at: 6.0, p0: [-1.2, 0.5, 2.3], l0: [-1.3, 1.5, 1.5], fov0: 30 },
        { at: 6.8, pos: (t) => V(3.2, 1.0, 0.6 - span(t, 6.8, 13.6) * 2.2), look: (t) => V(0, 0.5, 1.4 - span(t, 6.8, 13.6) * 2.8), fov0: 42 },
        { at: 10.6, p0: [-0.9, 2.6, 4.6], p1: [-0.8, 2.2, 3.8], l0: [0, 0.4, 0], fov0: 46 },
        { at: 13.6, p0: [1.2, 0.7, -3.6], p1: [1.0, 0.6, -3.1], l0: [0.3, 0.6, -1.6], fov0: 38 },
        { at: 15.8, p0: [0.5, 1.6, -5.5], p1: [0.5, 3.2, -9], l0: [0.3, 0.8, -1.2], l1: [0, 1.6, 0], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.4, () => K.say(folk[1], 'man', 3, { vowel: 'u', slow: 1.4 })], [1.4, () => K.say(folk[2], 'woman', 3, { vowel: 'o' })], [2.7, () => K.say(folk[0], 'man', 4, { vowel: 'u' })], [3.8, () => K.say(folk[3], 'old', 2)],
        [4.7, () => K.say(first, 'zombie', 2, { slow: 1.2 })], [5.6, () => K.snd.game('honk')], [6.1, () => { sA.set(true); sB.set(true); }], [6.15, () => K.snd.fx.beep(1500)], [6.5, () => K.snd.fx.beep(1500)], [6.85, () => K.snd.fx.beep(1500)], [7.2, () => K.snd.fx.beep(1500)],
        [6.8, () => { for (const p of [...folk, first]) K.walk(p, 0.8); }],
        ...Array.from({ length: N }, (_, i) => [8.0 + i * 0.6, () => { const h = folk[i], z = zom[i]; z.position.copy(h.position); z.rotation.y = h.rotation.y; h.visible = false; z.visible = true; K.walk(z, 0.6); z.userData.bt = K.t; bitten++; K.snd.game(i % 2 ? 'groan' : 'hurt'); if (i % 3 === 0) K.say(h, 'man', 2, { shout: true, pitch: 1.6 }); }]),
        [10.6, () => { K.snd.game('honk'); K.snd.game('scream'); }], [12.4, () => K.snd.game('honk')],
        [13.7, () => { sA.set(false); sB.set(false); for (const z of all) K.walk(z, 0); }], [14.6, () => K.say(first, 'zombie', 3, { pitch: 1.1, slow: 1.3 })], [15.3, () => { sB.set(true); K.snd.fx.beep(1500); }],
      ],
      update(t, dt) {
        const walking = t > 6.8 && t < 13.7; for (const p of [...folk, ...all]) { if (walking && p.visible) p.position.z -= dt * 0.55; if (p.visible && p.userData.cSp && t > 15.3) p.position.z -= dt * 0.3; }
        if (t > 15.3) for (const z of all) K.walk(z, 0.5);
        for (const z of all) if (z.userData.bt != null) K.squash(z, Math.max(0, 0.22 - (t - z.userData.bt) * 0.6));
        if (t < 6) first.rotation.z = Math.sin(t * 1.3) * 0.04;
        /* traffic: a car each way, stopping at the lights */
        cars[0].position.x = t < 6 ? -9 + span(t, 0, 5.6, ease.out) * 6.6 : t < 13.7 ? -2.4 : -2.4 + (t - 13.7) * 4; cars[0].userData.go = t < 5.6 || t > 13.7 ? 1 : 0;
        cars[1].position.x = t < 6 ? 9 - span(t, 0.6, 5.8, ease.out) * 6.4 : t < 13.7 ? 2.6 : 2.6 - (t - 13.7) * 4; cars[1].userData.go = cars[0].userData.go;
        void bitten;
      } };
  },

  /* ---------- 10 THE LAST LAWN PARTY: a kid sneaks into the cemetery at night with a boombox and presses play. Hands come up out of the
     graves. The dead climb out, and start to dance. A full dance-off round the boombox before he turns round. He screams, then shrugs,
     and joins in: they lift him up and carry him over the crowd ---------- */
  lawn(K) {
    K.sky(NIGHT); K.fog(0x1a1430, 16, 80); K.light({ sky: 0xb8aaf0, ground: 0x283828, hemi: 1.75, sun: 0xc8d4ff, sunK: 0.95, at: [4, 8, 9] });
    K.ground(0x1e2a1a, 240, 240, -0.02); K.town({ cols: 9, rows: 7, seed: 5 });
    const lawn = K.ground(0x2a4a24, 9, 7, 0.005); lawn.position.set(0, 0.005, 12); const stones = [], Z = [];
    for (let i = 0; i < 10; i++) { const x = -3.2 + (i % 5) * 1.6, z = 10.6 + ((i / 5) | 0) * 1.9, s = K.group(x, 0, z); K.box(0.42, 0.55, 0.12, 0x8a8a92, 0, 0.27, 0, s); K.ball(0.42, 0.2, 0.12, 0x8a8a92, 0, 0.55, 0, s); K.box(0.5, 0.02, 0.9, 0x3a2a1a, 0, 0.01, 0.55, s); stones.push(s);
      const z0 = K.zombie({ at: V(x, -0.75, z + 0.55), outfit: pick(OUTFITS), kind: i % 2 ? ZLOOKS[(i >> 1) % ZLOOKS.length] : 'classic' }); z0.rotation.y = rnd(-0.5, 0.5) + (z > 11.5 ? Math.PI : 0); z0.userData.rise = 3.4 + i * 0.28; z0.userData.dance = i % 3; Z.push(z0); }
    const kid = K.person('hoodie', { at: V(0.4, 0, 14.2) }); kid.rotation.y = Math.PI; const box = K.group(0.4, 0.62, 13.6); K.box(0.6, 0.32, 0.16, 0x2a2a2e, 0, 0, 0, box); for (const x of [-0.17, 0.17]) K.cyl(0.18, 0.04, 0.18, 0x888890, x, 0, 0.08, box).rotation.x = Math.PI / 2; K.box(0.06, 0.04, 0.04, 0xff3a3a, 0, 0.12, 0.08, box);
    const rock = K.box(0.9, 0.6, 0.5, 0x5a5a62, 0.4, 0.3, 13.6); void rock; const fx = K.fires(); let up = false;
    return { dur: 18, logo: { at: 15.8, style: 'stomp' }, song: ['everybodys-dead', 316.5, 2.5], /* (the boombox starts the music: Horde Havoc!'s own song) */
      shots: [
        { at: 0, p0: [0.4, 2.2, 19], p1: [0.4, 1.6, 17], l0: [0.2, 0.6, 12.5], fov0: 40 },
        { at: 2.4, p0: [0.9, 0.95, 14.6], l0: [0.4, 0.7, 13.6], fov0: 30 },
        { at: 3.4, p0: [-0.75, 0.48, 12.25], p1: [-0.8, 0.5, 12.0], l0: [-1.6, 0.25, 11.15], fov0: 40 },
        { at: 5.2, p0: [1.8, 1.0, 15.2], p1: [1.2, 1.2, 15.8], l0: [0, 0.4, 11.6], fov0: 48 },
        { at: 8.0, pos: (t) => V(Math.sin(t * 0.5) * 5, 1.1, 12.2 + Math.cos(t * 0.5) * 5), look: () => V(0, 0.4, 12), fov0: 46 },
        { at: 11.6, p0: [0.4, 0.8, 15.6], p1: [0.4, 0.75, 15.2], l0: [0.4, 0.55, 14.2], fov0: 32 },
        { at: 13.2, p0: [-2.8, 1.3, 16.5], p1: [-2.2, 1.6, 17], l0: [0.3, 1.1, 13.4], fov0: 42 },
        { at: 15.8, p0: [0.4, 2, 19], p1: [0.4, 3.6, 23.5], l0: [0.2, 1, 12.5], l1: [0.2, 2, 10], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.4, () => K.say(kid, 'kid', 3, { vowel: 'o' })], [2.5, () => K.snd.game('click')], [3.4, () => K.snd.fx.rumble(1.5, 0.6)], [3.6, () => K.snd.game('groan')],
        [5.3, () => K.snd.game('groan')], [6.4, () => K.say(Z[2], 'zombie', 3, { pitch: 1.2 })], [8.0, () => K.snd.game('groan')], [10.6, () => K.say(Z[6], 'zombie', 4, { pitch: 1.3 })],
        [11.7, () => K.say(kid, 'kid', 4, { shout: true, pitch: 1.5 })], [12.4, () => K.snd.game('scream')], [13.2, () => { K.say(kid, 'kid', 2, { ask: true }); up = true; }], [14.2, () => K.snd.fx.boing()], [15.2, () => K.snd.game('groan')],
      ],
      update(t, dt) {
        const beat = Math.sin(t * Math.PI * 2.5), hop = Math.abs(Math.sin(t * Math.PI * 2.5)); box.scale.setScalar(t > 2.5 ? 1 + hop * 0.06 : 1);
        kid.position.y = t > 2.5 && t < 11.6 ? hop * 0.06 : 0; kid.rotation.y = t < 11.6 ? Math.PI + Math.sin(t * 2.5) * 0.4 : 0; if (t > 2.5 && t < 11.6) kid.rotation.z = beat * 0.12;
        for (const z of Z) { const u = z.userData; const r = clamp((t - u.rise) / 1.4); z.position.y = -0.75 + ease.out(r) * 0.75; if (r > 0 && r < 1 && Math.random() < dt * 6) fx.puff('dust', V(z.position.x, 0.05, z.position.z), 0.6);
          if (r >= 1 && t > 6.5) { const d = u.dance; z.position.y = hop * 0.08; z.rotation.z = d === 0 ? beat * 0.25 : 0; z.rotation.y = d === 1 ? Math.sin(t * 3) * 1.2 : z.rotation.y; if (d === 2) K.squash(z, hop * 0.15); }
          if (t > 13.2 && t < 15.8) { z.position.x += (kid.position.x - z.position.x) * dt * 0.6; z.position.z += (14 - z.position.z) * dt * 0.6; } }
        if (up) { const k = span(t, 13.6, 14.4, ease.back); kid.position.set(0.4 + Math.sin(t * 2) * 0.3 * k, 0.75 * k + hop * 0.05, 14.2); kid.rotation.set(-1.2 * k, Math.PI, Math.sin(t * 4) * 0.2); }
      } };
  },

  /* ---------- 11 THE GREAT WALL OF DEAD: main street at lunchtime; a man reads his paper on a bench, people stroll by. A rumble; dust
     at the far end of the street. Then the wall: hundreds of zombies of every kind (Horde Havoc!'s own looks), packed kerb to kerb
     and piled two and three high at the front, pouring down the street. Everyone runs. The flood parts round the bench. He turns the
     page. A zombie steps out of the crowd, sits down beside him and reads over his shoulder. (Rebuilt Dec 14: every zombie stands on
     the street or on the ones beneath it, none in the air) ---------- */
  wall(K) {
    K.sky(MORNING); K.fog(0xd0d8e0, 24, 100); K.light({ sky: 0xffffff, ground: 0x4a4a3a, hemi: 1.5, sun: 0xfff0d8, sunK: 1.1, at: [-4, 10, 6] });
    K.ground(0x5a7a3a, 240, 240, -0.02); K.town({ cols: 11, rows: 7, seed: 88, cols0: [5], rows0: [3], solid: [[4, 1], [4, 2], [4, 4], [4, 5], [6, 1], [6, 2], [6, 4], [6, 5]] }); /* main street: the avenue at x 0, z -7.5 to 7.5, buildings both sides, one cross street at z 0 */
    K.clear(0.45, 1.65, 1.2, 6.2); K.clear(-1.65, -0.45, 0.2, 2.8); K.clear(-1.0, 1.0, 3.4, 7.6); /* (the bench's stretch of pavement and the camera spots) */
    const SW = 0.1, BZ = 2.9; /* pavement height; the bench's place along the street */
    const bench = K.group(1.22, SW, BZ); bench.rotation.y = -Math.PI / 2; /* on the east pavement, facing the street */
    K.box(1.1, 0.06, 0.36, 0x8a5a2a, 0, 0.3, 0, bench); K.box(1.1, 0.28, 0.05, 0x8a5a2a, 0, 0.5, -0.16, bench); for (const x of [-0.5, 0.5]) K.box(0.05, 0.3, 0.3, 0x333338, x, 0.15, 0, bench);
    const man = K.person('suit', { at: V(1.25, SW + 0.33 - 0.27, BZ - 0.22) }); man.rotation.y = -Math.PI / 2; K.sit(man); /* (hips on the seat) */
    /* his newspaper: two pages open at reading height, a headline on the front */
    const paper = K.group(0, 1.75, 0.62, man); for (const sd of [-1, 1]) { const pg = K.sign(sd < 0 ? ['DAILY', 'NEWS'] : ['ALL', 'QUIET'], 0.62, 0.82, { bg: '#ecebe2', fg: '#22222a', size: 0.16, double: true }); pg.position.set(sd * 0.3, 0, 0); pg.rotation.y = sd * 0.25; paper.add(pg); }
    const pal = K.zombie({ at: V(0.2, 0, BZ + 0.3), kind: 'classic', outfit: 'plaid' }); pal.visible = false;
    const folk = [[-1.2, -1.5], [-1.2, -3.4], [-1.25, 0.4], [1.2, -2.2], [1.2, -4.6], [1.25, 0.2], [-1.2, -5.8]].map(([x, z], i) => { const p = K.person(undefined, { at: V(x, SW, z), sp: 0.4 }); p.rotation.y = i % 2 ? 0 : Math.PI; p.userData.dir = i % 2 ? 1 : -1; return p; });
    /* the wall: every zombie has a slot in the flood: across the street, how far behind the front, and its layer (0 on the street,
       1 and 2 climbing over the ones beneath, only near the front where the pile is) */
    const slots = [], D = K.rm ? 7 : 11; for (let d = 0; d < D; d += 0.33) for (let x = -1.38; x <= 1.39; x += 0.3) slots.push({ x: x + rnd(-0.06, 0.06), d: d + rnd(-0.1, 0.12), lay: 0 });
    for (let d = 0.45; d < 4.4; d += 0.36) for (let x = -1.2; x <= 1.21; x += 0.32) if (Math.random() < 0.78) slots.push({ x: x + rnd(-0.07, 0.07), d: d + rnd(-0.08, 0.08), lay: 1 });
    for (let d = 0.9; d < 2.9; d += 0.4) for (let x = -1.0; x <= 1.01; x += 0.34) if (Math.random() < 0.6) slots.push({ x: x + rnd(-0.07, 0.07), d: d + rnd(-0.08, 0.08), lay: 2 });
    const H = K.horde(slots.length), wave = H.all; wave.forEach((o, i) => { const s = slots[i]; o.userData.slot = s; o.userData.lean = s.lay ? rnd(0.7, 1.15) : rnd(0.05, 0.3); o.userData.yaw = rnd(-0.25, 0.25); o.userData.bob = Math.random() * 6; });
    const fx = K.fires(); let front = -8.6;
    return { dur: 16, music: ['drama', 14.2], logo: { at: 14.4, style: 'rise' },
      shots: [
        { at: 0, p0: [-0.45, 0.5, 4.3], p1: [-0.35, 0.48, 3.9], l0: [1.15, 0.45, BZ - 0.15], fov0: 40 },
        { at: 2.8, p0: [0.25, 0.32, 4.6], l0: [0, 0.7, -7], l1: [0, 0.9, -8], fov0: 44 },
        { at: 4.4, p0: [0.15, 0.5, 6.8], l0: [0, 0.55, -7.2], l1: [0, 0.6, -6], fov0: 22 },
        { at: 6.2, p0: [-0.75, 0.42, 6.9], p1: [-0.8, 0.45, 6.3], l0: [0, 0.6, -3], fov0: 46 },
        { at: 8.4, p0: [-1.25, 0.42, 1.9], p1: [-1.22, 0.44, 2.3], l0: [0.4, 0.5, -3], l1: [0.5, 0.45, -1], fov0: 48 },
        { at: 10.2, p0: [1.32, 0.5, 4.9], p1: [1.3, 0.48, 4.5], l0: [1.1, 0.45, BZ - 0.1], fov0: 40 },
        { at: 12.8, p0: [1.05, 1.35, 6.4], p1: [1.0, 1.5, 6.9], l0: [0.7, 0.3, 2.4], fov0: 42 },
        { at: 14.4, p0: [0.6, 2, 7.4], p1: [0.2, 5.4, 10.2], l0: [0.4, 0.3, 1.5], l1: [0, 0, -4], fov0: 46, e: 'out' },
      ],
      ev: [
        [0.5, () => K.snd.fx.tick()], [1.6, () => K.say(man, 'old', 2, { vowel: 'u' })], [2.8, () => { K.snd.fx.rumble(3, 1); K.shake(0.3); for (let i = 0; i < 6; i++) fx.puff('dust', V(rnd(-1.4, 1.4), 0.4, -7.4), 2.2); }],
        [3.6, () => { K.snd.game('groan'); for (const p of folk) { K.walk(p, 0); p.rotation.y = Math.PI; } }],
        [4.2, () => { K.snd.fx.rumble(4, 1.2); K.snd.game('groan'); K.shake(0.5); }], [6.2, () => K.say(folk[2], 'woman', 3, { shout: true, pitch: 1.5 })], [6.5, () => { for (const p of folk) { K.walk(p, 2); p.rotation.y = 0; } K.snd.game('scream'); }],
        [8.0, () => K.snd.game('groan')], [9.4, () => { K.snd.game('groan'); K.shake(0.4); }], [11.1, () => { K.snd.fx.tick(); K.say(man, 'old', 2, { slow: 1.5 }); }],
        [11.5, () => { pal.visible = true; K.walk(pal, 0.6); }], [12.25, () => { K.walk(pal, 0); K.sit(pal); pal.position.set(1.25, SW + 0.33 - 0.27, BZ + 0.3); pal.rotation.y = -Math.PI / 2 - 0.35; K.rebase(pal); K.squash(pal, 0.25); K.snd.fx.boing(0.6); }], [12.9, () => K.say(pal, 'zombie', 2, { ask: true })],
      ],
      update(t, dt) {
        front = t < 4.0 ? -8.6 : -8.6 + (t - 4.0) * 1.65;
        for (const o of wave) { const u = o.userData, s = u.slot; let z = front - s.d, x = s.x;
          if (z < -7.55 || z > 8.4) { o.scale.setScalar(0); continue; } /* (still behind the town's far edge, or gone past the end of the street) */
          if (z > BZ - 1.1 && z < 5.4 && x > 0.62) x = 0.62 - (x - 0.62) * 0.4; /* round the bench and the camera, not over them */
          const kerb = Math.abs(x) > 0.9 ? SW : 0, pile = s.lay ? Math.min(1, (s.d - 0.3) / 0.6, (4.6 - s.d) / 1.2) : 1; /* the pile thins out at its ends: the ones on top step down */
          o.scale.setScalar(0.3); o.position.set(x, kerb + s.lay * 0.36 * Math.max(0, pile) + (s.lay ? Math.abs(Math.sin(t * 5 + u.bob)) * 0.03 : 0), z);
          o.rotation.set(u.lean * (s.lay ? Math.max(0.35, pile) : 1), u.yaw, s.lay ? Math.sin(t * 3 + u.bob) * 0.2 : 0); u.phase += dt * (s.lay ? 4 : 7); u.sp = s.lay ? 0.4 : 1.1; }
        H.sync();
        for (const p of folk) if (p.userData.cSp > 1) p.position.z += dt * 2.2;
        man.rotation.y = -Math.PI / 2 + (t > 2.8 && t < 4.4 ? -0.6 : 0) + (t > 11.1 && t < 11.5 ? 0.2 : 0);
        if (t > 11.5 && t < 12.25) { pal.position.x = 0.2 + span(t, 11.5, 12.25) * 1.0; pal.position.z = BZ + 0.3; pal.rotation.y = Math.PI / 2 - 0.4; }
        if (t > 12.25) { pal.rotation.y = -Math.PI / 2 - 0.35 + Math.sin(t * 1.5) * 0.05; }
      } };
  },
};
