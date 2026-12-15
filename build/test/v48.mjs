import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const [file,tag]=process.argv.slice(2);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1400,height:860}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+file);await p.waitForTimeout(1500);
await p.evaluate(()=>{GEST.startDuel({a:3405691582,b:3})});
const run=async s=>p.evaluate(s=>{const D=__dbg;for(let i=0;i<s*30;i++){D.step(1/30);if(i%3===0){GEST.syncSwarms();GEST.flush();if(GEST.escTick&&i%15===0)GEST.escTick()}}},s);
await run(60);
await p.evaluate(()=>{const h=__dbg.SD[0].hq;__dbg.hSpawn('L',h.x+20,h.y+30,0);__dbg.hSpawn('L',h.x+30,h.y+30,0);__dbg.hSpawn('M',h.x+40,h.y+30,0)});
if(tag==='new'){await p.evaluate(()=>{GEST.G.sel='A';GEST.G.sw.A.rec={A:-1,L:2,M:1,S:0,C:1,H:0};GEST.G.sw.B.rec={A:4,L:0,M:0,S:0,C:0,H:3}});}
// send A toward enemy side
await p.evaluate(()=>{const SD=__dbg.SD,e=SD[1].hq;GEST.cast(['A'],'point',{x:(SD[0].hq.x*.35+e.x*.65),y:(SD[0].hq.y*.35+e.y*.65)},false)});
for(let k=0;k<4;k++){await run(10);
 const r=await p.evaluate(()=>{const drones=__dbg.drones(),E=drones.filter(d=>!d.dead&&d.side!==0&&__dbg.seen(d,0));const unitById=id=>drones.find(d=>d.id===id);const g=GEST.G;
  const comp=K=>{const L=GEST.allOf?GEST.allOf(K):[...g.sw[K].ids].map(unitById).filter(Boolean);const c={};for(const d of L)c[d.t]=(c[d.t]||0)+1;return JSON.stringify(c)};
  const esc=K=>(GEST.allOf?GEST.allOf(K):[]).filter(d=>d.t!=='A').map(d=>d.t+':'+(d.task?d.task.k:'-')).join(',');
  return{t:Math.round(__dbg.time()),seenE:E.length,A:comp('A'),B:comp('B'),escA:esc('A'),escB:esc('B')}});
 console.log(JSON.stringify(r));}
await p.evaluate(()=>{const st=GEST.stats('A')||GEST.stats('B');for(let i=0;i<6;i++)__dbg.hSpawn('A',st.x+120+(i%3)*14,st.y-40+Math.floor(i/3)*14,1)});await run(1.5);
const hops=await p.evaluate(()=>{const L=GEST.allOf?GEST.allOf('A'):[];return L.map(d=>d.t+':'+__dbg.unitHops(d)+(d.task?'/'+d.task.k:'')).join(' ')});console.log('hops',hops);
// center camera on swarm A and any seen enemy
await p.evaluate(()=>{const drones=__dbg.drones(),cam=__dbg.camO(),E=drones.filter(d=>!d.dead&&d.side!==0&&__dbg.seen(d,0));const st=GEST.stats('A');const t=E[0]||st;cam.x=cam.tx=(st.x+t.x)/2;cam.y=cam.ty=(st.y+t.y)/2;cam.z=cam.tz=1.3;});
await p.evaluate(()=>{const D=__dbg;D.step(1/30)});await p.waitForTimeout(800);
const box=await p.$('#gComp');if(box)await p.evaluate(()=>{const d=document.querySelector('#gComp');d.open=true;GEST.compHud()});
await p.waitForTimeout(600);
await p.screenshot({path:`v48_${tag}.png`});
await b.close();
