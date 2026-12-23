// Concatenates sim modules into one HTML file. No string patching of earlier builds.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const order = ['sim/rng.js', 'sim/tide.js', 'sim/match.js', 'sim/core.js', 'ai/bot.js'];
const version = process.env.TL_VERSION || 'dev';
const sim = order.map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
if (sim.includes('</script>')) throw new Error('sim source contains </script>');
let html = fs.readFileSync(path.join(root, 'src/shell.html'), 'utf8');
const count = (s, n) => s.split(n).length - 1;
for (const m of ['/*SIM*/', '/*GL*/', '/*UI*/', '/*VERSION*/']) if (count(html, m) !== 1) throw new Error('marker ' + m + ' must appear once');
const ui = fs.readFileSync(path.join(root, 'src/ui.js'), 'utf8');
if (ui.includes('</script>')) throw new Error('ui source contains </script>');
html = html.replace('/*VERSION*/', () => version).replace('/*SIM*/', () => sim).replace('/*UI*/', () => ui).replace('/*GL*/', () => fs.readFileSync(path.join(root, 'src/gl.js'), 'utf8'));
const out = process.argv[2] || path.join(root, 'out/tideline.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
// syntax check every inline script
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
scripts.forEach((s, i) => { try { new Function(s); } catch (e) { throw new Error('syntax error in script ' + i + ': ' + e.message); } });
console.log('built', out, html.length, 'bytes');
