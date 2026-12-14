import { radio, setMusicDuck, setMenuQuiet } from './audio.js';
setMenuQuiet(true); /* a menu: whatever the skin previews do, they make no game sounds */
// Skin shop: live 3D previews of every skin, buy with coins, tap again to equip.
import * as THREE from 'three';
import { SKINS, CHAR_SKINS, CAR_SKINS, FX_SKINS, NPC_MAX, townShare, listMax, hhAll, setHhAll, hhSet, getCoins, addCoins, getOwned, getEquipped, equip, isEquipped, buy, fmtCoins, LIST_CATS } from './skins.js';
import { makeCharacter, animateWalk } from './poster/characters.js';
import { createPreviews } from './livePreview.js';
import { makeCar } from './car.js';
import { createTwisters } from './tornado.js';
import { buildKaiju, KAIJU, FREE_KAIJU } from './kaiju/rigs.js';
import { CRAFT_KINDS } from './craftSkinData.js';
import { craftPreview } from './craftSkins.js';
import { hordePreview } from './hordeSkins.js';
import { BLOB_SKINS } from './blob/skins.js';
import { HX, OLD_CAT, CATS as HCATS } from './hordeX/data.js';
import * as ACH from './hordeX/ach.js';
/* Horde Havoc!'s 50 newer zombie collections: their shapes load only when the Zombies tab opens (hordeX/index.js) */
let HXP = null, hxLoad = null; const needHX = () => { if (!hxLoad) hxLoad = import('./hordeX/index.js').then((m) => { HXP = m; build(); }); };
/* the Zombies tab's filters and favourites */
const HF = ['All', 'Owned', 'Locked', ...HCATS, 'Secret', 'Favorites']; let hf = 'All'; try { hf = sessionStorage.getItem('shop_hf') || 'All'; } catch { /* ignore */ } if (!HF.includes(hf)) hf = 'All';
const favs = () => { try { const l = JSON.parse(localStorage.getItem('hh_fav') || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const togFav = (id) => { const l = favs(), i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.push(id); try { localStorage.setItem('hh_fav', JSON.stringify(l)); } catch { /* ignore */ } return i < 0; };
const hcatOf = (s) => s.hcat || OLD_CAT[s.key] || null;
const hfOk = (s, owned) => { const own = owned.includes(s.id); switch (hf) { case 'All': return true; case 'Owned': return own; case 'Locked': return !own; case 'Secret': return !!s.secret; case 'Favorites': return favs().includes(s.id); default: return hcatOf(s) === hf; } };
function hordeBar(grid, row, owned) { const bar = document.createElement('div'), all = SKINS.filter((x) => x.cat === 'horde'), sec = all.filter((x) => x.secret);
  bar.className = 'hfBar'; bar.innerHTML = '<div class="hfCount">ZOMBIE COLLECTIONS ' + all.filter((x) => owned.includes(x.id)).length + '/' + all.length + ' · SECRET ' + sec.filter((x) => owned.includes(x.id)).length + '/' + sec.length + '</div>';
  for (const f of HF) { const b = document.createElement('button'); b.textContent = f === 'Favorites' ? '★ Favorites' : f === 'Secret' ? '🏆 Secret' : f; if (f === hf) b.className = 'on'; b.addEventListener('click', () => { hf = f; try { sessionStorage.setItem('shop_hf', f); } catch { /* ignore */ } build(); }); bar.appendChild(b); }
  grid.insertBefore(bar, row); }
/* a blob for the cards: a heap of goo in the skin's colours, with its glowing rim and eyes */
function blobObj(key) { const S = BLOB_SKINS[key] || BLOB_SKINS.blob, g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: S.col, emissive: S.vein, emissiveIntensity: Math.min(0.5, 0.08 * S.glow), roughness: S.rough, clearcoat: S.coat, sheen: 1, sheenColor: new THREE.Color(S.rim), iridescence: S.irid * 4 }), e = new THREE.MeshBasicMaterial({ color: S.eye });
  for (const [x, y, z, r] of [[0, 0.55, 0, 0.75], [0.55, 0.32, 0.2, 0.48], [-0.5, 0.35, 0.15, 0.5], [0.1, 0.3, -0.5, 0.48], [0.2, 0.95, 0.15, 0.42], [-0.15, 0.2, 0.55, 0.38]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); b.position.set(x, y, z); b.scale.y = 0.85; g.add(b); }
  for (const sx of [-0.2, 0.2]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), e); ey.position.set(sx, 0.9, 0.62); ey.scale.set(1, 0.6, 0.5); g.add(ey); } g.position.y = -0.35; return g; }
const KAIJU_FLY = new Set(Object.keys(KAIJU).filter((k) => KAIJU[k].fly));

const $ = (id) => document.getElementById(id);
if (import.meta.env.DEV) { const q = new URLSearchParams(location.search).get('coins'); if (q) addCoins(+q); } // local testing only: ?coins=5
// every card's picture is live (livePreview.js): storms turn and throw things, monsters and people walk on the spot, cars turn
const PV = createPreviews({ perFrame: 5 }), twPreview = createTwisters(PV.scene), twMade = []; PV.onTick = (dt, n) => { if (n) twPreview.update(dt); };
function show(canvas, make, o = {}) { PV.add(canvas, make, (dt, t, obj) => { if (o.tw) return; if (o.craft) { obj.userData.tick(dt, t); return; } obj.rotation.y = -0.6 + Math.sin(t * 0.6) * 0.8; if (o.rig) obj.userData.rig.anim(dt, 0.5); else if (o.walk) animateWalk(obj, dt, 1); }, o.tw ? (v, obj) => { obj.userData.twister.asleep = !v; } : null); }
const kjObj = (id, look) => { const rig = buildKaiju(id, look); rig.anim(0.4, 0); const obj = rig.g; obj.scale.setScalar(KAIJU_FLY.has(id) ? 0.75 : 0.95); obj.position.y = KAIJU_FLY.has(id) ? -0.5 : -0.05; obj.userData.rig = rig; return obj; };
// You and Effects only show in Survival/Extract, which are hidden for now: add them back here when those games return
const CATS = [['tornado', 'Tornadoes'], ['kaiju', 'Kaiju'], ['craft', 'Aircraft'], ['horde', 'Zombies'], ['npc', 'Townsfolk'], ['car', 'Cars'], ['blob', 'Blob']];
// each kaiju has its own slot (kj_<id>), so every monster can wear its skin at once
// how much of the town the picked skins cover, shown under the heading
const shareTxt = (cat) => { const n = getEquipped()[cat].length; return n ? 'tap to add or remove · ' + n + ' on: ' + Math.round(townShare(n) * 100) + '% of the ' + (cat === 'horde' ? 'horde' : 'town') + ', ' + Math.round(townShare(n) * 100 / n) + '% each' : 'tap to add one: each covers 25% of the ' + (cat === 'horde' ? 'horde' : 'town') + '; past four, they share it evenly'; };
const slotOf = (s) => (s.cat === 'kaiju' ? 'kj_' + s.key : s.cat === 'craft' ? 'cr_' + s.craft : s.cat);
// the Kaiju tab: pick a monster first (kjSel), then its two skins
let kjSel = null; try { kjSel = sessionStorage.getItem('shop_kj') || null; } catch { /* ignore */ }
const pickKj = (id) => { kjSel = id; try { if (id) sessionStorage.setItem('shop_kj', id); else sessionStorage.removeItem('shop_kj'); } catch { /* ignore */ } build(); renderAll(); $('wrap').scrollTop = 0; };
// the Aircraft tab: pick a craft first (crSel), then its skins (one per storm)
const CRAFT_GAME = { bomber: 'Zombie Air Raid', heli: 'Zombie Air Raid', ufo: "Beam 'Em Up!", walker: "Beam 'Em Up!" };
let crSel = null; try { crSel = sessionStorage.getItem('shop_cr') || null; } catch { /* ignore */ }
const pickCr = (k) => { crSel = k; try { if (k) sessionStorage.setItem('shop_cr', k); else sessionStorage.removeItem('shop_cr'); } catch { /* ignore */ } build(); renderAll(); $('wrap').scrollTop = 0; };
const crObj = (kind, key) => craftPreview(kind, key, { fitTo: 2.75, y: 1.0, tilt: 0.5 });
let tab = 'tornado'; try { tab = sessionStorage.getItem('shop_tab') || 'tornado'; } catch { /* ignore */ } { const f = new URLSearchParams(location.search).get('from'); if (f === 'kaiju') tab = 'kaiju'; else if (f === 'alley') tab = 'tornado'; else if (f === 'blob') tab = 'blob'; else if (f === 'horde') tab = 'horde'; else if (f === 'airraid' || f === 'beamup') { tab = 'craft'; let k = 'bomber'; try { if (localStorage.getItem('ar_craft') === 'heli') k = 'heli'; } catch { /* ignore */ } crSel = f === 'beamup' ? (localStorage.getItem('bu_craft') === 'walker' ? 'walker' : 'ufo') : k; } } { const tq = new URLSearchParams(location.search).get('tab'); if (tq && CATS.some(([c]) => c === tq)) tab = tq; } /* (?tab=: Air Raid's YOUR ZOMBIES opens the Zombies tab, and BACK still goes to Air Raid) */ if (!CATS.some(([c]) => c === tab)) tab = 'tornado'; // opened from a game: start on that game's skins
function drawTabs() { const box = $('tabs'); box.innerHTML = ''; const owned = getOwned(); for (const [cat, name] of CATS) { const all = SKINS.filter((x) => x.cat === cat), have = all.filter((x) => owned.includes(x.id)).length; const b = document.createElement('button'); b.className = cat === tab ? 'on' : ''; b.innerHTML = name + '<i>' + have + '/' + all.length + '</i>';
  b.addEventListener('click', () => { tab = cat; if (cat !== 'kaiju') kjSel = null; if (cat !== 'craft') crSel = null; try { sessionStorage.setItem('shop_tab', cat); } catch { /* ignore */ } drawTabs(); build(); renderAll(); $('wrap').scrollTop = 0; }); box.appendChild(b); } }
// purchase confirmation
let buyOk = null; const buyBox = $('buyBox');
function askBuy(s, preview, ok) { const c = buyBox.querySelector('canvas'), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (preview) g.drawImage(preview, 0, 0, c.width, c.height);
  $('buyName').textContent = s.name; const left = Math.round((getCoins() - s.price) * 100) / 100; $('buyText').textContent = 'Buy for ' + s.price + (s.price === 1 ? ' coin' : ' coins') + '? You will have ' + left + ' left.'; $('buyYes').textContent = 'BUY 🪙 ' + s.price; buyOk = ok; buyBox.classList.add('show'); }
const closeBuy = () => { buyBox.classList.remove('show'); buyOk = null; };
$('buyNo').addEventListener('click', closeBuy); buyBox.addEventListener('click', (e) => { if (e.target === buyBox) closeBuy(); });
$('buyYes').addEventListener('click', () => { const f = buyOk; closeBuy(); if (f) f(); });
let lastEq = { id: null, t: 0 };
function build() {
  if (tab === 'horde' && !HXP) { needHX(); $('coins').textContent = '🪙 ' + fmtCoins(); drawTabs(); $('grid').innerHTML = '<h2>ZOMBIE HORDES <small>loading…</small></h2>'; return; }
  const grid = $('grid'); grid.innerHTML = ''; for (const t of twMade) twPreview.remove(t, true); twMade.length = 0; twPreview.clear(); PV.clear(); const owned = getOwned(), eq = getEquipped();
  $('coins').textContent = '🪙 ' + fmtCoins(); drawTabs();
  for (const cat of [tab]) {
    // kaiju skins: monsters you've won first, then a separate row for the locked ones
    let unl = [...FREE_KAIJU]; try { unl = unl.concat(JSON.parse(localStorage.getItem('kj_unlocked') || '[]')); } catch { /* ignore */ }
    const rowOf = (title, extra = '') => { const hh = document.createElement('h2'); hh.innerHTML = title; grid.appendChild(hh); const r = document.createElement('div'); r.className = 'row ' + extra; grid.appendChild(r); return r; };
    if (cat === 'kaiju' && !(kjSel && KAIJU[kjSel])) {
      const rows = [rowOf('PICK A MONSTER <small>then choose its skin</small>'), rowOf('LOCKED MONSTERS <small>win them in the prize games first</small>', 'locked')];
      for (const id of Object.keys(KAIJU)) { const open = unl.includes(id), mine = SKINS.filter((x) => x.cat === 'kaiju' && x.key === id && owned.includes(x.id)).length; const on = eq['kj_' + id];
        const card = document.createElement('button'); card.className = 'skin' + (on ? ' on' : '') + (open ? '' : ' poor locked'); card.innerHTML = '<canvas width="150" height="150"></canvas><b>' + KAIJU[id].name + '</b><span></span><em>' + (open ? (mine ? mine + '/2 skins' + (on ? ' · wearing one' : '') : '2 skins') : '🔒 monster locked') + '</em>';
        card.addEventListener('click', () => pickKj(id)); rows[open ? 0 : 1].appendChild(card);
        show(card.querySelector('canvas'), () => kjObj(id, on || false), { rig: true }); }
      continue; }
    if (cat === 'craft' && !(crSel && CRAFT_KINDS[crSel])) { const r = rowOf('PICK AN AIRCRAFT <small>then choose its skin</small>');
      for (const k of Object.keys(CRAFT_KINDS)) { const all = SKINS.filter((x) => x.cat === 'craft' && x.craft === k), mine = all.filter((x) => owned.includes(x.id)).length, wear = all.find((x) => x.id === eq['cr_' + k]);
        const card = document.createElement('button'); card.className = 'skin' + (wear ? ' on' : ''); card.innerHTML = '<canvas width="150" height="150"></canvas><b>' + CRAFT_KINDS[k] + '</b><span>' + CRAFT_GAME[k] + '</span><em>' + mine + '/' + all.length + ' skins' + (wear ? ' · wearing ' + wear.name : '') + '</em>';
        card.addEventListener('click', () => pickCr(k)); r.appendChild(card); show(card.querySelector('canvas'), () => crObj(k, wear ? wear.key : null), { craft: true }); }
      continue; }
    const h = document.createElement('h2'); h.innerHTML = { player: 'YOUR CHARACTER (2 coins)', npc: 'TOWNSFOLK OUTFITS (1 coin) <small>' + shareTxt('npc') + '</small>', car: 'CARS IN TOWN <small>' + shareTxt('car') + '</small>', horde: 'ZOMBIE HORDES <small>' + (hhAll() ? 'Horde Havoc! and Zombie Air Raid: a mix of every zombie skin you have won or bought. Tap one to pick your own set instead' : 'Horde Havoc! and Zombie Air Raid: only the ' + getEquipped().horde.length + ' picked, shared out evenly. Tap to add or remove') + ' · Air Raid: ' + shareTxt('horde') + '</small>', tornado: 'TORNADO SKINS', blob: 'BLOB UNLEASHED! SKINS <small>tap to buy, tap again to wear</small>', fx: 'EFFECTS', kaiju: 'KAIJU SKINS (tap again to take one off)' }[cat]; let row = null, lockedRow = null; if (cat === 'craft') { const back = document.createElement('button'); back.className = 'ghost'; back.textContent = '◀ ALL AIRCRAFT'; back.addEventListener('click', () => pickCr(null)); grid.appendChild(back); h.innerHTML = CRAFT_KINDS[crSel].toUpperCase() + ' <small>' + CRAFT_GAME[crSel] + ' · a skin for each storm · tap a skin to buy it, tap again to take it off</small>'; grid.appendChild(h); row = document.createElement('div'); row.className = 'row'; grid.appendChild(row); } else if (cat === 'kaiju') { const back = document.createElement('button'); back.className = 'ghost'; back.textContent = '◀ ALL MONSTERS'; back.addEventListener('click', () => pickKj(null)); grid.appendChild(back); h.innerHTML = KAIJU[kjSel].name + ' <small>' + (unl.includes(kjSel) ? 'tap a skin to buy it, tap again to take it off' : 'win this monster first, then its skins can be bought') + '</small>'; grid.appendChild(h); row = document.createElement('div'); row.className = 'row'; grid.appendChild(row); lockedRow = row; } else {  grid.appendChild(h); row = document.createElement('div'); row.className = 'row'; grid.appendChild(row); if (cat === 'horde') hordeBar(grid, row, owned); }
    for (const s of SKINS.filter((x) => x.cat === cat && (cat !== 'kaiju' || x.key === kjSel) && (cat !== 'craft' || x.craft === crSel) && (cat !== 'horde' || hfOk(x, owned)))) {
      const card = document.createElement('button'); card.className = 'skin'; const own = owned.includes(s.id), on = cat === 'horde' && hhAll() ? hhSet().includes(s.key) : isEquipped(slotOf(s), s.id); /* (Horde Havoc!'s MIX OF ALL: every zombie skin you have is in) */
      card.innerHTML = '<canvas width="150" height="150"></canvas><b>' + s.name + '</b><span>' + (s.storm ? 'Matches ' + s.storm + '. ' : '') + s.desc + '</span><em>' + (on ? (cat === 'horde' && hhAll() ? 'IN THE MIX' : 'EQUIPPED') : own ? 'Tap to equip' : s.bonus ? '🏆 ' + s.bonus : '🪙 ' + s.price) + '</em>';
      if (cat === 'horde' && s.secret && !own) { card.classList.add('sec'); card.innerHTML = '<div class="qm">?</div><b>Secret collection</b><span></span><em>🏆 ' + s.bonus + '</em>'; }
      else if (cat === 'horde' && s.havoc && !on) card.querySelector('em').textContent = (own ? 'Tap to equip' : '🪙 ' + s.price) + ' · ' + HX[s.key].vars.length + ' looks';
      if (cat === 'horde') { const st = document.createElement('i'), fv = favs().includes(s.id); st.className = 'fav' + (fv ? ' on' : ''); st.textContent = fv ? '★' : '☆'; st.title = 'Favourite'; st.addEventListener('click', (e) => { e.stopPropagation(); const now = togFav(s.id); st.textContent = now ? '★' : '☆'; st.classList.toggle('on', now); if (hf === 'Favorites') build(); }); card.appendChild(st); }
      if (on) card.classList.add('on'); else if (!own && (s.bonus || getCoins() < s.price)) card.classList.add('poor'); if (!own) card.classList.add('locked');
      card.addEventListener('click', () => { if (cat === 'kaiju' && !unl.includes(s.key)) { $('note').textContent = 'Win this monster in the Kaiju Madness prize games first, then its skin can be bought.'; return; } if (!owned.includes(s.id)) { if (s.secret) { $('note').textContent = '🏆 A secret collection: it cannot be bought. Hint: ' + s.bonus; return; } if (s.bonus) { $('note').textContent = 'Bonus skin: ' + s.bonus + ' to unlock it.'; return; } if (getCoins() < s.price) { $('note').textContent = 'Not enough coins yet: ' + s.name + ' costs ' + s.price + '. Beat a game to earn more.'; return; }
        askBuy(s, card.querySelector('canvas'), () => { if (!buy(s.id)) return; if (s.havoc) ACH.owned(); $('note').textContent = 'Bought ' + s.name + '!'; const sp = document.getElementById('wrap').scrollTop; if (!(LIST_CATS.includes(cat) && eq[cat].length >= listMax(cat))) equip(slotOf(s), s.id); build(); renderAll(); document.getElementById('wrap').scrollTop = sp; }); return; } if (on && lastEq.id === s.id && performance.now() - lastEq.t < 650) return; /* (a quick double tap: the second tap doesn't take off the skin the first just put on) */ if (!on) lastEq = { id: s.id, t: performance.now() }; const sp = document.getElementById('wrap').scrollTop; if (cat === 'horde' && hhAll()) { setHhAll(false); equip('horde', null); equip('horde', s.id); $('note').textContent = 'Your own set: ' + s.name + '. Tap more zombies to add them; Horde Havoc! and Zombie Air Raid share them out evenly.'; build(); renderAll(); document.getElementById('wrap').scrollTop = sp; return; } /* (in the mix, a tap starts your own set) */ if (LIST_CATS.includes(cat) && !on && eq[cat].length >= listMax(cat)) { $('note').textContent = listMax(cat) + ' at most. Tap one to take it off.'; return; } equip(slotOf(s), LIST_CATS.includes(cat) ? s.id : (on ? null : s.id)); build(); renderAll(); document.getElementById('wrap').scrollTop = sp; });
      const lockedK = cat === 'kaiju' && !unl.includes(s.key); if (lockedK) { card.classList.add('poor'); card.querySelector('em').textContent = '🔒 monster locked'; } (lockedK ? lockedRow : row).appendChild(card);
      if (card.querySelector('canvas')) show(card.querySelector('canvas'), () => { let obj;
        if (cat === 'fx') { const fx = FX_SKINS[s.key]; obj = new THREE.Group(); if (fx.flames) { for (let i = 0; i < 14; i++) { const mm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: fx.flames[i % 3] })); mm.position.set((Math.random() - 0.5) * 0.8, 0.4 + Math.random() * 1.4, (Math.random() - 0.5) * 0.8); mm.rotation.set(Math.random() * 3, Math.random() * 3, 0); mm.scale.setScalar(1.2 - i * 0.06); obj.add(mm); } } else { for (let i = 0; i < 6; i++) { const mm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshLambertMaterial({ color: fx.junk })); mm.position.set((Math.random() - 0.5) * 1.2, 0.3 + Math.random() * 1.2, (Math.random() - 0.5) * 1.2); mm.rotation.set(Math.random() * 3, Math.random() * 3, 0); obj.add(mm); } } }
        else if (cat === 'kaiju') obj = kjObj(s.key, s.look);
        else if (cat === 'craft') obj = crObj(s.craft, s.key);
        else if (cat === 'horde') obj = s.havoc ? HXP.xPreview(s.key) : hordePreview(s.key);
        else if (cat === 'blob') obj = blobObj(s.key);
        else if (cat === 'tornado') { obj = twPreview.make(true, [], s.key); obj.scale.setScalar(0.2); obj.position.y = -0.15; twMade.push(obj); }
        else if (cat === 'car') { obj = makeCar(CAR_SKINS[s.key].color, CAR_SKINS[s.key]); obj.scale.setScalar(1.1); obj.position.y = 0.2; } else { obj = makeCharacter(cat === 'npc' ? 'pink' : 'worker', { skin: CHAR_SKINS[s.key] }); obj.position.y = -0.1; }
        return obj; }, { tw: cat === 'tornado', rig: cat === 'kaiju', walk: cat === 'npc' || cat === 'player', craft: cat === 'craft' || cat === 'horde' });
    }
    if (cat === 'craft') { const slot = 'cr_' + crSel, none = document.createElement('button'), noneOn = !eq[slot]; none.className = 'skin' + (noneOn ? ' on' : ''); none.innerHTML = '<canvas width="150" height="150"></canvas><b>Default</b><span>Its own ' + (crSel === 'ufo' ? 'violet' : 'army olive') + ' paint.</span><em>' + (noneOn ? 'EQUIPPED' : 'Tap to wear') + '</em>'; none.addEventListener('click', () => { const sp = $('wrap').scrollTop; equip(slot, null); build(); renderAll(); $('wrap').scrollTop = sp; }); row.prepend(none); show(none.querySelector('canvas'), () => crObj(crSel, null), { craft: true }); continue; }
    if (cat === 'kaiju') { const slot = 'kj_' + kjSel, none = document.createElement('button'), noneOn = !eq[slot]; none.className = 'skin' + (noneOn ? ' on' : ''); none.innerHTML = '<canvas width="150" height="150"></canvas><b>Normal ' + KAIJU[kjSel].name + '</b><span></span><em>' + (noneOn ? 'EQUIPPED' : 'Tap to wear') + '</em>'; none.addEventListener('click', () => { equip(slot, null); build(); renderAll(); }); row.prepend(none); show(none.querySelector('canvas'), () => kjObj(kjSel, false), { rig: true }); continue; }
    const none = document.createElement('button'); const noneOn = cat === 'horde' ? !hhAll() && !eq[cat].length : LIST_CATS.includes(cat) ? !eq[cat].length : !eq[cat]; none.className = 'skin plain' + (noneOn ? ' on' : ''); none.innerHTML = '<b>Default</b><span>' + (LIST_CATS.includes(cat) ? 'Clears the set (' + eq[cat].length + ' picked).' : 'No skin.') + '</span><em>' + (noneOn ? 'EQUIPPED' : 'Tap to equip') + '</em>'; none.addEventListener('click', () => { const sp = document.getElementById('wrap').scrollTop; if (cat === 'horde') setHhAll(false); equip(cat, null); build(); renderAll(); document.getElementById('wrap').scrollTop = sp; }); row.appendChild(none);
    if (cat === 'horde') { const mix = document.createElement('button'), mOn = hhAll(), n = hhSet(true).filter(Boolean).length; mix.className = 'skin plain' + (mOn ? ' on' : ''); mix.innerHTML = '<b>🎲 MIX OF ALL MY ZOMBIES</b><span>Horde Havoc! and Zombie Air Raid: every zombie skin you have won or bought, shared out evenly' + (n ? ' (' + n + ' now)' : ' (the classic green until you have one)') + '. New ones join in as you win them.</span><em>' + (mOn ? 'ON' : 'Tap to use') + '</em>'; mix.addEventListener('click', () => { const sp = document.getElementById('wrap').scrollTop; setHhAll(true); build(); renderAll(); document.getElementById('wrap').scrollTop = sp; }); row.prepend(mix); }
  }
}
{ const from = new URLSearchParams(location.search).get('from'); const ok = { extract: 'zombieville.html', alley: 'tornado.html', survival: 'deadcity.html', kaiju: 'kaiju.html', airraid: 'airraid.html', beamup: 'beamup.html', blob: 'blob.html', horde: 'horde.html' }[from];
  if (ok) { const b = $('backBtn'); b.style.display = 'inline-block'; b.textContent = '◀ ' + { extract: 'EXTRACT', alley: 'TORNADO TIME!', survival: 'DEAD CITY', kaiju: 'KAIJU MADNESS', airraid: 'ZOMBIE AIR RAID', beamup: "BEAM 'EM UP!", blob: 'BLOB UNLEASHED!', horde: 'HORDE HAVOC!' }[from]; b.addEventListener('click', () => { location.href = ok; }); } }
/* the top bar stays on screen as the cards scroll: the title and coins slide off, the way back stays, the tabs sit just under it */
{ const W = $('wrap'), T = $('top'), B = T.querySelector('.btns'), tb = $('tabs');
  const fit = () => { const pad = parseFloat(getComputedStyle(W).paddingTop) || 0, keep = B.getBoundingClientRect().top - T.getBoundingClientRect().top, y = 6 - pad - keep; T.style.top = y + 'px'; tb.style.top = (y + T.offsetHeight - 8) + 'px'; };
  fit(); addEventListener('resize', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(T); }
build();
function renderAll() {} // the cards draw themselves now, a few each frame (livePreview.js)
renderAll();

radio(); setMusicDuck(0.5); // the radio keeps playing in the shop, at half volume
