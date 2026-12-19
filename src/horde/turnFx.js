/* Horde Havoc!: the turn. Dec 19 2026, Sean: "when people get turned into a zombie, instead of them just kind of falling to the ground
   and jittering ... have them like all their limbs going like the wrong directions and like convert to a zombie in a more dramatic and
   horrific way, like their heads tilt immediately to the right, their arms kind of all go in different directions, their legs do, and
   then they turn to a zombie and then continue on."
   A bitten person stays on their feet and breaks one joint at a time: the head cracks over to the right, one arm wrenches up behind the
   back with its elbow the wrong way, the other shoots out sideways and folds into a claw, one leg kicks out with its knee reversed while
   the other buckles, the spine arches back, and the whole body shakes harder and harder while the skin drains to a sick green. The
   zombie that takes their place starts in that same broken pose and cracks back into its shamble one joint at a time, head last.
   Nothing moves smoothly: every joint waits, snaps across in a few hundredths of a second, overshoots and rings.
   The timing is the old one (1.3 s bitten, 0.5 s getting going), so the horde grows exactly as fast as before. Looks only. */
import * as THREE from 'three';
const PI = Math.PI, sin = Math.sin, min = Math.min, max = Math.max, exp = Math.exp, c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/* a snap: 0 until t0, across in d seconds with an overshoot, then a ring that dies away */
const snap = (t, t0, d = 0.07) => { const k = (t - t0) / d; if (k <= 0) return 0; if (k >= 1) { const a = t - t0 - d; return 1 + exp(-a * 11) * sin(a * 58) * 0.16; } return k * k * (3 - 2 * k) + sin(k * PI) * 0.28; };
/* when each joint goes, in seconds after the bite: head, first arm, second arm, legs, spine; then the shaking */
export const TURN_AT = [0.04, 0.26, 0.46, 0.66, 0.88], SHAKE_AT = 1.02, TURN_LEN = 1.3;
/* the channels this drives: [bone, axis]. own: the walk code sets it every frame for a zombie (so its value is read back as the pose to
   crack back into); the rest belong to the turn alone and go back to 0 when it is over */
const CH = [['head', 'z', 1], ['head', 'y', 0], ['head', 'x', 1], ['jaw', 'x', 1],
  ['armL', 'x', 1], ['armL', 'y', 0], ['armL', 'z', 1], ['elL', 'x', 1], ['elL', 'z', 0], ['armR', 'x', 1], ['armR', 'y', 0], ['armR', 'z', 1], ['elR', 'x', 1], ['elR', 'z', 0],
  ['legL', 'x', 1], ['legL', 'y', 0], ['legL', 'z', 0], ['knL', 'x', 1], ['legR', 'x', 1], ['legR', 'y', 0], ['legR', 'z', 0], ['knR', 'x', 1], ['body', 'x', 1], ['body', 'y', 0], ['body', 'z', 1]];
const N = CH.length, AL = 4, AR = 9, LL = 14, LR = 18, BD = 22, HIP = 0.95, tgt = new Float32Array(N), grp = new Float32Array(N), _v = new THREE.Vector3(), _c = new THREE.Color(), SICK = new THREE.Color(0x86b88a);
/* the broken pose for the weights w = [head, arm A, arm B, legs, spine] (0 untouched, 1 fully gone), shake = how hard it all trembles.
   m: +1 or -1, which leg kicks out. a: five numbers near 1, so no two people break quite alike. The limbs named L sit at -x, so
   turning one outwards is a negative z for L and a positive z for R; a head tilt of +z goes to the person's own right.
   The poses are big on purpose: in the game a person is half a unit tall, so only the outline reads. */
function pose(w, shake, m, a, tj) { const H = w[0], A = w[1], B = w[2], L = w[3], S = w[4], oA = 1, oB = -1, iA = AR, iB = AL /* (the arm that goes up is always the one away from the tilted head, so the head never hides it) */, lK = m > 0 ? LR : LL, lB = m > 0 ? LL : LR, oK = m > 0 ? 1 : -1;
  const bx = -0.55 * a[4] * S, bz = -oK * 0.1 * L;
  tgt[0] = 1.05 * a[0] * H; tgt[1] = -0.45 * H; tgt[2] = 0.1 * H - 0.85 * S; tgt[3] = 0.4 * H + 0.5 * S; grp[0] = grp[1] = grp[2] = grp[3] = H; /* the head cracks over to the right; with the spine it is thrown back, mouth open */
  tgt[iA] = -2.75 * a[1] * A; tgt[iA + 1] = 0.5 * oA * A; tgt[iA + 2] = 0.5 * oA * A; tgt[iA + 3] = 0.6 * A; tgt[iA + 4] = 1.9 * oA * A; for (let i = 0; i < 5; i++) grp[iA + i] = A; /* up and out, and the forearm snaps over sideways at the elbow like a broken wing */
  tgt[iB] = 0.5 * B; tgt[iB + 1] = -0.9 * oB * B; tgt[iB + 2] = 1.5 * a[2] * oB * B; tgt[iB + 3] = 0.7 * B; tgt[iB + 4] = -1.3 * oB * B; for (let i = 0; i < 5; i++) grp[iB + i] = B; /* straight out to the side, the forearm hanging from it the wrong way */
  tgt[lK] = -0.15 * L - bx; tgt[lK + 1] = 0.6 * oK * L; tgt[lK + 2] = 0.75 * a[3] * oK * L - bz; tgt[lK + 3] = -1.0 * L; for (let i = 0; i < 4; i++) grp[lK + i] = L; /* kicked out sideways, knee reversed, foot twisted out */
  tgt[lB] = -0.45 * L - bx; tgt[lB + 1] = 0.7 * oK * L; tgt[lB + 2] = -bz; tgt[lB + 3] = 1.05 * L; for (let i = 0; i < 4; i++) grp[lB + i] = L; /* the standing leg buckles, its knee turned in */
  tgt[BD] = bx; tgt[BD + 1] = (0.15 * A - 0.2 * B) * m; tgt[BD + 2] = bz; grp[BD] = S; grp[BD + 1] = max(A, B); grp[BD + 2] = L; /* the spine arches back from the hips */
  const j = 0.03 * max(H, A, B, L, S) + 0.17 * shake; if (j > 0) { for (let i = 0; i < N; i++) tgt[i] += sin(tj * (41 + i * 3.7) + i * 2.1) * j; tgt[1] += sin(tj * 47) * 0.4 * shake; tgt[BD + 1] += sin(tj * 33) * 0.15 * shake; }
  return 0.11 * L; /* how far the hips drop when the standing leg buckles */ }
/* write the pose onto the bones. base: what each channel was before (an array, or null to read the walk's own values back) */
function put(u, base, by, drop) { for (let i = 0; i < N; i++) { const c = CH[i], r = u[c[0]].rotation, g = c01(grp[i]), b = base ? base[i] : c[2] ? r[c[1]] : 0; r[c[1]] = b * (1 - g) + tgt[i]; }
  const B = u.body; _v.set(0, HIP, 0).applyEuler(B.rotation); B.position.set(-_v.x, by + HIP - _v.y - drop, -_v.z); /* the body turns about the hips, not the feet */ }
const W = [0, 0, 0, 0, 0];
const seedOf = (u) => u.turn || (u.turn = { m: Math.random() < 0.5 ? 1 : -1, a: [0, 0, 0, 0, 0].map(() => 0.85 + Math.random() * 0.3), base: null, by: 0, stage: 0, skin: null });

/* a bitten person, t seconds after the bite. Returns which joint has just gone (1 head, 2 and 3 the arms, 4 the legs, 5 the spine; 0 none) for the sound.
   Far-off people are drawn by the crowd stand-in, which has no joints: they jerk over as a whole instead. */
export function turnPerson(g, t) { const u = g.userData, T = seedOf(u); let stage = 0; for (let i = 0; i < 5; i++) { W[i] = snap(t, TURN_AT[i]); if (t >= TURN_AT[i]) stage++; } const cracked = stage > T.stage ? stage : 0; T.stage = stage;
  const shake = c01((t - SHAKE_AT) / (TURN_LEN - SHAKE_AT)), sick = c01(t / TURN_LEN) * 0.8;
  if (u.cols && u.cols[2] != null) { if (T.skin == null) T.skin = u.cols[2]; _c.setHex(T.skin).lerp(SICK, sick); u.cols[2] = _c.getHex(); const U = u.mesh && u.mesh.material.userData.uCol; if (U && U.value[2]) U.value[2].copy(_c); } /* the colour drains out of them (the stand-in reads u.cols too) */
  g.position.y = 0;
  if (u.far || !u.knL) { g.rotation.x = -0.4 * c01(W[4]) + sin(t * 46) * 0.1 * shake; g.rotation.z = 0.4 * c01(W[0]) * T.m - 0.7 * c01(W[2]) * T.m + 0.25 * c01(W[3]) * T.m + sin(t * 53) * (0.05 * c01(W[0]) + 0.12 * shake); return cracked; }
  g.rotation.x = 0; g.rotation.z = 0;
  if (!T.base) { T.base = new Float32Array(N); for (let i = 0; i < N; i++) T.base[i] = u[CH[i][0]].rotation[CH[i][1]]; T.by = u.body.position.y; }
  put(u, T.base, T.by, pose(W, shake, T.m, T.a, t)); return cracked; }

/* the zombie takes the person's place in the same broken pose (the same side, the same amounts) */
export function turnHand(person, zombie) { const T = person.userData.turn; if (T) zombie.userData.turn = { m: T.m, a: T.a, base: null, by: 0, stage: 0, skin: null }; }

/* the new zombie, k from 0 (just turned) to 1 (shambling). Call it after the walk code has set the zombie's own pose for this frame:
   the joints crack back to it one at a time, legs first, then the spine, the arms, and the head last */
export function turnZombie(g, k) { const u = g.userData; if (!u.knL) return; const T = seedOf(u); k = c01(k);
  W[3] = 1 - snap(k, 0.08, 0.13); W[4] = 1 - snap(k, 0.26, 0.13); W[1] = 1 - snap(k, 0.44, 0.13); W[2] = 1 - snap(k, 0.6, 0.13); W[0] = 1 - snap(k, 0.78, 0.13);
  const sh = (1 - k) * (1 - k) * 0.55, by = u.body.position.y; put(u, null, by, pose(W, sh, T.m, T.a, k * 0.5 + 1.3)); }

/* the turn is over: everything the walk code does not own goes back to rest */
export function turnDone(g) { const u = g.userData; if (!u.knL) return; for (const c of CH) if (!c[2]) u[c[0]].rotation[c[1]] = 0; u.body.position.x = 0; u.body.position.z = 0; u.turn = null; }
