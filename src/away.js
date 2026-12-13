/* Away from the game: the browser window lost focus (alt-tab, another app), the tab was hidden, or the phone was locked.
   The games pause themselves then; the radio plays on (audio.js). Works from a game page inside the frame (index.html), where the
   window that loses focus is the frame's, as well as from a page opened on its own. (Dec 13 2026, Sean: "only the games should
   pause when alt tabbed or screen locked") */
import { isAway } from './audio.js';
export function onAway(fn) { let t = 0; const check = () => { clearTimeout(t); t = setTimeout(() => { if (isAway()) fn(); }, 150); };
  const wins = [window]; try { if (window.top !== window && window.top.document) wins.push(window.top); } catch { /* another site's frame */ }
  for (const w of wins) w.addEventListener('blur', check); document.addEventListener('visibilitychange', () => { if (document.hidden) fn(); }); addEventListener('pagehide', () => fn()); }
