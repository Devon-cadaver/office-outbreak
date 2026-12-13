/* Vehicles that don't drive through each other (every game with traffic).
   - Cars keep to the right-hand side of the street (laneOff), so oncoming cars pass side by side.
   - A car slows behind whatever is just in front of it (hold), and after a couple of seconds stuck behind something it
     finds another way round, squeezing past if it has to.
   - Whatever still meets is pushed apart, the heavier pushing the lighter (step).
   - A car going flat out (running from the storm, the blob, the horde...) doesn't slow down for anything: if it runs
     into something hard enough, it crashes (onCrash), and so does the car it hits. A crashed car is a smoking wreck
     that stays in the road (wreck, wreckTick) and can still be taken like any other car. */
export const LANE = 0.42;
const CRASH = 4.2; /* closing speed (m/s) at which a car going flat out crashes rather than bumps */

/* the sideways offset that puts a car driving from a to b on the right-hand side of the street */
export function laneOff(ax, az, bx, bz, out = { x: 0, z: 0 }) { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 1e-4) { out.x = out.z = 0; return out; } out.x = -dz / l * LANE; out.z = dx / l * LANE; return out; }

export function createTraffic() {
  let L = []; const last = new WeakMap();
  /* the nearest vehicle just in front (in this car's lane), from the last frame's list */
  function ahead(o, p, yaw, hl, hw) { const fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = 1e9;
    for (const e of L) { if (e.o === o || e.m === 0) continue; /* (a parked car: it squeezes past) */ const dx = e.p.x - p.x, dz = e.p.z - p.z, a = dx * fx + dz * fz; if (a <= 0.05 || a > hl + reach(e, fx, fz) + 0.7) continue; if (Math.abs(dx * fz - dz * fx) > (hw + e.hw) * 0.85) continue; if (a < bd) { bd = a; best = e; } }
    return best; }
  /* how far a vehicle reaches out from its middle in direction (nx, nz): its half length nose-on, its half width side-on */
  const reach = (e, nx, nz) => e.hw + (e.hl - e.hw) * Math.abs(Math.sin(e.yaw) * nx + Math.cos(e.yaw) * nz);
  /* should this car wait this frame? hurry: it is going flat out and doesn't look. Sets o.tq.reroute when it should find another way */
  function hold(o, p, yaw, hl, hw, dt, hurry = false) { const q = o.tq || (o.tq = { wait: 0, squeeze: 0, reroute: false });
    if (q.squeeze > 0) { q.squeeze -= dt; return false; } if (hurry) { q.wait = 0; return false; }
    const e = ahead(o, p, yaw, hl, hw); if (!e) { q.wait = Math.max(0, q.wait - dt * 2); return false; }
    /* two cars nose to nose wait on each other: the one further on gives way first */
    q.wait += dt * (e.o && e.o.tq && e.o.tq.wait > 0 && (e.p.x + e.p.z) > (p.x + p.z) ? 2 : 1); if (q.wait > 2.2) { q.wait = 0; q.squeeze = 1.2; q.reroute = true; }
    return true; }
  /* list: [{ o, p (its position), yaw, hl, hw (half length, half width), m (weight: 1 a car that can crash, 2+ heavier ones that never do, 0 never moves: a parked car), fast (flat out now), wreck }], after everything has moved */
  function step(list, dt, onCrash) { if (dt <= 0) { L = list; return; } const inv = 1 / dt;
    for (const e of list) { const l = last.get(e.o); e.vx = l ? (e.p.x - l.x) * inv : 0; e.vz = l ? (e.p.z - l.z) * inv : 0; if (Math.abs(e.vx) > 40 || Math.abs(e.vz) > 40) e.vx = e.vz = 0; /* (thrown, or put somewhere new) */ }
    for (let i = 0; i < list.length; i++) { const a = list[i]; for (let j = i + 1; j < list.length; j++) { const b = list[j], RR = a.hl + b.hl; let dx = b.p.x - a.p.x, dz = b.p.z - a.p.z; if (Math.abs(dx) > RR || Math.abs(dz) > RR) continue; let d = Math.hypot(dx, dz);
      if (d < 1e-3) { dx = Math.cos(i * 2.4 + j); dz = Math.sin(i * 2.4 + j); d = 1; } const nx = dx / d, nz = dz / d; if (d === 1 && Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) < 1e-3) d = 0; const R = reach(a, nx, nz) + reach(b, nx, nz); if (d >= R) continue; const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (closing > CRASH && (a.fast || b.fast) && onCrash) { const at = { x: (a.p.x + b.p.x) / 2, z: (a.p.z + b.p.z) / 2 }; if (a.m === 1 && !a.wreck) { a.wreck = true; onCrash(a.o, at, closing); } if (b.m === 1 && !b.wreck) { b.wreck = true; onCrash(b.o, at, closing); } }
      const ma = a.wreck && a.m === 1 ? 3 : a.m, mb = b.wreck && b.m === 1 ? 3 : b.m; /* (a wreck is hard to shift) */ if (!ma && !mb) continue; const ka = !ma ? 0 : !mb ? 1 : mb / (ma + mb), over = Math.min(R - d, 0.3);
      a.p.x -= nx * over * ka; a.p.z -= nz * over * ka; b.p.x += nx * over * (1 - ka); b.p.z += nz * over * (1 - ka); } }
    for (const e of list) last.set(e.o, { x: e.p.x, z: e.p.z }); L = list; }
  const api = { hold, step, ahead, clear() { L = []; }, get list() { return L; } }; if (typeof window !== 'undefined') (window.__traffic = window.__traffic || []).push(api); /* (the stress tests read the vehicles from here) */ return api;
}

/* a crash: the car slews round and tips a little, sparks and smoke, a crunch. o: the game's own car record (o.g its model) */
export function wreck(o, fx, sfx) { const g = o.g; o.wrecked = true; o.wreckT = 6; g.rotation.y += (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6); g.rotation.z = (Math.random() - 0.5) * 0.3; const p = g.position;
  if (fx) { if (fx.sparks) fx.sparks({ x: p.x, y: 0.4, z: p.z }, 12, { speed: 5, up: 3, life: 0.5 }); if (fx.puff) fx.puff('smoke', { x: p.x, y: 0.5, z: p.z }, 0.8); }
  if (sfx && sfx.crunch) sfx.crunch(); }
/* a wreck smokes for a while */
export function wreckTick(o, dt, fx) { if (!(o.wreckT > 0)) return; o.wreckT -= dt; if (fx && fx.puff && Math.random() < dt * 3) { const p = o.g.position; fx.puff('smoke', { x: p.x, y: 0.5, z: p.z }, 0.45); } }
