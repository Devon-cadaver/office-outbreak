// BLOB UNLEASHED! the head: what the creature grows when it wants to bite. A big glossy black skull on a thick neck, a mouth
// that takes up most of it, long pale needle teeth of every length, and a row of three glowing slit eyes down each side.
// It is meant to frighten: a heavy swollen dome that narrows to a blunt snout, nothing round or friendly anywhere on it.
//
// Where things are (the head's own space): the jaw hinge, at the back of the mouth, is the middle (0, 0, 0). The snout points
// along +Z, up is +Y, the creature's left is +X. One unit is the length from the hinge to the tip of the snout. The skull
// carries on behind the hinge to where the neck joins. Whoever makes the head places it by moving, turning and sizing
// head.group; everything in here moves inside that.
//
// What it is made of, all built once from numbers (no files, no pictures):
//   skull + upper jaw   one closed shell: round at the back, a brow that swells over the eyes, a blunt snout. Behind the
//                       hinge it closes underneath as well (the throat), so the lower jaw has a socket to swing in
//   palate + gullet     the wet red roof of the mouth, darker toward the throat, and behind the hinge a bowl that stays
//                       red-black whatever the light, so you can never see through the head
//   lower jaw           a shallower scoop, a little narrower, with its own red floor. It swings down from the hinge
//   teeth               thin curved needles, one set to each jaw so they travel with it. Longest at the front, no two alike,
//                       a few leaning across their neighbours
//   eyes                six small glowing slits sunk into the skull, slanted like a frown, each blinking on its own
// The black parts wear the creature's own skin (handed in). That skin draws wet sinew running along a part, and to do it
// every outer point carries "fib": the angle round the head and how far along it the point is.
//
// How it moves: update() is told how far the mouth is open, how far the head has formed, and how upset the creature is.
// The jaws swing, the head breathes, the lower jaw trembles, the teeth shiver, the eyes blink. While the head is still
// forming it is a squashed lump with its eyes shut and its teeth sunk in the gums. Nothing is rebuilt from frame to frame:
// only the jaws turn, the lump stretches, and the teeth and eyes are slid about.
//
// What createHead() hands back:
//   group                 the whole head, already in the scene: place, turn and size this
//   update(dt, t, o)      once a frame. o = { open, emerge, agit }, each 0 to 1
//   setSkin(S)            takes an entry of BLOB_SKINS and recolours the mouth, teeth and eyes
//   neck(out)             where the neck joins the back of the skull        (all four of these answer in world space,
//   bite(out)             the middle of the mouth, between the front teeth    write into the vector they are given
//   rim(side, k, out)     a point on a lip: side 1 upper, -1 lower; k 0 left    and hand it back)
//                         hinge, 0.5 front, 1 right hinge
//   forward(out)          the way the snout points, one unit long
//   tris, neckR           how many triangles it is; how thick a neck suits it (in head lengths)
//   dispose()             takes it out of the scene and frees what it made (never the skin it was lent)
//
// Everything that shapes it is a named number in the block below, so it can be tuned without reading the rest.
import * as THREE from 'three';

const { PI, sin, cos, tan, sqrt, abs, min, max, pow, exp, hypot, sign } = Math, TAU = PI * 2, DEG = PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), smooth = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));

// ---------- the shape, in numbers (head lengths) ----------
// how long: the back of the skull, the tip of the snout, the tip of the chin
const Z_BACK = -0.55, Z_SNOUT = 1, Z_CHIN = 0.92;
// how finely it is cut: slices behind the hinge and in front of it, steps over the top of the skull and under the throat,
// steps across the palate, slices along the lower jaw, steps round its outside and across its floor
const N_BACK = 6, N_FRONT = 12, N_ARCH = 16, N_UNDER = 8, N_PAL = 8, N_LOW = 11, N_LARCH = 12, N_FLOOR = 8;
// the skull: half its width, its height over the mouth, how much of each is left at the snout, how far the round back runs,
// how high up the back the neck joins, how deep the throat hangs behind the hinge, and how square the dome is (1 = round)
const HALF_W = 0.31, SKULL_H = 0.5, SNOUT_W = 0.48, SNOUT_H = 0.38, BACK_ROUND = 0.5, NECK_Y = 0.12, THROAT_D = 0.2, ARCH_EX = 0.9, ARCH_EY = 0.88;
// the brow: a ridge down each side over the eyes, the two closing in on each other toward the snout like a frown. Its height,
// where along the head, how long, how far off the top of the skull at its back end and at its front end, how wide
const BROW_H = 0.06, BROW_Z = 0.36, BROW_LEN = 0.25, BROW_A0 = 0.82, BROW_A1 = 0.46, BROW_WID = 0.24;
// the gums: how far the lip line wanders up and down, and in and out; the width of the gum, how far it swells, the gap between
// the lips; and the scowl: how far the mouth line arches up between the hinge and the snout, so its corners turn down
const GUM_WAVE = 0.024, LIP_RIPPLE = 0.5, GUM_W = 0.06, GUM_BULGE = 0.014, LIP_GAP = 0.02, LIP_ARCH = 0.045;
// the roof of the mouth: its height as a share of the skull above it, and the most it may be; the gullet's depth and how it narrows
const PAL_H = 0.56, PAL_MAX = 0.25, GUL_D = 0.27, GUL_NARROW = 0.55;
// the lower jaw: its width against the upper (at the hinge, and from there on), its depth, how much depth is left at the chin,
// the floor's depth as a share and how much more it dips into the throat, how square
const LOW_W0 = 0.97, LOW_W = 0.9, LOW_D = 0.2, CHIN_D = 0.68, FLOOR_D = 0.42, FLOOR_DIP = 0.8, LOW_EX = 0.88, LOW_EY = 0.82;
// the wet red: how dark the throat end is, how bright the gums, how much darker the middle of the roof and the floor, the ridges
// across them, and the gullet's lip, wall and pit
const MAW_THROAT = 0.14, MAW_GUM = 0.8, MAW_VAULT = 0.42, MAW_RIDGE = 0.2, GUL_LIP = 0.11, GUL_MID = 0.04, GUL_PIT = 0.015;
// the teeth: how many up and down, shortest and longest (upper, lower), how fat at the root (upper, lower), how far from the hinge they start
const TEETH_UP = 14, TEETH_LOW = 12, TOOTH_MIN = 0.1, TOOTH_MAX = 0.34, TOOTH_MAX_LOW = 0.3, TOOTH_FAT = 0.165, TOOTH_FAT_LOW = 0.14, TEETH_EDGE = 0.07, TEETH_EDGE_LOW = 0.1;
// how they crowd toward the front, where the two fangs sit either side of the front, how far they lean out (upper, lower)
// and how much more the front ones do, how far each leans off line, the odds of one leaning right across its neighbour, and how far those lean
const TOOTH_CROWD = 1.2, FANG_K = 0.085, SPLAY_UP = 15 * DEG, SPLAY_LOW = 20 * DEG, SPLAY_FRONT = 0.6, TOOTH_TILT = 6 * DEG, CROSS_ODDS = 0.24, CROSS_MIN = 13 * DEG, CROSS_MAX = 20 * DEG;
// one tooth: sides, how fast it thins, how far it hooks back into the mouth, how far in from the lip and how deep in the gum
// it is rooted (in root widths), and how dark the stain at its root is
const TOOTH_SIDES = 6, TOOTH_TAPER = 1.2, TOOTH_BOW = 1.0, TOOTH_INSET = 1, TOOTH_ROOT = 0.8, TOOTH_STAIN = [0.7, 0.58, 0.47];
// the eyes, front to back: where along the head, how far up the side (0 = the lip, 1.57 = the top), how long
const EYES = [{ z: 0.48, a: 0.84, len: 0.17 }, { z: 0.31, a: 0.69, len: 0.125 }, { z: 0.18, a: 0.56, len: 0.09 }];
// how narrow the slit is, how far it turns in toward the snout (the frown), how far it stands out and is sunk in
const EYE_SLIT = 0.23, EYE_SLANT = 30 * DEG, EYE_DEPTH = 0.016, EYE_SINK = 0.004;
// where the neck is said to join: this far inside the back of the skull, and about this thick
const NECK_IN = 0.1, NECK_R = 0.24;
// the sinew of the skin: how far along the head one unit of "fib" is
const FIB_S = 2.6;

// ---------- how it moves ----------
// the jaws: the rest gape, the full drop of the lower jaw, the lift of the upper, the tremble, the sideways grind, the breath
const JAW_REST = 0.05, JAW_DROP = 58 * DEG, JAW_LIFT = 16 * DEG, JAW_TREMBLE = 0.034, JAW_SKEW = 0.03, JAW_BREATH = 0.018;
// breathing: how fast and how far it swells; the quiver when upset
const BREATH_RATE = 1.7, BREATH = 0.024, QUIVER = 0.008;
// still forming: the size of the lump (across, up, along), when the teeth start to show, when the eyes start and finish opening
const LUMP_X = 1.12, LUMP_Y = 0.46, LUMP_Z = 0.58, TEETH_AT = 0.6, EYES_AT = 0.5, EYES_FULL = 0.9;
// the teeth shiver; the eyes blink (how long a blink, the wait between) and flare when upset
const TOOTH_SHIVER = 0.11, BLINK_T = 0.16, BLINK_MIN = 1.6, BLINK_MAX = 6.5, EYE_FLARE = 0.3;
// the colours it has before a skin is chosen, and what is made of the skin's colours: the red of the mouth and its glow, the glow of the teeth
const DEF_EYE = 0xffc21f, DEF_MAW = 0xff2b4a, DEF_TEETH = 0xf6f0dc, MAW_TONE = 0.34, MAW_GLOW = 0.06, TEETH_GLOW = 0.16;

// ---------- the outline of the head, slice by slice ----------
const capB = (z, len) => { const k = 1 - clamp((z - Z_BACK) / len, 0, 1); return sqrt(1 - k * k); };
const capF = (z, z0, z1, p) => sqrt(max(0, 1 - pow(clamp((z - z0) / (z1 - z0), 0, 1), p)));
const upW = (z) => HALF_W * capB(z, BACK_ROUND) * mix(1, SNOUT_W, pow(clamp(z / 0.95, 0, 1), 1.15)) * capF(z, 0.68, Z_SNOUT, 2.6);
const upH = (z) => SKULL_H * capB(z, BACK_ROUND) * mix(1, SNOUT_H, pow(smooth(-0.05, 0.8, z), 0.9)) * capF(z, 0.7, Z_SNOUT, 2.2);
const seamY = (z) => (z < 0 ? NECK_Y * smooth(0, Z_BACK, z) : 0);
const underD = (z) => THROAT_D * capB(z, BACK_ROUND);
const palH = (z) => min(PAL_MAX, PAL_H * upH(z));
const lowW = (z) => HALF_W * mix(LOW_W0, LOW_W, smooth(0, 0.3, z)) * mix(1, SNOUT_W, pow(clamp(z / 0.9, 0, 1), 1.15)) * capF(z, 0.6, Z_CHIN, 2.6);
const lowD = (z) => LOW_D * (0.95 + 0.05 * smooth(0, 0.25, z)) * mix(1, CHIN_D, smooth(0.25, 0.85, z)) * capF(z, 0.62, Z_CHIN, 2.2);
// the gums: a lip line that wanders, differently on each side and on each jaw, and meets itself at the hinge and at the front
const gum = (q, sx, ph) => { const a = sin(TAU * (2.3 * q + ph + (sx > 0 ? 0.13 : 0.57))) + 0.6 * sin(TAU * (4.3 * q + ph * 1.7 + (sx > 0 ? 0.71 : 0.22))), c = 0.8 * sin(TAU * (1.4 * q + ph)); return GUM_WAVE * smooth(0, 0.14, q) * mix(a, c, smooth(0.8, 1, q)); };
const scowl = (z) => LIP_ARCH * sin(PI * pow(clamp(z / Z_SNOUT, 0, 1), 0.8));
const lipY = (z, sx, up) => scowl(z) + (up ? gum(z / Z_SNOUT, sx, 0) : gum(z / Z_CHIN, sx, 0.37) - LIP_GAP * smooth(0, 0.15, z));
const lipX = (z, sx, up) => { const W = up ? upW(z) : lowW(z); return W + LIP_RIPPLE * min(1, W / 0.1) * gum(z / (up ? Z_SNOUT : Z_CHIN), sx, up ? 0.61 : 0.83); };
const lipEdge = (a) => 1 - smooth(0, 0.7, min(a, PI - a)), lipSide = (a) => smooth(0.4, PI - 0.4, a), thin = (h) => 1 - smooth(0.04, 0.16, h);
// a point on the skull: z along the head, a round it (0 = the left lip, PI / 2 = the top, PI = the right lip, and on round
// under the throat, which only exists behind the hinge)
function skullPt(z, a, o) { const W = upW(z), ca = cos(a), sa = sin(a); let x = W * sign(ca) * pow(abs(ca), ARCH_EX), y;
  if (sa >= 0) { const front = z > 0, H = upH(z), edge = front ? lipEdge(a) : 0, base = front ? mix(lipY(z, 1, true), lipY(z, -1, true), lipSide(a)) * max(edge, thin(H)) : seamY(z);
    if (front) x += (ca > 0 ? lipX(z, 1, true) - W : W - lipX(z, -1, true)) * edge;
    y = base + H * pow(sa, ARCH_EY);
    const b = BROW_H * exp(-(((z - BROW_Z) / BROW_LEN) ** 2)) * exp(-(((abs(a - PI / 2) - mix(BROW_A0, BROW_A1, smooth(0.12, 0.58, z))) / BROW_WID) ** 2));
    if (b > 1e-5) { const dy = y - base, d = hypot(x, dy) || 1; x += x / d * b; y += dy / d * b; } }
  else y = seamY(z) - underD(z) * pow(-sa, ARCH_EY);
  o[0] = x; o[1] = y; return o; }
// a point on the roof of the mouth: j = 0 and N_PAL are the lips, 1 and N_PAL - 1 the inner edge of the gum, the rest the vault
function palatePt(z, j, o) { const W = upW(z), g = min(GUM_W, 0.45 * W), yl = lipY(z, 1, true), yr = lipY(z, -1, true);
  if (j === 0) { o[0] = lipX(z, 1, true); o[1] = yl; } else if (j === N_PAL) { o[0] = -lipX(z, -1, true); o[1] = yr; }
  else { const b = PI * (j - 1) / (N_PAL - 2), sb = sin(b); o[0] = (W - g) * cos(b); o[1] = mix(yl, yr, (1 - cos(b)) / 2) - GUM_BULGE * (g / GUM_W) * (1 - sb) ** 2 + palH(z) * pow(sb, 0.8); }
  return o; }
// a point on the outside of the lower jaw: c runs from the left lip (0) under the chin to the right lip (PI)
function lowPt(z, c, o) { const W = lowW(z), D = lowD(z), cc = cos(c), sc = sin(c), edge = lipEdge(c), base = mix(lipY(z, 1, false), lipY(z, -1, false), lipSide(c)) * max(edge, thin(D));
  o[0] = W * sign(cc) * pow(abs(cc), LOW_EX) + (cc > 0 ? lipX(z, 1, false) - W : W - lipX(z, -1, false)) * edge; o[1] = base - D * pow(max(0, sc), LOW_EY); return o; }
// a point on the floor of the mouth, numbered like the palate
function floorPt(z, j, o) { const W = lowW(z), g = min(GUM_W, 0.45 * W), yl = lipY(z, 1, false), yr = lipY(z, -1, false);
  if (j === 0) { o[0] = lipX(z, 1, false); o[1] = yl; } else if (j === N_FLOOR) { o[0] = -lipX(z, -1, false); o[1] = yr; }
  else { const b = PI * (j - 1) / (N_FLOOR - 2), sb = sin(b); o[0] = (W - g) * cos(b); o[1] = mix(yl, yr, (1 - cos(b)) / 2) + GUM_BULGE * (g / GUM_W) * (1 - sb) ** 2 - FLOOR_D * (1 + FLOOR_DIP * (1 - smooth(0, 0.1, z))) * lowD(z) * pow(sb, 0.8); }
  return o; }
// where the slices are cut: close together where the skull rounds off at the back and where the snout and chin round off
const ZB = Array.from({ length: N_BACK }, (_, i) => (i === N_BACK - 1 ? 0 : Z_BACK * cos(PI / 2 * (i + 1) / N_BACK)));
const ZF = Array.from({ length: N_FRONT - 1 }, (_, i) => Z_SNOUT * sin(PI / 2 * (i + 1) / N_FRONT));
const ZL = Array.from({ length: N_LOW - 1 }, (_, i) => Z_CHIN * sin(PI / 2 * (i + 1) / N_LOW));

// ---------- building blocks ----------
// a mesh being put together: points (each with its fib and its shade), then triangles. flip turns a face to look the other way
function mesher() { const P = [], F = [], C = [], I = [];
  const tri = (a, b, c, flip) => { if (flip) I.push(a, c, b); else I.push(a, b, c); };
  return { P, I, count: () => P.length / 3, tri, quad: (a, b, c, d, flip) => { tri(a, b, c, flip); tri(b, d, c, flip); },
    v: (x, y, z, fx, fy, c = 1) => { P.push(x, y, z); F.push(fx, fy, (z - Z_BACK) * FIB_S); C.push(c, c, c); return P.length / 3 - 1; },
    geo: (outer) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute(outer ? 'fib' : 'color', new THREE.Float32BufferAttribute(outer ? F : C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; } }; }
// a lip line as a list of points, each with how far round it is: 0 at the left hinge, 0.5 at the front, 1 at the right hinge
function rimLine(P, left, tip, right) { const idx = [...left, tip, ...right], n = idx.length, R = new Float32Array(n * 4), nl = left.length, D = [0]; let d = 0;
  for (let i = 1; i < n; i++) { const a = idx[i - 1] * 3, b = idx[i] * 3; d += hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]); D.push(d); }
  for (let i = 0; i < n; i++) { const o = idx[i] * 3; R[i * 4] = P[o]; R[i * 4 + 1] = P[o + 1]; R[i * 4 + 2] = P[o + 2]; R[i * 4 + 3] = i <= nl ? 0.5 * D[i] / D[nl] : 0.5 + 0.5 * (D[i] - D[nl]) / (d - D[nl]); }
  return R; }
function rimAt(R, k, o) { k = clamp(k, 0, 1); const n = R.length / 4; let i = 1; while (i < n - 1 && R[i * 4 + 3] < k) i++;
  const a = (i - 1) * 4, b = i * 4, f = clamp((k - R[a + 3]) / (R[b + 3] - R[a + 3] || 1), 0, 1); return o.set(mix(R[a], R[b], f), mix(R[a + 1], R[b + 1], f), mix(R[a + 2], R[b + 2], f)); }
// the same head every time: its unevenness comes from a seed, not from chance
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// the skull and upper jaw: a point at the back, whole rings as far as the hinge (over the top and under the throat), then
// arches over the mouth as far as the tip of the snout
function buildSkull() { const M = mesher(), q = [0, 0], NL = N_ARCH + N_UNDER, rings = [], pole = M.v(0, NECK_Y, Z_BACK, 0, 0);
  for (let i = 0; i < N_BACK; i++) { rings.push(M.count()); for (let j = 0; j < NL; j++) { const a = j <= N_ARCH ? PI * j / N_ARCH : PI + PI * (j - N_ARCH) / N_UNDER; skullPt(ZB[i], a, q); M.v(q[0], q[1], ZB[i], cos(a), sin(a)); } }
  for (let i = 0; i < ZF.length; i++) { rings.push(M.count()); for (let j = 0; j <= N_ARCH; j++) { const a = PI * j / N_ARCH; skullPt(ZF[i], a, q); M.v(q[0], q[1], ZF[i], cos(a), sin(a)); } }
  const tip = M.v(0, lipY(Z_SNOUT, 1, true), Z_SNOUT, 0, 0.64), last = rings[rings.length - 1];
  for (let j = 0; j < NL; j++) M.tri(pole, rings[0] + (j + 1) % NL, rings[0] + j);
  for (let i = 0; i + 1 < N_BACK; i++) for (let j = 0; j < NL; j++) M.quad(rings[i] + j, rings[i] + (j + 1) % NL, rings[i + 1] + j, rings[i + 1] + (j + 1) % NL);
  for (let i = N_BACK - 1; i + 1 < rings.length; i++) for (let j = 0; j < N_ARCH; j++) M.quad(rings[i] + j, rings[i] + j + 1, rings[i + 1] + j, rings[i + 1] + j + 1);
  for (let j = 0; j < N_ARCH; j++) M.tri(last + j, last + j + 1, tip);
  const front = rings.slice(N_BACK - 1); return { geo: M.geo(true), rim: rimLine(M.P, front.map((r) => r), tip, front.map((r) => r + N_ARCH).reverse()) }; }
// the roof of the mouth
function buildPalate() { const M = mesher(), q = [0, 0], rings = [], zs = [0, ...ZF];
  for (let i = 0; i < zs.length; i++) { rings.push(M.count()); const z = zs[i], deep = mix(MAW_THROAT, 1, smooth(0, 0.8, z));
    for (let j = 0; j <= N_PAL; j++) { const vault = j > 1 && j < N_PAL - 1 ? sin(PI * (j - 1) / (N_PAL - 2)) : 0; palatePt(z, j, q); M.v(q[0], q[1], z, 0, 0, deep * (vault ? (1 - MAW_VAULT * vault) * (i % 2 ? 1 - MAW_RIDGE : 1) : MAW_GUM)); } }
  const tip = M.v(0, lipY(Z_SNOUT, 1, true), Z_SNOUT, 0, 0), last = rings[rings.length - 1];
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < N_PAL; j++) M.quad(rings[i] + j, rings[i] + j + 1, rings[i + 1] + j, rings[i + 1] + j + 1, true);
  for (let j = 0; j < N_PAL; j++) M.tri(last + j, last + j + 1, tip, true);
  return M.geo(false); }
// the gullet: a dark bowl behind the hinge. Its lip is the back edge of the palate and the throat edge of the skull, so the
// upper half of the head is closed all the way round and there is no way to see through it
function buildGullet() { const M = mesher(), q = [0, 0], loop = [], mid = [], yc = (palH(0) - THROAT_D) / 2;
  for (let j = 0; j <= N_PAL; j++) { palatePt(0, j, q); loop.push(M.v(q[0], q[1], 0, 0, 0, GUL_LIP)); }
  for (let m = 1; m < N_UNDER; m++) { skullPt(0, PI + PI * m / N_UNDER, q); loop.push(M.v(q[0], q[1], 0, 0, 0, GUL_LIP)); }
  for (const l of loop) mid.push(M.v(M.P[l * 3] * GUL_NARROW, yc + (M.P[l * 3 + 1] - yc) * GUL_NARROW, -GUL_D * 0.8, 0, 0, GUL_MID));
  const pit = M.v(0, yc, -GUL_D, 0, 0, GUL_PIT), n = loop.length;
  for (let m = 0; m < n; m++) { const m2 = (m + 1) % n; M.tri(loop[m], loop[m2], mid[m2]); M.tri(loop[m], mid[m2], mid[m]); M.tri(mid[m], mid[m2], pit); }
  return M.geo(false); }
// the outside of the lower jaw: arches under the mouth from the hinge to the tip of the chin
function buildJaw() { const M = mesher(), q = [0, 0], rings = [], zs = [0, ...ZL];
  for (let i = 0; i < zs.length; i++) { rings.push(M.count()); for (let j = 0; j <= N_LARCH; j++) { const c = PI * j / N_LARCH; lowPt(zs[i], c, q); M.v(q[0], q[1], zs[i], cos(c), -sin(c)); } }
  const tip = M.v(0, lipY(Z_CHIN, 1, false), Z_CHIN, 0, -0.64), last = rings[rings.length - 1];
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < N_LARCH; j++) M.quad(rings[i] + j, rings[i] + j + 1, rings[i + 1] + j, rings[i + 1] + j + 1, true);
  for (let j = 0; j < N_LARCH; j++) M.tri(last + j, last + j + 1, tip, true);
  return { geo: M.geo(true), rim: rimLine(M.P, rings.map((r) => r), tip, rings.map((r) => r + N_LARCH).reverse()) }; }
// the floor of the mouth, and the wall that closes the back of the lower jaw (it swings up into the throat as the jaw drops)
function buildFloor() { const M = mesher(), q = [0, 0], rings = [], zs = [0, ...ZL];
  for (let i = 0; i < zs.length; i++) { rings.push(M.count()); const z = zs[i], deep = mix(MAW_THROAT, 1, smooth(0, 0.75, z));
    for (let j = 0; j <= N_FLOOR; j++) { const groove = j > 1 && j < N_FLOOR - 1 ? sin(PI * (j - 1) / (N_FLOOR - 2)) : 0; floorPt(z, j, q); M.v(q[0], q[1], z, 0, 0, deep * (groove ? (1 - MAW_VAULT * groove * groove) * (i % 2 ? 1 - MAW_RIDGE : 1) : MAW_GUM)); } }
  const tip = M.v(0, lipY(Z_CHIN, 1, false), Z_CHIN, 0, 0), last = rings[rings.length - 1];
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < N_FLOOR; j++) M.quad(rings[i] + j, rings[i] + j + 1, rings[i + 1] + j, rings[i + 1] + j + 1);
  for (let j = 0; j < N_FLOOR; j++) M.tri(last + j, last + j + 1, tip);
  const top = [], wall = []; for (let j = 0; j <= N_FLOOR; j++) { floorPt(0, j, q); top.push(M.v(q[0], q[1], 0, 0, 0, GUL_LIP)); lowPt(0, PI * j / N_FLOOR, q); wall.push(j === 0 || j === N_FLOOR ? top[j] : M.v(q[0], q[1], 0, 0, 0, GUL_LIP)); }
  for (let j = 0; j < N_FLOOR; j++) { if (j < N_FLOOR - 1) M.tri(top[j], wall[j + 1], top[j + 1]); if (j > 0) M.tri(top[j], wall[j], wall[j + 1]); }
  return M.geo(false); }
// one tooth, one unit long and one unit wide at the root: a thin needle that hooks toward +Z, stained dark where it leaves the
// gum, and closed underneath so a root that shows through the gum is still a whole tooth
function buildTooth() { const P = [], C = [], I = [], S = TOOTH_SIDES, V = [0, 0.3, 0.64];
  for (const v of V) { const r = pow(1 - v, TOOTH_TAPER), k = smooth(0, 0.4, v); for (let j = 0; j < S; j++) { const a = j / S * TAU; P.push(cos(a) * r, v, sin(a) * r + TOOTH_BOW * v * v); C.push(mix(TOOTH_STAIN[0], 1, k), mix(TOOTH_STAIN[1], 1, k), mix(TOOTH_STAIN[2], 1, k)); } }
  P.push(0, 1, TOOTH_BOW); C.push(1, 1, 1); const tip = V.length * S;
  for (let r = 0; r + 1 < V.length; r++) for (let j = 0; j < S; j++) { const a = r * S + j, b = r * S + (j + 1) % S, c = a + S, d = b + S; I.push(a, c, b, b, c, d); }
  for (let j = 0; j < S; j++) I.push((V.length - 1) * S + j, tip, (V.length - 1) * S + (j + 1) % S);
  P.push(0, -0.03, 0); C.push(...TOOTH_STAIN); for (let j = 0; j < S; j++) I.push(tip + 1, j, (j + 1) % S);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
// one eye: a slit with pointed ends, lying in X (long) and Y (narrow) and swelling a little toward +Z; brightest in the middle
function buildEye() { const P = [], C = [], I = [], T = [1, 0.45, 0, -0.45, -1, -0.45, 0, 0.45], S = [0, 1, 1, 1, 0, -1, -1, -1], n = T.length;
  for (let i = 0; i < n; i++) { P.push(T[i], S[i] * (1 - T[i] * T[i]), 0); C.push(0.3, 0.3, 0.3); } for (let i = 0; i < n; i++) { P.push(T[i] * 0.55, S[i] * (1 - T[i] * T[i]) * 0.5, 0.75); C.push(0.9, 0.9, 0.9); } P.push(0, 0, 1); C.push(1, 1, 1);
  for (let i = 0; i < n; i++) { const i2 = (i + 1) % n; I.push(i, i2, n + i2, i, n + i2, n + i, n + i, n + i2, 2 * n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
// is this point safely inside the closed upper jaw? (so a lower tooth can be kept from poking out through the top of the snout)
const inUpper = (x, y, z) => { if (z > Z_SNOUT - 0.02) return false; const W = upW(z) * 0.86, H = upH(z) * 0.8; return abs(x) < W && y < H * sqrt(1 - (x / W) ** 2); };
// where the teeth of one jaw stand: along the lip line, crowded toward the front, each with its own length, lean and twist
function layTeeth(RIM, n, up, rnd, o) { const R = (a, b) => a + rnd() * (b - a), T = { n, pos: new Float32Array(n * 3), quat: new Float32Array(n * 4), len: new Float32Array(n), rad: new Float32Array(n), cap: new Float32Array(n).fill(1), ph: new Float32Array(n), fq: new Float32Array(n) };
  const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), tg = new THREE.Vector3(), out = new THREE.Vector3(), dir = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), ks = [];
  for (let i = 0; i < n; i++) { const h = 2 * (i + 0.5 + R(-0.3, 0.3)) / n - 1; ks.push(mix(o.edge, 1 - o.edge, 0.5 + 0.5 * sign(h) * pow(abs(h), TOOTH_CROWD))); }
  let fa = 0, fb = 0, crossed = false; for (let i = 0; i < n; i++) { if (abs(ks[i] - 0.5 + FANG_K) < abs(ks[fa] - 0.5 + FANG_K)) fa = i; if (abs(ks[i] - 0.5 - FANG_K) < abs(ks[fb] - 0.5 - FANG_K)) fb = i; }
  for (let i = 0; i < n; i++) { const k = ks[i], front = 1 - abs(2 * k - 1), fang = i === fa || i === fb;
    const len = fang ? o.max * R(0.93, 1) : clamp(mix(TOOTH_MIN, o.max, pow(front, 1.3)) * (i % 2 ? R(0.5, 0.78) : R(0.84, 1.06)), TOOTH_MIN, o.max * 0.9), rad = len * o.fat * R(0.85, 1.12);
    rimAt(RIM, k, p); rimAt(RIM, max(0, k - 0.012), a); rimAt(RIM, min(1, k + 0.012), b); tg.subVectors(b, a); tg.y = 0; tg.normalize(); out.set(tg.z, 0, -tg.x);
    const cross = !crossed && !fang && i > 0 && i < n - 1 && rnd() < CROSS_ODDS, tilt = cross ? (rnd() < 0.5 ? -1 : 1) * R(CROSS_MIN, CROSS_MAX) : R(-TOOTH_TILT, TOOTH_TILT), splay = o.splay * (1 + SPLAY_FRONT * front) * R(0.5, 1.4); crossed = cross;
    dir.set(0, up ? -cos(splay) : cos(splay), 0).addScaledVector(out, sin(splay)).addScaledVector(tg, tan(tilt)).normalize();
    Z.copy(out).negate().addScaledVector(dir, out.dot(dir)).normalize(); X.crossVectors(dir, Z); q.setFromRotationMatrix(m.makeBasis(X, dir, Z));
    p.addScaledVector(out, -(TOOTH_INSET * rad + 0.004)).addScaledVector(dir, -TOOTH_ROOT * rad);
    if (!up) { let f = 1; while (f > 0.2 && !inUpper(p.x + dir.x * len * f, p.y + dir.y * len * f, p.z + dir.z * len * f)) f -= 0.05; T.cap[i] = f; }
    p.toArray(T.pos, i * 3); q.toArray(T.quat, i * 4); T.len[i] = len; T.rad[i] = rad; T.ph[i] = R(0, TAU); T.fq[i] = R(24, 46); }
  return T; }
// where the six eyes sit: on the skin of the skull, lying flat on it, turned in toward the snout
function layEyes() { const n = EYES.length * 2, E = { n, pos: new Float32Array(n * 3), ax: new Float32Array(n * 9), hl: new Float32Array(n), hh: new Float32Array(n), open: new Float32Array(n).fill(-1), next: new Float32Array(n), bl: new Float32Array(n).fill(-1) };
  const q = [0, 0], P = new THREE.Vector3(), tz = new THREE.Vector3(), ta = new THREE.Vector3(), nn = new THREE.Vector3(), d = new THREE.Vector3(), c = new THREE.Vector3(), at = (z, a, v) => { skullPt(z, a, q); return v.set(q[0], q[1], z); }, h = 0.004;
  for (let i = 0; i < n; i++) { const e = EYES[i >> 1], left = i % 2 === 0, a = left ? e.a : PI - e.a;
    at(e.z, a, P); tz.subVectors(at(e.z + h, a, d), at(e.z - h, a, c)).normalize(); ta.subVectors(at(e.z, a + h, d), at(e.z, a - h, c)).normalize(); nn.crossVectors(ta, tz).normalize(); if (!left) ta.negate();
    d.copy(tz).multiplyScalar(cos(EYE_SLANT)).addScaledVector(ta, sin(EYE_SLANT)); d.addScaledVector(nn, -d.dot(nn)).normalize(); c.crossVectors(nn, d);
    P.addScaledVector(nn, -EYE_SINK).toArray(E.pos, i * 3); d.toArray(E.ax, i * 9); c.toArray(E.ax, i * 9 + 3); nn.toArray(E.ax, i * 9 + 6); E.hl[i] = e.len / 2; E.hh[i] = e.len * EYE_SLIT / 2; E.next[i] = BLINK_MIN * 0.3 + Math.random() * BLINK_MAX; }
  return E; }

const _v = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _c = new THREE.Color();

// ---------- the head ----------
// scene: where it lives. skin: the creature's black skin (the one that reads "fib"); the mouth and teeth borrow its
// reflections so they look as wet as it does. seed: a different number gives a different set of teeth.
export function createHead(scene, { skin = null, seed = 11 } = {}) {
  const rnd = rng(seed), group = new THREE.Group(), inner = new THREE.Group(), upper = new THREE.Group(), lower = new THREE.Group(); group.add(inner); inner.add(upper, lower); scene.add(group);
  const env = (skin && skin.envMap) || null, ownSkin = skin ? null : new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.12, metalness: 0.2 }), skinMat = skin || ownSkin;
  const mawMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0, vertexColors: true, envMap: env, envMapIntensity: 0.5 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0, vertexColors: true, envMap: env, envMapIntensity: 0.5 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false }), gulletMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  const SK = buildSkull(), JW = buildJaw(), geos = [SK.geo, buildPalate(), JW.geo, buildFloor(), buildTooth(), buildEye(), buildGullet()], RU = SK.rim, RL = JW.rim;
  upper.add(new THREE.Mesh(geos[0], skinMat), new THREE.Mesh(geos[1], mawMat), new THREE.Mesh(geos[6], gulletMat)); lower.add(new THREE.Mesh(geos[2], skinMat), new THREE.Mesh(geos[3], mawMat));
  const UT = layTeeth(RU, TEETH_UP, true, rnd, { max: TOOTH_MAX, fat: TOOTH_FAT, edge: TEETH_EDGE, splay: SPLAY_UP }), LT = layTeeth(RL, TEETH_LOW, false, rnd, { max: TOOTH_MAX_LOW, fat: TOOTH_FAT_LOW, edge: TEETH_EDGE_LOW, splay: SPLAY_LOW }), E = layEyes();
  const inst = (g, m, n, to) => { const im = new THREE.InstancedMesh(g, m, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; to.add(im); return im; };
  UT.mesh = inst(geos[4], teethMat, UT.n, upper); LT.mesh = inst(geos[4], teethMat, LT.n, lower); const eyes = inst(geos[5], eyeMat, E.n, upper);
  let tris = 0; group.traverse((o) => { if (o.isMesh) tris += o.geometry.index.count / 3 * (o.isInstancedMesh ? o.count : 1); });

  function setSkin(S) { if (!S) return; _c.setHex(S.maw ?? DEF_MAW); mawMat.color.copy(_c).multiplyScalar(MAW_TONE); mawMat.emissive.copy(_c).multiplyScalar(MAW_GLOW); gulletMat.color.copy(mawMat.color);
    teethMat.color.setHex(S.teeth ?? DEF_TEETH); teethMat.emissive.copy(teethMat.color).multiplyScalar(TEETH_GLOW); eyeMat.color.setHex(S.eye ?? DEF_EYE); }
  setSkin({ eye: DEF_EYE, maw: DEF_MAW, teeth: DEF_TEETH });

  // the teeth of one jaw: k = how far out of the gum (0 to 1), shut = 1 once the mouth is open enough for the lower teeth to stand at full length
  function setTeeth(T, k, shut, t, ag) { const kr = pow(k, 0.6);
    for (let i = 0; i < T.n; i++) { const f = k * mix(T.cap[i], 1, shut), w = ag * TOOTH_SHIVER, ph = T.ph[i], fq = T.fq[i];
      _q.set(w * 0.5 * sin(t * fq + ph), 0, w * 0.35 * sin(t * fq * 1.37 + ph * 2.1), 1).normalize(); _q2.fromArray(T.quat, i * 4).multiply(_q);
      _m.compose(_p.fromArray(T.pos, i * 3), _q2, _s.set(T.rad[i] * kr, T.len[i] * f, T.rad[i] * kr)); T.mesh.setMatrixAt(i, _m); }
    T.mesh.instanceMatrix.needsUpdate = true; }
  function setEye(i, lid, k) { const A = E.ax, o = i * 9, p = i * 3, sx = E.hl[i] * sqrt(k), sy = E.hh[i] * max(lid, 0.05) * k, sz = EYE_DEPTH * (0.35 + 0.65 * lid) * k;
    _m.set(A[o] * sx, A[o + 3] * sy, A[o + 6] * sz, E.pos[p], A[o + 1] * sx, A[o + 4] * sy, A[o + 7] * sz, E.pos[p + 1], A[o + 2] * sx, A[o + 5] * sy, A[o + 8] * sz, E.pos[p + 2], 0, 0, 0, 1); eyes.setMatrixAt(i, _m); }

  const last = new Float32Array([-1, -1]); /* what the teeth were last set to: how far out, how far the mouth was open */
  // dt: seconds since last time. t: a clock in seconds. o.open: the mouth, 0 shut to 1 gaping. o.emerge: 0 a lump just risen
  // from the mass, 1 fully formed. o.agit: 0 calm to 1 furious
  function update(dt, t, o) { const open = clamp((o && o.open) || 0, 0, 1), em = clamp(o && o.emerge != null ? o.emerge : 1, 0, 1), ag = clamp((o && o.agit) || 0, 0, 1), e = ease(em), k = smooth(TEETH_AT, 1, em), op = open * k * k;
    // the lump it rises from, and its breathing
    const br = sin(t * BREATH_RATE), qv = ag * QUIVER * sin(t * 37.3);
    inner.scale.set(mix(LUMP_X, 1, e) * (1 + BREATH * br + qv), mix(LUMP_Y, 1, e) * (1 + BREATH * 1.3 * sin(t * BREATH_RATE + 0.7) - qv), mix(LUMP_Z, 1, e) * (1 - BREATH * 0.6 * br));
    // the jaws: the lower one never hangs quite still
    const tr = JAW_TREMBLE * (0.25 + 0.75 * ag) * (0.6 * sin(t * 29.7 + 1.3) + 0.4 * sin(t * 44.9) + 0.8 * sin(t * 3.1 + 0.4));
    lower.rotation.x = max(0, mix(JAW_REST * e, JAW_DROP, op) + JAW_BREATH * e * (0.5 + 0.5 * br) + tr); lower.rotation.y = JAW_SKEW * (0.2 + 0.8 * ag) * sin(t * 5.3 + 2); lower.position.y = 1.5 * LIP_GAP * (1 - e);
    upper.rotation.x = -JAW_LIFT * op - 0.25 * tr - 0.35 * JAW_BREATH * e * br;
    // the teeth: out of the gums last, back into them first; the lower ones stay short until the mouth is open enough for them
    const shut = smooth(0.03, 0.4, op);
    if (ag > 0.003 || abs(k - last[0]) > 1e-4 || abs(shut - last[1]) > 1e-4) { last[0] = k; last[1] = shut; UT.mesh.visible = LT.mesh.visible = k > 0.001; setTeeth(UT, k, 1, t, ag); setTeeth(LT, k, shut, t, ag); }
    // the eyes: each blinks when its own clock says so, sooner when upset; shut while the head is still forming
    const ek = smooth(EYES_AT, EYES_FULL, em); let dirty = false; eyes.visible = ek > 0.001;
    for (let i = 0; i < E.n; i++) { if (E.bl[i] < 0) { if ((E.next[i] -= dt * (1 + 1.5 * ag)) <= 0) { E.bl[i] = 0; E.next[i] = Math.random() < 0.15 ? 0.25 : BLINK_MIN + Math.random() * (BLINK_MAX - BLINK_MIN); } } else if ((E.bl[i] += dt / BLINK_T) >= 1) E.bl[i] = -1;
      const lid = (E.bl[i] < 0 ? 1 : 1 - sin(PI * E.bl[i])) * (1 + EYE_FLARE * ag), was = E.open[i], now = lid * ek + ek; if (abs(now - was) > 0.002) { E.open[i] = now; setEye(i, lid, ek); dirty = true; } }
    if (dirty) eyes.instanceMatrix.needsUpdate = true; }
  update(0, 0, { open: 0, emerge: 1, agit: 0 });

  // ---------- where things are, in the world ----------
  const world = (g, out) => { g.updateWorldMatrix(true, false); return out.applyMatrix4(g.matrixWorld); };
  // where the neck joins: just inside the back of the skull. It follows the skull as the upper jaw lifts
  const neck = (out) => world(upper, out.set(0, NECK_Y, Z_BACK + NECK_IN));
  // a point on a lip: side 1 = upper, -1 = lower; k = 0 at the left hinge, 0.5 at the front, 1 at the right hinge
  const rim = (side, k, out) => world(side > 0 ? upper : lower, rimAt(side > 0 ? RU : RL, k, out));
  // the middle of the open mouth, between the front teeth
  const bite = (out) => { rim(1, 0.5, out); rim(-1, 0.5, _v); return out.add(_v).multiplyScalar(0.5); };
  // the way the snout points
  const forward = (out) => { group.updateWorldMatrix(true, false); return out.set(0, 0, 1).transformDirection(group.matrixWorld); };
  function dispose() { group.removeFromParent(); UT.mesh.dispose(); LT.mesh.dispose(); eyes.dispose(); for (const g of geos) g.dispose(); for (const m of [mawMat, gulletMat, teethMat, eyeMat, ownSkin]) if (m) m.dispose(); }

  return { group, update, setSkin, neck, bite, rim, forward, tris, neckR: NECK_R, dispose };
}
