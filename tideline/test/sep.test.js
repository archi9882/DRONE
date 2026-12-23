const test = require('node:test');
const assert = require('node:assert');
const TL = require('./load.js');
test('M5 separation: stacked ground units spread out, stay on passable tiles, deterministic', () => {
  const run = () => {
    const w = TL.sim.create(4, { match: true });
    const base = w.units.filter((u) => u.owner === 0);
    for (let i = 0; i < 12; i++) { const u = TL.sim.spawn(w, 'crab', base[0].x, base[0].y, 0); u.hp = 180; u.k = 0; u.cd = 0; u.ord = 0; u.tgt = 0; }
    for (let i = 0; i < 90; i++) TL.sim.step(w);
    return w;
  };
  const w = run(), us = w.units.filter((u) => u.owner === 0);
  let minD = Infinity;
  for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) minD = Math.min(minD, Math.hypot(us[i].x - us[j].x, us[i].y - us[j].y));
  assert.ok(minD > 300, 'units still stacked, min dist ' + minD);
  for (const u of us) assert.ok(TL.match.passable(0, ((u.y / 1000) | 0) * 64 + ((u.x / 1000) | 0), true));
  assert.strictEqual(TL.sim.hash(run()), TL.sim.hash(w));
});
