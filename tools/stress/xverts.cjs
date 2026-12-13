/* Dev only: vertex counts of every zombie look and collection variant (full figure and far stand-in), software page */
const { launch, deadline, BASE } = require('./pw.cjs');
(async () => { deadline(120000, 'xverts'); const { browser, ctx } = await launch({ w: 400, h: 300, diag: false }); const p = await ctx.newPage();
  await p.goto(BASE + 'tools/stress/xlineup.html?ids=doll'); await p.waitForFunction(() => window.__ready !== undefined, null, { timeout: 90000 });
  const r = await p.evaluate(async () => { const F = window.__F, X = F, D = F, out = {};
    for (const k of ['classic', 'bones', 'vamp', 'orc', 'mummy', 'gourd', 'wolf', 'frost', 'clown', 'gummy', 'bot', 'sea', 'haunt']) out[k] = [F.figureGeo('horde', { look: k, seed: 1 }).attributes.position.count, F.crowdGeo('horde', { look: k, seed: 1 }).attributes.position.count];
    for (const k of D.HX_IDS) { if (!X.builtX(k)) continue; out[k] = D.HX[k].vars.map((_, v) => [F.figureGeo('horde', { look: k, vari: v, seed: 1 }).attributes.position.count, F.crowdGeo('horde', { look: k, vari: v, seed: 1 }).attributes.position.count]); } return out; });
  for (const k in r) console.log(k.padEnd(8), JSON.stringify(r[k])); process.exit(0); })();
