/* Dev only. A picture of tools/stress/marslab.html (the Mars Colony era's models in src/eras/marsLooks.js, not in any game yet).
   node tools/stress/marslab.cjs "view=parts&sky=dusk"   (software drawing; take the GPU lock first, see town-build-spec.md)
   -> tools/stress/results/marslab-<view>[-<sky>].png and the page's per-part mesh counts.
   query: view=parts|street  sky=dusk|day|teal  seed=N */
const path = require('path');
const mode = process.argv[2] || 'view=parts';
async function picture() {
  const { launch, deadline, BASE } = require('./pw.cjs'); deadline(150000, 'marslab');
  const { browser, ctx } = await launch({ gpu: false, w: 1600, h: 1000, diag: false }); const page = await ctx.newPage(), errs = [], lines = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); else if (m.text().startsWith('PART ')) lines.push(m.text().slice(5)); });
  await page.goto(BASE + 'tools/stress/marslab.html?' + mode, { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 90000 }).catch(() => errs.push('never ready')); await page.waitForTimeout(800);
  const q = new URLSearchParams(mode), name = 'marslab-' + (q.get('view') || 'parts') + (q.get('rows') ? '-' + q.get('rows') : '') + (q.get('sky') && q.get('sky') !== 'dusk' ? '-' + q.get('sky') : '') + (q.get('seed') ? '-s' + q.get('seed') : '');
  const file = path.join(__dirname, 'results', name + '.png'); await page.screenshot({ path: file });
  for (const l of lines) { const r = JSON.parse(l); console.log(`${r.name.padEnd(26)} meshes ${String(r.meshes).padStart(3)} materials ${String(r.mats).padStart(3)}`); }
  console.log(file); console.log('errs', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); process.exit(errs.length ? 1 : 0);
}
picture().catch((e) => { console.error(e); process.exit(1); });
