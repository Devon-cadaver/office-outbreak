// The end of a round, arcade style (Dec 2026; Sean: "more fantastical... more obvious and arcady"). WON: fireworks over the
// town and a big gold LEVEL BEATEN! that bounces in on a spinning starburst, with a fanfare. LOST: the whole screen drains
// to black and white and a red LEVEL LOST! slams down with a jolt and a sad wah-wah. The game's own last banner (why it
// ended) sits underneath as the subtitle. All four games call endCard(true | false) as a round ends (null: endless, no
// card) and endClear() as the next one starts. The sign fades after a few seconds; a lost round stays grey until then.
import { sfx } from './audio.js';
import { camEvent } from './camfx/bus.js';
import './fitScreen.js'; /* (the prize and score pages fit on one screen: every game loads this file, so every game gets it) */

const CSS = `#endFx { position: fixed; inset: 0; z-index: 15; pointer-events: none; display: grid; place-items: center; overflow: hidden; transition: opacity .5s; }
#endFx.out { opacity: 0; }
#endFx canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
#endFx .vig { position: absolute; inset: 0; background: radial-gradient(ellipse at center, transparent 35%, #000d 100%); opacity: 0; transition: opacity .8s; }
#endFx.lost .vig { opacity: 1; }
#endFx .rays { position: absolute; left: 50%; top: 50%; width: 160vmax; height: 160vmax; margin: -80vmax 0 0 -80vmax; background: repeating-conic-gradient(#ffd24a40 0 9deg, transparent 9deg 18deg); -webkit-mask: radial-gradient(circle, #000 0 12%, transparent 42%); mask: radial-gradient(circle, #000 0 12%, transparent 42%); animation: endSpin 10s linear infinite; }
#endFx .card { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 0 16px; }
#endFx .big { display: grid; font-weight: 900; font-size: clamp(40px, min(15vw, 21vh), 118px); line-height: .88; letter-spacing: 2px; text-align: center; white-space: nowrap; }
#endFx .big > span { grid-area: 1 / 1; display: block; }
#endFx .big .ol { color: #3a1a5a; -webkit-text-stroke: 6px #3a1a5a; } /* the outline is its own layer under the words: stroking the words themselves drew the seams inside letters made of overlapping parts (the B and A, in some fonts) */
#endFx.win .big .fg { color: #ffd24a; background: linear-gradient(#fffbd0, #ffd24a 45%, #ff8a1a); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
#endFx.win .big { filter: drop-shadow(0 6px 0 #3a1a5a) drop-shadow(0 12px 18px #000a); animation: endPop .75s cubic-bezier(.2, 1.7, .4, 1) both, endBob 1.1s ease-in-out .75s infinite alternate; }
#endFx.lost .big .fg { color: #ff2e2e; }
#endFx.lost .big .ol { color: #fff; -webkit-text-stroke: 6px #fff; }
#endFx.lost .big { filter: drop-shadow(0 6px 0 #4a0000) drop-shadow(0 12px 22px #000); animation: endSlam .42s cubic-bezier(.55, 0, .8, .3) both; }
#endFx.lost .card { animation: endShake .5s .4s; }
#endFx .stars { font-size: clamp(22px, 6vw, 40px); letter-spacing: 10px; color: #ffd24a; text-shadow: 0 3px 0 #3a1a5a; animation: endFade .4s .55s both; }
#endFx .sub { font-weight: 900; font-size: clamp(14px, 3.8vw, 20px); letter-spacing: 1px; color: #fff; padding: 4px 12px; border-radius: 10px; background: #1a0f2ecc; text-align: center; max-width: min(88vw, 520px); white-space: pre-line; animation: endFade .4s .6s both; }
#endFx.lost .sub { background: #000c; color: #ddd; }
#endFx .sub:empty { display: none; }
body.endLost #game, body.endLost #ta { filter: grayscale(1) contrast(1.15) brightness(.78); transition: filter .9s; }
body.endOn #taBanner, body.endOn #arDrop, body.endOn #arWpns, body.endOn #buBeam, body.endOn #buWpns, body.endOn #kjRanged, body.endOn #kjFinish, body.endOn #kjMegaBtn, body.endOn #kjKey, body.endOn #taFoe { visibility: hidden; } /* (the round is over: its buttons and prompts make way) */
@keyframes endPop { 0% { transform: rotate(-4deg) scale(0); } 70% { transform: rotate(-4deg) scale(1.18); } 100% { transform: rotate(-4deg) scale(1); } }
@keyframes endBob { to { transform: rotate(-1.5deg) scale(1.05); } }
@keyframes endSlam { 0% { transform: rotate(3deg) scale(3.4); opacity: 0; } 100% { transform: rotate(3deg) scale(1); opacity: 1; } }
@keyframes endShake { 0%, 100% { transform: none; } 15% { transform: translate(-12px, 7px); } 35% { transform: translate(10px, -6px); } 55% { transform: translate(-7px, 4px); } 75% { transform: translate(4px, -2px); } }
@keyframes endSpin { to { transform: rotate(360deg); } }
@keyframes endFade { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }`;

let root = null, raf = 0, timers = [];
const later = (ms, f) => timers.push(setTimeout(f, ms));

// fireworks on a see-through canvas over the town: rockets rise with a whistle and burst into rings of sparks that fall
// and fade (some crackle), for secs seconds, then the last sparks die out
function fireworks(cv, secs) { const g = cv.getContext('2d'), dpr = Math.min(1.5, devicePixelRatio || 1), W = cv.width = Math.round(innerWidth * dpr), H = cv.height = Math.round(innerHeight * dpr);
  const COLS = [['#ff3a6a', '#ffd0dc'], ['#ffd24a', '#fff6c0'], ['#7dff3a', '#e0ffd0'], ['#3ad8ff', '#d0f6ff'], ['#c96aff', '#f0dcff'], ['#ff8a2a', '#ffe0c0']], rockets = [], sparks = [];
  let t = 0, next = 0, last = performance.now(), first = true;
  const step = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; if (!root || !cv.isConnected) return;
    if (t < secs && (next -= dt) <= 0) { next = first ? 0.05 : 0.2 + Math.random() * 0.3; const n = first ? 3 : 1; first = false; /* three at once to open the show */
      for (let i = 0; i < n; i++) rockets.push({ x: W * (0.12 + Math.random() * 0.76), y: H, vx: (Math.random() - 0.5) * W * 0.12, vy: -H * (1.05 + Math.random() * 0.4), fuse: 0.7 + Math.random() * 0.35, c: COLS[(Math.random() * COLS.length) | 0], crackle: Math.random() < 0.35 }); if (sfx.fwLaunch) sfx.fwLaunch(); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; /* the trails fade */
    for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.vy += H * 0.9 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.fuse -= dt; g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(r.x, r.y, 2.4 * dpr, 0, 6.283); g.fill();
      if (r.fuse > 0) continue; rockets.splice(i, 1); const N = 60 + ((Math.random() * 40) | 0), sp = H * (0.28 + Math.random() * 0.14), ring = Math.random() < 0.4;
      for (let k = 0; k < N; k++) { const a = k / N * 6.283 + Math.random() * 0.1, s = sp * (ring ? 0.92 + Math.random() * 0.08 : 0.25 + Math.random() * 0.75), L = 1 + Math.random() * 0.7; sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: L, max: L, c: k % 4 ? r.c[0] : r.c[1], crackle: r.crackle }); }
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(r.x, r.y, 26 * dpr, 0, 6.283); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; if (sfx.fwBang) sfx.fwBang(r.crackle); }
    const drag = Math.pow(0.12, dt); for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life -= dt; if (s.life <= 0) { sparks.splice(i, 1); continue; } s.vx *= drag; s.vy = s.vy * drag + H * 0.32 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      let a = Math.min(1, s.life / s.max * 1.6); if (s.crackle && s.life < s.max * 0.45) a *= Math.random() < 0.5 ? 1 : 0.1; g.globalAlpha = a; g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, 2.2 * dpr, 0, 6.283); g.fill(); }
    g.globalAlpha = 1; if (t < secs || rockets.length || sparks.length) raf = requestAnimationFrame(step); else g.clearRect(0, 0, W, H); };
  raf = requestAnimationFrame(step); }

// won: true (LEVEL BEATEN!), false (LEVEL LOST!), null (no card: endless). sub: the line under it; left out, it is the
// game's own last banner (read a moment later, so a banner set just after this call counts)
export function endCard(won, sub) { endClear(); if (won == null) return; camEvent('end', null, won ? 1 : 0); /* (the camera circles slowly: camfx) */
  if (!document.getElementById('endFxCss')) { const s = document.createElement('style'); s.id = 'endFxCss'; s.textContent = CSS; document.head.appendChild(s); }
  root = document.createElement('div'); root.id = 'endFx'; root.className = won ? 'win' : 'lost';
  root.innerHTML = (won ? '<canvas></canvas><div class="rays"></div>' : '<div class="vig"></div>') + '<div class="card"><div class="big">' + ((w) => '<span class="ol" aria-hidden="true">' + w + '</span><span class="fg">' + w + '</span>')(won ? 'LEVEL<br>BEATEN!' : 'LEVEL<br>LOST!') + '</div>' + (won ? '<div class="stars">★ ★ ★</div>' : '') + '<div class="sub"></div></div>';
  document.body.appendChild(root); document.body.classList.add('endOn'); if (!won) document.body.classList.add('endLost');
  const subEl = root.querySelector('.sub'), me = root; later(40, () => { if (root !== me) return; let t = sub; if (t == null) { const b = document.getElementById('taBanner'); t = b && b.style.opacity !== '0' ? b.textContent.trim() : ''; } subEl.textContent = t || ''; });
  if (won) { if (sfx.fanfare) sfx.fanfare(); fireworks(root.querySelector('canvas'), 3.4); }
  else { if (sfx.lose) sfx.lose(); later(380, () => sfx.boom && sfx.boom()); }
  later(won ? 3900 : 3400, () => { if (root !== me) return; root.classList.add('out'); document.body.classList.remove('endOn'); }); }
export function endClear() { camEvent('endclear'); for (const t of timers) clearTimeout(t); timers = []; cancelAnimationFrame(raf); if (root) root.remove(); root = null; document.body.classList.remove('endOn', 'endLost'); }
