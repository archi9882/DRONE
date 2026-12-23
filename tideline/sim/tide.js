(function (g) {
  'use strict';
  const TL = (g.TL = g.TL || {});
  const PERIOD = 2700; // ticks, 90 s at 30 Hz. Mirrors spec/acceptance.json.
  // Pure function of tick: triangle wave, integer 0..1000. 1000 = high tide.
  function level(tick) {
    const p = tick % PERIOD;
    const half = PERIOD / 2;
    const d = p < half ? p : PERIOD - p;
    return Math.floor((d * 1000) / half);
  }
  // Ticks until the level next crosses the threshold in the given direction.
  function ticksUntil(tick, rising) {
    const target = rising ? 500 : 500;
    for (let i = 1; i <= PERIOD; i++) {
      const a = level(tick + i - 1), b = level(tick + i);
      if (rising ? a < target && b >= target : a >= target && b < target) return i;
    }
    return -1;
  }
  TL.tide = { PERIOD, level, ticksUntil, HIGH: 500 };
})(globalThis);
