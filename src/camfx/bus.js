/* Camera & Cinematic Effects: what happened in the game, for the camera and the effects to answer. Kept tiny so the shared effect
   modules (fire.js, endFx.js, tornado.js, nuke.js) can report without loading the effects themselves.
   kind: 'boom' (an explosion, k = its size, 0.5 small .. 3 big), 'zap' (lightning or electric), 'crash' (a building comes down,
   k by its size), 'nuke' (k 6), 'end' (the round is over, k = 1 won / 0 lost), 'endclear' */
export const BUS = { ev: [], fires: new Set() };
export function camEvent(kind, pos, k = 1) { if (BUS.ev.length > 40) BUS.ev.shift(); BUS.ev.push({ kind, x: pos ? pos.x : 0, y: pos ? pos.y || 0 : 0, z: pos ? pos.z : 0, has: !!pos, k }); }
/* a game's burning fires (fire.js): the heat shimmer rises over them */
export function heatSources(list) { BUS.fires.add(list); }
