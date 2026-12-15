import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
for(const f of process.argv.slice(2)){const p=await b.newPage({viewport:{width:1400,height:860}});
await p.goto('file://'+f);await p.waitForTimeout(1000);
const r=await p.evaluate(()=>{GEST.startDuel({a:3405691582,b:3});__dbg.setSpeed(0);const D=__dbg,out=[];for(let k=0;k<4;k++){for(let i=0;i<30*30;i++){D.step(1/30);if(i%3===0){GEST.syncSwarms();GEST.flush()}}out.push(D.simHash?D.simHash():'')}return out});
console.log(f.slice(-9),r.join(' '));await p.close()}
await b.close();
