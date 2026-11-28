// The radar menus' sweep, driven from here so it and the icons stay in step: the beam turns once every 4.5 seconds, and each
// round button lights up as the beam passes over it, then fades. Works for every radar on the page (main menu, quick play,
// bonus games, the game's own start, pause and round-over screens). The middle button is left alone.
const SCOPES = '.rscope, #radar > .scope, .qr > .scope', BLIPS = '.choice, .game, .lvl, .rblip, #pbMenu', T = 4500;
const css = document.createElement('style');
css.textContent = '.rscope::before, #radar > .scope::before, .qr > .scope::before { animation: none !important; transform: rotate(var(--a, 0deg)); } #radar .choice, .qr .game { animation: none !important; }';
document.head.appendChild(css);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const tick = (now) => { requestAnimationFrame(tick); if (document.hidden) return; const a = (now % T) / T * 360;
    for (const sc of document.querySelectorAll(SCOPES)) { if (!sc.offsetParent) continue; sc.style.setProperty('--a', a + 'deg');
      const r = sc.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
      for (const b of sc.parentElement.querySelectorAll(BLIPS)) { const q = b.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy;
        if (Math.hypot(x, y) < R * 0.18) continue; /* the middle button */
        const ang = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, d = (a - ang + 360) % 360, k = d < 70 ? 1 - d / 70 : 0; /* how lately the beam passed it */
        b.style.filter = k > 0.01 ? 'brightness(' + (1 + k * 0.9).toFixed(2) + ') drop-shadow(0 0 ' + (k * 14).toFixed(1) + 'px #fff)' : ''; } } };
  requestAnimationFrame(tick);
}
