import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///home/claude/w/v046.html');await p.waitForTimeout(800);
await p.evaluate(()=>{
 // build hand landmarks for a shape
 window.mk=(shape,ox=.5)=>{const L=[];const P=(x,y)=>({x:ox+x,y:.5+y,z:0});L[0]=P(0,.2);
  const fing=[[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]],xs=[-.08,-.04,0,.04,.08];
  const ext={point:[0,1,0,0,0],fist:[0,0,0,0,0],open:[1,1,1,1,1],v:[0,1,1,0,0],pinch:[1,1,0,0,0]}[shape];
  fing.forEach((f,k)=>f.forEach((j,q)=>{const e=ext[k];const y=e?-.05*(q+1)*(k?1:.6):(q<2?-.05*(q+1):-.05+.02*(q-1));L[j]=P(xs[k]*(k?1:1.5),y)}));
  if(shape==='pinch'){L[4]=P(-.02,-.12);L[8]=P(-.01,-.12);L[6]=P(-.04,-.1)}
  return L};
 window.want=[];const C=GEST.G.cam;const v=document.createElement('canvas');v.width=64;v.height=48;Object.defineProperty(v,'readyState',{value:4});Object.defineProperty(v,'currentTime',{get:()=>performance.now()});C.vid=v;
 C.lmk={detectForVideo:()=>({landmarks:window.want})};
});
const seq=[['hand',['open']],['point',['point']],['fist',['fist']],['open',['open']],['v',['v']],['pinch',['pinch']],['two',['open','fist']],['down',[]]];
await p.click('#gTestM');
for(const [k,sh] of seq){await p.evaluate(sh=>{window.want=sh.map((s,i)=>mk(s,.3+i*.4))},sh);
 await p.waitForTimeout(2200);const r=await p.evaluate(()=>({now:tNow.textContent,act:tAct.textContent,res:JSON.stringify(GEST.TW.res)}));console.log(k,r.now,'|',r.act,'|',r.res);
 if(k==='v')await p.screenshot({path:'tw3.png'});}
console.log(await p.evaluate(()=>tStep.textContent+' ls='+localStorage.getItem('drone.camTest')));
await p.screenshot({path:'tw4.png'});await b.close();
