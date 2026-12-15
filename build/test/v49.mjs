import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const file=process.argv[2],tag=process.argv[3]||'new';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p.goto('file://'+file);await p.waitForTimeout(1500);
await p.evaluate(()=>{GEST.startDuel({a:3405691582,b:3})});
const run=s=>p.evaluate(s=>{for(let i=0;i<s*30;i++){__dbg.step(1/30);GEST.tick(1/30)}GEST.draw()},s);
await run(40);
const out={};let ok=true;const chk=(n,c,x)=>{console.log(c?'PASS':'FAIL',n,x===undefined?'':JSON.stringify(x));if(!c)ok=false};
// ---------- 1) 滑鼠：按住 E 叫出環形選單 ----------
await p.evaluate(()=>{const M=GEST.G.M;M.x=640;M.y=420;M.in=true});await p.mouse.move(640,420);
await p.keyboard.down('KeyM');await run(.1);
chk('E 叫出選單',await p.evaluate(()=>RING.R.open&&RING.R.lvl==='root'));
await p.mouse.move(640,420-90);await run(.1);
chk('往上＝選到「建造」',await p.evaluate(()=>RING.R.sel===0),await p.evaluate(()=>RING.R.sel));
await p.screenshot({path:'v49_root.png'});
await p.keyboard.up('KeyM');await run(.1);
chk('放開 E：進建造子選單、選單還開著',await p.evaluate(()=>RING.R.open&&RING.R.lvl==='build'));
await p.evaluate(()=>{__dbg.SD[0].R.alloy+=300});
const cnt0=await p.evaluate(()=>({tw:__dbg.SD[0].towers.length,al:__dbg.SD[0].R.alloy}));
// 子選單 6 格：0 中繼塔在正上方
await p.mouse.move(640,420-90-90);await run(.1);await p.screenshot({path:'v49_build.png'});
await p.mouse.down();await p.mouse.up();await run(6);
const cnt1=await p.evaluate(()=>({tw:__dbg.SD[0].towers.length,al:__dbg.SD[0].R.alloy,open:RING.R.open,log:RING.R.log.slice(-2)}));
chk('點「中繼塔」：選單關閉、多蓋一座塔',!cnt1.open&&cnt1.tw===cnt0.tw+1,{cnt0,cnt1});
// ---------- 2) 生產 ----------
await p.evaluate(()=>{__dbg.SD[0].R.alloy+=400});console.log('st',JSON.stringify(await p.evaluate(()=>({o:RING.R.open,l:RING.R.lvl,s:RING.R.src}))));
const q0=await p.evaluate(()=>({q:__dbg.SD[0].prodQ.length,h:__dbg.drones().filter(d=>d.side===0&&d.t==='H'&&!d.dead).length}));
await p.evaluate(()=>{RING.open('btn',640,420);RING.R.px=640+90*Math.cos(Math.PI/2.5-Math.PI/2+0);});
await p.evaluate(()=>{RING.R.lvl='make';RING.R.sel=1;RING.confirm()});await run(.1);
const q1=await p.evaluate(()=>({q:__dbg.SD[0].prodQ.length,log:RING.R.log.slice(-1)}));
chk('生產 ×3 採集機進佇列',q1.q>q0.q,{q0,q1});
// 採礦
await run(40);
await p.evaluate(()=>RING.mine());await run(1);
const mn=await p.evaluate(()=>__dbg.drones().filter(d=>d.side===0&&d.t==='H'&&!d.dead&&d.task&&d.task.k==='mine').length);chk('採集機在採礦',mn>0,mn);
// ---------- 3) 編隊 ----------
await p.evaluate(()=>{GEST.G.sel='A';RING.formation(1)});
chk('編隊套用「遠征」配方',await p.evaluate(()=>JSON.stringify(GEST.G.sw.A.rec)==='{"A":-1,"L":2,"M":1,"S":0,"C":1,"H":0}'));
// ---------- 4) 起手式輔助：握拳 → 自動接收網 ----------
const opener=async(on)=>{await p.evaluate(on=>{RING.setOn(on);GEST.G.sel='A';GEST.G.sw.A.hist=[];const st=GEST.stats('A');GEST.G.M.x=700;GEST.G.M.y=400;GEST.G.M.in=true;GEST.G.M.key='fist'},on);
 await run(1.0);const mid=await p.evaluate(()=>({arms:RING.R.arms.length,lab:GEST.G.sw.A.label}));
 await run(14);const r=await p.evaluate(()=>({lab:GEST.G.sw.A.label,hist:GEST.G.sw.A.hist.map(h=>h.s).join('>'),tac:[...new Set(GEST.allOf('A').filter(d=>d.t==='A').map(d=>d.task&&d.task.tac))].join(',')}));
 await p.evaluate(()=>{GEST.G.M.key=null});await run(.5);return{mid,r}};
const off=await opener(false);chk('輔助關：握拳只有收攏、沒有自動收網',off.r.lab!=='收網'&&off.r.hist==='fist',off);
await run(8);
const on=await opener(true);chk('輔助開：握拳 0.7 秒後自動接上收網（pincer）',on.r.lab==='收網'&&on.r.hist==='fist>v'&&on.r.tac.includes('pincer'),on);
console.log('st2',JSON.stringify(await p.evaluate(()=>({o:RING.R.open,l:RING.R.lvl,s:RING.R.src,m:GEST.G.mode}))));
// ---------- 5) 鏡頭：比 3 叫出、指方向、握拳確認 ----------
await p.evaluate(()=>{RING.R.fakeDt=1/30;RING.setOn(false)});
const cam=async(hs,s)=>{await p.evaluate(h=>{RING.R.camSrc=()=>h},hs);await run(s)};
await cam([{three:true,tx:.5,ty:.5,shape:'none'}],.6);
chk('比 3 叫出（鏡頭）',await p.evaluate(()=>RING.R.open&&RING.R.src==='cam'));
await cam([{three:true,tx:.5,ty:.5+90/800,shape:'none'}],.2);   // 往下＝格 3（編隊）
chk('指向下方＝選到「編隊」',await p.evaluate(()=>RING.R.sel===3),await p.evaluate(()=>RING.R.sel));
await p.screenshot({path:'v49_cam.png'});
await cam([{tx:.5,ty:.5+90/800,shape:'fist'}],.5);
chk('握拳確認：進編隊子選單',await p.evaluate(()=>RING.R.lvl==='form'),await p.evaluate(()=>RING.R.lvl));
await cam([{shape:'open',tx:.5,ty:.5}],.2);
chk('手張開：取消關閉',await p.evaluate(()=>!RING.R.open));
await cam([{three:true,tx:.5,ty:.5,shape:'none'}],.6);await cam([{three:true,tx:.5,ty:.5-90/800,shape:'none'}],1.0);
chk('停 0.8 秒也會確認（建造子選單）',await p.evaluate(()=>RING.R.lvl==='build'),await p.evaluate(()=>RING.R.lvl));
console.log('page errors',errs.length);console.log(ok&&!errs.length?'ALL PASS':'SOME FAIL');
await b.close();
