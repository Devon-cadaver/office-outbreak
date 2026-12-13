/* "YOUR ZOMBIES" on the start screens of Horde Havoc! and Zombie Air Raid: pick which zombie skin the whole horde wears.
   SHOP MIX keeps the old way (the skins equipped in the Skin Shop each take a share), CLASSIC is the green ones; a zombie
   skin is yours once bought in the Skin Shop or won in a prize game (locked ones show a padlock and open the shop).
   The pick is kept per game in localStorage (key). */
import { getOwned } from './skins.js';
import { HORDE_SKINS, HORDE_IDS } from './hordeSkinData.js';

const ICON = { mix: '🎲', classic: '🧟', bones: '💀', vamp: '🧛', orc: '👹', mummy: '🏺', gourd: '🎃', wolf: '🐺', frost: '🥶', clown: '🤡', gummy: '🍬', bot: '🤖', sea: '🌊', haunt: '👻' };
const CSS = `.zPick { display: flex; flex-wrap: wrap; gap: 5px; justify-content: center; width: min(94vw, 470px); }
.zPick p { width: 100%; margin: 0 0 -2px; letter-spacing: 2px; color: #c9a6ff; font-size: 12px; }
.zPick button { display: grid; justify-items: center; gap: 1px; min-width: 58px; max-width: 72px; padding: 3px 5px; margin: 0; border-radius: 12px; background: #1a0f2e; border: 2px solid #5a2f80; color: #fff; box-shadow: none; background-image: none; }
.zPick i { font-style: normal; font-size: 18px; line-height: 1.1; } .zPick b { font-size: 8.5px; letter-spacing: .2px; color: #e8dcff; line-height: 1.1; white-space: normal; }
.zPick button.on { border-color: #7dff3a; box-shadow: 0 0 12px #7dff3a88; } .zPick button.on b { color: #9dff5a; } .zPick button.lock { opacity: .5; }`;
const owned = () => new Set(getOwned().filter((x) => String(x).startsWith('horde:')).map((x) => String(x).slice(6)));
/* the saved pick: null (shop mix), 'classic' or a zombie skin you own */
export function savedPick(key) { const w = localStorage.getItem(key); return w === 'classic' || (HORDE_SKINS[w] && owned().has(w)) ? w : null; }
/* host: the element to fill; cur(): the pick now; onPick(id): called with null, 'classic' or a skin id; from: the shop's back link */
export function zombiePick(host, key, cur, onPick, from) {
  if (!document.getElementById('zPickCss')) { const st = document.createElement('style'); st.id = 'zPickCss'; st.textContent = CSS; document.head.appendChild(st); }
  host.classList.add('zPick');
  const draw = () => { const own = owned(), c = cur() == null ? 'mix' : cur();
    host.innerHTML = '<p>YOUR ZOMBIES</p>' + ['mix', 'classic', ...HORDE_IDS].map((k) => { const open = k === 'mix' || k === 'classic' || own.has(k), nm = k === 'mix' ? 'SHOP MIX' : k === 'classic' ? 'CLASSIC' : HORDE_SKINS[k].name;
      return '<button class="' + (c === k ? 'on' : '') + (open ? '' : ' lock') + '" data-k="' + k + '"><i>' + (open ? ICON[k] : '🔒') + '</i><b>' + nm + '</b></button>'; }).join(''); };
  host.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('lock')) { location.href = 'store.html?from=' + from; return; }
    const id = b.dataset.k === 'mix' ? null : b.dataset.k; localStorage.setItem(key, id || ''); onPick(id); draw(); });
  draw(); return draw;
}
