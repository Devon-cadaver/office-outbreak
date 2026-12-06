// Zombie Air Raid: the aircraft skins' weapons, bigger and sillier (Dec 2026; Sean's 56 concepts and design notes in
// Concepts/Zombie_Air_Raid_56_Concepts). A skin's bomb or rocket still does what it always did (the napalm, the rocket
// blast); on top of that each plays its own show where it lands. The shows themselves are in skinShows.js, one entry per
// skin; this file is the kit they are built from, shared by all 56:
//   later(t, fn)   a step of a show, in game time: it pauses with the game and is dropped at a restart
//   props          the game's own models (STORM_ITEMS, the skins' bombs and rockets, a few made here) popped up, thrown,
//                  run along a path, pooled and put away when done
//   batches        rings, discs, bars, columns, cones, domes, tiles, cubes, ice crystals: one draw call per kind
//   billboards     pictures that face the camera: comic words (POW!), a doodled monster, a detective, a giant star
//   decals         pictures flat on the ground: chalk outlines, paw prints
//   statuses       horde.setStatus (horde.js): frozen, dizzy, pied, lured, held, dancing, slipping...; the marks on them (an
//                  ice block, dizzy stars, a face full of cream, an icon over the head) are drawn here
//   hits           hit / status / pushOut / cluster: who is caught, never more than a show's own cap, each kill counted once
//                  (horde.zap -> on.kill, the same road as every other kill)
// The effects setting (BIG / MEDIUM / CALM, fxQuality) scales the shake, the flashes and how many bits fly.
import * as THREE from 'three';
import { STORM_ITEMS as I } from '../tornado.js';
import { skinCanister, skinRocket } from '../craftSkins.js';
import { mergeParts } from '../perf.js';
import { liteNow } from '../lite.js';

// ---- the effects setting: 0 BIG, 1 MEDIUM, 2 CALM ----
export const FXQ_NAMES = ['BIG', 'MEDIUM', 'CALM'];
let fxq = 0; try { fxq = Math.max(0, Math.min(2, +localStorage.getItem('ar_fxq') || 0)); } catch { /* ignore */ }
export function fxQuality(v) { if (v != null) { fxq = Math.max(0, Math.min(2, v | 0)); try { localStorage.setItem('ar_fxq', String(fxq)); } catch { /* ignore */ } } return fxq; }
const QV = () => { const q = liteNow() ? Math.max(1, fxq) : fxq; return { shake: [1, 0.55, 0.15][q], flash: [1, 0.65, 0.3][q], detail: [1, 0.6, 0.35][q] }; }; /* (LITE: MEDIUM at most) */

const lum = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0], ease = (k) => k * k * (3 - 2 * k);
const pop = (k) => (k < 0.7 ? ease(k / 0.7) * 1.18 : 1.18 - 0.18 * ease((k - 0.7) / 0.3)); /* grows past full size and settles back */
const O = new THREE.Object3D(), CL = new THREE.Color(), QZ = new THREE.Quaternion(), ZA = new THREE.Vector3(0, 0, 1);
// how big the shows are drawn: the game is played zoomed well out (and on phones), so the props, words and pictures are
// made big enough to read there; ground areas (who is caught) are not scaled
const PK = 1.5, WK = 2.6, BK = 1.6, LAMP = 40;
const near = (list, x, z, r) => list.filter((o) => { const dx = o.position.x - x, dz = o.position.z - z; return dx * dx + dz * dz < r * r; });
const byDist = (x, z) => (a, b) => Math.hypot(a.position.x - x, a.position.z - z) - Math.hypot(b.position.x - x, b.position.z - z);

// the zombies' colours while a status holds them: [shirt, trousers, skin, hair]
export const PAL = {
  ice: [0xbfe8ff, 0x8ac8f0, 0xe0f6ff, 0xf0faff], ghost: [0x8affd8, 0x4ad8b0, 0xd0fff0, 0x7dffd0], wire: [0x3af0ff, 0x0a7a9a, 0x9afaff, 0x3af0ff],
  grey: [0x9a9a9a, 0x5a5a5a, 0xc8c8c8, 0x3a3a3a], gold: [0xffd24a, 0xd8a020, 0xfff0a0, 0xffc030], sketch: [0xf8f8f4, 0xd8d8e0, 0xffffff, 0x2a2a3a],
  choc: [0x6a3a1a, 0x4a2a10, 0x8a5a3a, 0x3a2008], shadow: [0x1a1024, 0x2a1a3a, 0x3a2a5a, 0x120a1a], yarn: [0xff6aa8, 0xd84a8a, 0xffc0dc, 0xff9ac8],
  tp: [0xf4f4f4, 0xe0e0e0, 0xffffff, 0xd8d8d8], pumpkin: [0xff8a1a, 0x3a6a2a, 0xffb04a, 0xff7a1a], pixel: [0x3a6aff, 0xffd24a, 0xffc89a, 0x1a1a6a],
  pastel: [0xff9ad8, 0x9ad8ff, 0xfff09a, 0xb4f0dc], glitch: [0xff2a4a, 0x2aff6a, 0x3a6aff, 0xffffff], goo: [0xfff4e0, 0xf0d8a0, 0xfff8f0, 0xe8c890],
  acid: [0x7dff3a, 0x3aa82a, 0xb8ff7a, 0x5aff1a], duck: [0xffd21a, 0xff8a1a, 0xffe87a, 0xffd21a], fire: [0x3a2a22, 0x1a1210, 0x5a4a40, 0x0a0808],
};

// a picture drawn in code, cached by name
const texs = new Map();
function canvasTex(key, w, h, draw) { let t = texs.get(key); if (t) return t; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texs.set(key, t); return t; }
const iconTex = (t, col) => canvasTex('i:' + t + col, 64, 64, (g) => { g.font = '900 50px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#1a0f2e'; g.strokeText(t, 32, 35); g.fillStyle = col; g.fillText(t, 32, 35); });
function burst(g, cx, cy, n, r0, r1) { g.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? r0 : r1 * (0.85 + ((i * 37) % 7) / 40); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.62); } g.closePath(); }
// a comic-book word in a starburst (POW! BAM! CHOP!)
const comicTex = (w, fill, ink) => canvasTex('c:' + w + fill, 256, 160, (g) => { burst(g, 128, 80, 11, 70, 124); g.fillStyle = fill; g.fill(); g.lineWidth = 7; g.strokeStyle = '#140a1e'; g.stroke();
  g.font = '900 ' + (w.length > 5 ? 44 : 58) + 'px Impact, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#140a1e'; g.strokeText(w, 128, 82); g.fillStyle = ink; g.fillText(w, 128, 82); });
// pictures for billboards and decals
const PICS = {
  monster: [256, 256, (g) => { const jit = (v) => v + (Math.random() - 0.5) * 6; g.lineCap = 'round'; g.lineJoin = 'round'; g.fillStyle = 'rgba(255,255,255,0.92)'; g.strokeStyle = '#1a3aa8';
    g.beginPath(); g.ellipse(128, 150, 82, 92, 0, 0, Math.PI * 2); g.fill(); for (let k = 0; k < 2; k++) { g.lineWidth = 7 - k * 3; g.beginPath(); for (let a = 0; a <= 6.4; a += 0.25) g.lineTo(jit(128 + Math.cos(a) * 82), jit(150 + Math.sin(a) * 92)); g.stroke(); }
    for (const [x, y] of [[70, 62], [186, 62]]) { g.lineWidth = 6; g.beginPath(); g.moveTo(x, y + 20); g.lineTo(jit(x + (x < 128 ? -22 : 22)), 8); g.lineTo(jit(x + (x < 128 ? 16 : -16)), y + 6); g.stroke(); }
    for (const x of [96, 160]) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, 120, 22, 0, 6.3); g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = '#1a3aa8'; g.beginPath(); g.arc(x + 4, 124, 9, 0, 6.3); g.fill(); }
    g.lineWidth = 6; g.beginPath(); g.moveTo(70, 182); for (let i = 0; i <= 8; i++) g.lineTo(70 + i * 15, 182 + (i % 2 ? 22 : 0)); g.stroke(); g.fillStyle = '#ff4a4a'; g.font = '900 30px system-ui'; g.fillText('RAWR', 92, 245); }],
  detective: [128, 256, (g) => { const r = g.createRadialGradient(64, 150, 10, 64, 150, 120); r.addColorStop(0, 'rgba(255,248,210,0.95)'); r.addColorStop(0.6, 'rgba(255,248,210,0.55)'); r.addColorStop(1, 'rgba(255,248,210,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 256); /* the spotlight behind him */ g.fillStyle = '#0c0c10'; g.beginPath(); g.moveTo(30, 250); g.lineTo(44, 120); g.lineTo(84, 120); g.lineTo(100, 250); g.closePath(); g.fill(); g.beginPath(); g.arc(64, 98, 24, 0, 6.3); g.fill();
    g.fillRect(14, 66, 100, 10); g.beginPath(); g.moveTo(36, 68); g.quadraticCurveTo(64, 20, 92, 68); g.fill(); g.fillStyle = '#e8e8e8'; g.fillRect(36, 60, 56, 6); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(56, 100, 3, 0, 6.3); g.fill(); }],
  star: [128, 128, (g) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 24 : 60; g.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } g.closePath(); g.fillStyle = '#ffe24a'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke(); }],
  dollar: [128, 128, (g) => { g.font = '900 120px Impact, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#6a4a08'; g.strokeText('$', 64, 70); g.fillStyle = '#ffd24a'; g.fillText('$', 64, 70); }],
  bunny: [256, 256, (g) => { g.fillStyle = 'rgba(255,190,230,0.9)'; for (const x of [88, 168]) { g.beginPath(); g.ellipse(x, 70, 24, 66, (x - 128) / 300, 0, 6.3); g.fill(); } g.beginPath(); g.arc(128, 170, 78, 0, 6.3); g.fill();
    const c = ['#ff6ab8', '#6ad8ff', '#fff06a', '#7dffb0', '#c89aff']; for (let i = 0; i < 70; i++) { g.fillStyle = c[i % 5]; g.fillRect(30 + Math.random() * 196, 20 + Math.random() * 220, 9, 9); } g.fillStyle = '#5a2a4a'; g.beginPath(); g.arc(104, 160, 8, 0, 6.3); g.arc(152, 160, 8, 0, 6.3); g.fill(); }],
  hand: [128, 128, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#1a1a2a'; g.lineWidth = 6; const rr = (x, y, w, h) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, Math.min(w, h) / 2); else g.rect(x, y, w, h); g.fill(); g.stroke(); }; rr(30, 50, 60, 56); rr(78, 56, 44, 16); for (let i = 0; i < 3; i++) rr(84, 74 + i * 11, 26, 10); }],
  chalk: [128, 128, (g) => { g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.arc(64, 22, 14, 0, 6.3); g.moveTo(64, 36); g.lineTo(52, 40); g.lineTo(26, 30); g.moveTo(52, 40); g.lineTo(48, 78); g.lineTo(34, 118); g.moveTo(76, 40); g.lineTo(104, 54); g.moveTo(76, 40); g.lineTo(80, 78); g.lineTo(96, 116); g.moveTo(52, 40); g.lineTo(76, 40); g.moveTo(48, 78); g.lineTo(80, 78); g.stroke(); }],
  paw: [64, 64, (g) => { g.fillStyle = 'rgba(80,40,40,0.8)'; g.beginPath(); g.ellipse(32, 40, 14, 12, 0, 0, 6.3); g.fill(); for (const [x, y] of [[14, 22], [26, 12], [40, 12], [52, 22]]) { g.beginPath(); g.arc(x, y, 6, 0, 6.3); g.fill(); } }],
  swirl: [128, 128, (g) => { g.translate(64, 64); for (let i = 0; i < 160; i++) { const a = i * 0.16, r = i * 0.38; g.fillStyle = i % 2 ? 'rgba(90,60,30,0.9)' : 'rgba(160,120,70,0.9)'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 5, 0, 6.3); g.fill(); } }],
  error: [128, 96, (g) => { g.fillStyle = '#e8e8f0'; g.fillRect(4, 4, 120, 88); g.fillStyle = '#ff2a4a'; g.fillRect(4, 4, 120, 18); g.strokeStyle = '#1a1a2a'; g.lineWidth = 4; g.strokeRect(4, 4, 120, 88); g.fillStyle = '#1a1a2a'; g.font = '900 22px system-ui'; g.textAlign = 'center'; g.fillText('ERROR', 64, 56); g.fillStyle = '#3a6aff'; g.fillRect(40, 66, 48, 16); }],
  e404: [128, 96, (g) => { g.fillStyle = '#1a1a2a'; g.fillRect(4, 4, 120, 88); g.fillStyle = '#2aff6a'; g.font = '900 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('404', 64, 52); }],
  nan: [128, 96, (g) => { g.fillStyle = '#ffe24a'; g.fillRect(4, 4, 120, 88); g.strokeStyle = '#1a1a2a'; g.lineWidth = 4; g.strokeRect(4, 4, 120, 88); g.fillStyle = '#1a1a2a'; g.font = '900 38px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NaN', 64, 52); }],
  eyes: [64, 32, (g) => { g.fillStyle = '#ffe24a'; for (const x of [20, 44]) { g.beginPath(); g.ellipse(x, 16, 8, 5, 0, 0, 6.3); g.fill(); } }],
};
const picTex = (k) => { const p = PICS[k]; return canvasTex('p:' + k, p[0], p[1], p[2]); };

// a few models not in the game's library: [kind, colour, sx, sy, sz, x, y, z, rx, ry, rz, see-through]
const GEO = { b: new THREE.BoxGeometry(1, 1, 1), s: new THREE.SphereGeometry(0.5, 12, 8), c: new THREE.CylinderGeometry(0.5, 0.5, 1, 14), k: new THREE.ConeGeometry(0.5, 1, 10), t: new THREE.TorusGeometry(0.4, 0.1, 8, 24), h: new THREE.SphereGeometry(0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2) };
const mats = new Map(), LM = (c, op) => { const k = c + ':' + (op || 1); let m = mats.get(k); if (!m) mats.set(k, (m = op ? new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: op, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: c }))); return m; };
function build(list) { const g = new THREE.Group(); for (const [k, c, sx, sy, sz, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, op] of list) { const m = new THREE.Mesh(GEO[k], LM(c, op)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); } return g; }
const LOCAL = {
  manhole: () => build([['c', 0x3a3a3e, 1, 0.08, 1], ['c', 0x58585e, 0.8, 0.09, 0.8]]),
  toilet: () => build([['c', 0xf4f4f8, 0.7, 0.5, 0.8, 0, 0.25, 0.1], ['c', 0xe0e0e8, 0.74, 0.08, 0.84, 0, 0.52, 0.1], ['b', 0xf4f4f8, 0.7, 0.7, 0.28, 0, 0.6, -0.4], ['b', 0x9ab8d8, 0.12, 0.06, 0.06, 0.24, 0.9, -0.3], ['c', 0x5a4a2a, 0.5, 0.02, 0.6, 0, 0.53, 0.12]]),
  skeleton: () => build([['s', 0xf0ecd8, 0.34, 0.32, 0.34, 0, 0.92, 0], ['b', 0x1a1a1a, 0.08, 0.08, 0.04, -0.07, 0.94, 0.16], ['b', 0x1a1a1a, 0.08, 0.08, 0.04, 0.07, 0.94, 0.16], ['b', 0xf0ecd8, 0.06, 0.4, 0.06, 0, 0.58, 0], ...[0, 1, 2].map((i) => ['b', 0xf0ecd8, 0.3, 0.04, 0.16, 0, 0.7 - i * 0.09, 0]), ['b', 0xf0ecd8, 0.05, 0.34, 0.05, -0.2, 0.58, 0, 0, 0, 0.6], ['b', 0xf0ecd8, 0.05, 0.34, 0.05, 0.2, 0.58, 0, 0, 0, -0.6], ['b', 0xf0ecd8, 0.06, 0.38, 0.06, -0.09, 0.2, 0], ['b', 0xf0ecd8, 0.06, 0.38, 0.06, 0.09, 0.2, 0]]),
  vine: () => build([['k', 0x3a8a2a, 0.16, 1, 0.16, 0, 0.5, 0, 0, 0, 0.25], ['k', 0x5ab83a, 0.1, 0.5, 0.1, 0.12, 0.62, 0, 0, 0, -0.9], ['s', 0x2a6a1a, 0.16, 0.08, 0.1, -0.06, 0.4, 0.04]]),
  fin: () => build([['k', 0x4a6a8a, 0.12, 0.5, 0.36, 0, 0.25, 0, 0, 0, 0]]),
  hand: () => build([['b', 0x9adf8a, 0.26, 0.3, 0.12, 0, 0.15, 0], ...[-0.09, -0.03, 0.03, 0.09].map((x) => ['b', 0x9adf8a, 0.05, 0.2, 0.06, x, 0.38, 0]), ['b', 0x7ac86a, 0.18, 0.3, 0.1, 0, -0.12, 0]]),
  portal: () => build([['t', 0x3a7aff, 1.6, 1.6, 1.6, 0, 0, 0, Math.PI / 2], ['t', 0xff9a3a, 1.25, 1.25, 1.25, 0, 0.02, 0, Math.PI / 2], ['c', 0x0a0a2a, 1.25, 0.02, 1.25, 0, -0.01, 0]]),
  chute: () => build([['h', 0xff6a9a, 0.9, 0.5, 0.9, 0, 0.75, 0], ['b', 0xffffff, 0.02, 0.6, 0.02, -0.3, 0.45, 0, 0, 0, -0.45], ['b', 0xffffff, 0.02, 0.6, 0.02, 0.3, 0.45, 0, 0, 0, 0.45]]),
  coffinUp: () => build([['b', 0x5a3a22, 0.46, 0.92, 0.22, 0, 0.46, 0], ['b', 0x7a5232, 0.4, 0.84, 0.04, 0, 0.46, 0.12], ['b', 0xd8c890, 0.06, 0.32, 0.02, 0, 0.6, 0.15], ['b', 0xd8c890, 0.22, 0.06, 0.02, 0, 0.66, 0.15]]),
  hole: () => build([['c', 0x1a120a, 1, 0.02, 1], ['t', 0x5a3a1a, 1.18, 1.18, 0.8, 0, 0.02, 0, Math.PI / 2]]),
  geyser: () => build([['c', 0x6a5a2a, 0.5, 1, 0.5, 0, 0.5, 0, 0, 0, 0, 0.85], ['s', 0x8a7a3a, 0.7, 0.4, 0.7, 0, 1, 0, 0, 0, 0, 0.85]]),
  blade: () => build([['c', 0xc8ccd8, 0.7, 0.04, 0.7], ['c', 0x3a3a42, 0.2, 0.06, 0.2]]),
  rubble: () => build([['b', 0x5a5a5e, 0.3, 0.18, 0.24, 0, 0, 0, 0.3, 0.5, 0.2], ['b', 0x7a6a5a, 0.2, 0.14, 0.2, 0.16, 0.04, 0.1, 0.6, 0.2, 0]]),
  seed: () => build([['s', 0xfff0c8, 0.16, 0.1, 0.24]]),
  bill: () => build([['b', 0x5aa85a, 0.5, 0.02, 0.24], ['b', 0xd8f0c0, 0.2, 0.025, 0.14]]),
};
function modelOf(name) { let o = null; if (name.startsWith('can:')) o = skinCanister(name.slice(4)); else if (name.startsWith('rk:')) o = skinRocket(name.slice(3)); else if (LOCAL[name]) o = LOCAL[name](); else if (I[name]) o = I[name]();
  return o || build([['b', 0xff2ad0, 0.4, 0.4, 0.4]]); }
// the shows play at night: their props are lit a little from inside (their own colours) so they read in the dark
const VCG = new THREE.MeshLambertMaterial({ vertexColors: true }); VCG.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vColor.rgb * 0.5;'); }; VCG.customProgramCacheKey = () => 'skinfx-vcglow';
const glowMats = new Map();
function glowUp(root) { root.traverse((m) => { if (!m.isMesh || !m.material || Array.isArray(m.material)) return; const x = m.material; if (x.isMeshBasicMaterial) return; if (x.vertexColors) { m.material = VCG; return; } if (!x.emissive) return; let g = glowMats.get(x); if (!g) { g = x.clone(); g.emissive.copy(x.color || CL.set(0xffffff)).multiplyScalar(0.5).add(x.emissive); if (x.map && !x.emissiveMap) g.emissiveMap = x.map; glowMats.set(x, g); } m.material = g; }); }
// fit a model into a box of size, standing on y = 0 (stand) or centred
function fitTo(o, size, stand) { const g = new THREE.Group(), h = new THREE.Group(); h.add(o); g.add(h); /* (h holds the fit scale: g's own scale is the show's to animate) */ const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()); const k = size / Math.max(s.x, s.y, s.z, 0.001); o.position.sub(c); if (stand) o.position.y += s.y / 2; h.scale.setScalar(k); return g; }

export function createSkinFx(env) { const { scene, fx, horde } = env, sfx = env.sfx || {}, SHOWS = env.shows || {}; /* (env.shows: the game's own table, air/skinShows.js or ufo/skinShows.js) */
  const Q = QV, S = (k, ...a) => { if (sfx[k]) sfx[k](...a); }, snd = (n) => S('kit', n);
  const say = (x, z, t, c, y = 0.6) => env.popup && env.popup(new THREE.Vector3(x, y, z), t, c), jolt = (k) => { const s = Q().shake; if (env.jolt && s > 0.05) env.jolt(k * s); };
  const camQ = () => (env.cam ? env.cam.quaternion : new THREE.Quaternion());
  // ---- the show's steps, in game time ----
  let steps = []; const later = (t, f) => { if (t <= 0) f(); else steps.push({ t, f }); };
  const every = (n, gap, f, t0 = 0) => { for (let i = 0; i < n; i++) later(t0 + i * gap, () => f(i)); };

  // ---- instanced batches: items { x, y, z, rx, ry, rz, s, sx, sy, sz, c (colour), k (brightness), t, life, f(it, dt) }; f returns false: gone ----
  const bs = [];
  function batch(geo, mat, max, o = {}) { const m = new THREE.InstancedMesh(geo, mat, max); m.count = 0; m.frustumCulled = false; m.visible = false; if (o.color) m.setColorAt(0, CL.set(0xffffff)); if (o.order) m.renderOrder = o.order; scene.add(m); const items = [];
    let aa = null; if (o.alpha) { aa = new THREE.InstancedBufferAttribute(new Float32Array(max).fill(1), 1); geo.setAttribute('iA', aa); mat.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float iA;\nvarying float vIA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvIA = iA;'); sh.fragmentShader = 'varying float vIA;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= vIA;\n#include <opaque_fragment>'); }; mat.customProgramCacheKey = () => 'skinfx-ia'; }
    const B = { items, mesh: m, add(it) { if (items.length >= max) items.shift(); const a = Object.assign({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sx: 1, sy: 1, sz: 1, t: 0 }, it); items.push(a); return a; },
      tick(dt) { let n = 0; const q = o.bill ? camQ() : null; for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; it.t += dt; if ((it.f && it.f(it, dt) === false) || (it.life && it.t >= it.life)) items.splice(i, 1); }
        for (const it of items) { if (it.s <= 0.001) continue; O.position.set(it.x, it.y, it.z); if (q) O.quaternion.copy(q).multiply(QZ.setFromAxisAngle(ZA, it.rz)); else O.rotation.set(it.rx, it.ry, it.rz); O.scale.set(it.s * it.sx, it.s * it.sy, it.s * it.sz); O.updateMatrix(); m.setMatrixAt(n, O.matrix); if (o.color) { CL.setHex(it.c == null ? 0xffffff : it.c); if (it.k != null) CL.multiplyScalar(Math.max(0, it.k)); m.setColorAt(n, CL); } if (aa) aa.array[n] = it.a == null ? 1 : Math.max(0, Math.min(1, it.a)); n++; }
        O.quaternion.identity(); O.rotation.set(0, 0, 0); m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; if (o.color) m.instanceColor.needsUpdate = true; if (aa) aa.needsUpdate = true; } },
      clear() { items.length = 0; m.count = 0; m.visible = false; } }; bs.push(B); return B; }
  const BM = (o) => new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false }, o)), ADD = { blending: THREE.AdditiveBlending };
  const iceMat = new THREE.MeshLambertMaterial({ color: 0xbfe8ff, emissive: 0x3a7ab0, transparent: true, opacity: 0.82, flatShading: true });
  const crystals = batch(new THREE.ConeGeometry(0.2, 1, 5).translate(0, 0.5, 0), iceMat, 220);
  const meteorRock = batch(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x4a3328, emissive: 0x8a2a08, flatShading: true }), 4);
  const meteorGlow = batch(new THREE.SphereGeometry(1, 14, 10), BM(Object.assign({ color: 0xff8a2a, opacity: 0.38 }, ADD)), 4); /* the burning air round it */
  const shadows = batch(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), BM({ color: 0x000000, opacity: 0.45 }), 6);
  const rings = batch(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), BM({ opacity: 0.85, side: THREE.DoubleSide }), 40, { color: true });
  const discs = batch(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), BM({ opacity: 0.6 }), 30, { color: true });
  const bars = batch(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 160, { color: true });
  const glowBars = batch(new THREE.BoxGeometry(1, 1, 1), BM(Object.assign({ opacity: 0.9 }, ADD)), 120, { color: true });
  const columns = batch(new THREE.CylinderGeometry(0.5, 0.42, 1, 12).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.9 }), 12, { color: true });
  const cones = batch(new THREE.ConeGeometry(0.5, 1, 20, 1, true).translate(0, -0.5, 0), BM(Object.assign({ opacity: 0.32, side: THREE.DoubleSide }, ADD)), 8, { color: true });
  const domes = batch(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), BM({ opacity: 0.5 }), 4, { color: true });
  const tiles = batch(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), BM(Object.assign({ opacity: 0.85 }, ADD)), 260, { color: true });
  const cubes = batch(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ emissive: 0x111111 }), 200, { color: true });
  // flares: soft balls of coloured light facing the camera (firework bursts, disco lights, sparkles)
  const flareTex = canvasTex('flare', 64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const flares = batch(new THREE.PlaneGeometry(1, 1), BM(Object.assign({ map: flareTex }, ADD)), 80, { bill: true, color: true, order: 20 });
  // ---- the big pieces (round 2: Sean wanted the shows as big as his concept cards): clouds, flames, bursts, fireworks,
  // sparkles, splashes, glowing swirls / cracks / arrows on the ground, twisters, columns of light. Pictures drawn white so a
  // colour can tint them ----
  const T2 = {
    puff: canvasTex('puff', 128, 128, (g) => { for (const [x, y, r] of [[64, 80, 38], [36, 82, 26], [92, 82, 26], [50, 56, 26], [80, 52, 25], [64, 40, 20]]) { const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.65, 'rgba(232,232,240,1)'); gr.addColorStop(0.9, 'rgba(200,200,214,0.9)'); gr.addColorStop(1, 'rgba(190,190,205,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } }),
    flame: canvasTex('flame2', 64, 128, (g) => { const shape = (k) => { g.beginPath(); g.moveTo(32, 4 + (1 - k) * 40); g.bezierCurveTo(32 + 14 * k, 40, 32 + 28 * k, 70, 32 + 26 * k, 100); g.bezierCurveTo(32 + 22 * k, 124, 32 - 22 * k, 124, 32 - 26 * k, 100); g.bezierCurveTo(32 - 28 * k, 70, 32 - 14 * k, 40, 32, 4 + (1 - k) * 40); }; g.shadowColor = 'rgba(255,255,255,0.8)'; g.shadowBlur = 10; let v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,0.05)'); v.addColorStop(0.45, 'rgba(255,255,255,0.55)'); v.addColorStop(1, 'rgba(255,255,255,0.8)'); g.fillStyle = v; shape(1); g.fill(); g.shadowBlur = 6; v = g.createLinearGradient(0, 40, 0, 128); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(255,255,255,0.7)'); g.fillStyle = v; shape(0.5); g.fill(); }),
    burst: canvasTex('burst', 128, 128, (g) => { g.translate(64, 64); const c = g.createRadialGradient(0, 0, 0, 0, 0, 30); c.addColorStop(0, 'rgba(255,255,255,1)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(-64, -64, 128, 128); g.lineCap = 'round'; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, L = i % 2 ? 44 : 62, gr = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = i % 2 ? 3 : 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke(); } }),
    firework: canvasTex('firework', 128, 128, (g) => { g.translate(64, 64); g.lineCap = 'round'; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, gr = g.createLinearGradient(Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a) * 58, Math.sin(a) * 58); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.strokeStyle = gr; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); g.lineTo(Math.cos(a) * 56, Math.sin(a) * 56); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.cos(a) * 58, Math.sin(a) * 58, 3.5, 0, 6.3); g.fill(); } }),
    sparkle: canvasTex('sparkle', 64, 64, (g) => { g.translate(32, 32); const c = g.createRadialGradient(0, 0, 0, 0, 0, 14); c.addColorStop(0, 'rgba(255,255,255,1)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(-32, -32, 64, 64); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 - Math.PI / 2, r = i % 2 ? 4 : 30; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }),
    splash: canvasTex('splash', 128, 128, (g) => { g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.3, L = 50 + (i % 3) * 10, ex = 64 + Math.cos(a) * L, ey = 118 + Math.sin(a) * L * 1.6; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 9 - Math.abs(i - 4); g.beginPath(); g.moveTo(64 + (i - 4) * 5, 122); g.quadraticCurveTo(64 + (i - 4) * 12, 70, ex, ey); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey - 4, 6, 0, 6.3); g.fill(); } }),
    swirl: canvasTex('swirlG', 256, 256, (g) => { g.translate(128, 128); for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 60; i++) { const k = i / 60, a = arm * Math.PI / 2 + k * 4.4, r = 12 + k * 112; g.fillStyle = 'rgba(255,255,255,' + (0.95 - k * 0.6).toFixed(2) + ')'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 3 + k * 9, 0, 6.3); g.fill(); } const c = g.createRadialGradient(0, 0, 0, 0, 0, 50); c.addColorStop(0, 'rgba(255,255,255,0.9)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 50, 0, 6.3); g.fill(); }),
    cracks: canvasTex('cracks', 256, 256, (g) => { g.translate(128, 128); g.lineCap = 'round'; g.lineJoin = 'round'; const walk = (x, y, a, n, w) => { g.lineWidth = w; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { a += (Math.random() - 0.5) * 0.9; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); if (w > 2 && Math.random() < 0.18) { g.stroke(); walk(x, y, a + (Math.random() < 0.5 ? 0.8 : -0.8), (n - i) * 0.6 | 0, w * 0.6); g.beginPath(); g.moveTo(x, y); g.lineWidth = w; } } g.stroke(); }; for (let i = 0; i < 9; i++) walk(0, 0, i / 9 * 6.283, 9, 7); }),
    arrows: canvasTex('arrows', 256, 256, (g) => { g.translate(128, 128); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 14; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a0 = i * Math.PI / 2; g.beginPath(); g.arc(0, 0, 96, a0, a0 + 0.9); g.stroke(); const a = a0 + 0.9, x = Math.cos(a) * 96, y = Math.sin(a) * 96, tx = -Math.sin(a), ty = Math.cos(a); g.beginPath(); g.moveTo(x + tx * 26, y + ty * 26); g.lineTo(x - ty * 22 - tx * 6, y + tx * 22 - ty * 6); g.lineTo(x + ty * 22 - tx * 6, y - tx * 22 - ty * 6); g.closePath(); g.fill(); } }),
    stripes: canvasTex('stripes', 128, 128, (g) => { for (let i = -4; i < 8; i++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(i * 24, 128); g.lineTo(i * 24 + 12, 128); g.lineTo(i * 24 + 76, 0); g.lineTo(i * 24 + 64, 0); g.closePath(); g.fill(); } const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.2, 'rgba(0,0,0,0)'); v.addColorStop(0.85, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, 128, 128); }),
    beam: canvasTex('beam', 32, 128, (g) => { const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(0.6, 'rgba(255,255,255,0.55)'); v.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = v; g.fillRect(0, 0, 32, 128); }),
  };
  T2.stripes.wrapS = THREE.RepeatWrapping; T2.stripes.repeat.set(3, 1);
  const BMA = (map, add) => BM(Object.assign({ map }, add ? ADD : {})), plane = () => new THREE.PlaneGeometry(1, 1), up = () => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const clouds = batch(plane(), BMA(T2.puff), 240, { bill: true, color: true, alpha: true, order: 12 });
  const flames = batch(up(), BMA(T2.flame, 1), 240, { bill: true, color: true, alpha: true, order: 14 });
  const bursts = batch(plane(), BMA(T2.burst, 1), 40, { bill: true, color: true, alpha: true, order: 16 });
  const fireworks = batch(plane(), BMA(T2.firework, 1), 30, { bill: true, color: true, alpha: true, order: 16 });
  const sparkles = batch(plane(), BMA(T2.sparkle, 1), 240, { bill: true, color: true, alpha: true, order: 17 });
  const splashes = batch(up(), BMA(T2.splash), 50, { bill: true, color: true, alpha: true, order: 13 });
  const gd = (tex) => batch(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), BMA(tex, 1), 24, { color: true, alpha: true });
  const swirls = gd(T2.swirl), cracks = gd(T2.cracks), arrowsB = gd(T2.arrows);
  const twisters = batch(new THREE.CylinderGeometry(1, 0.16, 1, 24, 6, true).translate(0, 0.5, 0), BM(Object.assign({ map: T2.stripes, side: THREE.DoubleSide }, ADD)), 18, { color: true, alpha: true, order: 11 });
  const beams = batch(new THREE.CylinderGeometry(0.5, 0.5, 1, 18, 1, true).translate(0, 0.5, 0), BM(Object.assign({ map: T2.beam, side: THREE.DoubleSide }, ADD)), 30, { color: true, alpha: true, order: 11 });
  // coloured light thrown on the town round a show: two shared lights (made once, so nothing recompiles)
  const lamps = [0, 1].map(() => { const L = new THREE.PointLight(0xffffff, 0, 16, 1.4); L.position.set(0, -40, 0); scene.add(L); return { L, t: 1, life: 0, p: 0 }; });
  // billboards and decals, a batch per picture (made the first time it is used)
  const bills = new Map(), decals = new Map();
  const billOf = (key, tex) => { let b = bills.get(key); if (!b) bills.set(key, (b = batch(new THREE.PlaneGeometry(1, 1), BM({ map: tex(), depthTest: false }), 24, { bill: true, order: 30 }))); return b; };
  const decalOf = (key) => { let b = decals.get(key); if (!b) decals.set(key, (b = batch(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), BM({ map: picTex(key) }), 40))); return b; };

  // ---- the marks on zombies under a status ----
  const MARKS = 180, mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, MARKS); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
  const iceBlock = mk(new THREE.BoxGeometry(0.44, 0.82, 0.44), new THREE.MeshLambertMaterial({ color: 0xcfeeff, emissive: 0x2a6aa0, transparent: true, opacity: 0.42, depthWrite: false }));
  const stars = mk(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: 0xffe24a }));
  const cream = mk(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshLambertMaterial({ color: 0xfff6ea, emissive: 0x3a3a34 }));
  const icons = new Map(); const iconOf = (t, col) => { const k = t + col; let m = icons.get(k); if (!m) icons.set(k, (m = mk(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: iconTex(t, col), transparent: true, depthWrite: false })))); return m; };
  let clock = 0;
  function drawMarks() { let a = 0, b = 0, c = 0; const q = camQ(), used = new Map();
    for (const o of horde.Z) { const f = o.userData.fx; if (!f) continue; const P = o.position, hy = 0.62 + (P.y || 0);
      if (f.k === 'freeze' && !f.noBlock && a < MARKS) { O.position.set(P.x, 0.4, P.z); O.rotation.set(0, o.rotation.y, 0); const k = Math.min(1, (f.T - f.t) * 6) * (f.t < 0.25 ? f.t / 0.25 : 1); O.scale.set(k, k, k); O.updateMatrix(); iceBlock.setMatrixAt(a++, O.matrix); }
      if ((f.k === 'stun' || f.stars) && b < MARKS - 3) for (let i = 0; i < 3; i++) { const ang = clock * 6 + i * 2.09 + o.userData.ox * 4; O.position.set(P.x + Math.cos(ang) * 0.2, hy + 0.2, P.z + Math.sin(ang) * 0.2); O.rotation.set(clock * 5, clock * 4, 0); O.scale.setScalar(1); O.updateMatrix(); stars.setMatrixAt(b++, O.matrix); }
      if (f.mark === 'cream' && c < MARKS) { O.position.set(P.x + Math.sin(o.rotation.y) * 0.06, hy - 0.02, P.z + Math.cos(o.rotation.y) * 0.06); O.rotation.set(0, 0, 0); O.scale.set(1.1, 0.85, 1.1); O.updateMatrix(); cream.setMatrixAt(c++, O.matrix); }
      const ic = f.icon || (f.mark === 'cream' ? '?' : null); if (ic) { const m = iconOf(ic, f.iconC || '#ffffff'), n = used.get(m) || 0; if (n < MARKS) { O.position.set(P.x, hy + 0.5 + Math.sin(clock * 5 + o.userData.ox * 9) * 0.04, P.z); O.quaternion.copy(q); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(n, O.matrix); O.quaternion.identity(); O.rotation.set(0, 0, 0); used.set(m, n + 1); } } }
    for (const [m, n] of [[iceBlock, a], [stars, b], [cream, c]]) { m.count = n; if (n) m.instanceMatrix.needsUpdate = true; }
    for (const m of icons.values()) { const n = used.get(m) || 0; m.count = n; if (n) m.instanceMatrix.needsUpdate = true; } }

  // ---- props: pooled copies of a model. prop(name, size, it): it is a batch-style item ({ x, y, z, rx..., s, f, life }) ----
  const tmpl = new Map(), spare = new Map(), acts = [];
  function prop(name, size0, it = {}, stand = false) { const size = size0 * PK, k = name + '@' + size + (stand ? 's' : ''); let t = tmpl.get(k); if (!t) { t = fitTo(modelOf(name), size, stand); mergeParts(t); glowUp(t); tmpl.set(k, t); }
    let list = spare.get(k); if (!list) spare.set(k, (list = [])); if (acts.length > 90) { const old = acts.shift(); scene.remove(old.o); spare.get(old.k).push(old.o); }
    const o = list.pop() || t.clone(); scene.add(o); const a = Object.assign({ o, k, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sx: 1, sy: 1, sz: 1, t: 0 }, it); acts.push(a); place(a); return a; }
  function place(a) { a.o.position.set(a.x, a.y, a.z); a.o.rotation.set(a.rx, a.ry, a.rz); a.o.scale.set(a.s * a.sx, a.s * a.sy, a.s * a.sz); }
  function tickActs(dt) { for (let i = acts.length - 1; i >= 0; i--) { const a = acts[i]; a.t += dt; if ((a.f && a.f(a, dt) === false) || (a.life && a.t >= a.life)) { scene.remove(a.o); spare.get(a.k).push(a.o); acts.splice(i, 1); continue; } place(a); } }
  // a prop that pops up where it is, holds for life seconds and shrinks away (spin: turns as it stands; bob: bobs; tick(it, dt, t))
  function popProp(name, size, x, z, life, o = {}) { const dl = o.delay || 0; return prop(name, size, { x, y: o.y || 0, z, ry: o.ry == null ? rnd(0, 6.28) : o.ry, rx: o.rx || 0, rz: o.rz || 0, s: 0, life: life + dl, f(it, dt) { const t = it.t - dl; if (t < 0) { it.s = 0; return true; } const out = life - t; it.s = (o.s || 1) * (t < (o.grow || 0.25) ? pop(t / (o.grow || 0.25)) : out < 0.25 ? Math.max(0, out / 0.25) : 1); if (o.spin) it.ry += dt * o.spin; if (o.bob) it.y = (o.y || 0) + Math.sin(it.t * o.bob) * 0.08; if (o.tick) o.tick(it, dt, t); return true; } }, o.stand); }
  // a prop thrown in an arc from `from` to (x, z) over T seconds; land(x, z) when it gets there
  function toss(name, size, from, x, z, T, arc, land, o = {}) { const fx0 = from.x, fy = from.y || 0, fz = from.z; return prop(name, size, { x: fx0, y: fy, z: fz, ry: Math.atan2(x - fx0, z - fz), s: o.s || 1, f(it, dt) { const k = Math.min(1, it.t / T); it.x = fx0 + (x - fx0) * k; it.z = fz + (z - fz) * k; it.y = fy * (1 - k) + (o.y1 || 0.1) * k + Math.sin(k * Math.PI) * arc; if (o.spin) it.rx += dt * o.spin; if (o.yaw) it.ry += dt * o.yaw; if (o.tick) o.tick(it, dt); if (k >= 1) { if (land) land(it.x, it.z); return false; } return true; } }, o.stand); }
  // a prop that runs along a list of points at speed (move(it, dt) every frame, point(i) at each corner, end(it) at the last)
  function run(name, size, pts, speed, o = {}) { let seg = 0, d = 0; return prop(name, size, { x: pts[0].x, y: o.y || 0, z: pts[0].z, s: o.s || 1, f(it, dt) { let step = speed * dt; while (step > 0 && seg < pts.length - 1) { const A = pts[seg], B = pts[seg + 1], L = Math.hypot(B.x - A.x, B.z - A.z) || 0.001, left = L - d; if (step < left) { d += step; step = 0; } else { step -= left; seg++; d = 0; if (o.point) o.point(seg); } }
      if (seg >= pts.length - 1) { if (o.end) o.end(it); return false; } const A = pts[seg], B = pts[seg + 1], L = Math.hypot(B.x - A.x, B.z - A.z) || 0.001; it.x = A.x + (B.x - A.x) * d / L; it.z = A.z + (B.z - A.z) * d / L; it.ry = Math.atan2(B.x - A.x, B.z - A.z) + (o.ry || 0); if (o.bob) it.y = (o.y || 0) + Math.abs(Math.sin(it.t * o.bob)) * (o.bobH || 0.25); if (o.spin) it.rx += dt * o.spin; if (o.move) o.move(it, dt); return true; } }, o.stand); }

  // ---- who is caught ----
  const Zs = () => horde.Z;
  const ground = (x, z) => (env.ground ? env.ground(x, z) : true);
  // zombies within r of (x, z) are knocked out, nearest first: p the chance each, max of them at most. fx(P) where each went
  function hit(x, z, r, o = {}) { const p = o.p == null ? 1 : o.p, max = o.max || 99; let n = 0; const list = near(Zs(), x, z, r).sort(byDist(x, z));
    for (const z0 of list) { if (n >= max) break; if (o.only && !o.only(z0)) continue; if (Math.random() > p) continue; const P = z0.position.clone(); if (horde.zap(z0, o.how || 'rocket', o.pow || 0.8)) { n++; if (o.fx) o.fx(P); } } return n; }
  // the same, for one zombie
  const hitOne = (z0, o = {}) => { const P = z0.position.clone(); if (!horde.zap(z0, o.how || 'rocket', o.pow || 0.8)) return false; if (o.fx) o.fx(P); return true; };
  // a status on the zombies within r (d: its data, or a function of the zombie giving it)
  function status(x, z, r, k, secs, d, o = {}) { let n = 0; const max = o.max || 60; for (const z0 of near(Zs(), x, z, r).sort(byDist(x, z))) { if (n >= max) break; if (o.fresh && z0.userData.fx) continue; if (o.p != null && Math.random() > o.p) continue; if (horde.setStatus(z0, k, typeof secs === 'function' ? secs(z0) : secs, typeof d === 'function' ? d(z0) : d)) n++; } return n; }
  // everyone left within r slides away from (x, z) (o.d: more for the status: spin, hop)
  const pushOut = (x, z, r, pow = 3, o = {}) => status(x, z, r, 'push', o.t || 0.7, (z0) => { const dx = z0.position.x - x, dz = z0.position.z - z, d = Math.hypot(dx, dz) || 1, k = pow * (1.2 - d / (r + 0.3) * 0.6); return Object.assign({ vx: dx / d * k, vz: dz / d * k }, o.d || {}); }, o);
  // the biggest knot of zombies between rMin and rMax from (x, z), away from the spots in avoid: { x, z, n } or null
  function cluster(x, z, rMin, rMax, avoid = []) { let best = null, bn = 0, seen = 0; for (const o of Zs()) { const P = o.position, d = Math.hypot(P.x - x, P.z - z); if (d < rMin || d > rMax) continue; if (avoid.some((a) => Math.hypot(a.x - P.x, a.z - P.z) < 1.3)) continue; if (++seen > 70 && Math.random() < 0.5) continue; const n = horde.count(P.x, P.z, 1.0); if (n > bn) { bn = n; best = { x: P.x, z: P.z, n, o }; } } return best; }
  // a spot on open ground d0..d1 away from (x, z), on the zombies if there are some
  function spotFrom(x, z, d0, d1, avoid = []) { const c = cluster(x, z, d0, d1, avoid); if (c) return c; for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), d = rnd(d0, d1), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (ground(px, pz)) return { x: px, z: pz, n: 0 }; } return { x, z, n: 0 }; }
  // a straight run from (x, z) along a street (the x or z way) toward the most zombies, up to len long: [start, end]
  function lane(x, z, len, dir) { let best = null, bn = -1; const opts = dir ? [dir] : [[1, 0], [-1, 0], [0, 1], [0, -1]]; for (const [dx, dz] of opts) { let n = 0; for (const o of Zs()) { const ax = o.position.x - x, az = o.position.z - z, along = ax * dx + az * dz, side = Math.abs(ax * dz - az * dx); if (along > 0 && along < len && side < 1.2) n++; } if (n > bn) { bn = n; best = [dx, dz]; } }
    let L = len; for (let s = 0.5; s <= len; s += 0.5) if (!ground(x + best[0] * s, z + best[1] * s)) { L = Math.max(1, s - 0.5); break; } return [{ x, z }, { x: x + best[0] * L, z: z + best[1] * L }]; }
  // the way the craft was heading at (x, z), as a unit [dx, dz] (a rocket's lane)
  const heading = (x, z) => { const c = env.craft && env.craft(); if (!c) return [0, 1]; const dx = x - c.pos.x, dz = z - c.pos.z, d = Math.hypot(dx, dz); return d > 0.3 ? [dx / d, dz / d] : [Math.sin(c.head), Math.cos(c.head)]; };

  // ---- looks ----
  const D = () => Q().detail, nP = (n) => Math.max(1, Math.round(n * D()));
  const spray = (x, y, z, n, c, o = {}) => fx.spray({ x, y, z }, nP(n), Object.assign({ c, pick: true, speed: 5, up: [2, 6], life: 0.8, size: 0.12, grav: 10, shape: 0, stretch: 1 }, o));
  const sparks = (x, y, z, n, c, o = {}) => fx.sparks({ x, y, z }, nP(n), Object.assign({ c, speed: 6, up: 4, life: 0.6 }, o));
  const flash = (x, z, size, c, y = 0.4) => fx.flash({ x, y, z }, size * Q().flash, c);
  const ring = (x, z, r, c, life = 0.45) => fx.shock({ x, y: 0, z }, r, c, life);
  const pool = (x, z, r, c, life = 6, a = 0.6) => fx.pool({ x, z }, r, c, life, a);
  const glow = (x, z, r, c, life = 1, a = 0.5) => fx.glow({ x, z }, r, c, life, a);
  const bits = (x, y, z, n, cols, size = 0.8, sp = 8) => { for (let i = 0; i < nP(n); i++) fx.bit({ x, y, z }, size, cols[i % cols.length], sp); };
  // a comic word that pops up over (x, z) and fades (fill: the burst, ink: the letters)
  const comic = (x, z, w, fill = '#ffe24a', ink = '#ff2a2a', size0 = 1.5, y = 1.7) => { if (lum(ink) < 0.35 && lum(fill) > lum(ink)) { const t = fill; fill = ink; ink = t; } /* dark letters vanish in their dark outline at night: light letters on a dark burst instead */ const size = size0 * WK; if (size0 >= 2) y += 1.2; /* (headline words float above the show's big prop) */ return billOf('c:' + w + fill, () => comicTex(w, fill, ink)).add({ x: x + rnd(-0.3, 0.3), y, z: z + rnd(-0.3, 0.3), rz: rnd(-0.25, 0.25), s: 0, sx: size, sy: size * 0.62, life: 0.95, f(it) { it.s = it.t < 0.18 ? pop(it.t / 0.18) : it.t > 0.75 ? Math.max(0, (0.95 - it.t) / 0.2) : 1; it.y = y + it.t * 0.3; return true; } }); };
  const words = (x, z, list, gap = 0.18, fill, ink) => list.forEach((w, i) => later(i * gap, () => comic(x + rnd(-1.2, 1.2), z + rnd(-1.2, 1.2), w, fill, ink, rnd(1.1, 1.5), rnd(1, 1.6))));
  // a picture standing over the ground facing the camera (the doodle monster, the detective, a giant star or $)
  const picture = (key, x, y0, z, w0, h0, life, o = {}) => { const w = w0 * BK, h = h0 * BK, y = y0 + (BK - 1) * h0 * 0.5; return billOf('p:' + key, () => picTex(key)).add({ x, y, z, s: 0, sx: w, sy: h, life, f(it, dt) { const out = life - it.t; it.s = it.t < 0.25 ? pop(it.t / 0.25) : out < 0.3 ? Math.max(0, out / 0.3) : 1; if (o.spin) it.rz += dt * o.spin; if (o.tick) o.tick(it, dt); return true; } }); };
  const decal = (key, x, z, size, life, ry = rnd(0, 6.28)) => decalOf(key).add({ x, y: 0.125, z, ry, s: size, life, f(it) { const out = life - it.t; if (out < 0.5) it.s = size * Math.max(0, out / 0.5); return true; } });
  // a flare: a ball of light that blooms and fades (size across, life seconds)
  const flare = (x, y, z, size, c, life = 0.5) => flares.add({ x, y, z, s: 0, c, k: 1, life, f(it) { const k = it.t / life; it.s = size * (k < 0.2 ? ease(k / 0.2) : 1); it.k = Math.max(0, 1 - Math.max(0, k - 0.2) / 0.8) * Q().flash; return true; } });
  const env01 = (k, a = 0.15, b = 0.35) => (k < a ? k / a : k > 1 - b ? Math.max(0, (1 - k) / b) : 1);
  // a cloud puff (size across) that swells, rises (rise per second), drifts (dx, dz) and fades. c: a colour or a list
  function cloud(x, y, z, size, c, o = {}) { const life = o.life || 1.6, rise = o.rise == null ? 0.6 : o.rise, grow = o.grow == null ? 0.5 : o.grow, dx = o.dx || 0, dz = o.dz || 0, a0 = o.a == null ? 1 : o.a, dl = o.delay || 0;
    return clouds.add({ x, y, z, s: 0, c: Array.isArray(c) ? pick(c) : c, rz: rnd(-0.4, 0.4), life: life + dl, f(it, dt) { const t = it.t - dl; if (t < 0) { it.s = 0; return true; } const k = t / life; it.s = size * (0.55 + 0.45 * ease(Math.min(1, k * 3)) + grow * k); it.y += rise * dt; it.x += dx * dt; it.z += dz * dt; it.a = a0 * env01(k, 0.1, 0.45); return true; } }); }
  // a mound of cloud: n puffs over radius r, the middle ones higher (a stink cloud, a cream blast, a dust storm)
  function cloudMound(x, z, r, n, c, o = {}) { const h = o.h == null ? 1.2 : o.h, sz = o.size || 1.8; for (let i = 0; i < nP(n); i++) { const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * r, k = 1 - d / (r + 0.01);
    cloud(x + Math.cos(a) * d, (o.y || 0.3) + k * h * rnd(0.5, 1), z + Math.sin(a) * d, sz * rnd(0.7, 1.2) * (0.7 + k * 0.5), c, Object.assign({ delay: (o.delay || 0) + rnd(0, o.spread || 0.25), dx: Math.cos(a) * (o.out == null ? 0.5 : o.out), dz: Math.sin(a) * (o.out == null ? 0.5 : o.out), life: (o.life || 1.8) * rnd(0.8, 1.2) }, o.each || {})); } }
  // a flame h tall standing at (x, z), flickering (c tints it; o.move(it, dt) to carry it)
  function flame(x, z, h, c = 0xffa040, life = 1, o = {}) { const dl = o.delay || 0, w = o.w || 0.55; return flames.add({ x, y: o.y || 0, z, s: 0, sx: w, c, life: life + dl, ph: rnd(0, 9), f(it, dt) { const t = it.t - dl; if (t < 0) { it.s = 0; return true; } const k = t / life; it.s = h * (k < 0.15 ? ease(k / 0.15) : k > 0.7 ? Math.max(0, (1 - k) / 0.3) : 1) * (0.85 + 0.15 * Math.sin(it.t * 18 + it.ph)); it.sx = w * (0.9 + 0.1 * Math.sin(it.t * 13 + it.ph)); it.rz = Math.sin(it.t * 7 + it.ph) * 0.08; if (o.move) o.move(it, dt); return true; } }); }
  // a wall of fire round a ring of radius r
  function fireRing(x, z, r, n, h, life, o = {}) { const m = nP(n); for (let i = 0; i < m; i++) { const a = i / m * 6.283 + rnd(-0.1, 0.1), rr = r + rnd(-0.3, 0.3); flame(x + Math.cos(a) * rr, z + Math.sin(a) * rr, h * rnd(0.7, 1.2), o.c ? (Array.isArray(o.c) ? pick(o.c) : o.c) : pick([0xffa040, 0xff7a2a, 0xffc860]), life * rnd(0.8, 1.1), { delay: (o.delay || 0) + rnd(0, 0.12), w: o.w }); } }
  // a starburst of light (an impact; fw: a firework, a ring of trails that spreads and drops)
  const burst = (x, y, z, size, c, life = 0.5, o = {}) => (o.fw ? fireworks : bursts).add({ x, y, z, s: 0, c, rz: rnd(0, 6.28), life, f(it, dt) { const k = it.t / life; it.s = size * (o.fw ? 0.3 + 0.7 * ease(Math.min(1, k * 2.2)) : ease(Math.min(1, k * 4))); it.a = (o.fw ? (k < 0.5 ? 1 : (1 - k) / 0.5) : 1 - k * k) * (0.4 + 0.6 * Q().flash); it.rz += dt * (o.spin || 0.6); if (o.fall) it.y -= dt * o.fall; return true; } });
  // sparkles: n little stars of light twinkling over radius r, up to h high
  function sparkle(x, y, z, n, r, cols, o = {}) { for (let i = 0; i < nP(n); i++) { const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * r, life = (o.life || 1) * rnd(0.6, 1.2), dl = rnd(0, o.spread || 0.4) + (o.delay || 0), sz = (o.size || 0.5) * rnd(0.6, 1.3), vy = o.rise == null ? 0.4 : o.rise;
    sparkles.add({ x: x + Math.cos(a) * d, y: y + rnd(0, o.h == null ? 1 : o.h), z: z + Math.sin(a) * d, s: 0, c: Array.isArray(cols) ? pick(cols) : cols, life: life + dl, f(it, dt) { const t = it.t - dl; if (t < 0) { it.s = 0; return true; } const k = t / life; it.s = sz * Math.sin(k * Math.PI); it.rz += dt * 3; it.y += vy * dt; return true; } }); } }
  // a splash of water h tall springing up and falling back
  const splash = (x, z, h, c = 0xd8f6ff, life = 0.7, o = {}) => { const dl = o.delay || 0; return splashes.add({ x, y: 0.05, z, s: 0, sx: o.w || 1, c, life: life + dl, f(it) { const t = it.t - dl; if (t < 0) { it.s = 0; return true; } const k = t / life; it.s = h * Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5) * (k > 0.6 ? Math.max(0.3, 1 - (k - 0.6) * 1.5) : 1); it.a = k > 0.55 ? Math.max(0, (1 - k) / 0.45) : 1; return true; } }); };
  // a picture glowing flat on the ground (swirl: a vortex, cracks: glowing fissures, arrows: a pull inward), turning at spin
  const gdecal = (kind, x, z, size, c, life, o = {}) => ({ swirl: swirls, cracks, arrows: arrowsB }[kind]).add({ x, y: o.y || 0.14, z, s: 0, ry: o.ry == null ? rnd(0, 6.28) : o.ry, sx: o.flip ? -1 : 1, c, life, f(it, dt) { const k = it.t / life; it.s = size * (o.grow ? ease(Math.min(1, k / o.grow)) : ease(Math.min(1, k * 6))); it.a = (o.a || 1) * (k > 0.7 ? Math.max(0, (1 - k) / 0.3) : 1) * (o.pulse ? 0.7 + 0.3 * Math.sin(it.t * o.pulse) : 1); it.ry += dt * (o.spin || 0); if (o.tick) o.tick(it, dt); return true; } });
  // a twister h tall, r across the top, spinning; it follows o.at ({ x, z }) if the show moves that
  function twister(x, z, h, r, c, life, o = {}) { const at = o.at || { x, z };
    const make = (k, sp, a) => twisters.add({ x, y: 0, z, s: 1, sx: 0, sy: h * k, sz: 0, c, life, ph: rnd(0, 6), f(it, dt) { const t = it.t / life, g = t < 0.15 ? ease(t / 0.15) : t > 0.8 ? Math.max(0, (1 - t) / 0.2) : 1; it.x = at.x + Math.sin(it.t * 2.3 + it.ph) * 0.15; it.z = at.z + Math.cos(it.t * 1.9 + it.ph) * 0.15; it.sx = it.sz = r * k * g; it.sy = h * k * (0.4 + 0.6 * g); it.ry -= dt * sp; it.rx = Math.sin(it.t * 1.7 + it.ph) * 0.08; it.rz = Math.cos(it.t * 1.3 + it.ph) * 0.08; it.a = a * g; return true; } });
    make(1, 9, 0.85); make(0.72, 13, 1); make(0.45, 17, 1);
    if (o.puff) every(Math.round(life / 0.07), 0.07, () => { if (Math.random() > D()) return; const k = Math.random(), a = rnd(0, 6.28), rr = r * (0.2 + 0.8 * k); cloud(at.x + Math.cos(a) * rr, h * k, at.z + Math.sin(a) * rr, 0.6 + 1.2 * k, Array.isArray(o.puff) ? pick(o.puff) : o.puff, { life: 0.7, rise: 1.5, dx: -Math.sin(a) * 1.5 + Math.cos(a) * 0.3, dz: Math.cos(a) * 1.5 + Math.sin(a) * 0.3, a: 0.75, grow: 0.3 }); });
    return at; }
  // a column of light r across, h tall, springing up (geysers, spotlights, beams)
  const beam = (x, z, r, h, c, life, o = {}) => { const dl = o.delay || 0; return beams.add({ x, y: o.y || 0, z, s: 1, sx: 0, sz: 0, sy: 0, c, life: life + dl, f(it, dt) { const t = it.t - dl; if (t < 0) { it.sx = it.sz = 0; return true; } const k = t / life; it.sx = it.sz = r * 2 * (k > 0.75 ? Math.max(0.05, (1 - k) / 0.25) : 1); it.sy = h * ease(Math.min(1, k * 5)); it.a = (o.a || 1) * (k > 0.75 ? (1 - k) / 0.25 : 1) * (0.8 + 0.2 * Math.sin(it.t * 20)); it.ry += dt * 3; if (o.tick) o.tick(it, dt); return true; } }); };
  // coloured light on the town round (x, z) for life seconds (power: how strong; flicker: fire; at: follows a moving spot)
  function light(x, z, c, power = 1, life = 1, o = {}) { const s = lamps.reduce((a, b) => (a.life - a.t <= b.life - b.t ? a : b)); s.L.color.set(c); s.L.position.set(x, o.y || 2.2, z); s.t = 0; s.life = life; s.p = power; s.fl = o.flicker || 0; s.at = o.at || null; return s; }
  function tickLamps(dt) { for (const s of lamps) { if (s.t >= s.life) { s.L.intensity = 0; continue; } s.t += dt; const k = Math.min(1, s.t / s.life); s.L.intensity = LAMP * s.p * (k < 0.08 ? k / 0.08 : 1 - ease((k - 0.08) / 0.92)) * (s.fl ? 1 - s.fl * Math.random() : 1) * (0.5 + 0.5 * Q().flash); if (s.at) s.L.position.set(s.at.x, 2.2, s.at.z); } }
  // the camera leans in a little on a show's big moment
  const punch = (k = 0.08) => { if (env.punch) env.punch(k * (0.3 + 0.7 * Q().shake)); };
  // the skin's ammo raining down round (x, z): n of them from up high, a puff of dust where each lands
  function rain(name, size, x, z, n, o = {}) { const pts = []; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), d = rnd(o.r0 == null ? 0.8 : o.r0, o.r1 || 3), s = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; pts.push(s);
    later((o.t0 || 0) + i * (o.gap || 0.12), () => toss(name, size, { x: s.x - 2.2, y: o.y0 || 9, z: s.z + 2.2 }, s.x, s.z, o.T || 0.45, 0, (lx, lz) => { cloud(lx, 0.3, lz, 1.1, o.dust || 0xd8d0c8, { life: 0.7, rise: 0.5, a: 0.75 }); if (o.land) o.land(lx, lz, i); if (o.keep !== false) popProp(name, size, lx, lz, o.stay || 0.9, { stand: o.stand }); }, { spin: o.spin == null ? 5 : o.spin, stand: o.stand })); } return pts; }
  // a ring on the ground: grows from r0 to r1 over T (pulse: holds at r1 and throbs, telegraphing where something lands)
  const ringAt = (x, z, r0, r1, T, c, o = {}) => rings.add({ x, y: 0.13, z, s: r0, c, life: T, f(it) { const k = it.t / T; it.s = o.pulse ? r1 * (1 + Math.sin(it.t * 18) * 0.06) : r0 + (r1 - r0) * ease(Math.min(1, k)); it.k = o.fade === false ? 1 : 1 - k * 0.7; return true; } });
  const discAt = (x, z, r, c, life, o = {}) => discs.add({ x, y: o.y || 0.12, z, s: 0, c, life, f(it, dt) { const out = life - it.t; it.s = r * (it.t < 0.2 ? ease(it.t / 0.2) : out < 0.3 ? Math.max(0, out / 0.3) : 1); if (o.tick) o.tick(it, dt); return true; } });
  // a bar from a to b (strings, slashes, lines on the ground). glow: bright, seen through the dark
  const barAt = (a, b, w, c, life, o = {}) => { const L = Math.hypot(b.x - a.x, b.z - a.z) || 0.01; return (o.glow ? glowBars : bars).add({ x: (a.x + b.x) / 2, y: o.y || 0.13, z: (a.z + b.z) / 2, ry: Math.atan2(b.x - a.x, b.z - a.z), sx: w, sy: o.h || 0.03, sz: L, s: 0, c, life, f(it, dt) { const out = life - it.t; it.s = it.t < (o.grow || 0.15) ? ease(it.t / (o.grow || 0.15)) : out < 0.25 ? Math.max(0, out / 0.25) : 1; if (o.tick) o.tick(it, dt); return true; } }); };
  // ice crystals shooting up out of the street: pop up, tremble before the shatter, burst
  function crystal(x, z, h, tilt, delay, life) { const a = Math.random() * 6.28; return crystals.add({ x, y: 0, z, rx: Math.cos(a) * tilt, rz: Math.sin(a) * tilt, ry: Math.random() * 6, s: 0, sy: h, d: delay, life2: life,
    f(it) { const t = it.t - it.d; if (t < 0) { it.s = 0; return true; } if (t > it.life2) return false; it.s = pop(Math.min(1, t / 0.18)); if (it.life2 - t < 0.3) it.rx += (Math.random() - 0.5) * 0.05; return true; } }); }
  function shatterAll(x, z, r) { for (const it of crystals.items) { if (Math.hypot(it.x - x, it.z - z) > r + 0.5) continue; it.life2 = Math.min(it.life2, it.t - it.d); spray(it.x, 0.4 * it.sy, it.z, 5, [0xffffff, 0xbfe8ff, 0x8ac8f0], { speed: 5, life: 0.8, size: 0.1, stretch: 1.2 }); } }

  // everything a show may use
  const K = { env, horde, fx, rnd, pick, ease, pop, PAL, later, every, snd, S, say, jolt, Zs, near: (x, z, r) => near(Zs(), x, z, r), ground, hit, hitOne, status, pushOut, cluster, spotFrom, lane, heading,
    spray, sparks, flash, ring, pool, glow, bits, comic, words, picture, decal, flare, flares, ringAt, cloud, cloudMound, flame, fireRing, burst, sparkle, splash, gdecal, twister, beam, light, punch, rain, clouds, flames, sparkles, twisters, beams, discAt, barAt, crystal, shatterAll, prop, popProp, toss, run,
    batch, state: {}, V: (x, y, z) => new THREE.Vector3(x, y, z), crystals, meteorRock, meteorGlow, shadows, rings, discs, bars, glowBars, columns, cones, domes, tiles, cubes, get clock() { return clock; }, get detail() { return D(); } };

  return {
    // a skin's bomb lands (bomber) or rocket hits (heli); key 'plain' for the craft's own look. Returns true when the show
    // took over the skin's old special (craftSkins.js then skips its own)
    bomb(key, x, z, C) { const f = key && SHOWS.bomber[key]; return f ? f(K, C || {}, x, z) === true : false; },
    rocket(key, p, C) { const f = key && SHOWS.heli[key]; return f ? f(K, C || {}, p.x, p.z, p) === true : false; },
    has: (kind, key) => !!(SHOWS[kind] && SHOWS[kind][key]),
    play(kind, key, ...a) { const f = key && SHOWS[kind] && SHOWS[kind][key]; return f ? f(K, ...a) : false; }, /* (Beam 'Em Up's shows: (K, C, x, z, S)) */
    tick(dt) { clock += dt; for (let i = 0; i < steps.length; i++) { const s = steps[i]; s.t -= dt; if (s.t <= 0) { steps.splice(i--, 1); s.f(); } }
      for (const b of bs) b.tick(dt); tickActs(dt); drawMarks(); tickLamps(dt); },
    clear() { steps = []; K.state = {}; for (const b of bs) b.clear(); for (const a of acts) { scene.remove(a.o); spare.get(a.k).push(a.o); } acts.length = 0; for (const m of [iceBlock, stars, cream, ...icons.values()]) m.count = 0; for (const s of lamps) { s.t = s.life; s.L.intensity = 0; } },
    get busy() { return steps.length; }, get props() { return acts.length; }, K, /* (K: the kit, for the dev test pages) */
  };
}
