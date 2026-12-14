/* Beam 'Em Up! cinematics: 12 We Come in Pieces, 13 Take Me to Your Leader, 14 The Cow Incident (the saucer), 15 Something Beneath Us,
   16 Parallel Parking, 17 First Steps (the Longshanks walker). The game's own saucer, tractor beam and walker, its pilot and driver
   (the little green aliens); see director.js. */
import { V, rnd, span, ease, clamp, pick } from './kit.js';

const DAY = [[0, '#5a9ae0'], [0.45, '#a8d0f0'], [0.55, '#f0f4f0'], [1, '#6a7a5a']];
const NIGHT = [[0, '#02030a'], [0.3, '#0a0e24'], [0.48, '#1a2a4a'], [0.54, '#2a3a50'], [1, '#081008']];
const DUSK = [[0, '#14102a'], [0.35, '#4a2a5a'], [0.48, '#e07a5a'], [0.55, '#ffc87a'], [1, '#2a2a2a']];

/* a crowd of onlookers; returns them */
function crowd(K, n, x0, x1, z0, z1, face = Math.PI) { const out = []; for (let i = 0; i < n; i++) { const p = K.person(undefined, { at: V(rnd(x0, x1), 0, rnd(z0, z1)) }); p.rotation.y = face + rnd(-0.4, 0.4); out.push(p); } return out; }
/* lift something up a beam: spiralling, spinning, shrinking into the ship */
function lift(L, o, t0, d, ship) { L.push({ o, t0, d, p: o.position.clone(), s: o.scale.clone(), ship, a: Math.random() * 6 }); }
function liftTick(L, t) { for (const it of L) { const k = clamp((t - it.t0) / it.d); if (k <= 0) continue; const sp = it.ship.position, e = ease.in(k), r = (1 - e) * 0.5;
  it.o.position.set(it.p.x + (sp.x - it.p.x) * e + Math.cos(it.a + t * 3) * r, it.p.y + (sp.y - 0.3 - it.p.y) * e, it.p.z + (sp.z - it.p.z) * e + Math.sin(it.a + t * 3) * r); it.o.rotation.y += 0.05; it.o.rotation.z = Math.sin(t * 3 + it.a) * 0.3 * k;
  it.o.scale.copy(it.s).multiplyScalar(Math.max(0.001, 1 - Math.max(0, k - 0.75) * 4)); if (k >= 1) it.o.visible = false; } }
/* the walker's foot came down: dust, a thump, a little shake */
function stomp(K, W, crush) { for (const p of W.planted) { const w = V(W.x + (p.x - W.x / W.s) * W.s, 0.05, W.z + (p.z - W.z / W.s) * W.s); K.fires().puff('dust', w, 1.2); if (crush) { K.fires().scorch && K.fires().scorch(w, 0.6); } } if (W.planted.length) { K.snd.game('stomp'); K.shake(crush ? 0.45 : 0.2); } }

export default {
  /* ---------- 12 WE COME IN PIECES (rebuilt Dec 14 to Sean's brief): a welcome ceremony on the green outside town: the banner, the red
     carpet, a podium and a microphone, the army in two neat rows with a tank on each side and its general, the townsfolk behind a rope.
     The saucer comes down; in its tractor beam the alien ambassador (the games' own Alien, ray gun on its hip) floats down, walks the
     carpet to the microphone: "WE COME IN PEACE." Cheers. In the front row someone lets a white dove go, and it flutters up toward
     the podium. The alien looks up, takes it for an attack, and zaps it to feathers: "A WHITE BIRD?! THIS MEANS WAR!" It blasts the
     general and the soldiers, the tanks fire back off the saucer's shield, it runs back up the beam, and the saucer turns its ray on
     the tanks. Then more saucers come down over the town, and the war starts. Seen through Camera & Effects' HORROR look ---------- */
  pieces(K) {
    K.sky(DUSK); K.fog(0x5a4a5a, 28, 120); K.light({ sky: 0xffe0d0, ground: 0x3a3a2a, hemi: 1.5, sun: 0xffd0a0, sunK: 1.2, at: [-6, 8, 12] });
    K.ground(0x5a7a3a, 240, 240, -0.02); const city = K.town({ cols: 9, rows: 7, seed: 19, rows0: [3] }); const fx = K.fires();
    const SZ = 12.6, PZ = 15.6; /* where the saucer sets down; the podium */
    K.box(0.9, 0.02, 2.6, 0xb81c26, 0, 0.012, 14.2); const pod = K.group(0, 0, PZ); K.box(0.42, 0.36, 0.26, 0x6a4a2a, 0, 0.18, 0, pod); K.box(0.48, 0.03, 0.34, 0x8a6a3a, 0, 0.375, 0, pod); K.cyl(0.012, 0.16, 0.012, 0x333333, 0, 0.47, -0.08, pod); K.ball(0.035, 0.045, 0.035, 0x222222, 0, 0.56, -0.1, pod);
    const seal = K.sign(['WELCOME'], 0.36, 0.16, { bg: '#1a2a6a', fg: '#ffd24a', size: 0.07 }); seal.position.set(0, 0.2, 0.135); pod.add(seal);
    const banner = K.sign(['WELCOME, VISITORS!'], 3.4, 0.5, { bg: '#ffd24a', fg: '#a8180a', size: 0.3, double: true }); banner.position.set(0, 1.95, 14.0); K.scene.add(banner); for (const x of [-1.75, 1.75]) K.box(0.06, 2.2, 0.06, 0x555560, x, 1.1, 14.0);
    for (const x of [-2.4, 2.4]) { const f = K.box(0.03, 1.1, 0.03, 0x777780, x, 0.55, 15.0); void f; K.box(0.34, 0.2, 0.01, 0x2a4ac8, x + 0.18, 1.0, 15.0); K.box(0.34, 0.07, 0.012, 0xd8282a, x + 0.18, 0.95, 15.0); }
    K.box(6.6, 0.03, 0.03, 0xd8282a, 0.6, 0.55, 18.2); for (const x of [-2.7, 0.6, 3.9]) K.box(0.05, 0.55, 0.05, 0xc8c8c8, x, 0.27, 18.2); /* the crowd's rope */
    /* the army: the general, two rows of soldiers, a tank each side */
    const general = K.soldier({ at: V(1.35, 0, 16.5) }); general.scale.setScalar(0.32); general.rotation.y = Math.PI - 0.5; K.ball(0.12, 0.06, 0.12, 0xd8b030, 0, 2.45, 0, general);
    const troops = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const s = K.soldier({ at: V(-3.7 + i * 0.5 + r * 0.25, 0, 16.6 + r * 0.6) }); s.rotation.y = Math.PI + 0.35; troops.push(s); }
    const tanks = [K.tank({ at: V(-4.8, 0, 15.6) }), K.tank({ at: V(4.6, 0, 15.6) })]; tanks[0].rotation.y = Math.PI + 0.5; tanks[1].rotation.y = Math.PI - 0.5;
    /* the townsfolk, and the one with the dove */
    const folk = []; for (let i = 0; i < 14; i++) { const p = K.person(undefined, { at: V(-2.3 + (i % 7) * 0.9 + rnd(-0.15, 0.15), 0, 18.7 + ((i / 7) | 0) * 0.7 + rnd(-0.1, 0.1)) }); p.rotation.y = Math.PI + rnd(-0.3, 0.3); folk.push(p); }
    const hippie = K.person('pink', { at: V(0.85, 0, 18.6) }); hippie.rotation.y = Math.PI - 0.15; K.ball(0.5, 0.18, 0.5, 0xff8ad8, 0, 2.55, 0, hippie); folk.push(hippie);
    const dove = K.dove(); dove.scale.setScalar(0.7); dove.userData.flap = 0;
    /* the saucer, its beam, and the ambassador */
    const ship = K.ship({ s: 0.62 }); ship.position.set(0, 16, SZ - 6); const B = K.beam(ship, { R: 0.55 }), shield = ship.userData.shield;
    const amb = K.alien({ at: V(0, 0, SZ), s: 0.3 }); amb.visible = false; const tip = V(); let aimA = 0, aimY = 0;
    K.pose(amb, (u) => { if (aimA) { u.armR.rotation.x = aimA; u.armR.rotation.z = -0.15; } if (aimY) u.head.rotation.x = aimY; });
    K.pose(general, (u) => { if (K.t > 9.2 && K.t < 11) { u.armR.rotation.x = -2.5; u.armR.rotation.z = -0.5; } });
    const gun = () => { amb.updateMatrixWorld(true); return amb.userData.armR.localToWorld(tip.set(0, -0.82, 0.1)); };
    /* the war: more saucers over the town */
    const fleet = [[-5, 5.2, 4], [4.2, 5.8, 2], [0.5, 7, -3], [-2.5, 6.4, -6]].map(([x, y, z], i) => { const s = K.ship({ s: 0.9 + i * 0.1 }); s.position.set(x * 3, y + 18, z - 10); s.userData.to = V(x, y, z); s.visible = false; return s; });
    const fly = [], feathers = [], targets = city.blds.filter((b) => b.pos.z > -8).sort(() => Math.random() - 0.5);
    const blast = (o, dir) => { fly.push({ o, t0: K.t, v: V(dir * rnd(1.2, 2.2), rnd(3.2, 4.4), rnd(1.0, 2.0)), s: V(rnd(-9, 9), rnd(-6, 6), rnd(-9, 9)) }); K.walk(o, 0); fx.puff('dust', o.position.clone().add(V(0, 0.3, 0)), 0.9); K.flash(0.12); };
    let ampT = -1, warI = 0, nextWar = 0;
    return { dur: 24, logo: { at: 21.6, style: 'beam' }, post: 'horror', song: ['beam-beam-baby', 136.5, 12.9],
      subs: [[7.5, 2.2, '"WE COME IN PEACE."'], [12.9, 2.3, '"A WHITE BIRD?! THIS MEANS WAR!"']],
      shots: [
        { at: 0, p0: [5.6, 2.4, 23.5], p1: [4.6, 2.0, 22], l0: [0, 1.6, 14.5], l1: [0, 2.4, 13], fov0: 46 },
        { at: 2.6, p0: [-0.7, 0.3, 17.8], l0: [0, 4.2, SZ], l1: [0, 1.8, SZ], fov0: 50 },
        { at: 4.6, p0: [-0.8, 1.0, 18.0], p1: [-0.7, 0.95, 17.5], l0: [0, 1.0, SZ + 0.6], l1: [0, 0.6, PZ - 1], fov0: 40 },
        { at: 7.2, p0: [0.55, 0.5, 17.3], p1: [0.45, 0.5, 16.9], l0: [0, 0.58, PZ - 0.35], fov0: 30 },
        { at: 9.4, p0: [-0.5, 0.7, 16.2], p1: [-0.4, 0.68, 16.5], l0: [0.85, 0.55, 18.6], fov0: 36 },
        { at: 10.9, p0: [2.6, 0.75, 18.4], l0: [0.5, 1.1, 16.6], l1: [0.25, 1.3, 16.1], fov0: 40 },
        { at: 11.8, p0: [1.7, 0.45, 14.5], l0: [0.15, 0.85, 16.0], fov0: 40 },
        { at: 12.9, p0: [0.3, 0.4, 16.7], p1: [0.25, 0.4, 16.45], l0: [0, 0.62, PZ - 0.35], fov0: 34 },
        { at: 13.6, p0: [0.55, 0.8, PZ - 1.3], p1: [0.45, 0.78, PZ - 1.1], l0: [-2.4, 0.5, 16.9], fov0: 46 },
        { at: 15.1, p0: [-6.6, 0.75, 19.4], p1: [-6.2, 0.8, 19.0], l0: [0, 1.4, SZ], fov0: 44 },
        { at: 16.2, p0: [2.2, 0.8, 18.2], l0: [0, 1.2, SZ + 0.6], l1: [0, 2.2, SZ], fov0: 42 },
        { at: 17.6, p0: [7.5, 3.0, 25], p1: [6.4, 3.6, 26.5], l0: [0, 2.4, 8], fov0: 48 },
        { at: 19.7, p0: [1.4, 0.4, 22.5], p1: [1.2, 0.42, 21.8], l0: [0, 2.6, 10], fov0: 52 },
        { at: 21.6, p0: [0, 2.4, 25], p1: [0, 4.2, 29], l0: [0, 3, 8], l1: [0, 3.6, 6], fov0: 46, e: 'out' },
      ],
      ev: [
        [0.3, () => K.say(folk[2], 'woman', 3, { vowel: 'o' })], [1.1, () => K.say(general, 'man', 3, { vowel: 'a', pitch: 0.9 })], [2.6, () => { K.snd.fx.rumble(3, 0.7); K.snd.game('whoop'); }],
        [4.5, () => { B.on = true; K.snd.game('ray'); amb.visible = true; }], [6.1, () => { B.on = false; K.walk(amb, 0.5); }], [7.1, () => K.walk(amb, 0)],
        [7.5, () => K.say(amb, 'alien', 7, {})], [9.3, () => { K.snd.game('whoop'); for (const p of folk) p.userData.cheer = 1; }], [9.6, () => K.say(folk[5], 'man', 2, { shout: true })],
        [10.2, () => { dove.userData.flap = 7; K.snd.game('flap'); K.say(hippie, 'woman', 3, { vowel: 'aa', pitch: 1.2 }); }], [10.9, () => K.snd.game('flap')],
        [11.8, () => { K.snd.fx.beep(1600, 0.08); }], [12.15, () => { const at = dove.getWorldPosition(V()); K.ray(gun(), at, 0x7dff3a, 0.35, 0.05); K.snd.game('laser'); dove.visible = false; for (let i = 0; i < 18; i++) { const f = K.box(0.06, 0.006, 0.1, 0xffffff, at.x, at.y, at.z); feathers.push({ o: f, v: V(rnd(-1, 1), rnd(0, 1.4), rnd(-1, 1)), s: rnd(-6, 6) }); } fx.puff('dust', at, 0.7); K.snd.game('pop'); }],
        [12.5, () => { for (const p of folk) p.userData.cheer = 0; K.say(folk[1], 'woman', 2, { ask: true, pitch: 1.2 }); }],
        [12.9, () => K.say(amb, 'alien', 6, { shout: true })],
        [13.7, () => { K.ray(gun(), general.position.clone().add(V(0, 0.4, 0)), 0x7dff3a, 0.3); K.snd.game('laser'); blast(general, 1); K.snd.game('scream'); }],
        ...troops.map((s, i) => [14.0 + i * 0.13, () => { K.ray(i % 3 ? gun() : ship.position.clone().add(V(0, -0.3, 0)), s.position.clone().add(V(0, 0.35, 0)), 0x7dff3a, 0.25); if (i % 2 === 0) K.snd.game('laser'); blast(s, -0.6); }]),
        [13.9, () => { for (const p of folk) { p.userData.run = p.position.x < 0.6 ? -1 : 1; p.rotation.y = p.userData.run * Math.PI / 2 + rnd(-0.3, 0.3); K.walk(p, 2); } K.snd.game('scream'); }], [14.6, () => K.say(folk[3], 'man', 3, { shout: true, pitch: 1.6 })],
        [15.2, () => { ampT = K.t; K.walk(amb, 2); aimA = 0; }],
        [15.4, () => { K.snd.game('boom'); shield.visible = true; fx.explode(ship.position.clone().add(V(-0.9, 0.1, 0.6)), 1.4); K.shake(0.4); }], [15.9, () => { K.snd.game('boom'); fx.explode(ship.position.clone().add(V(0.9, 0.2, 0.6)), 1.4); K.shake(0.4); }], [16.4, () => { shield.visible = false; }],
        [16.3, () => { B.on = true; K.snd.game('ray'); }], [17.3, () => { B.on = false; amb.visible = false; }],
        [17.6, () => { for (const s of fleet) s.visible = true; K.snd.game('whoop'); }],
        ...tanks.map((tk, i) => [18.1 + i * 0.5, () => { K.ray(ship.position.clone().add(V(0, -0.3, 0)), tk.position.clone().add(V(0, 0.4, 0)), 0x7dff3a, 0.35, 0.08); K.snd.game('laser'); fx.explode(tk.position.clone().add(V(0, 0.4, 0)), 2.4); fx.ignite(tk.position.clone(), 0.6, 2.4); K.snd.game('boom'); K.shake(0.6); tk.userData.hit = K.t; }]),
      ],
      update(t, dt) {
        /* the saucer: down out of the sky, a hover over the carpet, up again for the war */
        const sy = t < 2.6 ? 16 : t < 4.4 ? 16 - span(t, 2.6, 4.4, ease.out) * 14.5 : t < 17.4 ? 1.5 + Math.sin(t * 1.6) * 0.05 : 1.5 + span(t, 17.4, 18.8, ease.io) * 3.2;
        ship.position.set(0, sy, t < 4.4 ? SZ - 6 + span(t, 2.6, 4.4) * 6 : SZ); ship.userData.pilot.position.y = 0.42 + (t > 4.4 && t < 17.4 ? 0.2 : 0);
        /* the ambassador: down the beam, along the carpet to the microphone; back again at the double */
        if (t >= 4.5 && t < 6.1) { amb.position.set(0, (1 - span(t, 4.5, 6.0, ease.out)) * 1.2, SZ); amb.rotation.y = Math.sin(t * 2) * 0.4; }
        else if (t >= 6.1 && t < 7.1) { amb.position.set(0, 0, SZ + span(t, 6.1, 7.1, ease.lin) * (PZ - 0.35 - SZ)); amb.rotation.y = 0; }
        else if (t >= 7.1 && t < 15.2) { amb.position.set(0, 0, PZ - 0.35); }
        if (t >= 7.1 && t < 11.7) amb.rotation.y = Math.sin(t * 0.9) * 0.15;
        if (t >= 11.7 && t < 12.9) { aimY = -0.45 * span(t, 11.7, 11.95); aimA = -2.5 * span(t, 11.85, 12.1); amb.rotation.y = 0.18; }
        if (t >= 12.9 && t < 13.6) { aimY = 0; aimA = -0.6; amb.rotation.y = 0; }
        if (t >= 13.6 && t < 15.2) { const k = span(t, 13.6, 15.0), want = 0.6 + (-1.15 - 0.6) * k; amb.rotation.y = want; aimA = -1.5; }
        if (ampT >= 0 && t < 17.3) { const k = span(t, ampT, ampT + 1.0, ease.lin); amb.rotation.y = Math.PI; amb.position.set(0, t > 16.3 ? span(t, 16.3, 17.3, ease.in) * 1.5 : 0, PZ - 0.35 - k * (PZ - 0.35 - SZ)); if (t > 16.3) amb.scale.setScalar(0.3 * (1 - span(t, 16.9, 17.3) * 0.9)); }
        /* the dove: in the hands, let go, fluttering up toward the podium */
        if (dove.visible) { if (t < 10.2) { const h = hippie.getWorldPosition(V()); dove.position.set(h.x, 0.5 + Math.sin(t * 2) * 0.01, h.z - 0.14); dove.rotation.set(0, Math.PI, 0); } else { const k = span(t, 10.2, 12.1, ease.lin); dove.position.set(0.85 - 0.55 * k + Math.sin(t * 3) * 0.06, 0.55 + 0.85 * Math.sin(k * Math.PI * 0.6) + Math.sin(t * 9) * 0.03, 18.5 - 2.4 * k); dove.rotation.set(-0.25, Math.PI + 0.2, Math.sin(t * 4) * 0.2); } }
        for (const f of feathers) { f.v.y -= dt * 1.6; f.v.multiplyScalar(Math.exp(-dt * 2.2)); f.o.position.addScaledVector(f.v, dt); f.o.position.y = Math.max(0.01, f.o.position.y); f.o.rotation.x += f.s * dt; f.o.rotation.z += f.s * 0.7 * dt; }
        /* blasted: flung up and back, spinning, down on their backs in the grass */
        for (const F of fly) { const o = F.o; if (o.userData.down) continue; F.v.y -= dt * 9; o.position.addScaledVector(F.v, dt); o.rotation.x += F.s.x * dt; o.rotation.z += F.s.z * dt; if (Math.random() < dt * 20) fx.puff('dust', o.position.clone().add(V(0, 0.2, 0)), 0.4);
          if (o.position.y <= 0 && t - F.t0 > 0.3) { o.position.y = 0.04; o.rotation.set(-Math.PI / 2, o.rotation.y, 0); o.userData.down = true; fx.puff('dust', o.position.clone(), 0.8); } }
        /* the crowd: cheering, then running for it */
        for (const p of folk) { if (p.userData.cheer) p.position.y = Math.abs(Math.sin(t * 9 + p.position.x * 3)) * 0.05; else if (!p.userData.run) p.position.y = 0; if (p.userData.run) { p.position.y = 0; p.position.x += Math.sin(p.rotation.y) * dt * 1.8; p.position.z += Math.cos(p.rotation.y) * dt * 1.8; } }
        if (!hippie.userData.run) hippie.rotation.y = Math.PI - 0.15 + (t > 10.2 && t < 12.2 ? -0.4 * span(t, 10.2, 11.2) : 0);
        for (const tk of tanks) { if (tk.userData.hit) { const k = Math.min(1, (t - tk.userData.hit) / 0.8); tk.position.y = Math.sin(k * Math.PI) * 0.8; tk.rotation.z = k * 1.6 * Math.sign(tk.position.x); } else if (t > 15.2 && t < 16.3 && tk.userData.turret) tk.userData.turret.rotation.y = Math.sin(t * 2) * 0.05; }
        /* the war: the fleet sweeps in and rains rays on the town */
        for (const s of fleet) if (s.visible) { const k = span(t, 17.6, 19.4, ease.out), to = s.userData.to; s.position.set(to.x + (1 - k) * to.x * 2, to.y + (1 - k) * 18 + Math.sin(t * 1.4 + to.x) * 0.15, to.z + (1 - k) * -10); }
        if (t > 18.6 && t > nextWar && targets.length) { nextWar = t + 0.28; const s = fleet[warI % fleet.length], b = targets[warI % targets.length]; warI++; const at = b.pos.clone(); at.y = 0.7;
          K.ray(s.position.clone().add(V(0, -0.3, 0)), at, 0x7dff3a, 0.35, 0.07); fx.explode(at, 1.8); if (warI % 2) fx.ignite(V(at.x, 0.2, at.z), 0.6, 2); if (warI % 3 === 0) K.hide(b); if (warI % 2 === 0) K.snd.game('boom'); else K.snd.game('laser'); K.shake(0.25); }
      } };
  },

  /* ---------- 13 TAKE ME TO YOUR LEADER: the hot dog stand on the corner, a customer, a hot dog. A shadow falls over the whole street:
     a saucer as big as the town. A thin beam takes just the hot dog. A pause. Then a wide beam takes the stand, the vendor, the
     buildings, the cars. And drops back one napkin, into the customer's hand ---------- */
  leader(K) {
    K.sky(DAY); K.fog(0xb8c8d8, 26, 120); const lt = K.light({ sky: 0xffffff, ground: 0x4a4a3a, hemi: 1.5, sun: 0xfff4e0, sunK: 1.2 });
    K.ground(0x5a7a3a, 260, 260, -0.02); const city = K.town({ cols: 11, rows: 7, seed: 47, rows0: [3] });
    const stand = K.group(0.6, 0, 12.4); K.box(1.0, 0.6, 0.5, 0xffffff, 0, 0.3, 0, stand); K.box(1.05, 0.08, 0.55, 0xd84a3a, 0, 0.62, 0, stand); for (const x of [-0.45, 0.45]) K.box(0.03, 0.6, 0.03, 0x888888, x, 0.95, 0, stand);
    const umb = K.cone(1.5, 0.3, 1.5, 0xffd24a, 0, 1.36, 0, stand); umb.rotation.y = 0.4; const sign = K.sign(['HOT DOGS'], 0.9, 0.22, { bg: '#d84a3a', fg: '#fff', size: 0.16 }); sign.position.set(0, 0.42, 0.26); stand.add(sign);
    const vendor = K.person('worker', { at: V(0.6, 0, 12.0) }), cust = K.person('hoodie', { at: V(0.6, 0, 13.4) }); cust.rotation.y = Math.PI;
    const dog = K.group(0, 0, 0); K.cyl(0.05, 0.22, 0.05, 0xc8503a, 0, 0, 0, dog).rotation.z = Math.PI / 2; K.box(0.2, 0.05, 0.08, 0xe8b870, 0, -0.03, 0, dog); dog.visible = false; const nap = K.box(0.14, 0.005, 0.14, 0xffffff, 0, 0, 0); nap.visible = false;
    const folk = crowd(K, 6, -3, 3, 11, 15, 0); const cars = [K.car(undefined, V(-3, 0, 10.6)), K.car(undefined, V(3.2, 0, 11)), K.car(undefined, V(-1.5, 0, 9.4))]; cars.forEach((c) => { c.rotation.y = Math.PI / 2; });
    const ship = K.ship({ s: 7 }); ship.position.set(-80, 26, 4); ship.userData.pilot.visible = true; const thin = K.beam(ship, { R: 0.25 }), wide = K.beam(ship, { R: 9 }); const L = [];
    const shade = K.ground(0x000000, 1, 1, 0.02); shade.material = K.mat(0x000000, { basic: true, op: 0.0001 }); shade.material.transparent = true; shade.scale.set(40, 40, 1); shade.position.set(0, 0.03, 6);
    return { dur: 18, music: ['space', 15.2], logo: { at: 15.4, style: 'beam' },
      shots: [
        { at: 0, p0: [2.4, 0.9, 15.4], p1: [1.9, 0.8, 14.8], l0: [0.6, 0.6, 12.6], fov0: 38 },
        { at: 2.8, p0: [2.4, 0.5, 14.8], l0: [0.6, 0.8, 13.4], l1: [0.6, 6, 4], fov0: 46, e: 'out' },
        { at: 4.4, p0: [0, 0.4, 17], p1: [0, 0.4, 18], l0: [0, 8, 2], fov0: 70 },
        { at: 6.4, p0: [2.6, 1.0, 14.2], l0: [0.6, 0.9, 13.4], l1: [0.4, 3.4, 11.6], fov0: 36 },
        { at: 8.6, p0: [1.6, 0.8, 14.3], l0: [0.6, 0.72, 13.0], fov0: 32 },
        { at: 9.6, p0: [-6, 2.4, 20], p1: [-4, 4, 22], l0: [0, 2, 10], l1: [0, 7, 6], fov0: 52 },
        { at: 13.4, p0: [1.75, 0.85, 13.75], p1: [1.65, 0.82, 13.65], l0: [0.62, 0.75, 13.45], fov0: 32 },
        { at: 15.4, p0: [0, 1.4, 18], p1: [0, 2.4, 22], l0: [0, 3, 8], l1: [0, 6, 4], fov0: 50, e: 'out' },
      ],
      ev: [
        [0.4, () => K.say(cust, 'man', 3, { vowel: 'a' })], [1.4, () => { dog.visible = true; K.say(vendor, 'old', 2); K.snd.game('coin'); }], [2.8, () => K.snd.fx.rumble(4, 1)], [3.4, () => K.say(cust, 'man', 2, { ask: true })],
        [4.4, () => { K.snd.game('whoop'); K.say(folk[0], 'woman', 3, { shout: true }); }], [6.5, () => { thin.on = true; K.snd.game('ray'); lift(L, dog, 6.6, 1.6, ship); }], [8.2, () => { thin.on = false; K.say(ship.userData.pilot, 'alien', 3, { pitch: 1.3 }); }],
        [8.7, () => K.say(cust, 'man', 2, { slow: 1.6 })], [9.6, () => { wide.on = true; K.snd.game('ray'); K.snd.fx.rumble(3, 1.2);
          lift(L, stand, 9.8, 2.2, ship); lift(L, vendor, 10.0, 2.2, ship); cars.forEach((c, i) => lift(L, c, 10.2 + i * 0.3, 2.4, ship)); folk.forEach((p, i) => lift(L, p, 10.4 + i * 0.15, 2.4, ship));
          let n = 0; for (const x of city.blds) if (!x.done && x.pos.z > -2 && Math.abs(x.pos.x) < 12 && n++ < 8) { x.done = true; lift(L, x.obj, 10.6 + n * 0.25, 2.6, ship); } }],
        [10.6, () => K.say(vendor, 'old', 3, { shout: true, pitch: 1.6 })], [12.6, () => { wide.on = false; }], [13.4, () => { nap.visible = true; K.snd.fx.slide(false, 0.6); }], [14.4, () => K.say(ship.userData.pilot, 'alien', 2, {})], [14.6, () => K.say(cust, 'man', 1, { ask: true })],
      ],
      update(t, dt) {
        const k = span(t, 2.8, 5.6, ease.out); ship.position.set(-80 + 80 * k, 26 - 8 * k, 4); shade.material.opacity = 0.35 * k; if (K.sun) K.sun.intensity = 1.2 - 0.7 * k; if (t > 15) ship.position.y = 18 + (t - 15) * (t - 15) * 3;
        dog.position.copy(cust.position).add(V(0.1, 0.72, 0.15)); if (t > 6.6) { /* (lifted: liftTick moves it) */ }
        if (nap.visible) { nap.position.set(0.65, Math.max(0.72, 18 - (t - 13.4) * 16), 13.5); nap.rotation.y = t * 2; }
        for (const p of folk) if (t > 4.4 && t < 9.6) { p.rotation.y = Math.PI * 0.95; }
        liftTick(L, t);
      } };
  },

  /* ---------- 14 THE COW INCIDENT: night, a field, one cow. The saucer hums over and beams her up... and she plants her feet. The beam
     strains; the saucer is the one that comes down, wobbling, into the dirt. The pilot climbs out and kicks the ship. It flips over.
     (The logo comes up upside down too, and has to be put right.) ---------- */
  cow(K) {
    K.sky(NIGHT); K.fog(0x0a1020, 16, 80); K.light({ sky: 0x8a9ad8, ground: 0x10180a, hemi: 1.1, sun: 0xb0c0ff, sunK: 0.5, at: [5, 8, 6] });
    K.ground(0x2a4a22, 240, 240, -0.02); for (let i = 0; i < 9; i++) K.box(0.06, 0.4, 0.06, 0x8a7a5a, -6 + i * 1.5, 0.2, -1); K.box(12, 0.05, 0.04, 0x8a7a5a, 0, 0.32, -1);
    const barn = K.group(-4, 0, -4); K.box(2.6, 1.6, 2, 0xa8322a, 0, 0.8, 0, barn); const r = K.box(1.5, 1.5, 2.1, 0x4a2a22, 0, 1.6, 0, barn); r.rotation.z = Math.PI / 4;
    for (let i = 0; i < 30; i++) K.ball(0.06, 0.06, 0.06, K.mat(0xffffff, { basic: true }), rnd(-30, 30), rnd(10, 24), rnd(-50, -25));
    const cow = K.cow({ s: 0.5 }); cow.position.set(0, 0, 2); cow.rotation.y = 0.3; K.rebase(cow);
    const ship = K.ship({ s: 0.8 }); ship.position.set(14, 8, -6); const pilot = ship.userData.pilot, B = K.beam(ship, { R: 0.75 }); const alien = K.group(0, 0, 0); alien.visible = false;
    { const sk = K.mat(0x7dd84a); K.ball(0.18, 0.2, 0.18, sk, 0, 0.4, 0, alien); K.ball(0.13, 0.18, 0.12, 0x5a3a8a, 0, 0.18, 0, alien); for (const x of [-0.05, 0.05]) K.ball(0.05, 0.07, 0.03, 0x0a0a12, x, 0.42, 0.08, alien); for (const x of [-0.04, 0.04]) K.box(0.04, 0.12, 0.04, sk, x, 0.05, 0, alien); }
    let kick = 0; const fx = K.fires();
    return { dur: 16, music: ['space', 6], logo: { at: 13.4, style: 'flip', sing: 1.4 },
      shots: [
        { at: 0, p0: [2.6, 0.8, 6], p1: [2.2, 0.7, 5.2], l0: [0, 0.4, 2], fov0: 40 },
        { at: 2.4, p0: [-1.5, 0.3, 4.5], l0: [3, 3, -2], l1: [0.5, 3, 1], fov0: 50, e: 'out' },
        { at: 4.4, p0: [1.4, 0.5, 3.6], p1: [1.2, 0.45, 3.3], l0: [0, 0.45, 2], fov0: 32 },
        { at: 6.0, p0: [3.2, 1.6, 6.5], l0: [0, 1.4, 2], l1: [0, 1, 2], fov0: 44 },
        { at: 9.0, p0: [-2.6, 0.5, 5.5], p1: [-2.2, 0.6, 5], l0: [0.6, 0.5, 1.6], fov0: 40 },
        { at: 11.0, p0: [1.5, 0.65, 5.8], p1: [1.3, 0.6, 5.4], l0: [0.9, 0.4, 2.0], fov0: 36 },
        { at: 13.4, p0: [1.5, 1.2, 7], p1: [1.6, 2.2, 10], l0: [0.6, 0.6, 1.8], l1: [0.4, 1.6, 0], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.4, () => K.snd.fx.moo(0.6)], [2.4, () => K.snd.game('whoosh')], [4.4, () => { B.on = true; K.snd.game('ray'); }], [5.0, () => K.snd.fx.moo(0.9)], [5.6, () => K.say(pilot, 'alien', 3, { ask: true })],
        [6.4, () => { K.snd.fx.rumble(2.5, 0.8); K.say(pilot, 'alien', 4, { shout: true, pitch: 1.3 }); }], [7.6, () => K.snd.fx.slide(false)], [8.6, () => { B.on = false; }],
        [8.8, () => { fx.explode(V(1.2, 0.3, 1.4), 1); fx.puff('spark', V(1.2, 0.3, 1.4), 1); K.snd.game('crunch', true); K.shake(0.7); K.snd.fx.boing(); }], [9.6, () => K.snd.fx.moo(0.8)],
        [10.6, () => { alien.visible = true; K.snd.fx.squeak(); }], [11.2, () => K.say(alien, 'alien', 5, { shout: true })], [12.4, () => { kick = 1; K.snd.fx.bonk(); K.snd.game('crunch'); }], [13.0, () => K.snd.fx.moo(0.7)],
        [14.0, () => { kick = 2; K.snd.fx.bonk(); }],
      ],
      update(t, dt) {
        /* the saucer: in, hover, strain and sink (wobbling, the engine pitch with it), crash; then kicked over, and kicked back */
        let sx = 0.6, sy = 3.2, tilt = 0;
        if (t < 4.4) { const k = span(t, 2.4, 4.4, ease.out); sx = 14 - 13.4 * k; sy = 8 - 4.8 * k; } else if (t < 6.4) sy = 3.2 + Math.sin(t * 2) * 0.05; else if (t < 8.8) { const k = span(t, 6.4, 8.8, ease.in); sy = 3.2 - k * 2.7; tilt = Math.sin(t * 9) * 0.25 * k; } else { sx = 1.2; sy = 0.45; tilt = 0.35; }
        ship.position.set(sx, sy, t < 8.8 ? 2 - 0.6 * span(t, 6.4, 8.8) : 1.4); ship.rotation.x = tilt; ship.rotation.z = tilt * 0.7; if (t > 8.8) { ship.rotation.y = 0.8; }
        if (kick >= 1) { const k = span(t, 12.4, 12.9, ease.back); ship.rotation.z = 0.35 + k * (Math.PI - 0.35); ship.position.y = 0.45 + Math.sin(k * Math.PI) * 0.6 + k * 0.25; } if (kick === 2) { const k = span(t, 14, 14.5, ease.back); ship.rotation.z = Math.PI * (1 - k) + 0.1 * k; }
        /* the cow: lifted a little, then she plants her feet; head down, chewing */
        const lifted = t > 4.6 && t < 6.4 ? Math.sin(span(t, 4.6, 6.4) * Math.PI) * 0.45 : 0; cow.position.y = lifted; cow.rotation.z = t > 6.4 && t < 8.8 ? -0.1 : 0; cow.userData.head.rotation.z = t < 4.4 || t > 9 ? Math.sin(t * 7) * 0.05 - 0.15 : 0.3;
        if (alien.visible) { alien.position.set(1.0 - span(t, 10.6, 11.2) * 0.3, 0, 2.1); alien.rotation.y = -0.9 + (t > 11.2 && t < 12.4 ? 0.9 : 0); if (t > 12.2 && t < 12.6) alien.rotation.x = -0.3; else alien.rotation.x = 0; if (t > 11.2 && t < 12.2) alien.position.y = Math.abs(Math.sin(t * 10)) * 0.08; }
        pilot.visible = !alien.visible;
      } };
  },

  /* ---------- 15 SOMETHING BENEATH US: a parking lot by a crossing. A man presses the crossing button, again and again. The ground bulges;
     the parked cars bounce; the Longshanks walker rises out from underneath, cars sliding off it. It steps over to the crossing, waits
     beside him, and presses the button. WALK. It walks: every step crushes the intersection. He presses the button again ---------- */
  beneath(K) {
    K.sky(DUSK); K.fog(0x7a5a6a, 26, 110); K.light({ sky: 0xffd8c8, ground: 0x3a3438, hemi: 1.4, sun: 0xffb080, sunK: 1.1, at: [-8, 6, 6] });
    K.ground(0x5a6a4a, 240, 240, -0.02); K.town({ cols: 11, rows: 7, seed: 92, rows0: [3], cols0: [5] }); const fx = K.fires();
    const lot = K.box(7, 0.03, 4.6, 0x3a3a40, 0, 0.0, 12.2); void lot; for (let i = 0; i < 7; i++) K.box(0.05, 0.035, 1.4, 0xf0f0f0, -3 + i, 0.01, 11.2);
    const parked = []; for (let i = 0; i < 6; i++) { const c = K.car(undefined, V(-2.5 + i, 0, 11.2)); parked.push(c); } for (const c of parked) K.rebase(c);
    const post = K.group(3.9, 0, 9.6); K.box(0.07, 1.0, 0.07, 0x3a3a40, 0, 0.5, 0, post); const btn = K.box(0.14, 0.2, 0.08, 0xffd24a, 0, 0.75, 0.05, post); void btn; const push = K.sign(['PUSH', 'BUTTON'], 0.11, 0.07, { bg: '#ffd24a', fg: '#111', size: 0.028, px: 1400 }); push.position.set(0, 0.8, 0.092); post.add(push); K.ball(0.05, 0.02, 0.05, 0x222222, 0, 0.72, 0.092, post).rotation.x = Math.PI / 2; K.box(0.4, 0.4, 0.15, 0x2a2a2e, 0, 1.25, 0, post);
    const no = K.sign(["DON'T", 'WALK'], 0.34, 0.34, { bg: '#1a0808', fg: '#ff4a2a', size: 0.1 }), go = K.sign(['WALK'], 0.34, 0.34, { bg: '#081a10', fg: '#fff', size: 0.12 }); for (const s of [no, go]) { s.position.set(0, 1.25, 0.08); post.add(s); } go.visible = false;
    const man = K.person('vest', { at: V(3.6, 0, 10.0) }); man.rotation.y = 2.3;
    const W = K.walker({ s: 0.55 }); W.x = 0; W.z = 12.4; W.dy = -6; W.face = Math.PI; const crush = [];
    return { dur: 20, music: ['tension', 17.4], logo: { at: 17.6, style: 'stomp' },
      shots: [
        { at: 0, p0: [5.4, 0.9, 12.4], p1: [5, 0.85, 11.8], l0: [3.7, 0.7, 9.9], fov0: 38 },
        { at: 2.4, p0: [3.95, 0.8, 10.4], l0: [3.9, 0.74, 9.65], fov0: 28 },
        { at: 3.6, p0: [-2, 0.4, 15.5], p1: [-1.6, 0.35, 15], l0: [0, 0.2, 12], fov0: 44 },
        { at: 6.0, p0: [3, 0.5, 17.5], l0: [0, 1, 12.2], l1: [0, 3.2, 12], fov0: 50, e: 'out' },
        { at: 9.8, pos: () => V(W.x + 2.6, 1.2, W.z + 4), look: () => V(W.x, 1.6, W.z), fov0: 46 },
        { at: 11.6, p0: [4.6, 0.6, 11.4], p1: [4.5, 0.75, 11.2], l0: [3.7, 1.0, 9.8], l1: [3.6, 2.2, 9.9], fov0: 40 },
        { at: 13.4, pos: (t) => V(6, 2.6, 8 - span(t, 13.4, 16) * 4), look: () => V(W.x, 1.2, W.z), fov0: 50 },
        { at: 16.2, p0: [4.6, 0.75, 11.2], l0: [3.75, 0.75, 9.7], fov0: 32 },
        { at: 17.6, p0: [5, 1.6, 14], p1: [6, 3.4, 18], l0: [2, 1.4, 6], l1: [1, 2.6, 2], fov0: 46, e: 'out' },
      ],
      ev: [
        ...[0.6, 1.0, 1.4, 2.5, 2.8, 3.1].map((x) => [x, () => K.snd.fx.beep(900, 0.06)]), [1.8, () => K.say(man, 'man', 3, { vowel: 'u' })],
        [3.6, () => { K.snd.fx.rumble(3, 1); K.shake(0.3); }], [5.0, () => K.say(man, 'man', 2, { ask: true })], [6.0, () => { K.snd.fx.rumble(4, 1.3); K.shake(0.6); K.snd.game('crunch', true); }], [7.4, () => K.snd.game('crunch', true)],
        [9.4, () => K.say(W.g.userData.driver, 'alien', 4, {})], [11.7, () => { K.say(man, 'man', 2, { slow: 1.4, pitch: 0.9 }); }], [12.6, () => K.snd.fx.beep(900, 0.08)], [13.1, () => { no.visible = false; go.visible = true; }],
        [13.2, () => K.snd.fx.beep(1500)], [13.55, () => K.snd.fx.beep(1500)], [13.9, () => K.snd.fx.beep(1500)], [14.0, () => K.say(W.g.userData.driver, 'alien', 3, { pitch: 1.2 })],
        [16.4, () => { go.visible = false; no.visible = true; }], [16.6, () => K.snd.fx.beep(900, 0.06)], [16.9, () => K.snd.fx.beep(900, 0.06)], [17.2, () => K.say(man, 'man', 1, { slow: 2 })],
      ],
      update(t, dt) {
        /* rising: from under the lot, cars bouncing and then sliding away from it */
        W.dy = t < 6 ? -6 : t < 9.6 ? -6 + span(t, 6, 9.6, ease.out) * 6 : 0; if (t > 6 && t < 9.6 && Math.random() < dt * 10) fx.puff('dust', V(rnd(-2, 2), 0.1, 12.2 + rnd(-1, 1)), 1.6);
        for (const [i, c] of parked.entries()) { if (t > 3.6 && t < 6) c.position.y = Math.abs(Math.sin(t * 14 + i)) * 0.12; else if (t >= 6 && t < 9.6) { const k = span(t, 6, 8 + i * 0.2); c.position.x = -2.5 + i + Math.sign(i - 2.5) * k * 2.2; c.position.y = Math.sin(k * Math.PI) * 0.6; c.rotation.z = Math.sign(i - 2.5) * -k * 0.9; } else if (t < 3.6) c.position.y = 0; }
        /* across to the crossing, wait, then across the intersection, crushing it */
        W.vx = W.vz = 0; if (t > 9.8 && t < 11.6) { const k = span(t, 9.8, 11.6); W.x = 2.4 * k; W.z = 12.4 - 2.2 * k; W.vx = 1.3; W.vz = -1.2; W.face = Math.PI * 0.75; }
        if (t > 12.3 && t < 12.9) { const legs = W.g.userData.legs; if (legs[0]) legs[0].at.set(3.9 / W.s, 1.38, 9.6 / W.s); }
        if (t > 13.4 && t < 17) { W.x = 2.4 - (t - 13.4) * 1.6; W.z = 10.2 - (t - 13.4) * 1.9; W.vx = -1.6; W.vz = -1.9; W.face = Math.atan2(-1.6, -1.9); stomp(K, W, true); for (const p of W.planted) { const w = V(W.x + (p.x - W.x / W.s) * W.s, 0.02, W.z + (p.z - W.z / W.s) * W.s); if (crush.length < 14) crush.push(K.cyl(0.9, 0.03, 0.9, 0x1a1a1a, w.x, 0.02, w.z)); } }
        man.rotation.y = t < 11.6 ? 2.3 + Math.sin(t * 9) * (t < 3.6 ? 0.05 : 0) : t < 16 ? 1.2 : 2.3; man.position.y = t > 13.4 && t < 15 ? Math.abs(Math.sin(t * 16)) * 0.04 : 0;
      } };
  },

  /* ---------- 16 PARALLEL PARKING: one space left on the street, between two cars, by a meter. The walker comes stomping down the road and
     wants it. In, out, a bump (car alarm), in again; it lifts its body over and settles down into the gap at last. The pilot beams. The
     meter maid checks the meter: expired. She writes a ticket and sticks it on its leg. (The logo comes printed on the ticket) ---------- */
  parking(K) {
    K.sky(DAY); K.fog(0xc0d0e0, 26, 110); K.light({ sky: 0xffffff, ground: 0x4a4a3a, hemi: 1.5, sun: 0xfff4e0, sunK: 1.1, at: [-6, 10, -8] });
    /* one long straight street (row 3, z -1.5..1.5) with buildings both sides and no parks; the camera stands in the far lane */
    const solid = []; for (let x = 1; x < 10; x++) solid.push([x, 2], [x, 4]);
    K.ground(0x5a6a4a, 240, 240, -0.02); const city = K.town({ cols: 11, rows: 7, seed: 34, rows0: [3], solid }); city.group.position.x += 6; K.clear(-7, 7, -1.6, 0.5); /* slide the town so a plain stretch of shops (no fair ride, no street tree) is behind the space */
    const kerb = K.box(30, 0.08, 0.3, 0xb0b0b0, 0, 0.04, 1.4); void kerb; const A = K.car(0x3f6fd8, V(-1.7, 0, 0.85)), Bc = K.car(0xd8423a, V(1.7, 0, 0.85)); /* one walker-sized space between them */ A.rotation.y = Bc.rotation.y = Math.PI / 2;
    const meter = K.group(1.2, 0, 1.42); K.box(0.06, 0.8, 0.06, 0x555560, 0, 0.4, 0, meter); K.box(0.18, 0.24, 0.12, 0x6a6a72, 0, 0.9, 0, meter); const flag = K.box(0.1, 0.06, 0.02, 0xff2a2a, 0, 0.92, -0.065, meter); flag.visible = false;
    const maid = K.person('vest', { at: V(9, 0, 1.3) }); maid.rotation.y = -Math.PI / 2; const pad = K.box(0.4, 0.5, 0.06, 0xffffff, 0.35, 1.2, 0.3, maid); void pad;
    const ticket = K.sign(['PARKING', 'TICKET'], 0.3, 0.42, { bg: '#fffbe8', fg: '#a8180a', size: 0.07 }); ticket.visible = false; K.scene.add(ticket);
    const W = K.walker({ s: 0.42 }); W.x = -14; W.z = -0.2; W.face = Math.PI / 2; let alarmed = 0;
    const drv = () => { const d = V(); W.g.userData.driver.getWorldPosition(d); return d; };
    return { dur: 18, music: ['lounge', 15.2], logo: { at: 15.4, style: 'ticket', sing: 1.0 },
      shots: [
        { at: 0, p0: [-2.6, 0.8, -1.25], p1: [-2.1, 0.75, -1.15], l0: [0, 0.5, 0.85], fov0: 46 },
        { at: 2.2, pos: () => V(W.x + 3.4, 1.1, -1.3), look: () => V(W.x, 1.6, W.z), fov0: 52 },
        { at: 5.6, p0: [4.6, 2.0, -1.2], p1: [4.1, 2.2, -1.3], l0: [0, 1.0, 0.5], fov0: 50 },
        { at: 8.6, p0: [-1.6, 0.4, -1.3], l0: [0, 0.8, 0.7], fov0: 48 },
        { at: 10.4, pos: () => drv().add(V(1.0, 0.15, -0.8)), look: drv, fov0: 36 },
        { at: 11.6, p0: [2.6, 0.9, -0.9], p1: [2.4, 0.8, -0.7], l0: [1.3, 0.8, 1.35], fov0: 38 },
        { at: 13.6, p0: [1.2, 0.6, -1.0], l0: [0.4, 0.55, 0.9], fov0: 32 },
        { at: 15.4, p0: [0.5, 1.4, -1.3], p1: [0.5, 3.4, -1.4], l0: [0, 1.0, 0.8], l1: [0, 1.6, 0.4], fov0: 46, e: 'out' },
      ],
      ev: [
        [2.2, () => K.say(W.g.userData.driver, 'alien', 3, {})], [5.0, () => K.say(W.g.userData.driver, 'alien', 2, { ask: true })], [6.9, () => { alarmed = 1; K.snd.game('alarm'); K.snd.fx.bonk(); }], [7.4, () => K.say(W.g.userData.driver, 'alien', 3, { shout: true })],
        [8.4, () => { K.snd.fx.bonk(); }], [9.6, () => K.snd.fx.slide(false, 0.7)], [10.4, () => K.say(W.g.userData.driver, 'alien', 4, { pitch: 1.3 })], [11.0, () => K.snd.game('click')],
        [11.7, () => { K.say(maid, 'woman', 3, { vowel: 'u' }); flag.visible = true; K.snd.fx.tick(); }], [12.6, () => K.snd.fx.printer(0.9)], [13.6, () => { ticket.visible = true; K.snd.fx.squeak(); }], [14.2, () => K.say(W.g.userData.driver, 'alien', 5, { shout: true, pitch: 1.4 })],
      ],
      update(t, dt) {
        W.vx = W.vz = 0; if (t < 5) { W.x = -14 + 14 * span(t, 0, 5, ease.lin); W.vx = 2.8; W.face = Math.PI / 2; if (t > 2) stomp(K, W, false); }
        else if (t < 6.9) { const k = span(t, 5.2, 6.9); W.x = 0 - k * 1.4; W.z = -0.2 + k * 0.9; W.vx = -0.8; W.vz = 0.5; W.face = Math.PI / 2 + 0.5; }
        else if (t < 8.4) { const k = span(t, 7.0, 8.4); W.x = -1.4 + k * 1.6; W.z = 0.7 - k * 0.6; W.vx = 1; W.face = Math.PI / 2 - 0.3; }
        else if (t < 10.2) { const k = span(t, 8.5, 10.2, ease.io); W.x = 0.2 - k * 0.2; W.z = 0.1 + k * 0.75; W.face = Math.PI / 2; W.y = 4.6 + Math.sin(k * Math.PI) * 1.2 - k * 1.6; }
        else { W.y = 3.0; W.x = 0; W.z = 0.85; }
        A.position.x = -1.7 + (t > 6.9 && t < 7.4 ? Math.sin(t * 40) * 0.04 : 0); if (alarmed && t < 10) A.userData.blink = Math.sin(t * 12) > 0;
        if (t > 10.6) { maid.position.x = Math.max(1.6, 9 - (t - 10.6) * 7); K.walk(maid, t < 11.6 ? 1.2 : 0); } maid.rotation.y = t > 11.6 ? -Math.PI * 0.6 : -Math.PI / 2;
        if (ticket.visible) { const leg = W.g.userData.legs[1] || W.g.userData.legs[0], p = V(); leg.at && p.set(W.x + (leg.at.x - W.x / W.s) * W.s, 0.6, W.z + (leg.at.z - W.z / W.s) * W.s - 0.2); ticket.position.lerp(p, Math.min(1, dt * 8)); ticket.rotation.set(0, Math.PI, 0.15); if (t < 13.7) ticket.position.copy(maid.position).add(V(0.2, 1.0, -0.3)); }
      } };
  },

  /* ---------- 17 FIRST STEPS: the walker, just landed in a back garden, folded up. Inside the dome the driver reads the manual: upside
     down. It turns it the right way up and pulls a lever: the legs go everywhere. It stumbles through the suburb, a mailbox, a car, a
     sit-down on a house; then it gets the hang of it, struts... and trips over the garden fence, flat on its face ---------- */
  steps(K) {
    K.sky(DAY); K.fog(0xc8d8e8, 26, 110); K.light({ sky: 0xffffff, ground: 0x4a4a3a, hemi: 1.5, sun: 0xfff4e0, sunK: 1.1, at: [-6, 9, 8] });
    K.ground(0x5a8a3a, 240, 240, -0.02); const city = K.town({ cols: 11, rows: 7, seed: 63, rows0: [3] });
    const W = K.walker({ s: 0.42 }); W.x = -4; W.z = 9; W.y = 2.8; W.face = 0.4; const drv = W.g.userData.driver;
    const book = K.group(0, 0, 0); K.box(0.36, 0.26, 0.03, 0x2a5aa8, 0, 0, 0, book); const pg = K.sign(['MANUAL', 'WALKING', 'FOR BEGINNERS'], 0.3, 0.22, { bg: '#ffffff', fg: '#111', size: 0.05 }); pg.position.z = 0.02; book.add(pg); drv.add(book); book.position.set(0, 0.25, 0.36); book.rotation.set(0, 0, Math.PI); book.scale.setScalar(0.9);
    const mail = K.group(-1.2, 0, 11.3); K.box(0.05, 0.5, 0.05, 0x6a4a2a, 0, 0.25, 0, mail); K.box(0.24, 0.16, 0.34, 0x3a6ad8, 0, 0.55, 0, mail); const car = K.car(0xf2c430, V(1.4, 0, 10.6)); K.rebase(car);
    const fence = []; for (let i = 0; i < 8; i++) fence.push(K.box(0.08, 0.36, 0.06, 0xffffff, 4.6 + i * 0.22, 0.18, 12.2)); K.box(1.8, 0.05, 0.04, 0xffffff, 5.4, 0.28, 12.2);
    const kid = K.person('pink', { at: V(9, 0, 12.8), s: 0.22 }); kid.rotation.y = -Math.PI / 2; let house = null; for (const x of city.blds) if (x.pos.z > 7 && x.pos.z < 11 && x.pos.x > 2 && (!house || x.pos.x < house.pos.x)) house = x;
    return { dur: 17, music: ['lab', 14.4], logo: { at: 14.6, style: 'drop' },
      shots: [
        { at: 0, p0: [-2, 1.2, 12.6], p1: [-2.4, 1.1, 12.2], l0: [-4, 1.0, 9], fov0: 40 },
        { at: 2.0, pos: () => { const d = V(); drv.getWorldPosition(d); return d.add(V(0.25, 0.35, 0.6)); }, look: () => { const d = V(); book.getWorldPosition(d); return d; }, fov0: 30 },
        { at: 4.6, p0: [-0.6, 0.6, 13], l0: [-3.6, 1.2, 9.5], fov0: 44 },
        { at: 6.4, pos: (t) => V(W.x + 2.8, 1.4, W.z + 4.2), look: () => V(W.x, 1.0, W.z), fov0: 46, hand: 0.05 },
        { at: 10.4, pos: (t) => V(W.x - 1, 0.9, W.z + 3.4), look: () => V(W.x + 0.6, 1.0, W.z), fov0: 42 },
        { at: 12.4, p0: [7.4, 0.45, 13.6], p1: [7.2, 0.4, 13.4], l0: [5.6, 0.6, 12.2], fov0: 38 },
        { at: 14.6, p0: [6, 1.4, 16], p1: [6.4, 2.8, 19.5], l0: [5.6, 0.6, 12.2], l1: [4, 1.6, 9], fov0: 44, e: 'out' },
      ],
      ev: [
        [0.4, () => K.snd.game('powerdown')], [2.1, () => K.say(drv, 'alien', 3, { ask: true })], [3.4, () => { book.userData.flip = K.t; K.snd.fx.slide(true, 0.6); }], [4.0, () => K.say(drv, 'alien', 2, { pitch: 1.3 })],
        [4.6, () => { K.snd.game('click'); K.snd.game('power'); }], [5.2, () => K.snd.fx.boing()], [6.0, () => K.snd.fx.boing()], [7.4, () => { K.snd.game('crunch'); }], [8.4, () => { K.snd.game('honk'); K.snd.game('crunch', true); }],
        [9.4, () => { K.snd.game('crunch', true); K.shake(0.5); }], [10.4, () => K.say(drv, 'alien', 4, { pitch: 1.2 })], [12.4, () => { K.snd.game('crunch'); K.snd.fx.whistleFall(0.6); }], [13.0, () => { K.snd.game('stomp'); K.shake(0.8); K.snd.fx.bonk(); }],
        [13.4, () => K.say(kid, 'kid', 2, { ask: true })], [14.0, () => K.say(drv, 'alien', 2, { slow: 1.6, pitch: 0.8 })],
      ],
      update(t, dt) {
        if (book.userData.flip != null) book.rotation.z = Math.PI * (1 - span(t, book.userData.flip, book.userData.flip + 0.5, ease.back));
        W.vx = W.vz = 0;
        if (t < 4.6) { W.y = 2.8; }
        else if (t < 6.4) { W.y = 2.8 + span(t, 4.6, 5.2, ease.back) * 1.8; const legs = W.g.userData.legs; legs.forEach((l, i) => { if (l.t >= 1 && Math.random() < dt * 3) { l.from.copy(l.at); l.to.set(l.at.x + rnd(-2, 2), 0, l.at.z + rnd(-2, 2)); l.t = 0; } }); W.g.rotation.z = Math.sin(t * 5) * 0.12; }
        else if (t < 10.4) { const k = span(t, 6.4, 10.4, ease.lin); W.x = -4 + 7 * k; W.z = 9 + Math.sin(k * 9) * 0.8; W.vx = 1.8; W.vz = Math.cos(k * 9) * 1.4; W.face = Math.PI / 2 + Math.sin(t * 4) * 0.5; W.g.rotation.z = Math.sin(t * 7) * 0.16; W.y = 4.6 - (t > 8.9 && t < 9.9 ? Math.sin(span(t, 8.9, 9.9) * Math.PI) * 1.8 : 0);
          stomp(K, W, false); if (t > 7.3 && !mail.userData.hit) { mail.userData.hit = 1; } if (mail.userData.hit) { mail.rotation.z = Math.min(1.5, mail.rotation.z + dt * 6); } if (t > 8.4) K.squash(car, 0.45); if (house && t > 9.4) { house.obj.scale.y = Math.max(0.35, house.obj.scale.y - dt * 3); } }
        else if (t < 12.6) { const k = span(t, 10.4, 12.6, ease.lin); W.x = 3 + 2.4 * k; W.z = 9.6 + 2 * k; W.vx = 1.6; W.vz = 1.2; W.face = 0.9; W.g.rotation.z = 0; W.y = 4.6 + Math.sin(t * 8) * 0.1; stomp(K, W, false); }
        else { const k = span(t, 12.5, 13.0, ease.in); W.g.rotation.x = k * 1.35; W.y = 4.6 - k * 2.4; W.dy = -k * 0.2; for (const f of fence) f.rotation.x = k * 1.3; }
        if (t > 12) { kid.position.x = 9 - (t - 12) * 1.1; K.walk(kid, 0.9); }
      } };
  },
};
