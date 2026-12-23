import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const file=process.argv[2];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+file);await p.waitForTimeout(1500);
await p.evaluate(()=>{GEST.startDuel({a:3405691582,b:3});RING.R.fakeDt=1/30});
const run=s=>p.evaluate(s=>{for(let i=0;i<Math.round(s*30);i++){__dbg.step(1/30);GEST.tick(1/30)}GEST.draw()},s);
await run(5);
const cam=async(f,s)=>{await p.evaluate(f=>{window.__f=f;RING.R.camSrc=()=>eval(f)()},f);await run(s)};
const res={};let fail=0;const chk=(n,c,x)=>{console.log(c?'PASS':'FAIL',n,JSON.stringify(x));if(!c)fail++};
const reset=async()=>{await p.evaluate(()=>{RING.close();RING.R.camSrc=null;RING.R.lvl='root'});await run(.5)};
// 場景1：指尖在格線邊界附近抖動（±10px 偽隨機）3 秒，統計選格切換次數與是否誤確認
await reset();
await p.evaluate(()=>{let s=1;window.rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff-.5}});
await cam(`()=>[{three:true,tx:.5,ty:.5,shape:'none'}]`,.6);
const open=await p.evaluate(()=>RING.R.open);
// 格 0/1 邊界：根選單 6 格，邊界角 -90+30=-60°，半徑 90
await p.evaluate(()=>{window.cx=RING.R.cx;window.cy=RING.R.cy});
await p.evaluate(()=>{RING.R.camSrc=()=>{const a=-Math.PI/3,r=90;const x=cx+Math.cos(a)*r+rnd()*36,y=cy+Math.sin(a)*r+rnd()*36;return[{three:true,tx:x/1280,ty:y/800,shape:'none'}]}});
let ch=0,last=-2;const seen=[];
for(let i=0;i<90;i++){await run(1/30);const s=await p.evaluate(()=>RING.R.sel);if(s!==last){ch++;last=s;seen.push(s)}}
const conf1=await p.evaluate(()=>({open:RING.R.open,lvl:RING.R.lvl}));
chk('邊界抖動(±18px) 3 秒：選格切換次數 ≤ 3',ch<=3,{ch,seen,open,conf1});
// 場景2：指向「採礦/建造」格，握拳時指尖往掌心縮（下移 60px），確認的應是握拳前指的那格
await reset();
await cam(`()=>[{three:true,tx:.5,ty:.5,shape:'none'}]`,.6);
await p.evaluate(()=>{window.cx=RING.R.cx;window.cy=RING.R.cy});
// 指向正上方＝格0 建造
await cam(`()=>[{three:true,tx:cx/1280,ty:(cy-90)/800,shape:'none'}]`,.4);
const before=await p.evaluate(()=>RING.R.sel);
// 握拳：先 3 格 shape:none 指尖快速滑到對面格（編隊），再 shape:fist 持續 .6s
await p.evaluate(()=>{let n=0;RING.R.camSrc=()=>{n++;const y=n<=3?cy-90+(n/3)*180:cy+90;return[{tx:cx/1280,ty:y/800,shape:n<=3?'none':'fist'}]}});
await run(.7);
const after=await p.evaluate(()=>({lvl:RING.R.lvl,open:RING.R.open,log:RING.R.log.slice(-1)}));
chk('握拳時指尖漂移：仍確認原本指的格（建造 → build 子選單）',before===0&&after.lvl==='build',{before,after});
// 場景3：握拳進子選單後，鬆開拳頭（經過張開）不該把選單關掉
await cam(`()=>[{tx:cx/1280,ty:(cy-20)/800,shape:'open'}]`,.08);
const o3=await p.evaluate(()=>({open:RING.R.open,lvl:RING.R.lvl}));
chk('鬆開拳頭時短暫張開約 0.1 秒（3 個畫面）：選單不被誤關',o3.open,o3);
// 場景4：要關閉時，手張開持續 0.5 秒必須能關掉
await cam(`()=>[{tx:cx/1280,ty:cy/800,shape:'open'}]`,.5);
const o4=await p.evaluate(()=>RING.R.open);
chk('張開手掌 0.5 秒：能關閉',!o4,o4);
// 場景5：手穩穩指一格 0.5 秒（不握拳）不該在 0.8 秒前確認，指著 1 秒應確認
await reset();
await cam(`()=>[{three:true,tx:.5,ty:.5,shape:'none'}]`,.6);
await p.evaluate(()=>{window.cx=RING.R.cx;window.cy=RING.R.cy});
await cam(`()=>[{three:true,tx:cx/1280,ty:(cy-90)/800,shape:'none'}]`,1.2);
const o5=await p.evaluate(()=>({lvl:RING.R.lvl}));
chk('穩定停留指向一格：停留確認進子選單',o5.lvl==='build',o5);
console.log('pageerrors',errs.length,errs);console.log(fail?'FAILED '+fail:'ALL PASS');await b.close();process.exit(fail?1:0)
