// SKIN NUKES (Sean, Dec 8 2026: "update the nuke drop for the zombie game and the nuke weapon for the ufo to match the look of
// their skin"). A skin's nuke is no longer the plain orange mushroom cloud: nuke.js draws only its shockwave, scorch and first
// flash, in the skin's colours (nukeLook), and skinNuke() puts the rest on in the skin's own style:
//   a fireball and a mushroom cloud made of the skin's own colours (a column of cloud, a cap and a surge round the foot)
//   the bomber's own bomb (the heli's own rocket) blown up giant, riding up the column as its cap, then bursting into a rain of them
//   the skin's shockwave rings racing out with the blast, a headline word, and the skin's own finale (nukeThemes.js: a giant
//   toilet that flushes, a snow globe, a mirror ball...; Beam 'Em Up! keeps the finales its death-ray shows already have)
// LOOKS ONLY: nothing here touches a zombie, a person or a building (no hit, status or push from the kit); the nuke's own blast
// does all the damage, as before. No skin ('plain' or none): the classic nuke, unchanged.
import { theme } from './nukeThemes.js';

const { cos, sin, min, max, PI } = Math, rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const ease = (k) => k * k * (3 - 2 * k);
const around = (n, r, f, a0 = rnd(0, 6.28)) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + rnd(-0.12, 0.12); f(cos(a) * r, sin(a) * r, i, a); } };
const nn = (K, n) => max(2, Math.round(n * K.detail)); /* (fewer on MEDIUM and CALM) */
const sound = (K, s) => { if (!s) return; if (s.startsWith('S:')) K.S(s.slice(2)); else K.snd(s); };
const themeOf = (key, craft) => (key && key !== 'plain' ? theme(key, craft) : null);

// what the nuke's own blast should look like for this skin (nuke.js look), or null: no skin, the classic nuke
export function nukeLook(key, craft) { const N = themeOf(key, craft); return N ? { ring: N.ring[0], ring2: N.ring[1 % N.ring.length], scorch: N.scorch || 0x140c14, fire: N.c[0] } : null; }

// the skin's nuke at (x, z), R its blast radius. craft: 'bomber' | 'heli' | 'ufo' | 'walker'. false: no skin (play the classic).
// o.cap: a prop to blow up giant as the cap (the bomber's 'can:KEY', the heli's 'rk:KEY'); o.word: false for no headline;
// o.fin: false to leave out the finale (Beam 'Em Up! plays its own, from its death-ray show); o.u: the most it grows (Beam 'Em Up!'s
// big nuke is 20 across: its cloud kept low enough to stay on screen and leave the skin's finale in view)
export function skinNuke(K, key, craft, x, z, R, o = {}) { const N = themeOf(key, craft); if (!N) return false;
  const u = min(o.u || 2.2, R / 8), sz = min(u, 1.5), cols = N.c, stem = N.stem || cols, capC = N.cap || cols, H = min(R * 0.9, 7.5 * u);
  [].concat(N.snd || []).forEach((s, i) => K.later(i * 0.35, () => sound(K, s)));
  K.flash(x, z, 2.6 * sz, cols[0], 1); K.light(x, z, N.light || cols[0], 3.4, 4.5); K.later(0.5, () => K.light(x, z, cols[1] || cols[0], 2.6, 3.6, { y: H * 0.7 })); K.punch(0.1);
  // the fireball, in the skin's colours
  cols.forEach((c, i) => K.later(i * 0.06, () => K.burst(x, (1.1 + i * 0.5) * u, z, (3.6 - i * 0.5) * u, c, 0.8)));
  K.flare(x, 1.2 * u, z, 4 * u, cols[0], 0.9);
  K.spray(x, 1, z, nn(K, 46), cols, { speed: 8 * sz, up: [4, 10], life: 1.3, size: 0.15 });
  // the shockwave: three rings of the skin's colours racing out with the blast
  [0, 0.16, 0.34].forEach((t, i) => K.later(t, () => K.ringAt(x, z, 0.5, R * (1 - i * 0.14), 1.7, N.ring[i % N.ring.length])));
  // the skin's own mushroom cloud: a column of puffs climbing to H, a cap that spreads and a surge round the foot
  const nS = nn(K, 16); for (let i = 0; i < nS; i++) { const k = i / (nS - 1); K.cloud(x + rnd(-0.3, 0.3) * u, 0.4 + k * H * 0.92, z + rnd(-0.3, 0.3) * u, (1.2 + 0.5 * k) * u, stem, { delay: k * 0.45, life: 3.6 - k * 0.6, rise: 0.25, grow: 0.35 }); }
  K.later(0.4, () => around(nn(K, 12), 2.2 * u, (dx, dz) => K.cloud(x + dx, H + rnd(-0.4, 0.6) * u, z + dz, 2.2 * u * rnd(0.85, 1.15), capC, { life: 3.2, rise: 0.3, grow: 0.6, dx: dx * 0.25, dz: dz * 0.25 })));
  K.later(0.5, () => { K.cloud(x, H + 0.9 * u, z, 3.2 * u, capC[0], { life: 3.1, rise: 0.3, grow: 0.5 }); around(nn(K, 6), 1.2 * u, (dx, dz) => K.cloud(x + dx, H + 1.4 * u, z + dz, 1.8 * u, capC, { life: 2.9, rise: 0.35, grow: 0.5 })); });
  K.later(0.15, () => around(nn(K, 14), R * 0.4, (dx, dz) => K.cloud(x + dx, 0.5, z + dz, 1.6 * u, stem, { life: 2.3, rise: 0.25, dx: dx * 0.5, dz: dz * 0.5 })));
  // the bomber's own bomb (the heli's rocket) blown up giant: it rides up the column, then bursts into a rain of them
  if (o.cap) { const up = o.cap.startsWith('rk:'), top = H + 1.2 * u;
    K.prop(o.cap, (up ? 3.8 : 3) * sz, { x, y: 0.3, z, rx: up ? -PI / 2 : 0, s: 0, f(it, dt) { const t = it.t; it.y = 0.3 + (top - 0.3) * ease(min(1, t / 1.1)); it.s = t < 0.3 ? ease(t / 0.3) : t > 2.3 ? max(0, 1 - (t - 2.3) / 0.25) : 1 + 0.06 * sin(t * 14); if (up) it.rz += dt * 3; else it.ry += dt * 2.2;
      if (t < 2.55) return true; K.burst(x, top, z, 4.2 * sz, cols[0], 0.6); K.burst(x, top, z, 3 * sz, pick(capC), 0.8, { fw: true }); K.flare(x, top, z, 6 * sz, N.light || cols[0], 0.7); sound(K, N.pop || 'popper'); K.punch(0.06);
      K.rain(o.cap, 0.6, x, z, nn(K, 11), { r0: 1.2, r1: R * 0.85, gap: 0.06, y0: top + 1.5, dust: cols[0], stay: 1.1, keep: !up }); return false; } }); }
  if (o.word !== false && N.word) K.later(1, () => K.comic(x, z, N.word, N.fill, N.ink, 2.2 * sz, H + 0.8 * u));
  if (o.fin !== false && N.fin) N.fin(K, x, z, u, R);
  return true; }
