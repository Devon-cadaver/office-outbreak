/* Shuffle bag simulation for the opening cinematics (dev only): runs src/cine/prefs.js in node with a stand-in localStorage and
   launches the game thousands of times. Checks: never the same cinematic twice running; every run of as many launches as
   there are films after a refill shows them all; how often the same game comes up twice running; a cinematic added later joins without wiping history; AVOID
   REPEATS off and RANDOMIZE off behave; a damaged save starts fresh.   node tools/stress/cinebag.mjs */
const store = {}; globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.dispatchEvent = () => true; globalThis.Event = class { constructor(t) { this.type = t; } };
const P = await import(new URL('../../src/cine/prefs.js', import.meta.url));
const out = { launches: 0, consecutiveSame: 0, sameGameRuns: 0, cyclesChecked: 0, cyclesComplete: 0, firstOfCycleRepeat: 0 };
const NC = P.CINE.length, N = NC * 300; let last = null, lastGame = null, cycle = [];
for (let i = 0; i < N; i++) { const id = P.cinePick(); P.cineBegin(id, true); out.launches++;
  if (id === last) out.consecutiveSame++; if (P.CINE_BY[id].game === lastGame) out.sameGameRuns++; last = id; lastGame = P.CINE_BY[id].game;
  cycle.push(id); if (cycle.length === NC) { out.cyclesChecked++; if (new Set(cycle).size === NC) out.cyclesComplete++; cycle = []; } }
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
const bag0 = JSON.stringify(P.cinePrefs().bag); P.cineBegin('wall', false); out.replayKeepsBag = JSON.stringify(P.cinePrefs().bag) === bag0;
/* damaged save */
store.oo_cine = '{not json'; const S = P.cineReload(); out.damagedStartsFresh = S.open === false && S.first === false && S.end === true && Array.isArray(S.bag) && P.CINE_BY[P.cinePick()] != null;
store.oo_cine = JSON.stringify({ bag: 'x', seen: [1], open: 'yes' }); const S2 = P.cineReload(); out.wrongTypesFixed = Array.isArray(S2.bag) && !Array.isArray(S2.seen) && S2.open === false;
/* first-time films: counted per game; someone who had them switched on before keeps their other choices */
P.cineFirstDone('bu'); P.cineFirstDone('bu'); out.firstCounts = P.cinePrefs().firstDone.bu === 2;
store.oo_cine = JSON.stringify({ open: true, first: false, offV: 1, firstDone: { bu: 1 }, seen: { kansas: 2, cow: 1 }, watched: { kansas: 1 }, bag: ['kansas', 'cow'], last: 'king' }); const S3 = P.cineReload(); const pk = P.cinePick();
out.oldSaveCarriesOn = S3.open === false && S3.first === false && !S3.firstDone.bu && S3.seen.kansas === 2 && S3.watched.kansas === 1 && !!P.CINE_BY[pk];
/* Dec 18 2026: the openings go off and the first-time films on for everyone, once, and the first-time count starts again (a v1.82.0 save: on and off);
   what has been watched is kept; after that the player's own switches stay */
store.oo_cine = JSON.stringify({ open: true, first: false, offV: 3, firstDone: { bu: 2 }, watched: { cow: 1 } }); const S4 = P.cineReload(); out.openingsOnOnce = S4.open === false && S4.first === false && S4.offV === 5 && !S4.firstDone.bu && S4.watched.cow === 1;
P.setCinePref('open', true); P.setCinePref('first', false); const S5 = P.cineReload(); out.ownChoiceStays = S5.open === true && S5.first === false;
/* Dec 18 2026 (v1.91.1): films moved to the end of a game's last level. A v1.91.0 save (openings on by the player's own choice, first-time films on): both off, once;
   ending films on; what was watched is kept; the count of ending films shown goes up per game; the ENDING FILMS switch stays as set */
store.oo_cine = JSON.stringify({ open: true, first: true, offV: 4, firstDone: { bu: 1 }, watched: { cow: 1 } }); const S6 = P.cineReload(); out.filmsMoveToTheEnd = S6.open === false && S6.first === false && S6.end === true && S6.offV === 5 && S6.watched.cow === 1 && typeof S6.endDone === 'object';
P.cineEndDone('ta'); P.cineEndDone('ta'); P.cineEndDone('hh'); out.endCounts = P.cinePrefs().endDone.ta === 2 && P.cinePrefs().endDone.hh === 1;
P.setCinePref('end', false); const S7 = P.cineReload(); out.endSwitchStays = S7.end === false && S7.endDone.ta === 2; P.setCinePref('end', true);
console.log(JSON.stringify(out, null, 1));
const bad = out.consecutiveSame || out.cyclesComplete !== out.cyclesChecked || !out.newJoins || !out.historyKept || out.avoidOffConsecutive || !out.randOffAlways || !out.replayKeepsBag || !out.damagedStartsFresh || !out.wrongTypesFixed || !out.firstCounts || !out.oldSaveCarriesOn || !out.openingsOnOnce || !out.ownChoiceStays || !out.filmsMoveToTheEnd || !out.endCounts || !out.endSwitchStays;
console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
