(function (g) {
  'use strict';
  const TL = (g.TL = g.TL || {});
  // mulberry32: state is a single uint32, so it serializes exactly.
  function make(seed) {
    return { s: seed >>> 0 };
  }
  function next(r) {
    r.s = (r.s + 0x6d2b79f5) >>> 0;
    let t = r.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0);
  }
  // integer in [0, n)
  function int(r, n) {
    return next(r) % n;
  }
  TL.rng = { make, next, int };
})(globalThis);
