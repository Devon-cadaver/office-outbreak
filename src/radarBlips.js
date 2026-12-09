// The menu radars' contacts: behind the buttons, little blips of the games themselves drift across the scope.
// A tornado on a wandering track, a blob that crawls and swells, a shuffling zombie horde, kaiju footprints,
// a bomber crossing and a saucer that zigzags. Each one glows brightest just after the beam sweeps over it.
// Menu page only (drawn on a small canvas inside each scope, about 20 times a second).
const SCOPES = '#radar > .scope, .qr > .scope', T = 4500, TAU = Math.PI * 2;
const { sin, cos, atan2, hypot, random, min, max } = Math;
const COL = { tornado: '216,200,255', blob: '180,138,255', horde: '125,255,58', kaiju: '255,138,58', bomber: '216,240,106', ufo: '125,255,176' };
const KINDS = ['tornado', 'blob', 'horde', 'kaiju', 'bomber', 'ufo'];

function contact(kind) {
  const a = random() * TAU, r = 0.25 + random() * 0.55;
  const c = { kind, x: cos(a) * r, y: sin(a) * r, h: random() * TAU, v: { tornado: 0.05, blob: 0.03, horde: 0.022, kaiju: 0.04, bomber: 0.2, ufo: 0.09 }[kind], t: random() * 9, trail: [], trT: 0, grow: 0 };
  if (kind === 'horde') c.mob = Array.from({ length: 8 }, () => ({ x: (random() - 0.5) * 0.14, y: (random() - 0.5) * 0.14, p: random() * 6 }));
  if (kind === 'bomber') { c.x = -1.1; c.y = (random() - 0.5) * 1.2; c.h = (random() - 0.5) * 0.6; }
  return c;
}
function step(c, dt) {
  c.t += dt;
  if (c.kind === 'bomber') { if (hypot(c.x, c.y) > 1.25 && c.t > 4) { Object.assign(c, contact('bomber'), { t: -random() * 6 }); } if (c.t < 0) return; }
  else { c.h += (c.kind === 'ufo' ? sin(c.t * 2.3) * 2.4 : sin(c.t * 0.7 + c.x * 5) * 0.8) * dt; const r = hypot(c.x, c.y); if (r > 0.8) { let d = atan2(-c.y, -c.x) - c.h; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; c.h += d * min(1, dt * 2); } }
  c.x += cos(c.h) * c.v * dt; c.y += sin(c.h) * c.v * dt;
  if (c.kind === 'blob') { c.grow += dt * 0.02; if (c.grow > 1) c.grow = 0; }
  if ((c.trT -= dt) < 0) { c.trT = c.kind === 'kaiju' ? 0.9 : 0.5; c.trail.push([c.x, c.y, c.h]); if (c.trail.length > (c.kind === 'kaiju' ? 7 : 10)) c.trail.shift(); }
}
function draw(g, c, S, sweep) {
  if (c.kind === 'bomber' && c.t < 0) return;
  const R = S / 2, px = R + c.x * R, py = R + c.y * R, u = S / 230, col = COL[c.kind];
  /* afterglow: how long since the beam passed this bearing */
  const bearing = (atan2(c.x, -c.y) * 180 / Math.PI + 360) % 360, age = ((sweep - bearing) % 360 + 360) % 360, k = 0.5 + 0.5 * (1 - age / 360) ** 2;
  const ink = (a) => 'rgba(' + col + ',' + (a * k).toFixed(3) + ')', dot = (x, y, r, a) => { g.fillStyle = ink(a); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  if (c.kind !== 'kaiju') c.trail.forEach((p, i) => dot(R + p[0] * R, R + p[1] * R, 1.3 * u, 0.5 * (i + 1) / c.trail.length));
  if (c.kind === 'tornado') { g.strokeStyle = ink(1); g.lineWidth = 1.6 * u; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(px, py, (3 + i * 3.2) * u, c.t * 5 + i * 2, c.t * 5 + i * 2 + 3.6); g.stroke(); } dot(px, py, 1.6 * u, 1); }
  else if (c.kind === 'blob') { const s = (5 + 7 * c.grow) * u; for (let i = 0; i < 4; i++) { const a = c.t * 0.8 + i * 1.6; dot(px + cos(a) * s * 0.45, py + sin(a * 1.3) * s * 0.4, s * (0.62 + 0.12 * sin(c.t * 3 + i)), 0.55); } dot(px, py, s * 0.75, 0.8); }
  else if (c.kind === 'horde') for (const m of c.mob) dot(px + (m.x + sin(c.t * 2 + m.p) * 0.012) * R, py + (m.y + cos(c.t * 1.7 + m.p) * 0.012) * R, 1.9 * u, 0.95);
  else if (c.kind === 'kaiju') { c.trail.forEach((p, i) => { const s = i % 2 ? 1 : -1, nx = -sin(p[2]) * s * 5 * u, ny = cos(p[2]) * s * 5 * u; dot(R + p[0] * R + nx, R + p[1] * R + ny, 2.6 * u, 0.9 * (i + 1) / c.trail.length); }); dot(px, py, 4.5 * u, 1); }
  else if (c.kind === 'bomber') { g.save(); g.translate(px, py); g.rotate(c.h); g.fillStyle = ink(1); g.beginPath(); g.moveTo(7 * u, 0); g.lineTo(-5 * u, -5 * u); g.lineTo(-2 * u, 0); g.lineTo(-5 * u, 5 * u); g.closePath(); g.fill(); g.restore(); }
  else { g.fillStyle = ink(1); g.beginPath(); g.ellipse(px, py, 6.5 * u, 2.6 * u, 0, 0, TAU); g.fill(); dot(px, py - 2 * u, 2.8 * u, 1); }
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const live = new Map(); let last = 0, scan = 0;
  const tick = (now) => {
    requestAnimationFrame(tick); if (document.hidden || now - last < 48) return; const dt = min(0.2, (now - last) / 1000); last = now;
    if (now - scan > 800) { scan = now; for (const sc of document.querySelectorAll(SCOPES)) if (!live.has(sc)) { const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; sc.prepend(cv);
      live.set(sc, { cv, list: KINDS.map(contact) }); } for (const sc of live.keys()) if (!sc.isConnected) live.delete(sc); }
    const sweep = (now % T) / T * 360;
    for (const [sc, o] of live) { if (!sc.offsetParent) continue; const S = sc.clientWidth, px = min(1.5, devicePixelRatio || 1), w = Math.round(S * px); if (!w) continue;
      if (o.cv.width !== w) { o.cv.width = o.cv.height = w; } const g = o.cv.getContext('2d'); g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, S, S);
      for (const c of o.list) { step(c, dt); draw(g, c, S, sweep); } }
  };
  requestAnimationFrame(tick);
}
