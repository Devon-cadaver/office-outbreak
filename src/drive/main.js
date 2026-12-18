/* TEST DRIVE (Dec 15 2026, Sean: "I just want to see what it looks like to drive as one of those cars in the mega city from first or
   third person view and like run over zombies"). A hidden test page, not a game and not on any menu: deadcity.html?drive
   The films' big city (cine/kit.js), one of the games' cars, the Horde Havoc! zombie crowd and a few townsfolk. A camera behind the car
   or at the driver's seat; keys on a PC, one joystick on a touch screen (or a mouse drag). No levels, no prizes, no saves.
   The rules (Sean, Dec 15 2026): zombies come at the car and running them over is how you score; townsfolk get out of the way and
   running one over costs points; stop next to townsfolk and they get in (4 seats); a full car doubles the zombie points; drive them
   to the drop-off for a bonus. It goes on for as long as you like. */
import * as THREE from 'three';
import { makeKit, V, rnd, pick, clamp } from '../cine/kit.js';
import { rollVehicle } from '../car.js';
import { toCell, toWorld, CELL } from '../city.js';
import { isLite } from '../lite.js';
import { unlockAudio, sfx, cineAudio, menuMusic } from '../audio.js';

const COLS = 57, ROWS = 57 /* as big as The Sprawl, the games' biggest town (Sean, Dec 16 2026) */, LITE = isLite(), TOUCH = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
document.title = 'Test Drive - My Little Disaster';
document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;overflow:hidden;background:#0b1416;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-family:system-ui,sans-serif';
const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block'; document.body.appendChild(canvas);
const el = (css, html = '') => { const d = document.createElement('div'); d.style.cssText = css; d.innerHTML = html; document.body.appendChild(d); return d; };

const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LITE, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LITE ? 1 : 1.5));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(64, 1, 0.03, 400);
const K = makeKit(scene, cam, { renderer });
const size = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();

/* ---------- the stage: the films' big city, in daylight ---------- */
/* Halloween for now (Sean, Dec 16 2026): the season's decorations on the buildings, under a dusk sky with the season's purple light */
K.sky([[0, '#1c1240'], [0.42, '#5a3a8e'], [0.56, '#e8843e'], [0.62, '#f0a060'], [1, '#f0a060']]); K.fog(0x6a4a78, 30, 120); K.light({ sky: 0xb088e8, ground: 0x2a1a3a, sun: 0xd0b0ff, hemi: 1.9, sunK: 1.0, at: [-8, 14, 6] }); K.ground(0x4a5a3a, 500, 500, -0.5);
const city = K.town({ cols: COLS, rows: ROWS, seed: 77, loops: 390, season: 'halloween', rows0: [28, 14, 42], cols0: [28, 14, 42] }); if (city.detail && city.detail.sky) city.detail.sky(false, false);
const fx = K.fires();

/* what is solid: the town's own obstacle list (buildings, parked cars, bins...), sorted into the street grid so a look-up is a few boxes */
let grid = new Map(); const gk = (cx, cy) => cx * 1000 + cy;
const wallCell = new Uint8Array(COLS * ROWS);
function regrid() { grid = new Map(); for (const o of city.obstacles) { const c = toCell(o.x, o.z, COLS, ROWS), k = gk(c.cx, c.cy); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(o); } }
regrid(); for (const o of city.obstacles) if (o.hw > 1.2) { const c = toCell(o.x, o.z, COLS, ROWS); if (c.cx >= 0 && c.cx < COLS && c.cy >= 0 && c.cy < ROWS) wallCell[c.cy * COLS + c.cx] = 1; }
const isWall = (cx, cy) => cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS || wallCell[cy * COLS + cx] === 1;
const streets = []; for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) if (!isWall(x, y)) streets.push([x, y]);
/* push a circle out of every solid box near it; returns how hard it hit (the speed lost into the wall) */
function shove(p, r, vel) { let hit = 0; const c = toCell(p.x, p.z, COLS, ROWS);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const l = grid.get(gk(c.cx + dx, c.cy + dy)); if (!l) continue;
    for (const o of l) { const px = clamp(p.x, o.x - o.hw, o.x + o.hw), pz = clamp(p.z, o.z - o.hd, o.z + o.hd); let nx = p.x - px, nz = p.z - pz, d = Math.hypot(nx, nz);
      if (d >= r) continue;
      if (d < 1e-5) { /* the middle is inside the box: out by the nearest side */ const ex = o.hw - Math.abs(p.x - o.x), ez = o.hd - Math.abs(p.z - o.z); if (ex < ez) { nx = Math.sign(p.x - o.x) || 1; nz = 0; d = -ex; } else { nx = 0; nz = Math.sign(p.z - o.z) || 1; d = -ez; } } else { nx /= d; nz /= d; }
      p.x += nx * (r - d); p.z += nz * (r - d);
      if (vel) { const vn = vel.x * nx + vel.z * nz; if (vn < 0) { vel.x -= nx * vn * 1.25; vel.z -= nz * vn * 1.25; hit = Math.max(hit, -vn); } } } }
  return hit; }
const solidAt = (x, z) => { const c = toCell(x, z, COLS, ROWS); return isWall(c.cx, c.cy); };

/* ---------- the car ---------- */
const start = toWorld(28, 28, COLS, ROWS);
const CS = 0.68 /* (0.8 is the games' size: Sean, Dec 16 2026, "the cars need to be a little bit smaller") */, PS = 0.25; /* the sizes the games themselves use for a car and a person (the films use a smaller car and bigger people, which looked wrong from the street: Sean, Dec 15 2026) */
const car = K.car(0xd8423a, V(start.x - 6, 0, start.z + 0.5)); car.scale.setScalar(CS); car.userData.go = 0;
const C = { h: Math.PI / 2, vel: { x: 0, z: 0 }, sf: 0, steer: 0, lean: 0, bump: 0 };
/* the driver's seat (Sean, Dec 15 2026: "it looked like the first person view was in the engine, and the grill from the car in the front was in the way"):
   the car's own model is hidden there and a plain bonnet, dashboard and wheel are shown instead, seen from where the driver's head is */
const carParts = car.children.slice(), cabin = new THREE.Group(); car.add(cabin); cabin.visible = false;
{ const bx = (w, h, d, c, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.rotation.x = rx; cabin.add(m); return m; };
  bx(0.92, 0.06, 0.7, 0xd8423a, 0, 0.6, 0.72, 0.05); bx(0.5, 0.02, 0.6, 0xe85a50, 0, 0.635, 0.72, 0.05); /* the bonnet and the raised strip down its middle */
  bx(0.96, 0.1, 0.12, 0x1a1c22, 0, 0.58, 0.33); /* the dashboard */
  const wh = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 20), new THREE.MeshLambertMaterial({ color: 0x0c0d10 })); wh.position.set(0.22, 0.6, 0.25); wh.rotation.x = -0.5; cabin.add(wh); cabin.userData.wheel = wh; }
const seatView = (on) => { for (const m of carParts) m.visible = !on; cabin.visible = on; };
const input = { gas: 0, brake: 0, left: 0, right: 0, drift: 0, tx: 0, tg: 0, tb: 0 /* the joystick: steering -1 to 1, gas and brake 0 to 1 */ };

/* ---------- the zombies: Horde Havoc!'s crowd, wandering the streets ---------- */
const NZ = LITE ? 200 : 400, FAR = 75 /* the town is far bigger than the crowd: whoever is left this far behind turns up again nearer the car */, horde = K.horde(NZ), zs = horde.all;
const spot = (far) => { for (let i = 0; i < 40; i++) { const [cx, cy] = pick(streets), w = toWorld(cx, cy, COLS, ROWS), x = w.x + rnd(-1, 1), z = w.z + rnd(-1, 1); const d = Math.hypot(x - car.position.x, z - car.position.z); if (d < 60 && (!far || d > 28)) return { x, z, cx, cy }; } const [cx, cy] = pick(streets), w = toWorld(cx, cy, COLS, ROWS); return { x: w.x, z: w.z, cx, cy }; };
const nextCell = (u) => { const opts = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = u.cx + dx, y = u.cy + dy; if (x < 1 || y < 1 || x >= COLS - 1 || y >= ROWS - 1 || isWall(x, y)) continue; opts.push([x, y, x === u.px && y === u.py ? 0.15 : 1]); }
  if (!opts.length) return; let tot = 0; for (const o of opts) tot += o[2]; let r = Math.random() * tot, c = opts[0]; for (const o of opts) { r -= o[2]; if (r <= 0) { c = o; break; } }
  u.px = u.cx; u.py = u.cy; u.cx = c[0]; u.cy = c[1]; const w = toWorld(u.cx, u.cy, COLS, ROWS); u.tx = w.x + rnd(-0.95, 0.95); u.tz = w.z + rnd(-0.95, 0.95); };
function place(o, far) { const s = spot(far), u = o.userData; o.position.set(s.x, 0, s.z); o.rotation.set(0, rnd(0, 6.28), 0); o.scale.setScalar(PS); u.cx = s.cx; u.cy = s.cy; u.px = u.py = -1; u.st = 'walk'; u.v = rnd(0.3, 0.6); u.sp = 0.9; u.wait = 0; nextCell(u); }
for (const o of zs) place(o, false);
/* a few townsfolk on the pavements (the games' own people) */
const folk = []; for (let i = 0; i < (LITE ? 26 : 48); i++) { const p = K.person(undefined, { sp: 1 }); p.userData.folk = true; place(p, false); p.userData.v = rnd(0.45, 0.7); p.userData.cSp = 1; folk.push(p); }
/* the people in the car (4 seats) and where they want to go: a ring on the road under a tall beam of light */
const SEATS = 4, riders = []; let boarding = 0;
const drop = { on: false, x: 0, z: 0, g: K.group() };
{ const gm = new THREE.MeshBasicMaterial({ color: 0x7dff3a, transparent: true, opacity: 0.75, depthWrite: false, fog: false }), bm = new THREE.MeshBasicMaterial({ color: 0x7dff3a, transparent: true, opacity: 0.22, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 8, 40), gm); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 30, 20, 1, true), bm); beam.position.y = 15; drop.g.add(ring, beam); drop.ring = ring; drop.g.visible = false; }
function pickDrop() { let best = null; for (let i = 0; i < 30; i++) { const [cx, cy] = pick(streets), w = toWorld(cx, cy, COLS, ROWS), d = Math.hypot(w.x - car.position.x, w.z - car.position.z); if (d > 24 && d < 50) { best = w; break; } if (!best || d > best.d) best = { x: w.x, z: w.z, d }; }
  drop.on = true; drop.x = best.x; drop.z = best.z; drop.g.position.set(best.x, 0, best.z); drop.g.visible = true; }
/* townsfolk: get out of the car's way, walk to a stopped car and get in */
function folkTick(o, dt, fx0, fz0, sp) { const u = o.userData; if (u.st === 'in') return; if (u.st !== 'walk' && u.st !== 'board') { walker(o, dt, false); return; }
  const dx = o.position.x - car.position.x, dz = o.position.z - car.position.z, d = Math.hypot(dx, dz) || 1;
  if (u.st === 'board') { if (d > 3.4 || sp > 1.2) { u.st = 'walk'; u.cSp = 1; boarding--; return; }
    if (d < 0.55) { u.st = 'in'; boarding--; riders.push(o); o.scale.setScalar(0.001); o.position.y = -5; pop('🧍 ' + riders.length + ' / ' + SEATS + (riders.length === SEATS ? '  FULL: ZOMBIES x2' : ''), V(car.position.x, 1.1, car.position.z), '#9affe8'); try { sfx.pickup(); } catch (e) { console.warn('test drive sound', e); } if (!drop.on) pickDrop(); return; }
    o.position.x -= dx / d * 1.3 * dt; o.position.z -= dz / d * 1.3 * dt; o.rotation.y = Math.atan2(-dx, -dz); u.cSp = 1.4; return; }
  if (sp < 0.5 && d < 2.3 && riders.length + boarding < SEATS && !(u.noRide > K.t)) { u.st = 'board'; boarding++; return; }
  if (sp > 1.4 && d < 4.2) { /* the car is coming: off to the side of its path, running */ const ahead = dx * fx0 + dz * fz0, side = dx * fz0 - dz * fx0; if (ahead > -0.6 && Math.abs(side) < 1.5) { const sg = side >= 0 ? 1 : -1, nx = o.position.x + fz0 * sg * 2.4 * dt, nz = o.position.z - fx0 * sg * 2.4 * dt; if (!solidAt(nx + fz0 * sg * 0.3, nz - fx0 * sg * 0.3)) { o.position.x = nx; o.position.z = nz; o.rotation.y = Math.atan2(fz0 * sg, -fx0 * sg); u.cSp = 1.6; u.panic = true; return; } } }
  if (u.panic) { u.panic = false; u.cSp = 1; }
  walker(o, dt, false); }
/* at the drop-off, stopped: everyone gets out and walks away */
function deliver() { const n = riders.length, pts = 100 * n + (n === SEATS ? 200 : 0); score += pts; pop('DROPPED OFF ' + n + '  +' + pts, V(car.position.x, 1.2, car.position.z), '#7dff3a'); try { sfx.coin(); } catch (e) { console.warn('test drive sound', e); }
  riders.forEach((o, i) => { const u = o.userData, a = i / n * 6.28, c = toCell(drop.x, drop.z, COLS, ROWS); o.position.set(car.position.x + Math.cos(a) * 0.9, 0, car.position.z + Math.sin(a) * 0.9); o.scale.setScalar(PS); u.st = 'walk'; u.cSp = 1; u.noRide = K.t + 10; /* (they have just arrived: no getting straight back in) */ u.cx = c.cx; u.cy = c.cy; u.px = u.py = -1; nextCell(u); });
  riders.length = 0; drop.on = false; drop.g.visible = false; }

/* ---------- the screen: slim strips at the edges ---------- */
const hud = el('position:fixed;left:10px;top:calc(8px + env(safe-area-inset-top,0px));color:#fff;font-weight:900;font-size:15px;text-shadow:0 1px 3px #000;pointer-events:none;line-height:1.25');
const tip = el('position:fixed;left:50%;bottom:calc(8px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);color:#fff;font-weight:800;font-size:12px;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap;opacity:.85', TOUCH ? 'Drag anywhere to drive. Stop by people to pick them up' : 'W A S D or arrows, C for the camera. Stop by people to pick them up');
const way = el('position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top,0px));transform:translateX(-50%);display:none;align-items:center;gap:6px;color:#7dff3a;font-weight:900;font-size:14px;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap', '<span id="wayA" style="display:inline-block;font-size:22px;line-height:1">▲</span><span id="wayT"></span>'), wayA = way.querySelector('#wayA'), wayT = way.querySelector('#wayT');
const btn = (txt, css) => { const b = document.createElement('button'); b.textContent = txt; b.style.cssText = 'position:fixed;margin:0;padding:0;border-radius:50%;font-weight:900;color:#1a0f2e;border:3px solid #5a2f80;touch-action:none;-webkit-user-select:none;user-select:none;' + css; document.body.appendChild(b); return b; };
const camB = btn('🎥', 'right:10px;top:calc(8px + env(safe-area-inset-top,0px));width:46px;height:46px;border-radius:12px;background:#7dff3a;font-size:20px');
/* the mini map, bottom left (Sean, Dec 16 2026: "so you know where civilians are compared to zombies"): the streets round the car, the way the car faces at the top. Zombies red, townsfolk blue-green, the drop-off a green ring (held at the rim when it is further off) */
const MAP = 132, MAPR = 38 /* how far it sees, each way */, mapC = document.createElement('canvas'); { const q = Math.min(2, devicePixelRatio || 1); mapC.width = mapC.height = MAP * q; mapC.style.cssText = 'position:fixed;left:calc(8px + env(safe-area-inset-left,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));width:' + MAP + 'px;height:' + MAP + 'px;border-radius:50%;border:2px solid #b05cff;box-shadow:0 0 10px #b05cff88;pointer-events:none;opacity:.92'; document.body.appendChild(mapC); }
const mapG = mapC.getContext('2d'); let mapT = 0;
function drawMap(fx0, fz0) { if (K.t < mapT) return; mapT = K.t + (LITE ? 0.16 : 0.08); const g = mapG, W = mapC.width, h = W / 2, s = h / MAPR, px = car.position.x, pz = car.position.z;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1a0f2e'; g.fillRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(h, h, h, 0, 6.2832); g.clip();
  /* world to map: across the screen is the car's right, up the screen is ahead of it */
  g.setTransform(-fz0 * s, -fx0 * s, fx0 * s, -fz0 * s, h - (-fz0 * px + fx0 * pz) * s, h - (-fx0 * px - fz0 * pz) * s);
  g.fillStyle = '#4a3470'; const c = toCell(px, pz, COLS, ROWS), n = Math.ceil(MAPR * 1.42 / CELL);
  for (let y = c.cy - n; y <= c.cy + n; y++) for (let x = c.cx - n; x <= c.cx + n; x++) { if (x < 0 || y < 0 || x >= COLS || y >= ROWS || !wallCell[y * COLS + x]) continue; const w = toWorld(x, y, COLS, ROWS); g.fillRect(w.x - CELL / 2 + 0.2, w.z - CELL / 2 + 0.2, CELL - 0.4, CELL - 0.4); }
  const dot = (o, r) => { const dx = o.position.x - px, dz = o.position.z - pz; if (dx * dx + dz * dz > MAPR * MAPR) return; g.beginPath(); g.arc(o.position.x, o.position.z, r, 0, 6.2832); g.fill(); };
  g.fillStyle = '#ff4a3a'; for (const o of zs) { const st = o.userData.st; if (st === 'walk' || st === 'rise') dot(o, 0.8); }
  g.fillStyle = '#7df9ff'; for (const o of folk) { const st = o.userData.st; if (st === 'walk' || st === 'board') dot(o, 1.25); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (drop.on) { let mx = (-fz0 * (drop.x - px) + fx0 * (drop.z - pz)) * s, my = (-fx0 * (drop.x - px) - fz0 * (drop.z - pz)) * s; const d = Math.hypot(mx, my), lim = h - 7 * W / MAP; if (d > lim) { mx *= lim / d; my *= lim / d; } g.strokeStyle = '#7dff3a'; g.lineWidth = 2.5 * W / MAP; g.beginPath(); g.arc(h + mx, h + my, 5 * W / MAP, 0, 6.2832); g.stroke(); }
  /* the car: an arrow in the middle, pointing up */
  const a = 6 * W / MAP; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(h, h - a); g.lineTo(h + a * 0.7, h + a * 0.8); g.lineTo(h, h + a * 0.35); g.lineTo(h - a * 0.7, h + a * 0.8); g.closePath(); g.fill(); g.restore(); }
let mode = 0; /* 0: behind the car, 1: the driver's seat */
const flip = () => { mode = 1 - mode; snap = true; seatView(mode === 1); }; camB.addEventListener('click', flip);
/* touch: ONE joystick, anywhere on the screen (Sean, Dec 15 2026: "instead of there being like a gas and brake and reverse, just using a joystick. So forward and to the left will drive you forward to the left"). Up is gas, down is brake and then reverse, sideways steers; how far you push is how hard */
let stick = null;
{ const R = 62, ring = el('position:fixed;width:' + R * 2 + 'px;height:' + R * 2 + 'px;border-radius:50%;background:#ffffff1a;border:2px solid #ffffff66;transform:translate(-50%,-50%);display:none;pointer-events:none'), knob = el('position:fixed;width:54px;height:54px;border-radius:50%;background:#9affe8cc;transform:translate(-50%,-50%);display:none;pointer-events:none');
  const put = (e) => { let dx = (e.clientX - stick.x) / R, dy = (e.clientY - stick.y) / R; const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; } const dead = (v) => Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; input.tx = dead(dx); const y = dead(dy); input.tg = Math.max(0, -y); input.tb = Math.max(0, y); knob.style.left = stick.x + dx * R + 'px'; knob.style.top = stick.y + dy * R + 'px'; };
  canvas.addEventListener('pointerdown', (e) => { wake(); if (stick) return; stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* (an old browser: the drag still works while the finger stays on the picture) */ } ring.style.display = knob.style.display = 'block'; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; put(e); });
  canvas.addEventListener('pointermove', (e) => { if (stick && e.pointerId === stick.id) put(e); });
  const up = (e) => { if (!stick || e.pointerId !== stick.id) return; stick = null; input.tx = input.tg = input.tb = 0; ring.style.display = knob.style.display = 'none'; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); }
const KEYS = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'drift' };
addEventListener('keydown', (e) => { wake(); if (e.code === 'KeyC' && !e.repeat) flip(); const k = KEYS[e.code]; if (k) { input[k] = 1; e.preventDefault(); } });
addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) input[k] = 0; });
addEventListener('blur', () => { for (const k of ['gas', 'brake', 'left', 'right', 'drift']) input[k] = 0; });

/* ---------- sound: the radio, a simple engine note, the games' own splat and thud ---------- */
let eng = null, woke = false, splatT = 0;
function wake() { if (woke) return; woke = true; try { unlockAudio(); menuMusic(); const A = cineAudio(); if (A) { const o = A.ctx.createOscillator(), o2 = A.ctx.createOscillator(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(A.out); o.start(); o2.start(); eng = { o, o2, f, g, ctx: A.ctx, k: A.sfxK }; } } catch (e) { console.warn('test drive sound', e); } }
/* a start screen (Sean, Dec 17 2026: "sound effects don't start making sound until you click. If you use the joystick, no sounds ever start"): phones and tablets only let a page start its sound after a TAP, and a joystick drag is not one, so the first touch is made a tap */
{ const st = document.createElement('div'); st.style.cssText = 'position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#0c0618b8;color:#fff;font:900 34px system-ui,sans-serif;text-align:center;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation'; st.innerHTML = '<div style="letter-spacing:2px;text-shadow:0 0 18px #b05cff">TEST DRIVE</div><div style="font-size:20px;color:#7dff3a">TAP TO START</div>'; document.body.appendChild(st); st.addEventListener('click', () => { wake(); st.remove(); }); }

/* ---------- once a frame ---------- */
let frameN = 0, score = 0, hits = 0, combo = 0, comboT = 0, snap = true, last = 0, fps = 60, shake = 0;
const camP = V(), camL = V(), tP = V(), tL = V(), tmp = V();
const pops = [];
function pop(txt, at, col = '#ffe27a') { const d = el('position:fixed;left:0;top:0;font-weight:900;font-size:16px;color:' + col + ';text-shadow:0 2px 4px #000;pointer-events:none;white-space:nowrap', txt); pops.push({ d, at: at.clone(), t: 0 }); }
function launch(o, fwdX, fwdZ, sp) { const u = o.userData; u.st = 'fly'; const side = rnd(-0.5, 0.5); u.vx = C.vel.x * 0.95 + -fwdZ * side * sp * 0.3; u.vz = C.vel.z * 0.95 + fwdX * side * sp * 0.3; u.vy = 2.2 + sp * 0.55 + rnd(0, 1.2); u.rx = rnd(-9, 9); u.rz = rnd(-9, 9); u.sp = 0; if (u.folk) u.cSp = 0; }
function hitCheck(o, fx0, fz0, sp, dt) { const u = o.userData, dx = o.position.x - car.position.x, dz = o.position.z - car.position.z; if (Math.abs(dx) > 1.5 || Math.abs(dz) > 1.5) return;
  const lz = dx * fx0 + dz * fz0, lx = dx * fz0 - dz * fx0; if (Math.abs(lx) > 0.43 || Math.abs(lz) > 0.77) return;
  if (sp > 1.3) { launch(o, fx0, fz0, sp); C.sf *= 0.985; shake = Math.max(shake, 0.02 + sp * 0.004); const at = V(o.position.x, 0.5, o.position.z);
    if (u.folk) { score = Math.max(0, score - 50); combo = 0; pop('OOPS -50', at, '#ff6a5a'); } else { hits++; combo = comboT > 0 ? combo + 1 : 1; comboT = 1.6; const pts = 10 * Math.min(combo, 10) * (riders.length === SEATS ? 2 : 1); score += pts; pop('+' + pts + (combo > 1 ? '  x' + combo : ''), at); fx.pool(o.position, rnd(0.25, 0.45), 0x4a8a2a, 9, 0.55); }
    fx.puff('dust', { x: o.position.x, y: 0.2, z: o.position.z }, 0.5); if (K.t - splatT > 0.07) { splatT = K.t; try { sfx.splat(); } catch (e) { console.warn('test drive sound', e); } } }
  else { /* too slow to send them flying: they are pushed aside */ const s = Math.sign(lx) || 1; o.position.x += fz0 * s * dt * 1.5; o.position.z += -fx0 * s * dt * 1.5; } }
function walker(o, dt, chase) { const u = o.userData;
  if (u.st === 'fly') { u.vy -= 13 * dt; o.position.x += u.vx * dt; o.position.y += u.vy * dt; o.position.z += u.vz * dt; o.rotation.x += u.rx * dt; o.rotation.z += u.rz * dt;
    if (solidAt(o.position.x, o.position.z) && o.position.y < 2.2) { /* off a wall */ o.position.x -= u.vx * dt; o.position.z -= u.vz * dt; u.vx *= -0.35; u.vz *= -0.35; }
    if (o.position.y <= 0.06 && u.vy < 0) { if (u.vy < -3 && !u.b) { u.b = 1; u.vy *= -0.3; u.vx *= 0.5; u.vz *= 0.5; o.position.y = 0.07; } else { u.st = 'down'; u.b = 0; u.wait = rnd(3.5, 6); o.position.y = 0.06; o.rotation.set(Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1), o.rotation.y, 0); } } return; }
  if (u.st === 'down') { u.wait -= dt; if (u.wait < 0.6) o.scale.setScalar(Math.max(0.001, PS * u.wait / 0.6)); if (u.wait <= 0) { place(o, true); if (u.folk) u.cSp = 1; u.st = 'rise'; u.wait = 0; o.scale.setScalar(0.001); } return; }
  if (u.st === 'rise') { u.wait += dt; o.scale.setScalar(PS * Math.min(1, u.wait / 0.5)); if (u.wait >= 0.5) u.st = 'walk'; }
  let gx = u.tx - o.position.x, gz = u.tz - o.position.z, d = Math.hypot(gx, gz), v = u.v;
  if (chase) { const cx = car.position.x - o.position.x, cz = car.position.z - o.position.z, cd = Math.hypot(cx, cz); if (cd < 10 && cd > 0.3) { const nx = o.position.x + cx / cd * 0.4, nz = o.position.z + cz / cd * 0.4; if (!solidAt(nx, nz)) { gx = cx; gz = cz; d = cd; v = u.v * 2.2; u.hunt = true; } } else if (u.hunt) { /* lost it: back to wandering from where it stands */ u.hunt = false; const c = toCell(o.position.x, o.position.z, COLS, ROWS); if (!isWall(c.cx, c.cy)) { u.cx = c.cx; u.cy = c.cy; u.px = u.py = -1; nextCell(u); } } }
  else if (d < 0.15) { nextCell(u); return; }
  if (d < 0.15) { nextCell(u); return; }
  o.position.x += gx / d * v * dt; o.position.z += gz / d * v * dt; let a = Math.atan2(gx, gz) - o.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); o.rotation.y += a * Math.min(1, dt * 6); u.phase = (u.phase || 0) + dt * (4 + v * 6); }

function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; fps += (1 / Math.max(dt, 0.001) - fps) * 0.05;
  /* the car: a simple arcade model. Speed along the nose, a slide across it that the tyres kill (slowly, with DRIFT held) */
  const steer = clamp(input.left - input.right + -input.tx, -1, 1), gas = Math.max(input.gas, input.tg), brake = Math.max(input.brake, input.tb); C.steer += (steer - C.steer) * Math.min(1, dt * 9);
  let fwdX = Math.sin(C.h), fwdZ = Math.cos(C.h); let sf = C.vel.x * fwdX + C.vel.z * fwdZ, sl = C.vel.x * fwdZ - C.vel.z * fwdX;
  const TOP = 6.2; if (gas && sf < TOP * gas) sf += (sf < 0 ? 10 : 4.6) * gas * dt; if (brake && sf > -2.4 * brake) sf -= (sf > 0.2 ? 11 : 3.2) * brake * dt; if (!gas && !brake) sf *= Math.exp(-0.7 * dt);
  sf = clamp(sf, -2.4, TOP) * Math.exp(-0.08 * dt); sl *= Math.exp(-(input.drift ? 1.3 : 7) * dt);
  C.h += C.steer * (input.drift ? 2.6 : 1.9) * dt * clamp(sf / 2, -1, 1); fwdX = Math.sin(C.h); fwdZ = Math.cos(C.h);
  C.vel.x = fwdX * sf + fwdZ * sl; C.vel.z = fwdZ * sf - fwdX * sl; C.sf = sf;
  const p = car.position; p.x += C.vel.x * dt; p.z += C.vel.z * dt; const sp = Math.hypot(C.vel.x, C.vel.z);
  if (sp > 2 && city.knock(p.x + fwdX * 0.7, p.z + fwdZ * 0.7, 0.85, C.vel.x / sp, C.vel.z / sp)) { regrid(); shake = Math.max(shake, 0.05); C.vel.x *= 0.85; C.vel.z *= 0.85; try { sfx.crunch(); } catch (e) { console.warn('test drive sound', e); } } /* bins, lamp posts and parked cars go flying */
  const hit = Math.max(shove({ get x() { return p.x; }, set x(v) { p.x = v; }, get z() { return p.z; }, set z(v) { p.z = v; } }, 0.43, C.vel), 0);
  if (hit > 1.5) { shake = Math.max(shake, Math.min(0.12, hit * 0.015)); C.bump = 0.25; try { sfx.crunch(); } catch (e) { console.warn('test drive sound', e); } fx.puff('dust', { x: p.x + fwdX * 0.4, y: 0.25, z: p.z + fwdZ * 0.4 }, 0.6); }
  const lim = [COLS * CELL / 2 + 5, ROWS * CELL / 2 + 5]; p.x = clamp(p.x, -lim[0], lim[0]); p.z = clamp(p.z, -lim[1], lim[1]);
  car.rotation.y = C.h; C.lean += ((-C.steer * sf * 0.018 - sl * 0.05) - C.lean) * Math.min(1, dt * 8); car.rotation.z = clamp(C.lean, -0.22, 0.22); C.bump = Math.max(0, C.bump - dt); car.rotation.x = -C.bump * 0.2;
  rollVehicle(car, sf * dt / CS);
  /* everyone on the streets */
  comboT -= dt; frameN++;
  for (let i = 0; i < zs.length; i++) { const o = zs[i], u = o.userData; walker(o, dt, true); if (u.st === 'walk' || u.st === 'rise') hitCheck(o, fwdX, fwdZ, sp, dt); if ((i + frameN) % 45 === 0 && u.st === 'walk' && Math.hypot(o.position.x - p.x, o.position.z - p.z) > FAR) place(o, true); }
  for (let i = 0; i < folk.length; i++) { const o = folk[i]; folkTick(o, dt, fwdX, fwdZ, sp); if (o.userData.st === 'walk') { hitCheck(o, fwdX, fwdZ, sp, dt); if ((i + frameN) % 45 === 0 && o.userData.st === 'walk' && Math.hypot(o.position.x - p.x, o.position.z - p.z) > FAR) { const v = o.userData.v; place(o, true); o.userData.v = v; } } }
  drawMap(fwdX, fwdZ);
  if (drop.on) { const dd = Math.hypot(drop.x - p.x, drop.z - p.z); drop.ring.scale.setScalar(1 + Math.sin(K.t * 4) * 0.06); if (dd < 1.7 && sp < 0.8 && riders.length) deliver();
    else { const ddx = drop.x - p.x, ddz = drop.z - p.z; way.style.display = 'flex'; wayA.style.transform = 'rotate(' + Math.atan2(ddx * -fwdZ + ddz * fwdX, ddx * fwdX + ddz * fwdZ) + 'rad)'; wayT.textContent = 'DROP-OFF ' + Math.round(dd * 3) + ' m' + (dd < 1.7 ? ': STOP' : ''); } }
  if (!drop.on) way.style.display = 'none';
  K.tick(dt, K.t + dt); p.y = 0; horde.sync();
  /* the camera */
  if (mode === 0) { let d = 3.4; for (; d > 1.4; d -= 0.5) if (!solidAt(p.x - fwdX * d, p.z - fwdZ * d)) break; tP.set(p.x - fwdX * d, 0.75 + d * 0.2, p.z - fwdZ * d); tL.set(p.x + fwdX * 2.6, 0.7, p.z + fwdZ * 2.6); cam.fov += (58 + sp * 2 - cam.fov) * Math.min(1, dt * 3); }
  else { /* (the driver's head: on the driver's side, behind the dashboard) */ tP.set(p.x + fwdX * 0.02 * CS + fwdZ * 0.22 * CS, 0.86 * CS, p.z + fwdZ * 0.02 * CS - fwdX * 0.22 * CS); tL.set(tP.x + fwdX * 6, 0.86 * CS - 0.5, tP.z + fwdZ * 6); cabin.userData.wheel.rotation.z = -C.steer * 1.4; cam.fov += (72 + sp * 1.6 - cam.fov) * Math.min(1, dt * 3); }
  const k = snap || mode === 1 ? 1 : 1 - Math.exp(-7 * dt); camP.lerp(tP, k); camL.lerp(tL, snap || mode === 1 ? 1 : 1 - Math.exp(-12 * dt)); snap = false;
  shake = Math.max(0, shake - dt * 0.25); cam.position.copy(camP); if (shake > 0.001) { cam.position.x += rnd(-1, 1) * shake; cam.position.y += rnd(-1, 1) * shake; }
  cam.up.set(0, 1, 0); cam.lookAt(camL); if (mode === 1) cam.rotateZ(-car.rotation.z * 0.6); cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  /* the engine note and the words on screen */
  if (eng) { const t = eng.ctx.currentTime, hz = 46 + Math.abs(sf) * 11 + gas * 8; eng.o.frequency.setTargetAtTime(hz, t, 0.06); eng.o2.frequency.setTargetAtTime(hz * 0.5, t, 0.06); eng.f.frequency.setTargetAtTime(260 + Math.abs(sf) * 60, t, 0.1); eng.g.gain.setTargetAtTime(0.035 * eng.k * (0.5 + Math.min(1, Math.abs(sf) / 6)), t, 0.1); }
  hud.innerHTML = '🧟 ' + hits + ' &nbsp; ⭐ ' + score + '<br><span style="font-size:12px;opacity:.85">' + Math.round(Math.abs(sf) * 7) + ' mph &nbsp; ' + (mode ? 'DRIVER SEAT' : 'CHASE CAM') + ' &nbsp; 🧍 ' + riders.length + ' / ' + SEATS + (riders.length === SEATS ? ' &nbsp; ZOMBIES x2' : '') + '</span>';
  for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt; if (q.t > 0.9) { q.d.remove(); pops.splice(i, 1); continue; } tmp.copy(q.at); tmp.y += q.t * 0.8; tmp.project(cam); if (tmp.z > 1) { q.d.style.display = 'none'; continue; } q.d.style.display = ''; q.d.style.transform = 'translate(' + ((tmp.x * 0.5 + 0.5) * innerWidth - 20) + 'px,' + ((-tmp.y * 0.5 + 0.5) * innerHeight) + 'px)'; q.d.style.opacity = String(1 - q.t / 0.9); }
  if (tip && K.t > 12) tip.style.opacity = '0'; }
requestAnimationFrame(frame);
/* for the test scripts */
window.__drive = { input, car, C, K, city, zs, folk, get mode() { return mode; }, set mode(v) { mode = v ? 1 : 0; snap = true; seatView(mode === 1); }, riders, drop, get boarding() { return boarding; }, get score() { return score; }, get hits() { return hits; }, get fps() { return fps; }, streets: streets.length };
