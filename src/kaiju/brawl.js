// Kaiju Madness: monster against monster (Dec 2026), for every kaiju now and later. Nothing in here names a monster: it all
// comes from a monster's KAIJU entry (its body kind and its options), so a new monster fights properly the day it is added.
//   ANATOMY  what a monster has that can be grabbed (tail, cape, wings, neck, arms, legs, and always its middle), what it
//            grabs with (hands, claws, jaws, talons, tentacles, vines, web, or it gobbles), how heavy it is for its size,
//            and how it closes a gap (a leap, a rocket hop, a flying swoop, a charge, or a long-range snag).
//   BODIES   every monster is a solid round body. Two never overlap or pass through each other; the lighter one is pushed
//            more; one only gets past another by jumping clear over its head. These bodies are only for bumping: what a
//            blow reaches and what it hits are main.js's reach and hit checks, kept apart from them.
//   GRABS    which holds one monster can put on another, from the front or from behind, and what it does after each.
//   BRAIN    the rival's fighting mind, a state machine: approach, engage, attack, defend, reposition, pursue, intercept,
//            grapple, recover, stagger. It reads the fight and answers with where to go, which way to face and what to do
//            next; main.js plays the moves.
import { KAIJU } from './rigs.js';

// ---------- ANATOMY ----------
// by body kind: what it has (1), what it grabs with, how dense it is (weight = density x size cubed), how it closes a gap,
// its footprint (body radius, x BODY_R) and its height to clear (x size), both measured off the rigs: a spider's legs and a
// crab's claws spread wide, a crab is low, a squid tall
const KINDS = {
  biped: { tail: 1, neck: 1, arms: 1, legs: 1, grip: 'hands', w: 1, moves: ['leap', 'charge'], foot: 1, h: 2 },
  human: { neck: 1, arms: 1, legs: 1, grip: 'hands', w: 0.85, moves: ['leap', 'charge'], foot: 1, h: 1.9 },
  wrestler: { neck: 1, arms: 1, legs: 1, grip: 'hands', w: 0.95, moves: ['leap', 'charge'], foot: 1, h: 1.9 },
  ape: { neck: 1, arms: 1, legs: 1, grip: 'hands', w: 1.15, moves: ['leap', 'charge'], foot: 1.2, h: 1.9 },
  robot: { neck: 1, arms: 1, legs: 1, grip: 'hands', w: 1.3, moves: ['rocket', 'charge'], foot: 1.1, h: 2.2 },
  quad: { tail: 1, neck: 1, legs: 1, grip: 'jaws', w: 1.25, moves: ['charge', 'leap'], foot: 1.3, h: 1.4 },
  crab: { tail: 1, arms: 1, legs: 1, grip: 'claws', w: 1.15, moves: ['charge'], foot: 1.4, h: 1.1 },
  spider: { legs: 1, grip: 'web', w: 0.8, moves: ['lunge', 'leap'], foot: 1.6, h: 1.6 },
  squid: { arms: 1, grip: 'tentacles', w: 0.9, moves: ['lunge'], foot: 1.25, h: 2.4 },
  plant: { neck: 1, arms: 1, grip: 'vines', w: 0.95, moves: ['lunge'], foot: 1.3, h: 2.4 },
  blob: { grip: 'gobble', w: 1.4, moves: ['charge'], foot: 1.3, h: 1.9 },
  moth: { wings: 1, legs: 1, grip: 'talons', w: 0.55, moves: ['fly'], foot: 1.1, h: 1.3 },
  ptero: { tail: 1, wings: 1, neck: 1, legs: 1, grip: 'talons', w: 0.65, moves: ['fly'], foot: 1.1, h: 1.4 },
};
const anat = new Map();
export function anatomyOf(id) {
  let a = anat.get(id); if (a) return a;
  const K = KAIJU[id] || {}, o = K.opt || {}, b = KINDS[K.kind] || KINDS.biped;
  a = { kind: K.kind, grip: b.grip, moves: b.moves, fly: !!K.fly, foot: b.foot * (o.bulk || 1) * (o.chunky ? 1.08 : 1), h: b.h,
    tail: !!b.tail && !o.noTail && !o.toad && !o.tree, cape: !!o.cape, wings: !!b.wings || !!o.wings, neck: !!b.neck, arms: !!b.arms, legs: !!b.legs,
    w: b.w * (o.bulk || 1) * (o.chunky ? 1.15 : 1) * (o.slim ? 0.85 : 1) * (o.shell ? 1.15 : 1) };
  anat.set(id, a); return a;
}
export const massOf = (id, s) => anatomyOf(id).w * s * s * s;
// how far its tentacles, vines or web reach (0: it has none)
export const lungeR = (id, s) => ({ tentacles: 3 + 2.6 * s, vines: 4 + 2.4 * s, web: 5 + 2.6 * s })[anatomyOf(id).grip] || 0;

// ---------- BODIES ----------
export const BODY_R = 0.42; // body radius per unit of size, for a two-legged monster (the rigs are ~2 tall at size 1)
export const bodyR = (id, s) => BODY_R * anatomyOf(id).foot * s;
export const bodyH = (id, s) => anatomyOf(id).h * s; // how tall: clear 85% of it and you're over the top
// A, B: { p (its position), px, pz (where it stood last frame), r (body radius), h (height), m (weight), k (how firmly
// planted, x1 normal) }.
// Pushes them apart, the lighter one more, and puts back any pair that slipped through each other since last frame (a
// fast dash, a dodge, a knock back). Returns how far they overlapped (0: not touching).
export function collide(A, B) {
  if (A.p.y > B.h * 0.85 || B.p.y > A.h * 0.85) return 0; /* one is clear over the other's head */
  const rs = A.r + B.r; let dx = B.p.x - A.p.x, dz = B.p.z - A.p.z; const d = Math.hypot(dx, dz);
  const ox = B.px - A.px, oz = B.pz - A.pz, od = Math.hypot(ox, oz), crossed = od > 1e-4 && od < rs * 2.5 && d < rs * 2.5 && dx * ox + dz * oz < 0;
  if (!crossed && d >= rs) return 0;
  let nx, nz, pen; if (crossed) { nx = ox / od; nz = oz / od; pen = rs - (dx * nx + dz * nz); } /* back to the side each came from */
  else if (d > 1e-4) { nx = dx / d; nz = dz / d; pen = rs - d; } else { nx = 1; nz = 0; pen = rs; }
  const ia = A.m * (A.k || 1), ib = B.m * (B.k || 1), ka = ib / (ia + ib), kb = ia / (ia + ib);
  A.p.x -= nx * pen * ka; A.p.z -= nz * pen * ka; B.p.x += nx * pen * kb; B.p.z += nz * pen * kb; return pen;
}

// ---------- GRABS ----------
// part: what the banner calls it. then: what it does to you if you don't break free ('spin' the giant swing, 'yank' hauled
// back and thrown down at its feet, or one of the wrestling moves). lift (x your size off the ground), tip (leaning forward +, back -), turn (twisted sideways) while held
export const GRAB = {
  tail: { part: 'TAIL', then: ['spin', 'yank'], lift: 0, tip: 0.3 },
  cape: { part: 'CAPE', then: ['spin', 'yank'], lift: 0, tip: -0.25 },
  wings: { part: 'WINGS', then: ['suplex', 'yank'], lift: 0.12, tip: 0.15 },
  neck: { part: 'NECK', then: ['chokeslam'], lift: 0.22, tip: -0.15 },
  arm: { part: 'ARM', then: ['suplex', 'spin'], lift: 0, tip: 0.05, turn: 0.7 },
  leg: { part: 'LEG', then: ['spin', 'yank'], lift: 0, tip: 0.5 },
  torso: { part: 'MIDDLE', then: ['suplex', 'piledriver'], lift: 0.28, tip: 0 },
};
export const VERB = { hands: 'GRABS', claws: 'PINCHES', jaws: 'BITES', talons: 'SNATCHES', tentacles: 'WRAPS UP', vines: 'SNARES', web: 'WEBS UP', gobble: 'GOBBLES' };
// what each grabbing tool can hold on to
const ALL = Object.keys(GRAB), CAN = { hands: ALL, tentacles: ALL, claws: ALL, jaws: ['tail', 'leg', 'arm', 'neck', 'cape', 'wings'], talons: ['wings', 'torso', 'tail', 'cape', 'neck'],
  vines: ['leg', 'arm', 'tail', 'torso', 'wings', 'neck'], web: ['leg', 'arm', 'wings', 'tail', 'cape', 'torso'], gobble: ['torso', 'arm', 'leg', 'tail'] };
// grabbed from behind it goes for what trails behind you; face to face, for your neck and arms. First in the list most likely
const PREF = { behind: ['tail', 'cape', 'wings', 'leg', 'torso'], front: ['neck', 'arm', 'torso', 'leg', 'wings'] };
const hasPart = (a, k) => k === 'torso' || (k === 'arm' ? a.arms : k === 'leg' ? a.legs : a[k]);
export function pickGrab(attId, defId, behind, last) {
  const att = anatomyOf(attId), def = anatomyOf(defId), can = CAN[att.grip] || ALL, pref = PREF[behind ? 'behind' : 'front'];
  let opts = pref.filter((k) => hasPart(def, k) && can.includes(k)); if (opts.length > 1) opts = opts.filter((k) => k !== last);
  if (!opts.length) return 'torso';
  let tot = 0; const w = opts.map((k, i) => (tot += opts.length - i)); const x = Math.random() * tot; return opts[w.findIndex((v) => x < v)];
}
export const grabThen = (k) => { const t = (GRAB[k] || GRAB.torso).then; return t[(Math.random() * t.length) | 0]; };

// ---------- DRAWN MOVES (the shape reader from My Little Disaster's strokes.js) ----------
// A finger's path on the screen ([[x, y], ...] in pixels) read as: 'line' (one straight stroke), a shape ('check' down-right
// then up-right, 'caret' up then down, 'circle', 'mirror', 'corner', 'hook', 'back' there and back, 'zig'), or 'bent' (a
// corner that is none of them). Angles and lengths are forgiving
export const SHAPES = { check: '3,12 10,21 23,4', caret: '3,21 13,4 23,21', circle: '13,4 19.4,6.6 22,13 19.4,19.4 13,22 6.6,19.4 4,13 6.6,6.6 11,4.2' };
// a shape as a little picture: a green dot where the stroke starts, a red one where it ends
export const strokeIcon = (k) => { const p = SHAPES[k]; if (!p) return ''; const q = p.split(' '), dot = (s, c) => '<circle cx="' + s.split(',')[0] + '" cy="' + s.split(',')[1] + '" r="3.2" fill="' + c + '" stroke="#000" stroke-width=".7"/>'; return '<svg viewBox="0 0 26 26"><polyline points="' + p + '" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' + dot(q[0], '#3dff5c') + dot(q[q.length - 1], '#ff3a3a') + '</svg>'; };
function isRing(L) { if (L.length < 8) return false; let cx = 0, cy = 0; for (const q of L) { cx += q[0]; cy += q[1]; } cx /= L.length; cy /= L.length; let sum = 0, rmin = 1e9, rs = 0, prev = null;
  for (const q of L) { const r = Math.hypot(q[0] - cx, q[1] - cy), a = Math.atan2(q[1] - cy, q[0] - cx); rmin = Math.min(rmin, r); rs += r; if (prev != null) sum += Math.atan2(Math.sin(a - prev), Math.cos(a - prev)); prev = a; }
  const rm = rs / L.length, n = L.length - 1; return Math.abs(sum) > 5 && rm > 16 && rmin > rm * 0.35 && Math.hypot(L[n][0] - L[0][0], L[n][1] - L[0][1]) < rm * 1.1; }
function legsOf(L) { const xs = L.map((q) => q[0]), ys = L.map((q) => q[1]), eps = Math.max(12, 0.14 * Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)));
  const keep = (a, b, out) => { let m = -1, md = eps; const A = L[a], B = L[b], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; for (let i = a + 1; i < b; i++) { const d = l > 1 ? Math.abs((L[i][0] - A[0]) * dy - (L[i][1] - A[1]) * dx) / l : Math.hypot(L[i][0] - A[0], L[i][1] - A[1]); if (d > md) { md = d; m = i; } } if (m < 0) { out.push(b); return; } keep(a, m, out); keep(m, b, out); };
  const ix = [0], n = L.length - 1; let far = 0, fd = 0; for (let i = 1; i < L.length; i++) { const d = Math.hypot(L[i][0] - L[0][0], L[i][1] - L[0][1]); if (d > fd) { fd = d; far = i; } }
  if (far > 0 && far < n && Math.hypot(L[n][0] - L[far][0], L[n][1] - L[far][1]) > Math.max(22, 0.35 * fd)) { keep(0, far, ix); keep(far, n, ix); } else keep(0, n, ix); /* out and back along one line has no corner to see: the farthest point is the corner */
  const legs = []; for (let i = 1; i < ix.length; i++) { const A = L[ix[i - 1]], B = L[ix[i]], dx = B[0] - A[0], dy = B[1] - A[1]; legs.push({ l: Math.hypot(dx, dy), a: Math.atan2(-dy, dx) * 180 / Math.PI }); } return legs.filter((q) => q.l >= 12); }
export function readStroke(L) { if (!L || L.length < 4) return 'line'; if (isRing(L)) return 'circle'; const G = legsOf(L); if (G.length < 2) return 'line';
  if (G.length === 3) { const r = (x) => x > -40 && x < 40; return r(G[0].a) && G[1].a > -175 && G[1].a < -95 && r(G[2].a) && G[2].l >= 22 ? 'zig' : 'bent'; } if (G.length > 2) return 'bent';
  const [A, B] = G, a = A.a, b = B.a, turn = Math.abs(Math.atan2(Math.sin((b - a) * Math.PI / 180), Math.cos((b - a) * Math.PI / 180))) * 180 / Math.PI, inR = (x, lo, hi) => x > lo && x < hi; /* degrees, up is 90 */
  if (B.l < 22) return A.l > 50 ? 'line' : 'bent'; if (turn > 150) return 'back'; if (inR(a, -85, -5) && inR(b, 17, 87)) return 'check'; if (inR(a, -175, -95) && inR(b, 93, 163)) return 'mirror';
  if (inR(a, 20, 160) && inR(b, -160, -20)) return 'caret'; if (inR(a, 60, 120) && inR(b, -25, 25)) return 'corner'; if (inR(a, 60, 120) && (b > 155 || b < -155)) return 'hook'; return 'bent'; }

// ---------- BRAIN ----------
// Every frame main.js hands it the fight as the rival sees it (s) and gets back an order:
//   s: now, dt; d (how far you are), ux, uz (the way to you); touch (its striking distance); contact (bodies touching);
//      engageR (in the thick of it); pvx, pvz (your velocity); pEsc (you've turned your back and run); pBehind (it's at your
//      back); pAtk (you're mid-combo); busy (what it's doing that leaves no room to think, as a state name, or null);
//      swingOk (its swing is ready); ramp (0 Small Town .. 1 Megacity); lunge (how far it can snag you, 0 if it can't);
//      pTop (your top speed, x its walking speed)
//   out: st (its state), mx, mz (which way to move), sp (how fast, x its walking speed), back (it's stepping backward),
//      face ('you' or 'move'), act (null, or the move to start: 'swing', 'block', 'grabBehind', 'leapIn', 'leapAhead',
//      'charge', 'lunge')
// It notices you running after a moment (quicker in the big towns), thinks again every third of a second or so (no
// frame-perfect reactions), and every move costs stamina: run it low and it backs off and circles to get its breath.
export const STATES = ['approach', 'engage', 'attack', 'defend', 'reposition', 'pursue', 'intercept', 'grapple', 'recover', 'stagger'];
export function makeBrain(id) { return { an: anatomyOf(id), st: 'approach', t: 0, sta: 1, cd: { move: 3, block: 1, grab: 2, tail: 0 }, decide: 0.4, seen: 0, engAt: -99, side: 1, sideT: 0, gain: 0, dPrev: -1, lastGrab: '', lastMove: '' }; }
export function think(b, s) {
  const dt = s.dt, rp = s.ramp; b.t += dt; for (const k in b.cd) b.cd[k] -= dt;
  b.sta = Math.min(1, b.sta + dt * (b.st === 'reposition' ? 0.3 : 0.15));
  if (b.dPrev >= 0) b.gain += ((b.dPrev - s.d) / Math.max(dt, 1e-3) - b.gain) * Math.min(1, dt * 3); b.dPrev = s.d; /* closing in (+) or falling behind (-) */
  const out = { st: b.st, mx: 0, mz: 0, sp: 0, back: false, face: 'you', act: null };
  const go = (st) => { if (b.st !== st) { b.st = st; b.t = 0; } out.st = st; };
  if (s.busy) { go(s.busy); return out; }
  const pSp = Math.hypot(s.pvx, s.pvz), away = s.pEsc || (pSp > 1.2 && s.pvx * s.ux + s.pvz * s.uz > pSp * 0.6);
  b.seen = away ? b.seen + dt : Math.max(0, b.seen - dt * 2); const noticed = b.seen > 0.5 - 0.25 * rp;
  // it heads for where you're going to be, not where you are: it cuts you off rather than trailing you
  const aim = (lead) => { const tx = s.ux * s.d + s.pvx * lead, tz = s.uz * s.d + s.pvz * lead, l = Math.hypot(tx, tz) || 1; out.mx = tx / l; out.mz = tz / l; };
  // the gap closers it has, that fit how far away you are
  const closer = (why) => { const ok = b.an.moves.filter((m) => m === 'charge' ? s.d > s.contact * 1.6 && s.d < (why === 'in' ? 9 + 2 * s.scale : 4.5 + s.scale) : m === 'lunge' ? s.lunge > 0 && s.d < s.lunge && s.d > s.touch + 0.8 : why === 'in' ? s.d > 8 && s.d < 18 : s.d > 4.5 && s.d < 24);
    if (!ok.length) return null; const pool = ok.length > 1 ? ok.filter((m) => m !== b.lastMove) : ok, m = pool[(Math.random() * pool.length) | 0]; b.lastMove = m;
    return m === 'charge' || m === 'lunge' ? m : why === 'in' ? 'leapIn' : 'leapAhead'; };
  if (noticed) go('pursue'); /* you're making off, from a fight or before one: it comes after you (locked on, you never are) */
  else if (s.d > s.engageR) go('approach');
  else if (b.st !== 'reposition' || b.sideT <= 0) go('engage');
  if (out.st === 'approach') { aim(Math.min(1.2, s.d / 6)); out.sp = s.d > 14 ? 1.2 : 1; out.face = 'move';
    if (b.cd.move <= 0 && b.sta >= 0.35 && Math.random() < dt * (0.15 + 0.35 * rp)) out.act = closer('in'); /* now and then it jumps in at you */ }
  else if (out.st === 'pursue') { aim(Math.min(1.1, s.d / Math.max(1, pSp + 1))); out.sp = Math.max(1.3 + 0.25 * rp, (s.pTop || 0) * (1.28 + 0.2 * rp)); out.face = 'move'; /* it runs, and faster than you can: nobody just walks away from a rival */
    if (s.d < s.touch + 1 && s.pBehind && b.cd.tail <= 0 && b.sta >= 0.12) out.act = 'grabBehind'; /* right on your back: it grabs whatever trails behind you */
    else if (b.cd.move <= 0 && b.sta >= 0.3 && (b.gain < 0.6 || s.d > 8)) out.act = closer('ahead'); /* not gaining: leap ahead, charge or snag you */
    if (s.d < s.contact * 1.05) out.sp = 0; }
  else if (out.st === 'reposition') { b.sideT -= dt; const inK = (s.d - s.touch * 1.05) * 0.6, mx = -s.uz * b.side + s.ux * inK, mz = s.ux * b.side + s.uz * inK, l = Math.hypot(mx, mz) || 1; /* circling round you, keeping its distance, getting its breath */
    out.mx = mx / l; out.mz = mz / l; out.sp = 0.7; }
  else { const want = Math.max(s.touch * 0.85, s.contact * 1.1); /* engage: squared up at striking distance */
    if (s.d > want + 0.2) { aim(0.3); out.sp = 1; } else if (s.d < s.contact * 1.02) { out.mx = -s.ux; out.mz = -s.uz; out.sp = 0.5; out.back = true; }
    b.decide -= dt; if (b.decide <= 0) { b.decide = (0.28 + Math.random() * 0.3) * (1 - 0.3 * rp);
      if (s.pAtk && b.cd.block <= 0 && b.sta >= 0.15 && Math.random() < 0.2 + 0.3 * rp) { out.act = 'block'; b.cd.block = 3.5 - 1.3 * rp; }
      else if (s.d < s.touch + 0.4 && s.swingOk && b.sta >= 0.18) out.act = 'swing';
      else if (b.sta < 0.2 || Math.random() < 0.08) { go('reposition'); b.side = Math.random() < 0.5 ? 1 : -1; b.sideT = 0.8 + Math.random() * 0.7; } } }
  return out;
}
