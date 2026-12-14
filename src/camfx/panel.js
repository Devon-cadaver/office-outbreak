/* Camera & Cinematic Effects: the settings screen. Opened from every game's pause menu (the 🎥 CAMERA button beside GRAPHICS, lite.js)
   and the main menu. Presets at the top (MINIATURE is the default), then every setting on its own; any change by hand makes it CUSTOM.
   Everything saves as it changes and takes effect straight away behind the screen. */
import { camSettings, setCam, usePreset, resetCam, PRESETS, onCamSettings } from './settings.js';

const CSS = `.cfx{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:#05020bcc;font:800 13px/1.25 system-ui,sans-serif;color:#e9ddff}
.cfx .box{width:min(94vw,560px);max-height:88vh;max-height:88dvh;overflow:auto;background:#140a26f5;border:3px solid #c96aff;border-radius:18px;box-shadow:0 0 30px #c96aff55;padding:0 14px 14px}
.cfx .top{position:sticky;top:0;z-index:2;background:#140a26;padding:12px 0 8px;display:flex;align-items:center;gap:8px;box-shadow:0 8px 8px -8px #000}
.cfx h2{margin:0;flex:1;font-size:18px;letter-spacing:1px;color:#7dff3a;text-shadow:0 0 10px #7dff3a66}
.cfx button{font:900 12px system-ui,sans-serif;letter-spacing:.5px;border-radius:999px;border:2px solid #c96aff;background:#1c0e34;color:#e9ddff;padding:7px 12px;cursor:pointer;margin:0;min-width:0}
.cfx button.go{background:#7dff3a;color:#120a1f;border-color:#d8ffc0}
.cfx .pre{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px}.cfx .pre button.on{background:#7dff3a;color:#120a1f;border-color:#d8ffc0;box-shadow:0 0 10px #7dff3a88}
.cfx .pre button.cust{border-style:dashed;opacity:.7}.cfx .pre button.cust.on{opacity:1}
.cfx h3{margin:12px 0 4px;font-size:11px;letter-spacing:2px;color:#c96aff}
.cfx .row{display:grid;grid-template-columns:minmax(120px,1.1fr) 1.4fr;align-items:center;gap:8px;padding:5px 0;border-top:1px solid #2a1450}
.cfx .row label{display:flex;align-items:center;gap:7px;cursor:pointer}.cfx .row small{display:block;font-weight:600;font-size:10px;color:#9d8cc0}
.cfx input[type=checkbox]{appearance:none;width:34px;height:19px;border-radius:99px;background:#2a1450;border:2px solid #6a4a9a;position:relative;flex:none;margin:0;cursor:pointer}
.cfx input[type=checkbox]::after{content:'';position:absolute;top:2px;left:2px;width:11px;height:11px;border-radius:50%;background:#9d8cc0;transition:left .15s}
.cfx input[type=checkbox]:checked{background:#3f9a1f;border-color:#7dff3a}.cfx input[type=checkbox]:checked::after{left:17px;background:#d8ffc0}
.cfx input[type=range]{width:100%;accent-color:#7dff3a}.cfx input[type=range]:disabled{opacity:.3}
.cfx .seg{display:flex;gap:4px;flex-wrap:wrap}.cfx .seg button{padding:5px 9px;font-size:11px}.cfx .seg button.on{background:#c96aff;color:#120a1f}
.cfx .foot{display:flex;gap:8px;justify-content:space-between;margin-top:12px}`;
let css = false;
const SECTIONS = [
  ['MINIATURE MODE', [['mini', 'miniK', 'Miniature Mode', 'tilt-shift: the town as a tiny model'], [null, 'focusW', 'Sharp area', 'how much round you stays in focus']]],
  ['CAMERA', [[null, 'height', 'Camera height', 'lower and flatter, or higher and steeper', -1, 1], [null, 'zoomK', 'Zoom', 'closer or further than the game’s own', 0.6, 1.5], ['proj', null, 'Projection'],
    [null, 'smooth', 'Smoothing', 'how softly the camera follows'], [null, 'shake', 'Shake', 'every shake, 0 = none', 0, 2], ['dynZoom', null, 'Dynamic zoom', 'pulls back when the action grows'],
    ['director', null, 'Director', 'leans toward a big event for a moment'], ['dutch', null, 'Dutch angle', 'a brief tilt in huge moments'], ['slowmo', null, 'Slow motion', 'a moment of slow motion for the biggest blasts'], ['orbit', null, 'End-screen orbit', 'circles the town when a round ends']]],
  ['EFFECTS', [['ao', 'aoK', 'Diorama lighting', 'soft contact shadows'], ['bloom', 'bloomK', 'Bloom', 'glow round fire and bright lights'], ['flare', 'flareK', 'Lens flare', 'sunlight and bright blasts'],
    ['chroma', 'chromaK', 'Colour fringe', 'RGB split on big hits'], ['wave', 'waveK', 'Shockwaves', 'rings of distortion from blasts'], ['rblur', 'rblurK', 'Speed blur', 'when you move fast'],
    ['heat', 'heatK', 'Heat haze', 'shimmer over fires'], ['vig', 'vigK', 'Vignette', 'darker edges'], ['film', 'filmK', 'Vintage horror film', 'grain, scratches, flicker'], ['grade', 'gradeK', 'Colour grade']]],
  ['COMFORT AND SPEED', [['reduced', null, 'Reduced motion', 'no shakes, tilts, slow motion or distortion'], ['quality', null, 'Effects quality']]],
];
const SEGS = { proj: [['ortho', 'FLAT'], ['persp', '3D']], quality: [['auto', 'AUTO'], ['low', 'LOW'], ['high', 'HIGH']], grade: [['none', 'NONE'], ['mini', 'MINI'], ['cine', 'FILM'], ['horror', 'HORROR'], ['arcade', 'ARCADE']] };
export function openCamPanel() { if (document.querySelector('.cfx')) return;
  if (!css) { css = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.className = 'cfx'; const box = document.createElement('div'); box.className = 'box'; root.appendChild(box);
  const stop = (e) => e.stopPropagation(); for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend', 'wheel', 'keydown']) root.addEventListener(ev, stop);
  const draw = () => { const S = camSettings(); box.innerHTML = '';
    const top = document.createElement('div'); top.className = 'top'; top.innerHTML = '<h2>🎥 CAMERA &amp; EFFECTS</h2>'; const done = document.createElement('button'); done.className = 'go'; done.textContent = 'DONE'; done.onclick = close; top.appendChild(done); box.appendChild(top);
    const pre = document.createElement('div'); pre.className = 'pre'; for (const k in PRESETS) { const b = document.createElement('button'); b.textContent = PRESETS[k].icon + ' ' + PRESETS[k].label; if (S.preset === k) b.classList.add('on'); b.onclick = () => usePreset(k); pre.appendChild(b); }
    { const b = document.createElement('button'); b.className = 'cust' + (S.preset === 'custom' ? ' on' : ''); b.textContent = '🎛️ CUSTOM'; b.title = 'change anything below'; pre.appendChild(b); } box.appendChild(pre);
    for (const [title, rows] of SECTIONS) { const h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
      for (const [sw, sl, name, hint, lo = 0, hi = 1] of rows) { const row = document.createElement('div'); row.className = 'row'; const lab = document.createElement('label');
        if (sw && !SEGS[sw]) { const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!S[sw]; c.onchange = () => setCam(sw, c.checked); lab.appendChild(c); }
        const tx = document.createElement('span'); tx.innerHTML = name + (hint ? '<small>' + hint + '</small>' : ''); lab.appendChild(tx); row.appendChild(lab);
        const right = document.createElement('div');
        if (SEGS[sw]) { right.className = 'seg'; for (const [v, l] of SEGS[sw]) { const b = document.createElement('button'); b.textContent = l; if (S[sw] === v) b.classList.add('on'); b.onclick = () => setCam(sw, v); right.appendChild(b); } }
        if (sl) { if (sw === 'grade') { right.style.display = 'grid'; right.style.gap = '6px'; } const r = document.createElement('input'); r.type = 'range'; r.min = lo; r.max = hi; r.step = (hi - lo) / 100; r.value = S[sl]; r.disabled = !!sw && sw !== 'grade' && !S[sw]; if (sw === 'grade') r.disabled = S.grade === 'none';
          r.oninput = () => setCam(sl, +r.value); right.appendChild(r); }
        row.appendChild(right); box.appendChild(row); } }
    const foot = document.createElement('div'); foot.className = 'foot'; const rs = document.createElement('button'); rs.textContent = '↺ RESET CAMERA SETTINGS'; rs.onclick = () => resetCam(); const d2 = document.createElement('button'); d2.className = 'go'; d2.textContent = 'DONE'; d2.onclick = close; foot.append(rs); if (window.__cineOpen) { const cb = document.createElement('button'); cb.textContent = '🎬 CINEMATICS'; cb.onclick = () => { close(); window.__cineOpen(); }; foot.append(cb); } /* (the main menu only: the opening cinematics' settings and the CINEMA) */ foot.append(d2); box.appendChild(foot); };
  /* redraw on a change, but not while a slider is being dragged (it would lose the finger) */
  const off = onCamSettings(() => { const a = document.activeElement; if (a && a.type === 'range' && root.contains(a)) { const pre = box.querySelectorAll('.pre button'); pre.forEach((b) => b.classList.toggle('on', b.classList.contains('cust'))); return; } const y = box.scrollTop; draw(); box.scrollTop = y; });
  function close() { off(); root.remove(); }
  root.addEventListener('click', (e) => { if (e.target === root) close(); }); draw(); document.body.appendChild(root); }
