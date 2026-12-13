/* the Skin Shop's Zombies tab as Horde Havoc! opens it (dev only): MIX OF ALL card, then a tap on one zombie starts your own set */
const { launch, BASE } = require('./pw.cjs');
(async () => { const { browser, ctx } = await launch({ w: 900, h: 700 }); await ctx.addInitScript("if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('oo_skins_owned', JSON.stringify(['horde:vamp', 'horde:clown', 'horde:mummy'])); }");
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e))); await page.goto(BASE + 'store.html?from=horde'); await page.waitForTimeout(6000);
  const head = () => page.evaluate(() => [...document.querySelectorAll('h2')].map((h) => h.textContent).join(' || ').slice(0, 400));
  const cards = () => page.evaluate(() => [...document.querySelectorAll('button.skin')].slice(0, 8).map((b) => (b.classList.contains('on') ? '[on] ' : '') + b.querySelector('b').textContent + ' : ' + (b.querySelector('em') || {}).textContent).join(' | '));
  console.log('MIX:', await head()); console.log(' ', await cards()); await page.screenshot({ path: 'tools/stress/results/hhshop-mix.png' });
  await page.evaluate(() => [...document.querySelectorAll('button.skin')].find((b) => /Night Biters/i.test(b.textContent)).click()); await page.waitForTimeout(1500);
  console.log('AFTER TAP:', await head()); console.log(' ', await cards()); console.log(' note:', await page.evaluate(() => document.getElementById('note').textContent)); console.log(' saved:', await page.evaluate(() => localStorage.getItem('oo_skins_equip')));
  await page.evaluate(() => [...document.querySelectorAll('button.skin')].find((b) => /Honkers/i.test(b.textContent)).click()); await page.waitForTimeout(1200); console.log(' after 2nd tap saved:', await page.evaluate(() => localStorage.getItem('oo_skins_equip')));
  await page.screenshot({ path: 'tools/stress/results/hhshop-pick.png' });
  await page.evaluate(() => [...document.querySelectorAll('button.skin')].find((b) => /MIX OF ALL/.test(b.textContent)).click()); await page.waitForTimeout(1200); console.log(' back to mix saved:', await page.evaluate(() => localStorage.getItem('oo_skins_equip')));
  console.log('errs', errs.length, errs[0] || ''); await browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
