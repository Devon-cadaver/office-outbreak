// LITE mode, for older and slower devices (an old iPad). The games draw at a lower resolution and a steady 30 frames a
// second, the skin shows go calmer, and the music plays straight from the device instead of through the game's sound
// mixer, so it no longer slows down and speeds up when the game struggles.
// The pause menus' GRAPHICS button: AUTO (the default: lite switches itself on for a device that keeps struggling, and
// stays on there), LITE (always) or FULL (never). No three.js here: the radio's frame page reads it too.
const KM = 'oo_gfx', KA = 'oo_lite_auto';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } };
export const gfxMode = () => { const m = get(KM); return m === 'full' || m === 'lite' ? m : 'auto'; };
export const isLite = () => { const m = gfxMode(); return m === 'lite' || (m === 'auto' && get(KA) === '1'); };
let lite = isLite();
const subs = [];
export function onLite(f) { subs.push(f); }
function changed() { const now = isLite(); if (now === lite) return; lite = now; for (const f of subs) { try { f(lite); } catch { /* ignore */ } } try { dispatchEvent(new CustomEvent('oo-lite', { detail: lite })); } catch { /* ignore */ } }
/* another page of the game (the radio's frame, a game inside it) changed it */
addEventListener('storage', (e) => { if (e.key === KM || e.key === KA || e.key === null) changed(); });
export const liteNow = () => lite;
// AUTO, LITE, FULL, round again. AUTO starts measuring afresh
export function setGfxMode(m) { put(KM, m === 'auto' ? null : m); if (m === 'auto') put(KA, null); changed(); }
// the frame-rate watch (perf.js) found this device struggling: lite from now on, here, unless GRAPHICS says otherwise
export function autoLite() { if (gfxMode() !== 'auto' || get(KA) === '1') return false; try { if (navigator.webdriver) return false; } catch { /* ignore */ } /* (test browsers run at a set 30 frames on purpose) */
  put(KA, '1'); changed(); toast('⚡ LITE MODE ON: smoother on this device. Change it in the pause menu, GRAPHICS'); return true; }
export const gfxLabel = () => { const m = gfxMode(); return '🖥️ GRAPHICS: ' + (m === 'auto' ? 'AUTO' + (lite ? ' (LITE)' : '') : m.toUpperCase()); };
// a small note at the bottom of the screen for a few seconds
function toast(text) { try { const d = document.createElement('div'); d.textContent = text; d.style.cssText = 'position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%);z-index:9999;max-width:min(92vw,520px);padding:6px 12px;border-radius:10px;background:#1a0f2ee6;border:2px solid #7dff3a;color:#d8ffc0;font:800 13px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none;transition:opacity .6s';
  document.body.appendChild(d); setTimeout(() => { d.style.opacity = '0'; }, 4200); setTimeout(() => d.remove(), 5000); } catch { /* ignore */ } }
// the GRAPHICS button for a pause menu: AUTO, LITE, FULL. It goes just before the SOUNDS button
export function graphicsBtn(host, onTap) { if (!host) return null; const b = document.createElement('button'); b.className = 'ghost gfxBtn'; const draw = () => { b.textContent = gfxLabel(); }; draw();
  b.addEventListener('click', (e) => { e.stopPropagation(); const m = gfxMode(); setGfxMode(m === 'auto' ? 'lite' : m === 'lite' ? 'full' : 'auto'); draw(); if (onTap) onTap(); });
  onLite(draw); const snd = host.querySelector(':scope > .sndOne') || host.querySelector(':scope > .soundRow'); if (snd) host.insertBefore(b, snd); else host.appendChild(b); cameraBtn(host, b); return b; }
/* 🎥 CAMERA: the camera and effects settings (camfx/panel.js, loaded when first opened), right after GRAPHICS */
export function cameraBtn(host, after) { if (!host) return null; const c = document.createElement('button'); c.className = 'ghost gfxBtn camBtn'; c.textContent = '🎥 CAMERA & EFFECTS';
  c.addEventListener('click', (e) => { e.stopPropagation(); import('./camfx/panel.js').then((m) => m.openCamPanel()).catch(() => {}); });
  if (after && after.parentNode === host) host.insertBefore(c, after.nextSibling); else host.appendChild(c); return c; }
// at most 30 frames a second in lite: true means skip this one (the next frame's dt covers it). One clock per loop
export function frameGate() { let last = 0; return (now) => { if (!lite) { last = now; return false; } const d = now - last; if (d < 27) return true; last = d > 70 ? now : last + 33.3; return false; }; }
