import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').slice(0,400)));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(1500);await b.close();
