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

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0], clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = { io: (k) => k * k * (3 - 2 * k), out: (k) => 1 - (1 - k) ** 3, in: (k) => k * k * k, lin: (k) => k, back: (k) => { const c = 1.7; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, bounce: (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; } };
/* k from 0 to 1 as t goes from a to b (eased) */
export const span = (t, a, b, e = ease.io) => e(clamp((t - a) / (b - a)));
export const OUTFITS = ['worker', 'pink', 'plaid', 'hivis', 'suit', 'hoodie', 'punk', 'vest'];

export function makeKit(scene, cam, opts = {}) {
  const K = { scene, cam, rm: !!opts.reduced, snd: opts.snd, flash: opts.flash || (() => {}), t: 0, shakeV: 0 };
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
  K.sign = (lines, w, h, o = {}) => { const c = document.createElement('canvas'), px = 128; c.width = Math.round(w * px); c.height = Math.round(h * px); const x = c.getContext('2d'); x.fillStyle = o.bg || '#fff'; x.fillRect(0, 0, c.width, c.height);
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
    try { const rng = mulberry32(o.seed || 7), maze = generateMaze(cols, rows, 10, rng);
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
    scene.traverse((o) => { if (!o.isInstancedMesh) return; let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld); if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { o.setMatrixAt(i, none); ch = true; } } if (ch) o.instanceMatrix.needsUpdate = true; }); };
  /* scale something so its biggest side (or its height: by 'h') is `size`, sitting on the ground */
  K.fit = (o, size, by) => { o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(V()), m = by === 'h' ? s.y : Math.max(s.x, s.y, s.z); if (m > 0) o.scale.multiplyScalar(size / m); return o; };
  K.fires = () => { if (!K.fx) { K.fx = createFires(scene); tickers.push((dt) => K.fx.update(dt)); } return K.fx; };
  K.twisters = () => { if (!K.tw) { K.tw = createTwisters(scene, { onBolt: (p, ground) => { if (ground) K.fires().zap(p, 0xb8c8ff); } }); K.tw.setFx(K.fires()); K.tw.setBounds({ x: 60, z: 60 }); tickers.push((dt) => K.tw.update(dt)); } return K.tw; };
  /* wreck a town building the way the twister does (Tornado Time!'s own tear) */
  K.tear = (x, T) => { if (x.done) return; x.done = true; const ex = x.obj === x.b ? (x.b.userData.extras || []).filter((m) => m.parent) : []; if (x.b.userData.edges) x.b.userData.edges.visible = false; K.twisters().tear(x.obj, x.pos, new THREE.Box3().setFromObject(x.obj).getSize(V()), T, [], ex); };
  K.hide = (x) => { if (x.done) return; x.done = true; x.obj.visible = false; for (const m of (x.obj === x.b ? x.b.userData.extras || [] : [])) m.visible = false; };

  /* ---------- the cast ---------- */
  K.person = (outfit = pick(OUTFITS), o = {}) => { const c = makeCharacter(outfit, { zombie: !!o.zombie, look: o.look ?? Math.random() }); c.scale.setScalar(o.s || 0.3); if (o.at) c.position.copy(o.at); (o.par || scene).add(c); c.userData.cSp = o.sp || 0; c.userData.panic = !!o.panic; people.push(c); return c; };
  K.zombie = (o = {}) => K.person(o.outfit || pick(OUTFITS), { ...o, zombie: true });
  K.walk = (c, sp) => { c.userData.cSp = sp; };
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
    for (const c of people) if (c.parent && c.visible) animateWalk(c, dt, c.userData.cSp || 0);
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
