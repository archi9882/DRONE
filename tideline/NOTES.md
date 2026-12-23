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
- UI is Canvas 2D for now (`src/ui.js`), playable vs bot. WebGL2 from the plan is NOT done.

## What Didn't Work
- First determinism test only compared the final hash. A deliberate `Math.random` mutation slipped past it (a perturbed position was snapped back). Fixed by comparing a hash trace every 100 ticks; mutation is now caught (3 tests fail). Mutation check was done by hand, not yet automated.

- My first RPS test used absurd army sizes and flattened the arena to land, which made skiffs stranded; and the stranded-unit test let the foe kill the subject. Both were bugs in my own new tests (written the same session, never run green before), fixed in the test setup. `spec/` was not touched. The first UI hotkey test compared pearls although income ticks in real time; now compares `spent`.
- Single hard-vs-normal and hard-vs-hard are about even and side-biased (8/12, 10/10 over 20 seeds): the 'hard' preset is not clearly stronger than 'normal'. Match length median is about 5 min, below the 8-14 min target. Both are M4 work, currently NOT met.

## Next Steps
1. M4 balance: lengthen matches to 8-14 min, make hard clearly beat normal, remove side bias (200-match tournament, max 3 tuning rounds).
2. Automate the mutation check (inject nondeterminism, expect gate to fail).
3. Visual/audio pass: WebGL2 renderer, richer effects, minimap, unit separation (units currently overlap), better audio mix.
4. Tutorial level, second and third map, more units, a second faction.
5. Not verified: human feel, real audio output (only that no errors occur), performance on real GPUs. Visuals are prototype-grade, nowhere near 3A.

## How to run
- Tests: `cd tideline && node --test test/m0.test.js test/build.test.js test/m1m3.test.js` (20 tests).
- Browser flow: `node test/ui.mjs <abs path to out/tideline.html> <screenshot dir>` (scripted human with real mouse/keyboard events).
- Tournament: `node tools/match.mjs hard easy 20`.
- Build: `TL_VERSION=x node tools/build.mjs`.
