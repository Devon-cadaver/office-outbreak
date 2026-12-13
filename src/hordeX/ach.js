/* Horde Havoc! secret achievements (Dec 13 2026, Sean's zombie collection expansion): each one gives one of the 10 secret zombie
   collections (data.js HX_SECRET), which are never sold. Saved under its own key (hh_ach), apart from every other save; it only
   ever adds a skin to the owned list (skins.js grantSkin), never takes anything away.
     a round counts only when it is a real one: not a dev ?level= test round (no saving), and not a page the test kit has touched
       (any use of window.__hh marks the page as a test for good: see taint())
     the conversion counter carries a check value; a counter edited by hand is not used (it is kept, and counting starts over)
     what can be told from older saves is granted on load: beating level 6 (the wins list) and how many collections you own;
     nothing older counted conversions, so that one starts at 0
   Unlocks show as a small toast under the top bar, one after another; the offer to wear a new one waits for the end of the round. */
import { HX, HX_STD, HX_SECRET } from './data.js';
import { grantSkin, getOwned, equipWon } from '../skins.js';
import { winsList } from '../progress.js';
const KEY = 'hh_ach', GOLD = 10000, RAINBOW = 25;
/* level times before they were doubled (v1.73.0): the speed achievement is beating a level inside the old time */
export const ORIG_TIME = [240, 270, 300, 330, 370, 420];
const sig = (n) => { let h = 2166136261; const s = 'hhA:' + n + ':zx'; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
function load() { let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { o = null; }
  if (!o || typeof o !== 'object') o = {}; if (!o.got || typeof o.got !== 'object') o.got = {};
  if (typeof o.n !== 'number' || o.c !== sig(o.n)) { if (o.n != null) o.badN = o.n; o.n = 0; o.c = sig(0); } /* (an edited counter is set aside, not trusted) */
  return o; }
let S = load(), saveOk = true; const save = () => { if (!saveOk) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { saveOk = false; } };
/* an automated browser (the test kit, any robot) never earns anything */
let tainted = typeof navigator !== 'undefined' && !!navigator.webdriver, valid = false, unsaved = 0; const queue = [], offers = [];
let taintHook = null; export const taint = () => { if (taintHook) return taintHook(); tainted = true; valid = false; };
export const isTainted = () => tainted;
export const has = (id) => !!S.got[id];
export const got = () => ({ ...S.got });
export const convTotal = () => S.n;
/* a round starts: ok is false for rounds that never count (no saving) */
let t0 = 0; export function roundStart(ok, tLeft) { valid = !!ok && !tainted; t0 = tLeft || 0; }
export const roundValid = () => valid && !tainted;
export function grant(id) { if (!HX_SECRET.includes(id) || S.got[id] || tainted) return false; S.got[id] = Date.now(); save(); grantSkin('horde:' + id); queue.push(id); offers.push(id); toastNext(); return true; }
function hit(id) { if (roundValid()) grant(id); }
export function conv(full) { if (!roundValid()) return; S.n++; S.c = sig(S.n); if (++unsaved >= 20) { unsaved = 0; save(); } if (S.n >= GOLD) grant('gold'); if (full) grant('hive'); }
export function hive() { hit('hive'); }
export function allDown() { hit('arch'); } /* (100 buildings down in one round) */
/* the round is over: r = { won, level, lost, cured, tLeft (seconds left on the clock), timeK (the difficulty's time scale), civLeft } */
export function roundEnd(r) { if (unsaved) { unsaved = 0; save(); } if (!roundValid()) return; valid = false;
  if (!r.won) return; if (!r.lost && !r.cured) grant('forgot'); if (r.civLeft === 0) grant('glut'); if (t0 - r.tLeft <= (ORIG_TIME[r.level - 1] || 0) * (r.timeK || 1)) grant('speed'); if (r.level >= ORIG_TIME.length) grant('mega'); owned(); }
/* collections owned (bought, won or found): checked on load, after a prize game and in the shop */
export function owned() { if (tainted) return; const o = getOwned(), n = HX_STD.filter((k) => o.includes('horde:' + k)).length; if (n >= RAINBOW) grant('rainbow'); if (n >= HX_STD.length) grant('orig'); }
/* the version stamp in the corner, tapped 7 times quickly */
export function devTaps(el) { if (!el) return; let n = 0, t0 = 0; el.style.pointerEvents = 'auto'; el.addEventListener('pointerdown', () => { const t = performance.now(); if (t - t0 > 2500) n = 0; if (!n) t0 = t; if (++n >= 7) { n = 0; if (!tainted) grant('dev'); } }); }
/* older saves: beating the last level, and the collections already owned */
export function migrate() { if (tainted) return; try { if (winsList().some((k) => k.startsWith('hh:') && k.endsWith(':' + ORIG_TIME.length))) grant('mega'); } catch { /* an unreadable wins list grants nothing */ } owned(); }

/* ---------------- the toast: small, under the top bar, one at a time ---------------- */
const CSS = '.achToast{position:fixed;left:50%;top:calc(96px + env(safe-area-inset-top,0px));transform:translate(-50%,-14px);opacity:0;transition:opacity .3s,transform .3s;z-index:40;pointer-events:none;background:rgba(20,10,34,.88);border:2px solid #ffd24a;border-radius:12px;padding:5px 12px;text-align:center;font-size:13px;line-height:1.3;max-width:92vw}.achToast.on{opacity:1;transform:translate(-50%,0)}.achToast b{display:block;color:#ffd24a;font-size:13px}.achToast span{font-size:11px;opacity:.85}.achOffer{margin:4px auto 0;padding:6px 10px;border:2px solid #ffd24a;border-radius:12px;background:rgba(255,210,74,.1);font-size:13px;max-width:340px}.achOffer b{color:#ffd24a;display:block;margin-bottom:3px}.achOffer div{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:2px 0}.achOffer button{padding:4px 10px!important;font-size:12px!important;min-height:0}.achOffer .later{margin-top:4px;background:transparent;border:1px solid #fff6;color:#fff}';
let styled = false; const style = () => { if (styled) return; styled = true; const el = document.createElement('style'); el.textContent = CSS; document.head.appendChild(el); };
let toastEl = null, busy = false;
function toastNext() { if (busy || !queue.length || typeof document === 'undefined') return; const id = queue.shift(), H = HX[id]; busy = true;
  style(); if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'achToast'; document.body.appendChild(toastEl); }
  toastEl.innerHTML = '<b>🏆 SECRET FOUND: ' + H.name.toUpperCase() + '</b><span>New zombie collection, now in your Skin Shop</span>'; toastEl.classList.add('on');
  setTimeout(() => { toastEl.classList.remove('on'); setTimeout(() => { busy = false; toastNext(); }, 400); }, 3600); }
/* the end of the round: offer to put on what was found (one box, newest first) */
export function offer(host, before) { if (!host || !offers.length) return; const old = host.querySelector('.achOffer'); if (old) old.remove(); style(); const ids = offers.splice(0), box = document.createElement('div'); box.className = 'achOffer';
  box.innerHTML = '<b>🏆 SECRET COLLECTION' + (ids.length > 1 ? 'S' : '') + ' FOUND</b>' + ids.map((id) => '<div><span>' + HX[id].name + '</span><button data-id="' + id + '">WEAR IT</button></div>').join('') + '<button class="later">LATER</button>';
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) { equipWon('horde:' + b.dataset.id); b.textContent = 'WORN ✓'; b.disabled = true; } else box.remove(); });
  if (before && before.parentNode === host) host.insertBefore(box, before); else host.appendChild(box); }
/* the list in the shop: every secret, found or not, with its hint */
export const secretList = () => HX_SECRET.map((id) => ({ id, name: HX[id].name, hint: HX[id].secret.hint, at: S.got[id] || 0 }));
/* dev server only (left out of the real build): lets the test kit check the achievements themselves in its own throwaway browser
   profile; free() lifts the test-page block for that page alone */
if (import.meta.env && import.meta.env.DEV && typeof window !== 'undefined') { let free = false; const t0f = () => { tainted = true; valid = false; }; window.__achT = { free() { free = true; tainted = false; }, get state() { return { tainted, valid, n: S.n, got: { ...S.got }, badN: S.badN }; }, grant, roundStart, roundEnd, conv, owned, migrate };
  taintHook = () => { if (!free) t0f(); }; }
