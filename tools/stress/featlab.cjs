/* Dev only. The big town buildings of src/town/features.js.
   node tools/stress/featlab.cjs check
       no browser: builds every type in all three eras (and an unknown era, which must fall back to now), four faces and several sizes (min, typical, 1 x 1, 8 x 5, 5 x 8, lite) in node
       and checks the rules (bodies <= 8.4, nothing outside its rectangle, body conventions). Prints a table of the typical builds.
   node tools/stress/featlab.cjs "era=past&page=1" ["era=stone&only=church" ...]   (software drawing; take the GPU lock first, see town-build-spec.md)
       a picture of tools/stress/featlab.html -> tools/stress/results/featlab-<query>.png, and the page's per-feature report.
       query: era=now|past|future  page=N  only=<type>  size=WxD (cells, with only)  face=N|E|S|W  lite=1 */
const path = require('path'), { pathToFileURL } = require('url');
const mode = process.argv[2] || '';

async function check() {
  const THREE = await import('three'), F = await import(pathToFileURL(path.join(__dirname, '../../src/town/features.js')).href);
  const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const fails = [], rows = []; let runs = 0, logged = 0; const ce = console.error; console.error = (...a) => { logged++; ce(...a); }; /* buildFeature catches and logs: a logged error is a failure */
  const run = (type, era, face, w, d, lite, seed, small) => { const group = new THREE.Group(), env = { group, era, rng: rng(seed), lite, facade: null }; runs++;
    let res, feat; const before = logged;
    try { if (small) { feat = { type, x: 4.5, z: -1.5, w: 3, d: 3, face }; const b = F.buildSmall(type, 4.5, -1.5, face, env); res = { bodies: b ? [b] : [], props: [], live: null }; }
      else { feat = { type, x: 1.5, z: -3, w: w * 3, d: d * 3, face, solid: F.FEATURES[type] ? F.FEATURES[type].solid : true }; res = F.buildFeature(feat, env); }
      if (res.live && res.live.userData.tick) res.live.userData.tick(0.016);
    } catch (e) { fails.push(`${type} ${era} ${face} ${w}x${d}: THREW ${e.message}`); return null; }
    const rep = F.featCheck(feat, res, group), tag = `${type} ${era} ${face} ${w}x${d}${lite ? ' lite' : ''}`;
    if (logged > before) fails.push(`${tag}: logged an error`);
    if (rep.out) fails.push(`${tag}: ${rep.out} meshes outside the rectangle (worst ${rep.worst})`);
    if (rep.big) fails.push(`${tag}: ${rep.big} bodies over 8.4`);
    if (rep.stray) fails.push(`${tag}: ${rep.stray} stray children`);
    if (rep.bad.length) fails.push(`${tag}: ${rep.bad.join(', ')}`);
    if (rep.margin !== null && rep.margin < 0.25) fails.push(`${tag}: body margin ${rep.margin}`);
    if (F.FEATURES[type] && F.FEATURES[type].solid && !rep.bodies) fails.push(`${tag}: solid but no body`);
    return rep; };
  for (const type of [...Object.keys(F.FEATURES), 'mystery']) { const f = F.FEATURES[type] || { minW: 1, minD: 1, typ: [2, 2] };
    for (const era of ['now', 'past', 'future', 'stone', 'mars']) { for (const face of ['N', 'E', 'S', 'W']) for (const [w, d] of [[f.minW, f.minD], f.typ, [1, 1], [8, 5], [5, 8], [2, 3]]) run(type, era, face, w, d, false, 7 + w * 13 + d);
      run(type, era, 'S', f.typ[0], f.typ[1], true, 3); const rep = run(type, era, 'S', f.typ[0], f.typ[1], false, 11); if (rep) rows.push([type, era, rep]); } }
  /* an era nobody has drawn yet must fall back to now and still build */
  for (const type of [...Object.keys(F.FEATURES), 'mystery']) { const f = F.FEATURES[type] || { typ: [2, 2] }; for (const face of ['N', 'E']) run(type, 'zzz', face, f.typ[0], f.typ[1], false, 5); run(type, undefined, 'S', f.typ[0], f.typ[1], true, 6); }
  for (const kind of ['industry', 'trailer']) for (const era of ['zzz', undefined]) run(kind, era, 'S', 1, 1, false, 9, true);
  for (const kind of ['industry', 'trailer']) for (const era of ['now', 'past', 'future', 'stone', 'mars']) { let mx = null; for (const face of ['N', 'E', 'S', 'W']) for (let s = 0; s < 12; s++) { const rep = run(kind, era, face, 1, 1, s % 3 === 0, s * 31 + 1, true); if (rep && (!mx || rep.tallest > mx.tallest)) mx = rep; } rows.push([kind, era, mx]); }
  console.log('type          era     bodies props meshes tallest');
  for (const [t, e, r] of rows) console.log(t.padEnd(13), e.padEnd(7), String(r.bodies).padStart(6), String(r.props).padStart(5), String(r.meshes).padStart(6), String(r.tallest).padStart(7));
  console.log(`\n${runs} builds, ${fails.length} problems`); for (const f of fails.slice(0, 60)) console.log('  ' + f);
  process.exit(fails.length ? 1 : 0);
}

async function picture() {
  const { launch, deadline, BASE } = require('./pw.cjs'); deadline(90000 + 60000 * Math.max(1, process.argv.length - 2), 'featlab');
  const { browser, ctx } = await launch({ gpu: false, w: 1700, h: 950, diag: false }); const page = await ctx.newPage(), errs = [], lines = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); else if (m.text().startsWith('FEAT ')) lines.push(m.text().slice(5)); });
  for (const mode of process.argv.slice(2)) { lines.length = 0; /* (several pictures, one page: one query after another) */
  await page.goto(BASE + 'tools/stress/featlab.html?' + mode, { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 60000 }).catch(() => errs.push('never ready')); await page.waitForTimeout(800);
  const file = path.join(__dirname, 'results', 'featlab' + (mode ? '-' + mode.replace(/[^a-z0-9]+/gi, '-') : '') + '.png'); await page.screenshot({ path: file });
  for (const l of lines) { const r = JSON.parse(l); if (!r.bad) { console.log(`${r.type.padEnd(12)} meshes ${r.meshes} h ${r.h}${r.out > 0.05 ? " OUT " + r.out : ""}`); continue; } /* (lm=1: a town site) */ console.log(`${r.type.padEnd(12)} bodies ${r.bodies} props ${r.props} meshes ${r.meshes} tallest ${r.tallest}${r.out ? ' OUT ' + r.out + ' (' + r.worst + ')' : ''}${r.big ? ' BIG ' + r.big : ''}${r.bad.length ? ' BAD ' + r.bad.join(',') : ''}`); }
  console.log(file); } console.log('errs', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); process.exit(errs.length ? 1 : 0);
}

(mode === 'check' ? check() : picture()).catch((e) => { console.error(e); process.exit(1); });
