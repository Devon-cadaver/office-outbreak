// End-of-round chest pick: tap chests to open them. Most are empty, some hold a sliver of a coin,
// and a very rare one holds a free skin (a skin you already own pays half a coin instead).
import { SKINS, addCoins, grantSkin, equipWon, fmtCoins, getEarned, getOwned } from './skins.js';

const ODDS = { skin: 0.005, coin: 0.35 }; // per chest; the rest are empty

// WORLD SKINS: zombie hordes, townsfolk outfits and the cars in town. They belong to no one game or vehicle (the same
// people, cars and zombies turn up in all of them), so every game's prize game can drop one (prizes.js: 1 prize game in 3).
// One you don't own yet, picked at random; null once you own them all. Zombies join the horde at once, a car goes
// straight on, townsfolk are added to your outfits
export const WORLD_CATS = ['horde', 'npc', 'car'];
export function worldSkin() { const own = getOwned(), pool = SKINS.filter((x) => !x.bonus && WORLD_CATS.includes(x.cat) && !own.includes(x.id)); if (!pool.length) return null;
  const s = pool[(Math.random() * pool.length) | 0]; grantSkin(s.id); equipWon(s.id);
  return { kind: 'skin', text: { horde: 'NEW ZOMBIES: ' + s.name.toUpperCase() + '! They join the horde.', npc: 'NEW TOWNSFOLK: ' + s.name.toUpperCase() + '! Added to your outfits.', car: 'NEW CAR: ' + s.name.toUpperCase() + '! It is on for your next round.' }[s.cat] }; }

// only: which skins the rare free one may be (a game's prize games pass their own: its storms, its monsters' skins, the
// craft just flown). With none given it is any skin in the shop (the chests of the older games)
export function roll(only = null) {
  const r = Math.random(), pool = r < ODDS.skin ? SKINS.filter((x) => !x.bonus && (!only || only(x))) : [];
  if (pool.length) { const s = pool[(Math.random() * pool.length) | 0], list = s.cat === 'npc' || s.cat === 'horde'; return grantSkin(s.id) ? (equipWon(s.id), { kind: 'skin', text: 'FREE SKIN: ' + s.name + (s.cat === 'horde' ? '! (they join the horde next round)' : list ? '! (added to your skins)' : '! (now on)') }) : (addCoins(0.5), { kind: 'dupe', text: s.name + ' (owned): +0.5 coin' }); }
  // beginners: the first coins come quickly (very generous for the first two, generous until five), then normal odds
  const earned = getEarned(); if (earned < 5) { const first = earned < 2; if (r < (first ? 0.9 : 0.7)) { const c = Math.round((first ? 0.3 + Math.random() * 0.25 : 0.12 + Math.random() * 0.2) * 100) / 100; addCoins(c); return { kind: 'coin', text: '+' + c + ' coin' }; } return { kind: 'empty', text: 'Empty' }; }
  if (r < ODDS.skin + ODDS.coin) { const c = Math.random() < 0.6 ? 0.01 : Math.random() < 0.75 ? 0.02 : 0.03; addCoins(c); return { kind: 'coin', text: '+' + c + ' coin' }; }
  return { kind: 'empty', text: 'Empty' };
}

// picks: how many of the three chests the player may open
export function showChests(el, picks, why = '', onShop = null) {
  el.innerHTML = ''; el.classList.remove('hidden');
  const head = document.createElement('div'); head.className = 'chestHead'; el.appendChild(head);
  const row = document.createElement('div'); row.className = 'chestRow'; el.appendChild(row);
  let left = picks; const coinsAt = () => head.textContent = (left > 0 ? 'Open ' + left + ' of 3' : 'Chests opened') + '  ·  🪙 ' + fmtCoins();
  if (why) { const w = document.createElement('div'); w.className = 'chestWhy'; w.textContent = 'You earned ' + picks + (picks === 1 ? ' chest' : ' chests') + ': ' + why + '.'; el.appendChild(w); }
  coinsAt();
  for (let i = 0; i < 3; i++) {
    const b = document.createElement('button'); b.className = 'chest'; b.innerHTML = '<span class="lid">🧰</span><span class="res"></span>';
    b.addEventListener('click', (e) => {
      e.stopPropagation(); if (left <= 0 || b.classList.contains('open') || b.classList.contains('shake')) return;
      left--; b.classList.add('shake'); coinsAt();
      setTimeout(() => { const res = roll(); b.classList.remove('shake'); b.classList.add('open', res.kind); b.querySelector('.lid').textContent = res.kind === 'skin' ? '👕' : res.kind === 'empty' ? '💨' : '🪙'; b.querySelector('.res').textContent = res.text; coinsAt();
        if (left <= 0) { for (const o of row.children) if (!o.classList.contains('open') && !o.classList.contains('shake')) { o.classList.add('done'); o.querySelector('.lid').textContent = '🔒'; o.querySelector('.res').textContent = 'Locked'; }
          if (onShop && !el.querySelector('.shopBtn')) { const s = document.createElement('button'); s.className = 'ghost shopBtn'; s.textContent = '🪙 SPEND COINS IN THE SKIN SHOP'; s.addEventListener('click', (ev) => { ev.stopPropagation(); onShop(); }); el.appendChild(s); } } }, 650);
    });
    row.appendChild(b);
  }
}
