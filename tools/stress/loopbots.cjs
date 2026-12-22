/* The robots tools/stress/looptime.cjs plays each game with (dev only). Each entry:
     url(level)  the page, quick-started in that town with the first-time prompts off (a robot cannot read them)
     ready       true once the round is running
     setup       runs once in the page: starts the robot's steering on the page's own (turbo) clock
     tick        runs in the page once a game second: { t, done, goalT, ... } for the log (goalT: the game second NEXT LEVEL was offered)
     limit(lv)   the longest a round may go, in game seconds
   The strings are page code. Three styles: good, casual, careless (see looptime.cjs). */
const fs = require('fs'), path = require('path');
const pick = `const pickNear = (list, at, n) => { const l = list.map((p) => [Math.hypot(p.x - at.x, p.z - at.z), p]).sort((a, b) => a[0] - b[0]).slice(0, n); return l.length ? l[(Math.random() * l.length) | 0][1] : null; };`;
const goalSeen = `(() => { const g = document.getElementById('goalBtn'); return !!(g && g.isConnected); })()`;
/* Beam 'Em Up!'s three robot players come from its own balance test (.playwright-mcp/rv-bu2-build-bal-final.js): ace, casual, newbie */
const BU = (() => { try { const s = fs.readFileSync(path.join(__dirname, '../../.playwright-mcp/rv-bu2-build-bal-final.js'), 'utf8'); const a = s.indexOf('window.__mkBot = '), b = s.indexOf('const PROF = '), mk = s.slice(a, s.indexOf('});', s.lastIndexOf('}; };', b))); const p = s.slice(b, s.indexOf('};', b) + 2); return { mk, prof: p.replace('const PROF = ', '').replace(/;\s*$/, '') }; } catch (e) { return null; } })();
module.exports = {
  /* Tornado Time!: wreck what you are big enough for, the big targets first while they are still needed; lightning on whatever attacks */
  tornado: { url: (lv) => 'tornado.html?quick&nocoach&level=' + lv, ready: `window.__ta && __ta.bot && __ta.state === 'play'`, limit: () => 400,
    setup: `(style) => { ${pick} const H = __ta; let idle = 0, R = window.__loop = { goalT: null, mbAt: null, mbEnd: null, f5: null };
      const every = style === 'good' ? 300 : style === 'casual' || style === 'steady' ? 900 : 2500; let hold = null, holdN = 0; /* (steady: an average player, slow like casual, but sticks with what it chose until it gets there, or about 6 s) */
      setInterval(() => { const B = H.bot; if (B.state !== 'play') return; if (R.goalT === null && B.pct >= B.goal && B.got >= B.need) R.goalT = +B.t.toFixed(1); if (R.f5 === null && B.rank >= 5) R.f5 = +B.t.toFixed(1);
        if (H.mb && R.mbAt === null) R.mbAt = +B.t.toFixed(1); if (!H.mb && R.mbAt !== null && R.mbEnd === null) R.mbEnd = +B.t.toFixed(1);
        if (style === 'careless') { const l = H.buildings; const b = l[(Math.random() * l.length) | 0]; H.goTo(b.pos.x + (Math.random() - 0.5) * 6, b.pos.z + (Math.random() - 0.5) * 6); return; }
        if ((style === 'casual' || style === 'steady') && (idle = (idle + 1) % 6) === 0) return; /* (a moment looking at the screen) */
        if (style === 'steady' && hold && holdN-- > 0 && Math.hypot(hold.x - B.x, hold.z - B.z) > 2.5 && (!hold.k || B.pois.some((p) => p.k === hold.k))) { H.goTo(hold.x, hold.z); return; }
        let best = null; if (B.got < B.need) best = pickNear(B.pois.filter((p) => p.ok), B, style === 'good' ? 1 : 2);
        if (!best) best = pickNear(H.buildings.filter((x) => !x.done && x.h <= B.canH).map((x) => x.pos), B, style === 'good' ? 1 : 4);
        if (best) { H.goTo(best.x, best.z); hold = best; holdN = 7; } }, every);
      /* lightning: a tap on whatever attacks the storm (planes, the chase truck, the bigger enemies), as often as that kind of player would */
      if (style !== 'careless') setInterval(() => { if (H.state !== 'play') return; const c = H.cam, l = []; for (const p of H.planes) if (p.life > 0 && !p.crash) l.push(p.g.position); if (H.chaser) l.push(H.chaser.g.position); for (const t of H.foes.targets()) l.push(t.pos);
        for (const p of l) { const v = p.clone().project(c); if (v.z >= 1 || Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.9) continue; R.zaps = (R.zaps || 0) + 1; H.tapAt((v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight); break; } }, style === 'good' ? 1000 : style === 'steady' ? 1800 : 2600); }`,
    tick: `() => { const B = __ta.bot, R = __loop, over = B.state !== 'play'; return { t: Math.round(B.t), goalT: R.goalT, f5: R.f5, mb: R.mbAt, mbEnd: R.mbEnd, pct: B.pct, goal: B.goal, got: B.got, need: B.need, rank: B.rank, zaps: R.zaps || 0, left: Math.round(B.tLeft), state: B.state, done: over || R.goalT !== null && B.t > R.goalT + 3 }; }` },
  /* Kaiju Madness: the same steering as the storm, and the fight robot (.playwright-mcp/fightbal4.js) when a rival turns up */
  kaiju: { url: (lv) => 'kaiju.html?quick&nocoach&level=' + lv, ready: `window.__kj && __kj.bot && __kj.state === 'play'`, limit: () => 420,
    setup: `(style) => { ${pick} const K = __kj; let idle = 0, i = 0, acts = 0, lastAtk = null, dodgeAt = 9, flip = 0, R = window.__loop = { goalT: null, fights: 0, fightT: 0, rivalSeen: null };
      const every = style === 'good' ? 300 : style === 'casual' ? 900 : 2500;
      setInterval(() => { const B = K.bot; if (B.state !== 'play') return; if (R.goalT === null && ${goalSeen}) R.goalT = +B.t.toFixed(1);
        const r = K.rival; if (r && r.hp > 0 && style !== 'careless') { K.goTo(r.g.position.x, r.g.position.z); return; }
        if (style === 'careless') { const l = K.buildings; const b = l[(Math.random() * l.length) | 0]; K.goTo(b.pos.x + (Math.random() - 0.5) * 6, b.pos.z + (Math.random() - 0.5) * 6); return; }
        if (style === 'casual' && (idle = (idle + 1) % 6) === 0) return;
        let best = null; if (B.got < B.need) best = pickNear(B.pois.filter((p) => p.ok), B, style === 'good' ? 1 : 2);
        if (!best) best = pickNear(K.buildings.filter((x) => !x.done && x.h <= B.canH).map((x) => x.pos), B, style === 'good' ? 1 : 4);
        if (!best && K.people.length) best = pickNear(K.people.map((p) => p.position), B, 3); /* (nothing small enough left: eat to grow) */
        if (best) K.goTo(best.x, best.z); }, every);
      setInterval(() => { i++; const r = K.rival; if (K.state !== 'play') return; if (!r || r.hp <= 0) { lastAtk = null; return; } if (R.rivalSeen !== r) { R.rivalSeen = r; R.fights++; } R.fightT += 0.1; if (style === 'careless') return; const slow = style === 'casual';
        const b = document.getElementById('kjFinish'); if (b && !b.classList.contains('hidden')) document.getElementById(flip++ % 2 ? 'kjFinMove' : 'kjFinSpin').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        if (K.mini && K.mini.type === 'spin' && K.mini.t > 1.2) K.endMini('throw');
        if (K.gm) { const m = K.gm; if (m.type === 'escape') { if (m.esc === undefined) m.esc = Math.random() < (slow ? 0.25 : 0.5); if (m.esc && m.t > 0.6) K.gmAuto('good'); } else if (m.type !== 'elbow' && m.t > 0.8 && m.phase === 'input') K.gmAuto(slow ? ['good', 'ok', 'ok'][(Math.random() * 3) | 0] : ['perfect', 'good', 'ok'][(Math.random() * 3) | 0]); }
        if (r.atk && r.atk !== lastAtk) { lastAtk = r.atk; dodgeAt = Math.random() < (slow ? 0.2 : 0.5) ? 0.25 + Math.random() * 0.6 : 9; }
        if (r.atk && r.atk.t / r.atk.dur >= dodgeAt) { dodgeAt = 9; K.playerDodge(Math.random() - 0.5, Math.random() - 0.5); }
        if (!slow && K.counterT > 0 && K.nearRival) K.playerSwing();
        if (K.nearRival && i % (slow ? 5 : 3) === 0) { ++acts; if (acts % 4 === 0) K.playerHeavy(Math.random() - 0.5, Math.random() - 0.5); else K.playerSwing(); } }, 100); }`,
    tick: `() => { const B = __kj.bot, R = __loop, over = B.state !== 'play'; return { t: Math.round(B.t), goalT: R.goalT, pct: B.pct, goal: B.goal, got: B.got, need: B.need, stage: B.stage, fights: R.fights, fightT: Math.round(R.fightT), died: !!__kj.died, left: Math.round(B.tLeft), state: B.state, done: over || R.goalT !== null && B.t > R.goalT + 3 }; }` },
  /* Zombie Air Raid: the game's own autopilot (the round ends by itself when the town is saved or lost). CRAFT=bomber for the bomber */
  air: { url: (lv) => 'airraid.html?quick=1&nocoach&level=' + lv + '&craft=' + (process.env.CRAFT || 'heli'), ready: `window.__ar && __ar.state === 'play'`, limit: () => 520,
    setup: `(style) => { __ar.bot = style !== 'careless'; window.__loop = { T0: performance.now(), z0: __ar.zombies, c0: __ar.civs }; }`,
    tick: `() => { const a = __ar, R = __loop, over = a.state !== 'play'; const t = Math.round((performance.now() - R.T0) / 1000); if (over && R.endT == null) R.endT = t; return { t, goalT: a.endWhy === 'win' ? R.endT : null, why: a.endWhy, z: a.zombies, z0: R.z0, goalZ: a.goal, civ: a.civs, civ0: R.c0, hp: a.craft ? Math.round(a.craft.hp) : null, left: Math.round(a.tLeft), state: a.state, done: over }; }` },
  /* Beam 'Em Up!: its own fast-forward with its own three robot players; the whole round is worked out in one go */
  beam: { url: (lv) => 'beamup.html?quick=1&nocoach&level=' + lv, ready: `window.__bu && __bu.state === 'play'`, limit: () => 3,
    setup: `(style, lv) => { ${BU ? BU.mk : ''}; const PROF = ${BU ? BU.prof : '{}'}; const b = __bu; b.noSave = true; b.level = lv; b.start(); const T0 = b.tLeft, L0 = b.L(); let gT = null; const bot0 = window.__mkBot(PROF[style === 'good' || style === 'auto' ? 'ace' : style === 'casual' ? 'casual' : 'newbie']); let nC = 0, mbT = null, nPoi = 0;
      /* the big targets: the old robot (style=auto) only poked at one it happened to be next to, and lost towns on that goal alone. A player flies to the
         nearest one its gun can crack (the chips and arrows point the way) and shoots it from range; each one down is 35 health back */
      const poiK = style === 'good' ? 0.5 : style === 'casual' ? 0.2 : 0, poiStep = (q) => { if (!poiK || Math.random() > poiK || q.army.runs.length) return false; const s = q.ship, lv = q.sw[1] + 1, done = q.poiOrder.filter((k) => q.pois[k].done).length; const got = done >= Math.max(1, Math.ceil(q.poiOrder.length * 0.6)); if (got && q.energy > 110) return false; /* (enough of them for the goal: after that only when hurt, for the health) */
        if (!got && q.abd < L0.abduct * 0.35 && q.energy < 150) return false; /* (the first people first: they are the gun's power) */ let best = null, bd = 1e9; for (const k of q.poiOrder) { const P = q.pois[k]; if (P.done || Math.max(2, Math.min(5, P.max - 1)) > lv) continue; const d = Math.hypot(P.center.x - s.x, P.center.z - s.z); if (d < bd) { bd = d; best = P; } }
        if (!best) return false; q.drag(null); q.beam = false; nPoi++; const sc = q.toScreen(best.center, 1.2); if (bd < 22 && sc.on) q.tapAt(sc.x, sc.y); else q.goTo(best.center.x, best.center.z); return true; }, tapW = (q, pos, y) => { const sc = q.toScreen(pos, y); q.drag(null); if (sc.on && Math.hypot(pos.x - q.ship.x, pos.z - q.ship.z) < 24) { q.tapAt(sc.x, sc.y); return true; } q.goTo(pos.x, pos.z); return true; };
      /* the mini boss (the town's clock stops and the goals wait until it is beaten or leaves) and the last town's boss: the old robot did not know
         they were there. A player does what the bar under them says: beam up the General, zap the generators then the tank, zap the Horn King,
         shoot the carrier's rotors, zap the battery's missile as it leaves the rack, and tap the Iron Mammoth */
      let nMini = 0, nNuke = 0; const miniK = style === 'good' ? 0.6 : style === 'casual' ? 0.25 : 0, miniStep = (q) => { if (!miniK || Math.random() > miniK || q.army.runs.length) return false; const bs = q.army.boss;
        if (bs && !bs.dead && bs.g) { if (q.energy < 50) return false; nMini++; return tapW(q, bs.g.position, 1); } const M = q.mini; if (!M || M.dead) return false; if (q.energy < 40) return false; /* (hurt: people first, they are health) */
        const list = []; q.army.minis.targets((kind, pos) => list.push({ kind, pos })); if (!list.length) return false; const key = M.M.key, D = (t) => Math.hypot(t.pos.x - q.ship.x, t.pos.z - q.ship.z), near = (k) => list.filter((t) => t.kind === k).sort((x, y) => D(x) - D(y))[0]; nMini++;
        if (key === 'general') { const t = list[0]; q.drag(null); q.goTo(t.pos.x, t.pos.z); q.beam = true; return true; }
        if (key === 'battery') { const sh = q.army.shots.find((x) => x.onZap && x.t < 1.7); if (sh) return tapW(q, sh.p, sh.p.y); const t = list.sort((x, y) => D(x) - D(y))[0]; if (D(t) > 16) { q.drag(null); q.goTo(t.pos.x, t.pos.z); return true; } nMini--; return false; }
        const t = key === 'shield' ? near('gen') || near('stank') : key === 'carrier' ? near('rotor') : list[0]; if (!t) return false; return tapW(q, t.pos, t.pos.y); },
      /* the nukes (E4 mini nuke, E5 big nuke, one of each every 25 s, a banner says when): the old robot never fired one. A player drops it on the
         thickest knot of tanks and soldiers in reach */
      nukeK = style === 'good' ? 0.7 : style === 'casual' ? 0.15 : 0, nukeStep = (q) => { const lvl = q.sw[1], n = q.sw[2]; if (!nukeK || lvl < 3 || Math.random() > nukeK) return false; const box = document.getElementById('buWpns'); if (!box) return false;
        for (const k of [1, 0]) { if (lvl < 3 + k || !(n[k] > 0)) continue; const R = k ? 16 : 6.5; let best = null, bn = 0; for (const t of q.army.tanks) { const p = t.g.position; if (Math.hypot(p.x - q.ship.x, p.z - q.ship.z) > 22) continue; let c = 0; for (const u of q.army.tanks) if (Math.hypot(u.g.position.x - p.x, u.g.position.z - p.z) < R) c += 1; for (const u of q.army.soldiers) { const up = u.g ? u.g.position : u.position || u.pos; if (up && Math.hypot(up.x - p.x, up.z - p.z) < R) c += 0.25; } if (c > bn) { bn = c; best = p; } }
          if (!best || bn < (k ? 4 : 2)) continue; const sc = q.toScreen(best, 0.5); if (!sc.on) continue; box.children[3 + k].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); q.drag(null); q.tapAt(sc.x, sc.y); nNuke++; return true; } return false; },
      bot = (q) => (nukeStep(q) || miniStep(q) || poiStep(q) ? undefined : bot0(q)); /* (the game's sim runs minutes of play in a blink of real time, and the Iron Mammoth's quarter second between hits is on the real clock: without this nearly every hit on the boss bounced off. The page's clock is made to keep step with the game's, half a second a step) */ const pn0 = performance.now.bind(performance); let pAdd = 0; performance.now = () => pn0() + pAdd;
      const res = b.sim(420, (q) => { nC++; pAdd += 500; if (mbT === null && T0 - q.tLeft > 2 && window.__lastTL === q.tLeft) mbT = nC / 2; window.__lastTL = q.tLeft; if (q.army.boss && !window.__bossAt) window.__bossAt = nC / 2; if (gT === null && q.abd >= L0.abduct && (typeof q.pct === 'function' ? q.pct() : q.pct) >= L0.goal && q.poiOrder.filter((k) => q.pois[k].done).length >= Math.max(1, Math.ceil(q.poiOrder.length * 0.6))) gT = nC / 2; if (!window.__tr) window.__tr = []; if (window.__tr.length < 400) window.__tr.push([nC / 2, q.abd, (typeof q.pct === 'function' ? q.pct() : q.pct), q.poiOrder.filter((k) => q.pois[k].done).length, 'E' + Math.round(q.energy), 'lv' + (q.sw[1] + 1), q.army.soldiers.length + 's', q.army.tanks.length + 't', q.army.ships.length + 'h', q.army.launchers.length + 'm', q.army.boss ? 'B' + q.army.boss.hp : '']); return bot(q); }, 0.5), st = b.stats;
      window.__loop = { t: nC / 2, goalT: gT, mb: mbT, kind: res.kind, why: b.outro && b.outro.why, abd: res.abd, need: L0.abduct, pct: res.pct, goal: L0.goal, pois: st.pois || 0, poiNeed: Math.max(1, Math.ceil(b.poiOrder.length * 0.6)), poiTaps: nPoi, miniTaps: nMini, nukes: (st.nukes || 0) + '/' + nNuke, miniBeat: (document.getElementById('taStats') || {}).innerHTML ? /BEATEN/.test(document.getElementById('taStats').innerHTML) : null, bossAt: window.__bossAt || null, energy: Math.round(res.energy), left: Math.round(res.tLeft), dmg: Object.entries(st).filter(([k]) => k.startsWith('d_')).sort((x, y) => y[1] - x[1]).map(([k, v]) => k.slice(2) + ' ' + Math.round(v)).join(', '), bumps: st.bumps || 0, tr: (window.__tr || []).filter((x, i) => i % 20 === 0).map((x) => x.join('/')).join(' '), done: true }; }`,
    tick: `() => __loop` },
  /* Blob Unleashed!: the game's own autopilot does the eating (style=auto: only that). A practised player (good) and a first-timer (casual)
     also do the two things the autopilot never does and any player does: press the ATTACK button when it is ready and something is in
     reach, and go AT the tanks, trucks and special units that are shooting (the blob eats them: a tank is worth five people and heals) */
  blob: { url: (lv) => 'blob.html?quick&nocoach&level=' + lv, ready: `window.__bl && __bl.state === 'play'`, limit: () => 420,
    setup: `(style) => { const b = __bl, G = b.blob.G, T0 = performance.now(), R = window.__loop = { goalT: null, T0, sp: 0, hunt: 0 }; b.bot(style !== 'careless');
      setInterval(() => { if (R.goalT === null && b.state === 'play' && ${goalSeen}) R.goalT = +((performance.now() - T0) / 1000).toFixed(1); }, 300);
      if (style === 'careless' || style === 'auto') return; const ace = style === 'good', far = ace ? 13 : 6, atk = document.getElementById('blAtk'), pnc = document.getElementById('blPounce'); let pc = 0, idle = 0;
      const down = (el) => el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      setInterval(() => { if (b.state !== 'play') return; if (!ace && (idle = (idle + 1) % 5) === 0) return; const c = G.c, r = b.blob.R, st = G.stage, hp = G.hp, D = (p) => Math.hypot(p.x - c.x, p.z - c.z), list = [];
        for (const t of b.army.tanks) list.push(t.g.position); for (const l of b.army.launchers) list.push(l.g.position); if (st >= 2) for (const s of b.army.ships) list.push(s.g.position);
        for (const u of b.foes.units) if (!u.dead && u.k !== 'fence' && u.k !== 'rival' && !u.F.fly && (u.F.need || 0) <= st && (!u.F.boss || (ace && hp > 55))) list.push(u.pos);
        let best = null, bd = far; for (const p of list) { const d = D(p); if (d < bd) { bd = d; best = p; } }
        let food = 1e9; for (const p of b.people) food = Math.min(food, D(p.position));
        if (best && !(hp < 30 && food < bd)) { b.bot(false); const dx = best.x - c.x, dz = best.z - c.z, d = Math.hypot(dx, dz) || 1; G.move = { x: dx / d, y: dz / d }; R.hunt++; if (ace && d > 3 && --pc <= 0) { pc = 5; down(pnc); } } else b.bot(true); /* (badly hurt and a meal is nearer: eat first) */
        if (atk.style.display !== 'none' && !atk.classList.contains('cd') && Math.random() < (ace ? 0.9 : 0.3)) { const reach = 1.6 * r + 2; let n = 0; for (const p of b.people) if (D(p.position) < reach) n++; for (const p of list) if (D(p) < reach) n += 2; for (const s of b.army.soldiers) if (D(s.position) < reach) n++;
          if (n >= (ace ? 1 : 2)) { down(atk); R.sp++; } } }, 250); }`,
    tick: `() => { const b = __bl, s = b.stats, R = __loop, over = b.state !== 'play'; const t = (performance.now() - R.T0) / 1000; return { t: Math.round(t), goalT: R.goalT, eat: s.abd, pct: s.pct, pois: s.pois, hp: Math.round(s.hp), stage: s.stage, left: Math.round(s.tLeft), sp: R.sp, hunt: R.hunt, tanks: s.tank || 0, dmg: Object.entries(s).filter(([k]) => k.startsWith('d_')).sort((x, y) => y[1] - x[1]).map(([k, v]) => k.slice(2) + ' ' + Math.round(v)).join(', '), state: b.state, done: over || R.goalT !== null && t > R.goalT + 3 }; }` },
  /* Horde Havoc!: the game's own autopilot bites people and pounds whatever is near (style=auto: only that, and the old habit of walking
     every horde straight up to the mini boss). A practised player (good) and a first-timer (casual) also do what a person does:
       - the abilities (keys 1 to 5) when they are ready and there is someone to use them on; the stampede when the army is shooting
       - once the horde is big enough for a big target (30), straight to the nearest one instead of house after house
       - round a river or a block of buildings by the horde's own way-finding when the straight line is blocked
       - out of a bomber's red lane
       - the mini boss only with a horde that can take it (the last town needs it beaten) */
  horde: { url: (lv) => 'horde.html?quick&nocoach&level=' + lv, ready: `window.__hh && __hh.info().state === 'play'`, limit: () => 900,
    setup: `(style, lv) => { const H = __hh; H.bot(style !== 'careless'); const R = window.__loop = { goalT: null, peak: 0, tick: 0 }, old = style === 'auto' || style === 'noboss', ace = style === 'good';
      const key = (k) => dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); let path = null, pi = 0, last = null, still = 0, idle = 0;
      setInterval(() => { const i = H.info(), n = i.n, b = H.bossNow, Z = H.horde, bossUp = !!(b && !b.done && Z.length); R.peak = Math.max(R.peak, n);
        if (bossUp && R.bossAt == null) R.bossAt = i.played; if (b && b.done && R.bossDown == null) R.bossDown = i.played; if (R.goalT === null && i.state === 'play' && ${goalSeen}) R.goalT = i.played;
        if (i.state !== 'play' || style === 'careless' || !Z.length) return;
        if (old) { if (bossUp) { if (style === 'noboss') { try { H.bossKill(); } catch (e) {} } if (!R.walked || i.played - R.walked > 12) { R.walked = i.played; /* (the old robot: the horde is put beside the boss, whatever its size) */ const p = b.g.position, L = Z[0].g.position, dx = L.x - p.x, dz = L.z - p.z, d = Math.hypot(dx, dz) || 1, cx = p.x + dx / d * 2.8, cz = p.z + dz / d * 2.8; for (const q of Z) { q.g.position.x = cx + (Math.random() - 0.5) * 1.2; q.g.position.z = cz + (Math.random() - 0.5) * 1.2; } } } return; }
        if (!ace && (idle = (idle + 1) % 5) === 0) return; /* (a first-timer looks at the screen now and then) */
        const lp = H.leader.g.position, A = H.armyNow, shot = A.soldiers.length + A.tanks.length > 0, D = (p) => Math.hypot(p.x - lp.x, p.z - lp.z);
        /* the abilities: whichever is ready (the game takes the first one that is off its cooldown) */
        if (Math.random() < (ace ? 0.6 : 0.2)) { let near = 0; for (const p of H.people) if (D(p.position) < 7) near++; if (shot && n >= 25) key('5'); if (near >= 4) { key('3'); key('2'); key('1'); if (!shot) key('4'); } }
        /* a bomber's lane: sideways out of it */
        const air = H.airNow(), bm = air && air.bomber; if (ace && bm && !bm.dead && bm.s < 10) { const lat = (lp.x - bm.cx) * bm.dz - (lp.z - bm.cz) * bm.dx; if (Math.abs(lat) < 3.2) { const sg = lat >= 0 ? 1 : -1; H.bot(false); H.go(lp.x + bm.dz * sg * 5, lp.z - bm.dx * sg * 5); R.dodge = (R.dodge || 0) + 1; path = null; return; } }
        const goalDone = (() => { const q = i.pois.split('/'); return +q[0] >= +q[1]; })(), P = H.T.pois; let tgt = null, bd = 1e9;
        if (bossUp && n >= (lv >= 6 ? 60 : 45) && (D(b.g.position) < 12 || (lv >= 6 && goalDone))) tgt = b.g.position; /* (big enough: take the boss on when he is near; the last town's has to go) */
        else { let hunt = false; if (n >= 40 && !(i.siege && /^poi/.test(i.siege))) { let td = ace ? 15 : 8; for (const t of A.tanks) { const d = D(t.g.position); if (d < td) { td = d; tgt = t.g.position; hunt = true; } } if (hunt) R.tankHunt = (R.tankHunt || 0) + 1; } /* (40 zombies tear a tank open: go and get the ones that are shelling the horde) */
          if (!hunt && n >= (ace ? 30 : 45)) for (const k in P) { if (P[k].done) continue; const d = D(P[k].center); if (d < bd) { bd = d; tgt = P[k].center; } }
          if (hunt) { H.bot(false); path = null; H.go(tgt.x, tgt.z); return; } }
        if (!tgt) { H.bot(true); path = null; last = null; return; } H.bot(false);
        if (i.siege && /^(poi|boss)/.test(i.siege)) { still = 0; last = null; return; } /* pounding it: stay put */
        if (last && Math.hypot(lp.x - last.x, lp.z - last.z) < 0.25) still++; else still = 0; last = { x: lp.x, z: lp.z };
        if ((still >= 3 || (!path && ++R.tick % 5 === 0 && D(tgt) > 6)) && D(tgt) > 3) { still = 0; try { const r = H.navPath(lp.x, lp.z, tgt.x, tgt.z); path = r.path && r.path.length > 2 ? r.path : null; pi = 0; R.routed = (R.routed || 0) + 1; } catch (e) { path = null; } }
        if (path) { while (pi < path.length - 1 && Math.hypot(path[pi][0] - lp.x, path[pi][1] - lp.z) < 1.3) pi++; if (pi >= path.length - 1) path = null; else { const q = path[Math.min(path.length - 1, pi + 1)]; H.go(q[0], q[1]); return; } }
        H.go(tgt.x, tgt.z); }, 500); }`,
    tick: `() => { const i = __hh.info(), R = __loop, over = i.state !== 'play'; return { t: i.played, goalT: R.goalT, n: i.n, peak: R.peak, boss: R.bossAt == null ? null : R.bossAt + '-' + (R.bossDown == null ? '' : R.bossDown), pois: i.pois, cops: i.cops, people: i.people, lost: i.stats.lost || 0, bit: i.stats.infected || 0, army: (() => { const a = __hh.armyNow; return a.soldiers.length + 's ' + a.tanks.length + 't ' + a.ships.length + 'h ' + a.launchers.length + 'm'; })(), siege: i.siege, dmg: Object.entries(i.stats).filter(([k]) => k.startsWith('d_')).sort((x, y) => y[1] - x[1]).map(([k, v]) => k.slice(2) + ' ' + Math.round(v)).join(', '), abil: i.stats.abil || 0, dodge: R.dodge || 0, routed: R.routed || 0, tankHunt: R.tankHunt || 0, tanksDown: i.stats.tanks || 0, left: i.t, state: i.state, done: over || R.goalT !== null && i.played > R.goalT + 3 }; }` },
};
