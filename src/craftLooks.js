// BEAM 'EM UP!'s saucer and walker skins, built after Sean's concept cards (Concepts/UFO Beam Concepts, kept local).
// A skinned saucer gets a glossy hull, a thick glowing rim (its running lights, still scrolling round) and its own top:
// a glass dome with something living in it (fish in sloshing water, a snow scene, a skull, a ghost, a little planet) or a
// thing in the dome's place (a jack-o'-lantern, an egg, a circus tent, a s'more, a fedora, a mirror ball, a cat's head).
// A skinned walker gets a rounder body in its card's colours and pattern, its own legs and joints (vine-wrapped,
// candy-cane, cracked with lava...) and the odd extra (a tent roof, candy canes, a fin, orbiting rings, skulls).
// craftSkins.js calls styleSaucer() from dressShip(), and dressWalker() wherever a walker is built in a skin. Anything that
// moves goes in userData.skinAnim (dt, t), which the game and the shop's live pictures run every frame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STORM_ITEMS as I } from './tornado.js';
import { recolor } from './air/craft.js';
import { VSCULPT, sculptSaucer, saucerBespoke, peppermints, lavaJoints, walkerBespoke } from './vehicle2.js';

const TAU = Math.PI * 2, PI = Math.PI;
const css = (c) => '#' + c.toString(16).padStart(6, '0');
const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; /* (the same pattern every time) */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function addAnim(o, f) { const prev = o.userData.skinAnim; o.userData.skinAnim = prev ? (dt, t) => { prev(dt, t); f(dt, t); } : f; }
function fit(o, size) { const g = new THREE.Group(); g.add(o); const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()); o.position.sub(c); g.scale.setScalar(size / Math.max(s.x, s.y, s.z, 0.001)); return g; }

// ---------- paint ----------
const PH = (c, o) => new THREE.MeshPhongMaterial(Object.assign({ color: c, shininess: 60, specular: 0x484848 }, o)); /* (glossy: the cards' saucers shine) */
const LM = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
const BM = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));
const GLASS = (c, e, op) => new THREE.MeshPhongMaterial({ color: c, emissive: e, transparent: true, opacity: op, depthWrite: false, shininess: 140, specular: 0xffffff });
const ADD = (c, op = 0.8, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }, o));

// ---------- shapes (shared; a disposed one is simply uploaded again) ----------
const G = { s: new THREE.SphereGeometry(1, 28, 18), s2: new THREE.SphereGeometry(1, 12, 8), c: new THREE.CylinderGeometry(1, 1, 1, 24), c8: new THREE.CylinderGeometry(1, 1, 1, 8),
  k: new THREE.ConeGeometry(1, 1, 18), b: new THREE.BoxGeometry(1, 1, 1), t: new THREE.TorusGeometry(1, 0.16, 8, 28), d: new THREE.CircleGeometry(1, 32) };
// a mesh: parent, shape, paint, scale (one number or [x, y, z]), position, rotation
function M(p, geo, mat, s = 1, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); if (p) p.add(m); return m; }
const ring = (r, tube, seg = 48) => new THREE.TorusGeometry(r, tube, 8, seg);

// ---------- canvas pictures ----------
const texC = new Map();
function ctex(key, w, h, draw, o = {}) { const k = key + (o.rep ? '@' + o.rep : ''); let t = texC.get(k); if (t) return t; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.rep) t.repeat.set(o.rep[0], o.rep[1]); if (o.px) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texC.set(k, t); return t; }
const blob = (x, cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
function starPath(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * 0.42 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
// stripes round a saucer (they run out from the middle) or down a body
const stripesT = (a, b, n, rep) => ctex('st' + a + '_' + b + '_' + n, 256, 4, (x, w, h) => { for (let i = 0; i < n; i++) { x.fillStyle = css(i % 2 ? b : a); x.fillRect(Math.floor(i * w / n), 0, Math.ceil(w / n) + 1, h); } }, { rep });
// the rim: its running lights. [base, lit] dashes, 'stripe' (two colours, candy style) or 'party' (four colours)
function rimT([a, b, kind = 'dash']) { return ctex('rim' + a + '_' + b + kind, 64, 8, (x) => { x.fillStyle = css(a); x.fillRect(0, 0, 64, 8);
  if (kind === 'stripe') { x.fillStyle = css(b); x.fillRect(32, 0, 32, 8); } else if (kind === 'party') ['#ff3bd4', '#19c3ff', '#ffe100', '#7dff3a'].forEach((s, i) => { x.fillStyle = s; x.fillRect(i * 16 + 3, 0, 9, 8); }); else { x.fillStyle = css(b); x.fillRect(8, 0, 14, 8); x.fillRect(40, 0, 14, 8); } }, { rep: [kind === 'stripe' ? 16 : 10, 1] }); }
// a jack-o'-lantern: orange ribs with a carved face at the front (+z: a quarter of the way round), and the face alone for its glow
function jackFace(x, col, bg) { const cx = 64; x.fillStyle = col; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 6, 54); x.lineTo(cx + s * 26, 54); x.lineTo(cx + s * 15, 34); x.closePath(); x.fill(); }
  x.beginPath(); x.moveTo(cx - 5, 64); x.lineTo(cx + 5, 64); x.lineTo(cx, 56); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(cx - 32, 68); x.quadraticCurveTo(cx, 100, cx + 32, 68); x.quadraticCurveTo(cx, 84, cx - 32, 68); x.fill();
  x.fillStyle = bg; x.fillRect(cx - 13, 73, 7, 8); x.fillRect(cx + 6, 73, 7, 8); x.fillRect(cx - 4, 86, 8, 6); }
const pumpkinT = () => ({ map: ctex('pk', 256, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c8560a'); g.addColorStop(0.45, '#ff8a1a'); g.addColorStop(1, '#b84a08'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { const x0 = i * w / 12, rg = x.createLinearGradient(x0, 0, x0 + w / 12, 0); rg.addColorStop(0, 'rgba(110,36,0,0.6)'); rg.addColorStop(0.5, 'rgba(255,190,90,0.18)'); rg.addColorStop(1, 'rgba(110,36,0,0.6)'); x.fillStyle = rg; x.fillRect(x0, 0, w / 12, h); }
    jackFace(x, '#ffe27a', '#e8761a'); }), glow: ctex('pkG', 256, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); jackFace(x, '#ffffff', '#000000'); }) });
const starsT = (bg, fg, key) => ctex('stars' + key, 256, 128, (x, w, h) => { x.fillStyle = css(bg); x.fillRect(0, 0, w, h); x.fillStyle = css(fg); for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) starPath(x, (i + (j % 2) * 0.5) * w / 9 + 6, 14 + j * 25, 8 + (j < 2 ? -2 : 0)); });
const dotsT = (bg, cols, key, n = 70, r = 5) => ctex('dots' + key, 256, 128, (x, w, h) => { const q = rng(5); x.fillStyle = css(bg); x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.fillStyle = css(cols[i % cols.length]); const px = q() * w, py = q() * h, rr = r * (0.6 + q() * 0.6); blob(x, px, py, rr); if (px < rr) blob(x, px + w, py, rr); if (px > w - rr) blob(x, px - w, py, rr); } });
// sprinkles: short rounded sticks every which way
const sprinkT = (bg, cols, key) => ctex('spr' + key, 256, 128, (x, w, h) => { const q = rng(9); x.fillStyle = css(bg); x.fillRect(0, 0, w, h); x.lineCap = 'round'; x.lineWidth = 3.4; for (let i = 0; i < 120; i++) { x.strokeStyle = css(cols[i % cols.length]); const px = q() * w, py = q() * h, a = q() * PI; x.beginPath(); x.moveTo(px - Math.cos(a) * 4, py - Math.sin(a) * 4); x.lineTo(px + Math.cos(a) * 4, py + Math.sin(a) * 4); x.stroke(); } });
// an Easter egg: pastel bands with white zigzags and dots
const eggT = () => ctex('egg2', 256, 128, (x, w, h) => { const c = ['#ff9ad8', '#fff09a', '#9ae8d0', '#c8b0f8', '#ffb8a0', '#9ad0ff'], bh = h / c.length; c.forEach((s, i) => { x.fillStyle = s; x.fillRect(0, i * bh, w, bh + 1); });
  x.strokeStyle = '#ffffff'; x.lineWidth = 3.5; for (let i = 1; i < c.length; i++) { x.beginPath(); for (let k = 0; k <= 32; k++) x.lineTo(k * w / 32, i * bh + (k % 2 ? -5 : 5)); x.stroke(); }
  for (let i = 0; i < c.length; i += 2) for (let k = 0; k < 16; k++) { x.fillStyle = k % 2 ? '#ffffff' : c[(i + 3) % c.length]; blob(x, (k + 0.5) * w / 16, (i + 0.5) * bh, 3.2); } });
const cowT = (key = '') => ctex('cow' + key, 256, 128, (x, w, h) => { const q = rng(key === 'd' ? 21 : 3); x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#18181a';
  for (let i = 0; i < (key === 'h' ? 16 : 9); i++) { const cx = q() * w, cy = 10 + q() * (h - 20); for (let k = 0; k < 7; k++) { const px = cx + (q() - 0.5) * 34, py = cy + (q() - 0.5) * 22, r = 6 + q() * 9; blob(x, px, py, r); blob(x, px - w, py, r); blob(x, px + w, py, r); } } });
// the cat's coat: lilac with dark spots
const catT = () => ctex('cat2', 256, 128, (x, w, h) => { const q = rng(13); x.fillStyle = '#c9a0f2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const cx = q() * w, cy = 8 + q() * (h - 16); if (Math.abs(cx - 64) < 26 && cy > 40 && cy < 92) continue; x.fillStyle = '#5a2e8a'; blob(x, cx, cy, 5 + q() * 5); blob(x, cx + 5, cy + 3, 3 + q() * 3); } });
// pencil on paper
const doodleT = (key) => ctex('doo' + key, 256, 128, (x, w, h) => { const q = rng(key === 'd' ? 31 : 17); x.fillStyle = '#fbf7ea'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1c1c22'; x.lineWidth = 2.2; x.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const cx = q() * w, cy = q() * h, kind = i % 4; x.beginPath();
    if (kind === 0) for (let k = 0; k < 7; k++) { x.moveTo(cx + k * 4, cy); x.lineTo(cx + k * 4 - 6, cy + 12); } /* hatching */
    else if (kind === 1) for (let a = 0; a < 14; a += 0.3) x.lineTo(cx + Math.cos(a) * a * 0.8, cy + Math.sin(a) * a * 0.8); /* a spiral */
    else if (kind === 2) for (let k = 0; k < 8; k++) x.lineTo(cx + k * 5, cy + (k % 2 ? -5 : 5)); /* a zigzag */
    else { x.arc(cx, cy, 5 + q() * 6, 0, TAU); } x.stroke(); }
  x.lineWidth = 1.4; for (let i = 0; i < 6; i++) { x.beginPath(); const y = q() * h; x.moveTo(0, y); for (let k = 0; k <= 16; k++) x.lineTo(k * w / 16, y + Math.sin(k * 1.7 + i) * 3); x.stroke(); } });
const pixelT = (cols, key, n = 32, m = 16) => ctex('px' + key, n * 4, m * 4, (x) => { const q = rng(41); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { x.fillStyle = css(cols[(q() * cols.length) | 0]); x.fillRect(i * 4, j * 4, 4, 4); } }, { px: true });
// mirror tiles
const tileT = () => ctex('tiles', 128, 64, (x) => { const q = rng(23); for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const v = 130 + ((q() * 125) | 0), t = q(); x.fillStyle = `rgb(${v - (t < 0.15 ? 40 : 0)},${v - (t > 0.85 ? 30 : 0)},${Math.min(255, v + 12)})`; x.fillRect(i * 4, j * 4, 3, 3); } }, { px: true });
// molten rock: dark with glowing cracks (and the cracks alone, for the glow)
function lavaT(rep) { const draw = (glow) => (x, w, h) => { const q = rng(7); x.fillStyle = glow ? '#000' : '#2a0a06'; x.fillRect(0, 0, w, h); if (!glow) for (let i = 0; i < 70; i++) { x.fillStyle = q() < 0.5 ? '#3e140a' : '#160402'; blob(x, q() * w, q() * h, 4 + q() * 10); }
    const q2 = rng(11); for (let c = 0; c < 10; c++) { let px = q2() * w, py = q2() * h; const pts = [[px, py]]; for (let i = 0; i < 8; i++) { px += (q2() - 0.5) * 44; py += (q2() - 0.5) * 30; pts.push([px, py]); }
      for (const [lw, col] of [[6, glow ? '#ff7a2a' : '#ff4a0a'], [2.4, glow ? '#ffffff' : '#ffd24a']]) { x.strokeStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } } };
  return { map: ctex('lava', 256, 128, draw(false), { rep }), glow: ctex('lavaG', 256, 128, draw(true), { rep }) }; }
const gridT = (rep) => ctex('grid2', 64, 64, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 3); x.fillRect(0, 0, 3, 64); }, { rep });
const hazardT = (rep) => ctex('haz', 64, 16, (x) => { x.fillStyle = '#ffd21a'; x.fillRect(0, 0, 64, 16); x.fillStyle = '#111111'; for (let i = -16; i < 64; i += 16) { x.beginPath(); x.moveTo(i, 16); x.lineTo(i + 8, 16); x.lineTo(i + 16, 0); x.lineTo(i + 8, 0); x.closePath(); x.fill(); } }, { rep });
const candyT = (a, b, rep) => ctex('cc' + a + '_' + b, 32, 32, (x) => { x.fillStyle = css(a); x.fillRect(0, 0, 32, 32); x.fillStyle = css(b); for (let i = -32; i < 64; i += 16) { x.beginPath(); x.moveTo(i, 32); x.lineTo(i + 8, 32); x.lineTo(i + 40, 0); x.lineTo(i + 32, 0); x.closePath(); x.fill(); } }, { rep });
const crackerT = () => ctex('crk', 128, 128, (x) => { x.fillStyle = '#d99a56'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#b5743a'; x.lineWidth = 8; x.strokeRect(4, 4, 120, 120); x.lineWidth = 3; x.beginPath(); x.moveTo(64, 10); x.lineTo(64, 118); x.stroke(); x.fillStyle = '#a2652e'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) blob(x, 22 + i * 28 + (i > 1 ? 4 : -4), 22 + j * 28, 3.2); });
const chocT = () => ctex('choc', 128, 128, (x) => { x.fillStyle = '#3e2010'; x.fillRect(0, 0, 128, 128); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = '#5a3218'; x.fillRect(i * 32 + 3, j * 32 + 3, 26, 26); x.fillStyle = '#6e4224'; x.fillRect(i * 32 + 3, j * 32 + 3, 26, 5); } });
const toastT = () => ctex('toast', 64, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8a4a1a'); g.addColorStop(0.22, '#d8843a'); g.addColorStop(0.45, '#f6c890'); g.addColorStop(0.6, '#fff4e6'); g.addColorStop(1, '#fffaf2'); x.fillStyle = g; x.fillRect(0, 0, w, h); const q = rng(3); x.fillStyle = 'rgba(90,40,10,0.35)'; for (let i = 0; i < 14; i++) blob(x, q() * w, q() * h * 0.35, 3 + q() * 5); });
const bandsT = (cols, key) => ctex('bd' + key, 16, 128, (x, w, h) => { const q = rng(19); let y = 0; for (let i = 0; y < h; i++) { const bh = 6 + q() * 14; x.fillStyle = css(cols[i % cols.length]); x.fillRect(0, y, w, bh + 1); y += bh; } });
// a whirlpool of light (drawn for additive glow: black is see-through)
const swirlT = () => ctex('swirl2', 128, 128, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); for (let arm = 0; arm < 4; arm++) for (let t = 0; t < 1; t += 0.01) { const a = arm * PI / 2 + t * 5.5, r = 4 + t * 58; x.fillStyle = t < 0.5 ? `rgba(200,140,255,${0.9 - t})` : `rgba(90,200,255,${1.2 - t})`; blob(x, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2 + t * 7); } const g = x.createRadialGradient(64, 64, 0, 64, 64, 18); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
// a soft round glow, and a ring of glow from `inner` (0..1 of the radius) outward
const glowT = () => ctex('glow', 64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const haloT = (inner) => ctex('halo' + inner, 128, 128, (x) => { const g = x.createRadialGradient(64, 64, 64 * inner, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
// a four-point twinkle
const glintT = () => ctex('glint', 64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 12); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.fillStyle = '#ffffff'; for (const [w, h] of [[30, 2.2], [2.2, 30]]) { x.beginPath(); x.ellipse(32, 32, w, h, 0, 0, TAU); x.fill(); } });
// stars and stripes, top to bottom (the walker's body)
const libertyT = () => ctex('lib', 256, 128, (x, w, h) => { for (let i = 0; i < 18; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#d8182a'; x.fillRect(Math.floor(i * w / 18), 0, Math.ceil(w / 18) + 1, h * 0.56); } x.fillStyle = '#1a2a8a'; x.fillRect(0, h * 0.56, w, h); x.fillStyle = '#ffffff'; for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) starPath(x, (i + (j % 2) * 0.5) * w / 12 + 8, h * 0.66 + j * 17, 6); });
// a shark: blue back, white belly, a toothy grin at the front, a row of rivets
const sharkT = () => ctex('shk', 256, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a4aa8'); g.addColorStop(0.5, '#2f7ae8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#eef4fa'; x.beginPath(); x.moveTo(0, h); for (let k = 0; k <= 32; k++) x.lineTo(k * w / 32, h * 0.64 + Math.sin(k * 1.3) * 3); x.lineTo(w, h); x.fill();
  x.fillStyle = '#dce8f4'; for (let i = 0; i < 16; i++) blob(x, (i + 0.5) * w / 16, h * 0.3, 2.4);
  x.fillStyle = '#0e1a30'; x.beginPath(); x.moveTo(36, 70); x.quadraticCurveTo(64, 92, 92, 70); x.quadraticCurveTo(64, 80, 36, 70); x.fill(); x.fillStyle = '#ffffff';
  for (let i = 0; i < 7; i++) { const px = 42 + i * 7.5; x.beginPath(); x.moveTo(px - 3, 72 + Math.abs(i - 3) * -0.6); x.lineTo(px + 3, 72); x.lineTo(px, 78); x.fill(); } });
const glitchT = (glow) => ctex('gl' + (glow ? 'G' : ''), 128, 128, (x) => { const q = rng(29); x.fillStyle = glow ? '#000' : '#16161e'; x.fillRect(0, 0, 128, 128); const c = ['#ff2ad0', '#2af0ff', '#ffe12a', '#2aff6a', '#ff3a3a'];
  for (let i = 0; i < 110; i++) { x.fillStyle = c[i % c.length]; x.fillRect((q() * 32 | 0) * 4, (q() * 32 | 0) * 4, 4 + (q() * 3 | 0) * 4, 4); } for (let i = 0; i < 6; i++) { x.fillStyle = glow ? c[i % 5] : 'rgba(255,255,255,0.25)'; x.fillRect(0, q() * 128, 128, 1.5); } }, { px: true });

// ---------- little things ----------
function goldfish(c) { const g = new THREE.Group(), m = PH(c, { emissive: 0x401400, shininess: 90 }); M(g, G.s2, m, [0.065, 0.075, 0.12]); M(g, G.k, m, [0.012, 0.1, 0.075], 0, 0, -0.15, PI / 2, 0, 0); M(g, G.k, m, [0.01, 0.06, 0.04], 0, 0.08, -0.02); for (const x of [-0.045, 0.045]) M(g, G.s2, BM(0x101010), 0.016, x, 0.02, 0.08); return g; }
function tree(p, x, y, z, s = 1) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g); const gr = PH(0x1e7a3a, { shininess: 20 }), sn = PH(0xffffff, { shininess: 10 });
  M(g, G.c, PH(0x6a4020), [0.05, 0.12, 0.05], 0, 0.06, 0); [[0.22, 0.26, 0.24], [0.17, 0.22, 0.37], [0.11, 0.18, 0.49]].forEach(([r, h, y2]) => { M(g, G.k, gr, [r, h, r], 0, y2, 0); M(g, G.k, sn, [r * 0.55, h * 0.3, r * 0.55], 0, y2 + h * 0.36, 0); });
  M(g, G.s2, BM(0xffe14a), 0.045, 0, 0.6, 0); return g; }
// a skull: cranium, cheeks, dark sockets (with glowing eyes if eyeC), a nose and a jaw that can chatter (userData.jaw)
function skull(p, s, y, eyeC) { const g = new THREE.Group(); g.position.y = y; g.scale.setScalar(s); p.add(g); const bone = PH(0xf2ecd8, { shininess: 40, emissive: 0x2a2a22 }), dk = BM(0x101010), tooth = PH(0xffffff);
  M(g, G.s, bone, [0.46, 0.42, 0.46], 0, 0.06, 0); M(g, G.s, bone, [0.33, 0.24, 0.32], 0, -0.14, 0.1);
  for (const x of [-0.15, 0.15]) { M(g, G.s2, dk, [0.12, 0.13, 0.08], x, -0.02, 0.37); if (eyeC) M(g, G.s2, BM(eyeC), 0.045, x, -0.02, 0.43); }
  M(g, G.k, dk, [0.05, 0.08, 0.04], 0, -0.15, 0.41, PI, 0, 0); const jaw = new THREE.Group(); jaw.position.set(0, -0.25, 0.04); g.add(jaw); M(jaw, G.b, bone, [0.28, 0.09, 0.3], 0, -0.04, 0.08);
  for (let i = 0; i < 5; i++) { M(g, G.b, tooth, [0.045, 0.06, 0.03], (i - 2) * 0.052, -0.27, 0.36); M(jaw, G.b, tooth, [0.045, 0.05, 0.03], (i - 2) * 0.052, 0.02, 0.22); }
  g.userData.jaw = jaw; return g; }
// twinkles that come and go at the given points
function glints(X, parent, pts, col, size) { const mat = new THREE.SpriteMaterial({ map: glintT(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const L = pts.map(([x, y, z], i) => { const s = new THREE.Sprite(mat); s.position.set(x, y, z); s.scale.setScalar(0.001); parent.add(s); return { s, ph: i * 1.37 }; });
  X.anim((dt, t) => { for (const o of L) { const k = Math.max(0, Math.sin(t * 2.1 + o.ph * 3.1)) ** 6; o.s.scale.setScalar(size * k + 0.001); } }); }
// a black-backed copy just bigger than each mesh: a cartoon ink outline
function outline(list, k = 1.04, c = 0x111111) { const m = BM(c, { side: THREE.BackSide }); for (const o of list) if (o) M(o, o.geometry, m, k); }
// slime or acid dripping off the rim: the drips swell, and now and then one lets go
function drips(X, c, glow, n = 10) { const g = new THREE.Group(); X.body.add(g); const mat = glow ? BM(c) : PH(c, { emissive: c & 0x2f2f2f, shininess: 90 }), list = [];
  for (let i = 0; i < n; i++) { const a = (i + (i % 3) * 0.23) / n * TAU, d = new THREE.Group(); d.position.set(Math.cos(a) * 1.98, -0.04, Math.sin(a) * 1.98); g.add(d);
    const hang = M(d, G.s2, mat, [0.075, 0.16, 0.075], 0, -0.1, 0), drop = M(d, G.s2, mat, [0.05, 0.07, 0.05], 0, -0.2, 0); drop.visible = false; list.push({ hang, drop, ph: i * 1.7, L: 0.6 + (i * 37 % 10) / 10, f: -1 }); }
  X.anim((dt, t) => { for (const o of list) { const k = 0.5 + 0.5 * Math.sin(t * 1.3 + o.ph); o.hang.scale.y = 0.1 + k * 0.15 * o.L; o.hang.position.y = -0.02 - o.hang.scale.y * 0.6;
    if (o.f < 0 && k > 0.99) { o.f = 0; o.drop.visible = true; } if (o.f >= 0) { o.f += dt; o.drop.position.y = -0.24 - o.f * o.f * 5; if (o.f > 0.6) { o.f = -1; o.drop.visible = false; } } } }); }

// ---------- inside a dome: water (or acid, or bath water) that sloshes as the saucer moves ----------
function waterIn(X, o) { const R = X.R * 0.95, h = R * o.level, th = Math.acos(o.level), g = new THREE.Group(); X.top.add(g);
  const wm = PH(o.c, { emissive: o.e, transparent: true, opacity: o.op, depthWrite: false, side: THREE.DoubleSide, shininess: 100, specular: 0xffffff });
  M(g, new THREE.SphereGeometry(R, 28, 8, 0, TAU, th, PI / 2 - th), wm).renderOrder = 1;
  const surf = new THREE.Group(); surf.position.y = h; g.add(surf); const sr = R * Math.sin(th);
  M(surf, G.d, PH(o.c2, { emissive: o.e, transparent: true, opacity: Math.min(1, o.op + 0.12), depthWrite: false, side: THREE.DoubleSide, shininess: 120, specular: 0xffffff }), sr, 0, 0, 0, -PI / 2).renderOrder = 1;
  if (o.foam) M(surf, ring(1, 0.04, 40), PH(0xffffff, { emissive: 0x2a3a4a }), sr * 0.97, 0, 0.01, 0, PI / 2);
  const w = { g, surf, h, sr, R, speed: 0 }, pw = new THREE.Vector3(), pv = new THREE.Vector3(); let vx = 0, vz = 0, on = false, tx = 0, tz = 0;
  X.anim((dt, t) => { X.body.getWorldPosition(pw); if (on && dt > 0) { const k = Math.min(1, dt * 4); vx += ((pw.x - pv.x) / dt - vx) * k; vz += ((pw.z - pv.z) / dt - vz) * k; } pv.copy(pw); on = true; w.speed = Math.hypot(vx, vz) / Math.max(0.05, X.body.getWorldScale(pv.clone()).x);
    const k = Math.min(1, dt * 3); tx += (Math.sin(t * 2.3) * 0.05 + clamp(vz * 0.01, -0.1, 0.1) - tx) * k; tz += (Math.cos(t * 1.9) * 0.05 - clamp(vx * 0.01, -0.1, 0.1) - tz) * k;
    surf.rotation.set(clamp(tx, -0.14, 0.14), 0, clamp(tz, -0.14, 0.14)); surf.position.y = h + Math.sin(t * 3.1) * 0.015; });
  return w; }
// bubbles rising through it
function bubbles(X, w, c, n, glow) { const bm = glow ? ADD(c, 0.9) : PH(c, { transparent: true, opacity: 0.6, emissive: 0x3a5a7a, depthWrite: false }), L = [];
  for (let i = 0; i < n; i++) { const r = (0.15 + ((i * 0.37) % 1) * 0.7) * w.sr; L.push({ b: M(X.top, G.s2, bm, 0.022 + (i % 3) * 0.01), x: Math.cos(i * 2.1) * r, z: Math.sin(i * 2.1) * r, y: (i * 0.137) % 1, v: 0.3 + (i % 4) * 0.08 }); }
  X.anim((dt, t) => { for (const [i, o] of L.entries()) { o.y += dt * o.v; if (o.y > 1) o.y = 0; o.b.position.set(o.x + Math.sin(t * 3 + i) * 0.02, 0.04 + o.y * (w.h - 0.06), o.z); } }); }
// drops thrown up off the surface now and then (more often the faster it moves), falling back in
function splashes(X, w, c) { const dm = BM(c, { transparent: true, opacity: 0.9 }), D = []; for (let i = 0; i < 9; i++) { const m = M(X.top, G.s2, dm, [0.032, 0.046, 0.032]); m.visible = false; D.push({ m, on: false, vx: 0, vy: 0, vz: 0 }); }
  let cd = 0.4; X.anim((dt) => { cd -= dt * (1 + Math.min(3, w.speed * 0.25)); if (cd <= 0) { cd = 0.5 + Math.random() * 0.8; const a = Math.random() * TAU; let n = 2 + (Math.random() * 2 | 0);
      for (const d of D) { if (d.on || !n) continue; n--; const r = w.sr * (0.35 + Math.random() * 0.5), b = a + (Math.random() - 0.5) * 0.6; d.on = true; d.m.visible = true; d.m.position.set(Math.cos(b) * r, w.h, Math.sin(b) * r); d.vx = -Math.cos(b) * (0.2 + Math.random() * 0.3); d.vz = -Math.sin(b) * (0.2 + Math.random() * 0.3); d.vy = 1.1 + Math.random() * 0.7; } }
    for (const d of D) { if (!d.on) continue; d.vy -= 6 * dt; const p = d.m.position; p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt; const top = Math.sqrt(Math.max(0, w.R * w.R - p.x * p.x - p.z * p.z)) - 0.05; if (p.y > top) { p.y = top; d.vy = -Math.abs(d.vy) * 0.3; } if (p.y < w.h && d.vy < 0) { d.on = false; d.m.visible = false; } } }); }

// ---------- tops: things that take the dome's place ----------
// a circus tent: a striped roof with a scalloped edge, a gold band, and a pennant waving from a pole on top
function tent(p, R, H, y) { const g = new THREE.Group(); g.position.y = y; p.add(g); const k = [[1.0, 0], [0.93, 0.08], [0.72, 0.3], [0.46, 0.58], [0.2, 0.84], [0.04, 0.98], [0, 1]].map(([a, b]) => new THREE.Vector2(a * R, b * H));
  const roof = M(g, new THREE.LatheGeometry(k, 40), PH(0xffffff, { map: stripesT(0xe8202a, 0xffffff, 16), side: THREE.DoubleSide, shininess: 50 }));
  const sc = new THREE.CircleGeometry(R * 0.2, 10, PI, PI), mats = [PH(0xe8202a, { side: THREE.DoubleSide }), PH(0xffffff, { side: THREE.DoubleSide })];
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; M(g, sc, mats[i % 2], 1, Math.cos(a) * R, 0.02, Math.sin(a) * R, 0, PI / 2 - a, 0); }
  M(g, ring(1, 0.035), PH(0xffd24a, { shininess: 120, specular: 0xffffff }), R * 0.99, 0, 0.03, 0, PI / 2);
  M(g, G.c, PH(0x8a8a90), [0.022, 0.42, 0.022], 0, H + 0.2, 0); M(g, G.s2, PH(0xffd24a, { shininess: 140, specular: 0xffffff }), 0.07, 0, H + 0.43, 0);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.36, 0.08); sh.lineTo(0, 0.17); const flag = M(g, new THREE.ShapeGeometry(sh), PH(0xe8202a, { side: THREE.DoubleSide }), 1, 0.02, H + 0.22, 0);
  return { g, roof, flag }; }
function wave(X, flag) { X.anim((dt, t) => { flag.rotation.y = Math.sin(t * 3.2) * 0.45; flag.scale.x = 0.85 + Math.sin(t * 7) * 0.12; }); }
// a cat's head (it turns with the pilot): spotted lilac, ears, green eyes, a pink nose, whiskers
function catHead(p) { const g = new THREE.Group(); p.add(g); const fur = PH(0xffffff, { map: catT(), shininess: 50 }), plain = PH(0xc9a0f2, { shininess: 50 }), pink = PH(0xff9ad8);
  const head = M(g, G.s, fur, [0.95, 0.8, 0.95], 0, 0.02, 0);
  for (const s of [-1, 1]) { M(g, G.k, plain, [0.26, 0.44, 0.2], s * 0.5, 0.74, -0.05, 0, 0, -s * 0.38); M(g, G.k, pink, [0.15, 0.3, 0.1], s * 0.49, 0.71, 0.04, 0, 0, -s * 0.38);
    M(g, G.s2, BM(0x7dff3a), [0.13, 0.16, 0.06], s * 0.3, 0.22, 0.85, 0, s * 0.3, s * -0.25); M(g, G.s2, BM(0x0a0a10), [0.03, 0.12, 0.03], s * 0.3, 0.22, 0.9, 0, 0, s * -0.25);
    for (const k of [0, 1, 2]) M(g, G.b, BM(0x2a1a3a), [0.4, 0.014, 0.014], s * 0.52, 0.02 + k * 0.06, 0.78, 0, s * 0.35, s * (k - 1) * -0.18); }
  M(g, G.s2, pink, [0.075, 0.055, 0.05], 0, 0.04, 0.93); return { g, head }; }
// a fedora (it turns with the pilot): brim, crown with a crease, band
function fedora(p) { const g = new THREE.Group(); p.add(g); const felt = PH(0x18181c, { shininess: 25 });
  M(g, G.c, felt, [1.28, 0.05, 1.28], 0, 0, 0); M(g, ring(1, 0.05, 40), felt, 1.27, 0, 0.03, 0, PI / 2);
  const crown = M(g, new THREE.CylinderGeometry(0.62, 0.74, 0.62, 28), felt, 1, 0, 0.33, 0); M(g, G.s, PH(0x0c0c0e, { shininess: 10 }), [0.5, 0.1, 0.22], 0, 0.62, 0);
  M(g, G.c, PH(0x55555c, { shininess: 40 }), [0.75, 0.14, 0.75], 0, 0.1, 0); g.rotation.z = 0.08; return { g, crown }; }
// a s'more: cracker, chocolate, a toasted marshmallow oozing, cracker
function smore(p) { const g = new THREE.Group(); p.add(g); const cr = PH(0xffffff, { map: crackerT(), shininess: 20 }), cream = PH(0xfff6ea, { shininess: 30, emissive: 0x1a1410 });
  M(g, G.b, cr, [1.75, 0.14, 1.75], 0, 0.13, 0); M(g, G.b, PH(0xffffff, { map: chocT(), shininess: 70 }), [1.42, 0.1, 1.42], 0, 0.25, 0);
  M(g, G.c, cream, [0.78, 0.36, 0.78], 0, 0.48, 0); M(g, G.s, PH(0xffffff, { map: toastT(), shininess: 30 }), [0.8, 0.14, 0.8], 0, 0.65, 0);
  const goo = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; goo.push(M(g, G.s2, cream, [0.13, 0.22, 0.13], Math.cos(a) * 0.74, 0.36, Math.sin(a) * 0.74)); }
  const lid = M(g, G.b, cr, [1.75, 0.14, 1.75], 0, 0.8, 0, 0.05, 0.12, -0.04); return { g, goo, lid }; }
// the rubber duck pilot's seat: foam heaped on top of the dome
function foam(X, R) { const fm = PH(0xffffff, { emissive: 0x2a2a3a, shininess: 30 }); const q = rng(57);
  for (let i = 0; i < 16; i++) { const a = q() * TAU, e = 0.55 + q() * 0.35, r = 0.12 + q() * 0.16; M(X.top, G.s2, fm, r, Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R); } M(X.top, G.s2, fm, 0.26, 0, R + 0.05, 0); }

// ---------- the saucers ----------
// Every saucer: hull [colour, glow], shine, map/glow (canvas pictures), rim [base, lit, kind], band, under, pods, eye, shield;
// dome [colour, glow, opacity] (opacity 1: solid paint, no dome at all if null) and ds (its size; 1 is the old dome),
// dmap (its picture); pilot (a pilot in craftSkins.js, ps its size); build(X): everything else. X: body, u (the model's
// userData), hull, top (a group at the dome's base, y 0.32), face (the pilot's group: it turns to look where the saucer
// goes, so heads with faces go there), R (the dome's radius), anim(f)
const DOME_Y = 0.32, DOME_R = 0.76;
const SAUCER = {
  poo: { hull: [0x23271e, 0x050703], shine: 90, rim: [0x8aff2a, 0xe8ff9a], band: 0x5a9a1a, under: 0x14180e, pods: 0x9dff3a, shield: 0x8aff3a, dome: [0x6aff3a, 0x1a6a0a, 0.5], ds: 1.25, pilot: 'rat', ps: 1.2,
    build(X) { drips(X, 0x6a8a1e, false, 10); } },
  halloween: { hull: [0x4a2208, 0x2a0c00], shine: 60, rim: [0xff8a1a, 0xffd24a], band: 0xff6a0a, under: 0x1a0a04, pods: 0xffa040, shield: 0xff8a1a, dome: null,
    build(X) { const pk = pumpkinT(), m = M(X.face, G.s, PH(0xffffff, { map: pk.map, emissiveMap: pk.glow, emissive: 0xffb02a, shininess: 35 }), [1.02, 0.8, 1.02], 0, 0.24, 0);
      M(X.face, G.c, PH(0x5a7a2a), [0.1, 0.32, 0.1], 0.04, 1.16, 0, 0, 0, -0.25); M(X.face, new THREE.TorusGeometry(0.16, 0.028, 6, 18, PI * 1.6), PH(0x3a8a2a), 1, -0.2, 1.08, 0.05, 0.3, 0.6, 0); M(X.face, G.s2, PH(0x3a8a2a), [0.18, 0.03, 0.1], 0.22, 1.06, -0.05, 0, 0.5, -0.4);
      X.u.dome = m; X.u.domeE = 0xffb02a; X.anim((dt, t) => { m.material.emissiveIntensity = 0.8 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23.7) * 0.07; }); } },
  christmas: { hull: [0x141c34, 0x02040e], shine: 100, rim: [0x7ad8ff, 0xffffff], band: 0x9ad8ff, under: 0x0a1020, pods: 0xbfe6ff, shield: 0xbfe6ff, dome: [0xd8f0ff, 0x203040, 0.22], ds: 1.32,
    build(X) { const R = X.R; M(X.top, G.s, PH(0xffffff, { emissive: 0x1a2a3a, shininess: 20 }), [R * 0.93, R * 0.3, R * 0.93]); tree(X.top, -0.46, 0.2, 0.05, 0.85); tree(X.top, 0.42, 0.2, -0.32, 0.6);
      const sm = fit(I.snowman(), 0.56); sm.position.set(0.05, 0.46, 0.12); X.face.add(sm);
      const fm = BM(0xffffff), F = []; for (let i = 0; i < 28; i++) F.push({ f: M(X.top, G.s2, fm, 0.022 + (i % 3) * 0.008), a: i * 2.4, r: 0.12 + ((i * 0.37) % 1) * 0.7, y: (i * 0.61) % 1, v: 0.1 + (i % 5) * 0.03 });
      X.anim((dt) => { for (const o of F) { o.y -= o.v * dt; o.a += dt * 0.7; if (o.y < 0) o.y += 1; const y = 0.2 + o.y * (R * 0.92 - 0.2), r = Math.min(o.r, Math.sqrt(Math.max(0, R * R * 0.8 - y * y))); o.f.position.set(Math.cos(o.a) * r, y, Math.sin(o.a) * r); } });
      const ice = PH(0xd8f4ff, { emissive: 0x2a4a5a, transparent: true, opacity: 0.85, shininess: 140, specular: 0xffffff }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.1, l = 0.14 + ((i * 7) % 5) * 0.05; M(X.body, G.k, ice, [0.05, l, 0.05], Math.cos(a) * 1.93, -0.06 - l / 2, Math.sin(a) * 1.93, PI, 0, 0); } } },
  fire: { hull: [0xffffff, 0xff6a14], shine: 40, lava: true, rim: [0xff5a0a, 0xffe27a], band: 0xff4a0a, under: 0x1a0604, pods: 0xff8a1a, shield: 0xff6a1a, dome: [0xff9a2a, 0x8a2a00, 0.5], ds: 1.25, pilot: 'lava', ps: 1.2,
    build(X) { const mo = ADD(0xff5a0a, 0.75), mi = ADD(0xffd24a, 0.9), fl = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, g = new THREE.Group(); g.position.set(Math.cos(a) * 1.72, 0.12, Math.sin(a) * 1.72); X.body.add(g); M(g, G.k, mo, [0.13, 0.42, 0.13], 0, 0.21, 0); M(g, G.k, mi, [0.07, 0.26, 0.07], 0, 0.13, 0); fl.push({ g, ph: i * 2.1 }); }
      X.anim((dt, t) => { for (const o of fl) o.g.scale.set(1, Math.max(0.3, 0.7 + 0.35 * Math.sin(t * 9 + o.ph) * Math.sin(t * 5.3 + o.ph * 0.7)), 1); X.u.hullMat.emissiveIntensity = 0.85 + Math.sin(t * 3) * 0.15; }); } },
  shark: { hull: [0x1e6ae8, 0x061a50], shine: 110, rim: [0x7ad8ff, 0xffffff], band: 0x9ae0ff, under: 0x0a2a6a, pods: 0x7ad8ff, shield: 0x6ac8ff, dome: [0xe8f8ff, 0x203a4a, 0.18], ds: 1.32,
    build(X) { const w = waterIn(X, { level: 0.72, c: 0x2a8ae8, c2: 0x5ab8ff, e: 0x0a2a6a, op: 0.55, foam: true }); bubbles(X, w, 0xe8f8ff, 8); splashes(X, w, 0xbfe8ff);
      const s1 = new THREE.Group(), s2 = new THREE.Group(); X.top.add(s1, s2); const sh = fit(I.shark(), 0.64); sh.position.set(0.36, 0.34, 0); sh.rotation.y = PI; s1.add(sh);
      const fish = [0xff8a1a, 0xffb02a, 0xff5a2a].map((c, i) => { const f = goldfish(c), a = i / 3 * TAU; f.scale.setScalar(1.5); f.position.set(Math.cos(a) * 0.3, 0.14 + i * 0.12, Math.sin(a) * 0.3); f.rotation.y = -a; s2.add(f); return { f, a }; });
      X.anim((dt, t) => { s1.rotation.y += dt * 1.3; s2.rotation.y -= dt * 1.9; sh.rotation.z = Math.sin(t * 5) * 0.12; for (const [i, o] of fish.entries()) { o.f.rotation.y = -o.a + Math.sin(t * 9 + i) * 0.25; o.f.position.y = 0.14 + i * 0.12 + Math.sin(t * 2 + i * 2) * 0.03; } }); } },
  easter: { hull: [0xe2c4fa, 0x1a1028], shine: 70, map: () => dotsT(0xe2c4fa, [0xff9ad8, 0xfff09a, 0x9ae8d0, 0xffffff], 'eh', 60, 6), rim: [0xff6ad0, 0xfff0a8], band: 0x9ae8d0, under: 0x8a6ab8, pods: 0xff9ad8, shield: 0xff9ad8, dome: null,
    build(X) { const e = M(X.top, G.s, PH(0xffffff, { map: eggT(), shininess: 90, specular: 0x5a5a5a }), [0.95, 1.08, 0.95], 0, 0.16, 0); X.u.dome = e; X.u.domeE = 0x000000; X.anim((dt) => { e.rotation.y += dt * 0.35; }); } },
  acid: { hull: [0x0e120c, 0x000000], shine: 110, rim: [0x9dff1a, 0xf0ff8a], band: 0x2a2a1a, under: 0x0a0c08, pods: 0xb8ff1a, shield: 0x9dff3a, dome: [0x9dff3a, 0x1a5a0a, 0.35], ds: 1.27, pilot: 'hazmatAlien', ps: 1.15,
    build(X) { const w = waterIn(X, { level: 0.42, c: 0x8aff1a, c2: 0xc8ff5a, e: 0x3a8a00, op: 0.55 }); bubbles(X, w, 0xd8ff6a, 10, true); drips(X, 0x9dff1a, true, 11);
      M(X.body, ring(1.42, 0.075), PH(0xffffff, { map: hazardT([26, 1]), shininess: 50 }), 1, 0, 0.21, 0, PI / 2); } },
  july4: { hull: [0xffffff, 0x0a0a1a], shine: 70, map: () => stripesT(0xd8182a, 0xffffff, 18), rim: [0xd8182a, 0xffffff, 'stripe'], band: 0x2a3ad8, under: 0x1a2a8a, pods: 0xffffff, shield: 0x5a8aff, dome: [0xffffff, 0x000000, 1], dmap: () => starsT(0x1a2a8a, 0xffffff, 'lib'), ds: 1.25 },
  clown: { hull: [0xffffff, 0x0a0a0a], shine: 60, map: () => stripesT(0xe8202a, 0xffffff, 16), rim: [0xe8202a, 0xffffff, 'stripe'], band: 0xffd24a, under: 0xc81a2a, pods: 0xffd24a, shield: 0xff7ae0, dome: null,
    build(X) { const t = tent(X.top, 1.12, 1.15, 0.02); wave(X, t.flag); X.u.dome = t.roof; X.u.domeE = 0x000000;
      const bulbs = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; bulbs.push(M(X.body, G.s2, BM(0xffe27a), 0.06, Math.cos(a) * 1.62, 0.21, Math.sin(a) * 1.62)); }
      X.anim((dt, t2) => { const on = Math.floor(t2 * 8) % 3; bulbs.forEach((b, i) => b.material.color.setHex(i % 3 === on ? 0xffffff : 0xc8902a)); }); } },
  zombie: { hull: [0x1e2420, 0x040604], shine: 90, rim: [0x7dff3a, 0xd8ff8a], band: 0x3a5a2a, under: 0x101410, pods: 0x7dff3a, shield: 0x9dff3a, dome: [0xaaff7a, 0x1a5a0a, 0.2], ds: 1.27,
    build(X) { const sk = skull(X.face, 0.95, 0.32, 0x7dff3a); X.anim((dt, t) => { sk.userData.jaw.rotation.x = Math.max(0, Math.sin(t * 6)) * 0.3; }); } },
  ghost: { hull: [0x1a3ad8, 0x061440], shine: 110, rim: [0x5ad8ff, 0xffffff], band: 0x7ae8ff, under: 0x0a1a5a, pods: 0x9af0ff, shield: 0x9af0ff, dome: [0x9ad8ff, 0x1a4a8a, 0.38], ds: 1.27,
    build(X) { const gh = fit(I.ghost(), 0.82); X.face.add(gh); X.anim((dt, t) => { gh.position.y = 0.4 + Math.sin(t * 2.2) * 0.07; gh.rotation.z = Math.sin(t * 1.7) * 0.12; }); } },
  mallow: { hull: [0x1a1614, 0x040302], shine: 80, rim: [0xfff0d8, 0xffc890], band: 0xd8a060, under: 0x14100c, pods: 0xffd8a0, shield: 0xffd0e0, dome: null,
    build(X) { const s = smore(X.top); X.u.dome = s.lid; X.u.domeE = 0x000000; X.anim((dt, t) => { s.goo.forEach((m, i) => { const k = 0.5 + 0.5 * Math.sin(t * 1.1 + i * 1.9); m.scale.y = 0.16 + k * 0.14; m.position.y = 0.38 - k * 0.07; }); }); } },
  planet: { hull: [0x4a1a8a, 0x14043a], shine: 90, rim: [0xb05aff, 0xf0d0ff], band: 0x8a3ae8, under: 0x1a0a3a, pods: 0xc87aff, shield: 0xb08aff, dome: [0xd8c8ff, 0x2a1a5a, 0.26], ds: 1.32,
    build(X) { const pl = new THREE.Group(); pl.position.y = 0.5; X.top.add(pl); const ball = M(pl, G.s, PH(0xffffff, { map: bandsT([0xffb84a, 0xfff0c8, 0xe8843a, 0xffd88a, 0xc8642a], 'pl'), shininess: 40 }), 0.4);
      const rg = M(pl, ring(0.66, 0.05), ADD(0xffe08a, 0.85), [1, 1, 0.35], 0, 0, 0, PI / 2 + 0.45, 0, 0.2); glints(X, X.top, [[-0.5, 0.55, 0.2], [0.45, 0.8, -0.2], [0.2, 0.25, 0.6], [-0.3, 0.9, -0.3]], 0xffffff, 0.22);
      const orb = new THREE.Group(); orb.rotation.set(0.38, 0, 0.18); X.body.add(orb); M(orb, ring(2.75, 0.025, 72), ADD(0xc87aff, 0.85), 1, 0, 0, 0, PI / 2); const moon = M(orb, G.s2, PH(0xd8d0f0, { emissive: 0x2a2a4a }), 0.16, 2.75, 0, 0);
      X.anim((dt, t) => { ball.rotation.y += dt * 0.8; rg.rotation.z += dt * 0.2; moon.position.set(Math.cos(t * 0.9) * 2.75, 0, Math.sin(t * 0.9) * 2.75); }); } },
  wormhole: { hull: [0x141a5a, 0x04082a], shine: 110, rim: [0x8a5aff, 0x5ad8ff], band: 0x5a7aff, under: 0x0a0c2a, pods: 0x9a7aff, shield: 0x7a8aff, dome: [0xa08aff, 0x2a1a8a, 0.3], ds: 1.27,
    build(X) { const v = M(X.top, G.d, ADD(0xffffff, 1, { map: swirlT(), side: THREE.DoubleSide }), X.R * 0.86, 0, 0.04, 0, -PI / 2); M(X.top, ring(X.R * 0.88, 0.04), ADD(0x5ad8ff, 0.9), 1, 0, 0.04, 0, PI / 2);
      const orb = M(X.top, G.s, ADD(0xffffff, 0.9, { map: swirlT() }), X.R * 0.55, 0, X.R * 0.5, 0), core = M(X.top, G.s2, ADD(0xc8a8ff, 0.7), X.R * 0.3, 0, X.R * 0.5, 0);
      X.anim((dt, t) => { v.rotation.z -= dt * 3.2; orb.rotation.y += dt * 2.4; orb.rotation.x = Math.sin(t) * 0.4; core.scale.setScalar(X.R * (0.28 + Math.sin(t * 5) * 0.04)); }); } },
  grid: { hull: [0x03141c, 0x3af0ff], shine: 80, wire: true, rim: [0x3af0ff, 0xffffff], band: 0x3af0ff, under: 0x021018, pods: 0x3af0ff, shield: 0x3af0ff, dome: [0x3af0ff, 0x1a8a9a, 0.9], dwire: true, ds: 1.25, pilot: 'wireAlien', ps: 1.1,
    build(X) { M(X.top, X.dome.geometry, GLASS(0x3af0ff, 0x0a3a4a, 0.14), X.R / DOME_R * 0.97); } },
  void: { hull: [0x0a0a0c, 0x000000], shine: 140, spec: 0x9a9a9a, rim: [0xffc82a, 0xfff4b0], band: 0xffb01a, under: 0x050505, pods: 0xffd24a, shield: 0xffc82a, dome: [0x060608, 0x000000, 1], dshine: 170, ds: 1.35,
    build(X) { M(X.top, ring(X.R, 0.05, 56), BM(0xffd24a), 1, 0, 0.02, 0, PI / 2); const co = M(X.body, new THREE.RingGeometry(1.95, 2.9, 64), ADD(0xffb81a, 0.7, { map: haloT(0.67), side: THREE.DoubleSide }), 1, 0, 0.04, 0, -PI / 2);
      const ci = M(X.top, new THREE.RingGeometry(X.R, X.R + 0.45, 48), ADD(0xffd24a, 0.6, { map: haloT(X.R / (X.R + 0.45)), side: THREE.DoubleSide }), 1, 0, 0.06, 0, -PI / 2);
      X.anim((dt, t) => { co.material.opacity = 0.55 + Math.sin(t * 2.4) * 0.15; ci.material.opacity = 0.5 + Math.sin(t * 3.1 + 1) * 0.15; co.rotation.z += dt * 0.3; }); } },
  toon: { hull: [0xffffff, 0x0a0a0a], shine: 15, map: () => stripesT(0xff2b22, 0xffffff, 14), rim: [0x111111, 0xffd400], band: 0xffd400, under: 0x111111, pods: 0xffd400, shield: 0xffd400, dome: [0xffffff, 0x000000, 1], dmap: () => stripesT(0xff2b22, 0xffffff, 10), dshine: 30, ds: 1.18, outline: true,
    build(X) { const a = new THREE.Group(); a.position.y = X.R; X.top.add(a); M(a, G.c, PH(0x111111), [0.025, 0.36, 0.025], 0, 0.16, 0); const ball = M(a, G.s2, PH(0xff2b22, { shininess: 80 }), 0.09, 0, 0.38, 0); outline([ball], 1.25);
      X.anim((dt, t) => { a.rotation.z = Math.sin(t * 5) * 0.18; a.rotation.x = Math.cos(t * 4.1) * 0.12; }); } },
  noir: { hull: [0x9a9aa2, 0x0a0a0c], shine: 110, spec: 0x8a8a8a, map: () => stripesT(0x8e8e96, 0xa2a2aa, 64), rim: [0xe6e6ea, 0xffffff], band: 0x2a2a2e, under: 0x1a1a1c, pods: 0xe6e6ea, shield: 0xd8d8e0, dome: null,
    build(X) { const f = fedora(X.face); f.g.position.y = -0.06; X.u.dome = f.crown; X.u.domeE = 0x000000; } },
  slasher: { hull: [0x1a1a1c, 0x050000], shine: 100, rim: [0xff1a2a, 0xff9a9a], band: 0xa80c14, under: 0x0c0c0e, pods: 0xff2a2a, shield: 0xff3a3a, dome: [0x4a4a56, 0x140000, 0.4], ds: 1.22,
    build(X) { const g = new THREE.Group(); g.position.y = 0.06; X.face.add(g); const cloak = PH(0x16161a, { shininess: 20 }); M(g, G.k, cloak, [0.36, 0.55, 0.36], 0, 0.02, 0); M(g, G.s, PH(0x0c0c0e), 0.22, 0, 0.34, 0); M(g, G.k, cloak, [0.24, 0.32, 0.24], 0, 0.52, -0.05, -0.35, 0, 0);
      for (const x of [-0.08, 0.08]) M(g, G.s2, BM(0xff2a2a), [0.05, 0.028, 0.03], x, 0.36, 0.2, 0, 0, x > 0 ? 0.3 : -0.3);
      M(X.body, ring(1.85, 0.04, 64), BM(0xff1a2a), 1, 0, -0.1, 0, PI / 2); } },
  disco: { hull: [0xf0f0f8, 0x14141c], shine: 130, spec: 0xffffff, rim: [0x2a0a3a, 0, 'party'], band: 0xff3bd4, under: 0x2a0a3a, pods: 0x19c3ff, shield: 0xff7ae0, dome: null,
    build(X) { const b = M(X.top, new THREE.SphereGeometry(0.86, 20, 14), PH(0xffffff, { map: tileT(), shininess: 220, specular: 0xffffff, flatShading: true, emissive: 0x1a1a22 }), 1, 0, 0.42, 0); X.u.dome = b; X.u.domeE = 0x1a1a22;
      const q = rng(77), pts = []; for (let i = 0; i < 9; i++) { const a = q() * TAU, e = q() * 1.2; pts.push([Math.cos(a) * Math.cos(e) * 0.92, 0.42 + Math.sin(e) * 0.92, Math.sin(a) * Math.cos(e) * 0.92]); } glints(X, X.top, pts, 0xffffff, 0.42);
      X.anim((dt) => { b.rotation.y += dt * 0.9; }); } },
  bit: { hull: [0xffffff, 0x000000], shine: 20, flat: true, map: () => pixelT([0x1a3cff, 0x2a5aff, 0x3a7aff, 0x1a2ad8, 0x5a9aff], 'bit'), rim: [0x3ad8ff, 0xffffff], band: 0x1a3cff, under: 0x0a0a2a, pods: 0xffd21a, shield: 0x3ad8ff, dome: null,
    hullGeo: () => new THREE.LatheGeometry([[0, -0.36], [0.8, -0.36], [0.8, -0.22], [1.55, -0.22], [1.55, -0.08], [2.05, -0.08], [2.05, 0.1], [1.7, 0.1], [1.7, 0.24], [1.2, 0.24], [1.2, 0.36], [0, 0.36]].map(([a, b]) => new THREE.Vector2(a, b)), 12), rimGeo: () => new THREE.TorusGeometry(2.02, 0.14, 4, 24),
    build(X) { const m = PH(0xffffff, { map: pixelT([0x5ad8ff, 0x8ae8ff, 0x3ab8ff, 0xc8f4ff, 0x2a8ae8], 'bitd'), shininess: 60, flatShading: true }); const t1 = M(X.top, G.c8, m, [0.86, 0.26, 0.86], 0, 0.13, 0); M(X.top, G.c8, m, [0.62, 0.24, 0.62], 0, 0.38, 0, 0, PI / 8, 0); M(X.top, G.c8, m, [0.36, 0.2, 0.36], 0, 0.6, 0); X.u.dome = t1; X.u.domeE = 0x000000; } },
  cat: { hull: [0x2a1a3a, 0x0a0414], shine: 80, rim: [0xc87aff, 0xffd0ff], band: 0xa05ad8, under: 0x1a0a2a, pods: 0xff9ad8, shield: 0xc87aff, dome: null,
    build(X) { const c = catHead(X.face); X.u.dome = c.head; X.u.domeE = 0x000000; } },
  cash: { hull: [0xffc21a, 0x3a2400], shine: 150, spec: 0xffffff, rim: [0x2a1a00, 0xffe27a], band: 0xffe27a, under: 0x8a6a10, pods: 0xffe27a, shield: 0xffd21a, dome: [0xffd24a, 0x6a4a00, 0.5], ds: 1.25,
    build(X) { const g = new THREE.Group(); g.position.y = 0.12; X.face.add(g); const sk = PH(0x7dd84a); M(g, G.c, PH(0x8a5a1a), [0.3, 0.12, 0.26], 0, -0.06, 0); M(g, G.s, sk, [0.28, 0.26, 0.26], 0, 0.2, 0);
      for (const x of [-0.1, 0.1]) M(g, G.s2, BM(0x0a0a12), [0.07, 0.09, 0.04], x, 0.22, 0.22, 0, 0, x > 0 ? -0.5 : 0.5); M(g, G.t, BM(0xffd24a), 0.085, 0.1, 0.22, 0.25); const hat = PH(0x111111, { shininess: 60 }); M(g, G.c, hat, [0.34, 0.03, 0.34], 0, 0.42, 0); M(g, G.c, hat, [0.2, 0.3, 0.2], 0, 0.57, 0); M(g, G.c, PH(0xffd24a, { shininess: 120 }), [0.205, 0.06, 0.205], 0, 0.47, 0);
      const q = rng(5), pts = []; for (let i = 0; i < 8; i++) { const a = q() * TAU, r = 1.1 + q() * 0.9; pts.push([Math.cos(a) * r, 0.3 - (r - 1.1) * 0.2, Math.sin(a) * r]); } glints(X, X.body, pts, 0xfff0a0, 0.5); } },
  duck: { hull: [0xf6f6fc, 0x14141e], shine: 110, rim: [0x9a6aff, 0xe0d0ff], band: 0x7ab8ff, under: 0x8a8ab8, pods: 0x7ad8ff, shield: 0x9ad8ff, dome: [0x5ab8ff, 0x0a3a7a, 0.4], ds: 1.27,
    build(X) { const w = waterIn(X, { level: 0.5, c: 0x7ac8ff, c2: 0xbfe8ff, e: 0x1a3a6a, op: 0.45, foam: true }); const d = fit(I.duck(), 0.42); X.face.add(d); foam(X, X.R);
      const bm = ADD(0xd8c8ff, 0.5), B = []; for (let i = 0; i < 5; i++) B.push({ m: M(X.top, G.s2, bm, 0.07 + (i % 3) * 0.03), a: i * 1.3, f: i / 5 });
      X.anim((dt, t) => { d.position.y = X.R + 0.22 + Math.sin(t * 2.4) * 0.03; d.rotation.z = Math.sin(t * 1.9) * 0.15; for (const o of B) { o.f += dt * 0.25; if (o.f > 1) { o.f = 0; o.a += 2.1; } const r = 0.3 + o.f * 0.5; o.m.position.set(Math.cos(o.a) * r, X.R + 0.15 + o.f * 0.9, Math.sin(o.a) * r); o.m.material.opacity = 0.5 * (1 - o.f); } }); } },
  cow: { hull: [0xffffff, 0x0a0a0a], shine: 40, map: () => cowT('h'), rim: [0x1c1c1e, 0xf0a0b0], band: 0x1c1c1e, under: 0x2a2a2a, pods: 0xf0a0b0, shield: 0xf0a0b0, dome: [0xffffff, 0x000000, 1], dmap: () => cowT('d'), dshine: 50, ds: 1.2,
    build(X) { const horn = PH(0xf0e0c0, { shininess: 60 }), ear = PH(0xfbfaf6), R = X.R; for (const s of [-1, 1]) { M(X.face, G.k, horn, [0.075, 0.3, 0.075], s * 0.42, 0.72, 0, 0, 0, -s * 0.45); M(X.face, G.s2, ear, [0.24, 0.08, 0.13], s * Math.sqrt(R * R - 0.25) * 0.98, 0.42, 0, 0, 0, -s * 0.5); M(X.face, G.s2, PH(0xf0a0b0), [0.17, 0.05, 0.08], s * Math.sqrt(R * R - 0.25) * 1.0, 0.43, 0.04, 0, 0, -s * 0.5); } } },
  doodle: { hull: [0xffffff, 0x0a0a0a], shine: 5, map: () => doodleT('h'), rim: [0x1c1c22, 0x5a5a62], band: 0x2a2a30, under: 0xd8d2c0, pods: 0x3c6edc, shield: 0x3c6edc, dome: [0xffffff, 0x000000, 1], dmap: () => doodleT('d'), dshine: 5, ds: 1.2, outline: true },
  glitch: { hull: [0x1a1a3a, 0x0a0a2a], shine: 90, rim: [0xb03aff, 0x3af0ff], band: 0xff2ad0, under: 0x0a0a1a, pods: 0xff2ad0, shield: 0xff2ad0, dome: [0x5ab8ff, 0x1a3a8a, 0.42], ds: 1.27, pilot: 'pixelAlien', ps: 1.1,
    build(X) { const gh = [0xff2a5a, 0x2af0ff].map((c) => M(X.body, X.hull.geometry, ADD(c, 0.35), 1.01)); const cubes = [0xff2ad0, 0x2af0ff, 0xffe12a, 0x2aff6a].flatMap((c) => [0, 1].map(() => M(X.body, G.b, BM(c), 0.16)));
      let gt = 0; X.anim((dt) => { gt -= dt; if (gt > 0) return; gt = 0.05 + Math.random() * 0.25; const on = Math.random() < 0.35; gh.forEach((m, i) => { m.visible = on; m.position.set((i ? 1 : -1) * (0.05 + Math.random() * 0.12), 0, (Math.random() - 0.5) * 0.1); });
        for (const c of cubes) { c.visible = Math.random() < 0.6; const a = Math.random() * TAU, r = 1.6 + Math.random() * 1.1; c.position.set(Math.cos(a) * r, (Math.random() - 0.4) * 0.8, Math.sin(a) * r); } }); } },
};
const RIM = new THREE.TorusGeometry(1.99, 0.13, 10, 64);

// a saucer in its skin (false: not one of these). kit: { ufoPilot } from craftSkins.js
export function styleSaucer(body, key, kit) { const st = SAUCER[key]; if (!st) return false; const u = body.userData;
  let hull = null; body.traverse((m) => { if (m.isMesh && m.geometry.type === 'LatheGeometry' && !hull) hull = m; });
  const hm = PH(st.hull[0], { emissive: st.hull[1] || 0, shininess: st.shine ?? 70, specular: st.spec ?? 0x505050 });
  if (st.map) hm.map = st.map(); if (st.flat) hm.flatShading = true;
  if (st.lava) { const lv = lavaT([3, 1]); hm.map = lv.map; hm.emissiveMap = lv.glow; }
  if (st.wire) { hm.emissiveMap = gridT([12, 6]); Object.assign(hm, { transparent: true, opacity: 0.9 }); }
  if (hull) { if (st.hullGeo) hull.geometry = st.hullGeo(); hull.material = hm; } u.hullMat = hm;
  { const od = body.getObjectByName('v2detail'); if (od) od.parent.remove(od); } if (VSCULPT && hull && ((!st.hullGeo && !st.wire) || saucerBespoke(key))) sculptSaucer(body, hull, hm, key); /* the sculpted hull and its detail, in this skin's paint */
  recolor(body, [[0x3a2260, st.under], [0xc9a6ff, st.band], [0xff5ae0, st.pods]]);
  const rg = u.ring; rg.geometry = st.rimGeo ? st.rimGeo() : RIM; const rt = rimT(st.rim).clone(); rt.needsUpdate = true; rg.material = BM(0xffffff, { map: rt });
  u.eye.material = BM(st.eye ?? st.pods); u.shield.material = u.shield.material.clone(); u.shield.material.color.setHex(st.shield ?? st.pods);
  const dome = u.dome, ds = st.ds ?? 1.2; dome.scale.setScalar(ds);
  if (st.dome) { const [c, e, op] = st.dome; dome.material = op >= 1 ? PH(c, { emissive: e, shininess: st.dshine ?? 110, specular: 0x8a8a8a }) : GLASS(c, e, op); if (st.dmap) dome.material.map = st.dmap(); if (st.dwire) dome.material = LM(c, { emissive: e, wireframe: true }); dome.renderOrder = op >= 1 ? 0 : 2; u.domeE = e; }
  else dome.visible = false;
  const pg = u.pilot; for (const c of pg.children.slice()) pg.remove(c); pg.scale.setScalar(1); if (st.pilot) { pg.add(kit.ufoPilot(st.pilot)); pg.scale.setScalar(st.ps ?? 1.15); }
  const top = new THREE.Group(); top.name = 'skinDeco'; top.position.y = DOME_Y; body.add(top);
  const X = { body, u, hull, dome, top, face: pg, R: DOME_R * ds, anim: (f) => addAnim(body, f) };
  if (st.wire && hull) M(hull, hull.geometry, BM(0x3af0ff, { wireframe: true, transparent: true, opacity: 0.55 }), 1.01);
  if (st.build) st.build(X);
  if (st.outline) outline([hull, st.dome ? dome : null], 1.04);
  return true; }

// ---------- the walkers ----------
// Every walker: body (colour), be (its glow), shine, map/glow (pictures), shape [x, y, z] (its size: rounder than the old
// egg), legs, legMap (which leg part -> picture), joint (hips, knees, the rings down the legs; jg: they glow), feet (fg),
// collar (the skirt and the bulb's collar), lights (the running lights), glowC (eye, lamps, claws, pods), bulb
// [colour, glow, opacity], shield, beam (the searchlight); build(X): the rest. X: g, u, head, shell, face, anim(f)
const LEG_N = { thigh: [1.15, 0.11], shin: [3.9, 0.085] }; /* (each part's usual length and width) */
// things stuck on a leg part (beads of vine, leaves, pixels): one mesh that stretches with it. list: [shape, sx, sy, sz,
// angle round the leg, distance out, how far down (0..1), rx, ry, rz]
function tubeDeco(seg, which, list, mat) { const [len, w] = LEG_N[which], geos = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [geo, sx, sy, sz, a, r, k, rx = 0, ry = 0, rz = 0] of list) { const gg = geo.clone(); m4.compose(new THREE.Vector3(Math.cos(a) * r, -k * len, Math.sin(a) * r), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); gg.applyMatrix4(m4); geos.push(gg); }
  const mg = mergeGeometries(geos); mg.scale(1 / w, 1 / len, 1 / w); return M(seg.userData.tube, mg, mat); }
function vine(l, mat) { for (const which of ['thigh', 'shin']) { const [, w] = LEG_N[which], R = w * 1.12, n = which === 'thigh' ? 9 : 24, out = [];
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, a = k * TAU * (which === 'thigh' ? 1.3 : 3) + l.i; out.push([G.s2, 0.038, 0.038, 0.038, a, R, k]); if (i % 4 === 2) out.push([G.s2, 0.1, 0.022, 0.055, a + 0.5, R + 0.07, k, 0, -a - 0.5, 0.5]); }
  tubeDeco(l[which], which, out, mat); } }
// candy canes held out at the sides (the arms come off)
function candyCanes(X, a, b) { const ms = PH(0xffffff, { map: candyT(a, b, [1, 5]), shininess: 90 }), mh = PH(0xffffff, { map: candyT(a, b, [4, 1]), shininess: 90 }), canes = [];
  for (const A of X.u.arms) A.root.visible = false;
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.78, 0.62, 0.1); X.head.add(g); M(g, G.c, ms, [0.08, 1.35, 0.08], 0, 0.67, 0); M(g, new THREE.TorusGeometry(0.22, 0.08, 8, 20, PI), mh, 1, s * 0.22, 1.35, 0); canes.push({ g, s }); }
  X.anim((dt, t) => { for (const c of canes) c.g.rotation.z = -c.s * (0.8 + Math.sin(t * 2 + c.s) * 0.08); }); }
function legMats(st) { const one = (which) => { const m = PH(st.legs, { shininess: 50, emissive: st.le || 0 }); if (st.legMap) { const t = st.legMap(which); if (t.map) { m.map = t.map; if (t.glow) { m.emissiveMap = t.glow; m.emissive.setHex(t.e); } } else m.map = t; } return m; };
  return { thigh: one('thigh'), shin: one('shin') }; }
// the walker's own bits a skin may set on the head: skulls, puffs, a fin...
function onBody(X, y, ang, out = 1.02) { const sh = X.sh, yy = clamp((y - 0.8) / sh[1], -1, 1), k = Math.sqrt(1 - yy * yy); return new THREE.Vector3(Math.sin(ang) * sh[0] * k * out, y, Math.cos(ang) * sh[2] * k * out); }
// a ring round the walker that keeps turning (orbits, portals)
function orbitRing(X, r, tube, c, tilt, op = 0.85) { const g = new THREE.Group(); g.position.y = 0.8; g.rotation.set(tilt[0], 0, tilt[1]); X.head.add(g); M(g, ring(r, tube, 72), ADD(c, op), 1, 0, 0, 0, PI / 2); return g; }
const WALKER = {
  poo: { body: 0x8ad82a, be: 0x0a2a00, legs: 0x1a1c14, joint: 0xffd21a, feet: 0x8ad82a, collar: 0x1a1a14, skirtMap: () => hazardT([10, 1]), lights: 0xffe21a, glowC: 0xffe21a, bulb: [0xc8ff9a, 0x1a4a0a, 0.42], beam: 0xd8ff8a },
  halloween: { body: 0xffffff, map: () => pumpkinT().map, glow: () => [pumpkinT().glow, 0xffb02a], shine: 30, face: false, legs: 0x1a1408, joint: 0x3a6a1a, feet: 0x3a2a14, collar: 0x2a1408, lights: 0xff8a1a, glowC: 0xff9a2a, bulb: null, beam: 0xffc070,
    build(X) { for (const l of X.u.legs) vine(l, PH(0x3a8a2a, { shininess: 30 })); const st = PH(0x5a7a2a), h = X.sh[1] + 0.8;
      M(X.head, G.c, st, [0.1, 0.34, 0.1], 0.03, h + 0.12, 0, 0, 0, -0.2); M(X.head, new THREE.TorusGeometry(0.15, 0.026, 6, 18, PI * 1.6), PH(0x3a8a2a), 1, -0.18, h + 0.06, 0.06, 0.3, 0.6, 0); M(X.head, G.s2, PH(0x3a8a2a), [0.2, 0.03, 0.11], 0.22, h + 0.04, -0.06, 0, 0.5, -0.35);
      X.anim((dt, t) => { X.shell.material.emissiveIntensity = 0.8 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23.7) * 0.07; }); } },
  christmas: { body: 0xffffff, map: () => sprinkT(0xffb8e0, [0xff3a5a, 0xffffff, 0x3ad0ff, 0x7dff3a, 0xffe14a], 'cs'), legs: 0xffffff, legMap: (w) => candyT(0xe8202a, 0xffffff, [1, w === 'shin' ? 12 : 4]), joint: 0xe8202a, feet: 0xe8202a, collar: 0xffffff, lights: 0xff3a5a, glowC: 0xff5a7a, bulb: [0xffd8f0, 0x3a1a2a, 0.4], beam: 0xffe0ee,
    build(X) { candyCanes(X, 0xe8202a, 0xffffff); if (VSCULPT) X.anim(peppermints(X.g)); } },
  fire: { body: 0xffffff, lava: true, shine: 30, legs: 0xffffff, legMap: (w) => { const l = lavaT([1, w === 'shin' ? 4 : 1.4]); return { map: l.map, glow: l.glow, e: 0xff6a14 }; }, joint: 0xff7a1a, jg: true, feet: 0xff7a1a, fg: true, collar: 0x1a0604, lights: 0xff6a1a, glowC: 0xffa02a, bulb: [0xff9a2a, 0xa83a00, 0.6], beam: 0xffb06a,
    build(X) { X.anim((dt, t) => { X.shell.material.emissiveIntensity = 0.85 + Math.sin(t * 3) * 0.15; }); if (VSCULPT) X.anim(lavaJoints(X.g)); } },
  shark: { body: 0xffffff, map: () => sharkT(), shine: 110, legs: 0xe4ecf4, joint: 0x1a2a4a, feet: 0x1a2a4a, collar: 0x14203a, lights: 0x6ac8ff, glowC: 0x7ad8ff, bulb: [0xbfe8ff, 0x1a3a5a, 0.35], beam: 0xbfe8ff,
    build(X) { M(X.head, G.k, PH(0x2a6ad8, { shininess: 90 }), [0.07, 0.75, 0.5], 0, X.sh[1] + 0.5, -0.5, -0.6, 0, 0); } },
  easter: { body: 0xffffff, map: () => eggT(), shine: 90, legs: 0xffffff, legMap: (w) => candyT(0xff7ad0, 0xffffff, [1, w === 'shin' ? 12 : 4]), joint: 0xff7ad0, feet: 0xb4a0f0, collar: 0xb4a0f0, lights: 0xfff09a, glowC: 0xfff09a, bulb: [0xfff0fa, 0x3a2a3a, 0.4], beam: 0xfff4c0,
    build(X) { candyCanes(X, 0xff7ad0, 0xffffff); } },
  acid: { body: 0xa8ff1a, be: 0x2a7a00, shine: 120, legs: 0x0a0c08, joint: 0xb8ff1a, jg: true, feet: 0xb8ff1a, fg: true, collar: 0x0a0c08, lights: 0xb8ff1a, glowC: 0xd8ff3a, bulb: [0x9dff3a, 0x2a7a0a, 0.38], beam: 0xd8ff6a,
    build(X) { const d = X.u.dome, liq = M(X.head, G.s, ADD(0x9dff1a, 0.6), d.scale.x * 0.62 * 0.8, 0, d.position.y - 0.08, 0); liq.scale.y *= 0.55; const B = []; for (let i = 0; i < 6; i++) B.push({ m: M(X.head, G.s2, ADD(0xeaff8a, 0.9), 0.04), a: i * 1.9, f: i / 6 });
      X.anim((dt) => { for (const o of B) { o.f += dt * 0.6; if (o.f > 1) o.f = 0; o.m.position.set(Math.cos(o.a) * 0.15, d.position.y - 0.25 + o.f * 0.5, Math.sin(o.a) * 0.15); } }); } },
  july4: { body: 0xffffff, map: () => libertyT(), shine: 80, legs: 0xd8182a, joint: 0xffffff, feet: 0x1a2a8a, collar: 0x1a2a8a, lights: 0xffffff, glowC: 0xffffff, bulb: [0xd8e8ff, 0x1a2a4a, 0.4], beam: 0xffffff },
  clown: { body: 0xffffff, map: () => stripesT(0xe8202a, 0xffffff, 14), shine: 60, legs: 0x16161a, joint: 0xffd24a, feet: 0xe8202a, collar: 0xe8202a, lights: 0xffd24a, glowC: 0xffe27a, bulb: null, beam: 0xfff0a8,
    build(X) { const t = tent(X.head, 1.28, 1.0, X.sh[1] + 0.48); wave(X, t.flag); } },
  zombie: { body: 0x4a9a2a, be: 0x0a1a04, shine: 90, legs: 0x14200c, joint: 0xe8e2c8, feet: 0xe8e2c8, collar: 0x14200c, lights: 0x9dff3a, glowC: 0x9dff3a, bulb: [0x9dff3a, 0x1a5a0a, 0.38], beam: 0xc8ff9a,
    build(X) { for (const a of [-0.8, 0.8, PI]) { const p = onBody(X, 1.1, a, 1.02), s = skull(X.head, 0.44, 0, 0x9dff3a); s.position.copy(p); s.rotation.y = a; } } },
  ghost: { body: 0x2a9a3a, be: 0x0a2a0a, shine: 120, legs: 0x0e2a12, joint: 0x1a4a1a, feet: 0x2a9a3a, collar: 0x0e2a12, lights: 0x9affd8, glowC: 0xbfffe8, bulb: [0xd8fff0, 0x1a4a3a, 0.4], beam: 0xd8fff0,
    build(X) { const au = M(X.head, G.s, ADD(0xaaffcc, 0.18), 1, 0, 0.8, 0); au.scale.set(X.sh[0] * 1.1, X.sh[1] * 1.1, X.sh[2] * 1.1); const gs = [0, 1].map(() => { const g = fit(I.ghost(), 0.5); X.g.add(g); return g; });
      X.anim((dt, t) => { au.material.opacity = 0.12 + Math.sin(t * 2.6) * 0.07; gs.forEach((g, i) => { const a = t * 0.8 + i * PI; g.position.set(Math.cos(a) * 1.6, 1.4 + Math.sin(t * 2 + i) * 0.2, Math.sin(a) * 1.6); g.rotation.y = -a; }); }); } },
  mallow: { body: 0xffffff, map: () => toastT(), shine: 30, legs: 0x16161a, joint: 0xd8843a, feet: 0x4a2a14, collar: 0x4a2a14, lights: 0xffd88a, glowC: 0xffe0a0, bulb: [0xfff0d8, 0x3a2a1a, 0.4], beam: 0xfff0d8,
    build(X) { const cr = PH(0xfff6ea, { shininess: 30 }), to = PH(0xffffff, { map: toastT(), shininess: 30 }); for (const a of [-1.2, 1.2, PI]) { const p = onBody(X, 1.36, a, 0.86), g = new THREE.Group(); g.position.copy(p); g.rotation.set(Math.cos(a) * 0.35, 0, Math.sin(a) * -0.35); X.head.add(g); M(g, G.c, cr, [0.19, 0.3, 0.19], 0, 0.12, 0); M(g, G.s2, to, [0.19, 0.06, 0.19], 0, 0.27, 0); } } },
  planet: { body: 0xffffff, map: () => bandsT([0x1a3a9a, 0x2a5ad8, 0x14307a, 0x3a6ae8], 'ob'), shine: 100, legs: 0x101018, joint: 0x2a5ad8, feet: 0x2a5ad8, collar: 0x101018, lights: 0xc87aff, glowC: 0xb8a0ff, bulb: [0xbfd8ff, 0x1a2a6a, 0.38], beam: 0xd8d0ff,
    build(X) { const o = orbitRing(X, 1.42, 0.03, 0xc87aff, [0.35, 0.2]); const moon = M(o, G.s2, PH(0xffb84a, { emissive: 0x3a2000 }), 0.14, 1.42, 0, 0); X.anim((dt, t) => { moon.position.set(Math.cos(t) * 1.42, 0, Math.sin(t) * 1.42); }); } },
  wormhole: { body: 0x2a1a6a, be: 0x0a0420, shine: 120, legs: 0x101018, joint: 0xb05aff, jg: true, feet: 0x2a1a6a, collar: 0x101018, lights: 0xb05aff, glowC: 0xc88aff, bulb: [0xb08aff, 0x3a1a8a, 0.45], beam: 0xd8b8ff,
    build(X) { const a = orbitRing(X, 1.52, 0.07, 0xb05aff, [0.5, -0.25], 0.9), b = orbitRing(X, 1.4, 0.03, 0x5ad8ff, [0.5, -0.25], 0.9); X.anim((dt, t) => { a.rotation.y += dt * 1.2; b.rotation.y -= dt * 2; a.scale.setScalar(1 + Math.sin(t * 3) * 0.04); }); } },
  grid: { body: 0x03141c, be: 0x3af0ff, shine: 80, wire: true, legs: 0x0a0a10, joint: 0x3af0ff, jg: true, feet: 0x3af0ff, fg: true, collar: 0x0a0a10, lights: 0x3af0ff, glowC: 0x9afaff, bulb: [0x3af0ff, 0x1a8a9a, 0.9], bwire: true, beam: 0x9afaff },
  void: { body: 0x050508, shine: 170, spec: 0xaaaaaa, legs: 0x08080c, joint: 0x8a3aff, jg: true, feet: 0x08080c, collar: 0x08080c, lights: 0x8a3aff, glowC: 0xb88aff, bulb: [0x14101c, 0x2a0a5a, 0.75], beam: 0xb88aff,
    build(X) { const orb = PH(0x050508, { shininess: 170, specular: 0xaaaaaa }), os = [0, 1, 2].map(() => M(X.g, G.s, orb, 0.26)); X.anim((dt, t) => { os.forEach((o, i) => { const a = t * 0.6 + i * TAU / 3; o.position.set(Math.cos(a) * 1.9, 1.2 + Math.sin(t * 1.3 + i * 2) * 0.35, Math.sin(a) * 1.9); }); }); } },
  glitch: { body: 0xffffff, map: () => glitchT(false), glow: () => [glitchT(true), 0xffffff], shine: 60, legs: 0x16161e, joint: 0xff2ad0, jg: true, feet: 0x2af0ff, fg: true, collar: 0x16161e, lights: 0xffe12a, glowC: 0xffe12a, bulb: [0xffd24a, 0xff8a1a, 0.7], beam: 0xffe0a0,
    build(X) { const gh = [0xff2a5a, 0x2af0ff].map((c) => { const m = M(X.head, G.s, ADD(c, 0.35), 1, 0, 0.8, 0); m.scale.copy(X.shell.scale); m.visible = false; return m; }); let gt = 0;
      X.anim((dt) => { gt -= dt; if (gt > 0) return; gt = 0.05 + Math.random() * 0.25; const on = Math.random() < 0.35; gh.forEach((m, i) => { m.visible = on; m.position.x = (i ? 1 : -1) * (0.04 + Math.random() * 0.1); }); X.head.position.x = Math.random() < 0.15 ? (Math.random() - 0.5) * 0.25 : 0; }); } },
};

// a walker in its skin (or as it was, for keys without one)
export function dressWalker(g, key) { const st = key && WALKER[key]; if (!st) return g; const u = g.userData, sh = st.shape || [0.92, 0.84, 0.88];
  u.shell.scale.set(sh[0], sh[1], sh[2]); if (VSCULPT) walkerBespoke(u.head, key, sh); /* a body of its own (vehicle2.js) */ u.pilot.position.z = sh[2] - 0.72; for (const b of u.bands) b.visible = false; for (const f of u.fins) f.visible = false;
  for (const A of u.arms) { A.root.position.x = A.s * sh[0] * 0.97; A.root.visible = !!st.arms; }
  const bm = PH(st.body, { emissive: st.be || 0, shininess: st.shine ?? 80, specular: st.spec ?? 0x505050 }); if (st.map) bm.map = st.map(); if (st.glow) { const [gt, gc] = st.glow(); bm.emissiveMap = gt; bm.emissive.setHex(gc); }
  if (st.lava) { const lv = lavaT([2, 1]); bm.map = lv.map; bm.emissiveMap = lv.glow; bm.emissive.setHex(0xff6a14); }
  if (st.wire) { bm.emissiveMap = gridT([8, 4]); Object.assign(bm, { transparent: true, opacity: 0.9 }); M(u.shell, u.shell.geometry, BM(0x3af0ff, { wireframe: true, transparent: true, opacity: 0.5 }), 1.01); }
  u.shell.material = bm;
  const lm = legMats(st), jm = st.jg ? BM(st.joint) : PH(st.joint, { shininess: 90 }), fm = st.fg ? BM(st.feet) : PH(st.feet ?? st.body, { shininess: 80 });
  for (const l of u.legs) { l.thigh.userData.tube.material = lm.thigh; l.shin.userData.tube.material = lm.shin; l.hip.children[0].material = jm; l.knee.children[0].material = jm; for (const r of [...l.thigh.userData.rings, ...l.shin.userData.rings, ...(l.pistons || [])]) r.material = jm; l.foot.material = fm; }
  const am = PH(st.arm ?? st.legs, { shininess: 50 }); for (const A of u.arms) for (const s of A.chain) s.children[0].material = am;
  const cm = PH(st.collar, { shininess: 70 }); u.skirt.material = st.skirtMap ? PH(0xffffff, { map: st.skirtMap(), shininess: 60 }) : cm; u.collar.material = cm; u.eyeRim.material = cm;
  u.mats.glowM.color.setHex(st.glowC); u.ring.material.color.setHex(st.lights); u.shield.material = u.shield.material.clone(); u.shield.material.color.setHex(st.shield ?? st.glowC); u.beamM.color.setHex(st.beam ?? 0xfff2b0);
  u.eyeRim.visible = false; u.eye.scale.setScalar(0.7); /* (a smaller lamp, flush with the rounder body) */ if (st.face === false) { u.eye.visible = false; for (const l of u.lamps) l.visible = false; }
  const d = u.dome; d.scale.setScalar(0.72); d.position.y = sh[1] + 0.8 + 0.1; u.collar.scale.setScalar(0.72); u.collar.position.y = sh[1] + 0.8 - 0.06; u.driver.scale.setScalar(0.6); u.driver.position.y = d.position.y - 0.12;
  if (st.bulb) { d.material = GLASS(st.bulb[0], st.bulb[1], st.bulb[2]); if (st.bwire) d.material = LM(st.bulb[0], { emissive: st.bulb[1], wireframe: true }); } else { d.visible = false; u.collar.visible = false; u.driver.visible = false; }
  const X = { g, u, head: u.head, shell: u.shell, face: u.pilot, sh, anim: (f) => addAnim(g, f) }; if (st.build) st.build(X);
  g.userData.skinKey = key; return g; }
