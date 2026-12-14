/* OPENING CINEMATICS (Dec 2026): the settings, the list of all nineteen, the shuffle bag and what has been seen or watched.
   Small on purpose: the menu, the PLAYER card (the DISASTER MOVIE MARATHON badge) and the Cinema gallery read it without
   loading any of the scenes. Everything is kept on this device in one key (oo_cine); a damaged value starts fresh. */

/* id, name, game key (as player.js / fun.js: ta kj ar bu bl hh), vehicle, length in seconds, what it is built from, what it sounds like */
export const CINE = [
  ['kansas', "We're Not in Kansas Anymore", 'ta', 'twister', 17, 'town, Liberty Twister, cows, farmer, house', 'wind, thunder, cow moos, wah-wah voices, drama music'],
  ['chasers', 'Storm Chasers', 'ta', 'twister', 15, 'storm chaser truck, twister, town, camera crew', 'engine, wind, voices, tension music'],
  ['lastflight', 'The Last Flight', 'ar', 'plane', 18, 'Air Raid bomber, zombie town, fires', 'engine, groans, bombs, march music'],
  ['chow', 'Apocalypse Chow', 'ar', 'heli', 18, 'Air Raid gunship, diner, zombies', 'rotor, groans, guns, surf-rock music'],
  ['airport', 'The Wrong Airport', 'ar', 'plane', 15, 'Air Raid bomber, runway, zombie ground crew', 'engine, radio chatter, groans'],
  ['outer', 'It Came From Outer Space', 'bl', 'blob', 18, 'meteor, blob, town, townsfolk', 'whoosh, bubbling, burp, voices'],
  ['buffet', 'The All-You-Can-Eat Buffet', 'bl', 'blob', 17, 'blob, buffet sign, diner, townsfolk', 'bubbling, chomps, burp, lounge music'],
  ['science', 'Science Gone Wrong', 'bl', 'blob', 16, 'lab, scientist, clipboard, blob', 'zaps, bubbling, voices, sting'],
  ['monday', 'Monday Morning', 'hh', 'zombie', 18, 'street, WALK signal, commuters, zombies', 'traffic, crossing beeps, groans, march music'],
  ['lawn', 'The Last Lawn Party', 'hh', 'zombie', 18, 'cemetery, boombox, dancing zombies', 'boombox beat, groans, scream'],
  ['wall', 'The Great Wall of Dead', 'hh', 'zombie', 16, 'town, instanced zombie wave, townsfolk', 'groans, rumble, drama music'],
  ['pieces', 'We Come in Pieces', 'bu', 'saucer', 19, 'saucer, podium, ambassador, flowers, plants', 'alien chirps, wah-wah voices, beam'],
  ['leader', 'Take Me to Your Leader', 'bu', 'saucer', 18, 'giant saucer, hot dog stand, town, cars', 'beam, alien chirps, crunches'],
  ['cow', 'The Cow Incident', 'bu', 'saucer', 16, 'saucer, cow, field, alien', 'beam, moos, alien chirps, thud'],
  ['beneath', 'Something Beneath Us', 'bu', 'walker', 20, 'Longshanks walker, parking lot, crossing button', 'rumble, crossing beeps, crunches'],
  ['parking', 'Parallel Parking', 'bu', 'walker', 18, 'walker, street, cars, parking ticket', 'stomps, car alarms, alien chirps'],
  ['steps', 'First Steps', 'bu', 'walker', 17, 'walker, suburb, manual, houses', 'stomps, alien chirps, crunches'],
  ['king', 'King of the Suburbs', 'kj', 'kaiju', 17, 'kaiju, sea, suburb, boat, wave', 'roar, cough, splash, drama music'],
  ['fight', 'Fight Night', 'kj', 'kaiju', 18, 'two kaiju, referee, bell, town', 'bell, roars, crowd, fight music'],
].map(([id, name, game, vehicle, dur, assets, audio], i) => ({ id, n: i + 1, name, game, vehicle, dur, assets, audio }));
export const CINE_BY = Object.fromEntries(CINE.map((c) => [c.id, c]));
export const CINE_GAME = { ta: ['tornado.html', '🌪️', 'Tornado Time!'], kj: ['kaiju.html', '🦖', 'Kaiju Madness'], ar: ['airraid.html', '🧟', 'Zombie Air Raid'], bu: ['beamup.html', '🛸', "Beam 'Em Up!"], bl: ['blob.html', '🟣', 'Blob Unleashed!'], hh: ['horde.html', '🧠', 'Horde Havoc!'] };

const KEY = 'oo_cine';
const DEF = () => ({ open: false, first: false, offV: 0, rand: true, avoid: true, reduced: null, pick: null, bag: [], cycle: [], last: null, lastGame: null, seen: {}, watched: {}, firstDone: {} });
let S = null;
function load() { if (S) return S; S = DEF(); try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') for (const k of Object.keys(S)) if (v[k] !== undefined && (S[k] === null || typeof v[k] === typeof S[k])) S[k] = v[k]; } catch (e) { console.warn('cinematics: saved settings unreadable, starting fresh', e); }
  for (const k of ['bag', 'cycle']) if (!Array.isArray(S[k])) S[k] = [];
  /* v1.79.1: the openings are off for now (being edited) and the original intro plays; anyone who had v1.79.0 is switched off
     once. Turning them back on in the CINEMA settings saves offV, so that choice stays */
  if (!(S.offV >= 1)) { S.open = false; S.first = false; S.offV = 1; } for (const k of ['seen', 'watched', 'firstDone']) if (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {}; return S; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* saving blocked: kept for this visit */ } try { dispatchEvent(new Event('oo-cine')); } catch { /* ignore */ } }
export function cinePrefs() { return load(); }
export function setCinePref(k, v) { load(); if (!['open', 'first', 'rand', 'avoid', 'reduced', 'pick'].includes(k)) return; S[k] = v; save(); }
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
export function cineFirstDone(game, v = true) { load(); S.firstDone[game] = v ? 1 : 0; save(); }
/* REDUCED CINEMATIC MOTION: its own switch, or (never set) whatever the camera's Reduced motion and the device say */
export function cineReduced(camReduced = false) { const r = load().reduced; return r === null ? !!camReduced || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) : !!r; }
