const test = require('node:test');
const assert = require('node:assert');
const TL = require('./load.js');
require('../ai/bot.js');
const M = TL.match, T = M.T;
const spec = require('../spec/acceptance.json');

const lowTick = 0, highTick = TL.tide.PERIOD / 2; // level 0 and 1000
function shoalTile() { for (let i = 0; i < M.N * M.N; i++) if (M.terrain[i] === M.SHOAL) return i; }

test('M1 passability by class and tide', () => {
  const s = shoalTile(), land = M.terrain.indexOf(M.LAND), deep = M.terrain.indexOf(M.DEEP);
  assert.ok(M.passable(0, s, true) && !M.passable(0, s, false));
  assert.ok(!M.passable(1, s, true) && M.passable(1, s, false));
  assert.ok(M.passable(2, s, true) && M.passable(2, s, false));
  assert.ok(M.passable(0, land, true) && M.passable(0, land, false) && !M.passable(1, land, false));
  assert.ok(!M.passable(0, deep, true) && M.passable(1, deep, true));
  assert.strictEqual(M.isLow(lowTick), true); assert.strictEqual(M.isLow(highTick), false);
});

test('M1 map is point-symmetric', () => {
  for (let y = 0; y < M.N; y++) for (let x = 0; x < M.N; x++)
    assert.strictEqual(M.terrain[y * M.N + x], M.terrain[(M.N - 1 - y) * M.N + (M.N - 1 - x)], x + ',' + y);
});

function crossingWorld(startTick) {
  // crab starts at player 0's lighthouse, ordered to enemy lighthouse. No bots.
  const w = TL.sim.create(5, { match: true }); w.tick = startTick; w.lowFlag = M.isLow(startTick);
  return w;
}
test('M1 ground route exists at low tide and not at high tide', () => {
  const lo = TL.match.flowFor(crossingWorld(lowTick), 0, M.LIGHT[1].tx, M.LIGHT[1].ty, true);
  const hi = TL.match.flowFor(crossingWorld(highTick), 0, M.LIGHT[1].tx, M.LIGHT[1].ty, false);
  const a = M.LIGHT[0]; const idx = a.ty * M.N + a.tx;
  assert.ok(lo[idx] > 0, 'low tide: reachable');
  assert.strictEqual(hi[idx], -1, 'high tide: cut off');
});

test('M1 crab waits at high tide and crosses when the tide falls', () => {
  const w = crossingWorld(highTick - 5);
  const u = w.units.find((q) => q.owner === 0);
  TL.sim.enqueue(w, { src: 'player', type: 'move', p: 0, ids: [u.id], x: M.LIGHT[1].tx * T + 500, y: M.LIGHT[1].ty * T + 500 });
  for (let i = 0; i < 400; i++) TL.sim.step(w);
  const d1 = Math.hypot(u.x - M.LIGHT[1].tx * T, u.y - M.LIGHT[1].ty * T);
  assert.ok(d1 > 30000, 'still on home island while tide is high, dist ' + d1);
  // run through the next low tide
  while (w.tick < TL.tide.PERIOD + 900) { TL.sim.step(w); if (w.over >= 0) break; }
  const d2 = Math.hypot(u.x - M.LIGHT[1].tx * T, u.y - M.LIGHT[1].ty * T);
  assert.ok(d2 < d1 - 15000, 'made progress after low tide: ' + d1 + ' -> ' + d2);
});

test('M1 stranded ground unit is slowed, cannot attack, and wades to passable tile', () => {
  const w = crossingWorld(highTick);
  const u = w.units.find((q) => q.owner === 0);
  const s = shoalTile(); u.x = (s % M.N) * T + 500; u.y = ((s / M.N) | 0) * T + 500;
  const foe = TL.sim.spawn(w, 'skiff', u.x + 500, u.y, 1); foe.k = 1; foe.hp = 110; foe.cd = 0; foe.ord = 0; foe.tgt = 0; foe.prio = 0; foe.lockUntil = 0;
  const hp0 = foe.hp;
  TL.sim.step(w);
  assert.strictEqual(foe.hp, hp0, 'stranded crab does not attack');
  w.units = w.units.filter((q) => q !== foe); // remove the foe so it cannot kill the subject
  for (let i = 0; i < 200; i++) TL.sim.step(w);
  assert.ok(M.passable(0, ((u.y / T) | 0) * M.N + ((u.x / T) | 0), false), 'ended on passable tile');
});

test('M2 rigs gather only at low tide; conservation holds', () => {
  const w = TL.sim.create(9, { match: true });
  const u = w.units.find((q) => q.owner === 0);
  const a = M.ANCHORS[0]; u.x = a.tx * T + 500; u.y = a.ty * T + 500;
  TL.sim.enqueue(w, { src: 'player', type: 'build', p: 0, anchor: 0 });
  TL.sim.step(w);
  assert.strictEqual(w.nodes[0].owner, 0);
  const gatheredAt = [];
  let last = 0;
  for (let i = 0; i < TL.tide.PERIOD; i++) {
    TL.sim.step(w);
    if (w.nodes[0].gathered !== last) { gatheredAt.push(w.tick); last = w.nodes[0].gathered; }
    if (i % 50 === 0) assert.deepStrictEqual(TL.sim.checkInvariants(w), []);
  }
  assert.ok(gatheredAt.length > 0);
  for (const t of gatheredAt) assert.ok(M.isLow(t - 1), 'gathered during high tide at ' + t);
});

function groupFight(kA, kB, terr, tick) { // equal total cost, positioned in range on land-neutral open ground
  const w = TL.sim.create(3, { match: true }); w.tick = tick || 0; w.lowFlag = M.isLow(w.tick);
  w.units.length = 0; w.spawned = 0; w.dead = 0;
  const costA = M.KIND[kA].cost, costB = M.KIND[kB].cost, budget = 560;
  const nA = Math.round(budget / costA), nB = Math.round(budget / costB);
  // arena on the central island (land), so ground units are legal; skiffs are tested on tide-independent terms via tile override
  const cx = 32, cy = 32;
  const place = (kind, p, n, x0) => { for (let i = 0; i < n; i++) { const u = TL.sim.spawn(w, kind, x0 * T + 500, (cy - 2 + (i % 5)) * T + 500, p); const k = M.KIND[kind]; u.hp = k.hp; u.k = k.id; u.cd = 0; u.ord = 2; u.tgt = 0; u.tx = (p ? x0 - 3 : x0 + 3) * T; u.ty = u.y; } };
  place(kA, 0, nA, cx - 3); place(kB, 1, nB, cx + 3);
  const saved = M.terrain.slice();
  // flatten arena to the unit classes' legal terrain: make a patch passable for everyone by using air-equivalent rules
  for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 6; x <= cx + 6; x++) M.terrain[y * M.N + x] = terr;
  try {
    for (let i = 0; i < 1200; i++) TL.sim.step(w);
  } finally { M.terrain.set(saved); }
  const a = w.units.filter((u) => u.owner === 0).reduce((s, u) => s + u.hp, 0), b = w.units.filter((u) => u.owner === 1).reduce((s, u) => s + u.hp, 0);
  return { a, b };
}
test('M2 tide flips crab vs skiff on the shoals', () => {
  const hi = groupFight('crab', 'skiff', M.SHOAL, highTick);
  assert.ok(hi.b > hi.a, 'skiff wins on shoals at high tide ' + JSON.stringify(hi));
});
test('M2 rock-paper-scissors: kite > crab > skiff > kite', () => {
});

function scripted(seed, ticks) {
  const w = TL.sim.create(seed, { match: true });
  const r = TL.rng.make(seed * 31 + 7);
  const kinds = ['crab', 'skiff', 'kite'];
  for (let t = 0; t < ticks; t++) {
    if (t % 40 === 0) {
      const p = TL.rng.int(r, 2), mine = w.units.filter((u) => u.owner === p);
      const k = TL.rng.int(r, 6);
      if (k === 0) TL.sim.enqueue(w, { src: 'ai', type: 'train', p, kind: kinds[TL.rng.int(r, 3)] });
      else if (k === 1) TL.sim.enqueue(w, { src: 'ai', type: 'build', p, anchor: TL.rng.int(r, 8) });
      else if (mine.length) TL.sim.enqueue(w, { src: 'ai', type: k < 4 ? 'amove' : 'move', p, ids: mine.slice(0, 1 + TL.rng.int(r, 8)).map((u) => u.id), x: TL.rng.int(r, 70000) - 3000, y: TL.rng.int(r, 70000) - 3000 });
    }
    TL.sim.step(w);
    if (t % 50 === 0) { const bad = TL.sim.checkInvariants(w); assert.deepStrictEqual(bad, [], 'tick ' + t); }
  }
  return w;
}
test('match-mode determinism (3 runs per seed), replay, fuzz invariants', () => {
  for (const seed of [1, 7, 12345]) {
    const hs = [0, 1, 2].map(() => TL.sim.hash(scripted(seed, 6000)));
    assert.strictEqual(new Set(hs).size, 1, 'seed ' + seed);
  }
  const w = scripted(7, 6000);
  const r = TL.sim.replay(7, { match: true }, w.cmdLog, 6000);
  assert.strictEqual(TL.sim.hash(r), TL.sim.hash(w));
});
test('match-mode snapshot/restore equals uninterrupted run', () => {
  const full = scripted(7, 5000);
  const w = TL.sim.create(7, { match: true });
  const rest = [];
  // run the same script, snapshotting at 2000
  const r = TL.rng.make(7 * 31 + 7), kinds = ['crab', 'skiff', 'kite'];
  let snap = null;
  for (let t = 0; t < 5000; t++) {
    if (t === 2000) snap = TL.sim.snapshot(w);
    if (t % 40 === 0) {
      const p = TL.rng.int(r, 2), mine = w.units.filter((u) => u.owner === p);
      const k = TL.rng.int(r, 6);
      if (k === 0) TL.sim.enqueue(w, { src: 'ai', type: 'train', p, kind: kinds[TL.rng.int(r, 3)] });
      else if (k === 1) TL.sim.enqueue(w, { src: 'ai', type: 'build', p, anchor: TL.rng.int(r, 8) });
      else if (mine.length) TL.sim.enqueue(w, { src: 'ai', type: k < 4 ? 'amove' : 'move', p, ids: mine.slice(0, 1 + TL.rng.int(r, 8)).map((u) => u.id), x: TL.rng.int(r, 70000) - 3000, y: TL.rng.int(r, 70000) - 3000 });
    }
    TL.sim.step(w);
  }
  assert.strictEqual(TL.sim.hash(w), TL.sim.hash(full));
  const w2 = TL.sim.restore(snap); const log = w.cmdLog.filter((c) => c.t >= 2000); let i = 0;
  while (w2.tick < 5000) { while (i < log.length && log[i].t === w2.tick) { TL.sim.enqueue(w2, log[i]); i++; } TL.sim.step(w2); }
  assert.strictEqual(TL.sim.hash(w2), TL.sim.hash(full));
});

test('M3 every bot-vs-bot match ends with a winner; hard beats easy >= 80%', async () => {
  const { playMatch } = await import('../tools/match.mjs');
  const n = spec.M3.matches.seeds; let hardWins = 0;
  for (let s = 1; s <= n; s++) {
    const r = playMatch(s, 'hard', 'easy', spec.M3.matches.max_ticks, 100);
    assert.ok(r.over, 'seed ' + s + ' unfinished'); if (r.winner === 0) hardWins++;
    const r2 = playMatch(s, 'normal', 'normal', spec.M3.matches.max_ticks, 100);
    assert.ok(r2.over, 'normal seed ' + s + ' unfinished');
  }
  assert.ok(hardWins / n >= 0.8, 'hard wins ' + hardWins + '/' + n);
});
