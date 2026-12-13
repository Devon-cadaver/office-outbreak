# My Little Disaster: stability and stress test report

12–13 December 2026. Covers v1.69.0 through v1.71.0, plus the fixes held after v1.71.0 (listed at the end).

All numbers below come from real runs of the dev-only kit in `tools/stress`, on this PC, against the Vite dev server. Raw results are in `tools/stress/results/` (JSON plus `log-*.txt`). Nothing is estimated or simulated, except where a section says **emulated**.

## How it was run

- **Harness:** Playwright with Chromium (headless shell 1248) and a throwaway browser profile per run, so no real saves were read or changed.
  - GPU mode: real graphics card (ANGLE/D3D11), 800×500 window, frame rate capped at 30 fps, one page at a time. The PC has blue-screened from GPU overload before.
  - Software mode: SwiftShader. Used for logic-only checks.
- **Instrumentation:** `diag.js` is injected into the page and records frame cost and gaps, draw calls, triangles, WebGL buffers/textures/programs, timers, listeners, sounds, errors and duplicate game loops.
- **Watchdog:** a Node heartbeat. If the page freezes, it pauses the debugger and captures the stack.
- **Dev only:** none of the kit is in the game build. `tools/` is outside `src`, and the only game-side additions are small test hooks (`window.__sweep`, `__kj.finishNow` and the like).

| Suite | What it does | Result |
|---|---|---|
| probe | All six games, start and play | 0 errors, 0 duplicate loops |
| airhorde | Air Raid hordes of 470–2,000 zombies (GPU) | 0 NaN, 0 out of bounds, 0 freezes; stuck zombies fixed (see HIGH-2) |
| hordehh | Horde Havoc! population 50 → 2,000, then spawn/remove/mutate spikes | 0 errors, 0 stuck, 0 NaN; 2,000 zombies at 24.9 fps (cost median 38 ms) |
| leak | Each game: 20–30 × RESTART LEVEL and 20–30 × pause/resume | Leaked badly → fixed (HIGH-1) |
| monkey | Seeded random play, 500 actions per game | 0 page errors, 0 freezes; "left the game" turned out to be the test's fault (LOW-4) |
| edge | Damaged / wrong-type / unknown / blocked saves, stalls, etc., every game | 10 failures → fixed (HIGH-3); final rerun below |
| skins | 373 skins: every skin put on mid-round, list skins ten at a time, every Kaiju | 0 skin errors (only the vibrate warning, LOW-1) |
| devices | **Emulated** phone (portrait and landscape), old phone (CPU 4× slower), slow laptop (CPU 4× slower), WebKit | All playable; Blob is heaviest (MEDIUM-1) |
| profile | 10 s frame sample + 10 s CPU profile per game | All 30 fps; worst p99 frame 9.3 ms (Blob) |
| fpscons | Air Raid stepped at 30/60/120 Hz | Zombie walk speed 0.37/0.37/0.36 m/s: frame-rate independent |
| soak | Air Raid 15 min and Horde 15 min, with light input and rounds back to back | Memory and GPU flat; no errors (MEDIUM-2 for one hitch) |
| collide | Vehicle overlap and rival-tornado bounce (v1.70.0 feature) | 0 overlaps in 4 games; at most 1 car+tank pair in 1 of 79 Blob samples |

**Not done, and why:**
- No real phones or tablets: there are none here. Phones and slow devices are **emulated** (touch, user agent, Chrome CPU throttling).
- No Firefox: Playwright's Firefox can't be driven on this setup.
- WebKit: Playwright's Windows build, not real Safari on iOS. It ran all six games, but its numbers come from page timing only, because WebKit has no DevTools protocol here.

## CRITICAL

None found: no crash that loses saves, no infinite loop, no freeze over 1 s in normal play.

## HIGH

**HIGH-1. Memory leak on RESTART LEVEL, all six games. Fixed in v1.71.0.**

- **Cause:** each restart took the old town out of the scene but never freed it. three.js keeps every drawn shape until it is disposed.
- **Size of the leak:**
  - Kaiju after 30 restarts: 198 → 1,763 MB heap, and 1,280 → 35,765 GPU buffers.
  - Tornado: 151 → 1,192 MB.
  - Beam: 161 → 1,049 MB.
  - Blob: textures 102 → 2,663.
- **Second cause:** the sculpted-people shape cache (`src/figure2.js`) kept a separate shape for every random mix of face, hair, hat and bag. It was never reused and never dropped, at about 0.7 MB each.
- **Third cause:** each person's skeleton bone texture was never freed.
- **Fix:**
  - New `src/sweep.js` watches `scene.remove()`. When each round is built, it frees the shapes, textures and skeletons of everything taken out that the scene no longer uses.
  - Cached figure shapes leave the cache when they are freed.
- **Proof:** `leak` suite after the fix, 20 restarts, GPU. Heap: Kaiju 191 → 192 MB, Tornado 141 → 149, Beam 150 → 162, Blob 160 → 129, Horde 203 → 205, Air 127 → 137. Buffers and textures are flat. The texture trace (`texprobe.cjs`) finds 0 textures left behind in Blob, Tornado, Horde or Kaiju.

**HIGH-2. Zombie Air Raid: zombies stuck for good on lamp posts, parked cars and corners. Fixed in v1.70.0.**

- **Cause:** zombies had no way to recover when blocked.
- **Fix:** `src/air/horde.js` checks progress over 0.5 s windows. A zombie blocked for two windows steps aside, further each time. After three tries it picks a different nearby cell.
- **Proof:** stuck zombies at the end of a run went from 24 in 6 runs to 0 in 8 runs (470–2,000 zombies). AI cost went from 0.74–1.44 ms per update to 0.97–1.94 ms.

**HIGH-3. A damaged or blocked save could stop a game from starting. Fixed (held, not yet released).**

- **Edge suite before the fix:** 10 failures.
  - A wrong-type save stopped all six games. For example, the owned-skins list saved as a number: `TypeError: o is not iterable` in `getOwned`.
  - Blocked storage (private browsing, or an embed with cookies off, which matters for itch.io) stopped Horde and Air Raid with `SecurityError`.
  - Tornado also broke on bad JSON (season index NaN) and on an unknown skin id.
- **Fix:**
  - Every page now has a tiny in-memory stand-in for storage when the browser blocks it. The game plays; that visit's progress just isn't kept.
  - `skins.js` only accepts saved values of the right type, and drops unknown or wrong-type skin ids.
  - The radio's switched-off song list and Tornado's season index are checked the same way.
- **Proof:** rerun of badjson / wrongtypes / unknownids / nostorage gives 24 OK out of 24.
- **Not covered:** a damaged save is replaced by defaults, not repaired. Nothing is deleted until the game next saves over it.

## MEDIUM

**MEDIUM-1. Blob Unleashed! is the heaviest game on slow devices. Not changed.**

- **Emulated old phone** (CPU 4× slower): 26.9 fps, 1% low 11.9 fps, 13 frames over 50 ms in 5 s.
- **Emulated slow laptop:** 26.1 fps.
- **Where the time goes:** the CPU profile puts the gooey body (MarchingCubes) at about 5% of frame time on this PC.
- **Already handled:** the game lowers that detail by itself after 3 s of slow frames, and lite mode sets it lower from the start. Reducing detail further was off-limits under the brief.
- **Others under the same throttling:** Air Raid shows a 1% low of 11 fps on the emulated old phone, and Kaiju 14.8 fps.

**MEDIUM-2. Horde Havoc!: a 0.7–0.9 s pause when the next round's town is built. Not changed.**
- 15-minute soak: frames of 738 ms and 776 ms at the two round changes; every other minute's worst frame was under 10 ms.
- `hordehh` saw an 886 ms frame at its first round start.
- It happens while the town is generated, between rounds, so play isn't interrupted. Spreading the build over several frames is a possible later job.

**MEDIUM-3. Horde Havoc! at 2,000 zombies: 24.9 fps.**
- Frame cost median 38 ms, 6.3 M triangles, 1,610 draw calls.
- Textures rise with the horde (2,811 at 2,000) because each live zombie has its own small bone texture. That's by design, and they are now freed when zombies go (HIGH-1).
- At 1,000 zombies it holds 30 fps (median 14.9 ms).
- Spikes: adding 500 zombies 21–31 ms, removing 500 28–32 ms, changing every zombie's skin 167–221 ms (a deliberate one-off action).

## LOW

- **LOW-1. Fixed (held):** the browser logged "Blocked call to navigator.vibrate" before the first tap. Vibration now waits for the first tap. This was most of the devices and skins "FAIL" lines.
- **LOW-2. Open:** some cosmetic easing doesn't account for frame time. Air Raid bank/pitch, the Horde car wobble and the Kaiju minimap ease slightly faster on 120 Hz screens. Visual only; game speed is frame-rate independent (fpscons).
- **LOW-3. Open:** a few angle-wrap `while` loops would never end if given Infinity. No run produced Infinity or NaN.
- **LOW-4. Test fault, fixed in the kit:** random play sometimes "left the game". The random button presses hit buttons hidden under the pause screen, and the click landed on MAIN MENU. The kit now presses only what is really on top. Replaying the same seed gives 0 exits.
- **LOW-5. Not a leak:** the listener count rises by 5 per restart. The kit counts listeners added minus removed, and the target chips are rebuilt each round, so the old ones go away with their elements.
- **LOW-6. Open:** Horde zombies pushed outside the walkable grid aren't steered back. None were seen in these runs ("far 0").

## Fixes held after v1.71.0 (not released)

- HIGH-3 (damaged or blocked saves), in `src/skins.js`, `src/audio.js`, `src/ally/main.js` and the storage fallback in all 12 built pages.
- LOW-1 (vibrate after the first tap), in `src/fun.js`.
- Kit changes: `monkey.cjs` (taps and presses skip anything that leads out of the game), `texprobe.cjs`.
- Checked after these fixes: `probe.cjs` (all six games) 0 page errors, 0 diag errors, 0 duplicate loops.

Requested alongside, not stress findings (also held):
- **Ice Twister (Tornado Time!, Metro) reworked:** dodge and strike, with a frost line, dizzy, one shatter per dizzy spell, and getting caught chills you instead of losing the round. Bot playthrough (`shot-ice.cjs`): won in about 34 s of game time out of 100, with 3 shatters and 2 catches.
- **Spinning-top bounce:** harder, with more and bigger sparks, a flash and two rings. `collide` part 1: even rival closest 0.92 of touch, wobble 1.4; big rival's grip at most 0.27 s (it was 0.29 s), so the danger is unchanged.
- **Radio shuffle:** every song plays once before any repeats. The simulation of the real `pickNext`: 50 rounds of 14 songs, 0 repeats inside a round, 0 back to back.

## How to rerun

```
node tools/stress/run.cjs <suite> '{json options}'
```
Suites: probe (`node tools/stress/probe.cjs`), airhorde, hordehh, leak, monkey, edge, skins, devices, profile, fpscons, soak, collide. The dev server must be running on http://localhost:5188. Don't edit `src` while a suite runs: Vite reloads the page mid-test.
