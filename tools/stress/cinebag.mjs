/* Shuffle bag simulation for the opening cinematics (dev only): runs src/cine/prefs.js in node with a stand-in localStorage and
   launches the game thousands of times. Checks: never the same cinematic twice running; every run of 19 launches after a refill
   shows all 19; how often the same game comes up twice running; a cinematic added later joins without wiping history; AVOID
   REPEATS off and RANDOMIZE off behave; a damaged save starts fresh.   node tools/stress/cinebag.mjs */
const store = {}; globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.dispatchEvent = () => true; globalThis.Event = class { constructor(t) { this.type = t; } };
const P = await import(new URL('../../src/cine/prefs.js', import.meta.url));
const out = { launches: 0, consecutiveSame: 0, sameGameRuns: 0, cyclesChecked: 0, cyclesComplete: 0, firstOfCycleRepeat: 0 };
const N = 19 * 300; let last = null, lastGame = null, cycle = [];
for (let i = 0; i < N; i++) { const id = P.cinePick(); P.cineBegin(id, true); out.launches++;
  if (id === last) out.consecutiveSame++; if (P.CINE_BY[id].game === lastGame) out.sameGameRuns++; last = id; lastGame = P.CINE_BY[id].game;
  cycle.push(id); if (cycle.length === 19) { out.cyclesChecked++; if (new Set(cycle).size === 19) out.cyclesComplete++; cycle = []; } }
out.sameGamePct = +(out.sameGameRuns / N * 100).toFixed(2);
/* a cinematic that didn't exist yet: take one out of the list, play part of a round, put it back */
const removed = P.CINE.pop(); delete P.CINE_BY[removed.id]; P.cineReload(); for (let i = 0; i < 5; i++) P.cineBegin(P.cinePick(), true);
const seenBefore = Object.keys(P.cinePrefs().seen).length; P.CINE.push(removed); P.CINE_BY[removed.id] = removed;
const st = P.cinePrefs(); const picks = []; for (let i = 0; i < 40; i++) { const id = P.cinePick(); P.cineBegin(id, true); picks.push(id); }
out.newJoins = picks.includes(removed.id); out.historyKept = Object.keys(P.cinePrefs().seen).length >= seenBefore; void st;
/* AVOID REPEATS off: still never the same twice running */
P.setCinePref('avoid', false); let rep = 0; last = null; for (let i = 0; i < 2000; i++) { const id = P.cinePick(); P.cineBegin(id, true); if (id === last) rep++; last = id; } out.avoidOffConsecutive = rep; P.setCinePref('avoid', true);
/* RANDOMIZE off: the chosen one every time */
P.setCinePref('rand', false); P.setCinePref('pick', 'cow'); out.randOffAlways = Array.from({ length: 10 }, () => P.cinePick()).every((x) => x === 'cow'); P.setCinePref('rand', true);
/* a gallery replay leaves the bag alone */
const bag0 = JSON.stringify(P.cinePrefs().bag); P.cineBegin('kansas', false); out.replayKeepsBag = JSON.stringify(P.cinePrefs().bag) === bag0;
/* damaged save */
store.oo_cine = '{not json'; const S = P.cineReload(); out.damagedStartsFresh = S.open === true && Array.isArray(S.bag) && P.CINE_BY[P.cinePick()] != null;
store.oo_cine = JSON.stringify({ bag: 'x', seen: [1], open: 'yes' }); const S2 = P.cineReload(); out.wrongTypesFixed = Array.isArray(S2.bag) && !Array.isArray(S2.seen) && S2.open === true;
console.log(JSON.stringify(out, null, 1));
const bad = out.consecutiveSame || out.cyclesComplete !== out.cyclesChecked || !out.newJoins || !out.historyKept || out.avoidOffConsecutive || !out.randOffAlways || !out.replayKeepsBag || !out.damagedStartsFresh || !out.wrongTypesFixed;
console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
