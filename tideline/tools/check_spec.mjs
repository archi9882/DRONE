// Fails if any commit since BASE touches spec/ together with other files, or a spec commit lacks the 'spec:' prefix.
import { execSync } from 'node:child_process';
const base = process.argv[2] || 'origin/main';
const sh = (c) => execSync(c, { encoding: 'utf8' }).trim();
const shas = sh(`git rev-list ${base}..HEAD -- tideline/spec`).split('\n').filter(Boolean);
let bad = 0;
for (const s of shas) {
  const files = sh(`git show --name-only --format= ${s}`).split('\n').filter(Boolean);
  const msg = sh(`git log -1 --format=%s ${s}`);
  if (!msg.startsWith('spec:')) { console.log('FAIL not spec: prefix', s, msg); bad++; }
  if (files.some((f) => !f.startsWith('tideline/spec/'))) { console.log('FAIL mixed spec+code', s); bad++; }
  console.log('spec commit', s.slice(0, 7), msg);
}
process.exit(bad ? 1 : 0);
