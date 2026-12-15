import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1400,height:860}});
await p.goto('file:///home/claude/w/drone-v048.html');await p.waitForTimeout(1000);await p.evaluate(()=>GEST.startDuel({}));
await p.evaluate(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new TypeError('Permissions check failed'))});
await p.evaluate(()=>GEST.fsToggle());await p.waitForTimeout(300);
console.log(await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(e=>e.textContent).join('|')));await b.close();
