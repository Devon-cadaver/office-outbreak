/* THE OOZE TRAIL (Dec 16 2026, Sean: "anywhere that the blob goes, the ground changes to the color of the blob's skin color. Like an
   ooze trail that stays"). One see-through sheet over the whole town's ground. Its picture lives on the graphics card and is painted
   there, a blot at a time, wherever the blob leaves slime: so a trail over the whole map costs the same to draw as a trail down one
   street, and nothing is ever sent up from the game a frame at a time. The slime that dries away (blob.js) still lies on top of it,
   wet; this is the stain it leaves. Off with ?ooze=0. Nothing is made until reset() is called, so the films' blob leaves none. */
import * as THREE from 'three';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ooze') === '0';

/* a blot: a round, ragged-edged patch with a few stray drops round it */
function blotTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.translate(64, 64); x.beginPath(); const n = 22;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, a2 = (i + 0.5) / n * TAU, out = rnd(44, 58), dip = rnd(34, 44); x.lineTo(Math.cos(a) * out, Math.sin(a) * out); x.quadraticCurveTo(Math.cos(a2) * dip * 0.96, Math.sin(a2) * dip * 0.96, Math.cos(a2) * dip, Math.sin(a2) * dip); }
  x.closePath(); x.fill(); for (let i = 0; i < 14; i++) { const a = rnd(0, TAU), d = rnd(50, 61), r = rnd(1, 2.6); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; }

export function createOoze(scene, renderer, lite) {
  const MAXQ = 24, SIZE = lite ? 1024 : 2048; let rt = null, sheet = null, half = 0, im = null, cam = null, stage = null; const queue = [], col = new THREE.Color(0x2a8a1a), c2 = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), was = new THREE.Color();
  function make() {
    rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
    stage = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50); cam.position.set(0, 10, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blotTex(), transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), MAXQ); im.frustumCulled = false; im.count = 0; im.setColorAt(0, col); stage.add(im);
    /* the picture holds colour already multiplied by how solid it is (that is what painting blot over blot leaves there), so the sheet adds it as it is */
    sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xdddddd, opacity: 0.87, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    /* yards, lots and kerbs stand a little above the street and would hide a sheet lying on it (the trail was cut off square at their edges):
       it is drawn as if a touch nearer the camera (about a fifth of a unit, on the game's flat-on camera), so it shows over anything that low
       and is still hidden by walls, people and cars above their ankles */
    sheet.material.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z -= 0.0009 * gl_Position.w;'); }; sheet.material.customProgramCacheKey = () => 'blobOoze';
    sheet.position.y = 0.106; sheet.renderOrder = 0.5; /* (after the street: its picture is drawn with the see-through things and would cover a sheet drawn before it) */ sheet.frustumCulled = false; scene.add(sheet); }
  /* draw into the picture without leaving the renderer any different from how it was found */
  function into(fn) { const prev = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.getClearColor(was); const wa = renderer.getClearAlpha(); renderer.autoClear = false; renderer.setRenderTarget(rt); try { fn(); } finally { renderer.setRenderTarget(prev); renderer.autoClear = ac; renderer.setClearColor(was, wa); } }
  /* a new town: a clean sheet, as big as the town. lim: the town's half size each way ({ x, z }) */
  function reset(lim) { if (OFF) return; if (!rt) make(); half = Math.max(lim.x, lim.z) + 4; sheet.scale.set(half * 2, 1, half * 2); cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half; cam.updateProjectionMatrix(); queue.length = 0;
    into(() => { renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false); }); }
  function setColor(hex) { col.setHex(hex); }
  /* a blot of radius r at x, z, in the colour of the skin worn now */
  function stamp(x, z, r) { if (!rt || r <= 0) return; if (queue.length >= MAXQ * 4) queue.shift(); const k = rnd(0.84, 1.08); queue.push(x, z, r, col.r * k, col.g * k, col.b * k); }
  /* once a frame: paint what was left since the last one (nothing to do on most frames) */
  function update() { if (!rt || !queue.length) return; let n = 0; while (queue.length && n < MAXQ) { const [x, z, r, cr, cg, cb] = queue.splice(0, 6); m4.compose(p.set(x, 0, z), q.setFromAxisAngle(up, rnd(0, TAU)), s.set(r * 2.2, 1, r * 2.2)); im.setMatrixAt(n, m4); im.setColorAt(n, c2.setRGB(cr, cg, cb)); n++; }
    im.count = n; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; into(() => renderer.render(stage, cam)); }
  return { reset, setColor, stamp, update, get on() { return !!rt; }, get sheet() { return sheet; }, get rt() { return rt; } };
}
