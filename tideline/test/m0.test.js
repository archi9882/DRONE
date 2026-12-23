const test = require('node:test');
const assert = require('node:assert');
const TL = require('./load.js');
const spec = require('../spec/acceptance.json').M0;

function scriptedRun(seed, ticks) {
  const w = TL.sim.create(seed);
  const r = TL.rng.make(seed ^ 0x9e3779b9);
  for (let t = 0; t < ticks; t++) {
    if (t % 97 === 0) TL.sim.enqueue(w, { src: 'player', type: 'move', ids: [1 + TL.rng.int(r, 24)], x: TL.rng.int(r, 64000), y: TL.rng.int(r, 64000) });
    TL.sim.step(w);
    if (t % 100 === 0) w.trace = (w.trace || []).concat(TL.sim.hash(w));
  }
  return w;
}

test('determinism: same seed, same hash', () => {
  for (const seed of spec.determinism.seeds) {
    const hs = [];
    for (let i = 0; i < spec.determinism.runs_per_seed; i++) { const r = scriptedRun(seed, spec.determinism.ticks); hs.push(TL.sim.hash(r) + ':' + r.trace.join(',')); }
    assert.strictEqual(new Set(hs).size, 1, 'seed ' + seed + ' ' + hs);
  }
});

test('different seeds differ', () => {
  assert.notStrictEqual(TL.sim.hash(scriptedRun(1, 600)), TL.sim.hash(scriptedRun(2, 600)));
});

test('replay reproduces the final hash', () => {
  const w = scriptedRun(7, 3000);
  const r = TL.sim.replay(7, {}, w.cmdLog, 3000);
  assert.strictEqual(TL.sim.hash(r), TL.sim.hash(w));
});

test('snapshot/restore mid-run equals uninterrupted run', () => {
  const seed = 12345;
  const full = scriptedRun(seed, 4000);
  const w = TL.sim.create(seed);
  const r = TL.rng.make(seed ^ 0x9e3779b9);
  let snap = null;
  for (let t = 0; t < 4000; t++) {
    if (t === 1777) { snap = TL.sim.snapshot(w); }
    if (t % 97 === 0) TL.sim.enqueue(w, { src: 'player', type: 'move', ids: [1 + TL.rng.int(r, 24)], x: TL.rng.int(r, 64000), y: TL.rng.int(r, 64000) });
    TL.sim.step(w);
  }
  // restore the t=1777 snapshot and replay the remaining commands from the log
  const w2 = TL.sim.restore(snap);
  const rest = w.cmdLog.filter((c) => c.t >= 1777);
  let i = 0;
  while (w2.tick < 4000) {
    while (i < rest.length && rest[i].t === w2.tick) { TL.sim.enqueue(w2, rest[i]); i++; }
    TL.sim.step(w2);
  }
  assert.strictEqual(TL.sim.hash(w2), TL.sim.hash(full));
});

test('restore rejects unknown schema', () => {
  const w = TL.sim.create(1); w.schema = 99;
  assert.throws(() => TL.sim.restore(JSON.stringify(w)));
});

test('tide is a pure periodic function of tick', () => {
  for (let t = 0; t < 6000; t += 13) {
    assert.strictEqual(TL.tide.level(t), TL.tide.level(t + TL.tide.PERIOD));
    const l = TL.tide.level(t); assert.ok(l >= 0 && l <= 1000);
  }
  assert.strictEqual(TL.tide.level(0), 0);
  assert.strictEqual(TL.tide.level(TL.tide.PERIOD / 2), 1000);
});

test('arbitration: lower source cannot override higher within lock window', () => {
  const w = TL.sim.create(3, { units: 2 });
  TL.sim.enqueue(w, { src: 'player', type: 'move', ids: [1], x: 1000, y: 1000 });
  TL.sim.step(w);
  TL.sim.enqueue(w, { src: 'ai', type: 'move', ids: [1], x: 50000, y: 50000 });
  TL.sim.step(w);
  assert.strictEqual(w.units[0].tx, 1000);
  for (let i = 0; i < 40; i++) TL.sim.step(w);
  TL.sim.enqueue(w, { src: 'ai', type: 'move', ids: [1], x: 50000, y: 50000 });
  TL.sim.step(w);
  assert.strictEqual(w.units[0].tx, 50000);
});

test('fuzz: random commands never throw, invariants hold', () => {
  const w = TL.sim.create(99);
  const r = TL.rng.make(4242);
  const srcs = ['script', 'ai', 'player', 'bogus'];
  for (let t = 0; t < spec.fuzz.ticks; t++) {
    if (TL.rng.int(r, 5) === 0) {
      const n = 1 + TL.rng.int(r, 4);
      const ids = []; for (let i = 0; i < n; i++) ids.push(TL.rng.int(r, 40)); // includes missing ids
      TL.sim.enqueue(w, { src: srcs[TL.rng.int(r, 4)], type: 'move', ids, x: TL.rng.int(r, 200000) - 70000, y: TL.rng.int(r, 200000) - 70000 });
    }
    TL.sim.step(w);
    if (t % 50 === 0) assert.deepStrictEqual(TL.sim.checkInvariants(w), []);
  }
});
