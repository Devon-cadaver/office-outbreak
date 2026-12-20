// Sound effects synthesized with WebAudio, and the radio station's songs.
import { liteNow, onLite } from './lite.js';
let ctx = null, master = null, musicSw = null, noiseBuf = null, muted = false, musicMuted = false;
/* (Dec 15 2026, Sean: effects are too loud against the songs in the opening films, and with a big horde) a game or a film can ask for its effects a little quieter for a while; 1 = as set */
let sfxTrim = 1, mixK = 1; const masterVol = () => (muted ? 0 : 0.9 * Math.min(sfxTrim, mixK));
/* (Dec 17 2026, Sean: with the music at full blast "the lasers are too loud, the buildings crashing are too loud, it's just a mess now") while a song is playing every effect sits under it (UNDER); with the music off or paused they are as loud as before. Checked twice a second */
const UNDER = 0.6; function mixTick() { let on = false; try { const st = songState(); on = !musicMuted && !!st && !st.paused && !st.muted; } catch { on = false; } const k = on ? UNDER : 1; if (k === mixK) return; mixK = k; if (master && master.gain.value > 0) master.gain.value = masterVol(); }
export function setSfxTrim(k = 1) { k = Math.max(0.2, Math.min(1, k)); if (Math.abs(k - sfxTrim) < 0.01) return; sfxTrim = k; if (master && master.gain.value > 0) master.gain.value = masterVol(); }
export function setMuted(v) { muted = v; if (FRAME) FRAME.setMuted(v); if (master) master.gain.value = masterVol(); try { localStorage.setItem("oo_mute", muted ? "1" : "0"); } catch { /* ignore */ } }
export function isMuted() { return muted; }
export const mixState = () => ({ under: mixK, trim: sfxTrim, master: master ? master.gain.value : null }); /* (for the test pages) */
export function audioState() { return ctx ? ctx.state : "none"; }
try { muted = localStorage.getItem("oo_mute") === "1"; musicMuted = localStorage.getItem("oo_music_off") === "1"; } catch { /* ignore */ }
// music has its own switch, separate from the sound effects
export function setMusicMuted(v) { musicMuted = v; try { dispatchEvent(new Event('oo-sound')); } catch { /* ignore */ } if (FRAME) FRAME.setMusicMuted(v); if (musicSw) musicSw.gain.value = musicMuted ? 0 : 1; if (song) { song.muted = musicMuted; if (!musicMuted && song.paused && !radioPaused) song.play().catch(() => {}); } try { localStorage.setItem("oo_music_off", musicMuted ? "1" : "0"); } catch { /* ignore */ } }
export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; return; }
    master = ctx.createGain(); master.gain.value = masterVol(); master.connect(ctx.destination);
    realBus = ctx.createDynamicsCompressor(); realBus.threshold.value = -14; realBus.knee.value = 10; realBus.ratio.value = 6; realBus.attack.value = 0.003; realBus.release.value = 0.2; realOut = ctx.createGain(); realOut.gain.value = SFX_VOLS[sfxVolI][1]; realBus.connect(realOut); realOut.connect(master); decodeReal(); /* the recordings' own path, with a limiter so a pile of blasts cannot distort; the code-made sounds do not pass through it */
    musicSw = ctx.createGain(); musicSw.gain.value = musicMuted ? 0 : 1; musicSw.connect(ctx.destination); /* music has its own path: SOUND off mutes effects only */
    const len = ctx.sampleRate * 0.5; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    mixTick(); setInterval(mixTick, 500);
  }
  // iPad/iPhone: play as a game ('playback'), not as page sound that the silent setting mutes; the in-game toggle is the mute
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* ignore */ }
  if (ctx.state !== 'running' && !sfxPaused) ctx.resume().catch(() => {});
}
// Safari can pause the sound mid-game ('suspended' or 'interrupted', e.g. around full screen changes); any tap wakes it
/* (Dec 20 2026, Sean: "the sounds don't start in game until you tap in game. If you start a game and just use a controller the sounds don't work") a key press wakes the sound as a tap does: a controller reaches the games as keys */
for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => { if (ctx && ctx.state !== 'running' && !sfxPaused) ctx.resume().catch(() => {}); for (const c of awake) if (c.state !== 'running') c.resume().catch(() => {}); if (awayPlaying) comeBack(); }, true);
// leaving the page and coming back (another app, another tab, the phone locked or a call). Phones stop the sound in the background and
// could bring it back silent, or the song stopped, or the effects only working again after a tap. So the page puts every sound to sleep
// itself as it is hidden, and wakes it as it is seen again: the effects, the song that was playing, and any other sound engine a game
// made (keepAwake). Where the browser wants a tap first, the next tap does it. (Dec 13 2026, Sean: "alt tabbing ... bugs out the music and sound")
const awake = new Set(); let awayPlaying = false, wasAway = false;
export function keepAwake(c) { if (c) awake.add(c); return c; }
/* (Dec 13 2026, Sean: "The radio should still play when alt tabbed or when a phone screen is locked ... only the games should pause".
   So the song is never paused for being away: it plays on like a music app, and only the game sounds sleep. A song that goes through
   the sound engine keeps that engine running, with the effects turned right down instead) */
let ctxKept = false;
const songOn = () => !!(song && !song.paused);
function goAway() { wasAway = true; holdDuck(); if (songOn()) awayPlaying = true; fxGate(); for (const c of awake) if (c.state === 'running') c.suspend().catch(() => {}); }
function comeBack() { if (typeof document !== 'undefined' && document.hidden) return; const away = wasAway; wasAway = false;
  const wake1 = (c) => { const go = () => c.resume().catch(() => {}); if (away && c.state === 'running') c.suspend().then(go, go); else if (c.state !== 'running') go(); }; /* (Safari can come back 'running' but silent: a suspend and resume brings the sound back) */
  if (ctx && !sfxPaused) { if (ctxKept && ctx.state === 'running') fxGate(); else wake1(ctx); } ctxKept = false; for (const c of awake) wake1(c); fxGate();
  if (awayPlaying && song) { if (!song.paused || musicMuted || radioPaused || duck === 0) awayPlaying = false; else song.play().then(() => { awayPlaying = false; }, () => { /* the browser wants a tap first: the next tap plays it */ }); } }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => (document.hidden ? goAway() : comeBack()));
addEventListener('pagehide', goAway); addEventListener('pageshow', comeBack); addEventListener('focus', () => { if (wasAway || awayPlaying) comeBack(); });
/* away from the window without hiding it (alt-tab on a computer): the radio holds its volume while the game pauses itself (away.js) */
const topDoc = () => { try { return window.top.document; } catch { return document; } };
export const isAway = () => { const d = topDoc(); return d.hidden || !d.hasFocus(); };
let awayHold = -1; function holdDuck() { if (FRAME) { if (FRAME.holdDuck) FRAME.holdDuck(); return; } if (awayHold < 0) awayHold = duck; }
if (typeof window !== 'undefined' && !FRAME_EARLY()) { addEventListener('blur', () => setTimeout(() => { if (isAway()) holdDuck(); }, 120)); }
function FRAME_EARLY() { try { return window.parent !== window && !!window.parent.__radio; } catch { return false; } }
// a paused game is silent: every sound in flight (explosions, wind, engines) freezes where it is and carries on when the game does,
// and nothing new starts meanwhile
let sfxPaused = false;
export function setSfxPaused(on) { on = !!on; if (on === sfxPaused) return; sfxPaused = on; fxGate(); }
/* the effects sleep while the game is paused or the page is hidden. The engine itself is put to sleep, unless the radio's song goes
   through it and is playing: then the effects are only turned down, so the song plays on */
function fxGate() { if (!ctx) return; const quiet = sfxPaused || (typeof document !== 'undefined' && document.hidden);
  if (quiet && songGain && songOn()) { ctxKept = true; master.gain.value = 0; if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  master.gain.value = masterVol(); if (quiet) { if (ctx.state === 'running') ctx.suspend().catch(() => {}); } else if (ctx.state !== 'running') ctx.resume().catch(() => {}); }
export function quietWhilePaused(o) { for (const k of Object.keys(o)) { const f = o[k]; if (typeof f === 'function') o[k] = (...a) => { if (sfxPaused || (menuQuiet && !UI_SFX[k])) return undefined; if (FIXED_SFX[k]) VP = VD = VV = 1; else { VP = rnd(0.94, 1.07); VD = rnd(0.9, 1.12); VV = rnd(0.88, 1.05); } const r = f(...a); VP = VD = VV = 1; return r; }; } }
// these are tunes and signals, the same every time; everything else is varied a little (see VP, VD, VV)
const FIXED_SFX = { click: 1, pickup: 1, coin: 1, power: 1, wave: 1, help: 1, over: 1, ping: 1, neenaw: 1, whoop: 1, honk: 1, powerdown: 1 };
// a menu page (the main menu, the shop) is quiet: the live scene behind it makes no sound, only the buttons and switches do
let menuQuiet = false; const UI_SFX = { click: 1, pickup: 1, coin: 1, power: 1 };
export function setMenuQuiet(on) { menuQuiet = !!on; }
// 🔊 / 🔇 button on the given screens (placed above their tutorial / menu buttons), all kept in step
export function soundToggle(...hosts) {
  const btns = [];
  const draw = () => { for (const b of btns) { const m = b.dataset.k === 'm', off = m ? musicMuted : muted; b.innerHTML = '<i class="sIc">' + (m ? '🎵' : '🔊') + '</i><span class="sTx">' + (m ? 'MUSIC' : 'SOUND') + ': ' + (off ? 'OFF' : 'ON') + '</span>'; b.classList.toggle('off', off); } }; /* (a big icon and a short word, so ON and OFF are the same size) */
  for (const h of hosts) { if (!h) continue; const row = document.createElement('div'); row.className = 'soundRow';
    const b = document.createElement('button'); b.className = 'ghost soundBtn';
    b.addEventListener('click', (e) => { e.stopPropagation(); unlockAudio(); setMuted(!muted); if (!muted) sfx.pickup(); draw(); });
    const m = document.createElement('button'); m.className = 'ghost soundBtn'; m.dataset.k = 'm';
    m.addEventListener('click', (e) => { e.stopPropagation(); unlockAudio(); setMusicMuted(!musicMuted); draw(); });
    row.append(b, m); h.insertBefore(row, h.querySelector('.howRow, .menuBtn')); btns.push(b, m); }
  draw(); addEventListener('oo-sound', draw);
}
// every sound that is not a tune or a button is played a little differently each time: VP its pitch, VD its length, VV its
// loudness (set as each sound starts, by quietWhilePaused's wrapper, and put back to 1 = exactly as written straight after)
let VP = 1, VD = 1, VV = 1;
const rnd = (a, b) => a + Math.random() * (b - a);
function tone(freq, dur, type = 'square', vol = 0.08, slide = 0, dest = master, when = 0) {
  if (!ctx) return; const t = ctx.currentTime + when; freq *= VP; slide *= VP; dur *= VD; vol *= VV;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur);
}
// a burst of hiss through a filter. when: seconds from now. to: the filter slides to this note by the end (a whoosh rises or falls, a blast closes down)
function noise(dur, vol = 0.1, freq = 1200, q = 1, when = 0, to = 0) {
  if (!ctx) return; const t = ctx.currentTime + when; freq *= VP; dur *= VD; vol *= VV;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q; if (to) f.frequency.exponentialRampToValueAtTime(Math.max(40, to * VP), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, dur < 0.2 ? Math.random() * 0.25 : 0); s.stop(t + dur); /* (a short burst starts somewhere else in the hiss each time) */
}
/* Horde Havoc!'s zombie collections build their own little sounds (src/hordeX/sound.js) from these two; quiet while paused, in a menu or muted */
/* the opening cinematics (src/cine): their voices, sounds and music go straight into this mixer (so SOUND: OFF silences them), at the
   player's own EFFECTS and MUSIC volumes; null before the first tap has let the sound start */
export function cineAudio() { unlockAudio(); if (!ctx || !master) return null; return { ctx, out: master, noise: noiseBuf, sfxK: SFX_VOLS[sfxVolI][1], musicK: musicMuted ? 0 : Math.max(0.15, Math.min(1, curVol() * 1.6)) }; }
export const synth = { ok: () => !!ctx && !sfxPaused && !menuQuiet && !muted, tone: (...a) => { if (ctx && !sfxPaused && !menuQuiet && !muted) tone(...a); }, noise: (...a) => { if (ctx && !sfxPaused && !menuQuiet && !muted) noise(...a); } };
let stepFlip = false, coinT = 0, crunchT = 0, thunderT = 0;
// every button in the game clicks when pressed
// any tap also wakes the radio, which lives in the outer frame, in case iOS paused it
if (typeof document !== 'undefined') document.addEventListener('pointerdown', (e) => { if (e.target && e.target.closest && e.target.closest('button')) sfx.click(); try { if (FRAME && FRAME.wake) FRAME.wake(); } catch { /* ignore */ } }, true);
/* a key press inside a game wakes the radio too (keys pressed in a game never reach the outer frame's own listeners) */
if (typeof document !== 'undefined') document.addEventListener('keydown', (e) => { if (e.repeat) return; try { if (FRAME && FRAME.wake) FRAME.wake(); } catch { /* ignore */ } }, true);
// the one code-made explosion, for both sizes (the recordings tell a big one from a small one; the code-made sound never did)
// ---- the explosions: each is one of a few makes, picked afresh every time. The first of each is the sound the game always had ----
// ---- the aircraft skins' weapon sounds (air/skinFx.js): sfx.kit(name). All code-made: notes (tone) and filtered hiss (noise) ----
const T = (f, d, ty, v, sl = 0, w = 0) => tone(f, d, ty, v, sl, master, w), N = noise, rep = (n, gap, f) => { for (let i = 0; i < n; i++) f(i, i * gap); };
const KIT = {
  splat: () => { N(0.28, 0.16, 650, 0.8, 0, 180); T(140, 0.18, 'sine', 0.06, -70); },
  fart: () => { T(150, 0.55, 'sawtooth', 0.05, -95); T(153, 0.55, 'square', 0.02, -97); N(0.5, 0.05, 220, 2); },
  gurgle: () => rep(6, 0.09, (i, w) => T(rnd(160, 320), 0.09, 'sine', 0.06, rnd(150, 400), w)),
  burp: () => { T(rnd(95, 125), 0.26, 'sawtooth', 0.05, -40); N(0.22, 0.05, 260, 2); },
  cackle: () => rep(6, 0.11, (i, w) => T(i % 2 ? 760 : 980, 0.1, 'triangle', 0.035, -200, w)),
  creak: () => { T(170, 0.7, 'sawtooth', 0.018, 80); T(240, 0.5, 'sawtooth', 0.012, -60, 0.3); },
  organ: () => [220, 262, 330, 415].forEach((f, i) => T(f, 1.1, 'sawtooth', 0.016, 0, i * 0.03)),
  thump: () => { T(95, 0.3, 'sine', 0.13, -55); N(0.12, 0.08, 500, 1); },
  flame: () => { N(1.2, 0.14, 420, 0.6, 0, 160); N(0.8, 0.06, 1800, 0.8, 0.1); },
  crackle: () => rep(9, 0.07, (i, w) => N(0.04, 0.08 + i * 0.008, rnd(900, 3200), 2, w + rnd(0, 0.04))),
  thud: () => { T(52, 0.6, 'sine', 0.16, -20); N(0.3, 0.1, 140, 1); },
  surf: () => { N(1.0, 0.16, 900, 0.5, 0, 280); N(0.7, 0.06, 3000, 0.6, 0.1); },
  rumble: () => { N(1.1, 0.12, 160, 0.7, 0, 70); },
  chomp: () => { T(320, 0.07, 'square', 0.06, -170); T(260, 0.08, 'square', 0.06, -140, 0.1); N(0.05, 0.12, 1400, 2, 0.1); },
  boing: () => { T(170, 0.42, 'sine', 0.07, 520); T(340, 0.3, 'triangle', 0.02, 600); },
  squeak: () => { T(1300, 0.14, 'sine', 0.05, 700); T(1900, 0.1, 'sine', 0.03, -500, 0.12); },
  popper: () => { N(0.09, 0.22, 2600, 1); rep(5, 0.04, (i, w) => T(rnd(2000, 4000), 0.08, 'triangle', 0.02, 0, 0.05 + w)); },
  fuse: () => { N(0.8, 0.05, 6200, 2); },
  whistleUp: () => { T(700, 0.6, 'sine', 0.035, 1500); },
  whistleDown: () => { T(2300, 0.9, 'sine', 0.035, -1600); },
  brass: () => [392, 523, 659, 784].forEach((f, i) => { T(f, 0.5 + i * 0.1, 'sawtooth', 0.022, 0, i * 0.07); T(f * 1.005, 0.5 + i * 0.1, 'square', 0.01, 0, i * 0.07); }),
  knock: () => rep(3, 0.16, (i, w) => { T(170, 0.06, 'square', 0.05, -60, w); N(0.05, 0.1, 700, 2, w); }),
  choir: () => [110, 139, 165, 220].forEach((f, i) => T(f, 1.4, 'sine', 0.035, -8, i * 0.05)),
  slam: () => { N(0.35, 0.22, 320, 0.8); T(70, 0.35, 'sine', 0.12, -30); },
  woo: () => { T(480, 0.5, 'sine', 0.045, 300); T(780, 0.6, 'sine', 0.04, -420, 0.45); },
  chime: () => [1047, 1319, 1568, 2093].forEach((f, i) => T(f, 0.5, 'triangle', 0.025, 0, i * 0.08)),
  revChime: () => [2093, 1568, 1319, 1047].forEach((f, i) => T(f, 0.25 + i * 0.1, 'sine', 0.02 + i * 0.006, 0, i * 0.07)),
  poof: () => { N(0.35, 0.1, 1800, 0.8, 0, 500); },
  glass: () => { N(0.25, 0.1, 6000, 1); rep(5, 0.03, (i, w) => T(rnd(3000, 5200), 0.15, 'triangle', 0.02, 0, w)); },
  stretch: () => { T(190, 0.55, 'sine', 0.045, 260); T(205, 0.55, 'triangle', 0.02, 240); },
  sizzle: () => { N(1.1, 0.06, 5200, 2); },
  snap: () => { N(0.05, 0.22, 2200, 3); T(900, 0.04, 'square', 0.03, -500); },
  hum: () => { T(110, 1.3, 'sine', 0.05, 40); T(166, 1.3, 'sine', 0.03, 60); },
  warp: () => { T(280, 0.75, 'sine', 0.05, 1700); T(283, 0.75, 'sawtooth', 0.015, 1680); },
  tpPop: () => { T(950, 0.12, 'sine', 0.07, -720); N(0.06, 0.08, 2400, 2); },
  boot: () => [523, 784, 1047].forEach((f, i) => T(f, 0.09, 'square', 0.03, 0, i * 0.08)),
  scan: () => { T(600, 0.85, 'square', 0.018, 900); T(1200, 0.85, 'square', 0.008, 1800); },
  crunch8: () => { N(0.25, 0.18, 900, 3, 0, 200); T(90, 0.2, 'square', 0.05, -40); },
  delete: () => { T(440, 0.12, 'square', 0.04); T(220, 0.28, 'square', 0.04, 0, 0.13); },
  glitch: () => rep(9, 0.032, (i, w) => T(rnd(120, 2200), 0.03, 'square', 0.025, 0, w)),
  error: () => { T(880, 0.14, 'triangle', 0.04); T(660, 0.22, 'triangle', 0.04, 0, 0.14); },
  clang: () => { [1180, 1830, 2650].forEach((f) => T(f, 0.8, 'triangle', 0.03)); N(0.1, 0.16, 3000, 1); },
  rimshot: () => { N(0.18, 0.2, 240, 1); T(125, 0.2, 'sine', 0.1, -60); N(0.12, 0.12, 1800, 2, 0.16); N(0.6, 0.06, 6500, 0.6, 0.28); },
  jazz: () => [[220, 0], [277, 0], [330, 0], [415, 0], [392, 0.36], [311, 0.36]].forEach(([f, w]) => T(f, 0.45, 'sawtooth', 0.016, -6, w)),
  rain: () => { N(1.6, 0.04, 4800, 0.5); },
  shutter: () => { N(0.04, 0.18, 3200, 2); N(0.05, 0.15, 2000, 2, 0.08); },
  cymbal: () => { N(1.2, 0.1, 6500, 0.5); },
  swish: () => { N(0.22, 0.13, 2600, 1, 0, 700); },
  ring: () => { T(2400, 0.7, 'sine', 0.025); T(3600, 0.5, 'sine', 0.015); },
  chop: () => { N(0.09, 0.22, 900, 1.5); T(150, 0.1, 'square', 0.05, -60); },
  synth: () => { T(110, 1.1, 'sawtooth', 0.025, -30); T(116, 1.1, 'sawtooth', 0.02, -32); },
  funk: () => { [82, 82, 98, 110, 82, 123, 110, 98].forEach((f, i) => T(f, 0.13, 'sawtooth', 0.05, 0, i * 0.15)); rep(4, 0.3, (i, w) => N(0.05, 0.12, 1500, 1, 0.15 + w)); },
  clap: () => { N(0.05, 0.15, 1500, 1); N(0.05, 0.12, 1700, 1, 0.012); },
  whistle: () => { T(2100, 0.25, 'sine', 0.04, 350); T(2100, 0.3, 'sine', 0.04, 350, 0.3); },
  drop: () => { T(220, 1.0, 'sine', 0.15, -190); N(0.6, 0.16, 120, 0.7); N(0.4, 0.08, 4000, 0.6, 0.05); },
  blip: () => { T(660, 0.06, 'square', 0.03); T(990, 0.08, 'square', 0.03, 0, 0.06); },
  coin8: () => { T(988, 0.08, 'square', 0.03); T(1319, 0.32, 'square', 0.03, 0, 0.08); },
  jump8: () => { T(300, 0.16, 'square', 0.03, 520); },
  boom8: () => { N(0.6, 0.18, 420, 2, 0, 90); T(80, 0.4, 'square', 0.04, -40); },
  zip: () => { N(0.32, 0.08, 2800, 1.5, 0, 6500); },
  meow: () => { T(rnd(560, 680), 0.16, 'triangle', 0.04, 300); T(rnd(860, 960), 0.28, 'triangle', 0.04, -450, 0.15); },
  patter: () => rep(8, 0.05, (i, w) => N(0.03, 0.06, rnd(1200, 1900), 2, w)),
  twang: () => { T(220, 0.55, 'sawtooth', 0.035, -25); T(441, 0.4, 'triangle', 0.015, -40); },
  purr: () => { N(0.9, 0.06, 110, 2); T(45, 0.9, 'sawtooth', 0.015); },
  kaching: () => { T(2637, 0.08, 'square', 0.025); T(3136, 0.1, 'square', 0.025, 0, 0.07); N(0.3, 0.06, 5000, 1, 0.12); T(1760, 0.5, 'triangle', 0.03, 0, 0.16); },
  flutter: () => rep(10, 0.04, (i, w) => N(0.03, 0.04, rnd(2500, 3500), 2, w)),
  coins: () => rep(10, 0.05, (i, w) => T(rnd(2000, 3600), 0.08, 'triangle', 0.018, 0, w + rnd(0, 0.03))),
  jackpot: () => [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, 0.14 + (i === 4 ? 0.3 : 0), 'square', 0.028, 0, i * 0.09)),
  quack: () => { T(rnd(560, 640), 0.12, 'sawtooth', 0.045, -230); T(rnd(560, 640), 0.14, 'sawtooth', 0.04, -260, 0.16); },
  drain: () => { T(420, 0.9, 'sine', 0.04, -360); N(0.9, 0.05, 600, 1, 0, 200); },
  cowbell: () => { T(800, 0.35, 'square', 0.022); T(540, 0.35, 'square', 0.022); },
  hooves: () => rep(10, 0.09, (i, w) => N(0.05, 0.1, i % 2 ? 260 : 340, 2, w)),
  moo: () => { T(170, 0.95, 'sawtooth', 0.04, -45); T(172, 0.95, 'triangle', 0.03, -48); },
  pencil: () => { N(0.45, 0.06, 4200, 3); N(0.35, 0.05, 3600, 3, 0.5); },
  rip: () => { N(0.32, 0.12, 2400, 1, 0, 5200); },
  stamp: () => { T(100, 0.16, 'sine', 0.13, -60); N(0.08, 0.15, 1200, 1); },
  flush: () => { N(1.3, 0.13, 900, 0.6, 0, 240); rep(5, 0.15, (i, w) => T(rnd(150, 300), 0.1, 'sine', 0.05, 300, 0.4 + w)); },
  plunger: () => { T(320, 0.1, 'sine', 0.08, -220); N(0.05, 0.12, 1500, 2, 0.08); },
  sonar: () => { T(1100, 0.7, 'sine', 0.045); T(1100, 0.5, 'sine', 0.015, 0, 0.35); },
  dig: () => rep(4, 0.12, (i, w) => N(0.1, 0.1, 700, 1.5, w)),
  scratch: () => { T(380, 0.18, 'sawtooth', 0.03, 600); T(980, 0.18, 'sawtooth', 0.03, -640, 0.18); },
  recStop: () => { T(320, 0.7, 'sawtooth', 0.04, -270); },
  type: () => rep(7, 0.06, (i, w) => N(0.03, 0.12, 3500, 3, w + rnd(0, 0.03))),
  click: () => { N(0.03, 0.16, 3000, 3); T(2000, 0.03, 'square', 0.02); },
  ding: () => { T(1568, 0.5, 'triangle', 0.045); T(2093, 0.5, 'triangle', 0.035, 0, 0.1); },
  whirr: () => { T(220, 0.9, 'sawtooth', 0.025, 220); N(0.9, 0.05, 1500, 1); },
  grind: () => { N(0.7, 0.12, 500, 2); },
  suck: () => { N(0.8, 0.09, 1600, 0.7, 0, 260); },
  clunk: () => { T(140, 0.13, 'square', 0.06, -60); N(0.07, 0.12, 800, 2); },
  rattle: () => rep(8, 0.05, (i, w) => N(0.04, 0.08, 1800, 3, w + rnd(0, 0.03))),
  xylo: () => [784, 880, 1047, 1175, 1319, 1047].forEach((f, i) => T(f, 0.14, 'triangle', 0.035, 0, i * 0.11)),
  whisper: () => { N(1.1, 0.04, 3000, 0.5); },
  squish: () => { N(0.22, 0.08, 520, 1, 0, 250); T(200, 0.2, 'sine', 0.05, -100); },
  toast: () => { T(620, 0.08, 'sine', 0.05, 320); },
  steps: () => rep(6, 0.14, (i, w) => N(0.05, 0.05, 280, 2, w)),
  bass: () => { T(60, 0.5, 'sine', 0.13, -15); },
};
const kitLast = {}; let kitWin = 0, kitN = 0;
const crackle = (n, from, to, vol) => { for (let i = 0; i < n; i++) noise(rnd(0.03, 0.07), vol * rnd(0.6, 1), rnd(700, 3200), 1.6, rnd(from, to)); }; /* bits landing after a blast */
// ---- lasers: a bright note that dives, thin and quick. Three makes and the old pew, picked afresh for every shot ----
// one diving note, with no bass under it (twin: a second note a hair above the first, so the pair shimmers)
function sweep(f0, f1, dur, type, vol, when = 0, twin = 0) { if (!ctx) return; const t = ctx.currentTime + when; f0 *= VP; f1 *= VP; dur *= VD; vol *= VV; const g = ctx.createGain(), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + dur); hp.connect(g).connect(master);
  for (const k of twin ? [1, 1 + twin] : [1]) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0 * k, t); o.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * k), t + dur); o.connect(hp); o.start(t); o.stop(t + dur + 0.02); } }
const laserMake = (m = 1) => { const k = Math.random(); /* m: louder (the saucer's own ray stands out over the crackle where it lands) */
  if (k < 0.4) sweep(rnd(2600, 3400), rnd(300, 420), rnd(0.16, 0.22), 'sawtooth', 0.04 * m, 0, 0.012); /* the classic: a bright dive that shimmers */
  else if (k < 0.65) { sweep(rnd(3200, 4200), 900, 0.07, 'square', 0.03 * m); sweep(rnd(1800, 2200), 260, 0.18, 'sawtooth', 0.036 * m, 0.03, 0.02); } /* a chirp, then the dive */
  else if (k < 0.85) { for (let i = 0; i < 3; i++) sweep(rnd(2800, 3300), 900, 0.06, 'square', 0.032 * m, i * 0.055); } /* three quick pulses */
  else { tone(1600, 0.2, 'sawtooth', 0.035 * m, -1300); tone(800, 0.16, 'square', 0.02 * m, -600); } }; /* the old pew, now and then */
const boomMake = () => { const k = Math.random();
  /* (Dec 17 2026, Sean: "the buildings crashing are too loud") every boom a quarter quieter */
  if (k < 0.45) { noise(0.9, 0.45, 140, 0.4); tone(48, 1.1, 'sawtooth', 0.19, -20); noise(0.5, 0.19, 900, 0.8, 0.06); }
  else if (k < 0.75) { noise(0.5, 0.32, 118, 0.4, 0, 70); tone(64, 0.9, 'sine', 0.15, -36); tone(42, 1.2, 'sawtooth', 0.105, -12); noise(0.4, 0.12, 700, 0.8, 0.07); } /* a deeper thump */
  else { noise(0.1, 0.2, 1900, 0.7); noise(0.5, 0.3, 165, 0.4, 0.03); tone(52, 1.0, 'sawtooth', 0.12, -22); noise(0.45, 0.12, 1000, 0.8, 0.09); } /* a crack first, then the roar */
  if (Math.random() < 0.5) crackle(2 + ((Math.random() * 3) | 0), 0.25, 0.75, 0.07); };
// ---- lightning: a crack, then the boom and its thunder rolling away. Four makes, picked afresh for every strike. big: a strike that hits something (full); otherwise a bolt in passing (quiet and short) ----
const strikeMake = (big) => { const v = big ? 1.35 : 0.45, k = Math.random(); /* (measured: a full strike peaks about where the explosion does) */
  const crack = (when, vol) => { noise(rnd(0.03, 0.06), vol * v, rnd(3200, 6000), 1.2, when); tone(rnd(1500, 2300), rnd(0.05, 0.08), 'sawtooth', vol * 0.1 * v, -rnd(1200, 1450), master, when); }; /* the snap: a spit of hiss, with a faint note that drops away */
  const tear = (when, n, span, vol) => { let at = when; for (let i = 0; i < n; i++) { noise(rnd(0.006, 0.022), vol * v * rnd(0.45, 1) * (1 - 0.5 * i / n), rnd(2400, 7000), 0.8, at); at += rnd(0.004, span / n * 1.6); } }; /* the crackle: a rattle of tiny sharp clicks, unevenly spaced, thinning out. This is what makes it lightning and not just a bang */
  const boom = (when, vol, low, sub, type = 'sawtooth') => { noise(0.5, vol * v, low, 0.4, when, low * 0.55); noise(0.4, vol * 0.4 * v, rnd(320, 480), 0.7, when + 0.01); tone(sub, rnd(0.7, 1.1), type, vol * 0.38 * v, -sub * 0.5, master, when); }; /* (the middle band is what a phone's speaker plays of it) */
  const roll = (n, from, to, vol) => { for (let i = 0; i < n; i++) noise(rnd(0.25, 0.5), vol * v * rnd(0.5, 1) * (1 - i / (n + 1)), rnd(80, 190), 0.5, rnd(from, to)); }; /* thunder rolling off: low bursts, each fainter */
  if (k < 0.3) { tear(0, big ? 13 : 5, 0.2, 0.36); crack(0.01, 0.3); boom(0.06, 0.46, 150, 70); if (big) { tear(0.32, 6, 0.28, 0.15); roll(2, 0.3, 0.65, 0.2); } } /* close: a hard crackle and crack, a short boom, a last flicker */
  else if (k < 0.55) { const d2 = rnd(0.1, 0.16); tear(0, big ? 9 : 4, 0.1, 0.32); crack(0, 0.26); tear(d2, big ? 9 : 3, 0.1, 0.28); crack(d2, 0.22); boom(d2 + 0.04, 0.42, 140, 62); if (big) roll(3, 0.35, 0.85, 0.18); } /* a double strike: two crackles, then the boom */
  else if (k < 0.8) { tear(0, big ? 9 : 3, 0.3, 0.22); crack(0.02, 0.16); boom(0.1, 0.4, 120, 55, 'sine'); if (big) roll(5, 0.25, 1.3, 0.22); } /* further off: a thin crackle, a softer crack and a long, rolling rumble */
  else { tear(0, big ? 24 : 7, big ? 0.55 : 0.2, 0.3); crack(0, 0.28); boom(big ? 0.24 : 0.08, 0.4, 170, 75); if (big) roll(2, 0.45, 0.85, 0.16); } }; /* a sizzling one: it crackles on for nearly half a second before the boom */
// a small explosion: shorter and higher than the big one
const blastMake = () => { if (Math.random() < 0.55) { noise(0.45, 0.42, rnd(210, 300), 0.5); tone(rnd(72, 92), 0.5, 'sawtooth', 0.16, -30); noise(0.25, 0.16, 1250, 0.9, 0.04); }
  else { noise(0.3, 0.4, rnd(300, 420), 0.6); tone(170, 0.12, 'triangle', 0.09, -90); tone(80, 0.35, 'sawtooth', 0.12, -25); } /* more of a pop */
  if (Math.random() < 0.3) crackle(2, 0.15, 0.4, 0.05); };
// ---- Zombie Air Raid's nose guns, one sound set per aircraft skin (air/gunFx.js plays them: sfx.gunfx(part, 'bomber:poo', n)).
// s: every round (short, so ten a second stay clear), st: the first round of a burst, e: just after the last, h: where rounds
// land (not too often), k: the round that brings a target down, a: now and then while it keeps firing. A name is one of the
// skin weapons' sounds above (KIT); a list: one of them at random. All code-made
const kick = (v = 1, f = 150) => { T(f, 0.06, 'sine', 0.1 * v, -80); N(0.03, 0.1 * v, 2400, 0.6); }; /* the gun's own little kick under a themed round */
const spinDown = (f = 380) => T(f, 0.4, 'sawtooth', 0.03, -f * 0.75);
const tinkle = () => rep(3, 0.07, (i, w) => T(rnd(2600, 3400), 0.03, 'triangle', 0.02, 0, 0.12 + w));
const BASS = [110, 110, 165, 147, 131, 131, 196, 165];
const GS = {
  'bomber:plain': { s: () => { N(0.03, 0.17, 3200, 0.45); N(0.09, 0.2, 900, 0.8, 0, 260); T(150, 0.08, 'sine', 0.14, -95); T(rnd(2200, 2800), 0.012, 'square', 0.022, 0, 0.035); if (Math.random() < 0.3) N(0.22, 0.045, 420, 0.7, 0.05, 180); },
    st: () => { N(0.04, 0.1, 1800, 2); T(90, 0.15, 'sawtooth', 0.05, -30); }, e: tinkle, h: () => { N(0.04, 0.07, 2600, 2); T(rnd(1800, 2400), 0.05, 'triangle', 0.02); }, k: 'clang', a: () => T(2400, 0.25, 'sine', 0.018, -1400) },
  'bomber:stone': { s: () => { N(0.06, 0.11, rnd(700, 1000), 1.2, 0, 300); T(rnd(150, 190), 0.07, 'sine', 0.1, -60); }, st: 'swish', e: 'thump', h: () => { N(0.05, 0.08, 700, 1.4); T(rnd(110, 140), 0.05, 'sine', 0.05, -40); }, k: 'thud', a: 'swish' }, /* the Stone Age: sling stones */
  'heli:stone': { s: () => { N(0.05, 0.1, rnd(900, 1200), 1.2, 0, 400); T(rnd(170, 210), 0.06, 'sine', 0.08, -60); }, st: 'swish', e: 'thump', h: () => N(0.05, 0.08, 800, 1.4), k: 'thud', a: 'swish' },
  'bomber:mars': { s: () => { T(rnd(1100, 1400), 0.08, 'sawtooth', 0.05, -900); N(0.02, 0.07, 4200, 0.8); T(150, 0.05, 'sine', 0.08, -90); }, st: () => T(300, 0.25, 'sawtooth', 0.04, 900), e: () => T(900, 0.3, 'sine', 0.03, -700), h: () => { N(0.03, 0.07, 3000, 2); T(rnd(1800, 2200), 0.04, 'triangle', 0.02); }, k: 'zip', a: 'hum' }, /* Mars: orange bolts */
  'heli:mars': { s: () => { T(rnd(1400, 1700), 0.06, 'sawtooth', 0.04, -1100); N(0.02, 0.06, 4800, 0.8); }, st: () => T(260, 0.25, 'sawtooth', 0.035, 1000), e: () => T(1000, 0.3, 'sine', 0.03, -800), h: () => N(0.03, 0.07, 3200, 2), k: 'zip', a: 'hum' },
  'heli:plain': { s: () => { N(0.025, 0.14, 4200, 0.5); N(0.05, 0.14, 1300, 0.9, 0, 500); T(220, 0.05, 'square', 0.035, -120); }, st: () => T(120, 0.25, 'sawtooth', 0.04, 260), e: () => spinDown(), h: () => N(0.03, 0.07, 3000, 2), k: 'clang', a: 'whirr' },
  'bomber:poo': { s: () => { T(rnd(170, 230), 0.08, 'sine', 0.12, -110); N(0.06, 0.1, 600, 1.4); kick(0.5); }, st: () => T(110, 0.2, 'sawtooth', 0.04, -40), e: 'gurgle', h: () => N(0.12, 0.1, 500, 0.9, 0, 200), k: ['splat', 'fart'], a: ['fart', 'burp', 'gurgle'] },
  'heli:poo': { s: () => { N(0.06, 0.12, 2400, 1, 0, 800); T(rnd(420, 520), 0.04, 'triangle', 0.05, -200); kick(0.4, 170); }, st: 'plunger', e: 'drain', h: () => N(0.1, 0.09, 700, 1, 0, 300), k: 'flush', a: ['plunger', 'drain'] },
  'bomber:halloween': { s: () => { T(rnd(260, 320), 0.07, 'triangle', 0.08, -150); N(0.05, 0.12, 1200, 0.9); kick(0.5, 120); }, st: 'creak', e: 'cackle', h: () => { N(0.05, 0.1, 900, 1); T(200, 0.06, 'sine', 0.06, -100); }, k: ['cackle', 'organ'], a: ['cackle', 'creak'] },
  'heli:halloween': { s: () => { N(0.05, 0.1, 3000, 1.5, 0, 1200); T(rnd(300, 360), 0.05, 'sawtooth', 0.04, 200); kick(0.4); }, st: 'creak', e: 'whisper', h: () => N(0.04, 0.08, 2200, 2), k: ['crackle', 'cackle'], a: ['whisper', 'creak'] },
  'bomber:christmas': { s: () => { T(rnd(1800, 2200), 0.05, 'triangle', 0.05, 600); N(0.04, 0.1, 5000, 1); kick(0.5); }, st: 'chime', e: 'revChime', h: () => { T(rnd(2600, 3400), 0.08, 'sine', 0.04); N(0.03, 0.06, 6000, 2); }, k: ['glass', 'chime'], a: 'chime' },
  'heli:christmas': { s: (n) => { if (n % 2) T(2400, 0.04, 'triangle', 0.04, -800); else { N(0.05, 0.12, 900, 0.8); T(180, 0.05, 'sine', 0.08, -80); } kick(0.35); }, st: 'chime', e: () => N(0.5, 0.04, 6000, 0.6, 0, 3000), h: () => N(0.06, 0.09, 1800, 1), k: ['glass', 'revChime'], a: ['chime', 'whistle'] },
  'bomber:fire': { s: () => { N(0.08, 0.16, 700, 0.6, 0, 250); T(rnd(90, 110), 0.09, 'sawtooth', 0.08, -40); }, st: () => N(0.4, 0.12, 500, 0.6, 0, 1400), e: 'crackle', h: () => N(0.1, 0.12, 400, 0.7, 0, 150), k: ['thump', 'flame'], a: 'crackle' },
  'heli:fire': { s: () => { N(0.09, 0.14, 1500, 0.5, 0, 500); T(rnd(70, 90), 0.1, 'sawtooth', 0.06, 20); }, st: () => { T(110, 0.4, 'sawtooth', 0.06, -40); N(0.4, 0.1, 600, 0.6, 0, 200); }, e: 'crackle', h: () => N(0.08, 0.08, 3500, 1.2), k: ['flame', 'rumble'], a: ['crackle', 'flame'] },
  'bomber:shark': { s: () => { N(0.07, 0.13, 1100, 0.7, 0, 400); T(rnd(150, 180), 0.06, 'sine', 0.08, -60); }, st: 'surf', e: () => rep(4, 0.06, (i, w) => T(rnd(400, 800), 0.05, 'sine', 0.03, 300, w)), h: () => { T(300, 0.05, 'square', 0.04, -150); N(0.05, 0.08, 900, 1.5); }, k: ['chomp', 'splat'], a: ['chomp', 'surf'] },
  'heli:shark': { s: () => { T(rnd(500, 700), 0.05, 'sine', 0.06, 400); N(0.04, 0.08, 1600, 1.2); }, st: 'gurgle', e: 'gurgle', h: () => T(rnd(900, 1100), 0.03, 'square', 0.04, -500), k: 'chomp', a: ['chomp', 'gurgle'] },
  'bomber:easter': { s: () => { T(rnd(600, 700), 0.06, 'triangle', 0.06, 300); kick(0.45, 160); }, st: 'boing', e: 'squeak', h: () => { N(0.04, 0.1, 2800, 1.5); T(900, 0.03, 'square', 0.03, -400); }, k: ['popper', 'boing'], a: ['boing', 'squeak'] },
  'heli:easter': { s: () => { T(rnd(260, 320), 0.05, 'triangle', 0.06, 500); N(0.04, 0.08, 2200, 1.2); }, st: 'boing', e: 'chomp', h: () => N(0.05, 0.1, 1400, 1.2), k: ['popper', 'chomp'], a: 'boing' },
  'bomber:acid': { s: () => { T(rnd(220, 280), 0.06, 'sine', 0.08, 300); N(0.06, 0.1, 2600, 1); kick(0.45); }, st: 'gurgle', e: 'sizzle', h: () => N(0.12, 0.07, 4200, 1.5), k: ['sizzle', 'gurgle'], a: ['sizzle', 'gurgle'] },
  'heli:acid': { s: () => { T(rnd(1500, 1900), 0.04, 'sine', 0.04); N(0.05, 0.1, 1000, 1); kick(0.35); }, st: 'gurgle', e: 'sizzle', h: () => { T(rnd(2600, 3200), 0.06, 'triangle', 0.035); N(0.04, 0.08, 5000, 2); }, k: ['glass', 'sizzle'], a: ['gurgle', 'hum'] },
  'bomber:july4': { s: () => { N(0.05, 0.14, 2000, 0.6); T(rnd(500, 700), 0.08, 'triangle', 0.05, 600); kick(0.45); }, st: 'whistleUp', e: 'crackle', h: () => { N(0.06, 0.14, 1500, 0.8); T(260, 0.05, 'sine', 0.08, -120); }, k: ['popper', 'crackle'], a: ['whistleUp', 'crackle'] },
  'heli:july4': { s: () => { N(0.08, 0.1, 3000, 1, 0, 6000); T(rnd(900, 1200), 0.08, 'sine', 0.04, 900); }, st: 'fuse', e: 'crackle', h: () => N(0.04, 0.12, 2400, 1), k: 'popper', a: ['whistleUp', 'fuse'] },
  'bomber:clown': { s: () => { N(0.06, 0.1, 1800, 1, 0, 700); T(rnd(400, 480), 0.05, 'triangle', 0.05, -150); kick(0.4); }, st: 'brass', e: 'rimshot', h: () => N(0.1, 0.12, 600, 0.9, 0, 200), k: ['splat', 'brass'], a: ['squeak', 'brass'] },
  'heli:clown': { s: (n) => { if (n % 3 === 2) T(1100, 0.06, 'square', 0.03, 400); else T(rnd(330, 370), 0.06, 'sawtooth', 0.04, -30); N(0.04, 0.08, 1800, 1); }, st: 'brass', e: 'rimshot', h: () => N(0.06, 0.09, 900, 1), k: ['brass', 'popper'], a: ['squeak', 'boing'] },
  'bomber:zombie': { s: () => { T(rnd(180, 240), 0.08, 'sawtooth', 0.05, -90); N(0.06, 0.12, 1300, 0.8); kick(0.45, 110); }, st: 'woo', e: 'whisper', h: () => { N(0.03, 0.1, 2800, 3); T(700, 0.03, 'square', 0.03, -300); }, k: ['rattle', 'woo'], a: ['whisper', 'woo'] },
  'heli:zombie': { s: () => { N(0.03, 0.12, 2600, 3); T(rnd(500, 600), 0.04, 'triangle', 0.05, -250); kick(0.35); }, st: 'rattle', e: 'whisper', h: () => N(0.04, 0.1, 2000, 2), k: 'rattle', a: ['rattle', 'dig'] },
  'bomber:ghost': { s: () => { T(rnd(500, 600), 0.12, 'sine', 0.04, -200); N(0.08, 0.08, 1600, 0.8, 0, 600); kick(0.35); }, st: 'woo', e: 'whisper', h: () => T(800, 0.08, 'sine', 0.04, -500), k: ['woo', 'choir'], a: ['woo', 'whisper'] },
  'heli:ghost': { s: () => { T(rnd(300, 340), 0.07, 'sine', 0.07, 300); T(rnd(600, 680), 0.05, 'triangle', 0.03, 500); }, st: 'hum', e: 'whisper', h: () => T(1200, 0.06, 'sine', 0.04, -800), k: 'choir', a: ['hum', 'woo'] },
  'bomber:mallow': { s: () => { T(rnd(160, 200), 0.07, 'sine', 0.1, -70); N(0.05, 0.08, 800, 1); }, st: 'toast', e: 'squish', h: () => N(0.08, 0.08, 500, 1.5, 0, 250), k: ['squish', 'toast'], a: ['toast', 'squish'] },
  'heli:mallow': { s: () => { T(rnd(220, 260), 0.08, 'sine', 0.07, 300); N(0.03, 0.06, 1500, 1); }, st: 'boing', e: 'squish', h: () => N(0.08, 0.08, 500, 1.5, 0, 250), k: ['squish', 'boing'], a: ['boing', 'squish'] },
  'bomber:planet': { s: () => { T(rnd(120, 150), 0.1, 'sawtooth', 0.06, -60); N(0.08, 0.12, 500, 0.7, 0, 200); }, st: 'rumble', e: 'warp', h: () => { N(0.1, 0.12, 300, 0.8, 0, 120); T(80, 0.1, 'sine', 0.08, -30); }, k: ['thud', 'rumble'], a: ['rumble', 'scan'] },
  'heli:planet': { s: () => { T(rnd(700, 900), 0.06, 'sawtooth', 0.035, -500); N(0.05, 0.1, 1800, 1); }, st: 'hum', e: 'warp', h: () => T(400, 0.08, 'square', 0.03, -250), k: ['thud', 'warp'], a: ['hum', 'scan'] },
  'bomber:wormhole': { s: () => { T(rnd(900, 1100), 0.08, 'sine', 0.05, -700); T(rnd(300, 350), 0.07, 'triangle', 0.04, 400, 0.02); }, st: 'warp', e: 'warp', h: () => T(300, 0.08, 'sine', 0.05, 700), k: ['warp', 'tpPop'], a: ['warp', 'tpPop'] },
  'heli:wormhole': { s: () => { T(rnd(180, 220), 0.07, 'sawtooth', 0.05, 120); N(0.06, 0.1, 3000, 2); }, st: 'whirr', e: () => spinDown(300), h: () => N(0.05, 0.1, 2200, 1.5), k: ['dig', 'warp'], a: ['whirr', 'dig'] },
  'bomber:grid': { s: () => { T(rnd(880, 990), 0.04, 'square', 0.04); T(440, 0.05, 'square', 0.03, 0, 0.03); N(0.03, 0.06, 5000, 1); }, st: 'boot', e: 'scan', h: () => T(rnd(1300, 1500), 0.04, 'square', 0.03, -600), k: 'delete', a: ['scan', 'boot'] },
  'heli:grid': { s: (n) => { T(n % 2 ? 660 : 880, 0.035, 'square', 0.04); N(0.03, 0.08, 4000, 1); }, st: 'boot', e: 'scan', h: () => T(1600, 0.03, 'square', 0.025, -800), k: 'delete', a: 'scan' },
  'bomber:void': { s: () => { T(rnd(80, 100), 0.1, 'sine', 0.12, -40); N(0.08, 0.08, 300, 1, 0, 100); }, st: 'suck', e: () => T(60, 0.5, 'sine', 0.06, -25), h: () => { T(200, 0.1, 'sine', 0.07, -150); N(0.06, 0.06, 400, 1); }, k: ['suck', 'thud'], a: ['hum', 'suck'] },
  'heli:void': { s: () => { N(0.05, 0.1, 800, 0.8, 0, 200); T(rnd(60, 75), 0.08, 'sawtooth', 0.05, -20); }, st: 'hum', e: () => T(60, 0.5, 'sine', 0.06, -25), h: () => N(0.03, 0.1, 3500, 1), k: 'thud', a: 'hum' },
  'bomber:glitch': { s: () => { T(rnd(200, 2000), 0.03, 'square', 0.035); N(0.04, 0.08, rnd(800, 4000), 2); }, st: 'error', e: 'glitch', h: () => T(rnd(100, 300), 0.05, 'square', 0.04, -50), k: ['error', 'glitch'], a: ['glitch', 'error'] },
  'heli:glitch': { s: () => { T(rnd(1800, 2200), 0.02, 'square', 0.04); N(0.02, 0.08, 4000, 2); }, st: 'click', e: 'error', h: () => T(150, 0.05, 'square', 0.04), k: 'error', a: ['glitch', 'type'] },
  'bomber:toon': { s: () => { N(0.06, 0.13, 900, 0.7); T(rnd(200, 240), 0.06, 'square', 0.05, -120); kick(0.5); }, st: 'slam', e: 'swish', h: () => T(rnd(400, 480), 0.07, 'triangle', 0.06, -250), k: ['slam', 'boing'], a: ['swish', 'boing'] },
  'heli:toon': { s: () => { T(rnd(240, 300), 0.06, 'triangle', 0.06, 400); N(0.04, 0.08, 1400, 1); }, st: 'boing', e: 'swish', h: () => T(rnd(400, 480), 0.07, 'triangle', 0.06, -250), k: 'slam', a: ['swish', 'boing'] },
  'bomber:noir': { s: () => { N(0.025, 0.16, 2600, 0.5); N(0.06, 0.16, 800, 0.8, 0, 300); T(130, 0.05, 'sine', 0.1, -70); }, st: () => N(0.04, 0.1, 1500, 2), e: tinkle, h: () => N(0.03, 0.08, 3000, 2), k: 'shutter', a: ['jazz', 'shutter'] },
  'heli:noir': { s: () => { N(0.05, 0.12, 1800, 0.9, 0, 600); T(rnd(180, 220), 0.05, 'sine', 0.06, -80); }, st: 'type', e: 'type', h: () => N(0.08, 0.06, 4000, 0.8), k: ['shutter', 'rip'], a: ['type', 'shutter'] },
  'bomber:slasher': { s: () => { N(0.07, 0.12, 3500, 1.5, 0, 1200); T(rnd(700, 800), 0.04, 'sawtooth', 0.03, -300); kick(0.35); }, st: 'swish', e: 'chop', h: () => { N(0.04, 0.12, 1600, 1.5); T(220, 0.05, 'square', 0.04, -120); }, k: 'chop', a: ['swish', 'chop'] },
  'heli:slasher': { s: () => { T(rnd(180, 200), 0.08, 'sawtooth', 0.05, 10); N(0.06, 0.08, 4200, 2); }, st: 'grind', e: () => spinDown(500), h: () => { N(0.05, 0.1, 5000, 2); T(2600, 0.04, 'triangle', 0.025); }, k: ['grind', 'chop'], a: 'grind' },
  'bomber:disco': { s: (n) => { T(BASS[n % 8] * 2, 0.07, 'square', 0.05); N(0.03, 0.1, 6000, 1); }, st: 'synth', e: 'funk', h: () => N(0.04, 0.1, 1800, 1.2), k: ['clap', 'synth'], a: ['funk', 'clap'] },
  'heli:disco': { s: (n) => { T(BASS[n % 8], 0.08, 'sawtooth', 0.06); N(0.02, 0.08, 7000, 1); }, st: 'scratch', e: 'recStop', h: () => N(0.06, 0.08, 1200, 1.5, 0, 2400), k: ['bass', 'scratch'], a: ['scratch', 'bass'] },
  'bomber:bit': { s: () => T(rnd(600, 700), 0.05, 'square', 0.05, -400), st: 'jump8', e: 'coin8', h: () => { N(0.04, 0.08, 2000, 1); T(200, 0.04, 'square', 0.04, -100); }, k: 'boom8', a: 'jump8' },
  'heli:bit': { s: (n) => T(n % 2 ? 988 : 1319, 0.05, 'square', 0.04), st: 'coin8', e: 'coin8', h: () => T(1976, 0.05, 'square', 0.03), k: ['coin8', 'boom8'], a: 'coin8' },
  'bomber:cat': { s: () => { T(rnd(170, 210), 0.07, 'sine', 0.09, -60); N(0.05, 0.08, 1200, 1); }, st: 'meow', e: 'purr', h: () => N(0.05, 0.08, 800, 1), k: 'meow', a: ['meow', 'purr'] },
  'heli:cat': { s: () => { T(rnd(700, 800), 0.06, 'sine', 0.04, 300); N(0.03, 0.06, 2500, 1); }, st: 'purr', e: 'meow', h: () => N(0.04, 0.07, 1600, 1.5), k: 'meow', a: ['purr', 'patter'] },
  'bomber:cash': { s: () => { N(0.05, 0.12, 2200, 0.8); T(rnd(1300, 1500), 0.04, 'triangle', 0.03); kick(0.45); }, st: 'kaching', e: 'coins', h: () => { T(rnd(2000, 2600), 0.06, 'triangle', 0.03); N(0.03, 0.06, 5000, 1.5); }, k: ['kaching', 'coins'], a: ['coins', 'kaching'] },
  'heli:cash': { s: () => { T(rnd(300, 360), 0.06, 'sawtooth', 0.04, -60); N(0.04, 0.08, 1500, 1); }, st: 'kaching', e: 'coins', h: () => T(rnd(2400, 2900), 0.07, 'triangle', 0.03), k: ['kaching', 'coins'], a: 'coins' },
  'bomber:duck': { s: () => { T(rnd(900, 1100), 0.06, 'square', 0.03, 500); N(0.05, 0.1, 1200, 1); kick(0.35); }, st: 'quack', e: 'quack', h: () => N(0.08, 0.1, 1000, 0.9, 0, 400), k: ['quack', 'splat'], a: ['quack', 'squeak'] },
  'heli:duck': { s: () => T(rnd(400, 600), 0.06, 'sine', 0.06, 600), st: 'quack', e: 'gurgle', h: () => { T(rnd(800, 1000), 0.04, 'sine', 0.05, -500); N(0.02, 0.08, 3000, 1); }, k: 'quack', a: 'quack' },
  'bomber:cow': { s: () => { N(0.07, 0.13, 700, 0.6); T(rnd(140, 170), 0.07, 'sine', 0.08, -60); }, st: 'moo', e: 'cowbell', h: () => N(0.07, 0.07, 3000, 0.8), k: 'moo', a: ['moo', 'cowbell'] },
  'heli:cow': { s: () => { T(rnd(220, 260), 0.04, 'triangle', 0.06, -100); N(0.03, 0.1, 1400, 2); }, st: 'hooves', e: 'moo', h: () => N(0.07, 0.09, 1100, 1), k: 'moo', a: ['hooves', 'cowbell'] },
  'bomber:doodle': { s: () => { N(0.06, 0.1, 3800, 2, 0, 2400); T(rnd(300, 360), 0.03, 'triangle', 0.04); }, st: 'pencil', e: 'scratch', h: () => N(0.05, 0.08, 2000, 2), k: () => rep(3, 0.08, (i, w) => N(0.07, 0.06, 1800, 1.5, w)), a: ['pencil', 'scratch'] },
  'heli:doodle': { s: () => { N(0.06, 0.1, 1600, 1.5); T(rnd(400, 500), 0.04, 'triangle', 0.03, -100); }, st: 'pencil', e: 'stamp', h: () => N(0.05, 0.07, 2600, 2), k: ['pencil', 'stamp'], a: 'pencil' },
};
const gunPlay = (f, n) => { if (!f) return; if (Array.isArray(f)) f = f[(Math.random() * f.length) | 0]; if (typeof f === 'string') sfx.kit(f); else f(n); };
export const sfx = {
  throw: () => tone(700, 0.08, 'triangle', 0.05, -300),
  hit: () => { if (real('hit')) return; const k = Math.random(); if (k < 0.5) tone(200, 0.1, 'square', 0.06, -100); else if (k < 0.8) { tone(rnd(150, 185), 0.12, 'triangle', 0.09, -80); noise(0.03, 0.05, rnd(1500, 2600), 1.5); } else { tone(240, 0.07, 'square', 0.05, -130); tone(120, 0.1, 'triangle', 0.06, -50); } }, /* the old knock, a duller thud with a tick on it, or a quick double */
  kill: () => { tone(300, 0.15, 'sawtooth', 0.06, -200); setTimeout(() => tone(150, 0.2, 'sawtooth', 0.05, -100), 60); },
  hurt: () => tone(120, 0.25, 'sawtooth', 0.1, -60),
  help: (vol = 0.05) => { tone(660, 0.12, 'square', vol); setTimeout(() => tone(880, 0.2, 'square', vol, -20), 130); },
  // caught by a zombie: thud + scream-ish slide
  bonecrack: () => { const n = 1 + ((Math.random() * 3) | 0); let w = 0; for (let i = 0; i < n; i++) { noise(0.012 + Math.random() * 0.012, 0.17, 2300 + Math.random() * 2200, 2.5, w); tone(130 + Math.random() * 90, 0.035, 'triangle', 0.055, -60, master, w); w += 0.03 + Math.random() * 0.035; } }, /* (Dec 19 2026, Horde Havoc!: a joint going the wrong way, one to three dry clicks with a dull knock under each; never the same twice) */
  caught: () => { noise(0.25, 0.25, 300, 0.7); tone(220, 0.5, 'sawtooth', 0.12, 300); setTimeout(() => tone(90, 0.4, 'square', 0.1, -50), 120); },
  step: () => { stepFlip = !stepFlip; noise(0.06, 0.07, stepFlip ? 900 : 700, 2); },
  // a zombie. big: a giant or a boss: one loud, deep voice. A recording where the game has asked for them (Zombie Air Raid; the cemetery in Tornado Time!), otherwise the code-made groan
  groan: (big = false, near = 1) => { if (real(big ? 'giant' : 'groan', near) || wantReal.groan) return; /* near: 1 right beside it, less the further off (so a giant sounds like it is where it is) */ const f = (big ? 52 : 70) + Math.random() * 40, k = Math.random(); if (k < 0.5) { tone(f, 0.6, 'sawtooth', 0.05, 25); tone(f * 1.5, 0.5, 'triangle', 0.03, -15); } else if (k < 0.8) { tone(f * 0.85, 0.95, 'sawtooth', 0.05, -10); tone(f * 1.27, 0.8, 'triangle', 0.028, -8, master, 0.05); } else { tone(f * 1.25, 0.32, 'sawtooth', 0.055, -32); tone(f * 2.5, 0.2, 'triangle', 0.02, -40); } },
  pickup: () => { tone(520, 0.08, 'square', 0.05); setTimeout(() => tone(780, 0.1, 'square', 0.05), 80); setTimeout(() => tone(1040, 0.15, 'square', 0.05), 160); },
  wave: () => { tone(440, 0.12, 'square', 0.05); setTimeout(() => tone(660, 0.12, 'square', 0.05), 120); setTimeout(() => tone(880, 0.2, 'square', 0.05), 240); },
  boom: () => { if (real('boom')) return; boomMake(); },
  // a small explosion: the second pop after a big one, a gun firing, a small thing going up
  blast: () => { if (real('blast')) return; blastMake(); },
  // somebody shouting as they run (only as a recording: people were silent before)
  scream: () => true, /* a single cry over a shout bubble: silent. Sean preferred the recorded crowd, far off, to voices made in code */
  whoosh: () => { if (real('whoosh')) return; if (Math.random() < 0.35) return noise(0.35, 0.12, 600, 0.6); const up = Math.random() < 0.5, a = rnd(420, 700), b = rnd(950, 1500); noise(rnd(0.3, 0.44), 0.12, up ? a : b, rnd(0.6, 1.1), 0, up ? b : a); }, /* the old steady rush, or one that rises or falls as it goes by */
  // a button being pushed in: a short, soft thock
  click: () => { tone(1500, 0.025, 'square', 0.018); tone(420, 0.06, 'triangle', 0.04, -180); },
  // points: a soft two-note coin blip that climbs with the combo; at most four a second so it stays in the background
  coin: (chain = 0) => { if (!ctx || ctx.currentTime - coinT < 0.25) return; coinT = ctx.currentTime; const k = Math.pow(1.05, Math.min(chain, 10)); tone(988 * k, 0.04, 'triangle', 0.016); tone(1319 * k, 0.08, 'triangle', 0.014, 0, master, 0.04); },
  // a power-up: a quick rising arpeggio
  power: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.09, 'square', 0.03, 0, master, i * 0.06)); tone(1568, 0.22, 'triangle', 0.035, 0, master, 0.24); },
  // a giant footstep (deeper for a bigger monster) and a wing beat
  // a giant footstep: a mid-range thud you can hear on a phone speaker (deep bass alone doesn't play on phones), deeper as it grows
  stomp: (size = 1) => { const f = Math.max(70, 150 - size * 8); tone(f, 0.16, 'triangle', 0.16, -f * 0.5); noise(0.12, 0.2, 260, 0.8); tone(f * 2.2, 0.05, 'square', 0.03, -f); },
  // a building coming down: a gravelly crunch; throttled so a row of houses doesn't stack into noise
  crunch: (big = false) => { if (real(big ? 'collapse' : 'crunch')) return; if (!ctx || ctx.currentTime - crunchT < 0.06) return; crunchT = ctx.currentTime; noise(big ? 0.45 : 0.28, big ? 0.24 : 0.165, 380 + Math.random() * 300, 0.6); tone(big ? 90 : 130, 0.2, 'sawtooth', 0.038, -50); /* (Dec 17 2026: a quarter quieter, with the booms) */
    const n = (big ? 4 : 2) + ((Math.random() * 3) | 0); for (let i = 0; i < n; i++) noise(rnd(0.03, 0.08), (big ? 0.09 : 0.068) * rnd(0.5, 1), rnd(350, 1900), 1.4, rnd(0.04, big ? 0.6 : 0.3)); /* rubble settling: a few grains, never the same */
    if (big) { tone(rnd(55, 70), 0.6, 'sawtooth', 0.07, -18); noise(0.5, 0.14, rnd(120, 180), 0.5, 0.05); if (Math.random() < 0.4) for (let i = 0; i < 3; i++) tone(rnd(2200, 3600), 0.05, 'triangle', 0.014, 0, master, rnd(0.1, 0.5)); } }, /* a big building: a low rumble under it, and sometimes glass */
  flap: () => { noise(0.18, 0.12, 520, 0.7); tone(180, 0.12, 'triangle', 0.05, -60); },
  thud: () => { tone(rnd(70, 86), 0.34, 'sine', 0.15, -34); noise(0.22, 0.2, rnd(220, 300), 0.8); tone(150, 0.06, 'triangle', 0.05, -70); }, /* the Stone Age: a catapult letting go of a boulder, a dull whump with no bang (code-made) */
  laser: () => laserMake(),
  pew: (v = 1) => { tone(rnd(1300, 1600), 0.09, 'sawtooth', 0.03 * v, -1100); tone(rnd(2600, 3000), 0.04, 'square', 0.01 * v, -1800); }, /* Mars: a soldier's small laser bolt (v: louder, where the game's own gun sound is louder) (code-made) */
  sling: (v = 1) => { noise(0.1, 0.05 * v, rnd(700, 1000), 1.2, 0, 300); tone(rnd(150, 190), 0.07, 'sine', 0.05 * v, -60); }, /* the Stone Age: a spear or a sling stone let fly, a swish and a soft thump (code-made) */
  ray: () => laserMake(1.6), /* (Dec 17 2026, Sean: "the lasers are too loud") was 2.4 */ /* Beam 'Em Up: a tapped shot of the death ray, clear over the zap and the crunch where it lands */
  rayLite: () => { if (Math.random() < 0.5) sweep(rnd(2600, 3600), rnd(520, 760), rnd(0.07, 0.1), 'sawtooth', 0.048, 0, 0.012); else sweep(rnd(3000, 4000), rnd(700, 1000), rnd(0.06, 0.08), 'square', 0.038); }, /* the ray's own automatic shots: a short, lighter pew each, varied */
  // the big targets going up, each in its own way: a burst tank, a fire engine's two-tone horn, a police whoop, a firework, a balloon
  splash: () => { noise(1.1, 0.4, 700, 0.5); noise(1.6, 0.22, 2600, 0.6); tone(90, 0.5, 'sine', 0.12, -40); },
  neenaw: () => { if (real('siren')) return; for (let i = 0; i < 6; i++) tone(i % 2 ? 520 : 660, 0.26, 'square', 0.045, 0, master, i * 0.27); },
  whoop: () => { if (real('siren', 1, 1.07)) return; for (let i = 0; i < 4; i++) tone(520, 0.3, 'sawtooth', 0.04, 900, master, i * 0.32); },
  firework: () => { noise(0.25, 0.3, 1800, 0.8); tone(160, 0.3, 'triangle', 0.08, -90); setTimeout(() => noise(0.5, 0.1, 5200, 2), 90); },
  pop: () => noise(0.06, 0.12, 2400, 1.5),
  // one round from an aircraft's machine gun: a sharp crack, the blast of the round, a low thump, the bolt clacking, now and then a short echo
  gun: () => { const p = rnd(0.9, 1.1); noise(0.03, 0.17, 3200 * p, 0.45); noise(0.09, 0.2, 900 * p, 0.8, 0, 260); tone(150 * p, 0.08, 'sine', 0.14, -95); tone(rnd(2200, 2800), 0.012, 'square', 0.022, 0, master, 0.035); if (Math.random() < 0.3) noise(0.22, 0.045, 420, 0.7, 0.05, 180); },
  honk: () => { tone(392, 0.1, 'sawtooth', 0.05, -30); tone(311, 0.2, 'sawtooth', 0.055, -40, master, 0.12); }, // a clown's horn: two notes, the second lower
  // a ghost's wail, a radar ping, muck landing, a short circuit, the power winding down, a radio's dying static
  ghost: () => { tone(880, 1.4, 'sine', 0.05, -520); tone(660, 1.6, 'sine', 0.04, -380, master, 0.15); noise(1.2, 0.05, 500, 3); },
  ping: (i = 0) => tone(1500 - i * 60, 0.22, 'sine', 0.05, -250),
  splat: () => { noise(0.5, 0.35, 300, 0.6); tone(70, 0.4, 'sawtooth', 0.1, -30); },
  zap: (v = 1) => { if (Math.random() < 0.5) { noise(0.14, 0.22 * v, 3200, 3); tone(110, 0.16, 'square', 0.05 * v, 60); } else { noise(0.09, 0.2 * v, rnd(2600, 4200), 3); noise(0.08, 0.16 * v, rnd(2600, 4200), 3, 0.05); tone(140, 0.12, 'square', 0.045 * v, 90); } }, /* v: how loud (the death ray's crackle is quieter than a zap on its own) */ /* the old buzz, or a double crackle */
  powerdown: () => tone(420, 1.3, 'sawtooth', 0.06, -370),
  static: () => { noise(1.3, 0.28, 3400, 0.4); tone(1900, 0.9, 'sawtooth', 0.03, -1600); },
  over: () => { tone(300, 0.3, 'sawtooth', 0.08, -150); setTimeout(() => tone(200, 0.5, 'sawtooth', 0.08, -150), 250); },
  // the end of a round (endFx.js): a firework's whistle up, its bang (and crackle), an arcade fanfare for a win, a sad wah-wah-wah-waaah for a loss
  // the aircraft skins' weapons (air/skinFx.js)
  jingle: () => { [1568, 2093, 2637, 3136, 2637].forEach((f, i) => tone(f, 0.18, 'triangle', 0.035, 0, master, i * 0.07)); for (let i = 0; i < 6; i++) noise(0.05, 0.04, 7000, 2, i * 0.05); },
  freeze: () => { noise(0.6, 0.12, 5200, 2, 0, 1400); tone(2600, 0.7, 'sine', 0.02, -1900); },
  iceCrack: () => { for (let i = 0; i < 3; i++) noise(0.04, 0.16, rnd(2800, 4200), 3, i * rnd(0.05, 0.11)); },
  shatter: () => { noise(0.4, 0.26, 4200, 1, 0, 9000); for (let i = 0; i < 7; i++) tone(rnd(2000, 4400), 0.12, 'triangle', 0.025, 0, master, Math.random() * 0.35); },
  fizz: () => { noise(0.9, 0.07, 4200, 0.8, 0, 2400); },
  bubble: () => { tone(rnd(280, 560), 0.09, 'sine', 0.05, rnd(300, 500)); },
  alarm: () => { for (let i = 0; i < 3; i++) { tone(880, 0.14, 'square', 0.035, 0, master, i * 0.32); tone(660, 0.14, 'square', 0.035, 0, master, i * 0.32 + 0.16); } },
  roar: () => { noise(1.1, 0.2, 180, 0.7, 0, 1100); tone(55, 1.1, 'sawtooth', 0.05, 45); },
  slide: () => { tone(500, 0.42, 'sine', 0.04, 950); },
  gunfx: (part, id, n = 0) => { if (!ctx) return; const g = GS[id] || GS[String(id).split(':')[0] + ':plain'] || GS['bomber:plain']; gunPlay({ shot: g.s, start: g.st, end: g.e, hit: g.h, kill: g.k, accent: g.a }[part], n); }, /* Zombie Air Raid's nose gun, in the aircraft skin's own sounds (GS above) */
  kit: (n) => { const f = KIT[n]; if (!f || !ctx) return; const t = ctx.currentTime; if (t - (kitLast[n] ?? -1) < 0.06) return; if (t - kitWin > 0.12) { kitWin = t; kitN = 0; } if (++kitN > 4) return; kitLast[n] = t; f(); }, /* the skin weapons' sounds, by name (KIT above); the same one not twice in 60 ms, at most 4 starting in 120 ms, so shows on top of each other stay listenable */
  fwLaunch: () => { tone(rnd(600, 800), 0.55, 'sine', 0.018, rnd(500, 800)); noise(0.5, 0.02, 2600, 2, 0, 5200); },
  fwBang: (crackle) => { noise(0.5, 0.2, rnd(450, 700), 0.5, 0, 110); tone(rnd(65, 85), 0.32, 'sine', 0.11, -35); if (crackle) for (let i = 0; i < 9; i++) noise(0.03, 0.05, rnd(3000, 6500), 1, 0.3 + Math.random() * 0.7); },
  fanfare: () => { [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.22], [784, 0.12], [1047, 0.55]].reduce((w, [f, d]) => { tone(f, d, 'square', 0.035, 0, master, w); tone(f / 2, d, 'triangle', 0.04, 0, master, w); return w + d * 0.95; }, 0); },
  lose: () => { [392, 370, 349].forEach((f, i) => tone(f, 0.34, 'sawtooth', 0.045, -8, master, i * 0.38)); tone(330, 1.1, 'sawtooth', 0.045, -70, master, 1.14); },
  // lightning. big: a strike that hits something, always heard in full; otherwise a bolt in passing, quiet, at most one every 0.6 s
  thunder: (big = false) => { if (!ctx) return false; if (big && real('thunder')) return true; if (!big) { if (ctx.currentTime < thunderT) return true; thunderT = ctx.currentTime + 0.6; } strikeMake(big); return true; },
};

// ---------- the recordings (Nov 2026) ----------
// Almost every sound in the games is made in code, above. A few are recordings, where Sean preferred them: the storm's wind,
// the crowd, the zombies. A game names the ones it wants (readySfx(['wind', 'crowd'])) and only those are fetched; until a
// file has loaded, or if it is missing, the code-made sound plays where there is one. Files: public/sfx (sources: public/sfx/CREDITS.txt).
const REAL_ON = true; /* the code's own switch: false and no recording is ever fetched or played */
const SFX_SWITCH = false; /* the NEW / CLASSIC switch and EFFECTS VOL of test build 1: kept, but not in the menu, now that the mix is fixed */
let sfxStyle = 'new'; /* (what that switch saved, oo_sfx, is no longer read: a phone left on CLASSIC would never play these) */
export const sfxNew = () => REAL_ON && sfxStyle === 'new';
// one-shots, by the name the games ask for: [file or files, loudness, slowest and fastest speed it is played at, least seconds between two, most playing at once]
// (a list of files is a set: a different one of them each time, never the same twice running)
const seq = (p, n) => Array.from({ length: n }, (v, i) => p + (i + 1) + '.mp3');
const GROANS = seq('groan/g', 24);
const REAL = { groan: [GROANS, 0.08, 0.92, 1.08, 0.12, 3], giant: [GROANS, 0.36, 0.6, 0.72, 0.5, 2] }; /* giant: the same voices slowed right down, so deeper, and much louder: one at a time */
// sounds that keep going. LOOP_LP: played through a low-pass filter at this many Hz, which muffles it as distance does
const LOOPS = { wind: 'wind.wav', crowd: 'crowd.wav' }, LOOP_LP = { crowd: 1300 };
const realRaw = {}, realBuf = {}, realAt = {}, realLast = {}, realVoices = {}, loopsOn = {}; let realBus = null, realOut = null, realAsked = false, realBusy = false;
// how loud the recordings play as a whole (EFFECTS VOL in the SOUNDS menu): they are new and their level against the music is a guess, so the player can turn them down. The code-made sounds are not touched
const SFX_VOLS = [['LOW', 0.4], ['MED', 0.7], ['FULL BLAST', 1]]; let sfxVolI = 2; /* (oo_sfx_vol is no longer read either) */
export const sfxVolName = () => SFX_VOLS[sfxVolI][0];
export function cycleSfxVol() { sfxVolI = (sfxVolI + 1) % SFX_VOLS.length; try { localStorage.setItem('oo_sfx_vol', sfxVolI); } catch { /* ignore */ } if (realOut) realOut.gain.value = SFX_VOLS[sfxVolI][1]; return sfxVolName(); }
// fetch the files (a game calls readySfx() as it starts; the menus never do, so they load nothing), then decode them one at a
// time once the sound engine exists. A sound asked for before its recording is ready is simply the code-made one
const wantReal = {}, realFetched = {};
function loadReal(names = []) { if (!sfxNew() || typeof fetch === 'undefined') return; for (const n of names) { wantReal[n] = 1; for (const f of (REAL[n] ? [].concat(REAL[n][0]) : LOOPS[n] ? [LOOPS[n]] : [])) { if (realFetched[f]) continue; realFetched[f] = 1; fetch('sfx/' + f).then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => { if (a) { realRaw[f] = a; decodeReal(); } }).catch(() => { /* that sound stays code-made */ }); } } }
async function decodeReal() { if (realBusy || !ctx) return; realBusy = true; for (;;) { const f = Object.keys(realRaw)[0]; if (!f) break; const a = realRaw[f]; delete realRaw[f]; try { realBuf[f] = await new Promise((ok, no) => { const p = ctx.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(() => {}); }); } catch { /* that sound stays code-made */ } } realBusy = false; }
export function readySfx(names) { loadReal(names); }
// play a recording. True: it is taken care of (played, or too soon after the last one to play again); false: play the code-made sound
function real(name, vol = 1, rate = 0) { if (!ctx || !sfxNew()) return false; const r = REAL[name]; if (!r) return false; let fl = r[0]; if (Array.isArray(fl)) { const have = fl.filter((f) => realBuf[f] && f !== realLast[name]); if (!have.length) return false; fl = have[(Math.random() * have.length) | 0]; }
  const buf = realBuf[fl]; if (!buf) return false; const t = ctx.currentTime; if (t - (realAt[name] == null ? -9 : realAt[name]) < r[4]) return true; realAt[name] = t; realLast[name] = fl;
  const v = realVoices[name] || (realVoices[name] = []); while (v.length >= r[5]) { const o = v.shift(); try { o.g.gain.setTargetAtTime(0, t, 0.03); o.s.stop(t + 0.15); } catch { /* ignore */ } } /* (too many at once: the oldest fades out) */
  const s = ctx.createBufferSource(), g = ctx.createGain(), o = { s, g }; realN[name] = (realN[name] || 0) + 1; s.buffer = buf; s.playbackRate.value = rate || r[2] + Math.random() * (r[3] - r[2]); g.gain.value = r[1] * vol * (0.85 + Math.random() * 0.15); s.connect(g).connect(realBus); s.start(t); v.push(o); s.onended = () => { const i = v.indexOf(o); if (i >= 0) v.splice(i, 1); }; return true; }
// a looping recording at a loudness (0 = silent) and speed. True: the recording is carrying this sound; false: it cannot (CLASSIC, or not loaded), so the code-made one must
function realLoop(kind, level, rate = 1, tc = 0.25) { const buf = ctx && sfxNew() ? realBuf[LOOPS[kind]] : null; let L = loopsOn[kind]; if (!buf) { if (L) L.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); return false; }
  if (!L) { if (level <= 0) return true; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = true; g.gain.value = 0; if (LOOP_LP[kind]) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = LOOP_LP[kind]; s.connect(lp).connect(g); } else s.connect(g); g.connect(realBus); s.start(0, Math.random() * buf.duration); L = loopsOn[kind] = { s, g }; } /* (it starts somewhere in the middle, a different place each time) */
  const t = ctx.currentTime; L.g.gain.setTargetAtTime(Math.max(0, level), t, tc); L.s.playbackRate.setTargetAtTime(Math.max(0.4, Math.min(2.5, rate)), t, 0.2); return true; }
export const hasLoop = (kind) => !!(ctx && sfxNew() && realBuf[LOOPS[kind]]);
// NEW or CLASSIC, from the pause menu's SOUNDS screen. CLASSIC hushes every recording that is still going; the code-made sounds take over at the games' next call
export function setSfxStyle(v) { sfxStyle = v === 'classic' ? 'classic' : 'new'; try { localStorage.setItem('oo_sfx', sfxStyle); } catch { /* ignore */ } if (sfxNew()) { loadReal(); decodeReal(); } else if (ctx) for (const k of Object.keys(loopsOn)) loopsOn[k].g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); }
// people running from you: a crowd's shouting, louder the more of them are in a panic (level 0..1). A game calls this every frame it has people; when the calls stop (the round is over) it fades out by itself
// for tests: what has loaded, what is looping and how loud, how many of each one-shot have played
const realN = {}; if (typeof window !== 'undefined') window.__sfx = { ctx: () => ctx, out: () => master, songNow: () => (song ? (song.paused ? "paused" : "playing") : "none"), crowd: (n, g) => crowdHit(n, g), crowdNow: () => (loopsOn.crowd ? +loopsOn.crowd.g.gain.value.toFixed(3) : 0), horde: (v, n) => setHorde(v, n), saucerSet: (a2, b2, c2) => setSaucer(a2, b2, c2), hordeNow: () => [+hordeLv.toFixed(2), hordeLive], wants: () => Object.keys(wantReal), saucer: () => (ufoS ? [+ufoS.out.gain.value.toFixed(3), +ufoS.bo.gain.value.toFixed(3)] : [0, 0]), sfx: () => sfx, ready: () => Object.keys(realBuf).sort(), loops: () => { const o = {}; for (const k of Object.keys(loopsOn)) o[k] = +loopsOn[k].g.gain.value.toFixed(3); return o; }, played: () => Object.assign({}, realN), style: () => sfxStyle, setStyle: (v) => setSfxStyle(v), engine: () => (eng ? +eng.out.gain.value.toFixed(3) : 0), state: () => (ctx ? ctx.state : 'none') };
// ---------- the crowd and the horde: recordings, kept low and muffled so they sit in the distance ----------
const CROWD_VOL = 0.075, HORDE_VOL = 0.04;
let crowdNeed = 0, crowdNeedAt = 0, crowdMin = 1, crowdEnd = 0, crowdNext = 0, hordeLv = 0, hordeWant = 3, hordeAt = 0, hordeLive = 0, farTick = 0;
// five times a second: the horde's voices that are due, and anything a game has stopped asking for fades away by itself
function farSounds() { if (farTick) return; farTick = setInterval(() => { if (!ctx || ctx.state !== 'running' || sfxPaused) return; const t = ctx.currentTime;
    if (crowdNeed >= crowdMin && t >= crowdNext && t - crowdNeedAt < 1) { const k = Math.min(1, crowdNeed / 5); realLoop('crowd', CROWD_VOL * (0.5 + 0.5 * k), 1, 0.12); crowdEnd = t + 1.2 + 0.8 * k; crowdNext = crowdEnd + 5; crowdNeed = 0; } /* enough people were just caught: the crowd cries out, more of it the more were caught, then no more for five seconds */
    if (crowdEnd && t >= crowdEnd) { realLoop('crowd', 0, 1, 0.45); crowdEnd = 0; }
    if (t - hordeAt > 0.6) hordeLv = 0;
    if (hordeLv > 0.02) { const have = GROANS.filter((f) => realBuf[f]); for (let i = 0; i < 5 && hordeLive < hordeWant && have.length; i++) hordeVoice(have[(Math.random() * have.length) | 0], hordeLv, hordeWant); } /* as many voices as there are zombies to make them, 3 to 18 at once; five more at most each time round so they do not all start together */
    if (ufoS && ufoS.on && t - ufoS.at > 0.6) setSaucer(0); }, 200); }
// n people were just caught (swept up by the storm, pulled into the beam, trodden on). group: how many it takes, within a second or so, before the crowd is heard at all
export function crowdHit(n = 1, group = 1) { if (!ctx || menuQuiet) return; const t = ctx.currentTime; if (t - crowdNeedAt > 1.5) crowdNeed = 0; crowdNeed += n; crowdNeedAt = t; crowdMin = group; farSounds(); }
// a horde of zombies (level 0..1 = how near it is and how many). Each voice is one of the recorded groans at its own pitch; the further off, the quieter and duller
function hordeVoice(file, lv, want = 8) { const t = ctx.currentTime + rnd(0, 0.18), s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = realBuf[file]; s.playbackRate.value = rnd(0.78, 1.08); lp.type = 'lowpass'; lp.frequency.value = 900 + 700 * lv; g.gain.value = HORDE_VOL * (0.3 + 0.7 * lv) * rnd(0.6, 1) * Math.pow(8 / Math.max(8, want), 0.35); /* (a bigger horde is more voices, each a little quieter: thicker, and only somewhat louder) */ s.connect(lp).connect(g).connect(realBus); s.start(t); hordeLive++; s.onended = () => { hordeLive--; }; }
// count: how many zombies are near (the number of voices follows it); left out, the number follows the level
export function setHorde(level, count = -1) { if (!ctx) return; hordeLv = menuQuiet ? 0 : Math.max(0, Math.min(1, level)); hordeWant = count < 0 ? Math.round(3 + 7 * hordeLv) : Math.max(3, Math.min(10, Math.round(3 + count / 8))) /* (Dec 15 2026, Sean: too many noises with 500 zombies) 10 voices at most, was 18 */; hordeAt = ctx.currentTime; farSounds(); }
// ---------- the saucer (Beam 'Em Up!): a wobbling hum while it flies, higher and faster the quicker it goes, and the beam's shimmer on top ----------
// level 0..1 the hum, speed 0..1 how fast it is going, beam 0..1 the beam. Called every frame of a round; it fades by itself when the calls stop
let ufoS = null;
export function setSaucer(level, speed = 0, beam = 0) { if (!ctx) return; farSounds(); const lv = menuQuiet ? 0 : Math.max(0, Math.min(1, level)), sp = Math.max(0, Math.min(1, speed)), bm = menuQuiet ? 0 : Math.max(0, Math.min(1, beam)), t = ctx.currentTime;
  if (!ufoS) { if (!lv && !bm) return; const osc = (type, fr) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = fr; o.start(); return o; }, gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    /* the hum: two notes a fifth apart that throb together, with a thin whirr above that wavers */
    const a = osc('triangle', 196), b = osc('triangle', 294), w = osc('sine', 740), trem = osc('sine', 7), tremAmt = gain(0.35), vib = osc('sine', 0.7), vibAmt = gain(18), hum = gain(0.6), whirr = gain(0.2), lo = ctx.createBiquadFilter(), out = gain(0); lo.type = 'lowpass'; lo.frequency.value = 1100;
    trem.connect(tremAmt).connect(hum.gain); vib.connect(vibAmt).connect(w.frequency); a.connect(hum); b.connect(hum); hum.connect(lo).connect(out); w.connect(whirr).connect(out); out.connect(master);
    /* the beam: a bright pair of notes that flutter and sway, and little rising pings as it pulls things up */
    const c = osc('sine', 660), d = osc('triangle', 990), sh = osc('sine', 13), shAmt = gain(0.4), sw = osc('sine', 0.9), swC = gain(40), swD = gain(60), bt = gain(0.6), bo = gain(0);
    sh.connect(shAmt).connect(bt.gain); sw.connect(swC).connect(c.frequency); sw.connect(swD).connect(d.frequency); c.connect(bt); d.connect(bt); bt.connect(bo).connect(master);
    ufoS = { a, b, w, trem, out, bo, at: t, on: false, ping: 0, pi: 0 }; }
  const S = ufoS; S.at = t; S.on = lv > 0 || bm > 0; S.out.gain.setTargetAtTime(lv * 0.05, t, 0.2); S.bo.gain.setTargetAtTime(bm * 0.06, t, 0.08);
  S.a.frequency.setTargetAtTime(196 * (1 + 0.25 * sp), t, 0.2); S.b.frequency.setTargetAtTime(294 * (1 + 0.25 * sp), t, 0.2); S.w.frequency.setTargetAtTime(740 + 260 * sp, t, 0.25); S.trem.frequency.setTargetAtTime(7 + 5 * sp, t, 0.25);
  if (bm > 0 && t >= S.ping && ctx.state === 'running') { S.ping = t + 0.13; const N = [784, 988, 1175, 1480, 1760, 1976]; tone(N[S.pi++ % N.length], 0.14, 'sine', 0.012 * bm); } }

// ---------- seeding planes: an air-raid siren when one is on its way, and a propeller drone that swells as it closes ----------
// siren: a wailing rise and fall, twice, through a soft low-pass so it reads as distant
export function siren(vol = 0.06) {
  if (!ctx || menuQuiet) return; const t = ctx.currentTime; const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o2.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 1400;
  for (const osc of [o, o2]) { const k = osc === o ? 1 : 1.5; osc.frequency.setValueAtTime(280 * k, t); for (let i = 0; i < 2; i++) { osc.frequency.linearRampToValueAtTime(760 * k, t + i * 1.5 + 0.9); osc.frequency.linearRampToValueAtTime(300 * k, t + i * 1.5 + 1.5); } }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.25); g.gain.setValueAtTime(vol, t + 2.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.1);
  o.connect(f); o2.connect(f); f.connect(g).connect(master); o.start(t); o2.start(t); o.stop(t + 3.2); o2.stop(t + 3.2);
}
// engine: two detuned saws chopped by a fast propeller tremolo; level 0..1 (0 = silent), pitch ~1 (doppler)
let eng = null, engLv = 0;
// which aircraft: the bomber and the army's planes ('plane'), your helicopter ('heli'), the saucer and its beam ('beam'). With effects on NEW each has
// its own recording; on CLASSIC, or until its file has loaded, all three are the one code-made drone below, told apart by pitch as they always were
const ENG = { plane: [1.5, 1], heli: [1.6, 0.8], beam: [0.6, 2.4] }; /* (how loud the recording plays for a level; the drone pitch at which it plays at its own speed) */
export function setEngine(kind, level, pitch = 1) { if (!ctx) return; const lv = menuQuiet ? 0 : Math.max(0, Math.min(1, level)), K = ENG[kind] || ENG.plane; engLv = lv;
  for (const k of Object.keys(ENG)) if ((k !== kind || lv <= 0) && loopsOn[k]) realLoop(k, 0);
  if (lv <= 0 && ufoS && ufoS.on) setSaucer(0); /* (setPlaneEngine(0) is every game's "engines off": the saucer's hum goes with it) */
  if (lv > 0 && realLoop(kind, Math.min(1, lv * K[0]), pitch / K[1])) { if (eng && eng.level > 0) { eng.level = 0; eng.out.gain.setTargetAtTime(0, ctx.currentTime, 0.12); } return; }
  engSynth(lv, pitch); }
export function setPlaneEngine(level, pitch = 1) { setEngine('plane', level, pitch); }
function engSynth(level, pitch = 1) {
  if (!eng) { const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), chop = ctx.createGain(), lfo = ctx.createOscillator(), lfoAmt = ctx.createGain(), out = ctx.createGain();
    a.type = b.type = 'sawtooth'; a.frequency.value = 88; b.frequency.value = 91.5; f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 2;
    lfo.frequency.value = 24; lfoAmt.gain.value = 0.45; chop.gain.value = 0.55; lfo.connect(lfoAmt).connect(chop.gain); out.gain.value = 0;
    a.connect(f); b.connect(f); f.connect(chop).connect(out).connect(master); a.start(); b.start(); lfo.start(); eng = { a, b, f, lfo, out, level: 0 }; }
  const t = ctx.currentTime, lv = Math.max(0, Math.min(1, level)); eng.level = lv;
  eng.out.gain.setTargetAtTime(lv * 0.16, t, 0.12); eng.a.frequency.setTargetAtTime(88 * pitch, t, 0.15); eng.b.frequency.setTargetAtTime(91.5 * pitch, t, 0.15);
  eng.lfo.frequency.setTargetAtTime(24 * pitch, t, 0.15); eng.f.frequency.setTargetAtTime(380 + lv * 500, t, 0.15);
}
export function planeEngineLevel() { return engLv; }
// the storm's wind: a faint, steady rush of soft noise that swells and thins in slow gusts while its whistle wanders.
// level 0..1 is how loud (0 = silent); size 0..1 lowers its note as the storm grows
let wind = null, windLv = 0;
export function setWind(level, size = 0) {
  if (!ctx) return; const lv = menuQuiet ? 0 : Math.max(0, Math.min(1, level)), sz = Math.max(0, Math.min(1, size)); windLv = lv;
  if (realLoop('wind', lv * 0.25, 1 - sz * 0.2)) { if (wind && wind.level > 0) { wind.level = -1; wind.out.gain.setTargetAtTime(0, ctx.currentTime, 0.3); wind.gustAmt.gain.setTargetAtTime(0, ctx.currentTime, 0.3); } return; } /* NEW: a recording of wind, a little lower as the storm grows */
  if (!wind) { if (!lv) return; const len = ctx.sampleRate * 4, fade = (ctx.sampleRate * 0.25) | 0, raw = new Float32Array(len + fade), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < raw.length; i++) { const w = Math.random() * 2 - 1; b = (b + 0.04 * w) / 1.04; raw[i] = b * 3 + w * 0.1; } // mostly low rumble with a little hiss on top
    for (let i = 0; i < len; i++) d[i] = i < fade ? raw[i] * (i / fade) + raw[len + i] * (1 - i / fade) : raw[i]; // the start is blended with what would have come after the end, so the loop has no seam
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), lo = ctx.createBiquadFilter(), out = ctx.createGain(), gust = ctx.createOscillator(), gustAmt = ctx.createGain(), sweep = ctx.createOscillator(), sweepAmt = ctx.createGain();
    src.buffer = buf; src.loop = true; band.type = 'bandpass'; band.frequency.value = 600; band.Q.value = 0.6; lo.type = 'lowpass'; lo.frequency.value = 1800; out.gain.value = 0;
    gust.frequency.value = 0.21; gustAmt.gain.value = 0; gust.connect(gustAmt).connect(out.gain); sweep.frequency.value = 0.13; sweepAmt.gain.value = 150; sweep.connect(sweepAmt).connect(band.frequency);
    src.connect(band).connect(lo).connect(out).connect(master); src.start(); gust.start(); sweep.start(); wind = { out, band, gustAmt, level: -1, size: -1 }; }
  if (Math.abs(lv - wind.level) < 0.004 && Math.abs(sz - wind.size) < 0.01) return; wind.level = lv; wind.size = sz;
  const t = ctx.currentTime, v = lv * 0.085; wind.out.gain.setTargetAtTime(v, t, 0.45); wind.gustAmt.gain.setTargetAtTime(v * 0.4, t, 0.45); wind.band.frequency.setTargetAtTime(640 - sz * 240, t, 0.6);
}
export function windLevel() { return windLv; }

// Inside the frame (index.html: START, then the menu and the games load inside it) the frame owns the one radio, so the
// music never stops between pages; a page opened on its own runs its own radio as below
const FRAME = (() => { try { return window.parent !== window && window.parent.__radio ? window.parent.__radio : null; } catch { return null; } })();
// ---------- the radio: one shuffled station of every song, on every page (the menu, both games, the shop). Each page is a
// fresh load, so the station carries over in sessionStorage: same song, same spot, same shuffle. It tries to play straight
// away (fine on a computer once you've been on the site); phones and tablets pick it up at the first tap ----------
export const SONGS_ALL = ['music/tornado-alley.mp3', 'music/twister-vs-army.mp3', 'music/clean-slate.mp3', 'music/feeding-ground.mp3', 'music/stomp-the-block.mp3', 'music/saving-you-the-trouble.mp3', 'music/tatsumaki-justice.mp3', 'music/my-little-disaster.mp3', 'music/my-little-disaster-2.mp3', 'music/napalm-requiem.mp3', 'music/beam-beam-baby.mp3', 'music/little-green-man-at-the-rodeo.mp3', 'music/the-whole-damn-world.mp3', 'music/what-a-beautiful-disaster.mp3', 'music/everybodys-dead.mp3', 'music/what-fun-it-is-to-die.mp3', 'music/look-what-we-made.mp3'];
export const SONGS_TORNADO = SONGS_ALL, SONGS_KAIJU = SONGS_ALL;
const VOLS = [['LOW', 0.25], ['MED', 0.55], ['FULL BLAST', 0.95]];
let SONGS = SONGS_ALL, volV = null, radioPaused = false, order = [], song = null, songGain = null, songI = -1, repeat = false, volI = 2, resumeAt = 0, shuffle = true; const hist = []; /* (Dec 15 2026, Sean: "make the music full volume and they can turn it down if they want to") the songs start at FULL BLAST until you change it (they started at LOW before). shuffle: off = the songs play in list order. hist: the songs before this one (for ⏮) */
try { shuffle = localStorage.getItem('oo_radio_shuffle') !== '0'; } catch { /* ignore */ }
try { const v = +localStorage.getItem('oo_music_vol'); if (v >= 0 && v < VOLS.length && localStorage.getItem('oo_music_vol') !== null) volI = v; } catch { /* ignore */ }
try { const v = localStorage.getItem('oo_radio_vol'); if (v !== null && +v >= 0 && +v <= 1) volV = +v; } catch { /* ignore */ }
try { const st = JSON.parse(sessionStorage.getItem('oo_radio') || 'null'); if (st && SONGS[st.i]) { songI = st.i; resumeAt = st.t || 0; order = (st.order || []).filter((i) => SONGS[i]); repeat = !!st.rep; } } catch { /* ignore */ }
function saveRadio() { if (!song) return; try { sessionStorage.setItem('oo_radio', JSON.stringify({ i: songI, t: song.readyState >= 1 ? song.currentTime : resumeAt, order, rep: repeat })); } catch { /* ignore */ } }
addEventListener('pagehide', saveRadio); setInterval(saveRadio, 1000);
function curVol() { return volV !== null ? volV : VOLS[volI][1]; }
// how loud the music is where you are: 1 in a round, 0.5 on menus, 0 (paused) while a game is paused. The radio lives in the
// outer frame, so a page inside asks it there
let duck = 1;
export function setMusicDuck(k) { if (FRAME) return FRAME.setMusicDuck(k); if (k > 0) k = 1; /* (Dec 15 2026, Sean: "the music volume changing and starting out quieter than later actually sucks") the music is never turned down for a menu or the shop any more: it plays at the volume you set, or stops (0) */ if (awayHold >= 0) { if (!isAway() && k > 0) awayHold = -1; else k = Math.max(k, awayHold); } if (k === duck) return; const was = duck; duck = k; applyVol(); if (!song) return; if (k === 0) song.pause(); else if (was === 0 && song.paused && !musicMuted && !radioPaused && duck > 0) song.play().catch(() => {}); }
function applyVol() { const v = curVol() * duck; if (songGain) songGain.gain.value = v; else if (song) song.volume = Math.min(1, v); }
// once the sound engine is running, the song goes through it (iPad/iPhone ignore an element's volume; MUSIC: OFF covers it)
/* (Dec 15 2026, Sean on his iPad: "the music slows down and speeds up quite a lot") iPad and iPhone play a song that goes through the sound mixer in step with the page, so it drags and races whenever the game is busy, lite or not. There the song always plays straight from the device now: steady, at the device's own volume (the radio's volume steps and the quieter music under a pause are not heard there; MUSIC: OFF still works) */
const IOS = (() => { try { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch { return false; } })();
function routeSong() { if (!song || songGain || !ctx || liteNow() || IOS) return; /* (LITE: the song plays straight from the device, see unrouteSong) */ try { songGain = ctx.createGain(); ctx.createMediaElementSource(song).connect(songGain).connect(toneLP || musicSw); song.volume = 1; } catch { songGain = null; } applyVol(); }
/* an opening film can have the song heard from somewhere else (Dec 14 2026: a saucer arriving with its radio on): muffled and quiet
   (hz low, k low), eased back to open and full (20000, 1), tc seconds to get there. Only where the song goes through the sound engine */
let toneLP = null, toneG = null;
export function songTone(hz = 20000, k = 1, tc = 0.15) { if (FRAME) return FRAME.songTone ? FRAME.songTone(hz, k, tc) : undefined; if (!ctx || !songGain) return;
  try { if (!toneLP) { if (hz >= 20000 && k === 1) return; const lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.value = 20000; songGain.disconnect(); songGain.connect(lp); lp.connect(g); g.connect(musicSw); toneLP = lp; toneG = g; }
    const n = ctx.currentTime; toneLP.frequency.setTargetAtTime(Math.max(40, Math.min(20000, hz)), n, Math.max(0.005, tc)); toneG.gain.setTargetAtTime(Math.max(0, Math.min(1.5, k)), n, Math.max(0.005, tc)); } catch { /* the song plays on as it was */ } }
// LITE mode (lite.js) on a slow device: a song going through the sound mixer slows down and speeds up when the game
// struggles, so it plays straight from the device instead (iPad/iPhone then keep it at the device's own volume). A song
// already in the mixer can't come out of it: a fresh player takes over where it was, at the next tap (iPad/iPhone only let
// a new player start from a tap)
let unroutePending = false;
function unrouteSong() { unroutePending = false; if (!song || !songGain) return; const old = song, t = old.currentTime, was = !old.paused;
  try { songGain.disconnect(); } catch { /* ignore */ } songGain = null; old.pause();
  song = new Audio(); song.preload = 'auto'; song.loop = old.loop; song.muted = old.muted; song.src = old.src; song.addEventListener('ended', () => nextSong());
  song.addEventListener('loadedmetadata', () => { try { if (t < song.duration - 1) song.currentTime = t; } catch { /* ignore */ } }, { once: true }); applyVol();
  if (was && !musicMuted && !radioPaused && duck > 0) song.play().catch(() => {}); try { old.removeAttribute('src'); old.load(); } catch { /* ignore */ } mediaInfo(); }
onLite((on) => { if (on && songGain) unroutePending = true; else if (!on && song) routeSong(); });
for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => { if (unroutePending) unrouteSong(); }, true);
function startSong() { radioPaused = false; song.src = SONGS[songI]; if (!musicMuted) song.play().catch(() => {}); mediaInfo(); }
/* the phone's lock screen, Control Center and a keyboard's media keys show the song and work the radio, as a music app's do */
let mediaSet = false, mediaEl = null;
function mediaInfo() { const ms = typeof navigator !== 'undefined' && navigator.mediaSession; if (!ms || !song) return; try {
  if (typeof MediaMetadata !== 'undefined') ms.metadata = new MediaMetadata({ title: songName(SONGS[songI] || ''), artist: 'My Little Disaster Radio', album: 'My Little Disaster', artwork: [{ src: './icon-512.png', sizes: '512x512', type: 'image/png' }, { src: './icon-192.png', sizes: '192x192', type: 'image/png' }] });
  if (!mediaSet) { mediaSet = true; const h = (a, f) => { try { ms.setActionHandler(a, f); } catch { /* not offered here */ } };
    h('play', () => { if (radioPaused) toggleRadioPause(); else wake(); }); h('pause', () => { if (!radioPaused) toggleRadioPause(); });
    h('nexttrack', () => nextSong()); h('previoustrack', () => prevSong()); }
  if (mediaEl !== song) { mediaEl = song; const el = song; for (const ev of ['play', 'pause']) el.addEventListener(ev, () => { try { if (el === song) ms.playbackState = el.paused ? 'paused' : 'playing'; } catch { /* ignore */ } }); } } catch { /* ignore */ } }
export function playSongs() {
  if (FRAME) return FRAME.playSongs();
  if (!song) { if (!SONGS[songI]) songI = onAir()[0]; /* the game opens on the first track that's on the air */ song = new Audio(); song.preload = 'auto'; song.loop = repeat || SONGS.length === 1; song.src = SONGS[songI];
    if (resumeAt > 1) { const t = resumeAt; song.addEventListener('loadedmetadata', () => { if (t < song.duration - 2) song.currentTime = t; }, { once: true }); }
    song.addEventListener('ended', () => nextSong()); applyVol(); if (!order.includes(songI)) order.push(songI); /* (the song a visit opens with counts as played) */ }
  routeSong(); song.muted = musicMuted; if (song.paused && !musicMuted && !radioPaused && duck > 0) song.play().catch(() => {}); mediaInfo();
}
// every page: try now, and again at the first tap or key (browsers block sound until then)
export function menuMusic() { if (FRAME) return FRAME.menuMusic(); unlockAudio(); playSongs(); }
export function radio() { if (FRAME) return FRAME.menuMusic(); menuMusic(); const go = () => { unlockAudio(); menuMusic(); }; /* phones only let sound start when a finger lifts (pointerup, touchend, click), not when it goes down, so listen for those too: before, the first tap was wasted and the music waited for a second */ for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, go, true); }
// shuffle: every song on the air plays once, in random order, before any song plays again (Dec 13 2026, Sean). `order` holds
// the songs already played in this round of the list (it rides along in sessionStorage, so it carries from page to page); when
// all have played it starts over, never with the song that just finished. Before, the song a visit opened with could come round
// again before the others had all played
// the radio station on the main menu can switch songs off; off songs are skipped (if all are off, everything plays)
export const songName = (src) => src === 'music/my-little-disaster-2.mp3' ? 'MY LITTLE DISASTER (KAWAII)' : src === 'music/everybodys-dead.mp3' ? "EVERYBODY'S DEAD" : src.split('/').pop().replace('.mp3', '').replace(/-/g, ' ').toUpperCase();
export function songsOff() { try { const v = JSON.parse(localStorage.getItem('oo_radio_off') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } } /* (a damaged value: every song on) */
const onAir = () => { const off = songsOff(), on = SONGS.map((_, i) => i).filter((i) => !off.includes(SONGS[i])); return on.length ? on : SONGS.map((_, i) => i); };
function pickNext() { const on = onAir(); let left = on.filter((i) => !order.includes(i) && i !== songI); if (!left.length) { order = []; left = on.filter((i) => i !== songI); if (!left.length) left = on; } return left[(Math.random() * left.length) | 0]; }
// put song i on now (back: it came off the history, so it is not added to it)
function goSong(i, back) { if (!back && songI >= 0 && songI !== i) { hist.push(songI); if (hist.length > 40) hist.shift(); } songI = i; if (!order.includes(i)) order.push(i); resumeAt = 0; startSong(); saveRadio(); }
const inOrder = () => { const on = onAir(); return on.find((i) => i > songI) ?? on[0]; };
export function nextSong() { if (FRAME) return FRAME.nextSong(); if (!song) return playSongs(); goSong(shuffle ? pickNext() : inOrder()); }
// ⏮: back to the start of this song, or (in its first three seconds) to the song before it
export function prevSong() { if (FRAME) return FRAME.prevSong ? FRAME.prevSong() : undefined; if (!song) return playSongs(); if (song.currentTime > 3 || !hist.length) { song.currentTime = 0; radioPaused = false; if (song.paused && !musicMuted && duck > 0) song.play().catch(() => {}); return; } goSong(hist.pop(), true); }
export function isShuffle() { return FRAME ? (FRAME.isShuffle ? FRAME.isShuffle() : true) : shuffle; }
export function toggleShuffle() { if (FRAME) return FRAME.toggleShuffle ? FRAME.toggleShuffle() : true; shuffle = !shuffle; try { localStorage.setItem('oo_radio_shuffle', shuffle ? '1' : '0'); } catch { /* ignore */ } return shuffle; }
export function radioRepeat() { return FRAME ? FRAME.repeat : repeat; }
export function toggleRadioRepeat() { return FRAME ? FRAME.toggleRepeat() : toggleRepeat(); }
export const isMusicMuted = () => musicMuted;
// the radio station's SKIP: the next song down the list that's on the air, and from the last one back to the first
export function skipDown() { if (FRAME) return FRAME.skipDown(); if (!song) return playSongs(); const on = onAir(); playSong(SONGS[on.find((i) => i > songI) ?? on[0]]); }
// play one song now (the radio station's ▶): the shuffle carries on from it afterwards
// the first time a game is opened, its own song comes on (after that, the usual shuffle). Returns true when it did
export function firstSong(game, src) { try { const k = 'oo_first_song_' + game; if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); } catch { return false; } playSong(src); return true; }
export function playSong(src) { if (FRAME) return FRAME.playSong(src); unlockAudio(); /* a song asked for by name wakes the sound engine it plays through: an opening film's song is the first sound of a launch, and with the engine still asleep the song sat at 0:00, silent (Dec 14 2026) */ const i = SONGS.indexOf(src); if (i < 0) return; if (!song) { playSongs(); if (!song) return; } goSong(i); }
export function songState() { if (FRAME) return FRAME.songState(); return song ? { t: song.currentTime, dur: isFinite(song.duration) ? song.duration : 0, paused: song.paused, muted: song.muted, src: SONGS[songI], loop: song.loop, vol: VOLS[volI][0], list: SONGS.length } : null; }
function toggleRepeat() { repeat = !repeat; if (song) song.loop = repeat || SONGS.length === 1; saveRadio(); return repeat; }
function cycleVol() { volI = (volI + 1) % VOLS.length; volV = null; applyVol(); try { localStorage.setItem('oo_music_vol', volI); localStorage.removeItem('oo_radio_vol'); } catch { /* ignore */ } return VOLS[volI][0]; }
// the radio station's pause button: stays paused through taps and rounds until it's pressed again, or a song is picked or skipped
export function isRadioPaused() { return FRAME ? FRAME.isRadioPaused() : radioPaused; }
export function toggleRadioPause() { if (FRAME) return FRAME.toggleRadioPause(); radioPaused = !radioPaused; if (radioPaused) { if (song) song.pause(); } else menuMusic(); return radioPaused; }
// the radio station's volume slider, 0..1
export function musicVol() { return FRAME ? FRAME.musicVol() : curVol(); }
export function setMusicVol(v) { if (FRAME) return FRAME.setMusicVol(v); volV = v; applyVol(); try { localStorage.setItem('oo_radio_vol', v); } catch { /* ignore */ } }
const volName = () => (volV !== null ? Math.round(volV * 100) + '%' : VOLS[volI][0]);
// the frame page shares its radio with the pages inside it
// wake the radio after iOS paused it (Control Center, a call, another app): resume the audio engine and the song
function wake() { unlockAudio(); if (unroutePending) unrouteSong(); /* (a tap inside a game never reaches this page's own tap listeners) */ if (song && song.paused && !musicMuted && !radioPaused && duck > 0) song.play().catch(() => {}); }
export function frameRadio() { songI = -1; resumeAt = 0; order = []; /* a fresh start of the game: back to the first track */ window.__radio = { songTone, setMusicDuck, holdDuck, wake, menuMusic, playSongs, nextSong, prevSong, isShuffle, toggleShuffle, skipDown, playSong, songState, toggleRepeat, cycleVol, isRadioPaused, toggleRadioPause, musicVol, setMusicVol, setMuted, setMusicMuted, get repeat() { return repeat; }, get volName() { return volName(); } }; }
// a game page's soundtrack: starts on the first tap and keeps going; SKIP SONG, REPEAT and VOLUME on the given screen
export function gameMusic(host, list) {
  radio();
  const row = document.createElement('div'); row.className = 'soundRow';
  const mk = (label, fn) => { const b = document.createElement('button'); b.className = 'ghost soundBtn'; b.textContent = label; b.addEventListener('click', (e) => { e.stopPropagation(); unlockAudio(); fn(b); }); row.append(b); return b; };
  mk('⏭ SKIP SONG', () => nextSong());
  const rpt = () => (FRAME ? FRAME.repeat : repeat); mk(rpt() ? '🔂 REPEAT: ON' : '🔁 REPEAT: OFF', (b) => { const on = FRAME ? FRAME.toggleRepeat() : toggleRepeat(); b.textContent = on ? '🔂 REPEAT: ON' : '🔁 REPEAT: OFF'; });
  mk('🔉 MUSIC VOL: ' + (FRAME ? FRAME.volName : volName()), (b) => { b.textContent = '🔉 MUSIC VOL: ' + (FRAME ? FRAME.cycleVol() : cycleVol()); });
  host.insertBefore(row, host.querySelector('.soundRow'));
}
// The pause menus keep every sound and music control behind one SOUNDS button: SOUND and MUSIC on / off, SKIP SONG, REPEAT,
// MUSIC VOL and RADIO STATION. Call it once soundToggle, gameMusic and radioButton have put theirs on `host`: their rows are
// moved into a menu of their own (they keep working as they were). The button carries the .soundRow class itself, so whatever
// goes in "before the sound row" later (CHOOSE SKIN) still lands in the right place
export function soundsMenu(host) { if (!host) return; const rows = [...host.querySelectorAll(':scope > .soundRow')], radioB = [...host.querySelectorAll(':scope > button')].find((b) => /RADIO STATION/.test(b.textContent)); if (!rows.length) return;
  const open = document.createElement('button'); open.className = 'ghost soundRow sndOne'; open.textContent = '🔊 SOUNDS'; host.insertBefore(open, rows[0]);
  const m = document.createElement('div'); m.className = 'psMenu sndMenu'; m.style.display = 'none'; const box = document.createElement('div'); box.className = 'psBox'; box.innerHTML = '<h2>🔊 SOUNDS</h2>'; m.appendChild(box);
  const onOff = rows.find((r) => r.querySelector('[data-k="m"]')); for (const r of [onOff, ...rows.filter((r) => r !== onOff)]) if (r) box.appendChild(r); /* SOUND and MUSIC first, then the song's own buttons */
  const fx = document.createElement('button'); fx.className = 'ghost sfxStyleBtn'; const fxDraw = () => { fx.textContent = '🎚️ EFFECTS: ' + (sfxNew() ? 'NEW' : 'CLASSIC'); }; fxDraw(); fx.addEventListener('click', (e) => { e.stopPropagation(); unlockAudio(); setSfxStyle(sfxNew() ? 'classic' : 'new'); fxDraw(); }); if (SFX_SWITCH) box.appendChild(fx);
  const fv = document.createElement('button'); fv.className = 'ghost sfxVolBtn'; const fvDraw = () => { fv.textContent = '🔉 EFFECTS VOL: ' + sfxVolName(); fv.style.display = sfxNew() ? '' : 'none'; }; fvDraw(); fv.addEventListener('click', (e) => { e.stopPropagation(); unlockAudio(); cycleSfxVol(); fvDraw(); }); fx.addEventListener('click', fvDraw); if (SFX_SWITCH) box.appendChild(fv); /* (only the recordings have this volume, so it hides on CLASSIC) */ /* NEW: the recordings; CLASSIC: every sound made in code, as before the sound pass */
  if (radioB) { box.appendChild(radioB); radioB.addEventListener('click', () => { m.style.display = 'none'; }); } /* (the radio opens over the pause menu, as it always did) */
  const back = document.createElement('button'); back.className = 'psBack'; back.textContent = 'BACK'; box.appendChild(back);
  back.addEventListener('click', (e) => { e.stopPropagation(); m.style.display = 'none'; }); open.addEventListener('click', (e) => { e.stopPropagation(); unlockAudio(); m.style.display = 'flex'; });
  for (const ev of ['pointerdown', 'pointerup', 'touchstart']) m.addEventListener(ev, (e) => e.stopPropagation()); document.body.appendChild(m); }
// the in-game SKIP SONG button: a small round button under the zoom buttons that jumps to the next song on the radio
export function skipSongBtn(host) { const b = document.createElement('button'); b.className = 'skipHud'; b.title = 'Skip song'; b.textContent = '⏭';
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); unlockAudio(); if (musicMuted) setMusicMuted(false); nextSong(); b.classList.remove('skipBump'); void b.offsetWidth; b.classList.add('skipBump'); }); host.appendChild(b); return b; }
// the old computer-made music is gone; the games and the older pages can still call these, and nothing happens
export const startMusic = () => {}, stopMusic = () => {}, setMusicChase = () => {}, setMusicTension = () => {}, setStormLevel = () => {}, stormBoost = () => {}, stormMusicState = () => ({ on: false, level: 0, boost: false });
quietWhilePaused(sfx);
