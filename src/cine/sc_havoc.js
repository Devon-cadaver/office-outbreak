/* Horde Havoc!'s film: 03 The Great Wall of Dead. The game's own people and zombies; the horde is instanced crowds (K.horde),
   hundreds of zombies in a few draws; see director.js. */
import { V, rnd, span, ease } from './kit.js';

const MORNING = [[0, '#6aa8e8'], [0.42, '#b8d8f0'], [0.52, '#fff0d8'], [1, '#5a6a5a']];

export default {
  /* ---------- 03 THE GREAT WALL OF DEAD (re-shot Dec 14 to Sean's brief: a bigger city, hundreds of zombies that flow as one, seen from
     above like the game; "the zombies are running and then they notice the guy at the little food stand and they grab him and eat
     him"). A little square beside the avenue of a big city: a hot dog stand, the vendor with his headphones on, two customers. Far up
     the avenue the horde comes running, kerb to kerb, every kind of zombie (Horde Havoc!'s own looks). People run ahead of it; the
     customers run. The flood goes past behind his back. One zombie skids to a stop and sniffs. Then all of them stop, and turn, and
     look. He takes a hot dog round with him: "...hot dog?" The song (Napalm Requiem from its start) is all but silent from 11 s and
     comes in at 12.95: that is when they all go for him ---------- */
  wall(K) {
    const PI = Math.PI, sh = K.sh, SX = 4.5, SZ = 3.0, VZ = 2.4, V0 = 3.4, STOP0 = 10.5, T1 = 12.95, HEAP = [SX, 2.75], HX = (t) => SX + V0 * (t - 9.4); /* the stand, the vendor's spot, how fast they run, when they stop, when they charge, where the front runner is */
    K.sky(MORNING); K.fog(0xd0d8e0, 70, 230); K.light({ sky: 0xffffff, ground: 0x4a4a3a, hemi: 1.6, sun: 0xfff0d8, sunK: 1.25, at: [8, 12, 8] });
    K.ground(0x4a5a3a, 500, 500, -0.5); const city = K.town({ cols: 29, rows: 19, seed: 88, rows0: [9, 4, 14], cols0: [14, 7, 21] }); const fx = K.fires(); if (city.detail && city.detail.sky) city.detail.sky(false, false);
    /* the avenue is the horde's: nothing parked or planted in it. Beside it a little square (lots cleared and paved) for the stand */
    const inSq = (x, z) => x > 1.5 && x < 7.5 && z > 1.5 && z < 10.5;
    for (const p of city.props) if (Math.abs(p.z) < 1.45 || inSq(p.x, p.z)) p.g.visible = false; K.clear(-44, 44, -1.45, 1.45); K.clear(1.4, 7.6, 1.4, 10.6); for (const b of city.blds) if (inSq(b.pos.x, b.pos.z)) K.hide(b);
    K.box(6, 0.12, 9, 0x9aa4a8, 4.5, 0.045, 6); K.paint(1, 1, (x, w, h) => { x.fillStyle = '#8a959a'; x.fillRect(0, 0, w, h); x.fillStyle = '#b6c0c4'; x.fillRect(2, 2, w - 4, h - 4); x.fillStyle = '#a4aeb2'; x.fillRect(w / 2 - 6, h / 2 - 6, 12, 12); }, { rep: [6, 9], lit: true, flat: true, at: [4.5, 0.108, 6], px: 64 });
    for (const [x, z] of [[2.05, 9.9], [6.95, 9.9], [2.05, 7.4], [6.95, 7.4]]) { K.box(0.7, 0.32, 0.7, 0x7a6a5a, x, 0.26, z); K.ball(0.75, 0.7, 0.75, 0x3a8a4a, x, 0.7, z); }
    for (const x of [3.6, 5.4]) { K.box(1.0, 0.06, 0.34, 0x8a5a2a, x, 0.4, 9.9); K.box(1.0, 0.26, 0.05, 0x8a5a2a, x, 0.58, 10.05); for (const sx of [-0.42, 0.42]) K.box(0.05, 0.3, 0.3, 0x333338, x + sx, 0.25, 9.9); }
    /* the stand: a cart with HOT DOGS on its front, sausages and sauce on top, an umbrella at one end */
    const cart = K.group(SX, 0.1, SZ); K.box(1.15, 0.5, 0.6, 0xd8281e, 0, 0.47, 0, cart); K.box(1.2, 0.05, 0.66, 0xdadfe2, 0, 0.745, 0, cart); for (const sx of [-0.38, 0.38]) for (const sz of [-0.31, 0.31]) K.cyl(0.34, 0.07, 0.34, 0x222226, sx, 0.17, sz, cart).rotation.x = PI / 2;
    const sg = K.sign(['HOT DOGS'], 1.05, 0.3, { bg: '#fff2c8', fg: '#c8201a', size: 0.2, px: 200 }); sg.position.set(0, 0.47, 0.305); cart.add(sg);
    for (let i = 0; i < 4; i++) { K.box(0.2, 0.06, 0.09, 0xe8b86a, -0.38 + i * 0.22, 0.8, 0.12, cart); K.cyl(0.05, 0.24, 0.05, 0xb8402a, -0.38 + i * 0.22, 0.84, 0.12, cart).rotation.z = PI / 2; } K.cyl(0.09, 0.24, 0.09, 0xf2c430, 0.42, 0.89, -0.15, cart); K.cyl(0.09, 0.24, 0.09, 0xd8281e, 0.26, 0.89, -0.15, cart);
    const brolly = K.group(SX - 0.74, 0.1, SZ - 0.1), bv = V(); K.cyl(0.05, 1.9, 0.05, 0xdadfe2, 0, 0.95, 0, brolly); K.cone(1.7, 0.42, 1.7, 0xd8281e, 0, 1.98, 0, brolly); K.cone(1.02, 0.26, 1.02, 0xfff2c8, 0, 2.07, 0, brolly); let bfly = 0;
    /* the vendor (white shirt, paper hat, headphones: he hears none of it) and two customers */
    const ven = K.person('worker', { at: V(SX, 0.1, VZ), s: 0.34, skin: { outfit: { shirt: 0xffffff, pants: 0x2a2a34, hair: 0x4a3020, tie: null } } }); let nod = 0, arm = -0.9;
    const vh = ven.userData.head, hatM = K.mat(0xffffff), gear = []; if (vh) { gear.push(K.box(0.5, 0.24, 0.5, hatM, 0, 0.8, 0, vh)); for (const sx of [-0.4, 0.4]) gear.push(K.box(0.12, 0.34, 0.34, 0x2a6ac8, sx, 0.36, 0, vh)); gear.push(K.box(0.86, 0.07, 0.1, 0x222226, 0, 0.62, 0, vh)); }
    K.pose(ven, (u) => { if (u.head) u.head.rotation.x = nod; if (u.armR) u.armR.rotation.x = arm; });
    const hat = K.box(0.26, 0.13, 0.26, hatM), hv = V(); hat.visible = false; const shoe = K.box(0.1, 0.07, 0.2, 0x3a2a1a), sv = V(); shoe.visible = false;
    const cust = [[4.1, 3.85, 'pink'], [4.95, 3.9, 'hoodie']].map(([x, z, o]) => { const c = K.person(o, { at: V(x, 0.1, z), s: 0.32 }); c.rotation.y = PI; return c; }); let fled = false;
    /* people running ahead of the horde down the avenue */
    const ahead = [[2.2, -0.7], [3.1, 0.5], [3.9, -0.2], [5.0, 0.8], [6.2, -0.9]].map(([d, z]) => { const c = K.person(undefined, { at: V(HX(0) + d, 0, z), sp: 3.2, panic: true }); c.rotation.y = PI / 2; c.userData.d = d; return c; });
    /* the horde: hundreds (fewer on a slow device), drawn as crowds (K.horde). Each has its place in the column: how far behind the
       front runner, and its lane across the avenue; they run as one, and nobody swaps places */
    const N = K.rm || K.lite ? 300 : 700, H = K.horde(N), Z = H.all, pts = [];
    /* (Dec 15 2026, Sean: "Have them a little more spread out, not just a straight line like they are, so it looks a little bit more realistic") scattered through the column, not in rows and lanes; each weaves across the avenue and surges and drops back a little as it runs */
    for (const LEN = N / 8 * 0.4; pts.length < N;) { const pd = Math.random() * LEN, pz = rnd(-1.27, 1.27); if (pd < 2.6 && Math.random() > 0.2 + 0.3 * pd) continue; if (Math.abs(pd - 2.6) < 0.4 && pz > 0.8) continue; /* (the place of the one who stops first) */ pts.push([pd, pz]); }
    Z.forEach((o, i) => { const [d, z] = pts[i], u = o.userData; o.rotation.order = 'YXZ'; u.d = d; u.lane = z; u.ph = Math.random() * 6.28; u.wa = rnd(0.08, 0.34); u.wf = rnd(0.9, 2.2); u.sa = rnd(0.1, 0.4); u.sf = rnd(0.7, 1.7); u.stop = STOP0 + Math.abs(HX(STOP0) - d - SX) * 0.026 + rnd(0, 0.2); u.v2 = rnd(4.3, 5.8); u.lean = rnd(0.24, 0.38); o.position.set(HX(0) - d, Math.abs(z) > 1.05 ? 0.1 : 0, z); o.rotation.y = PI / 2; });
    /* the one who notices: one of the games' own zombie figures, running along the kerb on the stand's side */
    const nz = K.zombie({ at: V(HX(0) - 2.6, 0.1, 1.2), kind: 'classic', outfit: 'plaid', sp: 3 }); nz.rotation.y = PI / 2; let sniff = 0; K.pose(nz, (u) => { if (u.head) u.head.rotation.x = -0.55 * sniff; });
    /* where each ends up when they go for him: the places nearest the stand, in the square and in the avenue beside it, handed out
       nearest first so that nobody has to push through anybody */
    const slots = []; for (let r = 0, z = -1.3; z <= 4.3; z += 0.27, r++) for (let x = -34 + (r % 2) * 0.155; x < 40; x += 0.31) { if (!(z <= 1.36 || (x > 1.7 && x < 7.3))) continue; slots.push({ x: x + rnd(-0.05, 0.05), z: z + rnd(-0.05, 0.05), r: Math.hypot(x - HEAP[0], z - HEAP[1]) }); }
    slots.sort((a, b) => a.r - b.r); let charged = false;
    const dist = (o) => Math.hypot(o.position.x - HEAP[0], o.position.z - HEAP[1]), charge = () => { charged = true; Z.slice().sort((a, b) => dist(a) - dist(b)).forEach((o, i) => { o.userData.slot = slots[Math.min(i, slots.length - 1)]; o.userData.go = T1 + Math.min(0.5, dist(o) * 0.02); }); };
    const buns = []; for (let i = 0; i < 7; i++) { const g = K.group(SX, -5, SZ); K.box(0.2, 0.06, 0.09, 0xe8b86a, 0, 0, 0, g); K.cyl(0.05, 0.24, 0.05, 0xb8402a, 0, 0.04, 0, g).rotation.z = PI / 2; g.visible = false; buns.push({ g, v: V(), on: false }); }
    const P = V(), L = V(); let T = 0, dustT = 0;
    return { dur: 18.4, logo: { at: 15.8, style: 'rise' },
      shots: [
        sh(0, [SX, 0.5, 3.2], [38, 40, 46], [SX, 0.5, 3.0], [30, 34, 13], 27), /* the big city, down to the little square */
        { at: 2.5, fov0: 28, pos: (tt, k) => { L.set(HX(T) - 4, 0.4, 0); return P.set(...K.iso(L.x, L.y, L.z, 70 - 4 * k, 33, 24 - 4 * k)); }, look: () => L }, /* the horde coming down the avenue */
        { at: 5.0, fov0: 27, pos: (tt, k) => { L.set(HX(T) - 1.4, 0.5, 0); return P.set(...K.iso(L.x, L.y, L.z, 86 - 2 * k, 22, 9.5 - 1.5 * k)); }, look: () => L }, /* the front runners, straight at us */
        { at: 7.0, fov0: 28, pos: (tt, k) => { L.set(HX(T) - 9, 0, 0); return P.set(...K.iso(L.x, L.y, L.z, 12 + 6 * k, 64, 30)); }, look: () => L }, /* from right above: the flood */
        sh(8.7, [SX - 0.4, 0.5, 2.3], [28, 31, 12], [SX, 0.5, 2.3], [22, 33, 10.5], 27), /* the stand; they go past behind his back */
        sh(10.1, [SX + 0.1, 0.6, 1.8], [14, 30, 7.6], [SX + 0.1, 0.6, 1.8], [9, 32, 6.6], 27), /* one stops and sniffs */
        sh(11.0, [1.5, 0.4, 0.8], [38, 44, 27], [1.8, 0.4, 0.8], [35, 46, 29], 27), /* all of them, stopped, looking */
        sh(12.0, [SX, 0.6, 2.0], [44, 33, 6.6], [SX, 0.6, 2.0], [39, 35, 5.8], 27), /* "...hot dog?" */
        sh(T1, [4.0, 0.4, 1.8], [30, 52, 21], [4.3, 0.4, 2.2], [26, 50, 17.5], 27), /* they all go for him */
        sh(14.0, [SX, 1.3, 2.6], [24, 33, 11.5], [SX, 1.2, 2.6], [19, 37, 10], 27), /* up on their hands, and down */
        sh(15.8, [SX, 0.8, 2.6], [30, 40, 16], [SX - 1, 0.5, 2], [38, 44, 46], 28, { e: 'out' }),
      ],
      ev: [
        [1.8, () => K.snd.fx.rumble(3, 0.6)], [2.5, () => { K.snd.game('groan'); K.snd.fx.rumble(5, 1); }], [3.6, () => K.snd.game('groan')], [5.0, () => { K.snd.game('groan'); K.shake(0.25); }], [6.4, () => K.snd.game('groan')], [7.0, () => K.snd.fx.rumble(3, 1)], [8.2, () => K.snd.game('groan')],
        [8.85, () => K.say(cust[0], 'woman', 3, { shout: true, pitch: 1.5 })], [9.05, () => { fled = true; K.snd.game('scream'); for (const c of cust) c.userData.panic = true; }], [9.5, () => K.snd.game('groan')],
        [10.12, () => { K.snd.fx.slide(); fx.puff('dust', V(nz.position.x + 0.3, 0.15, 1.2), 0.7); }], [10.85, () => K.say(nz, 'zombie', 2, { ask: true })], [12.5, () => K.say(ven, 'man', 2, { ask: true })],
        [T1, () => { K.snd.game('groan'); K.snd.fx.rumble(2.4, 1.5); K.shake(0.5); K.say(ven, 'man', 3, { shout: true, pitch: 1.6 }); K.squash(ven, -0.2); }], [13.1, () => K.snd.game('groan')],
        [13.22, () => { K.snd.fx.bonk(); K.snd.game('scream'); K.shake(0.3); bfly = 1; bv.set(1.2, 7.5, 2.4); for (const b of buns) { b.on = true; b.g.visible = true; b.g.position.set(SX + rnd(-0.4, 0.4), 0.95, SZ); b.v.set(rnd(-2.5, 2.5), rnd(4, 8), rnd(0.5, 4)); } for (let i = 0; i < 8; i++) fx.puff('dust', V(SX + rnd(-1.2, 1.2), 0.3, SZ + rnd(-1, 0.6)), 1.3); }],
        [13.9, () => K.snd.game('groan')], [14.5, () => { K.snd.game('chomp'); for (const b of buns) { b.on = true; b.g.visible = true; b.g.position.set(SX + rnd(-0.3, 0.3), 1.2, 2.75); b.v.set(rnd(-3, 3), rnd(4, 7), rnd(-1, 4)); } }], [14.62, () => { shoe.visible = true; shoe.position.set(SX, 1.0, 2.8); sv.set(2.6, 5.5, 3.4); }], [14.78, () => K.snd.game('chomp')], [14.95, () => { hat.visible = true; hat.position.set(SX, 1.4, 2.7); hv.set(0.3, 5.2, 0.2); K.snd.game('pop'); }], [15.05, () => K.snd.game('chomp')], [15.6, () => K.snd.fx.burp()],
      ],
      update(t, dt) {
        T = t; if (!charged && t >= T1) charge();
        /* the horde: running as one column; a ripple of stopping out from the stand, every head turned to it; then in at him, each
           to its own place round the stand, the nearest piling up over it */
        for (const o of Z) { const u = o.userData, p = o.position; let yaw = PI / 2, lean = 0;
          if (u.slot && t >= u.go) { const s = u.slot, hp = Math.max(0, 1.5 - s.r), gy = p.z > 1.5 || Math.abs(p.z) > 1.05 ? 0.1 : 0;
            if (!u.arr) { let tx = s.x, tz = s.z; if (s.z > 1.4 && p.z < 1.4 && (p.x < 1.9 || p.x > 7.1)) { tx = p.x < 1.9 ? 2.4 : 6.6; tz = p.z; } /* (along the avenue to the square first, not through the corner buildings) */
              const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 0.001, st = u.v2 * dt; if (d <= st) { p.x = tx; p.z = tz; if (tx === s.x) u.arr = true; } else { p.x += dx / d * st; p.z += dz / d * st; }
              yaw = Math.atan2(dx, dz); lean = 0.45; u.phase += dt * 13; u.sp = 1.8; p.y = gy + Math.abs(Math.sin(u.phase)) * 0.03; }
            else { yaw = Math.atan2(HEAP[0] - p.x, HEAP[1] - p.z); lean = hp > 0 ? 0.8 + Math.sin(t * 8 + u.ph) * 0.25 : 0.3; u.phase += dt * 6; u.sp = 0.5; p.y = gy + hp * 0.85 + Math.abs(Math.sin(t * 9 + u.ph)) * 0.04; } }
          else if (t < u.stop) { const f = 1 - span(t, u.stop - 0.35, u.stop); const vz = Math.cos(t * u.wf + u.ph) * u.wa * u.wf * f, vx = V0 * f + Math.cos(t * u.sf + u.ph * 2) * u.sa * u.sf * f; p.x += vx * dt; p.z = Math.max(-1.3, Math.min(1.3, p.z + vz * dt)); u.phase += dt * 11 * (0.4 + 0.6 * f); u.sp = 1.7 * f; p.y = (Math.abs(p.z) > 1.05 ? 0.1 : 0) + Math.abs(Math.sin(u.phase)) * 0.025; yaw = f > 0.05 ? Math.atan2(vx, vz) : PI / 2; lean = u.lean * f; o.scale.setScalar(p.x > -43.2 ? 0.3 : 0); }
          else { u.sp = 0; yaw = Math.atan2(SX - p.x, VZ - p.z); lean = 0.04 + Math.sin(t * 1.6 + u.ph) * 0.02; }
          let dy = yaw - o.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.rotation.y += dy * Math.min(1, dt * 9); o.rotation.x += (lean - o.rotation.x) * Math.min(1, dt * 8); }
        H.sync();
        if (t > 2 && t < 10.4) { dustT -= dt; if (dustT <= 0) { dustT = 0.1; fx.puff('dust', V(HX(t) - rnd(0, 4), 0.2, rnd(-1.2, 1.2)), 1.2); } }
        for (const c of ahead) if (c.visible) { c.position.x += 3.5 * dt; if (c.position.x > 34) c.visible = false; }
        /* the one who notices: skids to a stop behind the vendor, lifts its nose, turns; first in when they go */
        if (t < 10.05) nz.position.x = HX(t) - 2.6; else if (t < T1) { if (t < 10.35) nz.position.x += V0 * (1 - span(t, 10.05, 10.35)) * dt; K.walk(nz, 0); sniff = span(t, 10.35, 10.6) - span(t, 11.6, 12.0); nz.rotation.y = PI / 2 * (1 - span(t, 10.6, 10.95)); }
        else if (nz.visible) { const dx = SX - nz.position.x, dz = VZ - 0.1 - nz.position.z, d = Math.hypot(dx, dz); K.walk(nz, 3); nz.rotation.y = Math.atan2(dx, dz); if (d > 0.15) { nz.position.x += dx / d * 5.5 * dt; nz.position.z += dz / d * 5.5 * dt; } else if (t > 13.3) nz.visible = false; }
        /* the customers: off down the side street */
        if (fled) for (const c of cust) if (c.visible) { const tx = c.position.x > 1.2 && c.position.z < 5.5 ? 0.9 : 0.2, tz = c.position.x > 1.2 && c.position.z < 5.5 ? 5.8 : 20, dx = tx - c.position.x, dz = tz - c.position.z, d = Math.hypot(dx, dz); c.position.x += dx / d * 3.8 * dt; c.position.z += dz / d * 3.8 * dt; c.position.y = c.position.x < 1.5 ? 0 : 0.1; c.rotation.y = Math.atan2(dx, dz); K.walk(c, 3.4); if (c.position.z > 14) c.visible = false; }
        /* the vendor: nodding along, working the grill; round he comes with a hot dog; grabbed, held up on their hands, and down */
        if (t < 12.2) { nod = Math.sin(t * 6.3) * 0.13; arm = -0.9 + Math.sin(t * 3) * 0.25; ven.rotation.y = Math.sin(t * 1.4) * 0.12; }
        else if (t < 13.25) { nod = 0; arm = -1.35; ven.rotation.y = PI * span(t, 12.2, 12.8); }
        else if (ven.visible) { const up = span(t, 13.25, 13.65, ease.out), dn = span(t, 14.35, 14.95, ease.in); arm = -2.6; K.walk(ven, 3); ven.position.set(SX + 0.15 + Math.sin(t * 5) * 0.15, 0.1 + 2.3 * up * (1 - dn) + Math.sin(t * 11) * 0.06, 2.75 + 0.3 * up + Math.cos(t * 4) * 0.12); ven.rotation.set(-PI / 2 * up, PI + (t - 13.25) * 2.2, 0); ven.scale.setScalar((0.34 + 0.1 * up) * (1 - dn * 0.85)); if (dn >= 1) ven.visible = false; }
        /* the stand goes over; the umbrella, the hot dogs, a shoe and the hat go up */
        const tip = span(t, 13.2, 13.5); cart.rotation.x = 1.4 * tip; cart.position.set(SX, 0.1 + 0.2 * tip, SZ + 0.5 * tip);
        if (bfly === 1) { bv.y -= 9 * dt; brolly.position.addScaledVector(bv, dt); brolly.rotation.x += dt * 3.2; brolly.rotation.z += dt * 1.7; if (brolly.position.y < 0.75 && bv.y < 0) { bfly = 2; brolly.position.y = 0.75; brolly.rotation.set(1.9, 0, 0.4); } }
        for (const b of buns) if (b.on) { b.v.y -= 13 * dt; b.g.position.addScaledVector(b.v, dt); b.g.rotation.x += dt * 9; b.g.rotation.z += dt * 6; if (b.g.position.y < 0.2 && b.v.y < 0) { b.on = false; b.g.visible = false; } }
        if (shoe.visible && sv.lengthSq()) { sv.y -= 12 * dt; shoe.position.addScaledVector(sv, dt); shoe.rotation.x += dt * 10; if (shoe.position.y < 0.16 && sv.y < 0) { shoe.position.y = 0.16; shoe.rotation.set(0, 0.6, 0); sv.set(0, 0, 0); } }
        if (hat.visible && hv.lengthSq()) { hv.y -= 5 * dt; hat.position.addScaledVector(hv, dt); hat.position.x += Math.sin(t * 5) * 0.4 * dt; hat.rotation.z = Math.sin(t * 5) * 0.3; if (hat.position.y < 1.9 && hv.y < 0) { hat.position.y = 1.9; hat.rotation.z = 0.15; hv.set(0, 0, 0); } }
        if (t > 14.3) for (const m of gear) m.visible = false;
      } };
  },
  /* ---------- end of the horde films ---------- */
};
