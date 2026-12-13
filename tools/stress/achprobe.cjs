/* Dev only: checks Havoc's secret achievements (src/hordeX/ach.js) in a throwaway browser profile (software drawing, one page at a time).
   node tools/stress/achprobe.cjs
   1. a page the test kit drives earns nothing (navigator.webdriver, and any use of __hh)
   2. with the dev-only lift (__achT.free): each achievement's rule, the edited-counter guard, migration from older saves,
      the toast queue, the end-of-round offer, and that every grant only adds to the owned list */
const { open, ev } = require('./lib.cjs');
const out = {};
async function page(init) { const w = await open('horde', '', { gpu: false, w: 800, h: 500, init }); await w.page.waitForTimeout(6000); return w; }
(async () => {
  /* 1: blocked */
  { const w = await page(''); out.blocked = await ev(w.page, `(() => { const A = window.__achT; const s0 = A.state; A.roundStart(true, 480); A.conv(true); A.grant('dev'); return { webdriverTainted: s0.tainted, after: A.state, owned: JSON.parse(localStorage.getItem('oo_skins_owned') || '[]').filter((x) => x.startsWith('horde:')) }; })()`); out.blocked.errs = w.errs.slice(0, 4); await w.browser.close(); }
  /* 2: rules, with the lift */
  { const init = `if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_wins', JSON.stringify(['hh:present:6'])); localStorage.setItem('oo_skins_owned', JSON.stringify(['horde:bones', 'horde:stitch'])); localStorage.setItem('hh_ach', JSON.stringify({ got: {}, n: 9999, c: 'forged' })); }`;
    const w = await page(init);
    out.rules = await ev(w.page, `(async () => { const A = window.__achT; A.free(); const r = {}; r.start = A.state;
      A.migrate(); r.afterMigrate = Object.keys(A.state.got);
      A.roundStart(false, 480); A.conv(false); r.noSaveRoundCounts = A.state.n;
      A.roundStart(true, 480); for (let i = 0; i < 10; i++) A.conv(false); r.validRoundCounts = A.state.n;
      A.conv(true); r.hive = !!A.state.got.hive;
      A.roundEnd({ won: false, level: 1, lost: 0, cured: 0, tLeft: 400, timeK: 1, civLeft: 0 }); r.lostRoundGrants = Object.keys(A.state.got);
      A.roundStart(true, 480); A.roundEnd({ won: true, level: 1, lost: 3, cured: 0, tLeft: 200, timeK: 1, civLeft: 5 }); r.plainWin = Object.keys(A.state.got);
      A.roundStart(true, 480); A.roundEnd({ won: true, level: 1, lost: 0, cured: 0, tLeft: 241, timeK: 1, civLeft: 0 }); r.perfectFastWin = Object.keys(A.state.got);
      A.roundStart(true, 480); A.roundEnd({ won: true, level: 2, lost: 0, cured: 1, tLeft: 100, timeK: 1, civLeft: 2 }); r.curedNoForgot = Object.keys(A.state.got);
      const own = JSON.parse(localStorage.getItem('oo_skins_owned')); r.ownedKeptOld = own.includes('horde:bones') && own.includes('horde:stitch');
      const L = (await import('/src/hordeX/data.js')).HX_STD; localStorage.setItem('oo_skins_owned', JSON.stringify([...own, ...L.slice(0, 25).map((k) => 'horde:' + k)])); A.owned(); r.at25 = { rainbow: !!A.state.got.rainbow, orig: !!A.state.got.orig };
      localStorage.setItem('oo_skins_owned', JSON.stringify([...JSON.parse(localStorage.getItem('oo_skins_owned')), ...L.map((k) => 'horde:' + k)])); A.owned(); r.orig = !!A.state.got.orig;
      A.roundStart(true, 480); for (let i = 0; i < 10000; i++) A.conv(false); r.gold = !!A.state.got.gold; r.n = A.state.n;
      r.again = A.grant('gold'); r.saved = JSON.parse(localStorage.getItem('hh_ach')); r.savedKeys = Object.keys(r.saved.got); delete r.saved;
      r.ownedSecret = JSON.parse(localStorage.getItem('oo_skins_owned')).filter((x) => /horde:(gold|forgot|glut|speed|arch|hive|rainbow|mega|dev|orig)$/.test(x));
      return r; })()`);
    await w.page.waitForTimeout(500); out.toast = await ev(w.page, `(() => { const t = document.querySelector('.achToast'); return t ? { on: t.classList.contains('on'), text: t.textContent } : null; })()`);
    await w.page.screenshot({ path: process.argv[2] ? process.argv[2] + '-toast.png' : require('os').tmpdir() + '/ach-toast.png' });
    /* the version stamp: 7 quick taps */
    await ev(w.page, "(document.getElementById('taStart').classList.remove('hidden'), 1)"); await w.page.waitForTimeout(300); const box = await w.page.locator('#taStart .ver').first().boundingBox(); out.verBox = box; if (box) for (let i = 0; i < 7; i++) await w.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    out.dev = await ev(w.page, '!!window.__achT.state.got.dev');
    /* the end-of-round offer box */
    out.offer = await ev(w.page, `(async () => { const A = await import('/src/hordeX/ach.js'); const h = document.getElementById('taEnd'); A.offer(h, document.getElementById('taAgain')); const b = h.querySelector('.achOffer'); return b ? b.textContent.slice(0, 160) : 'none (module instance differs)'; })()`).catch((e) => 'err ' + e.message);
    out.errs = w.errs.slice(0, 6); await w.browser.close(); }
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
