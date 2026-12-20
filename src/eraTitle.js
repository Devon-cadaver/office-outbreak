/* THE ERA TITLE (Dec 20 2026): as town 1 of an era starts (a normal round, any game), a card names the era, its number and
   its year, e.g. ERA 1 / STONE AGE / 10,000 BC, then fades. It never blocks a tap and never pauses the round. fun.js roundK
   calls eraTitle(level). */
import { getEra, eraNum, eraYear, eraMeta } from './progress.js';

const CSS = `
#eraTitle { position: fixed; left: 0; right: 0; top: 31%; z-index: 60; display: grid; justify-items: center; gap: 2px; pointer-events: none;
  font-weight: 900; text-align: center; animation: eraIn 3.2s ease-out both; }
#eraTitle .n { font-size: clamp(13px, 3.6vw, 18px); letter-spacing: 4px; padding: 3px 12px; border-radius: 10px; background: #1a0f2ecc; color: var(--k); }
#eraTitle .nm { font-size: clamp(30px, min(10vw, 13vh), 76px); line-height: 1; letter-spacing: 2px; color: #fff; white-space: nowrap;
  text-shadow: 0 4px 0 #3a1a5a, 0 0 18px var(--k); }
#eraTitle .yr { font-size: clamp(16px, 4.6vw, 26px); letter-spacing: 3px; color: var(--k); padding: 2px 14px; border-radius: 10px; background: #1a0f2ecc; } /* (on a dark strip: the Stone Age's tan would vanish on its dirt roads) */
@keyframes eraIn { 0% { opacity: 0; transform: translateY(-14px) scale(.9); } 12% { opacity: 1; transform: none; } 78% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { #eraTitle { animation-name: eraFade; } @keyframes eraFade { 0%, 100% { opacity: 0; } 10%, 80% { opacity: 1; } } }`;

let styled = false;
export function eraTitle(level) {
  if ((level | 0) !== 1 || typeof document === 'undefined') return;
  const id = getEra(), n = eraNum(id); if (!n) return; /* (a hidden era in dev has no number: no card) */
  if (!styled) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); styled = true; }
  const old = document.getElementById('eraTitle'); if (old) old.remove();
  const m = eraMeta(id), el = document.createElement('div'); el.id = 'eraTitle'; el.setAttribute('aria-live', 'polite'); el.style.setProperty('--k', m.colour);
  el.innerHTML = '<span class="n">ERA ' + n + '</span><span class="nm">' + m.name.toUpperCase() + '</span><span class="yr">' + eraYear(id) + '</span>';
  /* roundK runs before the round's town is built: wait for the build to finish and two frames to be drawn, so the card shows over the town */
  setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => { document.body.appendChild(el); setTimeout(() => el.remove(), 3400); })), 0);
}
