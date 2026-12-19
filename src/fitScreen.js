/* The prize page and the score page fit on one screen (Dec 18 2026, Sean: "resize and reformat the See your score, score page, so it all
   fits on one small page, i do not like scrolling"). Both pages used to scroll when their content was taller than the window (a phone held
   sideways, a small phone after a few prizes). Here each is given a tighter layout, one step at a time (the classes f1 to f5, style.css),
   until nothing is left to scroll. It runs again whenever the page's content changes (a prize won, the score filled in) and when the window
   is resized or turned.
   pe: a score page that is a plain list (Tornado Time! lays its own out as a radar, tornado.html), so the list can be set in columns.
   body.endPage: one of the two pages is up; the FULL SCREEN button is hidden then (it sat on top of SEE YOUR SCORE).
   All six games get this through endFx.js, which they all load. */
const STEPS = ['f1', 'f2', 'f3', 'f4', 'f5'], pages = [];
const up = (el) => !el.classList.contains('hidden') && el.offsetWidth > 0;
function watch(el) { let raf = 0; pages.push(el);
  const ask = () => { if (!raf) raf = requestAnimationFrame(fit); };
  const self = new MutationObserver(ask), inner = new MutationObserver(ask);
  const on = () => { self.observe(el, { attributes: true, attributeFilter: ['class'] }); inner.observe(el, { childList: true, subtree: true, characterData: true }); };
  function fit() { raf = 0; self.disconnect(); inner.disconnect(); /* (its own class changes are not news) */
    el.classList.remove(...STEPS); el.classList.toggle('pe', el.id === 'taEnd' && !el.querySelector('.rdr'));
    if (up(el)) for (const s of STEPS) { if (el.scrollHeight <= el.clientHeight + 1) break; el.classList.add(s); }
    document.body.classList.toggle('endPage', pages.some(up)); on(); }
  on(); addEventListener('resize', ask); addEventListener('orientationchange', ask); ask(); }
if (typeof document !== 'undefined') for (const id of ['taPrize', 'taEnd']) { const el = document.getElementById(id); if (el) watch(el); }
