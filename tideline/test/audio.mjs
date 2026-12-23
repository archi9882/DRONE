// Audio logic test: the adaptive music layers scale with combat intensity. Verifies scheduling logic, NOT how it sounds.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && !/GL Driver/.test(m.text()) && errs.push(m.text()));
await p.goto('file://' + process.argv[2]); await p.click('[data-diff="easy"]'); await p.waitForTimeout(300);
const ok = []; const check = (n, c) => { ok.push(!!c); console.log(c ? 'PASS' : 'FAIL', n); };
await p.mouse.click(500, 300); // user gesture initialises audio
await p.evaluate(() => { __tl.G.speed = 1; });
await p.waitForTimeout(4500);
const calm = await p.evaluate(() => ({ s: { ...__tl.MUS.stats }, on: __tl.MUS.on, inten: __tl.MUS.inten }));
check('music running and pad playing when calm', calm.on && calm.s.pad >= 1);
check('no arpeggio or percussion when calm', calm.s.arp === 0 && calm.s.perc === 0);
await p.evaluate(() => { __tl.MUS.inten = 0.9; });
await p.waitForTimeout(3500);
const hot = await p.evaluate(() => ({ s: { ...__tl.MUS.stats } }));
check('arpeggio and bass layers appear under combat intensity', hot.s.arp > calm.s.arp && hot.s.bass > calm.s.bass);
check('percussion enters at high intensity', hot.s.perc > 0);
check('no page errors', errs.length === 0); if (errs.length) console.log(errs);
await b.close(); process.exit(ok.every(Boolean) ? 0 : 1);
