// Where the player is: which era they play in and how far they've got in each game. No 3D code in here, so the main
// menu can use it too.
export const ERAS = [['past', 'Wild West'], ['present', 'Present'], ['future', 'Future']];
export const TOWNS = ['Small Town', 'Suburbs', 'Downtown', 'Metro', 'Megacity', 'The Sprawl'];
let eraForced = null; export function forceEra(e) { eraForced = e; } // the menu's own town is always the Present, whatever era the player is in: set while it is built, then cleared
export function getEra() { if (eraForced) return eraForced; try { const e = localStorage.getItem('dc_era'); return ERAS.some(([k]) => k === e) ? e : 'present'; } catch { return 'present'; } }
export function setEra(e) { try { localStorage.setItem('dc_era', e); } catch { /* ignore */ } }
// save keys for one game ('ta' or 'kj') in the current era; Present keeps the original keys so old saves carry over
const eraTag = () => (getEra() === 'present' ? '' : getEra());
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
export function markWon(game, n) { const k = game + ':' + getEra() + ':' + n, l = winsList(); if (l.includes(k)) return; l.push(k); try { localStorage.setItem('oo_wins', JSON.stringify(l)); } catch { /* ignore */ } try { dispatchEvent(new Event('oo-progress')); } catch { /* ignore */ } }
