// BLOB UNLEASHED!: a Tornado Time! bonus game. You are a living mass of wet black liquid. It plays like Beam 'Em Up!, but
// instead of beaming people up you EAT them: everyone (and every car, soldier and small building) you swallow makes you
// bigger and heals you. Drag to crawl, tap to lash a tendril at whatever is there (it grabs people and cars, smashes
// buildings, swats the army), flick or press POUNCE to leap. Small buildings are swallowed whole; big ones are smashed
// while you press against them. The big targets need a big enough blob (S2 to S5). The army is Beam 'Em Up!'s own
// (../ufo/army.js), the town is its town (../ufo/town.js); the creature is blob.js.
import * as THREE from 'three';
import { camFx } from '../camfx/index.js';
import { onAway } from '../away.js';
import { toWorld, CELL } from '../city.js';
import { makeCharacter, animateWalk } from '../poster/characters.js';
import { makeCar } from '../car.js';
import { createTwisters } from '../tornado.js';
import { createFires } from '../fire.js';
import { nukeBlast } from '../nuke.js';
import { unlockAudio, soundToggle, setMusicDuck, setSfxPaused, skipSongBtn, sfx as gs, stopMusic, playSongs, gameMusic, SONGS_ALL, soundsMenu, isMuted, firstSong } from '../audio.js';
import { eraFolkSkin, skinnedCarArgs, addCoins, getOwned, getEquipped, equip, grantSkin, pauseSkinRow } from '../skins.js';
import { forceSeason, seasonChoice, seasonPicker } from '../season.js';
import { eraPicker, eraSky } from '../era.js';
import { showPrizes } from '../prizes.js';
import { stampVersion } from '../version.js';
import { initFullscreen } from '../fullscreen.js';
import { showHowTo, clearTips } from '../howto.js';
import { MODE, funInit, roundLost, diffPicker, roundK, starTag, awardStars, comboHud, bossBar, buzz, dailyLevel, dailyWon, streakLevel, streakEnd, streakLine, makeWaves, endlessOver } from '../fun.js';
import { makeRebuilder } from '../rebuild.js';
import { markWon, levelKey, bestKey, quickLevel, saveLast } from '../progress.js';
import { playerButton } from '../player.js';
import { radioButton } from '../radioBox.js';
import { frameGate, graphicsBtn, isLite } from '../lite.js';
import { autoResolution, setBakedGlow, mergeParts } from '../perf.js';
import { createPoiFx } from '../ally/poiFx.js';
import { buildTown, POI } from '../ufo/town.js';
import { paintMiniMap } from '../town/index.js';
import { createArmy } from '../ufo/army.js';
import { endCard, endClear } from '../endFx.js';
import { endingArm } from '../cine/ending.js';
import { sweeper } from '../sweep.js';
import { goalBtn } from '../goalBtn.js';
import { createBlob, STAGES, stageOf, rToMass } from './blob.js';
import { BLOB_SKINS, BLOB_KEYS } from './skins.js';
import { createFoes } from './foes.js';
import { createTraffic, laneOff, wreck, wreckTick } from '../vehicleHits.js';
import { slide, turnRound, roadsOf, optsOf, driveList } from '../town/drive.js';
import { skyKnock, blastTop } from '../skyCars.js';
import { unlock as bUnlock, sfx as bs, soundOn as bSound, growl, thump } from './sound.js';

const $ = (id) => document.getElementById(id), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
const { min, max, hypot, sin, cos, atan2, abs, round, floor } = Math;
const canvas = $('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
const CF = camFx(renderer); /* the camera and the cinematic effects (camfx) */
renderer.debug.checkShaderErrors = false; renderer.localClippingEnabled = true; const perfTick = autoResolution(renderer, 1.6);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x16302f); scene.fog = new THREE.Fog(0x16302f, 60, 120);
const SWEEP = sweeper(scene); /* (frees what each round takes out of the scene: see sweep.js) */
const hemi = new THREE.HemisphereLight(0xb8e0d8, 0x2a4448, 1.7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xd0e8ff, 0.9); sun.position.set(-6, 10, 8); scene.add(sun);
eraSky(scene, hemi, sun); /* the Stone Age's warmer light, Mars's dusk (no other era changes) */
const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 440), CAM_D = 120, YAW = Math.PI / 4, ELEV = 0.72;
const isoDir = V3(sin(YAW) * cos(ELEV), sin(ELEV), cos(YAW) * cos(ELEV)).normalize();
const fx = createFires(scene), twisters = createTwisters(scene); twisters.setFx(fx);
let shake = 0, flashT = 0, hurtK = 0; const jolt = (v) => { shake = max(shake, v); buzz(v); }; funInit('bl');
const overlay = (css) => { const e = document.createElement('div'); e.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none;z-index:5;' + css; document.body.appendChild(e); return e; };
const flashEl = overlay('background:#dfeaff'), hurtEl = overlay('box-shadow:inset 0 0 60px 10px #ff2a2a');
stampVersion($('taStart'));
const disposeTree = (root) => { if (root) root.traverse((m) => { if (m.geometry && !m.isSprite) m.geometry.dispose(); for (const mt of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) { if (mt.map && mt.map.isCanvasTexture) mt.map.dispose(); mt.dispose(); } }); };

// ---------- tuning ----------
// six towns, each bigger. eat: people (cars and soldiers count) to swallow. goal: % of the town to wreck. time: seconds
const LEVELS = [
  { name: 'Small Town', size: 21, time: 180, eat: 70, goal: 42, pois: 5 },
  { name: 'Suburbs', size: 27, time: 200, eat: 82, goal: 37, pois: 6 },
  { name: 'Downtown', size: 33, time: 225, eat: 100, goal: 32, pois: 7 },
  { name: 'Metro', size: 39, time: 250, eat: 118, goal: 27, pois: 8 },
  { name: 'Megacity', size: 47, time: 295, eat: 138, goal: 23, pois: 10 },
  { name: 'The Sprawl', size: 57, time: 345, eat: 156, goal: 20, pois: 10 },
];
let level = 1; const L = () => LEVELS[level - 1];
let noSave = false, memOpen = 0;
const unlocked = () => { let n = 1; try { n = +localStorage.getItem(levelKey('bl')) || 1; } catch { n = 1; } return max(1, min(LEVELS.length, max(n, memOpen))); };
// what a meal is worth: [mass it adds, health it gives back, points]
const FOOD = { person: [1.1, 2.3, 30], car: [4, 6, 80], building: [0, 2.5, 0], soldier: [1.1, 2.5, 0], tank: [6, 7, 0], gunship: [5, 6, 0], jet: [5, 8, 0], launcher: [5, 6, 0], poi: [12, 25, 0], burner: [1.3, 3, 60], chem: [1.3, 3, 60], sonic: [5, 7, 220], cryo: [5, 7, 220], drone: [1, 2, 80], rival: [6, 12, 400], boss: [14, 40, 1500], boss2: [20, 60, 5000] };
const HURT_K = 0.95, HURT_LV = [0.8, 0.7, 0.65, 0.6, 0.6, 0.6], ARMY_CALM = 2, MASS_MAX = rToMass(4); /* the army's hits, scaled: the blob swats most of what comes near, so what does land counts for more. MASS_MAX: as big as it gets */
const START_M = 3.2, NUKE_R = 20;

// ---------- world ----------
let T = null, blds = [], solids = [], pois = {}, poiOrder = [], people = [], cars = [], totalB = 1, bDone = 0, basePeople = 60;
const OUTFITS = ['worker', 'pink', 'plaid', 'hivis', 'suit', 'hoodie', 'punk', 'vest'];
/* townsfolk: the Stone Age and Mars dress their own (every other era: the game's own mix) */
const eraFolkOpts = () => { const es = eraFolkSkin(); return es ? { skin: es, look: Math.random() } : { look: Math.random() }; };
function addPerson(x, z, kind) { const c = kind === 'zombie' ? makeCharacter(['worker', 'suit', 'hoodie', 'plaid'][(Math.random() * 4) | 0], { zombie: true }) : kind === 'convict' ? makeCharacter('worker', { skin: { outfit: { shirt: 0xff7a1a, pants: 0xff7a1a, tie: null } } }) : makeCharacter(OUTFITS[(Math.random() * 8) | 0], eraFolkOpts());
  c.scale.setScalar(0.25); c.position.set(x, 0, z); c.rotation.y = rnd(0, 6.28); Object.assign(c.userData, { goal: null, wait: rnd(0, 3), caught: false, stun: 0 }); scene.add(c); people.push(c); return c; }
const roadW = (c) => toWorld(c[0], c[1], T.cols, T.rows);
const isRoad = (cx, cy) => cx > 0 && cy > 0 && cx < T.cols - 1 && cy < T.rows - 1 && roadsOf(T.maze)[cy][cx] === false; /* (cars: only real roads when the town marks them, maze.drive) */
function addCar(minD = 8) { const RD = driveList(T.maze, T.roads); for (let k = 0; k < 30; k++) { const c = RD[(Math.random() * RD.length) | 0], w = roadW(c); if (hypot(w.x - blob.G.c.x, w.z - blob.G.c.z) < minD) continue;
    const g = makeCar(...skinnedCarArgs([0xc23b3b, 0x4f8fd6, 0xe8d54a, 0xd8dde0, 0x3a8a5a][(Math.random() * 5) | 0])); mergeParts(g); g.scale.setScalar(0.8); g.position.set(w.x, 0, w.z); scene.add(g); cars.push({ g, at: c.slice(), to: c.slice(), k: 1, prev: null, caught: false }); return; } }
function buildWorld() {
  if (T) { scene.remove(T.city.group); twisters.clear(); fx.clear(); poiFx.clear(); for (const p of people) { scene.remove(p); disposeTree(p); } for (const o of cars) { scene.remove(o.g); disposeTree(o.g); } disposeTree(T.city.group); }
  army.clear(); for (const b of blasts) b.remove(); blasts.length = 0;
  forceSeason(seasonChoice() !== 'random' ? seasonChoice() : level >= 5 ? 'none' : ['none', 'halloween', 'christmas', 'july4'][(Math.random() * 4) | 0]);
  T = buildTown(scene, { size: L().size, pois: L().pois, nuclear: level >= 3, hemi, sun, level }); if (eraSky(scene, hemi, sun)) T.city.season.light(hemi, sun, scene); twisters.setBounds(T.lim); pois = T.pois; blob.ooze.reset(T.lim); dryOoze(); /* a clean street: the ooze trail starts again */
  blds = T.buildings.filter((b) => b.h > 0.2); totalB = blds.length || 1; bDone = 0;
  for (const b of blds) { b.w = b.box.max.x - b.box.min.x; b.d = b.box.max.z - b.box.min.z; b.cx = (b.box.min.x + b.box.max.x) / 2; b.cz = (b.box.min.z + b.box.max.z) / 2; b.burnT = null; }
  solids = blds.slice();
  for (const k in pois) { const P = pois[k], box = new THREE.Box3(); for (const hz of P.hz) for (const p of hz.parts || []) box.expandByObject(p); if (box.isEmpty() || box.getSize(V3()).length() > 40) box.setFromCenterAndSize(P.center.clone().setY(1.2), V3(3, 2.4, 3)); P.box = box; const s = box.getSize(V3());
    P.solid = { poi: k, P, box, h: s.y, w: s.x, d: s.z, cx: (box.min.x + box.max.x) / 2, cz: (box.min.z + box.max.z) / 2, done: false }; solids.push(P.solid); }
  people = []; cars = []; traffic.clear(); const rng = T.rng, big = T.cols / 21, groups = min(64, round(26 * Math.pow(big, 1.15)));
  for (let g = 0; g < groups; g++) { const w = roadW(T.roads[(rng() * T.roads.length) | 0]); if (hypot(w.x, w.z) < 4) continue; for (let i = 0, n = 2 + ((rng() * 3) | 0); i < n; i++) addPerson(w.x + (rng() - 0.5) * 1.6, w.z + (rng() - 0.5) * 1.6); }
  basePeople = people.length; blob.teleport(0, 0); for (let i = 0; i < 6 + 2 * (level - 1); i++) addCar(5);
}
const obsNear = (x, z, r) => T.city.obstacles.filter((o) => abs(o.x - x) < o.hw + r + 0.5 && abs(o.z - z) < o.hd + r + 0.5);
function collide(p, r) { for (const o of obsNear(p.x, p.z, r)) { const dx = p.x - o.x, dz = p.z - o.z; if (abs(dx) > o.hw + r || abs(dz) > o.hd + r) continue; const qx = o.hw + r - abs(dx), qz = o.hd + r - abs(dz); if (qx < qz) p.x += Math.sign(dx || 1) * qx; else p.z += Math.sign(dz || 1) * qz; }
  p.x = max(-T.lim.x - 1, min(T.lim.x + 1, p.x)); p.z = max(-T.lim.z - 1, min(T.lim.z + 1, p.z)); }
const dropObstacle = (p) => { if (!p) return; const i = T.city.obstacles.findIndex((o) => !o.water && !o.edge && abs(o.x - p.x) < 0.3 && abs(o.z - p.z) < 0.3); if (i >= 0) T.city.obstacles.splice(i, 1); };
/* a designed town's water (src/town/water.js). The blob crosses rivers and the sea (it is goo: it swims), stirring a wake as it goes; its ooze stain is not
   painted on the water (the water would wash it off), and anything that lands in it throws up a splash */
const wet = (x, z) => !!(T && T.water && T.water.over(x, z)), wsplash = (x, z, size) => !!(T && T.water && T.water.splash(x, z, size));
let oozeStamp = null; function dryOoze() { const oz = blob.ooze; if (!oz || !oz.stamp) return; if (!oozeStamp) oozeStamp = oz.stamp; oz.stamp = (x, z, r) => { if (wet(x, z)) return; oozeStamp(x, z, r); }; }
/* how far a point is from a building, as the old centre distance reads: a big building (userData.foot) is measured to its walls, plus the old half width (1.15) */
const bDist = (x, px, pz) => (x.foot ? hypot(max(0, abs(px - x.pos.x) - x.foot.hw), max(0, abs(pz - x.pos.z) - x.foot.hd)) + 1.15 : hypot(x.pos.x - px, x.pos.z - pz));
function updatePeople(dt) { const c = blob.G.c, R = blob.R, scare = 3.2 + 1.8 * R, run = stink ? 1.2 : 2.3;
  for (const p of people) { const u = p.userData; if (u.caught || u.stun > played) continue; const dx = p.position.x - c.x, dz = p.position.z - c.z, d = hypot(dx, dz); let vx = 0, vz = 0;
    if (d < scare) { vx = dx / (d || 1) * run; vz = dz / (d || 1) * run; u.goal = null; }
    else if (u.wait > 0) u.wait -= dt; else { if (!u.goal) { const w = roadW(T.roads[(Math.random() * T.roads.length) | 0]); if (hypot(w.x - p.position.x, w.z - p.position.z) < 12) u.goal = V3(w.x + rnd(-1, 1), 0, w.z + rnd(-1, 1)); }
      if (u.goal) { const gx = u.goal.x - p.position.x, gz = u.goal.z - p.position.z, gd = hypot(gx, gz); if (gd < 0.4) { u.goal = null; u.wait = rnd(1, 4); } else { vx = gx / gd * 0.8; vz = gz / gd * 0.8; } } }
    p.position.x += vx * dt; p.position.z += vz * dt; collide(p.position, 0.15); const sp = hypot(vx, vz); if (sp > 0.05) { let dr = atan2(vx, vz) - p.rotation.y; dr = atan2(sin(dr), cos(dr)); p.rotation.y += dr * min(1, dt * 10); } animateWalk(p, dt, sp / 1.6); } }
const traffic = createTraffic(), LO = { x: 0, z: 0 }; /* cars and tanks don't drive through each other (vehicleHits.js) */
/* a car entering a street cell picks its next one: any road but the one it came from (back the way it came at a dead end); running from the blob (pkFast), the one farthest from it */
let pkFast = false, pkC = null;
function carNext(o) { const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [o.at[0] + x, o.at[1] + y]).filter(([x, y]) => isRoad(x, y) && !(o.prev && x === o.prev[0] && y === o.prev[1]));
  let nx = opts.length ? opts[(Math.random() * opts.length) | 0] : o.prev || o.at; if (pkFast && opts.length > 1) { let bd = -1; for (const q of opts) { const w = roadW(q), dd = hypot(w.x - pkC.x, w.z - pkC.z); if (dd > bd) { bd = dd; nx = q; } } } return nx.slice(); }
function updateCars(dt) { const c = blob.G.c, R = blob.R;
  for (const o of cars) { if (o.caught) continue; if (o.wrecked) { wreckTick(o, dt, fx); continue; } /* crashed: it stays where it is, smoking */ const d = hypot(o.g.position.x - c.x, o.g.position.z - c.z), fast = d < 5 + 2 * R;
    if (o.tq && o.tq.reroute && o.k < 1) { o.tq.reroute = false; turnRound(o, isRoad); } /* stuck behind something: turn round */
    if (traffic.hold(o, o.g.position, o.g.rotation.y, 0.75, 0.36, dt, fast)) continue; /* waits behind whatever is in front; running from the blob, it doesn't */
    pkFast = fast; pkC = c; slide(o, dt * (fast ? 4.2 : 2.4), dt, optsOf(T.maze, T.cols, T.rows), carNext); /* on smooth lines through the cells, round the corners in its lane (src/town/drive.js) */ }
  /* nothing drives through anything else: traffic, the army's tanks and the parked cars (a car running flat out into something crashes) */
  const L = []; for (const o of cars) if (!o.caught) L.push({ o, p: o.g.position, yaw: o.g.rotation.y, hl: 0.75, hw: 0.36, m: 1, fast: hypot(o.g.position.x - c.x, o.g.position.z - c.z) < 5 + 2 * R, wreck: !!o.wrecked });
  for (const q of army.tanks) if (q.g) L.push({ o: q, p: q.g.position, yaw: q.g.rotation.y, hl: q.boss ? 1.5 : 1.0, hw: q.boss ? 0.9 : 0.6, m: 4 });
  for (const k of (T.city.cars || [])) if (k.userData.worldPos && k.parent) L.push({ o: k, p: k.userData.worldPos(), yaw: k.rotation.y, hl: 0.85, hw: 0.42, m: 0 });
  traffic.step(L, dt, (o) => { if (cars.includes(o)) wreck(o, fx, gs); }); }

// ---------- screen helpers, score, popups, banners, timers ----------
const toScreen = (p, y = 0) => { const v = V3(p.x, y, p.z).project(CF.view(cam)); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, on: abs(v.x) < 0.86 && v.y > -0.8 && v.y < 0.62 && v.z < 1 }; };
let score = 0, chain = 0, lastHit = -9, tLeft = 150, played = 0, clock = 0, abd = 0, stats = {}, roundId = 0, state = 'start', outro = null, RK = { time: 1, foe: 1, hurt: 1, coins: 1, tag: '' };
const mult = () => min(5, 1 + floor(chain / 4));
function award(base, pos, label, quiet) { if (!base) return 0; if (played - lastHit < 2.5) chain++; else chain = 0; lastHit = played; if (!quiet) gs.coin(chain); const pts = round(base * mult()); score += pts; if (!quiet) popup(pos, '+' + pts + (label ? ' ' + label : ''), mult() > 1 ? '#ff9a3a' : '#ffe27a'); return pts; }
const pops = []; for (let i = 0; i < 20; i++) { const el = document.createElement('div'); el.className = 'pop'; el.style.display = 'none'; document.body.appendChild(el); pops.push({ el, t: 0, p: V3() }); }
let popI = 0;
function popup(pos, text, color) { const o = pops[popI++ % pops.length]; o.t = 1; o.p.set(pos.x, (pos.y || 0) + 1.5, pos.z); o.el.textContent = text; o.el.style.color = color; o.el.style.display = 'block'; }
function updatePops(dt) { for (const o of pops) { if (o.t <= 0) continue; o.t -= dt * 0.9; o.p.y += dt * 1.6; const v = o.p.clone().project(CF.view(cam)); o.el.style.transform = 'translate(' + ((v.x * 0.5 + 0.5) * innerWidth) + 'px,' + ((-v.y * 0.5 + 0.5) * innerHeight) + 'px) translate(-50%,-50%)'; o.el.style.opacity = min(1, o.t * 2); if (o.t <= 0) o.el.style.display = 'none'; } }
let bannerT = 0; function banner(text, secs) { $('taBanner').textContent = text; $('taBanner').style.opacity = 1; bannerT = secs || 2.2; }
let statusT = 0; function status(text) { statusT = 0.4; const el = $('taFoe'); if (el._t !== text) { el._t = text; el.textContent = text; } }
const timers = []; function after(t, fn) { timers.push({ at: clock + t, fn, rid: roundId }); }
function runTimers(dt) { clock += dt; for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= clock) { const t = timers[i]; timers.splice(i, 1); if (t.rid === roundId) t.fn(); } }
let hudH = 116; function measureHud() { const r = $('ta').querySelector('.top').getBoundingClientRect(); if (r.height) { hudH = round(r.bottom); document.body.style.setProperty('--hudH', hudH + 'px'); } }
addEventListener('resize', () => setTimeout(measureHud, 60));
function edgeArrow(el, pos, show) { const v = pos.clone().project(CF.view(cam)), off = abs(v.x) > 0.95 || abs(v.y) > 0.95 || v.z > 1; el.style.display = show && off ? 'block' : 'none'; if (!off || !show) return v;
  const W = innerWidth, H = innerHeight, a = atan2(v.y, v.x), k = 0.86 / max(abs(cos(a)), abs(sin(a))), x = max(26, min(W - 70, W / 2 + cos(a) * k * 0.5 * W)), y = max(hudH + 34, min(H - (x < 280 || x > W - 130 ? 190 : 80), H / 2 - sin(a) * k * 0.5 * H)); /* clear of the top bar, the mini map and buttons (bottom left) and POUNCE (bottom right) */
  el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'; const dir = el.firstElementChild; if (dir && dir.tagName === 'I') dir.style.transform = 'rotate(' + (-a) + 'rad)'; return v; }
const poiFx = createPoiFx(scene, fx, { jolt, popup: (...a) => popup(...a), flash: (v) => { flashT = max(flashT, v); },
  arcTargets: (c, r, n) => blds.filter((x) => !x.done).map((x) => [hypot(x.pos.x - c.x, x.pos.z - c.z), x]).filter((e) => e[0] < r && e[0] > 2).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, x]) => ({ pos: V3(x.pos.x, min(x.h, 6), x.pos.z), hit: () => { if (!x.done && Math.random() < 0.4) fx.ignite(V3(x.pos.x, 1, x.pos.z), 0.8, 4); } })) });

// ---------- what the creature can swallow, what stops it, what it flows round (blob.js asks these) ----------
const eatH = (R) => 1.3 * R, eatW = (R) => 2.2 * R;
const canEat = (b, R) => !b.poi && b.h <= eatH(R) && max(b.w, b.d) <= eatW(R) * (b.cells > 1 ? 2 : 1); /* (a big building of the designed towns: once the blob is half as wide as it, never a wall for good) */
const dist2 = (b, x, z) => hypot(max(b.box.min.x - x, 0, x - b.box.max.x), max(b.box.min.z - z, 0, z - b.box.max.z));
function eatBuilding(b) { b.done = true; bDone++; T.free(b.obj); const ex = b.obj === b.b ? (b.b.userData.extras || []).filter((m) => m.parent) : []; for (const m of ex) b.obj.attach(m); if (b.b.userData.edges) b.b.userData.edges.visible = false;
  gone(b); dropObstacle(b.pos); const wp = b.obj.getWorldPosition(V3()), off = V3(b.cx - wp.x, 0, b.cz - wp.z); blob.engulf(b.cx, b.cz, max(b.w, b.d), b.h); blob.swallow(b.obj, 'building', (1.5 + b.h * 1.5) * (b.cells || 1), { off, h: b.h }); fx.dust(V3(b.cx, 0.2, b.cz), 1 + b.h * 0.3);
  if (state === 'play') { award(b.pts, b.pos, 'SWALLOWED'); heal(FOOD.building[1]); stats.swallowed = (stats.swallowed || 0) + 1; spill(b.pos, 1); } jolt(0.25); }
/* ---------- dissolving: the goo climbs a building and takes its shape, then the building sinks away inside it ---------- */
const melts = [], toothGeo = new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0), toothMat = new THREE.MeshStandardMaterial({ color: 0xfff6dc, roughness: 0.3, emissive: 0x77705a }), lobeD = new THREE.Object3D(), tUp = new THREE.Vector3(0, 1, 0), tDir = new THREE.Vector3(); let pushHit = null, slipSide = 1;
const climbCap = (R) => 1.6 * R + 0.6, meltTop = (b) => b.h * (1 - (b.melt.sink || 0));
/* the goo wave: one skin of the blob's own goo pours out of the blob, up the near wall, over the roof and down the far side, then hugs the building as it sinks */
function gooWave(b0, c, small) { const bb = new THREE.Box3(), tb = new THREE.Box3(); if (b0.obj) b0.obj.updateWorldMatrix(true, true); if (b0.obj) b0.obj.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.visible && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.union(tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } });
  /* fit the real outline (eaves, roof, chimney), but never balloon far past the footprint */
  const ok = isFinite(bb.max.y) && bb.max.x > bb.min.x, fit = (lo, hi, c0, s0, cap) => { const a = max(lo, c0 - s0 / 2 - cap), z = min(hi, c0 + s0 / 2 + cap); return [min(a, c0 - s0 / 2), max(z, c0 + s0 / 2)]; }, X = ok ? fit(bb.min.x, bb.max.x, b0.cx, b0.w, 0.45) : [b0.cx - b0.w / 2, b0.cx + b0.w / 2], Z = ok ? fit(bb.min.z, bb.max.z, b0.cz, b0.d, 0.45) : [b0.cz - b0.d / 2, b0.cz + b0.d / 2];
  const b = { cx: (X[0] + X[1]) / 2, cz: (Z[0] + Z[1]) / 2, w: X[1] - X[0], d: Z[1] - Z[0], h: ok ? max(b0.h, min(bb.max.y, b0.h * 1.7 + 0.6)) : b0.h, raw: ok ? [bb.max.x - bb.min.x, bb.max.y, bb.max.z - bb.min.z] : 0 };
  const g = small ? new THREE.BoxGeometry(1, 1, 1, 4, 3, 4) : new THREE.BoxGeometry(1, 1, 1, 7, 6, 7), pa = g.attributes.position, n = pa.count, base = new Float32Array(n * 3), dl = new Float32Array(n), ox = c.x - b.cx, oz = c.z - b.cz; let lo = 1e9, hi = 0;
  for (let i = 0; i < n; i++) { const x = pa.getX(i) * b.w, y = (pa.getY(i) + 0.5) * b.h, z = pa.getZ(i) * b.d; base[i * 3] = x; base[i * 3 + 1] = y; base[i * 3 + 2] = z; const d = Math.hypot(x - ox, z - oz) + y * 0.7; dl[i] = d; lo = min(lo, d); hi = max(hi, d); }
  for (let i = 0; i < n; i++) dl[i] = (dl[i] - lo) / max(0.01, hi - lo); const im = new THREE.Mesh(g, blob.mc.material); im.frustumCulled = false; im.position.set(b.cx, 0, b.cz); scene.add(im);
  const teeth = new THREE.InstancedMesh(toothGeo, toothMat, 90); teeth.frustumCulled = false; teeth.position.copy(im.position); teeth.count = 0; scene.add(teeth);
  if (small) return { im, base, dl, n, teeth, box: b, pad: 0.07, tz: max(b.w, b.h) * 0.45, s: max(0.1, max(b.w, b.h) / 5) };
  return { im, base, dl, n, teeth, box: b, pad: 0.24, tz: 0, s: min(1.1, max(0.4, max(b.w, b.d, b.h) / 6)) }; }
function waveDraw(m, b0, rise, sink) { const W = m.wave, b = W.box, drop = b0.h * sink, g = m.coat.geometry, pa = g.attributes.position.array, na = g.attributes.normal.array, G = blob.G, t = played, k = sink > 0.85 ? 1 - (sink - 0.85) / 0.15 * 0.6 : 1, sx = G.c.x - b.cx, sz = G.c.z - b.cz, sy = G.y + 0.25 - m.coat.position.y, hw = b.w / 2, hd = b.d / 2, hh = b.h / 2; let nT = 0; m.coat.material = blob.mc.material;
  for (let i = 0, o = 0; i < W.n; i++, o += 3) { const bx = W.base[o], by = W.base[o + 1], bz = W.base[o + 2], a = min(1, max(0, (rise * 1.3 - W.dl[i]) / 0.3)), e = a * a * (3 - 2 * a), low = by < 0.01;
    let dx = (bx / hw) ** 3, dy = low ? 0 : ((by - hh) / hh) ** 3, dz = (bz / hd) ** 3; const cx = max(-1, min(1, bx / hw * 4)), cy = low ? 0 : max(-1, min(1, (by - hh) / hh * 4)), cz = max(-1, min(1, bz / hd * 4)), q = Math.hypot(dx, dy, dz) || 1; dx /= q; dy /= q; dz /= q;
    const off = W.pad + W.s * (0.12 + 0.2 * (sin(bx * 3.1 + t * 2.2) + sin(by * 2.9 + t * 1.7) + sin(bz * 3.3 - t * 1.4)) / 3 + 0.6 * sin(Math.PI * a)) * (low ? 1.9 : 1);
    pa[o] = sx + ((bx + cx * off) * k - sx) * e; pa[o + 1] = sy + (max(0.06, max(by * (1 - sink), by - drop) + cy * off) - sy) * e; pa[o + 2] = sz + ((bz + cz * off) * k - sz) * e; na[o] = dx; na[o + 1] = low ? 0.5 : dy; na[o + 2] = dz;
    /* the crest of the wave is a jaw: white fangs stand along the leading edge and bite forward over the building */
    if (a > 0.05 && a < 0.95 && !low && i % (W.tz ? 2 : 3) === 0 && nT < 90) { let hx = bx - sx, hz = bz - sz; const hl = Math.hypot(hx, hz) || 1, roof = dy > 0.9, tz = (W.tz || 0.32 + W.s * 0.8) * sin(Math.PI * a); hx /= hl; hz /= hl;
      tDir.set(hx * (roof ? 1 : 1 - Math.abs(dx)) + dx * 0.5, (roof ? 0 : 0.7) + dy * 0.5, hz * (roof ? 1 : 1 - Math.abs(dz)) + dz * 0.5).normalize(); lobeD.position.set(pa[o], pa[o + 1], pa[o + 2]); lobeD.quaternion.setFromUnitVectors(tUp, tDir); lobeD.scale.set(tz * 0.3, tz, tz * 0.3); lobeD.updateMatrix(); W.teeth.setMatrixAt(nT++, lobeD.matrix); } }
  W.teeth.count = nT; W.teeth.instanceMatrix.needsUpdate = true;
  g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; }
const gulps = [], GULP = { person: [0.4, 0.65], soldier: [0.4, 0.65], burner: [0.4, 0.65], chem: [0.4, 0.65], car: [1.2, 0.65], tank: [1.7, 0.95], sonic: [1.7, 1.1], cryo: [1.7, 1.1], drone: [0.7, 0.45], rival: [1, 0.8], boss: [2.2, 1.7], boss2: [3.2, 2.6] };
function waveFree(m) { scene.remove(m.coat); m.coat.geometry.dispose(); scene.remove(m.wave.teeth); m.wave.teeth.dispose(); }
function gulp(kind, x, z, y) { if (gulps.length > 14) return; const q = GULP[kind] || [1.5, 0.8], wave = gooWave({ cx: x, cz: z, w: q[0], d: q[0], h: q[1], obj: null }, blob.G.c, true); wave.im.position.y = wave.teeth.position.y = y > 1 ? y - q[1] / 2 : 0; gulps.push({ coat: wave.im, wave, b: { h: q[1] }, t: 0, rt: 0.2, st: 0.25, k: null }); }
function gulpPoi(k) { const S = pois[k].solid, wave = gooWave({ cx: S.cx, cz: S.cz, w: S.w, d: S.d, h: S.h, obj: null }, blob.G.c); gulps.push({ coat: wave.im, wave, b: { h: S.h }, t: 0, rt: 0.45, st: 0.4, k }); if (gs.sizzle) gs.sizzle(); }
function gulpTick(dt) { for (let i = gulps.length - 1; i >= 0; i--) { const m = gulps[i]; m.t += dt; const sink = min(1, max(0, (m.t - m.rt) / m.st)); if (sink > 0 && m.k != null) { const k = m.k; m.k = null; if (!pois[k].done) wreckPoi(k); } waveDraw(m, m.b, min(1, m.t / m.rt), sink); if (sink >= 1) { waveFree(m); gulps.splice(i, 1); } } }
/* a building too big to climb over is eaten from the bottom up: the goo makes a mouth all the way round its base, the lip climbs the walls with
   its fangs standing up, at the top the jaw clamps shut over the roof with the fangs biting inward, then the building collapses down into the goo */
function ringDraw(m, lvl, cl, col) { const W = m.wave, b = W.box, g = m.coat.geometry, pa = g.attributes.position.array, na = g.attributes.normal.array, t = played, hw = b.w / 2, hd = b.d / 2, hh = b.h / 2, top = b.h, sq = 1 - 0.9 * col; m.coat.material = blob.mc.material;
  for (let i = 0, o = 0; i < W.n; i++, o += 3) { const bx = W.base[o], by = W.base[o + 1], bz = W.base[o + 2], low = by < 0.01, isTop = by > top - 0.01;
    let dx = (bx / hw) ** 3, dy = low ? 0 : ((by - hh) / hh) ** 3, dz = (bz / hd) ** 3; const cx = max(-1, min(1, bx / hw * 4)), cy = low ? 0 : max(-1, min(1, (by - hh) / hh * 4)), cz = max(-1, min(1, bz / hd * 4)), q = Math.hypot(dx, dy, dz) || 1; dx /= q; dy /= q; dz /= q;
    const op = m.open || 0, lip = by >= min(lvl, top) - 0.01 ? 1 : Math.exp(-(min(lvl, top) - by) / 0.35), off = W.pad + W.s * (0.12 + 0.2 * (sin(bx * 3.1 + t * 2.2) + sin(by * 2.9 + t * 1.7) + sin(bz * 3.3 - t * 1.4)) / 3 + 0.55 * lip * (1 - cl)) * (low ? 1.9 : 1);
    let x = bx + cx * off, z = bz + cz * off, y = min(by, lvl);
    /* the roof: an open ring until the jaw shuts, then a lid of goo closing in from every side */
    if (isTop) { x += cx * op * (0.25 + 0.12 * max(b.w, b.d)); z += cz * op * (0.25 + 0.12 * max(b.w, b.d)); const e = max(abs(bx) / hw, abs(bz) / hd) || 1; x = (bx / e + cx * off) * (1 - cl) + x * cl; z = (bz / e + cz * off) * (1 - cl) + z * cl; y = lvl + off * cl; }
    pa[o] = x; pa[o + 1] = max(0.06, y * sq); pa[o + 2] = z; na[o] = dx; na[o + 1] = low ? 0.5 : dy; na[o + 2] = dz; }
  g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  /* the fangs: a ring of them on the lip, standing up as it climbs, turning inward and down as the jaw clamps */
  const o2 = W.pad + W.s * 0.45, ax = hw + o2, az = hd + o2, per = 4 * (ax + az), ts = min(1.5, 0.35 + 0.08 * max(b.w, b.d)) * (1 + 1.1 * max(m.open || 0, cl * (1 - col))) * (1 - col) * min(1, m.t / 0.15), N = min(90, max(14, Math.ceil(per / (ts * 0.5 + 0.01)))); let nT = 0;
  if (ts > 0.02) for (let k = 0; k < N; k++) { let u = (k + 0.5) / N * per, px, pz; if (u < 2 * ax) { px = -ax + u; pz = -az; } else if ((u -= 2 * ax) < 2 * az) { px = ax; pz = -az + u; } else if ((u -= 2 * az) < 2 * ax) { px = ax - u; pz = az; } else { u -= 2 * ax; px = -ax; pz = az - u; }
    const il = Math.hypot(px, pz) || 1, ix = -px / il, iz = -pz / il, sz = ts * (k % 2 ? 0.7 : 1);
    const fl = 1 + (m.open || 0) * (0.25 + 0.12 * max(b.w, b.d)) / max(ax, az); lobeD.position.set(px * fl * (1 - 0.3 * cl), (lvl + 0.05) * sq, pz * fl * (1 - 0.3 * cl)); tDir.set(ix * (0.25 - 0.45 * (m.open || 0) + 1.3 * cl), 1 - 1.6 * cl, iz * (0.25 - 0.45 * (m.open || 0) + 1.3 * cl)).normalize(); lobeD.quaternion.setFromUnitVectors(tUp, tDir); lobeD.scale.set(sz * 0.3, sz, sz * 0.3); lobeD.updateMatrix(); W.teeth.setMatrixAt(nT++, lobeD.matrix); }
  W.teeth.count = nT; W.teeth.instanceMatrix.needsUpdate = true; }
function startMelt(b, touch) { if (b.melt || b.done || b.poi) return; if (overOk(b)) { startOver(b, null, !!touch && overLead()); return; } T.free(b.obj); const ex = b.obj === b.b ? (b.b.userData.extras || []).filter((m) => m.parent) : []; for (const m of ex) b.obj.attach(m); if (b.b.userData.edges) b.b.userData.edges.visible = false; gone(b); dropObstacle(b.pos);
  const wave = gooWave(b, blob.G.c), coat = wave.im, eat = canEat(b, blob.R); const rt = (0.35 + 0.04 * b.h) * (b.cells > 1 ? Math.sqrt(b.cells) : 1); b.melt = { t: 0, rt, dur: rt + 0.62 + 0.4 + 0.02 * b.h, coat, wave, y0: b.obj.position.y, sy: b.obj.scale.y, x0: b.obj.position.x, fxT: 0, eat, sink: 0, cue: 0 }; melts.push(b); if (gs.sizzle) gs.sizzle(); }
function meltTick(dt) { const G = blob.G, c = G.c, R = blob.R; let want = 0; gulpTick(dt);
  for (let i = melts.length - 1; i >= 0; i--) { const b = melts[i], m = b.melt, dd = dist2(b, c.x, c.z), near = dd < R + 1.5;
    m.t += dt; /* once the goo is on a building it finishes the job, whether the blob stays or not */ const u = min(1, m.t / m.dur), rt = m.rt, rise = min(1, m.t / rt), op = smo((m.t - rt) / 0.2), cl = smo((m.t - rt - 0.3) / 0.13), sink = smo((m.t - rt - 0.62) / (m.dur - rt - 0.62)); m.sink = sink; m.open = op * (1 - cl);
    if (m.cue === 0 && op > 0) { m.cue = 0.5; bs('maw', { big: 3 }); growl(blob.R, 0.8); }
    if (m.cue === 0.5 && cl > 0.6) { m.cue = 1; bs('chomp'); bs('bite', { big: blob.R }); bs('smash'); bs('creak', { big: blob.R }); jolt(0.45); fx.sparks(V3(b.cx, b.h + 0.5, b.cz), 18, { c: [0xffffff, 0xd6ffb0, 0x6dff3a], speed: 4, up: 3, life: 0.55 }); } if (m.cue === 1 && sink > 0) { m.cue = 2; bs('smash'); fx.puff('smoke', V3(b.cx, 0.5, b.cz), 1 + b.h * 0.15); fx.dust(V3(b.cx, 0.2, b.cz), 1 + b.h * 0.3); }
    b.obj.scale.y = m.sy * max(0.02, 1 - sink); b.obj.position.x = m.x0 + (cl > 0 && sink < 1 ? 0.04 * sin(m.t * 57) : 0); const top = b.h * (1 - sink), ch = max(0.06, top * rise + 0.14);
    ringDraw(m, m.wave.box.h * (1 - (1 - rise) ** 2) + (0.35 * max(m.wave.box.w, m.wave.box.d) + 0.5) * m.open, cl, sink);
    if ((m.fxT -= dt) < 0 && (near || m.eat)) { m.fxT = 0.12; const p = V3(b.cx + (Math.random() - 0.5) * b.w, ch, b.cz + (Math.random() - 0.5) * b.d); fx.sparks(p, 3, { c: [0x9dff5a, 0xe8ffb0], speed: 2, up: 3, life: 0.5 }); if (Math.random() < 0.3) fx.puff('smoke', p, 0.6); }
    if (top <= climbCap(R) && dd < R * 0.6) want = max(want, max(top, m.wave.box.h - b.h * sink) * rise * (dd < 0.01 ? 1 : 1 - dd / (R * 0.6))); /* the blob sits on what it is dissolving and goes down with it */
    if (u >= 1) { scene.remove(m.coat); m.coat.geometry.dispose(); scene.remove(m.wave.teeth); m.wave.teeth.dispose(); if (b.obj.parent) b.obj.parent.remove(b.obj); b.melt = null; b.done = true; bDone++; bs('swallow'); melts.splice(i, 1); blob.splat(b.cx, b.cz, max(b.w, b.d) * 0.7, 0.8, 10); jolt(0.2);
      if (state === 'play') { award(b.pts, b.pos, 'DISSOLVED'); heal(FOOD.building[1]); stats.swallowed = (stats.swallowed || 0) + 1; spill(b.pos, m.eat ? 1 : 2); blob.setMass(G.m + (m.eat ? 1.1 + b.h * 1.1 : 0.75 + b.h * 0.4)); if (gs.gurgle) gs.gurgle(); } } }
  G.y += max(-8 * dt, min(6 * dt, want - G.y)); }
function meltClear() { for (const b of melts) { scene.remove(b.melt.coat); b.melt.coat.geometry.dispose(); scene.remove(b.melt.wave.teeth); b.melt.wave.teeth.dispose(); b.melt = null; } melts.length = 0; blob.G.y = 0; for (const m of gulps) waveFree(m); gulps.length = 0; spClear(); overClear(); }
/* ---------- the climb over: a building the blob can eat is not coated. The blob travels OVER it: its own goo is lent out along a path up the
   near wall, over the roof in a fanged crest and down the far side; the body thins while the wave is out; the house is crushed and cut away under
   the goo behind the crest; then the rest of the blob pulls through and reforms on the far side, facing the way it was going ---------- */
const overs = [], OD = { slow: 1, panel: null }, strandGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0), oUp = new THREE.Vector3(0, 1, 0), oA = new THREE.Vector3(), oB = new THREE.Vector3(), oC = new THREE.Vector3();
/* where along its path the front (head) and the back (tail) of each stream of goo are, by time (house size, medium blob: 1.5 s in all) */
const HEAD_K = [0, 0.15, 0.4, 0.52, 0.66, 0.8, 1.02, 1.18], TAIL_K = [0.4, 0.7, 0.84, 0.95, 1.05, 1.15, 1.3, 1.46], O_END = 1.55, O_EAT = 1.1;
const smo = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
function keyAt(K, t) { if (t <= K[0]) return 0; for (let i = 1; i < K.length; i++) if (t < K[i]) return (i - 1 + (t - K[i - 1]) / (K[i] - K[i - 1])) / (K.length - 1); return 1; }
const isTall = (b) => b.h > max(3.6, 1.4 * blob.R), overOk = (b) => !b.poi && !b.melt && !b.done && !isTall(b) && overs.length < 6, overLead = () => !overs.some((o) => o.drive) && !blob.G.pounce && blob.G.air < 0.3;
/* the real outline (eaves, roof peak, chimney), never far past the footprint */
function fitOf(b) { const bb = new THREE.Box3(), tb = new THREE.Box3(); b.obj.updateWorldMatrix(true, true); b.obj.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.visible && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.union(tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } });
  const ok = isFinite(bb.max.y) && bb.max.x > bb.min.x, cl = (v, lo, hi) => min(hi, max(lo, v));
  return ok ? { x0: cl(bb.min.x, b.box.min.x - 0.45, b.box.min.x), x1: cl(bb.max.x, b.box.max.x, b.box.max.x + 0.45), z0: cl(bb.min.z, b.box.min.z - 0.45, b.box.min.z), z1: cl(bb.max.z, b.box.max.z, b.box.max.z + 0.45), top: max(b.h, min(bb.max.y, b.h * 1.7 + 0.6)) }
    : { x0: b.box.min.x, x1: b.box.max.x, z0: b.box.min.z, z1: b.box.max.z, top: b.h }; }
function startOver(b, dir, lead = true) { const G = blob.G, c = G.c, R = blob.R, F = fitOf(b), O = V3((F.x0 + F.x1) / 2, 0, (F.z0 + F.z1) / 2);
  T.free(b.obj); const ex = b.obj === b.b ? (b.b.userData.extras || []).filter((m) => m.parent) : []; for (const m of ex) b.obj.attach(m); if (b.b.userData.edges) b.b.userData.edges.visible = false; gone(b); dropObstacle(b.pos);
  /* which way: the way it is moving when that is into the house, otherwise straight at it */
  let dx = O.x - c.x, dz = O.z - c.z; const dn = hypot(dx, dz) || 1; dx /= dn; dz /= dn; const sp = hypot(G.v.x, G.v.z); if (dir) { dx = dir.x; dz = dir.z; } else if (sp > 0.8 && (G.v.x * dx + G.v.z * dz) / sp > 0.3) { dx = G.v.x / sp; dz = G.v.z / sp; }
  const d = V3(dx, 0, dz), l = V3(-dz, 0, dx), hw = (F.x1 - F.x0) / 2, hd = (F.z1 - F.z0) / 2, el = abs(l.x) * hw + abs(l.z) * hd, top = F.top;
  /* a small house under a big blob goes fast; a house its own size takes the full climb */
  const q = max(top, hw, hd) / R, f = min(1.25, max(0.5, 0.42 + 0.42 * q)), r = min(1.2, max(0.3, max(0.27 * R, 0.3 * min(hw, hd)) + 0.05)), pad = r * 0.12;
  const sA = (c.x - O.x) * dx + (c.z - O.z) * dz, uc = (c.x - O.x) * l.x + (c.z - O.z) * l.z, L = min(6, max(2, Math.ceil(2 * (el + 0.1) / (1.15 * r)) + 1)), raw = []; let sMin = 1e9, sMax = -1e9;
  for (let j = 0; j < L; j++) { const u = -el - 0.1 + (2 * el + 0.2) * j / (L - 1); let s0 = -1e9, s1 = 1e9;
    for (const [o, dd, lo, hi] of [[O.x + l.x * u, dx, F.x0, F.x1], [O.z + l.z * u, dz, F.z0, F.z1]]) { if (abs(dd) < 1e-6) { if (o < lo || o > hi) { s0 = 1; s1 = 0; } continue; } let a = (lo - o) / dd, e = (hi - o) / dd; if (a > e) [a, e] = [e, a]; s0 = max(s0, a); s1 = min(s1, e); }
    const hit = s0 < s1 - 0.05; if (hit) { sMin = min(sMin, s0); sMax = max(sMax, s1); } raw.push({ u, s0, s1, hit }); }
  if (sMin > sMax) { sMin = -0.5; sMax = 0.5; }
  const sH = sMax + pad + 0.85 * R + 0.15, lanes = raw.map(({ u, s0, s1, hit }, j) => { const u0 = min(uc + 0.55 * R, max(uc - 0.55 * R, u)), P = [];
    if (hit) P.push([0, 0.45 * r, u0], [s0 - pad, 0.5 * r, u], [s0 - pad, top * 0.72, u], [s0 + 0.3 * r, top + pad + 0.45 * r, u], [(s0 + s1) / 2, top + pad + 0.12 * r, u], [s1 - 0.3 * r, top + pad, u], [s1 + pad, 0.5 * r, u], [sH, 0.45 * r, u0]);
    else { const ux = u * 1.06 + Math.sign(u) * 0.1; P.push([0, 0.45 * r, u0], [sMin - pad, 0.5 * r, ux]); for (let k = 1; k <= 4; k++) P.push([sMin + (sMax - sMin) * k / 5, 0.5 * r, ux]); P.push([sMax + pad, 0.5 * r, ux], [sH, 0.45 * r, u0]); }
    P[0][0] = min(sA, P[1][0] - 0.3 * r); return { curve: new THREE.CatmullRomCurve3(P.map((p) => V3(p[0], p[1], p[2])), false, 'centripetal'), hit, lag: 0.08 * abs(u) / (el + 0.1) + Math.random() * 0.03, P, snapA: 0, snapB: 0, head: V3(), tan: V3(), tail: V3() }; });
  /* the house gets its own copies of its materials, so only it is cut away */
  const plane = new THREE.Plane(V3(dx, 0, dz), 0), mats = []; b.obj.traverse((m) => { if (!m.isMesh || !m.material) return; const one = (x) => { const y = x.clone(); y.clippingPlanes = [plane]; y.clipShadows = true; mats.push(y); return y; }; m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); });
  const strands = new THREE.InstancedMesh(strandGeo, blob.mc.material, 48), teeth = new THREE.InstancedMesh(toothGeo, toothMat, 90); for (const k of [strands, teeth]) { k.frustumCulled = false; k.count = 0; scene.add(k); }
  const o = { over: true, sink: 1, t: 0, b, O, d, l, f, r, pad, top, sA, sH, uc, sMin, sMax, lanes, plane, mats, strands, teeth, drive: lead, x0: b.obj.position.x, y0: b.obj.position.y, z0: b.obj.position.z, sy: b.obj.scale.y, ate: false, gain: canEat(b, R) ? 1.1 + b.h * 1.1 : 0.75 + b.h * 0.4, got: 0, fxT: 0, dripT: 0, snd: 0, balls: [], nb: 0 };
  b.melt = o; overs.push(o); return o; }
/* local (along, up, across) to the world; the arch sinks as the house is crushed under it */
function oWorld(o, p, crush, out) { const y = p.y <= 0.5 * o.r ? p.y : 0.5 * o.r + (p.y - 0.5 * o.r) * (1 - crush); return out.set(o.O.x + o.d.x * p.x + o.l.x * p.z, max(0.05, y), o.O.z + o.d.z * p.x + o.l.z * p.z); }
const oS = Array.from({ length: 17 }, () => V3()), oLen = new Float32Array(17), oD = new THREE.Object3D();
function oStrand(o, i, a, b2, th) { const k = oC.subVectors(b2, a), n = k.length(); if (n < 0.02 || i >= 48) return i; oD.position.copy(a); oD.quaternion.setFromUnitVectors(oUp, k.multiplyScalar(1 / n)); oD.scale.set(th, n, th); oD.updateMatrix(); o.strands.setMatrixAt(i, oD.matrix); return i + 1; }
function overTick(dt) { const G = blob.G, R = blob.R; let thin = 0, drive = null; G.ext = overField;
  for (let i = overs.length - 1; i >= 0; i--) { const o = overs[i], b = o.b; o.t += dt; const tn = o.t / o.f, r = o.r;
    const crush = 0.42 * smo((tn - 0.55) / 0.55) + 0.5 * smo((tn - 1.1) / 0.3), endK = 1 - smo((tn - 1.36) / 0.18), crest = sin(Math.PI * smo((tn - 0.38) / 0.75));
    /* the goo in each stream, spread evenly from its back to its front, thicker at the front, with a curling lip on the crest */
    let nb = 0; const put = (p, rr) => { let q = o.balls[nb]; if (!q) o.balls[nb] = q = [0, 0, 0, 0]; q[0] = p.x; q[1] = p.y; q[2] = p.z; q[3] = rr; nb++; };
    o.lanes.forEach((L, j) => { const th = keyAt(HEAD_K, tn - L.lag), tt = min(th, keyAt(TAIL_K, tn - L.lag * 0.5)); let len = 0;
      for (let k = 0; k <= 16; k++) { L.curve.getPoint(tt + (th - tt) * k / 16, oS[k]); if (k) len += oS[k].distanceTo(oS[k - 1]); oLen[k] = len; }
      const n = min(12, max(2, Math.ceil(len / (0.7 * r)) + 1));
      for (let k = 0, s = 0; k < n; k++) { const want = len * k / (n - 1); while (s < 15 && oLen[s + 1] < want) s++; const a = oLen[s + 1] > oLen[s] ? (want - oLen[s]) / (oLen[s + 1] - oLen[s]) : 0; oA.lerpVectors(oS[s], oS[s + 1], min(1, a)); oA.z += sin(o.t * 3.1 + k * 0.9 + j * 1.3) * 0.09 * r;
        const w = r * (0.7 + 0.42 * k / (n - 1)) * (1 + 0.1 * sin(o.t * 5 + j * 1.7 + k)) * endK * (k === n - 1 ? 1 + 0.3 * crest : 1); put(oWorld(o, oA, crush, oB), w); }
      L.curve.getPoint(th, oA); oWorld(o, oA, crush, L.head); L.curve.getTangent(min(0.999, th), oA); L.tan.set(o.d.x * oA.x + o.l.x * oA.z, oA.y, o.d.z * oA.x + o.l.z * oA.z).normalize(); L.curve.getPoint(tt, oA); oWorld(o, oA, crush, L.tail);
      if (crest > 0.05 && L.hit) put(oB.copy(L.head).addScaledVector(L.tan, 0.6 * r).addScaledVector(oUp, 0.22 * r), 0.72 * r * crest * endK); });
    o.nb = nb;
    /* the house: crushed and shaken under the goo, and cut away behind the crest, so no part of it that is still showing pops out of sight */
    const sClip = o.sMin - o.pad - r + (o.sMax - o.sMin + 2 * o.pad + 2.2 * r) * smo((tn - 0.55) / 0.55), cr = smo((tn - 0.55) / 0.55);
    o.plane.constant = -(o.O.x * o.d.x + o.O.z * o.d.z + sClip);
    if (!o.ate) { const jit = cr > 0 && cr < 1 ? 0.035 * sin(o.t * 53) : 0; b.obj.scale.y = o.sy * (1 - 0.45 * cr); b.obj.position.set(o.x0 + jit, o.y0, o.z0 - jit);
      if (cr > 0 && (o.fxT -= dt) < 0) { o.fxT = 0.05; const u = (Math.random() - 0.5) * 2 * (abs(o.l.x) * (o.b.box.max.x - o.b.box.min.x) + abs(o.l.z) * (o.b.box.max.z - o.b.box.min.z)) / 2, p = V3(o.O.x + o.d.x * sClip + o.l.x * u, Math.random() * o.top * (1 - 0.45 * cr), o.O.z + o.d.z * sClip + o.l.z * u);
        fx.sparks(p, 3, { c: [0x9a8c7a, 0x6b6157, 0xd8d2c4], speed: 1.6, up: 1.5, life: 0.45 }); if (Math.random() < 0.25) fx.puff('smoke', p, 0.5); }
      const g = o.gain * cr - o.got; if (g > 0.01 && state === 'play') { o.got += g; blob.setMass(G.m + g); }
      if (tn >= O_EAT) { o.ate = true; if (b.obj.parent) b.obj.parent.remove(b.obj); b.done = true; bDone++; jolt(0.25); bs('gulp', { kind: 'building', big: R }); bs('swallow');
        if (state === 'play') { award(b.pts, b.pos, 'DEVOURED'); heal(FOOD.building[1]); stats.swallowed = (stats.swallowed || 0) + 1; spill(b.pos, 1); } } }
    /* sounds that follow the motion */
    const cues = [[0.02, 'suck'], [0.16, 'stretch'], [0.46, 'whoosh'], [0.62, 'creak'], [1.0, 'splat']]; while (o.snd < cues.length && tn >= cues[o.snd][0]) { bs(cues[o.snd][1], { big: R });
      if (cues[o.snd][1] === 'splat') { const e = oB.set(o.O.x + o.d.x * (o.sMax + o.pad), 0, o.O.z + o.d.z * (o.sMax + o.pad)); blob.splat(e.x, e.z, (o.sMax - o.sMin) * 0.6 + r, 0.8, 10); fx.sparks(V3(e.x, 0.3, e.z), 10, { c: [0x6dff3a, 0xd6ffb0], speed: 3, up: 2.5, life: 0.5 }); jolt(0.15); } o.snd++; }
    /* drops fall off the overhanging lip and crawl home */
    if (tn > 0.6 && tn < 1.15 && (o.dripT -= dt) < 0) { o.dripT = 0.07; const L = o.lanes[(Math.random() * o.lanes.length) | 0]; if (L.hit) blob.drop(oA.copy(L.head).addScaledVector(L.tan, 0.5 * r), V3(o.d.x * rnd(0.5, 1.5), rnd(-1, 0.3), o.d.z * rnd(0.5, 1.5)), rnd(0.04, 0.07) * R + 0.02); }
    /* strands: hanging under the crest, then stretched thin between the roof edge or the ground it left and the goo pulling away, until they snap */
    let si = 0; o.strands.material = blob.mc.material;
    o.lanes.forEach((L, j) => { const tj = tn - L.lag;
      if (L.hit && tj > 0.5 && tj < 1.12) { const hang = r * (0.4 + 1.1 * sin(Math.PI * smo((tj - 0.5) / 0.62))); si = oStrand(o, si, oB.copy(L.head).addScaledVector(oUp, -hang).addScaledVector(L.tan, 0.2 * r), L.head, 0.06 * r); if (j % 2) si = oStrand(o, si, oB.copy(L.head).addScaledVector(oUp, -hang * 0.6).addScaledVector(o.l, 0.3 * r), L.head, 0.045 * r); }
      if (L.hit && !L.snapA && tn > 0.86) { oWorld(o, oA.set(L.P[2][0], L.P[2][1], L.P[2][2]), crush, oB); const n = oB.distanceTo(L.tail); if (n > 2.2 * r + 0.5 || tn > 1.4) { L.snapA = 1; bs('snap', { thin: true }); blob.drop(oB, V3(o.d.x, 0.5, o.d.z), 0.04 * R + 0.02); } else si = oStrand(o, si, oB, L.tail, max(0.025, 0.16 * r / (1 + n / r))); }
      if (!L.snapB && tn > 0.55 && j % 2 === 0) { oWorld(o, oA.set(L.P[0][0], L.P[0][1], L.P[0][2]), 0, oB); const n = oB.distanceTo(L.tail); if (n > 1.8 * r + 0.4 || tn > 1.3) { L.snapB = 1; bs('snap', { thin: true }); } else if (n > 0.3 * r) si = oStrand(o, si, oB, L.tail, max(0.025, 0.14 * r / (1 + n / r))); } });
    o.strands.count = si; o.strands.instanceMatrix.needsUpdate = true;
    /* the jaw: white fangs under the curling lip while it crests the roof and bites down the far side */
    let ti = 0; for (const L of o.lanes) { const tj = tn - L.lag, on = sin(Math.PI * smo(tj / 1.2)) * endK; if (on < 0.05) continue; /* a row of white fangs all along the front of the wave, from the first grip on the wall to the bite down the far side */
      for (let k = -3; k <= 3 && ti < 90; k++) { const tz = r * (0.75 + 0.45 * crest) * on * (k % 2 ? 0.7 : 1);
        oD.position.copy(L.head).addScaledVector(L.tan, 1.3 * r).addScaledVector(o.l, k * 0.2 * r).addScaledVector(oUp, -0.12 * r * crest); oD.quaternion.setFromUnitVectors(oUp, oC.copy(L.tan).multiplyScalar(0.85).addScaledVector(oUp, -0.55 * crest).addScaledVector(o.l, k * 0.06).normalize()); oD.scale.set(tz * 0.3, tz, tz * 0.3); oD.updateMatrix(); o.teeth.setMatrixAt(ti++, oD.matrix); } }
    o.teeth.count = ti; o.teeth.instanceMatrix.needsUpdate = true;
    /* the body: thins while its goo is out on the house, then pulls through to the far side, facing the way it was going */
    thin += (o.drive ? 0.6 : 0.25) * smo(tn / 0.3) * (1 - smo((tn - 1.22) / 0.28));
    if (o.drive && G.pounce) o.drive = false;
    if (o.drive && tn < O_END) { const k = smo((tn - 0.72) / 0.74), s = o.sA + (o.sH - o.sA) * k, tx = o.O.x + o.d.x * s + o.l.x * o.uc, tz = o.O.z + o.d.z * s + o.l.z * o.uc;
      if (dt > 0) { drive = V3((tx - G.c.x) / dt, 0, (tz - G.c.z) / dt); if (drive.length() > 30) drive.setLength(30); if (drive.length() < 0.3) drive.set(o.d.x * 0.3, 0, o.d.z * 0.3); } else { G.c.x = tx; G.c.z = tz; } }
    if (tn >= O_END) { overFree(o); overs.splice(i, 1); if (!o.drive) for (let k = 0; k < 3; k++) blob.drop(V3(o.O.x + o.d.x * o.sH + rnd(-0.5, 0.5), 0.3, o.O.z + o.d.z * o.sH + rnd(-0.5, 0.5)), V3(rnd(-1, 1), 1, rnd(-1, 1)), 0.06 * R + 0.03); } }
  G.thin = 1 - min(0.65, thin); G.drive = drive; if (drive) { G.move = null; G.face.set(blob.G.v.x, 0, blob.G.v.z).normalize(); } }
function overField(fb) { for (const o of overs) for (let i = 0; i < o.nb; i++) { const q = o.balls[i]; if (q[3] > 0.02) fb(q[0], q[1], q[2], q[3]); } }
function overFree(o) { for (const k of [o.strands, o.teeth]) { scene.remove(k); k.dispose(); } for (const m of o.mats) m.dispose(); if (!o.ate && o.b.obj.parent) o.b.obj.parent.remove(o.b.obj); o.b.melt = null; if (!o.b.done) { o.b.done = true; bDone++; } }
function overClear() { for (const o of overs) overFree(o); overs.length = 0; blob.G.thin = 1; blob.G.drive = null; }
const world = {
  wall(x0, z0, x1, z1, R) { let best = null, bt = 1; const dx = x1 - x0, dz = z1 - z0;
    for (const b of solids) { if (b.done || canEat(b, R)) continue; if (max(b.box.min.x - max(x0, x1), min(x0, x1) - b.box.max.x, b.box.min.z - max(z0, z1), min(z0, z1) - b.box.max.z) > 0) continue;
      let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[x0, dx, b.box.min.x, b.box.max.x], [z0, dz, b.box.min.z, b.box.max.z]]) { if (abs(d) < 1e-6) { if (o < lo || o > hi) { t0 = 2; break; } continue; } let a = (lo - o) / d, c = (hi - o) / d; if (a > c) [a, c] = [c, a]; t0 = max(t0, a); t1 = min(t1, c); }
      if (t0 <= t1 && t0 < bt && t0 > 0.02) { bt = t0; best = { x: x0 + dx * (t0 - 0.02), z: z0 + dz * (t0 - 0.02), h: b.h }; } } return best; },
  pick(x, z, r, R) { let best = null, bd = r; for (const p of people) { if (p.userData.caught) continue; const d = hypot(p.position.x - x, p.position.z - z); if (d < bd) { bd = d; best = { o: p, kind: 'person', mass: FOOD.person[0] }; } }
    if (R >= 0.75) for (const c of cars) { if (c.caught) continue; const d = hypot(c.g.position.x - x, c.g.position.z - z); if (d < bd + 0.5) { bd = d - 0.5; best = { o: c.g, kind: 'car', mass: FOOD.car[0], car: c }; } }
    if (best) { if (best.car) best.car.caught = true; else best.o.userData.caught = true; } return best; },
  eaten(g) { if (g.car) { const i = cars.indexOf(g.car); if (i >= 0) cars.splice(i, 1); ate('car', g.o.position); } else { const i = people.indexOf(g.o); if (i >= 0) people.splice(i, 1); ate('person', g.o.position); } },
  sniff(x, z, r) { let best = null, bd = r; for (const p of people) { if (p.userData.caught) continue; const d = hypot(p.position.x - x, p.position.z - z); if (d < bd) { bd = d; best = p.position; } } return best; },
  push(c, R) { let hit = null; const ex = T.lim.x - 0.4 * R, ez = T.lim.z - 0.4 * R; if (abs(c.x) > ex || abs(c.z) > ez) { const nx = abs(c.x) > ex ? -Math.sign(c.x) : 0, nz = abs(c.z) > ez ? -Math.sign(c.z) : 0; c.x = max(-ex, min(ex, c.x)); c.z = max(-ez, min(ez, c.z)); hit = { nx, nz }; }
    for (const b of solids) { if (b.done) continue; const d = dist2(b, c.x, c.z); if (d > R + 1) continue;
      const rr = min(0.5 * R, 0.95); if (!b.poi) { if (!b.melt && d < rr + 0.05) { startMelt(b, true); } if (b.melt && meltTop(b) <= climbCap(R)) continue; /* low enough: it flows over */ }
      if (d >= rr) continue;
      const qx = min(b.box.max.x, max(b.box.min.x, c.x)), qz = min(b.box.max.z, max(b.box.min.z, c.z)); let nx = c.x - qx, nz = c.z - qz, n = hypot(nx, nz);
      if (n < 1e-4) { const e4 = [c.x - b.box.min.x, b.box.max.x - c.x, c.z - b.box.min.z, b.box.max.z - c.z], i = e4.indexOf(min(...e4)); nx = [-1, 1, 0, 0][i]; nz = [0, 0, -1, 1][i]; n = 1; c.x = [b.box.min.x, b.box.max.x, c.x, c.x][i]; c.z = [c.z, c.z, b.box.min.z, b.box.max.z][i]; }
      nx /= n; nz /= n; c.x = qx + nx * rr; c.z = qz + nz * rr; hit = { nx, nz }; pushHit = hit; } return hit; },
  block(p, r, c) { const R = blob.R; for (const b of solids) { if (b.done || p.y > (b.melt ? meltTop(b) : b.h) + 0.1) continue; const x0 = b.box.min.x - r, x1 = b.box.max.x + r, z0 = b.box.min.z - r, z1 = b.box.max.z + r; if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1 || (b.melt && meltTop(b) <= climbCap(R))) continue;
      /* held off a wall, the goo does not stop dead: it flattens on the face it met and spreads sideways along it, so it wraps the corners */
          const dx = p.x - c.x, dz = p.z - c.z;
          if (c.x > x0 && c.x < x1 && c.z > z0 && c.z < z1) { const fa = c.x - x0, fb = x1 - c.x, fc = c.z - z0, fd = z1 - c.z, m = min(fa, fb, fc, fd); if (m === fa) p.x = x0; else if (m === fb) p.x = x1; else if (m === fc) p.z = z0; else p.z = z1; continue; }
          let tx = -1, tz = -1; if (abs(dx) > 1e-6) tx = min((x0 - c.x) / dx, (x1 - c.x) / dx); if (abs(dz) > 1e-6) tz = min((z0 - c.z) / dz, (z1 - c.z) / dz);
          const t0 = max(tx, tz); if (t0 <= 0 || t0 >= 1) continue; const rem = (1 - t0) * Math.hypot(dx, dz) * 0.7;
          if (tx >= tz) { p.x = c.x + dx * t0; p.z += (dz >= 0 ? rem : -rem); } else { p.z = c.z + dz * t0; p.x += (dx >= 0 ? rem : -rem); } } } };

let beatWas = 0, growlT = 5, stageWas = 0;
const blob = createBlob(scene, renderer, world, (ev, o) => {
  if (ev === 'gulp') { bs('gulp', { ...o, big: blob.R }); if (o.kind === 'building') bs('swallow'); if (o.kind !== 'person') jolt(0.2); }
  else if (ev === 'stage') { bs('stage', { big: blob.R }); if (state === 'play') { const up = blob.G.stage > stageWas; banner((up ? '⬆ ' : '⬇ ') + o.name + '! (S' + (blob.G.stage + 1) + ')'); if (up) { spNew(blob.G.stage); gs.power(); jolt(0.5); $('buE').classList.remove('bump'); void $('buE').offsetWidth; $('buE').classList.add('bump'); } } stageWas = blob.G.stage; }
  else if (ev === 'splat') { bs('splat', o); jolt(0.3 + 0.12 * blob.R); fx.shock(V3(blob.G.c.x, 0.1, blob.G.c.z), 1.2 + blob.R * 1.6, 0x2a2440, 0.3); if (state === 'play') slam(); }
  else if (ev === 'fling') { bs('pounce', { big: blob.R }); gs.whoosh(); jolt(0.12); }
  else if (ev === 'hurt') bs('hurt', o);
  else if (ev === 'drag') { fx.sparks(V3(o.x, 0.1, o.z), 2); bs('drag'); }
  else if (ev === 'gone') { if (o.kind !== 'building') o.o.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); }
  else bs(ev, o); });
blob.G.c.set(0, 0, 0); blob.setMass(START_M);
/* what the blob-hunting units do to it: fire stops healing, foam and sound slow it, ice holds it then leaves it brittle */
let burnT = 0, slowT = 0, shakeT = 0, frozeT = 0, brittleT = 0, knX = 0, knZ = 0, ailFx = 0;
const heal = (v) => { if (burnT > 0) return; blob.G.hp = min(100, blob.G.hp + v); };
// something went down the hatch (kind: FOOD). People, cars and soldiers count toward the round's meal
function ate(kind, pos, grow = true) { const F = FOOD[kind]; if (state !== 'play') return; if (pos && kind !== 'person' && kind !== 'car' && kind !== 'building') gulp(kind, pos.x, pos.z, pos.y || 0); heal(F[1]); if (grow && F[0]) blob.setMass(blob.G.m + F[0]); if (kind === 'person' || kind === 'car' || kind === 'soldier' || kind === 'burner' || kind === 'chem') abd++; stats[kind] = (stats[kind] || 0) + 1; if (F[2]) award(F[2], pos || blob.G.c, '', kind === 'person' && chain % 4 !== 3); }

// ---------- eating what it touches, and the town keeping its crowd ----------
function eatTouching() { const c = blob.G.c, R = blob.R, rP = 0.5 * R + 0.1 + (blob.G.slam > 0 ? 0.5 * R + 0.3 : 0);
  /* the Future's flying cars: one the blob is tall enough to reach (or jumps up to) is swallowed like any other car */
  if (T.city.sky) for (const g of T.city.sky.take(c.x, c.z, 0.5 * R + 0.2, Math.max(2 * R, (c.y || 0) + R))) { const p = g.getWorldPosition(V3()); blob.swallow(g, 'car', FOOD.car[0]); ate('car', p, false); }
  if (blob.G.air > 0.3) return;
  for (let i = people.length - 1; i >= 0; i--) { const p = people[i]; if (p.userData.caught) continue; if (hypot(p.position.x - c.x, p.position.z - c.z) < rP) { p.userData.caught = true; people.splice(i, 1); gulp('person', p.position.x, p.position.z, 0); blob.swallow(p, 'person', FOOD.person[0]); ate('person', p.position, false); } }
  if (R >= 0.75) for (let i = cars.length - 1; i >= 0; i--) { const o = cars[i]; if (o.caught) continue; if (hypot(o.g.position.x - c.x, o.g.position.z - c.z) < rP + 0.35) { o.caught = true; cars.splice(i, 1); gulp('car', o.g.position.x, o.g.position.z, 0); blob.swallow(o.g, 'car', FOOD.car[0]); ate('car', o.g.position, false); } }
  if (people.length < basePeople && Math.random() < 0.12) { const b = blds[(Math.random() * blds.length) | 0]; if (b && !b.done && hypot(b.cx - c.x, b.cz - c.z) > 9 + 2 * R) addPerson(b.cx + rnd(-1.6, 1.6), b.cz + rnd(-1.6, 1.6)); }
  if (cars.length < 5 + level && Math.random() < 0.01) addCar(10 + 2 * R); }
function spill(at, n) { if (people.length > 260) return; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), r = rnd(1.4, 2.6), c = addPerson(at.x + cos(a) * r, at.z + sin(a) * r); collide(c.position, 0.15); c.userData.stun = played + 0.4; } }

// ---------- wrecking: big buildings crack, then burst into pieces of themselves; the people inside run out ----------
function crumble(x, from, label = '') { if (x.done) return; T.free(x.obj); gone(x); x.done = true; bDone++; dropObstacle(x.pos); if (x.b.userData.edges) x.b.userData.edges.visible = false; const ex = x.obj === x.b ? (x.b.userData.extras || []).filter((m) => m.parent) : [];
  twisters.tear(x.obj, x.pos, new THREE.Box3().setFromObject(x.obj).getSize(V3()), null, [], ex, { collapse: true, from: from || null, power: 1 });
  fx.puff('smoke', V3(x.pos.x, 0.8, x.pos.z), 1.2 + x.h * 0.15); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + Math.random(); fx.dust({ x: x.pos.x + cos(a) * 1.1, y: 0, z: x.pos.z + sin(a) * 1.1 }, 0.8 + x.h * 0.12, cos(a) * 2, sin(a) * 2); }
  jolt(min(0.45, 0.1 + x.h * 0.05)); award(x.pts, x.pos, label); gs.crunch(x.h > 5); if (x.h > 5) { gs.boom(); flashT = max(flashT, 0.08); } spill(x.pos, 2 + (x.h > 3 ? 1 : 0) + (Math.random() < 0.4 ? 1 : 0)); }
function hitBuilding(x, dmg, at) { if (x.done || x.melt) return; x.hp -= dmg; if (x.hp > 0) { fx.puff('smoke', at, 0.8); fx.sparks(at, 8, { speed: 5, up: 3, life: 0.5 }); popup(x.pos.clone().setY(x.h * 0.6), 'CRACKED! ' + Math.ceil(x.hp) + ' MORE', '#ffd24a'); gs.crunch(); jolt(0.12); } else crumble(x, V3(blob.G.c.x, 0, blob.G.c.z)); }
function blast(c, r, o = {}) { let n = 0; if (!T) return 0; for (const x of blds) { if (x.done) continue; if (bDist(x, c.x, c.z) < r + 0.9) { crumble(x, o.from || c, o.label); n++; } } wsplash(c.x, c.z, min(4, 1 + r * 0.5));
  army.hitArea(c, r); for (const p of people) if (hypot(p.position.x - c.x, p.position.z - c.z) < r + 1.5) p.userData.stun = played + 2; if (T.city.knock(c.x, c.z, r, 0, 0)) T.freeKnocked();
  for (const q of skyKnock(T.city, twisters, fx, c.x, c.z, r + 0.5, blastTop(c.y, r))) { stats.car = (stats.car || 0) + 1; award(80, q, 'FLYING CAR'); } /* (the Future's flying cars, where the blast is big enough to reach them) */ return n; }
function groundHit(p, kind) { if (state !== 'play') return; let nb = null, nd = kind === 'bullet' ? 0 : 1.6; for (const x of blds) { if (x.done) continue; const d = bDist(x, p.x, p.z); if (d < nd) { nd = d; nb = x; } } if (!nb) wsplash(p.x, p.z, kind === 'bullet' ? 0.3 : 1.5);
  if (nb && --nb.hp <= 0) crumble(nb, p, 'FRIENDLY FIRE!'); if (T.city.knock(p.x, p.z, 1, 0, 0)) T.freeKnocked(); }
function ignite(x) { x.burnT = 6 + Math.random() * 3; fx.ignite(V3(x.pos.x, min(x.h, 2.5), x.pos.z), 0.9 + min(1.2, x.h * 0.15), x.burnT + 2); }
function updateBurning(dt) { for (const x of blds) { if (x.done || x.burnT == null) continue; x.burnT -= dt; if (x.burnT > 0) continue; crumble(x, null, 'BURNED');
    if (Math.random() < 0.6) { let nb = null, nd = 3.4; for (const y of blds) { if (y.done || y.burnT != null) continue; const d = hypot(y.pos.x - x.pos.x, y.pos.z - x.pos.z); if (d < nd) { nd = d; nb = y; } } if (nb) { ignite(nb); popup(nb.pos, 'FIRE SPREADS!', '#ff9a3a'); } } } }
// pressed up against something it cannot swallow: it chews at it (a big target if it is big enough for it)
let smashT = 0;
function smash(dt) { if ((smashT -= dt) > 0 || blob.G.air > 0.3) return; const c = blob.G.c, R = blob.R, st = blob.G.stage; let nb = null, nd = min(0.5 * R, 0.95) + 0.5;
  for (const b of solids) { if (b.done || !b.poi) continue; /* ordinary buildings are dissolved, only big targets are chewed */ const d = dist2(b, c.x, c.z); if (d < nd) { nd = d; nb = b; } } if (!nb) return; smashT = 0.6;
  const at = V3(min(nb.box.max.x, max(nb.box.min.x, c.x)), min(nb.h * 0.5, 0.6 * R + 0.3), min(nb.box.max.z, max(nb.box.min.z, c.z))); blob.maw(at.x, at.z, { fast: true, mode: 'snap', hold: 0.15, y: at.y });
  if (nb.poi) hitPoi(nb.poi, at); else hitBuilding(nb, 1 + (st >= 2 ? 1 : 0) + (st >= 4 ? 1 : 0), at); }
// a pounce lands: what is under it is flattened
function slam() { const c = blob.G.c, R = blob.R, r = 0.8 * R + 0.5; for (const b of blds) if (!b.done && dist2(b, c.x, c.z) < r * 0.6) { if (b.melt) b.melt.t += 0.7; else if (!b.poi) startMelt(b); else if (!canEat(b, R)) hitBuilding(b, 2, V3(b.cx, 0.5, b.cz)); } const n = army.hitArea(c, r, { quiet: true }); if (n) fedOnArmy(n, 'soldier'); foes.touch(c, r, true); }
/* SPECIAL ATTACKS: one more opens at each size; the ATTACK button fires the best one for what is around the blob */
const SP = { spike: { n: 'SPIKE BURST', b: 'SPIKES', st: 1, cd: 5 }, whip: { n: 'TENDRIL WHIP', b: 'WHIP', st: 2, cd: 7 }, swarm: { n: 'FRAGMENT SWARM', b: 'SWARM', st: 2, cd: 12 }, hammer: { n: 'HAMMER FIST', b: 'HAMMER', st: 3, cd: 6 }, armor: { n: 'ARMOR', b: 'ARMOR', st: 3, cd: 14 }, surge: { n: 'TENDRIL SURGE', b: 'SURGE', st: 4, cd: 12 } };
const spCd = {}, spFx = [], frags = [], spGeo = { arm: new THREE.CylinderGeometry(0.35, 1, 1, 7).translate(0, 0.5, 0), ball: new THREE.SphereGeometry(1, 12, 9), plate: new THREE.IcosahedronGeometry(1, 1) };
let spGlobal = 0, armorT = 0, armorMesh = null, armorMat = null, lastHurt = -99, spLabT = 0;
const spMesh = (geo) => { const m = new THREE.Mesh(geo, blob.mc.material); m.frustumCulled = false; scene.add(m); return m; };
function eatPerson(p) { const i = people.indexOf(p); if (i < 0 || p.userData.caught) return; p.userData.caught = true; people.splice(i, 1); gulp('person', p.position.x, p.position.z, 0); blob.swallow(p, 'person', FOOD.person[0]); ate('person', p.position, false); }
/* everything inside the circle is eaten, hit or set dissolving */
function areaEat(x, z, r) { const q = V3(x, 0, z);
  for (let i = people.length - 1; i >= 0; i--) { const p = people[i]; if (!p.userData.caught && hypot(p.position.x - x, p.position.z - z) < r) eatPerson(p); }
  if (blob.R >= 0.75) for (let i = cars.length - 1; i >= 0; i--) { const o = cars[i]; if (o.caught) continue; if (hypot(o.g.position.x - x, o.g.position.z - z) < r) { o.caught = true; cars.splice(i, 1); gulp('car', o.g.position.x, o.g.position.z, 0); blob.swallow(o.g, 'car', FOOD.car[0]); ate('car', o.g.position, false); } }
  const n = army.hitArea(q, r, { quiet: true }); if (n) fedOnArmy(n, 'soldier'); foes.touch(q, r, true);
  for (const b of solids) { if (b.done || b.melt || dist2(b, x, z) > r * 0.8) continue; if (b.poi) hitPoi(b.poi, V3(b.cx, 0.5, b.cz)); else startMelt(b); } }
let stopT = 0; const SPC = { spike: 0xc46bff, whip: 0xff5ad2, swarm: 0x7dff5a, hammer: 0xffb040, armor: 0x8f7bff, surge: 0x5af0ff };
function spBoom(x, z, r, col, stop = 0.1, j = 0.8) { fx.shock(V3(x, 0.1, z), r, col, 0.5); fx.shock(V3(x, 0.1, z), r * 0.6, 0xffffff, 0.3); flashEl.style.background = '#' + col.toString(16).padStart(6, '0'); flashT = max(flashT, 0.22); stopT = max(stopT, stop); jolt(j); blob.splat(x, z, r * 0.7, 0.6, 8); }
function spSpike(second) { const R = blob.R, n = 30, L = (1.6 * R + 1.8) * (second ? 0.75 : 1), im = new THREE.InstancedMesh(toothGeo, blob.mc.material, n), dirs = []; im.frustumCulled = false; scene.add(im);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.2; dirs.push(new THREE.Vector3(cos(a), 0.12 + Math.random() * 0.9, sin(a)).normalize()); }
  spFx.push({ t: 0, dur: 0.6, done: false, o: [im], inst: im, tick(F) { const u = F.t / F.dur, e = u < 0.2 ? u / 0.2 : u < 0.5 ? 1 : max(0, 1 - (u - 0.5) / 0.5), cc = blob.G.c, w = 0.4 * R + 0.16; im.material = blob.mc.material;
    for (let i = 0; i < n; i++) { lobeD.position.set(cc.x, blob.G.y + 0.35 * R, cc.z); lobeD.quaternion.setFromUnitVectors(tUp, dirs[i]); lobeD.scale.set(w, L * e * (0.7 + 0.3 * ((i * 7) % 5) / 4) + 0.01, w); lobeD.updateMatrix(); im.setMatrixAt(i, lobeD.matrix); } im.instanceMatrix.needsUpdate = true;
    if (!F.done && u > 0.18) { F.done = true; areaEat(cc.x, cc.z, L + 0.4 * R); spBoom(cc.x, cc.z, L + 0.4 * R, SPC.spike, second ? 0.04 : 0.1, second ? 0.5 : 0.9); gs.crunch(true); if (!second) after(0.32, () => { if (state === 'play') spSpike(true); }); } } }); }
function spWhip() { const R = blob.R, L = min(9, 2.3 * R + 3), m = spMesh(spGeo.arm), a0 = atan2(blob.G.face.z, blob.G.face.x), w = 0.45 * R + 0.2; let hits = 0;
  spFx.push({ t: 0, dur: 0.95, o: [m], tick(F) { const u = min(1, F.t / F.dur), cc = blob.G.c, a = a0 + u * 13, len = L * min(1, u / 0.15) * (u > 0.85 ? (1 - u) / 0.15 : 1); m.material = blob.mc.material; m.position.set(cc.x, blob.G.y + 0.3 * R + 0.15, cc.z);
    tDir.set(cos(a), 0.04, sin(a)).normalize(); m.quaternion.setFromUnitVectors(tUp, tDir); m.scale.set(w, max(0.01, len), w); if (hits < 4 && u > (hits + 1) * 0.21) { hits++; areaEat(cc.x, cc.z, L); spBoom(cc.x, cc.z, L, SPC.whip, hits === 1 ? 0.08 : 0, 0.5); gs.whoosh(); if (hits === 1) gs.crunch(true); } } }); }
function spSwarm() { const c = blob.G.c, R = blob.R; for (let i = 0; i < 6; i++) { const m = spMesh(spGeo.ball), a = i * 1.047 + 0.4; m.position.set(c.x + cos(a) * R, 0.3, c.z + sin(a) * R); frags.push({ m, t: 0, life: 8, vx: cos(a) * 9, vz: sin(a) * 9, ph: i * 1.3, s: 0.32 + 0.1 * R }); } spBoom(c.x, c.z, 1.6 * R + 2, SPC.swarm, 0.06, 0.6); if (gs.gurgle) gs.gurgle(); }
function fragTick(dt) { const c = blob.G.c; for (let i = frags.length - 1; i >= 0; i--) { const f = frags[i], p = f.m.position; f.t += dt; let tx = c.x, tz = c.z, prey = null;
    if (f.t < f.life) { let bd = 10; for (const q of people) { if (q.userData.caught) continue; const d = hypot(q.position.x - p.x, q.position.z - p.z); if (d < bd) { bd = d; prey = q; } } if (prey) { tx = prey.position.x; tz = prey.position.z; if (bd < 0.45) eatPerson(prey); } }
    const dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz) || 1, k = min(1, dt * 5), hop = abs(sin(f.t * 9 + f.ph)); f.vx += (dx / d * 6.5 - f.vx) * k; f.vz += (dz / d * 6.5 - f.vz) * k; p.x += f.vx * dt; p.z += f.vz * dt; p.y = 0.14 + f.s * 0.6 + hop * 0.35;
    f.m.scale.set(f.s * (1.15 - 0.2 * hop), f.s * (0.75 + 0.35 * hop), f.s * (1.15 - 0.2 * hop)); f.m.material = blob.mc.material;
    if (((f.t >= f.life || (!prey && f.t > 1.2)) && d < blob.R * 0.8 + 0.4) || f.t > f.life + 4) { scene.remove(f.m); frags.splice(i, 1); } } }
function bigTarget(range) { const c = blob.G.c; let best = null, bd = range; for (const b of solids) { if (b.done || b.melt) continue; const d = dist2(b, c.x, c.z); if (d < bd && (b.poi || !canEat(b, blob.R))) { bd = d; best = { x: b.cx, z: b.cz }; } }
  const u = foes.nearest(c, range); if (u && u.pos && !best) best = { x: u.pos.x, z: u.pos.z }; return best; }
function spHammer() { const c = blob.G.c, R = blob.R, f = blob.G.face, tg = bigTarget(2 * R + 3.5) || { x: c.x + f.x * (R + 2), z: c.z + f.z * (R + 2) }, arm = spMesh(spGeo.arm), fist = spMesh(spGeo.ball), fs = 0.8 * R + 0.6, top = 3 * R + 2.8, w = 0.42 * R + 0.2;
  spFx.push({ t: 0, dur: 0.95, done: false, o: [arm, fist], tick(F) { const t = F.t, cc = blob.G.c, by = blob.G.y + 0.4 * R; let px = tg.x, py = fs * 0.6, pz = tg.z;
    if (t < 0.38) { const e = t / 0.38; px = cc.x; pz = cc.z; py = by + (top - by) * e * (2 - e); } else if (t < 0.52) { const e = (t - 0.38) / 0.14; px = cc.x + (tg.x - cc.x) * e; pz = cc.z + (tg.z - cc.z) * e; py = top + (fs * 0.6 - top) * e * e; }
    const k = t > 0.7 ? max(0.01, 1 - (t - 0.7) / 0.25) : 1; fist.position.set(px, py, pz); fist.scale.set(fs * k * 1.15, fs * k * (t >= 0.52 ? 0.6 : 1), fs * k * 1.15); arm.position.set(cc.x, by, cc.z); tDir.set(px - cc.x, py - by, pz - cc.z); const L = tDir.length() || 0.01;
    arm.quaternion.setFromUnitVectors(tUp, tDir.normalize()); arm.scale.set(w * k, L, w * k); arm.material = fist.material = blob.mc.material;
    if (!F.done && t >= 0.52) { F.done = true; spBoom(tg.x, tg.z, 1.5 * R + 2, SPC.hammer, 0.16, 1.3); fx.dust(V3(tg.x, 0.2, tg.z), 2 + R); const r = 1.1 * R + 1.3, q = V3(tg.x, 0, tg.z); areaEat(tg.x, tg.z, r); foes.touch(q, r, true); foes.touch(q, r, true); fx.explode(V3(tg.x, 0.4, tg.z), 1.2); blob.splat(tg.x, tg.z, r, 0.8, 8); jolt(1); gs.boom(); } } }); }
function spArmor() { armorT = 4.5; if (!armorMat) armorMat = new THREE.MeshStandardMaterial({ color: 0x6a4cff, roughness: 0.25, metalness: 0.8, flatShading: true, emissive: 0x3a1aa0 }); if (!armorMesh) armorMesh = new THREE.Mesh(spGeo.plate, armorMat); scene.add(armorMesh); banner('ARMOR UP!'); gs.power(); const c = blob.G.c; spBoom(c.x, c.z, 1.5 * blob.R + 1.5, SPC.armor, 0.08, 0.6); }
function spSurge() { const R = blob.R, r = min(10, 2.2 * R + 4.5), n = 24, im = new THREE.InstancedMesh(spGeo.arm, blob.mc.material, n), dirs = [], w = 0.2 * R + 0.12; im.frustumCulled = false; scene.add(im);
  for (let i = 0; i < n; i++) dirs.push([i / n * 6.283 + Math.random() * 0.25, r * (0.7 + 0.3 * Math.random()), 0.04 + 0.22 * Math.random()]);
  spFx.push({ t: 0, dur: 0.9, done: false, o: [im], inst: im, tick(F) { const u = F.t / F.dur, e = u < 0.3 ? u / 0.3 : max(0, 1 - (u - 0.3) / 0.7), cc = blob.G.c; im.material = blob.mc.material;
    for (let i = 0; i < n; i++) { const d = dirs[i]; lobeD.position.set(cc.x, blob.G.y + 0.3 * R, cc.z); tDir.set(cos(d[0]), d[2], sin(d[0])).normalize(); lobeD.quaternion.setFromUnitVectors(tUp, tDir); lobeD.scale.set(w, max(0.01, d[1] * e), w); lobeD.updateMatrix(); im.setMatrixAt(i, lobeD.matrix); } im.instanceMatrix.needsUpdate = true;
    if (!F.done && u > 0.3) { F.done = true; areaEat(cc.x, cc.z, r); spBoom(cc.x, cc.z, r, SPC.surge, 0.18, 1.3); gs.crunch(true); gs.boom(); } } }); }
const SPF = { spike: spSpike, whip: spWhip, swarm: spSwarm, hammer: spHammer, armor: spArmor, surge: spSurge };
function spPick() { const st = blob.G.stage, c = blob.G.c, R = blob.R, ok = (k) => st >= SP[k].st && !(spCd[k] > 0), near = (r) => { let n = 0; for (const p of people) if (hypot(p.position.x - c.x, p.position.z - c.z) < r) n++; return n; };
  if (ok('armor') && armorT <= 0 && played - lastHurt < 1) return 'armor'; if (ok('hammer') && bigTarget(2 * R + 3.5)) return 'hammer'; if (ok('surge') && near(min(9, 2 * R + 4)) >= 3) return 'surge'; if (ok('whip') && near(min(8, 2 * R + 2.6)) >= 2) return 'whip';
  if (ok('spike') && near(1.6 * R + 1.7)) return 'spike'; if (ok('swarm') && people.length) return 'swarm'; for (const k of ['spike', 'whip', 'surge', 'hammer']) if (ok(k)) return k; return null; }
function doSpecial(force) { if (state !== 'play' || spGlobal > 0 || frozeT > 0 || blob.G.air > 0.3 || blob.busy) return; const k = force || spPick(); if (!k) return; spCd[k] = SP[k].cd; spGlobal = 0.9; const c = blob.G.c; popup(V3(c.x, 1.2 * blob.R + 1.4, c.z), SP[k].n + '!', '#' + SPC[k].toString(16).padStart(6, '0')); growl(blob.R, 1); bs('maw', { big: blob.R }); blob.G.agit = 1; blob.G.gulp = 1; fx.glow(V3(c.x, 0.3, c.z), blob.R * 2.2, SPC[k], 0.35); SPF[k](); spLabT = 0; }
function spNew(st) { const nm = Object.keys(SP).filter((k) => SP[k].st === st).map((k) => SP[k].n); if (nm.length) after(1.5, () => { if (state === 'play') banner('NEW ATTACK: ' + nm.join(' + ') + '!'); }); }
function spTick(dt) { spGlobal -= dt; for (const k in spCd) spCd[k] -= dt; fragTick(dt);
  for (let i = spFx.length - 1; i >= 0; i--) { const F = spFx[i]; F.t += dt; F.tick(F); if (F.t >= F.dur) { for (const o of F.o) scene.remove(o); if (F.inst) F.inst.dispose(); spFx.splice(i, 1); } }
  if (armorMesh && armorMesh.parent) { armorT -= dt; const c = blob.G.c, R = blob.R, g = min(1, (4.5 - armorT) / 0.25) * (1 + 0.03 * sin(played * 14)); armorMesh.position.set(c.x, blob.G.y + 0.4 * R, c.z); armorMesh.scale.set((1.25 * R + 0.3) * g, (0.85 * R + 0.3) * g, (1.25 * R + 0.3) * g); armorMesh.rotation.y += dt * 0.7;
    if (armorT <= 0) { scene.remove(armorMesh); fx.sparks(V3(c.x, 0.6 * R + 0.4, c.z), 16, { speed: 5, up: 3, life: 0.5 }); } }
  if ((spLabT -= dt) < 0) { spLabT = 0.25; const el = $('blAtk'), k = blob.G.stage >= 1 ? spPick() : null; el.style.display = blob.G.stage >= 1 ? '' : 'none'; el.firstChild.textContent = k ? SP[k].b : 'WAIT'; el.classList.toggle('cd', !k || spGlobal > 0); } }
function spClear() { for (const F of spFx) { for (const o of F.o) scene.remove(o); if (F.inst) F.inst.dispose(); } spFx.length = 0; for (const f of frags) scene.remove(f.m); frags.length = 0; if (armorMesh) scene.remove(armorMesh); armorT = 0; spGlobal = 0; for (const k in spCd) delete spCd[k]; const el = $('blAtk'); if (el) el.style.display = 'none'; }
function fedOnArmy(n, kind) { for (let i = 0; i < n; i++) ate(kind, blob.G.c); }
const overBlob = () => V3(blob.G.c.x, blob.R, blob.G.c.z);
const foes = createFoes({ wet, scene, fx, blob, banner, popup, award, after, collide, ate, hurt, sfx: gs, foeK: () => RK.foe, played: () => played, bossBar, absorb: (x, z, r) => { for (const b of blds) if (!b.done && !b.poi && dist2(b, x, z) < r) { hitBuilding(b, 99, V3(b.cx, 0.5, b.cz)); return true; } return false; }, people: () => people, takePerson: (p) => { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); p.userData.caught = true; if (p.parent) p.parent.remove(p); }, poiBoxes: () => poiOrder.filter((k) => !pois[k].done).map((k) => pois[k].box),
  burn: (t) => { if (burnT <= 0) popup(overBlob(), 'ON FIRE! NO HEALING', '#ff9a3a'); burnT = max(burnT, t); }, slow: (t) => { if (slowT <= 0) popup(overBlob(), 'FOAMED! SLOWED', '#b6ff7a'); slowT = max(slowT, t); },
  shake: (t) => { if (shakeT <= 0) popup(overBlob(), 'SHAKEN!', '#c9a6ff'); shakeT = max(shakeT, t); }, freeze: (t) => { frozeT = t; brittleT = t + 4; popup(overBlob(), 'FROZEN!', '#8ff0ff'); }, knock: (nx, nz) => { knX = nx * 7; knZ = nz * 7; } });

// ---------- the army (Beam 'Em Up!'s): it shoots at shipState ----------
let blindT = 0, radarDown = false, radioDown = false, stink = false, nukeT = 0, hurtSfx = -9, dmgPop = 0, dmgPopT = -9;
const shipState = { pos: V3(), vel: blob.G.v, r: 1, get alive() { return state === 'play'; } };
function hurt(dmg, kind, at) { if (state !== 'play') return; lastHurt = played; if (armorT > 0) dmg *= 0.25; const c = blob.G.c, P = V3(c.x, 0.6 * blob.R + 0.5, c.z);
  if (nukeT > 0) { if (played - dmgPopT > 0.3) { dmgPopT = played; popup(P, 'BLOCKED!', '#ffd24a'); } return; }
  dmg *= RK.hurt * HURT_K * (HURT_LV[level - 1] || 1) * (brittleT > 0 ? 1.5 : 1); blob.hurt(dmg, at ? at.x : c.x, at ? at.z : c.z); stats.dmg = (stats.dmg || 0) + dmg; stats['d_' + kind] = (stats['d_' + kind] || 0) + dmg; /* (by who did it: for the balance robot) */ hurtK = min(1, hurtK + 0.15 + dmg * 0.06); jolt(min(0.55, 0.05 + dmg * 0.05));
  if (played - hurtSfx > 0.13) { hurtSfx = played; gs.hurt(); } dmgPop += dmg; if (played - dmgPopT > 0.35 || dmg >= 4) { popup(P, '-' + max(1, round(dmgPop)), '#ff6a5a'); dmgPop = 0; dmgPopT = played; }
  if (blob.G.hp <= 0) finish('dead'); }
const army = createArmy({ foeK: () => RK.foe, bossDown: () => {}, gunPow: () => 1, scene, fx, twisters, toScreen, edgeArrow, popup, banner, award, jolt, coach: () => false, coachSeen: () => true, inView: (p, y) => toScreen(p, y).on, flash: (v) => { flashT = max(flashT, v); },
  hurt: (d, k, p) => hurt(d, k, p), groundHit: (p, k) => groundHit(p, k), blast: (c, r, o) => blast(c, r, o), collide: (c) => collide(c.position, 0.15), status, after, free: (o) => { if (T) T.free(o); },
  stat: (k) => { stats[k] = (stats[k] || 0) + 1; }, poiCenters: () => poiOrder.filter((k) => !pois[k].done).map((k) => pois[k].center), miniDown: () => {}, shove: () => {}, pullR: 3, get beamOn() { return false; },
  get ship() { return shipState; }, get town() { return T; }, get level() { return level; }, get calm() { return level > 1 ? ARMY_CALM : 1; }, get played() { return played; }, get blind() { return blindT; }, get radarDown() { return radarDown; }, get radioDown() { return radioDown; } });
// a tendril lashes out at one of them (a tap, or by itself at whatever comes in reach)
function lash(tg) { blob.strike(tg.pos.x, tg.pos.z); const kind = tg.kind; after(0.16, () => { if (tg.ok && !tg.ok()) return; tg.hit(); if (FOOD[kind]) ate(kind, tg.pos); }); }
let lashT = 1, touchT = 0;
function fight(dt) { const c = blob.G.c, R = blob.R, st = blob.G.stage;
  if ((touchT -= dt) < 0) { touchT = 0.2; const n = army.hitArea(c, 0.55 * R + 0.2, { quiet: true }); if (n) fedOnArmy(n, 'soldier'); foes.touch(c, 0.55 * R + 0.2); /* trees, benches and lamp posts go down under it */ if (T.city.knock(c.x, c.z, 0.6 * R + 0.3, blob.G.v.x, blob.G.v.z)) T.freeKnocked(); }
  if ((lashT -= dt) < 0) { lashT = (1.6 - 0.15 * st) * (shakeT > 0 ? 1.8 : 1); const tg = foes.nearest(c, blob.reach() + 0.5) || army.nearest(c, blob.reach() + 0.5, st < 2); if (tg) lash(tg); } } /* (aircraft: only once it is a Hunter) */

// ---------- big targets ----------
const mapEl = $('taMap'), mapCtx = mapEl.getContext('2d'), poiMarks = []; let mapBase = null, mapT = 0;
const poiNeed = (k) => max(2, min(5, POI[k].hp - 1)), poiGoal = () => max(1, Math.ceil(poiOrder.length * 0.6)), poisDone = () => poiOrder.filter((k) => pois[k].done).length;
function drawBadge(k) { const P = pois[k], x = P.badgeCtx; x.clearRect(0, 0, 128, 160); x.fillStyle = '#1a0f2e'; x.beginPath(); x.arc(64, 64, 55, 0, 6.2832); x.fill(); x.lineWidth = 10; x.strokeStyle = '#ff5ae0'; x.stroke(); x.font = '62px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(POI[k].icon, 64, 70);
  x.font = 'bold 30px sans-serif'; x.fillStyle = '#ffd24a'; x.fillText('●'.repeat(P.hp) + '○'.repeat(P.max - P.hp), 64, 143); P.badgeTex.needsUpdate = true; }
function setupPoiHud() { poiOrder = Object.keys(pois).sort((a, b) => POI[a].hp - POI[b].hp || POI[a].pts - POI[b].pts);
  $('taPois').style.setProperty('--n', poiOrder.length); $('taPois').innerHTML = poiOrder.map((k) => '<span class="poiChip" id="poi_' + k + '"><em>' + POI[k].icon + '</em><b>S' + poiNeed(k) + '</b><i></i></span>').join('');
  for (const el of document.querySelectorAll('.poiArrow')) el.remove(); for (const g of poiMarks) { scene.remove(g); disposeTree(g); } poiMarks.length = 0;
  for (const k of poiOrder) { const P = pois[k], a = document.createElement('div'); a.className = 'poiArrow'; a.innerHTML = '<i>➤</i><em>' + POI[k].icon + '</em>'; document.body.appendChild(a); P.arrow = a; P.chip = $('poi_' + k); P.chip.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); goToPoi(k); });
    const g = new THREE.Group(), r = k === 'fair' ? 4.6 : 2.1; g.position.set(P.center.x, 0, P.center.z); const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.32, 40), new THREE.MeshBasicMaterial({ color: 0xff5ae0, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; g.add(ring);
    const c = document.createElement('canvas'); c.width = 128; c.height = 160; P.badgeCtx = c.getContext('2d'); P.badgeTex = new THREE.CanvasTexture(c); P.badgeTex.colorSpace = THREE.SRGBColorSpace; drawBadge(k);
    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.badgeTex, depthTest: false, transparent: true })); badge.renderOrder = 9; g.add(badge); g.userData = { ring, badge }; scene.add(g); P.mark = g; poiMarks.push(g); }
  const c = document.createElement('canvas'); c.width = T.cols * 4; c.height = T.rows * 4; const g = c.getContext('2d'); g.fillStyle = '#24403c'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#8fb0aa'; if (T.plan) paintMiniMap(g, T.maze, 4); /* a designed town: water, fields, roads and buildings told apart */ else for (let y = 0; y < T.rows; y++) for (let x = 0; x < T.cols; x++) if (!T.maze[y][x]) g.fillRect(x * 4, y * 4, 4, 4); mapBase = c; mapT = 0; }
function goToPoi(k) { const P = pois[k]; if (state !== 'play' || !P || P.done) return; banner('➤ ' + POI[k].icon + ' ' + POI[k].name + (blob.G.stage + 1 < poiNeed(k) ? '\nNEEDS S' + poiNeed(k) + ': KEEP EATING' : '')); moveTo = V3(P.center.x, 0, P.center.z); }
function hitPoi(k, at) { const P = pois[k]; if (P.done) return; const need = poiNeed(k);
  if (blob.G.stage + 1 < need && nukeT <= 0) { if (played - (P.noT || -9) > 1.6) { P.noT = played; popup(P.center.clone().setY(2.4), POI[k].icon + ' NEEDS S' + need + ': EAT MORE!', '#ff9a8a'); gs.ping(2); } return; }
  if (P.goo) return; P.goo = true; jolt(0.2); gulpPoi(k); /* the goo rolls over the whole target, then it is wrecked inside */ }
const blasts = [];
function wreckPoi(k) { const P = pois[k], c = P.center; P.done = true; P.solid.done = true; P.hp = 0; if (P.mark) { scene.remove(P.mark); disposeTree(P.mark); P.mark = null; } const g = new THREE.Group(); g.position.copy(c); scene.add(g);
  for (const hz of P.hz) { T.live(hz); for (const part of hz.parts || []) if (part.parent) g.attach(part); dropObstacle(hz.pos); }
  twisters.tear(g, c, new THREE.Box3().setFromObject(g).getSize(V3()), null, [], [], { collapse: true, now: true, from: V3(blob.G.c.x, 0, blob.G.c.z), power: 1.5 });
  award(POI[k].pts, c, POI[k].name); gs.wave(); gs.boom(); fx.explode(V3(c.x, 1, c.z), 2.2); flashT = 0.3; jolt(1); poiFx.play(k, c); stats.pois = (stats.pois || 0) + 1; ate('poi', c); popup(V3(blob.G.c.x, blob.R, blob.G.c.z), '+35 HEALTH! IT GROWS!', '#7dff3a'); gs.power();
  after(0.25, () => blast(c, k === 'fair' ? 4.4 : 3, { from: c })); if (P.chip) { P.chip.classList.remove('ready'); P.chip.classList.add('done', 'boom'); } if (P.arrow) P.arrow.style.display = 'none';
  const crowd = (n, kind) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), r = rnd(2, 5); addPerson(c.x + cos(a) * r, c.z + sin(a) * r, kind).userData.stun = played + 0.5; } };
  if (k === 'power') { banner("BLACKOUT! THE ARMY CAN'T SEE YOU"); blindT = 22; for (const [t, v] of [[0, 0.3], [0.16, 0.9], [0.34, 0.15], [0.55, 0.75], [0.8, 0.1], [1.05, 0.5]]) poiFx.after(t, () => lights(v)); poiFx.after(1.3, blackout); }
  else if (k === 'water') { banner('FLOOD! EVERYONE IS SWEPT OFF THEIR FEET'); for (const p of people) if (hypot(p.position.x - c.x, p.position.z - c.z) < 11) p.userData.stun = played + 6; }
  else if (k === 'fair') { banner("THE FAIR'S OVER! DINNER IS SERVED!"); crowd(14); }
  else if (k === 'cemetery') { banner('THE DEAD RISE! EAT THEM TOO!'); crowd(10, 'zombie'); }
  else if (k === 'weather') { radarDown = true; banner('RADAR DOWN! NO MORE AIRCRAFT'); }
  else if (k === 'radio') { radioDown = true; banner('OFF THE AIR! NO REINFORCEMENTS'); }
  else if (k === 'firestation') { banner('NO FIRE CREWS! THE TOWN BURNS'); blds.filter((x) => !x.done && x.burnT == null).map((x) => [hypot(x.pos.x - c.x, x.pos.z - c.z), x]).filter((e) => e[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 5).forEach((e) => ignite(e[1])); }
  else if (k === 'police') { banner('JAILBREAK! FRESH MEAT!'); crowd(12, 'convict'); }
  else if (k === 'sewage') { banner('STINK BOMB! NOBODY CAN RUN'); stink = true; }
  else if (k === 'nuclear') { banner('☢️ MELTDOWN! NUKULAR BLOB!'); flashT = 1.2; after(0.25, () => gs.boom()); goNuke(c); nukeT = 14; blob.G.hp = 100; blob.setSkin('nukular'); } }
function goNuke(c) { const at = V3(c.x, 0, c.z); let done = 0; blasts.push(nukeBlast(scene, at, NUKE_R, { kind: 'nuke', secs: 1.8, onRadius: (r) => { if (r - done < 1.2) return; done = r; for (const x of blds) if (!x.done && bDist(x, at.x, at.z) - (x.foot ? 1.15 : 0) < r) crumble(x, at); if (T && T.water) { T.water.splash(at.x + rnd(-0.5, 0.5) * r, at.z + rnd(-0.5, 0.5) * r, 4); T.water.stir(at.x, at.z, r, 1, 'storm'); } army.hitArea(at, r); for (const p of people) if (hypot(p.position.x - at.x, p.position.z - at.z) < r) p.userData.stun = played + 6; } })); }
function lights(v) { for (const x of blds) for (const m of x.b.userData.fade || []) if (m.emissiveIntensity != null) { if (m.userData.glow0 == null) m.userData.glow0 = m.emissiveIntensity; m.emissiveIntensity = m.userData.glow0 * v; } setBakedGlow(v); }
function blackout() { hemi.intensity *= 0.55; sun.intensity *= 0.6; blob.setLight(0.35); for (const x of blds) for (const m of x.b.userData.fade || []) if (m.emissiveIntensity != null) m.emissiveIntensity = 0.04; setBakedGlow(0.04); }

// ---------- the minimap: the town, the crowds (green), the army (red), the big targets and the blob. Tap it to go there ----------
const right = V3(), upv = V3(); const mapScale = (px) => (px / 2) / (hypot(T.cols, T.rows) * CELL / 2);
function drawMini() { const dpr = min(2, devicePixelRatio || 1), S = round(mapEl.clientWidth * dpr) || 1; if (mapEl.width !== S) mapEl.width = mapEl.height = S;
  const g = mapCtx, k = mapScale(S), P2 = (x, z) => [S / 2 + k * (right.x * x + right.z * z), S / 2 - k * (upv.x * x + upv.z * z)];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, 6.2832); g.clip();
  g.setTransform(k * right.x, -k * upv.x, k * right.z, -k * upv.z, S / 2, S / 2); if (mapBase) g.drawImage(mapBase, -T.cols * CELL / 2, -T.rows * CELL / 2, T.cols * CELL, T.rows * CELL);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#7dff3a'; const ds = 1.6 * dpr; for (const p of people) { const [x, y] = P2(p.position.x, p.position.z); g.fillRect(x - ds / 2, y - ds / 2, ds, ds); } g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const kk of poiOrder) { const P = pois[kk], [x, y] = P2(P.center.x, P.center.z); if (P.done) { g.font = 'bold ' + (13 * dpr) + 'px sans-serif'; g.fillStyle = '#7dff3a'; g.fillText('✓', x, y); } else { g.fillStyle = '#ff5ae066'; g.beginPath(); g.arc(x, y, 9 * dpr, 0, 6.2832); g.fill(); g.font = (13 * dpr) + 'px sans-serif'; g.fillText(POI[kk].icon, x, y); } }
  for (const r of army.runs) { const a = P2(r.c.x - r.dir.x * 30, r.c.z - r.dir.z * 30), e = P2(r.c.x + r.dir.x * 30, r.c.z + r.dir.z * 30); g.strokeStyle = '#ff3a2a'; g.lineWidth = 3 * dpr; g.setLineDash([4 * dpr, 3 * dpr]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.stroke(); g.setLineDash([]); }
  army.eachDot((p, kind) => { const [x, y] = P2(p.x, p.z); if (kind === 'gunship' || kind === 'jet') { g.fillStyle = kind === 'jet' ? '#ff5a4a' : '#9fe8ff'; g.font = 'bold ' + (11 * dpr) + 'px sans-serif'; g.fillText(kind === 'jet' ? '✈' : '🚁', x, y); } else { g.fillStyle = kind === 'launcher' ? '#ff9a3a' : '#ff4a3a'; const s = 3 * dpr; g.fillRect(x - s / 2, y - s / 2, s, s); } });
  g.fillStyle = '#ff7a3a'; for (const s of army.soldiers) { const [x, y] = P2(s.position.x, s.position.z); g.fillRect(x - ds / 2, y - ds / 2, ds, ds); }
  { const [x, y] = P2(blob.G.c.x, blob.G.c.z); g.fillStyle = '#c9a6ff'; g.strokeStyle = '#ffffff'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(x, y, max(3.5 * dpr, blob.R * k), 0, 6.2832); g.fill(); g.stroke(); } g.restore(); }
mapEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (state !== 'play') return; const r = mapEl.getBoundingClientRect(), k = mapScale(r.width), a = (e.clientX - r.left - r.width / 2) / k, b = -(e.clientY - r.top - r.height / 2) / k; moveTo = V3(right.x * a + upv.x * b, 0, right.z * a + upv.z * b); mapT = 0; });

// ---------- touch, mouse and keys ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(V3(0, 1, 0), 0), hitP = V3();
const toGround = (x, y) => { ndc.set(x / innerWidth * 2 - 1, -y / innerHeight * 2 + 1); ray.setFromCamera(ndc, CF.view(cam)); const p = V3(); return ray.ray.intersectPlane(ground, p) ? p : null; };
let press = null, moveTo = null, stuckT = 0, pounceCd = 0; const stick = $('taStick'), knob = $('taKnob'), keys = new Set();
let zoom = 1; try { zoom = +localStorage.getItem('bl_zoom') || 1; } catch { zoom = 1; } const setZoom = (z) => { zoom = max(0.7, min(1.9, z)); try { localStorage.setItem('bl_zoom', String(zoom)); } catch { /* ignore */ } };
$('taZoomIn').addEventListener('click', () => setZoom(zoom * 0.85)); $('taZoomOut').addEventListener('click', () => setZoom(zoom * 1.18));
function tapAt(x, y) { const p = toGround(x, y); if (!p) return; const c = blob.G.c, R = blob.R, rc = blob.reach(), far = (q) => hypot(q.x - c.x, q.z - c.z);
  const ft = foes.pick((pos) => { const s = toScreen(pos, pos.y || 0); return hypot(s.x - x, s.y - y); }); if (ft) { if (far(ft.pos) < rc * 1.5 + 1) lash(ft); else moveTo = V3(ft.pos.x, 0, ft.pos.z); return; }
  const tg = army.pick((pos) => { const s = toScreen(pos, pos.y || 0); return hypot(s.x - x, s.y - y); });
  if (tg) { if (far(tg.pos) < rc * 1.5 + 1 && (blob.G.stage >= 2 || (tg.kind !== 'jet' && tg.kind !== 'gunship'))) lash(tg); else { moveTo = V3(tg.pos.x, 0, tg.pos.z); if (tg.kind === 'jet' || tg.kind === 'gunship') popup(V3(c.x, R, c.z), blob.G.stage < 2 ? 'TOO SMALL TO REACH IT!' : 'OUT OF REACH!', '#ff9a8a'); } return; }
  for (const k of poiOrder) if (!pois[k].done && ray.ray.intersectsBox(pois[k].box)) { goToPoi(k); return; }
  let nb = null, nd = 1e9; for (const b of blds) { if (b.done || !ray.ray.intersectBox(b.box, hitP)) continue; const d = hitP.distanceTo(ray.ray.origin); if (d < nd) { nd = d; nb = b; } }
  if (nb) { const d = dist2(nb, c.x, c.z); if (d < rc) { blob.strike(nb.cx, nb.cz); if (!canEat(nb, R)) after(0.2, () => hitBuilding(nb, 1 + (blob.G.stage >= 3 ? 1 : 0), V3(nb.cx, min(nb.h * 0.5, 1.5), nb.cz))); } else moveTo = V3(nb.cx, 0, nb.cz); return; }
  if (far(p) <= rc) blob.strike(p.x, p.z); else moveTo = V3(p.x, 0, p.z); }
function doPounce(dx, dz) { if (state !== 'play' || pounceCd > 0 || frozeT > 0) return; if (dx == null) { const m = blob.G.move, pr = blob.G.prey, f = blob.G.face, c = blob.G.c; if (m) { dx = m.x; dz = m.y; } else if (pr) { dx = pr.x - c.x; dz = pr.z - c.z; } else { dx = f.x; dz = f.z; } } pounceCd = 1.1; moveTo = null; blob.pounce(dx, dz); }
canvas.addEventListener('pointerdown', (e) => { unlockAudio(); bUnlock(); if (state !== 'play' || press) return; press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), hist: [[e.clientX, e.clientY, performance.now()]], moved: false }; try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
canvas.addEventListener('pointermove', (e) => { if (!press || e.pointerId !== press.id) return; const now = performance.now(); press.hist.push([e.clientX, e.clientY, now]); while (press.hist.length > 2 && now - press.hist[0][2] > 120) press.hist.shift();
  const dx = e.clientX - press.x, dy = e.clientY - press.y, d = hypot(dx, dy); if (d > 12) press.moved = true;
  if (press.moved) { const a = toGround(press.x, press.y), b = toGround(e.clientX, e.clientY); if (a && b) { const wx = b.x - a.x, wz = b.z - a.z, wd = hypot(wx, wz) || 1; blob.G.move = { x: wx / wd, y: wz / wd }; moveTo = null; }
    stick.style.display = 'block'; stick.style.left = press.x + 'px'; stick.style.top = press.y + 'px'; const k = min(1, d / 55); knob.style.transform = 'translate(-50%, -50%) translate(' + (dx / (d || 1) * 36 * k) + 'px,' + (dy / (d || 1) * 36 * k) + 'px)'; } });
function endPress(e) { if (!press || e.pointerId !== press.id) return; const now = performance.now(), dt = now - press.t, dx = e.clientX - press.x, dy = e.clientY - press.y, d = hypot(dx, dy), h0 = press.hist[0], v = hypot(e.clientX - h0[0], e.clientY - h0[1]) / max(1, now - h0[2]);
  if (state === 'play') { if (!press.moved) tapAt(e.clientX, e.clientY); else if (dt < 320 && d > 35 && v > 0.6) { const a = toGround(h0[0], h0[1]), b = toGround(e.clientX, e.clientY); if (a && b) doPounce(b.x - a.x, b.z - a.z); } }
  blob.G.move = null; press = null; stick.style.display = 'none'; }
canvas.addEventListener('pointerup', endPress); canvas.addEventListener('pointercancel', endPress);
$('blAtk').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); unlockAudio(); bUnlock(); doSpecial(); });
$('blPounce').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); unlockAudio(); bUnlock(); doPounce(); });
const KEYS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', (e) => { if (KEYS[e.code]) { keys.add(e.code); e.preventDefault(); } else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) doPounce(); } else if (e.code === 'KeyE' || e.code === 'KeyF') { if (!e.repeat) doSpecial(); } else if (e.key === 'Escape' || e.key === 'p') togglePause(); else if (e.key === '+' || e.key === '=') setZoom(zoom * 0.85); else if (e.key === '-' || e.key === '_') setZoom(zoom * 1.18); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); press = null; blob.G.move = null; stick.style.display = 'none'; });
let keyWas = false;
function steer(dt) { pounceCd -= dt; const c = blob.G.c;
  if (keys.size) { let sx = 0, sy = 0; for (const k of keys) { sx += KEYS[k][0]; sy += KEYS[k][1]; } if (sx || sy) { const a = toGround(innerWidth / 2, innerHeight / 2), b = toGround(innerWidth / 2 + sx * 100, innerHeight / 2 + sy * 100); if (a && b) { const wx = b.x - a.x, wz = b.z - a.z, wd = hypot(wx, wz); blob.G.move = { x: wx / wd, y: wz / wd }; keyWas = true; moveTo = null; } } return; }
  if (keyWas) { blob.G.move = null; keyWas = false; } if (press) return;
  if (moveTo) { const dx = moveTo.x - c.x, dz = moveTo.z - c.z, d = hypot(dx, dz); stuckT = hypot(blob.G.v.x, blob.G.v.z) < 0.3 ? stuckT + dt : 0; if (d < 0.35 * blob.R + 0.35 || stuckT > 2.2) { moveTo = null; stuckT = 0; blob.G.move = null; } else blob.G.move = { x: dx / d, y: dz / d }; } }

// ---------- it hunts by itself: the title screen, and the test robot ----------
let bot = false, autoT = 0, autoLeap = rnd(4, 7);
function autoTick(dt) { autoT -= dt; autoLeap -= dt; const c = blob.G.c, R = blob.R; if (autoT > 0) return; autoT = rnd(0.25, 0.5);
  let best = null, bd = 1e9; const edge = (x, z) => max(0, abs(x) - T.lim.x + 4, abs(z) - T.lim.z + 4) * 3; for (const p of people) { if (p.userData.caught) continue; const d = hypot(p.position.x - c.x, p.position.z - c.z) + edge(p.position.x, p.position.z); if (d < bd) { bd = d; best = p.position; } }
  for (const b of blds) { if (b.done) continue; const d = dist2(b, c.x, c.z) * (canEat(b, R) ? 0.6 : 1.5); if (d < bd) { bd = d; best = V3(b.cx, 0, b.cz); } }
  if (state === 'play') for (const k of poiOrder) { const P = pois[k]; if (P.done || blob.G.stage + 1 < poiNeed(k)) continue; const d = hypot(P.center.x - c.x, P.center.z - c.z) * 0.5; if (d < bd) { bd = d; best = P.center; } }
  if (!best) { blob.G.move = { x: cos(blob.G.t * 0.3), y: sin(blob.G.t * 0.3) }; return; } const dx = best.x - c.x, dz = best.z - c.z, d = hypot(dx, dz) || 1;
  if (autoLeap < 0 && d > 2.5) { autoLeap = rnd(4, 8); blob.G.move = null; blob.pounce(dx, dz, min(d + 0.3, 2.4 * R + 2.6)); return; }
  if (d < blob.reach() && Math.random() < 0.4) { blob.G.move = null; blob.strike(best.x + dx / d * 0.4, best.z + dz / d * 0.4); return; } blob.G.move = { x: dx / d, y: dz / d }; }

// ---------- the HUD ----------
const hudCache = {}; const setT = (id, v) => { v = String(v); if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } };
const setC = (id, cls, on) => { const k = id + '.' + cls; if (hudCache[k] !== on) { hudCache[k] = on; $(id).classList.toggle(cls, on); } };
const pct = () => round((bDone / totalB) * 100);
function hud() { const G = blob.G, R = blob.R, i = stageOf(R), lo = STAGES[i][0] || 0.5, hi = STAGES[i + 1] ? STAGES[i + 1][0] : lo * 1.4, done = poisDone(), goal = poiGoal();
  const E = MODE === 'endless'; setT('buCount', '🍽 ' + abd + (E ? '' : '/' + L().eat)); setC('buCount', 'ok', !E && abd >= L().eat); setT('buE', 'S' + (i + 1)); const w = round(max(0, min(1, (R - lo) / (hi - lo))) * 100) + '%'; if (hudCache.grow !== w) { hudCache.grow = w; $('buGrowFill').style.width = w; }
  const m = E ? played : max(0, tLeft), ts = floor(m / 60) + ':' + String(floor(m % 60)).padStart(2, '0'); setT('taTime', ts); setC('taTime', 'red', !E && tLeft < 20); setT('taScore', score); setT('taTargets', ' ' + done + (E ? '' : '/' + poiOrder.length)); setT('taNeed', E ? '🎯 TARGETS' : done >= goal ? '🎯 DONE ✓' : '🎯 NEED ' + (goal >= poiOrder.length ? 'ALL' : goal)); setC('taTargets', 'ok', !E && done >= goal); /* (out of all the town's targets, as the score page counts them, with the number the town asks for above it: Dec 21 2026) */ setT('taPct', '🏚 ' + pct() + '%' + (E ? '' : ' / ' + L().goal + '%')); setC('taPct', 'ok', !E && pct() >= L().goal);
  const h = round(G.hp) + '%'; if (hudCache.hp !== h) { hudCache.hp = h; $('buEnergyFill').style.width = h; } setC('buEnergy', 'low', G.hp < 25); setC('buEnergy', 'mid', G.hp >= 25 && G.hp < 55); setC('buEnergy', 'nuke', nukeT > 0);
  const s = toScreen(G.c, 1.5 * R + 1.1); $('buEnergy').style.transform = 'translate(' + s.x + 'px,' + s.y + 'px) translate(-50%, -100%)';
  for (const k of poiOrder) { const P = pois[k]; if (P.done) continue; const ok = i + 1 >= poiNeed(k) || nukeT > 0; if (P.ok !== ok) { P.ok = ok; P.chip.classList.toggle('ready', ok); P.arrow.classList.toggle('ready', ok); } edgeArrow(P.arrow, P.center, true);
    if (P.mark) { const u = P.mark.userData, view = cam.top - cam.bottom; u.badge.scale.set(view * 0.06, view * 0.075, 1); u.badge.position.y = 4.4 + view * 0.03 + sin(played * 3.2) * 0.3; u.ring.material.opacity = (0.45 + sin(played * 5) * 0.2) * (ok ? 1 : 0.3); u.badge.material.opacity = ok ? 1 : 0.4; } }
  if (G.hp < 25 && state === 'play') status('🩸 HEALTH LOW! EAT SOMEONE!'); }

// ---------- skins: what it is made of. The first three are free; the rest open as you beat the towns ----------
const skinOpen = (k) => k === 'blob' || getOwned().includes('blob:' + k) || !!memSkin[k]; const memSkin = {}; /* (memSkin: tests only) */
let skin = 'blob'; { const e = getEquipped().blob, k = e ? e.slice(5) : 'blob'; if (BLOB_SKINS[k] && !BLOB_SKINS[k].hidden) skin = k; } if (!skinOpen(skin)) skin = 'blob';
function blobPrize(won, goes) { let n = 0, got = false; const go = Math.random() < (won ? 0.6 : 0.05) ? (Math.random() * goes) | 0 : -1;
  return () => { const i = n++; if (got || i !== go) return null; const own = getOwned(), cl = BLOB_KEYS.filter((k) => k !== 'blob' && !own.includes('blob:' + k)); if (!cl.length) return null; const k = cl[(Math.random() * cl.length) | 0]; grantSkin('blob:' + k); equip('blob', 'blob:' + k); got = true; return { kind: 'skin', text: 'NEW SKIN: ' + BLOB_SKINS[k].name + ' BLOB! It is on for your next round.' }; }; }
function setSkin(k) { if (!BLOB_SKINS[k] || !skinOpen(k)) return; skin = k; if (nukeT <= 0) blob.setSkin(k); if (!memSkin[k] || getOwned().includes('blob:' + k)) equip('blob', k === 'blob' ? null : 'blob:' + k); drawSkins(); }
/* the newest skin won (here, in the prize games or the shop) is the one equipped: every round starts in it */
function wornSkin() { const e = getEquipped().blob, k = e ? e.slice(5) : 'blob'; if (BLOB_SKINS[k] && !BLOB_SKINS[k].hidden && skinOpen(k) && k !== skin) { skin = k; blob.setSkin(k); } }
/* pause menu: CHOOSE SKIN like the other games; the blob bursts out of its old goo in the new colour and play resumes */
function skinSwap(k) { const c = blob.G.c, R = blob.R, old = BLOB_SKINS[skin]; blob.splat(c.x, c.z, R * 1.6, 0.9, 12); skin = k; blob.setSkin(k); const S = BLOB_SKINS[k]; spBoom(c.x, c.z, R * 2.4, S.vein || S.rim || 0x7a4dff, 0.08, 0.5); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; blob.drop(V3(c.x + Math.cos(a) * R * 0.7, R * 0.6, c.z + Math.sin(a) * R * 0.7), V3(Math.cos(a) * 5, 6, Math.sin(a) * 5), R * 0.22); } bs('gulp', { kind: 'building' }); gs.whoosh(); popup(V3(c.x, R, c.z), S.name + ' BLOB!', '#' + (S.rim || 0xc9a6ff).toString(16).padStart(6, '0')); void old; drawSkins(); }
function pauseSkins() { pauseSkinRow($('taPaused'), '🦠', 'blob', BLOB_KEYS.filter((k) => k !== 'blob' && !BLOB_SKINS[k].hidden).map((k) => ['blob:' + k, BLOB_SKINS[k].name + ' BLOB']), (id) => { const k = id ? id.slice(5) : 'blob'; if (k !== skin) { if (nukeT > 0 || !BLOB_SKINS[k]) return false; skinSwap(k); } if (state === 'paused') togglePause(); return true; }); }
function drawSkins() { for (const host of document.querySelectorAll('.blSkins')) { host.innerHTML = BLOB_KEYS.filter(skinOpen).map((k) => { const S = BLOB_SKINS[k], open = skinOpen(k); return '<button class="blSkin' + (k === skin ? ' on' : '') + (open ? '' : ' lock') + '" data-k="' + k + '"><i>' + (open ? S.icon : '🔒') + '</i><b>' + S.name + '</b>' + (open ? '' : '<small>BEAT TOWN ' + S.lv + '</small>') + '</button>'; }).join('') + (host.closest('#taPaused') ? '' : '<button class="blSkin shop" data-shop="1"><i>🎨</i><b>SKIN SHOP</b></button>'); } }
for (const host of document.querySelectorAll('.blSkins')) host.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; gs.click && gs.click(); if (b.dataset.shop) { location.href = 'store.html?from=blob'; return; } setSkin(b.dataset.k); });

// ---------- flow ----------
soundToggle($('taStart'), $('taPaused')); playerButton($('taPaused'), $('taPaused').querySelector('.menuBtn')); diffPicker($('taLevels'), 'bl'); skipSongBtn($('ta')); eraPicker($('taLevels'), () => { level = unlocked(); drawLevels(); }); seasonPicker($('eraRow'));
gameMusic($('taPaused'), SONGS_ALL); radioButton($('taPaused'), $('taPaused').querySelector('.menuBtn')); soundsMenu($('taPaused')); graphicsBtn($('taPaused'));
const fsMode = initFullscreen(() => state === 'play' || state === 'outro');
/* ---------- DAILY CHALLENGE, TOWN STREAK and ENDLESS (fun.js; Dec 13 2026, Sean: Blob and Horde Havoc! get them too). ENDLESS: The Sprawl
   with no clock and no goals. A WAVE every 45 seconds makes the army come bigger and hit harder (RK.foe, RK.hurt), a crowd walks into
   town each wave and a few people every twelve seconds between, and crews put eaten buildings back a minute or so later (rebuild.js:
   from a copy of the real building, taken as it went). It ends when the blob's health is gone ---------- */
const waves = makeWaves({ every: 45 }); let arriveT = 12;
const rebuilder = makeRebuilder({ scene, fx, delay: 60, build: 4, max: 3, busy: (x) => !x.done || hypot(x.cx - blob.G.c.x, x.cz - blob.G.c.z) < 0.8 * blob.R + max(x.w, x.d) * 0.7 + 1, /* (not under the blob) */
  done(x, G) { T.city.group.attach(G); x.done = false; x.melt = null; x.burnT = null; x.obj = x.b = G; bDone = max(0, bDone - 1); if (x.ob0) T.city.obstacles.push(x.ob0); if (toScreen(x.pos, 1).on) popup(V3(x.pos.x, x.h, x.pos.z), '🏗️ REBUILT', '#ffd24a'); } });
function gone(b) { if (MODE !== 'endless' || state !== 'play' || b.poi) return; b.ob0 = T.city.obstacles.find((o) => abs(o.x - b.pos.x) < 0.3 && abs(o.z - b.pos.z) < 0.3) || b.ob0; rebuilder.wrecked(b, played); }
function arrive(n) { for (let g = 0; g < Math.ceil(n / 5) && people.length < 300; g++) { let w = null; for (let k = 0; k < 12 && !w; k++) { const c = roadW(T.roads[(Math.random() * T.roads.length) | 0]); if (hypot(c.x - blob.G.c.x, c.z - blob.G.c.z) > 9) w = c; } if (!w) continue; for (let i = 0; i < 5; i++) addPerson(w.x + rnd(-0.8, 0.8), w.z + rnd(-0.8, 0.8)); } }
function endlessTick(dt) {
  if (waves.tick(dt)) { RK.foe = waves.foe; RK.hurt = waves.hurt; banner('🌊 WAVE ' + waves.n + '!\nMORE OF THEM, AND MEANER'); gs.wave(); jolt(0.4); $('taLevel').textContent = '♾️ ENDLESS · WAVE ' + waves.n; arrive(20 + 4 * waves.n); }
  if ((arriveT -= dt) <= 0) { arriveT = 12; arrive(6); } rebuilder.tick(dt, played); }
function start() { setTimeout(SWEEP.sweep, 0); /* (once this round is built: free the last one) */ endClear(); goalBtn.hide(); wornSkin(); if (MODE === 'streak') level = streakLevel(LEVELS.length); if (MODE === 'endless') { level = LEVELS.length; waves.reset(); arriveT = 12; } rebuilder.clear(); RK = roundK('bl', level); bossBar(null); comboHud(1, 0); fsMode.play(); if (!noSave) saveLast('bl', level); unlockAudio(); firstSong('bl', 'music/the-whole-damn-world.mp3'); /* the first round ever opens on the blob's own song */ bUnlock(); roundId++; timers.length = 0; bot = false;
  buildWorld(); setupPoiHud(); blob.setSkin(skin); blob.setLight(1); blob.setMass(START_M); blob.G.hp = 100; blob.G.move = null; stageWas = 0;
  score = 0; chain = 0; lastHit = -9; tLeft = round(L().time * RK.time); played = 0; abd = 0; stats = {}; blindT = nukeT = 0; radarDown = radioDown = stink = false; moveTo = null; press = null; outro = null; hurtK = 0; dmgPop = 0; dmgPopT = hurtSfx = -9; lashT = 2; smashT = 0;
  army.spawnTown(); foes.reset(level, T.lim); meltClear(); burnT = slowT = shakeT = frozeT = brittleT = 0; knX = knZ = 0; for (const s of ['taStart', 'taEnd', 'taPaused', 'taPrize']) $(s).classList.add('hidden'); $('ta').classList.remove('hidden');
  state = 'play'; $('buEnergy').classList.remove('off'); playSongs(); gs.whoosh(); banner(MODE === 'endless' ? '♾️ ENDLESS: ' + L().name.toUpperCase() : 'LEVEL ' + level + ': ' + L().name.toUpperCase()); after(3.4, /* (once the era's title card has gone: on a wide screen it sat on top of these words; and they stay up long enough to read) */ () => banner(MODE === 'endless' ? '♾️ ENDLESS\nTHEY KEEP COMING.\nHOW LONG CAN YOU LAST?' : 'EAT ' + L().eat + ' PEOPLE\nWRECK ' + L().goal + '% OF TOWN\nTAKE OUT ' + poiGoal() + ' BIG TARGETS', MODE === 'endless' ? 0 : 4.5));
  renderer.compile(scene, cam); $('taLevel').textContent = MODE === 'endless' ? '♾️ ENDLESS · WAVE 1' : 'L' + level + ' · ' + L().name + (RK.tag ? ' · ' + RK.tag : ''); for (const k in hudCache) delete hudCache[k]; measureHud(); look.set(0, 0, 0); }
function togglePause() { if (state === 'play') { state = 'paused'; press = null; blob.G.move = null; stick.style.display = 'none'; stopMusic(); drawSkins(); pauseSkins(); $('taPaused').classList.remove('hidden'); } else if (state === 'paused') { state = 'play'; $('taPaused').classList.add('hidden'); playSongs(); } }
let timeBonus = 0;
function finish(kind) { if (state !== 'play') return; if (goalBtn.on) kind = 'win'; /* the goals were met before it stayed on */ goalBtn.hide(); state = 'outro'; outro = { kind, t: 0 }; bossBar(null); comboHud(1, 0); clearTips(); moveTo = null; press = null; blob.G.move = null; stick.style.display = 'none'; for (const k of poiOrder) if (pois[k].arrow) pois[k].arrow.style.display = 'none';
  if (kind === 'win') { timeBonus = round(tLeft) * 60; score += timeBonus; banner('🏆 THE TOWN IS YOURS!'); if (timeBonus) popup(V3(blob.G.c.x, blob.R, blob.G.c.z), '+' + timeBonus + ' TIME BONUS', '#ffd24a'); gs.power(); after(0.4, () => gs.wave()); }
  else if (kind === 'dead') { banner('💀 SPLATTERED!'); bs('hurt', { big: blob.R }); jolt(0.8); flashT = 0.25; fx.shock(V3(blob.G.c.x, 0.1, blob.G.c.z), 2 + blob.R * 2, 0x2a2440, 0.5); }
  else banner("⏰ TIME'S UP!"); if (MODE !== 'endless') endCard(kind === 'win'); endingArm('bl', (kind === 'win') && MODE === 'normal' && level === LEVELS.length); /* the last level beaten: the game's film plays before the prize game */ }
function outroTick(dt) { const o = outro; o.t += dt; runTimers(dt); played += dt; if (o.kind === 'dead') blob.setMass(max(2.2, blob.G.m * (1 - dt * 1.6))); blob.update(dt, cam); army.update(dt); for (let i = blasts.length - 1; i >= 0; i--) if (!blasts[i].update(dt)) blasts.splice(i, 1); setT('taScore', score); if (o.t >= 2.8) finishNow(); }
function finishNow() { state = 'over'; stopMusic(); clearTips(); army.clear(); foes.clear(); $('buEnergy').classList.add('off'); for (const o of pops) { o.t = 0; o.el.style.display = 'none'; }
  const done = poiOrder.filter((k) => pois[k].done), kind = outro ? outro.kind : 'time', cleared = kind === 'win', p = pct(), lv = level, n = (k) => stats[k] || 0, was = unlocked();
  if (streakEnd(cleared, score, () => start())) return; /* a town streak goes straight on to the next town */
  let best = 0; const bk = MODE === 'endless' ? 'bl_best_endless' : bestKey('bl', level); try { best = +localStorage.getItem(bk) || 0; if (score > best) { best = score; if (!noSave) localStorage.setItem(bk, String(score)); } } catch { /* ignore */ }
  const scoreCoins = floor(score * RK.coins / 10000) / 100; if (scoreCoins > 0 && !noSave) addCoins(scoreCoins);
  if (cleared && !noSave) markWon('bl', level);
  if (cleared && level < LEVELS.length && unlocked() <= level) { if (noSave) memOpen = level + 1; else try { localStorage.setItem(levelKey('bl'), String(level + 1)); } catch { /* ignore */ } }
  
  const newSkins = BLOB_KEYS.filter((k) => cleared && (BLOB_SKINS[k].lv || 0) === lv);
  $('taEndTitle').innerHTML = cleared ? (level >= 5 ? L().name.toUpperCase().replace('THE ', '') + '<br>DEVOURED!' : 'LEVEL ' + level + '<br>CLEARED') : kind === 'dead' ? 'SPLATTERED!' : "TIME'S<br>UP";
  $('taAgain').textContent = cleared && level < LEVELS.length ? 'NEXT LEVEL' : cleared ? 'PLAY AGAIN' : 'TRY AGAIN';
  $('taGoalLine').textContent = cleared ? (level < LEVELS.length ? 'Level ' + (level + 1) + ' unlocked: ' + LEVELS[level].name + '.' : 'Every town eaten. There is nothing left but you.')
    : kind === 'dead' ? 'Your health ran out. Every hit shrinks you: eat people, cars and soldiers to heal and grow back (' + abd + ' of ' + L().eat + ' eaten, ' + p + '% of the town wrecked, goal ' + L().goal + '%).'
    : 'Eat ' + L().eat + ' people, wreck ' + L().goal + '% of ' + L().name + ' and take out ' + poiGoal() + ' big targets to clear it (you got ' + abd + ', ' + p + '% and ' + done.length + ').';
  { const host = $('taGoalLine'); if (!noSave) awardStars('bl', lv, [['Clear the town', cleared], ['Finish with half your health', cleared && blob.G.hp >= 50], ['Wreck every big target', cleared && done.length >= poiOrder.length]], host); if (cleared) dailyWon(host); streakLine(host);
    if (MODE === 'endless') { host.textContent = 'Your health ran out. Every hit shrinks you: eat people, cars and soldiers to heal and grow back.'; endlessOver(host, waves.n, played, score); }
    if (newSkins.length) { const u = document.createElement('div'); u.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:10px;border:2px solid #7dff3a;background:#0e2a0acc;color:#7dff3a;font-weight:900;font-size:15px;box-shadow:0 0 14px #7dff3a66'; u.innerHTML = '🏆 NEW SKIN' + (newSkins.length > 1 ? 'S' : '') + ': <b>' + newSkins.map((k) => BLOB_SKINS[k].icon + ' ' + BLOB_SKINS[k].name).join(' AND ') + '</b><br><small style="color:#cfe8c8;font-weight:700;font-size:11px">Put it on from the start screen or the pause menu.</small>'; host.appendChild(u); } }
  if (cleared && level < LEVELS.length && MODE === 'normal') level++; if (!noSave) saveLast('bl', level); drawLevels(); drawSkins(); void was;
  $('taStats').innerHTML = [...(cleared && timeBonus ? [['⏱ Time bonus', '+' + timeBonus]] : []), ['People eaten', n('person')], ['Cars eaten', n('car')], ['Soldiers eaten', n('soldier')], ['Buildings', bDone + ' / ' + totalB + ' (' + p + '%)'], ['Swallowed whole', n('swallowed')], /* (two short lines: as one long one it ran over the next column on a small screen, Dec 21 2026) */ ['Tanks crushed', n('tanks')], ['Aircraft pulled down', n('aircraft')],
    ['Big targets', done.length + ' / ' + poiOrder.length + ' ' + done.map((k) => POI[k].icon).join('')], ['Biggest size', STAGES[stats.top || 0][1]], ['Damage taken', round(n('dmg'))], ['Score', score], ['Score coins', '+' + scoreCoins + ' 🪙'], ['Best', best]].map(([a, b]) => '<tr><td>' + a + '</td><td>' + b + '</td></tr>').join('');
  const goes = min(3, 1 + (cleared ? 1 : 0) + floor(done.length / 2));
  if (testing) { $('ta').classList.add('hidden'); $('taEnd').classList.remove('hidden'); return; }
  showPrizes($('taChests'), goes, '1 go, +1 for clearing the level, +1 for every 2 big targets destroyed (max 3)', () => { location.href = 'store.html?from=blob'; }, blobPrize(!roundLost(cleared, waves.n), goes), () => { $('taPrize').classList.add('hidden'); $('taEnd').classList.remove('hidden'); }, undefined, (x) => x.cat === 'blob', roundLost(cleared, waves.n)); /* (waves.n: how far an endless run got; other rounds ignore it) */
  $('ta').classList.add('hidden'); $('taPrize').classList.remove('hidden'); }
const HOWTO = [
  ['<img src="blob-icon.svg" alt="" class="blobIco" style="width:1.05em;height:1.05em;vertical-align:-0.18em">', 'Crawl', 'Drag anywhere to crawl. Tap a far spot, or the minimap, and it crawls there. On a computer: WASD or the arrow keys.'],
  ['🍽', 'Eat to grow and heal', 'Roll over people and cars to swallow them. Everything you eat makes you bigger and gives health back. Soldiers count too.'],
  ['🪢', 'Tendrils', 'Tap someone nearby and a tendril grabs them and reels them in. Tap a wall and it hauls you over. Tap a soldier, a tank or a truck in reach and a tendril swats it.'],
  ['🦘', 'Pounce', 'Flick, press POUNCE, or SPACE: it leaps. Whatever it lands on is flattened.'],
  ['📈', 'Five sizes', 'S1 Spawn, S2 Stalker, S3 Hunter, S4 Abomination, S5 Apex. Each has its own shape. Every hit you take costs health and shrinks you a little.'],
  ['🏚️', 'Wreck the town', 'Small buildings are swallowed whole. Press against a big one and it chews through it. The bigger you are, the bigger the buildings you can swallow.'],
  ['🎯', 'Big targets', 'Each big target needs a big enough blob: its chip shows the size (S2 to S5). Press against it to chew it down. Each one heals you a lot, and something happens in town.'],
  ['🪖', 'The army', 'Soldiers, tanks, helicopters, jets and missile trucks hunt you. Roll over the ones on the ground. From S3 your tendrils pull aircraft out of the sky.'],
  ['🏆', 'Clear the town', 'Eat enough people, wreck enough of the town and take out enough big targets before the time runs out. Beating towns opens new skins.'],
];
$('taHow').addEventListener('click', () => showHowTo(HOWTO)); { /* HOW TO PLAY on the pause menu too (Dec 18 2026): the main menu goes straight into a round now, so this page's own button is no longer on the way in */ const hb = document.createElement('button'); hb.className = 'ghost howBtn'; hb.textContent = '\u2754 HOW TO PLAY'; hb.addEventListener('click', (e) => { e.stopPropagation(); showHowTo(HOWTO); }); const P = $('taPaused'); P.insertBefore(hb, P.querySelector('.menuBtn')); }
function loadThen(fn) { if (window.__bootTip) window.__bootTip(); document.body.classList.add('booting'); requestAnimationFrame(() => requestAnimationFrame(() => { try { fn(); } finally { document.body.classList.remove('booting'); } })); }
const playNow = () => { fsMode.play(); unlockAudio(); bUnlock(); loadThen(start); };
$('taPlay').addEventListener('click', () => { if (MODE === 'normal') { level = quickLevel('bl'); drawLevels(); } /* Dec 18 2026: this page no longer lists the towns (the main menu plays where you left off, and offers the towns once all six are beaten), so PLAY here starts the same town the main menu would */ playNow(); }); $('taAgain').addEventListener('click', playNow);
function drawLevels() { const box = $('taLevels'); box.innerHTML = ''; const un = unlocked(); LEVELS.forEach((lv, i) => { const b = document.createElement('button'), n = i + 1; let best = 0; try { best = +localStorage.getItem(bestKey('bl', n)) || 0; } catch { /* ignore */ }
  b.className = 'lvl' + (n === level ? ' on' : ''); b.disabled = n > un; b.innerHTML = '<b>' + (n > un ? '🔒' : n) + '</b><span>' + lv.name.replace('Small Town', 'Town').replace('The Sprawl', 'Sprawl') + '</span>' + (best ? '<i>' + best + '</i>' : '') + starTag('bl', n); b.addEventListener('click', () => { level = n; drawLevels(); }); box.appendChild(b); }); }
const params = new URLSearchParams(location.search); let testing = false;
level = unlocked(); const devLevel = import.meta.env.DEV ? +params.get('level') : 0; if (devLevel >= 1 && devLevel <= LEVELS.length) { level = devLevel; noSave = true; }
drawLevels(); drawSkins();
$('taPause').addEventListener('click', togglePause); $('taResume').addEventListener('click', togglePause);
{ const rb = $('taRestart'); let armT = 0; const reset = () => { armT = 0; rb.textContent = '↺ RESTART LEVEL'; rb.classList.remove('armed'); };
  rb.addEventListener('click', () => { if (!armT || performance.now() - armT > 3000) { armT = performance.now(); rb.textContent = '↺ SURE? TAP AGAIN TO RESTART'; rb.classList.add('armed'); setTimeout(() => { if (armT && performance.now() - armT >= 2900) reset(); }, 3000); return; } reset(); $('taPaused').classList.add('hidden'); playNow(); }); }

// ---------- one frame of a round ----------
function update(dt) { if (stopT > 0) { stopT -= dt; dt *= 0.12; } dt *= OD.slow; played += dt; runTimers(dt); if (MODE === 'endless') endlessTick(dt); else tLeft -= dt; const G = blob.G, c = G.c;
  if (bot) autoTick(dt); else steer(dt);
  burnT -= dt; slowT -= dt; shakeT -= dt; frozeT -= dt; brittleT -= dt; if (frozeT > 0) { G.move = null; moveTo = null; } if (shakeT > 0) G.agit = 1; c.x += knX * dt; c.z += knZ * dt; knX *= Math.exp(-6 * dt); knZ *= Math.exp(-6 * dt); const px0 = c.x, pz0 = c.z;
  meltTick(dt); spTick(dt); overTick(dt);
  if ((frozeT > 0 || burnT > 0) && (ailFx -= dt) < 0) { ailFx = 0.25; if (frozeT > 0) fx.glow(V3(c.x, 0.3, c.z), blob.R * 1.4, 0x8ff0ff, 0.3); else fx.puff('smoke', overBlob(), 0.8); }
  if (G.m > MASS_MAX) blob.setMass(MASS_MAX); blob.update(dt, cam); /* pressed head-on into something it cannot pass, it slips sideways round it */ if (pushHit && G.move && G.air < 0.3) { const dn = G.move.x * pushHit.nx + G.move.y * pushHit.nz; if (dn < -0.75) { const tx = -pushHit.nz, tz = pushHit.nx, sd = G.move.x * tx + G.move.y * tz; if (abs(sd) > 0.15) slipSide = sd > 0 ? 1 : -1; c.x += tx * slipSide * 2.4 * dt; c.z += tz * slipSide * 2.4 * dt; } } pushHit = null; if ((slowT > 0 || shakeT > 0) && G.air < 0.3) { c.x = px0 + (c.x - px0) * 0.55; c.z = pz0 + (c.z - pz0) * 0.55; } stats.top = max(stats.top || 0, G.stage); shipState.pos.set(c.x, 0.5 * blob.R + 0.4, c.z); shipState.r = 0.6 * blob.R + 0.5;
  eatTouching(); updatePeople(dt); updateCars(dt); army.update(dt); foes.update(dt); if (T.water) T.water.stir(blob.G.c.x, blob.G.c.z, blob.R * 1.3, min(1, 0.5 + blob.R * 0.25), 'wade'); /* (swimming: a wake behind it) */ fight(dt); smash(dt); updateBurning(dt); for (let i = blasts.length - 1; i >= 0; i--) if (!blasts[i].update(dt)) blasts.splice(i, 1);
  if (blindT > 0) blindT -= dt; if (nukeT > 0) { nukeT -= dt; if (nukeT <= 0) { blob.setSkin(skin); banner('THE GLOW FADES'); } }
  const bt = G.beat; if (bt > 0.8 && beatWas <= 0.8 && G.agit > 0.25) thump(0.5 + G.agit); beatWas = bt; if ((growlT -= dt) < 0) { growlT = rnd(6, 14); if (G.stage >= 1 && G.prey) growl(blob.R, 0.45); }
  hud(); if ((mapT -= dt) <= 0) { mapT = 0.15; drawMini(); }
  if (state !== 'play' || MODE === 'endless') return; if (tLeft <= 0) finish('time'); else if (abd >= L().eat && pct() >= L().goal && poisDone() >= poiGoal()) { if (MODE === 'streak') finish('win'); else if (goalBtn.show(() => finish('win'), level < LEVELS.length ? 'NEXT LEVEL ▶' : 'FINISH ▶')) banner('✅ GOALS DONE!\nNEXT LEVEL, or stay for points'); } }
// the title screen: it prowls a quiet town by itself
function idle(dt) { played += dt; autoTick(dt); blob.update(dt, cam); eatTouching(); updatePeople(dt); updateCars(dt); if (blob.R > 1.9) blob.setMass(START_M); }

// ---------- the camera: the town at an angle from above, stepping back as the creature grows ----------
const look = V3(); let view = 8;
function placeCam(dt) { const R = blob.R, want = (4.2 + R * 3.4) * zoom; view += (want - view) * min(1, dt * 1.5); const v = blob.G.v, a = innerWidth / innerHeight;
  look.lerp(V3(blob.G.c.x + v.x * 0.25, 0, blob.G.c.z + v.z * 0.25), min(1, dt * 4)); const hw = a >= 1 ? view * a : view * 0.85, hh = a >= 1 ? view : view * 0.85 / a;
  cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix(); cam.position.copy(look).addScaledVector(isoDir, CAM_D); cam.lookAt(look.x, look.y, look.z);
  if (shake > 0) { shake = max(0, shake - dt * 2.2); const k = CF.shakeK() * shake * shake * 0.5 * min(2, hh / 12); cam.position.x += (Math.random() - 0.5) * k; cam.position.y += (Math.random() - 0.5) * k; cam.position.z += (Math.random() - 0.5) * k; }
  cam.updateMatrixWorld(); right.setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize(); upv.setFromMatrixColumn(cam.matrixWorld, 1).setY(0).normalize(); scene.fog.near = CAM_D - 20 + hh * 1.2; scene.fog.far = CAM_D + 45 + hh * 1.6; }
function resize() { renderer.setSize(innerWidth, innerHeight, false); } addEventListener('resize', resize); resize();
let last = performance.now(), pausedShown = false, frameN = 0, resT = 0; const gate = frameGate(), ft = [];
function frame(now) { requestAnimationFrame(frame); if (gate(now)) return; const dt = max(0, min(0.05, (now - last) / 1000)) * CF.timeK(), w0 = performance.now(); last = now;
  setSfxPaused(state === 'paused'); { const rb = $('radioBox'); setMusicDuck(state === 'play' || state === 'outro' ? 1 : state === 'paused' && !(rb && !rb.classList.contains('hidden')) ? 0 : 0.5); } if (frameN++ % 30 === 0) bSound(!isMuted() && state !== 'paused');
  { const pz = state === 'paused'; if (pz !== pausedShown) { pausedShown = pz; document.body.classList.toggle('paused', pz); } }
  if (state === 'play') update(dt); else if (state === 'outro') outroTick(dt); else if (state === 'start' && T) idle(dt);
  if (T && state !== 'paused') { twisters.update(dt); fx.update(dt); poiFx.update(dt); T.city.updateRain(dt); }
  bannerT -= dt; if (bannerT <= 0) $('taBanner').style.opacity = 0; statusT -= dt; $('taFoe').style.opacity = statusT > 0 ? 1 : 0;
  flashT = max(0, flashT - dt); if (flashT <= 0) flashEl.style.background = '#dfeaff'; flashEl.style.opacity = min(0.75, flashT * 3); hurtK = max(0, hurtK - dt * 2.2); hurtEl.style.opacity = min(0.85, hurtK + (state === 'play' && blob.G.hp < 25 ? 0.25 + sin(now / 160) * 0.2 : 0));
  placeCam(dt); updatePops(dt); if (T) T.cull(CF.cam(cam)); perfTick(); CF.render(scene, cam);
  /* a slow phone: a coarser surface keeps it smooth */ ft.push(performance.now() - w0); if (ft.length > 90) ft.shift(); if ((resT += dt) > 3) { resT = 0; const avg = ft.reduce((a, b) => a + b, 0) / (ft.length || 1); if (ft.length > 60 && avg > 20 && blob.res > 36) blob.setRes(blob.res - 6); } }
if (isLite()) blob.setRes(36);
// the first town is built behind the loading screen; QUICK PLAY (?quick) goes straight into a round
loadThen(() => { if (params.has('quick')) { level = quickLevel('bl'); if (devLevel >= 1 && devLevel <= LEVELS.length) level = devLevel; drawLevels(); start(); } else if (MODE === 'daily') { level = dailyLevel(unlocked()); drawLevels(); start(); } else if (MODE === 'streak' || MODE === 'endless') start(); /* a daily challenge, a town streak or an endless run: straight in */ else { buildWorld(); blob.setSkin(skin); $('buEnergy').classList.add('off'); } requestAnimationFrame(frame); });
/* dev only (?overdev): run the climb over one house from any of 8 directions, slow it down, freeze it and scrub through it */
function overTest(deg) { const R = blob.R, a = deg * Math.PI / 180, d = V3(Math.sin(a), 0, -Math.cos(a)), c = blob.G.c; let best = null, bd = 1e9;
  for (const b of solids) { if (b.done || b.melt || b.poi || !canEat(b, R) || b.h < 0.6) continue; const e = hypot(b.cx - c.x, b.cz - c.z); if (e < bd) { bd = e; best = b; } }
  if (!best) return 'no house'; const F = fitOf(best), cx = (F.x0 + F.x1) / 2, cz = (F.z0 + F.z1) / 2, ext = abs(d.x) * (F.x1 - F.x0) / 2 + abs(d.z) * (F.z1 - F.z0) / 2;
  blob.teleport(cx - d.x * (ext + 0.6 * R), cz - d.z * (ext + 0.6 * R)); setTimeout(() => startOver(best, d, true), 400); return best.h; }
if (params.has('overdev')) { const p = document.createElement('div'); p.style.cssText = 'position:fixed;left:8px;top:60px;z-index:99;background:#000a;color:#cfc;font:12px monospace;padding:6px;border-radius:6px;display:grid;grid-template-columns:repeat(4,auto);gap:3px';
  const btn = (t, f) => { const e = document.createElement('button'); e.textContent = t; e.onclick = f; e.style.cssText = 'font:12px monospace;padding:3px 6px'; p.append(e); return e; };
  for (const [t, a] of [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]]) btn(t, () => overTest(a));
  for (const s of [1, 0.3, 0.1]) btn('x' + s, () => { OD.slow = s; }); btn('freeze', () => { OD.slow = 0; });
  const sl = document.createElement('input'); sl.type = 'range'; sl.min = 0; sl.max = 1; sl.step = 0.005; sl.style.gridColumn = '1 / 5'; sl.oninput = () => { OD.slow = 0; const o = overs[0]; if (o) o.t = +sl.value * O_END * o.f; }; p.append(sl);
  addEventListener('load', () => document.body.append(p)); if (document.readyState !== 'loading') document.body.append(p); }
// for tests: window.__bl
window.__bl = { get cars() { return cars; }, over: overTest, OD, waves, rebuilder, get bDone() { return bDone; }, get mode() { return MODE; }, get overs() { return overs; }, special: (k) => { spGlobal = 0; doSpecial(k); }, blob, army, foes, get state() { return state; }, get T() { return T; }, get people() { return people; }, get solids() { return solids; }, get stats() { return { ...stats, abd, pct: pct(), pois: poisDone(), score, tLeft, hp: blob.G.hp, R: blob.R, stage: blob.G.stage, soldiers: army.soldiers.length, tanks: army.tanks.length }; },
  start: (lv) => { if (lv) level = lv; noSave = true; testing = true; start(); $('buEnergy').classList.remove('off'); }, bot: (v) => { bot = v; }, finish, grow: (i) => blob.setMass(rToMass([0.57, 1.05, 1.75, 2.7, 3.9][i])), at: (x, z) => blob.teleport(x, z), hurt, wreckPoi, setSkin: (k) => { memSkin[k] = true; setSkin(k); }, pause: togglePause, zoom: setZoom };
/* away from the game (alt-tab, another app, the phone locked): the round pauses; the radio plays on (Dec 13 2026, Sean) */
onAway(() => { if (state === 'play') togglePause(); });
