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

## What Didn't Work
- First determinism test only compared the final hash. A deliberate `Math.random` mutation slipped past it (a perturbed position was snapped back). Fixed by comparing a hash trace every 100 ticks; mutation is now caught (3 tests fail). Mutation check was done by hand, not yet automated.

## Next Steps
1. M1: archipelago map, tide-dependent walkability, pathfinding, headless screenshot at fixed ticks.
2. M2: units (crab/skiff/kite), pearls, anchor-point buildings, win condition, resource-conservation invariant.
3. Automate the mutation check (inject nondeterminism, expect gate to fail).
4. Not verified yet: anything visual beyond the M0 placeholder page, any audio, any human feel.
