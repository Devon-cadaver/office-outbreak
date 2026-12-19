// HORDE HAVOC!: you start as one zombie (Patient Zero) and bite a whole town into a horde.
// Stage 1 of Sean's brief (HORDE-DESIGN.md section 20, steps 1 to 5): one zombie you steer, townsfolk who turn and
// join, a horde of individuals that follows, hand-over when the leader falls, and horde-size limits on what can be
// wrecked (5 cars, 10 houses, 20 shops, 30 big buildings and big targets). A few police are in only so that zombies
// can fall; the real army (Blob Unleashed! and Beam 'Em Up! enemy types) comes at step 11.
// The town is Beam 'Em Up!'s copy of the Tornado Time! town (src/ufo/town.js); nothing in the other games is changed.
import * as THREE from 'three';
import { camFx } from '../camfx/index.js';
import { onAway } from '../away.js';
import { toWorld, toCell, CELL } from '../city.js';
import { makeCharacter, animateWalk } from '../poster/characters.js';
import { makeCar } from '../car.js';
import { createTwisters } from '../tornado.js';
import { createFires } from '../fire.js';
import { unlockAudio, setMusicDuck, setSfxPaused, sfx as gs, setSfxTrim, stopMusic, playSongs, isMuted, firstSong, soundToggle, skipSongBtn, gameMusic, SONGS_ALL, soundsMenu, readySfx, setHorde, crowdHit, keepAwake } from '../audio.js';
import { skinnedCarArgs, addCoins, getOwned, CAR_SKINS, grantSkin, equipWon, hhAll, hhSet } from '../skins.js';
import { LOST, goChance } from '../chests.js';
import { showPrizes } from '../prizes.js';
import { showHowTo, clearTips } from '../howto.js';
import { markWon, levelKey, bestKey, quickLevel, saveLast } from '../progress.js';
import { playerButton } from '../player.js';
import { radioButton } from '../radioBox.js';
import { eraPicker, isFuture, isPast, hoverize, buildWagon } from '../era.js';
import { HORDE_SKINS, HORDE_IDS } from '../hordeSkinData.js'
import { forceSeason, seasonChoice, seasonPicker } from '../season.js';
import { stampVersion } from '../version.js';
import { initFullscreen } from '../fullscreen.js';
import { MODE, funInit, buzz, bossBar, comboHud, roundK, diffPicker, starTag, awardStars, roundLost, dailyLevel, dailyWon, streakLevel, streakEnd, streakLine, makeWaves, endlessOver } from '../fun.js';
import { makeRebuilder } from '../rebuild.js';
import { frameGate, graphicsBtn, isLite } from '../lite.js';
import { autoResolution, mergeParts } from '../perf.js';
import { buildTown, POI } from '../ufo/town.js';
import { endCard, endClear } from '../endFx.js';
import { endingArm } from '../cine/ending.js';
import { sweeper } from '../sweep.js';
import { goalBtn } from '../goalBtn.js';
import { createCrowd } from '../crowd.js';
import { hordeBody, hordeFigure, patchCrowdShader } from '../hordeSkins.js';
import { xBody, xFig, xRound, HX } from '../hordeX/index.js'; /* (Havoc's own 50 zombie collections: their shapes are only in Havoc and the shop) */
import { HX_STD } from '../hordeX/data.js';
import * as ACH from '../hordeX/ach.js'; /* (the 10 secret collections' achievements) */
import { hxFx } from '../hordeX/fx.js'; /* (the collections' walk personalities, turning effects, sounds and horde moments: cosmetic only) */
import { figureGeo } from '../figure2.js';
import { createArmy } from '../ufo/army.js';
import { createFoes } from '../blob/foes.js';
import { createTraffic, laneOff, wreck, wreckTick } from '../vehicleHits.js';
import { skyKnock, blastTop } from '../skyCars.js';
import { nukeBlast } from '../nuke.js';
import { makeBomber, makeHeli } from '../air/craft.js';

const $ = (id) => document.getElementById(id), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
const { min, max, hypot, sin, cos, atan2, abs, round, floor, sqrt, PI } = Math;
const canvas = $('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const CF = camFx(renderer); /* the camera and the cinematic effects (camfx) */
renderer.debug.checkShaderErrors = false; const perfTick = autoResolution(renderer, 1.6);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1c2a1c); scene.fog = new THREE.Fog(0x1c2a1c, 60, 120);
const SWEEP = sweeper(scene); /* (frees what each round takes out of the scene: see sweep.js) */
const hemi = new THREE.HemisphereLight(0xcfe8c8, 0x2a3a2a, 1.7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 0.9); sun.position.set(-6, 10, 8); scene.add(sun);
const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 440), CAM_D = 120, YAW = PI / 4, ELEV = 0.72;
const isoDir = V3(sin(YAW) * cos(ELEV), sin(ELEV), cos(YAW) * cos(ELEV)).normalize();
const fx = createFires(scene), twisters = createTwisters(scene); twisters.setFx(fx); const XF = hxFx(fx);
const crowd = createCrowd(scene, 640);
let shake = 0, flashT = 0; const jolt = (v) => { shake = max(shake, v); buzz(v); }; funInit('hh');
const flashEl = document.createElement('div'); flashEl.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none;z-index:5;background:#d8ffd0'; document.body.appendChild(flashEl);
ACH.devTaps(stampVersion($('taStart'))); ACH.migrate();
const disposeTree = (root) => { if (root) root.traverse((m) => { if (m.geometry && !m.isSprite) m.geometry.dispose(); }); };
/* (Dec 15 2026, Sean: "when there's 500 zombies, I'm hearing a lot of weird noises... if they're all hitting something and it's really loud, it's very distracting") the bigger the horde, the fewer of the repeating fight noises are let through (the same noise no sooner than 0.1 s apart with a few zombies, 0.45 s with 500; 7 noises a second in all, down to 3), and all effects a little quieter (down to 70%). The noises that tell you something (a power, an alarm, a roar, a wave) always play */
const SAY_ALWAYS = { power: 1, alarm: 1, roar: 1, wave: 1, ping: 1, caught: 1, neenaw: 1, static: 1 }, sayAt = {}; let sayBud = 3, sayBudAt = 0;
const sayOk = (name) => { if (SAY_ALWAYS[name]) return true; let k = 0; try { k = Math.min(1, horde.length / 500); } catch { k = 0; } const now = performance.now() / 1000; sayBud = Math.min(3, sayBud + (now - sayBudAt) * (7 - 4 * k)); sayBudAt = now; if (now - (sayAt[name] || -9) < 0.1 + 0.35 * k || sayBud < 1) return false; sayBud -= 1; sayAt[name] = now; return true; };
const say = (name, ...a) => { try { if (gs[name] && sayOk(name)) gs[name](...a); } catch { /* a missing sound never stops the game */ } };

// ---------- tuning ----------
const LEVELS = [
  { name: 'Small Town', size: 21, time: 480, pois: 5 },
  { name: 'Suburbs', size: 27, time: 540, pois: 6 },
  { name: 'Downtown', size: 33, time: 600, pois: 7 },
  { name: 'Metro', size: 39, time: 660, pois: 8 },
  { name: 'Megacity', size: 47, time: 740, pois: 10 },
  { name: 'The Sprawl', size: 57, time: 840, pois: 10 },
]; /* (Dec 13 2026, Sean: every level gets twice the time it had) */
/* how hard the town fights back. Level 2 was a wall (Sean, Dec 13 2026: "too hard altogether"): its police, army and air raids now come on
   much as level 1's do, and the levels after carry on from there as before */
const lvT = () => (level === 2 ? 1.3 : level);
// how many living zombies it takes before the horde can wreck each kind of thing (the brief, section 3)
const NEED = { car: 5, house: 10, shop: 20, big: 30, poi: 30 };
// zombie-seconds of pounding each takes, points, and how many people pour out when it falls
const KIND = { car: { hp: 5, pts: 150, out: [1, 2], name: 'CAR' }, house: { hp: 34, pts: 300, out: [3, 5], name: 'HOUSE' }, shop: { hp: 95, pts: 700, out: [6, 8], name: 'SHOP' }, big: { hp: 200, pts: 1500, out: [9, 12], name: 'BIG BUILDING' }, poi: { hp: 290, pts: 0, out: [10, 14], name: 'BIG TARGET' } };
const Z_NAMES = ['PATIENT ZERO', 'THE OUTBREAK', 'THE EPIDEMIC', 'THE PANDEMIC', 'THE APOCALYPSE'];
const Z_SPEED = [1.25, 1.6, 2.0, 2.45, 2.9];   // how fast the horde walks at Z1 to Z5
const NOTICE = [1.7, 2.4, 3.2, 4.0, 5.0];      // how close a zombie gets before townsfolk notice, Z1 to Z5
const zLevel = (n) => (n >= 40 ? 5 : n >= 30 ? 4 : n >= 20 ? 3 : n >= 10 ? 2 : 1);
const HORDE_MAX = 400; const CIV = { walk: 0.8, run: 1.65, tired: 1.05 }, ZHP = 2, PEOPLE_MAX = 320;
let level = 1, noSave = false, memOpen = 0, reserve = 0, wear = null;
/* wear: the pause menu's skin for this round only (null: your zombies, as set in the Skin Shop: skins.js hhSet) */ const L = () => LEVELS[level - 1], CAP = isLite() ? 200 : 500; /* Dec 13 2026, Sean: up to 500 (was 150; lite 110). Measured on his PC: 500 zombies 7.6 ms a frame */
const unlocked = () => { let n = 1; try { n = +localStorage.getItem(levelKey('hh')) || 1; } catch { n = 1; } return max(1, min(LEVELS.length, max(n, memOpen))); };

// ---------- the world ----------
let T = null, blds = [], solids = [], pois = {}, poiOrder = [], people = [], cars = [], wrecks = [], totalB = 1, bDone = 0;
const horde = [], fallen = []; let leader = null;
const OUTFITS = ['worker', 'pink', 'plaid', 'hivis', 'suit', 'hoodie', 'punk', 'vest'];
function addPerson(x, z, outfit, skin) { const o = outfit || OUTFITS[(Math.random() * OUTFITS.length) | 0], c = skin ? makeCharacter(o, { skin }) : makeCharacter(o, { look: Math.random() });
  c.scale.setScalar(0.25); c.position.set(x, 0, z); c.rotation.y = rnd(0, 6.28); Object.assign(c.userData, { outfit: o, goal: null, wait: rnd(0, 3), mode: 'calm', t: 0, hunters: 0, scanT: rnd(0, 0.3), threat: null, tire: 0 }); scene.add(c); people.push(c); return c; }
function addCop(x, z, riot) { const c = makeCharacter('worker', { skin: { outfit: riot ? { shirt: 0x23262e, pants: 0x15171c, tie: null, cap: 0x15171c } : { shirt: 0x2a4a9a, pants: 0x1c2238, tie: null, cap: 0x1c2238 } } });
  c.scale.setScalar(0.25); c.position.set(x, 0, z); if (riot) { const sh = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.5, 0.08), new THREE.MeshLambertMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.75 })); sh.position.set(0, 1.0, 0.55); c.add(sh); c.userData.shieldM = sh; c.userData.riot = true; c.userData.shield = 3; } Object.assign(c.userData, { outfit: 'worker', cop: true, mode: 'cop', t: 0, hunters: 0, scanT: 0, threat: null, shootT: rnd(0.6, 1.4) }); scene.add(c); people.push(c); return c; }
const roadW = (c) => toWorld(c[0], c[1], T.cols, T.rows);
/* is any of your zombie's puddle over a raised sidewalk (the curbs are 0.1 tall)? Then the puddle is lifted just over them, else it went
   under the sidewalk (Dec 13 2026, Sean). Out in the road it stays down at the zombie's feet */
const kerbAt = (x, z) => { const { cx, cy } = toCell(x, z, T.cols, T.rows), m = T.maze, op = (a, b) => !!m[b] && m[b][a] === false; if (!op(cx, cy)) return true; if (m.park && m.park(cx, cy)) return false;
  const w = toWorld(cx, cy, T.cols, T.rows), lx = x - w.x, lz = z - w.z, e = CELL / 2 - 0.6; return (lx > e && !op(cx + 1, cy)) || (lx < -e && !op(cx - 1, cy)) || (lz > e && !op(cx, cy + 1)) || (lz < -e && !op(cx, cy - 1)) || (Math.abs(lx) > e && Math.abs(lz) > e && !op(cx + Math.sign(lx), cy + Math.sign(lz))); };
const KERB_PTS = [[0, 0], [0.46, 0], [-0.46, 0], [0, 0.46], [0, -0.46], [0.33, 0.33], [-0.33, 0.33], [0.33, -0.33], [-0.33, -0.33]], onKerb = (x, z) => KERB_PTS.some(([a, b]) => kerbAt(x + a, z + b));
const isRoad = (cx, cy) => cx > 0 && cy > 0 && cx < T.cols - 1 && cy < T.rows - 1 && T.maze[cy][cx] === false;
/* open ground is street, park or plaza; cars keep to the street (city.js draws no road through a park) and only leave it to get away from the horde */
const isDrive = (cx, cy) => isRoad(cx, cy) && !(T.maze.park && T.maze.park(cx, cy));
const drives = () => T.drive || (T.drive = T.roads.filter(([x, y]) => isDrive(x, y)));
const carNear = (x, z, r) => cars.some((o) => hypot(o.g.position.x - x, o.g.position.z - z) < r) || (T.city.cars || []).some((k) => { const p = k.userData.worldPos ? k.userData.worldPos() : k.position; return hypot(p.x - x, p.z - z) < r * 0.6; });
function addCar(minD = 6) { const D = drives().length ? drives() : T.roads; for (let k = 0; k < 60; k++) { const c = D[(Math.random() * D.length) | 0], w = roadW(c); if (hypot(w.x, w.z) < minD) continue; if (carNear(w.x, w.z, 2.2)) continue; /* (never on top of another vehicle: two used to start in each other) */
    const g = makeCar(...skinnedCarArgs([0xc23b3b, 0x4f8fd6, 0xe8d54a, 0xd8dde0, 0x3a8a5a][(Math.random() * 5) | 0])); mergeParts(g); g.scale.setScalar(0.8); g.position.set(w.x, 0, w.z); scene.add(g);
    cars.push({ g, at: c.slice(), to: c.slice(), k: 1, prev: null, kind: 'car', need: NEED.car, zhp: KIND.car.hp, maxHp: KIND.car.hp, att: 0, done: false }); return; } }
function clearWorld() { if (!T) return; scene.remove(T.city.group); twisters.clear(); fx.clear(); XF.reset(); xRound(); crowd.clear(); for (const c of zCrowds.values()) c.crowd.clear();
  for (const p of people) { scene.remove(p); disposeTree(p); } for (const o of cars) scene.remove(o.g); for (const o of wrecks) scene.remove(o.g);
  for (const z of horde) scene.remove(z.g); for (const f of fallen) scene.remove(f.g); horde.length = 0; fallen.length = 0; wrecks.length = 0; leader = null; disposeTree(T.city.group); }
function buildWorld() { clearWorld(); clearArmy();
  forceSeason(seasonChoice() !== 'random' ? seasonChoice() : 'none');
  T = buildTown(scene, { size: L().size, pois: L().pois, nuclear: level >= 3, hemi, sun }); twisters.setBounds(T.lim); pois = T.pois; obsN = -1; doorRec.clear(); for (const x of T.buildings) doorRec.set(x, [x.obj, ...(x.obj === x.b ? x.b.userData.extras || [] : [])].map((m) => { const e = m.matrixWorld.elements; return [m, e[12], e[13], e[14]]; }));
  blds = T.buildings.filter((b) => b.h > 0.2); totalB = blds.length || 1; bDone = 0;
  for (const b of blds) { b.w = b.box.max.x - b.box.min.x; b.d = b.box.max.z - b.box.min.z; b.cx = (b.box.min.x + b.box.max.x) / 2; b.cz = (b.box.min.z + b.box.max.z) / 2; { /* the town's collision boxes are a good 0.3 wider than the walls on every side, which left every alley a slit nobody fits through. Here they hug the walls, so the gap between two houses takes two zombies side by side */ const o = T.city.obstacles.find((q) => abs(q.x - b.pos.x) < 0.3 && abs(q.z - b.pos.z) < 0.3); if (o && o.hw > b.w / 2) { o.x = b.cx; o.z = b.cz; o.hw = b.w / 2 + 0.04; o.hd = b.d / 2 + 0.04; } }
    b.kind = b.h <= 2.7 ? 'house' : b.h <= 4.8 ? 'shop' : 'big'; b.need = NEED[b.kind]; b.zhp = b.maxHp = KIND[b.kind].hp; b.att = 0; b.attN = 0; b.step = 0; }
  solids = blds.slice();
  for (const k in pois) { const P = pois[k], box = new THREE.Box3(); for (const hz of P.hz) for (const p of hz.parts || []) box.expandByObject(p); if (box.isEmpty() || box.getSize(V3()).length() > 40) box.setFromCenterAndSize(P.center.clone().setY(1.2), V3(3, 2.4, 3)); P.box = box; const s = box.getSize(V3());
    P.solid = { poi: k, P, box, h: s.y, w: s.x, d: s.z, cx: (box.min.x + box.max.x) / 2, cz: (box.min.z + box.max.z) / 2, pos: P.center, kind: 'poi', need: NEED.poi, zhp: KIND.poi.hp, maxHp: KIND.poi.hp, att: 0, attN: 0, step: 0, done: false }; solids.push(P.solid); }
  // a busy town: lots of little groups on the streets
  people = []; cars = []; traffic.clear(); const rng = T.rng, big = T.cols / 21, groups = min(110, round(44 * Math.pow(big, 1.15)));
  for (let g = 0; g < groups; g++) { const w = roadW(T.roads[(rng() * T.roads.length) | 0]); if (hypot(w.x, w.z) < 3.2) continue; for (let i = 0, n = 2 + ((rng() * 3) | 0); i < n; i++) addPerson(w.x + (rng() - 0.5) * 1.6, w.z + (rng() - 0.5) * 1.6); }
  for (let i = 0; i < 6 + 2 * (level - 1); i++) addCar(6);
  leader = addZombie(0, 0, 'worker', false); leader.baseS = 0.27; trail.length = 0;
}
// walls: the town's obstacle boxes, sorted into a grid so nobody checks every wall
let obsN = -1; const obsGrid = new Map(), OG = 4, okey = (i, j) => (i + 512) * 2048 + (j + 512);
function obsBuild() { obsGrid.clear(); const list = T.city.obstacles; obsN = list.length;
  for (const o of list) for (let i = floor((o.x - o.hw - 0.6) / OG); i <= floor((o.x + o.hw + 0.6) / OG); i++) for (let j = floor((o.z - o.hd - 0.6) / OG); j <= floor((o.z + o.hd + 0.6) / OG); j++) { const k = okey(i, j); let l = obsGrid.get(k); if (!l) obsGrid.set(k, (l = [])); l.push(o); } }
const hitN = { x: 0, z: 0 };
function collide(p, r) { if (obsN !== T.city.obstacles.length) obsBuild(); hitN.x = hitN.z = 0; const l = obsGrid.get(okey(floor(p.x / OG), floor(p.z / OG)));
  if (l) for (const o of l) { const dx = p.x - o.x, dz = p.z - o.z; if (abs(dx) > o.hw + r || abs(dz) > o.hd + r) continue; const qx = o.hw + r - abs(dx), qz = o.hd + r - abs(dz); if (qx < qz) { const s = Math.sign(dx || 1); p.x += s * qx; hitN.x = s; } else { const s = Math.sign(dz || 1); p.z += s * qz; hitN.z = s; } }
  p.x = max(-T.lim.x - 1, min(T.lim.x + 1, p.x)); p.z = max(-T.lim.z - 1, min(T.lim.z + 1, p.z)); return hitN.x || hitN.z; }
const dropObstacle = (p) => { if (!p) return; const i = T.city.obstacles.findIndex((o) => abs(o.x - p.x) < 0.3 && abs(o.z - p.z) < 0.3); if (i >= 0) T.city.obstacles.splice(i, 1); };
const boxDist = (s, x, z) => hypot(max(0, abs(x - s.cx) - s.w / 2), max(0, abs(z - s.cz) - s.d / 2));
// a point on the edge of a thing's box, u from 0 to 1 round it
function edgePoint(s, u, m, out) { const w = s.w + m * 2, d = s.d + m * 2, P = 2 * (w + d); let t = ((u % 1) + 1) % 1 * P;
  if (t < w) return out.set(s.cx - w / 2 + t, 0, s.cz - d / 2); t -= w; if (t < d) return out.set(s.cx + w / 2, 0, s.cz - d / 2 + t); t -= d; if (t < w) return out.set(s.cx + w / 2 - t, 0, s.cz + d / 2); t -= w; return out.set(s.cx - w / 2, 0, s.cz + d / 2 - t); }

// ---------- score, popups, banners, timers ----------
let score = 0, tLeft = 240, played = 0, clock = 0, stats = {}, roundId = 0, state = 'start', outro = null, recruits = 0, zWas = 1, topN = 1;
const toScreen = (p, y = 0) => { const v = V3(p.x, y, p.z).project(CF.view(cam)); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, on: abs(v.x) < 1 && abs(v.y) < 1 }; };
function award(pts, pos, label) { if (!pts) return; score += pts; popup(pos, '+' + pts + (label ? ' ' + label : ''), '#ffe27a'); }
const pops = []; for (let i = 0; i < 24; i++) { const el = document.createElement('div'); el.className = 'pop'; el.style.display = 'none'; document.body.appendChild(el); pops.push({ el, t: 0, p: V3() }); }
let popI = 0;
function popup(pos, text, color) { const o = pops[popI++ % pops.length]; o.t = 1; o.p.set(pos.x, (pos.y || 0) + 0.9, pos.z); o.el.textContent = text; o.el.style.color = color; o.el.style.display = 'block'; }
function updatePops(dt) { for (const o of pops) { if (o.t <= 0) continue; o.t -= dt * 0.9; o.p.y += dt * 1.1; const v = o.p.clone().project(CF.view(cam)); o.el.style.transform = 'translate(' + ((v.x * 0.5 + 0.5) * innerWidth) + 'px,' + ((-v.y * 0.5 + 0.5) * innerHeight) + 'px) translate(-50%,-50%)'; o.el.style.opacity = min(1, o.t * 2); if (o.t <= 0) o.el.style.display = 'none'; } }
let bannerT = 0; function banner(text) { $('taBanner').textContent = text; $('taBanner').style.opacity = 1; bannerT = 2.2; }
let statusT = 0; function status(text, secs = 0.4) { statusT = secs; const el = $('taFoe'); if (el._t !== text) { el._t = text; el.textContent = text; } }
const timers = []; function after(t, fn) { timers.push({ at: clock + t, fn, rid: roundId }); }
function runTimers(dt) { clock += dt; for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= clock) { const t = timers[i]; timers.splice(i, 1); if (t.rid === roundId) t.fn(); } }
let hudH = 116; function measureHud() { const r = $('ta').querySelector('.top').getBoundingClientRect(); if (r.height) { hudH = round(r.bottom); document.body.style.setProperty('--hudH', hudH + 'px'); } }
addEventListener('resize', () => setTimeout(measureHud, 60));
function edgeArrow(el, pos, show) { const v = pos.clone().project(CF.view(cam)), off = abs(v.x) > 0.95 || abs(v.y) > 0.95 || v.z > 1; el.style.display = show && off ? 'block' : 'none'; if (!off || !show) return;
  const W = innerWidth, H = innerHeight, a = atan2(v.y, v.x), k = 0.86 / max(abs(cos(a)), abs(sin(a))), x = max(26, min(W - 70, W / 2 + cos(a) * k * 0.5 * W)), y = max(hudH + 34, min(H - (x < 280 ? 190 : 80), H / 2 - sin(a) * k * 0.5 * H));
  el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'; const dir = el.firstElementChild; if (dir && dir.tagName === 'I') dir.style.transform = 'rotate(' + (-a) + 'rad)'; }

// ---------- the horde ----------
// every zombie is its own character: z.g is its body, off is its own place in the crowd round the leader
/* which skin a new zombie wears: one of your zombies (hhSet: a mix of every zombie skin you have, or only the ones you picked in the Skin
   Shop), shared out evenly: the one with the fewest in the horde right now (Dec 13 2026, Sean). lookSet: read once a round */
let lookSet = null;
function nextLook() { const S = lookSet || (lookSet = hhSet()); if (S.length === 1) return S[0]; const n = new Map(S.map((k) => [k, 0])); for (const Z of horde) if (n.has(Z.look)) n.set(Z.look, n.get(Z.look) + 1);
  let best = [], lo = 1e9; for (const [k, c] of n) { if (c < lo) { lo = c; best = [k]; } else if (c === lo) best.push(k); } return best[(Math.random() * best.length) | 0]; }
/* a zombie skin's body: the 12 shared skins (hordeSkins.js) or one of Havoc's own collections (hordeX), with its variant */
const zBody = (k) => (!k ? null : HX[k] ? xBody(k) : hordeBody(k)), zName = (k) => (HORDE_SKINS[k] || HX[k] || { name: '?' }).name;
/* far away a zombie is drawn by a stand-in crowd of its own look (and variant, for the collections), one draw each, so a TV head is still a
   TV head across town; the classic green ones share the townsfolk crowd. Past 48 stand-ins a new variant borrows its look's first one */
const zCrowds = new Map(); function crowdKey(k, hb) { if (!k) return null; const key = hb && hb.vari != null ? k + ':' + hb.vari : k; if (zCrowds.has(key) || zCrowds.size < 36) return key; for (const c of zCrowds.keys()) if (c === k || c.startsWith(k + ':')) return c; return key; }
function zCrowd(key) { let c = zCrowds.get(key); if (!c) { const [id, v] = key.split(':'); c = { crowd: createCrowd(scene, 160, { geo: HX[id] ? xFig(id, +v || 0) : hordeFigure(id), shader: patchCrowdShader }), list: [] }; c.lists = [[c.list, 1]]; zCrowds.set(key, c); } return c; }
function addZombie(x, z, outfit, rising) { const hs = wear === 'classic' ? null : wear || nextLook(), hb = zBody(hs), g = makeCharacter(outfit || 'worker', { zombie: true, horde: hb });
  g.scale.setScalar(0.25); g.position.set(x, 0, z); g.rotation.y = rnd(0, 6.28); scene.add(g);
  const Z = { g, look: hs, ck: crowdKey(hs, hb), slime: slimeCol(hb && hb.outfit.skin), hp: ZHP, offA: rnd(0, 6.28), offR: 0.5 + sqrt(horde.length) * 0.42 * rnd(0.8, 1.15), spdK: rnd(0.88, 1.1), mode: rising ? 'rise' : 'go', t: 0, prey: null, scanT: rnd(0, 0.35), job: null, jobU: 0, jobT: 0, pound: false, lungeT: 0, lungeCd: 0, side: Math.random() < 0.5 ? 1 : -1, sideT: 0, stuckT: 0, lostT: 0, px: x, pz: z, sp: 0, idle: rnd(0, 6), outfit: outfit || 'worker', slowT: 0, dashT: 0, actT: 0, tripT: 0, cheerT: 0, baseS: 0.25, pow: 1, climb: 0, fd: rnd(0.1, 1), lagK: rnd(0, 1), brk: rnd(0, 1), sightK: rnd(0.8, 1.25), react: rnd(0.05, 0.5), turn: rnd(5, 9), carA: rnd(0, 6.28), wanT: 0, wx: null, wz: 0, rgT: 0, ffT: 0, joinT: 0, buddy: null, stuckL: 0, vx: 0, vz: 0, los: true, st: 'follow', dtx: x, dtz: z };
  g.userData.limp = rnd(0.4, 1); g.userData.phase = rnd(0, 6.28); if (rising) { g.rotation.x = -1.45; g.position.y = 0.05; } horde.push(Z); return Z; }
function setPrey(Z, p) { if (Z.prey === p) return; if (Z.prey) Z.prey.userData.hunters = max(0, Z.prey.userData.hunters - 1); Z.prey = p; if (p) p.userData.hunters++; }
// the slime under the zombies: a wet splat with drips, a dark rim and a shine, drawn once in white and tinted to each zombie's skin
const slimeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), blob = (cx, cy, R, k) => { x.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.2832, r = R * (1 + 0.13 * Math.sin(3 * a + k) + 0.07 * Math.sin(5 * a + k * 2.1) + 0.05 * Math.sin(9 * a + k * 0.7)); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); };
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 46); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.75, 'rgba(235,235,235,0.75)'); g.addColorStop(1, 'rgba(200,200,200,0.9)');
  blob(64, 64, 38, 1.3); x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(70,70,70,0.55)'; x.stroke(); /* the puddle, its rim darker where it is thickest */
  for (const [a, d, r] of [[0.4, 50, 6], [1.9, 52, 4], [2.6, 47, 5], [3.9, 53, 3.5], [4.8, 49, 6.5], [5.6, 55, 3]]) { x.beginPath(); x.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r, 0, 6.2832); x.fillStyle = 'rgba(225,225,225,0.85)'; x.fill(); x.lineWidth = 1.5; x.stroke(); } /* drips and splashes round the edge */
  for (const [bx, by, r] of [[78, 74, 4], [58, 80, 2.5], [84, 56, 2]]) { x.beginPath(); x.arc(bx, by, r, 0, 6.2832); x.lineWidth = 1.2; x.strokeStyle = 'rgba(255,255,255,0.8)'; x.stroke(); } /* bubbles */
  x.save(); x.translate(50, 48); x.rotate(-0.6); x.beginPath(); x.ellipse(0, 0, 13, 5, 0, 0, 6.2832); x.fillStyle = 'rgba(255,255,255,0.9)'; x.fill(); x.restore(); x.beginPath(); x.arc(66, 42, 2.4, 0, 6.2832); x.fill(); /* the shine */
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
/* a zombie's slime: its skin colour, made bright and gooey enough to read on the road (classic zombies: green) */
const slimeHSL = { h: 0, s: 0, l: 0 }, slimeC = new THREE.Color(); function slimeCol(skin) { if (skin == null) return 0x6cff3a; slimeC.setHex(skin).getHSL(slimeHSL); return slimeC.setHSL(slimeHSL.h, Math.max(0.6, slimeHSL.s), Math.min(0.62, Math.max(0.45, slimeHSL.l))).getHex(); }
// the marker on whoever you are steering: a thicker, brighter puddle of its slime and a bobbing pointer over the head
const mark = new THREE.Group(); { const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshBasicMaterial({ map: slimeTex, color: 0x6cff3a, transparent: true, opacity: 0.85, depthWrite: false })); /* (depth-tested, so your zombie stands in its puddle, not under it) */ ring.rotation.x = -PI / 2; ring.position.y = 0.04; ring.renderOrder = 11;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), new THREE.MeshBasicMaterial({ color: 0x7dff3a, transparent: true, depthTest: false })); tip.rotation.x = PI; tip.position.y = 0.95; tip.renderOrder = 11; /* (your zombie's puddle is much less see-through than the rest) */
  mark.add(ring, tip); mark.userData = { ring, tip }; mark.visible = false; scene.add(mark); }
const GLOW_MAX = 500, glows = [0.3, 0.07].map((op, i) => { const geo = new THREE.PlaneGeometry(0.68, 0.68); geo.rotateX(-PI / 2); const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: slimeTex, transparent: true, opacity: op, depthWrite: false, depthTest: i === 0 }), GLOW_MAX); m.frustumCulled = false; m.count = 0; m.renderOrder = i ? 10 : 1; m.setColorAt(0, new THREE.Color(0x6cff3a)); scene.add(m); return m; }); /* (layer 1: a faint copy seen through buildings) */
const FOE_GLOW = 160, foeGlow = (() => { const geo = new THREE.CircleGeometry(0.26, 14); geo.rotateX(-PI / 2); const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }), FOE_GLOW); m.frustumCulled = false; m.count = 0; m.renderOrder = 1; m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(m); return m; })(), fgCol = new THREE.Color();
let foeGlowList = () => {};
function foeGlowSync() { const a = foeGlow.instanceMatrix.array; let n = 0; const put = (p, col, sc) => { if (n >= FOE_GLOW) return; const k = n * 16; a.fill(0, k, k + 16); a[k] = sc; a[k + 5] = 1; a[k + 10] = sc; a[k + 12] = p.x; a[k + 13] = 0.04; a[k + 14] = p.z; a[k + 15] = 1; foeGlow.setColorAt(n, fgCol.setHex(col)); n++; };
  for (const c of people) if (c.userData.cop && c.userData.mode !== 'down') put(c.position, 0x2a7bff, 1); foeGlowList(put);
  foeGlow.count = n; foeGlow.instanceMatrix.needsUpdate = true; if (foeGlow.instanceColor) foeGlow.instanceColor.needsUpdate = true; }
function glowSync() { const n = min(GLOW_MAX, horde.length), a = glows[0].instanceMatrix.array, ca = glows[0].instanceColor.array; for (let i = 0; i < n; i++) { const Z = horde[i], p = Z.g.position, k = i * 16, s = (nukeT > 0 ? 1.8 : 1) * (0.9 + 0.2 * Z.fd), c = cos(Z.offA) * s, sn = sin(Z.offA) * s; /* each splat turned its own way, a little bigger or smaller */
    a.fill(0, k, k + 16); a[k] = c; a[k + 2] = -sn; a[k + 5] = 1; a[k + 8] = sn; a[k + 10] = c; a[k + 12] = p.x; a[k + 13] = 0.035; a[k + 14] = p.z; a[k + 15] = 1; const h = Z.slime || 0x6cff3a; ca[i * 3] = (h >> 16 & 255) / 255; ca[i * 3 + 1] = (h >> 8 & 255) / 255; ca[i * 3 + 2] = (h & 255) / 255; }
  glows[1].instanceMatrix.array.set(a.subarray(0, n * 16)); glows[1].instanceColor.array.set(ca.subarray(0, n * 3)); for (const m of glows) { m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } glows[0].material.opacity = nukeT > 0 ? 0.5 : 0.3; }
// the leader fell: the nearest zombie takes over, the crowd re-forms round it, the camera and marker glide across
function handOver(at) { let best = null, bd = 1e9; for (const Z of horde) { if (Z.mode === 'rise') continue; const d = hypot(Z.g.position.x - at.x, Z.g.position.z - at.z); if (d < bd) { bd = d; best = Z; } } if (!best) best = horde[0] || null;
  if (!best) return; /* nobody left: the fallen leader stays as the camera's anchor until the round ends */ leader = best; trail.length = 0; setPrey(best, null); best.job = null; best.pound = false; best.mode = 'go'; if (!best.mut) best.baseS = 0.27; move = null; moveTo = null;
  const lp = best.g.position; horde.map((Z) => [hypot(Z.g.position.x - lp.x, Z.g.position.z - lp.z), Z]).sort((a, b) => a[0] - b[0]).forEach(([, Z], i) => { Z.offR = 0.5 + sqrt(i) * 0.42 * rnd(0.85, 1.15); Z.offA = atan2(Z.g.position.z - lp.z, Z.g.position.x - lp.x) + rnd(-0.5, 0.5); });
  status('💀 LEADER DOWN! YOU ARE THIS ONE NOW', 2.2); say('ping', 2); stats.leaders = (stats.leaders || 0) + 1; fx.shock(V3(lp.x, 0.1, lp.z), 1.4, 0x7dff3a, 0.5); }
function killZombie(Z, quiet) { const i = horde.indexOf(Z); if (i < 0) return; horde.splice(i, 1); if (!quiet) { graves.push({ x: Z.g.position.x, z: Z.g.position.z }); if (graves.length > 10) graves.shift(); } setPrey(Z, null); fallen.push({ g: Z.g, t: 0 }); stats.lost = (stats.lost || 0) + 1; say('splat'); popup(Z.g.position, '💀', '#ff8a8a');
  if (Z === leader) handOver(Z.g.position); if (reserve > 0 && leader && horde.length < CAP) { reserve--; const r = regroupSpot() || leader.g.position; addZombie(r.x, r.z, OUTFITS[(Math.random() * 8) | 0], false); } if (!horde.length && state === 'play') finish('dead'); }
function hurtZombie(Z, dmg) { if (horde.indexOf(Z) < 0) return; if (MOD.resist && Math.random() < MOD.resist) { if (Math.random() < 0.3) popup(Z.g.position, MOD.sender ? '↩️ RETURNED!' : 'SHRUGGED OFF', '#ffd24a'); if (MOD.sender) { const c = nearCiv(Z.g.position, 9, (q) => q.userData.cop); if (c) lob(Z.g.position, c.position, 0xfff2a0, 0.35, () => infect(c), 1, 0.3); else { const fo = groundFoe(Z.g.position, 9); if (fo) fo.hit(); } } return; } Z.hp -= dmg; fx.sparks(V3(Z.g.position.x, 0.4, Z.g.position.z), 5, { speed: 3, up: 2, life: 0.3 }); if (Z.hp <= 0) killZombie(Z); }
// bitten: down they go, a twitch, and up comes a zombie in the same clothes
function infect(p, by) { const u = p.userData; if (u.mode === 'down') return; if (u.riot && u.shield > 0) { /* the shield takes three bites */ if (played - (u.blockAt || -9) > 0.5) { u.blockAt = played; u.shield--; popup(p.position, u.shield ? '🛡️ BLOCKED' : '🛡️ SHIELD BROKEN!', '#9fd0ff'); say('crunch'); if (!u.shield && u.shieldM) { p.remove(u.shieldM); u.shieldM = null; } } if (by) { by.lungeT = 0; setPrey(by, null); } return; } u.mode = 'down'; u.t = 0; u.threat = null; u.by = by || null; say('caught'); crowdHit(1, 1); /* bitten: a scream from the crowd */ if (by) { by.lungeT = 0; setPrey(by, null); }
  for (const Z of horde) if (Z.prey === p) setPrey(Z, null); }
function turn(p) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); scene.remove(p); if (horde.length >= CAP) { reserve++; fx.shock(V3(p.position.x, 0.08, p.position.z), 0.7, 0x7dff3a, 0.35); } else { const Z = addZombie(p.position.x, p.position.z, p.userData.outfit, true); Z.g.rotation.y = p.rotation.y; if (Z.look && HX[Z.look]) XF.conv(Z.look, Z.g.position); /* a new one tags along with whoever bit it before it melts into the horde */ if (p.userData.by && p.userData.by !== leader) { Z.buddy = p.userData.by; Z.joinT = 3; } } disposeTree(p);
  if (MOD.double && horde.length >= CAP) reserve++; else if (MOD.double) { const D = addZombie(p.position.x + rnd(-0.3, 0.3), p.position.z + rnd(-0.3, 0.3), p.userData.outfit, true); D.t = -0.25; popup(V3(p.position.x, 0.5, p.position.z), '👯 TWINS!', '#ffb0e0'); }
  recruits++; if (recruits % 10 === 0) after(0.7, mutate); stats.infected = (stats.infected || 0) + 1; ACH.conv(horde.length >= CAP); if (p.userData.cop) stats.cops = (stats.cops || 0) + 1; score += 50; if (horde.length < 40 || Math.random() < 0.3) say('groan'); popup(p.position, horde.length >= CAP ? '+1 IN RESERVE' : p.userData.cop ? '+1 🧟 OFFICER!' : '+1 🧟', '#7dff3a'); fx.shock(V3(p.position.x, 0.08, p.position.z), 0.7, 0x7dff3a, 0.35); }

// what the power-ups, abilities and enemy effects change about the whole horde this frame (worked out in mods())
const MOD = { speed: 1, scale: 1, resist: 0, sight: 0, bite: 0, wreck: 1, double: false, anim: null, fly: false, conga: false, headless: false, lure: 0, fire: false, sender: false, bowl: false };
let ZLV = 1, haltT = 0, haltPose = null, crouchT = 0;
const sepGrid = new Map(), SG = 0.8, tmp = V3(), trail = [];
const nearCiv = (p, r, pred) => { let best = null, bd = r; for (const c of people) { if (c.userData.mode === 'down' || (pred && !pred(c))) continue; const d = hypot(c.position.x - p.x, c.position.z - p.z); if (d < bd) { bd = d; best = c; } } return best; };
const civsIn = (x, z, r, fn) => { for (let i = people.length - 1; i >= 0; i--) { const c = people[i]; if (c && c.userData.mode !== 'down' && hypot(c.position.x - x, c.position.z - z) < r) fn(c); } };
const hordeMid = V3(); let hordeR = 1;
/* ---------- how the horde finds its way: a fine grid of free and blocked squares, and a "steps to the leader" field over it.
   One flood from the leader a few times a second serves every zombie: each one just walks downhill, so they split round a
   building on both sides and never wedge in a dead end. A wrecked building leaves the list of obstacles, and the grid follows. ---------- */
const NG = 0.3; let navW = 0, navH = 0, navX0 = 0, navZ0 = 0, navB = null, navD = null, navQ = null, navN = -2, navT = 0, navLc = -2, navMs = 0;
function navBuild() { const ob = T.city.obstacles; navN = ob.length; navX0 = -T.lim.x - 2; navZ0 = -T.lim.z - 2; navW = Math.ceil((T.lim.x + 2) * 2 / NG); navH = Math.ceil((T.lim.z + 2) * 2 / NG); const size = navW * navH;
  if (!navB || navB.length !== size) { navB = new Uint8Array(size); navD = new Int16Array(size); navQ = new Int32Array(size); } else navB.fill(0);
  const pad = 0.1; for (const o of ob) { const i0 = max(0, Math.ceil((o.x - o.hw - pad - navX0) / NG - 0.5)), i1 = min(navW - 1, floor((o.x + o.hw + pad - navX0) / NG - 0.5)), j0 = max(0, Math.ceil((o.z - o.hd - pad - navZ0) / NG - 0.5)), j1 = min(navH - 1, floor((o.z + o.hd + pad - navZ0) / NG - 0.5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) navB[j * navW + i] = 1; }
  navLc = -2; }
const navCell = (x, z) => { const i = floor((x - navX0) / NG), j = floor((z - navZ0) / NG); return i < 0 || j < 0 || i >= navW || j >= navH ? -1 : j * navW + i; };
function navTick(dt, lp) { if (!navB || navN !== T.city.obstacles.length) navBuild(); navT -= dt; let c = navCell(lp.x, lp.z); if (c < 0 || (c === navLc && navT > -1.5) || navT > 0) return; navT = 0.2; navLc = c; const t0 = performance.now();
  if (navB[c]) { /* the leader is hard against a wall: start from the nearest free square */ let f = -1; for (const d of [1, -1, navW, -navW, navW + 1, navW - 1, -navW + 1, -navW - 1]) if (c + d >= 0 && c + d < navB.length && !navB[c + d]) { f = c + d; break; } if (f < 0) return; c = f; }
  navD.fill(-1); let h = 0, tl = 0; navQ[tl++] = c; navD[c] = 0; const W = navW, H = navH;
  while (h < tl) { const q = navQ[h++], d = navD[q] + 1; if (d > 150) break; const i = q % W, j = (q / W) | 0;
    if (i > 0 && navD[q - 1] < 0 && !navB[q - 1]) { navD[q - 1] = d; navQ[tl++] = q - 1; } if (i < W - 1 && navD[q + 1] < 0 && !navB[q + 1]) { navD[q + 1] = d; navQ[tl++] = q + 1; }
    if (j > 0 && navD[q - W] < 0 && !navB[q - W]) { navD[q - W] = d; navQ[tl++] = q - W; } if (j < H - 1 && navD[q + W] < 0 && !navB[q + W]) { navD[q + W] = d; navQ[tl++] = q + W; } }
  navMs = performance.now() - t0; }
/* one step downhill from square c (diagonals only where the corner is open); side breaks ties so they do not all pick the same way */
function navStep(c, side) { const W = navW, d0 = navD[c]; if (d0 <= 0) return -1; let best = -1, bd = d0; const o = side > 0 ? [1, W, -1, -W] : [-W, -1, W, 1];
  for (const d of o) { const q = c + d; if (q >= 0 && q < navD.length && navD[q] >= 0 && navD[q] < bd) { bd = navD[q]; best = q; } }
  for (const [dx, dz] of [[1, W], [1, -W], [-1, W], [-1, -W]]) { const q = c + dx + dz; if (q >= 0 && q < navD.length && navD[q] >= 0 && navD[q] < bd && !navB[c + dx] && !navB[c + dz]) { bd = navD[q]; best = q; } }
  return best; }
/* can it walk straight there? a few samples along the line */
function navLos(x0, z0, x1, z1) { const d = hypot(x1 - x0, z1 - z0), n = min(24, Math.ceil(d / 0.28)); for (let i = 1; i < n; i++) { const c = navCell(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); if (c >= 0 && navB[c]) return false; } return true; }
/* the townsfolk in a coarse grid, rebuilt a few times a second, so a zombie only looks at the people near it */
const pplGrid = new Map(), PG = 1.6; let pplT = 0;
function pplTick(dt) { if ((pplT -= dt) > 0) return; pplT = 0.12; for (const l of pplGrid.values()) l.length = 0; for (const c of people) { const k = okey(floor(c.position.x / PG), floor(c.position.z / PG)); let l = pplGrid.get(k); if (!l) pplGrid.set(k, (l = [])); l.push(c); } }
function pplNear(x, z, r, fn) { const i0 = floor((x - r) / PG), i1 = floor((x + r) / PG), j0 = floor((z - r) / PG), j1 = floor((z + r) / PG); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = pplGrid.get(okey(i, j)); if (l) for (const c of l) if (c.parent) fn(c); } }
/* how each zombie level thinks: how often it looks about, how far it will stray after prey (x the leash), how many may chase one
   person, how sharply it turns, how restless it is when the leader stands still */
const ZB = [{ scan: 0.6, brk: 0.55, hn: 1, turn: 0.55, wan: 0.3 }, { scan: 0.45, brk: 0.75, hn: 2, turn: 0.75, wan: 0.4 }, { scan: 0.35, brk: 0.95, hn: 2, turn: 1, wan: 0.5 }, { scan: 0.26, brk: 1.15, hn: 3, turn: 1.3, wan: 0.6 }, { scan: 0.2, brk: 1.35, hn: 3, turn: 1.6, wan: 0.7 }];
let leadStill = 0, hordeLeash = 6, idleSpread = 0;
/* standing still, about half the horde (its own trait) forms crews: each finds a building near by that the horde is big enough for, other
   than the one the whole horde is on, preferring one a crew is already on, up to as many as fit round its walls */
function crewOf(Z, p, n, lp, dt) { if (Z.crewy == null) { Z.crewy = Math.random() < 0.55; Z.cu = Math.random(); Z.crewT = 0; } if (!Z.crewy) return false; const R = hordeR * 1.1 + idleSpread + 3, b0 = Z.crew;
  if (b0 && !b0.done && b0 !== siege && n >= b0.need && hypot(b0.cx - lp.x, b0.cz - lp.z) < R + 4) return true;
  Z.crew = null; if ((Z.crewT -= dt) > 0) return false; Z.crewT = rnd(1, 2.5); let best = null, bs = 7;
  for (const b of blds) { if (b.done || b === siege || b.need > n || hypot(b.cx - lp.x, b.cz - lp.z) > R) continue; const c = b.crewN || 0; if (c >= max(4, ((b.w + b.d) * 2 / 0.45) | 0)) continue; const d = boxDist(b, p.x, p.z) - min(3, c * 0.25); if (d < bs) { bs = d; best = b; } }
  Z.crew = best; return !!best; }
function updateHorde(dt) { const n = horde.length, zl = zLevel(n), spd = Z_SPEED[zl - 1], lp = leader.g.position, sight = 2.1 + zl * 0.35 + MOD.sight, leash = 5.5 + sqrt(n) * 0.9, halt = haltT > 0; ZLV = zl; haltT -= dt; crouchT -= dt;
  // the leader: where you drag
  { const Z = leader, g = Z.g; let vx = 0, vz = 0; const ls = spd * MOD.speed * (Z.slowT > 0 ? 0.5 : 1); if (move && !halt && !(Z.tripT > 0)) { vx = move.x * ls; vz = move.y * ls; }
    Z.pound = false; if (!move && siege && !siege.done && boxDist(siege, g.position.x, g.position.z) < 0.5) { Z.pound = true; siege.att += Z.pow || 1; siege.attN++; face(g, siege.cx - g.position.x, siege.cz - g.position.z, dt); }
    /* the leader bites whoever it reaches, and makes a clumsy lunge at anyone just out of reach */ let np = null, nd = 1.05; for (const c of people) { if (c.userData.mode === 'down') continue; const d = hypot(c.position.x - g.position.x, c.position.z - g.position.z); if (d < nd) { nd = d; np = c; } }
    if (np && nd < 0.4 + MOD.bite) infect(np, Z); else if (np && !halt && Z.lungeCd <= 0 && Z.lungeT <= 0 && Z.mode === 'go') { Z.lungeT = 0.24; Z.lungeCd = 1.3; Z.lx = (np.position.x - g.position.x) / nd; Z.lz = (np.position.z - g.position.z) / nd; }
    if (Z.lungeT > 0) { Z.lungeT -= dt; vx += Z.lx * spd * 1.9; vz += Z.lz * spd * 1.9; }
    g.position.x += vx * dt; g.position.z += vz * dt; if (!MOD.fly) collide(g.position, 0.15); Z.sp = hypot(vx, vz); if (Z.sp > 0.05) face(g, vx, vz, dt); Z.vx = vx; Z.vz = vz;
    if (!trail.length || hypot(trail[0].x - g.position.x, trail[0].z - g.position.z) > 0.3) { trail.unshift({ x: g.position.x, z: g.position.z }); if (trail.length > 420) trail.pop(); } }
  leadStill = (leader.sp || 0) < 0.1 ? leadStill + dt : 0; hordeLeash = leash; idleSpread = min(max(0, leash * 1.3 - hordeR), max(0, leadStill - 2) * 0.35); /* (standing still, the horde fans out slowly to hunt: Sean, Dec 13) */
  sepGrid.clear(); let mx = 0, mz = 0; for (const Z of horde) { const p = Z.g.position, k = okey(floor(p.x / SG), floor(p.z / SG)); let l = sepGrid.get(k); if (!l) sepGrid.set(k, (l = [])); l.push(Z); mx += p.x; mz += p.z; }
  hordeMid.set(mx / n, 0, mz / n); hordeR = 0.8 + sqrt(n) * 0.42; navTick(dt, lp); pplTick(dt); for (const o of cars) { o.hn = o.hn2 || 0; o.hn2 = 0; }
  const B = ZB[zl - 1]; let jobs = 0, rank = 0; const cap = siege && !siege.done ? min(n, max(5, floor((siege.w + siege.d) * 2 / 0.42))) : 0;
  XF.tick(dt, horde); if (leadStill > 2) for (const b of blds) { b.crewN = b.crewN2 || 0; b.crewN2 = 0; }
  /* every zombie is its own creature: it has its own place in the crowd, looks about on its own clock, breaks off after prey
     it has claimed, finds its own way round walls, wanders when the leader stands still and hurries back when it strays */
  for (const Z of horde) { const g = Z.g, p = g.position; Z.t += dt; Z.lungeCd -= dt; Z.slowT -= dt; Z.dashT -= dt; Z.actT -= dt; Z.tripT -= dt; Z.cheerT -= dt; Z.ffT -= dt; rank++;
    { const want = (Z.baseS || 0.25) * MOD.scale, cur = g.scale.x; if (abs(cur - want) > 0.002) g.scale.setScalar(cur + (want - cur) * min(1, dt * 5)); }
    if (Z.mode === 'rise') { const k = min(1, Z.t / 0.5); g.rotation.x = -1.45 * (1 - k) * (1 - k); p.y = 0.05 * (1 - k); animateWalk(g, dt, 0); if (k >= 1) { Z.mode = 'go'; g.rotation.x = 0; p.y = 0; } continue; }
    if (Z === leader) { Z.st = 'lead'; if (Z.mut) mutTick(Z, dt, p, n); anim(Z, dt, spd); continue; }
    const dl = hypot(p.x - lp.x, p.z - lp.z), crawl = Z.mut === 'crawler';
    if (Z.mut) mutTick(Z, dt, p, n);
    // looking about, each on its own clock: prey nobody else has claimed, a car with room round it, and whether the leader is in plain sight
    if ((Z.scanT -= dt) <= 0) { Z.scanT = B.scan * rnd(0.8, 1.3); const pursue = leash * B.brk * (0.6 + Z.brk * 0.8) + (crawl ? 4 : 0) + idleSpread, my = (sight + (crawl ? 3 : 0)) * Z.sightK * (leadStill > 1 ? 1.25 + min(0.75, leadStill * 0.04) : 1); let best = null, bs = Z.pound ? 1.5 : my;
      if (dl < pursue) pplNear(p.x, p.z, bs, (c) => { const u = c.userData; if (u.mode === 'down') return; if (c !== Z.prey && u.hunters >= (u.cop ? B.hn + 1 : B.hn)) return; const d = hypot(c.position.x - p.x, c.position.z - p.z) - (c === Z.prey ? 0.4 : 0); if (d < bs) { bs = d; best = c; } });
      else if (Z.prey && Z.prey.userData.mode !== 'down' && hypot(Z.prey.position.x - p.x, Z.prey.position.z - p.z) < 0.8) best = Z.prey; /* nearly got it: finish the job, then go back */
      setPrey(Z, best); Z.car = null; if (!best && n >= NEED.car && dl < pursue) for (const o of cars) if (!o.done && o.hn < 6 && hypot(o.g.position.x - p.x, o.g.position.z - p.z) < 2.4) { Z.car = o; break; }
      Z.los = MOD.fly || navLos(p.x, p.z, lp.x, lp.z); Z.offR = (0.25 + Z.fd) * hordeR * 0.62; }
    let tx, tz, k = 1, want = true, climb = 0, flow = false, st = 'follow'; Z.pound = false;
    if (halt || Z.actT > 0 || Z.tripT > 0) { want = false; tx = p.x; tz = p.z; st = 'pose'; }
    else if (Z.rgT > 0) { Z.rgT -= dt; tx = lp.x; tz = lp.z; k = 1.4; flow = true; st = 'regroup'; if (dl < hordeR) Z.rgT = 0; }
    else if (Z.go) { tx = Z.go.x; tz = Z.go.z; k = 1.3; st = 'go'; if (hypot(tx - p.x, tz - p.z) < 0.3) Z.go = null; }
    else if (Z.prey) { tx = Z.prey.position.x; tz = Z.prey.position.z; const d = hypot(tx - p.x, tz - p.z); k = 1.12; st = 'hunt';
      if (d < 0.34 + MOD.bite) { infect(Z.prey, Z); want = false; Z.scanT = 1.6; /* chewing: it does not look for the next one straight away */ } else if (d < 1.0 + (zl >= 3 ? 0.5 : 0) && Z.lungeCd <= 0 && Z.lungeT <= 0) { Z.lungeT = 0.24; Z.lungeCd = 1.5; }
      else if (zl >= 4 && d > 1.3) { /* the fast ones come at it from the side */ tx += -(tz - p.z) / d * Z.side * 0.5; tz += (tx - p.x) / d * Z.side * 0.5; } }
    else if (Z.car) { const o = Z.car, cx = o.g.position.x, cz = o.g.position.z; o.hn2++; tx = cx + cos(Z.carA) * 0.55; tz = cz + sin(Z.carA) * 0.55; st = 'car'; if (hypot(cx - p.x, cz - p.z) < 0.78) { Z.pound = true; o.att += (Z.pow || 1) * MOD.wreck; want = false; face(g, cx - p.x, cz - p.z, dt); if (rank % 2 === 0) climb = 0.3; } k = 1.25; }
    else if (cap && (Z.job === siege || jobs < cap)) { if (Z.job !== siege) { Z.job = siege; Z.jobU = (jobSeq++ * 0.618) % 1; Z.jobT = 0; } jobs++; Z.jobT += dt; edgePoint(siege, Z.jobU, 0.2, tmp); tx = tmp.x; tz = tmp.z; st = 'siege';
      const ds = hypot(tx - p.x, tz - p.z), db = boxDist(siege, p.x, p.z); if ((db < 0.5 && (ds < 0.6 || Z.jobT > 3.5)) || (db < 2 && Z.jobT > 2 && Z.sp < 0.3)) { Z.pound = true; siege.att += (Z.pow || 1) * MOD.wreck; siege.attN++; want = false; face(g, siege.cx - p.x, siege.cz - p.z, dt);
        /* from Z2 some of them scramble up the wall, higher as the horde gets wilder */ if (zl >= 2 && rank % 3 === 0 && db < 0.5) climb = min((siege.h || 1) * 0.75, 0.25 + zl * 0.22 + (rank % 5) * 0.08); } k = 1.2; }
    else if (MOD.conga) { Z.job = null; const t = trail[min(trail.length - 1, rank * 2)] || lp; tx = t.x; tz = t.z; st = 'conga'; const d = hypot(tx - p.x, tz - p.z); if (d < 0.15) want = false; else k = d > 2 ? 1.5 : 1.05; }
    else if (dl > leash + 2 + (leadStill > 1 ? idleSpread * 1.3 + 3 : 0)) { /* strayed: hurry back by the shortest way round */ tx = lp.x; tz = lp.z; k = 1.45; flow = true; st = 'regroup'; }
    else if (Z.joinT > 0 && Z.buddy && Z.buddy.g.parent && Z.buddy !== leader) { Z.joinT -= dt; const q = Z.buddy.g.position; tx = q.x + cos(Z.offA) * 0.35; tz = q.z + sin(Z.offA) * 0.35; st = 'join'; const d = hypot(tx - p.x, tz - p.z); if (d < 0.2) want = false; else k = d > 1.5 ? 1.3 : 0.9; }
    else if (leadStill > 2.5 + Z.react * 2 && crewOf(Z, p, n, lp, dt)) { /* standing still: a crew of its own on a building near by (Dec 13 2026, Sean: take out buildings, don't stop) */
      const b = Z.crew; b.crewN2 = (b.crewN2 || 0) + 1; edgePoint(b, Z.cu, 0.2, tmp); tx = tmp.x; tz = tmp.z; st = 'siege'; k = 0.95; const db = boxDist(b, p.x, p.z);
      if (db < 0.6) { Z.pound = true; b.att += (Z.pow || 1) * MOD.wreck; b.attN++; want = false; face(g, b.cx - p.x, b.cz - p.z, dt); if (zl >= 2 && rank % 3 === 0) climb = min((b.h || 1) * 0.6, 0.25 + zl * 0.18); } }
    else if (leadStill > 0.5 + Z.react * 3 && dl < hordeR * 1.5 + 4 + idleSpread * 1.3) { /* the leader stands still: they mill about, each from where it is, and drift further out the longer it lasts; short pauses only */
      if ((Z.wanT -= dt) <= 0) { if (Math.random() < max(B.wan, min(0.9, 0.35 + max(0, leadStill - 1.5) * 0.2))) { const R = hordeR * 1.1 + idleSpread; let a = rnd(0, 6.28), r = rnd(0.8, 2.6); Z.wx = p.x + cos(a) * r; Z.wz = p.z + sin(a) * r;
          if (Math.random() < 0.45 || hypot(Z.wx - lp.x, Z.wz - lp.z) > R) { a = rnd(0, 6.28); r = rnd(0.35, 1) * R; Z.wx = lp.x + cos(a) * r; Z.wz = lp.z + sin(a) * r; } Z.wanT = rnd(2, 4); const c = navCell(Z.wx, Z.wz); if (c < 0 || navB[c]) { Z.wx = null; Z.wanT = 0.2; } }
        else { Z.wx = null; Z.wanT = leadStill > 2 ? rnd(0.4, 1.4) : rnd(1.2, 3.8); } }
      if (Z.wx == null) { want = false; tx = p.x; tz = p.z; st = 'idle'; } else { tx = Z.wx; tz = Z.wz; k = 0.55; st = 'wander'; if (hypot(tx - p.x, tz - p.z) < 0.25) { Z.wx = null; want = false; Z.wanT = min(Z.wanT, rnd(0.3, 1.1)); } } }
    else { /* its own place in the crowd: somewhere back along the way the leader came, off to one side */ Z.job = null; Z.wanT = 0; Z.wx = null; const t = trail[min(trail.length - 1, 1 + ((Z.lagK * hordeR * 3.2) | 0))] || lp; tx = t.x + cos(Z.offA) * Z.offR; tz = t.z + sin(Z.offA) * Z.offR; { const c = navCell(tx, tz); if (c >= 0 && navB[c]) { tx = t.x; tz = t.z; } }
      const d = hypot(tx - p.x, tz - p.z); if (d < 0.22) want = false; else k = d > 3 ? 1.45 : d > 1.2 ? 1.15 : 0.6 + d * 0.4; flow = !Z.los && d > 1.5; }
    if (Z.job && Z.job !== siege) Z.job = null; Z.st = st; Z.dtx = tx; Z.dtz = tz;
    /* no straight way there: walk downhill on the leader field instead, two squares ahead */
    if (want && (flow || Z.ffT > 0) && !MOD.fly && navD) { const c = navCell(p.x, p.z); if (c >= 0 && navD[c] > 3) { const q1 = navStep(c, Z.side); if (q1 >= 0) { const q2 = navStep(q1, Z.side), q = q2 >= 0 ? q2 : q1; tx = navX0 + ((q % navW) + 0.5) * NG; tz = navZ0 + (((q / navW) | 0) + 0.5) * NG; } } }
    const my = spd * Z.spdK * MOD.speed * (crawl ? 1.6 : 1) * (Z.dashT > 0 ? 2.4 : 1) * (Z.slowT > 0 ? 0.5 : 1);
    let dvx = 0, dvz = 0; if (want) { const dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz) || 1, s = my * k * (Z.lungeT > 0 ? 2.6 : 1); dvx = dx / d * s; dvz = dz / d * s; }
    /* it does not turn or stop on a sixpence: each has its own turning speed, sharper at higher levels */
    const tr = Z.lungeT > 0 ? 1 : min(1, dt * Z.turn * B.turn); let vx = Z.vx + (dvx - Z.vx) * tr, vz = Z.vz + (dvz - Z.vz) * tr; Z.vx = vx; Z.vz = vz; Z.lungeT -= dt;
    // keep off each other's toes (gently in a tight gap, so they file through), and drift the way the neighbours are going
    { const ci = floor(p.x / SG), cj = floor(p.z / SG), nc = navB ? navCell(p.x, p.z) : -1, tight = nc > navW && nc < navB.length - navW && ((navB[nc - 1] && navB[nc + 1]) || (navB[nc - navW] && navB[nc + navW]) || (navB[nc - 2] && navB[nc + 2]) || (navB[nc - 2 * navW] && navB[nc + 2 * navW])), sk = (tight ? 0.3 : 1) * (Z.ffT > 0 ? 0.4 : 1); let ax = 0, az = 0, an = 0;
      for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const l = sepGrid.get(okey(i, j)); if (!l) continue; for (const o of l) { if (o === Z) continue; const dx = p.x - o.g.position.x, dz = p.z - o.g.position.z, d2 = dx * dx + dz * dz; if (d2 < 0.1 && d2 > 1e-6) { const d = sqrt(d2), f = (0.32 - d) * 3.2 / d * sk; vx += dx * f; vz += dz * f; } if (d2 < 0.5) { ax += o.vx || 0; az += o.vz || 0; an++; } } }
      if (an && want && (st === 'follow' || st === 'regroup')) { vx += (ax / an - vx) * 0.1; vz += (az / an - vz) * 0.1; } }
    const ox = p.x, oz = p.z; p.x += vx * dt; p.z += vz * dt;
    if (!MOD.fly && collide(p, 0.13) && want) { /* a wall in the way: slide along it towards where it is going, round the corner */ const s = my * 0.9 * dt; if ((Z.sideT -= dt) <= 0) { const along = hitN.x ? tz - p.z : tx - p.x; Z.side = abs(along) > 0.35 ? Math.sign(along) : Z.side; Z.sideT = 1.2; } if (hitN.x) p.z += Z.side * s; else p.x += Z.side * s; collide(p, 0.13); }
    const mvd = hypot(p.x - ox, p.z - oz); Z.sp = mvd / (dt || 1e-3); if (Z.sp > 0.1 && !Z.pound) face(g, p.x - ox, p.z - oz, dt);
    Z.climb = (Z.climb || 0) + (climb - (Z.climb || 0)) * min(1, dt * (climb ? 2.2 : 8));
    /* not getting anywhere? it tries harder step by step: slide the other way, pick another spot, squeeze through on the leader
       field, give up the target and regroup; only as a last resort, out of sight, is it put back near the horde */
    if (want && Z.sp < spd * 0.2) { Z.stuckT += dt; const L = Z.stuckT > 5 ? 5 : Z.stuckT > 2.6 ? 4 : Z.stuckT > 1.8 ? 3 : Z.stuckT > 1.2 ? 2 : Z.stuckT > 0.6 ? 1 : 0;
      if (L > Z.stuckL) { Z.stuckL = L; if (L === 1) { Z.side = -Z.side; Z.sideT = 2; } else if (L === 2) { Z.offA += 1.3; Z.carA += 1.6; Z.jobU = (Z.jobU + 0.37) % 1; Z.wx = null; } else if (L === 3) Z.ffT = 2.5; else if (L === 4) { setPrey(Z, null); Z.car = null; Z.go = null; Z.rgT = 3; Z.scanT = 1.5; stats.unstuck = (stats.unstuck || 0) + 1; } else if (!toScreen(p).on) { const r = regroupSpot(); if (r) { p.x = r.x; p.z = r.z; } Z.stuckT = 0; Z.stuckL = 0; stats.rescued = (stats.rescued || 0) + 1; } } }
    else { Z.stuckT = 0; Z.stuckL = 0; }
    if (dl > leash + 6) { Z.lostT += dt; if (Z.lostT > 6 && !toScreen(p).on && (navD ? navD[navCell(p.x, p.z)] < 0 : true)) { const r = regroupSpot(); if (r) { p.x = r.x; p.z = r.z; } Z.lostT = 0; Z.go = null; stats.rescued = (stats.rescued || 0) + 1; } } else Z.lostT = 0;
    /* now and then one trips over its own feet (Z1 and Z2 mostly) */ if (Z.sp > 0.5 && !Z.mut && Math.random() < dt * (zl <= 2 ? 0.02 : 0.006)) Z.tripT = 0.9;
    anim(Z, dt, spd); }
}
let jobSeq = 0, moanT = 3, hordeSndT = 0;
function face(g, dx, dz, dt) { let dr = atan2(dx, dz) - g.rotation.y; dr = atan2(sin(dr), cos(dr)); g.rotation.y += dr * min(1, dt * 9); }
// how they move, level by level: Z1 the slow shamble, Z2 a keen walk, Z3 a jog with lunges, Z4 rabid running, Z5 a full sprint with leaps.
// On top: pounding (walls, cars), special poses (abilities, power-ups), and little gags when standing about.
/* then the collection's own walk personality on top (hordeX/fx.js), left off while anything gives the zombie a special pose */
function anim(Z, dt, spd) { anim0(Z, dt, spd); if (Z.xa !== null && (Z.xm || !Z.g.userData.far)) XF.pers(Z, dt, played, haltT > 0 || Z.actT > 0 || !!MOD.anim || !!Z.pound || Z.lungeT > 0 || Z.tripT > 0 || Z.cheerT > 0 || !!Z.mut || Z.flailT > 0 || !!Z.climb); }
function anim0(Z, dt, spd) { const g = Z.g, u = g.userData, zl = ZLV, p = g.position, a = Z.t * 13 + Z.idle; let y = Z.climb || 0;
  if (u.mesh.rotation.x || u.mesh.rotation.z) { u.mesh.rotation.set(0, 0, 0); u.mesh.position.set(0, 0, 0); } /* (back upright after a roll or a cartwheel) */
  u.lean = zl >= 5 ? 0.6 : zl >= 4 ? 0.48 : zl >= 3 ? 0.34 : 0.12; animateWalk(g, dt, min(1.5, Z.sp / 1.5)); if (u.far) { p.y = y; return; }
  const ph = u.phase, mv = Z.sp > 0.3; g.rotation.z = 0; if (Z.mode === 'go') g.rotation.x = 0; u.head.visible = !MOD.headless; u.armL.visible = true; u.body.rotation.y = 0;
  if (mv) { if (zl === 2) { u.armL.rotation.x = -1.25 + sin(ph) * 0.55; u.armR.rotation.x = -1.25 - sin(ph) * 0.55; }
    else if (zl === 3) { u.body.position.y = abs(sin(ph)) * 0.12; u.armL.rotation.x = -1.5 + sin(ph) * 0.7; u.armR.rotation.x = -1.5 - sin(ph) * 0.7; }
    else if (zl === 4) { /* rabid: head down, arms thrown back, snapping from side to side */ u.armL.rotation.x = 0.9 + sin(ph * 2) * 0.5; u.armR.rotation.x = 0.9 - sin(ph * 2) * 0.5; u.head.rotation.z = sin(ph * 1.5) * 0.4; u.body.rotation.z = sin(ph) * 0.14; }
    else if (zl >= 5) { /* the stampede: arms pumping, bounding off the ground */ u.armL.rotation.x = -0.4 + sin(ph) * 1.5; u.armR.rotation.x = -0.4 - sin(ph) * 1.5; y += max(0, sin(ph * 0.5 + Z.idle)) * 0.14; u.head.rotation.x = -0.3; } }
  if (Z.mut === 'crawler') { u.body.rotation.x = 1.25; u.body.position.y = -0.55; u.armL.rotation.x = -2.6 + sin(ph * 2) * 0.6; u.armR.rotation.x = -2.6 - sin(ph * 2) * 0.6; }
  if (Z.pound) { u.armL.rotation.x = -2.1 + sin(a) * 0.8; u.armR.rotation.x = -2.1 - sin(a) * 0.8; u.body.rotation.x = 0.2 + abs(sin(a)) * 0.22; u.body.position.y = abs(sin(a * 0.5)) * 0.08; }
  else if (Z.lungeT > 0) { u.body.rotation.x = 0.7; u.armL.rotation.x = u.armR.rotation.x = -1.7; }
  else if (Z.tripT > 0) { const k = Z.tripT > 0.6 ? (0.9 - Z.tripT) / 0.3 : Z.tripT < 0.3 ? Z.tripT / 0.3 : 1; g.rotation.x = 1.4 * k; y += 0.04; }
  else if (Z.cheerT > 0) { u.armL.rotation.x = u.armR.rotation.x = -3 + sin(a) * 0.2; y += abs(sin(a * 0.6)) * 0.1; }
  const pose = haltT > 0 ? haltPose : Z.actT > 0 ? Z.actPose : MOD.anim;
  if (pose === 'dance') { const b = played * 8 + (Z.idle | 0) * PI; u.armL.rotation.x = -2.6 + sin(b) * 0.6; u.armR.rotation.x = -1.2 - sin(b) * 0.6; u.armL.rotation.z = 0.5; u.armR.rotation.z = -0.5; u.body.rotation.y = sin(b * 0.5) * 0.6; u.head.rotation.z = sin(b) * 0.3; y += abs(sin(b)) * 0.07; u.legL.rotation.x = sin(b) * 0.4; u.legR.rotation.x = -sin(b) * 0.4; }
  else if (pose === 'moan') { u.head.rotation.x = -0.7; u.armL.rotation.x = u.armR.rotation.x = -2.9 + sin(a * 0.4) * 0.15; u.body.rotation.x = -0.15; }
  else if (pose === 'puke') { const k = haltT > 0.5 ? -0.5 : 0.75; u.body.rotation.x = k; u.head.rotation.x = k * 0.6; u.armL.rotation.x = u.armR.rotation.x = -0.4; }
  else if (pose === 'rumble') { u.body.rotation.x = 0.35; u.armL.rotation.x = u.armR.rotation.x = -0.9; const w = 1 + abs(sin(played * 16)) * 0.12; u.body.scale.set(w, 1, w * 1.1); y += abs(sin(played * 20)) * 0.02; }
  else if (pose === 'crouch') { u.body.rotation.x = 0.9; u.body.position.y = -0.3; u.armL.rotation.x = u.armR.rotation.x = 0.4; u.head.rotation.x = -0.8; }
  else if (pose === 'recoil') { u.body.rotation.x = -0.3; u.armL.rotation.x = -2.4; u.armR.rotation.x = -2.2; u.head.rotation.z = sin(a) * 0.4; }
  else if (pose === 'roll') { /* curled up in a ball, tumbling forward round its middle */ const r = played * 12 + Z.idle, h = 0.85; u.mesh.rotation.x = r; u.mesh.position.set(0, h * (1 - cos(r)), -h * sin(r)); u.body.rotation.x = 1.0; u.head.rotation.x = 0.6; u.armL.rotation.x = u.armR.rotation.x = 0.6; u.legL.rotation.x = u.legR.rotation.x = -1.3; y += 0.02; }
  else if (pose === 'wheel') { /* a cartwheel: arms and legs out like a star, turning round its middle */ const r = played * 8 + Z.idle, h = 1.1; u.mesh.rotation.z = r; u.mesh.position.set(h * sin(r), h * (1 - cos(r)), 0); u.armL.rotation.x = u.armR.rotation.x = -3; u.armL.rotation.z = 0.5; u.armR.rotation.z = -0.5; u.legL.rotation.z = 0.45; u.legR.rotation.z = -0.45; y += 0.02; }
  else if (pose === 'bounce') { y += abs(sin(played * 6 + Z.idle)) * 0.7; u.armL.rotation.x = u.armR.rotation.x = -2.8; }
  else if (pose === 'float') { y += 0.95 + sin(played * 2 + Z.idle) * 0.12; u.armL.rotation.z = 1.3; u.armR.rotation.z = -1.3; u.armL.rotation.x = u.armR.rotation.x = 0; const w = 1.5 + sin(played * 3 + Z.idle) * 0.08; u.body.scale.set(w, 1.05, w); }
  else if (pose === 'twitch') { u.head.rotation.z = sin(played * 40 + Z.idle) * 0.3; u.armL.rotation.x += sin(played * 33) * 0.4; u.body.rotation.z = sin(played * 37 + Z.idle) * 0.08; }
  else if (pose === 'stroll') { u.armL.rotation.x = -0.2 + sin(ph) * 0.2; u.armR.rotation.x = -0.2 - sin(ph) * 0.2; u.body.rotation.x = -0.12; u.head.rotation.x = -0.2; u.head.rotation.z = 0; }
  else if (pose === 'sing') { u.head.rotation.x = -0.6; u.armR.rotation.x = -2.2; u.armR.rotation.z = -0.5; u.armL.rotation.x = -0.6; u.armL.rotation.z = 0.9; u.body.rotation.y = sin(played * 3 + Z.idle) * 0.3; }
  else if (pose === 'scream') { u.head.rotation.x = -0.9; u.armL.rotation.x = u.armR.rotation.x = 0.5; u.armL.rotation.z = 0.8; u.armR.rotation.z = -0.8; u.head.scale.setScalar(1.5 + sin(played * 30) * 0.1); }
  else if (pose === 'panic') { u.armL.rotation.x = u.armR.rotation.x = -2.9 + sin(played * 20 + Z.idle) * 0.4; y += abs(sin(played * 14 + Z.idle)) * 0.1; }
  if (pose !== 'rumble' && pose !== 'float' && u.body.scale.x !== 1) u.body.scale.set(1, 1, 1); if (pose !== 'scream' && u.head.scale.x !== 1) u.head.scale.setScalar(1);
  // little gags when it has nothing to do: a head scratch, a head that spins right round, a look about
  if (!mv && !Z.pound && !pose && Z.mode === 'go') { if (!Z.gag && Math.random() < dt * 0.05) Z.gag = { k: (Math.random() * 5) | 0, t: 0 };
    if (Z.gag) { const G2 = Z.gag; G2.t += dt; if (G2.k === 0) { u.armR.rotation.x = -2.7; u.armR.rotation.z = -0.3 + sin(G2.t * 18) * 0.15; u.head.rotation.z = 0.35; } else if (G2.k === 1) u.head.rotation.y = G2.t * 9; else if (G2.k === 3) { /* an arm drops off; it looks, then it is back */ u.armL.visible = G2.t > 1.0; u.head.rotation.z = -0.5; } else if (G2.k === 4) { /* a big burp */ u.body.rotation.x = -0.25; if (!G2.done && G2.t > 0.4) { G2.done = 1; if (Math.random() < 0.5) say('bubble'); fx.puff('smoke', V3(p.x, 0.5, p.z), 0.25); } } else { u.head.rotation.y = sin(G2.t * 3) * 1.1; u.armL.rotation.x = -0.2; u.armR.rotation.x = -0.2; } if (G2.t > 1.4) { Z.gag = null; u.head.rotation.y = 0; } } } else if (Z.gag) { Z.gag = null; u.head.rotation.y = 0; }
  /* on the move: now and then a head on backwards, or arms flailing about */
  if (mv && !pose && Z !== leader) { if (!(Z.backT > 0) && !(Z.flailT > 0) && Math.random() < dt * 0.012) { if (Math.random() < 0.5) Z.backT = 2.4; else Z.flailT = 1.8; } }
  if (Z.backT > 0) { Z.backT -= dt; u.head.rotation.y = Z.backT > 0 ? Math.PI : 0; }
  if (Z.flailT > 0) { Z.flailT -= dt; if (mv) { u.armL.rotation.x = -2.6; u.armR.rotation.x = -2.6; u.armL.rotation.z = sin(a * 1.7) * 0.9; u.armR.rotation.z = -sin(a * 1.7 + 1) * 0.9; } if (Z.flailT <= 0) { u.armL.rotation.z = 0; u.armR.rotation.z = 0; } }
  if (Z.mode === 'go') p.y = y; }
function regroupSpot() { const lp = leader.g.position; let best = null, bd = 1e9; for (let i = 0; i < 24; i++) { const w = roadW(T.roads[(Math.random() * T.roads.length) | 0]), d = hypot(w.x - lp.x, w.z - lp.z); if (d > view * 1.25 && d < bd) { bd = d; best = w; } } return best; }
function updateFallen(dt) { for (let i = fallen.length - 1; i >= 0; i--) { const f = fallen[i]; f.t += dt; const k = min(1, f.t / 0.35); f.g.rotation.x = -1.5 * k; f.g.position.y = f.t > 1.4 ? -(f.t - 1.4) * 0.5 : 0.04 * k; if (f.t > 2.4) { scene.remove(f.g); disposeTree(f.g); fallen.splice(i, 1); } } }

// ---------- things that fly and things on the ground: spit, rocks, slime, gas ----------
let airTarget = () => null, groundFoe = () => null; /* set once the army is wired in: the nearest aircraft / ground unit to a spot, as { pos, hit() } */
const globs = [], globGeo = new THREE.SphereGeometry(0.09, 8, 6), globMat = {};
function lob(from, to, color, dur, hit, size = 1, up = 1.2) { const m = new THREE.Mesh(globGeo, globMat[color] || (globMat[color] = new THREE.MeshBasicMaterial({ color }))); m.scale.setScalar(size); scene.add(m); globs.push({ m, a: V3(from.x, (from.y || 0) + 0.45, from.z), b: V3(to.x, to.y || 0.1, to.z), t: 0, dur, hit, up }); }
function globTick(dt) { for (let i = globs.length - 1; i >= 0; i--) { const g = globs[i]; g.t += dt; const k = min(1, g.t / g.dur); g.m.position.lerpVectors(g.a, g.b, k); g.m.position.y += sin(k * PI) * g.up; if (k >= 1) { scene.remove(g.m); globs.splice(i, 1); if (g.hit) g.hit(g.b); } } }
const zones = [], zoneGeo = new THREE.CircleGeometry(1, 28); zoneGeo.rotateX(-PI / 2);
// kind 'goo' slows people and skids cars; 'gas' is a cloud. inf: it turns the people in it
function zone(kind, x, z, r, life, o = {}) { const m = new THREE.Mesh(zoneGeo, new THREE.MeshBasicMaterial({ color: o.color || (kind === 'gas' ? 0x9adf3a : kind === 'fire' ? 0xff7a1a : 0x6aff2a), transparent: true, opacity: kind === 'gas' ? 0.13 : 0.6, depthWrite: false })); m.position.set(x, kind === 'gas' ? 0.12 : 0.05, z); m.scale.setScalar(r); m.renderOrder = 2; scene.add(m); const zn = { m, kind, x, z, r, t: 0, life, tick: 0, op: m.material.opacity, ...o }; zones.push(zn); if (kind === 'gas') gasFog(zn, true); return zn; }
/* gas is a plume of green fog (Dec 13 2026, Sean: more of a plume, like green fog, like the Stink Bomber's): a burst up out of the middle,
   then low rolling puffs topped up over the whole cloud while it lasts. o.fog: its colours ([from, to]) */
function gasFog(q, first) { const c = q.fog || (q.color === 0x8a6a2a ? [0xa89a4a, 0x5a4a22] : [0xb4ec5a, 0x4a7a22]), at = { x: q.x, y: 0, z: q.z };
  if (first) fx.fog(at, q.r, { c, plume: round(8 + q.r * 4), n: round(8 + q.r * 5), life: 2.6, a: 0.6, size: 1.15 }); else fx.fog(at, q.r, { c, n: round(2 + q.r * 2), life: 2.3, a: 0.5, size: 1.1 }); }
function zoneTick(dt) { for (let i = zones.length - 1; i >= 0; i--) { const q = zones[i]; q.t += dt; if (q.grow) { q.r = min(q.max, q.r + q.grow * dt); q.m.scale.setScalar(q.r); } q.m.material.opacity = q.op * min(1, (q.life - q.t) * 1.5); if (q.kind === 'gas' && (q.fogT = (q.fogT || 0) - dt) <= 0 && q.t < q.life - 0.8) { q.fogT = 0.18; gasFog(q, false); }
    if ((q.tick -= dt) <= 0) { q.tick = 0.25; if (q.foam) { /* disinfectant: zombies in it are slowed and cannot bite */ for (const Z of horde) if (hypot(Z.g.position.x - q.x, Z.g.position.z - q.z) < q.r) { Z.slowT = 0.6; Z.scanT = max(Z.scanT, 0.6); setPrey(Z, null); } } else if (q.hurt) { for (const Z of horde.slice()) if (hypot(Z.g.position.x - q.x, Z.g.position.z - q.z) < q.r && Math.random() < q.hurt) hurtZombie(Z, 1); } else { civsIn(q.x, q.z, q.r, (c) => { const u = c.userData; if (q.inf && !u.cop ? Math.random() < 0.6 : false) infect(c); else if (u.cop) { if (q.kind === 'gas') u.stunT = max(u.stunT || 0, 2); } else u.slowT = 1.2; });
        if (q.kind === 'goo') for (const o of cars) if (hypot(o.g.position.x - q.x, o.g.position.z - q.z) < q.r + 0.3) { o.stickT = 0.6; o.g.rotation.y += 0.5; } } }
    if (q.t >= q.life) { scene.remove(q.m); q.m.material.dispose(); zones.splice(i, 1); } } }
function clearBits() { for (const g of globs) scene.remove(g.m); globs.length = 0; for (const q of zones) scene.remove(q.m); zones.length = 0; for (const k of picks) scene.remove(k.g); picks.length = 0; powers.clear(); graves.length = 0; headsOff(true); }
const lure = (c, x, z, secs) => { const u = c.userData; if (u.cop || u.mode === 'down') return; u.lure = { x, z }; u.lureT = secs; };
// a little original beat, made in code: kick, hat and a bass line. style picks the tempo and the tune
let actx = null;
function beat(secs, style = 0) { if (isMuted()) return; try { actx = actx || keepAwake(new (window.AudioContext || window.webkitAudioContext)()); const A = actx, t0 = A.currentTime + 0.05, bpm = [126, 112, 138, 96][style] || 120, sp = 60 / bpm, tune = [[0, 0, 3, 0, 5, 3, 0, 7], [0, 7, 5, 7, 3, 5, 0, 3], [0, 3, 7, 10, 7, 3, 0, 5], [0, 4, 7, 4, 9, 7, 4, 0]][style] || [0];
    const out = A.createGain(); out.gain.value = 0.16; out.connect(A.destination); out.gain.setValueAtTime(0.16, t0 + secs - 0.3); out.gain.linearRampToValueAtTime(0, t0 + secs);
    for (let i = 0; i * sp < secs; i++) { const t = t0 + i * sp, o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.16); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.18);
      for (let h = 0; h < 2; h++) { const tb = t + h * sp / 2, b = A.createOscillator(), bg = A.createGain(); b.type = style === 3 ? 'triangle' : 'sawtooth'; b.frequency.value = 82.4 * Math.pow(2, tune[(i * 2 + h) % tune.length] / 12); bg.gain.setValueAtTime(0.5, tb); bg.gain.exponentialRampToValueAtTime(0.01, tb + sp * 0.45); b.connect(bg); bg.connect(out); b.start(tb); b.stop(tb + sp * 0.5); }
      const hh = A.createOscillator(), hg = A.createGain(); hh.type = 'square'; hh.frequency.value = 6200; hg.gain.setValueAtTime(0.12, t + sp / 2); hg.gain.exponentialRampToValueAtTime(0.01, t + sp / 2 + 0.04); hh.connect(hg); hg.connect(out); hh.start(t + sp / 2); hh.stop(t + sp / 2 + 0.05); } } catch { /* no sound: carry on */ } }

// ---------- mutations: every 10 people bitten, one ordinary zombie turns into something worse. They act by themselves ----------
const sph = new THREE.SphereGeometry(0.5, 10, 8), cone = new THREE.ConeGeometry(0.5, 1, 8), bxg = new THREE.BoxGeometry(1, 1, 1), mutMat = {};
const mm = (color, glow) => mutMat[color + (glow ? 'g' : '')] || (mutMat[color + (glow ? 'g' : '')] = new THREE.MeshLambertMaterial({ color, emissive: glow ? color : 0, emissiveIntensity: glow ? 0.7 : 0 }));
// parts: [shape, colour, glows, size x y z, place x y z] on the body, in the character's own units (it stands about 2.5 tall)
const MUT = {
  spitter: { name: 'THE SPITTER', icon: '🤮', parts: [[sph, 0x7dff3a, 1, 0.6, 0.55, 0.6, 0, 1.72, 0.3]] },
  exploder: { name: 'THE EXPLODER', icon: '💥', parts: [[sph, 0xff8a2a, 1, 1.6, 1.4, 1.6, 0, 1.25, 0.1]] },
  giant: { name: 'THE GIANT', icon: '💪', s: 0.52, hp: 10, pow: 6, parts: [[bxg, 0x3a2a2a, 0, 0.5, 0.35, 0.6, -0.62, 1.78, 0], [bxg, 0x3a2a2a, 0, 0.5, 0.35, 0.6, 0.62, 1.78, 0]] },
  screamer: { name: 'THE SCREAMER', icon: '😱', parts: [[sph, 0x200000, 0, 0.45, 0.55, 0.3, 0, 2.05, 0.3], [cone, 0xff3a6a, 1, 0.9, 0.5, 0.9, 0, 2.8, 0]] },
  crawler: { name: 'THE CRAWLER', icon: '🦎', parts: [[cone, 0xb04aff, 1, 0.25, 0.7, 0.25, 0, 1.7, -0.35], [cone, 0xb04aff, 1, 0.25, 0.7, 0.25, 0, 1.25, -0.35]] },
  charger: { name: 'THE CHARGER', icon: '🐏', pow: 2, hp: 5, s: 0.31, parts: [[cone, 0xbfc4cc, 0, 0.8, 0.7, 0.8, 0, 2.65, 0.05], [bxg, 0x8a8f99, 0, 0.55, 0.4, 0.7, -0.62, 1.72, 0], [bxg, 0x8a8f99, 0, 0.55, 0.4, 0.7, 0.62, 1.72, 0]] },
  stinker: { name: 'THE STINKER', icon: '💨', parts: [[sph, 0x9a8a2a, 0, 1.2, 0.7, 1.2, 0, 1.0, -0.2]] },
  shocker: { name: 'THE SHOCKER', icon: '⚡', parts: [[cone, 0x4ae8ff, 1, 0.2, 0.7, 0.2, -0.22, 2.8, 0], [cone, 0x4ae8ff, 1, 0.2, 0.95, 0.2, 0, 2.9, 0], [cone, 0x4ae8ff, 1, 0.2, 0.7, 0.2, 0.22, 2.8, 0]] },
  party: { name: 'THE PARTY ZOMBIE', icon: '🪩', parts: [[cone, 0xff4ad8, 1, 0.5, 0.85, 0.5, 0, 2.9, 0], [sph, 0xffe24a, 1, 0.22, 0.22, 0.22, 0, 3.38, 0]] },
  reanimator: { name: 'THE REANIMATOR', icon: '🧪', parts: [[sph, 0xc04aff, 1, 0.42, 0.42, 0.42, 0, 3.15, 0]] },
  lobber: { name: 'THE LOBBER', icon: '🪨', parts: [[sph, 0x8a8a8a, 0, 0.65, 0.65, 0.65, 0.78, 1.2, 0.1]] },
  sticky: { name: 'THE STICKY ZOMBIE', icon: '🟢', parts: [[sph, 0xb6ff3a, 1, 0.95, 1.05, 0.6, 0, 1.4, -0.35], [sph, 0xb6ff3a, 1, 0.42, 0.5, 0.42, 0.3, 0.9, -0.3]] },
};
const MUT_KEYS = Object.keys(MUT), graves = []; let revived = 0, mutsGot = 0;
function dress(Z, key) { const M = MUT[key], u = Z.g.userData; Z.mut = key; Z.baseS = M.s || 0.28; Z.hp = M.hp || 3; Z.pow = M.pow || 1; Z.mcd = rnd(1, 2.5); Z.sub = 0; Z.mparts = []; if (u.mesh) { u.mesh.geometry = figureGeo('mutant', { ...u.fv, mut: key }); return; } /* the sculpted zombies: the special is built into its own body, in its horde's look */
  for (const [geo, color, glow, sx, sy, sz, x, y, z] of M.parts) { const m = new THREE.Mesh(geo, mm(color, glow)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); u.body.add(m); Z.mparts.push(m); } }
function mutate() { const pool = horde.filter((Z) => !Z.mut && Z !== leader && Z.mode === 'go'); if (!pool.length) return; const Z = pool[(Math.random() * pool.length) | 0], have = new Set(horde.map((q) => q.mut)), fresh = MUT_KEYS.filter((k) => !have.has(k)), key = (fresh.length ? fresh : MUT_KEYS)[(Math.random() * (fresh.length || MUT_KEYS.length)) | 0];
  dress(Z, key); Z.actT = 0.9; Z.actPose = 'twitch'; const p = Z.g.position; fx.shock(V3(p.x, 0.1, p.z), 1.6, 0xc04aff, 0.6); fx.sparks(V3(p.x, 0.5, p.z), 16, { speed: 4, up: 4, life: 0.6 }); say('power'); popup(V3(p.x, 0.4, p.z), MUT[key].icon + ' ' + MUT[key].name + '!', '#e0a6ff'); status(MUT[key].icon + ' MUTATION: ' + MUT[key].name, 2.6); mutsGot++; stats.muts = mutsGot; }
function mutTick(Z, dt, p, n) { const k = Z.mut; Z.mcd -= dt; Z.sub -= dt;
  if (k === 'stinker' && Z.sub <= 0) { Z.sub = 0.5; fx.puff('smoke', V3(p.x, 0.3, p.z), 0.35); civsIn(p.x, p.z, 1.1, (c) => { if (!c.userData.cop && Math.random() < 0.35) infect(c); }); }
  if (k === 'charger' && Z.dashT > 0 && Z.sub <= 0) { Z.sub = 0.15; for (const o of cars) if (!o.done && hypot(o.g.position.x - p.x, o.g.position.z - p.z) < 0.9) o.att += 10; const f = groundFoe(p, 0.9); if (f) f.hit(); fx.dust({ x: p.x, y: 0, z: p.z }, 0.4, 0, 0); }
  if (k === 'giant' && Z.sub <= 0) { Z.sub = 1.1; const f = groundFoe(p, 1.3); if (f) { f.hit(); popup(p, '💪 WHAM!', '#ffd24a'); } }
  if (Z.mcd > 0 || haltT > 0) return; Z.mcd = 1;
  if (k === 'spitter') { const c = nearCiv(p, 5.5), a = c ? null : airTarget(p, 10), f = c || a ? null : groundFoe(p, 6); if (c) { lob(p, c.position, 0x7dff3a, 0.45, (b) => civsIn(b.x, b.z, 0.55, (q) => infect(q))); Z.mcd = 2.4; } else if (a || f) { const tg = a || f; lob(p, tg.pos, 0x7dff3a, 0.6, () => { tg.hit(); }, 1.4, 0.4); Z.mcd = 2.8; } if (c || a || f) { Z.actT = 0.3; Z.actPose = 'puke'; say('splat'); } }
  else if (k === 'exploder') { let cnt = 0; civsIn(p.x, p.z, 2.6, () => cnt++); const c = nearCiv(p, 6); if (cnt >= 3 && c && hypot(c.position.x - p.x, c.position.z - p.z) < 1.3) { fx.explode(V3(p.x, 0.5, p.z), 1.4); zone('gas', p.x, p.z, 2.4, 2.6); civsIn(p.x, p.z, 2.5, (q) => infect(q)); const f = groundFoe(p, 2.4); if (f) f.hit(); jolt(0.5); say('boom'); popup(p, '💥 KABLOOEY!', '#ffb04a'); killZombie(Z, true); } else if (cnt >= 3 && c) { Z.go = { x: c.position.x, z: c.position.z }; Z.dashT = 0.6; Z.mcd = 0.3; } }
  else if (k === 'giant') { const a = airTarget(p, 9); if (a) { lob(V3(p.x, 0.8, p.z), a.pos, 0x8a8a8a, 0.7, () => { a.hit(); }, 3, 0.6); Z.mcd = 4; popup(p, '🪨', '#ffffff'); } }
  else if (k === 'screamer') { if (nearCiv(p, 4.4)) { Z.actT = 1.1; Z.actPose = 'scream'; for (let i = 0; i < 3; i++) after(i * 0.18, () => fx.shock(V3(p.x, 0.3, p.z), 2 + i * 1.3, 0xff3a6a, 0.5)); civsIn(p.x, p.z, 4.4, (c) => { c.userData.stunT = c.userData.cop ? 4 : 3; }); say('scream'); popup(p, '😱 SKREEEE!', '#ff8ab0'); Z.mcd = 9; } }
  else if (k === 'charger') { const c = nearCiv(p, 7); let o = null; if (!c && n >= NEED.car) for (const q of cars) if (!q.done && hypot(q.g.position.x - p.x, q.g.position.z - p.z) < 6) { o = q; break; } const t = c ? c.position : o ? o.g.position : null; if (t) { Z.go = { x: t.x + (t.x - p.x) * 0.3, z: t.z + (t.z - p.z) * 0.3 }; Z.dashT = 2.2; Z.mcd = 6; say('whoosh'); } }
  else if (k === 'stinker') { Z.mcd = 12; zone('gas', p.x, p.z, 0.6, 3, { grow: 4, max: 2.9, inf: true }); say('splat'); say('bubble'); popup(p, '💨 PFFFRRRT!', '#c8e86a'); for (const q of horde) if (q !== Z && hypot(q.g.position.x - p.x, q.g.position.z - p.z) < 1.8) { q.actT = 0.9; q.actPose = 'recoil'; } }
  else if (k === 'shocker') { let hit = 0; civsIn(p.x, p.z, 3.6, (c) => { if (c.userData.cop) { c.userData.stunT = 4; hit++; fx.sparks(V3(c.position.x, 0.5, c.position.z), 8, { speed: 3, up: 3, life: 0.4 }); } }); const f = groundFoe(p, 3.2); if (f) { f.hit(); hit++; } if (hit) { say('zap'); popup(p, '⚡ ZZZAP!', '#8af0ff'); fx.shock(V3(p.x, 0.3, p.z), 3.4, 0x4ae8ff, 0.4); Z.mcd = 5; } }
  else if (k === 'party') { if (nearCiv(p, 5.5)) { Z.actT = 4; Z.actPose = 'dance'; civsIn(p.x, p.z, 5.5, (c) => lure(c, p.x, p.z, 4)); popup(p, '🪩 PARTY!', '#ff8ae0'); beat(4, 2); Z.mcd = 14; } }
  else if (k === 'reanimator') { if (graves.length && revived < 8) { const g = graves.pop(); revived++; const R = addZombie(g.x, g.z, 'worker', true); fx.shock(V3(g.x, 0.1, g.z), 1, 0xc04aff, 0.5); popup(V3(g.x, 0, g.z), '🧪 IT LIVES AGAIN!', '#e0a6ff'); say('groan'); void R; Z.mcd = 12; } }
  else if (k === 'lobber') { let cop = null; civsIn(p.x, p.z, 7, (c) => { if (c.userData.cop && !cop) cop = c; }); const f = cop ? null : groundFoe(p, 7) || airTarget(p, 8); if (cop) { lob(p, cop.position, 0x8a8a8a, 0.6, (b) => civsIn(b.x, b.z, 0.6, (q) => { if (q.userData.cop) infect(q); else q.userData.stunT = 2; }), 2); Z.mcd = 3.2; } else if (f) { lob(p, f.pos, 0x8a8a8a, 0.7, () => { f.hit(); }, 2, 0.8); Z.mcd = 3.2; } }
  else if (k === 'sticky') { const c = nearCiv(p, 5.5, (q) => q.userData.mode === 'flee'); if (c) { lob(p, c.position, 0xb6ff3a, 0.5, (b) => zone('goo', b.x, b.z, 1.15, 6), 1.6); Z.mcd = 4.5; } } }

// ---------- special abilities: one more with every Z level. Small round buttons, bottom right (keys 1 to 5) ----------
const ABIL = [{ k: 'bell', icon: '🔔', name: 'DINNER BELL', cd: 18 }, { k: 'puke', icon: '🤮', name: 'PROJECTILE PUKE', cd: 24 }, { k: 'sbd', icon: '💨', name: 'SILENT BUT DEADLY', cd: 34 }, { k: 'rave', icon: '🪩', name: 'ZOMBIE RAVE', cd: 45 }, { k: 'stamp', icon: '🐾', name: 'THE DEAD STAMPEDE', cd: 50 }];
let topZ = 1, stampT = 0, raveT = 0; const abilBox = document.createElement('div');
abilBox.style.cssText = 'position:fixed;right:8px;bottom:64px;display:flex;flex-direction:row-reverse;flex-wrap:wrap-reverse;justify-content:flex-start;width:138px;gap:6px;z-index:6;touch-action:none';
$('ta').appendChild(abilBox); { const lift = () => { abilBox.style.bottom = (innerWidth < 600 ? 116 : 64) + 'px'; }; lift(); addEventListener('resize', lift); }
for (const [i, A] of ABIL.entries()) { const b = document.createElement('button'); b.style.cssText = 'width:42px;height:42px;border-radius:50%;border:2px solid #7dff3a;background:#12240fdd;color:#fff;font-size:20px;line-height:1;padding:0;display:none;position:relative;box-shadow:0 0 8px #7dff3a66'; b.title = A.name; b.innerHTML = A.icon + '<i style="position:absolute;inset:0;border-radius:50%;background:#000a;color:#fff;font:900 14px sans-serif;display:none;align-items:center;justify-content:center;font-style:normal"></i>'; A.b = b; A.o = b.firstElementChild; A.t = 0;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); unlockAudio(); doAbility(i); }); abilBox.appendChild(b); }
function abilHud(dt) { for (const [i, A] of ABIL.entries()) { A.t -= dt; const on = topZ > i, s = on ? '' : 'none'; if (A.b.style.display !== s) { A.b.style.display = s; } if (!on) continue; const c = A.t > 0 ? String(Math.ceil(A.t)) : ''; if (A.o.textContent !== c) { A.o.textContent = c; A.o.style.display = c ? 'flex' : 'none'; } } }
function doAbility(i) { const A = ABIL[i]; if (state !== 'play' || !A || topZ <= i || A.t > 0 || haltT > 0) return; A.t = A.cd; const lp = leader.g.position, mid = hordeMid.clone(); banner(A.icon + ' ' + A.name + '!'); stats.abil = (stats.abil || 0) + 1;
  if (A.k === 'bell') { haltT = 1.6; haltPose = 'moan'; for (let j = 0; j < 3; j++) after(j * 0.35, () => { say('groan'); fx.shock(V3(lp.x, 0.2, lp.z), 3 + j * 2.4, 0xffe27a, 0.7); }); civsIn(lp.x, lp.z, 8, (c) => lure(c, lp.x, lp.z, 5.5)); }
  else if (A.k === 'puke') { haltT = 1.1; haltPose = 'puke'; say('bubble'); after(0.55, () => { say('splat'); let j = 0; for (const Z of horde) { if (j++ > 60) break; const a = rnd(0, 6.28), d = rnd(1.6, 3.8), p = Z.g.position, goo = j % 3 === 0; lob(p, V3(p.x + cos(a) * d, 0, p.z + sin(a) * d), 0x7dff3a, rnd(0.4, 0.7), (b) => { civsIn(b.x, b.z, 0.8, (c) => { if (!c.userData.cop) infect(c); else c.userData.stunT = 2; }); if (goo) zone('goo', b.x, b.z, 0.75, 5, { inf: true }); }, 1.3, 0.9); } }); }
  else if (A.k === 'sbd') { haltT = 1.5; haltPose = 'rumble'; say('bubble'); after(0.5, () => say('bubble')); after(1.25, () => { zone('gas', mid.x, mid.z, 1, 3.4, { grow: 7, max: 8, inf: true }); zone('gas', mid.x, mid.z, 0.6, 3, { grow: 5, max: 6, color: 0x8a6a2a }); fx.shock(V3(mid.x, 0.2, mid.z), 8, 0x7dff3a, 0.9); jolt(0.8); flashT = 0.25; say('boom'); say('splat'); after(0.2, () => say('splat')); popup(V3(mid.x, 0.5, mid.z), '💨 BRAAAAAP!', '#c8e86a');
      civsIn(mid.x, mid.z, 8, (c) => { if (c.userData.cop) c.userData.stunT = 5; }); slowFoes(6); for (const Z of horde) { Z.cheerT = rnd(0.8, 1.6); if (Math.random() < 0.3) { Z.actT = 1; Z.actPose = 'recoil'; } } }); }
  else if (A.k === 'rave') { raveT = 6; haltT = 6; haltPose = 'dance'; beat(6, 0); civsIn(mid.x, mid.z, 9.5, (c) => lure(c, mid.x, mid.z, 6)); after(6, () => { let got = 0; civsIn(mid.x, mid.z, hordeR + 2.6, (c) => { if (!c.userData.cop) { infect(c); got++; } }); flashT = 0.3; say('power'); hemi.color.set(0xcfe8c8); if (got) popup(V3(mid.x, 0.5, mid.z), '🪩 ' + got + ' JOIN THE DANCE!', '#ff8ae0'); for (const Z of horde) Z.cheerT = 1; }); }
  else if (A.k === 'stamp') { haltT = 1; haltPose = 'crouch'; say('roar'); after(1, () => { stampT = 7; jolt(0.7); say('roar'); say('stomp'); }); } }
addEventListener('keydown', (e) => { const i = '12345'.indexOf(e.key); if (i >= 0 && !e.repeat) doAbility(i); });
let slowFoes = () => {}; /* set when the army is wired in: stuns the army for a while */

// ---------- power-ups: pick one up with the leader and the whole horde goes silly for a few seconds ----------
const POW = [['thrill', '🕺', 'THRILL OF THE DEAD', 8], ['bull', '🐂', 'DEAD BULL', 9], ['headless', '🙃', 'HEADLESS HORDE', 9], ['conga', '💃', 'ZOMBIE CONGA', 10], ['grave', '🪦', 'GRAVE MISTAKE', 1.5], ['big', '💪', 'BIG DEAD ENERGY', 9], ['dwarf', '🧒', 'ATTACK OF THE DEAD DWARFS', 10], ['zep', '🎈', 'DEAD ZEPPELIN', 8], ['double', '👯', 'DOUBLE TROUBLE', 12],
  ['stroll', '🚶', 'SUNDAY STROLL', 10], ['brains', '🧠', 'BRAINS ON THE BRAIN', 12], ['fm', '📻', 'BRAAAAINS FM', 9], ['bowl', '🎳', 'ZOMBIE BOWLING', 8], ['lava', '🔥', 'THE FLOOR IS LAVA', 8], ['sender', '↩️', 'RETURN TO SENDER', 12], ['circus', '🎪', 'ZOMBIE CIRCUS', 9], ['bouncy', '🏀', 'BOUNCY DEAD', 9], ['karaoke', '🎤', 'ZOMBIE KARAOKE', 9]];
const picks = [], powers = new Map(), pickTex = {}; let pickT = 10, powFx = 0, nukeT = 0, hordeSlowT = 0;
function pickSprite(icon) { let t = pickTex[icon]; if (!t) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#1a0f2ecc'; x.beginPath(); x.arc(48, 48, 44, 0, 6.2832); x.fill(); x.lineWidth = 6; x.strokeStyle = '#ffe24a'; x.stroke(); x.font = '52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(icon, 48, 52); t = pickTex[icon] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.renderOrder = 8; return s; }
function addPick(key, x, z) { const P = POW.find((q) => q[0] === key) || POW[(Math.random() * POW.length) | 0]; if (x == null) { const lp = leader.g.position; for (let i = 0; i < 40; i++) { const w = roadW(T.roads[(Math.random() * T.roads.length) | 0]), d = hypot(w.x - lp.x, w.z - lp.z); if (d > 5 && d < 17) { x = w.x; z = w.z; break; } } if (x == null) return; }
  const g = pickSprite(P[1]); g.position.set(x, 0.7, z); g.scale.setScalar(0.9); scene.add(g); picks.push({ g, P, x, z, t: 0 }); }
/* HEADLESS HORDE: the heads come off and bounce about on their own, then pop back on */
const heads = [], headGeo = new THREE.SphereGeometry(0.085, 8, 6), eyeGeo = new THREE.SphereGeometry(0.022, 5, 4), headMat = new THREE.MeshLambertMaterial({ color: 0x8fce5a }), eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
function headsOn() { headsOff(true); let n = 0; for (const Z of horde) { if (n++ >= 40) break; const m = new THREE.Mesh(headGeo, headMat); for (const sx of [-1, 1]) { const e = new THREE.Mesh(eyeGeo, eyeMat); e.position.set(sx * 0.035, 0.02, 0.075); m.add(e); } m.position.set(Z.g.position.x, 0.55, Z.g.position.z); scene.add(m); heads.push({ m, vx: rnd(-1.2, 1.2), vz: rnd(-1.2, 1.2), vy: rnd(2.2, 3.6), sp: rnd(-9, 9) }); } say('pop'); }
function headsOff(quiet) { for (const h of heads) { if (!quiet) fx.dust({ x: h.m.position.x, y: h.m.position.y, z: h.m.position.z }, 0.3, 0, 0); scene.remove(h.m); } if (heads.length && !quiet) say('pop'); heads.length = 0; }
function headsTick(dt) { for (const h of heads) { const p = h.m.position; h.vy -= 9 * dt; p.x += h.vx * dt; p.z += h.vz * dt; p.y += h.vy * dt; h.m.rotation.x += h.sp * dt; h.m.rotation.z += h.sp * 0.6 * dt;
    if (p.y < 0.09) { p.y = 0.09; h.vy = rnd(2.2, 3.8); h.vx = h.vx * 0.5 + (hordeMid.x - p.x) * 0.35 + rnd(-0.9, 0.9); h.vz = h.vz * 0.5 + (hordeMid.z - p.z) * 0.35 + rnd(-0.9, 0.9); h.sp = rnd(-10, 10); } } }
function startPower(P) { const [key, icon, name, secs] = P; powers.set(key, secs); banner(icon + ' ' + name + '!'); say('power'); flashT = 0.15; stats.pows = (stats.pows || 0) + 1; const lp = leader.g.position; if (key === 'headless') headsOn();
  if (key === 'grave') { for (let i = 0; i < 6; i++) after(i * 0.2, () => { const a = rnd(0, 6.28), r = rnd(0.8, 2.4), Z = addZombie(lp.x + cos(a) * r, lp.z + sin(a) * r, OUTFITS[(Math.random() * 8) | 0], true); collide(Z.g.position, 0.14); fx.dust({ x: Z.g.position.x, y: 0, z: Z.g.position.z }, 0.7, 0, 0); say('groan'); }); }
  if (key === 'thrill') beat(secs, 1); if (key === 'conga') beat(secs, 3); if (key === 'fm') beat(secs, 2); if (key === 'karaoke') beat(secs, 3); if (key === 'stroll') beat(secs, 3); }
function endPower(key) { if (key === 'headless') headsOff(); if (key === 'zep') { /* they come down with a splat */ jolt(0.5); say('splat'); for (const Z of horde) if (Math.random() < 0.3) fx.dust({ x: Z.g.position.x, y: 0, z: Z.g.position.z }, 0.5, 0, 0); civsIn(hordeMid.x, hordeMid.z, hordeR + 0.6, (c) => { if (!c.userData.cop) infect(c); }); for (const Z of horde) collide(Z.g.position, 0.14); } }
// what all of it adds up to this frame
function mods(dt) { const M = MOD; M.speed = 1; M.scale = 1; M.resist = 0; M.sight = 0; M.bite = 0; M.wreck = 1; M.double = false; M.anim = null; M.fly = false; M.conga = false; M.headless = false; M.lure = 0; M.fire = false; M.sender = false; M.bowl = false;
  for (const [k, t] of powers) { if (t - dt <= 0) { powers.delete(k); endPower(k); continue; } powers.set(k, t - dt);
    if (k === 'thrill') { M.anim = 'dance'; M.lure = 6; M.speed *= 0.85; } else if (k === 'bull') { M.speed *= 1.8; M.anim = 'twitch'; } else if (k === 'headless') { M.headless = true; M.speed *= 1.15; M.resist = max(M.resist, 0.35); } else if (k === 'conga') { M.conga = true; M.anim = 'dance'; M.bite += 0.25; }
    else if (k === 'big') { M.scale *= 1.9; M.wreck *= 3; M.bite += 0.2; } else if (k === 'dwarf') { M.scale *= 0.55; M.speed *= 1.45; } else if (k === 'zep') { M.fly = true; M.anim = 'float'; M.speed *= 1.1; } else if (k === 'double') M.double = true; else if (k === 'stroll') { M.speed *= 0.6; M.resist = max(M.resist, 0.85); M.anim = 'stroll'; }
    else if (k === 'brains') { M.sight += 5; M.speed *= 1.15; } else if (k === 'fm') M.lure = max(M.lure, 9); else if (k === 'bowl') { M.anim = 'roll'; M.speed *= 1.6; M.bite += 0.35; M.bowl = true; } else if (k === 'lava') { M.speed *= 1.5; M.anim = 'panic'; M.fire = true; M.wreck *= 1.5; } else if (k === 'sender') { M.resist = max(M.resist, 0.5); M.sender = true; }
    else if (k === 'circus') { M.anim = 'wheel'; M.speed *= 1.25; M.bite += 0.2; } else if (k === 'bouncy') { M.anim = 'bounce'; M.bite += 0.3; M.speed *= 1.1; } else if (k === 'karaoke') { M.anim = 'sing'; M.lure = max(M.lure, 6.5); } }
  if (stampT > 0) { stampT -= dt; M.speed *= 2; M.resist = max(M.resist, 0.6); M.wreck *= 2; M.bowl = true; M.bite += 0.2; }
  if (nukeT > 0) { nukeT -= dt; M.speed *= 1.4; M.wreck *= 2.5; M.bite += 0.5; M.sight += 2; M.resist = max(M.resist, 0.5); if (nukeT <= 0) banner('THE GLOW FADES'); }
  if (hordeSlowT > 0) { hordeSlowT -= dt; M.speed *= 0.55; }
  if (raveT > 0) { raveT -= dt; hemi.color.setHSL((played * 0.9) % 1, 0.85, 0.7); if (raveT <= 0) hemi.color.set(0xcfe8c8); }
  // the showy side: lures, flames, dust, brain markers
  if ((powFx -= dt) <= 0 && leader) { powFx = 0.3; const lp = leader.g.position, n = horde.length, pickZ = () => horde[(Math.random() * n) | 0].g.position;
    if (M.lure) civsIn(lp.x, lp.z, M.lure, (c) => lure(c, lp.x, lp.z, 1)); if (M.fire) for (let i = 0; i < 3; i++) { const p = pickZ(); fx.puff('flame', V3(p.x, 0.12, p.z), 0.3); }
    if (stampT > 0 || M.bowl) for (let i = 0; i < 2; i++) { const p = pickZ(); fx.dust({ x: p.x, y: 0, z: p.z }, 0.5, 0, 0); } if (M.bowl) for (const o of cars) if (!o.done && hypot(o.g.position.x - hordeMid.x, o.g.position.z - hordeMid.z) < hordeR + 0.5) o.att += 14;
    if (powers.has('brains')) { let i = 0; civsIn(lp.x, lp.z, 8, (c) => { if (i++ < 5) popup(c.position, '🧠', '#ff9ad0'); }); } if (powers.has('karaoke') && Math.random() < 0.6) popup(pickZ(), ['🎵', '🎶', 'LAAA!'][(Math.random() * 3) | 0], '#ffe27a');
    if (nukeT > 0) { const p = pickZ(); fx.shock(V3(p.x, 0.06, p.z), 0.5, 0x7dff3a, 0.4); civsIn(hordeMid.x, hordeMid.z, hordeR + 1.5, (c) => { if (!c.userData.cop && Math.random() < 0.25) infect(c); }); } }
  // pickups: a few on the streets at a time
  if (state === 'play') { if ((pickT -= dt) <= 0) { pickT = 13; if (picks.length < 3) addPick(); } const lp = leader.g.position;
    for (let i = picks.length - 1; i >= 0; i--) { const k = picks[i]; k.t += dt; k.g.position.y = 0.7 + sin(k.t * 3) * 0.12; if (hypot(k.x - lp.x, k.z - lp.z) < 0.8) { scene.remove(k.g); picks.splice(i, 1); startPower(k.P); } else if (k.t > 60) { scene.remove(k.g); picks.splice(i, 1); } } } }
const powerLine = () => { let s = ''; for (const [k, t] of powers) { const P = POW.find((q) => q[0] === k); s += ' · ' + P[1] + Math.ceil(t) + 's'; } if (stampT > 0) s += ' · 🐾' + Math.ceil(stampT) + 's'; if (nukeT > 0) s += ' · ☢️' + Math.ceil(nukeT) + 's'; return s; };

// ---------- townsfolk and police ----------
const shots = []; { const m = new THREE.LineBasicMaterial({ color: 0xfff2a0 }); for (let i = 0; i < 6; i++) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(), V3()]), m); l.visible = false; l.frustumCulled = false; scene.add(l); shots.push({ l, t: 0 }); } }
let shotI = 0; function tracer(a, b, ya = 0.42) { const s = shots[shotI++ % shots.length], at = s.l.geometry.attributes.position; at.setXYZ(0, a.x, ya, a.z); at.setXYZ(1, b.x, 0.38, b.z); at.needsUpdate = true; s.l.visible = true; s.t = 0.07; }
function nearestZombie(p, r) { let best = null, bd = r; for (const Z of horde) { const d = hypot(Z.g.position.x - p.x, Z.g.position.z - p.z); if (d < bd) { bd = d; best = Z; } } return best; }
let turnBudget = 4; /* at most this many rise as zombies in one frame, so a mass infection never stalls the game */
function updatePeople(dt) { turnBudget = 4; const zl = zLevel(horde.length), notice = NOTICE[zl - 1];
  for (let i = people.length - 1; i >= 0; i--) { const p = people[i], u = p.userData, pos = p.position; u.t += dt;
    if (u.mode === 'down') { const k = min(1, u.t / 0.22); p.rotation.x = -1.45 * k; pos.y = 0.05 * k; if (u.t > 0.25) p.rotation.z = sin(u.t * 46) * 0.16; if (u.t > 1.3 && turnBudget > 0) { turnBudget--; p.rotation.z = 0; turn(p); } continue; }
    if (u.stunT > 0) { u.stunT -= dt; animateWalk(p, dt, 0); if (!u.far) { u.head.rotation.z = sin(u.t * 9) * 0.3; } continue; }
    if (u.lureT > 0) { /* hypnotised: it wanders towards the horde, arms swaying */ u.lureT -= dt; const dx = u.lure.x - pos.x, dz = u.lure.z - pos.z, d = hypot(dx, dz) || 1; if (d > 0.5) { pos.x += dx / d * 1.0 * dt; pos.z += dz / d * 1.0 * dt; collide(pos, 0.15); face(p, dx, dz, dt); } animateWalk(p, dt, d > 0.5 ? 0.6 : 0); if (!u.far) { u.armL.rotation.x = -2.6 + sin(u.t * 6) * 0.5; u.armR.rotation.x = -2.6 - sin(u.t * 6) * 0.5; } u.mode = 'calm'; u.threat = null; continue; }
    if ((u.scanT -= dt) <= 0) { u.scanT = 0.25; u.threat = nearestZombie(pos, u.cop ? 9 : notice + (u.mode === 'flee' ? 1.5 : 0)); }
    let vx = 0, vz = 0; const th = u.threat && horde.indexOf(u.threat) >= 0 ? u.threat.g.position : null;
    if (u.cop && u.riot) { if (th) { const dx = th.x - pos.x, dz = th.z - pos.z, d = hypot(dx, dz) || 1; face(p, dx, dz, dt); if (d > 0.45) { vx = dx / d * 1.15; vz = dz / d * 1.15; } if (d < 0.65 && (u.shootT -= dt) <= 0 && blindT <= 0) { u.shootT = 1.3; say('crunch'); fx.sparks(V3(th.x, 0.4, th.z), 3, { speed: 2, up: 2, life: 0.25 }); if (Math.random() < 0.5) hurtZombie(u.threat, 1); } } }
    else if (u.cop) { if (th) { const dx = th.x - pos.x, dz = th.z - pos.z, d = hypot(dx, dz) || 1; if (d > 4.2) { vx = dx / d * 1.0; vz = dz / d * 1.0; } else { if (d < 1.7) { vx = -dx / d * 0.9; vz = -dz / d * 0.9; } face(p, dx, dz, dt);
          if ((u.shootT -= dt) <= 0 && blindT <= 0) { u.shootT = rnd(1.6, 2.5) / max(0.6, RK.foe); tracer(pos, th); say('gun'); if (Math.random() < 0.4) hurtZombie(u.threat, 1); } } } }
    else if (th) { if (u.mode === 'calm') { u.mode = 'stare'; u.t = 0; u.react = rnd(0.3, 0.9) / (0.6 + zl * 0.4); u.goal = null; if (Math.random() < 0.3) popup(pos, '!', '#ffffff'); }
      const dx = pos.x - th.x, dz = pos.z - th.z, d = hypot(dx, dz) || 1; if (u.mode === 'stare') { face(p, -dx, -dz, dt); if (u.t > u.react) { u.mode = 'flee'; u.t = 0; crowdHit(1, 2); if (Math.random() < 0.25) say('scream'); } } /* (two or more starting to run at once: the crowd screams) */
      else { u.tire += dt; const s = stink || u.tire % 7 > 4.2 ? CIV.tired : CIV.run; vx = dx / d * s; vz = dz / d * s; } }
    else { if (u.mode !== 'calm' && u.mode !== 'out') { u.mode = 'calm'; u.wait = rnd(0.5, 2); } if (u.mode === 'out') { /* just out of a wrecked building: run from the door */ vx = u.ox; vz = u.oz; if (u.t > 2.2) u.mode = 'calm'; }
      else if (u.wait > 0) u.wait -= dt; else { if (!u.goal) { const w = roadW(T.roads[(Math.random() * T.roads.length) | 0]); if (hypot(w.x - pos.x, w.z - pos.z) < 12) u.goal = V3(w.x + rnd(-1, 1), 0, w.z + rnd(-1, 1)); }
        if (u.goal) { const gx = u.goal.x - pos.x, gz = u.goal.z - pos.z, gd = hypot(gx, gz); if (gd < 0.4 || u.t > 20) { u.goal = null; u.wait = rnd(1, 4); u.t = 0; } else { vx = gx / gd * CIV.walk; vz = gz / gd * CIV.walk; } } } }
    if (u.slowT > 0) { u.slowT -= dt; vx *= 0.4; vz *= 0.4; }
    pos.x += vx * dt; pos.z += vz * dt; if (collide(pos, 0.15) && u.mode === 'flee') { /* cornered against a wall: run along it */ const s = CIV.run * 0.8 * dt; if (hitN.x) pos.z += (vz >= 0 ? 1 : -1) * s; else pos.x += (vx >= 0 ? 1 : -1) * s; collide(pos, 0.15); }
    const sp = hypot(vx, vz); u.panic = u.mode === 'flee'; if (sp > 0.05) face(p, vx, vz, dt); animateWalk(p, dt, sp / 1.6); if (u.mode === 'flee' && !u.far) { u.armL.rotation.x = u.armR.rotation.x = -2.8 + sin(u.t * 16) * 0.3; } }
  for (const s of shots) if (s.t > 0 && (s.t -= dt) <= 0) s.l.visible = false; }
let copT = 0; const copsAlive = () => people.reduce((a, p) => a + (p.userData.cop ? 1 : 0), 0);
/* BARRICADES: from Z4 the army blocks streets. Zombies pressed against one smash it down */
const barrs = []; let barrT = 12;
function addBarr() { const lp = leader.g.position; for (let k = 0; k < 50; k++) { const c = T.roads[(Math.random() * T.roads.length) | 0], [cx, cy] = c, ex = isRoad(cx + 1, cy) && isRoad(cx - 1, cy), ey = isRoad(cx, cy + 1) && isRoad(cx, cy - 1); if (ex === ey) continue; const w = roadW(c), d0 = hypot(w.x - lp.x, w.z - lp.z); if (d0 < view * 1.05 || d0 > view * 1.05 + 7) continue;
    const n = roadW(ex ? [cx + 1, cy] : [cx, cy + 1]), cell = hypot(n.x - w.x, n.z - w.z), alongX = abs(n.x - w.x) > abs(n.z - w.z), hw = alongX ? 0.16 : cell * 0.5, hd = alongX ? cell * 0.5 : 0.16, g = new THREE.Group(), len = cell;
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(len / 4 - 0.02, 0.34, 0.14), new THREE.MeshLambertMaterial({ color: i % 2 ? 0xffffff : 0xff7a1a })); m.position.set(-len / 2 + len / 8 + i * len / 4, 0.3, 0); g.add(m); }
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(len / 5 - 0.02, 0.13, 0.26), new THREE.MeshLambertMaterial({ color: 0x8a7a55 })); m.position.set(-len / 2 + len / 10 + i * len / 5, 0.065, 0); g.add(m); }
    g.position.set(w.x, 0, w.z); if (alongX) g.rotation.y = Math.PI / 2; scene.add(g); const far = alongX ? Math.sign(w.x - lp.x || 1) : Math.sign(w.z - lp.z || 1);
    barrs.push({ g, x: w.x, z: w.z, hw, hd, hp: 26, max: 26, fxT: 0 }); for (const o of [-0.35, 0.35]) addCop(alongX ? w.x + far * 0.5 : w.x + o, alongX ? w.z + o : w.z + far * 0.5); stats.barrs = (stats.barrs || 0) + 1; status('🚧 BARRICADE! PILE ON TO SMASH IT', 2.4); return; } }
function barrTick(dt) { if (ZLV >= 4 && barrs.length < 3 && (barrT -= dt) <= 0) { barrT = 26; addBarr(); }
  for (let i = barrs.length - 1; i >= 0; i--) { const b = barrs[i]; let n = 0; for (const Z of horde) { const p = Z.g.position, dx = p.x - b.x, dz = p.z - b.z; if (abs(dx) < b.hw + 0.14 && abs(dz) < b.hd + 0.14 && !(Z.climb > 0.4) && !MOD.fly) { n++; if (b.hw < b.hd) p.x = b.x + (dx < 0 ? -1 : 1) * (b.hw + 0.14); else p.z = b.z + (dz < 0 ? -1 : 1) * (b.hd + 0.14); } }
    if (n) { b.hp -= n * dt * 1.1 * (MOD.wreck || 1) * (MOD.bowl ? 6 : 1); b.g.rotation.z = sin(played * 30) * 0.05; if ((b.fxT -= dt) <= 0) { b.fxT = 0.3; fx.sparks(V3(b.x, 0.3, b.z), 4, { speed: 3, up: 2, life: 0.3 }); say('crunch'); } } else b.g.rotation.z = 0;
    if (b.hp <= 0) { fx.dust({ x: b.x, y: 0.2, z: b.z }, 0.9, 0, 0); fx.sparks(V3(b.x, 0.3, b.z), 14, { speed: 5, up: 4, life: 0.5 }); say('boom'); jolt(0.25); award(200, V3(b.x, 0.3, b.z), 'BARRICADE'); scene.remove(b.g); barrs.splice(i, 1); } } }
function clearBarrs() { for (const b of barrs) scene.remove(b.g); barrs.length = 0; barrT = 12; }
function police(dt) { if (horde.length < 8 && !stats.copsCame) return; copT -= dt; if (copT > 0 || copsAlive() >= 2 + lvT()) return; copT = 22; const lp = leader.g.position;
  for (let k = 0; k < 40; k++) { const w = roadW(T.roads[(Math.random() * T.roads.length) | 0]), d = hypot(w.x - lp.x, w.z - lp.z); if (d < view * 1.15 || d > view * 1.15 + 8) continue; addCop(w.x - 0.3, w.z); addCop(w.x + 0.3, w.z); stats.copsCame = (stats.copsCame || 0) + 2; const riot = ZLV >= 3 || level >= 3; if (riot) { addCop(w.x, w.z - 0.4, true); addCop(w.x, w.z + 0.4, true); stats.riot = (stats.riot || 0) + 2; } status(riot ? '🛡️ RIOT POLICE! SHIELDS TAKE 3 BITES' : '🚓 POLICE! THEY SHOOT: BITE THEM', 2.4); say('neenaw'); return; } }
const traffic = createTraffic(), LO = { x: 0, z: 0 }; /* cars and tanks don't drive through each other (vehicleHits.js) */
function updateCars(dt) { const lp = leader.g.position;
  for (let i = cars.length - 1; i >= 0; i--) { const o = cars[i], g = o.g, att = o.att; o.att = 0;
    if (att > 0) { o.zhp -= att * dt * (1 + horde.length / 50); g.rotation.z = sin(played * 19) * min(0.2, 0.05 * att); g.position.y = abs(sin(played * 19)) * 0.04; if ((o.fxT = (o.fxT || 0) - dt) <= 0) { o.fxT = 0.3; fx.sparks(V3(g.position.x, 0.4, g.position.z), 4, { speed: 3, up: 2, life: 0.3 }); say('crunch'); }
      if (o.zhp <= 0) { wreckCar(o); cars.splice(i, 1); } if (att >= 2) continue; } else { g.rotation.z *= 0.8; g.position.y = 0; }
    if (o.stickT > 0) { o.stickT -= dt; continue; } if (o.wrecked) { wreckTick(o, dt, fx); continue; } /* crashed: it stays where it is, smoking, for the horde to break open */
    const dx = g.position.x - lp.x, dz = g.position.z - lp.z, d = hypot(dx, dz) || 1, scared = d < 3 + sqrt(horde.length) * 0.5;
    if (o.tq && o.tq.reroute && o.k < 1) { o.tq.reroute = false; const s = o.at; o.at = o.to; o.to = s; o.k = 1 - o.k; o.prev = null; } /* stuck behind something: turn round */
    if (!att && traffic.hold(o, g.position, g.rotation.y, 0.75, 0.36, dt, scared)) continue; /* waits behind whatever is in front; running from the horde, it doesn't */
    /* cars keep to the road. A scared one turns round if it is heading for the horde, puts its foot down, and at each corner takes the street that leads away;
       only when no street leads away does it cut across a park or the pavement. A car left off the road heads back to the nearest street */
    o.flipT = (o.flipT || 0) - dt; if (scared && o.flipT <= 0) { const wa = roadW(o.at), wb = roadW(o.to); if (hypot(wb.x - lp.x, wb.z - lp.z) < hypot(wa.x - lp.x, wa.z - lp.z) - 0.1) { const t = o.at; o.at = o.to; o.to = t; o.k = 1 - o.k; o.prev = null; o.flipT = 1.2; } }
    o.k += dt * 2.3 * (att ? 0.35 : scared ? 1.8 : 1) / CELL; if (o.k >= 1) { o.prev = o.at; o.at = o.to; const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [o.at[0] + x, o.at[1] + y]).filter(([x, y]) => isRoad(x, y) && !(o.prev && x === o.prev[0] && y === o.prev[1]));
      let opts = near.filter(([x, y]) => isDrive(x, y)); const dL = (q) => { const w = roadW(q); return hypot(w.x - lp.x, w.z - lp.z); };
      if (scared) { const here = dL(o.at), away = (q) => dL(q) > here + 0.1; if (!opts.some(away) && near.some(away)) opts = near.filter(away); }
      else if (!opts.length && !isDrive(o.at[0], o.at[1])) { const back = near.filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => isDrive(x + u, y + v))); opts = back.length ? back : near; }
      let pick = opts.length ? opts[(Math.random() * opts.length) | 0] : o.prev || o.at; if (scared && opts.length > 1) { let bd = -1; for (const q of opts) { const w = roadW(q), dq = hypot(w.x - lp.x, w.z - lp.z); if (dq > bd) { bd = dq; pick = q; } } } o.to = pick.slice(); o.k = 0; }
    const a = roadW(o.at), b = roadW(o.to); laneOff(a.x, a.z, b.x, b.z, LO); const e = min(1, dt * 6); o.lx = (o.lx || 0) + (LO.x - (o.lx || 0)) * e; o.lz = (o.lz || 0) + (LO.z - (o.lz || 0)) * e; /* on the right-hand side of the street, easing across at the corners */
    const ez = max(0, 1 - dt * 0.7); o.sx = (o.sx || 0) * ez; o.sz = (o.sz || 0) * ez; o.qx = a.x + (b.x - a.x) * o.k + o.lx; o.qz = a.z + (b.z - a.z) * o.k + o.lz; g.position.x = o.qx + o.sx; g.position.z = o.qz + o.sz; /* (sx, sz: the shove it got from another vehicle, eased off) */ if (a.x !== b.x || a.z !== b.z) { let dr = atan2(b.x - a.x, b.z - a.z) - g.rotation.y; dr = atan2(sin(dr), cos(dr)); g.rotation.y += dr * min(1, dt * 8); } }
  /* nothing drives through anything else: traffic, the army's tanks and the parked cars (a car running flat out into something crashes) */
  { const L = []; for (const o of cars) L.push({ o, p: o.g.position, yaw: o.g.rotation.y, hl: 0.75, hw: 0.36, m: 1, fast: hypot(o.g.position.x - lp.x, o.g.position.z - lp.z) < 3 + sqrt(horde.length) * 0.5, wreck: !!o.wrecked });
    if (armyOn) for (const q of army.tanks) if (q.g) L.push({ o: q, p: q.g.position, yaw: q.g.rotation.y, hl: q.boss ? 1.5 : 1.0, hw: q.boss ? 0.9 : 0.6, m: 4 });
    for (const k of (T.city.cars || [])) if (k.userData.worldPos && k.parent) L.push({ o: k, p: k.userData.worldPos(), yaw: k.rotation.y, hl: 0.85, hw: 0.42, m: 0 });
    if (armyOn) for (const q of army.launchers) if (q.g && q.g.parent) L.push({ o: q, p: q.g.position, yaw: q.g.rotation.y, hl: 1.0, hw: 0.55, m: 0 });
    if (foesOn) for (const u of foes.units) if (!u.dead && !u.F.man && !u.F.fly && u.F.spd) L.push({ o: u, p: u.pos, yaw: 0, hl: u.F.r + 0.15, hw: u.F.r + 0.15, m: 4 });
    if (boss && !boss.done && boss.g && boss.def.k !== 'sheriff' && boss.def.k !== 'hero') L.push({ o: boss, p: boss.g.position, yaw: 0, hl: boss.def.k === 'apu' ? 1.5 : 0.8, hw: boss.def.k === 'apu' ? 1.5 : 0.8, m: 6 });
    for (const w of wrecks) if (w.g.parent && w.t >= 0.6) L.push({ o: w, p: w.g.position, yaw: w.g.rotation.y, hl: 0.7, hw: 0.4, m: 0 });
    traffic.step(L, dt, (o) => { if (cars.includes(o) && !o.done) { wreck(o, fx, sfxSafe); o.k = Math.min(o.k, 0.999); } });
    for (const o of cars) if (o.qx != null && !o.wrecked && !(o.stickT > 0)) { o.sx = min(0.7, max(-0.7, o.g.position.x - o.qx)); o.sz = min(0.7, max(-0.7, o.g.position.z - o.qz)); } }
  for (const w of wrecks) if (w.t < 0.6) { w.t += dt; const k = min(1, w.t / 0.6), g = w.g; /* flipped on its roof, squashed flat, or spun and dumped on its side */ if (w.v === 0) { g.rotation.z = k * PI; g.position.y = sin(k * PI) * 1.1 + k * 0.5; } else if (w.v === 1) { g.scale.y = 0.8 * (1 - 0.7 * k); g.scale.x = g.scale.z = 0.8 * (1 + 0.25 * k); g.rotation.z = 0; g.position.y = 0; } else { g.rotation.y += dt * 14 * (1 - k); g.rotation.z = k * PI / 2; g.position.y = sin(k * PI) * 0.8 + k * 0.3; } } }
function wreckCar(o) { o.done = true; wrecks.push({ g: o.g, t: 0, v: (Math.random() * 3) | 0 }); const at = o.g.position.clone(); fx.puff('smoke', V3(at.x, 0.5, at.z), 0.9); fx.sparks(V3(at.x, 0.5, at.z), 14, { speed: 5, up: 4, life: 0.5 }); jolt(0.25); say('crunch', true); award(KIND.car.pts, at, 'CAR FLIPPED!'); stats.cars = (stats.cars || 0) + 1; spill(o, at, KIND.car.out); for (const Z of horde) if (Z.car === o) Z.car = null; }

// ---------- wrecking: the horde has to be big enough, and it takes zombies at the walls, pounding ----------
let siege = null, needT = -9, focusT = 0;
// who was inside: they pour out of the walls and run for it
function spill(s, at, range) { const n = min(PEOPLE_MAX - people.length, range[0] + ((Math.random() * (range[1] - range[0] + 1)) | 0)); for (let i = 0; i < n; i++) after(i * 0.09, () => { const u0 = Math.random(); if (s.w) edgePoint(s, u0, 0.25, tmp); else tmp.set(at.x + rnd(-0.5, 0.5), 0, at.z + rnd(-0.5, 0.5));
    const c = addPerson(tmp.x, tmp.z), dx = tmp.x - at.x, dz = tmp.z - at.z, d = hypot(dx, dz) || 1; collide(c.position, 0.15); Object.assign(c.userData, { mode: 'out', t: 0, ox: dx / d * CIV.run, oz: dz / d * CIV.run, wait: 0 }); }); if (n > 2) say('scream'); stats.poured = (stats.poured || 0) + max(0, n); }
function crumble(x) { if (x.done) return; T.free(x.obj); gone(x); x.done = true; bDone++; if (bDone >= min(totalB, 100)) ACH.allDown(); /* (Architects: 100 buildings in a round; every one was out of reach, Dec 13 measure) */ dropObstacle(x.pos); if (x.b.userData.edges) x.b.userData.edges.visible = false; const ex = x.obj === x.b ? (x.b.userData.extras || []).filter((m) => m.parent) : [];
  twisters.tear(x.obj, x.pos, new THREE.Box3().setFromObject(x.obj).getSize(V3()), null, [], ex, { collapse: true, from: V3(leader.g.position.x, 0, leader.g.position.z), power: 1 });
  fx.puff('smoke', V3(x.pos.x, 0.8, x.pos.z), 1.2 + x.h * 0.15); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + Math.random(); fx.dust({ x: x.pos.x + cos(a) * 1.1, y: 0, z: x.pos.z + sin(a) * 1.1 }, 0.8 + x.h * 0.12, cos(a) * 2, sin(a) * 2); }
  jolt(min(0.5, 0.15 + x.h * 0.05)); say('crunch', x.h > 4); if (x.h > 4) say('boom'); award(KIND[x.kind].pts, x.pos, KIND[x.kind].name + ' DOWN!'); stats[x.kind] = (stats[x.kind] || 0) + 1; for (const Z of horde) if (hypot(Z.g.position.x - x.cx, Z.g.position.z - x.cz) < 3) Z.cheerT = rnd(0.6, 1.3); /* a cheer, arms in the air */ spill(x, V3(x.cx, 0, x.cz), KIND[x.kind].out); }
function wreckPoi(s) { const k = s.poi, P = s.P, c = P.center; P.done = true; s.done = true; if (P.mark) { scene.remove(P.mark); P.mark = null; } const g = new THREE.Group(); g.position.copy(c); scene.add(g);
  for (const hz of P.hz) { T.live(hz); for (const part of hz.parts || []) if (part.parent) g.attach(part); dropObstacle(hz.pos); }
  twisters.tear(g, c, new THREE.Box3().setFromObject(g).getSize(V3()), null, [], [], { collapse: true, now: true, from: V3(leader.g.position.x, 0, leader.g.position.z), power: 1.5 });
  award(POI[k].pts, c, POI[k].name); say('wave'); say('boom'); fx.explode(V3(c.x, 1, c.z), 2.2); flashT = 0.3; jolt(1); stats.pois = (stats.pois || 0) + 1; banner(POI[k].icon + ' ' + POI[k].name + ' OVERRUN!');
  spill(s, V3(s.cx, 0, s.cz), KIND.poi.out); poiEffect(k, s); if (P.chip) { P.chip.classList.remove('ready'); P.chip.classList.add('done', 'boom'); } if (P.arrow) P.arrow.style.display = 'none'; }
function updateSiege(dt) { const lp = leader.g.position, n = horde.length;
  // what the leader is standing at: the horde swarms it if it is big enough
  if ((focusT -= dt) <= 0) { focusT = 0.2; if (siege && (siege.done || boxDist(siege, lp.x, lp.z) > (siege.idle && leadStill > 2 ? hordeR + idleSpread + 2 : 5.5) || n < siege.need)) { if (siege) siege.idle = false; siege = null; }
    if (!siege && leadStill > 3) { let best = null, bd = hordeR + idleSpread + 1; for (const s of blds) { if (s.done || s.need > n) continue; const d = boxDist(s, lp.x, lp.z); if (d < bd) { bd = d; best = s; } } if (best) { siege = best; best.idle = true; } } /* (standing still: the horde finds its own building) */
    let near = null, nd = 1.1; for (const s of solids) { if (s.done) continue; const d = s.poi ? min(boxDist(s, lp.x, lp.z), hypot(s.P.center.x - lp.x, s.P.center.z - lp.z) - s.P.reach - 0.4) : boxDist(s, lp.x, lp.z) - (s.boss ? 2.6 : 0); if (d < nd) { nd = d; near = s; } }
    if (near && near !== siege) { if (n >= near.need) { if (siege) siege.idle = false; siege = near; } else if (played - needT > 1.8) { needT = played; popup(V3(near.cx, min(1.6, near.h * 0.5), near.cz), 'NEEDS ' + near.need + ' 🧟 (YOU HAVE ' + n + ')', '#ff9a8a'); say('ping', 2); } } }
  for (const s of solids) { if (s.done || !s.att) { s.attN = 0; s.att = 0; continue; } const att = s.att, attN = s.attN || 1; s.att = 0; s.attN = 0; s.zhp -= att * dt * (1 + n / 80) * (s.armor || 1);
    const f = 1 - max(0, s.zhp) / s.maxHp;
    if ((s.fxT = (s.fxT || 0) - dt) <= 0) { s.fxT = 0.28; edgePoint(s, Math.random(), 0.1, tmp); fx.dust({ x: tmp.x, y: 0.2, z: tmp.z }, 0.5, rnd(-1, 1), rnd(-1, 1)); fx.sparks(V3(tmp.x, rnd(0.3, 0.9), tmp.z), 4, { speed: 3, up: 2, life: 0.35 }); if (Math.random() < 0.5) say('crunch'); jolt(0.06); }
    if (s === siege) status((s.poi ? POI[s.poi].icon + ' ' + POI[s.poi].name : s.boss ? '👹 ' + s.def.name : '🏚 ' + KIND[s.kind].name) + ' ' + round(f * 100) + '% · ' + attN + ' 🧟 POUNDING');
    /* a few run out early as the walls go */ if (s.zhp > 0 && f > (s.step + 1) / 3) { s.step++; spill(s, V3(s.cx, 0, s.cz), [1, 1]); }
    if (s.zhp <= 0) { if (s.boss) bossDown(s); else if (s.poi) wreckPoi(s); else crumble(s); } } }

// ---------- the forces that fight the horde: Beam 'Em Up!'s army, Blob Unleashed!'s special units, Zombie Air Raid's bomber and gunship ----------
// The army was built to shoot at one saucer; here it aims at one zombie at a time (a different one every two seconds, so it
// thins the horde instead of hunting the leader), and whatever lands kills the zombies round the spot.
let RK = { time: 1, foe: 1, hurt: 1, coins: 1, tag: '' }, armyOn = false, armyT0 = 0, foesOn = false, blindT = 0, radarDown = false, radioDown = false, stink = false, aimZ = null, aimT = 0, touchT = 0, tankT = -9;
const aim = { pos: V3(0, 0.4, 0), vel: V3(), r: 0.6, get alive() { return state === 'play'; } };
function hitHorde(p, r, maxKill, dmg = 2) { let k = 0; for (const Z of horde.slice()) { if (k >= maxKill) break; const q = Z.g.position; if (hypot(q.x - p.x, q.z - p.z) < r) { hurtZombie(Z, dmg); k++; } } return k; }
function blastTown(c, r, spare) { let n = 0; for (const x of blds) if (!x.done && hypot(x.pos.x - c.x, x.pos.z - c.z) < r + 0.9) { crumble(x); n++; } if (!spare) hitHorde(c, r, 99, 9); for (const q of skyKnock(T.city, twisters, fx, c.x, c.z, r + 0.5, blastTop(c.y, r))) { stats.cars = (stats.cars || 0) + 1; award(KIND.car.pts, q, 'FLYING CAR DOWN!'); } /* (the Future's flying cars: zombies cannot reach them, a blast big enough can) */ return n; } /* spare: a tank or missile truck the horde tore open goes up without taking the zombies with it */
const sfxSafe = new Proxy(gs, { get: (t, k) => (t[k] ? (...a) => (sayOk(k) ? t[k](...a) : undefined) : () => {}) });
const army = createArmy({ foeK: () => RK.foe, bossDown: () => {}, gunPow: () => 1, scene, fx, twisters, toScreen, edgeArrow, popup, banner, award, jolt, coach: () => false, coachSeen: () => true, inView: (p, y) => toScreen(p, y).on, flash: (v) => { flashT = max(flashT, v); },
  hurt: (d, k, p) => { hitHorde(p || aim.pos, min(2, 0.45 + d * 0.1), max(1, round(d * RK.hurt / 3))); }, groundHit: (p) => { hitHorde(p, 0.45, 1); }, blast: (c, r, o) => blastTown(c, r, !!(o && o.veh)), collide: (c) => collide(c.position, 0.15), status, after, free: (o) => { if (T) T.free(o); },
  stat: (k) => { stats[k] = (stats[k] || 0) + 1; }, poiCenters: () => poiOrder.filter((k) => !pois[k].done).map((k) => pois[k].center), miniDown: () => {}, shove: () => {}, pullR: 3, get beamOn() { return false; },
  get ship() { return aim; }, get town() { return T; }, get level() { return level; }, get played() { return played - armyT0; }, get blind() { return blindT; }, get radarDown() { return radarDown; }, get radioDown() { return radioDown; } });
const fake = { G: { air: 0, c: hordeMid, stage: 0, v: V3() }, R: 1 }; /* the blob's units fight "a blob": here, the middle of the horde */
const foes = createFoes({ scene, fx, blob: fake, banner, popup, award, after, collide, ate: () => {}, sfx: sfxSafe, foeK: () => RK.foe * (0.1 + 0.08 * lvT()), played: () => played, bossBar: () => {}, absorb: () => false, people: () => people, takePerson: () => {}, poiBoxes: () => [],
  hurt: (d, k, at) => { hitHorde(at || hordeMid, 0.9, max(1, round(d * RK.hurt / 2))); }, burn: () => { hitHorde(hordeMid, hordeR, 2); }, slow: (t) => { if (hordeSlowT <= 0) status('🧴 FOAMED! THE HORDE IS SLOWED', 2); hordeSlowT = max(hordeSlowT, min(4, t)); }, shake: () => {},
  freeze: (t) => { /* the ice catches some of them, not the whole horde at once */ for (const Z of horde) if (Z !== leader && Math.random() < 0.45) { Z.actT = min(2, t) * rnd(0.6, 1); Z.actPose = 'recoil'; } status('🧊 SOME ARE FROZEN!', 2); }, knock: (nx, nz) => { for (const Z of horde) { Z.g.position.x += nx * 0.6; Z.g.position.z += nz * 0.6; } } });
foeGlowList = (put) => { if (armyOn) for (const s of army.soldiers) if (s.parent && s.visible) put(s.position, 0xffc02a, 1); if (foesOn) for (const u of foes.units) if (!u.dead && u.F.man) put(u.pos, u.k === 'burner' ? 0xff2a1a : 0xe8f4ff, 1); if (boss && !boss.done && boss.g.userData.ch) put(boss.g.position, 0xff3ad8, 1.7); };
function armyTick(dt) { const n = horde.length; if (blindT > 0) blindT -= dt;
  if (!armyOn && topZ >= 3 && played > 30) { armyOn = true; armyT0 = played; army.spawnTown(); banner('🪖 THE ARMY IS HERE!\nSWARM THE SOLDIERS'); say('alarm'); airT = 22; }
  if (!foesOn && topZ >= 4) { foesOn = true; foes.reset(7, T.lim); }
  if (armyOn) { if ((aimT -= dt) <= 0 || horde.indexOf(aimZ) < 0) { aimT = 2; aimZ = horde[(Math.random() * n) | 0]; } if (aimZ) { const q = aimZ.g.position; aim.vel.set((q.x - aim.pos.x) / max(dt, 1e-3), 0, (q.z - aim.pos.z) / max(dt, 1e-3)).clampLength(0, 4); aim.pos.set(q.x, 0.4, q.z); } army.update(dt); airTick(dt); } vehApart();
  if (foesOn) { fake.R = hordeR * 0.6; fake.G.stage = ZLV - 1; foes.update(dt); for (let i = foes.units.length - 1; i >= 0; i--) if (foes.units[i].k === 'rival') { scene.remove(foes.units[i].o); foes.units.splice(i, 1); } }
  // zombies that reach a soldier bite him and he joins; tanks and missile trucks need 40 zombies and take a while to tear open
  if ((touchT -= dt) <= 0 && (armyOn || foesOn) && n) { touchT = 0.2; for (let i = 0; i < min(10, n); i++) { const Z = horde[(Math.random() * horde.length) | 0]; if (!Z) break; const q = Z.g.position, tg = armyOn ? army.nearest(q, 0.6, true) : null;
      if (tg) { if (tg.kind === 'soldier') { const ax = tg.pos.x, az = tg.pos.z; tg.hit(); if (horde.length < CAP) { addZombie(ax, az, 'vest', true); recruits++; stats.infected = (stats.infected || 0) + 1; ACH.conv(horde.length >= CAP); stats.soldiers = (stats.soldiers || 0) + 1; if (recruits % 10 === 0) after(0.7, mutate); popup(V3(ax, 0, az), '+1 🧟 SOLDIER!', '#7dff3a'); } }
        else if (horde.length >= 40) { Z.cheerT = 0.3; fx.sparks(V3(tg.pos.x, 0.5, tg.pos.z), 5, { speed: 3, up: 3, life: 0.3 }); if (Math.random() < 0.07 * MOD.wreck) { const at = V3(tg.pos.x, 0, tg.pos.z); tg.hit(); stats.tanks = (stats.tanks || 0) + 1; popup(at, tg.kind === 'tank' ? 'TANK TORN OPEN!' : 'TRUCK TORN OPEN!', '#ffd24a'); jolt(0.4); } }
        else if (played - tankT > 2) { tankT = played; popup(V3(tg.pos.x, 0.3, tg.pos.z), 'NEEDS 40 🧟', '#ff9a8a'); } }
      if (foesOn) foes.touch(q, 0.3); } } }
const vehB = []; function vehApart() { vehB.length = 0; if (armyOn) { for (const t of army.tanks) vehB.push(t.g.position, t.boss ? 1.6 : 0.95); for (const l of army.launchers) vehB.push(l.g.position, 0.95); } if (foesOn) for (const u of foes.units) if (!u.dead && !u.F.man && !u.F.fly && u.F.spd) vehB.push(u.pos, u.F.r + 0.15); if (boss && !boss.done && boss.def.k !== 'sheriff' && boss.def.k !== 'hero') vehB.push(boss.g.position, boss.def.k === 'apu' ? 1.5 : 0.8);
  for (let i = 0; i < vehB.length; i += 2) for (let j = i + 2; j < vehB.length; j += 2) { const a = vehB[i], b = vehB[j], R = vehB[i + 1] + vehB[j + 1]; let dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz); if (d >= R) continue; if (d < 0.01) { dx = cos(i * 2.4 + j); dz = sin(i * 2.4 + j); d = 1; } const push = min(R - d, 0.12), aFar = hypot(a.x - hordeMid.x, a.z - hordeMid.z) > hypot(b.x - hordeMid.x, b.z - hordeMid.z); if (aFar) { a.x -= dx / d * push; a.z -= dz / d * push; } else { b.x += dx / d * push; b.z += dz / d * push; } } }
// ---------- Zombie Air Raid's bomber and gunship, on the other side this time ----------
// BOMBER: a red lane shows where it will come; then it flies the lane dropping a stick of bombs. Get the horde out of the lane.
// GUNSHIP: circles the horde and rakes it. Spitters, Giants and Lobbers shoot at both by themselves.
const air = { bomber: null, heli: null }; let airT = 30, airN = 0, boomT = 0; const laneMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
function startBomber() { const lp = leader.g.position; let dx = leader.vx || 0, dz = leader.vz || 0; if (hypot(dx, dz) < 0.2) { const a = rnd(0, 6.28); dx = cos(a); dz = sin(a); } const d = hypot(dx, dz); dx /= d; dz /= d;
  const lane = new THREE.Group(), strip = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 22), laneMat); strip.rotation.x = -PI / 2; strip.position.y = 0.07; lane.add(strip); lane.position.set(hordeMid.x + dx, 0, hordeMid.z + dz); lane.rotation.y = atan2(dx, dz); scene.add(lane);
  const g = makeBomber(); g.visible = false; scene.add(g); air.bomber = { g, lane, cx: lane.position.x, cz: lane.position.z, dx, dz, s: -22, warn: 3, hp: 2, drop: 0 }; status('✈ BOMBER COMING! GET OUT OF THE RED LANE', 3); say('alarm'); stats.bombers = (stats.bombers || 0) + 1; }
/* the gunship's rotors and the bomber's propellers turn (Dec 13 2026, Sean: the heli's blades didn't spin), like in Zombie Air Raid; slower once it is going down */
function spinAir(dt) { for (const a of [air.bomber, air.heli]) { if (!a) continue; const u = a.g.userData, heli = a === air.heli, k = a.dead ? 0.4 : 1; for (const p of u.props || []) p.rotation[heli ? 'y' : 'z'] += dt * (heli ? 32 : 40) * k; if (heli && u.tail) u.tail.rotation.x += dt * 40 * k; } }
function startHeli() { const g = makeHeli(), a = rnd(0, 6.28); g.position.set(hordeMid.x + cos(a) * 16, 3, hordeMid.z + sin(a) * 16); scene.add(g); air.heli = { g, a, t: 0, hp: 3, fire: 1.5 }; status('🚁 GUNSHIP! SPITTERS AND GIANTS CAN BRING IT DOWN', 3); stats.helis = (stats.helis || 0) + 1; }
function hitAir(a) { if (a.dead) return; a.hp--; const p = a.g.position; fx.sparks(V3(p.x, p.y, p.z), 10, { speed: 4, up: 2, life: 0.4 }); if (a.hp > 0) return; a.dead = true; fx.explode(V3(p.x, p.y, p.z), 1.6); jolt(0.6); say('boom'); award(800, V3(p.x, 0.5, p.z), 'SHOT DOWN!'); stats.air = (stats.air || 0) + 1; for (const Z of horde) Z.cheerT = rnd(0.5, 1.2); }
function airGone(k) { const a = air[k]; if (!a) return; scene.remove(a.g); if (a.lane) scene.remove(a.lane); air[k] = null; }
function airTick(dt) { boomT -= dt; spinAir(dt); if (!radarDown && (airT -= dt) <= 0 && !air.bomber && !air.heli) { airT = max(18, 36 - lvT() * 2) / max(0.6, RK.foe); if (airN++ % 2 === 0) startBomber(); else startHeli(); }
  const b = air.bomber; if (b) { if (b.dead) { b.g.position.y -= dt * 3; b.g.rotation.z += dt * 2; if (b.g.position.y < 0.2) { fx.explode(b.g.position.clone(), 1.4); airGone('bomber'); } }
    else if (b.warn > 0) { b.warn -= dt; laneMat.opacity = 0.22 + abs(sin(played * 9)) * 0.25; if (b.warn <= 0) { b.g.visible = true; say('whoosh'); } }
    else { b.s += 10 * dt; const x = b.cx + b.dx * b.s, z = b.cz + b.dz * b.s; b.g.position.set(x, 3, z); b.g.rotation.y = atan2(b.dx, b.dz); if (abs(b.s) < 10 && (b.drop -= dt) <= 0) { b.drop = 0.1; lob(V3(x, 2.4, z), V3(x, 0, z), 0x2a2a2a, 0.42, (q) => { fx.explode(V3(q.x, 0.3, q.z), 0.8); hitHorde(q, 1.2, 99, 9); if (boomT <= 0) { boomT = 0.2; say('boom'); jolt(0.3); } }, 1.8, 0); }
      if (b.s > 10 && b.lane.visible) b.lane.visible = false; if (b.s > 24) airGone('bomber'); } }
  const h = air.heli; if (h) { h.t += dt; const p = h.g.position; if (h.dead) { p.y -= dt * 2.5; h.g.rotation.y += dt * 9; if (p.y < 0.3) { fx.explode(p.clone(), 1.4); airGone('heli'); } }
    else { const leave = h.t > 14; h.a += dt * 0.45; const r = leave ? 30 : 3.8, tx = hordeMid.x + cos(h.a) * r, tz = hordeMid.z + sin(h.a) * r; p.x += (tx - p.x) * min(1, dt * (leave ? 0.5 : 1.4)); p.z += (tz - p.z) * min(1, dt * (leave ? 0.5 : 1.4)); p.y = 2.7 + sin(h.t * 2) * 0.15; h.g.rotation.y = atan2(hordeMid.x - p.x, hordeMid.z - p.z);
      if (!leave && blindT <= 0 && (h.fire -= dt) <= 0 && horde.length) { h.fire = 0.34; const Z = horde[(Math.random() * horde.length) | 0], q = Z.g.position; if (hypot(q.x - p.x, q.z - p.z) < 7) { tracer(p, q, p.y); if (Math.random() < 0.5 * RK.hurt) hurtZombie(Z, 1); if (boomT <= 0) { boomT = 0.12; say('gun'); } } }
      if (leave && hypot(p.x - hordeMid.x, p.z - hordeMid.z) > 22) airGone('heli'); } } }
airTarget = (p, r) => { for (const a of [air.heli, air.bomber]) if (a && !a.dead && a.g.visible && hypot(a.g.position.x - p.x, a.g.position.z - p.z) < r) return { pos: a.g.position, hit: () => hitAir(a) }; if (!armyOn) return null; const tg = army.nearest(p, r, false); return tg && (tg.kind === 'gunship' || tg.kind === 'jet') ? tg : null; };
groundFoe = (p, r) => { if (boss && !boss.done && hypot(boss.cx - p.x, boss.cz - p.z) < r + 0.5) return { pos: boss.g.position, hit: () => { boss.zhp -= 4; } }; let tg = armyOn ? army.nearest(p, r, true) : null; if (tg && tg.kind !== 'soldier' && horde.length < 40) tg = null; if (!tg && foesOn) tg = foes.nearest(p, r); return tg; };
slowFoes = (t) => { blindT = max(blindT, t); };
function clearArmy() { clearBarrs(); army.clear(); foes.clear(); airGone('bomber'); airGone('heli'); for (const b of blasts) b.remove(); blasts.length = 0; if (boss) { scene.remove(boss.g); boss = null; } bossBar(null); armyOn = foesOn = false; blindT = 0; radarDown = radioDown = stink = false; airT = 30; airN = 0; bossCame = false; }

// ---------- what each big target does when it falls, and the NUKULAR HORDE ----------
const blasts = [];
function poiEffect(k, s) { const c = s.P.center, ring = (n, fn) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), r = rnd(1.5, 4); fn(c.x + cos(a) * r, c.z + sin(a) * r, i); } };
  if (k === 'police') { banner('🚓 JAILBREAK! FRESH MEAT!'); ring(12, (x, z) => { const p = addPerson(x, z, 'worker', { outfit: { shirt: 0xff7a1a, pants: 0xff7a1a, tie: null } }); collide(p.position, 0.15); }); copT = 45; }
  else if (k === 'cemetery') { banner('🪦 THE DEAD RISE AND JOIN YOU!'); ring(8, (x, z, i) => after(i * 0.15, () => { if (horde.length < CAP) { const Z = addZombie(x, z, OUTFITS[i % 8], true); collide(Z.g.position, 0.14); fx.dust({ x, y: 0, z }, 0.6, 0, 0); say('groan'); } })); }
  else if (k === 'fair') { banner("🎡 THE FAIR'S OVER! DINNER IS SERVED!"); spill(s, V3(s.cx, 0, s.cz), [14, 14]); }
  else if (k === 'power') { banner("⚡ BLACKOUT! THEY CAN'T SEE YOU"); blindT = 22; hemi.intensity *= 0.6; sun.intensity *= 0.6; for (const p of people) if (p.userData.cop) p.userData.stunT = 8; }
  else if (k === 'water') { banner('💧 FLOOD! EVERYONE IS SWEPT OFF THEIR FEET'); civsIn(c.x, c.z, 12, (p) => { p.userData.stunT = 6; }); }
  else if (k === 'weather') { radarDown = true; banner('📡 RADAR DOWN! NO MORE AIRCRAFT'); }
  else if (k === 'radio') { radioDown = true; copT = 1e9; banner('📻 OFF THE AIR! NO MORE POLICE'); }
  else if (k === 'firestation') { banner('🚒 NO FIRE CREWS! THE TOWN BURNS'); blds.filter((x) => !x.done).map((x) => [hypot(x.pos.x - c.x, x.pos.z - c.z), x]).filter((e) => e[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 5).forEach(([, x], i) => { fx.ignite(V3(x.pos.x, min(x.h, 2.5), x.pos.z), 0.9 + min(1.2, x.h * 0.15), 7 + i); after(5 + i, () => crumble(x)); }); }
  else if (k === 'sewage') { banner('💩 STINK BOMB! NOBODY CAN RUN'); stink = true; }
  else if (k === 'nuclear') goNuke(c); }
// the nuclear plant: a green mushroom cloud. The zombies are safe in it; the town is not. Everyone it reaches joins the horde, glowing
function goNuke(c) { const at = V3(c.x, 0, c.z); let done = 0; banner('☢️ MELTDOWN!\nNUKULAR HORDE!'); flashT = 1.2; nukeT = 20; say('boom'); after(0.3, () => say('boom')); stats.nuke = 1;
  blasts.push(nukeBlast(scene, at, 13, { kind: 'nuke', secs: 1.8, green: true, onRadius: (r) => { if (r - done < 1.2) return; done = r; for (const x of blds) if (!x.done && hypot(x.pos.x - at.x, x.pos.z - at.z) < r) crumble(x); civsIn(at.x, at.z, r, (p) => infect(p)); if (armyOn) army.hitArea(at, r, { quiet: true }); for (const q of skyKnock(T.city, twisters, fx, at.x, at.z, r)) { stats.cars = (stats.cars || 0) + 1; award(KIND.car.pts, q, 'FLYING CAR DOWN!'); } } })); }

// ---------- mini bosses (one a town) and the last town's boss. Each is something the horde has to surround and pound ----------
let boss = null, bossCame = false;
const BOSS = [{ k: 'sheriff', name: 'SHERIFF BOOMSTICK', hint: 'Swarm him while he reloads!', hp: 40, at: 45 }, { k: 'disinfector', name: 'THE DISINFECTOR', hint: 'Foam stops bites. Swarm it!', hp: 95, at: 50 }, { k: 'burner', name: 'THE BRAIN BURNER', hint: 'Dodge the fire. Flank it!', hp: 170, at: 50 },
  { k: 'hero', name: 'THE LAST ACTION HERO', hint: 'He dives away. Corner him!', hp: 190, at: 50 }, { k: 'cure', name: 'THE CURE', hint: 'It cures zombies. Swarm it!', hp: 230, at: 55 }, { k: 'apu', name: 'APOCALYPSE PREVENTION UNIT', hint: 'Surround it. Keep biting!', hp: 520, at: 70 }];
const TAUNTS = ['EAT LEAD, DEADHEADS!', 'NOT TODAY, STINKY!', 'I DO MY OWN STUNTS!', 'COME GET SOME BRAINS!', 'TOO SLOW, ROTTERS!'];
/* the era changes how a boss looks: hover pads and neon in the Future, horses and wagons in the Wild West */
function bossModel(k) { const g = bossModel0(k), human = k === 'sheriff' || k === 'hero', s = k === 'hero' ? 0.52 : 0.44, add = (c, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(bxg, mm(c, 1)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); };
  if (isFuture()) { if (human) { add(0x3af0ff, 0.2, 0.05, 0.05, 0, 2.2 * s, 0.12); add(0xff4fd8, 0.06, 0.3, 0.06, 0.22, 1.5 * s, -0.1); } else { const sz = g.userData.size; hoverize(g, 0x3af0ff, 0.25); for (const sx of [-1, 1]) add(0x3af0ff, 0.05, 0.06, sz[1] * 0.85, sx * (sz[0] * 0.5 + 0.03), 0.8, 0); g.userData.size = sz; } }
  else if (isPast() && k === 'hero') { add(0x5a3a1a, 0.5, 0.03, 0.5, 0, 2.5 * s, 0); add(0x5a3a1a, 0.26, 0.14, 0.26, 0, 2.57 * s, 0); }
  { const f = human ? 0.64 : k === 'apu' ? 0.72 : 0.62, sz = g.userData.size; g.scale.setScalar(f); g.userData.size = [sz[0] * f, sz[1] * f, sz[2] * f]; }
  return g; }
function bossModel0(k) { const g = new THREE.Group(), box = (c, sx, sy, sz, x, y, z, glow, geo) => { const m = new THREE.Mesh(geo || bxg, mm(c, glow)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m; };
  if (k === 'sheriff' || k === 'hero') { const ch = makeCharacter('worker', { skin: { outfit: k === 'sheriff' ? { shirt: 0x8a6a3a, pants: 0x4a3a2a, tie: 0xffd24a, cap: 0x5a3a1a } : { shirt: 0x1e1e1e, pants: 0x3a4a2a, tie: null } } }), s = k === 'hero' ? 0.52 : 0.44; ch.scale.setScalar(s); g.add(ch); g.userData.ch = ch;
    if (k === 'sheriff') { box(0x5a3a1a, 0.5, 0.03, 0.5, 0, 2.62 * s, 0); box(0xffd24a, 0.07, 0.07, 0.03, 0.08, 1.5 * s, 0.14, 1); box(0x222222, 0.05, 0.05, 0.55, 0.2, 1.4 * s, 0.3); }
    else { box(0xe02a2a, 0.36, 0.05, 0.36, 0, 2.42 * s, 0); box(0xd9a878, 0.2, 0.2, 0.22, -0.33, 1.72 * s, 0); box(0xd9a878, 0.2, 0.2, 0.22, 0.33, 1.72 * s, 0); box(0x222222, 0.06, 0.06, 0.6, 0.3, 1.35 * s, 0.32); box(0x222222, 0.06, 0.06, 0.6, -0.3, 1.35 * s, 0.32); }
    g.userData.size = [0.5, 0.5, 1.2]; return g; }
  const sc = k === 'apu' ? 2.4 : 1.6, paint = k === 'disinfector' ? 0xf2f2f2 : k === 'burner' ? 0x4a5a2a : k === 'cure' ? 0xe8f4ff : 0x3a3f4a, past = isPast(), car = past ? buildWagon(new THREE.Group(), k === 'apu' ? 'truck' : 'van', paint) : makeCar(paint); if (!past) mergeParts(car); car.scale.setScalar(sc); g.add(car);
  if (k === 'disinfector') { box(0x8ad8ff, 0.9, 0.7, 1.3, 0, 1.45, -0.3); box(0x2a6ad8, 0.16, 0.16, 0.7, -0.4, 1.2, 1.2); box(0x2a6ad8, 0.16, 0.16, 0.7, 0.4, 1.2, 1.2); box(0xffe24a, 0.95, 0.12, 0.2, 0, 1.85, 0.3, 1); }
  else if (k === 'burner') { box(0xc22a2a, 0.5, 0.5, 1.1, -0.35, 1.4, -0.4, 0, cylG); box(0xc22a2a, 0.5, 0.5, 1.1, 0.35, 1.4, -0.4, 0, cylG); box(0x222222, 0.18, 0.18, 1.3, 0, 1.3, 1.1); box(0xff7a1a, 0.3, 0.3, 0.3, 0, 1.3, 1.85, 1, sph); }
  else if (k === 'cure') { box(0xffffff, 1.0, 0.8, 1.4, 0, 1.5, -0.3); box(0x2ad84a, 0.6, 0.16, 0.05, 0, 1.6, 0.42, 1); box(0x2ad84a, 0.16, 0.6, 0.05, 0, 1.6, 0.42, 1); box(0xc8d8e8, 0.7, 0.1, 0.7, 0, 2.2, -0.4, 0, cylG); box(0x2ad84a, 0.18, 0.5, 0.18, 0, 2.5, -0.4, 1); }
  else { /* the machine: armour plates, a turning gun turret, two arms, a red eye, an aerial */ box(0x2a2f3a, 2.3, 0.9, 3.6, 0, 1.6, 0); box(0x4a5262, 2.5, 0.3, 3.8, 0, 1.05, 0); const tur = new THREE.Group(); tur.position.set(0, 2.3, 0); g.add(tur); const add = (c, sx, sy, sz, x, y, z, glow, geo) => { const m = new THREE.Mesh(geo || bxg, mm(c, glow)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); tur.add(m); };
    add(0x5a6272, 1.3, 0.6, 1.3, 0, 0, 0, 0, cylG); add(0x1a1a1a, 0.2, 0.2, 1.6, -0.3, 0.05, 0.9); add(0x1a1a1a, 0.2, 0.2, 1.6, 0.3, 0.05, 0.9); add(0xff2a2a, 0.3, 0.3, 0.3, 0, 0.1, 0.66, 1, sph); g.userData.tur = tur;
    g.userData.arms = [box(0x6a7282, 0.3, 0.3, 1.6, -1.5, 1.5, 0.9), box(0x6a7282, 0.3, 0.3, 1.6, 1.5, 1.5, 0.9)]; box(0xffe24a, 0.06, 1.2, 0.06, 0.8, 2.8, -1.2, 1); box(0x8ad8ff, 0.5, 0.5, 0.9, 0, 2.2, -1.2); }
  g.userData.size = k === 'apu' ? [2.6, 4, 2.6] : [1.4, 2.6, 1.5]; return g; }
const cylG = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
function spawnBoss(lv = level) { if (boss) return; const def = BOSS[lv - 1], lp = leader.g.position; let at = null; for (let i = 0; i < 60 && !at; i++) { const w = roadW(T.roads[(Math.random() * T.roads.length) | 0]), d = hypot(w.x - lp.x, w.z - lp.z); if (d > 8 && d < 15) at = w; } if (!at) return;
  const g = bossModel(def.k), [w, d, h] = g.userData.size; g.position.set(at.x, 0, at.z); scene.add(g); const hp = def.hp * (0.7 + 0.3 * RK.foe);
  boss = { boss: true, kind: 'boss', def, g, cx: at.x, cz: at.z, w, d, h, need: 0, zhp: hp, maxHp: hp, att: 0, attN: 0, step: 99, done: false, t: 0, cd: 2, cd2: 6, cd3: 9, a: rnd(0, 6.28), dive: 0, tx: at.x, tz: at.z, smoke: 0 }; solids.push(boss); bossCame = true;
  if (def.k === 'apu') { boss.parts = []; boss.armor = 0.3; for (const [ox, oz] of [[-1.35, 0.5], [1.35, 0.5], [0, -2.0]]) { const m = new THREE.Mesh(sph, mm(0xff2a2a, 1)); m.scale.setScalar(0.55); m.position.set(ox, 1.25, oz); g.add(m); boss.parts.push({ m, hp: 9 }); } }
  banner('👹 ' + def.name + '!\n' + def.hint); say('alarm'); jolt(0.4); }
function uncure(Z) { const i = horde.indexOf(Z); if (i < 0 || Z === leader || Z.mut) return false; horde.splice(i, 1); setPrey(Z, null); scene.remove(Z.g); const c = addPerson(Z.g.position.x, Z.g.position.z); c.userData.mode = 'flee'; c.userData.t = 0; popup(c.position, '💊 CURED!', '#ffffff'); stats.cured = (stats.cured || 0) + 1; return true; }
function bossDown(b) { b.done = true; const p = b.g.position.clone(), big = b.def.k === 'apu'; if (siege === b) siege = null; bossBar(null); banner('💥 ' + b.def.name + ' IS DOWN!'); award(round(b.def.hp * 40), p, b.def.name); stats.boss = 1; flashT = 0.4;
  for (let i = 0; i < (big ? 10 : 4); i++) after(i * 0.22, () => { fx.explode(V3(p.x + rnd(-1, 1) * (big ? 1.6 : 0.6), rnd(0.3, big ? 2.4 : 1), p.z + rnd(-1, 1) * (big ? 1.6 : 0.6)), big ? 1.6 : 1); say('boom'); jolt(big ? 0.8 : 0.4); });
  after(big ? 2.2 : 0.9, () => { scene.remove(b.g); const i = solids.indexOf(b); if (i >= 0) solids.splice(i, 1); if (boss === b) boss = null; fx.puff('smoke', V3(p.x, 0.8, p.z), big ? 3 : 1.5); for (const Z of horde) Z.cheerT = rnd(0.8, 1.8); mutate(); }); }
function bossTick(dt) { if (!bossCame && played > BOSS[level - 1].at && horde.length) spawnBoss(); const b = boss; if (!b || b.done) return; b.t += dt; b.cd -= dt; b.cd2 -= dt; b.cd3 -= dt; const g = b.g, p = g.position, k = b.def.k, n = horde.length, f = 1 - max(0, b.zhp) / b.maxHp;
  if (b.parts && b.parts.length) { /* the red cores: zombies beside one break it; with all three gone the armour is off */
    for (let i = b.parts.length - 1; i >= 0; i--) { const q = b.parts[i]; q.m.getWorldPosition(tmp); let c = 0; for (const Z of horde) if (hypot(Z.g.position.x - tmp.x, Z.g.position.z - tmp.z) < 1.0 && ++c >= 8) break; q.m.scale.setScalar(0.55 + sin(played * 8 + i) * 0.06 + (c ? 0.08 : 0)); if (c) { q.hp -= c * dt * 0.45; if (Math.random() < dt * 6) fx.sparks(V3(tmp.x, tmp.y, tmp.z), 3, { speed: 3, up: 2, life: 0.3 }); }
      if (q.hp <= 0) { fx.explode(V3(tmp.x, tmp.y, tmp.z), 1.1); say('boom'); jolt(0.4); popup(V3(tmp.x, tmp.y + 0.4, tmp.z), b.parts.length > 1 ? '💥 CORE SMASHED! ' + (b.parts.length - 1) + ' LEFT' : '💥 ARMOUR OFF! SWARM IT!', '#ffd24a'); g.remove(q.m); b.parts.splice(i, 1); b.zhp -= b.maxHp * 0.08; stats.cores = (stats.cores || 0) + 1; if (!b.parts.length) b.armor = 1; } } }
  bossBar(b.def.name, max(0, b.zhp / b.maxHp), -1, b.parts && b.parts.length ? 'Smash the red cores: ' + b.parts.length + ' left' : b.def.hint); const mx = hordeMid.x, mz = hordeMid.z, dx = mx - p.x, dz = mz - p.z, d = hypot(dx, dz) || 1, mobbed0 = b.att > 0; if (!b.dive || b.dive <= 0) for (const Z of horde) if (!Z.pound && !(Z.tripT > 0) && boxDist(b, Z.g.position.x, Z.g.position.z) < 0.45) { b.att += (Z.pow || 1) * MOD.wreck * 0.7; b.attN++; Z.pound = true; Z.cheerT = max(Z.cheerT || 0, 0.2); } const mobbed = mobbed0 || b.att > 0;
  let spd = 0, tx = mx, tz = mz, keep = 3; const pickZ = (r) => { for (let i = 0; i < 6; i++) { const Z = horde[(Math.random() * n) | 0]; if (Z && hypot(Z.g.position.x - p.x, Z.g.position.z - p.z) < r) return Z; } return null; };
  if (k === 'sheriff') { /* the first boss: one zombie per blast, then he stands still to reload, and a big horde makes him panic and stop shooting */
    const panic = n > 18; keep = panic ? 99 : 1.6; spd = panic ? 1.3 : 0.75; if (panic && b.cd2 <= 0) { b.cd2 = 2.5; popup(V3(p.x, 0.8, p.z), ['AAAAH!', 'TOO MANY!', 'MOMMY!'][(Math.random() * 3) | 0], '#ffffff'); }
    if (b.reload > 0) { b.reload -= dt; spd = 0; }
    if (b.cd <= 0 && !panic) { const Z = nearestZombie(p, 3.2); if (Z) { b.cd = 3.4; b.reload = 1.5; if ((b.shots = (b.shots || 0) + 1) <= 3) after(0.35, () => { if (boss === b && !b.done) popup(V3(p.x, 1.1, p.z), '🔄 RELOADING!', '#9dff7a'); }); const q = Z.g.position, ax = (q.x - p.x), az = (q.z - p.z), al = hypot(ax, az) || 1; face(g, ax, az, 1); let kills = 0; for (const O of horde.slice()) { const ox = O.g.position.x - p.x, oz = O.g.position.z - p.z, ol = hypot(ox, oz) || 1; if (ol < 3.0 && (ox * ax + oz * az) / (ol * al) > 0.85) { if (kills < 1) { hurtZombie(O, 2); kills++; } else { O.g.position.x += ox / ol * 1.2; O.g.position.z += oz / ol * 1.2; collide(O.g.position, 0.14); O.tripT = 0.9; } } }
        fx.sparks(V3(p.x + ax / al * 0.5, 0.6, p.z + az / al * 0.5), 14, { speed: 6, up: 2, life: 0.3 }); say('gun'); say('boom'); popup(V3(p.x, 0.8, p.z), 'BOOM!', '#ffd24a'); jolt(0.25); } } }
  else if (k === 'disinfector') { b.a += dt * 0.7; tx = mx + cos(b.a) * 2.2; tz = mz + sin(b.a) * 2.2; keep = 0; spd = b.cd > 3.6 ? 0 : mobbed ? 0.5 : 1.5; if (b.cd <= 0) { b.cd = 6.5; zone('goo', p.x, p.z, 1.9, 2.6, { color: 0xf4fbff, foam: true }); say('whoosh'); popup(V3(p.x, 0.8, p.z), '🧴 FOAM!', '#e8f8ff'); } }
  else if (k === 'burner') { keep = 4; spd = mobbed ? 0.6 : 1.5; if (b.cd <= 0 && d < 7) { b.cd = 3.2; const fx2 = p.x + dx / d * 3, fz = p.z + dz / d * 3; zone('fire', fx2, fz, 1.5, 5, { hurt: 0.2 }); for (let i = 0; i < 5; i++) fx.puff('flame', V3(p.x + dx / d * (0.8 + i * 0.5), 0.5, p.z + dz / d * (0.8 + i * 0.5)), 0.6); say('whoosh'); } }
  else if (k === 'hero') { keep = 4.5; spd = 1.4; if (b.cd2 <= 0) { b.cd2 = 4; const a = rnd(0, 6.28); b.tx = mx + cos(a) * 5; b.tz = mz + sin(a) * 5; b.dive = 0.45; popup(V3(p.x, 0.9, p.z), TAUNTS[(Math.random() * TAUNTS.length) | 0], '#ffe27a'); } if (b.dive > 0) { b.dive -= dt; tx = b.tx; tz = b.tz; keep = 0; spd = 7; g.userData.ch.rotation.x = 1.2; } else g.userData.ch.rotation.x = 0;
    if (b.cd <= 0 && b.dive <= 0) { b.cd = 0.5; const Z = pickZ(5.5); if (Z) { tracer(p, Z.g.position); say('gun'); if (Math.random() < 0.6) hurtZombie(Z, 1); } } }
  else if (k === 'cure') { keep = 5; spd = mobbed ? 0.7 : 1.7; if (b.cd <= 0 && d < 9) { b.cd = 5; lob(V3(p.x, 1.6, p.z), V3(mx, 0, mz), 0xffffff, 0.9, (q) => { fx.shock(V3(q.x, 0.1, q.z), 1.6, 0xffffff, 0.5); let c = 0; const cap = max(2, min(5, round(horde.length * 0.12))); for (const Z of horde.slice()) { if (c >= cap) break; if (hypot(Z.g.position.x - q.x, Z.g.position.z - q.z) < 1.5 && uncure(Z)) c++; } }, 2.4, 1.6); say('pop'); } }
  else { keep = 3.4; spd = mobbed ? 0.3 : 1.0; if (g.userData.tur) g.userData.tur.rotation.y += dt * 2.2; for (const [i, a] of g.userData.arms.entries()) a.rotation.x = sin(b.t * 3 + i * PI) * 0.5;
    if (b.cd <= 0 && f < 0.85) { b.cd = 0.45 + f * 0.4; const Z = pickZ(6); if (Z) { tracer(V3(p.x, 0, p.z), Z.g.position, 2.3); if (Math.random() < 0.55) hurtZombie(Z, 1); if (boomT <= 0) { boomT = 0.15; say('gun'); } } } else if (b.cd <= 0) { b.cd = 0.4; const Z = pickZ(6); if (Z) { tracer(V3(p.x, 0, p.z), Z.g.position, 2.3); if (Math.random() < 0.6) hurtZombie(Z, 1); } }
    if (b.cd2 <= 0) { b.cd2 = 9; fx.shock(V3(p.x, 0.3, p.z), 5.5, 0x8ad8ff, 0.7); say('static'); jolt(0.4); popup(V3(p.x, 1.5, p.z), '📢 SONIC PULSE!', '#8ad8ff'); for (const Z of horde) { const ox = Z.g.position.x - p.x, oz = Z.g.position.z - p.z, ol = hypot(ox, oz) || 1; if (ol < 5.5) { Z.g.position.x += ox / ol * 1.4; Z.g.position.z += oz / ol * 1.4; collide(Z.g.position, 0.14); Z.slowT = 2; Z.tripT = 0.9; } } }
    if (b.cd3 <= 0) { b.cd3 = 12; zone('goo', mx, mz, 2.3, 4.5, { color: 0xf4fbff, foam: true }); if (!radioDown && copsAlive() < 6) { addCop(p.x + 1.8, p.z); addCop(p.x - 1.8, p.z); } if (foesOn) { foes.spawn('drone', p.x, p.z + 2); foes.spawn('drone', p.x, p.z - 2); } popup(V3(p.x, 1.5, p.z), 'REINFORCEMENTS!', '#ff9a8a'); } }
  { const gx = tx - p.x, gz = tz - p.z, gd = hypot(gx, gz) || 1; let vx = 0, vz = 0; if (d > keep + 0.4 || keep === 0) { vx = gx / gd * spd; vz = gz / gd * spd; } else if (d < keep - 0.4) { vx = -dx / d * spd; vz = -dz / d * spd; } p.x += vx * dt; p.z += vz * dt; collide(p, k === 'apu' ? 1.2 : 0.4); if (hypot(vx, vz) > 0.1 && b.dive <= 0) face(g, vx, vz, dt * 0.5); if (g.userData.ch) animateWalk(g.userData.ch, dt, hypot(vx, vz) / 1.6); }
  b.cx = p.x; b.cz = p.z; if (mobbed) { g.rotation.z = sin(b.t * 20) * 0.03; } else g.rotation.z = 0;
  if (f > 0.33 && (b.smoke -= dt) <= 0) { b.smoke = f > 0.66 ? 0.25 : 0.6; fx.puff(f > 0.66 ? 'flame' : 'smoke', V3(p.x + rnd(-0.5, 0.5), b.h * 0.7, p.z + rnd(-0.5, 0.5)), 0.6); } }

// ---------- big targets: chips in the HUD, a badge over each, arrows at the screen edge ----------
const mapEl = $('taMap'), mapCtx = mapEl.getContext('2d'), poiMarks = []; let mapBase = null, mapT = 0;
const poiGoal = () => max(1, Math.ceil(poiOrder.length * 0.6)), poisDone = () => poiOrder.filter((k) => pois[k].done).length;
function setupPoiHud() { poiOrder = Object.keys(pois).sort((a, b) => POI[a].pts - POI[b].pts);
  $('taPois').style.setProperty('--n', poiOrder.length); $('taPois').innerHTML = poiOrder.map((k) => '<span class="poiChip" id="poi_' + k + '"><em>' + POI[k].icon + '</em><b>' + NEED.poi + '</b><i></i></span>').join('');
  for (const el of document.querySelectorAll('.poiArrow')) el.remove(); for (const g of poiMarks) { scene.remove(g); disposeTree(g); } poiMarks.length = 0;
  for (const k of poiOrder) { const P = pois[k], a = document.createElement('div'); a.className = 'poiArrow'; a.innerHTML = '<i>➤</i><em>' + POI[k].icon + '</em>'; document.body.appendChild(a); P.arrow = a; P.chip = $('poi_' + k); P.chip.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (state === 'play' && !P.done) { moveTo = V3(P.center.x, 0, P.center.z); banner('➤ ' + POI[k].icon + ' ' + POI[k].name + (horde.length < NEED.poi ? '\nNEEDS ' + NEED.poi + ' ZOMBIES' : '')); } });
    const g = new THREE.Group(); g.position.set(P.center.x, 0, P.center.z); const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#12240f'; x.beginPath(); x.arc(64, 64, 55, 0, 6.2832); x.fill(); x.lineWidth = 10; x.strokeStyle = '#7dff3a'; x.stroke(); x.font = '62px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(POI[k].icon, 64, 70); x.font = 'bold 30px sans-serif'; x.fillStyle = '#ffd24a'; x.fillText(NEED.poi + ' 🧟', 64, 143);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); badge.renderOrder = 9; g.add(badge); g.userData = { badge }; scene.add(g); P.mark = g; poiMarks.push(g); }
  const c = document.createElement('canvas'); c.width = T.cols * 4; c.height = T.rows * 4; const g = c.getContext('2d'); g.fillStyle = '#1e3320'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#8fae8a'; for (let y = 0; y < T.rows; y++) for (let x = 0; x < T.cols; x++) if (!T.maze[y][x]) g.fillRect(x * 4, y * 4, 4, 4); mapBase = c; mapT = 0; }
const right = V3(), upv = V3(); const mapScale = (px) => (px / 2) / (hypot(T.cols, T.rows) * CELL / 2);
function drawMini() { const dpr = min(2, devicePixelRatio || 1), S = round(mapEl.clientWidth * dpr) || 1; if (mapEl.width !== S) mapEl.width = mapEl.height = S;
  const g = mapCtx, k = mapScale(S), P2 = (x, z) => [S / 2 + k * (right.x * x + right.z * z), S / 2 - k * (upv.x * x + upv.z * z)];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, 6.2832); g.clip();
  g.setTransform(k * right.x, -k * upv.x, k * right.z, -k * upv.z, S / 2, S / 2); if (mapBase) g.drawImage(mapBase, -T.cols * CELL / 2, -T.rows * CELL / 2, T.cols * CELL, T.rows * CELL);
  g.setTransform(1, 0, 0, 1, 0, 0); const ds = 1.6 * dpr; for (const p of people) { const [x, y] = P2(p.position.x, p.position.z); g.fillStyle = p.userData.cop ? '#ff4a3a' : '#f0e6c8'; g.fillRect(x - ds / 2, y - ds / 2, ds, ds); } g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const kk of poiOrder) { const P = pois[kk], [x, y] = P2(P.center.x, P.center.z); if (P.done) { g.font = 'bold ' + (13 * dpr) + 'px sans-serif'; g.fillStyle = '#7dff3a'; g.fillText('✓', x, y); } else { g.fillStyle = '#7dff3a55'; g.beginPath(); g.arc(x, y, 9 * dpr, 0, 6.2832); g.fill(); g.font = (13 * dpr) + 'px sans-serif'; g.fillText(POI[kk].icon, x, y); } }
  g.fillStyle = '#7dff3a'; for (const Z of horde) { const [x, y] = P2(Z.g.position.x, Z.g.position.z); g.fillRect(x - ds / 2, y - ds / 2, ds, ds); }
  if (armyOn) { g.fillStyle = '#ff7a3a'; for (const q of army.soldiers) { const [x, y] = P2(q.position.x, q.position.z); g.fillRect(x - ds / 2, y - ds / 2, ds, ds); } army.eachDot((p, kind) => { const [x, y] = P2(p.x, p.z); g.fillStyle = kind === 'jet' || kind === 'gunship' ? '#9fe8ff' : '#ff4a3a'; const q = 3 * dpr; g.fillRect(x - q / 2, y - q / 2, q, q); }); }
  for (const a of [air.bomber, air.heli]) if (a) { const [x, y] = P2(a.g.position.x, a.g.position.z); g.font = 'bold ' + (11 * dpr) + 'px sans-serif'; g.fillText(a === air.heli ? '🚁' : '✈', x, y); } if (boss && !boss.done) { const [x, y] = P2(boss.cx, boss.cz); g.font = (12 * dpr) + 'px sans-serif'; g.fillText('👹', x, y); }
  g.fillStyle = '#ffe24a'; for (const k of picks) { const [x, y] = P2(k.x, k.z); g.beginPath(); g.arc(x, y, 2.6 * dpr, 0, 6.2832); g.fill(); } g.fillStyle = '#7dff3a';
  if (leader) { const [x, y] = P2(leader.g.position.x, leader.g.position.z); g.strokeStyle = '#ffffff'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(x, y, 4 * dpr, 0, 6.2832); g.fill(); g.stroke(); } g.restore(); }
mapEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (state !== 'play') return; const r = mapEl.getBoundingClientRect(), k = mapScale(r.width), a = (e.clientX - r.left - r.width / 2) / k, b = -(e.clientY - r.top - r.height / 2) / k; goTo(right.x * a + upv.x * b, right.z * a + upv.z * b); });

// ---------- touch, mouse and keys: drag to steer the leader, tap a spot to walk there ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(V3(0, 1, 0), 0);
const toGround = (x, y) => { ndc.set(x / innerWidth * 2 - 1, -y / innerHeight * 2 + 1); ray.setFromCamera(ndc, CF.view(cam)); const p = V3(); return ray.ray.intersectPlane(ground, p) ? p : null; };
let press = null, move = null, moveTo = null, goStuck = 0;
/* the headstone that marks where you sent the leader: it bursts up out of the ground, stands there until he gets to it (or you send him
   somewhere else), then sinks back in. One stone, moved about */
const stone = (() => { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x9ba1a8 }), dk = new THREE.MeshLambertMaterial({ color: 0x4e535a }), dirt = new THREE.MeshLambertMaterial({ color: 0x4a3524 }), s = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.1), m); slab.position.y = 0.17; const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 16, 1, false, -PI / 2, PI), m); top.rotation.x = -PI / 2; top.position.y = 0.34;
  s.add(slab, top); for (const sz of [1, -1]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.012), dk), h = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.045, 0.012), dk); v.position.set(0, 0.29, sz * 0.052); h.position.set(0, 0.33, sz * 0.052); s.add(v, h); }
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 6, 0, PI * 2, 0, PI / 2), dirt); mound.scale.set(1, 0.28, 0.7); g.add(s, mound); g.visible = false; g.scale.setScalar(1.1); scene.add(g);
  return { g, s, mound, goal: null, t: 0, ph: 'off' }; })();
function goTo(x, z) { moveTo = V3(x, 0, z); const S = stone, g = S.g; if (S.ph !== 'off') fx.dust({ x: g.position.x, y: 0, z: g.position.z }, 0.4, 0, 0);
  S.goal = moveTo; S.ph = 'up'; S.t = 0; g.visible = true; g.position.set(x, 0, z); g.rotation.y = atan2(cam.position.x - x, cam.position.z - z); S.s.rotation.z = rnd(-0.12, 0.12); fx.dust({ x, y: 0, z }, 0.55, 0, 0); }
function stoneTick(dt) { const S = stone; if (S.ph === 'off') return; S.t += dt; if (S.ph !== 'down' && moveTo !== S.goal) { S.ph = 'down'; S.t = 0; fx.dust({ x: S.g.position.x, y: 0, z: S.g.position.z }, 0.45, 0, 0); }
  if (S.ph === 'up') { const k = min(1, S.t / 0.32), o = k < 1 ? 1 - (1 - k) * (1 - k) * (1 + 2.2 * k) : 1; S.s.position.y = -0.62 * (1 - o); S.s.position.x = k < 1 ? sin(S.t * 70) * 0.025 : 0; S.mound.scale.y = 0.28 * min(1, k * 1.6); if (k >= 1) S.ph = 'stay'; }
  else if (S.ph === 'stay') S.s.position.y = 0;
  else { const k = min(1, S.t / 0.38); S.s.position.y = -0.62 * k * k; S.s.position.x = sin(S.t * 60) * 0.02 * (1 - k); S.mound.scale.y = 0.28 * (1 - k); if (k >= 1) { S.ph = 'off'; S.g.visible = false; } } } const stick = $('taStick'), knob = $('taKnob'), keys = new Set();
let zoom = 1; try { zoom = +localStorage.getItem('hh_zoom') || 1; } catch { zoom = 1; } const setZoom = (z) => { zoom = max(0.25, min(1.9, z)); /* (Dec 13 2026, Sean: zoom in much closer; it stopped at 0.7) */ try { localStorage.setItem('hh_zoom', String(zoom)); } catch { /* ignore */ } };
$('taZoomIn').addEventListener('click', () => setZoom(zoom * 0.85)); $('taZoomOut').addEventListener('click', () => setZoom(zoom * 1.18));
canvas.addEventListener('pointerdown', (e) => { unlockAudio(); if (state !== 'play' || press) return; press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
canvas.addEventListener('pointermove', (e) => { if (!press || e.pointerId !== press.id) return; const dx = e.clientX - press.x, dy = e.clientY - press.y, d = hypot(dx, dy); if (d > 12) press.moved = true;
  if (press.moved) { const a = toGround(press.x, press.y), b = toGround(e.clientX, e.clientY); if (a && b) { const wx = b.x - a.x, wz = b.z - a.z, wd = hypot(wx, wz) || 1; move = { x: wx / wd, y: wz / wd }; moveTo = null; }
    stick.style.display = 'block'; stick.style.left = press.x + 'px'; stick.style.top = press.y + 'px'; const k = min(1, d / 55); knob.style.transform = 'translate(-50%, -50%) translate(' + (dx / (d || 1) * 36 * k) + 'px,' + (dy / (d || 1) * 36 * k) + 'px)'; } });
function endPress(e) { if (!press || e.pointerId !== press.id) return; if (state === 'play' && !press.moved) { const p = toGround(e.clientX, e.clientY); if (p) goTo(p.x, p.z); } move = null; press = null; stick.style.display = 'none'; }
canvas.addEventListener('pointerup', endPress); canvas.addEventListener('pointercancel', endPress);
/* two fingers on the town: pinch to zoom in and out (a second finger cancels the first one's walk); on a computer, the mouse wheel */
const touches = new Map(); let pinch = null;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = { d: hypot(a[0] - b[0], a[1] - b[1]) || 1, z: zoom }; press = null; move = null; stick.style.display = 'none'; } });
canvas.addEventListener('pointermove', (e) => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, [e.clientX, e.clientY]); if (pinch && touches.size >= 2) { const [a, b] = [...touches.values()]; setZoom(pinch.z * pinch.d / (hypot(a[0] - b[0], a[1] - b[1]) || 1)); } });
const unTouch = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; }; canvas.addEventListener('pointerup', unTouch); canvas.addEventListener('pointercancel', unTouch);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(zoom * (e.deltaY > 0 ? 1.1 : 0.91)); }, { passive: false });
const KEYS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', (e) => { if (KEYS[e.code]) { keys.add(e.code); e.preventDefault(); } else if (e.key === 'Escape' || e.key === 'p') togglePause(); else if (e.key === '+' || e.key === '=') setZoom(zoom * 0.85); else if (e.key === '-' || e.key === '_') setZoom(zoom * 1.18); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); press = null; move = null; stick.style.display = 'none'; });
let keyWas = false;
function steer(dt) { const c = leader.g.position;
  if (keys.size) { let sx = 0, sy = 0; for (const k of keys) { sx += KEYS[k][0]; sy += KEYS[k][1]; } if (sx || sy) { const a = toGround(innerWidth / 2, innerHeight / 2), b = toGround(innerWidth / 2 + sx * 100, innerHeight / 2 + sy * 100); if (a && b) { const wx = b.x - a.x, wz = b.z - a.z, wd = hypot(wx, wz); move = { x: wx / wd, y: wz / wd }; keyWas = true; moveTo = null; } } return; }
  if (keyWas) { move = null; keyWas = false; } if (press) return;
  if (moveTo) { const dx = moveTo.x - c.x, dz = moveTo.z - c.z, d = hypot(dx, dz); goStuck = leader.sp < 0.2 ? goStuck + dt : 0; if (d < 0.3 || goStuck > 1.6) { moveTo = null; goStuck = 0; move = null; } else move = { x: dx / d, y: dz / d }; } }
// the test robot (and the title screen): walk at the nearest person; with a big enough horde, at the nearest thing it can wreck
let bot = false, botT = 0, botGo = null;
function autoTick(dt) { const c = leader.g.position, n = horde.length; if ((botT -= dt) <= 0) { botT = 0.5; botGo = null; let bd = 1e9;
    if (state === 'play' && n >= NEED.house && !(siege && !siege.done)) for (const s of solids) { if (s.done || n < s.need) continue; const d = boxDist(s, c.x, c.z) * (s.poi ? 0.5 : 1); if (d < bd && d < (s.poi ? 200 : 9)) { bd = d; botGo = V3(s.cx, 0, s.cz); } }
    if (!botGo || (n < 30 && bd > 6)) { bd = 1e9; for (const p of people) { if (p.userData.mode === 'down') continue; const d = hypot(p.position.x - c.x, p.position.z - c.z); if (d < bd) { bd = d; botGo = p.position; } } } }
  if (siege && !siege.done) { move = null; return; }
  if (botGo) { const dx = botGo.x - c.x, dz = botGo.z - c.z, d = hypot(dx, dz) || 1; move = d > 0.2 ? { x: dx / d, y: dz / d } : null; /* a wall in the way: step sideways now and then */ if (leader.sp < 0.2 && d > 1) { const s = sin(played * 0.7) > 0 ? 1 : -1; move = { x: -dz / d * s, y: dx / d * s }; } } else move = null; }

// ---------- the HUD ----------
const hudCache = {}; const setT = (id, v) => { v = String(v); if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } };
const setC = (id, cls, on) => { const k = id + '.' + cls; if (hudCache[k] !== on) { hudCache[k] = on; $(id).classList.toggle(cls, on); } };
function hud() { const n = horde.length, zl = zLevel(n), lo = [1, 10, 20, 30, 40][zl - 1], hi = zl < 5 ? [10, 20, 30, 40][zl - 1] : 80, done = poisDone(), goal = poiGoal();
  setT('buCount', '🧟 ' + n + (reserve ? ' +' + reserve : '')); setT('buE', 'Z' + zl); const w = round(max(0, min(1, (n - lo) / (hi - lo))) * 100) + '%'; if (hudCache.grow !== w) { hudCache.grow = w; $('buGrowFill').style.width = w; }
  const E = MODE === 'endless', m = E ? played : max(0, tLeft), ts = floor(m / 60) + ':' + String(floor(m % 60)).padStart(2, '0'); setT('taTime', ts); setC('taTime', 'red', !E && tLeft < 20); setT('taScore', score); setT('taTargets', ' ' + done + (E ? '' : '/' + goal)); setT('taPct', '🧠 ' + (stats.infected || 0) + ' BITTEN' + powerLine()); topZ = max(topZ, zl); { let m = ''; for (const Z of horde) if (Z.mut) m += MUT[Z.mut].icon; setT('taCombo', m); }
  for (const k of poiOrder) { const P = pois[k]; if (P.done) continue; const ok = n >= NEED.poi; if (P.ok !== ok) { P.ok = ok; P.chip.classList.toggle('ready', ok); P.arrow.classList.toggle('ready', ok); } edgeArrow(P.arrow, P.center, true);
    if (P.mark) { const u = P.mark.userData, vw = cam.top - cam.bottom; u.badge.scale.set(vw * 0.06, vw * 0.075, 1); u.badge.position.y = 3.6 + vw * 0.03 + sin(played * 3.2) * 0.2; u.badge.material.opacity = ok ? 1 : 0.45; } }
  // growing or shrinking a level: say so
  if (zl !== zWas) { if (zl > zWas) { banner('Z' + zl + ': ' + Z_NAMES[zl - 1] + '!' + (zl === 2 ? '\nHOUSES CAN FALL NOW' : zl === 3 ? '\nSHOPS CAN FALL NOW' : zl === 4 ? '\nBIG TARGETS CAN FALL NOW' : '')); say('power'); /* a short musical sting, quicker at each level */ if (performance.now() - (beat.at || -1e9) > 20000) { beat.at = performance.now(); beat(4, [3, 1, 0, 2][zl - 2]); } flashT = 0.2; jolt(0.3); } else status('THE HORDE IS SHRINKING: Z' + zl, 2); zWas = zl; }
  if (n === NEED.car && topN < NEED.car) { banner('5 ZOMBIES!\nCARS CAN BE WRECKED NOW'); say('power'); } topN = max(topN, n); }

// ---------- a round ----------
const fsMode = initFullscreen(() => state === 'play' || state === 'outro');
/* ---------- DAILY CHALLENGE, TOWN STREAK and ENDLESS (fun.js; Dec 13 2026, Sean: Blob and Horde Havoc! get them too). ENDLESS: The Sprawl
   with no clock and no goals. A WAVE every 45 seconds makes the police, the army and the air raids come sooner and hit harder (RK.foe,
   RK.hurt), a crowd walks into town each wave and a few people every twelve seconds between (more to bite), and crews put wrecked
   buildings back a minute or so later (rebuild.js: from a copy of the real building, taken as it fell). It ends when every zombie is gone ---------- */
const waves = makeWaves({ every: 45 }); let arriveT = 12;
const rebuilder = makeRebuilder({ scene, fx, delay: 60, build: 4, max: 3, busy: (x) => !x.done || (leader && hypot(x.cx - hordeMid.x, x.cz - hordeMid.z) < hordeR + max(x.w, x.d) * 0.7 + 1), /* (not under the horde) */
  done(x, G) { T.city.group.attach(G); x.done = false; x.obj = x.b = G; x.zhp = x.maxHp; x.att = 0; x.attN = 0; x.step = 0; bDone = max(0, bDone - 1); if (x.ob0) T.city.obstacles.push(x.ob0); if (toScreen(x.pos, 1).on) popup(V3(x.pos.x, x.h, x.pos.z), '🏗️ REBUILT', '#ffd24a'); } });
function gone(b) { if (MODE !== 'endless' || state !== 'play') return; b.ob0 = T.city.obstacles.find((o) => abs(o.x - b.pos.x) < 0.3 && abs(o.z - b.pos.z) < 0.3) || b.ob0; rebuilder.wrecked(b, played); }
function arrive(n) { for (let g = 0; g < Math.ceil(n / 5) && people.length < PEOPLE_MAX; g++) { let w = null; for (let k = 0; k < 12 && !w; k++) { const c = roadW(T.roads[(Math.random() * T.roads.length) | 0]); if (hypot(c.x - hordeMid.x, c.z - hordeMid.z) > hordeR + 9) w = c; } if (!w) continue; for (let i = 0; i < 5; i++) addPerson(w.x + rnd(-0.8, 0.8), w.z + rnd(-0.8, 0.8)); } }
function endlessTick(dt) {
  if (waves.tick(dt)) { RK.foe = waves.foe; RK.hurt = waves.hurt; banner('🌊 WAVE ' + waves.n + '!\nMORE OF THEM, AND MEANER'); say('power'); jolt(0.4); $('taLevel').textContent = '♾️ ENDLESS · WAVE ' + waves.n; arrive(20 + 4 * waves.n); }
  if ((arriveT -= dt) <= 0) { arriveT = 12; arrive(6); } rebuilder.tick(dt, played); }
function start() { if (MODE === 'streak') level = streakLevel(LEVELS.length); if (MODE === 'endless') { level = LEVELS.length; waves.reset(); arriveT = 12; } rebuilder.clear(); lookSet = null; view = viewFor(1) * zoom; /* (a new round starts close in, not where the last round's big horde left it) */ setTimeout(SWEEP.sweep, 0); /* (once this round is built: free the last one) */ endClear(); goalBtn.hide(); bossBar(null); comboHud(1, 0); fsMode.play(); unlockAudio(); roundId++; timers.length = 0; bot = false;
  buildWorld(); setupPoiHud(); clearBits(); topZ = 1; stampT = raveT = nukeT = hordeSlowT = 0; haltT = 0; revived = 0; mutsGot = 0; pickT = 10; for (const A of ABIL) A.t = 0; hemi.color.set(0xcfe8c8);
  if (!noSave) saveLast('hh', level); reserve = 0; RK = roundK('hh'); score = 0; tLeft = round(L().time * RK.time); ACH.roundStart(!noSave && !testing, tLeft); played = 0; stats = {}; recruits = 0; zWas = 1; topN = 1; siege = null; needT = -9; copT = 6; move = null; moveTo = null; press = null; outro = null; jobSeq = 0;
  for (const s of ['taStart', 'taEnd', 'taPaused', 'taPrize']) $(s).classList.add('hidden'); $('ta').classList.remove('hidden');
  state = 'play'; firstSong('hh', 'music/what-a-beautiful-disaster.mp3'); /* the first round ever opens on the horde's own song */ playSongs(); say('groan'); banner(MODE === 'endless' ? '♾️ ENDLESS: ' + L().name.toUpperCase() : 'LEVEL ' + level + ': ' + L().name.toUpperCase()); after(2.4, () => banner(MODE === 'endless' ? '♾️ ENDLESS\nTHEY KEEP COMING.\nHOW LONG CAN THE HORDE LAST?' : 'BITE PEOPLE TO GROW THE HORDE\nOVERRUN ' + poiGoal() + ' BIG TARGETS'));
  renderer.compile(scene, cam); $('taLevel').textContent = MODE === 'endless' ? '♾️ ENDLESS · WAVE 1' : 'L' + level + ' · ' + L().name + (RK.tag ? ' · ' + RK.tag : ''); for (const k in hudCache) delete hudCache[k]; measureHud(); look.set(0, 0, 0); mark.visible = true; }
function togglePause() { if (state === 'play') { state = 'paused'; press = null; move = null; stick.style.display = 'none'; stopMusic(); $('taPaused').classList.remove('hidden'); } else if (state === 'paused') { state = 'play'; $('taPaused').classList.add('hidden'); playSongs(); } }
let timeBonus = 0;
function finish(kind) { if (state !== 'play') return; if (goalBtn.on) kind = 'win'; /* the goals were met before it stayed on */ goalBtn.hide(); state = 'outro'; outro = { kind, t: 0 }; move = null; moveTo = null; press = null; stick.style.display = 'none'; for (const k of poiOrder) if (pois[k].arrow) pois[k].arrow.style.display = 'none'; timeBonus = 0;
  if (kind === 'win') { timeBonus = round(tLeft) * 60; score += timeBonus; banner('🏆 THE TOWN IS OVERRUN!'); say('power'); } else if (kind === 'dead') { banner('💀 THE HORDE IS GONE!'); mark.visible = false; jolt(0.6); } else banner("⏰ TIME'S UP!"); if (MODE !== 'endless') endCard(kind === 'win'); endingArm('hh', (kind === 'win') && MODE === 'normal' && level === LEVELS.length); /* the last level beaten: the game's film plays before the prize game */ }
function outroTick(dt) { outro.t += dt; runTimers(dt); played += dt; if (horde.length) { move = null; updateHorde(dt); } updatePeople(dt); updateFallen(dt); setT('taScore', score); if (outro.t >= 2.8) finishNow(); }
function finishNow() { state = 'over'; stopMusic(); army.clear(); foes.clear(); airGone('bomber'); airGone('heli'); bossBar(null); for (const o of pops) { o.t = 0; o.el.style.display = 'none'; } const kind = outro ? outro.kind : 'time', won = kind === 'win', n = (k) => stats[k] || 0, done = poiOrder.filter((k) => pois[k].done);
  $('taEndTitle').innerHTML = won ? 'LEVEL ' + level + '<br>OVERRUN!' : kind === 'dead' ? 'HORDE<br>WIPED OUT' : "TIME'S<br>UP"; $('taAgain').textContent = won && level < LEVELS.length ? 'NEXT LEVEL' : won ? 'PLAY AGAIN' : 'TRY AGAIN';
  $('taGoalLine').textContent = won ? 'The town belongs to the horde.' : kind === 'dead' ? 'Every zombie fell. Keep the horde big: bite the police before they thin you out.' : 'Overrun ' + poiGoal() + ' big targets to win (you got ' + done.length + '). They need ' + NEED.poi + ' zombies.';
  $('taStats').innerHTML = [...(won && timeBonus ? [['⏱ Time bonus', '+' + timeBonus]] : []), ['People bitten', n('infected')], ['Biggest horde', topN], ['Zombies lost', n('lost')], ['Leaders lost', n('leaders')], ['Cars flipped', n('cars')], ['Houses', n('house')], ['Shops', n('shop')], ['Big buildings', n('big')], ['Poured out of buildings', n('poured')], ['Police bitten', n('cops')], ['Soldiers bitten', n('soldiers')], ['Tanks and trucks torn open', n('tanks')], ['Aircraft shot down', n('air')], ['Mutations', n('muts')], ['Power-ups', n('pows')], ['Specials used', n('abil')], ['Big targets', done.length + ' / ' + poiOrder.length + ' ' + done.map((k) => POI[k].icon).join('')], ['Score', score]].map(([a, b]) => '<tr><td>' + a + '</td><td>' + b + '</td></tr>').join('');
  const lv = level; let best = 0; const bk = MODE === 'endless' ? 'hh_best_endless' : bestKey('hh', lv); try { best = +localStorage.getItem(bk) || 0; if (score > best) { best = score; if (!noSave) localStorage.setItem(bk, String(score)); } } catch { /* ignore */ }
  const scoreCoins = floor(score * RK.coins / 10000) / 100; if (scoreCoins > 0 && !noSave) addCoins(scoreCoins); if (won && !noSave) markWon('hh', lv);
  ACH.roundEnd({ won, level: lv, lost: n('lost'), cured: n('cured'), tLeft, timeK: RK.time, civLeft: people.filter((c) => !c.userData.cop && c.userData.mode !== 'down').length });
  if (won && lv < LEVELS.length && unlocked() <= lv) { if (noSave) memOpen = lv + 1; else try { localStorage.setItem(levelKey('hh'), String(lv + 1)); } catch { /* ignore */ } }
  if (streakEnd(won, score, () => start())) return; /* a town streak goes straight on to the next town (its score coins and achievements already counted) */
  ACH.offer($('taEnd'), $('taAgain'));
  if (!noSave) awardStars('hh', lv, [['Overrun the town', won], ['Finish with 40 or more zombies', won && horde.length + reserve >= 40], ['Overrun every big target', won && done.length >= poiOrder.length]], $('taGoalLine')); if (won) dailyWon($('taGoalLine')); streakLine($('taGoalLine'));
  if (MODE === 'endless') { $('taGoalLine').textContent = 'Every zombie fell. Keep the horde big: bite the townsfolk the waves bring in, and the police before they thin you out.'; endlessOver($('taGoalLine'), waves.n, played, score); }
  $('taStats').insertAdjacentHTML('beforeend', '<tr><td>Score coins</td><td>+' + scoreCoins + ' 🪙</td></tr><tr><td>Best</td><td>' + best + '</td></tr>');
  if (won && level < LEVELS.length && MODE === 'normal') level++; if (!noSave) saveLast('hh', level); drawLevels(); clearTips(); $('ta').classList.add('hidden');
  if (testing) { $('taEnd').classList.remove('hidden'); return; }
  const goes = min(3, 1 + (won ? 1 : 0) + floor(done.length / 2)), lost = roundLost(won, waves.n); /* (waves.n: how far an endless run got; other rounds ignore it) */
  /* prize games after the round: the skins they pay are zombie skins, the ones this game wears */
  showPrizes($('taChests'), goes, '1 go, +1 for overrunning the town, +1 for every 2 big targets (max 3)', () => { location.href = 'store.html?from=horde'; }, hordePrize(!lost, goes), () => { $('taPrize').classList.add('hidden'); $('taEnd').classList.remove('hidden'); }, undefined, (x) => x.cat === 'horde', lost);
  $('taPrize').classList.remove('hidden'); }
/* YOUR OWN SKIN (Dec 13 2026, Sean: a beaten level should have a high chance of a zombie skin, as the other games pay theirs): one go of
   the prize game pays a zombie skin you don't own yet 3 times in 4 after a won round (as Zombie Air Raid and Beam 'Em Up! pay their
   craft skins), 1 in 20 after a lost one (chests.js LOST). It is on for your next round */
function hordePrize(won, goes) { let n = 0, got = false; const P = won ? 0.75 : LOST.main, go = Math.random() < P ? (Math.random() * goes) | 0 : -1;
  return (q) => { const i = n++; if (got || !(q ? Math.random() < goChance(P, goes, q, !won) : i === go)) return null; const own = getOwned(), cl = [...HORDE_IDS.filter((k) => HORDE_SKINS[k] && !HORDE_SKINS[k].free && !HORDE_SKINS[k].bonus), ...HX_STD].filter((k) => !own.includes('horde:' + k)); /* (the secret collections are won by achievements only) */
    if (!cl.length) return null; const k = cl[(Math.random() * cl.length) | 0]; grantSkin('horde:' + k); equipWon('horde:' + k); ACH.owned(); wear = null; drawWear(); got = true; /* (it joins your zombies: skins.js hhSet) */
    return { kind: 'skin', text: 'NEW ZOMBIES: ' + zName(k).toUpperCase() + '! They join your horde next round.' }; }; }
function loadThen(fn) { if (window.__bootTip) window.__bootTip(); document.body.classList.add('booting'); requestAnimationFrame(() => requestAnimationFrame(() => { try { fn(); } finally { document.body.classList.remove('booting'); } })); }
const playNow = () => { fsMode.play(); unlockAudio(); loadThen(start); };
$('taPlay').addEventListener('click', playNow); $('taAgain').addEventListener('click', playNow);
function drawLevels() { const box = $('taLevels'); box.innerHTML = ''; const un = unlocked(); LEVELS.forEach((lv, i) => { const b = document.createElement('button'), n = i + 1; let best = 0; try { best = +localStorage.getItem(bestKey('hh', n)) || 0; } catch { /* ignore */ } b.className = 'lvl' + (n === level ? ' on' : ''); b.disabled = n > un; b.innerHTML = '<b>' + (n > un ? '🔒' : n) + '</b><span>' + lv.name.replace('Small Town', 'Town').replace('The Sprawl', 'Sprawl') + '</span>' + (best ? '<i>' + best + '</i>' : '') + starTag('hh', n); b.addEventListener('click', () => { level = n; drawLevels(); }); box.appendChild(b); }); }
const params = new URLSearchParams(location.search); let testing = false; level = unlocked(); { const lv = import.meta.env.DEV ? +params.get('level') : 0; if (lv >= 1 && lv <= LEVELS.length) { level = lv; noSave = true; testing = params.has('test'); } }
drawLevels();
// the same menus, pickers and sound controls as the other games
soundToggle($('taStart'), $('taPaused')); playerButton($('taPaused'), $('taPaused').querySelector('.menuBtn')); diffPicker($('taLevels'), 'hh'); skipSongBtn($('ta')); eraPicker($('taLevels'), () => { level = unlocked(); drawLevels(); }); seasonPicker($('eraRow'));
gameMusic($('taPaused'), SONGS_ALL); radioButton($('taPaused'), $('taPaused').querySelector('.menuBtn')); soundsMenu($('taPaused')); graphicsBtn($('taPaused')); readySfx(['groan', 'crowd']);
const HOWTO = [['🧟', 'Patient Zero', 'You start as one slow zombie. Drag anywhere to shamble. Tap a far spot, or the minimap, and it walks there. On a computer: WASD or the arrow keys.'],
  ['🧠', 'Bite to grow', 'Catch people and they get up as zombies and join you. Every zombie in the horde bites for itself, so stay near crowds. Your own zombie has the bright green ring.'],
  ['🏚', 'Bigger horde, bigger targets', '5 zombies wreck cars. 10 pull down houses. 20 shops. 30 big buildings and the big targets. 40 tear open tanks. Walk the leader up to something and the horde swarms it. People inside pour out.'],
  ['📈', 'Z1 to Z5', 'The horde levels up at 10, 20, 30 and 40 zombies: faster, wilder, and a new special button each time (bottom right). Lose zombies and it drops back.'],
  ['☣️', 'Mutations', 'Every 10 people bitten, one zombie mutates: Spitter, Giant, Screamer, Exploder and more. They act by themselves. Spitters, Giants and Lobbers shoot at aircraft.'],
  ['🎁', 'Power-ups', 'Yellow badges on the streets. Walk the leader over one and the whole horde goes silly for a few seconds: giants, dwarfs, conga, bowling...'],
  ['🪖', 'They fight back', 'Police first, then the army. A red lane on the ground means a bomber is coming: get out of it! Bite soldiers to recruit them.'],
  ['👑', 'If the leader falls', 'You take over the nearest zombie. You only lose when every zombie is gone, or the clock runs out.'],
  ['🎯', 'Winning', 'Overrun the big targets marked at the top (most of them is enough). In the last town, bring down the machine too.']];
$('taHow').addEventListener('click', () => showHowTo(HOWTO));
// one skin for the whole horde, changed in the pause menu: the horde is re-dressed where it stands
function redress(id) { wear = id; const S = id ? null : (lookSet = hhSet()); let i = 0; /* (id null: back to your zombies, shared out evenly) */ for (const Z of horde) { const k = S ? S[i++ % S.length] : id === 'classic' ? null : id, hb = zBody(k); Z.look = k; Z.ck = crowdKey(k, hb); Z.xa = undefined; if (Z.xm) { Z.xm = 0; const m = Z.g.userData.mesh; if (m) { m.scale.setScalar(1); m.rotation.y = 0; m.position.set(0, 0, 0); } } Z.slime = slimeCol(hb && hb.outfit.skin); const old = Z.g, g = makeCharacter(Z.outfit, { zombie: true, horde: hb }); g.position.copy(old.position); g.rotation.copy(old.rotation); g.scale.copy(old.scale); g.userData.limp = old.userData.limp; if (Z.mut && g.userData.mesh) g.userData.mesh.geometry = figureGeo('mutant', { ...g.userData.fv, mut: Z.mut }); for (const m of Z.mparts || []) g.userData.body.add(m); scene.remove(old); scene.add(g); Z.g = g; fx.shock(V3(g.position.x, 0.08, g.position.z), 0.5, 0x7dff3a, 0.3); } }
{ const b = document.createElement('button'); b.className = 'ghost'; const opts = () => [null, 'classic', ...getOwned().filter((s) => String(s).startsWith('horde:')).map((s) => String(s).slice(6)).filter((k) => HORDE_SKINS[k] || HX[k])], label = () => '🧟 HORDE SKIN: ' + (wear == null ? 'YOUR ZOMBIES' : wear === 'classic' ? 'CLASSIC GREEN' : zName(wear).toUpperCase());
  b.textContent = label(); b.addEventListener('click', () => { const o = opts(), i = o.indexOf(wear); const nx = o[(i + 1) % o.length]; if (nx == null) { redress(null); b.textContent = label(); return; } redress(nx); b.textContent = label(); }); $('taPaused').insertBefore(b, $('taRestart')); }
/* the start screen: no list of zombie skins (more are coming, Dec 13 2026, Sean), one button to the Skin Shop's zombies, where you pick a mix
   of all of them or your own set (skins.js hhSet), saying which it is now */
function drawWear() { const host = document.querySelector('#taStart .blSkins'); if (!host) return; const S = hhSet().filter(Boolean), what = !S.length ? 'CLASSIC GREEN' : hhAll() ? 'MIX OF ALL (' + S.length + ')' : S.length === 1 ? zName(S[0]).toUpperCase() : S.length + ' PICKED';
  host.innerHTML = '<button class="ghost hhZBtn">🧟 YOUR ZOMBIES: ' + what + ' ▶</button>'; host.firstChild.addEventListener('click', () => { location.href = 'store.html?from=horde'; }); }
drawWear();
$('taPause').addEventListener('click', togglePause); $('taResume').addEventListener('click', togglePause);
{ const rb = $('taRestart'); let armT = 0; const reset = () => { armT = 0; rb.textContent = '↺ RESTART LEVEL'; rb.classList.remove('armed'); };
  rb.addEventListener('click', () => { if (!armT || performance.now() - armT > 3000) { armT = performance.now(); rb.textContent = '↺ SURE? TAP AGAIN TO RESTART'; rb.classList.add('armed'); setTimeout(() => { if (armT && performance.now() - armT >= 2900) reset(); }, 3000); return; } reset(); $('taPaused').classList.add('hidden'); playNow(); }); }

/* where the time goes (read with __hh.prof()): milliseconds per part of a frame, average and worst */
const PF = {}; let pfT = 0, pfSpike = 0, pfWorst = 0, pfFrames = 0; const pf0 = () => { pfT = performance.now(); }, pf = (k) => { const t = performance.now(), d = t - pfT; pfT = t; const e = PF[k] || (PF[k] = { s: 0, m: 0, n: 0 }); e.s += d; e.n++; if (d > e.m) e.m = d; };
function update(dt) { played += dt; pf0(); runTimers(dt); if (MODE === 'endless') endlessTick(dt); else tLeft -= dt; if (bot) autoTick(dt); else steer(dt); stoneTick(dt); pf('timers');
  mods(dt); if (heads.length) headsTick(dt); updateHorde(dt); pf('horde'); globTick(dt); zoneTick(dt); abilHud(dt); if (!leader) return; pf('bits'); updatePeople(dt); pf('people'); updateCars(dt); updateSiege(dt); police(dt); barrTick(dt); updateFallen(dt); pf('cars+siege'); armyTick(dt); bossTick(dt); pf('army'); for (let i = blasts.length - 1; i >= 0; i--) if (!blasts[i].update(dt)) blasts.splice(i, 1);
  if ((moanT -= dt) <= 0) { moanT = rnd(4, 8) / (1 + horde.length / 30); say('groan'); if (ZLV >= 4 && Math.random() < 0.3) say('roar'); }
  if (state === 'play' && (hordeSndT -= dt) <= 0) { hordeSndT = 0.25; setHorde(min(1, 0.12 + horde.length / 40), horde.length); setSfxTrim(1 - 0.3 * min(1, horde.length / 500)); } /* the horde moans as it goes, as in Zombie Air Raid: the more zombies, the more voices (3 to 18) and the louder */
  hud(); if ((mapT -= dt) <= 0) { mapT = 0.15; drawMini(); } pf('hud');
  if (state !== 'play' || MODE === 'endless') return; if (tLeft <= 0) finish('time'); else if (poisDone() >= poiGoal() && (level < 6 || stats.boss)) { if (MODE === 'streak') finish('win'); else if (goalBtn.show(() => finish('win'), level < LEVELS.length ? 'NEXT LEVEL ▶' : 'FINISH ▶')) banner('✅ GOALS DONE!\nNEXT LEVEL, or stay for points'); } else if (level === 6 && poisDone() >= poiGoal() && played - needT > 4) { needT = played; status('👹 NOW BRING DOWN THE MACHINE', 3); } else if (tLeft <= 0) finish('time'); }
// the title screen: Patient Zero shambles round a quiet town by itself
function idle(dt) { played += dt; runTimers(dt); if (!leader) return; autoTick(dt); updateHorde(dt); updatePeople(dt); updateCars(dt); updateFallen(dt); if (horde.length > 14) killZombie(horde[horde.length - 1]); }

// ---------- the camera: the town at an angle from above, stepping back a little as the horde grows ----------
const look = V3(); let view = 5;
/* how much of the town the camera shows for a horde of n (Dec 13 2026, Sean: like Tornado Time!, start close in and pull back as the horde grows).
   One zombie sees a few houses round it (it was 5.1, now 3.4); it widens quickly while the horde is small, then more slowly, out to 12 at a
   full horde of 150 (it was 10.9, reached at 86). Past 150 (the cap is 500 since Dec 13) it keeps backing off more gently, to 15.5 at 500.
   Your own zoom (buttons, pinch, wheel) still scales it */
const viewFor = (n) => 3 + 9 * Math.pow(min(1, max(0, n) / 150), 0.6) + 3.5 * Math.pow(min(1, max(0, n - 150) / 350), 0.8);
function placeCam(dt) { const n = horde.length, want = viewFor(n) * zoom; view += (want - view) * min(1, dt * 1.2); const a = innerWidth / innerHeight;
  if (leader) { const lp = leader.g.position; look.lerp(V3(lp.x + (leader.vx || 0) * 0.3, 0, lp.z + (leader.vz || 0) * 0.3), min(1, dt * 3.2)); mark.position.lerp(V3(lp.x, 0, lp.z), min(1, dt * 14)); const u = mark.userData; u.tip.position.y = 0.92 + sin(played * 5) * 0.06; { const ky = onKerb(mark.position.x, mark.position.z) ? 0.112 : 0.04; u.ring.position.y += (ky - u.ring.position.y) * min(1, dt * 14); } u.tip.rotation.y += dt * 3; u.ring.scale.set(1 + sin(played * 5) * 0.08, 1 + cos(played * 4.3) * 0.06, 1); /* (a gooey wobble) */ if (u.col !== leader.slime) { u.col = leader.slime; u.ring.material.color.setHex(leader.slime || 0x6cff3a); } }
  const hw = a >= 1 ? view * a : view * 0.85, hh = a >= 1 ? view : view * 0.85 / a;
  cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix(); cam.position.copy(look).addScaledVector(isoDir, CAM_D); cam.lookAt(look.x, look.y, look.z);
  if (shake > 0) { shake = max(0, shake - dt * 2.2); const k = CF.shakeK() * shake * shake * 0.5 * min(2, hh / 12); cam.position.x += (Math.random() - 0.5) * k; cam.position.y += (Math.random() - 0.5) * k; cam.position.z += (Math.random() - 0.5) * k; }
  cam.updateMatrixWorld(); right.setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize(); upv.setFromMatrixColumn(cam.matrixWorld, 1).setY(0).normalize(); scene.fog.near = CAM_D - 20 + hh * 1.2; scene.fog.far = CAM_D + 45 + hh * 1.6; }
function resize() { renderer.setSize(innerWidth, innerHeight, false); } addEventListener('resize', resize); resize();
let nearR = 9; let last = performance.now(), pausedShown = false; const gate = frameGate(), crowdLists = [[null, 0], [null, 1]], zList = [];
function frame(now) { requestAnimationFrame(frame); if (gate(now)) return; const dt = max(0, min(0.05, (now - last) / 1000)) * CF.timeK(); if (state === 'play') { pfFrames++; const ft = now - last; if (ft > 100) pfSpike++; if (ft > pfWorst && ft < 5000) pfWorst = ft; } last = now;
  setSfxPaused(state === 'paused'); setMusicDuck(state === 'play' || state === 'outro' ? 1 : state === 'paused' ? 0 : 0.5);
  { const pz = state === 'paused'; if (pz !== pausedShown) { pausedShown = pz; document.body.classList.toggle('paused', pz); } }
  if (state === 'play') update(dt); else if (state === 'outro') outroTick(dt); else if (state === 'start' && T) idle(dt);
  pf0(); if (T && state !== 'paused') { twisters.update(dt); fx.update(dt); T.city.updateRain(dt); } pf('fx');
  bannerT -= dt; if (bannerT <= 0) $('taBanner').style.opacity = 0; statusT -= dt; $('taFoe').style.opacity = statusT > 0 ? 1 : 0;
  flashT = max(0, flashT - dt); flashEl.style.opacity = min(0.6, flashT * 3);
  placeCam(dt); updatePops(dt); if (T) { T.cull(CF.cam(cam)); crowdLists[0][0] = people; zList.length = 0; for (const c of zCrowds.values()) c.list.length = 0; for (const Z of horde) if (!Z.mut && Z !== leader && Z.mode === 'go') (Z.ck ? zCrowd(Z.ck).list : zList).push(Z.g); crowdLists[1][0] = zList; { /* full models only near the middle of the view, the rest are light stand-ins: the ring tightens whenever the frame costs too many draws, so a big horde stays smooth on a phone */ const tgt = isLite() ? 260 : 480, calls = renderer.info.render.calls; if (calls > tgt) nearR = max(1.6, nearR * 0.97); else if (calls < tgt * 0.8) nearR = min(9, nearR * 1.01 + 0.005); } crowd.sync(crowdLists, look.x, look.z, nearR); for (const c of zCrowds.values()) { c.crowd.sync(c.lists, look.x, look.z, nearR); c.crowd.mesh.visible = c.crowd.count > 0; } glowSync(); foeGlowSync(); } pf('cam+crowd'); perfTick(); CF.render(scene, cam); pf('render'); dbgDraw(); }
// the first town is built behind the loading screen; ?quick goes straight into a round
loadThen(() => { if (params.has('quick')) { if (!noSave) level = quickLevel('hh'); drawLevels(); start(); } else if (MODE === 'daily') { level = dailyLevel(unlocked()); drawLevels(); start(); } else if (MODE === 'streak' || MODE === 'endless') start(); /* a daily challenge, a town streak or an endless run: straight in */ else buildWorld(); requestAnimationFrame(frame); });
// test hooks: __hh.start(level), .bot(true), .add(n) more zombies, .kill() the leader, .info()
const doorRec = new Map();
/* ---------- the debug view: add ?hhdebug to the address, or press F9. Coloured dots are what each zombie is doing, lines go
   to what it is after, red squares are walls on the way-finding grid, rings are the horde and the leash, ! marks a stuck one.
   The buttons set the horde to 1, 10, 25, 50, 100, 150, 250 or 500. ---------- */
let dbgOn = params.has('hhdebug'), dbgC = null, dbgP = null, dbgTxt = null;
const ST_COL = { lead: '#ffffff', follow: '#4dff4d', idle: '#99aaaa', wander: '#c8ff7a', hunt: '#ff4040', car: '#ff9a2a', siege: '#ffe14a', regroup: '#3ae0ff', join: '#ff8ae0', pose: '#b07aff', go: '#4a7bff', conga: '#ff8ae0' };
function setPop(nw) { if (!leader) return; reserve = 0; let guard = 400; while (horde.length > nw && guard-- > 0) { const Z = horde[horde.length - 1] === leader ? horde[horde.length - 2] : horde[horde.length - 1]; if (!Z) break; killZombie(Z, true); reserve = 0; } const lp = leader.g.position; while (horde.length < nw) { const a = rnd(0, 6.28), r = rnd(0.4, 1.8), Z = addZombie(lp.x + cos(a) * r, lp.z + sin(a) * r, OUTFITS[(Math.random() * 8) | 0]); collide(Z.g.position, 0.14); } }
function dbgDraw() { if (!dbgOn) { if (dbgC) { dbgC.style.display = 'none'; dbgP.style.display = 'none'; } return; }
  if (!dbgC) { dbgC = document.createElement('canvas'); dbgC.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40'; document.body.appendChild(dbgC); dbgP = document.createElement('div'); dbgP.style.cssText = 'position:fixed;left:6px;right:6px;top:118px;z-index:41;font:10px/1.35 monospace;color:#dfffd0;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none'; dbgTxt = document.createElement('div'); dbgP.appendChild(dbgTxt);
    const row = document.createElement('div'); row.style.cssText = 'pointer-events:auto;margin-top:3px'; for (const nw of [1, 10, 25, 50, 100, 150, 250, 500]) { const b = document.createElement('button'); b.textContent = nw; b.style.cssText = 'font:10px monospace;margin-right:3px;padding:2px 6px;background:#12240f;color:#dfffd0;border:1px solid #7dff3a;border-radius:4px'; b.onclick = () => setPop(nw); row.appendChild(b); } dbgP.appendChild(row); document.body.appendChild(dbgP); }
  dbgC.style.display = ''; dbgP.style.display = ''; if (dbgC.width !== innerWidth || dbgC.height !== innerHeight) { dbgC.width = innerWidth; dbgC.height = innerHeight; } const g = dbgC.getContext('2d'); g.clearRect(0, 0, dbgC.width, dbgC.height); if (!leader || !T) return; const lp = leader.g.position, q = { x: 0, z: 0 };
  if (navB) { g.fillStyle = 'rgba(255,70,70,0.4)'; for (let x = lp.x - 7; x <= lp.x + 7; x += NG) for (let z = lp.z - 7; z <= lp.z + 7; z += NG) { const c = navCell(x, z); if (c >= 0 && navB[c]) { q.x = navX0 + ((c % navW) + 0.5) * NG; q.z = navZ0 + (((c / navW) | 0) + 0.5) * NG; const sc = toScreen(q); g.fillRect(sc.x - 2, sc.y - 1, 4, 3); } } }
  const ring = (cx, cz, r, col) => { g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= 40; i++) { q.x = cx + cos(i / 40 * 6.283) * r; q.z = cz + sin(i / 40 * 6.283) * r; const sc = toScreen(q); if (i) g.lineTo(sc.x, sc.y); else g.moveTo(sc.x, sc.y); } g.stroke(); };
  ring(lp.x, lp.z, hordeLeash, '#3ae0ff'); ring(hordeMid.x, hordeMid.z, hordeR, '#4dff4d'); const cnt = {}; let stuck = 0;
  for (const Z of horde) { const st = Z.mode === 'rise' ? 'pose' : Z.st || 'follow', sc = toScreen(Z.g.position), col = ST_COL[st] || '#fff'; cnt[st] = (cnt[st] || 0) + 1; g.fillStyle = col; g.fillRect(sc.x - 2.5, sc.y - 2.5, 5, 5);
    if (st === 'hunt' || st === 'car' || st === 'siege' || st === 'regroup' || st === 'wander' || st === 'join') { q.x = Z.dtx; q.z = Z.dtz; const t = toScreen(q); g.strokeStyle = col; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(sc.x, sc.y); g.lineTo(t.x, t.y); g.stroke(); g.globalAlpha = 1; }
    if (Z.stuckL >= 1) { stuck++; g.strokeStyle = '#ff2020'; g.lineWidth = 2; g.beginPath(); g.arc(sc.x, sc.y, 7, 0, 6.283); g.stroke(); g.fillStyle = '#ff2020'; g.font = 'bold 11px monospace'; g.fillText('!' + Z.stuckL, sc.x + 8, sc.y - 6); } }
  g.font = '9px monospace'; for (const c of people) if (c.userData.hunters > 0 && c.userData.mode !== 'down') { const sc = toScreen(c.position); g.strokeStyle = '#ff4040'; g.lineWidth = 1; g.beginPath(); g.arc(sc.x, sc.y, 6, 0, 6.283); g.stroke(); g.fillStyle = '#ffb0b0'; g.fillText(c.userData.hunters, sc.x + 7, sc.y + 3); }
  const ms = (k) => PF[k] ? (PF[k].s / PF[k].n).toFixed(1) + '/' + Math.round(PF[k].m) : '-';
  dbgTxt.innerHTML = 'POP ' + horde.length + (reserve ? ' +' + reserve + ' reserve' : '') + ' · Z' + ZLV + ' · people ' + people.length + ' · stuck ' + stuck + ' · freed ' + (stats.unstuck || 0) + ' · moved back ' + (stats.rescued || 0) + '<br>' + Object.keys(cnt).map((k) => '<span style="color:' + ST_COL[k] + '">' + k + ' ' + cnt[k] + '</span>').join(' · ') + '<br>ms avg/worst: horde ' + ms('horde') + ' · people ' + ms('people') + ' · draw ' + ms('render') + ' · way-finding flood ' + navMs.toFixed(1) + ' · worst frame ' + Math.round(pfWorst) + ' · long frames ' + pfSpike + ' · draw calls ' + renderer.info.render.calls; }
addEventListener('keydown', (e) => { if (e.key === 'F9') { dbgOn = !dbgOn; e.preventDefault(); } });
window.__hh = { blastTown, finish, waves, rebuilder, get bDone() { return bDone; }, get mode() { return MODE; }, get T() { return T; }, get cam() { return cam; }, houseAt: (i, d = 3.2, z = 0.5) => { const l = blds.filter((x) => !x.done && x.kind === 'house').sort((p, q) => hypot(p.cx - leader.g.position.x, p.cz - leader.g.position.z) - hypot(q.cx - leader.g.position.x, q.cz - leader.g.position.z)); const q = new THREE.Quaternion(), fr = (x) => { x.b.getWorldQuaternion(q); return V3(0, 0, 1).applyQuaternion(q); }, l2 = l.filter((x) => { const f = fr(x); return f.x * isoDir.x + f.z * isoDir.z > 0.5; }), x = l2[i % l2.length]; if (!x) return 'none'; const f = fr(x); leader.g.position.set(x.cx + f.x * d, 0, x.cz + f.z * d); setZoom(z); return 'house ' + x.cx.toFixed(1) + ',' + x.cz.toFixed(1) + ' faces ' + f.x.toFixed(2) + ',' + f.z.toFixed(2) + ' parent ' + (x.b.parent && x.b.parent.type) + ' ex ' + (x.b.userData.extras || []).length; }, get xfx() { return XF; }, get cars() { return cars; }, get bossNow() { return boss; }, get armyNow() { return army; }, airNow: () => air, mut(k = 12) { for (let i = 0; i < k; i++) mutate(); return horde.filter((Z) => Z.mut).map((Z) => Z.mut).join(' '); }, wear(id) { redress(id); return horde.length; }, get horde() { return horde; }, shopAt: (i) => { const l = T.buildings.filter((x) => !x.done && x.obj === x.b && x.h > 3.4 && (x.b.userData.extras || []).length); const x = l[i % l.length]; leader.g.position.set(x.box.max.x + 0.5, 0, x.box.max.z + 0.5); return l.length + ' h' + x.h.toFixed(1) + ' ex' + x.b.userData.extras.length; }, fit: () => { const A = new THREE.Box3(), B = new THREE.Box3(); let shops = 0, ex = 0, off = 0, far = 0; const h = [0, 0, 0, 0, 0, 0], out = []; for (const x of T.buildings) { if (x.done || x.obj !== x.b) continue; const l = x.b.userData.extras || []; if (!l.length) continue; shops++; A.setFromObject(x.obj); for (const m of l) { if (!m.parent || m.userData.gone) continue; B.setFromObject(m); if (B.isEmpty()) continue; ex++; const gap = max(B.min.x - A.max.x, A.min.x - B.max.x, B.min.z - A.max.z, A.min.z - B.max.z), over = max(A.min.x - B.min.x, B.max.x - A.max.x, A.min.z - B.min.z, B.max.z - A.max.z); h[min(5, max(0, floor(over / 0.2)))]++; if (gap > 0.03) { off++; if (out.length < 6) out.push('gap ' + gap.toFixed(2) + ' over ' + over.toFixed(2) + ' ' + (m.userData.merged ? 'merged' : 'single') + ' at ' + x.pos.x.toFixed(1) + ',' + x.pos.z.toFixed(1) + ' h' + x.h.toFixed(1)); } if (over > 0.9) far++; } } return JSON.stringify({ shops, ex, detached: off, far, overBy0_2: h, out }); }, ghosts: (k) => { if (k) { let c = 0; for (const x of blds) if (!x.done && x.obj === x.b && (x.b.userData.extras || []).length && c < k) { crumble(x); c++; } return c; } let shops = 0, left = 0; const out = []; for (const x of T.buildings) if (x.done && x.obj === x.b) { shops++; for (const m of x.b.userData.extras || []) { let vis = !!m.parent; for (let o = m; o && vis; o = o.parent) if (!o.visible) vis = false; if (vis) { left++; if (out.length < 6) out.push((m.userData.merged ? 'merged' : 'single') + ' ' + (m.parent.isChunk ? 'chunk' : m.parent === T.city.group ? 'cg' : 'other') + ' sameChunkAsWall:' + (m.parent === x.obj.parent) + ' gone:' + !!m.userData.gone); } } } return JSON.stringify({ shops, left, out }); }, veh: (k) => { if (k) { for (let i = 0; i < k; i++) army.spawn('tank'); const t0 = army.tanks[0]; for (const t of army.tanks) { t.g.position.copy(t0.g.position); t.cell = t0.cell; t.path = []; t.repath = 0; } return army.tanks.length; } let md = 99; for (let i = 0; i < vehB.length; i += 2) for (let j = i + 2; j < vehB.length; j += 2) md = min(md, hypot(vehB[i].x - vehB[j].x, vehB[i].z - vehB[j].z)); return JSON.stringify({ veh: vehB.length / 2, tanks: armyOn ? army.tanks.length : -1, minGap: +md.toFixed(2), boss: boss ? boss.def.k + ' ' + (boss.done ? 'down' : (boss.zhp / boss.maxHp).toFixed(2)) : 'none', n: horde.length }); }, debug: (on) => { dbgOn = on !== false; }, pop: (nw) => { setPop(nw); return horde.length; }, zoom: (z) => { setZoom(z); return zoom; }, states: () => { const c = {}; let stuck = 0, far = 0; const lp = leader.g.position; for (const Z of horde) { c[Z.st] = (c[Z.st] || 0) + 1; if (Z.stuckL >= 2) stuck++; if (hypot(Z.g.position.x - lp.x, Z.g.position.z - lp.z) > hordeLeash + 3) far++; } return JSON.stringify({ c, stuck, far, freed: stats.unstuck || 0, moved: stats.rescued || 0, navMs: +navMs.toFixed(2) }); },
  gaps2: () => { const ob = T.city.obstacles.filter((o) => o.hw > 0.45 && o.hd > 0.45), h = [0, 0, 0, 0, 0, 0]; let touch = 0; for (let i = 0; i < ob.length; i++) for (let j = i + 1; j < ob.length; j++) { const a = ob[i], b = ob[j], gx = abs(a.x - b.x) - a.hw - b.hw, gz = abs(a.z - b.z) - a.hd - b.hd; let gp = -9; if (gz < -0.3 && gx < 1.2) gp = gx; else if (gx < -0.3 && gz < 1.2) gp = gz; if (gp === -9) continue; if (gp <= 0.01) touch++; else h[min(5, floor(gp / 0.1))]++; } let pad = 0, pn = 0, sm = []; for (const b of blds) { const o = T.city.obstacles.find((q) => abs(q.x - b.pos.x) < 0.3 && abs(q.z - b.pos.z) < 0.3); if (o) { pad += o.hw - b.w / 2; pn++; if (sm.length < 4) sm.push([+o.hw.toFixed(2), +(b.w / 2).toFixed(2), +o.hd.toFixed(2), +(b.d / 2).toFixed(2)].join('/')); } } return JSON.stringify({ touch, binsBy0_1: h, padAvg: +(pad / (pn || 1)).toFixed(3), pn, sm, cell: CELL }); },
  gaps: () => { const ob = T.city.obstacles.filter((o) => o.hw > 0.45 && o.hd > 0.45), h = { slit: 0, tight: 0, ok: 0 }; for (let i = 0; i < ob.length; i++) for (let j = i + 1; j < ob.length; j++) { const a = ob[i], b = ob[j], gx = abs(a.x - b.x) - a.hw - b.hw, gz = abs(a.z - b.z) - a.hd - b.hd; let gp = -1; if (gx > 0.01 && gz < -0.3) gp = gx; else if (gz > 0.01 && gx < -0.3) gp = gz; if (gp > 0 && gp < 1.2) { if (gp < 0.5) h.slit++; else if (gp < 0.8) h.tight++; else h.ok++; } } return JSON.stringify({ obstacles: T.city.obstacles.length, big: ob.length, ...h }); }, prof: () => { const o = { frames: pfFrames, spikes: pfSpike, worst: Math.round(pfWorst), n: horde.length, people: people.length, calls: renderer.info.render.calls }; for (const k in PF) { o[k] = +(PF[k].s / PF[k].n).toFixed(2) + '/' + Math.round(PF[k].m); delete PF[k]; } pfFrames = pfSpike = pfWorst = 0; return JSON.stringify(o); }, carCheck: () => { const out = []; for (const k of Object.keys(CAR_SKINS)) { const sk = CAR_SKINS[k], g = makeCar(sk.color, sk); g.updateMatrixWorld(true); const b1 = new THREE.Box3().setFromObject(g); let n1 = 0; g.traverse((m) => { if (m.isMesh) n1++; }); mergeParts(g); g.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(g); let n2 = 0; g.traverse((m) => { if (m.isMesh) n2++; }); const d = Math.max(b1.min.distanceTo(b2.min), b1.max.distanceTo(b2.max)); out.push(k + ' ' + n1 + '>' + n2 + (d > 0.01 ? ' MOVED ' + d.toFixed(2) : '')); } return out.join(', '); }, doors: () => { const out = []; let n = 0, small = 0; for (const [x, l] of doorRec) { if (x.done) continue; const d = l.map(([m, a, b, c]) => { const e = m.matrixWorld.elements; return [e[12] - a, e[13] - b, e[14] - c]; }), w = d[0]; for (let i = 1; i < d.length; i++) { const r = hypot(d[i][0] - w[0], d[i][1] - w[1], d[i][2] - w[2]); if (r > 0.08) { n++; if (out.length < 8) out.push([x.kind, x.freed ? 'freed' : 'baked', x === siege ? 'siege' : '', 'par:' + (l[i][0].parent ? (l[i][0].parent.isChunk ? 'chunk' : 'cg') : 'none'), d[i].map((v) => +v.toFixed(2)).join('/'), 'wall ' + w.map((v) => +v.toFixed(2)).join('/')].join(' ')); } else if (r > 0.004) small++; } } return JSON.stringify({ n, small, out }); }, start: (lv) => { if (lv) level = lv; start(); }, bot: (on) => { bot = !!on; }, add: (n = 1) => { const lp = leader.g.position; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), r = rnd(0.4, 1.6), Z = addZombie(lp.x + cos(a) * r, lp.z + sin(a) * r, OUTFITS[(Math.random() * 8) | 0], true); collide(Z.g.position, 0.14); } },
  kill: () => { if (leader) killZombie(leader); }, info: () => ({ state, n: horde.length, z: zLevel(horde.length), people: people.length, cops: copsAlive(), score, t: round(tLeft), played: round(played), pois: poisDone() + '/' + poiGoal(), siege: siege ? siege.kind + ' ' + round(siege.zhp) : null, stats, lead: leader ? [round(leader.g.position.x * 10) / 10, round(leader.g.position.z * 10) / 10] : null, heights: blds.reduce((a, b) => { a[b.kind] = (a[b.kind] || 0) + 1; return a; }, {}) }),
  get horde() { return horde; }, redress, get reserve() { return reserve; }, get leader() { return leader; }, go: (x, z) => { goTo(x, z); }, win: () => finish('win'), cops: () => { copT = 0; stats.copsCame = 1; }, mutate: (k) => { if (k) { const Z = horde.find((q) => !q.mut && q !== leader); if (Z) dress(Z, k); } else mutate(); }, pow: (k) => startPower(POW.find((q) => q[0] === k) || POW[0]), gasAt: (r = 2.4, life = 2.6, o = {}) => { const p = leader.g.position; zone('gas', p.x + 2.5, p.z, r, life, o); return zones.length; }, abil: (i) => { topZ = 5; ABIL[i].t = 0; haltT = 0; doAbility(i); }, pick: (k) => addPick(k), army: () => { topZ = max(topZ, 4); played = max(played, 31); }, boss: (lv) => spawnBoss(lv || level), air: (k) => (k === 'heli' ? startHeli() : startBomber()), poi: (k) => { const P = pois[k || poiOrder[0]]; if (P && !P.done) wreckPoi(P.solid); return Object.keys(pois); }, nuke: () => goNuke(leader.g.position), bossKill: () => { if (boss && !boss.done) bossDown(boss); }, muts: MUT_KEYS, pows: POW.map((q) => q[0]) };
{ const raw = window.__hh; window.__hh = new Proxy(raw, { get(o, k) { ACH.taint(); return Reflect.get(o, k); } }); } /* (a page the test kit drives never earns an achievement: hordeX/ach.js) */
/* away from the game (alt-tab, another app, the phone locked): the round pauses; the radio plays on (Dec 13 2026, Sean) */
onAway(() => { if (state === 'play') togglePause(); });
