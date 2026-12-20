/* tools/stress/erakeys.mjs: dev-only check of the era save keys after the era list (src/eras/list.js). No browser.
   node tools/stress/erakeys.mjs
   Proves that levelKey / bestKey / lastKey (src/progress.js), the star key (src/fun.js starKey), the PLAYER card's
   openIn (src/player.js) and the save code's KEEP pattern (src/savecode.js) give exactly the same strings as before the
   era list for the Wild West, the Present and the Future, that the menu's ERAS list is unchanged, that hidden eras are
   kept out of it but still read back from a save, and prints the keys a hidden era gets. Exit code 1 on any mismatch. */
import { readFileSync } from 'node:fs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } };
const P = await import('../../src/progress.js');
const { ERA_LIST, eraMeta, eraTagOf } = await import('../../src/eras/list.js');
const { eraKit } = await import('../../src/eras/kits.js');
const src = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

let bad = 0; const ok = (cond, what) => { if (!cond) { bad++; console.log('  FAIL ' + what); } };
const GAMES = ['ta', 'kj', 'ar', 'bu', 'bl', 'hh'];

/* the formulas as they were before the era list (survey of 2026-12-19, part 1) */
const OLD = {
  eraTag: (era) => (era === 'present' ? '' : era),
  levelKey: (era, g) => g + '_level' + (OLD.eraTag(era) && '_' + OLD.eraTag(era)),
  bestKey: (era, g, n) => g + '_best_' + (OLD.eraTag(era) && OLD.eraTag(era) + '_') + n,
  lastKey: (era, g) => g + '_last' + (OLD.eraTag(era) && '_' + OLD.eraTag(era)),
  starKey: (era, g, n) => g + '_stars_' + era + '_' + n,
  openIn: (era, g) => g + '_level' + (era === 'present' ? '' : '_' + era),
};
/* the star key as src/fun.js has it now (that file loads three.js, so its formula is read from the source) */
const starSrc = /const starKey = \(game, n\) => ([^,]+ \+ getEra\(\) \+ [^,]+),/.exec(src('src/fun.js'));
ok(starSrc, 'src/fun.js starKey line found'); const starKey = starSrc ? new Function('getEra', 'return (game, n) => ' + starSrc[1])(P.getEra) : () => '';
/* the PLAYER card's openIn key (src/player.js loads the shop, so its formula is read from the source) */
const openSrc = /const openIn = \(g, era\) => num\((.+?)\); /.exec(src('src/player.js'));
ok(openSrc, 'src/player.js openIn line found'); const openKey = openSrc ? new Function('eraTagOf', 'return (g, era) => ' + openSrc[1])(eraTagOf) : () => '';

console.log('menu ERAS: ' + JSON.stringify(P.ERAS));
ok(JSON.stringify(P.ERAS) === JSON.stringify([['stone', 'Stone Age'], ['past', 'Wild West'], ['present', 'Present'], ['future', 'Future'], ['mars', 'Mars Colony']]), 'ERAS in time order, Stone Age to Mars (v1.95.0)');

for (const era of ['past', 'present', 'future']) {
  localStorage.setItem('dc_era', era); ok(P.getEra() === era, era + ': getEra reads the save');
  let n = 0;
  for (const g of GAMES) {
    ok(P.levelKey(g) === OLD.levelKey(era, g), era + ' levelKey ' + g + ': ' + P.levelKey(g) + ' vs ' + OLD.levelKey(era, g)); n++;
    ok(P.lastKey(g) === OLD.lastKey(era, g), era + ' lastKey ' + g + ': ' + P.lastKey(g)); n++;
    ok(openKey(g, era) === OLD.openIn(era, g), era + ' openIn ' + g + ': ' + openKey(g, era)); n++;
    for (let t = 1; t <= 6; t++) { ok(P.bestKey(g, t) === OLD.bestKey(era, g, t), era + ' bestKey ' + g + ' ' + t + ': ' + P.bestKey(g, t)); ok(starKey(g, t) === OLD.starKey(era, g, t), era + ' starKey ' + g + ' ' + t + ': ' + starKey(g, t)); n += 2; }
  }
  P.forceEra(era); ok(P.levelKey('ta') === OLD.levelKey(era, 'ta'), era + ' forced levelKey'); P.forceEra(null);
  console.log(era.padEnd(8) + ' ' + n + ' keys same as before, e.g. ' + [P.levelKey('ta'), P.bestKey('ta', 3), P.lastKey('ta'), starKey('ta', 3)].join(' '));
}

/* hidden eras: out of the menu, read back from a save, their own keys */
for (const m of ERA_LIST.filter((e) => e.hidden)) {
  ok(!P.ERAS.some(([k]) => k === m.id), m.id + ' kept out of the menu ERAS');
  localStorage.setItem('dc_era', m.id); ok(P.getEra() === m.id, m.id + ': getEra keeps a saved hidden era');
  const k = eraKit(m.id);
  console.log(m.id.padEnd(8) + ' (hidden) keys: ' + [P.levelKey('ta'), P.bestKey('ta', 3), P.lastKey('ta'), starKey('ta', 3), 'oo_wins entry ta:' + P.getEra() + ':3'].join(' ') + '  |  builds as family ' + k.family + ' (look ' + k.look + '), chain ' + k.chain.join(' > '));
  ok(!['past', 'present', 'future', ''].includes(eraTagOf(m.id)), m.id + ' has its own save tag');
}
{ const keep = [...store.entries()]; store.clear(); localStorage.setItem('dc_era', 'atlantis'); ok(P.getEra() === 'stone', 'no era chosen and nothing played: a new player starts in ERA 1, the Stone Age'); localStorage.setItem('ta_level', '3'); ok(P.getEra() === 'present', 'no era chosen but played before: stays in the Present'); store.clear(); for (const [k, v] of keep) store.set(k, v); }
ok(eraMeta('atlantis').id === 'present', 'eraMeta(unknown) is the Present');
for (const [id, fam, look] of [['past', 'past', 'past'], ['present', 'now', 'present'], ['future', 'future', 'future']]) { const k = eraKit(id); ok(k.family === fam && k.look === look, id + ' kit family ' + k.family + ' look ' + k.look); }

/* the save code's KEEP pattern: built from the list now, must keep and drop the same keys as the old pattern for the three eras */
const OLD_KEEP = /^(oo_coins|oo_coins_earned|oo_skins_owned|oo_skins_equip|oo_seen|tips_seen|prize_game(?:_[a-z]+)?|(?:ta|kj)_(?:level|last)(?:_past|_future)?|(?:ta|kj)_best_(?:past_|future_)?\d+|kj_unlocked|kj_pick)$/;
const sc = src('src/savecode.js'), tagsLine = /const TAGS = (.+);/.exec(sc), keepLine = /const KEEP = (new RegExp\(.+\));/.exec(sc);
ok(tagsLine && keepLine, 'src/savecode.js TAGS and KEEP lines found');
if (tagsLine && keepLine) {
  const KEEP = new Function('ERA_LIST', 'const TAGS = ' + tagsLine[1] + '; return ' + keepLine[1] + ';')(ERA_LIST);
  const sample = ['oo_coins', 'oo_coins_earned', 'oo_skins_owned', 'oo_skins_equip', 'oo_seen', 'tips_seen', 'prize_game', 'prize_game_crop', 'kj_unlocked', 'kj_pick', 'dc_era', 'oo_season', 'oo_wins', 'ta_season_start', 'ta_best_endless', 'ta_level_present', 'ta_level_pastx', 'xta_level'];
  for (const era of ['past', 'present', 'future']) for (const g of GAMES) { sample.push(OLD.levelKey(era, g), OLD.lastKey(era, g), OLD.starKey(era, g, 2)); for (let t = 1; t <= 6; t++) sample.push(OLD.bestKey(era, g, t)); }
  let same = 0; for (const k of sample) { const a = OLD_KEEP.test(k), b = KEEP.test(k); ok(a === b, 'save code keeps ' + k + ': old ' + a + ', new ' + b); if (a === b) same++; }
  console.log('save code: ' + same + ' / ' + sample.length + ' sample keys kept or dropped as before; hidden eras now kept too: ' + ['ta_level_stone', 'kj_best_mars_4', 'ar_level_stone'].map((k) => k + '=' + KEEP.test(k)).join(' '));
}

/* eras in order (v1.95.0): clearing all six towns of a game moves the ERA button on to the next era when the menu next opens; the last era stays */
{ const keep = [...store.entries()]; store.clear(); P.setEra('stone'); for (let n = 1; n <= 5; n++) P.markWon('kj', n); ok(P.applyEraAdvance() === null && P.getEra() === 'stone', 'five towns cleared: still the Stone Age');
  P.markWon('kj', 6); ok(P.getEra() === 'stone', 'the round that clears town 6 still saves in the Stone Age'); ok(P.applyEraAdvance() === 'past' && P.getEra() === 'past', 'all six cleared: the menu moves on to ERA 2, the Wild West'); ok(P.applyEraAdvance() === null, 'the move happens once');
  P.setEra('mars'); for (let n = 1; n <= 6; n++) P.markWon('ta', n); ok(P.applyEraAdvance() === null && P.getEra() === 'mars', 'Mars, the last era, stays');
  P.setEra('past'); P.markWon('kj', 1); ok(P.applyEraAdvance() === null, 'a town cleared again does not move the era');
  ok(P.eraNum('stone') === 1 && P.eraNum('mars') === 5 && P.eraYear('stone') === '10,000 BC' && P.eraYear('present') === String(new Date().getFullYear()), 'era numbers and years');
  store.clear(); for (const [k, v] of keep) store.set(k, v); }
console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
