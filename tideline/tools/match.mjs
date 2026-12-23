import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const TL = require('../test/load.js');
require('../ai/bot.js');
export function playMatch(seed, cfgA, cfgB, maxTicks = 45000, check = 0, map = +(process.env.TL_MAP || 0)) {
  const w = TL.sim.create(seed, { match: true, map });
  const bots = [TL.bot.make(0, cfgA, seed), TL.bot.make(1, cfgB, seed)];
  while (w.tick < maxTicks && w.over < 0) {
    for (const b of bots) TL.bot.think(w, b);
    TL.sim.step(w);
    if (check && w.tick % check === 0) { const bad = TL.sim.checkInvariants(w); if (bad.length) throw new Error('invariant ' + bad.join(';') + ' @' + w.tick); }
  }
  return { winner: w.winner, ticks: w.tick, over: w.over >= 0, cmds: bots.map((b) => b.cmds), w };
}
if (process.argv[1]?.endsWith('match.mjs')) {
  const [a, b, n] = [process.argv[2] || 'hard', process.argv[3] || 'hard', +process.argv[4] || 10];
  let wins = [0, 0], un = 0, len = [];
  for (let s = 1; s <= n; s++) { const r = playMatch(s, a, b, 45000, 100); if (!r.over) un++; else { wins[r.winner]++; len.push(r.ticks / 1800); } }
  len.sort((x, y) => x - y);
  console.log(JSON.stringify({ a, b, n, wins, unfinished: un, medianMin: len[len.length >> 1], maxMin: len[len.length - 1] }));
}
