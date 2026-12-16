/* Tornado Time!'s films: 08 The Forecast, 09 Storm Chasers, 10 Moving Day (Dec 14 2026, Sean: "For the tornado ideas, do all 3").
   Made from scratch to his film rules: from above like the game, in the big city, the game's own town, twister, people, cars and
   storm chaser truck; the twister breaks buildings with the game's own tear (no box debris). See director.js for how a film plays. */
import * as THREE from 'three';
import { V, rnd, span, ease, clamp } from './kit.js';
import { makeChaser } from '../ally/units.js';

const STORM = [[0, '#3a3f5a'], [0.3, '#5a6078'], [0.46, '#8a8f9a'], [0.54, '#b8b8b0'], [1, '#4a5a4a']];
const PI = Math.PI;

/* the big city under a storm sky, and the game's twister, kept tiny and out of the way until a film brings it on */
function stage(K, seed) {
  K.sky(STORM); K.fog(0x8a90a0, 60, 210); K.light({ sky: 0xdfe4f0, ground: 0x44483a, hemi: 1.55, sun: 0xf4f0e0, sunK: 0.95, at: [8, 12, 8] });
  K.ground(0x4a5a3a, 500, 500, -0.5); const city = K.town({ cols: 29, rows: 19, seed, rows0: [9, 4, 14], cols0: [14, 7, 21] }); if (city.detail && city.detail.sky) city.detail.sky(false, false);
  const tw = K.twisters(), storm = tw.make(true, [], null); storm.scale.setScalar(0.001); storm.position.set(-60, 0, 0); K.scene.add(storm);
  return { city, fx: K.fires(), tw, storm, T: storm.userData.twister };
}
/* what the twister passes, it wrecks (two buildings a frame at most; `keep` are left standing) */
function wreckAlong(K, S, reach, keep) { let n = 0; const p = S.storm.position; for (const x of S.city.blds) { if (x.done || (keep && keep.has(x)) || Math.hypot(x.pos.x - p.x, x.pos.z - p.z) > reach) continue; K.tear(x, S.T); K.snd.game('crunch', x.h > 3); K.shake(0.3); if (++n >= 2) break; }
  for (const pr of S.city.props) if (pr.g.visible && Math.hypot(pr.x - p.x, pr.z - p.z) < reach * 0.6) pr.g.visible = false; }
/* something the twister has: round the funnel and up. k: seconds since it was taken */
function whirl(o, storm, k, r0 = 1.5, top = 7, a0 = 0) { const a = a0 + k * 5.2, r = Math.max(0.55, r0 - k * 0.25); o.position.set(storm.position.x + Math.cos(a) * r, Math.min(top, 0.2 + k * k * 1.5), storm.position.z + Math.sin(a) * r); o.rotation.set(k * 2.3, -a, k * 1.6); }
/* a loose thing blown off toward the twister */
function blow(o, v, dt, storm, pull = 6) { const dx = storm.position.x - o.position.x, dz = storm.position.z - o.position.z, d = Math.hypot(dx, dz) || 1; v.x += dx / d * pull * dt; v.z += dz / d * pull * dt; v.y += 2.2 * dt; o.position.addScaledVector(v, dt); o.rotation.x += dt * 7; o.rotation.z += dt * 5; if (o.position.y > 9) o.visible = false; }
const topOf = (x) => new THREE.Box3().setFromObject(x.obj).max.y;
const near = (city, x, z, ok) => { let best = null, bd = 1e9; for (const b of city.blds) { if (b.done || (ok && !ok(b))) continue; const d = Math.hypot(b.pos.x - x, b.pos.z - z); if (d < bd) { bd = d; best = b; } } return best; };

export default {
  /* ---------- 08 THE FORECAST: a TV weatherman does his live report in a little square: "a light breeze today". Behind him the twister
     comes down the block eating buildings. His cameraman looks up from the camera and runs. He keeps talking: the wind takes his hair
     piece, then his umbrella, then his weather board, then him. The camera is left on its tripod, still filming; then it goes too ---------- */
  forecast(K) {
    const S = stage(K, 23), { city, fx, storm } = S, sh = K.sh, WX = 4.5, WZ = 3.4, CZ = 5.3;
    const inSq = (x, z) => x > 1.5 && x < 7.5 && z > 1.5 && z < 10.5;
    for (const p of city.props) if (inSq(p.x, p.z)) p.g.visible = false; K.clear(1.4, 7.6, 1.4, 10.6); for (const b of city.blds) if (inSq(b.pos.x, b.pos.z)) K.hide(b);
    K.box(6, 0.12, 9, 0x9aa4a8, 4.5, 0.045, 6); K.paint(1, 1, (x, w, h) => { x.fillStyle = '#8a959a'; x.fillRect(0, 0, w, h); x.fillStyle = '#b6c0c4'; x.fillRect(2, 2, w - 4, h - 4); }, { rep: [6, 9], lit: true, flat: true, at: [4.5, 0.108, 6], px: 64 });
    for (const [x, z] of [[2.05, 9.9], [6.95, 9.9]]) { K.box(0.7, 0.32, 0.7, 0x7a6a5a, x, 0.26, z); K.ball(0.75, 0.7, 0.75, 0x3a8a4a, x, 0.7, z); }
    /* the weatherman: grey suit, red tie, a hair piece that is not his, a microphone, an umbrella */
    const man = K.person('suit', { at: V(WX, 0.1, WZ), s: 0.36, skin: { outfit: { shirt: 0x6a7488, pants: 0x4a5266, hair: 0xd8b890, tie: 0xd8281e } } }); let arm = -1.2, nod = 0, armL = 0;
    K.pose(man, (u) => { if (u.head) u.head.rotation.x = nod; if (u.armR) u.armR.rotation.x = arm; if (u.armL) u.armL.rotation.x = armL; });
    const mh = man.userData.head, wigM = K.mat(0x5a3a1a), wigOn = mh ? K.box(0.74, 0.3, 0.74, wigM, 0, 0.74, 0, mh) : null, wig = K.box(0.27, 0.11, 0.27, wigM), wv = V(); wig.visible = false;
    const brolly = K.group(WX - 0.22, 0.1, WZ), bv = V(); K.cyl(0.035, 1.15, 0.035, 0x222226, 0, 0.58, 0, brolly); K.cone(1.15, 0.3, 1.15, 0x2a6ac8, 0, 1.2, 0, brolly); let bfly = false; brolly.visible = false; /* (Dec 15 2026, Sean: "you can't see it because the umbrella's in the way... get rid of the umbrella"; and "instead of a sign saying light breeze, have it on the screen like a news thing would have": no umbrella and no board now; the forecast is the TV picture's own caption, see tv below) */
    const board = K.group(WX + 1.25, 0.1, WZ - 0.25), bdv = V(); for (const sx of [-0.4, 0.4]) K.box(0.05, 0.9, 0.05, 0x8a5a2a, sx, 0.45, 0, board); K.box(1.1, 0.75, 0.05, 0xf4f0e0, 0, 1.15, 0, board); let bdfly = false;
    const sg = K.sign(['TODAY:', 'LIGHT BREEZE'], 1.0, 0.62, { bg: '#f4f0e0', fg: '#2a6ac8', size: 0.2, px: 220 }); sg.position.set(0, 1.15, 0.03); board.add(sg); K.ball(0.3, 0.3, 0.3, 0xf2c430, 0.36, 1.36, 0.04, board); board.visible = false;
    /* the crew: the camera on its tripod (red light on), the cameraman behind it */
    const tri = K.group(WX, 0.1, CZ), tv = V(); for (const a of [0, 2.1, 4.2]) { const l = K.box(0.035, 0.72, 0.035, 0x222226, Math.cos(a) * 0.14, 0.35, Math.sin(a) * 0.14, tri); l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }
    K.box(0.26, 0.2, 0.36, 0x2a2a30, 0, 0.78, 0, tri); K.cyl(0.13, 0.14, 0.13, 0x111114, 0, 0.78, -0.22, tri).rotation.x = PI / 2; const rec = K.ball(0.06, 0.06, 0.06, K.mat(0xff2020, { basic: true }), 0.09, 0.91, 0.1, tri); let trifly = false;
    const crew = K.person('hivis', { at: V(WX, 0.1, CZ + 0.45), s: 0.34 }); crew.rotation.y = PI; let crewRun = false, look = 0; K.pose(crew, (u) => { if (u.head) u.head.rotation.x = -0.7 * look; });
    /* a few people in the square who see it before he does */
    const folk = [[2.6, 6.8, 'pink'], [6.4, 7.6, 'hoodie'], [3.2, 8.9, 'plaid'], [6.1, 4.4, 'punk']].map(([x, z, o]) => K.person(o, { at: V(x, 0.1, z), s: 0.32 })); let folkRun = false;
    /* the twister: down the block behind him (the buildings north of the avenue), then over the square */
    const path = (t) => t < 12.3 ? V(-40 + 43.5 * span(t, 3.6, 12.3), 0, -5.5 + 2.5 * span(t, 9, 12.3)) : t < 13.4 ? V(3.5 + 0.6 * span(t, 12.3, 13.4), 0, -3 + 4.6 * span(t, 12.3, 13.4)) : t < 15.3 ? V(4.1 + 0.4 * span(t, 14.3, 15.3), 0, 1.6 + 4.0 * span(t, 14.3, 15.3, ease.in)) : V(4.5 + (t - 15.3) * 3, 0, 5.6 + (t - 15.3) * 3.5);
    const P = V(), L = V(); let up = 0;
    return { dur: 18.2, logo: { at: 15.6, style: 'spin' }, tv: [[2.6, 2.0, 'TODAY: LIGHT BREEZE'], [10.4, 1.9, 'TODAY: LIGHT BREEZE']],
      shots: [
        sh(0, [WX, 0.5, 4.2], [30, 40, 44], [WX, 0.5, 4.2], [24, 34, 13], 27), /* the big city, down to the little square */
        { at: 2.6, fov0: 38, pos: () => P.set(WX, 0.92, CZ - 0.4), look: () => L.set(WX, 0.72, WZ) }, /* through the TV camera, live: "a light breeze today" */
        { at: 4.6, fov0: 28, pos: (tt, k) => { L.set(storm.position.x + 5, 1.5, -4); return P.set(...K.iso(L.x, L.y, L.z, 62 - 6 * k, 38, 23)); }, look: () => L }, /* the block behind him: here it comes */
        sh(6.6, [WX, 0.6, 4.6], [150, 34, 7.4], [WX, 0.6, 4.6], [156, 36, 6.8], 27), /* the cameraman looks up from the camera */
        sh(8.2, [-3, 1.6, -1.5], [52, 34, 25], [-1, 1.4, -0.5], [48, 35, 22], 28), /* him, still talking; it fills the street behind him */
        { at: 10.4, fov0: 50, pos: () => P.set(WX + 0.15, 0.9, CZ - 0.4), look: () => L.set(WX - 0.1, 0.95, WZ) }, /* through the TV camera again: it is right behind him, and there goes the hair piece */
        sh(12.3, [WX, 1.2, 3.0], [24, 46, 15], [WX, 2.4, 3.6], [20, 50, 17], 28), /* he turns round. Up he goes */
        sh(14.0, [WX, 0.8, CZ - 0.6], [205, 36, 9.5], [WX, 0.9, CZ - 0.4], [212, 38, 8.5], 27), /* the camera, alone, still filming */
        sh(15.6, [WX, 1.5, 4], [30, 42, 20], [WX - 2, 0.5, 2], [36, 46, 48], 28, { e: 'out' }),
      ],
      ev: [
        [0.4, () => K.snd.game('whoop')], [2.7, () => K.say(man, 'man', 7, { slow: 1.1 })], [4.7, () => K.snd.fx.rumble(5, 0.8)], [5.4, () => K.snd.game('thunder')],
        [6.7, () => { look = 1; }], [7.2, () => K.say(crew, 'man', 3, { shout: true, pitch: 1.4 })], [7.6, () => { crewRun = true; folkRun = true; K.snd.game('scream'); }],
        [8.3, () => K.say(man, 'man', 8, { slow: 1.1 })], [9.2, () => K.snd.fx.rumble(5, 1.3)],
        [10.6, () => { if (wigOn) wigOn.visible = false; wig.visible = true; wig.position.set(WX, 0.95, WZ); wv.set(0.4, 2.6, -0.6); K.snd.game('pop'); }], [10.9, () => K.say(man, 'man', 5, {})],
        [11.3, () => K.snd.game('whoosh')],
        [12.5, () => K.say(man, 'man', 2, { ask: true })], [12.95, () => { up = 1; K.snd.game('scream'); K.say(man, 'man', 4, { shout: true, pitch: 1.6 }); K.shake(0.5); }],
        [14.95, () => { trifly = true; tv.set(0.2, 3.2, 0.4); K.snd.game('whoosh'); }], [15.4, () => K.snd.fx.whistleFall(0.7)],
      ],
      update(t, dt) {
        storm.position.copy(path(t)); storm.scale.setScalar(Math.max(0.001, span(t, 3.6, 5.6, ease.out) * 1.05)); if (t > 4) wreckAlong(K, S, 3.4);
        if (t > 4 && Math.random() < dt * 5) fx.puff('dust', V(storm.position.x + rnd(-2, 2), 0.3, storm.position.z + rnd(-2, 2)), 1.6);
        /* the weatherman: talks to the camera, one arm out at his board; holds on to his head; turns; goes */
        if (!up) { nod = Math.sin(t * 5.1) * 0.08; arm = t < 10.6 ? -1.2 + Math.sin(t * 2.3) * 0.2 : -2.9; armL = t > 11.4 ? -2.9 : 0; man.rotation.y = t < 12.5 ? Math.sin(t * 1.2) * 0.1 : PI * span(t, 12.5, 12.9); man.rotation.z = Math.sin(t * 17) * 0.04 * span(t, 9, 12); man.position.x = WX - 0.5 * span(t, 11.9, 12.95); }
        else if (man.visible) { whirl(man, storm, t - 12.95, 2.2, 7.5, Math.atan2(man.position.z - storm.position.z, man.position.x - storm.position.x)); K.walk(man, 3); if (t > 15.4) man.visible = false; }
        if (wig.visible) blow(wig, wv, dt, storm, 5); if (bfly) blow(brolly, bv, dt, storm, 7); else brolly.rotation.z = Math.sin(t * 13) * 0.1 * span(t, 8.5, 11.3); if (bdfly) blow(board, bdv, dt, storm, 6); else board.rotation.x = Math.sin(t * 15) * 0.06 * span(t, 9, 11.8);
        /* the crew and the square: off down the street, away from it */
        if (crewRun && crew.visible) { K.walk(crew, 3.6); crew.rotation.y = 0.5; crew.position.x += 1.6 * dt; crew.position.z += 3.8 * dt; if (crew.position.z > 16) crew.visible = false; } else look = Math.max(look, 0);
        if (folkRun) folk.forEach((c, i) => { if (!c.visible) return; K.walk(c, 3.4); c.rotation.y = 0.3 * (i % 2 ? 1 : -1); c.position.z += (3.2 + i * 0.3) * dt; c.position.x += (i % 2 ? 0.5 : -0.5) * dt; if (c.position.z > 16) c.visible = false; });
        rec.visible = Math.sin(t * 9) > -0.3; if (trifly) blow(tri, tv, dt, storm, 7); else tri.rotation.z = Math.sin(t * 14) * 0.07 * span(t, 12.5, 14.95);
      } };
  },

  /* ---------- 09 STORM CHASERS: the game's storm chaser truck races up the avenue toward the twister while every other car in the city
     drives the other way. The two chasers jump out, get their shot and cheer. The twister turns round. They run for it, and it chases
     them back down the avenue, eating both sides of the street. The truck goes up, round the funnel, and is set down on a rooftop,
     the right way up, lights still flashing ---------- */
  chasers(K) {
    const S = stage(K, 47), { city, fx, storm } = S, sh = K.sh, STOP = -9, UP = 12.6, DOWN = 14.5;
    for (const p of city.props) if (Math.abs(p.z) < 1.45) p.g.visible = false; K.clear(-44, 44, -1.45, 1.45);
    const roofB = near(city, 17, 4.5, (b) => b.h > 2.4 && b.h < 5.5 && Math.abs(b.pos.z) > 2.5), keep = new Set([roofB]), RY = topOf(roofB), RX = roofB.pos.x, RZ = roofB.pos.z;
    const truck = makeChaser(); K.fit(truck, 1.25); K.scene.add(truck); truck.rotation.y = -PI / 2; truck.position.set(18, 0, -0.55); K.rebase(truck);
    const lamp = K.ball(0.16, 0.12, 0.16, K.mat(0xffb020, { basic: true }));
    const flee = []; for (let i = 0; i < 11; i++) { const c = K.car(undefined, V(-30 + i * 6.5 + rnd(-1.5, 1.5), 0, 0.55 + (i % 3 === 0 ? 0.22 : 0))); c.rotation.y = PI / 2; c.userData.v = rnd(7.5, 9.5); c.userData.z0 = c.position.z; flee.push(c); }
    const a = K.person('hivis', { at: V(STOP + 0.2, 0, -1.25), s: 0.32 }), b = K.person('plaid', { at: V(STOP - 0.9, 0, -1.3), s: 0.32 }); a.visible = b.visible = false; a.rotation.y = b.rotation.y = -PI / 2; let cheer = 0;
    K.pose(a, (u) => { if (u.armR) u.armR.rotation.x = -2.9 * cheer; if (u.armL) u.armL.rotation.x = -2.9 * cheer; }); K.pose(b, (u) => { if (u.armR) u.armR.rotation.x = cheer ? -2.9 : -1.4; if (u.armL) u.armL.rotation.x = cheer ? -2.9 : -1.4; });
    /* where the truck is on the avenue (x), and where the twister is */
    const tx = (t) => t < 4.4 ? 18 + (STOP - 18) * ease.out(clamp(t / 4.4)) : t < 8.6 ? STOP : STOP + 17 * Math.pow(clamp((t - 8.6) / (UP - 8.6)), 1.5);
    const sx = (t) => t < 7.2 ? -30 + 6 * span(t, 2, 7.2) : t < UP ? -24 + (tx(UP) - 1 + 24) * span(t, 7.2, UP, ease.in) : t < DOWN ? tx(UP) - 1 + (RX - 1.5 - tx(UP)) * span(t, UP, DOWN) : RX - 2.5 + (t - DOWN) * 2.5;
    const sz = (t) => t < 7.2 ? -4 : t < 8.8 ? -4 + 4 * span(t, 7.2, 8.8) : t < UP ? 0 : t < DOWN ? (RZ - Math.sign(RZ) * 3.6) * span(t, UP, DOWN) : RZ - Math.sign(RZ) * 3.6 - (t - DOWN) * 3 * Math.sign(RZ);
    const P = V(), L = V(); let landed = false;
    return { dur: 18.4, logo: { at: 15.9, style: 'drop' },
      shots: [
        { at: 0, fov0: 28, pos: (tt, k) => { L.set(truck.position.x - 3, 0.4, 0); return P.set(...K.iso(L.x, L.y, L.z, 70 - 8 * k, 34, 22 - 3 * k)); }, look: () => L }, /* one truck going the wrong way */
        sh(3.0, [-21, 1.5, -2], [58, 40, 32], [-19, 1.5, -2], [52, 38, 28], 28), /* the twister, and the truck pulling up */
        sh(5.0, [STOP - 1.2, 0.6, -0.9], [98, 27, 8.6], [STOP - 1.2, 0.6, -0.9], [94, 29, 7.6], 27), /* out they jump: the shot, the cheer */
        sh(7.2, [-16, 1.5, -1.5], [64, 42, 30], [-13, 1, -1], [60, 40, 26], 28), /* it turns round */
        { at: 8.8, fov0: 28, pos: (tt, k) => { L.set(truck.position.x - 5, 1.2, 0); return P.set(...K.iso(L.x, L.y, L.z, 94 - 6 * k, 25, 19 - 2 * k)); }, look: () => L }, /* the chase, straight at us */
        { at: 10.8, fov0: 28, pos: (tt, k) => { L.set(truck.position.x - 5, 0, 0); return P.set(...K.iso(L.x, L.y, L.z, 14 + 6 * k, 62, 30)); }, look: () => L }, /* from right above: it is gaining */
        { at: UP, fov0: 28, pos: (tt, k) => { L.set(storm.position.x, 3.5, storm.position.z); return P.set(...K.iso(L.x, L.y, L.z, 40 - 8 * k, 36, 24)); }, look: () => L }, /* up, and round, and round */
        sh(DOWN - 0.1, [RX, RY, RZ], [36, 38, 11], [RX, RY, RZ], [30, 40, 9.5], 27), /* set down on a roof, the right way up */
        sh(15.9, [RX, RY, RZ], [34, 42, 16], [RX - 6, 0.5, 0], [42, 46, 50], 28, { e: 'out' }),
      ],
      ev: [
        [0.3, () => K.snd.game('honk')], [1.4, () => K.snd.game('honk')], [2.4, () => K.snd.fx.rumble(5, 0.8)], [3.2, () => K.snd.game('thunder')], [4.0, () => K.snd.fx.slide()],
        [4.7, () => { a.visible = b.visible = true; K.snd.fx.boing(0.5); }], [5.6, () => { K.flash(0.22); K.snd.game('pop'); }], [5.9, () => { K.flash(0.18); K.snd.game('pop'); }],
        [6.3, () => { cheer = 1; K.snd.game('whoop'); K.say(a, 'man', 3, { shout: true }); }], [7.3, () => { K.snd.game('thunder'); K.shake(0.3); }], [7.8, () => { cheer = 0; K.say(b, 'woman', 2, { ask: true }); }],
        [8.2, () => { K.snd.game('scream'); K.say(a, 'man', 3, { shout: true, pitch: 1.5 }); }], [8.6, () => { a.visible = b.visible = false; K.snd.fx.slide(true); K.snd.game('honk'); }], [9.6, () => K.snd.fx.rumble(4, 1.4)], [11.2, () => K.snd.game('honk')],
        [UP, () => { K.snd.game('whoosh'); K.snd.game('scream'); K.shake(0.5); }], [DOWN - 0.45, () => K.snd.fx.whistleFall(0.6)], [DOWN, () => { landed = true; K.snd.fx.boing(0.9); K.snd.game('crunch'); K.shake(0.4); for (let i = 0; i < 6; i++) fx.puff('dust', V(RX + rnd(-0.7, 0.7), RY + 0.1, RZ + rnd(-0.7, 0.7)), 0.8); }],
        [15.2, () => K.snd.game('honk')], [15.5, () => K.snd.game('whoop')],
      ],
      update(t, dt) {
        storm.position.set(sx(t), 0, sz(t)); storm.scale.setScalar(Math.max(0.001, span(t, 0.5, 3, ease.out) * 1.0)); if (t > 2) wreckAlong(K, S, t > 8.8 && t < UP ? 3.3 : 2.6, keep);
        if (t > 2 && Math.random() < dt * 5) fx.puff('dust', V(storm.position.x + rnd(-2, 2), 0.3, storm.position.z + rnd(-2, 2)), 1.6);
        /* everybody else: the other way, as fast as they can */
        /* (Dec 15 2026, Sean: "the other cars drive through it... Make them drive around the Storm Chaser") a car coming up behind the truck pulls out into the empty lane, passes it and pulls back in; a car behind a slower car holds its speed instead of driving through it */
        for (const c of flee) if (c.visible) { const u = c.userData, p = c.position, tp = truck.position; let v = u.v, tz = u.z0;
          for (const o of flee) if (o !== c && o.visible) { const dx = o.position.x - p.x; if (dx > 0 && dx < 1.9 && Math.abs(o.position.z - p.z) < 0.4) v = Math.min(v, o.userData.v); }
          if (t < UP && tp.y < 0.5 && Math.abs(tp.z - u.z0) < 0.75 && p.x > tp.x - 5.5 && p.x < tp.x + 2.6) { tz = u.z0 - 1.15; v = Math.max(v, 8.5); }
          const dz = (tz - p.z) * Math.min(1, dt * 5); p.z += dz; p.x += v * dt; c.rotation.y = PI / 2 - Math.max(-0.5, Math.min(0.5, dz / Math.max(0.001, v * dt)));
          if (p.x > 44) { if (t < 7.5) p.x = -44; else c.visible = false; } }
        /* the truck: up the avenue, a stop, round and away, up round the funnel, down on the roof */
        if (t < UP) { const x = tx(t); truck.position.set(x, 0, t < 8.6 ? -0.55 : -0.55 + 1.1 * span(t, 8.6, 9.4)); truck.rotation.set(0, t < 8.6 ? -PI / 2 : -PI / 2 + PI * span(t, 8.6, 9.3), Math.sin(t * 31) * 0.012); K.squash(truck, t > 3.9 && t < 4.5 ? -Math.sin((t - 3.9) / 0.6 * PI) * 0.12 : 0); }
        else if (t < DOWN - 0.45) whirl(truck, storm, t - UP, 1.9, 7.5, 0);
        else { const k = span(t, DOWN - 0.45, DOWN, ease.in), p = truck.position; if (!landed) { p.x += (RX - p.x) * Math.min(1, dt * 12); p.z += (RZ - p.z) * Math.min(1, dt * 12); p.y = RY + (7.5 - RY) * (1 - k); truck.rotation.set(0, 0.5 + (1 - k) * 6, 0); } else { p.set(RX, RY, RZ); truck.rotation.set(0, 0.5, 0); K.squash(truck, Math.sin(clamp((t - DOWN) * 4) * PI) * 0.28); } }
        lamp.position.set(truck.position.x, truck.position.y + 0.95, truck.position.z); lamp.visible = Math.sin(t * 12) > 0 && (t < UP || landed);
        if (a.visible) { a.position.y = cheer ? Math.abs(Math.sin(t * 9)) * 0.12 : 0; b.position.y = cheer ? Math.abs(Math.sin(t * 9 + 1)) * 0.12 : 0; }
      } };
  },

  /* ---------- 10 MOVING DAY: a family carries the last boxes from the van into their new house. The twister comes round the corner,
     lifts the whole house off its lot, carries it right across the city over the rooftops, and sets it down, neatly, on an empty
     lot on the far side. Dad steps out, looks about, and puts the SOLD sign back in the lawn ---------- */
  moving(K) {
    const S = stage(K, 61), { city, fx, storm } = S, sh = K.sh, LIFT = 6.4, LAND = 12.6;
    /* the house: one of the town's own small ones, on a side street; and the lot it ends up on, far across town */
    const house = near(city, -12, 4.5, (b) => b.h <= 2.9 && b.h > 1.2 && Math.abs(b.pos.z) > 2.5 && Math.abs(b.pos.x) > 2.5), HX = house.pos.x, HZ = house.pos.z; house.done = true; /* (nothing else may wreck or hide it) */
    const lot = near(city, 13.5, -4.5, (b) => Math.abs(b.pos.z) > 2.5 && Math.abs(b.pos.x - 21) > 2.5), LX = lot.pos.x, LZ = lot.pos.z; K.hide(lot);
    for (const p of city.props) if (Math.hypot(p.x - LX, p.z - LZ) < 1.6 || (Math.abs(p.x - HX) < 1.6 && p.z > HZ && p.z < HZ + 3.2)) p.g.visible = false; K.clear(LX - 1.5, LX + 1.5, LZ - 1.5, LZ + 1.5);
    K.box(2.7, 0.1, 2.7, 0x5a9a4a, LX, 0.06, LZ); const patch = K.box(2.4, 0.06, 2.4, 0x6a5a4a, HX, 0.05, HZ); patch.visible = false; /* the lawn it lands on; the bare earth it leaves */
    const keep = new Set(city.blds.filter((b) => Math.hypot(b.pos.x - LX, b.pos.z - LZ) < 5.5));
    /* the house and everything fixed to it go into one group, so it lifts, turns and lands as one */
    const piv = K.group(HX, 0, HZ); K.scene.updateMatrixWorld(true); piv.attach(house.obj); if (house.obj === house.b) for (const m of (house.b.userData.extras || [])) if (m.parent) piv.attach(m);
    const HH = house.h, DZ = HZ + 1.55; /* the front door side: toward +z, where the street is */
    /* the van at the kerb, back doors open, and the family: dad, mum and the kid, a box each */
    const van = K.group(HX + 2.3, 0, HZ + 2.9); K.box(1.7, 0.75, 0.85, 0xf2f2f2, 0, 0.6, 0, van); K.box(0.5, 0.5, 0.8, 0xf2f2f2, 1.05, 0.47, 0, van); K.box(0.3, 0.26, 0.7, 0x5a86a8, 1.2, 0.7, 0, van); K.box(1.3, 0.3, 0.02, 0xd8281e, -0.05, 0.7, 0.435, van); for (const wx of [-0.55, 0.85]) for (const wz of [-0.4, 0.4]) K.cyl(0.3, 0.12, 0.3, 0x18181c, wx, 0.15, wz, van).rotation.x = PI / 2;
    const fam = [['plaid', 0.34, 0], ['pink', 0.33, 0.9], ['hoodie', 0.24, 1.8]].map(([o, s, d]) => { const c = K.person(o, { at: V(HX - 0.3, 0, HZ + 2.3), s }); c.userData.d = d; c.userData.box = K.box(0.3, 0.26, 0.3, 0xb8894a); K.pose(c, (u) => { if (c.userData.box.visible) { if (u.armR) u.armR.rotation.x = -1.4; if (u.armL) u.armL.rotation.x = -1.4; } }); return c; });
    const dad = fam[0]; let headY = 0; K.pose(dad, (u) => { if (u.head) u.head.rotation.y = headY; if (dad.userData.box.visible) { if (u.armR) u.armR.rotation.x = -1.4; if (u.armL) u.armL.rotation.x = -1.4; } });
    const sold = K.group(LX + 0.9, 0.05, LZ + 1.75); K.box(0.05, 0.6, 0.05, 0xf4f0e0, 0, 0.3, 0, sold); const sg = K.sign(['SOLD'], 0.62, 0.3, { bg: '#d8281e', fg: '#ffffff', size: 0.2, px: 160 }); sg.position.set(0, 0.62, 0.03); sold.add(sg); K.box(0.66, 0.34, 0.04, 0xf4f0e0, 0, 0.62, 0, sold); sold.scale.setScalar(0.001);
    /* the twister: round the corner to the house, across the city with it, a stop over the lot, and away */
    const sp = (t) => t < LIFT ? V(HX - 16 + 16 * span(t, 3.8, LIFT, ease.out), 0, HZ - 0.4) : t < LAND - 0.9 ? V(HX + (LX - HX) * span(t, LIFT + 0.6, LAND - 0.9, ease.io), 0, HZ - 0.4 + (LZ - HZ + 0.4) * span(t, LIFT + 0.6, LAND - 0.9, ease.io)) : t < LAND + 0.3 ? V(LX, 0, LZ) : V(LX + (t - LAND - 0.3) * 4, 0, LZ - (t - LAND - 0.3) * 4.5);
    const P = V(), L = V(); let out = false, landed = false;
    return { dur: 18.6, logo: { at: 16.0, style: 'rise' },
      shots: [
        sh(0, [HX, 0.6, HZ + 1.5], [30, 40, 40], [HX, 0.6, HZ + 1.5], [24, 36, 12], 27), /* the city, down to one little house and a van */
        sh(2.4, [HX, 0.5, HZ + 2.0], [18, 32, 7.5], [HX, 0.5, HZ + 1.8], [12, 34, 6.8], 27), /* the last box goes in */
        sh(4.2, [HX - 6, 1.5, HZ], [40, 40, 26], [HX - 2, 1.5, HZ], [34, 38, 22], 28), /* round the corner it comes */
        { at: LIFT, fov0: 28, pos: (tt, k) => { L.set(piv.position.x, piv.position.y * 0.7 + 1, piv.position.z); return P.set(...K.iso(L.x, L.y, L.z, 30 - 10 * k, 38, 16 + 6 * k)); }, look: () => L }, /* the whole house, up off its lot */
        { at: 8.3, fov0: 28, pos: (tt, k) => { L.set(piv.position.x, 3, piv.position.z); return P.set(...K.iso(L.x, L.y, L.z, 20 + 20 * k, 52, 38)); }, look: () => L }, /* across the city, over the rooftops */
        sh(LAND - 1.5, [LX, 1.5, LZ], [34, 42, 17], [LX, 0.8, LZ + 0.5], [28, 38, 11], 27), /* set down on the empty lot */
        sh(14.0, [LX + 0.3, 0.5, LZ + 1.6], [20, 32, 6.6], [LX + 0.3, 0.5, LZ + 1.6], [14, 34, 6.0], 27), /* dad steps out, looks about, SOLD */
        sh(16.0, [LX, 1, LZ], [26, 42, 16], [LX - 6, 0.5, LZ + 4], [34, 46, 50], 28, { e: 'out' }),
      ],
      ev: [
        [0.4, () => K.snd.game('whoop')], [1.6, () => K.say(fam[1], 'woman', 3, {})], [3.2, () => K.say(dad, 'man', 3, {})], [4.3, () => { K.snd.fx.rumble(5, 0.9); K.snd.game('thunder'); }],
        [LIFT, () => { K.snd.game('whoosh'); K.snd.game('crunch'); K.shake(0.5); patch.visible = true; for (let i = 0; i < 8; i++) fx.puff('dust', V(HX + rnd(-1.2, 1.2), 0.3, HZ + rnd(-1.2, 1.2)), 1.2); }], [LIFT + 0.5, () => K.snd.game('scream')],
        [8.4, () => K.snd.fx.rumble(4, 1)], [10.2, () => K.snd.game('scream')], [LAND - 0.7, () => K.snd.fx.whistleFall(0.7)],
        [LAND, () => { landed = true; K.snd.fx.boing(1); K.snd.game('stomp'); K.shake(0.6); for (let i = 0; i < 10; i++) fx.puff('dust', V(LX + rnd(-1.4, 1.4), 0.3, LZ + rnd(-1.4, 1.4)), 1.2); }],
        [14.1, () => { out = true; K.snd.game('pop'); }], [14.9, () => K.say(dad, 'man', 2, { ask: true })], [15.45, () => { K.snd.fx.bonk(); K.snd.game('pop'); }],
      ],
      update(t, dt) {
        storm.position.copy(sp(t)); storm.scale.setScalar(Math.max(0.001, span(t, 3.6, 5.2, ease.out) * 1.0)); if (t > 4.4) wreckAlong(K, S, 2.3, keep);
        if (t > 4.4 && Math.random() < dt * 5) fx.puff('dust', V(storm.position.x + rnd(-2, 2), 0.3, storm.position.z + rnd(-2, 2)), 1.5);
        /* the family: van to door with a box each, one after the other; all inside before it comes */
        if (!out) for (const c of fam) { const k = clamp((t - 0.4 - c.userData.d) / 2.4), bx = c.userData.box; if (k >= 1) { c.visible = bx.visible = false; continue; } c.position.set(HX + 1.1 - 1.1 * k, 0.02, HZ + 2.6 - (2.6 - 1.5) * k); c.rotation.y = PI + 0.7 * (1 - k); K.walk(c, 1.4); bx.position.set(c.position.x, c.position.y + 1.25 * c.scale.x / 0.34 * 0.42 + 0.1, c.position.z - 0.2); }
        /* the house: shakes, lifts, turns slowly as it is carried, comes down square on the lot */
        if (t < LIFT) { piv.rotation.z = Math.sin(t * 34) * 0.02 * span(t, 5.4, LIFT); }
        else if (t < LAND) { const k = span(t, LIFT, LIFT + 1.2, ease.out), d = span(t, LAND - 0.9, LAND, ease.in), a = (t - LIFT) * 1.3, r = 1.7 * (1 - d) * k; piv.position.set(storm.position.x + Math.cos(a) * r, (5.2 * k + Math.sin(t * 2.2) * 0.3 * k) * (1 - d), storm.position.z + Math.sin(a) * r); piv.rotation.set(Math.sin(t * 1.7) * 0.12 * (1 - d), (PI * 4) * span(t, LIFT, LAND - 0.6, ease.io), Math.cos(t * 1.4) * 0.12 * (1 - d)); }
        else { piv.position.set(LX, 0, LZ); piv.rotation.set(0, 0, 0); const q = Math.sin(clamp((t - LAND) * 3.5) * PI) * 0.14; piv.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5); }
        /* the van: left behind, spun round on the spot */
        van.rotation.y = PI * 3 * span(t, LIFT - 0.4, LIFT + 1.6, ease.out); van.position.y = Math.sin(span(t, LIFT - 0.4, LIFT + 1.6) * PI) * 0.5;
        /* dad: out of the front door on the new lot, a look left, a look right; the sign goes in */
        if (out) { const k = span(t, 14.1, 14.7); dad.visible = true; dad.userData.box.visible = false; dad.position.set(LX + 0.3 * k, 0.1, LZ + 1.5 + 0.55 * k); dad.rotation.y = 0; K.walk(dad, k < 1 ? 1.2 : 0); headY = t < 14.8 ? 0 : t < 15.2 ? 0.9 * span(t, 14.8, 15.0) : -0.9; if (t > 15.6) headY = -0.9 * (1 - span(t, 15.6, 15.9));
          const s = span(t, 15.45, 15.7, ease.bounce); sold.scale.setScalar(Math.max(0.001, s)); void DZ; void HH; }
      } };
  },
};
