/* ENDING FILMS (Dec 18 2026). Sean: "i am seeing issues with how the cinematics start. lets just put them at the end of the last round of the
   last level for their games. they dont seem to work right at the main menu or played as the first thing in a new game."
   Beat a game's last level (an ordinary round: not the daily challenge, a town streak or endless) and that game's film plays, after LEVEL
   BEATEN! and before the prize game. A game with several films (Tornado Time! and Beam 'Em Up! have three) shows the next one each time.
   A tap skips it. It can be switched off in the CINEMA settings (Ending films).
   How: every game calls endingArm(game, wonTheLastLevel) as its round ends; the prize page (prizes.js, shared by all six) calls
   endingPlay(start) as it opens, and when that returns true it waits: the film is on top, and the prize game starts when the film is over.
   While the film plays, window.__cineHold stops the game underneath from drawing (camfx/index.js), so only one 3D picture is drawn at a time. */
import { CINE, cinePrefs, cineEndDone } from './prefs.js';

let armed = null;
export function endingArm(game, on) { armed = on && cinePrefs().end ? game : null; }
export const endingArmed = () => armed;
export function endingPlay(then) {
  const game = armed; armed = null; if (!game) return false;
  const pool = CINE.filter((c) => c.game === game); if (!pool.length) return false;
  const id = pool[(+cinePrefs().endDone[game] || 0) % pool.length].id; let went = false;
  const go = () => { if (went) return; went = true; window.__cineHold = false; try { then(); } catch (e) { console.error(e); } };
  window.__cineHold = true; cineEndDone(game);
  import('./director.js').then((m) => { if (!m.playCinematic(id, { mode: 'ending', duckAfter: 1, quietAfter: false /* (the game's own sounds come back for the prize game) */, onDone: go })) go(); }).catch((e) => { console.error(e); go(); });
  return true;
}
