/* The CINEMA: every opening cinematic in one place (main menu 🎬 CINEMA, or CAMERA & EFFECTS > CINEMATICS). Found ones show their
   title, game and whether they've been watched to the end, and play again from here; ones not yet seen are a silhouette and a "?".
   PLAY RANDOM, PLAY SELECTED, PLAY ALL DISCOVERED. A replay comes back here and never touches the startup shuffle bag; nothing here
   costs or pays coins, and nothing resets. The CINEMATICS settings sit underneath.
   Also: FIRST-TIME GAME INTRODUCTIONS (firstIntro), the one cinematic of a game played the first time it's opened from the menu. */
import { CINE, CINE_BY, CINE_GAME, cinePrefs, setCinePref, cineDiscovered, cineFirstDone } from './prefs.js';

const CSS = `#cineBox{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:#05020bcc;font:800 13px/1.25 system-ui,'Segoe UI',sans-serif;color:#e9ddff}
#cineBox .box{width:min(96vw,720px);max-height:90vh;max-height:90dvh;overflow:auto;background:#140a26f5;border:3px solid #c96aff;border-radius:18px;box-shadow:0 0 30px #c96aff55;padding:0 14px 14px;scrollbar-width:thin}
#cineBox .top{position:sticky;top:0;z-index:2;background:#140a26;padding:12px 0 8px;display:flex;align-items:center;gap:8px;box-shadow:0 8px 8px -8px #000}
#cineBox h2{margin:0;flex:1;font-size:18px;letter-spacing:1px;color:#7dff3a;text-shadow:0 0 10px #7dff3a66}#cineBox h3{margin:14px 0 6px;font-size:11px;letter-spacing:2px;color:#c96aff}
#cineBox button{font:900 12px system-ui,sans-serif;letter-spacing:.5px;border-radius:999px;border:2px solid #c96aff;background:#1c0e34;color:#e9ddff;padding:7px 12px;cursor:pointer;margin:0;min-width:0}
#cineBox button.go{background:#7dff3a;color:#120a1f;border-color:#d8ffc0}#cineBox button:disabled{opacity:.35;cursor:default}
#cineBox .prog{display:flex;align-items:center;gap:10px;margin:2px 0 8px;color:#ffd24a;letter-spacing:1px}#cineBox .bar{flex:1;height:8px;border-radius:9px;background:#2a1450;overflow:hidden}#cineBox .bar i{display:block;height:100%;background:linear-gradient(90deg,#7dff3a,#ffd24a)}
#cineBox .acts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
#cineBox .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
#cineBox .card{position:relative;border-radius:12px;overflow:hidden;border:2px solid #3a2060;background:#1a0f2e;cursor:pointer;text-align:left;padding:0}
#cineBox .card.sel{border-color:#7dff3a;box-shadow:0 0 12px #7dff3a88}
#cineBox .th{height:78px;display:grid;place-items:center;font-size:30px;position:relative;background:var(--g)}#cineBox .th .n{position:absolute;left:7px;top:5px;font-size:11px;color:#fff;text-shadow:0 1px 3px #000}#cineBox .th .v{position:absolute;right:7px;bottom:4px;font-size:20px}
#cineBox .card.unk .th{background:#120a20;color:#3a2a5a;font-size:40px}
#cineBox .meta{padding:6px 8px 8px;display:grid;gap:2px}#cineBox .meta b{font-size:12px;color:#fff;line-height:1.15}#cineBox .meta small{font-size:10px;color:#9d8cc0;font-weight:700}#cineBox .meta em{font-style:normal;font-size:10px;color:#7dff3a}
#cineBox .card .play{position:absolute;right:6px;top:6px;padding:4px 9px;font-size:11px;background:#7dff3a;color:#120a1f;border-color:#d8ffc0}
#cineBox .row{display:grid;grid-template-columns:1fr auto;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #2a1450}#cineBox .row small{display:block;font-weight:600;font-size:10px;color:#9d8cc0}
#cineBox input[type=checkbox]{appearance:none;width:34px;height:19px;border-radius:99px;background:#2a1450;border:2px solid #6a4a9a;position:relative;flex:none;margin:0;cursor:pointer}
#cineBox input[type=checkbox]::after{content:'';position:absolute;top:2px;left:2px;width:11px;height:11px;border-radius:50%;background:#9d8cc0;transition:left .15s}
#cineBox input[type=checkbox]:checked{background:#3f9a1f;border-color:#7dff3a}#cineBox input[type=checkbox]:checked::after{left:17px;background:#d8ffc0}
#cineBox select{font:800 12px system-ui,sans-serif;background:#1c0e34;color:#e9ddff;border:2px solid #c96aff;border-radius:10px;padding:5px 8px;max-width:52vw}
#cineBox .seg{display:flex;gap:4px}#cineBox .seg button{padding:5px 9px;font-size:11px}#cineBox .seg button.on{background:#c96aff;color:#120a1f}`;
const GRAD = { ta: 'linear-gradient(160deg,#3a2a6a,#8a5a7a 55%,#2a3a2a)', ar: 'linear-gradient(160deg,#4a2a5a,#d07a5a 55%,#2a2a2a)', bl: 'linear-gradient(160deg,#0c0a24,#3a1658 60%,#0a100a)', hh: 'linear-gradient(160deg,#2a4a2a,#7aa85a 55%,#1a1a1a)', bu: 'linear-gradient(160deg,#0a0e24,#2a5a7a 55%,#7dffb0)', kj: 'linear-gradient(160deg,#3a1a1a,#ff8a3a 55%,#2a3a5a)' };
const VEH = { twister: '🌪️', plane: '✈️', heli: '🚁', blob: '🫧', zombie: '🧟', saucer: '🛸', walker: '🦿', kaiju: '🦖' };
let css = false;
const play = (id, done, o = {}) => import('./director.js').then((m) => m.playCinematic(id, { mode: o.mode || 'gallery', onDone: done, duckAfter: o.duckAfter }));
const menuScene = (on) => { try { const s = window.__menu && window.__menu.scene; if (s && s.pause) s.pause(!on); } catch { /* none */ } };

export function openCinema() { if (document.getElementById('cineBox')) return;
  if (!css) { css = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.id = 'cineBox'; const box = document.createElement('div'); box.className = 'box'; root.appendChild(box); document.body.appendChild(root);
  const stop = (e) => e.stopPropagation(); for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend', 'wheel', 'keydown']) root.addEventListener(ev, stop);
  let sel = null; const close = () => { root.remove(); removeEventListener('oo-cine', draw); };
  /* a replay (or a run of them): the gallery steps aside, the menu's own scene rests, then both come back */
  const run = (ids) => { if (!ids.length) return; root.style.display = 'none'; menuScene(false); let i = 0;
    const next = (r) => { if (r && r.how !== 'end') i = ids.length; if (i >= ids.length) { root.style.display = ''; menuScene(true); draw(); return; } play(ids[i++], next).catch((e) => { console.error(e); i = ids.length; next(); }); }; next(); };
  function draw() { const S = cinePrefs(), found = CINE.filter((c) => S.seen[c.id]), n = found.length; if (sel && !S.seen[sel]) sel = null;
    box.innerHTML = '<div class="top"><h2>🎬 CINEMA</h2><button class="go" data-a="done">DONE</button></div>'
      + '<div class="prog">CINEMATICS DISCOVERED ' + n + ' / ' + CINE.length + '<div class="bar"><i style="width:' + Math.round(n / CINE.length * 100) + '%"></i></div>' + CINE.filter((c) => S.watched[c.id]).length + ' 🎬</div>'
      + '<div class="acts"><button data-a="rnd"' + (n ? '' : ' disabled') + '>🎲 PLAY RANDOM</button><button data-a="sel"' + (sel ? '' : ' disabled') + '>▶ PLAY SELECTED</button><button data-a="all"' + (n ? '' : ' disabled') + '>▶▶ PLAY ALL DISCOVERED</button></div>'
      + (n ? '' : '<p style="margin:0 0 10px;color:#9d8cc0">A new one plays each time the game starts. Watch them here once you have seen them.</p>')
      + '<div class="grid">' + CINE.map((c) => { const k = !!S.seen[c.id], g = CINE_GAME[c.game]; return k
        ? '<div class="card' + (sel === c.id ? ' sel' : '') + '" data-id="' + c.id + '"><div class="th" style="--g:' + GRAD[c.game] + '"><span class="n">#' + String(c.n).padStart(2, '0') + '</span>' + g[1] + '<span class="v">' + (VEH[c.vehicle] || '') + '</span></div><button class="play" data-p="' + c.id + '" aria-label="Play ' + c.name + '">▶</button><div class="meta"><b>' + c.name + '</b><small>' + g[2] + ' · ' + c.dur + ' s</small>' + (S.watched[c.id] ? '<em>✓ WATCHED</em>' : '<small>Seen, not watched to the end</small>') + '</div></div>'
        : '<div class="card unk"><div class="th"><span class="n">#' + String(c.n).padStart(2, '0') + '</span>?</div><div class="meta"><b>???</b><small>Not discovered yet</small></div></div>'; }).join('') + '</div>'
      + '<h3>CINEMATICS</h3>'
      + row('open', 'Opening cinematics', 'one plays each time the game starts') + row('first', 'First-time game introductions', 'the first time you open each game, one of its cinematics')
      + row('rand', 'Randomize introductions', 'off: always play the one you pick below') + (S.rand ? '' : '<div class="row"><span>Your opening<small>played every time</small></span><select data-k="pick">' + CINE.map((c) => '<option value="' + c.id + '"' + (S.pick === c.id ? ' selected' : '') + (S.seen[c.id] ? '' : ' disabled') + '>' + (S.seen[c.id] ? c.name : '#' + c.n + ' ???') + '</option>').join('') + '</select></div>')
      + row('avoid', 'Avoid repeats', 'all nineteen once before any comes round again')
      + '<div class="row"><span>Reduced cinematic motion<small>no shakes or wobbles; AUTO follows Reduced motion in CAMERA &amp; EFFECTS</small></span><div class="seg">' + [[null, 'AUTO'], [true, 'ON'], [false, 'OFF']].map(([v, l]) => '<button data-rm="' + v + '" class="' + (S.reduced === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';
    function row(k, l, s) { return '<div class="row"><span>' + l + '<small>' + s + '</small></span><input type="checkbox" data-k="' + k + '"' + (S[k] ? ' checked' : '') + '></div>'; }
    box.querySelector('[data-a=done]').onclick = close;
    box.querySelector('[data-a=rnd]').onclick = () => run([found[(Math.random() * n) | 0].id]);
    box.querySelector('[data-a=sel]').onclick = () => sel && run([sel]);
    box.querySelector('[data-a=all]').onclick = () => run(found.map((c) => c.id));
    for (const c of box.querySelectorAll('.card[data-id]')) c.onclick = () => { sel = c.dataset.id; draw(); };
    for (const b of box.querySelectorAll('[data-p]')) b.onclick = (e) => { e.stopPropagation(); run([b.dataset.p]); };
    for (const i of box.querySelectorAll('input[data-k]')) i.onchange = () => { setCinePref(i.dataset.k, i.checked); if (i.dataset.k === 'rand' && !i.checked && !cinePrefs().pick) { const f = CINE.find((c) => cinePrefs().seen[c.id]); if (f) setCinePref('pick', f.id); } draw(); };
    const sp = box.querySelector('select[data-k=pick]'); if (sp) sp.onchange = () => setCinePref('pick', sp.value);
    for (const b of box.querySelectorAll('[data-rm]')) b.onclick = () => { setCinePref('reduced', b.dataset.rm === 'null' ? null : b.dataset.rm === 'true'); draw(); };
  }
  addEventListener('oo-cine', draw); draw(); void cineDiscovered;
}

/* FIRST-TIME GAME INTRODUCTIONS: going into a game from the menu for the first time (when switched on), one of that game's cinematics
   plays first: for Zombie Air Raid and Beam 'Em Up, one with the vehicle you fly. Done or skipped, it never plays for that game again.
   If this launch's opening was already that game's, it counts. Returns true when it has taken over the trip (it goes on afterwards) */
const PAGE_GAME = Object.fromEntries(Object.entries(CINE_GAME).map(([g, [p]]) => [p, g]));
export function firstIntro(href) {
  const S = cinePrefs(), page = String(href).split('?')[0].split('/').pop(), game = PAGE_GAME[page]; if (!S.first || !game || S.firstDone[game]) return false;
  let opened = null; try { opened = sessionStorage.getItem('oo_cine_open_game'); } catch { /* none */ }
  if (opened === game) { cineFirstDone(game); return false; }
  let pool = CINE.filter((c) => c.game === game); const ls = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  if (game === 'ar') { const v = ls('ar_craft') === 'heli' ? 'heli' : 'plane'; pool = pool.filter((c) => c.vehicle === v); }
  if (game === 'bu') { const v = ls('bu_craft') === 'walker' ? 'walker' : 'saucer'; pool = pool.filter((c) => c.vehicle === v); }
  const fresh = pool.filter((c) => !S.seen[c.id]), from = fresh.length ? fresh : pool, id = from[(Math.random() * from.length) | 0].id;
  menuScene(false); play(id, () => { cineFirstDone(game); location.href = href; }, { mode: 'first', duckAfter: null }).catch((e) => { console.error(e); cineFirstDone(game); location.href = href; });
  return true; }
export { CINE_BY };
