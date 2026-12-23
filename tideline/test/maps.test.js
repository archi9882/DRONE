const test = require('node:test');
const assert = require('node:assert');
const TL = require('./load.js');
const M = TL.match;
for (let mi = 0; mi < M.MAPS.length; mi++) {
  const world = () => TL.sim.create(5, { match: true, map: mi });
  test('map ' + mi + ' is point-symmetric, lighthouses on land, anchors on shoal', () => {
    const w = world(); M.use(w); const t = M.terrain, N = M.N;
    for (let i = 0; i < N * N; i++) assert.strictEqual(t[i], t[(N - 1 - ((i / N) | 0)) * N + (N - 1 - (i % N))], 'tile ' + i);
    for (const l of M.LIGHT) assert.strictEqual(t[l.ty * N + l.tx], M.LAND);
    for (const a of M.ANCHORS) assert.strictEqual(t[a.ty * N + a.tx], M.SHOAL);
    assert.strictEqual(M.LIGHT[0].tx + M.LIGHT[1].tx, N - 1); assert.strictEqual(M.LIGHT[0].ty + M.LIGHT[1].ty, N - 1);
  });
  test('map ' + mi + ' ground route between bases exists at low tide, not at high tide', () => {
    const w = world(); M.use(w); const N = M.N, a = M.LIGHT[0], b = M.LIGHT[1];
    assert.ok(M.flowFor(w, 0, b.tx, b.ty, true)[a.ty * N + a.tx] > 0, 'low tide route');
    assert.strictEqual(M.flowFor(w, 0, b.tx, b.ty, false)[a.ty * N + a.tx], -1, 'high tide cut off');
  });
  test('map ' + mi + ' skiffs can get within range of the enemy lighthouse at high tide', () => {
    const w = world(); M.use(w); const N = M.N, a = M.LIGHT[0], b = M.LIGHT[1];
    const f = M.flowFor(w, 1, a.tx, a.ty, false); let ok = false;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (f[y * N + x] < 0 || !M.passable(1, y * N + x, false)) continue;
      const dx = (x - b.tx) * 1000, dy = (y - b.ty) * 1000;
      if (dx * dx + dy * dy <= 2500 * 2500 && f[y * N + x] >= 0) ok = true;
    }
    assert.ok(ok, 'a skiff-reachable tile within range 2500 of the lighthouse');
  });
  test('map ' + mi + ' every anchor can be reached on foot at low tide (within claim range)', () => {
    const w = world(); M.use(w); const N = M.N, a = M.LIGHT[0], f = M.flowFor(w, 0, a.tx, a.ty, true);
    for (const an of M.ANCHORS) {
      let near = false;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = an.tx + dx, y = an.ty + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue; if (dx * dx + dy * dy <= 12 && f[y * N + x] >= 0) near = true; }
      assert.ok(near, 'anchor ' + an.tx + ',' + an.ty);
    }
  });
}
test('maps are different', () => { assert.notStrictEqual(M.MAPS[0].terrain.join(''), M.MAPS[1].terrain.join('')); });
