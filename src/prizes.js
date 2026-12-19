// End-of-round prizes: instead of picking chests, play a quick prize game. The game rotates each round: a CLAW MACHINE
// (the claw slides back and forth; tap to drop it on a capsule), a PRIZE WHEEL (tap to spin) or a KAIJU EGG (tap it till
// it hatches). Each go pays out exactly like a chest did (same odds, same beginner boost), so only the fun changed.
// A game can add its own prize on top (extra(): a result or null, tried first on every go): Kaiju Madness hands out
// monsters with it, Tornado Time! hands out storms. `special` names that prize ('kaiju' or 'storm') so the wheel has a slice for it.
// `only` says which skins a go's rare free skin may be: each game passes its own kind, so a round never pays out a skin
// for another game or another craft.
// WORLD SKINS (Sean, 2026-11-30: so they drop often): in every game, 1 prize game in 3 also drops a zombie horde, a townsfolk
// outfit or a car in town, on one go picked at random, on top of whatever that go pays (chests.js worldSkin).
// GRADED GOES (Dec 2026): a prize game may pass take() a grade for the go (how well it was played, chests.js GRADE). Then each
// go has its own chance of the world skin and of the game's own prize, scaled by the grade (still at most one of each a round),
// and the coin and the rare free skin are scaled too. SUPPLY DROP and ABDUCTION grade their goes (prizeGames.js).
// ONE VEHICLE SKIN A PRIZE GAME (Sean, Dec 2026): a skin won here goes straight onto the vehicle, so a second one would hide
// the first before it was ever seen. Once a go pays the game's own prize (a craft, storm or monster) or the rare free skin, no
// later go pays either; the world skin (zombies, townsfolk, cars) is not on the vehicle and still comes.
// lost: the round was lost (fun.js roundLost): skins only very rarely (chests.js LOST), and the note under the goes says so
// SKIP (Sean, Dec 13 2026): a player who doesn't want to play the prize game can skip it and take a few coins instead:
// SKIP_COINS for the whole game, or the share of it for the goes still left (no skins, no monster, storm or craft)
import { roll, worldSkin, goChance, LOST } from './chests.js';
import { fmtCoins, addCoins } from './skins.js';
export const SKIP_COINS = 1;

const GAMES = ['claw', 'wheel', 'egg'], WORLD_ODDS = 1 / 3;
// which go of a prize game drops the world skin: one of them 1 time in 3, none (-1) otherwise
export const worldGoFor = (goes, p = WORLD_ODDS) => (Math.random() < p ? (Math.random() * goes) | 0 : -1);
import { ICON, SETS, NAMES, MINI } from './prizeGames.js';
import { endingPlay } from './cine/ending.js';
/* which game's page this is: each has its own set of prize games (prizeGames.js) and its own turn counter, so they alternate */
const SET = /kaiju/.test(location.pathname) ? 'kaiju' : /airraid/.test(location.pathname) ? 'air' : /beamup/.test(location.pathname) ? 'ufo' : /tornado/.test(location.pathname) ? 'tornado' : '';

// one prize game's payouts, go by go: take(q) is the result of the next go (q: its grade, if any); take.bonus() hands over, once,
// the world skin that came on the same go as the game's own prize (it shows as a second line). The tests drive it directly
export function prizeTaker(goes, extra = null, only = null, lost = false) {
  const wOdds = lost ? LOST.world : WORLD_ODDS, worldGo = worldGoFor(goes, wOdds); let goN = 0, bonus = null, worldGot = false, mainGot = false; /* (mainGot: the one vehicle skin has been paid) */
  const take = (q) => { const i = goN++, w = (q ? !worldGot && Math.random() < goChance(wOdds, goes, q, lost) : i === worldGo) ? worldSkin() : null, e = !mainGot && extra ? extra(q) : null; if (w) worldGot = true; if (e && e.kind !== 'dupe') mainGot = true; if (e && w) { bonus = w; return e; }
    if (e || w) return e || w; const r = roll(only, q, { lost, noSkin: mainGot }); if (r.kind === 'skin') mainGot = true; return r; };
  take.bonus = () => { const b = bonus; bonus = null; return b; }; return take; }

// onDone: once every go is used, a SEE YOUR SCORE button calls it (the prize screen comes before the score screen)
// tryIt(res): a game whose won skins don't go straight on (Kaiju Madness: the skin is for one monster, you may be playing
// another) returns { label, go } for a TRY IT button under that win, or null; go() switches it on and returns the button's new text
export function showPrizes(el, goes, why = '', onShop = null, extra = null, onDone = null, special = 'kaiju', only = null, lost = false, tryIt = null) {
  if (endingPlay(() => showPrizes(el, goes, why, onShop, extra, onDone, special, only, lost, tryIt))) { el.innerHTML = ''; return; } /* the last level was beaten: the game's film first (cine/ending.js), the prize game when it is over */
  const list = SETS[SET] || GAMES, key = 'prize_game' + (SET ? '_' + SET : ''), force = new URLSearchParams(location.search).get('mini'); let n = 0; try { n = +localStorage.getItem(key) || 0; localStorage.setItem(key, String(n + 1)); } catch { /* ignore */ }
  const game = force && (MINI[force] || GAMES.includes(force)) ? force : list[n % list.length]; /* ?mini=NAME: play that one (testing) */
  el.innerHTML = ''; el.classList.remove('hidden'); el.classList.add('prizes');
  const head = document.createElement('div'); head.className = 'chestHead'; el.appendChild(head);
  const box = document.createElement('div'); box.className = 'prizeBox prize-' + game; el.appendChild(box);
  const log = document.createElement('div'); log.className = 'prizeLog'; el.appendChild(log);
  if (why) { const w = document.createElement('div'); w.className = 'chestWhy'; w.textContent = 'You earned ' + goes + (goes === 1 ? ' go' : ' goes') + ': ' + why + '.' + (lost ? ' Round lost: skins are rare this time.' : ''); el.appendChild(w); }
  let left = goes; const name = { claw: '🕹️ CLAW MACHINE', wheel: '🎡 PRIZE WHEEL', egg: '🥚 KAIJU EGG', ...NAMES }[game];
  const draw = () => { head.textContent = name + '  ·  ' + (left > 0 ? left + (left === 1 ? ' go left' : ' goes left') : 'all done') + '  ·  🪙 ' + fmtCoins(); };
  const take = prizeTaker(goes, extra, only, lost);
  const line = (res) => { const d = document.createElement('div'); d.className = 'prizeWin ' + res.kind; d.textContent = ICON[res.kind] + ' ' + res.text; log.appendChild(d); };
  const offer = (res) => { const t = tryIt && res && tryIt(res); if (!t) return; for (const o of log.querySelectorAll('.tryBtn')) o.remove(); /* (only the latest win gets the button) */
    const b = document.createElement('button'); b.className = 'ghost tryBtn'; b.textContent = t.label; b.addEventListener('click', (ev) => { ev.stopPropagation(); b.textContent = t.go(); b.disabled = true; }); log.appendChild(b); };
  const skipFor = () => Math.round(SKIP_COINS * left / Math.max(1, goes) * 100) / 100;
  const finish = () => { const k = el.querySelector('.skipBtn'); if (k) k.remove();
    if (left <= 0 && onDone && !el.querySelector('.doneBtn')) { const d = document.createElement('button'); d.className = 'doneBtn'; d.textContent = 'SEE YOUR SCORE ▶'; d.addEventListener('click', (ev) => { ev.stopPropagation(); onDone(); }); el.appendChild(d); }
    if (left <= 0 && onShop && !el.querySelector('.shopBtn')) { const s = document.createElement('button'); s.className = 'ghost shopBtn'; s.textContent = '🪙 SKIN SHOP'; /* (short, so it sits beside SEE YOUR SCORE) */ s.addEventListener('click', (ev) => { ev.stopPropagation(); onShop(); }); el.appendChild(s); } };
  const won = (res) => { line(res); const b = take.bonus(); if (b) line(b); offer(res); draw(); if (left <= 0) finish(); else { const k = el.querySelector('.skipBtn'); if (k) k.textContent = skipLabel(); } };
  const skipLabel = () => '⏭ SKIP' + (left < goes ? ' THE REST' : ' THE PRIZE GAME') + ': TAKE +' + skipFor() + ' 🪙';
  if (goes > 0) { const k = document.createElement('button'); k.className = 'ghost skipBtn'; k.textContent = skipLabel(); k.addEventListener('click', (ev) => { ev.stopPropagation(); if (left <= 0) return; const c = skipFor(); left = 0; addCoins(c); box.classList.add('skipped'); line({ kind: 'coin', text: '+' + c + (c === 1 ? ' coin' : ' coins') + ': prize game skipped' }); draw(); finish(); }); el.appendChild(k); }
  draw(); ({ claw, wheel, egg, ...MINI })[game](box, () => left > 0, (q) => { left--; draw(); return take(q); }, won, extra ? special : null);
}

// ---------- claw machine: the claw slides; tap to drop it on whatever capsule is below ----------
function claw(box, canGo, take, won) {
  const caps = ['#ff5a8a', '#5ad8ff', '#ffd24a', '#7dff3a', '#c9a6ff', '#ff9a3a'];
  box.innerHTML = '<div class="clawRail"></div><div class="clawArm"><i></i><b>🪝</b></div><div class="clawPile">' + caps.map((c) => '<span style="background:' + c + '"></span>').join('') + '</div><button class="clawBtn">DROP</button>';
  const arm = box.querySelector('.clawArm'), pile = box.querySelector('.clawPile'), btn = box.querySelector('.clawBtn'); let x = 0.1, dir = 1, busy = false, raf = 0;
  const slide = () => { raf = requestAnimationFrame(slide); if (busy || !box.isConnected) return; x += dir * 0.012; if (x > 0.9 || x < 0.1) dir *= -1; arm.style.left = (x * 100) + '%'; };
  slide();
  const drop = (e) => { e.stopPropagation(); if (busy || !canGo()) return; busy = true; arm.classList.add('down');
    setTimeout(() => { const spans = [...pile.children].filter((s) => !s.classList.contains('gone')); let best = null, bd = 1e9; const ax = arm.getBoundingClientRect().left + arm.offsetWidth / 2; for (const s of spans) { const r = s.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - ax); if (d < bd) { bd = d; best = s; } }
      if (best) best.classList.add('gone'); arm.classList.add('grab'); arm.classList.remove('down');
      setTimeout(() => { arm.classList.remove('grab'); const res = take(); won(res); busy = false; if (!canGo()) { btn.disabled = true; btn.textContent = 'DONE'; cancelAnimationFrame(raf); } }, 650); }, 600); };
  btn.addEventListener('click', drop); box.addEventListener('click', drop);
}

// ---------- prize wheel: tap to spin; it lands on the prize you won ----------
function wheel(box, canGo, take, won, special) {
  const slices = ['coin', 'empty', 'coin', 'skin', 'coin', special || 'empty', 'coin', 'empty'], cols = ['#3a2a5a', '#24183a', '#3a2a5a', '#5a3a1a', '#3a2a5a', special === 'kaiju' ? '#1a4a1a' : special ? '#123a5a' : '#24183a', '#3a2a5a', '#24183a'];
  box.innerHTML = '<div class="wheelWrap"><canvas width="440" height="440"></canvas><div class="wheelPin">▼</div></div><button class="clawBtn">SPIN</button>';
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), btn = box.querySelector('.clawBtn'); let ang = 0, busy = false;
  const paint = () => { g.clearRect(0, 0, 440, 440); g.save(); g.translate(220, 220); g.rotate(ang); const a = Math.PI * 2 / slices.length;
    slices.forEach((s, i) => { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 210, i * a, (i + 1) * a); g.closePath(); g.fillStyle = cols[i]; g.fill(); g.strokeStyle = '#7dff3a'; g.lineWidth = 3; g.stroke(); g.save(); g.rotate(i * a + a / 2); g.font = '46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ICON[s], 140, 0); g.restore(); });
    g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fillStyle = '#7dff3a'; g.fill(); g.restore(); };
  paint();
  const spin = (e) => { e.stopPropagation(); if (busy || !canGo()) return; busy = true; const res = take(); const want = res.slot || (res.kind === 'skin' || res.kind === 'dupe' ? 'skin' : res.kind === 'coin' ? 'coin' : special && res.kind === special ? special : 'empty');
    const idxs = slices.map((s, i) => (s === want ? i : -1)).filter((i) => i >= 0), i = idxs[(Math.random() * idxs.length) | 0], a = Math.PI * 2 / slices.length;
    // the pin is at the top (-90 deg): end on an angle that puts slice i's middle under it, after five whole turns
    const target = -Math.PI / 2 - (i * a + a / 2), from = ang, end = from - Math.PI * 2 * 5 - (((from - target) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); let t = 0; const T = 2.6; let last = performance.now();
    const step = (now) => { t += (now - last) / 1000; last = now; const k = Math.min(1, t / T), e2 = 1 - Math.pow(1 - k, 3); ang = from + (end - from) * e2; paint(); if (k < 1) requestAnimationFrame(step); else { busy = false; won(res); if (!canGo()) { btn.disabled = true; btn.textContent = 'DONE'; } } };
    requestAnimationFrame(step); };
  btn.addEventListener('click', spin); box.addEventListener('click', spin);
}

// ---------- kaiju egg: tap it to crack it; it hatches the prize ----------
function egg(box, canGo, take, won) {
  box.innerHTML = '<div class="eggWrap"><div class="egg">🥚</div><div class="eggCracks"></div></div><div class="eggHint">TAP THE EGG!</div>';
  const eggEl = box.querySelector('.egg'), cracks = box.querySelector('.eggCracks'), hint = box.querySelector('.eggHint'); let taps = 0, need = 6, busy = false;
  const tap = (e) => { e.stopPropagation(); if (busy || !canGo()) return; taps++; eggEl.classList.remove('wob'); void eggEl.offsetWidth; eggEl.classList.add('wob'); cracks.textContent = '⚡'.repeat(Math.min(5, taps)); hint.textContent = taps < need ? 'CRACK! ' + (need - taps) + ' more' : 'HATCHING!';
    if (taps >= need) { busy = true; setTimeout(() => { const res = take(); eggEl.textContent = res.kind === 'empty' ? '🐣' : ICON[res.kind]; eggEl.classList.add('hatch'); cracks.textContent = ''; won(res);
      setTimeout(() => { if (canGo()) { eggEl.textContent = '🥚'; eggEl.classList.remove('hatch'); taps = 0; need = 5 + ((Math.random() * 3) | 0); hint.textContent = 'ANOTHER EGG! TAP IT!'; busy = false; } else hint.textContent = 'ALL HATCHED'; }, 1300); }, 350); } };
  box.addEventListener('click', tap);
}
