/* Dev only: writes src/hordeX/names.js (each collection's name, shop category, description and secret hint) from src/hordeX/data.js,
   so the save code every game loads (skins.js) carries only these few words, not the whole registry.
   Run after changing a name, description or hint:  node tools/hordex/names.mjs   (node tools/hordex/names.mjs --check: exit 1 if out of date) */
import fs from 'fs';
const { HX, HX_IDS } = await import('../../src/hordeX/data.js');
const rows = HX_IDS.map((k) => '  ' + k + ': ' + JSON.stringify({ name: HX[k].name, cat: HX[k].cat, desc: HX[k].desc, hint: HX[k].secret ? HX[k].secret.hint : null }) + ',');
const out = "/* Horde Havoc!'s 50 newer zombie collections: names, shop category, description and (secret ones) hint. WRITTEN BY\n   tools/hordex/names.mjs FROM data.js: edit data.js, then run it. Kept apart so every game's save code stays small. */\nexport const XN = {\n" + rows.join('\n') + '\n};\nexport const XN_IDS = ' + JSON.stringify(HX_IDS) + ';\n';
const F = new URL('../../src/hordeX/names.js', import.meta.url);
if (process.argv.includes('--check')) { const cur = fs.existsSync(F) ? fs.readFileSync(F, 'utf8') : ''; if (cur !== out) { console.error('names.js is out of date: run node tools/hordex/names.mjs'); process.exit(1); } console.log('names.js up to date'); }
else { fs.writeFileSync(F, out); console.log('wrote names.js', out.length, 'bytes'); }
