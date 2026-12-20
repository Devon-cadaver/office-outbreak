/* The Stone Age and Mars units in a real game page (dev only, software drawing, one small page). For each era in turn: the round
   started with ?era=<id>&level=n, ~3 s with nobody at the controls, then the army, the chaser, a plane, soldiers, traffic and townsfolk
   are put next to the player so the camera sees them (the horde gets its boss), and a picture is taken:
   tools/stress/results/eraunits-<game>-<era>.png. Prints what the page holds and any page error. Exit code 1 on an error.
     node tools/stress/eraunits.cjs <tornado|kaiju|air|beam|blob|horde> <era[,era...]|none> [level] */
const path = require('path');
const { GAMES, open, ev } = require('./lib.cjs'); const { deadline, BASE } = require('./pw.cjs');
const [game = 'tornado', erasArg = 'stone,mars', lvArg = '1'] = process.argv.slice(2), eras = erasArg.split(','), level = +lvArg || 1; deadline(100000 * eras.length + 60000, 'eraunits');
const H = GAMES[game].hook, STATE = game === 'horde' ? '__hh.info().state' : H + '.state';
const INIT = "try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}";
const url = (era) => GAMES[game].url.replace(/([?&])level=\d+/, '$1') + '&level=' + level + (era === 'none' ? '' : '&era=' + era);
/* put things next to the player: take(list, n) lifts n out of the game's own list (so the game stops moving them: they stand still for the
   picture), at(o, dx, dz, y) puts one at the player's spot plus (dx, dz); the camera zooms in a little. An extra storm chaser is the era's own model */
const AT = `const at = (o, dx, dz, y = 0) => { if (o) o.position.set(P.x + dx, y, P.z + dz); }, take = (l, n) => (l ? l.splice(0, n) : []), kinds = (l) => l.map((q) => (q.g || q).userData.kind || '-'), zoom = (c, k = 1.6) => { if (c) { c.zoom = k; c.updateProjectionMatrix(); } };`;
const STAGE = {
  tornado: `import('/src/era.js').then((E) => { const t = __ta, P = t.twObj.position; ${AT} zoom(t.cam); if (!t.planes.length) t.spawnPlane();
    const tk = take(t.tanks, 2); tk.forEach((q, i) => at(q.g, i ? -5 : 5, i ? 1 : 3)); const pl = take(t.planes, 1); pl.forEach((q) => at(q.g, -3, -4.5, 4));
    const ch = E.eraChaser(); if (ch) { (tk[0] ? tk[0].g.parent : t.twObj.parent).add(ch); at(ch, 4, -3); ch.rotation.y = 2.2; }
    take(t.soldiers, 3).forEach((q, i) => at(q, -5 + i * 0.6, -1.5)); take(t.drivers, 3).forEach((d, i) => at(d.g, 1 + i * 1.6, 5.5)); take(t.people, 8).forEach((c, i) => at(c, -3 + i * 0.55, 2.4));
    return { tanks: kinds(tk), chaser: ch ? ch.userData.kind : null, realChaser: t.chaser && t.chaser.g ? t.chaser.g.userData.kind || '-' : null, planes: kinds(pl) }; })`,
  kaiju: `(async () => { const t = __kj, P = t.me.g.position; ${AT} zoom(t.cam); if (!t.planes.length) t.spawnPlane();
    const tk = take(t.tanks, 2); tk.forEach((q, i) => at(q.g, i ? -5 : 5, i ? 1 : 3)); const pl = take(t.planes, 1); pl.forEach((q) => at(q.g, -3, -4.5, 5));
    take(t.soldiers, 3).forEach((q, i) => at(q, -5 + i * 0.6, -1.5)); take(t.people, 8).forEach((c, i) => at(c, -3 + i * 0.55, 3));
    return { tanks: kinds(tk), planes: kinds(pl) }; })()`,
  beam: `(async () => { const t = __bu, s = t.shipObj, P = { x: s.x, z: s.z }; ${AT} zoom(t.cam);
    const tk = take(t.tanks, 2); tk.forEach((q, i) => at(q.g, i ? -4 : 4, 2.5)); take(t.soldiers, 3).forEach((q, i) => at(q, -3 + i * 0.6, -2));
    take(t.drivers, 3).forEach((d, i) => at(d.g || d, 1 + i * 1.6, -3.5)); t.people.slice(0, 8).forEach((c, i) => at(c.g || c, -3 + i * 0.55, 1.5));
    return { tanks: kinds(tk), soldiers: t.soldiers.length }; })()`,
  horde: `(async () => { const t = __hh; t.boss(location.search.includes('era=mars') ? 4 : 3); const b = t.bossNow, P = t.leader.g.position; ${AT} zoom(t.cam, 0.8); if (b && b.g) at(b.g, 1.2, 0.6); const A = t.armyNow;
    const tk = take(A && A.tanks, 1); tk.forEach((q) => at(q.g, -4, 3)); take(A && A.soldiers, 3).forEach((q, i) => at(q, -3 + i * 0.6, -2.5));
    t.cars.slice(0, 3).forEach((c, i) => at(c.g || c, 1 + i * 1.6, -4)); t.people.filter((c) => !c.userData.cop).slice(0, 8).forEach((c, i) => at(c.g || c, -3 + i * 0.55, 4)); if (t.cop && !t.people.some((c) => c.userData.cop)) for (let i = 0; i < 4; i++) t.cop(P.x + 9, P.z + i, i > 1); const cops = t.people.filter((c) => c.userData.cop).slice(0, 4); cops.forEach((c, i) => at(c, -1.6 + i * 0.8, -1.2));
    return { cops: cops.length, copLook: cops.map((c) => c.userData.look || c.userData.skinKey || '-').slice(0, 1), boss: b ? (b.def && b.def.k) || b.k || '?' : null, tanks: kinds(tk) }; })()`,
  blob: `(async () => ({ people: __bl.people.length, cars: __bl.cars.length }))()`,
  air: `(async () => ({ state: __ar.state }))()`,
};
(async () => { const w = await open(game, '', { gpu: false, w: 960, h: 600, init: INIT }), page = w.page; let code = 0;
  try {
    for (const era of eras) { w.errs.length = 0; await page.goto(BASE + url(era), { waitUntil: 'load', timeout: 60000 });
      const ok = await page.waitForFunction(`window.${H} && ${STATE} === 'play'`, null, { timeout: 60000, polling: 250 }).then(() => true, () => false);
      if (!ok) { console.log(JSON.stringify({ game, era, started: false, errs: w.errs.slice(0, 3) })); code = 1; continue; }
      await page.waitForTimeout(3000);
      const info = await ev(page, STAGE[game], 15000).catch((e) => ({ err: String(e).slice(0, 300) }));
      await page.waitForTimeout(game === 'horde' ? 600 : 400);
      const out = path.join(__dirname, 'results', 'eraunits-' + game + '-' + era + '.png'); await page.screenshot({ path: out });
      console.log(JSON.stringify({ game, era, level, info, errs: w.errs.length, picture: out }));
      if (w.errs.length) { console.log('ERR', w.errs.slice(0, 3).join(' | ')); code = 1; } }
  } catch (e) { console.log('FAIL', String(e).slice(0, 300)); code = 1; }
  await w.browser.close(); process.exit(code); })();
