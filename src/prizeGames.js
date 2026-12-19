// The prize games that belong to each game (Nov 2026): after a round you play a quick one from that game's own set, a different
// one each time. Tornado Time!: DEBRIS CATCH, AIM THE TWISTER, STORM CELLAR, SPIN THE FUNNEL. Kaiju Madness: STOMP THE TRUCKS,
// ROAR METER, ARM WRESTLE (and the KAIJU EGG, prizes.js). Zombie Air Raid: SUPPLY DROP, LAST ROCKET. Beam 'Em Up!: ABDUCTION, CROP CIRCLE.
// Each go pays out as the old ones did (take() rolls the prize, chests.js), except where a game grades the go (fin(msg, grade)):
// in SUPPLY DROP and ABDUCTION a better drop or a better catch means better odds of a skin or a coin (Sean, Dec 2026; chests.js GRADE).
export const ICON = { coin: '🪙', skin: '👕', dupe: '🪙', empty: '💨', kaiju: '👹', storm: '🌪️', craft: '🎁' };
export const SETS = { tornado: ['debris', 'flick', 'cellar', 'funnel'], kaiju: ['stomp', 'roar', 'wrestle', 'egg'], air: ['supply', 'rocket'], ufo: ['beam', 'crop'] };
export const NAMES = { debris: '🛻 DEBRIS CATCH', flick: '🌪️ AIM THE TWISTER', cellar: '🚪 STORM CELLAR', funnel: '🌀 SPIN THE FUNNEL', stomp: '🦶 STOMP THE TRUCKS', roar: '🦖 ROAR METER', wrestle: '💪 ARM WRESTLE', supply: '📦 SUPPLY DROP', rocket: '🚀 LAST ROCKET', beam: '🛸 ABDUCTION', crop: '🌾 CROP CIRCLE' };
const HINT = { debris: 'SLIDE THE TRUCK. CATCH 3!', flick: 'TAP TO LET THE TWISTER GO!', cellar: 'PICK A CELLAR DOOR!', funnel: 'TAP TO SHAKE IT LOOSE!', stomp: 'TAP TO STOMP. HIT 3!', roar: 'TAP IN THE GOLD!', wrestle: 'TAP FAST!', supply: 'DROP IT BETWEEN THE TWO PEOPLE!', rocket: 'PICK A BARREL!', beam: 'BEAM UP A HUMAN FOR THE BEST PRIZE!', crop: 'TRACE THE CIRCLE!' };
const W = 720, H = 420, pick = (a) => a[(Math.random() * a.length) | 0];
/* a graded go says how its odds came out, under the message */
const GRADED = { best: ['★ BEST ODDS ★', '#7dff3a'], good: ['GOOD ODDS', '#fff'], low: ['LOW ODDS', '#ffb347'], miss: ['BAD ODDS', '#ff7466'] };
/* where an emoji's drawn shape really sits, as offsets from where it is drawn (every device draws its own: Apple, Android,
   Windows): its top and bottom, and the left and right of the top part (a building's roof). null if it cannot be read */
const shapes = {}; const shapeOf = (ch, s) => { const k = ch + s; if (k in shapes) return shapes[k]; let out = null;
  try { const n = Math.ceil(s * 1.6), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.font = s + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, n / 2, n / 2);
    const d = g.getImageData(0, 0, n, n).data, row = (y) => { let l = -1, r = -1; for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 60) { if (l < 0) l = x; r = x; } return [l, r]; }; let t = -1, b = -1;
    for (let y = 0; y < n; y++) if (row(y)[0] >= 0) { if (t < 0) t = y; b = y; }
    if (t >= 0 && b - t > s * 0.3) { let l = n, r = -1; for (let y = t; y <= t + (b - t) * 0.15; y++) { const [a, z] = row(y); if (a >= 0) { l = Math.min(l, a); r = Math.max(r, z); } } out = { top: t - n / 2, bottom: b - n / 2, l: l - n / 2, r: r - n / 2 }; } } catch (e) { /* */ }
  return (shapes[k] = out); };

// the little stage every one of them plays on: a canvas that fills the prize box, drawn with emoji
function stage(box) {
  box.innerHTML = '<canvas width="' + W + '" height="' + H + '" style="width:100%;height:100%;display:block;touch-action:none"></canvas><div class="eggHint" style="pointer-events:none"></div>';
  const cv = box.firstChild, g = cv.getContext('2d'), hint = box.lastChild;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  const em = (ch, x, y, s = 60, rot = 0, a = 1, fx = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); if (rot) g.rotate(rot); if (fx !== 1) g.scale(fx, 1); g.font = s + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 0, 0); g.restore(); };
  const txt = (t, x, y, s = 34, c = '#ffd24a') => { g.save(); g.font = '900 ' + s + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#120a1f'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); g.restore(); };
  let last = performance.now(); const run = (frame) => { const step = (now) => { if (!box.isConnected) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; g.clearRect(0, 0, W, H); frame(dt); requestAnimationFrame(step); }; requestAnimationFrame(step); };
  box.addEventListener('click', (e) => e.stopPropagation());
  return { g, hint, em, txt, run, on: (type, f) => cv.addEventListener(type, (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); f(pos(e), e); }) };
}
// one go after another: play it, the prize pops up, then the next go (or ALL DONE)
function mini(key, make) { return (box, canGo, take, won) => { const S = stage(box); let st = 'play', pop = null; S.hint.textContent = HINT[key];
  const fin = (msg, q) => { if (st !== 'play') return; st = 'show'; const res = take(q); pop = { ic: ICON[res.kind], t: 0, res, msg: msg || '', q }; };
  const G = make(S, fin, () => st === 'play' && canGo()); if (G.hint) S.hint.textContent = G.hint();
  S.run((dt) => { G.draw(dt, st === 'play' && canGo()); if (!pop) return; pop.t += dt; const k = Math.min(1, pop.t / 0.3); S.g.fillStyle = 'rgba(18,10,31,' + (0.55 * k) + ')'; S.g.fillRect(0, 0, W, H); S.em(pop.ic, W / 2, 215, 60 + 110 * k); if (pop.msg) S.txt(pop.msg, W / 2, 70, 40); if (GRADED[pop.q]) S.txt(GRADED[pop.q][0], W / 2, 118, 26, GRADED[pop.q][1]);
    if (pop.t > 1.25) { const r = pop.res; pop = null; won(r); if (canGo()) { G.reset(); st = 'play'; S.hint.textContent = G.hint ? G.hint() : HINT[key]; } else { st = 'done'; S.hint.textContent = 'ALL DONE'; } } }); }; }

// CROP CIRCLE's shapes (Dec 2026): a different one each go, never one of the last five. Each is drawn round the middle and
// fitted to the field; a polygon keeps its corners as dots, a curve gets evenly spaced dots
const TAU = Math.PI * 2;
const even = (P, n, closed) => { if (closed) P = P.concat([P[0]]); const acc = [0]; for (let i = 1; i < P.length; i++) acc.push(acc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = acc[acc.length - 1], m = closed ? n : n - 1, out = []; let i = 1;
  for (let k = 0; k < n; k++) { const d = L * k / m; while (i < acc.length - 1 && acc[i] < d) i++; const f = (d - acc[i - 1]) / Math.max(1e-9, acc[i] - acc[i - 1]); out.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]); } return out; };
const curve = (f, n, closed = true) => { const P = []; for (let i = 0; i < 400; i++) P.push(f(i / (closed ? 400 : 399))); return even(P, n, closed); };
const poly = (vs, n) => { let L = 0; vs.forEach((v, i) => { const w = vs[(i + 1) % vs.length]; L += Math.hypot(w[0] - v[0], w[1] - v[1]); }); const out = [];
  vs.forEach((v, i) => { const w = vs[(i + 1) % vs.length], k = Math.max(1, Math.round(Math.hypot(w[0] - v[0], w[1] - v[1]) / L * n)); for (let j = 0; j < k; j++) out.push([v[0] + (w[0] - v[0]) * j / k, v[1] + (w[1] - v[1]) * j / k]); }); return out; };
const arc = (x, y, rx, ry, a0, a1, n = 40) => { const P = []; for (let i = 0; i <= n; i++) { const q = a0 + (a1 - a0) * i / n; P.push([x + Math.cos(q) * rx, y + Math.sin(q) * ry]); } return P; };
const ring = (r, n) => curve((u) => [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r], n);
const CROPS = {
  CIRCLE: () => ({ parts: [[ring(1, 16), 1]] }),
  'DOUBLE RING': () => ({ parts: [[ring(1, 16), 1], [ring(0.45, 8), 1]] }),
  STAR: () => { const v = []; for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.42 : 1; v.push([Math.cos(q) * r, Math.sin(q) * r]); } return { parts: [[poly(v, 20), 1]] }; },
  HEART: () => ({ parts: [[curve((u) => { const t = u * TAU, n = Math.sin(t); return [16 * n * n * n, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }, 22), 1]] }),
  TRIANGLE: () => ({ parts: [[poly([[0, -1], [0.95, 0.72], [-0.95, 0.72]], 15), 1]] }),
  DIAMOND: () => ({ parts: [[poly([[0, -1], [0.78, 0], [0, 1], [-0.78, 0]], 16), 1]] }),
  SPIRAL: () => ({ parts: [[curve((u) => { const q = u * 2.25 * TAU, r = 0.12 + 0.88 * u; return [Math.cos(q) * r, Math.sin(q) * r]; }, 22, false), 0]] }),
  'FIGURE 8': () => ({ parts: [[curve((u) => { const t = u * TAU, d = 1 + Math.sin(t) ** 2; return [Math.cos(t) / d, Math.sin(t) * Math.cos(t) / d]; }, 22), 1]] }),
  MOON: () => ({ parts: [[even(arc(0, 0, 1, 1, 1.015, TAU - 1.015).concat(arc(0.5, 0, 0.85, 0.85, 4.7448, 1.5384).slice(1, -1)), 20, true), 1]] }),
  SAUCER: () => ({ parts: [[even(arc(0, -0.172, 0.42, 0.42, Math.PI, TAU).concat(arc(0, 0.1, 1, 0.3, -1.137, Math.PI).slice(1), arc(0, 0.1, 1, 0.3, Math.PI, 4.279).slice(1, -1)), 24, true), 1]] }),
  ALIEN: () => ({ parts: [[curve((u) => { const t = u * TAU, n = Math.sin(t); return [Math.cos(t) * (0.86 - 0.5 * Math.max(0, n)), n > 0 ? n : 0.8 * n]; }, 22), 1]], eyes: [[-0.33, 0.1, 0.26, 0.12, 0.5], [0.33, 0.1, 0.26, 0.12, -0.5]] }),
  LIGHTNING: () => ({ parts: [[poly([[-0.25, -1], [0.85, -1], [0.2, -0.18], [0.95, -0.18], [-0.55, 1], [-0.05, 0.14], [-0.8, 0.14]], 24), 1]] }),
  FLOWER: () => ({ parts: [[curve((u) => { const t = u * TAU, r = 0.42 + 0.58 * Math.abs(Math.cos(2.5 * t)); return [Math.cos(t - Math.PI / 2) * r, Math.sin(t - Math.PI / 2) * r]; }, 30), 1]] }), /* five round petals */
  PLANET: () => ({ parts: [[ring(0.62, 13), 1], [curve((u) => { const t = 5.277 + u * 5.153, x = 1.3 * Math.cos(t), y = 0.3 * Math.sin(t), c = Math.cos(-0.3), n = Math.sin(-0.3); return [x * c - y * n, x * n + y * c]; }, 16, false), 0]] }), /* the ring goes round the front; its back is hidden behind the planet */
};
/* fit a shape to the field: as big as fits a box 2.9 R wide and 2 R tall, centred; flip mirrors it */
const fitCrop = (d, cx, cy, R, flip) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [P] of d.parts) for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = Math.min(2.9 / (x1 - x0), 2 / (y1 - y0)) * R, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, X = (x) => cx + (flip ? -1 : 1) * (x - mx) * k, Y = (y) => cy + (y - my) * k;
  const seen = []; /* (a dot right on top of one from an earlier part is left out: where a ring crosses its planet) */
  return { parts: d.parts.map(([P, closed]) => { const pts = P.map(([x, y]) => ({ x: X(x), y: Y(y), lit: false })).filter((p) => !seen.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 24)); seen.push(...pts); return { closed, pts }; }), eyes: (d.eyes || []).map(([x, y, rx, ry, r]) => [X(x), Y(y), rx * k, ry * k, flip ? -r : r]) }; };
const pickCrop = () => { let last = []; try { last = JSON.parse(localStorage.getItem('oo_crop_last') || '[]'); } catch (e) { /* */ } const all = Object.keys(CROPS), fresh = all.filter((n) => !last.includes(n)), name = pick(fresh.length ? fresh : all);
  try { localStorage.setItem('oo_crop_last', JSON.stringify([name].concat(last).slice(0, 5))); } catch (e) { /* */ } return name; };

export const MINI = {
  // ---- Tornado Time! ----
  debris: mini('debris', (S, fin, act) => { let x = W / 2, got = 0, items = [], t = 0, bonk = 0; const mv = (p) => { x = Math.max(50, Math.min(W - 50, p.x)); }; S.on('pointermove', mv); S.on('pointerdown', mv);
    return { reset() { got = 0; items = []; }, draw(dt, a) { t -= dt; bonk -= dt; if (a && t <= 0) { t = 0.42; const bad = Math.random() < 0.25; items.push({ x: 60 + Math.random() * (W - 120), y: -30, v: 250 + Math.random() * 170, ic: bad ? '🪨' : pick(['🚗', '🐄', '📦', '🛋️', '🚲']), bad, r: Math.random() * 6 }); }
      for (const it of items) { it.y += it.v * dt; it.r += dt * 3; S.em(it.ic, it.x, it.y, 54, it.r); if (a && !it.hit && it.y > 320 && it.y < 395 && Math.abs(it.x - x) < 72) { it.hit = 1; if (it.bad) { got = Math.max(0, got - 1); bonk = 0.6; } else if (++got >= 3) fin('NICE CATCH!'); } }
      items = items.filter((it) => it.y < H + 40 && !it.hit); S.em('🛻', x, 362, 84); S.txt(got + ' / 3', W - 70, 40, 30); if (bonk > 0) S.txt('BONK!', x, 290, 30, '#ff7466'); } }; }),
  flick: mini('flick', (S, fin, act) => { let t = 0, tw = null, houses = [], n = 0; const lay = () => { houses = []; for (let i = 0; i < 9; i++) houses.push({ x: 70 + Math.random() * (W - 140), y: 50 + Math.random() * 190, ic: pick(['🏠', '🏡', '🏚️', '🏪']) }); n = 0; tw = null; }; lay();
    S.on('pointerdown', () => { if (!act() || tw) return; const a = Math.sin(t * 2.2) * 1.05; tw = { x: W / 2, y: 370, vx: Math.sin(a) * 640, vy: -Math.cos(a) * 640, life: 2.4 }; });
    return { reset: lay, draw(dt) { t += dt; for (const h of houses) if (!h.gone) S.em(h.ic, h.x, h.y, 52); else if (h.gone < 0.4) { h.gone += dt; S.em('💥', h.x, h.y, 60); }
      if (!tw) { const a = Math.sin(t * 2.2) * 1.05; for (let i = 1; i < 7; i++) { S.g.fillStyle = '#ffd24a'; S.g.beginPath(); S.g.arc(W / 2 + Math.sin(a) * i * 34, 370 - Math.cos(a) * i * 34, 6, 0, 7); S.g.fill(); } S.em('🌪️', W / 2, 370, 70); return; }
      tw.x += tw.vx * dt; tw.y += tw.vy * dt; tw.life -= dt; /* off a wall: back on it and moving away from it (Dec 13 2026, Sean: it got stuck. Flipping the speed each frame it was past a wall let a long frame carry it too far out to get back in, and it shook in place) */ if (tw.x < 30) { tw.x = 30; tw.vx = Math.abs(tw.vx); } else if (tw.x > W - 30) { tw.x = W - 30; tw.vx = -Math.abs(tw.vx); } if (tw.y < 30) { tw.y = 30; tw.vy = Math.abs(tw.vy); } else if (tw.y > H - 30) { tw.y = H - 30; tw.vy = -Math.abs(tw.vy); } for (const h of houses) if (!h.gone && Math.hypot(h.x - tw.x, h.y - tw.y) < 52) { h.gone = 0.01; n++; }
      S.em('🌪️', tw.x, tw.y, 80, Math.sin(t * 20) * 0.2); S.txt(n + ' FLAT', W - 90, 40, 28); if (tw.life <= 0 || n >= houses.length) { fin(n + ' FLATTENED!'); tw.vx = tw.vy = 0; tw.life = 99; } } }; }),
  cellar: mini('cellar', (S, fin, act) => { const X = [150, 360, 570]; let pickI = -1, t = 0;
    S.on('pointerdown', (p) => { if (!act() || pickI >= 0) return; pickI = p.x < 255 ? 0 : p.x < 465 ? 1 : 2; t = 0; });
    return { reset() { pickI = -1; }, draw(dt) { if (pickI >= 0) t += dt; X.forEach((x, i) => { S.em('🕳️', x, 262, 110); if (i === pickI && t > 0.45) { const k = Math.min(1, (t - 0.45) / 0.5); S.em('🚪', x + k * 160, 230 - k * 260, 120, k * 5, 1 - k); } else S.em('🚪', x, 230, 120); });
      if (pickI >= 0) { const k = Math.min(1, t / 0.45); S.em('🌪️', X[pickI], -60 + k * 250, 110, Math.sin(t * 25) * 0.2); if (t > 0.95) fin('RIPPED OFF!'); } } }; }),
  funnel: mini('funnel', (S, fin, act) => { const things = ['🪙', '👕', '🎁', '🐄', '🪙', '🚗', '🛋️']; let a = 0, sp = 1.6, shake = -1;
    S.on('pointerdown', () => { if (!act() || shake >= 0) return; shake = 0; });
    return { reset() { shake = -1; sp = 1.6; }, draw(dt) { if (shake >= 0) { shake += dt; sp = 1.6 + shake * 14; if (shake > 0.9) fin('OUT IT COMES!'); } a += dt * sp; const sx = shake >= 0 ? Math.sin(shake * 60) * 10 : 0;
      things.forEach((c, i) => { const q = a + i * 0.9, z = Math.sin(q); if (z < 0) S.em(c, W / 2 + Math.cos(q) * 170, 150 + i * 14 + z * 26, 46); }); S.em('🌪️', W / 2 + sx, 200, 250); things.forEach((c, i) => { const q = a + i * 0.9, z = Math.sin(q); if (z >= 0) S.em(c, W / 2 + Math.cos(q) * 170, 150 + i * 14 + z * 26, 46); }); } }; }),
  // ---- Kaiju Madness ----
  stomp: mini('stomp', (S, fin, act) => { let trucks = [], t = 0, down = -1, hits = 0, booms = [];
    S.on('pointerdown', () => { if (act() && down < 0) down = 0; });
    return { reset() { hits = 0; trucks = []; }, draw(dt, a) { t -= dt; if (a && t <= 0) { t = 0.75 + Math.random() * 0.5; trucks.push({ x: W + 50, v: 300 + Math.random() * 140, ic: pick(['🚚', '🚛', '🚓', '🚒']) }); }
      S.g.fillStyle = '#2a2a34'; S.g.fillRect(0, 352, W, 68); for (const k of trucks) { k.x -= k.v * dt; S.em(k.ic, k.x, 330, 70); } trucks = trucks.filter((k) => k.x > -60);
      let fy = 130; if (down >= 0) { down += dt; fy = down < 0.12 ? 130 + down / 0.12 * 170 : 300 - Math.min(1, (down - 0.12) / 0.25) * 170; if (down >= 0.12 && !this.hitDone) { this.hitDone = 1; const i = trucks.findIndex((k) => Math.abs(k.x - W / 2) < 66); if (i >= 0) { booms.push({ x: trucks[i].x, t: 0 }); trucks.splice(i, 1); if (++hits >= 3) fin('FLAT AS A PANCAKE!'); } } if (down > 0.4) { down = -1; this.hitDone = 0; } }
      for (const b of booms) { b.t += dt; S.em('💥', b.x, 320, 90); } booms = booms.filter((b) => b.t < 0.3); S.em('🦶', W / 2, fy, 150); S.txt(hits + ' / 3', W - 70, 40, 30); } }; }),
  roar: mini('roar', (S, fin, act) => { let m = 0, dir = 1, zone = 0, w = 110, miss = 0, done = 0; const lay = () => { zone = 190 + Math.random() * 340; w = 110; done = 0; }; lay();
    S.on('pointerdown', () => { if (!act()) return; if (Math.abs(110 + m * 500 - zone) < w / 2) { done = 0.01; fin('ROOOAR!'); } else { w = Math.min(260, w + 50); miss = 0.6; } });
    return { reset: lay, draw(dt, a) { if (a) { m += dir * dt * 1.5; if (m > 1) { m = 1; dir = -1; } if (m < 0) { m = 0; dir = 1; } } miss -= dt; if (done) done += dt;
      S.em('🦖', 150, 170, done ? 170 + Math.sin(done * 40) * 10 : 150); S.em(done > 0.25 ? '💥' : '🪟', 570, 170, 120); if (done) for (let i = 0; i < 3; i++) { S.g.strokeStyle = 'rgba(255,210,74,' + (0.7 - i * 0.2) + ')'; S.g.lineWidth = 6; S.g.beginPath(); S.g.arc(230, 170, 40 + ((done * 500 + i * 60) % 300), -0.6, 0.6); S.g.stroke(); }
      S.g.fillStyle = '#2a1450'; S.g.fillRect(110, 330, 500, 30); S.g.fillStyle = '#ffd24a'; S.g.fillRect(zone - w / 2, 330, w, 30); S.g.fillStyle = '#fff'; S.g.fillRect(110 + m * 500 - 5, 318, 10, 54); if (miss > 0) S.txt('LOUDER!', W / 2, 290, 30, '#ff7466'); } }; }),
  wrestle: mini('wrestle', (S, fin, act) => { let p = 0.5, t = 0;
    S.on('pointerdown', () => { if (!act()) return; p += 0.075; if (p >= 1) { p = 1; fin('YOU WIN!'); } });
    return { reset() { p = 0.5; }, draw(dt, a) { t += dt; if (a) p = Math.max(0.12, p - dt * (0.2 + p * 0.25)); const ang = (0.5 - p) * 2.2;
      S.em('🦖', 150, 200, 150); S.em('🦍', 570, 200, 150); S.g.save(); S.g.translate(W / 2, 300); S.g.rotate(ang); S.g.fillStyle = '#7dff3a'; S.g.fillRect(-10, -150, 20, 150); S.g.restore(); S.em('💪', W / 2 + Math.sin(ang) * 150, 300 - Math.cos(ang) * 150, 70, ang);
      S.g.fillStyle = '#2a1450'; S.g.fillRect(160, 30, 400, 22); S.g.fillStyle = '#7dff3a'; S.g.fillRect(160, 30, 400 * p, 22); } }; }),
  // ---- Zombie Air Raid ----
  /* SUPPLY DROP (graded, Dec 2026): the crate between the two people on the roof is the best go, elsewhere on the roof a good one,
     off the building a miss (it falls to the street and a zombie shuffles over to it). The roof is measured off the building
     as this device draws it, so the people and the landing spot sit right on Apple, Android and Windows alike */
  supply: mini('supply', (S, fin, act) => { let px = -40, tx = 400, crate = null, zk = 0, t = 0;
    const B = shapeOf('🏢', 140) || { top: -64, bottom: 66, l: -49, r: 49 }, P = shapeOf('🙋', 34) || { bottom: 15 }, C = shapeOf('📦', 44) || { bottom: 18 };
    const by = 382 - B.bottom, roof = by + B.top, mid = (B.l + B.r) / 2, half = (B.r - B.l) / 2, gap = Math.max(24, half * 0.62), best = gap - 6, onY = roof - C.bottom + 3, downY = 384 - C.bottom; /* (the building stands on the street; the people a good step apart near the roof's edges) */
    const lay = () => { tx = 200 + Math.random() * 420; crate = null; zk = 0; }; lay(); window.__supply = { get plane() { return px; }, get spot() { return tx + mid; }, half, best, onY, get crate() { return crate; } }; /* (test hook) */
    S.on('pointerdown', () => { if (!act() || crate) return; crate = { x: px, y: 96, vx: 200, vy: 0 }; });
    return { reset: lay, draw(dt) { px += 300 * dt; t += dt; if (px > W + 60) px = -60; const g = S.g, cx = tx + mid; g.fillStyle = '#1e3a22'; g.fillRect(0, 380, W, 40); S.em('🏢', tx, by, 140);
      g.fillStyle = 'rgba(255,210,74,' + (0.35 + 0.2 * Math.sin(t * 6)).toFixed(2) + ')'; g.beginPath(); g.ellipse(cx, roof + 3, best, 5, 0, 0, 7); g.fill(); /* (the drop spot glows between them) */
      const hop = crate && crate.q === 'best' ? Math.abs(Math.sin(crate.t * 11)) * 14 : 0; S.em('🙋', cx - gap, roof - P.bottom + 2 - hop, 34); S.em('🙋', cx + gap, roof - P.bottom + 2 - hop, 34, 0, 1, -1);
      const near = crate && crate.q === 'miss' ? (crate.x < cx ? 0 : 1) : -1; if (near >= 0) zk = Math.min(1, zk + dt * 1.6);
      [tx - 130, tx + 140].forEach((x, i) => { const zx = i === near ? x + (crate.x + (x < crate.x ? -34 : 34) - x) * zk : x; S.em('🧟', zx, 362, 44); }); S.em('✈️', px, 70, 80, 0.75);
      if (crate && !crate.done) { crate.vy += 620 * dt; crate.x += crate.vx * dt; crate.y += crate.vy * dt; const d = Math.abs(crate.x - cx);
        if (crate.y >= onY && d < half + 6 && crate.y - crate.vy * dt <= onY + 1) { crate.y = onY; crate.done = 1; crate.t = 0; crate.q = d < best ? 'best' : 'good'; }
        else if (crate.y >= downY) { crate.y = downY; crate.done = 1; crate.t = 0; crate.q = 'miss'; } }
      if (crate) { S.em('📦', crate.x, crate.y, 44); if (!crate.done) S.em('🪂', crate.x, crate.y - 40, 44); else if ((crate.t += dt) > 0.55 && !crate.told) { crate.told = 1; fin({ best: 'BULLSEYE!', good: 'ON THE ROOF!', miss: 'ZOMBIES GOT IT!' }[crate.q], crate.q); } } } }; }),
  rocket: mini('rocket', (S, fin, act) => { let pickI = -1, t = 0; const X = [120, 240, 360, 480, 600];
    S.on('pointerdown', (p) => { if (!act() || pickI >= 0) return; pickI = Math.max(0, Math.min(4, Math.floor((p.x - 60) / 120))); t = 0; });
    return { reset() { pickI = -1; }, draw(dt) { if (pickI >= 0) t += dt; X.forEach((x, i) => { if (i === pickI && t > 0.4) S.em('💥', x, 230, 110 + (t - 0.4) * 160, 0, Math.max(0, 1 - (t - 0.4) * 2)); else S.em('🛢️', x, 240, 90); });
      if (pickI < 0) S.em('🚀', W / 2, 380, 60, -0.78); else if (t <= 0.4) { const k = t / 0.4, x = W / 2 + (X[pickI] - W / 2) * k, y = 380 - 140 * k; S.em('🚀', x, y, 60, Math.atan2(X[pickI] - W / 2, 140) - 0.78); } if (pickI >= 0 && t > 0.75) fin('BOOM!'); } }; }),
  // ---- Beam 'Em Up! ----
  /* ABDUCTION (graded, Dec 2026): a human is the best catch, a cow next, a truck the lowest. The human is smaller, quicker and
     dodges, and the beam has to be closer to catch them. A miss costs nothing: wait for the saucer to come round again */
  beam: mini('beam', (S, fin, act) => { let sx = 100, dir = 1, ws = [], beamT = -1, got = null, miss = 0;
    const WHO = { '🧍': ['best', 'A HUMAN', 2.4, 46, 50], '🐄': ['good', 'A COW', 1, 80, 58], '🚚': ['low', 'A TRUCK', 1.3, 80, 60], '🛻': ['low', 'A TRUCK', 1.3, 80, 58] }; /* grade, name, speed, how close the beam must be, size */
    const lay = () => { const ics = ['🐄', '🚚', '🧍', '🐄', '🛻']; for (let i = ics.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [ics[i], ics[j]] = [ics[j], ics[i]]; }
      ws = ics.map((ic, i) => ({ ic, x: 90 + i * 135, v: (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 35) * WHO[ic][2], y: 350, dodge: 0.5 + Math.random() })); beamT = -1; got = null; }; lay(); window.__beam = { get saucer() { return sx; }, get things() { return ws; }, get busy() { return beamT >= 0; } }; /* (test hook) */
    S.on('pointerdown', () => { if (!act() || beamT >= 0) return; beamT = 0; let b = null, bd = 1e9; for (const w of ws) { const d = Math.abs(w.x - sx); if (d < WHO[w.ic][3] && d < bd) { bd = d; b = w; } } got = b; if (!b) miss = 0.7; });
    return { reset: lay, draw(dt, a) { if (beamT < 0 && a) { sx += dir * 300 * dt; if (sx > W - 70) dir = -1; if (sx < 70) dir = 1; } miss -= dt; S.g.fillStyle = '#1e3a22'; S.g.fillRect(0, 380, W, 40);
      if (beamT >= 0) { beamT += dt; S.g.fillStyle = 'rgba(125,255,176,0.35)'; S.g.beginPath(); S.g.moveTo(sx - 16, 90); S.g.lineTo(sx + 16, 90); S.g.lineTo(sx + 80, 385); S.g.lineTo(sx - 80, 385); S.g.fill(); if (got) { got.x += (sx - got.x) * Math.min(1, dt * 8); got.y = 350 - Math.min(1, beamT / 0.7) * 250; if (beamT > 0.75) { const k = WHO[got.ic]; fin('BEAMED UP ' + k[1] + '!', k[0]); beamT = 0.5; got = null; ws = ws.filter((w) => w.y > 300); } } else if (beamT > 0.5) beamT = -1; }
      for (const w of ws) { const k = WHO[w.ic]; if (w !== got) { if (k[0] === 'best' && (w.dodge -= dt) < 0) { w.dodge = 0.4 + Math.random() * 1.1; if (Math.random() < 0.5) w.v *= -1; } w.x += w.v * dt; if (w.x < 50) w.v = Math.abs(w.v); if (w.x > W - 50) w.v = -Math.abs(w.v); }
        S.em(w.ic, w.x, w.y + (58 - k[4]) * 0.4, k[4], 0, 1, k[0] !== 'best' && w.v > 0 ? -1 : 1); } S.em('🛸', sx, 70, 90); if (miss > 0) S.txt('MISSED!', W / 2, 200, 32, '#ff7466'); } }; }),
  crop: mini('crop', (S, fin, act) => { const R = 140, cx = W / 2 - 60, cy = 205; let name = 'CIRCLE', sh = null, dots = [], left = 9, down = false, miss = 0, missT = 0, lp = null;
    const lay = () => { name = pickCrop(); sh = fitCrop(CROPS[name](), cx, cy, R, Math.random() < 0.5 && /MOON|LIGHTNING|SPIRAL/.test(name)); dots = sh.parts.flatMap((p) => p.pts); left = 6 + dots.length * 0.2; miss = 0; missT = 0; lp = null; }; lay(); window.__crop = { get shape() { return name; }, get dots() { return dots; }, get parts() { return sh.parts; }, get miss() { return miss; }, last: null, next: () => lay() }; /* (test hook; last: how the last go ended; next: lay out another shape) */
    const end = (msg, q) => { window.__crop.last = { msg, q, miss }; fin(msg, q); };
    /* Dec 18 2026, Sean: "the crop circle game seems too easy to get a perfect. it should only be a perfect score if you don't miss a dot, in order". It used to light every dot within reach of the finger in any order, so a scribble was a PERFECT.
       A dot is in order when it is the first one touched in its line (and no other line is half done), or the next one along from a dot already traced. One touched out of order still flattens, but it is a miss, and the trace is no longer perfect. In-order dots light from a little further off (40) than out-of-order ones (22), so a line that runs close by is not a miss.
       PERFECT pays the best odds, a finished trace with misses good odds, and running out of time low odds (bad odds under half of it traced): chests.js GRADE */
    const inOrder = (P, closed, i) => { if (!P.some((d) => d.lit)) return !sh.parts.some((q) => q.pts !== P && q.pts.some((d) => d.lit) && !q.pts.every((d) => d.lit)); const n = P.length, a = P[i - 1] || (closed ? P[n - 1] : null), b = P[i + 1] || (closed ? P[0] : null); return !!((a && a.lit) || (b && b.lit)); };
    /* on track: the finger is on the stretch of line between a traced dot and the next one along. Where two lines cross or run close (the PLANET's ring over its ball, the LIGHTNING's zigzag) the other line's dots are left alone there: not flattened and not a miss; they get their turn. (Without this a careful trace of those two shapes could never be a PERFECT: tools/stress/cropcheck.cjs) */
    const segD = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, k = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(p.x - a.x - vx * k, p.y - a.y - vy * k); };
    const onTrack = (p) => { for (const { pts: P, closed } of sh.parts) { const n = P.length; for (let i = 0; i < n; i++) if (P[i].lit) for (const j of [i - 1, i + 1]) { const e = P[j] || (closed ? P[(j + n) % n] : null); if (e && segD(p, P[i], e) < 24) return true; } } return false; };
    const mark = (p) => { if (!act() || !down) return; for (let again = true; again;) { again = false; for (const { pts: P, closed } of sh.parts) for (let i = 0; i < P.length; i++) { const d = P[i]; if (!d.lit && Math.hypot(d.x - p.x, d.y - p.y) < 40 && inOrder(P, closed, i)) { d.lit = true; again = true; } } }
      if (dots.some((d) => !d.lit && Math.hypot(d.x - p.x, d.y - p.y) < 22) && !onTrack(p)) for (const d of dots) if (!d.lit && Math.hypot(d.x - p.x, d.y - p.y) < 22) { d.lit = true; miss++; missT = 0.9; }
      if (dots.every((d) => d.lit)) end(miss ? 'NOT PERFECT: ' + miss + ' MISSED' : 'PERFECT ' + name + '!', miss ? 'good' : 'best'); };
    /* a fast finger reports only a few places along its way: the whole way from the last place to this one is traced, in small steps, so a dot it passed over is never counted as skipped */
    const trace = (p) => { if (down && lp) { const n = Math.ceil(Math.hypot(p.x - lp.x, p.y - lp.y) / 10); for (let i = 1; i < n; i++) mark({ x: lp.x + (p.x - lp.x) * i / n, y: lp.y + (p.y - lp.y) * i / n }); } mark(p); lp = down ? { x: p.x, y: p.y } : null; };
    S.on('pointerdown', (p) => { down = true; lp = null; trace(p); }); S.on('pointermove', trace); S.on('pointerup', () => { down = false; lp = null; }); S.on('pointerleave', () => { down = false; lp = null; });
    return { reset: lay, hint: () => 'TRACE THE ' + name + ' IN ORDER!', draw(dt, a) { missT -= dt; const g = S.g; g.fillStyle = '#5a7a1e'; g.fillRect(0, 0, W, H); for (let y = 14; y < H; y += 26) { g.fillStyle = '#6a8a26'; g.fillRect(0, y, W, 10); } if (a) { left -= dt; if (left <= 0) end('HE WOKE UP! RUN!', dots.filter((d) => d.lit).length >= dots.length / 2 ? 'low' : 'miss'); }
      const got = dots.filter((d) => d.lit).length / dots.length; g.save(); g.lineCap = g.lineJoin = 'round'; /* a faint guide along the shape, and the crop flattened between every two lit dots side by side */
      for (const { pts: P, closed } of sh.parts) { g.setLineDash([5, 11]); g.strokeStyle = 'rgba(255,255,255,0.32)'; g.lineWidth = 3; g.beginPath(); P.forEach((d, i) => (i ? g.lineTo(d.x, d.y) : g.moveTo(d.x, d.y))); if (closed) g.closePath(); g.stroke(); g.setLineDash([]);
        g.strokeStyle = '#2a3a0c'; g.lineWidth = 34; for (let i = 0; i < P.length - (closed ? 0 : 1); i++) { const d = P[i], e = P[(i + 1) % P.length]; if (d.lit && e.lit) { g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(e.x, e.y); g.stroke(); } } }
      g.fillStyle = 'rgba(42,58,12,' + (0.25 + 0.75 * got).toFixed(2) + ')'; for (const [x, y, rx, ry, r] of sh.eyes) { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, TAU); g.fill(); } g.restore(); /* (the alien's eyes darken as you go) */
      for (const d of dots) { g.fillStyle = d.lit ? '#2a3a0c' : 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(d.x, d.y, d.lit ? 22 : 9, 0, 7); g.fill(); }
      S.em('🏚️', W - 90, 110, 90); S.em(left > 3 ? '😴' : '😠', W - 90, 210, 60); S.txt(Math.max(0, Math.ceil(left)) + 's', W - 90, 280, 34, left > 3 ? '#fff' : '#ff7466'); if (miss) S.txt(miss + ' MISSED', W - 90, 330, missT > 0 ? 30 : 22, '#ff7466'); } }; }),
};
