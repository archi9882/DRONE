// iPhone-sized touch flow: real touch events through CDP (tap, one-finger drag, two-finger pinch/pan).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
import fs from 'node:fs';
const file = 'file://' + process.argv[2]; const shots = process.argv[3] || '/tmp/touch'; fs.mkdirSync(shots, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ ...devices['iPhone 13'] });
const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && !/GL Driver/.test(m.text()) && errs.push(m.text()));
const ok = []; const check = (n, c) => { ok.push(!!c); console.log(c ? 'PASS' : 'FAIL', n); };
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: i })) });
const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await touch('touchEnd', []); await p.waitForTimeout(40); };
const drag = async (x0, y0, x1, y1) => { await touch('touchStart', [[x0, y0]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6]]); await touch('touchEnd', []); await p.waitForTimeout(40); };
const center = (sel) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
const tapSel = async (sel) => { const c = await center(sel); await tap(c[0], c[1]); };
const S = () => p.evaluate(() => { const G = __tl.G, w = G.w; return { sel: Object.keys(G.sel).length, q: w.queues[0].length, rigs: w.nodes.filter(n => n.owner === 0).length, ords: w.units.filter(u => u.owner === 0).map(u => u.ord), z: G.cam.z, cx: G.cam.x, cy: G.cam.y, over: w.over, mode: G.mode, W: innerWidth, H: innerHeight }; });
await p.goto(file); await p.waitForTimeout(300);
await p.screenshot({ path: shots + '/t1-start.png' });
await tapSel('[data-diff="normal"]'); await p.waitForTimeout(300);
let s = await S(); check('portrait viewport ' + s.W + 'x' + s.H, s.W < 500);
const base = await p.evaluate(() => __tl.toScr(20500, 44500));
await drag(base[0] - 90, base[1] - 90, base[0] + 90, base[1] + 90); s = await S(); check('one-finger drag box-selects units', s.sel === 3);
await tapSel('#b-crab'); s = await S(); check('tap train button queues a unit', s.q === 1);
const tgt = [base[0] + 60, base[1] - 120]; await tap(tgt[0], tgt[1]); s = await S(); check('tap on ground with selection issues a move', s.ords.some((o) => o === 1));
await p.evaluate(() => __tl.step(200));
// claim an anchor by touch: move units to anchor 0, then R button + tap
const a0 = await p.evaluate(() => __tl.toScr(22500, 41500));
await tapSel('#b-all'); await tap(a0[0], a0[1]); await p.evaluate(() => __tl.step(300));
await tapSel('#b-rig'); s = await S(); check('rig button arms build mode', s.mode === 'build'); await tap(a0[0], a0[1]); await p.evaluate(() => __tl.step(5)); s = await S(); check('tap anchor builds a rig', s.rigs === 1);
await tapSel('#b-all'); s = await S(); check('select-all button works', s.sel >= 3);
await tapSel('#b-amove'); s = await S(); check('A button arms attack-move', s.mode === 'amove'); await tap(200, 200); s = await S(); check('tap target gives attack-move', s.ords.some((o) => o === 2));
// pinch zoom + two-finger pan
const z0 = (await S()).z, c0 = [(await S()).cx, (await S()).cy];
await touch('touchStart', [[150, 300], [250, 300]]);
for (let i = 1; i <= 6; i++) await touch('touchMove', [[150 - i * 12, 300], [250 + i * 12, 300]]);
await touch('touchEnd', []); s = await S(); check('pinch zooms', s.z > z0 + 0.3);
await touch('touchStart', [[150, 300], [250, 300]]);
for (let i = 1; i <= 6; i++) await touch('touchMove', [[150 + i * 10, 300], [250 + i * 10, 300]]);
await touch('touchEnd', []); const s2 = await S(); check('two-finger drag pans', Math.abs(s2.cx - s.cx) > 0.5);
// minimap tap
const mm = await p.evaluate(() => { const G = __tl.G; return null; });
await tap(390 - 60, 8 + 50); const s3 = await S(); check('minimap tap moves camera', Math.abs(s3.cx - s2.cx) > 2 || Math.abs(s3.cy - s2.cy) > 2);
await p.screenshot({ path: shots + '/t2-portrait.png' });
// finish the game, then use the play-again button
for (let i = 0; i < 200; i++) { await p.evaluate(() => { const w = __tl.G.w; if (w.over < 0) { __tl.step(300); for (let q = 0; q < 3; q++) if (w.pearls[0] >= 80) TL.sim.enqueue(w, { src: 'player', type: 'train', p: 0, kind: 'kite' }); const ids = w.units.filter(u => u.owner === 0 && u.ord !== 1).map(u => u.id); const el = w.buildings.find(x => x.type === 'light' && x.owner === 1); if (el && ids.length >= 8) TL.sim.enqueue(w, { src: 'player', type: 'amove', p: 0, ids, x: el.x, y: el.y }); } }); if ((await S()).over >= 0) break; }
await p.waitForTimeout(400); s = await S(); check('match ends on touch device', s.over >= 0);
await p.screenshot({ path: shots + '/t3-end.png' });
await tapSel('#again'); await p.waitForTimeout(200); check('play-again returns to start screen', await p.evaluate(() => getComputedStyle(document.getElementById('start')).display !== 'none'));
check('no page errors', errs.length === 0); if (errs.length) console.log(errs);
await b.close(); process.exit(ok.every(Boolean) ? 0 : 1);
