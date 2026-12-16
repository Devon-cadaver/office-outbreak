/* The cinematic director: plays one of the opening cinematics (src/cine/sc_*.js) on its own canvas over the menu, then the
   logo, then hands back. One timeline per cinematic, on its own clock: frames add their (capped) time, so a slow phone, a 120 Hz
   screen or a tab switched away and back all keep the same timing and never jump ahead. Events fire as the clock passes them (none
   are lost on a slow frame), the camera follows the cinematic's shot list (cuts between shots, moves within them), and the music
   runs off the same clock (sound.js). Only the chosen cinematic is built; skipping, the end, an error, a lost graphics context or a
   watchdog all go through one cleanup that takes everything down again (finish), safe to call any number of times.

   playCinematic(id, { mode: 'startup' | 'first' | 'gallery', hold, onHandoff, onDone }): hold builds it and shows its first frame, still,
   until start() (the menu's TAP TO PLAY); onHandoff runs just before the cinematic's layer is removed (the menu puts its own logo
   in place underneath, so the hand-over is seamless); onDone({ id, how: 'end' | 'skip' | 'error' }) afterwards. */
import * as THREE from 'three';
import { makeKit, V, ease, clamp } from './kit.js';
import { cineSound } from './sound.js';
import { CINE_BY, cineBegin, cineWatched, cineReduced } from './prefs.js';
import { setMenuQuiet, setMusicDuck, isRadioPaused, toggleRadioPause, setSfxTrim } from '../audio.js';
/* (Dec 14 and 15 2026, Sean: "the sounds could be a little lower"; "the songs don't match the sound effects. The sound effects are too loud") every effect in a film, its own and the games', plays at this share of full while the film runs */
const FILM_SFX = 0.5;
import { reducedMotion } from '../camfx/settings.js';
import { isLite } from '../lite.js';
import { createPost } from '../camfx/post.js';

/* each film's music: a song from the radio (the file in public/music). The radio itself is put on that song, from its very start, as
   the film begins, and plays on afterwards: into the menu, or the game, with no break (Dec 14 2026, Sean). A film can name its own
   (show.song: 'file') */
const SONG = { lastflight: 'napalm-requiem', science: 'the-whole-damn-world', wall: 'napalm-requiem', pieces: 'beam-beam-baby', leader: 'little-green-man-at-the-rodeo', cow: 'little-green-man-at-the-rodeo', fight: 'tatsumaki-justice', forecast: 'tornado-alley', chasers: 'what-a-beautiful-disaster', moving: 'twister-vs-army' };
const LOAD = { ta: () => import('./sc_tornado.js'), ar: () => import('./sc_air.js'), bl: () => import('./sc_blob.js'), hh: () => import('./sc_havoc.js'), bu: () => import('./sc_beam.js'), kj: () => import('./sc_kaiju.js') };
const CSS = `#cine{position:fixed;inset:0;z-index:60;background:#05020b;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer}
#cine canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#cine .lb{position:absolute;left:0;right:0;height:0;background:#000;z-index:3;transition:height .7s cubic-bezier(.4,0,.2,1)}#cine .lb.t{top:0}#cine .lb.b{bottom:0}#cine.on .lb{height:min(9vh,11vw)}
#cine .ts{position:absolute;left:0;right:0;height:30%;z-index:1;pointer-events:none;backdrop-filter:blur(2.4px);-webkit-backdrop-filter:blur(2.4px)}#cine .ts.t{top:0;-webkit-mask-image:linear-gradient(#000 20%,transparent);mask-image:linear-gradient(#000 20%,transparent)}#cine .ts.b{bottom:0;-webkit-mask-image:linear-gradient(transparent,#000 80%);mask-image:linear-gradient(transparent,#000 80%)}
#cine .vg{position:absolute;inset:0;z-index:2;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,transparent 55%,#0008 100%)}
#cine .fl{position:absolute;inset:0;z-index:4;background:#fff;opacity:0;pointer-events:none}
#cine .ttl{position:absolute;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(min(9vh,11vw) + 10px);z-index:5;font:900 clamp(11px,2.2vw,15px)/1.2 system-ui,'Segoe UI',sans-serif;letter-spacing:2px;color:#f1ecfb;text-shadow:0 2px 6px #000;opacity:0;transition:opacity .6s}#cine .ttl small{display:block;font-size:.75em;color:#c9a6ff;letter-spacing:3px}#cine .ttl.on{opacity:1}
#cine .skip{position:absolute;right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(min(9vh,11vw) + 10px);z-index:5;font:800 11px system-ui,sans-serif;letter-spacing:2px;color:#ffffffaa;text-shadow:0 1px 4px #000;opacity:0;transition:opacity .8s}#cine .skip.on{opacity:1}
#cine .logo{position:absolute;left:50%;top:calc(7vh + env(safe-area-inset-top,0px));width:var(--logoW,min(92vw,78vh,580px));height:auto;z-index:6;opacity:0;transform:translateX(-50%);filter:drop-shadow(0 10px 16px #000b);pointer-events:none}
#cine.out{transition:opacity .45s;opacity:0}
#cine .sub{position:absolute;left:6%;right:6%;bottom:calc(min(9vh,11vw) + 30px);z-index:5;text-align:center;font:900 clamp(15px,3.2vw,26px)/1.25 system-ui,'Segoe UI',sans-serif;letter-spacing:1px;color:#fff;text-shadow:0 2px 0 #000,0 0 6px #000,0 0 12px #000;opacity:0;transition:opacity .2s;pointer-events:none}#cine .sub.on{opacity:1}
#cine .logo.slam{animation:cl-slam 1.1s both}@keyframes cl-slam{0%{opacity:0;transform:translateX(-50%) scale(.05)}22%{opacity:1;transform:translateX(-50%) scale(.82) rotate(-4deg)}34%{transform:translateX(-50%) scale(.76) rotate(-5deg)}62%{transform:translateX(-50%) scale(1.16) rotate(2deg)}80%{transform:translateX(-50%) scale(.95)}100%{opacity:1;transform:translateX(-50%) scale(1)}}
#cine .logo.spin{animation:cl-spin 1.4s both}@keyframes cl-spin{0%{opacity:0;transform:translateX(-50%) scale(0) rotate(-900deg)}55%{opacity:1;transform:translateX(-50%) scale(1.2) rotate(15deg)}75%{transform:translateX(-50%) scale(.94) rotate(-4deg)}100%{opacity:1;transform:translateX(-50%) scale(1) rotate(0)}}
#cine .logo.drop{animation:cl-drop 1.3s both}@keyframes cl-drop{0%{opacity:1;transform:translateX(-50%) translateY(-90vh) scaleY(1.25)}48%{transform:translateX(-50%) translateY(0) scale(1.08,.8)}62%{transform:translateX(-50%) translateY(-6vh) scale(.95,1.06)}78%{transform:translateX(-50%) translateY(0) scale(1.04,.94)}100%{opacity:1;transform:translateX(-50%) scale(1)}}
#cine .logo.flip{animation:cl-flip 2.2s both}@keyframes cl-flip{0%{opacity:0;transform:translateX(-50%) scale(.3) rotate(180deg)}18%{opacity:1;transform:translateX(-50%) scale(1.08) rotate(180deg)}26%,52%{transform:translateX(-50%) scale(1) rotate(180deg)}58%{transform:translateX(-50%) scale(.9) rotate(200deg)}80%{transform:translateX(-50%) scale(1.1) rotate(-10deg)}100%{opacity:1;transform:translateX(-50%) scale(1) rotate(0)}}
#cine .logo.rise{animation:cl-rise 1.6s both}@keyframes cl-rise{0%{opacity:0;transform:translateX(-50%) translateY(55vh) scale(.7)}40%{opacity:1}60%{transform:translateX(-50%) translateY(-3vh) scale(1.1,.94) rotate(2deg)}76%{transform:translateX(-50%) translateY(1vh) scale(.97,1.04) rotate(-1deg)}100%{opacity:1;transform:translateX(-50%) scale(1)}}
#cine .logo.beam{animation:cl-beam 1.6s both}@keyframes cl-beam{0%{opacity:0;transform:translateX(-50%) translateY(-20vh) scale(.6);filter:drop-shadow(0 0 30px #7df0ff) brightness(3)}20%{opacity:.4}30%{opacity:.9}35%{opacity:.5}60%{opacity:1;transform:translateX(-50%) translateY(1vh) scale(1.06);filter:drop-shadow(0 0 24px #7df0ff) brightness(1.6)}100%{opacity:1;transform:translateX(-50%) scale(1);filter:drop-shadow(0 10px 16px #000b)}}
#cine .logo.ticket{animation:cl-ticket 2s both;background:#fffbe8;padding:3% 5%;border-radius:4px;box-shadow:0 8px 0 #0004}@keyframes cl-ticket{0%{opacity:1;transform:translateX(-50%) translateY(70vh) rotate(-8deg) scale(.55)}40%{transform:translateX(-50%) translateY(18vh) rotate(-6deg) scale(.55);background:#fffbe8;box-shadow:0 8px 0 #0004}62%{transform:translateX(-50%) translateY(0) rotate(4deg) scale(1.12);background:#fffbe800;box-shadow:0 8px 0 #0000}80%{transform:translateX(-50%) scale(.96) rotate(-1deg)}100%{opacity:1;transform:translateX(-50%) scale(1);background:#fffbe800;box-shadow:none}}
#cine .logo.stomp{animation:cl-stomp 1.2s both}@keyframes cl-stomp{0%{opacity:0;transform:translateX(-50%) scale(3) rotate(6deg)}30%{opacity:1;transform:translateX(-50%) scale(.92,1.1)}40%{transform:translateX(-50%) scale(1.12,.86) translateY(1vh)}55%{transform:translateX(-50%) translateX(-1.5%) scale(1)}65%{transform:translateX(-50%) translateX(1.5%)}75%{transform:translateX(-50%) translateX(-.8%)}100%{opacity:1;transform:translateX(-50%) scale(1)}}
#cine .logo.goo{animation:cl-goo 1.6s both}@keyframes cl-goo{0%{opacity:0;transform:translateX(-50%) scale(.2,1.6)}25%{opacity:1;transform:translateX(-50%) scale(1.3,.6)}45%{transform:translateX(-50%) scale(.85,1.2)}62%{transform:translateX(-50%) scale(1.12,.9)}80%{transform:translateX(-50%) scale(.97,1.03)}100%{opacity:1;transform:translateX(-50%) scale(1)}}
@media (prefers-reduced-motion:reduce){#cine .logo{animation-duration:.01s!important}}
#cine.rm .logo{animation:cl-fade .7s both!important}@keyframes cl-fade{0%{opacity:0;transform:translateX(-50%) scale(.96)}100%{opacity:1;transform:translateX(-50%) scale(1)}}`;
let cssOn = false, current = null;
export const cinePlaying = () => current;

export function playCinematic(id, o = {}) {
  if (current) current.finish('skip'); /* never two at once */
  const meta = CINE_BY[id]; if (!meta) { setTimeout(() => o.onDone && o.onDone({ id, how: 'error' }), 0); return null; }
  if (!cssOn) { cssOn = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const rm = cineReduced(reducedMotion()), lite = isLite();
  const root = document.createElement('div'); root.id = 'cine'; if (rm) root.classList.add('rm');
  root.innerHTML = '<canvas></canvas>' + (lite ? '' : '<div class="ts t"></div><div class="ts b"></div>') + '<div class="vg"></div><div class="lb t"></div><div class="lb b"></div><div class="fl"></div><div class="ttl"><small>#' + String(meta.n).padStart(2, '0') + ' · ' + (meta.vehicle || '').toUpperCase() + '</small>' + meta.name.toUpperCase() + '</div><div class="sub"></div><div class="skip">TAP TO SKIP ▸</div><img class="logo" src="./logo.png" alt="My Little Disaster">';
  document.body.appendChild(root); if (o.hold) root.style.zIndex = '2'; /* waiting for the tap: under the menu's TAP TO PLAY */
  const canvas = root.querySelector('canvas'), flEl = root.querySelector('.fl'), logoEl = root.querySelector('.logo'), ttl = root.querySelector('.ttl'), skipEl = root.querySelector('.skip'), subEl = root.querySelector('.sub'); let post = null, subOn = null, tvOn = null, tvEl = null;
  /* a film can show a stretch of itself as a live TV news picture (show.tv: [[at, seconds, caption]...]): scan lines, dark corners, a LIVE mark, the channel, and the caption in a news strap along the bottom (Dec 15 2026, The Forecast) */
  const tvHtml = (cap) => '<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.17) 0 1px,transparent 1px 3px);box-shadow:inset 0 0 18vmin rgba(0,0,0,.6)"></div>'
    + '<div style="position:absolute;left:4vmin;top:12%;background:#d8201a;color:#fff;font:900 3vmin system-ui,sans-serif;padding:.6vmin 1.6vmin;border-radius:.6vmin;letter-spacing:.1em">\u25CF LIVE</div>'
    + '<div style="position:absolute;right:4vmin;top:12%;color:#fff;font:900 3vmin system-ui,sans-serif;text-shadow:0 .3vmin .6vmin #000;letter-spacing:.06em">MLD NEWS 6</div>'
    + '<div style="position:absolute;left:4vmin;right:4vmin;bottom:14%;display:flex;align-items:stretch;font:900 4.2vmin system-ui,sans-serif;box-shadow:0 .5vmin 1.5vmin rgba(0,0,0,.5)"><div style="background:#1f4fb8;color:#fff;padding:1.2vmin 2vmin;letter-spacing:.06em">WEATHER</div><div style="flex:1;background:#f4f4f0;color:#16161c;padding:1.2vmin 2vmin;white-space:nowrap;overflow:hidden">' + cap + '</div></div>'
    + '<div style="position:absolute;left:4vmin;right:4vmin;bottom:10%;background:#16161c;color:#f2c430;font:800 2.5vmin system-ui,sans-serif;padding:.6vmin 2vmin;white-space:nowrap;overflow:hidden">SUNNY ALL WEEK \u2022 NOTHING TO WORRY ABOUT \u2022 A PERFECT DAY TO BE OUTSIDE \u2022 TRAFFIC: NORMAL</div>';
  let songSrc = null, radioWasPaused = false, renderer = null, done = false, phase = 'load', t = 0, last = 0, raf = 0, paused = false, started = !o.hold, startedAt = 0, kit = null, show = null, snd = null, evI = 0, flashV = 0, logoOn = false, signed = false, armAt = 1e12, padHeld = true, swallowUntil = 0;
  const stats = { frames: 0, ms: 0, worst: 0, slow: 0, buildMs: 0 }; /* frame times while it plays (the tests read them) */
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 600), scene = new THREE.Scene(), P = V(), L = V(), P1 = V(), L1 = V();
  const flash = (v) => { flashV = Math.max(flashV, rm ? Math.min(v, 0.25) : v); };
  const ctl = { id, get phase() { return phase; }, get t() { return t; }, get scene() { return scene; }, get renderer() { return renderer; }, get kit() { return kit; }, start, skip: () => finish('skip'), finish, pause: (on) => { paused = !!on; last = performance.now(); }, get sound() { return snd; }, stats };
  current = ctl;

  /* ---------- input: tap, click, Space, Enter, Esc, a controller button. The tap that started it (or opened the gallery) doesn't count ---------- */
  const isSkipKey = (e) => e.key === ' ' || e.key === 'Enter' || e.key === 'Escape' || e.key === 'Spacebar';
  const onDown = (e) => { if (done) return; if (e.type === 'keydown' && !isSkipKey(e)) return; if (!started) return; /* (still waiting: the menu's own TAP TO PLAY has it) */ e.preventDefault(); e.stopPropagation(); if (performance.now() < armAt) return; finish('skip'); };
  const swallow = (e) => { if (performance.now() < swallowUntil || (!done && started)) { e.preventDefault(); e.stopPropagation(); } }; /* a skip must not also press the menu button under the finger */
  const onVis = () => { paused = document.hidden; last = performance.now(); }; /* (the song is the radio: it plays on while away, as the radio does) */
  const onLost = (e) => { e.preventDefault(); console.warn('cinematic: the graphics context was lost, going to the menu'); finish('error'); };
  addEventListener('pointerdown', onDown, true); addEventListener('keydown', onDown, true); for (const ev of ['click', 'pointerup', 'touchend', 'mousedown', 'touchstart']) addEventListener(ev, swallow, true); document.addEventListener('visibilitychange', onVis); canvas.addEventListener('webglcontextlost', onLost);

  function build(mod) { const b0 = performance.now();
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1 : 1.5)); renderer.debug.checkShaderErrors = false;
    snd = cineSound(); kit = makeKit(scene, cam, { reduced: rm, snd, flash, renderer }); const fn = mod.default && mod.default[id]; if (!fn) throw new Error('cinematic ' + id + ' is missing from its file');
    show = fn(kit); show.ev = (show.ev || []).slice().sort((a, b) => a[0] - b[0]); show.dur = show.dur || meta.dur; resize(true); place(0); renderer.compile(scene, cam); kit.tick(0, 0); if (show.update) show.update(0, 0); place(0);
    if (show.post === 'horror') try { post = createPost(renderer); } catch (e) { console.warn('cinematic: no camera effects, drawing plain', e); post = null; } /* the film's own look: Camera & Effects' HORROR */
    draw(0);
    stats.buildMs = performance.now() - b0; phase = 'ready'; if (o.onReady) try { o.onReady(ctl); } catch (e) { console.error(e); } if (started) begin(); }
  function begin() { phase = 'play'; root.style.zIndex = ''; startedAt = performance.now(); last = startedAt; armAt = startedAt + 450; root.classList.add('on'); setMenuQuiet(false);
    setSfxTrim(FILM_SFX);
    if (!snd.on) { try { snd.stop(); } catch { /* none */ } snd = cineSound(); kit.snd = snd; } /* (the sound could only start at the tap) */
    cineBegin(id, o.mode === 'startup'); if (o.mode === 'startup') try { sessionStorage.setItem('oo_cine_open_game', meta.game); } catch { /* none */ } /* (a first-time introduction for this game isn't needed now) */ songSrc = [].concat(show.song || SONG[id] || [])[0] || null;
    if (songSrc) { try { radioWasPaused = isRadioPaused(); } catch { radioWasPaused = false; } snd.song('music/' + songSrc + '.mp3'); setMusicDuck(1); } /* the radio goes onto the film's song, from its start, at a round's volume */
    else { setMusicDuck(0); if (show.music) snd.music(show.music[0], 0, show.music[1] || (show.logo ? show.logo.at : show.dur)); }
    setTimeout(() => !done && ttl.classList.add('on'), 400); setTimeout(() => !done && ttl.classList.remove('on'), 3600); setTimeout(() => !done && skipEl.classList.add('on'), 1200); }
  function start() { if (done || started) return; started = true; if (phase === 'ready') begin(); }

  /* ---------- the camera: the shot list ---------- */
  function shotAt(tt) { const S = show.shots || []; let s = S[0]; for (const x of S) if (x.at <= tt) s = x; return s; }
  function place(tt) { const s = shotAt(tt); if (!s) return; const i = show.shots.indexOf(s), nx = show.shots[i + 1], to = s.to ?? (nx ? nx.at : show.dur), k = (s.e ? ease[s.e] || s.e : ease.io)(clamp((tt - s.at) / Math.max(0.001, to - s.at)));
    if (s.pos) P.copy(s.pos(tt, k)); else { P.set(...s.p0); P1.set(...(s.p1 || s.p0)); P.lerp(P1, k); }
    if (s.look) L.copy(s.look(tt, k)); else { L.set(...s.l0); L1.set(...(s.l1 || s.l0)); L.lerp(L1, k); }
    const hand = rm ? 0 : s.hand ?? 0.025; if (hand) { P.x += Math.sin(tt * 1.3) * hand + Math.sin(tt * 2.9) * hand * 0.4; P.y += Math.sin(tt * 1.7 + 1) * hand * 0.8; }
    if (kit.shakeV > 0) { const q = kit.shakeV * kit.shakeV * 0.35; P.x += (Math.random() - 0.5) * q; P.y += (Math.random() - 0.5) * q; L.x += (Math.random() - 0.5) * q * 0.5; }
    cam.position.copy(P); cam.up.set(0, 1, 0); cam.lookAt(L); if (s.roll) cam.rotateZ(rm ? s.roll * 0.3 : s.roll);
    const fov = (s.fov0 || 40) + ((s.fov1 || s.fov0 || 40) - (s.fov0 || 40)) * k, a = cam.aspect, want = a < 1.6 ? 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.6 / a) * 180 / Math.PI : fov; /* a tall screen sees as much across as a wide one */
    cam.fov = Math.min(95, fov + (want - fov) * 0.8); cam.updateProjectionMatrix(); }
  function resize(force) { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, pr = renderer.getPixelRatio(); if (force || canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) { renderer.setSize(w, h, false); cam.aspect = w / Math.max(1, h); return true; } return false; }

  /* ---------- once a frame ---------- */
  function frame(now) {
    raf = requestAnimationFrame(frame); if (done) return;
    try {
      if (phase === 'load' || phase === 'ready') { if (phase === 'ready' && resize()) { place(0); draw(0); } return; } /* (waiting for the tap: drawn again only if the screen changes size) */
      if (paused) { last = now; return; }
      const raw = now - last; stats.frames++; stats.ms += raw; if (raw > stats.worst && stats.frames > 3) stats.worst = raw; if (raw > 50) stats.slow++; let dt = Math.min(0.05, Math.max(0, raw / 1000)); last = now; if (o.fixedDt) dt = o.fixedDt; t += dt; kit.t = t;
      pollPad();
      while (evI < show.ev.length && show.ev[evI][0] <= t) { const e = show.ev[evI++]; try { e[1](t); } catch (err) { console.error('cinematic ' + id + ' event at ' + e[0] + 's failed', err); } }
      kit.shakeV = Math.max(0, kit.shakeV - dt * 2.2); kit.tick(dt, t); if (show.update) show.update(t, dt); snd.tick(t);
      if (show.logo && !logoOn && t >= show.logo.at) { logoOn = true; phase = 'logo'; logoEl.classList.add(show.logo.style || 'slam'); if (!songSrc) snd.stopMusic(0.5); }
      if (logoOn && !signed && t >= show.logo.at + (show.logo.sing ?? 0.45)) { signed = true; snd.signature(!songSrc); }
      flashV = Math.max(0, flashV - dt * 2.4); flEl.style.opacity = Math.min(0.85, flashV * 2.4);
      resize(); place(t); draw(dt);
      if (show.tv) { let s = null; for (const x of show.tv) if (t >= x[0] && t < x[0] + x[1]) s = x[2]; if (s !== tvOn) { tvOn = s; if (s && !tvEl) { tvEl = document.createElement('div'); tvEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1'; root.insertBefore(tvEl, canvas.nextSibling); } if (tvEl) { tvEl.style.display = s ? 'block' : 'none'; if (s) tvEl.innerHTML = tvHtml(s); } } }
      { let s = null; for (const x of show.subs || []) if (t >= x[0] && t < x[0] + x[1]) s = x[2]; if (s !== subOn) { subOn = s; if (s) subEl.textContent = s; subEl.classList.toggle('on', !!s); } } /* subtitles */
      if (t >= show.dur) { cineWatched(id); finish('end'); }
      else if (stats.ms > (show.dur * 8 + 30) * 1000) { console.warn('cinematic ' + id + ': ran far too long, going on'); finish('end'); } /* the watchdog: the time spent playing (not paused), for a device so slow the film crawls */
    } catch (err) { console.error('cinematic ' + id + ' failed', err); finish('error'); }
  }
  /* the picture: plain, or through the film's look (the HORROR preset of Camera & Effects: drained colour, grain, scratches and flicker,
     a heavy vignette, a little bloom and contact shading) */
  let fSeed = 0, fFlick = 0, fT = 0; const HORROR_ON = { grade: true, film: true, vig: true, bloom: true, ao: !lite, aoN: 4, aoS: 2, low: lite };
  function draw(dt) { if (!post) { renderer.render(scene, cam); return; } const U = post.U, g = post.GRADES.horror, k = 0.8; fT += dt;
    U.uSat.value = 1 + (g[0] - 1) * k; U.uCon.value = 1 + (g[1] - 1) * k; U.uTint.value.set(1 + (g[2][0] - 1) * k, 1 + (g[2][1] - 1) * k, 1 + (g[2][2] - 1) * k); U.uLift.value = g[3] * k;
    if (Math.random() < dt * 9) fSeed = Math.random(); fFlick += ((Math.random() - 0.5) * 0.1 - fFlick) * Math.min(1, dt * 12); U.uSeed.value = fSeed; U.uFlick.value = rm ? 0 : fFlick; U.uFilm.value = 0.6; U.uVig.value = 0.75 * 0.85 + 0.6 * 0.25;
    U.bloomK.value = 0.35 * 1.4; U.bloomT.value = 0.8; U.uTime.value = fT; U.aoK.value = 0.75 * 0.85; U.aoR.value = Math.max(2, Math.min(14, 0.32 / 20 * U.res.value.y)); U.aoRange.value = 0.24; U.miniK.value = 0;
    post.render(HORROR_ON, () => renderer.render(scene, cam), cam); }
  function pollPad() { let any = false; try { for (const p of (navigator.getGamepads ? navigator.getGamepads() : [])) if (p) for (const b of p.buttons) if (b.pressed) any = true; } catch { /* none */ } if (any && !padHeld && performance.now() > armAt) finish('skip'); padHeld = any; }

  /* ---------- the one way out ---------- */
  function finish(how = 'end') { if (done) return; if (how === 'skip' && logoOn) try { cineWatched(id); } catch (e) { console.error(e); } /* skipped once the logo is up: the film itself was seen to the end */ done = true; phase = 'done'; swallowUntil = performance.now() + 650; if (current === ctl) current = null;
    cancelAnimationFrame(raf); removeEventListener('pointerdown', onDown, true); removeEventListener('keydown', onDown, true); document.removeEventListener('visibilitychange', onVis); canvas.removeEventListener('webglcontextlost', onLost);
    setTimeout(() => { for (const ev of ['click', 'pointerup', 'touchend', 'mousedown', 'touchstart']) removeEventListener(ev, swallow, true); }, 700);
    try { if (snd) { snd.fade(0.15); setTimeout(() => { snd.stop(); setSfxTrim(1); }, 200); } else setSfxTrim(1); } catch (e) { console.warn(e); setSfxTrim(1); }
    try { if (o.onHandoff) o.onHandoff({ id, how }); } catch (e) { console.error(e); }
    const takeDown = () => { try { scene.traverse((m) => { if (m.geometry) m.geometry.dispose(); const ms = m.material ? [].concat(m.material) : []; for (const x of ms) { for (const k of Object.keys(x)) if (x[k] && x[k].isTexture) x[k].dispose(); x.dispose(); } }); if (scene.background && scene.background.isTexture) scene.background.dispose(); scene.clear(); } catch (e) { console.warn('cinematic cleanup', e); }
      try { if (post) post.dispose(); } catch { /* gone */ } try { if (renderer) { renderer.dispose(); renderer.forceContextLoss(); } } catch { /* already gone */ } root.remove(); kit = null; show = null; };
    if (how === 'end' && o.mode === 'gallery') { root.classList.add('out'); setTimeout(takeDown, 460); } else takeDown();
    setMenuQuiet(o.quietAfter !== false);
    /* the song plays on. Down to the menu's volume in a few small steps (not one jump); a radio that was paused before the film is paused again */
    if (songSrc && radioWasPaused) { try { if (!isRadioPaused()) toggleRadioPause(); } catch (e) { console.warn(e); } if (o.duckAfter !== null) setMusicDuck(o.duckAfter ?? 0.5); }
    else if (o.duckAfter !== null) { const to = o.duckAfter ?? 0.5; if (songSrc && to < 1 && to > 0) { for (let i = 1; i <= 5; i++) setTimeout(() => { if (!current) setMusicDuck(1 + (to - 1) * i / 5); }, i * 80); } else setMusicDuck(to); }
    try { if (o.onDone) o.onDone({ id, how }); } catch (e) { console.error(e); } }

  raf = requestAnimationFrame(frame);
  const loadTimer = setTimeout(() => { if (phase === 'load') { console.warn('cinematic ' + id + ': took too long to load'); finish('error'); } }, 10000);
  (LOAD[meta.game] || (() => Promise.reject(new Error('no films for ' + meta.game))))().then((mod) => { clearTimeout(loadTimer); if (!done) build(mod); }).catch((err) => { clearTimeout(loadTimer); console.error('cinematic ' + id + ' could not be built', err); finish('error'); });
  return ctl;
}
