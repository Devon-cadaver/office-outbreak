// Skins bought with the coins you earn for beating a game. Character skins change the outfit colours and add
// accessories; car skins recolour and dress the player's car and the parked cars and vans.
import { BLOB_SKINS, BLOB_KEYS } from './blob/skins.js';
import * as THREE from 'three';
import { eraLook, eraId } from './eras/kits.js';
import { STONE_FOLK, STONE_ARMY, STONE_PAL, caveFolkLook } from './eras/stoneLooks.js';
import { MARS_FOLK, MARS_FOLK_SUITS, MARS_ARMY, colonistLook } from './eras/marsLooks.js';
import { TOWN_LOOKS, ERA_LOOKS } from './figure2.js'; /* (the era's look family: a new era dresses like the era it is built on) */
import { CHAR_SKINS2, CAR_SKINS2, FX_SKINS } from './skins2.js';
import { CRAFT_SKINS, CRAFT_STORMS } from './craftSkinData.js';
import { HORDE_SKINS, HORDE_IDS } from './hordeSkinData.js';
import { XN as HX, XN_IDS as HX_IDS } from './hordeX/names.js'; /* Horde Havoc!'s own 50 zombie collections (names, prices and hints only: their shapes load in Havoc and the shop) */
import { TWISTER_SKINS } from './tornado.js';
import { KAIJU, KAIJU_SKINS } from './kaiju/rigs.js';
export { TWISTER_SKINS };

const K = { coins: 'oo_coins', owned: 'oo_skins_owned', equip: 'oo_skins_equip' };
/* a damaged save (a hand-edited or half-written value) falls back to the default instead of breaking the page: the value has to be the same kind as the default */
const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null || typeof v !== typeof d || Array.isArray(v) !== Array.isArray(d) || (typeof v === 'number' && !Number.isFinite(v)) ? d : v; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
export function getCoins() { return +get(K.coins, 0) || 0; }
export function getEarned() { const e = get('oo_coins_earned', null); return e == null ? getCoins() : +e || 0; }
export function addCoins(n) { if (n > 0) set('oo_coins_earned', Math.round((getEarned() + n) * 100) / 100); set(K.coins, Math.round((getCoins() + n) * 100) / 100); return getCoins(); } // coins can be fractional (chests pay 0.01s)
export function fmtCoins(c = getCoins()) { const v = Math.round(c * 100) / 100; return v + (v === 1 ? ' coin' : ' coins'); }
// skins bought before there were two per monster ('kaiju:<id>') become that monster's skeleton skin
{ try { const own = JSON.parse(localStorage.getItem('oo_skins_owned') || '[]'); const fix = (x) => (typeof x === 'string' && /^kaiju:[a-z0-9]+$/.test(x) ? x + ':skeleton' : x); if (own.some((x) => fix(x) !== x)) localStorage.setItem('oo_skins_owned', JSON.stringify(own.map(fix)));
  const eq = JSON.parse(localStorage.getItem('oo_skins_equip') || '{}'); let ch = false; for (const k in eq) if (fix(eq[k]) !== eq[k]) { eq[k] = fix(eq[k]); ch = true; } if (ch) localStorage.setItem('oo_skins_equip', JSON.stringify(eq)); } catch { /* ignore */ } }
// put on a skin you just won (the slot comes from its id: tornado:<k>, kaiju:<id>:<look>, or the shop's own category)
export function equipWon(id) { const s = SKINS.find((x) => x.id === id); const slot = id.startsWith('kaiju:') ? 'kj_' + id.split(':')[1] : id.startsWith('craft:') ? 'cr_' + id.split(':')[1] : s ? s.cat : null; if (slot === 'horde') { const e = getEquipped(), l = e.horde || (e.horde = []); if (!l.includes(id)) { while (l.length >= HORDE_LIST_MAX) l.shift(); l.push(id); set(K.equip, e); } return; } /* zombies won join the horde at once (the oldest worn makes room if the list is full) */ if (slot && slot !== 'npc') equip(slot, id); }
// the pause menu's CHOOSE SKIN button: opens its own little menu listing Default plus the skins you own for that slot;
// tapping one puts it on and onPick swaps it in live (onPick returns false to refuse, e.g. mid-Nukular)
export function pauseSkinRow(host, icon, slot, opts, onPick) { let b = host.querySelector('.psBtn'); if (!b) { b = document.createElement('button'); b.className = 'ghost psBtn'; host.insertBefore(b, host.querySelector('.soundRow')); }
  const owned = getOwned(), list = [[null, 'Default'], ...opts.filter(([id]) => owned.includes(id))], nameNow = () => (list.find(([id]) => id === (getEquipped()[slot] || null)) || list[0])[1];
  b.textContent = icon + ' CHOOSE SKIN (' + nameNow() + ')';
  b.onclick = (e) => { e.stopPropagation(); const m = document.createElement('div'); m.className = 'psMenu'; const box = document.createElement('div'); box.className = 'psBox'; m.appendChild(box);
    psHead(box, m, host, icon + ' CHOOSE SKIN'); if (list.length < 2) box.insertAdjacentHTML('beforeend', '<p class="psHint">No skins yet. Win them in TOTAL DESTRUCTION and prize games, or buy them in the skin shop.</p>');
    const cur = getEquipped()[slot] || null; for (const [id, name] of list) { const o = document.createElement('button'); o.className = 'ghost psOpt' + (id === cur ? ' on' : ''); o.textContent = (id === cur ? '✓ ' : '') + name;
      o.onclick = (ev) => { ev.stopPropagation(); equip(slot, id); if (onPick(id) === false) equip(slot, cur); m.remove(); pauseSkinRow(host, icon, slot, opts, onPick); }; box.appendChild(o); }
    m.addEventListener('pointerdown', (ev) => ev.stopPropagation()); document.body.appendChild(m); };
}
// a skin menu's top bar: the title and the way out stay put while the list scrolls under them. Opened from a paused game
// (host is the pause screen) the button goes straight back into the game; from a start screen it just closes the menu
export function psHead(box, m, host, title) { const top = document.createElement('div'); top.className = 'psTop'; top.innerHTML = '<h2>' + title + '</h2>';
  const res = host && host.querySelector('#taResume'), go = document.createElement('button'); go.className = 'psGo'; go.textContent = res ? '▶ BACK TO GAME' : '◀ BACK';
  go.onclick = (ev) => { ev.stopPropagation(); m.remove(); if (res) res.click(); }; top.appendChild(go); box.appendChild(top); return top; }
export function totalReward(ids, nameOf, host) { const pool = ids.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const id = pool.find((x) => grantSkin(x)); if (id) equipWon(id); else addCoins(5); const u = document.createElement('div'); u.className = 'bonusSkin';
  u.innerHTML = id ? '💥 TOTAL DESTRUCTION REWARD: <b>' + nameOf(id).toUpperCase() + '</b><br><small>A free skin, and it\'s on for your next round. Switch skins from the pause menu.</small>' : '💥 TOTAL DESTRUCTION REWARD: <b>+5 🪙</b><br><small>You already own every skin, so have some coins.</small>'; host.appendChild(u); return id; }
export function grantSkin(id) { const owned = getOwned(); if (owned.includes(id)) return false; owned.push(id); set(K.owned, owned); return true; }
// skins everyone has from the start
const FREE_SKINS = [...Object.entries(TWISTER_SKINS).filter(([, s]) => s.free).map(([k]) => 'tornado:' + k), ...Object.entries(CRAFT_SKINS).flatMap(([c, l]) => Object.keys(l).filter((k) => l[k].free).map((k) => 'craft:' + c + ':' + k)), ...HORDE_IDS.filter((k) => HORDE_SKINS[k].free).map((k) => 'horde:' + k)];
export function getOwned() { const o = get(K.owned, []).filter((x) => typeof x === 'string'); return [...o, ...FREE_SKINS.filter((x) => !o.includes(x))]; }
export function getEquipped() { const e = { player: null, npc: [], car: null, horde: [], fx: null, tornado: null, blob: null, ...get(K.equip, {}) }; for (const k of ['npc', 'car', 'horde']) { if (typeof e[k] === 'string') e[k] = [e[k]]; if (!Array.isArray(e[k])) e[k] = []; e[k] = e[k].filter((x) => typeof x === 'string'); }
    for (const k in e) if (!['npc', 'car', 'horde'].includes(k) && typeof e[k] !== 'string') e[k] = null; /* (one skin per slot: an id or nothing) */ /* townsfolk and cars: a list (older saves had one car) */ return e; }
export const NPC_MAX = 10;
/* HORDE HAVOC!'s horde (Dec 13 2026, Sean): MIX OF ALL MY ZOMBIES (the default) wears every zombie skin you have won or bought, shared out
   evenly (the classic green while you have none); or, once you tap zombies in the Skin Shop, only the ones picked there (the worn list,
   e.horde), shared out evenly. A zombie skin won joins the worn list too (equipWon), so it is worn either way. The worn list holds up to
   HORDE_LIST_MAX (more zombie skins are coming); townsfolk and cars keep NPC_MAX */
export const HORDE_LIST_MAX = 64; /* (62 zombie collections in all, Dec 13 2026) */
export const listMax = (cat) => (cat === 'horde' ? HORDE_LIST_MAX : NPC_MAX);
export function hhAll() { return get(K.equip, {}).hhAll !== 'pick'; } /* (kept as text: getEquipped clears any slot that is not) */
export function setHhAll(v) { const e = getEquipped(); e.hhAll = v ? 'all' : 'pick'; set(K.equip, e); }
export function hhSet(all = hhAll()) { const keys = (l) => [...new Set(l.map((x) => String(x)).filter((x) => x.startsWith('horde:')).map((x) => x.slice(6)).filter((k) => HORDE_SKINS[k] || HX[k]))];
  const l = all ? keys(get(K.owned, []).filter((x) => typeof x === 'string')) : keys(getEquipped().horde); return l.length ? l : [null]; }
export const LIST_CATS = ['npc', 'car', 'horde']; // the ones you can wear several of, each a share of the town (or the horde)
export function equip(cat, id) { const e = getEquipped(); if (LIST_CATS.includes(cat)) { const list = e[cat]; if (id == null) e[cat] = []; else if (list.includes(id)) e[cat] = list.filter((x) => x !== id); else if (list.length < listMax(cat)) list.push(id); } else e[cat] = id; set(K.equip, e); }
export function isEquipped(cat, id) { const e = getEquipped(); return LIST_CATS.includes(cat) ? e[cat].includes(id) : e[cat] === id; }
// how much of the town wears the skins you picked: a quarter for each one, all of it from four; past four they share it evenly
export const townShare = (n) => Math.min(1, n * 0.25);
export function buy(id) { const s = SKINS.find((x) => x.id === id); if (!s) return false; const owned = getOwned(); if (owned.includes(id)) return true; if (s.bonus) return false; if (getCoins() < s.price) return false; addCoins(-s.price); owned.push(id); set(K.owned, owned); return true; }

const box = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(0.5, 1, 10), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), sphere = new THREE.SphereGeometry(0.5, 12, 8), ring = new THREE.TorusGeometry(0.5, 0.08, 6, 14);

// character skins: outfit colours plus a dress(parts) hook. parts = { g, body, head, armL, armR, legL, legR, part(geo, color, sx, sy, sz, x, y, z) }
export const CHAR_SKINS = {
  // the era outfits: townsfolk wear them in the Wild West and the Future, and you can buy them to use anywhere
  cowpoke: { name: 'Cowpoke', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf0c9a6, hair: 0x5a3a24, shirt: 0xb84a3a, pants: 0x3a4a6a, tie: null },
    dress: ({ head, body, part }) => { head.add(part(cyl, 0x7a5232, 0.98, 0.05, 0.98, 0, 0.6, 0)); head.add(part(cyl, 0x7a5232, 0.52, 0.34, 0.52, 0, 0.78, 0)); head.add(part(cyl, 0x2a1a10, 0.54, 0.06, 0.54, 0, 0.66, 0));
      const band = part(cone, 0xc62828, 0.36, 0.26, 0.2, 0, 0.06, 0.24); band.rotation.x = Math.PI; head.add(band); /* bandana */ for (const s of [-1, 1]) body.add(part(box, 0x5a3a24, 0.22, 0.48, 0.66, s * 0.25, 1.27, 0)); body.add(part(box, 0xd8b04a, 0.1, 0.1, 0.04, -0.24, 1.38, 0.34)); } },
  neon: { name: 'Neon Citizen', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf0c9a6, hair: 0xe8eef4, shirt: 0x1c2030, pants: 0x2a3044, tie: null },
    dress: ({ head, body, armL, armR, part }) => { const glow = (m, c) => { m.material = new THREE.MeshBasicMaterial({ color: c }); return m; };
      const halo = glow(part(ring, 0x3af0ff, 0.62, 0.62, 0.62, 0, 0.86, 0), 0x3af0ff); halo.rotation.x = Math.PI / 2; head.add(halo); head.add(glow(part(box, 0x3af0ff, 0.5, 0.09, 0.1, 0, 0.36, 0.3), 0x3af0ff)); // halo ring hat, visor
      for (const a of [armL, armR]) { const cuff = glow(part(ring, 0xff4fd8, 0.32, 0.32, 0.5, 0, -0.95, 0), 0xff4fd8); cuff.rotation.x = Math.PI / 2; a.add(cuff); } // glowing cuffs
      body.add(glow(part(box, 0x3af0ff, 0.72, 0.05, 0.64, 0, 1.02, 0), 0x3af0ff)); } }, // light-strip belt
  witch: { name: 'Witch', price: 1, cats: ['player', 'npc'], outfit: { skin: 0x9fe08a, hair: 0x2a1a3a, shirt: 0x1a1024, pants: 0x1a1024, tie: null },
    dress: ({ head, armL, part }) => { head.add(part(cyl, 0x1a1024, 0.95, 0.06, 0.95, 0, 0.62, 0)); head.add(part(cone, 0x3a1a5a, 0.55, 0.75, 0.55, 0, 0.98, 0)); head.add(part(box, 0x7dff3a, 0.56, 0.08, 0.56, 0, 0.66, 0)); const broom = part(cyl, 0x8a5a3a, 0.06, 1.6, 0.06, 0, -0.5, 0.15); broom.rotation.x = 0.3; armL.add(broom); armL.add(part(cone, 0xc9a35a, 0.26, 0.4, 0.26, 0, -1.25, 0.4)); } },
  skeleton: { name: 'Skeleton', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xe8e2c8, hair: null, shirt: 0xe8e2c8, pants: 0xe8e2c8, tie: null },
    dress: ({ body, head, part }) => { for (let i = 0; i < 3; i++) body.add(part(box, 0x1a1a1a, 0.7, 0.05, 0.62, 0, 1.15 + i * 0.14, 0)); body.add(part(box, 0x1a1a1a, 0.06, 0.55, 0.62, 0, 1.3, 0)); for (const ex of [-0.13, 0.13]) head.add(part(sphere, 0x111111, 0.2, 0.22, 0.12, ex, 0.36, 0.26)); head.add(part(box, 0x111111, 0.22, 0.05, 0.1, 0, 0.14, 0.3)); } },
  hazmat: { name: 'Hazmat suit', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf0c9a6, hair: null, shirt: 0xe8d54a, pants: 0xe8d54a, tie: null },
    dress: ({ head, body, part }) => { head.add(part(sphere, 0xe8d54a, 0.74, 0.74, 0.74, 0, 0.33, -0.04)); head.add(part(box, 0x2a4a5a, 0.46, 0.3, 0.1, 0, 0.36, 0.33)); body.add(part(cyl, 0x8a8f96, 0.22, 0.6, 0.22, 0, 1.3, -0.35)); } },
  ninja: { name: 'Ninja', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf0c9a6, hair: 0x111111, shirt: 0x111111, pants: 0x111111, tie: null },
    dress: ({ head, body, part }) => { head.add(part(sphere, 0x111111, 0.68, 0.68, 0.68, 0, 0.3, -0.03)); head.add(part(box, 0xf0c9a6, 0.42, 0.16, 0.1, 0, 0.36, 0.32)); head.add(part(box, 0xc62828, 0.72, 0.08, 0.72, 0, 0.5, 0)); const sw = part(box, 0xd6d6e0, 0.05, 1.2, 0.08, 0.2, 1.5, -0.4); sw.rotation.z = 0.6; body.add(sw); } },
  pirate: { name: 'Pirate', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xe9c39e, hair: 0x2a1a10, shirt: 0x8a1a2a, pants: 0x2b2b33, tie: 0xe8d54a },
    dress: ({ head, armR, part }) => { head.add(part(box, 0x111111, 1.1, 0.18, 0.5, 0, 0.6, 0)); head.add(part(box, 0x111111, 0.6, 0.3, 0.6, 0, 0.74, 0)); head.add(part(box, 0x111111, 0.18, 0.14, 0.06, -0.13, 0.34, 0.33)); head.add(part(box, 0x111111, 0.02, 0.05, 0.7, 0, 0.42, 0)); armR.add(part(cyl, 0xd6d6e0, 0.05, 0.9, 0.05, 0, -1.0, 0.2)); } },
  elf: { name: 'Elf', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf0c9a6, hair: 0xd6a04a, shirt: 0x1e8a4a, pants: 0xc62828, tie: null },
    dress: ({ head, part }) => { head.add(part(cone, 0xc62828, 0.6, 0.7, 0.6, 0, 0.8, 0)); head.add(part(sphere, 0xffffff, 0.16, 0.16, 0.16, 0, 1.15, 0)); head.add(part(box, 0xffffff, 0.7, 0.1, 0.7, 0, 0.5, 0)); for (const ex of [-1, 1]) head.add(part(cone, 0xf0c9a6, 0.14, 0.26, 0.1, ex * 0.36, 0.34, 0)).rotation.z = -ex * 1.4; } },
  robot: { name: 'Robot', price: 1, cats: ['player', 'npc'], outfit: { skin: 0x9aa4b0, hair: null, shirt: 0x6a7684, pants: 0x4a5560, tie: null },
    dress: ({ head, body, part }) => { head.add(part(box, 0x9aa4b0, 0.7, 0.66, 0.7, 0, 0.33, 0)); head.add(part(box, 0x3fdfff, 0.5, 0.12, 0.06, 0, 0.38, 0.36)); head.add(part(cyl, 0x4a5560, 0.04, 0.4, 0.04, 0, 0.8, 0)); head.add(part(sphere, 0xff3a3a, 0.12, 0.12, 0.12, 0, 1.0, 0)); body.add(part(box, 0x3fdfff, 0.2, 0.2, 0.06, 0, 1.35, 0.32)); } },
  punk: { name: 'Punk rocker', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf0c9a6, hair: null, shirt: 0x1e1b22, pants: 0x2a2a33, tie: null },
    dress: ({ head, body, part }) => { for (let i = 0; i < 5; i++) part && head.add(part(box, 0xff2a8a, 0.12, 0.34 + Math.abs(2 - i) * -0.05, 0.1, 0, 0.78, 0.22 - i * 0.11)); head.add(part(box, 0x1a1a1a, 0.7, 0.1, 0.7, 0, 0.5, -0.02)); body.add(part(box, 0xd6d6e0, 0.8, 0.06, 0.64, 0, 1.08, 0)); body.add(part(box, 0xe8d54a, 0.3, 0.2, 0.06, 0, 1.4, 0.31)); for (const sx of [-1, 1]) body.add(part(cone, 0xd6d6e0, 0.1, 0.12, 0.1, sx * 0.3, 1.58, 0.1)); } },
  goth: { name: 'Goth kid', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf4f0f4, hair: 0x0a0a0a, shirt: 0x0a0a0a, pants: 0x0a0a0a, tie: null },
    dress: ({ head, body, part }) => { head.add(part(box, 0x0a0a0a, 0.74, 0.25, 0.3, 0, 0.3, -0.25)); for (const ex of [-0.13, 0.13]) head.add(part(box, 0x1a1a1a, 0.18, 0.06, 0.06, ex, 0.27, 0.31)); head.add(part(box, 0x3a1a3a, 0.16, 0.04, 0.06, 0, 0.16, 0.32)); body.add(part(ring, 0x8a8f96, 0.5, 0.5, 0.5, 0, 1.5, 0.3)); body.add(part(box, 0x6a3a8a, 0.12, 0.3, 0.06, 0, 1.3, 0.31)); } },
  frank: { name: 'Frankenstein', price: 1, cats: ['player', 'npc'], outfit: { skin: 0x8fbf7a, hair: 0x0a0a0a, shirt: 0x2a2a33, pants: 0x1a1a22, tie: null },
    dress: ({ head, part }) => { head.add(part(box, 0x0a0a0a, 0.7, 0.2, 0.7, 0, 0.6, 0)); head.add(part(box, 0x8fbf7a, 0.7, 0.08, 0.7, 0, 0.5, 0)); for (const sx of [-1, 1]) { const b = part(cyl, 0x8a8f96, 0.1, 0.16, 0.1, sx * 0.4, 0.22, 0); b.rotation.z = Math.PI / 2; head.add(b); } head.add(part(box, 0x1a1a1a, 0.3, 0.03, 0.06, 0.12, 0.52, 0.33)); head.add(part(box, 0x1a1a1a, 0.26, 0.04, 0.06, 0, 0.15, 0.32)); } },
  rainbow: { name: 'Rainbow', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xf0c9a6, hair: 0xff2a8a, shirt: 0xff3a3a, pants: 0x3a7aff, tie: null },
    dress: ({ body, head, part }) => { const cols = [0xff8a1a, 0xffd24a, 0x3fdf4a, 0x3a7aff, 0x9a3fff]; cols.forEach((c, i) => body.add(part(box, c, 0.82, 0.07, 0.64, 0, 1.1 + i * 0.09, 0))); head.add(part(sphere, 0xffd24a, 0.72, 0.3, 0.72, 0, 0.6, 0)); head.add(part(sphere, 0x3fdf4a, 0.72, 0.16, 0.72, 0, 0.68, 0)); } },
  clown: { name: 'Clown', price: 1, cats: ['player', 'npc'], outfit: { skin: 0xe8e86a, hair: 0x3a5fd6, shirt: 0x2ad6e0, pants: 0x3a2fd0, tie: null },
    dress: ({ head, part }) => { for (const sx of [-1, 1]) head.add(part(sphere, 0x3a5fd6, 0.36, 0.36, 0.36, sx * 0.36, 0.32, -0.05)); head.add(part(sphere, 0xff2a2a, 0.17, 0.17, 0.17, 0, 0.2, 0.36)); } },
};
// car skins: body colour plus a dress(part, kind) hook. The car body is 0.95 wide, 1.9 long, roof at y 0.93; vans are 1.0 x 2.1, roof at 0.9
export const CAR_SKINS = {
  ateam: { name: 'Getaway Van', price: 1, color: 0x1a1a1e, dress: (part, kind) => { const z0 = kind === 'van' ? -0.1 : 0, sx0 = kind === 'van' ? 0.51 : 0.485; /* a lime lightning bolt down each side, and a roof rack with the bags on it */ for (const sx of [-sx0, sx0]) { part(box, 0x9dff3a, 0.03, 0.08, 0.6, sx, 0.62, z0 + 0.42).rotation.x = 0.55; part(box, 0x9dff3a, 0.03, 0.08, 0.5, sx, 0.5, z0).rotation.x = -0.55; part(box, 0x9dff3a, 0.03, 0.08, 0.6, sx, 0.38, z0 - 0.42).rotation.x = 0.55; } for (const x of [-0.35, 0.35]) part(box, 0x8a8f96, 0.05, 0.05, 1.2, x, 1.0, -0.2); for (const z of [-0.7, 0.3]) part(box, 0x8a8f96, 0.75, 0.05, 0.05, 0, 1.0, z); part(box, 0x5a3a22, 0.4, 0.2, 0.5, -0.1, 1.12, -0.35); part(box, 0x2a4a6a, 0.3, 0.16, 0.36, 0.18, 1.1, 0.05); } },
  madmax: { name: 'Scrapyard Rig', price: 1, color: 0x6a4a2a, dress: (part, kind) => { const L = kind === 'van' ? 2.1 : 1.9; for (let i = 0; i < 4; i++) { const sp = part(cone, 0x8a8f96, 0.1, 0.3, 0.1, -0.5 + i * 0.33, 0.45, L / 2 + 0.1); sp.rotation.x = Math.PI / 2; } part(cyl, 0x2a2a2e, 0.14, 0.5, 0.14, 0.3, 0.9, -0.9); part(box, 0x8a8f96, 1.05, 0.3, 0.1, 0, 0.3, L / 2 + 0.04); /* a primer-grey door off another car, and a spare tyre on the roof */ part(box, 0x8a8e92, (kind === 'van' ? 1.0 : 0.95) + 0.04, 0.34, 0.5, 0, 0.47, 0.1); part(cyl, 0x1a1a1c, 0.62, 0.18, 0.62, -0.05, 1.04, -0.35); part(cyl, 0x8a8f96, 0.26, 0.2, 0.26, -0.05, 1.04, -0.35); } },
  police: { name: 'Police cruiser', price: 1, color: 0xf0f0f0, dress: (part, kind) => { const L = kind === 'van' ? 2.1 : 1.9; part(box, 0x1a1a2e, 1.02, 0.2, L * 0.5, 0, 0.3, 0); part(box, 0x1a1a2e, 0.9, 0.3, 0.3, 0, 0.5, L / 2 - 0.1); part(box, 0xff3a3a, 0.3, 0.1, 0.12, -0.2, 0.98, -0.15); part(box, 0x3a7aff, 0.3, 0.1, 0.12, 0.2, 0.98, -0.15); part(box, 0xffd24a, 0.14, 0.05, 0.14, 0, 0.5, L / 2 + 0.02); } },
  hearse: { name: 'Hearse', price: 1, color: 0x111114, dress: (part, kind) => { const L = kind === 'van' ? 2.1 : 1.9; part(box, 0x111114, 0.9, 0.3, L * 0.5, 0, 0.9, -0.4); part(box, 0x8a8f96, 0.05, 0.3, L * 0.5, 0.46, 0.9, -0.4); part(box, 0x8a8f96, 0.05, 0.3, L * 0.5, -0.46, 0.9, -0.4); part(box, 0xc9a35a, 0.6, 0.06, 0.2, 0, 0.9, -L / 2 - 0.02); } },
  pizza: { name: 'Pizza wagon', price: 1, color: 0xff8a1a, dress: (part) => { part(box, 0xffffff, 0.8, 0.3, 0.7, 0, 1.1, -0.2); part(box, 0xc62828, 0.82, 0.06, 0.72, 0, 1.27, -0.2); part(cyl, 0xe8d54a, 0.28, 0.06, 0.28, 0, 1.3, -0.2); part(box, 0xc62828, 0.1, 0.05, 0.1, 0.05, 1.34, -0.25); } },
  sleigh: { name: "Santa's sleigh", price: 1, color: 0xc62828, replace: true, dress: (part) => { part(box, 0xc62828, 0.9, 0.42, 1.7, 0, 0.5, -0.1); part(box, 0xc62828, 0.9, 0.5, 0.3, 0, 0.75, -0.95); part(box, 0xc62828, 0.9, 0.3, 0.3, 0, 0.65, 0.75); part(box, 0xffd24a, 0.94, 0.06, 1.74, 0, 0.72, -0.1); part(box, 0x5a3a22, 0.7, 0.08, 0.4, 0, 0.72, -0.5); for (const sx of [-0.4, 0.4]) { part(box, 0xffd24a, 0.06, 0.06, 2.0, sx, 0.12, 0); part(box, 0xffd24a, 0.06, 0.3, 0.06, sx, 0.25, -0.6); part(box, 0xffd24a, 0.06, 0.3, 0.06, sx, 0.25, 0.6); const tip = part(cyl, 0xffd24a, 0.06, 0.4, 0.06, sx, 0.25, 1.1); tip.rotation.x = 0.9; } part(box, 0x1e8a4a, 0.3, 0.3, 0.3, -0.2, 0.86, -0.4); part(box, 0x3a7aff, 0.26, 0.26, 0.26, 0.2, 0.84, -0.3); part(box, 0xffd24a, 0.32, 0.06, 0.06, -0.2, 0.86, -0.4); } },
  reindeer: { name: 'Reindeer', price: 1, color: 0x8a5a3a, replace: true, dress: (part) => { part(box, 0x8a5a3a, 0.6, 0.5, 1.3, 0, 0.75, -0.1); part(box, 0xc9a37a, 0.5, 0.2, 1.1, 0, 0.52, -0.1); for (const [lx, lz] of [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.5], [0.2, -0.5]]) part(box, 0x6a4a2a, 0.14, 0.55, 0.14, lx, 0.27, lz); part(box, 0x8a5a3a, 0.26, 0.5, 0.3, 0, 1.15, 0.6); part(box, 0x8a5a3a, 0.34, 0.3, 0.5, 0, 1.4, 0.8); part(sphere, 0xff3a3a, 0.16, 0.16, 0.16, 0, 1.35, 1.08); for (const sx of [-1, 1]) { const a = part(cyl, 0xe8e2c8, 0.05, 0.6, 0.05, sx * 0.14, 1.75, 0.65); a.rotation.z = sx * 0.5; const b = part(cyl, 0xe8e2c8, 0.04, 0.3, 0.04, sx * 0.3, 1.9, 0.65); b.rotation.z = -sx * 0.6; part(sphere, 0x111111, 0.07, 0.07, 0.07, sx * 0.1, 1.48, 1.0); } part(box, 0x8a5a3a, 0.12, 0.25, 0.12, 0, 0.9, -0.8); } },
  dragon: { name: 'Small dragon', price: 1, color: 0x2f8a3f, replace: true, dress: (part) => { part(box, 0x2f8a3f, 0.7, 0.55, 1.4, 0, 0.6, -0.1); part(box, 0xc9e06a, 0.5, 0.2, 1.2, 0, 0.36, -0.1); for (const [lx, lz] of [[-0.3, 0.4], [0.3, 0.4], [-0.3, -0.5], [0.3, -0.5]]) part(box, 0x257a35, 0.18, 0.45, 0.2, lx, 0.22, lz); part(box, 0x2f8a3f, 0.4, 0.4, 0.6, 0, 0.95, 0.85); part(box, 0xc9e06a, 0.3, 0.12, 0.3, 0, 0.8, 1.05); for (const sx of [-1, 1]) { const h = part(cone, 0xe8e2c8, 0.1, 0.3, 0.1, sx * 0.14, 1.25, 0.75); h.rotation.z = sx * 0.4; part(sphere, 0xffd24a, 0.1, 0.1, 0.1, sx * 0.14, 1.0, 1.12); const w = part(box, 0x1f5a2f, 1.0, 0.04, 0.6, sx * 0.75, 1.0, -0.2); w.rotation.z = sx * 0.5; } for (let i = 0; i < 3; i++) { const t = part(cone, 0x2f8a3f, 0.32 - i * 0.08, 0.5, 0.32 - i * 0.08, 0, 0.6 - i * 0.1, -1.0 - i * 0.4); t.rotation.x = -Math.PI / 2; } for (let i = 0; i < 4; i++) part(cone, 0xc9a35a, 0.12, 0.2, 0.12, 0, 0.95, 0.4 - i * 0.35); } },
};
Object.assign(CHAR_SKINS, CHAR_SKINS2); for (const [k, s] of Object.entries(CHAR_SKINS)) s.key = k; /* its look in figure2.js (TOWN_LOOKS) */ Object.assign(CAR_SKINS, CAR_SKINS2); CAR_SKINS.dragon.price = 3; CAR_SKINS.sleigh.price = 2; CAR_SKINS.reindeer.price = 2;
export { FX_SKINS };
/* Blob Unleashed!: what each goo looks like, for the shop cards */
const BLOB_DESC = { blood: 'Thick dark red, leaves a gory trail.', acid: 'Glowing green acid that eats through anything.', lava: 'Molten rock under a cracked, burning crust.', slime: 'Bright green ooze, extra slick.', ghost: 'Pale and see-through, with a cold glow.', pumpkin: 'Halloween orange with a candle glow inside.', candy: 'Sticky sweet pink and purple goo.', gold: 'Solid gold. Eats the town in style.', ice: 'Frozen blue slush that never melts.', void: 'Pure black, darker than night, with a violet rim.', disco: 'Flashing party colours on the dance floor.', glitch: 'A broken video game that came to life.', cosmic: 'Deep space and stars inside the goo.' };
const cap = (t) => t.charAt(0) + t.slice(1).toLowerCase();
export const SKINS = [
  ...BLOB_KEYS.filter((k) => k !== 'blob').map((k) => ({ id: 'blob:' + k, key: k, cat: 'blob', name: cap(BLOB_SKINS[k].name) + ' Blob', price: (BLOB_SKINS[k].lv || 0) <= 2 ? 2 : 3, desc: BLOB_DESC[k] || '', bonus: null })),
  ...Object.entries(CHAR_SKINS).flatMap(([id, s]) => s.cats.map((cat) => ({ id: cat + ':' + id, key: id, cat, name: s.name + (cat === 'npc' ? ' survivors' : ''), price: cat === 'npc' ? 1 : 2, desc: cat === 'npc' ? 'Pick up to ten; survivors and crowds wear a random mix.' : 'Your character wears it in both games.' }))),
  ...Object.entries(FX_SKINS).map(([id, s]) => ({ id: 'fx:' + id, key: id, cat: 'fx', name: s.name, price: s.price, desc: s.flames ? 'Hellfire, burning zombies and fires change colour.' : 'What you throw turns to gold.' })),
  ...Object.entries(CAR_SKINS).map(([id, s]) => ({ id: 'car:' + id, key: id, cat: 'car', name: s.name, price: s.price, desc: 'Your car and the parked cars and vans.' })),
  ...Object.entries(KAIJU_SKINS).flatMap(([id, looks]) => Object.values(looks).map((s) => ({ id: 'kaiju:' + id + ':' + s.look, key: id, look: s.look, cat: 'kaiju', name: s.name, price: 1, desc: (id === 'mike' && s.look === 'halloween' ? 'His Halloween costume: a frilly pink tutu and a long blond wig.' : s.look === 'gear' ? 'Alternate ring gear in new colours.' : s.look === 'skeleton' ? 'Black with bone-white plates and red eyes.' : "Glowing orange bones and a flaming jack-o'-lantern head (or a witch's hat).") }))),
  ...Object.entries(TWISTER_SKINS).map(([id, s]) => ({ id: 'tornado:' + id, key: id, cat: 'tornado', name: s.name, price: s.price, desc: s.desc, bonus: s.bonus || null })),
  // Zombie Air Raid's horde (hordeSkinData.js): wear several, each a share of the horde, like townsfolk outfits
  ...HORDE_IDS.map((k) => ({ id: 'horde:' + k, key: k, cat: 'horde', name: HORDE_SKINS[k].name, price: HORDE_SKINS[k].price, desc: HORDE_SKINS[k].desc + ' With the ' + HORDE_SKINS[k].giant + '.', bonus: null, hcat: null })),
  // Horde Havoc!'s own zombie collections (hordeX/data.js): worn in Havoc only (havoc: true keeps them out of the other games' prize pools); the secret ten are won by achievements, never sold
  ...HX_IDS.map((k) => ({ id: 'horde:' + k, key: k, cat: 'horde', name: HX[k].name, price: HX[k].hint ? 0 : 2, desc: HX[k].desc, bonus: HX[k].hint, havoc: true, secret: !!HX[k].hint, hcat: HX[k].cat })),
  // the bonus games' craft: one skin per storm for each (craftSkinData.js). Slot cr_<craft>, so each craft wears its own
  ...Object.entries(CRAFT_SKINS).flatMap(([c, l]) => CRAFT_STORMS.filter((k) => l[k]).map((k) => ({ id: 'craft:' + c + ':' + k, key: k, craft: c, cat: 'craft', name: l[k].name, price: l[k].price, desc: l[k].desc, bonus: l[k].bonus || null, storm: TWISTER_SKINS[k] ? TWISTER_SKINS[k].name : '' }))),
];
// ---------- the army dresses for the era: Future troopers (white armour, glowing cyan visor, laser rifle) and Wild West
// cavalry (blue coat, wide-brimmed hat, yellow neckerchief, long rifle); otherwise the usual camo ----------
const glowM = (c) => new THREE.MeshBasicMaterial({ color: c });
const ARMY = {
  present: { outfit: { skin: 0xe2bf98, hair: 0x2a1a10, shirt: 0x4a5a32, pants: 0x3a4a28, tie: null },
    dress: ({ head, body, armR, part }) => { head.add(part(sphere, 0x3a4a28, 0.86, 0.56, 0.86, 0, 0.56, -0.02)); head.add(part(box, 0x2a3620, 0.9, 0.06, 0.96, 0, 0.42, 0.02)); // helmet and its rim
      body.add(part(box, 0x35452a, 0.6, 0.5, 0.26, 0, 1.36, -0.38)); body.add(part(box, 0x2a3620, 0.82, 0.1, 0.64, 0, 1.12, 0)); body.add(part(box, 0x2a3620, 0.12, 0.5, 0.62, 0.2, 1.36, 0)); // pack, belt, webbing strap
      armR.add(part(box, 0x1c1c1c, 0.08, 0.1, 0.95, 0.05, -0.68, 0.22)); armR.add(part(box, 0x4a3a2a, 0.09, 0.14, 0.3, 0.05, -0.66, -0.12)); } },
  future: { outfit: { skin: 0xe9c39e, hair: 0x1a1a1a, shirt: 0xdfe5ee, pants: 0x2a3044, tie: null },
    dress: ({ head, body, armR, part }) => { head.add(part(sphere, 0xe8eef4, 0.92, 0.6, 0.92, 0, 0.62, -0.02)); for (const sx of [-1, 1]) head.add(part(box, 0xe8eef4, 0.1, 0.5, 0.6, sx * 0.42, 0.38, 0)); const v = part(box, 0x3af0ff, 0.7, 0.12, 0.1, 0, 0.44, 0.33); v.material = glowM(0x3af0ff); head.add(v);
      body.add(part(box, 0xf2f6fa, 0.7, 0.42, 0.7, 0, 1.38, 0)); const st = part(box, 0x3af0ff, 0.72, 0.05, 0.05, 0, 1.3, 0.36); st.material = glowM(0x3af0ff); body.add(st); for (const sx of [-1, 1]) body.add(part(sphere, 0xe8eef4, 0.36, 0.26, 0.4, sx * 0.42, 1.6, 0));
      armR.add(part(box, 0x1c2030, 0.1, 0.12, 1.0, 0.05, -0.7, 0.2)); const tip = part(box, 0xff4fd8, 0.12, 0.12, 0.12, 0.05, -0.7, 0.72); tip.material = glowM(0xff4fd8); armR.add(tip); } },
  past: { outfit: { skin: 0xe9c39e, hair: 0x4a2e1a, shirt: 0x2a3a7a, pants: 0x6a7ab8, tie: null },
    dress: ({ head, body, legL, legR, armR, part }) => { head.add(part(cyl, 0x2a2a3a, 1.1, 0.05, 1.1, 0, 0.6, 0)); head.add(part(cyl, 0x2a2a3a, 0.56, 0.28, 0.56, 0, 0.76, 0)); head.add(part(cyl, 0xd8b04a, 0.58, 0.05, 0.58, 0, 0.66, 0));
      const nk = part(cone, 0xe8c040, 0.3, 0.16, 0.14, 0, -0.06, 0.26); nk.rotation.x = Math.PI; head.add(nk); const belt = part(box, 0xeeeeea, 0.12, 0.9, 0.06, 0, 1.3, 0.34); belt.rotation.z = 0.6; body.add(belt);
      for (const l of [legL, legR]) l.add(part(box, 0xe8c040, 0.05, 0.75, 0.03, 0, -0.5, 0.17)); armR.add(part(box, 0x5a3a22, 0.08, 0.1, 1.2, 0.05, -0.7, 0.25)); armR.add(part(box, 0x8a8e96, 0.05, 0.05, 0.6, 0.05, -0.64, 0.6)); } },
};
/* the Stone Age's and Mars Colony's own people (eras/stoneLooks.js, eras/marsLooks.js): each a sculpted look of its own in figure2.js
   (registered here), with the old box person's dress kept for ?fig=old. Not in CHAR_SKINS, so never sold, won or worn by the player */
ERA_LOOKS.cavefolk = (K, o, P) => caveFolkLook(K, o, P, false); ERA_LOOKS.cavesoldier = (K, o, P) => caveFolkLook(K, o, P, true);
ERA_LOOKS.colonist = (K, o, P) => colonistLook(K, o, P, false); ERA_LOOKS.marsguard = (K, o, P) => colonistLook(K, o, P, true);
for (const k of Object.keys(ERA_LOOKS)) TOWN_LOOKS.add(k);
const pickOne = (a) => a[(Math.random() * a.length) | 0], FOLK_SKIN = [0xf0c9a6, 0xe2b088, 0xd8a47a, 0xb87a52, 0x8a5a3a], FOLK_HAIR = [0x3a2216, 0x6a3a1a, 0x1a1410, 0x8a4a22, 0x2a1a10];
/* a townsperson of the era (a fresh mix of hide, skin and hair, or of suit colours, each time), or null in an era without people of its own.
   (o.tie carries a colonist's accent colour: figure2 never draws it as a tie) */
const ERA_FOLK = {
  stone: () => { const sk = pickOne(FOLK_SKIN); return { ...STONE_FOLK, key: 'cavefolk', outfit: { ...STONE_FOLK.outfit, shirt: pickOne(STONE_PAL.hides), skin: sk, pants: sk, hair: pickOne(FOLK_HAIR) } }; },
  mars: () => { const s = pickOne(MARS_FOLK_SUITS); return { ...MARS_FOLK, key: 'colonist', outfit: { ...MARS_FOLK.outfit, shirt: s[0], pants: s[0], skin: pickOne(FOLK_SKIN), hair: pickOne(FOLK_HAIR), tie: s[1] } }; } };
const ERA_ARMY = { stone: { ...STONE_ARMY, key: 'cavesoldier' }, mars: { ...MARS_ARMY, key: 'marsguard' } };
export function eraFolkSkin() { const f = ERA_FOLK[eraId()]; return f ? f() : null; }
export function armySkin() { const own = ERA_ARMY[eraId()]; if (own) return own; const e = eraLook(); return ARMY[e] || CHAR_SKINS.hunter; }
export function equippedTornado() { const e = getEquipped().tornado, k = e ? e.split(':')[1] : null; return k && TWISTER_SKINS[k] ? k : null; } /* (a skin this version doesn't know: the classic twister) */
// a car in the player's equipped car skin (or plain, in the given colour)
export function skinnedCarArgs(color) { const s = equippedSkin('car'); return s ? [s.color, s] : [color]; }
// what a townsperson wears: in the Wild West or the Future, mostly the era's outfit (some still wear your picked outfits)
export function townSkin() { const era = eraLook(), eq = equippedSkin('npc'), own = ERA_FOLK[eraId()]; if (own) return eq || own(); if (era === 'past' || era === 'future') return eq || CHAR_SKINS[era === 'past' ? 'cowpoke' : 'neon']; return eq; }
export function equippedSkin(cat) { let e = getEquipped()[cat]; if (cat === 'npc' || cat === 'car') e = e.length && Math.random() < townShare(e.length) ? e[(Math.random() * e.length) | 0] : null; /* the rest of the town keeps its own look */ if (!e) return null; const key = e.split(':')[1] || e; return cat === 'car' ? CAR_SKINS[key] || null : cat === 'fx' ? FX_SKINS[key] || null : CHAR_SKINS[key] || null; }
// ghost cars: every material on the finished group goes see-through
export function ghostify(group) { group.traverse((m) => { if (m.isMesh && m.material && m.material.color) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.45; } }); }
