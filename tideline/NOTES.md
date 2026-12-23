# Tideline NOTES

Independent game inside the DRONE repo. Does not touch anything outside `tideline/`.
Read this first in a new session. Plan doc: https://claude.ai/artifact/WB24gnZbAi9Tz1CbmAWTR8

## Goal
1v1 archipelago RTS with a deterministic tide cycle (low tide exposes land bridges). Target the polish of a 3A-feel experience; honest ceiling is "polished indie-grade" (no hand-made art, voice, large content). Never claim 3A.
Done = milestones M0..M7 in the plan, each with exit gates in `spec/acceptance.json`.

## Decisions & Why
- Sim is pure and integer-only (positions in milli-units), fixed 30 Hz tick, seeded mulberry32. Why: DRONE's simHash was unstable; this makes replay/hash gates possible.
- All commands from every source (player/ai/script) go through one queue with source priority and a 30-tick lock. Why: DRONE's AI overwrote gesture commands.
- Snapshot/replay carry `schema: 1`; restore rejects unknown schema. Decided once here so later format changes need only a migration + test, not a question to the owner.
- Build = concatenate `sim/*.js` into `src/shell.html` markers (`tools/build.mjs`). No patching of earlier builds. Output is syntax-checked and byte-reproducible (test).
- `spec/` is frozen; changes only in a `spec:` commit touching nothing else (`node tideline/tools/check_spec.mjs main`, run from repo root). This is a mechanical check, not a guarantee: list `spec:` commits in every PR.
- Rendering plan: self-written WebGL2, zero external dependencies (CDNs are blocked in the cloud sandbox). Audio: procedural WebAudio.
- Run tests: `cd tideline && node --test test/m0.test.js test/build.test.js`. Build: `node tools/build.mjs`.

- Match mode (M1-M3) lives in `sim/match.js` + `ai/bot.js`; `create(seed,{match:true})`. Non-match worlds keep the M0 behaviour so M0 gates stay untouched.
- Map is constant (not seed dependent), point-symmetric by construction. Seed only varies bot personality jitter (wave size, decision phase). Bots use their own RNG, never the world's.
- Pathfinding = BFS flow fields keyed by (class, target tile, tide state), cached outside world state and cleared when the tide flips. Ground units with no route simply wait for the tide.
- Crab vs skiff only meet on shoals: at low tide the skiff is stranded (crab wins), at high tide the crab is stranded (skiff wins). RPS spec test checks crab>skiff at low tide and a second test checks the reverse at high tide. Kite>crab on land, skiff>kite on deep water.
- Win condition is lighthouse destruction only. The 3-of-5 beacons rule from the plan was dropped for now (no beacons exist); decide in M4 if it is wanted.
- Lighthouses moved to the coast: with the lighthouse in the island centre skiffs could never reach it (skiff-only strategy won 0%). Now skiffs siege at high tide, crabs walk in at low tide.
- Unit separation is part of the sim (deterministic integer push, same layer only, never onto impassable tiles).
- Renderer: WebGL2 (`src/gl.js`, water/terrain shader driven by the tide, instanced units, additive beams) with a transparent Canvas 2D overlay for HUD, bars, buildings, minimap. Canvas 2D full renderer remains as fallback (`?r=2d`, or automatic when WebGL2 is missing or too slow). The renderer never writes to sim state.
- Adaptive quality: if average frame time > 40 ms the GL render scale drops in steps to 0.5; if still > 70 ms it falls back to Canvas 2D.
- Touch: tap own unit = select, one-finger drag = box select, tap ground with a selection = move, A button then tap = attack-move, two-finger pinch/drag = zoom/pan, minimap tap/drag moves the camera. Tapping within 22 px of an own unit selects it instead of ordering a move.

## What Didn't Work
- First determinism test only compared the final hash. A deliberate `Math.random` mutation slipped past it (a perturbed position was snapped back). Fixed by comparing a hash trace every 100 ticks; mutation is now caught (3 tests fail). Mutation check was done by hand, not yet automated.

- My first RPS test used absurd army sizes and flattened the arena to land, which made skiffs stranded; and the stranded-unit test let the foe kill the subject. Both were bugs in my own new tests (written the same session, never run green before), fixed in the test setup. `spec/` was not touched. The first UI hotkey test compared pearls although income ticks in real time; now compares `spent`.
- M4 (tuning rounds used: 3). Round 1 lighthouse to the coast; round 2 lighthouse HP 4500 plus a 'strong enough to attack' rule for hard bots, which produced mutual standoffs (all 100 hard-vs-hard matches unfinished); round 3 added bot patience and HP 2200. Length still not converged, see Next Steps.
- Single hard-vs-normal and hard-vs-hard are about even and side-biased (8/12, 10/10 over 20 seeds): the 'hard' preset is not clearly stronger than 'normal'. Match length median is about 5 min, below the 8-14 min target. Both are M4 work, currently NOT met.

## Next Steps
1. M4 result (200 matches, `node tools/tournament.mjs 200`): side bias 0.512 PASS, hard beats normal 0.725 PASS, strategy mean win rates crab 0.397 / skiff 0.606 / kite 0.497 PASS. Length FAIL: of 200 hard-vs-hard matches 79 did not finish inside 25 min (stalemates); the finished ones have median 8.2 min. Bottleneck: both hard bots turtle (power rule + lighthouse turret + overlapping defenders) and waves arrive piecemeal. The 3-round budget is spent, so no more blind tuning. Candidate fixes for a human or a fresh decision: (a) sudden-death rule, e.g. after 15 min a rising storm surge makes lighthouses take extra damage; (b) bots rally and attack together instead of amove streams; (c) drop the lighthouse turret damage and raise lighthouse HP; (d) accept a draw-by-score result at 25 min.
2. Automate the mutation check (inject nondeterminism, expect gate to fail).
3. Visual/audio pass: bloom, better unit models and animation, better audio mix, lighthouse and rig rendering in GL.
4. Tutorial level, second and third map, more units, a second faction.
5. Not verified: human feel, real audio output (only that no errors occur), performance on real GPUs. Visuals are prototype-grade, nowhere near 3A.

## How to run
- Tests: `cd tideline && node --test test/m0.test.js test/build.test.js test/m1m3.test.js test/sep.test.js` (21 tests).
- Touch flow: `node test/touch.mjs <abs path to out/tideline.html> <dir>` (iPhone 13 emulation with real touch events via CDP; 14 checks).
- Desktop browser flow: `node test/ui.mjs <abs path to out/tideline.html> <screenshot dir>` (scripted human with real mouse/keyboard events).
- Tournament: `node tools/match.mjs hard easy 20`.
- Build: `TL_VERSION=x node tools/build.mjs`.
