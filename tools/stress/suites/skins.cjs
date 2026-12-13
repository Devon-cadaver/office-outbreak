/* Every skin, every vehicle (dev only). A throwaway profile that owns every skin, then:
   1. each game's pause CHOOSE SKIN menu: put on every skin in turn, mid-round, and play on with it for a moment
      (Air Raid with the helicopter and the bomber, Beam 'Em Up! with the saucer and the walker);
   2. the list skins (townsfolk, cars, zombie hordes) worn ten at a time, in the games that show them;
   3. every Kaiju monster picked in turn.
   Records any page error or console error against the skin that was on. node tools/stress/run.cjs skins '{"parts":[1]}' */
const { open, ev, save } = require('../lib.cjs');
const ALL = `(async () => { const s = await import('/src/skins.js'); return s.SKINS.map((x) => x.id); })()`;
const init = (o) => `(() => { try { const o = ${JSON.stringify(o)}; for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} })();`;
const vis = (id) => `(() => { const b = document.getElementById('${id}'); return !!(b && b.offsetParent); })()`;
async function clickId(p, id) { return ev(p, `(() => { const b = document.getElementById('${id}'); if (!b || !b.offsetParent) return false; b.click(); return true; })()`); }

async function pauseSwaps(game, extra, owned, setup, log) { const w = await open(game, extra, { gpu: true, w: 800, h: 500, init: init({ oo_skins_owned: JSON.stringify(owned), ...setup }) }); const out = { game: game + extra, swaps: 0, bad: [] };
  try { await w.page.waitForTimeout(7000); let i = 0;
    for (;;) { if (game === 'air') await ev(w.page, '__ar.tLeft = 99999').catch(() => {}); /* one long round */
      if (!(await clickId(w.page, 'taPause'))) { await w.page.waitForTimeout(800); if (!(await clickId(w.page, 'taPause'))) { /* the round ended: start the next one and carry on down the list */ out.rounds = (out.rounds || 0) + 1; if (out.rounds > 6 || !((await clickId(w.page, 'taAgain')) || (await clickId(w.page, 'taPlay')))) { out.stop = 'no pause button and no next round'; break; } await w.page.waitForTimeout(6000); continue; } } await w.page.waitForTimeout(400);
      const n = await ev(w.page, `(() => { const b = document.querySelector('#taPaused .psBtn'); if (!b) return -1; b.click(); return document.querySelectorAll('.psMenu .psOpt').length; })()`);
      if (n < 0) { out.stop = 'no CHOOSE SKIN in the pause menu'; break; } if (i >= n) { await ev(w.page, `document.querySelector('.psMenu') && document.querySelector('.psMenu').remove()`); break; }
      const name = await ev(w.page, `(() => { const o = document.querySelectorAll('.psMenu .psOpt')[${i}]; const t = o.textContent; o.click(); return t; })()`); const e0 = w.errs.length;
      await w.page.waitForTimeout(300); await clickId(w.page, 'taResume'); await w.page.waitForTimeout(1800); /* the fly-out, fly-in hand-over, then a moment of play */
      const tick = await ev(w.page, '__diag.frames(1000).n').catch(() => 0); out.swaps++; if (w.errs.length > e0 || tick < 10) out.bad.push({ i, name, ticks: tick, errs: w.errs.slice(e0, e0 + 3) });
      if (!(await ev(w.page, `location.pathname`)).includes(game === 'air' ? 'airraid' : game === 'beam' ? 'beamup' : game)) { out.stop = 'left the game page'; break; } i++; }
    out.of = i; } catch (e) { out.fail = String(e.message).slice(0, 300); } finally { out.errs = w.errs.slice(0, 5); await w.browser.close().catch(() => {}); }
  log(out.game.padEnd(22), 'swaps', out.swaps, 'bad', out.bad.length, out.stop || '', out.fail || '', out.bad.length ? JSON.stringify(out.bad[0]).slice(0, 220) : ''); return out; }

async function wearLists(owned, log) { const res = []; const by = (p) => owned.filter((x) => x.startsWith(p + ':'));
  const plan = [['npc', 'tornado', by('npc')], ['car', 'tornado', by('car')], ['npc', 'air', by('npc')], ['horde', 'horde', by('horde')], ['horde', 'air', by('horde')]];
  for (const [cat, game, ids] of plan) for (let k = 0; k < ids.length; k += 10) { const chunk = ids.slice(k, k + 10), w = await open(game, '', { gpu: true, w: 800, h: 500, init: init({ oo_skins_owned: JSON.stringify(owned), oo_skins_equip: JSON.stringify({ [cat]: chunk }) }) });
    const r = { cat, game, chunk }; try { await w.page.waitForTimeout(7000); r.ticks = await ev(w.page, '__diag.frames(2000).n'); } catch (e) { r.fail = e.message; } r.errs = w.errs.slice(0, 4); await w.browser.close().catch(() => {});
    r.ok = !r.fail && !r.errs.length && r.ticks > 30; res.push(r); log(cat.padEnd(6), game.padEnd(8), (k + '-' + (k + chunk.length - 1)).padEnd(7), r.ok ? 'OK' : 'FAIL', r.ticks, r.fail || '', r.errs[0] ? r.errs[0].slice(0, 160) : ''); }
  return res; }

async function kaijus(owned, log) { const probe = await open('kaiju', '', { gpu: false, w: 400, h: 300 }); let ids = [];
  try { await probe.page.waitForTimeout(3000); ids = await ev(probe.page, `(async () => { const m = await import('/src/kaiju/rigs.js'); return Object.keys(m.KAIJU); })()`); } finally { await probe.browser.close(); }
  const res = []; for (const id of ids) { const w = await open('kaiju', '', { gpu: true, w: 800, h: 500, init: init({ oo_skins_owned: JSON.stringify(owned), kj_unlocked: JSON.stringify(ids), kj_pick: id }) }); const r = { id };
    try { await w.page.waitForTimeout(7000); r.ticks = await ev(w.page, '__diag.frames(2000).n'); r.me = await ev(w.page, '__kj.me ? (__kj.me.id || __kj.me.kind || (__kj.me.userData && __kj.me.userData.id) || "?") : null').catch(() => '?'); } catch (e) { r.fail = e.message; }
    r.errs = w.errs.slice(0, 4); await w.browser.close().catch(() => {}); r.ok = !r.fail && !r.errs.length && r.ticks > 30; res.push(r); log('kaiju', id.padEnd(14), r.ok ? 'OK' : 'FAIL', r.ticks, r.fail || '', r.errs[0] ? r.errs[0].slice(0, 160) : ''); }
  return res; }

module.exports = async function skins({ parts = [1, 2, 3] } = {}) { const log = (...a) => console.log(...a);
  const p0 = await open('blob', '', { gpu: false, w: 400, h: 300 }); let owned; try { await p0.page.waitForTimeout(2500); owned = await ev(p0.page, ALL); } finally { await p0.browser.close(); }
  const kinds = {}; for (const id of owned) { const k = id.split(':')[0]; kinds[k] = (kinds[k] || 0) + 1; } log('skins registered', owned.length, JSON.stringify(kinds));
  const out = { registered: owned.length, kinds };
  if (parts.includes(1)) { out.pause = [];
    for (const [g, extra, setup] of [['air', '&craft=heli', {}], ['air', '&craft=bomber', {}], ['beam', '', { bu_craft: 'ufo' }], ['beam', '', { bu_craft: 'walker' }], ['tornado', '', {}], ['blob', '', {}], ['horde', '', {}], ['kaiju', '', {}]])
      out.pause.push(await pauseSwaps(g, extra, owned, setup, log)); }
  if (parts.includes(2)) out.lists = await wearLists(owned, log);
  if (parts.includes(3)) out.kaiju = await kaijus(owned, log);
  return save('skins', out); };
