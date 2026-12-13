/* Frees what the game takes out of its scene. Taking a mesh out of the scene does not free its copy on the graphics card,
   and three.js keeps hold of every geometry it has drawn until it is disposed, so each RESTART LEVEL used to leave the whole
   old town behind (in Kaiju Madness about 1,000 buffers and 80 MB a restart). This watches scene.remove(), and sweep() then
   frees the geometries and textures of everything taken out that is not still in use somewhere in the scene. Something that
   is put back later is simply sent to the card again when it is next drawn, so a sweep can never break a picture, only cost
   a moment's upload. Each game calls sweep() when a new round is built; a long round sweeps itself every 300 removals. */
const eachTex = (m, f) => { for (const k in m) { const v = m[k]; if (v && v.isTexture) f(v); }
  if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) f(v); } };
const eachMat = (o, f) => { const m = o.material; if (!m) return; if (Array.isArray(m)) { for (const x of m) if (x) f(x); } else f(m); };

export function sweeper(scene) {
  const bin = new Set(), stats = { runs: 0, geo: 0, tex: 0, inst: 0, bones: 0 }; let queued = false; if (typeof window !== 'undefined') window.__sweep = stats; /* (for the stress tests) */
  const rm = scene.remove;
  scene.remove = function (...objs) { for (const o of objs) if (o && o.parent === this) bin.add(o);
    if (bin.size >= 300 && !queued) { queued = true; queueMicrotask(sweep); } return rm.apply(this, objs); };
  const inScene = (o) => { for (let p = o; p; p = p.parent) if (p === scene) return true; return false; };
  function sweep() { queued = false; if (!bin.size) return stats; stats.runs++;
    const geo = new Set(), tex = new Set();
    scene.traverse((o) => { if (o.geometry) geo.add(o.geometry); eachMat(o, (m) => eachTex(m, (t) => tex.add(t))); });
    if (scene.background && scene.background.isTexture) tex.add(scene.background); if (scene.environment) tex.add(scene.environment);
    const doneG = new Set(), doneT = new Set();
    for (const root of bin) { if (inScene(root)) continue;
      root.traverse((o) => {
        if (o.isInstancedMesh && !inScene(o)) { o.dispose(); stats.inst++; } /* (its per-copy positions and colours) */
        if (o.isSkinnedMesh && o.skeleton && o.skeleton.boneTexture && !inScene(o)) { o.skeleton.dispose(); stats.bones++; } /* (each sculpted person's bones live in a small texture of their own) */
        const g = o.geometry; if (g && !o.isSprite && !geo.has(g) && !doneG.has(g)) { doneG.add(g); g.dispose(); stats.geo++; }
        eachMat(o, (m) => eachTex(m, (t) => { if (!tex.has(t) && !doneT.has(t) && !t.isRenderTargetTexture && !t.isVideoTexture) { doneT.add(t); t.dispose(); stats.tex++; } })); }); }
    bin.clear(); return stats; }
  return { sweep, stats };
}
