import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const file=process.argv[2];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p.goto('file://'+file);await p.waitForTimeout(1200);
await p.evaluate(()=>{
 window.mk=(shape,ox=.5,oy=0)=>{const L=[];const P=(x,y)=>({x:ox+x,y:.5+oy+y,z:0});L[0]=P(0,.2);
  const fing=[[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]],xs=[-.08,-.04,0,.04,.08];
  const ext={point:[0,1,0,0,0],fist:[0,0,0,0,0],open:[1,1,1,1,1],v:[0,1,1,0,0],three:[0,1,1,1,0],pinch:[1,1,0,0,0]}[shape];
  fing.forEach((f,k)=>f.forEach((j,q)=>{const e=ext[k];const y=e?-.05*(q+1)*(k?1:.6):(q<2?-.05*(q+1):-.05+.02*(q-1));L[j]=P(xs[k]*(k?1:1.5),y)}));
  if(shape==='pinch'){L[4]=P(-.02,-.12);L[8]=P(-.01,-.12);L[6]=P(-.04,-.1)}
  return L};
 window.want=[];const C=GEST.G.cam;const v=document.createElement('canvas');v.width=64;v.height=48;Object.defineProperty(v,'readyState',{value:4});Object.defineProperty(v,'currentTime',{get:()=>performance.now()});C.vid=v;
 C.lmk={detectForVideo:()=>({landmarks:window.want})};});
let ok=true;const chk=(n,c,x)=>{console.log(c?'PASS':'FAIL',n,x===undefined?'':JSON.stringify(x));if(!c)ok=false};
chk('步驟數 8→13',await p.evaluate(()=>GEST.TSTEPS.length)===13,await p.evaluate(()=>GEST.TSTEPS.map(s=>s.k).join(',')));
chk('landmarks：比３被辨識為 three，其他手形不是',await p.evaluate(()=>['three','point','v','open','fist'].map(s=>RING.isThree({lm:mk(s)})).join())==='true,false,false,false,false');
await p.evaluate(()=>GEST.openTest());
const keys=await p.evaluate(()=>GEST.TSTEPS.map(s=>s.k));
// 每步給對應的手；aim 步手要移動
const handFor={hand:['open'],point:['point'],fist:['fist'],open:['open'],v:['v'],pinch:['pinch'],two:['open','fist'],three:['three'],aim:['three'],rfist:['fist'],ropen:['open'],opener:['fist'],down:[]};
for(const k of keys){const i=await p.evaluate(()=>GEST.TW.i);const cur=await p.evaluate(()=>GEST.TSTEPS[GEST.TW.i]&&GEST.TSTEPS[GEST.TW.i].k);if(cur!==k){console.log('順序不符',k,cur);ok=false;break}
 for(let t=0;t<60&&(await p.evaluate(k=>GEST.TSTEPS[GEST.TW.i]&&GEST.TSTEPS[GEST.TW.i].k===k,k));t++){
  await p.evaluate(([k,sh,t])=>{window.want=sh.map((s,i)=>mk(s,.3+i*.4+(k==='aim'?Math.min(.25,t*.02):0),0))},[k,handFor[k],t]);await p.waitForTimeout(100)}
 chk('步驟「'+k+'」通過',await p.evaluate(k=>GEST.TW.res[k]===true,k)||k==='down')}
await p.waitForTimeout(1200);
const fin=await p.evaluate(()=>({res:GEST.TW.res,done:tStep.textContent.slice(0,30)}));
chk('全部通過',Object.values(fin.res).length===13&&Object.values(fin.res).every(v=>v===true),fin);
await p.screenshot({path:'tw49.png'});
// 反例：只比握拳，不該通過「比３」
await p.evaluate(()=>{GEST.TW.i=GEST.TSTEPS.findIndex(s=>s.k==='three');GEST.TW.t=0;GEST.TW.res={};GEST.TW.pass=0;window.want=[mk('fist')]});await p.waitForTimeout(1500);
chk('反例：握拳不會通過「比３」',await p.evaluate(()=>GEST.TW.res.three!==true));
console.log('page errors',errs.length);console.log(ok&&!errs.length?'ALL PASS':'SOME FAIL');await b.close();
