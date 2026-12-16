/* The cinematics' toolbox: a stage (sky, fog, light, ground, a small town from the games' own city builder), the cast (the games'
   own people, zombies, cars, the Air Raid bomber and gunship, the Beam 'Em Up saucer and Longshanks walker, kaiju, twisters, fire)
   and the acting (walking, squash and stretch, hops, talking in step with the voices). One kit per cinematic, built for it and
   thrown away with it; geometry the games cache (people, vehicles) is shared, not copied. */
import * as THREE from 'three';
import { generateMaze, buildCity, mulberry32, CELL } from '../city.js';
import { createTwisters } from '../tornado.js';
import { createFires } from '../fire.js';
import { makeCharacter, animateWalk } from '../poster/characters.js';
import { makeCar, animateCar } from '../car.js';
import { sculptBomber, sculptHeli } from '../vehicle2.js';
import { makeShip, makeBeam } from '../ufo/models.js';
import { makeWalker, walkerTick, WALK_Y } from '../ufo/walker.js';
import { buildKaiju } from '../kaiju/rigs.js';
import { createCrowd } from '../crowd.js';
import { forceSeason } from '../season.js';
import { forceEra } from '../progress.js';
import { hordeOf, hordeCols, hordeBody, patchCrowdShader } from '../hordeSkins.js';
import { crowdGeo } from '../figure2.js';
import { createBlob, rToMass } from '../blob/blob.js';
import { isLite } from '../lite.js';
import { CHAR_SKINS, armySkin } from '../skins.js';
import { sculptTank } from '../ally/unitLooks.js';
import { nukeBlast } from '../nuke.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0], clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = { io: (k) => k * k * (3 - 2 * k), out: (k) => 1 - (1 - k) ** 3, in: (k) => k * k * k, lin: (k) => k, back: (k) => { const c = 1.7; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, bounce: (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; } };
/* k from 0 to 1 as t goes from a to b (eased) */
export const span = (t, a, b, e = ease.io) => e(clamp((t - a) / (b - a)));
export const OUTFITS = ['worker', 'pink', 'plaid', 'hivis', 'suit', 'hoodie', 'punk', 'vest'];
/* a big horde's mix of Horde Havoc!'s own zombie looks: mostly the classic green (four hair styles, all their clothes), and some of
   the horde skins among them. [look, hair, share] */
export const HORDE_MIX = [['classic', 'short', 20], ['classic', 'long', 14], ['classic', 'bald', 12], ['classic', 'spiky', 10], ['bones', null, 7], ['mummy', null, 7], ['vamp', null, 6], ['gourd', null, 6], ['frost', null, 6], ['wolf', null, 5], ['orc', null, 5]];
export const ZLOOKS = ['bones', 'mummy', 'vamp', 'gourd', 'frost', 'wolf', 'orc'];

export function makeKit(scene, cam, opts = {}) {
  const K = { scene, cam, renderer: opts.renderer, rm: !!opts.reduced, lite: isLite(), snd: opts.snd, flash: opts.flash || (() => {}), t: 0, shakeV: 0 };
  /* a camera above a point, the way the games look at their towns (theirs: 45 round, 41 up): which way round (degrees from +z toward +x),
     how steep, how far. sh(): a shot from one such camera to another: sh(at, [x, y, z], [yaw, el, d], to point, to camera, fov, extra) */
  K.iso = (x, y, z, yaw, el, d) => { const a = yaw * Math.PI / 180, e = el * Math.PI / 180; return [x + Math.sin(a) * Math.cos(e) * d, y + Math.sin(e) * d, z + Math.cos(a) * Math.cos(e) * d]; };
  K.sh = (at, a, ca, b, cb, fov, x) => ({ at, l0: a, p0: K.iso(...a, ...ca), l1: b || a, p1: K.iso(...(b || a), ...(cb || ca)), fov0: fov, ...x });
  const mats = new Map(), people = [], crafts = [], beams = [], walkers = [], kaijus = [], cars = [], talkers = new Set(), tickers = [];
  K.mat = (c, o = {}) => { const k = c + JSON.stringify(o); let m = mats.get(k); if (!m) { m = o.basic ? new THREE.MeshBasicMaterial({ color: c, transparent: !!o.op, opacity: o.op ?? 1, side: o.side || THREE.FrontSide, depthWrite: o.op ? false : true }) : new THREE.MeshLambertMaterial({ color: c, emissive: o.glow || 0, transparent: !!o.op, opacity: o.op ?? 1, flatShading: !!o.flat }); mats.set(k, m); } return m; };
  const G = { box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(0.5, 16, 12), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 16), cone: new THREE.ConeGeometry(0.5, 1, 14), disc: new THREE.CircleGeometry(0.5, 24) };
  const put = (geo, c, s, p, par, o) => { const m = new THREE.Mesh(geo, c && c.isMaterial ? c : K.mat(c, o)); m.scale.set(...s); m.position.set(...p); (par || scene).add(m); return m; };
  K.box = (w, h, d, c, x = 0, y = 0, z = 0, par, o) => put(G.box, c, [w, h, d], [x, y, z], par, o);
  K.ball = (w, h, d, c, x = 0, y = 0, z = 0, par, o) => put(G.ball, c, [w, h, d], [x, y, z], par, o);
  K.cyl = (w, h, d, c, x = 0, y = 0, z = 0, par, o) => put(G.cyl, c, [w, h, d], [x, y, z], par, o);
  K.cone = (w, h, d, c, x = 0, y = 0, z = 0, par, o) => put(G.cone, c, [w, h, d], [x, y, z], par, o);
  K.group = (x = 0, y = 0, z = 0, par) => { const g = new THREE.Group(); g.position.set(x, y, z); (par || scene).add(g); return g; };
  /* a flat sign with words on it (a canvas texture) */
  K.sign = (lines, w, h, o = {}) => { const c = document.createElement('canvas'), px = o.px || 128; /* (px: canvas pixels per unit, more for a tiny sign seen close) */ c.width = Math.round(w * px); c.height = Math.round(h * px); const x = c.getContext('2d'); x.fillStyle = o.bg || '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (o.border) { x.strokeStyle = o.border; x.lineWidth = px * 0.06; x.strokeRect(px * 0.04, px * 0.04, c.width - px * 0.08, c.height - px * 0.08); }
    const L = [].concat(lines), fs = (o.size || 0.32) * px; x.fillStyle = o.fg || '#111'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + fs + 'px system-ui, sans-serif';
    L.forEach((s, i) => x.fillText(s, c.width / 2, c.height / 2 + (i - (L.length - 1) / 2) * fs * 1.15, c.width * 0.92));
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.clear })); return m; };

  /* ---------- the stage ---------- */
  K.sky = (stops) => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([at, col]) => gr.addColorStop(at, col)); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; scene.background = tex; return tex; };
  K.fog = (c, near, far) => { scene.fog = new THREE.Fog(c, near, far); return scene.fog; };
  K.light = (o = {}) => { const h = new THREE.HemisphereLight(o.sky ?? 0xc8d4ff, o.ground ?? 0x3a3448, o.hemi ?? 1.5), s = new THREE.DirectionalLight(o.sun ?? 0xfff2dc, o.sunK ?? 1.0); s.position.set(...(o.at || [-6, 10, 8])); scene.add(h, s); K.hemi = h; K.sun = s; return { h, s }; };
  K.ground = (c, w = 200, d = 200, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), K.mat(c)); m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m; };
  /* a small town from the games' own builder: Present era, no season, so every cinematic looks the same each time.
     roads: rows and columns that are all street; open: [x, y] cells kept clear; land: [x, y, type] forced landmarks */
  K.town = (o = {}) => { const cols = o.cols || 9, rows = o.rows || 7; forceEra(o.era || 'present'); forceSeason(o.season || 'none'); let city;
    try { const rng = mulberry32(o.seed || 7), maze = generateMaze(cols, rows, o.loops || 10, rng);
      for (const r of o.rows0 || []) for (let x = 1; x < cols - 1; x++) maze[r][x] = false;
      for (const c of o.cols0 || []) for (let y = 1; y < rows - 1; y++) maze[y][c] = false;
      for (const [x, y] of o.open || []) maze[y][x] = false; for (const [x, y] of o.solid || []) maze[y][x] = true;
      maze.avenues = { row: (o.rows0 || [-1])[0], col: (o.cols0 || [-1])[0] };
      if (o.land) { maze.forcedLandmarks = new Map(o.land.map(([x, y, type]) => { maze[y][x] = true; return [y * cols + x, type]; })); }
      city = buildCity(scene, maze, o.level || 9); if (city.detail && city.detail.clouds) city.detail.clouds.visible = false;
      if (!o.rain) for (const m of city.group.children) if (m.isLineSegments && m.material && m.material.isLineBasicMaterial) m.visible = false; /* the town's rain: only in a storm */
    } finally { forceEra(null); forceSeason(null); }
    city.cell = (x, y) => V((x - cols / 2 + 0.5) * CELL, 0, (y - rows / 2 + 0.5) * CELL);
    city.blds = city.buildings.map((b) => { const obj = b.parent !== city.group ? b.parent : b; return { b, obj, pos: b.getWorldPosition(V()), h: b.userData.h || 2, done: false }; });
    K.city = city; tickers.push((dt) => city.updateRain(dt)); return city; };
  K.CELL = CELL;
  /* clear the town's instanced bits (bushes, bins, trees) out of a patch of ground where the camera or the action needs room */
  K.clear = (x0, x1, z0, z1) => { const m = new THREE.Matrix4(), p = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0); scene.updateMatrixWorld(true);
    scene.traverse((o) => { if (!o.isInstancedMesh) return; let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld); if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && !(p.y < 0.12 && Math.abs(m.elements[5]) < 0.15)) { o.setMatrixAt(i, none); ch = true; } } if (ch) o.instanceMatrix.needsUpdate = true; }); };
  /* scale something so its biggest side (or its height: by 'h') is `size`, sitting on the ground */
  K.fit = (o, size, by) => { o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(V()), m = by === 'h' ? s.y : Math.max(s.x, s.y, s.z); if (m > 0) o.scale.multiplyScalar(size / m); return o; };
  K.fires = () => { if (!K.fx) { K.fx = createFires(scene); tickers.push((dt) => K.fx.update(dt)); } return K.fx; };
  K.twisters = () => { if (!K.tw) { K.tw = createTwisters(scene, { onBolt: (p, ground) => { if (ground) K.fires().zap(p, 0xb8c8ff); } }); K.tw.setFx(K.fires()); K.tw.setBounds({ x: 60, z: 60 }); tickers.push((dt) => K.tw.update(dt)); } return K.tw; };
  /* wreck a town building the way the twister does (Tornado Time!'s own tear); with no twister T it breaks where it stands */
  K.tear = (x, T, o) => { if (x.done) return; x.done = true; const ex = x.obj === x.b ? (x.b.userData.extras || []).filter((m) => m.parent) : []; if (x.b.userData.edges) x.b.userData.edges.visible = false; K.twisters().tear(x.obj, x.pos, new THREE.Box3().setFromObject(x.obj).getSize(V()), T || null, [], ex, o || {}); }; /* (o: the tear's own options: { collapse, from, power } is how a kaiju's blow breaks one) */
  /* the games' own nuke (nuke.js): the flash, the fireball, the shockwave along the ground and the mushroom cloud. o.onRadius(r) as the wave spreads */
  K.nuke = (at, R, o = {}) => { const b = nukeBlast(scene, at, R, o); let live = true; tickers.push((dt) => { if (live && b.update(dt) === false) live = false; }); return b; };
  K.hide = (x) => { if (x.done) return; x.done = true; x.obj.visible = false; for (const m of (x.obj === x.b ? x.b.userData.extras || [] : [])) m.visible = false; };

  /* ---------- the cast ---------- */
  K.person = (outfit = pick(OUTFITS), o = {}) => { const c = makeCharacter(outfit, { zombie: !!o.zombie, look: o.look ?? Math.random(), skin: o.skin || null }); c.scale.setScalar(o.s || 0.3); if (o.at) c.position.copy(o.at); (o.par || scene).add(c); c.userData.cSp = o.sp || 0; c.userData.panic = !!o.panic; people.push(c); return c; };
  K.zombie = (o = {}) => { if (o.kind && o.kind !== 'classic') { const c = makeCharacter(o.outfit || pick(OUTFITS), { zombie: true, horde: hordeBody(o.kind), look: o.look ?? Math.random() }); c.scale.setScalar(o.s || 0.3); if (o.at) c.position.copy(o.at); (o.par || scene).add(c); c.userData.cSp = o.sp || 0; people.push(c); return c; } return K.person(o.outfit || pick(OUTFITS), { ...o, zombie: true }); };
  /* the games' own alien (the Alien townsfolk look: teardrop head, black eyes, antennae, silver suit, ray gun) and army soldier
     (helmet, pack, rifle: as Present-day Tornado Time!, Kaiju and Beam 'Em Up! field them) */
  K.alien = (o = {}) => K.person('worker', { ...o, skin: CHAR_SKINS.alien });
  K.soldier = (o = {}) => { forceEra('present'); try { return K.person('vest', { ...o, skin: armySkin() }); } finally { forceEra(null); } };
  K.tank = (o = {}) => { const g = sculptTank(false); scene.add(g); K.fit(g, o.size || 1.3); if (o.at) g.position.copy(o.at); return g; };
  /* a ray-gun shot: a bright bolt from a to b that fades in `life` seconds, a zap where it lands */
  K.ray = (a, b, col = 0x7dff3a, life = 0.3, w = 0.035) => { const len = a.distanceTo(b), m = new THREE.Mesh(G.cyl, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.scale.set(w, len, w); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), V().subVectors(b, a).normalize()); scene.add(m); const core = m.clone(); core.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false }); core.scale.set(w * 0.35, len, w * 0.35); scene.add(core);
    K.fires().zap(b.clone(), col); let age = 0; tickers.push((dt) => { if (age > life) return; age += dt; const k = Math.max(0, 1 - age / life); m.material.opacity = k; core.material.opacity = k; if (age > life) { m.visible = core.visible = false; } }); return m; };
  /* a white dove: body, head, beak, tail and two flapping wings (flap: wing beats a second, 0 to glide) */
  K.dove = () => { const g = K.group(), w = K.mat(0xffffff), gr = K.mat(0xe6e8ee); K.ball(0.16, 0.13, 0.3, w, 0, 0, 0, g); K.ball(0.11, 0.11, 0.11, w, 0, 0.06, 0.15, g); K.cone(0.03, 0.07, 0.03, 0xf0a040, 0, 0.05, 0.23, g).rotation.x = Math.PI / 2; for (const x of [-0.03, 0.03]) K.ball(0.02, 0.02, 0.02, 0x111111, x, 0.08, 0.19, g);
    K.box(0.12, 0.02, 0.14, gr, 0, 0.01, -0.2, g); const wings = [-1, 1].map((sd) => { const p = K.group(sd * 0.05, 0.03, 0, g); K.box(0.32, 0.015, 0.16, w, sd * 0.16, 0, 0, p); K.box(0.16, 0.012, 0.1, gr, sd * 0.36, 0, -0.02, p); return p; });
    g.userData.flap = 6; let ph = 0; tickers.push((dt) => { if (!g.visible) return; ph += dt * g.userData.flap * Math.PI * 2; const a = g.userData.flap ? Math.sin(ph) * 0.8 : 0.15; wings[0].rotation.z = a; wings[1].rotation.z = -a; }); return g; };
  /* a pose held on top of the walk (aim a ray gun, salute, wave): f(userData) runs after the limbs are set each frame */
  K.pose = (c, f) => { c.userData.pose = f; };
  /* a big horde, one instanced crowd per look (HORDE_MIX): n plain objects (in the scene, so the film moves them about; a scale of
     0 hides one), the looks shuffled among them. sync() once a frame after moving them */
  K.horde = (n, mix = HORDE_MIX) => { const tot = mix.reduce((a, m) => a + m[2], 0), G = mix.map(([id, hair, w]) => { const L = hordeOf(id); return { id, cnt: Math.max(1, Math.round(n * w / tot)), list: [], geo: crowdGeo('horde', { look: L.id, eye: L.eye, gland: L.gland, seed: 1 + (hair ? hair.length : 0), ...(hair ? { hair } : {}) }) }; });
    let have = G.reduce((a, g) => a + g.cnt, 0); for (let i = 0; have !== n; i++) { const g = G[i % G.length]; if (have > n) { if (g.cnt > 1) { g.cnt--; have--; } } else { g.cnt++; have++; } }
    const all = []; for (const g of G) { g.crowd = createCrowd(scene, g.cnt, { geo: g.geo, shader: patchCrowdShader }); for (let i = 0; i < g.cnt; i++) { const o = new THREE.Object3D(); scene.add(o); o.scale.setScalar(0.3); o.userData = { zombie: true, cols: hordeCols(g.id), phase: Math.random() * 6, sp: 0.9, look: g.id }; g.list.push(o); all.push(o); } }
    for (let i = all.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [all[i], all[j]] = [all[j], all[i]]; }
    return { all, sync() { for (const g of G) g.crowd.sync([[g.list, 1]], 0, 0, 0); } }; };
  K.walk = (c, sp) => { c.userData.cSp = sp; };
  /* sit down (on a bench, a seat): thighs forward, shins down. Put the figure's feet `drop` below the seat (its hips on the seat) */
  K.sit = (c, on = true) => { c.userData.sit = on; };
  K.car = (color = pick([0xd8423a, 0x3f6fd8, 0xf2c430, 0x4ab86a, 0xe8e8e8]), at) => { const g = makeCar(color); g.scale.setScalar(0.42); if (at) g.position.copy(at); scene.add(g); g.userData.go = 0; cars.push(g); return g; };
  K.plane = (o = {}) => { const g = sculptBomber(o.key || 'default'); g.scale.setScalar(o.s || 1); scene.add(g); crafts.push({ g, k: 'plane', sp: 1 }); return g; };
  K.heli = (o = {}) => { const g = sculptHeli(o.key || 'default'); g.scale.multiplyScalar(o.s || 1); scene.add(g); crafts.push({ g, k: 'heli', sp: 1 }); return g; };
  K.ship = (o = {}) => { const g = makeShip(); g.scale.setScalar(o.s || 1); if (g.userData.shield) g.userData.shield.visible = false; scene.add(g); crafts.push({ g, k: 'ship', sp: 1 }); return g; };
  K.beam = (ship, o = {}) => { const b = makeBeam(); scene.add(b.g); const B = { b, ship, on: false, R: o.R || 1.2, y0: o.y0 || 0 }; beams.push(B); return B; };
  K.walker = (o = {}) => { const g = makeWalker(); g.scale.setScalar(o.s || 0.5); scene.add(g); const W = { g, x: 0, z: 0, y: WALK_Y, vx: 0, vz: 0, face: 0, s: o.s || 0.5, planted: [] }; walkers.push(W); return W; };
  K.WALK_Y = WALK_Y;
  K.kaiju = (id = 'godzilly', o = {}) => { const rig = buildKaiju(id); rig.anim(0.01, 0); const g = rig.g; g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g), h = bb.max.y - bb.min.y || 1; g.scale.setScalar((o.h || 5) / h); scene.add(g); const R = { rig, g, move: 0, head: rig.mouth && rig.mouth.parent }; kaijus.push(R); return R; };
  /* the blob: a wobbling ball of goo with big eyes and a mouth that opens (Blob Unleashed!'s purple-black goo) */
  K.blob = (o = {}) => { const r = o.r || 0.6, g = K.group(), geo = new THREE.IcosahedronGeometry(1, 3), base = geo.attributes.position.array.slice(), skin = new THREE.MeshStandardMaterial({ color: o.color ?? 0x3a1658, roughness: 0.15, metalness: 0.1, emissive: o.glow ?? 0x1a0630 });
    const body = new THREE.Mesh(geo, skin); body.position.y = 1; g.add(body); const face = K.group(0, 1.05, 0.86, g), eyeW = K.mat(0xffffff), pup = K.mat(0x101010);
    const eyes = [-0.32, 0.32].map((x) => { const e = K.ball(0.38, 0.44, 0.2, eyeW, x, 0.28, 0, face); K.ball(0.16, 0.2, 0.1, pup, 0, 0, 0.09, e); return e; });
    const mouth = K.ball(0.7, 0.12, 0.15, K.mat(0x12000a), 0, -0.2, 0.02, face), tongue = K.ball(0.3, 0.08, 0.1, K.mat(0xff5a8a), 0, -0.24, 0.06, face); g.scale.setScalar(r);
    const B = { g, body, face, eyes, mouth, tongue, wob: 1, open: 0, look: 0, ph: Math.random() * 6, base, geo };
    tickers.push((dt) => { B.ph += dt; const P = geo.attributes.position.array, w = B.wob * 0.08; for (let i = 0; i < P.length; i += 3) { const x = base[i], y = base[i + 1], z = base[i + 2], k = 1 + Math.sin(x * 3 + B.ph * 3.1) * w + Math.sin(y * 4 - B.ph * 2.3) * w * 0.8 + Math.sin(z * 5 + B.ph * 4) * w * 0.5; P[i] = x * k; P[i + 1] = y * k * (y < -0.5 ? 0.85 : 1); P[i + 2] = z * k; } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      mouth.scale.y = 0.12 + B.open * 0.55; tongue.position.y = -0.24 - B.open * 0.1; face.rotation.y = B.look; });
    return B; };
  /* THE blob: Blob Unleashed!'s own creature (blob.js), black liquid with its tendrils, strands and fanged mouths, driven the way the
     game drives it. go(x, z): crawl there. size(R): grow (or shrink) to that radius, smoothly. look / bite: a mouth rises toward a point
     (look: hisses and holds; bite: snaps). eat(obj, kind): taken in and digested. at: where it is */
  /* a painted surface: draw(ctx, w, h) paints a canvas. A flat panel (o.flat: lying on the floor), or a tube seen from outside
     (o.tube: [radius, height]; pass w as its way round). o.rep [x, y] tiles the picture. userData.redraw() paints it again. */
  K.paint = (w, h, draw, o = {}) => { const c = document.createElement('canvas'), px = o.px || 96; c.width = Math.max(2, Math.round(w * px)); c.height = Math.max(2, Math.round(h * px)); const x = c.getContext('2d'); draw(x, c.width, c.height);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const rep = o.rep || [1, 1]; if (o.rep) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep[0], rep[1]); }
    const P = { map: tex, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.clear, depthWrite: !o.clear }, mat = o.lit ? new THREE.MeshLambertMaterial(P) : new THREE.MeshBasicMaterial(P);
    const m = new THREE.Mesh(o.tube ? new THREE.CylinderGeometry(o.tube[0], o.tube[0], o.tube[1], 40, 1, true) : new THREE.PlaneGeometry(w * rep[0], h * rep[1]), mat); if (o.flat) m.rotation.x = -Math.PI / 2; if (o.at) m.position.set(...o.at); (o.par || scene).add(m);
    m.userData.redraw = () => { x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height); tex.needsUpdate = true; }; return m; };
  /* a small coloured light in the set (a glowing tank, an alarm lamp) */
  K.lamp = (c, k, dist, x, y, z) => { const l = new THREE.PointLight(c, k, dist, 1.2); l.position.set(x, y, z); scene.add(l); return l; };
  /* a ring lying flat (a tank's rim, a hoop) */
  K.ring = (r, tube, c, x = 0, y = 0, z = 0, par, o) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 36), c && c.isMaterial ? c : K.mat(c, o)); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); (par || scene).add(m); return m; };
  K.goo = (o = {}) => { const world = { wall: () => null, pick: () => null, eaten() {}, push: () => null }, had = new Set(scene.children);
    const b = createBlob(scene, K.renderer, world, (ev) => { try { if (ev === 'bite') K.snd.fx.gulp(0.7); } catch (e) { console.warn('cinematic blob sound', e); } });
    if (isLite()) b.setRes(32); b.teleport(o.x || 0, o.z || 0); b.setMass(rToMass(o.R || 0.6)); b.G.R = o.R || 0.6;
    const parts = scene.children.filter((c) => !had.has(c)); /* (what it put in the scene: show(false) keeps it out of sight until it appears) */
    const D = { b, G: b.G, to: null, get at() { return b.G.c; }, get R() { return b.G.R; }, show(on) { for (const p of parts) p.visible = on; } };
    D.go = (x, z) => { D.to = { x, z }; }; D.halt = () => { D.to = null; b.G.move = null; };
    D.size = (R) => b.setMass(rToMass(R)); D.snap = (R) => { b.setMass(rToMass(R)); b.G.R = R; };
    D.look = (x, z, hold = 1.2, y, size) => b.maw(x, z, { mode: 'look', hold, y, size }); D.bite = (x, z, y, size) => b.maw(x, z, { mode: 'snap', hold: 0.18, y, size });
    D.eat = (obj, kind = 'item') => { if (obj.parent) b.swallow(obj, kind, 0, { noMaw: true }); }; D.engulf = (x, z, w, h) => b.engulf(x, z, w, h); D.place = (x, z) => b.teleport(x, z);
    tickers.push((dt) => { if (D.to) { const dx = D.to.x - b.G.c.x, dz = D.to.z - b.G.c.z, d = Math.hypot(dx, dz); if (d < 0.12) { b.G.move = null; D.to = null; } else b.G.move = { x: dx / d, y: dz / d }; } b.update(dt, cam); });
    return D; };
  /* a cow, from boxes */
  K.cow = (o = {}) => { const g = K.group(), w = K.mat(0xf6f4ee), b = K.mat(0x1d1d1d), p = K.mat(0xffb0c0); K.box(1.1, 0.6, 0.55, w, 0, 0.75, 0, g); K.box(0.36, 0.3, 0.2, b, 0.15, 0.9, 0.28, g); K.box(0.3, 0.32, 0.2, b, -0.3, 0.8, -0.28, g);
    for (const [x, z] of [[-0.42, -0.2], [-0.42, 0.2], [0.42, -0.2], [0.42, 0.2]]) K.box(0.14, 0.5, 0.14, w, x, 0.25, z, g); const head = K.group(0.65, 1.0, 0, g); K.box(0.4, 0.38, 0.4, w, 0, 0, 0, head); K.box(0.16, 0.24, 0.34, p, 0.22, -0.08, 0, head);
    for (const z of [-0.18, 0.18]) { K.box(0.06, 0.06, 0.06, b, 0.17, 0.08, z * 0.8, head); K.cone(0.06, 0.16, 0.06, 0xe8e0c8, -0.05, 0.24, z, head); } K.box(0.2, 0.1, 0.06, b, 0, 0.12, 0.22, head); K.box(0.2, 0.1, 0.06, b, 0, 0.12, -0.22, head);
    K.box(0.04, 0.4, 0.04, w, -0.58, 0.7, 0, g).rotation.z = -0.4; g.scale.setScalar(o.s || 0.45); g.userData.head = head; return g; };

  /* ---------- acting ---------- */
  const base = (o) => o.userData.cBase || (o.userData.cBase = { s: o.scale.clone(), p: o.position.clone(), r: o.rotation.clone() });
  /* squash (+) or stretch (-), keeping the feet on the ground */
  K.squash = (o, a) => { const b = base(o).s, k = K.rm ? a * 0.5 : a; o.scale.set(b.x * (1 + k * 0.5), b.y * (1 - k), b.z * (1 + k * 0.5)); };
  K.rebase = (o) => { o.userData.cBase = null; base(o); };
  /* talk: the voice plus the head nodding on each syllable (the jaw, for the kaiju and the blob) */
  K.say = (who, kind, n, o = {}) => { const syl = K.snd ? K.snd.say(kind, n, o) : []; const node = o.node || who.userData.head || who; who.userData.talk = { node, rest: node.rotation.x, syl: syl.map(([s, d]) => [K.t + s, K.t + s + d]), amt: o.amt ?? 0.18 }; talkers.add(who); return syl.length ? syl[syl.length - 1][0] + syl[syl.length - 1][1] : 0; };
  K.say2 = (B, kind, n, o = {}) => { const syl = K.snd ? K.snd.say(kind, n, o) : []; B.talk = syl.map(([s, d]) => [K.t + s, K.t + s + d]); talkers.add(B); return 0; }; /* the blob: its mouth opens instead */
  K.shake = (v) => { if (!K.rm) K.shakeV = Math.max(K.shakeV, v); };

  /* ---------- once a frame ---------- */
  K.tick = (dt, t) => { K.t = t;
    for (const c of people) if (c.parent && c.visible) { animateWalk(c, dt, c.userData.cSp || 0); const u = c.userData; if (u.sit && u.legL) { u.legL.rotation.x = u.legR.rotation.x = -1.45; if (u.knL) u.knL.rotation.x = u.knR.rotation.x = 1.45; if (u.body) u.body.rotation.x = 0; } if (u.pose) u.pose(u); }
    for (const C of crafts) { const u = C.g.userData; if (u.props) for (const p of u.props) { if (C.k === 'heli') p.rotation.y += Math.min(dt * 30 * C.sp, 0.55); else p.rotation.z += Math.min(dt * 40 * C.sp, 0.55); } if (u.tail) u.tail.rotation.x += Math.min(dt * 45 * C.sp, 0.6);
      if (C.k === 'ship') { C.g.rotation.y += dt * 0.6 * C.sp; if (u.ring && u.ring.material.map) u.ring.material.map.offset.x += dt * 0.7; } }
    for (const B of beams) { const p = B.ship.position, len = Math.max(0.2, p.y - 0.25 - B.y0); B.b.g.position.set(p.x, p.y - 0.25 * B.ship.scale.y, p.z); B.b.update(dt, len, B.R, B.on); }
    for (const W of walkers) { W.g.position.set(W.x, W.y * W.s + (W.dy || 0), W.z); W.planted = walkerTick(W.g, dt, W.x / W.s, W.z / W.s, W.y, W.vx / W.s, W.vz / W.s, W.face) || []; }
    for (const R of kaijus) R.rig.anim(dt, R.move);
    for (const g of cars) animateCar(g, dt, g.userData.go > 0);
    for (const w of talkers) { const T = w.userData && w.userData.talk ? w.userData.talk : w; const syl = T.talk || T.syl; let a = 0, live = false; for (const [s, e] of syl) { if (t < e) live = true; if (t >= s && t < e) a = Math.sin(Math.PI * (t - s) / (e - s)); }
      if (w.userData && w.userData.talk) T.node.rotation.x = T.rest - a * T.amt; else w.open = Math.max(w.open * 0.9, a * 0.9); if (!live) { if (w.userData && w.userData.talk) T.node.rotation.x = T.rest; talkers.delete(w); } }
    for (const f of tickers) f(dt, t); };
  K.every = (f) => tickers.push(f);
  /* the instanced crowd (crowd.js): hundreds of zombies as one draw */
  K.crowd = (max) => { const C = createCrowd(scene, max); return C; };
  return K;
}
