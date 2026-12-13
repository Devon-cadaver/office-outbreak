/* Stress harness entry (dev only; not part of the game build).
   node tools/stress/run.cjs <suite> [json options]      e.g.  node tools/stress/run.cjs airhorde '{"pops":[100,900]}'
   Suites live in tools/stress/suites. Needs the dev server on http://localhost:5188 (or GAME_URL).
   Safety: one game page at a time, 30 fps, small window, a wall-clock limit on every run (MAX_MIN, default 40). */
const path = require('path'), fs = require('fs');
const { deadline } = require('./pw.cjs');
const name = process.argv[2], opts = process.argv[3] ? JSON.parse(process.argv[3]) : {};
const dir = path.join(__dirname, 'suites'), all = fs.readdirSync(dir).filter((f) => f.endsWith('.cjs')).map((f) => f.slice(0, -4));
if (!name || !all.includes(name) && name !== 'all') { console.log('suites: ' + all.join(', ') + ', all'); process.exit(name ? 1 : 0); }
const t = deadline((+process.env.MAX_MIN || 40) * 60000, name);
(async () => { for (const s of name === 'all' ? all.filter((x) => !/soak/.test(x)) : [name]) { console.log('=== ' + s); const f = await require(path.join(dir, s + '.cjs'))(opts); console.log('saved', f); } clearTimeout(t); })().catch((e) => { console.error(e); process.exit(1); });
