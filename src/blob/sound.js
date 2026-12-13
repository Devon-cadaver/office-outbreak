// BLOB UNLEASHED! the creature's sounds, all made in code and a little different every time. The bigger it is, the deeper.
//   reach / land: the soft wet tick of a tendril going out and sticking     strike: a tendril lashing out
//   grab: a sticky snap round a catch     gulp: the deep swallow     snap: a strand stretched until it breaks
//   coil / pounce / splat: the spring, the leap and the landing     drip / rejoin: droplets falling and melting back in
//   hurt: a wet tearing shriek     stage: the growl as it grows a size     growl(): a low predatory rumble now and then
//   swallow: a building going down the throat, a big wet GULP you can hear on a phone     chomp: the jaw clamping shut on a tower
import { keepAwake } from '../audio.js';
let ac = null, out = null, on = true, last = {};
const rnd = (a, b) => a + Math.random() * (b - a);
export function soundOn(v) { if (v != null) on = v; if (out) out.gain.value = on ? 0.9 : 0; return on; }
export function unlock() { if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; } try { ac = keepAwake(new (window.AudioContext || window.webkitAudioContext)()); } catch { return; } /* (keepAwake: it sleeps and wakes with the page, audio.js) */
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; out = ac.createGain(); out.gain.value = on ? 0.9 : 0; out.connect(comp); comp.connect(ac.destination);
  const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ac._noise = nb; }
function tone(type, f0, f1, dur, vol, when = 0, q, vib) { const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib; lg.gain.value = f0 * 0.12; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.25)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); let node = o;
  if (q) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = q; o.connect(f); node = f; } node.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); }
function noise(type, f0, f1, dur, vol, when = 0, Q = 1) { const t = ac.currentTime + when, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ac._noise; s.playbackRate.value = rnd(0.8, 1.2);
  f.type = type; f.Q.value = Q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, rnd(0, 0.5)); s.stop(t + dur + 0.05); }
const GAP = { reach: 0.07, land: 0.06, snap: 0.09, drip: 0.08, rejoin: 0.1, drag: 0.09 };
export function sfx(name, o = {}) { if (!ac || !on) return; const now = ac.currentTime; if (GAP[name]) { if (now - (last[name] || 0) < GAP[name]) return; last[name] = now; }
  const big = Math.min(1, (o.big || 0.5) / 4), p = rnd(0.88, 1.14) * (1.2 - big * 0.6);
  if (name === 'reach') { noise('bandpass', 900 * p, 2400 * p, 0.07, 0.035, 0, 3); }
  else if (name === 'land') { const v = o.soft ? 0.07 : 0.15; noise('lowpass', 1500 * p, 220, 0.11 + big * 0.1, v, 0, 2); tone('sine', 170 * p, 70, 0.1, v * 0.7); if (Math.random() < 0.4) tone('sine', 800 * p, 1400 * p, 0.04, 0.02, 0.04); }
  else if (name === 'strike') { noise('bandpass', 500 * p, 3200 * p, 0.13, 0.12, 0, 3.5); tone('sine', 240 * p, 900 * p, 0.1, 0.06); }
  else if (name === 'grab') { noise('bandpass', 2400, 800, 0.08, 0.1, 0, 4); tone('square', 480 * p, 220 * p, 0.07, 0.03, 0, 1600); tone('sine', 300 * p, 600 * p, 0.05, 0.04, 0.07); }
  else if (name === 'gulp') { const k = o.kind === 'building' ? 0.5 : o.kind === 'car' ? 0.72 : 1; tone('sine', 400 * p * k, 95 * p * k, 0.2 * (2 - k), 0.17); tone('sine', 230 * p * k, 480 * p * k, 0.08, 0.06, 0.17 * (2 - k)); noise('lowpass', 800, 140, 0.24, 0.06); if (k < 1) noise('lowpass', 2200, 90, 0.5, 0.12, 0.05, 0.8); }
  else if (name === 'snap') { const v = o.thin ? 0.035 : 0.08; tone('triangle', 1500 * p, 380 * p, 0.045, v); noise('highpass', 2600, 5000, 0.03, v * 0.8); }
  else if (name === 'coil') { tone('sine', 260 * p, 120 * p, 0.13, 0.08); noise('lowpass', 500, 1400, 0.13, 0.05); }
  else if (name === 'pounce') { noise('bandpass', 350, 2200 * p, 0.26, 0.14, 0, 1.6); tone('sawtooth', 150 * p, 330 * p, 0.24, 0.05, 0, 700); }
  else if (name === 'splat') { noise('lowpass', 2600, 110, 0.4 + big * 0.25, 0.26, 0, 1.4); tone('sine', 105 * p, 42, 0.34, 0.22); for (let i = 0; i < 5; i++) tone('sine', rnd(500, 1100), rnd(1100, 1900), 0.04, 0.025, 0.07 + i * 0.045); }
  else if (name === 'drip') { tone('sine', rnd(700, 1100) * p, rnd(1500, 2200) * p, 0.035, 0.022); }
  else if (name === 'rejoin') { tone('sine', rnd(260, 380) * p, rnd(520, 700) * p, 0.07, 0.035); }
  else if (name === 'drag') { noise('bandpass', 3200, 2000, 0.09, 0.05, 0, 6); }
  else if (name === 'hurt') { tone('sawtooth', 520 * p, 180 * p, 0.42, 0.09, 0, 1900, 31); tone('sawtooth', 790 * p, 240 * p, 0.36, 0.05, 0.02, 2400, 43); noise('bandpass', 1800, 500, 0.4, 0.14, 0, 1.2); }
  else if (name === 'smash') { noise('lowpass', 3000, 80, 0.6, 0.22, 0, 0.8); tone('sawtooth', 90, 40, 0.4, 0.06, 0, 400); }
  else if (name === 'maw') { noise('bandpass', 700 * p, 2600 * p, 0.35, 0.07, 0, 1.4); tone('sawtooth', 90 * p, 150 * p, 0.35, 0.06, 0, 500, 27); }
  else if (name === 'bite') { noise('bandpass', 2200, 500, 0.07, 0.2, 0, 2.5); tone('square', 260 * p, 80 * p, 0.09, 0.07, 0, 1200); noise('lowpass', 900, 120, 0.2, 0.1, 0.05); }
  /* the climb over a building: suction as it grips, a sticky stretch as it climbs, a heavy roll over the roof, the house creaking underneath */
  else if (name === 'suck') { noise('bandpass', 1800 * p, 300 * p, 0.16, 0.1, 0, 3); tone('sine', 520 * p, 160 * p, 0.12, 0.05); }
  else if (name === 'stretch') { tone('sawtooth', 120 * p, 260 * p, 0.32, 0.035, 0, 600, 9); noise('bandpass', 700 * p, 1500 * p, 0.3, 0.04, 0, 5); }
  else if (name === 'whoosh') { noise('lowpass', 500, 1600 * p, 0.38, 0.12, 0, 1.2); tone('sine', 90 * p, 55, 0.4, 0.12); }
  else if (name === 'creak') { tone('sawtooth', 210 * p, 140 * p, 0.35, 0.05, 0, 900, 37); noise('highpass', 1800, 3200, 0.06, 0.07, 0.22); noise('lowpass', 1400, 90, 0.3, 0.1, 0.25, 0.8); }
  else if (name === 'stage') growl(o.big || 1, 1);
  /* a building swallowed (Dec 13 2026, Sean: "a gulping sound"). The old building gulp sat down at 50 to 200 Hz, which a phone speaker cannot play:
     this one is a cartoon GLUG in the middle of the range: the throat closing (a falling note), the wet slosh, a second glug as it goes down, a deep thump under it */
  else if (name === 'swallow') { const q = rnd(0.9, 1.1); tone('sine', 620 * q, 230 * q, 0.13, 0.2); tone('triangle', 410 * q, 170 * q, 0.15, 0.09, 0.01, 1800); noise('bandpass', 1100, 420, 0.18, 0.13, 0.02, 2.2);
    tone('sine', 520 * q, 190 * q, 0.16, 0.18, 0.2); noise('bandpass', 900, 300, 0.2, 0.11, 0.21, 2); tone('sine', 150, 60, 0.32, 0.16, 0.05); for (let i = 0; i < 3; i++) tone('sine', rnd(700, 1000), rnd(1300, 1800), 0.04, 0.035, 0.42 + i * 0.06); }
  /* the jaw clamping shut on a tower: the fangs meeting (a hard crack and a clack), then the crunch of the building in its teeth */
  else if (name === 'chomp') { noise('highpass', 2800, 5200, 0.05, 0.24, 0, 0.9); tone('square', 900, 260, 0.05, 0.11, 0, 2600); tone('square', 700, 210, 0.05, 0.09, 0.07, 2200); tone('sine', 230, 70, 0.22, 0.22, 0.01);
    for (let i = 0; i < 7; i++) noise('bandpass', rnd(1300, 2600), rnd(600, 1100), 0.05, rnd(0.07, 0.12), 0.1 + i * 0.045 + rnd(0, 0.02), 3); noise('lowpass', 1800, 140, 0.45, 0.12, 0.12, 0.9); } }
// a low rumble with a rattle in it, as if from somewhere inside the mass
export function growl(big = 1, loud = 0.6) { if (!ac || !on) return; const k = 1.25 - Math.min(1, big / 4) * 0.6, d = rnd(0.7, 1.1);
  tone('sawtooth', 68 * k, 44 * k, d, 0.11 * loud, 0, 330, rnd(21, 29)); tone('sawtooth', 101 * k, 61 * k, d * 0.9, 0.06 * loud, 0.03, 520, rnd(13, 19)); noise('lowpass', 260, 120, d, 0.05 * loud, 0, 2); }
export function thump(v) { if (!ac || !on) return; tone('sine', 62, 38, 0.11, 0.05 * v); }
