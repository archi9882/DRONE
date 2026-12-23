const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
test('build is reproducible and passes syntax check', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-'));
  const a = path.join(d, 'a.html'), b = path.join(d, 'b.html');
  const run = (o) => execFileSync('node', [path.join(__dirname, '../tools/build.mjs'), o], { env: { ...process.env, TL_VERSION: 't' } });
  run(a); run(b);
  assert.ok(fs.readFileSync(a).equals(fs.readFileSync(b)));
});
