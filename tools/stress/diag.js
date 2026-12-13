/* In-page diagnostics for the stress harness (dev only: injected by tools/stress, never part of the game build).
   Counts what the game holds and how long frames take, without touching game code:
   - frames: cost of each animation tick (all rAF callbacks sharing one timestamp) and the gap between ticks
   - loops: rAF callbacks per tick and the same callback requested twice in one tick (a duplicated game loop)
   - timers: outstanding setTimeouts and live setIntervals started by the game
   - listeners: live event listeners by target and type (deduplicated the way the DOM does it)
   - GL: live buffers, textures, programs, framebuffers; draw calls and triangles per tick
   - audio: nodes made, sources playing now
   - errors and unhandled promise rejections; a rolling history of the last 2400 ticks (80 s at 30 fps) plus harness marks */
(() => { if (window.__diag) return;
  const now = () => performance.now(), ST = window.__stSafe || window.setTimeout.bind(window);
  const D = window.__diag = { errors: [], marks: [], hist: [], tick: { calls: 0, tris: 0 }, gl: { buf: 0, tex: 0, prog: 0, fb: 0 }, timers: 0, intervals: 0, audioMade: 0, audioLive: 0, dupLoop: 0, loopsMax: 0, ticks: 0, beatN: 0 };
  const push = (a, v, n) => { a.push(v); if (a.length > n) a.shift(); };
  D.mark = (s) => push(D.marks, [Math.round(now()), s], 200);
  addEventListener('error', (e) => push(D.errors, ['error', String(e.message || e.error), (e.error && e.error.stack || '').slice(0, 600), Math.round(now())], 50));
  addEventListener('unhandledrejection', (e) => push(D.errors, ['rejection', String(e.reason && e.reason.message || e.reason), (e.reason && e.reason.stack || '').slice(0, 600), Math.round(now())], 50));
  const oErr = console.error.bind(console); console.error = (...a) => { push(D.errors, ['console', a.map(String).join(' ').slice(0, 300), '', Math.round(now())], 50); oErr(...a); };
  /* frames */
  const raf = window.requestAnimationFrame.bind(window); let curTs = -1, cost = 0, seen = new Map(), lastStart = 0, nCb = 0;
  function closeTick() { if (curTs < 0) return; const t = now(), gap = lastStart ? t - lastStart : 0; lastStart = t; D.ticks++;
    if (seen.size) { let dup = 0; for (const v of seen.values()) if (v > 1) dup++; if (dup) D.dupLoop++; }
    D.loopsMax = Math.max(D.loopsMax, nCb);
    push(D.hist, [Math.round(t), +cost.toFixed(2), +gap.toFixed(1), D.tick.calls, D.tick.tris, nCb], 2400);
    cost = 0; nCb = 0; seen = new Map(); D.tick = { calls: 0, tris: 0 }; }
  window.requestAnimationFrame = (f) => raf((ts) => { if (ts !== curTs) { closeTick(); curTs = ts; } nCb++; seen.set(f, (seen.get(f) || 0) + 1); const s = now(); try { f(ts); } finally { cost += now() - s; } });
  /* timers */
  const live = new Set(), oST = window.setTimeout, oCT = window.clearTimeout, oSI = window.setInterval, oCI = window.clearInterval, ivs = new Set();
  window.setTimeout = function (f, ms, ...a) { let id; id = oST.call(window, (...b) => { live.delete(id); D.timers = live.size; if (typeof f === 'function') f(...b); }, ms, ...a); live.add(id); D.timers = live.size; return id; };
  window.clearTimeout = function (id) { live.delete(id); D.timers = live.size; return oCT.call(window, id); };
  window.setInterval = function (...a) { const id = oSI.apply(window, a); ivs.add(id); D.intervals = ivs.size; return id; };
  window.clearInterval = function (id) { ivs.delete(id); D.intervals = ivs.size; return oCI.call(window, id); };
  /* listeners */
  const L = new WeakMap(), byKey = {}; const key = (t, type) => (t === window ? 'window' : t === document ? 'document' : t && t.nodeName ? t.nodeName.toLowerCase() : (t && t.constructor && t.constructor.name) || '?') + ':' + type;
  const oAdd = EventTarget.prototype.addEventListener, oRem = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, opt) { try { let s = L.get(this); if (!s) L.set(this, (s = new Set())); const id = type + '|' + (opt === true || (opt && opt.capture) ? 1 : 0); let m = s[id]; if (!m) m = s[id] = new Set(); if (fn && !m.has(fn)) { m.add(fn); const k = key(this, type); byKey[k] = (byKey[k] || 0) + 1; } } catch (e) {} return oAdd.call(this, type, fn, opt); };
  EventTarget.prototype.removeEventListener = function (type, fn, opt) { try { const s = L.get(this), id = type + '|' + (opt === true || (opt && opt.capture) ? 1 : 0), m = s && s[id]; if (m && m.delete(fn)) { const k = key(this, type); byKey[k]--; } } catch (e) {} return oRem.call(this, type, fn, opt); };
  D.listeners = (k = 8) => { let n = 0; const top = Object.entries(byKey).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]); for (const [, v] of top) n += v; return { total: n, top: top.slice(0, k) }; };
  /* WebGL */
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const P = C.prototype;
    const wrap = (name, f) => { const o = P[name]; if (o) P[name] = function (...a) { f.apply(this, a); return o.apply(this, a); }; };
    wrap('createBuffer', () => D.gl.buf++); wrap('deleteBuffer', (b) => { if (b) D.gl.buf--; }); wrap('createTexture', () => D.gl.tex++); wrap('deleteTexture', (b) => { if (b) D.gl.tex--; });
    wrap('createProgram', () => D.gl.prog++); wrap('deleteProgram', (b) => { if (b) D.gl.prog--; }); wrap('createFramebuffer', () => D.gl.fb++); wrap('deleteFramebuffer', (b) => { if (b) D.gl.fb--; });
    const tri = (mode, count, inst = 1) => { D.tick.calls++; if (mode === 4) D.tick.tris += (count / 3) * inst; };
    wrap('drawElements', (m, c) => tri(m, c)); wrap('drawArrays', (m, f, c) => tri(m, c)); wrap('drawElementsInstanced', (m, c, t, o, i) => tri(m, c, i)); wrap('drawArraysInstanced', (m, f, c, i) => tri(m, c, i)); }
  /* audio */
  const AC = window.AudioContext || window.webkitAudioContext; if (AC) { for (const k of Object.getOwnPropertyNames(BaseAudioContext.prototype)) if (/^create/.test(k)) { const o = BaseAudioContext.prototype[k]; if (typeof o === 'function') BaseAudioContext.prototype[k] = function (...a) { D.audioMade++; return o.apply(this, a); }; }
    const S = AudioScheduledSourceNode.prototype, oStart = S.start; S.start = function (...a) { D.audioLive++; oAdd.call(this, 'ended', () => { D.audioLive--; }); return oStart.apply(this, a); }; }
  /* summaries */
  D.frames = (sinceMs = 1e9) => { const t0 = now() - sinceMs, h = D.hist.filter((r) => r[0] >= t0); if (!h.length) return null; const c = h.map((r) => r[1]).sort((a, b) => a - b), g = h.map((r) => r[2]).filter((x) => x > 0).sort((a, b) => a - b), q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
    const over = (a, ms) => a.filter((x) => x > ms).length, avgG = g.reduce((s, x) => s + x, 0) / (g.length || 1), low1 = g.length ? 1000 / q(g, 0.99) : 0;
    return { n: h.length, cost: { avg: +(c.reduce((s, x) => s + x, 0) / c.length).toFixed(2), med: +q(c, 0.5).toFixed(2), p95: +q(c, 0.95).toFixed(2), p99: +q(c, 0.99).toFixed(2), max: +c[c.length - 1].toFixed(1) },
      fps: +(1000 / avgG).toFixed(1), low1: +low1.toFixed(1), gap: { med: +q(g, 0.5).toFixed(1), p95: +q(g, 0.95).toFixed(1), max: +(g[g.length - 1] || 0).toFixed(1), o50: over(g, 50), o100: over(g, 100), o250: over(g, 250), o1000: over(g, 1000) },
      costOver: { o33: over(c, 33), o50: over(c, 50), o100: over(c, 100), o250: over(c, 250) }, calls: Math.round(h.reduce((s, r) => s + r[3], 0) / h.length), tris: Math.round(h.reduce((s, r) => s + r[4], 0) / h.length) }; };
  D.res = () => ({ heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, gl: { ...D.gl }, timers: D.timers, intervals: D.intervals, listeners: D.listeners().total, audioMade: D.audioMade, audioLive: D.audioLive, dupLoop: D.dupLoop, loopsMax: D.loopsMax, errors: D.errors.length });
  D.beat = () => ++D.beatN;
})();
