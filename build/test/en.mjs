import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1400,height:860}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///home/claude/w/drone-v048.html');await p.waitForTimeout(1000);
console.log(await p.evaluate(()=>{GEST.startDuel({});__dbg.setSpeed(0);const D=__dbg;for(let i=0;i<900;i++){D.step(1/30);if(i%3===0){GEST.syncSwarms();GEST.flush()}}
 const H=D.drones().filter(d=>d.side===0&&!d.dead&&d.t==='H').slice(0,2);D.setSel(H);document.querySelector('#gComp').open=true;GEST.compHud();
 const btn=document.querySelector('[data-ce="B"]');const dis=btn.disabled;btn.click();
 const r1=JSON.stringify(GEST.G.sw.B.rec);for(let i=0;i<60;i++){D.step(1/30);GEST.syncSwarms()}
 const inB=H.filter(d=>GEST.G.sw.B.ids.has(d.id)).length;
 document.querySelector('[data-cr="BH-"]').click();const after=GEST.allOf('B').filter(d=>d.t==='H').length;
 GEST.G.sel='A';GEST.compHud();document.querySelector('[data-cp="1"]').click();
 return {dis,r1,inB,after,recA:JSON.stringify(GEST.G.sw.A.rec)}}));
await b.close();
