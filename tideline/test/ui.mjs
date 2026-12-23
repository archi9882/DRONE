// Browser flow test: a scripted "human" plays through the real UI with real mouse/keyboard events.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const file = 'file://' + process.argv[2];
const shots = process.argv[3] || '/tmp/ui';
import fs from 'node:fs'; fs.mkdirSync(shots, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const ok = []; const check = (n, c) => { ok.push([n, !!c]); console.log(c ? 'PASS' : 'FAIL', n); };
await p.goto(file);
await p.screenshot({ path: shots + '/01-start.png' });
await p.click('[data-diff="normal"]');
await p.waitForTimeout(300);
const st = () => p.evaluate(() => { const G = __tl.G, w = G.w; return { tick: w.tick, pearls: w.pearls[0], mine: w.units.filter(u => u.owner === 0).length, q: w.queues[0].length, rigs: w.nodes.filter(n => n.owner === 0).length, over: w.over, sel: Object.keys(G.sel).length, spent: w.spent[0], light: w.buildings.filter(b => b.type === 'light').map(b => b.hp) }; });
let s0 = await st(); check('game started with 3 units', s0.mine === 3);
// box select all own units around the base using real mouse drag
const base = await p.evaluate(() => __tl.toScr(20500, 44500));
await p.mouse.move(base[0] - 140, base[1] - 120); await p.mouse.down(); await p.mouse.move(base[0] + 140, base[1] + 120, { steps: 5 }); await p.mouse.up();
let s1 = await st(); check('box select selects units', s1.sel === 3);
await p.screenshot({ path: shots + '/02-selected.png' });
// train via hotkey
await p.keyboard.press('1'); await p.keyboard.press('2'); s1 = await st(); check('train hotkeys queue units and spend pearls', s1.q === 2 && s1.spent === s0.spent + 130);
// right-click move toward the nearest anchor (index 0)
const a0 = await p.evaluate(() => __tl.toScr(22500, 41500));
await p.mouse.click(a0[0], a0[1], { button: 'right' });
await p.evaluate(() => __tl.step(300));
// claim anchor with R + click
await p.keyboard.press('r'); await p.mouse.click(a0[0], a0[1]);
await p.evaluate(() => __tl.step(5)); s1 = await st(); check('claim anchor with R + click builds a rig', s1.rigs === 1);
await p.screenshot({ path: shots + '/03-rig.png' });
// attack-move toward enemy base via A + click
await p.keyboard.press('f'); const en = await p.evaluate(() => __tl.toScr(49500, 13500));
await p.keyboard.press('a'); await p.mouse.click(Math.min(1270, en[0]), Math.max(10, en[1]));
await p.evaluate(() => __tl.step(600)); await p.screenshot({ path: shots + '/04-midgame.png' });
// run the match to completion with the player simply reinforcing
for (let i = 0; i < 200; i++) { await p.evaluate(() => { const w = __tl.G.w; if (w.over < 0) { __tl.step(300); for (let q = 0; q < 3; q++) if (w.pearls[0] >= 80) TL.sim.enqueue(w, { src: 'player', type: 'train', p: 0, kind: 'kite' }); const ids = w.units.filter(u => u.owner === 0 && u.ord !== 1).map(u => u.id); const el = w.buildings.find(b => b.type === 'light' && b.owner === 1); if (el && ids.length >= 8) TL.sim.enqueue(w, { src: 'player', type: 'amove', p: 0, ids, x: el.x, y: el.y }); } }); if ((await st()).over >= 0) break; }
await p.waitForTimeout(400);
const fin = await st(); check('match reaches a result in the UI', fin.over >= 0);
await p.screenshot({ path: shots + '/05-end.png' });
check('end overlay shown', await p.evaluate(() => getComputedStyle(document.getElementById('end')).display !== 'none'));
const real = errs.filter((e) => !/GL Driver Message/.test(e)); check('webgl2 renderer active', await p.evaluate(() => !!__tl.G.gl)); check('no page errors', real.length === 0); if (real.length) console.log(real);
await b.close();
process.exit(ok.every(([, c]) => c) ? 0 : 1);
