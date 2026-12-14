/* The cinematics' sound: the film's own game song from the radio (song: Dec 14, Sean: "they need the music for the game they represent"),
   gibberish voices made from oscillators and formant filters (no recordings, no words), small music cues (only if a film has no song)
   played by a look-ahead sequencer that runs on the cinematic's own clock (so a pause or a slow frame never puts it out of step), the
   logo's signature, and the games' own sound effects. Everything goes into the games' mixer (audio.js cineAudio), at the player's
   EFFECTS and MUSIC volumes; SOUND: OFF silences it. Before the first tap there is no sound at all: then every call here is silent
   but still returns its syllable timings, so mouths keep moving in step. */
import { cineAudio, sfx, readySfx } from '../audio.js';

const VOW = { a: [800, 1200], e: [450, 1900], i: [320, 2300], o: [520, 900], u: [360, 760], aa: [700, 1100] }, VK = Object.keys(VOW);
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); /* MIDI note number to Hz */

export function cineSound() {
  const A = cineAudio(), ctx = A && A.ctx; let alive = !!ctx, cue = null, cueAt = 0, sent = 0; const nodes = new Set();
  let bus, fxB, voB, muB;
  if (alive) { bus = ctx.createGain(); bus.gain.value = 1; bus.connect(A.out); fxB = ctx.createGain(); fxB.gain.value = 0.9 * A.sfxK; voB = ctx.createGain(); voB.gain.value = 1.05 * A.sfxK; muB = ctx.createGain(); muB.gain.value = 0.42 * A.musicK; for (const b of [fxB, voB, muB]) b.connect(bus); }
  const now = () => ctx.currentTime;
  const keep = (n, end) => { nodes.add(n); n.onended = () => nodes.delete(n); try { n.start(Math.max(now(), end[0])); n.stop(end[1]); } catch { nodes.delete(n); } return n; };
  function osc(type, f, t0, t1, dest) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0); o.connect(dest); return keep(o, [t0, t1]); }
  function noiseSrc(t0, t1, dest) { const s = ctx.createBufferSource(); s.buffer = A.noise; s.loop = true; s.connect(dest); return keep(s, [t0, t1]); }
  function env(t0, a, hold, r, vol, dest) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + a); g.gain.setValueAtTime(Math.max(0.0002, vol), t0 + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + hold + r); g.connect(dest); return g; }
  function filt(type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; }

  /* ---------- voices: kind, syllable count, options. Returns [[start, length], ...] in seconds from now ---------- */
  const KINDS = {
    man: { f: 125, vary: 0.25, syl: [0.12, 0.22] }, woman: { f: 230, vary: 0.25, syl: [0.1, 0.2] }, kid: { f: 330, vary: 0.3, syl: [0.08, 0.15] }, old: { f: 105, vary: 0.35, syl: [0.15, 0.26] },
    alien: { f: 520, vary: 0.6, syl: [0.06, 0.12] }, blob: { f: 140, vary: 0.5, syl: [0.07, 0.14] }, kaiju: { f: 62, vary: 0.25, syl: [0.25, 0.5] }, zombie: { f: 98, vary: 0.2, syl: [0.35, 0.7] } };
  function say(kind = 'man', n = 4, o = {}) { const K = KINDS[kind] || KINDS.man, out = []; let t = o.delay || 0; const base = K.f * (o.pitch || 1) * rnd(0.92, 1.08);
    for (let i = 0; i < n; i++) { const d = rnd(K.syl[0], K.syl[1]) * (o.slow || 1), gap = rnd(0.03, 0.09) * (o.slow || 1); out.push([t, d]); t += d + gap; }
    if (o.shout) out[out.length - 1][1] *= 1.6;
    if (!alive) return out; const t0 = now() + 0.01, vol = (o.vol || 1) * (o.shout ? 1.4 : 1);
    out.forEach(([s, d], i) => { const at = t0 + s, f = base * (1 + rnd(-K.vary, K.vary)) * (o.shout && i === out.length - 1 ? 1.35 : 1) * (o.ask && i === out.length - 1 ? 1.3 : 1);
      if (kind === 'alien') { const g = env(at, 0.01, d * 0.7, 0.05, 0.07 * vol, filt('highpass', 380, 0.7, voB)), x = osc('square', f, at, at + d + 0.08, g); for (let k = 1; k < 4; k++) x.frequency.setValueAtTime(f * pick([0.75, 1, 1.25, 1.5, 2]), at + d * k / 4);
        const trem = ctx.createGain(); trem.gain.value = 0; g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.07 * vol, at + 0.01); g.gain.setValueAtTime(0.07 * vol, at + d); g.gain.exponentialRampToValueAtTime(0.0001, at + d + 0.06);
        const lfo = osc('square', rnd(28, 46), at, at + d + 0.08, trem); trem.connect(g.gain); trem.gain.value = 0.05 * vol; void lfo; return; }
      if (kind === 'blob') { const g = env(at, 0.008, d * 0.4, d * 0.6, 0.16 * vol, filt('lowpass', 1400, 2, voB)), x = osc('sine', f, at, at + d + 0.05, g); x.frequency.exponentialRampToValueAtTime(f * rnd(2.2, 3.4), at + d);
        if (Math.random() < 0.5) { const g2 = env(at, 0.02, d, 0.05, 0.05 * vol, filt('bandpass', rnd(300, 600), 4, voB)); noiseSrc(at, at + d + 0.1, g2); } return; }
      if (kind === 'kaiju' || kind === 'zombie') { const lp = filt('lowpass', kind === 'kaiju' ? 700 : 1100, 3, voB), g = env(at, 0.05, d * 0.6, d * 0.4, (kind === 'kaiju' ? 0.2 : 0.1) * vol, lp), x = osc('sawtooth', f, at, at + d + 0.1, g); x.frequency.linearRampToValueAtTime(f * rnd(0.75, 1.15), at + d);
        lp.frequency.setValueAtTime(kind === 'kaiju' ? 300 : 500, at); lp.frequency.linearRampToValueAtTime(kind === 'kaiju' ? 900 : 1300, at + d * 0.5); lp.frequency.linearRampToValueAtTime(350, at + d);
        const vib = ctx.createGain(); vib.gain.value = f * 0.04; osc('sine', rnd(5, 8), at, at + d + 0.1, vib); vib.connect(x.frequency);
        if (kind === 'kaiju') { const gn = env(at, 0.04, d * 0.5, d * 0.4, 0.1 * vol, filt('lowpass', 500, 1, voB)); noiseSrc(at, at + d + 0.1, gn); } return; }
      /* people: a buzzy voice through two formant filters, sliding from a closed "w" into the vowel: wah, wuh, weh */
      const v = VOW[o.vowel || pick(VK)], g = env(at, 0.025, d * 0.65, d * 0.3, 0.11 * vol, voB), f1 = filt('bandpass', 300, 5, g), f2 = filt('bandpass', v[1] * 0.6, 7, g);
      f1.frequency.linearRampToValueAtTime(v[0], at + Math.min(0.07, d * 0.5)); f2.frequency.linearRampToValueAtTime(v[1], at + Math.min(0.08, d * 0.5)); f1.frequency.linearRampToValueAtTime(v[0] * 0.7, at + d);
      const x = osc('sawtooth', f, at, at + d + 0.05, f1); x.connect(f2); x.frequency.linearRampToValueAtTime(f * (o.ask && i === out.length - 1 ? 1.25 : rnd(0.85, 1.05)), at + d); });
    return out; }

  /* ---------- noises the games don't have: burps, coughs, boings, bells, crossing beeps, gulps ---------- */
  const fx = {
    burp(v = 1) { if (!alive) return; const at = now(), d = rnd(0.55, 0.8), lp = filt('lowpass', 420, 4, fxB), g = env(at, 0.03, d * 0.7, d * 0.3, 0.3 * v, lp), x = osc('sawtooth', rnd(68, 84), at, at + d + 0.05, g); x.frequency.linearRampToValueAtTime(52, at + d);
      const tr = ctx.createGain(); tr.gain.value = 0.18 * v; osc('square', 23, at, at + d, tr); tr.connect(g.gain); lp.frequency.linearRampToValueAtTime(700, at + d * 0.3); lp.frequency.linearRampToValueAtTime(260, at + d); },
    cough(n = 3, v = 1, deep = 1) { if (!alive) return; for (let i = 0; i < n; i++) { const at = now() + i * rnd(0.22, 0.3), g = env(at, 0.01, 0.06, 0.16, 0.32 * v, filt('bandpass', rnd(380, 700) / deep, 1.3, fxB)); noiseSrc(at, at + 0.3, g); const g2 = env(at, 0.01, 0.04, 0.12, 0.25 * v, fxB); const x = osc('sine', 140 / deep, at, at + 0.2, g2); x.frequency.exponentialRampToValueAtTime(60 / deep, at + 0.15); } },
    boing(v = 1) { if (!alive) return; const at = now(), g = env(at, 0.005, 0.25, 0.35, 0.16 * v, fxB), x = osc('sine', 180, at, at + 0.65, g); x.frequency.exponentialRampToValueAtTime(520, at + 0.08); const vib = ctx.createGain(); vib.gain.value = 60; osc('sine', 16, at, at + 0.65, vib); vib.connect(x.frequency); },
    slide(up = true, v = 1) { if (!alive) return; const at = now(), g = env(at, 0.02, 0.45, 0.1, 0.1 * v, fxB), x = osc('sine', up ? 500 : 1500, at, at + 0.6, g); x.frequency.exponentialRampToValueAtTime(up ? 1500 : 420, at + 0.5); },
    kazoo(v = 1) { if (!alive) return; const at = now(), g = env(at, 0.02, 0.35, 0.1, 0.07 * v, filt('bandpass', 1300, 2, fxB)), x = osc('sawtooth', 300, at, at + 0.5, g); x.frequency.linearRampToValueAtTime(240, at + 0.4); const vib = ctx.createGain(); vib.gain.value = 9; osc('sine', 7, at, at + 0.5, vib); vib.connect(x.frequency); },
    bonk(v = 1) { if (!alive) return; const at = now(), g = env(at, 0.002, 0.02, 0.12, 0.3 * v, fxB), x = osc('square', 820, at, at + 0.16, filt('bandpass', 900, 6, g)); x.frequency.exponentialRampToValueAtTime(420, at + 0.12); },
    squeak(v = 1) { if (!alive) return; const at = now(), g = env(at, 0.005, 0.06, 0.05, 0.08 * v, fxB), x = osc('triangle', 1800, at, at + 0.14, g); x.frequency.exponentialRampToValueAtTime(2600, at + 0.06); x.frequency.exponentialRampToValueAtTime(1500, at + 0.12); },
    bell(v = 1, f = 1250) { if (!alive) return; const at = now(); for (const [m, a] of [[1, 0.22], [2.76, 0.08], [5.4, 0.05]]) { const g = env(at, 0.002, 0.02, 1.6, a * v, fxB); osc('sine', f * m, at, at + 1.7, g); } },
    beep(f = 1000, d = 0.09, v = 1) { if (!alive) return; const at = now(), g = env(at, 0.004, d, 0.02, 0.07 * v, fxB); osc('square', f, at, at + d + 0.05, g); },
    gulp(v = 1) { if (!alive) return; const at = now(), g = env(at, 0.01, 0.1, 0.1, 0.22 * v, filt('lowpass', 900, 3, fxB)), x = osc('sine', 300, at, at + 0.25, g); x.frequency.exponentialRampToValueAtTime(90, at + 0.2); },
    rumble(d = 2, v = 1) { if (!alive) return; const at = now(), g = env(at, d * 0.3, d * 0.4, d * 0.3, 0.3 * v, filt('lowpass', 140, 1, fxB)); noiseSrc(at, at + d + 0.1, g); },
    whistleFall(v = 1) { if (!alive) return; const at = now(), g = env(at, 0.05, 1.0, 0.1, 0.07 * v, fxB), x = osc('sine', 1800, at, at + 1.2, g); x.frequency.exponentialRampToValueAtTime(500, at + 1.15); },
    moo(v = 1) { if (!alive) return; const at = now(), d = rnd(0.8, 1.1), lp = filt('lowpass', 600, 5, fxB), g = env(at, 0.12, d * 0.6, d * 0.3, 0.22 * v, lp), x = osc('sawtooth', rnd(110, 130), at, at + d + 0.1, g); x.frequency.linearRampToValueAtTime(rnd(85, 95), at + d); lp.frequency.linearRampToValueAtTime(1100, at + d * 0.4); lp.frequency.linearRampToValueAtTime(400, at + d); },
    tick(v = 1) { if (!alive) return; const at = now(), g = env(at, 0.001, 0.005, 0.03, 0.12 * v, filt('highpass', 2500, 1, fxB)); noiseSrc(at, at + 0.05, g); },
    printer(d = 0.8, v = 1) { if (!alive) return; const at = now(); for (let k = 0; k < d / 0.07; k++) { const g = env(at + k * 0.07, 0.002, 0.02, 0.03, 0.06 * v, filt('bandpass', 2400, 3, fxB)); noiseSrc(at + k * 0.07, at + k * 0.07 + 0.07, g); } },
  };
  /* the games' own sounds (audio.js sfx), when they have them */
  const game = (name, ...a) => { try { if (name === 'groan') readySfx(['groan']); const f = sfx[name]; if (f) f(...a); } catch (e) { console.warn('cinematic sound', name, e); } };

  /* ---------- the music: little instruments and a sequencer ---------- */
  const I = {
    pad(f, at, d, v = 1) { const g = env(at, Math.min(0.5, d * 0.3), d * 0.5, Math.max(0.2, d * 0.3), 0.05 * v, filt('lowpass', 1100, 0.7, muB)); osc('sawtooth', f, at, at + d + 0.1, g); osc('sawtooth', f * 1.006, at, at + d + 0.1, g); },
    bass(f, at, d, v = 1) { const g = env(at, 0.01, d * 0.6, d * 0.4, 0.16 * v, filt('lowpass', 380, 2, muB)); osc('sawtooth', f, at, at + d + 0.05, g); },
    tuba(f, at, d, v = 1) { const g = env(at, 0.03, d * 0.5, d * 0.4, 0.17 * v, filt('lowpass', 520, 3, muB)); osc('square', f, at, at + d + 0.05, g); },
    pluck(f, at, d, v = 1) { const g = env(at, 0.003, 0.02, Math.min(0.5, d), 0.07 * v, filt('lowpass', 2600, 1, muB)); osc('square', f, at, at + d + 0.1, g); },
    keys(f, at, d, v = 1) { const g = env(at, 0.004, 0.05, Math.min(0.9, d), 0.06 * v, muB); osc('triangle', f, at, at + d + 0.1, g); osc('sine', f * 2, at, at + d + 0.1, g); },
    brass(f, at, d, v = 1) { const lp = filt('lowpass', 500, 2, muB), g = env(at, 0.04, d * 0.6, d * 0.3, 0.07 * v, lp); osc('sawtooth', f, at, at + d + 0.1, g); osc('sawtooth', f * 1.5, at, at + d + 0.1, g); lp.frequency.setValueAtTime(500, at); lp.frequency.linearRampToValueAtTime(2200, at + 0.08); lp.frequency.linearRampToValueAtTime(900, at + d); },
    theremin(f, at, d, v = 1, to = f) { const g = env(at, 0.08, d * 0.7, d * 0.25, 0.06 * v, muB), x = osc('sine', f, at, at + d + 0.1, g); x.frequency.exponentialRampToValueAtTime(to, at + d * 0.8); const vib = ctx.createGain(); vib.gain.value = f * 0.025; osc('sine', 6, at, at + d + 0.1, vib); vib.connect(x.frequency); },
    kick(at, v = 1) { const g = env(at, 0.002, 0.02, 0.22, 0.32 * v, muB), x = osc('sine', 130, at, at + 0.3, g); x.frequency.exponentialRampToValueAtTime(45, at + 0.15); },
    snare(at, v = 1) { const g = env(at, 0.002, 0.02, 0.14, 0.14 * v, filt('highpass', 1200, 0.7, muB)); noiseSrc(at, at + 0.2, g); },
    hat(at, v = 1) { const g = env(at, 0.001, 0.005, 0.04, 0.06 * v, filt('highpass', 7000, 0.7, muB)); noiseSrc(at, at + 0.06, g); },
    timp(f, at, v = 1) { const g = env(at, 0.004, 0.05, 0.9, 0.28 * v, filt('lowpass', 700, 1, muB)), x = osc('sine', f, at, at + 1, g); x.frequency.exponentialRampToValueAtTime(f * 0.92, at + 0.8); const g2 = env(at, 0.002, 0.01, 0.15, 0.08 * v, filt('lowpass', 900, 1, muB)); noiseSrc(at, at + 0.2, g2); },
    trem(f, at, d, v = 1) { const g = env(at, 0.1, d * 0.7, d * 0.2, 0.04 * v, filt('lowpass', 2200, 0.7, muB)), t = ctx.createGain(); t.gain.value = 0.03 * v; osc('sine', 11, at, at + d + 0.1, t); t.connect(g.gain); osc('sawtooth', f, at, at + d + 0.1, g); },
  };
  const C = (root, q) => q.map((x) => NOTE(root + x)); /* a chord: notes above a root */
  /* each cue lays out notes on its own clock as [time, play(at)], up to `len` seconds */
  const CUES = {
    drama(len, ev) { const ch = [[45, [0, 3, 7]], [41, [0, 4, 7]], [43, [0, 4, 7]], [40, [0, 4, 7, 10]]]; for (let t = 0, i = 0; t < len; t += 2.4, i++) { const [r, q] = ch[i % 4]; ev.push([t, (at) => { for (const f of C(r + 12, q)) I.pad(f, at, 2.4, 0.9); I.bass(NOTE(r - 12), at, 2.2, 0.8); I.timp(NOTE(r - 12), at, 0.7); }]); }
      for (let t = 1.2; t < len; t += 0.6) ev.push([t, (at) => I.trem(NOTE(69 + (t > len * 0.6 ? 3 : 0)), at, 0.55, 0.5)]); },
    tension(len, ev) { for (let t = 0, i = 0; t < len; t += 0.25, i++) ev.push([t, (at) => { I.bass(NOTE(i % 8 === 7 ? 41 : 40), at, 0.2, 0.7 + (t / len) * 0.4); if (i % 4 === 0) I.kick(at, 0.5); }]); for (let t = 0; t < len; t += 1) ev.push([t, (at) => I.trem(NOTE(t > len / 2 ? 76 : 71), at, 0.95, 0.7)]); },
    march(len, ev) { const b = [43, 38, 43, 38, 41, 36, 41, 38]; for (let t = 0, i = 0; t < len; t += 0.42, i++) ev.push([t, (at) => { I.tuba(NOTE(b[(i >> 1) % 8] - (i % 2 ? 7 : 0)), at, 0.3); if (i % 2) I.snare(at, 0.6); else I.kick(at, 0.5); }]); },
    space(len, ev) { const m = [72, 79, 76, 74, 79, 83, 81, 76]; for (let t = 0, i = 0; t < len; t += 1.1, i++) ev.push([t, (at) => I.theremin(NOTE(m[i % 8]), at, 1.0, 1, NOTE(m[(i + 1) % 8]))]); for (let t = 0; t < len; t += 4.4) ev.push([t, (at) => { for (const f of C(48, [0, 7, 14])) I.pad(f, at, 4.4, 0.6); }]); },
    party(len, ev) { const bl = [36, 36, 48, 36, 39, 41, 43, 46]; for (let t = 0, i = 0; t < len; t += 0.2, i++) ev.push([t, (at) => { if (i % 4 === 0) I.kick(at); if (i % 8 === 4) I.snare(at); I.hat(at, i % 2 ? 0.6 : 1); if (i % 2 === 0) I.bass(NOTE(bl[(i >> 1) % 8]), at, 0.18, 0.9); }]); },
    fight(len, ev) { for (let t = 0, i = 0; t < len; t += 0.18, i++) ev.push([t, (at) => { if (i % 4 === 0) I.kick(at); if (i % 4 === 2) I.snare(at); if (i % 16 === 0) for (const f of C(55, [0, 4, 7])) I.brass(f, at, 0.5); if (i % 16 === 6) for (const f of C(53, [0, 4, 7])) I.brass(f, at, 0.3); }]); },
    lounge(len, ev) { const ch = [[50, [0, 4, 7, 11]], [55, [0, 4, 7, 10]], [48, [0, 4, 7, 11]], [57, [0, 3, 7, 10]]]; for (let t = 0, i = 0; t < len; t += 0.5, i++) { const [r, q] = ch[(i >> 2) % 4]; ev.push([t, (at) => { if (i % 4 === 0 || i % 4 === 3) for (const f of C(r + 12, q)) I.keys(f, at, 0.45, 0.8); I.bass(NOTE(r - 12 + [0, 7, 5, 4][i % 4]), at, 0.4, 0.7); I.hat(at, 0.4); }]); } },
    surf(len, ev) { const m = [64, 64, 67, 69, 71, 69, 67, 64]; for (let t = 0, i = 0; t < len; t += 0.16, i++) ev.push([t, (at) => { I.pluck(NOTE(m[(i >> 1) % 8] - (i % 2 ? 12 : 0)), at, 0.14, 0.9); if (i % 4 === 0) I.kick(at, 0.6); if (i % 8 === 4) I.snare(at, 0.8); }]); },
    lab(len, ev) { const m = [60, 63, 67, 70, 72, 70, 67, 63]; for (let t = 0, i = 0; t < len; t += 0.125, i++) ev.push([t, (at) => { I.pluck(NOTE(m[i % 8] + (t > len * 0.55 ? 1 : 0)), at, 0.1, 0.55); if (i % 8 === 0) I.bass(NOTE(36), at, 0.9, 0.6); }]); },
  };
  /* start a cue now (at the cinematic's time `t`), `len` seconds long; tick() sends its notes a little ahead of when they play */
  function music(kind, t, len) { if (!CUES[kind]) return; const ev = []; CUES[kind](len, ev); ev.sort((a, b) => a[0] - b[0]); cue = ev; cueAt = t; sent = 0; }
  function tick(t) { if (!alive || !cue) return; const ahead = 0.3; while (sent < cue.length && cueAt + cue[sent][0] < t + ahead) { const [ct, play] = cue[sent++], at = now() + Math.max(0, cueAt + ct - t); if (cueAt + ct < t - 0.15) continue; /* (well behind after a hiccup: skipped, not played in a heap) */ try { play(at); } catch (e) { console.warn('cinematic music', e); } } }
  function stopMusic(fade = 0.4) { cue = null; if (!alive) return; const g = muB.gain, n = now(); g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(0.0001, n + fade); const old = muB; muB = ctx.createGain(); muB.gain.value = 0.42 * A.musicK; muB.connect(bus); setTimeout(() => { try { old.disconnect(); } catch { /* gone */ } }, (fade + 0.1) * 1000); }

  /* ---------- the logo's signature: three sung tones, MY - LITTLE - DISASTER, a chord, then one silly noise ---------- */
  function signature(tones = true) { if (!alive) return; const t0 = now() + 0.02, sing = (f, at, d, vow) => { const v = VOW[vow], g = env(at, 0.02, d * 0.75, 0.12, 0.1, muB), f1 = filt('bandpass', v[0], 6, g), f2 = filt('bandpass', v[1], 8, g), x = osc('sawtooth', f, at, at + d + 0.15, f1); x.connect(f2); osc('sine', f * 2, at, at + d + 0.15, env(at, 0.02, d * 0.7, 0.12, 0.03, muB)); };
    const S = [[NOTE(67), 0, 0.28, 'a'], [NOTE(72), 0.36, 0.12, 'i'], [NOTE(72), 0.5, 0.14, 'e'], [NOTE(74), 0.78, 0.12, 'i'], [NOTE(76), 0.92, 0.2, 'aa'], [NOTE(72), 1.16, 0.5, 'e']];
    if (tones) { for (const [f, s, d, v] of S) sing(f, t0 + s, d, v); for (const f of C(60, [0, 4, 7, 12])) I.pad(f, t0 + 1.16, 1.2, 1.4); I.timp(NOTE(36), t0 + 1.16, 0.8); }
    const silly = pick(['boing', 'slide', 'kazoo', 'bonk', 'squeak', 'honk', 'pop', 'moo']); setTimeout(() => { if (!alive) return; if (silly === 'honk' || silly === 'pop') game(silly); else fx[silly](0.9); }, tones ? 1850 : 500); return silly; }

  /* ---------- the game's own song (public/music), from a point in it: its own element, into this mixer at the MUSIC volume ---------- */
  let songEl = null, songG = null;
  function song(src, off = 0) { if (!alive || !(A.musicK > 0) || songEl) return false;
    try { const el = new Audio(); el.preload = 'auto'; el.src = src + '#t=' + off; const k = 0.6 * A.musicK;
      try { const n = ctx.createMediaElementSource(el); songG = ctx.createGain(); songG.gain.setValueAtTime(0.0001, now()); songG.gain.linearRampToValueAtTime(k, now() + 0.6); n.connect(songG); songG.connect(bus); }
      catch (e) { console.warn('cinematic song: played straight, not through the mixer', e); songG = null; el.volume = Math.min(1, k); }
      el.addEventListener('loadedmetadata', () => { if (Math.abs(el.currentTime - off) > 0.5) try { el.currentTime = off; } catch (e) { console.warn('cinematic song: could not seek', e); } }, { once: true });
      songEl = el; el.play().catch((e) => console.warn('cinematic song could not start', e)); return true; } catch (e) { console.warn('cinematic song', e); return false; } }
  function songHold(on) { if (!songEl || !alive) return; if (on) songEl.pause(); else songEl.play().catch(() => { /* the browser wants a tap: it stays quiet */ }); }
  function songFade(d = 1.2) { if (!songEl) return; if (songG) { const g = songG.gain, n = now(); g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(0.0001, n + d); return; }
    const el = songEl, v0 = el.volume, t0 = performance.now(), step = () => { const q = (performance.now() - t0) / (d * 1000); el.volume = Math.max(0, v0 * (1 - Math.min(1, q))); if (q < 1 && songEl === el) requestAnimationFrame(step); }; step(); }
  function songOff() { if (!songEl) return; const el = songEl; songEl = null; try { el.pause(); el.removeAttribute('src'); el.load(); } catch { /* gone */ } try { if (songG) songG.disconnect(); } catch { /* gone */ } songG = null; }

  function fade(d = 0.35) { if (!alive) return; const n = now(); bus.gain.cancelScheduledValues(n); bus.gain.setValueAtTime(bus.gain.value, n); bus.gain.linearRampToValueAtTime(0.0001, n + d); if (songEl && !songG) songFade(d); }
  /* everything off and out of the mixer (idempotent) */
  function stop() { songOff(); if (!alive) return; alive = false; cue = null; for (const n of nodes) { try { n.onended = null; n.stop(); } catch { /* not started */ } } nodes.clear(); try { bus.disconnect(); } catch { /* gone */ } }
  return { get on() { return alive; }, say, fx, game, music, tick, stopMusic, signature, fade, stop, song, songHold, songFade, get songOn() { return !!songEl; }, get songT() { return songEl ? songEl.currentTime : -1; }, get live() { return nodes.size; } };
}
