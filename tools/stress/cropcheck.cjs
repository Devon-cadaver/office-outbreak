/* CROP CIRCLE prize game (dev only, never in the build): a PERFECT only when every dot is traced in order (Dec 18 2026).
   One small software-drawn Beam 'Em Up! page with ?mini=crop, a fresh throwaway profile.   node tools/stress/cropcheck.cjs
   shapes:  every shape is laid out in turn and traced in order on paper (the same rule as the game, along the line in 10-unit steps):
            each must come out with no misses, or a careful player could never get a PERFECT on it
   go 1:    the real game, a real mouse tracing the dots in order -> PERFECT, best odds, 0 missed
   go 2:    one dot touched out of order first, then the whole shape -> NOT PERFECT, good odds, 1 or more missed
   go 3:    nothing touched until the time runs out -> HE WOKE UP, bad odds (when the round gave a third go)
   node tools/stress/cropcheck.cjs timeout   only: nothing touched in the first go -> HE WOKE UP, bad odds
   node tools/stress/cropcheck.cjs planet    only: the PLANET (a ring crossing a ball) is laid out; a dot of the ring is touched while the ball is half traced
                                             -> a miss; the whole shape is then traced -> NOT PERFECT, good odds */
const MODE = process.argv[2] || 'all';
const { ev } = require('./lib.cjs'); const { launch, deadline, BASE } = require('./pw.cjs'); deadline(8 * 60000, 'cropcheck');
const INIT = "try { localStorage.setItem('dc_era', 'future'); localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}";
(async () => { const out = {}, errs = []; const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500, init: INIT }), page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 300)));
  const until = (x, ms = 120000) => page.waitForFunction(x, null, { timeout: ms, polling: 200 }).then(() => true, () => false);
  try { await page.goto(BASE + 'beamup.html?nocoach&quick=1&level=1&mini=crop', { waitUntil: 'load', timeout: 60000 }); out.play = await until("__bu.state === 'play'", 180000); await page.waitForTimeout(2000);
    await ev(page, "(__bu.finish('win'), 1)"); out.game = await until("!!window.__crop && !!document.querySelector('#taPrize canvas') && document.querySelector('#taPrize canvas').getBoundingClientRect().width > 0", 150000); await page.waitForTimeout(1500);
    if (MODE === 'timeout') { const t0 = Date.now(); await until('!!__crop.last', 120000); out.go = await ev(page, '({ msg: __crop.last.msg, q: __crop.last.q, miss: __crop.last.miss })'); out.secs = Math.round((Date.now() - t0) / 1000); out.pass = /WOKE/.test(out.go.msg) && out.go.q === 'miss' && !errs.length; console.log(JSON.stringify(out)); console.log(out.pass ? 'PASS' : 'FAIL'); await browser.close(); process.exit(out.pass ? 0 : 1); }
    if (MODE === 'planet') { out.laid = await ev(page, "(() => { for (let i = 0; i < 400 && __crop.shape !== 'PLANET'; i++) __crop.next(); return __crop.shape; })()");
      const G = await ev(page, `(() => { const cv = document.querySelector('#taPrize canvas'); cv.scrollIntoView({ block: 'center' }); const r = cv.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, parts: __crop.parts.map((p) => ({ closed: p.closed, pts: p.pts.map((d) => [d.x, d.y]) })) }; })()`), at = (d) => [G.l + d[0] / 720 * G.w, G.t + d[1] / 420 * G.h];
      const A = G.parts[0].pts, B = G.parts[1].pts, far = B.reduce((b, d) => (Math.min(...A.map((a) => Math.hypot(a[0] - d[0], a[1] - d[1]))) > Math.min(...A.map((a) => Math.hypot(a[0] - b[0], a[1] - b[1]))) ? d : b), B[0]); /* the dot of the second line furthest from the first line */
      await page.mouse.move(...at(A[0])); await page.mouse.down(); for (const d of A.slice(1, 4)) await page.mouse.move(...at(d)); await page.mouse.up(); out.missInOrder = await ev(page, '__crop.miss'); /* the first line begun, in order */
      await page.mouse.move(...at(far)); await page.mouse.down(); await page.mouse.up(); out.missAfterJump = await ev(page, '__crop.miss');
      for (const p of G.parts) { const path = p.closed ? [...p.pts, p.pts[0]] : p.pts; await page.mouse.move(...at(path[0])); await page.mouse.down(); for (const d of path.slice(1)) await page.mouse.move(...at(d)); await page.mouse.up(); }
      await until('!!__crop.last', 60000); out.go = await ev(page, '({ msg: __crop.last.msg, q: __crop.last.q, miss: __crop.last.miss })');
      out.pass = out.laid === 'PLANET' && out.missInOrder === 0 && out.missAfterJump >= 1 && /^NOT PERFECT/.test(out.go.msg) && out.go.q === 'good' && !errs.length; console.log(JSON.stringify(out)); console.log(out.pass ? 'PASS' : 'FAIL'); await browser.close(); process.exit(out.pass ? 0 : 1); }
    /* every shape, traced in order on paper */
    out.shapes = await ev(page, `(() => { const seen = {};
      const sim = (parts) => { const P = parts.map((p) => ({ closed: p.closed, pts: p.pts.map((d) => ({ x: d.x, y: d.y, lit: false })) })), dots = P.flatMap((p) => p.pts); let miss = 0;
        const inOrder = (pp, i) => { const A = pp.pts; if (!A.some((d) => d.lit)) return !P.some((q) => q !== pp && q.pts.some((d) => d.lit) && !q.pts.every((d) => d.lit)); const n = A.length, a = A[i - 1] || (pp.closed ? A[n - 1] : null), b = A[i + 1] || (pp.closed ? A[0] : null); return !!((a && a.lit) || (b && b.lit)); };
        const segD = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, k = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(p.x - a.x - vx * k, p.y - a.y - vy * k); };
        const onTrack = (p) => { for (const { pts: A, closed } of P) { const n = A.length; for (let i = 0; i < n; i++) if (A[i].lit) for (const j of [i - 1, i + 1]) { const e = A[j] || (closed ? A[(j + n) % n] : null); if (e && segD(p, A[i], e) < 24) return true; } } return false; };
        const mark = (p) => { for (let again = true; again;) { again = false; for (const pp of P) for (let i = 0; i < pp.pts.length; i++) { const d = pp.pts[i]; if (!d.lit && Math.hypot(d.x - p.x, d.y - p.y) < 40 && inOrder(pp, i)) { d.lit = true; again = true; } } } if (dots.some((d) => !d.lit && Math.hypot(d.x - p.x, d.y - p.y) < 22) && !onTrack(p)) for (const d of dots) if (!d.lit && Math.hypot(d.x - p.x, d.y - p.y) < 22) { d.lit = true; miss++; } };
        for (const pp of P) { const path = pp.closed ? [...pp.pts, pp.pts[0]] : pp.pts; let lp = null; for (const d of path) { if (lp) { const n = Math.ceil(Math.hypot(d.x - lp.x, d.y - lp.y) / 10); for (let i = 1; i < n; i++) mark({ x: lp.x + (d.x - lp.x) * i / n, y: lp.y + (d.y - lp.y) * i / n }); } mark(d); lp = d; } }
        return { miss, lit: dots.filter((d) => d.lit).length, dots: dots.length, parts: P.length }; };
      for (let i = 0; i < 200; i++) { __crop.next(); const r = sim(__crop.parts), k = __crop.shape; if (!seen[k] || r.miss > seen[k].miss) seen[k] = { ...r, laid: (seen[k] ? seen[k].laid : 0) + 1 }; else seen[k].laid++; }
      return seen; })()`, 20000);
    out.shapesN = Object.keys(out.shapes).length; out.shapesClean = Object.values(out.shapes).every((r) => r.miss === 0 && r.lit === r.dots);
    /* the real game with a real mouse */
    const geo = () => ev(page, `(() => { const cv = document.querySelector('#taPrize canvas'); cv.scrollIntoView({ block: 'center' }); const r = cv.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, shape: __crop.shape, parts: __crop.parts.map((p) => ({ closed: p.closed, pts: p.pts.map((d) => [d.x, d.y]) })) }; })()`);
    const at = (G, d) => [G.l + d[0] / 720 * G.w, G.t + d[1] / 420 * G.h];
    const traceAll = async (G) => { for (const p of G.parts) { const path = p.closed ? [...p.pts, p.pts[0]] : p.pts; await page.mouse.move(...at(G, path[0])); await page.mouse.down(); for (const d of path.slice(1)) await page.mouse.move(...at(G, d)); /* (one move per dot: the game itself traces the way between two reports) */ await page.mouse.up(); } };
    const ended = async (n) => { await until(`!!__crop.last && __crop.last.n === undefined && (window.__cropN = (window.__cropN || 0)) >= 0 && __crop.last !== window.__cropSeen`, 90000); const r = await ev(page, '(window.__cropSeen = __crop.last, { msg: __crop.last.msg, q: __crop.last.q, miss: __crop.last.miss })'); await page.waitForTimeout(3200); /* the prize pops up, then the next go is laid out */ return { go: n, ...r }; };
    let G = await geo(); out.go1shape = G.shape; await traceAll(G); out.go1 = await ended(1);
    G = await geo(); out.go2shape = G.shape; { const P = G.parts[0].pts, a = P[0], far = P.reduce((b, d, i) => (i > 1 && i < P.length - 1 && Math.hypot(d[0] - a[0], d[1] - a[1]) > Math.hypot(b[0] - a[0], b[1] - a[1]) ? d : b), P[2]);
      await page.mouse.move(...at(G, a)); await page.mouse.down(); await page.mouse.up(); await page.mouse.move(...at(G, far)); await page.mouse.down(); await page.mouse.up(); /* a dot at the far side of the same line: out of order */ out.go2missAfterJump = await ev(page, '__crop.miss'); }
    await traceAll(G); out.go2 = await ended(2);
    out.moreGoes = await ev(page, "document.querySelector('#taPrize .eggHint') ? document.querySelector('#taPrize .eggHint').textContent : ''");
    if (!/ALL DONE/.test(out.moreGoes)) { out.go3 = await ended(3); }
  } catch (e) { out.harness = String(e.message).slice(0, 300); }
  out.errs = errs.slice(0, 5);
  out.pass = !!(out.shapesN >= 12 && out.shapesClean && out.go1 && out.go1.q === 'best' && out.go1.miss === 0 && /^PERFECT/.test(out.go1.msg) && out.go2 && out.go2.q === 'good' && out.go2.miss >= 1 && /^NOT PERFECT/.test(out.go2.msg) && (!out.go3 || (/WOKE/.test(out.go3.msg) && out.go3.q === 'miss')) && !errs.length && !out.harness);
  console.log(JSON.stringify(out, null, 1)); console.log(out.pass ? 'PASS' : 'FAIL'); await browser.close(); process.exit(out.pass ? 0 : 1);
})();
