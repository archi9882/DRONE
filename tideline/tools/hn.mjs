import { playMatch } from './match.mjs';
const N = +process.argv[2] || 100; let w = 0, un = 0, tot = 0;
for (let s = 1; s <= N; s++) { const swap = s % 2 === 0; const r = swap ? playMatch(s, 'normal', 'hard') : playMatch(s, 'hard', 'normal'); tot++; if (!r.over) { un++; continue; } if ((r.winner === 0) !== swap) w++; }
console.log(JSON.stringify({ hardWinRate: +(w / (tot - un)).toFixed(3), N, unfinished: un }));
