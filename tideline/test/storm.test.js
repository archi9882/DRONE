const test = require('node:test');
const assert = require('node:assert');
const TL = require('./load.js');
const lights = (w) => w.buildings.filter((b) => b.type === 'light').map((b) => b.hp);
test('storm surge damages both lighthouses after the start tick, never before', () => {
  const w = TL.sim.create(1, { match: true, storm: 600 });
  while (w.tick < 599) TL.sim.step(w);
  assert.deepStrictEqual(lights(w), [2200, 2200]);
  while (w.tick < 1200) TL.sim.step(w);
  assert.ok(lights(w).every((h) => h < 2200 && h > 0));
});
test('storm can be switched off and ends an idle match when on', () => {
  const off = TL.sim.create(1, { match: true, storm: 0 });
  for (let i = 0; i < 30000; i++) TL.sim.step(off);
  assert.deepStrictEqual(lights(off), [2200, 2200]);
  assert.strictEqual(off.over, -1);
  const on = TL.sim.create(1, { match: true });
  for (let i = 0; i < 45000 && on.over < 0; i++) TL.sim.step(on);
  assert.ok(on.over >= 0 && on.over < 25 * 1800, 'idle match must end inside 25 min, ended ' + on.over);
});
test('storm is deterministic and replays', () => {
  const run = () => { const w = TL.sim.create(3, { match: true, storm: 300 }); for (let i = 0; i < 3000; i++) TL.sim.step(w); return TL.sim.hash(w); };
  assert.strictEqual(run(), run());
});
test('simultaneous lighthouse deaths are not awarded to a fixed side', () => {
  const winners = new Set();
  for (const seed of [1, 2]) { // identical idle worlds: equal armies, equal HP, so seed parity decides
    const w = TL.sim.create(seed, { match: true, storm: 300 });
    for (let i = 0; i < 45000 && w.over < 0; i++) TL.sim.step(w);
    assert.ok(w.over >= 0); winners.add(w.winner);
  }
  assert.strictEqual(winners.size, 2);
});
