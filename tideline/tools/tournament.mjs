import { playMatch } from './match.mjs';
const N = +process.argv[2] || 200;
const out = {};
function run(a, b, n, alt) { let wa = 0, wb = 0, p0 = 0, un = 0; const len = [];
  for (let s = 1; s <= n; s++) { const swap = alt && s % 2 === 0; const r = swap ? playMatch(s, b, a) : playMatch(s, a, b);
    if (!r.over) { un++; continue; } len.push(r.ticks / 1800); if (r.winner === 0) p0++;
    const aw = swap ? r.winner === 1 : r.winner === 0; if (aw) wa++; else wb++; }
  len.sort((x, y) => x - y); return { wa, wb, p0, un, med: len[len.length >> 1], max: len[len.length - 1] }; }
const hh = run('hard', 'hard', N, false); out.hardHard = { p0WinRate: hh.p0 / (N - hh.un), medianMin: +hh.med.toFixed(2), maxMin: +hh.max.toFixed(2), unfinished: hh.un };
const hn = run('hard', 'normal', N, true); out.hardVsNormal = +(hn.wa / (N - hn.un)).toFixed(3);
const S = ['crab', 'skiff', 'kite']; const rate = {}; S.forEach((s) => (rate[s] = []));
for (const a of S) for (const b of S) if (a < b) { const r = run(a, b, N, true); rate[a].push(r.wa / (N - r.un)); rate[b].push(r.wb / (N - r.un)); out['pair_' + a + '_' + b] = [+(r.wa / (N - r.un)).toFixed(2), +(r.wb / (N - r.un)).toFixed(2), +r.med.toFixed(1)]; }
out.stratMean = Object.fromEntries(S.map((s) => [s, +(rate[s].reduce((x, y) => x + y, 0) / rate[s].length).toFixed(3)]));
console.log(JSON.stringify(out, null, 1));
