// Blob Unleashed!: the units built to fight the blob.
// Flamethrower soldiers (fire stops healing), foam teams (foam slows), sonic trucks (shake it apart),
// cryo cannons (freeze, then brittle), containment drones (zaps) and live fences round the big targets.
import * as THREE from 'three';
import { makeCharacter, animateWalk, OUTFITS } from '../poster/characters.js';

const { min, max, hypot, sin, cos, random, PI, atan2, exp } = Math;
OUTFITS.blBurner = { skin: 0xc9ced6, hair: 0xc9ced6, shirt: 0xc9ced6, pants: 0x8f95a0 };
OUTFITS.blChem = { skin: 0xf4d525, hair: 0xf4d525, shirt: 0xf4d525, pants: 0xd9b312 };

/* range and keep are measured from the blob's edge; need is the size (0 = Spawn) that can hurt or eat it */
export const FOE = {
  burner: { hp: 1, r: 0.22, spd: 2.2, range: 2.3, keep: 1.4, need: 0, man: true, food: 'burner', pts: 60, say: 'FLAMETHROWERS!\nFIRE STOPS YOUR HEALING' },
  chem: { hp: 1, r: 0.22, spd: 2.0, range: 3.0, keep: 2.0, need: 0, man: true, food: 'chem', pts: 60, say: 'FOAM TEAM!\nFOAM SLOWS YOU DOWN' },
  sonic: { hp: 4, r: 0.75, spd: 2.5, range: 6.0, keep: 4.2, need: 1, food: 'sonic', pts: 220, say: 'SONIC TRUCK!\nIT SHAKES YOU APART' },
  cryo: { hp: 4, r: 0.75, spd: 2.3, range: 8.0, keep: 5.5, need: 1, food: 'cryo', pts: 220, say: 'CRYO CANNON!\nDODGE THE ICE' },
  drone: { hp: 1, r: 0.3, spd: 4.0, range: 3.0, keep: 2.4, need: 0, fly: 1.7, food: 'drone', pts: 80, say: 'CONTAINMENT DRONES!' },
  fence: { hp: 1, r: 1.0, spd: 0, need: 2, pts: 50 },
  /* another living mass, red: it eats the townsfolk, grows, runs from a bigger blob and bites a smaller one */
  rival: { hp: 4, r: 0.4, spd: 2.7, need: 0, food: 'rival', pts: 400, say: 'RIVAL PARASITE!\nIT EATS YOUR FOOD: EAT IT FIRST' },
  /* the mini bosses, one a town: a tendril does 1, the body pressing on it a little, a POUNCE landing on it 3 */
  purifier: { boss: 'THE PURIFIER', hint: 'No healing in fire. POUNCE on it!', hp: 14, r: 1.0, spd: 1.9, range: 3.6, keep: 2.0, need: 0, sc: 1.6 },
  screamer: { boss: 'THE SCREAMER', hint: 'Its scream throws you. POUNCE!', hp: 18, r: 1.0, spd: 2.1, range: 7.5, keep: 5.0, need: 0, sc: 1.6 },
  zero: { boss: 'ABSOLUTE ZERO', hint: 'Dodge ice, avoid frost. POUNCE!', hp: 22, r: 1.1, spd: 2.0, range: 9.0, keep: 6.0, need: 0, sc: 1.7 },
  harvester: { boss: 'THE HARVESTER', hint: 'Armoured. POUNCE on it!', hp: 26, r: 1.2, spd: 3.0, range: 0.9, keep: -9, need: 0, sc: 1.5 },
  parasite: { boss: 'THE PARASITE', hint: 'It heals alone. Keep hitting it!', hp: 32, r: 1.0, spd: 2.8, range: 4.5, keep: -9, need: 0, sc: 2.1, goo: true },
  /* the last town: an ancient green mass that eats the town against you */
  primordial: { boss: 'THE PRIMORDIAL', hint: 'POUNCE over its slam!', hp: 60, r: 1.2, spd: 1.7, range: 7.0, keep: -9, need: 0, sc: 2.8, goo: true, food: 'boss2' } };
const BOSSES = ['purifier', 'screamer', 'zero', 'harvester', 'parasite', 'primordial'];
/* which kinds a town sends (town 1 first) */
const MIX = [['burner', 'drone'], ['burner', 'chem', 'drone'], ['burner', 'chem', 'drone', 'sonic'], ['burner', 'chem', 'drone', 'sonic', 'cryo']];

const BOX = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.SphereGeometry(0.5, 10, 8), DISH = new THREE.ConeGeometry(0.5, 0.5, 12, 1, true);
const mats = new Map();
const M = (c, e = 0) => { const k = c + '_' + e; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, emissive: e, side: THREE.DoubleSide })); return mats.get(k); };
function part(parent, mat, w, h, d, x, y, z, geo = BOX) { const m = new THREE.Mesh(geo, mat); m.scale.set(w, h, d); m.position.set(x, y, z); parent.add(m); return m; }

function makeMan(kind) {
  const g = makeCharacter(kind === 'burner' ? 'blBurner' : 'blChem'), u = g.userData, fire = kind === 'burner';
  g.scale.setScalar(0.25);
  if (u.head) part(u.head, M(fire ? 0x2a1608 : 0x10222a, fire ? 0x7a2a00 : 0x0a4a5a), 0.72, 0.3, 0.3, 0, 0.04, 0.4);
  if (u.body) part(u.body, M(fire ? 0xd8362a : 0x3fbf4a), 0.62, 0.62, 0.5, 0, 0.08, -0.62);
  if (u.armR) part(u.armR, M(0x30343c), 0.1, 0.1, 0.7, 0, -0.72, 0.3);
  return g;
}
function makeTruck(kind) {
  const g = new THREE.Group(), sonic = kind === 'sonic', body = sonic ? 0x3a3550 : 0xdfe9f2, trim = sonic ? 0xb46aff : 0x4ad8ff;
  part(g, M(body), 0.72, 0.34, 1.5, 0, 0.36, 0); part(g, M(body), 0.68, 0.3, 0.42, 0, 0.68, 0.5); part(g, M(0x10151c), 0.6, 0.16, 0.02, 0, 0.7, 0.72);
  part(g, M(trim, trim), 0.74, 0.06, 1.52, 0, 0.3, 0);
  for (const [x, z] of [[-0.36, 0.5], [0.36, 0.5], [-0.36, -0.5], [0.36, -0.5]]) part(g, M(0x15171c), 0.14, 0.3, 0.3, x, 0.15, z);
  const top = new THREE.Group(); top.position.set(0, 0.62, -0.25); g.add(top); g.userData.top = top;
  if (sonic) { part(top, M(0x55506a), 0.16, 0.3, 0.16, 0, 0.12, 0); const d = part(top, M(0xcdb4ff, 0x5a2aa0), 0.8, 0.5, 0.8, 0, 0.42, 0.1, DISH); d.rotation.x = -PI / 2; g.userData.dish = d; }
  else { part(top, M(0x9fb4c4), 0.4, 0.26, 0.4, 0, 0.1, 0); part(top, M(0xeaf6ff), 0.16, 0.16, 0.95, 0, 0.2, 0.45); part(top, M(0x8ff0ff, 0x2aa8d8), 0.22, 0.22, 0.14, 0, 0.2, 0.95);
    part(g, M(0x8ff0ff, 0x1a88b8), 0.26, 0.26, 0.5, -0.2, 0.62, -0.5, BALL); part(g, M(0x8ff0ff, 0x1a88b8), 0.26, 0.26, 0.5, 0.2, 0.62, -0.5, BALL); }
  return g;
}
function makeDrone() {
  const g = new THREE.Group(), blades = [];
  part(g, M(0x2b3038), 0.3, 0.1, 0.3, 0, 0, 0); part(g, M(0xff3b3b, 0xc01010), 0.1, 0.08, 0.06, 0, -0.02, 0.16); part(g, M(0x4ad8ff, 0x1a88b8), 0.06, 0.14, 0.06, 0, -0.12, 0);
  for (const [x, z] of [[-0.24, 0.24], [0.24, 0.24], [-0.24, -0.24], [0.24, -0.24]]) { part(g, M(0x2b3038), 0.05, 0.04, 0.05, x * 0.6, 0.03, z * 0.6); blades.push(part(g, M(0xbfc8d4), 0.24, 0.015, 0.05, x, 0.07, z)); }
  g.userData.blades = blades; return g;
}
function makeFence() {
  const g = new THREE.Group(), wires = [];
  for (const x of [-1, 0, 1]) { part(g, M(0xe8b020), 0.12, 0.7, 0.12, x, 0.35, 0); part(g, M(0x20242c), 0.16, 0.08, 0.16, x, 0.72, 0); }
  for (const y of [0.22, 0.42, 0.62]) wires.push(part(g, M(0x8ff0ff, 0x4ad8ff), 2, 0.035, 0.035, 0, y, 0));
  g.userData.wires = wires; return g;
}

function makePrimordial() {
  const g = new THREE.Group(), balls = [], spikes = [], goo = M(0x1f6a52, 0x06281c), dark = M(0x050807), tooth = M(0xe8e2c0, 0x3a3420);
  for (const [x, y, z, r] of [[0, 0.5, 0, 1.2], [0.5, 0.36, 0.3, 0.7], [-0.52, 0.34, 0.2, 0.68], [0.1, 0.3, -0.55, 0.72], [-0.15, 0.9, 0.05, 0.66], [0.3, 0.24, 0.6, 0.5], [-0.45, 0.22, -0.4, 0.52], [0.55, 0.62, -0.2, 0.5], [-0.3, 0.64, 0.5, 0.46]]) { const m = part(g, goo, r, r * 0.9, r, x, y, z, BALL); m.userData.r = r; balls.push(m); }
  /* three mouths: a dark pit ringed with teeth */
  for (const [x, y, z, s] of [[0, 0.62, 0.58, 1], [-0.56, 0.5, 0.3, 0.7], [0.6, 0.46, 0.2, 0.7]]) { const mo = new THREE.Group(); mo.position.set(x, y, z); mo.lookAt(x * 3, y + 0.2, z * 3 + 0.01); g.add(mo); part(mo, dark, 0.44 * s, 0.34 * s, 0.14, 0, 0, 0, BALL);
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, t = part(mo, tooth, 0.07 * s, 0.16 * s, 0.07 * s, cos(a) * 0.2 * s, sin(a) * 0.15 * s, 0.06, DISH); t.rotation.z = a + PI / 2; } }
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.3, m = part(g, goo, 0.16, 1.1, 0.16, cos(a) * 0.62, 0.45, sin(a) * 0.62, DISH); m.rotation.set(sin(a) * 1.0, 0, -cos(a) * 1.0); spikes.push(m); }
  for (const [x, y, z] of [[0.3, 0.86, 0.3], [-0.34, 0.74, 0.34], [0.1, 1.08, -0.1], [-0.5, 0.5, -0.2], [0.5, 0.4, -0.45]]) part(g, M(0xffc23a, 0xd87a00), 0.12, 0.12, 0.12, x, y, z, BALL);
  const pool = part(g, M(0x0e3a2c, 0x041810), 2.2, 0.05, 2.2, 0, 0.14, 0, BALL);
  g.userData = { balls, spikes, pool, goo, armour: M(0x8a8f7a, 0x14160e), top: new THREE.Group() }; g.add(g.userData.top); return g;
}
function makeRival(frag) {
  const g = new THREE.Group(), balls = [], goo = frag ? M(0x1f6a52, 0x06281c) : M(0xa8122a, 0x4a0010), vein = M(0xffc23a, 0xd87a00);
  for (const [x, y, z, r] of [[0, 0.42, 0, 1], [0.34, 0.3, 0.2, 0.62], [-0.36, 0.28, 0.1, 0.58], [0.05, 0.26, -0.38, 0.6], [-0.1, 0.72, 0.05, 0.55], [0.18, 0.2, 0.42, 0.42], [-0.3, 0.18, -0.3, 0.4]]) { const m = part(g, goo, r, r * 0.9, r, x, y, z, BALL); m.userData.r = r; balls.push(m); }
  for (const [x, y, z] of [[0.2, 0.62, 0.36], [-0.26, 0.5, 0.3], [0.38, 0.4, -0.1], [-0.05, 0.9, -0.1], [-0.4, 0.34, -0.14]]) part(g, vein, 0.1, 0.1, 0.1, x, y, z, BALL);
  const pool = part(g, frag ? M(0x0e3a2c, 0x041810) : M(0x5a0814, 0x2a0008), 1.7, 0.05, 1.7, 0, 0.14, 0, BALL);
  g.userData.balls = balls; g.userData.pool = pool; return g;
}

function makeBoss(kind) {
  if (kind === 'primordial') return makePrimordial();
  if (kind === 'parasite') { const g = makeRival(), spikes = []; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, m = part(g, M(0x7a0a1c, 0x3a0008), 0.16, 0.9, 0.16, cos(a) * 0.55, 0.45, sin(a) * 0.55, DISH); m.rotation.set(sin(a) * 0.9, 0, -cos(a) * 0.9); spikes.push(m); }
    part(g, M(0xffc23a, 0xd87a00), 0.22, 0.22, 0.22, 0, 0.98, 0.1, BALL); g.userData.spikes = spikes; g.userData.top = new THREE.Group(); g.add(g.userData.top); return g; }
  const g = new THREE.Group(), top = new THREE.Group(); top.position.set(0, 0.78, -0.1); g.add(top); g.userData.top = top;
  const wheels = (c) => { for (const x of [-0.5, 0.5]) for (const z of [-0.7, 0, 0.7]) part(g, M(c), 0.2, 0.4, 0.4, x, 0.2, z); };
  if (kind === 'purifier') {
    part(g, M(0x4a4e58), 1.0, 0.5, 2.0, 0, 0.5, 0); part(g, M(0xd8362a, 0x5a0a00), 1.04, 0.08, 2.04, 0, 0.42, 0); part(g, M(0x30343c), 1.2, 0.5, 0.12, 0, 0.36, 1.1); wheels(0x15171c);
    part(g, M(0xd8362a), 0.4, 0.4, 0.7, -0.25, 0.9, -0.65, BALL); part(g, M(0xd8362a), 0.4, 0.4, 0.7, 0.25, 0.9, -0.65, BALL);
    part(top, M(0x5a606c), 0.6, 0.3, 0.6, 0, 0.1, 0); for (const x of [-0.16, 0.16]) { part(top, M(0x30343c), 0.12, 0.12, 0.9, x, 0.14, 0.6); part(top, M(0xffa02a, 0xff6a00), 0.16, 0.16, 0.12, x, 0.14, 1.06); }
  } else if (kind === 'screamer') {
    part(g, M(0x2e2a44), 1.0, 0.46, 2.0, 0, 0.48, 0); part(g, M(0xb46aff, 0xb46aff), 1.04, 0.07, 2.04, 0, 0.4, 0); wheels(0x15171c);
    for (const x of [-0.56, 0.56]) part(g, M(0x15171c), 0.1, 0.4, 0.9, x, 0.62, -0.2);
    part(top, M(0x55506a), 0.2, 0.5, 0.2, 0, 0.2, 0); const ds = [];
    for (const [x, y, s] of [[0, 0.62, 1.1], [-0.55, 0.36, 0.7], [0.55, 0.36, 0.7]]) { const d = part(top, M(0xcdb4ff, 0x5a2aa0), s, s * 0.6, s, x, y, 0.15, DISH); d.rotation.x = -PI / 2; ds.push(d); }
    g.userData.dishes = ds;
  } else if (kind === 'zero') {
    part(g, M(0xe6eef6), 1.0, 0.5, 2.1, 0, 0.5, 0); part(g, M(0x4ad8ff, 0x4ad8ff), 1.04, 0.07, 2.14, 0, 0.42, 0); wheels(0x1c2a36);
    for (const x of [-0.28, 0, 0.28]) part(g, M(0x8ff0ff, 0x1a88b8), 0.3, 0.3, 0.8, x, 0.9, -0.6, BALL);
    part(top, M(0x9fb4c4), 0.56, 0.3, 0.56, 0, 0.1, 0.2); for (const x of [-0.17, 0.17]) { part(top, M(0xeaf6ff), 0.15, 0.15, 1.2, x, 0.16, 0.8); part(top, M(0x8ff0ff, 0x2aa8d8), 0.2, 0.2, 0.14, x, 0.16, 1.42); }
  } else {
    part(g, M(0xd8a81a), 1.1, 0.7, 1.4, 0, 0.85, 0); part(g, M(0x1c1c20), 1.14, 0.12, 1.44, 0, 0.62, 0); part(g, M(0x1c1c20), 1.14, 0.12, 1.44, 0, 1.08, 0); part(g, M(0xff3b3b, 0xc01010), 0.5, 0.14, 0.04, 0, 1.0, 0.71);
    for (const x of [-0.3, 0.3]) part(g, M(0x6a2a8a, 0x3a0a5a), 0.42, 0.5, 0.42, x, 1.32, -0.3, BALL);
    const legs = [], claws = [];
    for (const [x, z] of [[-0.62, 0.5], [0.62, 0.5], [-0.62, -0.5], [0.62, -0.5]]) legs.push(part(g, M(0x30343c), 0.16, 0.6, 0.16, x, 0.3, z));
    for (const x of [-0.5, 0.5]) { const arm = new THREE.Group(); arm.position.set(x, 0.8, 0.7); g.add(arm); part(arm, M(0x30343c), 0.14, 0.14, 0.7, 0, 0, 0.3);
      const a = part(arm, M(0xbfc8d4), 0.06, 0.12, 0.46, -0.1, 0, 0.82), b = part(arm, M(0xbfc8d4), 0.06, 0.12, 0.46, 0.1, 0, 0.82); claws.push([arm, a, b]); }
    g.userData.legs = legs; g.userData.claws = claws;
  }
  return g;
}

export function createFoes(E) {
  const { scene, fx, blob } = E, units = [], shots = [], hazards = [], seen = {}, tmp = new THREE.Vector3();
  let boss = null, bossT = 35, fragNow = false;
  let spawnT = 18, lv = 1, hitT = 0, lim = null, rivalT = 40, rivals = 0;
  const P = (x, y, z) => new THREE.Vector3(x, y, z);

  function add(kind, x, z, rot) {
    const F = FOE[kind], o = F.boss ? makeBoss(kind) : F.man ? makeMan(kind) : kind === 'drone' ? makeDrone() : kind === 'fence' ? makeFence() : kind === 'rival' ? makeRival(fragNow) : makeTruck(kind);
    o.position.set(x, F.fly || 0, z); if (rot != null) o.rotation.y = rot; scene.add(o);
    const u = { k: kind, F, o, pos: o.position, hp: F.hp, t: 1 + random() * 1.5, ph: random() * 6, side: random() < 0.5 ? 1 : -1, fxT: 0, dead: false };
    if (kind === 'rival') { u.s = 0.7; u.scan = 0; u.prey = null; u.o.scale.setScalar(u.s); rivals++; }
    if (F.boss) { o.scale.setScalar(F.sc); u.hp = u.max = F.hp * max(0.7, E.foeK()); u.t2 = 5; u.scan = 0; u.lastHit = 0; boss = u; E.banner('MINI BOSS: ' + F.boss + '!'); E.sfx.alarm && E.sfx.alarm(); }
    units.push(u);
    if (F.say && !seen[kind]) { seen[kind] = true; E.banner(F.say); }
    return u;
  }
  function die(u, eaten) {
    if (u.dead) return; u.dead = true; if (u.k === 'rival') rivals--; scene.remove(u.o); const i = units.indexOf(u); if (i >= 0) units.splice(i, 1);
    const p = P(u.pos.x, (u.F.fly || 0) + 0.3, u.pos.z);
    if (u.F.boss) { boss = null; E.bossBar(null); for (let j = 0; j < 4; j++) E.after(j * 0.18, () => fx.explode(P(p.x + (random() - 0.5) * 1.6, 0.4 + random(), p.z + (random() - 0.5) * 1.6), 1.2));
      fx.shock(p, 4, 0xffe2b0, 0.5); E.sfx.boom && E.sfx.boom(); E.banner(u.F.boss + ' IS DOWN!'); E.ate(u.F.food || 'boss', u.pos); return; }
    if (u.F.man) fx.puff('bit', p, 0.6); else { fx.explode(p, u.k === 'drone' ? 0.5 : 0.9); fx.sparks(p, 12, { c: [0x8ff0ff, 0xffffff] }); E.sfx.boom && E.sfx.boom(); }
    if (eaten && u.F.food) E.ate(u.F.food, u.pos); else E.award(u.F.pts, u.pos);
  }
  /* a tendril or the body hits it; small blobs cannot hurt the trucks */
  function hit(u, n = 1, how = 'lash') {
    if (u.dead) return;
    if (u.F.boss) { n = how === 'slam' ? 3 : how === 'touch' ? 0.25 : u.k === 'harvester' ? 0.35 : 1; if (u.armT > 0) n *= 0.2; u.lastHit = E.played(); if (how === 'slam') E.popup(u.pos, 'CRUNCH!', '#ffd24a'); }
    if (!u.F.boss && blob.G.stage < u.F.need) { if (hitT <= 0) { hitT = 0.8; E.popup(u.pos, u.k === 'fence' ? 'LIVE FENCE!' : 'TOO SMALL!', '#ff9a8a'); } return; }
    if (u.k === 'rival' && u.s > blob.R * 0.95) n *= 0.4; /* a bigger rival shrugs most of a tendril off */ u.hp -= n; fx.sparks(P(u.pos.x, 0.5, u.pos.z), 6, {}); if (u.hp <= 0) die(u, true);
  }
  const target = (u) => ({ kind: 'foe', pos: u.pos, hit: () => hit(u), ok: () => !u.dead });

  function spot() {
    const c = blob.G.c, a = random() * PI * 2, d = 12 + 3.5 * blob.R; tmp.set(c.x + cos(a) * d, 0, c.z + sin(a) * d);
    if (lim) { tmp.x = max(-lim.x, min(lim.x, tmp.x)); tmp.z = max(-lim.z, min(lim.z, tmp.z)); }
    E.collide(tmp, 0.8); if (E.wet && E.wet(tmp.x, tmp.z)) { const a2 = random() * PI * 2; tmp.set(c.x + cos(a2) * d, 0, c.z + sin(a2) * d); if (lim) { tmp.x = max(-lim.x, min(lim.x, tmp.x)); tmp.z = max(-lim.z, min(lim.z, tmp.z)); } E.collide(tmp, 0.8); } /* (never out on the water: one more try elsewhere, and wave() skips a wet one) */ return tmp;
  }
  function wave() {
    const mix = MIX[min(MIX.length - 1, lv - 1)], kind = mix[(random() * mix.length) | 0], F = FOE[kind], p = spot();
    if (hypot(p.x - blob.G.c.x, p.z - blob.G.c.z) < 7 || (E.wet && !FOE[kind].fly && E.wet(p.x, p.z))) return; /* cornered at the edge of town: next time */
    const n = F.man ? (lv >= 4 ? 3 : 2) : kind === 'drone' ? (lv >= 3 ? 2 : 1) : 1;
    for (let i = 0; i < n; i++) add(kind, p.x + (random() - 0.5) * 0.9, p.z + (random() - 0.5) * 0.9);
  }
  function fences() {
    const boxes = E.poiBoxes(); let n = min(boxes.length, lv - 1);
    for (let i = 0; i < n; i++) { const b = boxes[(i * 2 + 1) % boxes.length], cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, s = (i + lv) % 4;
      if (s === 0) add('fence', cx, b.max.z + 0.9, 0); else if (s === 1) add('fence', cx, b.min.z - 0.9, 0); else if (s === 2) add('fence', b.max.x + 0.9, cz, PI / 2); else add('fence', b.min.x - 0.9, cz, PI / 2); }
  }

  function hazard(kind, x, z, r, life) {
    const h = { kind, x, z, r, t: life, tick: 0, m: null };
    if (kind === 'fire') fx.ignite(P(x, 0.15, z), r * 1.1, life); else { h.m = new THREE.Mesh(BALL, M(0xbfefff, 0x2a88b8)); h.m.scale.set(r * 2, 0.05, r * 2); h.m.position.set(x, 0.13, z); scene.add(h.m); }
    hazards.push(h);
  }
  function bossAttack(u, dt, nx, nz, edge, tip, on) {
    const c = blob.G.c, R = blob.R, k = u.k; u.t -= dt; u.t2 -= dt;
    if (k === 'purifier') {
      if ((u.fxT -= dt) < 0) { u.fxT = 0.04; const f = random(), s = random() < 0.5 ? -0.25 : 0.25; fx.puff('flame', P(tip.x + (on.x - tip.x) * f - nz * s, 0.9 + (on.y - 0.9) * f, tip.z + (on.z - tip.z) * f + nx * s), 0.5 + 0.7 * f); }
      if (u.t < 0) { u.t = 0.3; E.hurt(1.0, 'fire', u.pos); E.burn(2.5); fx.puff('smoke', on, 0.9); E.sfx.flame && E.sfx.flame(); }
      if (u.t2 < 0) { u.t2 = 5.5; hazard('fire', c.x, c.z, 1.2 + 0.3 * R, 5); E.popup(P(c.x, R, c.z), 'FIRE UNDER YOU: MOVE!', '#ff9a3a'); }
    } else if (k === 'screamer') {
      for (const d of u.o.userData.dishes) d.scale.y = d.scale.x * (0.6 + 0.12 * sin(E.played() * 30));
      if (u.t < 0) { u.t = 1.2; fx.shock(P(u.pos.x, 1.4, u.pos.z), 2.2, 0xc9a6ff, 0.3); E.after(0.18, () => { if (u.dead) return; fx.shock(P(c.x, 0.2, c.z), 1.2 + R, 0xc9a6ff, 0.4); E.hurt(1.4, 'sonic', u.pos); E.shake(1.5); }); E.sfx.sonar && E.sfx.sonar(); }
      if (u.t2 < 0) { u.t2 = 7; fx.shock(P(u.pos.x, 0.3, u.pos.z), 9, 0xe6d4ff, 0.7); E.hurt(3, 'sonic', u.pos); E.shake(2.5); E.knock(nx * 1.6, nz * 1.6); E.popup(P(c.x, R, c.z), 'THE SCREAM!', '#c9a6ff'); E.sfx.scream && E.sfx.scream(); }
    } else if (k === 'zero') {
      if (u.t < 0) { u.t = 3; for (const s of [-1.7, 0, 1.7]) { const m = new THREE.Mesh(BALL, M(0xdff8ff, 0x4ad8ff)); m.scale.setScalar(0.36); m.position.set(tip.x + nx * 1.6, 1.3, tip.z + nz * 1.6); scene.add(m); shots.push({ m, tx: c.x - nz * s, tz: c.z + nx * s, from: u.pos, frost: true }); } E.sfx.freeze && E.sfx.freeze(); }
    } else if (k === 'harvester') {
      const w = sin(E.played() * 9); for (const [arm, a, b] of u.o.userData.claws) { arm.rotation.x = -0.25 + 0.2 * w; a.position.x = -0.1 - 0.06 * w; b.position.x = 0.1 + 0.06 * w; }
      if (u.t < 0 && blob.G.air < 0.3) { u.t = 0.8; E.hurt(2.4, 'claw', u.pos); E.slow(0.9); fx.puff('bit', on, 0.8); fx.sparks(on, 6, {}); E.popup(P(c.x, R, c.z), 'HARVESTED!', '#ffd24a'); E.sfx.clang && E.sfx.clang(); }
    } else if (k === 'parasite') {
      if (u.t < 0) { u.t = 1.8; const len = hypot(on.x - u.pos.x, on.z - u.pos.z), m = new THREE.Mesh(BOX, M(0xa8122a, 0x6a0010)); m.scale.set(0.12, 0.12, len); m.position.set((on.x + u.pos.x) / 2, 0.7, (on.z + u.pos.z) / 2); m.rotation.y = atan2(nx, nz); scene.add(m); E.after(0.22, () => scene.remove(m));
        E.hurt(2, 'lash', u.pos); fx.puff('bit', on, 0.7); E.sfx.snap && E.sfx.snap(); }
      if (edge < 0.5 && u.t2 < 0 && blob.G.air < 0.3) { u.t2 = 0.6; E.hurt(1.8, 'bite', u.pos); E.sfx.chomp && E.sfx.chomp(); }
    } else if (k === 'primordial') {
      const q = u.q || (u.q = { l: [0.6, 1.4, 2.2], pull: 6, area: 9, swarm: 5, arm: 12 }), over = P(c.x, R, c.z);
      const whip = (col, w, y) => { const len = hypot(on.x - u.pos.x, on.z - u.pos.z), m = new THREE.Mesh(BOX, col); m.scale.set(w, w, len); m.position.set((on.x + u.pos.x) / 2, y, (on.z + u.pos.z) / 2); m.rotation.y = atan2(nx, nz); scene.add(m); E.after(0.25, () => scene.remove(m)); };
      /* three tendrils, each on its own clock */
      for (let i = 0; i < 3; i++) if ((q.l[i] -= dt) < 0) { q.l[i] = 3 + i * 0.7; whip(u.o.userData.goo, 0.14, 0.7 + i * 0.5); E.hurt(1.1, 'lash', u.pos); fx.puff('bit', on, 0.7); E.sfx.snap && E.sfx.snap(); }
      /* it grabs you and hauls you in */
      if ((q.pull -= dt) < 0) { q.pull = 8; if (blob.G.air < 0.3) { whip(M(0xffc23a, 0xd87a00), 0.22, 0.9); E.knock(-nx * 2.2, -nz * 2.2); E.slow(1.2); E.popup(over, 'GRABBED!', '#ffc23a'); } }
      /* the big slam: a warning glow, then a shockwave you can POUNCE over */
      if ((q.area -= dt) < 0) { q.area = 10; fx.glow(P(u.pos.x, 0.2, u.pos.z), 7, 0xffc23a, 1.2, 0.4); E.popup(over, 'IT IS ABOUT TO SLAM: POUNCE!', '#ffc23a');
        E.after(1.2, () => { if (u.dead) return; fx.shock(P(u.pos.x, 0.3, u.pos.z), 7.5, 0xffc23a, 0.6); E.sfx.boom && E.sfx.boom(); const b = blob.G.c, bx = b.x - u.pos.x, bz = b.z - u.pos.z, bd = hypot(bx, bz) || 1e-3; if (bd < 7 + 0.5 * blob.R && blob.G.air < 0.3) { E.hurt(4, 'slam', u.pos); E.knock(bx / bd * 1.8, bz / bd * 1.8); } }); }
      /* pieces of it break off and go hunting */
      if ((q.swarm -= dt) < 0) { q.swarm = 12; if (rivals < 5) { fragNow = true; for (let j = 0; j < 3; j++) { const a = random() * PI * 2, f = add('rival', u.pos.x + cos(a) * 2.2, u.pos.z + sin(a) * 2.2); f.s = 0.5; f.hp = 1; } fragNow = false; E.popup(u.pos, 'FRAGMENTS!', '#7affc0'); } }
      if ((q.arm -= dt) < 0) { q.arm = 14; u.armT = 4; E.popup(u.pos, 'ARMOURED!', '#c8ccb8'); }
      if (edge < 0.8 && u.t2 < 0 && blob.G.air < 0.3) { u.t2 = 1; E.hurt(2, 'bite', u.pos); E.sfx.chomp && E.sfx.chomp(); }
    }
  }
  function attack(u, dt, dx, dz, d, edge) {
    const c = blob.G.c, R = blob.R, nx = dx / d, nz = dz / d, tip = P(u.pos.x + nx * 0.3, u.F.fly ? u.pos.y - 0.1 : 0.4, u.pos.z + nz * 0.3), on = P(c.x - nx * R * 0.55, 0.35 + 0.3 * R, c.z - nz * R * 0.55);
    if (u.F.boss) { bossAttack(u, dt, nx, nz, edge, tip, on); return; }
    if (u.k === 'burner' || u.k === 'chem') {
      const fire = u.k === 'burner';
      if ((u.fxT -= dt) < 0) { u.fxT = 0.06; const f = random(), q = P(tip.x + (on.x - tip.x) * f, tip.y + (on.y - tip.y) * f + 0.1, tip.z + (on.z - tip.z) * f);
        if (fire) fx.puff('flame', q, 0.35 + 0.5 * f); else fx.sparks(q, 2, { c: [0xb6ff7a, 0xf0ffe0], speed: 1.6, up: 1.2 }); }
      if ((u.t -= dt) < 0) { u.t = 0.3; if (fire) { E.hurt(0.75, 'fire', u.pos); E.burn(2.5); fx.puff('smoke', on, 0.7); E.sfx.flame && E.sfx.flame(); } else { E.hurt(0.3, 'foam', u.pos); E.slow(1.2); E.sfx.fizz && E.sfx.fizz(); } }
    } else if (u.k === 'sonic') {
      if ((u.t -= dt) < 0) { u.t = 1.5; fx.shock(P(u.pos.x, 0.9, u.pos.z), 1.6, 0xc9a6ff, 0.3); E.after(0.18, () => { if (u.dead) return; fx.shock(P(c.x, 0.2, c.z), 1.2 + R, 0xc9a6ff, 0.4); E.hurt(1.5, 'sonic', u.pos); E.shake(1.7); }); E.sfx.sonar && E.sfx.sonar(); }
    } else if (u.k === 'cryo') {
      if ((u.t -= dt) < 0) { u.t = 3.6; const m = new THREE.Mesh(BALL, M(0xdff8ff, 0x4ad8ff)); m.scale.setScalar(0.3); m.position.set(tip.x + nx * 0.6, 0.85, tip.z + nz * 0.6); scene.add(m);
        const lead = 0.5; shots.push({ m, tx: c.x + (blob.G.v.x || 0) * lead * 0.3, tz: c.z + (blob.G.v.z || 0) * lead * 0.3, from: u.pos }); E.sfx.freeze && E.sfx.freeze(); }
    } else if (u.k === 'drone') {
      if ((u.t -= dt) < 0) { u.t = 2.2; fx.zap(on, 0x7fe0ff); fx.sparks(on, 6, { c: [0x8ff0ff, 0xffffff] }); fx.glow(P(u.pos.x, u.pos.y, u.pos.z), 0.5, 0x7fe0ff, 0.2); E.hurt(1.0, 'zap', u.pos); E.sfx.zap && E.sfx.zap(); }
    }
  }

  function rival(u, dt, dx, dz, d) {
    const c = blob.G.c, R = blob.R, s = u.s, big = s > R * 0.95, t = E.played(); let mx = 0, mz = 0, k = 1;
    if (d < 3 + R + s) { const g = big ? 1 : -1; mx = dx / d * g; mz = dz / d * g; k = big ? 1 : 1.15; }
    else { if ((u.scan -= dt) < 0) { u.scan = 0.5; u.prey = null; let bd = 12; for (const p of E.people()) { if (p.userData.caught) continue; const q = hypot(p.position.x - u.pos.x, p.position.z - u.pos.z); if (q < bd) { bd = q; u.prey = p; } } }
      const p = u.prey; if (p && !p.userData.caught) { const px = p.position.x - u.pos.x, pz = p.position.z - u.pos.z, pd = hypot(px, pz) || 1e-3; mx = px / pd; mz = pz / pd;
        if (pd < 0.4 * s + 0.2) { E.takePerson(p); u.prey = null; u.scan = 0; u.s = min(2.6, s + 0.07); u.hp = min(12, u.hp + 0.6); fx.puff('bit', P(u.pos.x, 0.3, u.pos.z), 0.5); } }
      else { mx = dx / d * 0.5; mz = dz / d * 0.5; } }
    u.pos.x += mx * u.F.spd * k * dt; u.pos.z += mz * u.F.spd * k * dt; E.collide(u.pos, 0.35 * s);
    if (lim) { u.pos.x = max(-lim.x - 1, min(lim.x + 1, u.pos.x)); u.pos.z = max(-lim.z - 1, min(lim.z + 1, u.pos.z)); }
    if (mx || mz) u.o.rotation.y = atan2(mx, mz); u.o.scale.setScalar(u.s);
    const bs = u.o.userData.balls; for (let i = 0; i < bs.length; i++) { const m = bs[i], w = 1 + 0.13 * sin(t * 5 + i * 1.7 + u.ph); m.scale.set(m.userData.r * w, m.userData.r * 0.9 / w, m.userData.r * w); }
    u.o.userData.pool.scale.x = u.o.userData.pool.scale.z = 1.7 + 0.2 * sin(t * 2.3 + u.ph);
    if (big && d < 0.6 * R + 0.5 * s && blob.G.air < 0.3 && (u.t -= dt) < 0) { u.t = 0.6; E.hurt(1.2 + s, 'bite', u.pos); fx.puff('bit', P(c.x, 0.4, c.z), 0.6); E.sfx.chomp && E.sfx.chomp(); }
  }

  function update(dt) {
    const c = blob.G.c, R = blob.R, st = blob.G.stage, k = E.foeK(); hitT -= dt;
    if ((spawnT -= dt) < 0) { spawnT = max(6, 19 - 2 * lv - 1.5 * st) / max(0.5, k); const mobile = units.filter((u) => u.k !== 'fence' && !u.F.boss).length; if (mobile < (2 + lv * 1.4 + st) * k) wave(); }
    if (lv >= 2 && (rivalT -= dt) < 0) { rivalT = 45; if (rivals < (lv >= 5 ? 2 : 1)) { const p = spot(); if (hypot(p.x - c.x, p.z - c.z) > 7) add('rival', p.x, p.z); } }
    /* the town's mini boss rolls in once the round is under way */
    if (bossT > 0 && (bossT -= dt) <= 0 && BOSSES[lv - 1]) { const p = spot(); if (hypot(p.x - c.x, p.z - c.z) > 7) add(BOSSES[lv - 1], p.x, p.z); else bossT = 3; }
    if (boss) { const u = boss, t = E.played(); E.bossBar(u.F.boss, max(0, u.hp / u.max), -1, u.F.hint);
      if (u.F.goo) { if (t - u.lastHit > 3) u.hp = min(u.max, u.hp + 0.7 * dt); const bs = u.o.userData.balls; for (let i = 0; i < bs.length; i++) { const m = bs[i], w = 1 + 0.13 * sin(t * 5 + i * 1.7); m.scale.set(m.userData.r * w, m.userData.r * 0.9 / w, m.userData.r * w); }
        for (let i = 0; i < u.o.userData.spikes.length; i++) u.o.userData.spikes[i].scale.y = 0.9 + 0.35 * sin(t * 4 + i * 2.1);
        if ((u.scan -= dt) < 0) { u.scan = 0.5; for (const p of E.people()) if (!p.userData.caught && hypot(p.position.x - u.pos.x, p.position.z - u.pos.z) < 1.6) { E.takePerson(p); u.hp = min(u.max, u.hp + 1); fx.puff('bit', P(p.position.x, 0.3, p.position.z), 0.5); break; } } }
      if (u.k === 'primordial') { const was = u.armOn; u.armT = (u.armT || 0) - dt; u.armOn = u.armT > 0; if (was !== u.armOn) for (const m of u.o.userData.balls) m.material = u.armOn ? u.o.userData.armour : u.o.userData.goo;
        /* it eats the town too: a building in reach goes down, and it heals and swells */
        if ((u.eatT = (u.eatT == null ? 4 : u.eatT) - dt) < 0) { u.eatT = 3.5; if (E.absorb(u.pos.x, u.pos.z, 1.4 * u.o.scale.x)) { u.hp = min(u.max, u.hp + 4); u.grown = min(12, (u.grown || 0) + 1); u.o.scale.setScalar(u.F.sc * (1 + 0.04 * u.grown)); } } }
      if (u.k === 'harvester') { const lg = u.o.userData.legs; for (let i = 0; i < lg.length; i++) lg[i].position.y = 0.3 + 0.06 * max(0, sin(t * 10 + i * 1.6)); } }
    for (let i = hazards.length - 1; i >= 0; i--) { const h = hazards[i]; h.t -= dt; h.tick -= dt;
      if (h.t <= 0) { if (h.m) scene.remove(h.m); hazards.splice(i, 1); continue; }
      if (h.m) h.m.scale.x = h.m.scale.z = h.r * 2 * min(1, h.t / 0.6);
      if (h.tick < 0 && blob.G.air < 0.3 && hypot(c.x - h.x, c.z - h.z) < h.r + 0.4 * R) { h.tick = 0.4; if (h.kind === 'fire') { E.hurt(0.7, 'fire', null); E.burn(1.5); } else E.slow(0.7); } }
    for (let i = units.length - 1; i >= 0; i--) {
      const u = units[i], F = u.F, dx = c.x - u.pos.x, dz = c.z - u.pos.z, d = hypot(dx, dz) || 1e-3, edge = d - 0.6 * R;
      if (u.k === 'rival') { rival(u, dt, dx, dz, d); continue; }
      if (u.k === 'fence') {
        const w = u.o.userData.wires, a = 0.5 + 0.5 * sin(E.played() * 14 + u.ph); for (const m of w) m.scale.y = 0.03 + 0.02 * a;
        if (d < F.r + 0.55 * R && blob.G.air < 0.3) { if (st >= F.need) { fx.sparks(P(u.pos.x, 0.4, u.pos.z), 16, { c: [0x8ff0ff, 0xffffff] }); die(u, false); E.popup(u.pos, 'FENCE CRUSHED!', '#8ff0ff'); }
          else if ((u.t -= dt) < 0) { u.t = 0.45; fx.zap(P(c.x, 0.4, c.z), 0x8ff0ff); E.hurt(2.2, 'zap', u.pos); E.knock(dx / d, dz / d); E.sfx.zap && E.sfx.zap(); } }
        continue;
      }
      const nx = dx / d, nz = dz / d, want = F.keep, far = F.range - 0.3; let mx = 0, mz = 0;
      if (edge > far) { mx = nx; mz = nz; } else if (edge < want) { mx = -nx * 0.8; mz = -nz * 0.8; } else if (F.fly) { mx = -nz * u.side * 0.6; mz = nx * u.side * 0.6; }
      const moving = mx !== 0 || mz !== 0;
      if (moving) { u.pos.x += mx * F.spd * dt; u.pos.z += mz * F.spd * dt; if (!F.fly) E.collide(u.pos, F.boss ? 0.45 : F.r); if (lim) { u.pos.x = max(-lim.x - 1, min(lim.x + 1, u.pos.x)); u.pos.z = max(-lim.z - 1, min(lim.z + 1, u.pos.z)); } }
      const face = atan2(dx, dz);
      if (F.man) { u.o.rotation.y = face; animateWalk(u.o, dt, moving ? F.spd : 0); }
      else if (F.fly) { u.o.rotation.y = face; u.pos.y = F.fly + 0.12 * sin(E.played() * 3 + u.ph) + 0.25 * R; for (const b of u.o.userData.blades) b.rotation.y += dt * 40; }
      else { if (moving) { let dr = atan2(mx, mz) - u.o.rotation.y; while (dr > PI) dr -= 2 * PI; while (dr < -PI) dr += 2 * PI; u.o.rotation.y += dr * min(1, dt * 5); } u.o.userData.top.rotation.y = face - u.o.rotation.y; }
      if (edge < F.range) attack(u, dt, dx, dz, d, edge);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], p = s.m.position, dx = s.tx - p.x, dz = s.tz - p.z, d = hypot(dx, dz), step = 10 * dt;
      p.y = max(0.3, p.y - dt * 0.25); if ((s.fxT = (s.fxT || 0) - dt) < 0) { s.fxT = 0.05; fx.sparks(P(p.x, p.y, p.z), 1, { c: [0xdff8ff, 0x8ff0ff], speed: 0.8, up: 0.5 }); }
      if (d > step) { p.x += dx / d * step; p.z += dz / d * step; continue; }
      scene.remove(s.m); shots.splice(i, 1); const g = P(s.tx, 0.2, s.tz); fx.glow(g, 1.4, 0x8ff0ff, 0.5); fx.sparks(g, 14, { c: [0xdff8ff, 0x8ff0ff] });
      if (s.frost) hazard('ice', s.tx, s.tz, 1.1, 4);
      if (hypot(c.x - s.tx, c.z - s.tz) < 0.7 * R + 0.5 && blob.G.air < 0.3) { E.hurt(2, 'ice', s.from); E.freeze(1.1); E.sfx.iceCrack && E.sfx.iceCrack(); }
    }
  }

  return {
    update, units, FOE,
    reset(level, townLim) { this.clear(); lv = level; lim = townLim; spawnT = 16; rivalT = 35; rivals = 0; bossT = lv >= 6 ? 45 : 35; for (const k in seen) delete seen[k]; if (lv >= 2) fences(); },
    clear() { for (const u of units) scene.remove(u.o); units.length = 0; for (const s of shots) scene.remove(s.m); shots.length = 0; for (const h of hazards) if (h.m) scene.remove(h.m); hazards.length = 0; if (boss) { boss = null; E.bossBar(null); } bossT = 0; },
    /* closest one a tendril can reach (drones fly low enough for any size) */
    nearest(c, range) { let best = null, bd = range; for (const u of units) { if (u.k === 'fence') continue; const d = hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < bd) { bd = d; best = u; } } return best ? { ...target(best), d: bd } : null; },
    pick(distFn, r = 44) { let best = null, bd = r; for (const u of units) { tmp.set(u.pos.x, u.F.fly ? u.pos.y : 0.35, u.pos.z); const d = distFn(tmp); if (d < bd) { bd = d; best = u; } } return best ? target(best) : null; },
    /* the body rolls over them: men are swallowed, trucks are chewed */
    touch(c, r, slam) { for (let i = units.length - 1; i >= 0; i--) { const u = units[i]; if (u.k === 'fence' || (u.F.fly && blob.R < 1.4) || (u.k === 'rival' && u.s > blob.R * 0.95)) continue; if (hypot(u.pos.x - c.x, u.pos.z - c.z) < r + u.F.r * (u.s || 1)) hit(u, 1, slam ? 'slam' : 'touch'); } },
    spawn(kind, x, z) { const c = blob.G.c; return add(kind, x == null ? c.x + 4 + blob.R : x, z == null ? c.z : z); } };
}
