// Beam 'Em Up!: the saucer and walker skins on show (Dec 2026; Sean's 45 concepts and design notes in Concepts/UFO Beam
// Concepts). Built on Zombie Air Raid's show kit (../air/skinFx.js); the shows themselves are in skinShows.js:
//   a tapped death ray   the skin's own show where it lands (one starts at most every 0.6 s: a quicker tap gets a big hit)
//   an automatic shot    a small hit in the skin's colours (it fires twice a second, faster when boosted: kept light)
//   mini nuke / nuke     the same show much bigger, with more of it round the blast, and the skin's own mushroom cloud
//                        (../air/nukeShows.js) in place of the plain orange one (Dec 8 2026)
//   the beam             each one beamed up rises in the skin's own capture (an ice cube, a pumpkin, a bubble...)
//   the walker's feet    a print and a puff where each foot comes down
// The shows are looks, plus short holds on the townsfolk (frozen, dizzy, dancing, floating...: a second or two, never the
// beam's own pull). The damage is the game's own, as before, and the seven skin specials (craftSkins.js ufoSkin) are untouched.
import { createSkinFx } from '../air/skinFx.js';
import { SHOWS, AUTO, CAP, FOOT } from './skinShows.js';
import { skinNuke, nukeLook } from '../air/nukeShows.js';

const rnd = (a, b) => a + Math.random() * (b - a);

// env: what createSkinFx takes (scene, fx, sfx, popup, jolt, cam, punch, craft, ground, horde: the townsfolk), and
// walker(): the walker is out; key(): the skin it wears (null: none)
export function createUfoShows(env) {
  const kit = createSkinFx(Object.assign({ shows: SHOWS }, env)), K = kit.K; let clock = 0, lastFull = -9;
  const kind = () => (env.walker() ? 'walker' : 'ufo'), key = () => env.key() || 'plain';
  const pickT = (T) => (T[kind()] && T[kind()][key()]) || T.ufo[key()] || T.ufo.plain;
  // a hit in the skin's colours (m: how big; 1 an automatic shot)
  function hit(to, m) { const A = pickT(AUTO); K.sparks(to.x, to.y, to.z, Math.round(5 * m), A.c, { speed: 3.5, up: 3, life: 0.45, size: 0.09 }); K.flash(to.x, to.z, 0.45 * m, A.c[0], to.y); if (A.f && Math.random() < (m > 1 ? 1 : 0.6)) A.f(K, to.x, to.y, to.z, m); }
  const api = {
    // the death ray hit `hitAt` (auto: one of its own shots; air: a jet, a gunship, a missile, a shell: no show on the ground);
    // the show plays at `at`, the street in front of what it hit
    shot(at, auto, air, hitAt = at) { if (auto || air || clock - lastFull < 0.6) { hit(hitAt, auto ? 1 : 1.8); return; } lastFull = clock; hit(hitAt, 1.5); kit.play(kind(), key(), { lv: 0, main: true }, at.x, at.z, 1); },
    // a mini nuke (big false) or the big one lands at `to`: the show much bigger in the middle, and more of it round about
    nuke(to, big) { const kd = kind(), k = key(); kit.play(kd, k, { lv: big ? 2 : 1, main: true }, to.x, to.z, big ? 2.3 : 1.5); const n = Math.max(1, Math.round((big ? 5 : 2) * K.detail)), spots = [];
      for (let i = 0; i < n; i++) { const s = K.spotFrom(to.x, to.z, big ? 6 : 3.4, big ? 10.5 : 5, spots); spots.push(s); K.later(0.4 + i * (big ? 0.3 : 0.45), () => kit.play(kd, k, { lv: big ? 2 : 1 }, s.x, s.z, big ? 1.15 : 0.95)); } },
    // the nuke's own blast at `to` (R its radius): the skin's mushroom cloud, rings and headline (its finale comes with nuke()
    // above); returns how the blast should look (nuke.js look), or null: no skin, the classic nuke. Looks only
    nukeBody(to, R) { const kd = kind(), k = key(); if (!skinNuke(K, k, kd, to.x, to.z, R, { fin: false, u: 1.25, word: k !== 'toon' && k !== 'slasher' })) return null; return nukeLook(k, kd); },
    // someone (or a car, or a soldier) starts up the beam: they rise in the skin's own capture until they are aboard
    capture(c) { const A = pickT(CAP), s0 = c.scale.x || 1; let tr = rnd(0, 0.1);
      const follow = (it, dt, dy) => { if (!c.parent) return false; const k = c.scale.x / s0; it.x = c.position.x; it.y = c.position.y + dy * k; it.z = c.position.z; it.s = it.s0 * k;
        if (A.trail && (tr -= dt) <= 0) { tr = 0.11; K.sparkle(it.x, it.y - 0.15, it.z, 1, 0.3, A.trail, { h: 0.25, size: 0.32, life: 0.55, rise: -0.3 }); } return true; };
      if (A.p) K.prop(A.p, A.ps || 0.5, { s0: 1, s: 1, ry: rnd(0, 6), f(it, dt) { it.ry += dt * (A.spin || 3); return follow(it, dt, A.dy == null ? 0.3 : A.dy); } });
      K.flares.add({ s0: A.r || 1.15, s: 0, c: A.c, k: 0.5, f(it, dt) { it.k = 0.42 + Math.sin(it.t * 9) * 0.1; return follow(it, dt, 0.32); } }); },
    // one is aboard (at: the hatch): a flash in the skin's colour
    aboard(at) { const A = pickT(CAP); K.burst(at.x, at.y, at.z, 1.2, A.c, 0.32); },
    // a walker's foot comes down at p
    foot(p) { (FOOT[key()] || FOOT.plain)(K, p.x, p.z); },
    tick(dt) { clock += dt; kit.tick(dt); },
    clear() { kit.clear(); lastFull = -9; },
    get busy() { return kit.busy; }, get props() { return kit.props; }, K, kit,
  };
  return api;
}
