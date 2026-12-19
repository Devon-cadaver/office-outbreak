/* OPENING CINEMATICS (Dec 2026): the settings, the list of films (seven since Dec 14 2026: Sean kept the ones he had re-shot
   and had the other twelve taken out; any more are to be made from scratch), the shuffle bag and what has been seen or watched.
   Small on purpose: the menu, the PLAYER card (the DISASTER MOVIE MARATHON badge) and the Cinema gallery read it without
   loading any of the scenes. Everything is kept on this device in one key (oo_cine); a damaged value starts fresh. */

/* id, name, game key (as player.js / fun.js: ta kj ar bu bl hh), vehicle, length in seconds, what it is built from, what it sounds like */
export const CINE = [
  ['lastflight', 'The Last Flight', 'ar', 'plane', 20, 'big town, 1,000 instanced zombies, Air Raid bomber, bomb, the nuke', 'Napalm Requiem from the radio, engine, groans, the blast'],
  ['science', 'Science Gone Wrong', 'bl', 'blob', 25, 'cut-away lab, tank, scientist, lab hand, clipboard, blob', 'The Whole Damn World from the radio, zaps, cracking glass, alarm, voices'],
  ['wall', 'The Great Wall of Dead', 'hh', 'zombie', 18, 'big town, a square, hot dog stand, vendor, 700 instanced zombies, townsfolk', 'Napalm Requiem from the radio, groans, rumble, chomps'],
  ['pieces', 'We Come in Pieces', 'bu', 'saucer', 26, 'town park, saucer, podium, ambassador, army, tanks, townsfolk, dove', 'Beam Beam Baby from the saucer, alien chirps, wah-wah voices, ray guns'],
  ['leader', 'Take Me to Your Leader', 'bu', 'saucer', 19, 'big town, a square, hot dog kiosk, tables, diners, waiter, saucer, cars, a dollar', 'Little Green Man at the Rodeo from the radio, beam, alien chirps, crunches'],
  ['cow', 'The Cow Incident', 'bu', 'saucer', 17, 'farm at night, saucer, cow, pilot, the crash', 'Little Green Man at the Rodeo from the radio, beam, moos, alien chirps, the bang'],
  ['fight', 'Fight Night', 'kj', 'kaiju', 23, 'big town at dusk, a ring in a square, Scorchback, Mike Ferguson, referee, townsfolk, a row of buildings that breaks', 'Tatsumaki Justice from the radio, bell, roars, ropes, stomps, buildings coming down'],
  ['forecast', 'The Forecast', 'ta', 'twister', 18, 'big town, a square, weatherman, hair piece, umbrella, weather board, camera on a tripod, cameraman, the twister', 'Tornado Alley from the radio, voices, thunder, rumble, screams'],
  ['chasers', 'Storm Chasers', 'ta', 'twister', 18, 'big town, the avenue, the storm chaser truck, two chasers, fleeing cars, the twister, a rooftop', 'What a Beautiful Disaster from the radio, horns, camera pops, thunder, tyres'],
  ['moving', 'Moving Day', 'ta', 'twister', 19, 'big town, one of its own houses (lifted whole), a van, a family with boxes, an empty lot, a SOLD sign, the twister', 'Twister vs Army from the radio, voices, rumble, the landing'],
].map(([id, name, game, vehicle, dur, assets, audio], i) => ({ id, n: i + 1, name, game, vehicle, dur, assets, audio }));
export const CINE_BY = Object.fromEntries(CINE.map((c) => [c.id, c]));
export const CINE_GAME = { ta: ['tornado.html', '🌪️', 'Tornado Time!'], kj: ['kaiju.html', '🦖', 'Kaiju Madness'], ar: ['airraid.html', '🧟', 'Zombie Air Raid'], bu: ['beamup.html', '🛸', "Beam 'Em Up!"], bl: ['blob.html', '🟣', 'Blob Unleashed!'], hh: ['horde.html', '🧠', 'Horde Havoc!'] };

const KEY = 'oo_cine';
const DEF = () => ({ open: false, first: false, end: true, endDone: {}, offV: 0, rand: true, avoid: true, reduced: null, pick: null, bag: [], cycle: [], last: null, lastGame: null, seen: {}, watched: {}, firstDone: {} });
let S = null;
function load() { if (S) return S; S = DEF(); try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') for (const k of Object.keys(S)) if (v[k] !== undefined && (S[k] === null || typeof v[k] === typeof S[k])) S[k] = v[k]; } catch (e) { console.warn('cinematics: saved settings unreadable, starting fresh', e); }
  for (const k of ['bag', 'cycle']) if (!Array.isArray(S[k])) S[k] = [];
  /* v1.79.1: the openings are off for now (being edited) and the original intro plays; anyone who had v1.79.0 is switched off
     once. Turning them back on in the CINEMA settings saves offV, so that choice stays */
  if (!(S.offV >= 1)) { S.open = false; S.offV = 1; }
  /* Dec 14 2026: a game's own film plays the first time that game is opened, on for everyone, once (it can be switched off in the
     CINEMA settings); the count of them starts again, so the re-shot films are the ones seen */
  if (!(S.offV >= 2)) { S.first = true; S.firstDone = {}; S.offV = 2; }
  /* Dec 14 2026 (later), Sean: "We need to have them be randomly played as the main menu intro ... only play as the intro, not the intro to a
     game mode for now": the openings are on for everyone and the first-time game films are off, once; both can still be switched in the
     CINEMA settings */
  if (!(S.offV >= 3)) { S.open = true; S.first = false; S.offV = 3; }
  /* Dec 18 2026, Sean: "let's move the cinematics to just playing the first time someone picks a certain game ... at the very beginning, it's
     confusing because you can't tell why it's playing it. So we might have to just fall back to the original intro": the openings are off for
     everyone (the original intro plays) and a game's own film plays the first time that game is picked, once; the count starts again so
     everyone sees them that way. Both can still be switched in the CINEMA settings */
  if (!(S.offV >= 4)) { S.open = false; S.first = true; S.firstDone = {}; S.offV = 4; }
  /* Dec 18 2026 (later), Sean: "i am seeing issues with how the cinematics start. lets just put them at the end of the last round of the last level for
     their games. they dont seem to work right at the main menu or played as the first thing in a new game": the openings and the first-time game
     films are off for everyone, and their switches are gone from the CINEMA settings; a game's film plays when its last level is beaten
     (end, on unless switched off there; endDone: how many each game has shown that way). cine/ending.js */
  if (!(S.offV >= 5)) { S.open = false; S.first = false; S.offV = 5; } for (const k of ['seen', 'watched', 'firstDone', 'endDone']) if (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {}; return S; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* saving blocked: kept for this visit */ } try { dispatchEvent(new Event('oo-cine')); } catch { /* ignore */ } }
export function cinePrefs() { return load(); }
export function setCinePref(k, v) { load(); if (!['open', 'first', 'end', 'rand', 'avoid', 'reduced', 'pick'].includes(k)) return; S[k] = v; save(); }
/* reload from storage (a test, or another tab) */
export function cineReload() { S = null; return load(); }

/* the shuffle bag's own random numbers: from the browser's crypto source, never the games' seeded ones */
const rand = () => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } catch { return Math.random(); } };
function shuffled(ids) { const a = ids.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* the bag as it stands: anything not in it and not yet played this round goes in (a newly added cinematic joins without wiping
   history); an id that no longer exists drops out; an empty bag is refilled, with last time's cinematic never first */
function bag() { load(); const all = CINE.map((c) => c.id), known = new Set(all); S.bag = S.bag.filter((id) => known.has(id)); S.cycle = S.cycle.filter((id) => known.has(id));
  const have = new Set([...S.bag, ...S.cycle]); for (const id of shuffled(all.filter((id) => !have.has(id)))) S.bag.splice((rand() * (S.bag.length + 1)) | 0, 0, id);
  if (!S.bag.length) { S.cycle = []; S.bag = shuffled(all); if (S.bag[0] === S.last && S.bag.length > 1) { const j = 1 + ((rand() * (S.bag.length - 1)) | 0); [S.bag[0], S.bag[j]] = [S.bag[j], S.bag[0]]; } }
  return S.bag; }

/* which cinematic the next launch plays (nothing is used up until playback begins: cineBegin) */
export function cinePick() { load(); if (!S.rand && S.pick && CINE_BY[S.pick]) return S.pick;
  const okGame = (id) => CINE_BY[id].game !== S.lastGame;
  if (!S.avoid) { const pool = CINE.filter((c) => c.id !== S.last), pref = pool.filter((c) => okGame(c.id)), p = pref.length ? pref : pool; return p[(rand() * p.length) | 0].id; }
  const b = bag(); return b.find((id) => id !== S.last && okGame(id)) || b.find((id) => id !== S.last) || b[0]; }

/* playback has begun. startup: it counts as this launch's cinematic (out of the bag); a replay from the gallery leaves the bag alone */
export function cineBegin(id, startup) { load(); if (!CINE_BY[id]) return; S.seen[id] = (S.seen[id] || 0) + 1;
  if (startup) { if (S.avoid) { bag(); const i = S.bag.indexOf(id); if (i >= 0) S.bag.splice(i, 1); if (!S.cycle.includes(id)) S.cycle.push(id); } S.last = id; S.lastGame = CINE_BY[id].game; }
  save(); }
/* watched to the end without a skip */
export function cineWatched(id) { load(); if (!CINE_BY[id] || S.watched[id]) return; S.watched[id] = 1; save(); try { dispatchEvent(new Event('oo-progress')); } catch { /* ignore */ } }
export const cineSeen = (id) => !!load().seen[id];
export const cineDiscovered = () => CINE.filter((c) => load().seen[c.id]).length;
export const cineAllWatched = () => CINE.every((c) => load().watched[c.id]);
/* a game's first-time film has played (or been skipped): how many of that game's films have, so a game with three shows one on each
   of its first three visits. v: a number to set the count */
export function cineEndDone(game) { load(); S.endDone[game] = (+S.endDone[game] || 0) + 1; save(); } /* an ending film was shown for this game (cine/ending.js) */
export function cineFirstDone(game, v = true) { load(); S.firstDone[game] = v === true ? (+S.firstDone[game] || 0) + 1 : +v || 0; save(); }
/* REDUCED CINEMATIC MOTION: its own switch, or (never set) whatever the camera's Reduced motion and the device say */
export function cineReduced(camReduced = false) { const r = load().reduced; return r === null ? !!camReduced || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) : !!r; }
