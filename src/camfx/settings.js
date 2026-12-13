/* Camera & Cinematic Effects: the player's settings, the presets, and keeping them saved (localStorage 'oo_camfx', shared by every
   game). CLASSIC (no effects) is the default since v1.75.2, when Miniature on by default made the game lag; Miniature is one tap away */
const KEY = 'oo_camfx2'; /* (v1.75.2: a fresh key, so everyone starts back on CLASSIC; 'oo_camfx' held the 1.75.0 settings) */
/* every switch has a strength beside it (0..1, the slider). Camera: zoomK multiplies the game's own zoom, height tilts the camera up or
   down (-1..1), smooth is extra follow smoothing (0 = the game's own), shake scales every shake (0..2) */
const BASE = { mini: false, miniK: 0.7, focusW: 0.5, height: 0, zoomK: 1, proj: 'ortho', smooth: 0.35, shake: 1, dynZoom: false,
  ao: false, aoK: 0.6, bloom: false, bloomK: 0.5, flare: false, flareK: 0.5, chroma: false, chromaK: 0.5, wave: false, waveK: 0.5,
  rblur: false, rblurK: 0.5, vig: false, vigK: 0.4, film: false, filmK: 0.5, heat: false, heatK: 0.5, grade: 'none', gradeK: 0.6,
  dutch: false, slowmo: false, orbit: false, director: false, reduced: false, quality: 'auto' };
export const PRESETS = {
  classic: { label: 'CLASSIC', icon: '🎮', set: { smooth: 0, shake: 1 } },
  miniature: { label: 'MINIATURE', icon: '🏘️', set: { mini: true, miniK: 0.7, focusW: 0.5, grade: 'mini', gradeK: 0.65, ao: true, aoK: 0.55, bloom: true, bloomK: 0.3, vig: true, vigK: 0.3, smooth: 0.35, orbit: true } },
  cinematic: { label: 'CINEMATIC', icon: '🎬', set: { mini: true, miniK: 0.45, focusW: 0.65, grade: 'cine', gradeK: 0.7, ao: true, aoK: 0.6, bloom: true, bloomK: 0.7, flare: true, flareK: 0.6, vig: true, vigK: 0.45, heat: true, heatK: 0.5, wave: true, waveK: 0.4, smooth: 0.55, dynZoom: true, dutch: true, slowmo: true, orbit: true, director: true } },
  horror: { label: 'HORROR', icon: '🧟', set: { mini: true, miniK: 0.5, focusW: 0.45, grade: 'horror', gradeK: 0.8, ao: true, aoK: 0.75, film: true, filmK: 0.6, vig: true, vigK: 0.75, bloom: true, bloomK: 0.35, heat: true, heatK: 0.4, smooth: 0.45, orbit: true } },
  arcade: { label: 'ARCADE CHAOS', icon: '💥', set: { grade: 'arcade', gradeK: 0.8, bloom: true, bloomK: 0.75, chroma: true, chromaK: 0.7, wave: true, waveK: 0.8, rblur: true, rblurK: 0.5, flare: true, flareK: 0.5, heat: true, heatK: 0.6, shake: 1.5, dynZoom: true, dutch: true, slowmo: true, orbit: true, director: true, smooth: 0.3 } },
};
export const DEFAULT_PRESET = 'classic'; /* (Dec 13 2026, Sean: "the game is laggy now": the effects are the player's choice, the game starts with its own plain look, which costs nothing) */
const fromPreset = (k) => ({ ...BASE, ...PRESETS[k].set, preset: k });
let S = fromPreset(DEFAULT_PRESET);
try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') { for (const k in BASE) if (k in v && typeof v[k] === typeof BASE[k]) S[k] = v[k]; if (typeof v.preset === 'string') S.preset = v.preset; } } catch { /* a damaged save: the defaults */ }
const subs = new Set();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* saving blocked: still works for this visit */ } for (const f of subs) f(S); }
export const camSettings = () => S;
export function onCamSettings(f) { subs.add(f); return () => subs.delete(f); }
/* a change by hand makes it the player's own mix (CUSTOM) */
export function setCam(k, v) { if (!(k in BASE)) return; S[k] = v; if (k !== 'reduced' && k !== 'quality') S.preset = 'custom'; save(); }
export function usePreset(k) { if (!PRESETS[k]) return; const keep = { reduced: S.reduced, quality: S.quality, zoomK: S.zoomK, height: S.height, proj: S.proj }; S = { ...fromPreset(k), ...keep }; save(); }
export function resetCam() { S = fromPreset(DEFAULT_PRESET); save(); }
/* another page (the frame, another game) changed them */
addEventListener('storage', (e) => { if (e.key !== KEY || !e.newValue) return; try { const v = JSON.parse(e.newValue); S = { ...BASE, ...v }; for (const f of subs) f(S); } catch { /* ignore */ } });
/* the system's own reduce-motion setting turns the moving effects down too */
export const reducedMotion = () => S.reduced || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
