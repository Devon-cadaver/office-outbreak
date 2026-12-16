/* Beam 'Em Up!'s films: 04 We Come in Pieces, 05 Take Me to Your Leader, 06 The Cow Incident. The game's own saucer and tractor
   beam, its pilot (the little green aliens); see director.js. */
import { V, rnd, span, ease, clamp } from './kit.js';

const DAY = [[0, '#5a9ae0'], [0.45, '#a8d0f0'], [0.55, '#f0f4f0'], [1, '#6a7a5a']];
const NIGHT = [[0, '#02030a'], [0.3, '#0a0e24'], [0.48, '#1a2a4a'], [0.54, '#2a3a50'], [1, '#081008']];

/* lift something up a beam: spiralling, spinning, shrinking into the ship */
function lift(L, o, t0, d, ship) { L.push({ o, t0, d, p: o.position.clone(), s: o.scale.clone(), ship, a: Math.random() * 6 }); }
function liftTick(L, t) { for (const it of L) { const k = clamp((t - it.t0) / it.d); if (k <= 0) continue; const sp = it.ship.position, e = ease.in(k), r = (1 - e) * 0.5;
  it.o.position.set(it.p.x + (sp.x - it.p.x) * e + Math.cos(it.a + t * 3) * r, it.p.y + (sp.y - 0.3 - it.p.y) * e, it.p.z + (sp.z - it.p.z) * e + Math.sin(it.a + t * 3) * r); it.o.rotation.y += 0.05; it.o.rotation.z = Math.sin(t * 3 + it.a) * 0.3 * k;
  it.o.scale.copy(it.s).multiplyScalar(Math.max(0.001, 1 - Math.max(0, k - 0.75) * 4)); if (k >= 1) it.o.visible = false; } }

export default {
  /* ---------- 04 WE COME IN PIECES (re-shot Dec 14, Sean's second brief: seen from above at the games' own angle, the camera turning a
     little from shot to shot; a tidy set; the saucer arrives playing its own radio). A welcome ceremony on the lawn of the town park:
     the banner, the red carpet, a podium and a microphone, the army in two blocks with a tank each side and its general, the townsfolk
     behind a rope (the lawn mown and cleared, no cloud shadows). A thumping comes over the rooftops: the saucer, bouncing to Beam Beam Baby (the radio's song from its start, heard muffled from far
     off and opening up as it comes; the ship, its pilot and its lights keep the beat, measured from the recording: 0.70 s a beat).
     The tractor beam opens and green smoke pours out with the ambassador (the games' own Alien); it floats down, walks the carpet to
     the microphone: "ACK ACK." Cheers. In the front row someone lets a white dove go (the film turns the song right down:
     the music drops out). The alien looks up: "ACK ACK, ACK!", zaps it to feathers as the song comes back in, then blasts the general
     and the soldiers; the tanks fire back off the saucer's shield, it runs back up the beam, the saucer turns its ray on the tanks,
     and more saucers come down over the town. Seen through Camera & Effects' HORROR look ---------- */
  pieces(K) {
    K.sky(DAY); K.fog(0xb8c8d0, 90, 260); K.light({ sky: 0xfff4e0, ground: 0x4a5a3a, hemi: 1.9, sun: 0xfff0d0, sunK: 1.5, at: [8, 14, 10] });
    K.ground(0x33503a, 400, 400, -0.5); const cells = []; for (let y = 4; y <= 7; y++) for (let x = 5; x <= 9; x++) cells.push([x, y]);
    const city = K.town({ cols: 15, rows: 11, seed: 19, open: cells }); const fx = K.fires(); if (city.detail && city.detail.sky) city.detail.sky(false, false); /* (no cloud shadows drifting over the ceremony) */
    for (const p of city.props) if (Math.abs(p.x) < 7.4 && p.z > -4.4 && p.z < 7.4 && !(p.kind === 'tree' && p.z < -1 && Math.abs(p.x) > 4)) p.g.visible = false; /* the park's lawn is cleared for the ceremony (a tree each side of the banner stays) */
    K.clear(-7.45, 7.45, -4.45, 7.45); /* and mown: no tufts of long grass */
    const SZ = -1.6, PZ = 2.3, GREEN = [0x8dff3a, 0x2a8a1a], BEAT0 = 4.4, BEAT = 0.6977; /* where the saucer sets down; the podium; the song (from its start): a beat in it, and how long a beat is (measured from the recording) */
    const face = (o, x, z) => { o.rotation.y = Math.atan2(x - o.position.x, z - o.position.z); return o; };
    /* the set */
    K.box(0.9, 0.02, 3.5, 0xb81c26, 0, 0.02, 0.05); const pod = K.group(0, 0, PZ); K.box(0.42, 0.36, 0.26, 0x6a4a2a, 0, 0.18, 0, pod); K.box(0.48, 0.03, 0.34, 0x8a6a3a, 0, 0.375, 0, pod); K.cyl(0.012, 0.16, 0.012, 0x333333, 0, 0.47, -0.08, pod); K.ball(0.035, 0.045, 0.035, 0x222222, 0, 0.56, -0.1, pod);
    const seal = K.sign(['WELCOME'], 0.36, 0.16, { bg: '#1a2a6a', fg: '#ffd24a', size: 0.07 }); seal.position.set(0, 0.2, 0.135); pod.add(seal);
    const banner = K.sign(['WELCOME, VISITORS!'], 3.8, 0.56, { bg: '#ffd24a', fg: '#a8180a', size: 0.34, double: true }); banner.position.set(0, 2.3, -4.1); K.scene.add(banner); for (const x of [-1.95, 1.95]) K.box(0.06, 2.6, 0.06, 0x555560, x, 1.3, -4.1);
    for (const x of [-2.3, 2.3]) { K.box(0.03, 1.1, 0.03, 0x777780, x, 0.55, PZ - 0.6); K.box(0.34, 0.2, 0.01, 0x2a4ac8, x + 0.18, 1.0, PZ - 0.6); K.box(0.34, 0.07, 0.012, 0xd8282a, x + 0.18, 0.95, PZ - 0.6); }
    K.box(7.6, 0.03, 0.03, 0xd8282a, 0, 0.5, 4.6); for (const x of [-3.8, -1.27, 1.27, 3.8]) K.box(0.05, 0.5, 0.05, 0xc8c8c8, x, 0.25, 4.6); /* the crowd's rope */
    /* the army: the general, a block of soldiers each side, a tank each side */
    const general = face(K.soldier({ at: V(1.3, 0, 3.2) }), 0, PZ - 1); general.scale.setScalar(0.32); K.ball(0.12, 0.06, 0.12, 0xd8b030, 0, 2.45, 0, general);
    const troops = []; for (const sd of [1, -1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) troops.push(face(K.soldier({ at: V(sd * (2.75 + i * 0.55), 0, 2.9 + r * 0.6) }), 0, SZ));
    const tanks = [-1, 1].map((sd) => K.tank({ at: V(sd * 6.1, 0, 0.4) })); for (const tk of tanks) face(tk, 0, SZ);
    /* the townsfolk, and the one with the dove */
    const folk = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { if (r === 0 && i === 4) continue; folk.push(face(K.person(undefined, { at: V(-3.15 + i * 0.9 + rnd(-0.08, 0.08), 0, 5.1 + r * 0.7 + rnd(-0.06, 0.06)) }), 0, PZ)); }
    const hippie = face(K.person('pink', { at: V(0.45, 0, 5.05) }), 0, PZ); K.ball(0.5, 0.18, 0.5, 0xff8ad8, 0, 2.55, 0, hippie); folk.push(hippie);
    const dove = K.dove(); dove.scale.setScalar(0.7); dove.userData.flap = 0;
    for (const p of [...folk, ...troops]) K.pose(p, (u) => { if (u.head && K.t > 2.9 && K.t < 6.5) u.head.rotation.x = -0.5; }); /* everyone looks up as it comes over */
    /* the saucer (in a rig that bounces and rocks to the beat while the ship itself spins), its shadow, its beam, the ambassador */
    const rig = K.group(14, 10, -20); rig.scale.setScalar(0.62); const ship = K.ship({ s: 1 }); rig.add(ship); const B = K.beam(rig, { R: 0.55 }), shield = ship.userData.shield;
    const shadow = K.cyl(1, 0.01, 1, K.mat(0x000000, { basic: true, op: 0.3 }), 0, 0.045, 0);
    const amb = K.alien({ at: V(0, 0, SZ), s: 0.3 }); amb.visible = false; const tip = V(); let aimA = 0, aimY = 0, nod = 0;
    K.pose(amb, (u) => { if (aimA) { u.armR.rotation.x = aimA; u.armR.rotation.z = -0.15; } if (u.head) u.head.rotation.x = aimY + nod; });
    K.pose(general, (u) => { if (u.head && K.t > 2.9 && K.t < 6.5) u.head.rotation.x = -0.5; if (K.t > 11.0 && K.t < 12.6) { u.armR.rotation.x = -2.5; u.armR.rotation.z = -0.5; } });
    const gun = () => { amb.updateMatrixWorld(true); return amb.userData.armR.localToWorld(tip.set(0, -0.82, 0.1)); };
    const notes = [0, 1, 2, 3, 4, 5].map((i) => { const o = K.sign([i % 2 ? '♫' : '♪'], 0.6, 0.6, { clear: true, bg: 'rgba(0,0,0,0)', fg: i % 3 ? '#c8ff7a' : '#ff8ae8', size: 0.5 }); o.material.depthWrite = false; o.visible = false; K.scene.add(o); return { o, t0: -9, v: V() }; });
    /* the war: more saucers over the town */
    const fleet = [[-8, 5.5, -8], [7, 6, -6], [1, 7, -11], [-9.5, 6.2, 4], [9.5, 5.6, 6]].map(([x, y, z]) => { const s = K.ship({ s: 0.62 }); s.position.set(x * 3, y + 18, z - 14); s.userData.to = V(x, y, z); s.visible = false; return s; });
    const fly = [], feathers = [], targets = city.blds.slice().sort(() => Math.random() - 0.5);
    const blast = (o, dir) => { fly.push({ o, t0: K.t, v: V(dir * rnd(1.2, 2.2), rnd(3.2, 4.4), rnd(0.6, 1.8)), s: V(rnd(-9, 9), rnd(-6, 6), rnd(-9, 9)) }); K.walk(o, 0); fx.puff('dust', o.position.clone().add(V(0, 0.3, 0)), 0.9); K.flash(0.12); };
    const smoke = (x, y, z, r, n, size, life = 2.4) => fx.fog(V(x, y, z), r, { c: GREEN, n, size, life, a: 0.85 });
    const LAND = V(0, 1.5, SZ), L2 = V(), P2 = V();
    const iso = (x, y, z, yaw, el, d) => { const a = yaw * Math.PI / 180, e = el * Math.PI / 180; return [x + Math.sin(a) * Math.cos(e) * d, y + Math.sin(e) * d, z + Math.cos(a) * Math.cos(e) * d]; }; /* a camera above a point, like the games': which way round, how steep, how far */
    const sh = (at, a, ca, b, cb, fov, x) => ({ at, l0: a, p0: iso(...a, ...ca), l1: b || a, p1: iso(...(b || a), ...(cb || ca)), fov0: fov, ...x });
    let ampT = -1, warI = 0, nextWar = 0, sT = 0, beatI = -1, mOn = 1, ni = 0, puffT = 0, acks = [];
    return { dur: 26, logo: { at: 23.4, style: 'beam' }, post: 'horror', song: 'beam-beam-baby',
      subs: [[9.8, 1.5, '"ACK ACK."'], [13.1, 1.4, '"ACK ACK, ACK!"']],
      shots: [
        sh(0, [0, 0.4, 1.2], [45, 41, 30], [0, 0.4, 1.0], [38, 43, 25], 26),
        { at: 2.6, fov0: 28, pos: (tt, q) => { const r = rig.position; L2.set(r.x * 0.5, r.y * 0.5 + 0.5, (r.z + SZ) * 0.5); return P2.set(...iso(L2.x, L2.y, L2.z, -26 + 10 * q, 30, 15 + r.distanceTo(LAND) * 0.8)); }, look: () => L2 }, /* (follows the saucer in) */
        sh(5.2, [0, 1.0, -0.6], [-32, 34, 15], [0, 1.0, -0.6], [-24, 36, 13.5], 28),
        sh(6.6, [0, 0.85, SZ + 0.3], [26, 22, 8.4], [0, 0.7, SZ + 0.4], [36, 25, 7.4], 28),
        sh(8.4, [0, 0.45, SZ + 0.8], [52, 38, 6.2], [0, 0.45, PZ - 0.4], [44, 36, 5.6], 26),
        sh(9.6, [0, 0.52, PZ - 0.3], [16, 27, 4.4], [0, 0.52, PZ - 0.3], [8, 29, 3.8], 24),
        sh(11.4, [0.45, 0.5, 5.0], [200, 34, 7.5], [0.45, 0.6, 4.8], [192, 36, 7], 26),
        sh(12.3, [0.3, 0.9, 3.7], [78, 30, 9], [0.25, 1.0, 3.4], [70, 32, 8.5], 26),
        sh(13.2, [0, 0.55, PZ - 0.35], [22, 26, 5.0], [0, 0.6, PZ - 0.3], [26, 28, 4.3], 24),
        sh(14.4, [0.2, 0.95, 2.9], [64, 30, 8], [0.2, 0.9, 2.9], [60, 31, 7.6], 26),
        sh(15.0, [0, 0.5, 3.0], [40, 44, 21], [0, 0.5, 3.0], [48, 46, 19], 27),
        sh(16.4, [0, 1.2, -0.6], [-42, 30, 17], [0, 1.2, -0.6], [-36, 32, 16], 28),
        sh(17.5, [0, 0.9, SZ + 0.7], [30, 36, 10], [0, 1.1, SZ + 0.4], [24, 38, 9.5], 28),
        sh(18.7, [0, 2, 0], [45, 40, 29], [0, 2, 0], [45, 41, 33], 27),
        sh(20.6, [0, 2, -1], [45, 42, 36], [0, 2, -1], [54, 44, 40], 28),
        sh(23.4, [0, 3, -1], [54, 44, 40], [0, 3, -1], [58, 46, 46], 28, { e: 'out' }),
      ],
      ev: [
        [0.3, () => K.say(folk[2], 'woman', 3, { vowel: 'o' })], [1.2, () => K.say(general, 'man', 3, { vowel: 'a', pitch: 0.9 })], [2.7, () => { K.snd.game('whoop'); K.say(folk[6], 'man', 2, { vowel: 'o', ask: true }); }],
        [6.6, () => { B.on = true; K.snd.game('ray'); amb.visible = true; smoke(0, 0.1, SZ, 1.3, 26, 1.0, 3.6); for (let y = 0.3; y < 1.4; y += 0.25) smoke(0, y, SZ, 0.25, 3, 0.5); }],
        [7.6, () => K.snd.fx.cough(2, 0.5)], [8.4, () => { B.on = false; K.walk(amb, 0.6); }], [8.8, () => K.snd.fx.cough(2, 0.6, 1.4)], [9.5, () => K.walk(amb, 0)],
        [9.8, () => { K.say(amb, 'alien', 2, { slow: 1.8, vol: 1.5 }); acks = amb.userData.talk.syl.map((s) => s[0]); }],
        [11.0, () => { K.snd.game('whoop'); for (const p of folk) p.userData.cheer = 1; }], [11.2, () => K.say(folk[5], 'man', 2, { shout: true })],
        [11.6, () => { dove.userData.flap = 7; K.snd.game('flap'); K.say(hippie, 'woman', 3, { vowel: 'aa', pitch: 1.2 }); }], [12.4, () => K.snd.game('flap')],
        [12.7, () => { for (const p of folk) p.userData.cheer = 0; K.snd.fx.beep(1600, 0.08); }],
        [13.15, () => { K.say(amb, 'alien', 3, { slow: 1.6, vol: 1.7, shout: true }); acks = amb.userData.talk.syl.map((s) => s[0]); }],
        [14.5, () => { const at = dove.getWorldPosition(V()); K.ray(gun(), at, 0x7dff3a, 0.35, 0.05); K.snd.game('laser'); dove.visible = false; for (let i = 0; i < 18; i++) { const f = K.box(0.06, 0.006, 0.1, 0xffffff, at.x, at.y, at.z); feathers.push({ o: f, v: V(rnd(-1, 1), rnd(0, 1.4), rnd(-1, 1)), s: rnd(-6, 6) }); } fx.puff('dust', at, 0.7); K.snd.game('pop'); K.shake(0.5); }],
        [14.7, () => K.say(folk[1], 'woman', 2, { ask: true, pitch: 1.2 })],
        [14.95, () => { K.ray(gun(), general.position.clone().add(V(0, 0.4, 0)), 0x7dff3a, 0.3); K.snd.game('laser'); blast(general, 1); K.snd.game('scream'); }],
        ...troops.map((s, i) => [15.1 + i * 0.085, () => { K.ray(i % 3 ? gun() : rig.position.clone().add(V(0, -0.2, 0)), s.position.clone().add(V(0, 0.35, 0)), 0x7dff3a, 0.25); if (i % 2 === 0) K.snd.game('laser'); blast(s, Math.sign(s.position.x) * 0.8); }]),
        [15.0, () => { for (const p of folk) { p.userData.run = 1; p.rotation.y = Math.atan2(p.position.x, p.position.z - PZ + 1.5) + rnd(-0.5, 0.5); K.walk(p, 2); } K.snd.game('scream'); }], [15.6, () => K.say(folk[3], 'man', 3, { shout: true, pitch: 1.6 })],
        ...tanks.map((tk, i) => [16.45 + i * 0.5, () => { const at = rig.position.clone().add(V(Math.sign(tk.position.x) * 0.7, 0.1, 0.3)); K.ray(tk.position.clone().add(V(0, 0.55, 0)), at, 0xffd24a, 0.14, 0.05); K.snd.game('boom'); shield.visible = true; fx.explode(at, 1.3); K.shake(0.9); }]),
        [16.6, () => { ampT = K.t; K.walk(amb, 2.5); aimA = 0; }], [17.5, () => { shield.visible = false; }],
        [17.6, () => { B.on = true; K.snd.game('ray'); K.walk(amb, 0); smoke(0, 0.1, SZ, 0.8, 6, 0.6); }], [18.5, () => { B.on = false; amb.visible = false; }],
        [18.8, () => { for (const s of fleet) s.visible = true; K.snd.game('whoop'); }],
        ...tanks.map((tk, i) => [19.3 + i * 0.5, () => { K.ray(rig.position.clone().add(V(0, -0.2, 0)), tk.position.clone().add(V(0, 0.4, 0)), 0x7dff3a, 0.35, 0.08); K.snd.game('laser'); fx.explode(tk.position.clone().add(V(0, 0.4, 0)), 2.4); fx.ignite(tk.position.clone(), 0.6, 2.4); K.snd.game('boom'); K.shake(1.2); tk.userData.hit = K.t; }]),
      ],
      update(t, dt) {
        /* the song's own clock (the film's, pulled toward the recording's when it is playing), and its beat */
        sT += dt; { const cur = K.snd ? K.snd.songT : -1; if (cur > 0) { const d = cur - sT; if (Math.abs(d) > 0.5) sT = cur; else sT += d * Math.min(1, dt * 5); } }
        const beat = (sT - BEAT0) / BEAT, bi = Math.floor(beat), hop = Math.abs(Math.sin(Math.PI * beat)), hit = Math.exp(-(beat - bi) * 4);
        mOn += ((t > 11.75 && t < 14.45 ? 0 : 1) - mOn) * Math.min(1, dt * 7); /* (the song's break: everything stops bouncing) */
        /* how the song is heard: a thump from far off, opening up as the saucer comes, full when the beam opens; under the speech; back in for the war */
        if (K.snd && K.snd.songTone) { if (t < 2.6) K.snd.songTone(220 * Math.pow(2, t / 2.6), 0.9, t < 0.1 ? 0.01 : 0.2); else if (t < 6.6) K.snd.songTone(440 * Math.pow(5, span(t, 2.6, 6.6, ease.lin)), 0.95, 0.2); else if (t < 9.5) K.snd.songTone(20000, 1, 0.08); else if (t < 11.7) K.snd.songTone(5000, 0.5, 0.25); else if (t < 14.45) K.snd.songTone(5000, 0.12, 0.06); else if (t < 23.4) K.snd.songTone(20000, 1.15, 0.03); else K.snd.songTone(20000, 1, 0.5); } /* (and as it will be on the menu, by the logo) */
        /* the saucer: over the rooftops, a hover over the carpet's end, up again for the war; bouncing and rocking on the beat */
        const k = span(t, 2.4, 5.4, ease.out), up = span(t, 18.6, 20.0, ease.io), amp = (0.16 + 0.3 * (1 - k)) * mOn;
        rig.position.set(14 * (1 - k), 1.5 + 8.5 * (1 - k) + up * 3.2 + hop * amp + (1 - mOn) * Math.sin(t * 1.6) * 0.04, SZ - 18.4 * (1 - k)); rig.rotation.z = Math.sin(Math.PI * beat) * 0.09 * mOn; rig.rotation.x = Math.cos(Math.PI * beat) * 0.04 * mOn;
        ship.userData.pilot.position.y = 0.44 + hop * 0.07 * mOn; if (ship.userData.pods) ship.userData.pods.scale.setScalar(1 + hit * 0.3 * mOn);
        shadow.position.set(rig.position.x, 0.045, rig.position.z); shadow.scale.set(1.75 * (1 + rig.position.y * 0.05), 0.01, 1.75 * (1 + rig.position.y * 0.05)); shadow.visible = t > 2.4;
        if (bi !== beatI) { beatI = bi; if (mOn > 0.5 && t > 2.6 && t < 20) { if (rig.position.y < 2.4) fx.shock(V(rig.position.x, 0, rig.position.z), 1.5, bi % 2 ? 0xb6ff5a : 0xff8ae8, 0.4); const N = notes[ni++ % notes.length]; N.t0 = t; N.o.visible = true; N.o.position.copy(rig.position).add(V(rnd(-0.6, 0.6), 0.5, rnd(-0.3, 0.3))); N.v.set(rnd(-0.5, 0.5), rnd(0.9, 1.4), rnd(-0.3, 0.3)); } }
        for (const N of notes) if (N.o.visible) { const a = t - N.t0; if (a > 1.5) { N.o.visible = false; continue; } N.o.position.addScaledVector(N.v, dt); N.o.quaternion.copy(K.cam.quaternion); N.o.rotateZ(Math.sin(a * 6) * 0.3); N.o.material.opacity = 1 - a / 1.5; N.o.scale.setScalar(0.7 + a * 0.5); }
        /* the ambassador: down the beam in its smoke, along the carpet to the microphone; back again at the double */
        if (t >= 6.6 && t < 8.4) { amb.position.set(0, (1 - span(t, 6.7, 8.3, ease.out)) * 1.2, SZ); amb.rotation.y = Math.sin(t * 2) * 0.4; }
        else if (t >= 8.4 && t < 9.5) { amb.position.set(0, 0, SZ + span(t, 8.4, 9.5, ease.lin) * (PZ - 0.35 - SZ)); amb.rotation.y = 0; }
        else if (t >= 9.5 && t < 16.6) { amb.position.set(0, 0, PZ - 0.35); }
        nod = t > 8.4 && t < 16.6 ? Math.sin(Math.PI * beat * 2) * 0.1 * mOn : 0;
        if (t >= 9.5 && t < 12.9) amb.rotation.y = Math.sin(t * 0.9) * 0.12;
        if (t >= 12.9 && t < 14.9) { aimY = -0.5 * span(t, 12.9, 13.15); aimA = -2.5 * span(t, 14.15, 14.45); amb.rotation.y = 0.1; }
        if (t >= 14.9 && t < 16.6) { aimY = 0; aimA = -1.5; amb.rotation.y = 0.95 - 1.9 * span(t, 14.9, 16.5, ease.lin); }
        if (ampT >= 0 && t < 18.5) { const q = span(t, ampT, ampT + 1.0, ease.lin); amb.rotation.y = Math.PI; amb.position.set(0, t > 17.6 ? span(t, 17.6, 18.5, ease.in) * 1.5 : 0, PZ - 0.35 - q * (PZ - 0.35 - SZ)); if (t > 17.6) amb.scale.setScalar(0.3 * (1 - span(t, 18.1, 18.5) * 0.9)); }
        /* its green smoke: pouring down the beam, trailing behind it, a puff with every ACK, wisps from the saucer */
        if (t > puffT) { puffT = t + 0.13; const a = amb.position;
          if (t > 6.6 && t < 8.4) { smoke(0, a.y + 0.5, SZ, 0.3, 3, 0.5); if (Math.random() < 0.6) smoke(0, 0.1, SZ, 1.1, 3, 0.8, 3); }
          else if (amb.visible && ((t >= 8.4 && t < 9.6) || (t > 16.6 && t < 18.4))) smoke(a.x, a.y + 0.4, a.z - Math.cos(amb.rotation.y) * 0.15, 0.12, 2, 0.36, 1.8);
          if (t > 5.4 && t < 18.6 && Math.random() < 0.3) { const g = Math.random() * 6.28; smoke(rig.position.x + Math.cos(g) * 0.5, rig.position.y - 0.1, rig.position.z + Math.sin(g) * 0.5, 0.1, 1, 0.3, 1.8); } }
        while (acks.length && t >= acks[0]) { acks.shift(); smoke(0, 0.6, PZ - 0.2, 0.06, 2, 0.2, 1.1); }
        /* the dove: in the hands, let go, fluttering up toward the podium */
        if (dove.visible) { if (t < 11.6) { const h = hippie.position; dove.position.set(h.x, 0.5 + Math.sin(t * 2) * 0.01, h.z - 0.14); dove.rotation.set(0, Math.PI, 0); } else { const q = span(t, 11.6, 14.5, ease.lin); dove.position.set(0.45 - 0.3 * q + Math.sin(t * 3) * 0.06, 0.55 + 0.85 * Math.sin(q * Math.PI * 0.6) + Math.sin(t * 9) * 0.03, 4.9 - 2.1 * q); dove.rotation.set(-0.25, Math.PI + 0.1, Math.sin(t * 4) * 0.2); } }
        for (const f of feathers) { f.v.y -= dt * 1.6; f.v.multiplyScalar(Math.exp(-dt * 2.2)); f.o.position.addScaledVector(f.v, dt); f.o.position.y = Math.max(0.03, f.o.position.y); f.o.rotation.x += f.s * dt; f.o.rotation.z += f.s * 0.7 * dt; }
        /* blasted: flung up and back, spinning, down on their backs in the grass */
        for (const F of fly) { const o = F.o; if (o.userData.down) continue; F.v.y -= dt * 9; o.position.addScaledVector(F.v, dt); o.rotation.x += F.s.x * dt; o.rotation.z += F.s.z * dt; if (Math.random() < dt * 20) fx.puff('dust', o.position.clone().add(V(0, 0.2, 0)), 0.4);
          if (o.position.y <= 0 && t - F.t0 > 0.3) { o.position.y = 0.04; o.rotation.set(-Math.PI / 2, o.rotation.y, 0); o.userData.down = true; fx.puff('dust', o.position.clone(), 0.8); } }
        /* the crowd: cheering, then running for it */
        for (const p of folk) { if (p.userData.cheer) p.position.y = Math.abs(Math.sin(t * 9 + p.position.x * 3)) * 0.05; else if (!p.userData.run) p.position.y = 0; if (p.userData.run) { const a = p.rotation.y, sx = Math.sin(a), cz = Math.cos(a); p.position.y = 0; p.position.x += sx * dt * 1.8; p.position.z += cz * dt * 1.8; /* (running round the park in a panic: they turn back at its edges) */
            if ((p.position.x > 6.9 && sx > 0) || (p.position.x < -6.9 && sx < 0)) p.rotation.y = -a; else if ((p.position.z > 7.0 && cz > 0) || (p.position.z < -3.8 && cz < 0)) p.rotation.y = Math.PI - a; } }
        if (!hippie.userData.run && t > 11.6) hippie.rotation.y = Math.PI - 0.1 - 0.3 * span(t, 11.6, 12.6);
        for (const tk of tanks) { if (tk.userData.hit) { const q = Math.min(1, (t - tk.userData.hit) / 0.8); tk.position.y = Math.sin(q * Math.PI) * 0.8; tk.rotation.z = q * 1.6 * Math.sign(tk.position.x); } }
        /* the war: the fleet sweeps in and rains rays on the town */
        for (const s of fleet) if (s.visible) { const q = span(t, 18.8, 20.6, ease.out), to = s.userData.to; s.position.set(to.x + (1 - q) * to.x * 2, to.y + (1 - q) * 18 + Math.sin(t * 1.4 + to.x) * 0.15, to.z + (1 - q) * -14); }
        if (t > 20.0 && t > nextWar && targets.length) { nextWar = t + 0.22; const s = fleet[warI % fleet.length], b = targets[warI % targets.length]; warI++; const at = b.pos.clone(); at.y = 0.7;
          K.ray(s.position.clone().add(V(0, -0.3, 0)), at, 0x7dff3a, 0.35, 0.07); fx.explode(at, 1.8); if (warI % 2) fx.ignite(V(at.x, 0.2, at.z), 0.6, 2); if (warI % 3 === 0) K.hide(b); if (warI % 2 === 0) K.snd.game('boom'); else K.snd.game('laser'); K.shake(0.7); }
      } };
  },

  /* ---------- 05 TAKE ME TO YOUR LEADER (re-shot Dec 14 to Sean's brief: the stand inside a bigger city, more townsfolk sitting at it,
     seen from above like the game; "UFO comes in, takes a hot dog from the table, realizes it likes a hot dog, so it pulls
     everything in and all the people in, leaving just the waiter, and then throws down a $1 bill as a tip"). Lunchtime at the hot
     dog kiosk on the square: five tables, a dozen people eating, the waiter bringing one more hot dog. A shadow; the saucer comes
     down over the square. A thin beam takes that one hot dog. Chewing, up there. It liked it. Then the wide beam: every hot dog, the
     plates, the people, the tables, the kiosk with its cook, the cars, the trees, the buildings round the square. Everything but
     the waiter and his tray. One dollar bill comes fluttering down onto the tray. The song: Little Green Man at the Rodeo, from its
     start ---------- */
  leader(K) {
    const PI = Math.PI, sh = K.sh, M = K.mat, CX = -4.5, CZ = 4.5, HY = 8.2, T0 = [-4.2, 4.5], KX = -6.25, KZ = 2.65, WEND = [-3.3, 5.75]; /* the square's middle; how high the saucer hangs; the table it picks; the kiosk; where the waiter is left */
    K.sky(DAY); K.fog(0xb8c8d8, 70, 230); K.light({ sky: 0xffffff, ground: 0x4a4a3a, hemi: 1.6, sun: 0xfff4e0, sunK: 1.25, at: [8, 12, 8] });
    K.ground(0x4a6a3a, 500, 500, -0.5); const city = K.town({ cols: 29, rows: 19, seed: 47, rows0: [9, 4, 14], cols0: [14, 7, 21] }); if (city.detail && city.detail.sky) city.detail.sky(false, false);
    /* the square: two lots beside the avenue cleared and paved */
    const inSq = (x, z) => x > -7.5 && x < -1.5 && z > 1.5 && z < 7.5; for (const p of city.props) if (inSq(p.x, p.z)) p.g.visible = false; K.clear(-7.6, -1.4, 1.4, 7.6); for (const b of city.blds) if (inSq(b.pos.x, b.pos.z)) K.hide(b);
    K.box(6, 0.12, 6, 0xb89878, CX, 0.045, CZ); K.paint(1, 1, (x, w, h) => { x.fillStyle = '#a88868'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8b890'; x.fillRect(1, 1, w / 2 - 2, h / 2 - 2); x.fillRect(w / 2 + 1, h / 2 + 1, w / 2 - 2, h / 2 - 2); x.fillStyle = '#e8d4b0'; x.fillRect(w / 2 + 1, 1, w / 2 - 2, h / 2 - 2); x.fillRect(1, h / 2 + 1, w / 2 - 2, h / 2 - 2); }, { rep: [6, 6], lit: true, flat: true, at: [CX, 0.108, CZ], px: 64 });
    const L = [], hotdog = (par) => { const g = K.group(0, 0, 0, par); K.box(0.2, 0.06, 0.09, 0xe8b86a, 0, 0, 0, g); K.cyl(0.05, 0.24, 0.05, 0xb8402a, 0, 0.04, 0, g).rotation.z = PI / 2; return g; };
    /* the kiosk: a counter under a striped roof with a giant hot dog on top, the cook inside */
    const kiosk = K.group(KX, 0.1, KZ); K.box(1.9, 0.9, 1.1, 0xf4ead0, 0, 0.45, 0, kiosk); K.box(2.0, 0.06, 0.4, 0xdadfe2, 0, 0.8, 0.66, kiosk); K.box(1.9, 1.1, 0.08, 0xf4ead0, 0, 1.45, -0.5, kiosk); for (const sx of [-0.9, 0.9]) K.box(0.07, 1.1, 0.07, 0xdadfe2, sx, 1.45, 0.5, kiosk);
    K.box(2.3, 0.1, 1.6, 0xd8281e, 0, 2.05, 0.12, kiosk); for (let i = 0; i < 5; i++) K.box(0.23, 0.02, 1.6, 0xfff2c8, -0.92 + i * 0.46, 2.11, 0.12, kiosk);
    K.cyl(0.42, 1.5, 0.62, 0xe8b86a, 0, 2.4, 0.1, kiosk).rotation.z = PI / 2; K.cyl(0.28, 1.85, 0.28, 0xb8402a, 0, 2.58, 0.1, kiosk).rotation.z = PI / 2; for (let i = 0; i < 7; i++) K.box(0.12, 0.05, 0.1, 0xf2c430, -0.6 + i * 0.2, 2.73, 0.1 + (i % 2 ? 0.07 : -0.07), kiosk);
    const ks = K.sign(['HOT DOGS'], 1.8, 0.36, { bg: '#d8281e', fg: '#fff2c8', size: 0.24, px: 160 }); ks.position.set(0, 1.82, 0.93); kiosk.add(ks); for (let i = 0; i < 3; i++) { const d = hotdog(kiosk); d.position.set(-0.5 + i * 0.5, 0.87, 0.66); }
    const cook = K.person('worker', { at: V(KX, 0.1, KZ + 0.2), skin: { outfit: { shirt: 0xffffff, pants: 0x2a2a34, hair: 0x2a1a10, tie: null } } }); if (cook.userData.head) K.box(0.5, 0.36, 0.5, 0xffffff, 0, 0.86, 0, cook.userData.head);
    /* five tables, stools, a dozen people sitting at them, a plate and a hot dog each */
    const TB = [T0, [-2.55, 3.3], [-2.45, 6.6], [-4.7, 6.75], [-6.5, 5.3]], SEAT = [[PI, PI / 2 * 3], [PI, PI / 2, PI * 1.5], [PI * 0.75, PI * 1.6], [PI, PI * 1.5, PI / 2], [PI * 0.9, PI * 0.4]]; /* (seat angles round each table: PI is the far side, facing the camera) */
    const tables = [], stools = [], plates = [], dogs = [], diners = []; let lookUp = 0, reach = 0, dog0 = null, plate0 = null;
    TB.forEach(([tx, tz], ti) => { const tg = K.group(tx, 0.1, tz); K.cyl(0.94, 0.03, 0.94, 0xd8281e, 0, 0.42, 0, tg); K.cyl(0.88, 0.04, 0.88, 0xffffff, 0, 0.45, 0, tg); K.cyl(0.08, 0.42, 0.08, 0x888890, 0, 0.21, 0, tg); K.cyl(0.44, 0.03, 0.44, 0x888890, 0, 0.015, 0, tg); tables.push(tg);
      SEAT[ti].forEach((a, si) => { const sx = tx + Math.sin(a) * 0.66, sz = tz + Math.cos(a) * 0.66, st = K.group(sx, 0.1, sz); K.cyl(0.3, 0.05, 0.3, 0x2a6ac8, 0, 0.275, 0, st); K.cyl(0.07, 0.26, 0.07, 0x888890, 0, 0.13, 0, st); stools.push(st);
        const p = K.person(undefined, { at: V(sx, 0.13, sz) }); p.rotation.y = Math.atan2(tx - sx, tz - sz); K.sit(p); const first = ti === 0 && si === 0; K.pose(p, (u) => { if (u.head) u.head.rotation.x = -0.6 * lookUp; if (first && u.armR) u.armR.rotation.x = -2.7 * reach; }); diners.push(p);
        const px = tx + Math.sin(a) * 0.26, pz = tz + Math.cos(a) * 0.26, pl = K.cyl(0.2, 0.015, 0.2, 0xf4f4f4, px, 0.58, pz); if (first) plate0 = pl; else { const d = hotdog(); d.position.set(px, 0.62, pz); d.rotation.y = a; dogs.push(d); } plates.push(pl); }); });
    dog0 = hotdog(); const P0 = V(plate0.position.x, 0.62, plate0.position.z);
    /* the waiter: white shirt, black bow tie, a tray with one hot dog for the middle table and two more */
    const waiter = K.person('worker', { at: V(-5.5, 0.1, 3.75), sp: 0.9, s: 0.32, skin: { outfit: { shirt: 0xffffff, pants: 0x16161c, hair: 0x1a1a1a, tie: 0x111111 } } }); let wy = 0;
    const tray = K.group(0, 0, 0); K.cyl(0.5, 0.025, 0.5, 0xc8ccd0, 0, 0, 0, tray); const trayDogs = [-0.11, 0.11].map((z) => { const d = hotdog(tray); d.position.set(-0.05, 0.045, z); return d; });
    K.pose(waiter, (u) => { if (u.armR) { u.armR.rotation.x = -1.35; u.armR.rotation.z = 0; } if (u.head) u.head.rotation.x = wy; });
    /* cars at the kerb of the avenue, the saucer, its two beams, its shadow, the dollar */
    const cars = [K.car(0xd8423a, V(-6.4, 0, 0.95)), K.car(0x3f6fd8, V(-2.9, 0, 0.95)), K.car(0xf2c430, V(-4.3, 0, -0.9))]; cars.forEach((c, i) => { c.rotation.y = i === 2 ? -PI / 2 : PI / 2; });
    const ship = K.ship({ s: 1.5 }); ship.position.set(-46, 30, -18); if (ship.userData.pilot) ship.userData.pilot.visible = true; const thin = K.beam(ship, { R: 0.3, y0: 0.5 }), wide = K.beam(ship, { R: 4.6 }), HOV = V(P0.x, HY, P0.z);
    const shade = K.cyl(1, 0.01, 1, M(0x000000, { basic: true, op: 0.3 }), HOV.x, 0.125, HOV.z); shade.visible = false;
    const bill = K.paint(0.36, 0.16, (x, w, h) => { x.fillStyle = '#7ab87a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a5a2a'; x.lineWidth = h * 0.08; x.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84); x.fillStyle = '#e8f4e0'; x.beginPath(); x.ellipse(w / 2, h / 2, h * 0.3, h * 0.36, 0, 0, 6.3); x.fill(); x.fillStyle = '#2a5a2a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + h * 0.5 + 'px system-ui, sans-serif'; x.fillText('1', w / 2, h * 0.54); x.font = '900 ' + h * 0.3 + 'px system-ui, sans-serif'; for (const [fx2, fy] of [[0.1, 0.26], [0.9, 0.26], [0.1, 0.76], [0.9, 0.76]]) x.fillText('1', w * fx2, h * fy); }, { px: 400, double: true, lit: false }); bill.visible = false; bill.rotation.order = 'YXZ';
    const near = city.blds.filter((x) => !x.done).map((x) => ({ x, d: Math.hypot(x.pos.x - CX, x.pos.z - CZ) })).filter((b) => b.d < 9).sort((a, b) => a.d - b.d).slice(0, 8), fx = K.fires(), P = V(), Lk = V(), wp = [[-3.55, 4.95]]; let wi = 0, gone = false;
    return { dur: 18.8, logo: { at: 16.2, style: 'beam' },
      shots: [
        sh(0, [CX, 0.4, CZ], [36, 40, 44], [CX, 0.5, CZ - 0.3], [30, 36, 15], 27), /* the city, down to the square */
        sh(2.6, [CX, 3.5, CZ], [40, 20, 31], [CX, 3.8, CZ], [36, 22, 27], 27), /* the saucer comes down over it */
        { at: 4.6, fov0: 27, pos: (tt, k) => { Lk.set(P0.x, 0.5 + (dog0.position.y - 0.6) * 0.62, P0.z); return P.set(...K.iso(Lk.x, Lk.y, Lk.z, 26, 27 - 10 * k, 8 + 4 * k)); }, look: () => Lk }, /* one hot dog goes up */
        sh(6.9, [HOV.x, HY - 0.3, HOV.z], [30, 17, 10.5], [HOV.x, HY - 0.3, HOV.z], [25, 14, 9], 27), /* it liked that */
        sh(8.6, [CX, 2.5, CZ], [34, 30, 24], [CX, 3.0, CZ], [30, 28, 27], 27), /* the wide beam: everything */
        sh(10.6, [CX, 4.5, CZ], [90, 17, 25.5], [CX, 5.0, CZ], [90, 15, 25.5], 28), /* from down the street: all of it going up */
        sh(12.7, [CX, 0, CZ], [34, 50, 22], [CX, 0, CZ], [31, 52, 24], 27), /* just the waiter */
        { at: 13.6, fov0: 27, pos: (tt, k) => { const by = bill.visible ? bill.position.y : HY; Lk.set(bill.position.x * 0.7 + WEND[0] * 0.3, 0.6 + (by - 0.6) * 0.75, bill.position.z * 0.7 + WEND[1] * 0.3); return P.set(...K.iso(Lk.x, Lk.y, Lk.z, 28, 20 + 8 * k, 4.6 + by * 1.3)); }, look: () => Lk }, /* the tip */
        sh(16.2, [WEND[0], 0.6, WEND[1]], [26, 30, 6], [CX, 0.5, CZ], [36, 42, 44], 28, { e: 'out' }),
      ],
      ev: [
        [0.5, () => K.say(diners[2], 'woman', 3, { vowel: 'a' })], [1.5, () => K.say(diners[5], 'man', 3)], [2.25, () => { K.snd.fx.bell(0.5); K.say(diners[0], 'man', 2, { vowel: 'a' }); }], [2.7, () => K.snd.fx.rumble(4, 1)], [3.3, () => K.snd.game('whoop')], [3.6, () => K.say(diners[3], 'woman', 3, { shout: true })],
        [4.8, () => { thin.on = true; K.snd.game('ray'); }], [5.3, () => K.say(diners[0], 'man', 2, { shout: true })], [6.9, () => { thin.on = false; dog0.visible = false; }], [7.0, () => K.snd.game('chomp')], [7.3, () => K.snd.game('chomp')], [7.6, () => K.snd.fx.gulp()], [7.85, () => K.say(ship.userData.pilot || ship, 'alien', 3, { pitch: 1.3 })],
        [8.6, () => { wide.on = true; K.snd.game('ray'); K.snd.fx.rumble(3.6, 1.3); K.shake(0.4); for (const p of diners) K.sit(p, false);
          dogs.concat(trayDogs).forEach((d, i) => { if (d.parent === tray) K.scene.attach(d); lift(L, d, 8.65 + i * 0.05, 1.6, ship); }); plates.forEach((p, i) => lift(L, p, 8.9 + i * 0.04, 1.7, ship)); diners.forEach((p, i) => { K.walk(p, 3); p.userData.panic = true; lift(L, p, 9.1 + i * 0.11, 2.0, ship); });
          stools.forEach((s, i) => lift(L, s, 9.3 + i * 0.07, 1.9, ship)); tables.forEach((s, i) => lift(L, s, 9.6 + i * 0.16, 2.0, ship)); lift(L, cook, 10.0, 2.0, ship); lift(L, kiosk, 10.2, 2.3, ship); cars.forEach((c, i) => lift(L, c, 10.3 + i * 0.25, 2.2, ship));
          let n = 0; for (const p of city.props) if (p.g.visible && Math.hypot(p.x - CX, p.z - CZ) < 8 && n < 14) lift(L, p.g, 10.4 + n++ * 0.1, 2.0, ship); near.forEach((b, i) => { b.x.done = true; const bb = b.x.b, ud = (bb && bb.userData) || {}; /* (Dec 15 2026, Sean: "the windows stay there... floating") a building's windows, doors and outline are separate pieces beside it: they are fastened to it first, so they go up with it */ if (b.x.obj === bb) { for (const m of (ud.extras || [])) if (m.parent && m.parent !== bb) bb.attach(m); if (ud.edges && ud.edges.parent && ud.edges.parent !== bb) bb.attach(ud.edges); } lift(L, b.x.obj, 10.6 + i * 0.2, 2.1, ship); }); }],
        [9.2, () => K.snd.game('scream')], [9.9, () => K.say(cook, 'old', 3, { shout: true, pitch: 1.6 })], [10.6, () => { K.snd.fx.rumble(2.4, 1.2); K.shake(0.3); }], [12.9, () => { wide.on = false; K.snd.game('whoosh'); }],
        [13.6, () => { bill.visible = true; K.snd.fx.slide(false, 0.5); }], [14.3, () => K.say(ship.userData.pilot || ship, 'alien', 2, {})], [15.3, () => K.snd.fx.tick()], [15.65, () => K.say(waiter, 'man', 1, { ask: true })], [15.8, () => { gone = true; K.snd.game('whoosh'); }],
      ],
      update(t, dt) {
        /* the saucer: down over the square, a happy wobble after its first hot dog, a little lower for the rest, away at the end */
        const k = span(t, 2.7, 4.6, ease.out), yum = t > 7 && t < 8.5 ? Math.sin((t - 7) * 12) * 0.12 * (1 - span(t, 8.0, 8.5)) : 0;
        if (!gone) { ship.position.set(-46 + (HOV.x + 46) * k, 30 + (HY - 30) * k - 0.9 * span(t, 8.2, 8.7) + 3.2 * span(t, 12.9, 13.6) + Math.sin(t * 1.7) * 0.1, -18 + (HOV.z + 18) * k); ship.rotation.z = yum; ship.rotation.x = yum * 0.6; } else { ship.position.x += dt * 30; ship.position.y += dt * 46; }
        shade.visible = k > 0.2 && !gone; shade.scale.set(6 * k, 0.01, 6 * k); shade.position.set(ship.position.x, 0.125, ship.position.z); lookUp = span(t, 3.2, 3.8);
        /* the waiter: to the middle table with its hot dog, then back out of the way; left standing with his tray */
        const w = waiter.position, tgt = t < 2.6 ? wp[0] : WEND; if (t < 8.6) { const dx = tgt[0] - w.x, dz = tgt[1] - w.z, d = Math.hypot(dx, dz); if (d > 0.06) { const st = Math.min(d, 1.1 * dt); w.x += dx / d * st; w.z += dz / d * st; waiter.rotation.y = Math.atan2(dx, dz); K.walk(waiter, 0.9); } else { K.walk(waiter, 0); waiter.rotation.y += ((t < 2.6 ? -2.3 : 0.5) - waiter.rotation.y) * Math.min(1, dt * 5); } }
        else { K.walk(waiter, 0); waiter.rotation.y = 0.5 + (t < 12.9 ? Math.sin(t * 9) * 0.06 : 0); waiter.rotation.z = t < 12.9 ? Math.sin(t * 13) * 0.04 : 0; }
        wy = t > 3.2 && t < 15.3 ? -0.6 * span(t, 3.2, 3.8) : t >= 15.3 ? 0.45 * span(t, 15.3, 15.5) - 1.0 * span(t, 15.65, 15.85) : 0;
        const ry = waiter.rotation.y; tray.position.set(w.x + Math.sin(ry) * 0.2 + Math.cos(ry) * -0.1, w.y + 0.57, w.z + Math.cos(ry) * 0.2 - Math.sin(ry) * -0.1); tray.rotation.y = ry;
        /* the first hot dog: on the tray, onto the plate, up the thin beam */
        if (t < 2.0) { dog0.position.set(tray.position.x, tray.position.y + 0.05, tray.position.z); dog0.rotation.set(0, ry, 0); } else if (t < 4.85) { const q = span(t, 2.0, 2.3); dog0.position.set(tray.position.x + (P0.x - tray.position.x) * q, 0.62 + 0.25 * Math.sin(q * PI), tray.position.z + (P0.z - tray.position.z) * q); }
        else if (t < 6.9) { const q = span(t, 4.85, 6.85, ease.in); dog0.position.set(P0.x + Math.sin(t * 5) * 0.06 * (1 - q), 0.62 + (ship.position.y - 0.9) * q, P0.z); dog0.rotation.y += dt * 5; dog0.rotation.z = Math.sin(t * 4) * 0.3; reach = span(t, 4.9, 5.3) - span(t, 6.6, 7.2); }
        liftTick(L, t);
        /* the dollar: down from the saucer in swoops, onto the tray */
        if (bill.visible) { const q = span(t, 13.6, 15.3, ease.lin), sw = Math.sin(q * PI * 5) * (1 - q); bill.scale.setScalar(2.6 - 1.4 * q); bill.position.set(HOV.x + (tray.position.x - HOV.x) * q + sw * 0.9, HY + 1.6 + (tray.position.y + 0.03 - HY - 1.6) * q, HOV.z + (tray.position.z - HOV.z) * q + Math.cos(q * PI * 5) * (1 - q) * 0.4); const fl = span(t, 14.95, 15.3); bill.rotation.set(-0.45 + sw * 1.0 + (-PI / 2 + 0.45) * fl, 0.49 + Math.sin(q * PI * 3) * 0.5 * (1 - fl), sw * 0.6); }
      } };
  },

  /* ---------- 06 THE COW INCIDENT (re-shot Dec 14 to Sean's brief, seen from above like the game: "the UFO is trying to pull up the
     cow, but it's too heavy, so it gets taken back down to the ground a little bit, and then tries again ... and the cow's so heavy,
     even with the beam, that it pulls the whole UFO down, and it explodes"). A farm at night: the barn, the silo, the house with its
     lights on, a windmill, a pasture, one very large cow. The saucer comes over and puts its beam on her. She comes up a little; the
     saucer sags; down she goes again. A second go, everything it has got: sparks, smoke, alarms, the cow a bit higher, the saucer
     lower and lower. Then she comes down, and brings the saucer with her. A small mushroom cloud. The pilot lands beside her; she
     moos at him. The song: Little Green Man at the Rodeo, from its start ---------- */
  cow(K) {
    const PI = Math.PI, sh = K.sh, M = K.mat, CZ = 0.4, H1 = 4.6, TX = 10.5, X = V(2.1, 0, -0.3), wood = 0x8a7a5a; /* the cow's spot; the saucer's height; the crash, and where */
    K.sky(NIGHT); K.fog(0x101a30, 70, 220); K.light({ sky: 0xb4c6ff, ground: 0x2a3c2a, hemi: 2.3, sun: 0xd4deff, sunK: 1.25, at: [6, 12, 8] }); K.ground(0x2c5026, 500, 500, -0.02);
    /* the pasture and its fence, the field of crops beside it, the track behind */
    K.paint(1, 1, (x, w, h) => { x.fillStyle = '#3c7236'; x.fillRect(0, 0, w, h); x.fillStyle = '#447e3c'; for (const [a, b] of [[6, 10], [30, 40], [48, 14], [16, 50], [40, 28]]) x.fillRect(a, b, 9, 3); x.fillStyle = '#346632'; for (const [a, b] of [[20, 22], [50, 48], [8, 36]]) x.fillRect(a, b, 6, 3); }, { rep: [16, 12], lit: true, flat: true, at: [0, 0.004, 0], px: 64 });
    for (let x = -8; x <= 8.01; x += 1.6) for (const z of [-6, 6]) K.box(0.1, 0.55, 0.1, wood, x, 0.27, z); for (let z = -4.5; z <= 4.51; z += 1.5) for (const x of [-8, 8]) K.box(0.1, 0.55, 0.1, wood, x, 0.27, z);
    for (const y of [0.22, 0.42]) { for (const z of [-6, 6]) K.box(16, 0.05, 0.05, wood, 0, y, z); for (const x of [-8, 8]) K.box(0.05, 0.05, 12, wood, x, y, 0); }
    K.paint(1, 1, (x, w, h) => { x.fillStyle = '#3a2c1e'; x.fillRect(0, 0, w, h); x.fillStyle = '#3f7a2e'; x.fillRect(w * 0.14, 0, w * 0.2, h); x.fillRect(w * 0.64, 0, w * 0.2, h); x.fillStyle = '#56963a'; for (let y = 4; y < h; y += 16) { x.fillRect(w * 0.18, y, w * 0.12, 7); x.fillRect(w * 0.68, y + 8, w * 0.12, 7); } }, { rep: [9, 14], lit: true, flat: true, at: [13.5, 0.004, -1], px: 64 });
    K.box(30, 0.02, 1.5, 0x4a3f2c, -1, 0.002, -7.4);
    /* the barn and its silo, hay, a tractor; the farmhouse with its lights on; the windmill; the pond; trees all round */
    const barn = K.group(-5.5, 0, -10.2); K.box(3.6, 2.0, 2.8, 0xa8322a, 0, 1.0, 0, barn); K.box(2.6, 2.6, 2.9, 0x3a2622, 0, 2.0, 0, barn).rotation.z = PI / 4; K.box(1.2, 1.4, 0.05, 0xf0e8d8, 0, 0.7, 1.41, barn); K.box(1.0, 1.25, 0.06, 0x7a221c, 0, 0.66, 1.42, barn);
    for (const a of [0.9, -0.9]) K.box(0.08, 1.5, 0.07, 0xf0e8d8, 0, 0.66, 1.43, barn).rotation.z = a; K.box(0.5, 0.5, 0.05, M(0xffd87a, { basic: true }), 0, 2.75, 1.47, barn);
    K.cyl(1.3, 3.2, 1.3, 0xb8c0c8, -8.3, 1.6, -9.6); K.ball(1.3, 0.8, 1.3, 0x8a929a, -8.3, 3.2, -9.6); for (const [x, z] of [[-2.6, -9.3], [-2.9, -8.5], [-1.9, -8.7], [-6.6, 4.7], [-6.9, 3.9]]) K.cyl(0.8, 0.7, 0.8, 0xc8a84a, x, 0.4, z).rotation.z = PI / 2;
    const tr = K.group(0.2, 0, -8.9); K.box(1.2, 0.45, 0.6, 0x3a8a3a, 0, 0.5, 0, tr); K.box(0.5, 0.6, 0.56, 0x2a6a2a, -0.3, 0.95, 0, tr); K.box(0.08, 0.5, 0.08, 0x333338, 0.4, 0.95, 0, tr); for (const [x, r, z] of [[-0.35, 0.72, 0.34], [-0.35, 0.72, -0.34], [0.42, 0.4, 0.32], [0.42, 0.4, -0.32]]) K.cyl(r, 0.14, r, 0x1a1a1e, x, r / 2, z, tr).rotation.x = PI / 2;
    const house = K.group(5, 0, -10.6), lit = M(0xffd87a, { basic: true }); K.box(2.8, 1.5, 2.2, 0xe8e0c8, 0, 0.75, 0, house); K.box(2.0, 2.0, 2.4, 0x4a3a5a, 0, 1.5, 0, house).rotation.z = PI / 4; for (const x of [-0.8, 0.8]) K.box(0.42, 0.42, 0.04, lit, x, 0.9, 1.11, house); K.box(0.4, 0.8, 0.04, 0x6a4a2a, 0, 0.4, 1.11, house); K.box(0.04, 0.42, 0.42, lit, 1.41, 0.9, 0.3, house); K.box(0.3, 0.9, 0.3, 0x8a4a3a, 0.7, 2.5, -0.4, house); K.lamp(0xffc070, 5, 9, 5, 1.3, -8.6);
    K.box(0.16, 3.6, 0.16, 0x9aa2a8, 10, 1.8, -8.4); const mill = K.group(10, 3.6, -8.28); for (let i = 0; i < 4; i++) { const b = K.group(0, 0, 0, mill); b.rotation.z = i * PI / 2; K.box(0.26, 1.3, 0.03, 0xdadfe2, 0, 0.75, 0, b); } K.cyl(0.2, 0.1, 0.2, 0x9aa2a8, 0, 0, 0, mill).rotation.x = PI / 2;
    K.cyl(7, 0.02, 5, 0x16324e, -14, 0.006, 2.5); K.cyl(1.4, 0.02, 0.6, M(0xc8d8ff, { basic: true, op: 0.45 }), -13.2, 0.03, 3.2); K.box(1.3, 0.3, 0.45, 0x6a6a70, -4.6, 0.15, 4.2); K.box(1.2, 0.02, 0.35, 0x2a5a8a, -4.6, 0.31, 4.2);
    for (const [x, z, s] of [[-12, -12, 1.2], [-9.5, -13.5, 1], [-1.5, -13, 1.3], [2, -14, 1], [8, -12.5, 1.2], [12.5, -11, 1], [16, -9, 1.3], [-12.5, -5.5, 1.1], [-16, -1, 1.3], [-11, 8.5, 1.2], [-15, 7, 1], [20, 3, 1.2], [19, -4, 1], [11, 9.5, 1.1], [-3, 10.5, 1], [5.5, 11, 1.2]]) { K.cyl(0.2 * s, 0.9 * s, 0.2 * s, 0x4a3422, x, 0.45 * s, z); K.ball(1.4 * s, 1.6 * s, 1.4 * s, 0x1e4a22, x, 1.5 * s, z); K.ball(0.9 * s, 1.0 * s, 0.9 * s, 0x245a28, x + 0.35 * s, 2.1 * s, z + 0.2 * s); }
    const crow = K.group(13, 0, 1.5); K.box(0.07, 1.3, 0.07, wood, 0, 0.65, 0, crow); K.box(1.0, 0.07, 0.07, wood, 0, 1.0, 0, crow); K.box(0.5, 0.5, 0.16, 0x8a3a2a, 0, 0.85, 0, crow); K.ball(0.3, 0.3, 0.3, 0xd8c08a, 0, 1.4, 0, crow); K.cone(0.5, 0.3, 0.5, 0x4a3a2a, 0, 1.62, 0, crow);
    const flies = []; for (let i = 0; i < 16; i++) flies.push({ m: K.ball(0.06, 0.06, 0.06, M(0xd8ff6a, { basic: true })), x: rnd(-7, 7), z: rnd(-5, 5.5), y: rnd(0.3, 1.2), p: rnd(0, 6) });
    /* the herd: two asleep at the far side of the pasture, and her */
    const others = [[-5.2, -3.2, 0.4], [5.6, -3.8, 2.6]].map(([x, z, r]) => { const c = K.cow({ s: 0.55 }); c.position.set(x, -0.2, z); c.rotation.y = r; return c; });
    const cow = K.cow({ s: 0.8 }); cow.position.set(0, 0, CZ); cow.rotation.y = -0.6; cow.scale.set(0.84, 0.8, 1.12); K.rebase(cow); const head = cow.userData.head;
    /* the saucer, its beam (and a second, wider one for the second go), the lamps, the pilot once he is out, the wreck */
    const ship = K.ship({ s: 0.78 }); ship.position.set(30, 16, -24); const pilot = ship.userData.pilot, B1 = K.beam(ship, { R: 0.8 }), B2 = K.beam(ship, { R: 1.25 }), glow = K.lamp(0x7affd8, 0, 9, 0, 1.6, CZ), fire = K.lamp(0xff8a3a, 0, 15, X.x, 1.2, X.z);
    const alien = K.group(0, 0, 0); alien.visible = false; alien.scale.setScalar(1.5); { const sk = M(0x7dd84a); K.ball(0.18, 0.2, 0.18, sk, 0, 0.4, 0, alien); K.ball(0.13, 0.18, 0.12, 0x5a3a8a, 0, 0.18, 0, alien); for (const x of [-0.05, 0.05]) K.ball(0.05, 0.07, 0.03, 0x0a0a12, x, 0.42, 0.08, alien); for (const x of [-0.04, 0.04]) K.box(0.04, 0.12, 0.04, sk, x, 0.05, 0, alien); }
    const dome = K.ball(1.0, 0.8, 1.0, M(0x8aff6a, { op: 0.6, glow: 0x2a7a1a })), dv = V(); dome.visible = false; const bits = [];
    for (let i = 0; i < (K.lite ? 10 : 18); i++) { const m = i % 3 ? K.box(rnd(0.25, 0.6), 0.06, rnd(0.2, 0.45), i % 2 ? 0xa47cff : 0x3a2260) : K.ball(0.2, 0.12, 0.2, M(0xff5ae0, { basic: true })); m.visible = false; bits.push({ m, v: V(), on: false, s: V(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)) }); }
    const fx = K.fires(), P = V(), Lk = V(); let boom = false, smokeT = 0, tried = 0;
    const thud = (k) => { K.shake(0.3 * k); K.squash(cow, 0.2); K.snd.fx.bonk(); K.snd.fx.rumble(0.5, 1); for (let i = 0; i < 9; i++) fx.puff('dust', V(rnd(-0.7, 0.7), 0.15, CZ + rnd(-0.5, 0.5)), 1.1 * k); };
    const crash = () => { boom = true; ship.visible = false; B1.on = B2.on = false; K.nuke(X, 3.4, { secs: 1.5, green: true }); fx.flash(V(X.x, 1, X.z), 3); for (let i = 0; i < 16; i++) fx.puff('flame', V(X.x + rnd(-0.9, 0.9), rnd(0.2, 1.6), X.z + rnd(-0.9, 0.9)), rnd(1.2, 2.2)); for (let i = 0; i < 8; i++) fx.puff('smoke', V(X.x + rnd(-1, 1), rnd(0.8, 2), X.z + rnd(-1, 1)), 1.6); fx.glow(X, 6, 0xffc070, 0.7, 0.8); /* (no fx.explode here: its grey rubble has no place in a field) */ fx.shock(X, 7, 0xffd8a0, 0.6); fx.scorch(X, 2.6); for (let i = 0; i < 5; i++) fx.ignite(V(X.x + rnd(-1.3, 1.3), 0.1, X.z + rnd(-1.3, 1.3)), rnd(0.7, 1.3), 8);
      fx.sparks(V(X.x, 0.6, X.z), 40, { c: [0xffffff, 0xc8a0ff], speed: 11, up: 8, life: 1 }); K.snd.game('boom'); K.snd.game('blast'); K.flash(0.6); K.shake(0.85);
      for (const b of bits) { b.on = true; b.m.visible = true; b.m.position.set(X.x + rnd(-0.5, 0.5), 0.5, X.z + rnd(-0.5, 0.5)); const a = rnd(0, 6.28), sp = rnd(2, 8); b.v.set(Math.cos(a) * sp, rnd(4, 11), Math.sin(a) * sp); }
      dome.visible = true; dome.position.set(X.x, 0.6, X.z); dv.set(1.4, 7.5, 3.6); alien.visible = true; for (const c of others) c.userData.up = true; };
    return { dur: 16.6, logo: { at: 14.0, style: 'slam' },
      shots: [
        sh(0, [0, 0.5, 0], [40, 36, 40], [0, 0.5, 0.3], [34, 32, 15], 27), /* the farm at night, down to her */
        sh(2.4, [0, 2.4, 0], [44, 22, 22], [0, 2.4, 0.2], [40, 24, 19], 27), /* the saucer comes over */
        sh(4.4, [0, 2.2, 0.3], [30, 26, 15], [0, 2.1, 0.3], [27, 24, 13.5], 27), /* the first go */
        sh(6.3, [0, 0.5, 0.5], [34, 28, 6.8], [0, 0.5, 0.5], [31, 30, 6], 27), /* down again; still chewing */
        sh(7.4, [0, 2.3, 0.3], [52, 18, 16.5], [0, 2.0, 0.3], [47, 21, 14.5], 27), /* the second go, everything it has */
        sh(9.6, [0.8, 1.4, 0.2], [38, 44, 15], [1.2, 0.8, 0], [36, 46, 16], 27), /* she comes down, and so does it */
        sh(TX, [1.2, 1.5, 0], [36, 30, 24], [1.2, 2.2, 0], [33, 32, 28], 27), /* the mushroom cloud over the farm */
        sh(12.0, [0.9, 0.45, 1.0], [30, 28, 7.6], [0.9, 0.45, 1.0], [26, 30, 6.4], 27), /* the pilot, and her */
        sh(14.0, [0.9, 0.5, 0.8], [30, 32, 12], [0.5, 1, 0], [38, 38, 40], 28, { e: 'out' }),
      ],
      ev: [
        [0.4, () => K.snd.fx.moo(0.6)], [2.4, () => K.snd.game('whoosh')], [3.4, () => K.snd.game('whoop')], [4.4, () => { B1.on = true; tried = 1; K.snd.game('ray'); }], [5.0, () => K.snd.fx.rumble(1.6, 0.7)], [5.2, () => K.snd.fx.moo(0.9)], [5.6, () => K.say(pilot, 'alien', 3, { ask: true })],
        [6.05, () => K.snd.fx.beep()], [6.3, () => { B1.on = false; K.snd.fx.slide(false); }], [6.5, () => thud(1)], [6.62, () => K.snd.fx.boing()], [6.95, () => K.snd.fx.moo(0.7)], [7.1, () => K.say(pilot, 'alien', 4, { shout: true, pitch: 1.3 })],
        [7.4, () => { B1.on = B2.on = true; tried = 2; K.snd.game('power'); K.snd.game('ray'); }], [7.8, () => K.snd.fx.rumble(2.2, 1.2)], [8.6, () => K.snd.fx.beep()], [8.9, () => K.snd.fx.beep()], [9.0, () => K.say(pilot, 'alien', 5, { shout: true, pitch: 1.5 })], [9.2, () => K.snd.fx.beep()], [9.4, () => K.snd.fx.beep()],
        [9.6, () => K.snd.fx.squeak()], [9.75, () => K.snd.fx.whistleFall()], [10.1, () => { B1.on = B2.on = false; thud(1.4); K.snd.fx.moo(1); }], [TX, crash], [TX + 0.28, () => { for (let i = 0; i < 12; i++) fx.puff('flame', V(X.x + rnd(-1.4, 1.4), rnd(0.3, 2.4), X.z + rnd(-1.4, 1.4)), rnd(1.4, 2.6)); fx.sparks(V(X.x, 1, X.z), 30, { c: [0xffffff, 0x9affc8], speed: 9, up: 9, life: 1 }); fx.shock(X, 5, 0x9affc8, 0.5); K.snd.game('blast'); K.shake(0.5); }],
        [11.7, () => { K.snd.fx.boing(0.7); fx.puff('dust', V(1.2, 0.1, 1.7), 0.8); }], [12.5, () => { K.snd.fx.cough(); fx.puff('smoke', V(1.2, 0.7, 1.75), 0.5); }], [13.1, () => K.snd.fx.moo(0.9)], [13.45, () => K.snd.fx.bonk()],
      ],
      update(t, dt) {
        /* the saucer: over she comes; sagging on the first go and springing back; lower and lower on the second, shaking, tilting,
           sparks and smoke; then pulled down after the cow, and over onto its side into the pasture */
        if (!boom) { let x = 0, y = H1, z = CZ, tilt = 0, wob = 0;
          if (t < 4.4) { const k = span(t, 2.4, 4.3, ease.out); x = 30 * (1 - k); y = 16 + (H1 - 16) * k + Math.sin(k * PI) * 1.2; z = -24 + (CZ + 24) * k; tilt = (1 - k) * 0.35; }
          else if (t < 6.3) { const k = span(t, 4.8, 6.2, ease.in); y = H1 - 0.75 * k; wob = 0.035 * k; tilt = Math.sin(t * 9) * 0.08 * k; }
          else if (t < 7.4) { y = H1 - 0.75 + 1.1 * span(t, 6.3, 6.7, ease.back) - 0.05 * span(t, 6.7, 7.4); tilt = Math.sin(t * 14) * 0.12 * (1 - span(t, 6.3, 7.2)); }
          else if (t < 9.75) { const k = span(t, 7.8, 9.6, ease.in); y = H1 + 0.3 - 1.5 * k; wob = 0.03 + 0.07 * k; tilt = Math.sin(t * 11) * 0.24 * k; }
          else if (t < 10.1) { y = H1 - 1.2 - 1.4 * span(t, 9.75, 10.1, ease.in); wob = 0.1; tilt = 0.3; }
          else { const k = span(t, 10.1, TX, ease.in); y = H1 - 2.6 - 1.5 * k; x = X.x * k; z = CZ + (X.z - CZ) * k; tilt = 0.3 + 1.0 * k; ship.rotation.y += dt * 9; }
          ship.position.set(x + Math.sin(t * 31) * wob, y + Math.sin(t * 1.7) * 0.06 + Math.sin(t * 43) * wob, z + Math.cos(t * 37) * wob); ship.rotation.z = tilt; ship.rotation.x = tilt * 0.5;
          if (tried === 2 && t > 8.0 && t < TX) { smokeT -= dt; if (smokeT <= 0) { smokeT = 0.12; const a = rnd(0, 6.28), p = V(ship.position.x + Math.cos(a) * 1.3, ship.position.y, ship.position.z + Math.sin(a) * 1.3); if (Math.random() < 0.6) fx.sparks(p, 5, { c: [0xffffff, 0xffd24a], speed: 4, up: 1, life: 0.5 }); else fx.puff('smoke', p, 0.7); } }
          if (t > 6.0 && t < 6.3) B1.on = Math.sin(t * 60) > -0.2; if (t > 9.3 && t < 10.1) B2.on = Math.sin(t * 50) > -0.3; }
        glow.intensity = boom ? 0 : (B1.on ? 6 : 0) + (B2.on ? 6 : 0); fire.intensity = boom ? (4 + 9 * (1 - span(t, TX, TX + 2.5))) * (0.85 + Math.sin(t * 23) * 0.15) : 0;
        /* her: chewing; up a little, and down; up a bit more, and down for good. She never stops chewing for long */
        let cy = 0; if (t > 4.6 && t < 6.5) cy = 0.8 * span(t, 4.6, 6.1, ease.out) * (1 - span(t, 6.3, 6.5, ease.in)); else if (t > 7.5 && t < 10.1) cy = 1.75 * span(t, 7.5, 9.6) * (1 - span(t, 9.75, 10.1, ease.in));
        cow.position.y = cy; cow.rotation.z = cy > 0 ? Math.sin(t * 5) * 0.07 : 0; cow.rotation.x = cy > 0 ? Math.sin(t * 3.7) * 0.05 : 0; cow.rotation.y = -0.6 + (cy > 0 ? (t - 4.6) * 0.25 : 0) * 0 + Math.sin(t * 0.7) * 0.02;
        head.rotation.z = cy > 0 || (t > 3.2 && t < 4.6) ? 0.5 : t > TX && t < 11.6 ? 0.25 : t > 12.9 && t < 13.5 ? -0.05 : Math.sin(t * 7) * 0.05 - 0.15; head.rotation.y = t > 11.8 ? -0.5 * span(t, 11.8, 12.3) : 0;
        for (const c of others) { const u = c.userData; if (u.up) { c.position.y += (0 - c.position.y) * Math.min(1, dt * 6); u.head.rotation.z = 0.35; } }
        mill.rotation.z += dt * 0.8; for (const f of flies) f.m.position.set(f.x + Math.sin(t * 0.6 + f.p) * 0.6, f.y + Math.sin(t * 1.3 + f.p * 2) * 0.25, f.z + Math.cos(t * 0.5 + f.p) * 0.6), f.m.visible = Math.sin(t * 2.2 + f.p * 3) > -0.3;
        /* the wreck: bits of hull, the dome rolling off, the pilot thrown clear to land beside her */
        for (const b of bits) if (b.on) { b.v.y -= 14 * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += b.s.x * dt; b.m.rotation.z += b.s.z * dt; if (b.m.position.y < 0.06 && b.v.y < 0) { b.m.position.y = 0.06; b.m.rotation.set(0, b.m.rotation.y, 0); b.on = false; } }
        if (dome.visible && dv.lengthSq()) { dv.y -= 14 * dt; dome.position.addScaledVector(dv, dt); dome.rotation.x += dt * 6; if (dome.position.y < 0.4 && dv.y < 0) { dome.position.y = 0.4; if (dv.y < -3) { dv.y *= -0.45; dv.x *= 0.6; dv.z *= 0.6; } else { dv.set(0, 0, 0); dome.rotation.set(PI, 0, 0); dome.position.y = 0.36; } } }
        if (alien.visible) { const k = span(t, TX, 11.7, ease.lin); alien.position.set(X.x + (1.2 - X.x) * k, Math.sin(k * PI) * 4.2, X.z + (1.75 - X.z) * k); alien.rotation.set(k < 1 ? t * 9 : t > 13.4 ? -PI / 2 * span(t, 13.4, 13.6) : 0, 0.4, k < 1 ? 0 : t < 13.4 ? Math.sin(t * 6) * 0.12 : 0); if (t > 13.4) alien.position.y = 0.08 * span(t, 13.4, 13.6); }
      } };
  },

};
