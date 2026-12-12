/* NEXT LEVEL button: once a round's goals are met the player may leave for the next town, or stay and wreck the rest for points.
   One small green button, low on the screen, shared by the games. show() is safe to call every frame. */
let el = null, go = null;
export const goalBtn = {
  on: false,
  show(onGo, label) {
    if (this.on) return false; this.on = true; go = onGo;
    if (!el) {
      el = document.createElement('button'); el.id = 'goalBtn';
      el.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:60;padding:7px 16px;border-radius:999px;border:2px solid #c8ffd8;background:#27c964;color:#04220f;font:800 13px/1 system-ui,sans-serif;letter-spacing:.5px;box-shadow:0 0 14px #2bff7a99,0 2px 0 #0b6b33;touch-action:manipulation;cursor:pointer;animation:goalBtnP 1.1s ease-in-out infinite';
      const st = document.createElement('style'); st.textContent = '@keyframes goalBtnP{0%,100%{box-shadow:0 0 8px #2bff7a66,0 2px 0 #0b6b33}50%{box-shadow:0 0 20px #2bff7aee,0 2px 0 #0b6b33}}'; document.head.appendChild(st);
      for (const ev of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
      el.addEventListener('click', (e) => { e.stopPropagation(); const f = go; if (f) f(); });
    }
    el.textContent = label || 'NEXT LEVEL ▶'; document.body.appendChild(el); return true;
  },
  hide() { this.on = false; go = null; if (el) el.remove(); },
};
