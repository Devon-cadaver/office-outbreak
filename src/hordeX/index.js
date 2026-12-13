/* Horde Havoc! collections: the entry point (Havoc and the shop import this; the other games never do, so none of it is in
   their code). Registers the collections' builders with figure2's zombie design and hands out a zombie's look:
     xBody(id)        like hordeSkins' hordeBody: { id, vari, seed, outfit, eye, gland } for makeCharacter's horde option
     xFig(id, vari)   the far stand-in's geometry (crowd.js), one per collection and variant
   Variants and colours come from a cosmetic random of its own (cosRnd), so dressing zombies never moves the game's own
   Math.random sequence or anything that depends on it. */
import * as THREE from 'three';
import { setExtraLooks, crowdGeo, makeFigure } from '../figure2.js';
import { animateWalk } from '../poster/characters.js';
import { HX, rollVar } from './data.js';
import { LOOKS1 } from './looks1.js';
import { LOOKS2 } from './looks2.js';
import { LOOKS3 } from './looks3.js';
import { LOOKS4 } from './looks4.js';
import { LOOKS5 } from './looks5.js';
import { LOOKS6 } from './looks6.js';
import { LOOKS7 } from './looks7.js';

const LOOKS = { ...LOOKS1, ...LOOKS2, ...LOOKS3, ...LOOKS4, ...LOOKS5, ...LOOKS6, ...LOOKS7 };
setExtraLooks(LOOKS);
export const builtX = (id) => !!LOOKS[id];

/* cosmetic random: a little xorshift on its own state, seeded once from the clock (never touches Math.random) */
let cs = (Date.now() ^ 0x5bd1e995) >>> 0 || 1;
export function cosRnd() { cs ^= cs << 13; cs >>>= 0; cs ^= cs >>> 17; cs ^= cs << 5; cs >>>= 0; return cs / 4294967296; }
export function cosSeed(s) { cs = (s >>> 0) || 1; } /* tests: the same looks every run */

const pickC = (c) => (Array.isArray(c) ? c[(cosRnd() * c.length) | 0] : c);
/* a zombie's colours: the collection's palette with its variant's own colours over it */
export function xCols(id, vari) { const L = HX[id], vp = L.vp && L.vp[vari], out = [];
  for (let i = 0; i < 4; i++) out.push(pickC(vp && vp[i] != null ? vp[i] : L.pal[i])); return out; }
/* force: a variant number (shop pictures and tests) */
/* every variant is its own cached shape (~0.9 MB): a round builds at most XCAP of them; past that, a new zombie takes one of the looks
   its collection already has out (a collection with none yet still gets its first). xRound(): a new round, the count starts again */
const XCAP = 36; /* (the 12 original skins top out at 36 shapes too: 12 looks x 3 seeds) */ let inUse = new Map(), nUse = 0; export function xRound() { inUse = new Map(); nUse = 0; }
function capVar(id, vari) { let s = inUse.get(id); if (!s) inUse.set(id, (s = new Set())); if (s.has(vari)) return vari; if (nUse < XCAP || !s.size) { s.add(vari); nUse++; return vari; }
  for (let t = 0; t < 8; t++) { const v = rollVar(id, cosRnd()); if (s.has(v)) return v; } return s.values().next().value; }
export const xShapes = () => nUse;
export function xBody(id, force = null) { const L = HX[id]; if (!L || !LOOKS[id]) return null; const vari = force != null ? force : capVar(id, rollVar(id, cosRnd())), c = xCols(id, vari);
  return { id, vari, seed: 1, x: true, /* (one body seed: every seed is another cached shape, ~0.9 MB each; variety comes from the variants and palettes) */ gland: L.gland, outfit: { shirt: c[0], pants: c[1], skin: c[2], hair: c[3], tie: null }, dress: null, eye: L.eye }; }
export function xFig(id, vari) { const L = HX[id]; return crowdGeo('horde', { look: id, vari, eye: L.eye, gland: L.gland, seed: 1 }); }
export { HX };
/* the Skin Shop's picture: four of the collection's zombies (its first look, two from the middle and its rarest), walking on the
   spot. One group per collection, kept and reused (the shapes are the game's own cached ones) */
const pvMade = new Map(), PV_AT = [[-1.3, -0.35], [-0.05, -1.0], [0.15, 0.75], [1.3, -0.1]];
export function xPreview(id) { if (pvMade.has(id)) return pvMade.get(id); const L = HX[id], n = L.vars.length, picks = [...new Set([0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1])], grp = new THREE.Group();
  const figs = picks.map((vi, i) => { const b = xBody(id, vi), o = b.outfit, f = makeFigure('horde', { look: id, vari: vi, shirt: o.shirt, pants: o.pants, skin: o.skin, hairC: o.hair, eye: L.eye, gland: L.gland, seed: 1 }); grp.add(f); return { f, x: PV_AT[i][0], z: PV_AT[i][1] }; });
  grp.userData.tick = (dt, t) => { const yaw = 0.45 + Math.sin(t * 0.5) * 0.75, c = Math.cos(yaw), sn = Math.sin(yaw);
    figs.forEach(({ f, x, z }) => { f.position.set(x * c + z * sn, 0, -x * sn + z * c); f.rotation.y = yaw; animateWalk(f, Math.min(dt || 0.016, 0.05), 0.55); }); };
  grp.scale.setScalar(0.72); grp.userData.tick(0, 0); pvMade.set(id, grp); return grp; }
