import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']});
const q=await b.newPage();await q.goto('file:///home/claude/test/frame.html');await q.waitForTimeout(2500);
const fr=q.frames()[1];console.log('frames',q.frames().length);console.log('r',await fr.evaluate(async()=>{try{await document.documentElement.requestFullscreen();return 'ok '+!!document.fullscreenElement+' '+document.fullscreenEnabled}catch(e){return 'err '+e.message}}));await fr.evaluate(()=>GEST.fsToggle());await q.waitForTimeout(500);console.log('toast',await fr.evaluate(()=>[...document.querySelectorAll('.toast')].map(e=>e.textContent).join('|')));
const m=await b.newPage({viewport:{width:390,height:800},isMobile:true,hasTouch:true});await m.goto('file:///home/claude/w/drone-v048.html');await m.waitForTimeout(800);
await m.evaluate(()=>GEST.startDuel({}));await m.waitForTimeout(500);await m.evaluate(()=>{const P=document.querySelector('#gHud');P.classList.remove('min');document.querySelector('#gComp').open=true;GEST.compHud()});await m.waitForTimeout(400);await m.screenshot({path:'phone48.png'});
await b.close();
