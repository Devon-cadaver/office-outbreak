/* The Future's flying cars (city.js skyTraffic) can be brought down (Dec 18 2026, Sean: "why are the flying cars not destructible?": they
   were scenery the games were never told about). Every game calls skyKnock from whatever it wrecks cars with.
   skyKnock: every flying car within r of (x, z) and no higher than top is knocked out of the sky: thrown like any wrecked car (the games'
   own flying wreckage, twisters.scatter), burning as it falls. Returns where each one was, for the game to score it as a car. */
import * as THREE from 'three';
export function skyKnock(city, twisters, fx, x, z, r, top = Infinity) {
  const sky = city && city.sky; if (!sky) return [];
  const got = sky.take(x, z, r, top), out = [], c = new THREE.Vector3(x, 0, z);
  for (const g of got) { const p = g.getWorldPosition(new THREE.Vector3()); twisters.scatter([g], c, 4);
    const ch = twisters.chunks[twisters.chunks.length - 1]; if (ch && ch.m === g) ch.burn = true; /* (it trails fire on the way down) */
    if (fx) { fx.puff('flame', p, 1.3); fx.puff('smoke', p, 1.1); } out.push(p); }
  return out; }
/* how high a blast of radius r at height y reaches: a small one on the street leaves the sky alone, a big one does not */
export const blastTop = (y, r) => (y || 0) + 3 + r * 2;
