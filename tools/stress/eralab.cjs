/* Dev only. The era looks lab: models for a new era (src/eras/<era>Looks.js, its exported LAB) before they go into the games.
   node tools/stress/eralab.cjs check era=stone
       no browser: builds every model of the era's LAB in node and prints its meshes, materials, triangles and size (x, y, z).
   node tools/stress/eralab.cjs "era=stone&view=parts|street"   (software drawing; take the GPU lock first)
       a picture of tools/stress/eralab.html -> tools/stress/results/eralab-<era>-<view>.png, and the page's per-model report.
       more query: seed=N  w=W h=H (picture size)  only=houses,shops (parts: those rows only, file -<only>)  zoom=K (street view: the game's frustum is 10 high, zoom 1) */
const path = require('path'), { pathToFileURL } = require('url');
const mode = process.argv[2] || '', arg3 = process.argv[3] || '';

function count(THREE, o) { const mats = new Set(); let meshes = 0, tris = 0; o.updateMatrixWorld(true);
  o.traverse((m) => { if (!m.isMesh || !m.visible) return; meshes++; [].concat(m.material).forEach((x) => mats.add(x)); const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; });
  const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); return { meshes, mats: mats.size, tris: Math.round(tris), size: [s.x, s.y, s.z].map((v) => +v.toFixed(2)) }; }

async function check() {
  const era = (new URLSearchParams(arg3).get('era')) || 'stone';
  const THREE = await import('three'); let L;
  try { L = await import(pathToFileURL(path.join(__dirname, '../../src/eras/' + era + 'Looks.js')).href); } catch (e) { console.log('no looks module for era ' + era + ': ' + e.message); process.exit(1); }
  const LAB = L.LAB || L.default; if (!LAB) { console.log('the module has no LAB export'); process.exit(1); }
  const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let fails = 0; console.log('group     model             meshes mats  tris   size x/y/z');
  for (const grp of ['houses', 'shops', 'vehicles', 'street', 'people']) for (const [i, it] of (LAB[grp] || []).entries()) {
    try { const o = it.make(rng(1234 + i * 7)), c = count(THREE, o); console.log(grp.padEnd(9), it.name.padEnd(17), String(c.meshes).padStart(6), String(c.mats).padStart(4), String(c.tris).padStart(6), '  ' + c.size.join(' / '));
      if (o.userData && o.userData.body && !(o.userData.body.userData.fade && o.userData.body.userData.h)) { fails++; console.log('   ! body without fade/h'); } }
    catch (e) { fails++; console.log(grp.padEnd(9), it.name.padEnd(17), 'THREW', e.stack.split('\n').slice(0, 3).join(' | ')); } }
  /* several seeds of the random builders, to catch a variant that throws */
  if (LAB.scene) for (let s = 0; s < 24; s++) for (const k of ['house', 'shop', 'tower', 'lamp', 'tree', 'rocks', 'car', 'van', 'truck', 'chaser']) { if (!LAB.scene[k]) continue; try { LAB.scene[k](rng(s * 31 + 7)); } catch (e) { fails++; console.log('scene.' + k + ' seed ' + s + ' THREW ' + e.message); } }
  console.log(fails ? fails + ' problems' : 'ok'); process.exit(fails ? 1 : 0);
}

async function picture() {
  const q = new URLSearchParams(mode), era = q.get('era') || 'stone', view = q.get('view') || 'parts';
  const { launch, deadline, BASE } = require('./pw.cjs'); deadline(150000, 'eralab');
  const W = +(q.get('w') || (view === 'street' ? 1200 : 1700)), H = +(q.get('h') || (view === 'street' ? 800 : 950));
  const { browser, ctx } = await launch({ gpu: false, w: W, h: H, diag: false }); const page = await ctx.newPage(), errs = [], lines = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); else if (m.text().startsWith('LAB ')) lines.push(m.text().slice(4)); });
  await page.goto(BASE + 'tools/stress/eralab.html?' + mode, { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 90000 }).catch(() => errs.push('never ready')); await page.waitForTimeout(600);
  const file = path.join(__dirname, 'results', 'eralab-' + era + '-' + view + (q.get('only') ? '-' + q.get('only').replace(/[^a-z]+/gi, '-') : '') + '.png'); await page.screenshot({ path: file });
  for (const l of lines) { try { const r = JSON.parse(l); console.log(`${(r.group || '').padEnd(9)} ${r.name.padEnd(17)} meshes ${r.meshes} mats ${r.mats} tris ${r.tris}`); } catch { console.log(l); } }
  const msg = await page.evaluate(() => window.__msg || '').catch(() => ''); if (msg) console.log('page: ' + msg);
  console.log(file); console.log('errs', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); process.exit(errs.length ? 1 : 0);
}

(mode === 'check' ? check() : picture()).catch((e) => { console.error(e); process.exit(1); });
