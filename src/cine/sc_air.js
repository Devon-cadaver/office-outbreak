/* Zombie Air Raid's film: 01 The Last Flight. The game's own bomber (props spinning), its zombies and its nuke; see director.js
   for how a film is played. */
import { V, rnd, span, clamp, ZLOOKS } from './kit.js';

const DAWN = [[0, '#1a1030'], [0.3, '#4a2a5a'], [0.45, '#d07a5a'], [0.52, '#ffc070'], [1, '#2a2a2a']];

/* a zombie thrown up by a blast: up, spinning, and down again */
function fling(z, t, from) { z.userData.fly = { t0: t, vx: (z.position.x - from.x) * rnd(1, 2) + rnd(-1, 1), vz: (z.position.z - from.z) * rnd(1, 2) + rnd(-1, 1), vy: rnd(4, 6.5), spin: rnd(6, 12) }; }
function flyTick(z, t, dt) { const f = z.userData.fly; if (!f) return; if (z.position.y <= 0 && t - f.t0 > 0.1) { z.position.y = 0; z.userData.fly = null; z.rotation.x = Math.PI / 2; z.userData.cSp = 0; return; } f.vy -= 14 * dt; z.position.x += f.vx * dt; z.position.z += f.vz * dt; z.position.y = Math.max(0, z.position.y + f.vy * dt); z.rotation.x += f.spin * dt; z.rotation.z += f.spin * 0.6 * dt; }

export default {
  /* ---------- 01 THE LAST FLIGHT (re-shot Dec 14 to Sean's brief: a much bigger city, about a thousand zombies, a nuke, seen from above
     like the game). Dawn over the megacity: three streets packed with zombies of every kind, shuffling the same way. A drone in the
     sky; they stop and look up. The bomber comes over, its shadow sliding along the avenue, and lets one bomb go. It falls, and
     falls; every face follows it down. The flash, the games' own nuke (nuke.js): the shockwave races out along the streets, the
     horde goes up in the air and the mushroom cloud climbs over the rooftops. The song (Napalm Requiem from its start) is quiet until
     12.9 s and comes in on the blast ---------- */
  lastflight(K) {
    K.sky(DAWN); K.fog(0x8a5a6a, 70, 210); K.light({ sky: 0xffd8c0, ground: 0x3a2a3a, hemi: 1.7, sun: 0xffc090, sunK: 1.4, at: [10, 12, 8] });
    K.ground(0x3a3a34, 500, 500, -0.5); const city = K.town({ cols: 29, rows: 19, seed: 77, rows0: [9, 5, 13], cols0: [14, 7, 21] }); const fx = K.fires(); if (city.detail && city.detail.sky) city.detail.sky(false, false);
    const ST = [0, -12, 12], GX = 2.5, T0 = 12.95, DROP = 8.3, WALK = 0.5, sh = K.sh; /* the three streets (z); ground zero (x, on the avenue); the blast; the bomb let go; how fast they shuffle */
    for (const p of city.props) if (ST.some((z) => Math.abs(p.z - z) < 1.45)) p.g.visible = false; for (const z of ST) K.clear(-42, 42, z - 1.45, z + 1.45); /* the streets are theirs: no lamps, bins or parked cars in the way */
    /* the horde: about a thousand (fewer on a slow device), spread evenly along the three streets, all drawn as crowds (K.horde) */
    const N = K.rm || K.lite ? 420 : 1000, H = K.horde(N), Z = H.all, share = [0.56, 0.22, 0.22]; let zi = 0;
    ST.forEach((sz, si) => { const n = si === 2 ? N - zi : Math.round(N * share[si]), x0 = si ? -27 : -32, x1 = si ? 10 : 12, pts = [];
      /* (Dec 15 2026, Sean: "them walking in a straight line like that is a little strange... walking kind of how they do in the game, kind of spread out and random, and some looking around") scattered anywhere on the street, not in rows; each at its own pace, weaving, and one in four stops now and then to look about */
      for (let k = 0; k < n * 3 && pts.length < n; k++) { const px = rnd(x0, x1), pz = rnd(-1.28, 1.28); if (si === 0 && px > -1.4 && px < 1.9 && Math.abs(pz) < 1.1) continue; /* (room for the ones seen close) */ pts.push([px, pz]); }
      pts.sort(() => Math.random() - 0.5); for (let i = 0; i < n && zi < N; i++) { const [x, z] = pts[i % pts.length], o = Z[zi++], u = o.userData; o.rotation.order = 'YXZ'; u.x0 = x; u.z0 = sz + z; u.zs = sz; u.y0 = Math.abs(z) > 1.05 ? 0.1 : 0; u.stop = 5.1 + Math.random() * 0.7 + Math.abs(x - GX) * 0.012; u.spd = WALK * rnd(0.45, 1.5); u.wa = rnd(0.15, 0.7); u.wf = rnd(0.5, 1.4); u.ph0 = rnd(0, 6.28); u.looker = Math.random() < 0.25; u.lp = rnd(2.2, 4); u.lo = rnd(0, 4); u.yaw = rnd(-0.3, 0.3); u.lean = rnd(0.1, 0.24); o.position.set(x, u.y0, u.z0); } });
    for (; zi < N; zi++) Z[zi].scale.setScalar(0);
    /* the ones seen close: the games' own zombie figures, in the middle of the avenue under where it lands */
    const HZ = []; for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) { const z = K.zombie({ at: V(-0.95 + c * 0.56 + rnd(-0.2, 0.2), 0, -0.68 + r * 0.68 + rnd(-0.22, 0.22)), sp: 0.5, kind: (c + r) % 2 ? ZLOOKS[(c * 3 + r) % ZLOOKS.length] : 'classic' }); z.rotation.y = Math.PI / 2 + rnd(-0.35, 0.35); z.userData.x0 = z.position.x; z.userData.up = 0; z.userData.spd = WALK * rnd(0.86, 1.1); z.userData.gaze = Math.random() < 0.45 ? rnd(0.9, 1.8) : 0; z.userData.gp = rnd(0, 6.28); K.pose(z, (u) => { if (u.head) u.head.rotation.y = u.gaze && !u.up ? Math.sin(K.t * u.gaze + u.gp) * 0.75 : 0; /* (some look about as they shuffle) */ if (u.head && u.up) u.head.rotation.x = -0.85 * u.up; if (u.pt && u.armR) { u.armR.rotation.x = -2.6; u.armR.rotation.z = -0.2; } }); HZ.push(z); }
    /* (Dec 15 2026, Sean: "first have the one skeleton look up like he is now, but then after that have the rest also look up before the bomb drops") the skeleton (HZ[7]) stops and looks up at 4.4 s; the others shuffle on, then stop and look up in a ripple out from him from 5.05 s, and the streets after them */
    HZ.forEach((z, i) => { z.userData.tUp = i === 7 ? 4.4 : 5.05 + Math.hypot(z.position.x - HZ[7].position.x, z.position.z - HZ[7].position.z) * 0.28; });
    /* the bomber, its shadow, the bomb and its shadow */
    const plane = K.plane({ s: 1.5 }); plane.position.set(90, 8.5, 0); plane.rotation.y = -Math.PI / 2; const shade = K.mat(0x000000, { basic: true, op: 0.32 });
    const pshadow = K.group(0, 0.13, 0); K.box(5.2, 0.01, 0.8, shade, 0, 0, 0, pshadow); K.box(1.3, 0.01, 6.6, shade, 0.3, 0, 0, pshadow); K.box(0.7, 0.01, 2.2, shade, 2.3, 0, 0, pshadow);
    const bomb = K.group(0, 0, 0); K.cyl(0.42, 1.1, 0.42, 0x39402e, 0, 0, 0, bomb); K.ball(0.42, 0.6, 0.42, 0x39402e, 0, -0.55, 0, bomb); K.cyl(0.44, 0.14, 0.44, 0xf2c430, 0, 0.12, 0, bomb); K.cyl(0.3, 0.3, 0.3, 0x2a3020, 0, 0.66, 0, bomb); for (let i = 0; i < 4; i++) { const f = K.box(0.03, 0.42, 0.34, 0x2a3020, 0, 0.72, 0, bomb); f.rotation.y = i * Math.PI / 2; f.translateZ(0.26); }
    const bshadow = K.cyl(1, 0.01, 1, shade, GX, 0.14, 0); bshadow.visible = false;
    const near = city.blds.map((x) => ({ x, d: Math.hypot(x.pos.x - GX, x.pos.z) })).filter((b) => b.d < 36).sort((a, b) => a.d - b.d); let bi = 0, ringT = 0, boom = false; const C1 = V(), C2 = V();
    return { dur: 20, logo: { at: 17.4, style: 'drop' },
      shots: [
        sh(0, [-7, 0, 0], [45, 38, 48], [-3, 0, 0], [40, 40, 40], 28),
        sh(2.6, [-3, 0.4, 0], [58, 30, 14], [0.5, 0.4, 0], [52, 32, 11.5], 28),
        sh(4.3, [GX - 0.3, 0.5, 0], [82, 36, 6.6], [GX - 0.2, 0.6, 0], [74, 39, 5.4], 26),
        { at: 5.7, fov0: 34, pos: () => C1.copy(plane.position).add(V(5.5, 6.5, 6.5)), look: () => C2.copy(plane.position).add(V(-2.5, -2.5, 0)) }, /* (above and behind the bomber: the streets and the horde far below) */
        { at: 8.7, fov0: 40, pos: () => C1.copy(bomb.position).add(V(0.9, 4.6, 0.6)), look: () => C2.copy(bomb.position).add(V(0, -4, 0)) }, /* (riding the bomb down) */
        sh(10.6, [GX, 0.5, 0], [100, 40, 5.6], [GX, 0.6, 0], [90, 46, 4.4], 26),
        { at: 12.25, fov0: 44, pos: () => C1.copy(bomb.position).add(V(0.5, 2.6, 0.35)), look: () => C2.set(GX, 0, 0) },
        sh(T0, [GX, 1, 0], [45, 36, 50], [GX, 2, 0], [48, 37, 54], 28),
        sh(13.85, [-14, 1.5, 0], [-68, 24, 18], [-16, 2.8, 0], [-62, 27, 20], 30), /* (down the avenue as the wave arrives: zombies going up) */
        sh(15.4, [GX, 6, 0], [30, 24, 72], [GX, 8, 0], [24, 25, 80], 30),
        sh(17.4, [GX, 8, 0], [24, 25, 80], [GX, 9, 0], [20, 27, 92], 30, { e: 'out' }),
      ],
      ev: [
        [0.3, () => K.snd.game('groan')], [1.7, () => K.say(HZ[4], 'zombie', 2)], [3.0, () => K.snd.game('groan')], [4.1, () => K.snd.fx.rumble(4.5, 0.8)], [4.6, () => { K.snd.fx.squeak(); K.say(HZ[7], 'zombie', 2, { ask: true }); }],
        [5.7, () => K.snd.game('whoosh')], [7.4, () => K.snd.fx.rumble(2, 0.9)], [DROP, () => { K.snd.fx.tick(); K.snd.fx.gulp(0.7); bshadow.visible = true; }], [8.8, () => K.snd.fx.whistleFall(0.8)], [10.1, () => K.snd.fx.whistleFall(0.9)],
        [10.8, () => { HZ[7].userData.pt = 1; K.say(HZ[7], 'zombie', 3, { pitch: 1.3 }); }], [11.6, () => K.snd.fx.whistleFall(1.2)], [12.2, () => K.say(HZ[2], 'zombie', 2, { pitch: 1.6, ask: true })],
        [T0, () => { boom = true; bomb.visible = false; bshadow.visible = false; K.flash(1); K.shake(2.6); K.nuke(V(GX, 0, 0), 18, { secs: 2 }); fx.explode(V(GX, 0.2, 0), 3); K.snd.game('boom'); K.snd.game('blast'); for (const z of HZ) { fling(z, K.t, V(GX + rnd(-0.3, 0.3), 0, rnd(-0.3, 0.3))); z.userData.fly.vy = rnd(11, 17); z.userData.fly.vx *= 2.5; z.userData.fly.vz *= 2.5; } }],
        [T0 + 0.25, () => { K.snd.game('blast'); K.snd.game('thunder'); K.flash(0.5); }], [T0 + 0.7, () => { K.snd.game('boom'); K.shake(1.6); }], [T0 + 1.8, () => { K.nuke(V(GX, 0, 0), 27, { secs: 2.6 }); }] /* (a second, bigger cloud climbs through the first and lasts to the end) */, [T0 + 1.3, () => { K.snd.game('blast'); K.shake(1.2); }], [T0 + 2.1, () => K.snd.game('boom')],
      ],
      update(t, dt) {
        /* the bomber: straight down the avenue toward them; the bomb under it until it is let go, then down, nose first */
        plane.position.set(GX + (DROP - t) * 15, 8.5 + Math.sin(t * 1.3) * 0.12, 0); plane.rotation.set(0, -Math.PI / 2, Math.sin(t * 0.9) * 0.05); plane.visible = plane.position.x > -70; pshadow.position.set(plane.position.x, 0.13, 0); pshadow.visible = plane.visible;
        if (!boom) { if (t < DROP) { bomb.position.copy(plane.position).add(V(0, -0.75, 0)); bomb.rotation.set(0, 0, -Math.PI / 2); } else { const k = clamp((t - DROP) / (T0 - DROP)); bomb.position.set(GX, 7.75 * (1 - Math.pow(k, 1.6)) + 0.3, 0); bomb.rotation.set(Math.sin(t * 2.2) * 0.06, t * 1.4, -Math.PI / 2 * (1 - span(t, DROP, DROP + 0.9))); bshadow.scale.set(0.5 + k * 4.6, 0.01, 0.5 + k * 4.6); } }
        const tx = t < DROP ? plane.position.x : GX, R = boom ? (t - T0) * 14 : 0;
        /* the horde: shuffling along, stopping in a ripple and leaning back to look; then the wave takes them */
        for (const o of Z) { const u = o.userData; if (u.x0 === undefined) continue;
          if (u.fly) { const f = u.fly; f.vy -= 15 * dt; o.position.x += f.vx * dt; o.position.z += f.vz * dt; o.position.y += f.vy * dt; o.rotation.x += f.s * dt; o.rotation.z += f.s * 0.6 * dt; if (o.position.y <= 0.05 && f.vy < 0) { o.position.y = 0.06; o.rotation.set(-Math.PI / 2, o.rotation.y, 0); u.fly = null; u.down = true; if (Math.random() < 0.08) fx.puff('dust', o.position, 0.6); } continue; }
          if (u.down) continue;
          if (t < u.stop) { if (u.looker && (t + u.lo) % u.lp < u.lp * 0.3) { u.sp = 0; o.rotation.set(0, Math.PI / 2 + Math.sin(t * 2.4 + u.ph0) * 1.2, 0); } /* stopped, looking about */
            else { const vz = Math.cos(t * u.wf + u.ph0) * u.wa * u.wf, nz = o.position.z + vz * dt; o.position.x += u.spd * dt; if (Math.abs(nz - u.zs) < 1.3) o.position.z = nz; o.position.y = Math.abs(o.position.z - u.zs) > 1.05 ? 0.1 : 0; u.phase += dt * 5 * u.spd / WALK; u.sp = 0.6 * u.spd / WALK; o.rotation.set(0, Math.atan2(u.spd, vz) + u.yaw * 0.5, 0); } }
          else { u.sp = 0; const k = Math.min(1, (t - u.stop) * 2.5), want = Math.atan2(tx - o.position.x, 0.0001 - o.position.z); let d = want - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * Math.min(1, dt * 4); o.rotation.x = -u.lean * k * (1 + 0.4 * clamp(1 - Math.hypot(tx - o.position.x, o.position.z) / 6)); }
          if (boom) { const dx = o.position.x - GX, dz = o.position.z, d = Math.hypot(dx, dz); if (d < R) { const q = 1 / Math.max(0.4, d), near1 = clamp(1 - d / 40), out = rnd(3, 8) * (0.5 + near1); u.fly = { vx: dx * q * out + rnd(-1, 1), vz: dz * q * out + rnd(-1, 1), vy: rnd(6, 11) * (0.55 + near1) + (d < 4 ? 5 : 0), s: rnd(5, 13) * (Math.random() < 0.5 ? -1 : 1) }; u.sp = 0; } } }
        H.sync();
        for (const z of HZ) { const u = z.userData; if (u.fly || z.rotation.x) { flyTick(z, t, dt); continue; } if (t < u.tUp) z.position.x = u.x0 + u.spd * t; else { K.walk(z, 0); u.up = Math.min(1, (t - u.tUp) * 2); let d = Math.atan2(tx - z.position.x, -z.position.z + 0.0001) - z.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(tx - z.position.x) > 1.2) z.rotation.y += d * Math.min(1, dt * 4); } }
        /* the blast: buildings go as the wave reaches them (flattened near, shaken further out), rings and dust on its front, fires behind */
        if (boom) { while (bi < near.length && near[bi].d < R * 0.95) { const b = near[bi++], p = b.x.pos; if (b.d < 15) { K.hide(b.x); if (bi % 2 === 0) fx.explode(V(p.x, 0.4, p.z), 2.2); if (bi % 3 === 0) fx.ignite(V(p.x, 0.2, p.z), 1.6, 9); fx.scorch && fx.scorch(V(p.x, 0, p.z), 2); } else { b.x.obj.rotation.z = rnd(-0.1, 0.1); b.x.obj.rotation.x = rnd(-0.08, 0.08); if (bi % 4 === 0) fx.ignite(V(p.x + rnd(-1, 1), 0.2, p.z + rnd(-1, 1)), 1.2, 8); } }
          if (R < 44 && t > ringT) { ringT = t + 0.16; fx.shock(V(GX, 0, 0), R + 1, 0xffe2b0, 0.45); } if (R < 40) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28; fx.puff('dust', V(GX + Math.cos(a) * R, 0.3, Math.sin(a) * R), 2.4); }
          if (t - T0 < 3 && Math.random() < dt * 5) fx.ignite(V(GX + rnd(-14, 14), 0.1, rnd(-1.2, 1.2)), 1.3, 7); }
      } };
  },

};
