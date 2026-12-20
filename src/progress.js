// Where the player is: which era they play in and how far they've got in each game. No 3D code in here, so the main
// menu can use it too.
import { isEraId, eraTagOf, visibleEras, eraNum } from './eras/list.js';
export { ERA_LIST, eraMeta, eraTagOf, visibleEras, eraNum, eraYear } from './eras/list.js';
// [id, name] for every era the menu offers, in list order (Wild West, Present, Future); an era still being built (hidden) is left out
export const ERAS = visibleEras().map((m) => [m.id, m.name]);
export const TOWNS = ['Small Town', 'Suburbs', 'Downtown', 'Metro', 'Megacity', 'The Sprawl'];
let eraForced = null; export function forceEra(e) { eraForced = e; } // the menu's own town is always the Present, whatever era the player is in: set while it is built, then cleared
// dev only: ?era=<id> plays that era for this page load (any era in the list, hidden ones too), without changing the saved choice
let urlEra; const eraFromUrl = () => { if (urlEra === undefined) { urlEra = null; try { if (import.meta.env && import.meta.env.DEV) { const q = new URLSearchParams(location.search).get('era'); if (isEraId(q)) urlEra = q; } } catch { /* ignore */ } } return urlEra; };
export function getEra() { if (eraForced) return eraForced; const u = eraFromUrl(); if (u) return u; try { const e = localStorage.getItem('dc_era'); return isEraId(e) ? e : firstEra(); } catch { return 'present'; } } /* (a hidden era is accepted too, so a dev save in one is not lost) */
/* no era chosen yet: someone new starts in ERA 1 (the Stone Age); someone who already played before the eras were in order
   keeps the Present they were playing in */
function firstEra() { try { if (winsList().length) return 'present'; for (let i = 0; i < localStorage.length; i++) if (/^(ta|kj|ar|bu|bl|hh)_(level|last)$/.test(localStorage.key(i) || '')) return 'present'; } catch { return 'present'; } return visibleEras()[0].id; }
export function setEra(e) { try { localStorage.setItem('dc_era', e); } catch { /* ignore */ } }
// save keys for one game ('ta' or 'kj') in the current era; Present keeps the original keys so old saves carry over
const eraTag = () => eraTagOf(getEra());
export const levelKey = (game) => game + '_level' + (eraTag() && '_' + eraTag());
export const bestKey = (game, n) => game + '_best_' + (eraTag() && eraTag() + '_') + n;
// QUICK PLAY picks up where you left off: the last town you played in this era (moved on once you clear it), never
// past the furthest town you've opened. Someone brand new starts in town 1
export const lastKey = (game) => game + '_last' + (eraTag() && '_' + eraTag());
const num = (k) => { try { return Math.floor(+localStorage.getItem(k)) || 0; } catch { return 0; } }; /* (whole numbers only: a damaged save such as 2.5 used to come back as a town that does not exist) */
export function quickLevel(game) { const open = Math.max(1, Math.min(TOWNS.length, num(levelKey(game)))), last = num(lastKey(game)); return last >= 1 && last <= open ? last : open; }
export function saveLast(game, n) { try { localStorage.setItem(lastKey(game), String(n)); } catch { /* ignore */ } }
// towns cleared, recorded as 'game:era:town' (the PLAYER card's badges and level, player.js). Older clears are worked out
// from the towns opened, so a save from before this still counts
export function winsList() { try { const l = JSON.parse(localStorage.getItem('oo_wins') || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
export function markWon(game, n) { const k = game + ':' + getEra() + ':' + n, l = winsList(); if (l.includes(k)) return; l.push(k); try { localStorage.setItem('oo_wins', JSON.stringify(l)); } catch { /* ignore */ } eraBeaten(game, l); try { dispatchEvent(new Event('oo-progress')); } catch { /* ignore */ } }
/* ERAS IN ORDER: the first time all six towns of a game are cleared in an era, the next era is waiting. It is put on the ERA
   button when the main menu next opens (applyEraAdvance), not here, so the end of this round still saves into the era just
   played. A ?era= test page never moves the player's era. */
function eraBeaten(game, wins) { const era = getEra(); if (eraForced || eraFromUrl()) return; const list = visibleEras(), i = list.findIndex((m) => m.id === era); if (i < 0 || i >= list.length - 1) return;
  const open = num(levelKey(game)); for (let n = 1; n <= TOWNS.length; n++) if (!wins.includes(game + ':' + era + ':' + n) && !(n < open)) return;
  try { localStorage.setItem('oo_era_next', list[i + 1].id); } catch { /* ignore */ } }
export function applyEraAdvance() { let nx = null; try { nx = localStorage.getItem('oo_era_next'); localStorage.removeItem('oo_era_next'); } catch { return null; } if (!nx || !eraNum(nx)) return null; setEra(nx); return nx; }
