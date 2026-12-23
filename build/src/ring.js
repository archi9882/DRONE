// ======== v0.49 原型：環形選單＋起手式輔助 ========
// 想法來源：Archi 提的第 3 點（手勢即時對戰沒空顧建造、營運、採礦）。兩個方向一起試：
//  1. 環形選單：一個固定手勢（鏡頭：比 ３＝食指＋中指＋無名指）／按住 M（滑鼠）／按「環形選單」鈕叫出，浮在畫面上；
//     手指（或滑鼠）往哪個方向就選哪一格，握拳／停 0.8 秒／點一下確認。建造、生產、採礦、編隊這類不常用的操作都放進去，戰中不用切畫面。
//  2. 起手式輔助：握拳或比 V 保持 0.7 秒＝「起手式」，系統自己等蜂群到位（收緊／圍住）再接上第二式（收網／絞殺），
//     玩家只決定時機（什麼時候起手）和方向（手往哪裡指），不用比完整串手印。
// 只動畫面這一端：選單動作都走一般的 issue()（build、produce、task），起手式第二式走原本的 GEST.cast()，模擬、存檔、重播格式都沒改。
const RING=(()=>{
 const g=GEST.G,COLR='#39e6ff',HOLD_OPEN=.35,DWELL=.8,OPEN_HOLD=.7,R0=44,DEAD=26;
 const R={open:false,lvl:'root',cx:0,cy:0,px:0,py:0,sel:-1,dw:0,src:'',ignoreUp:false,log:[],on:(()=>{try{return localStorage.getItem('drone.opener')!=='0'}catch(e){return true}})(),
  three:0,noHand:0,fistT:0,openT:0,grace:0,needRel:false,lock:-1,stT:0,fistNow:false,tx:0,ty:0,ops:[{s:'none',t:0,arm:null},{s:'none',t:0,arm:null}],arms:[],camSrc:null,fakeDt:null,last:performance.now()};
 const say=(t,warn)=>{R.log.push(t);if(R.log.length>30)R.log.shift();toast(t,warn?'warn':'')};
 // ---- 動作 ----
 const hq=()=>SD[0].hq;
 function anchor(){const H=hq();let st=null;if(g.sel==='A'||g.sel==='B')st=GEST.stats(g.sel);if(!st)st=GEST.stats('A')||GEST.stats('B');return{H,st}}
 function placeNear(kind,fr){const{H,st}=anchor();if(!H)return null;const tx=st?st.x:H.x,ty=st?st.y:H.y;
  for(const f of fr){const p=fxFind(H.x+(tx-H.x)*f,H.y+(ty-H.y)*f,q=>canPlaceK(q,0,kind));if(p)return p}return null}
 const FR={tower:[.7,.55,.4,.25],charger:[.5,.35,.2],depot:[.15,.3,.45]};
 function build(kind){const b=BLD[kind],H=hq();if(!H||H.dead)return;if(!canAfford(0,b.cost)){say(`合金不足：${b.n}要 ${b.cost}`,1);return}
  let p=null;if(kind==='gen'){const L=EPTS.slice().sort((a,c)=>Math.hypot(a.x-H.x,a.y-H.y)-Math.hypot(c.x-H.x,c.y-H.y));for(const e of L)if(canPlaceK(e,0,'gen')){p={x:e.x,y:e.y};break}}else p=placeNear(kind,FR[kind]);
  if(!p){say(`找不到能蓋${b.n}的位置（要在訊號範圍內、已探索${kind==='gen'?'、有空的能源點':''}）`,1);return}
  issue(0,null,{k:'build',b:kind,x:p.x,y:p.y});fxPing(p,FXCY);say(`蓋${b.n}（${b.cost} 合金）`)}
 function make(t,n){let k=0;while(k<n&&produce(t))k++;if(k)say(`生產 ${TY[t].n} ×${k}`)}
 function mine(){const Hs=drones.filter(d=>d.side===0&&!d.dead&&d.t==='H'&&d!==ctrl);if(!Hs.length){say('沒有採集機：先用「生產→採集機」',1);return}
  const{H,st}=anchor(),ref=st||H;let n=0;for(const d of Hs){if(d.task&&d.task.k==='mine'&&d.task.m!=null&&minerals[d.task.m]&&minerals[d.task.m].a>0)continue;
   let m=null,bd=1e9;for(const o of minerals){if(!(o.a>0))continue;const q=Math.hypot(o.x-ref.x,o.y-ref.y);if(q<bd){bd=q;m=o}}if(!m)break;issue(0,d.id,{k:'task',t:{k:'mine',m:minerals.indexOf(m)}});n++}
  say(n?`${n} 架採集機去採礦`:'採集機都已經在採礦了')}
 function formation(i){const K=g.sel==='all'?'A':g.sel,P=GEST.PRESET[i];g.sw[K].rec=Object.assign({},P[2]);GEST.syncSwarms();say(`${K} 群編隊：${P[0]}（${P[1]}）`)}
 function recall(){const H=hq();if(!H||H.dead)return;GEST.cast(['A','B'],'fist',{x:H.x,y:H.y+50},false);say('全軍回防：A、B 群都收攏到指揮中心')}
 const sel2=()=>g.sel==='all'?'A':g.sel;
 const MENU={
  root:{t:'指揮選單',it:[
   {n:'建造',d:'中繼塔、充電站…',sub:'build'},{n:'生產',d:'每次 ×3',sub:'make'},{n:'採礦',d:'閒的採集機去採',fn:mine},
   {n:'編隊',d:()=>`套用到 ${sel2()} 群`,sub:'form'},{n:'回防',d:'全軍收攏回家',fn:recall},{n:'關閉',d:'',fn:()=>{}}]},
  build:{t:'建造',it:[...['tower','charger','depot','gen'].map(k=>({n:BLD[k].n,d:`${BLD[k].cost} 合金`,fn:()=>build(k)})),{n:'返回',d:'',back:1},{n:'關閉',d:'',fn:()=>{}}]},
  make:{t:'生產 ×3',it:[...['A','H','L','M','C'].map(t=>({n:TY[t].n,d:`${TY[t].cost} 合金`,fn:()=>make(t,3)})),{n:'返回',d:'',back:1}]},
  form:{t:'編隊',it:[...GEST.PRESET.map((p,i)=>({n:p[0],d:p[1],fn:()=>formation(i)})),{n:'返回',d:'',back:1}]}};
 // ---- 開關、選格 ----
 function open(src,x,y){if(!g.on||R.open)return;const r1=rad();R.open=true;R.lvl='root';R.src=src;R.cx=Math.max(r1+12,Math.min(VW-r1-12,x));R.cy=Math.max(r1+12,Math.min(VH-r1-12,y));R.px=x;R.py=y;R.tx=x;R.ty=y;R.sel=-1;R.dw=0;R.fistT=0;R.noHand=0;R.openT=0;R.grace=.5;R.needRel=false;R.lock=-1;R.stT=0;R.fistNow=false}
 function close(){R.open=false;R.sel=-1;R.dw=0;R.ignoreUp=false;R.lock=-1}
 const rad=()=>Math.max(80,Math.min(120,Math.min(VW,VH)/2.7));
 // 選格：死區進出用不同半徑、相鄰格要越過邊界再 22% 才換（避免指尖抖動在兩格之間來回跳）
 function pick(){const it=MENU[R.lvl].it,n=it.length,dx=R.px-R.cx,dy=R.py-R.cy,d=Math.hypot(dx,dy),prev=R.sel;
  if(d<(prev>=0?DEAD*.7:DEAD))return -1;
  const f=((Math.atan2(dy,dx)+Math.PI/2)/(2*Math.PI))*n;
  if(prev>=0&&prev<n){const df=(((f-prev+n/2)%n)+n)%n-n/2;if(Math.abs(df)<.72)return prev}
  return Math.round(f+n*4)%n}
 function confirm(){const it=MENU[R.lvl].it[R.sel];if(!it)return;R.dw=0;
  if(it.sub){R.lvl=it.sub;R.sel=-1;R.lock=-1;R.stT=0;R.cx=Math.max(rad()+12,Math.min(VW-rad()-12,R.px));R.cy=Math.max(rad()+12,Math.min(VH-rad()-12,R.py));R.ignoreUp=R.src==='key';return}
  if(it.back){R.lvl='root';R.sel=-1;return}
  close();if(it.fn)it.fn()}
 // ---- 輸入：滑鼠＋觸控 ----
 const EKEY='KeyM';
 addEventListener('keydown',e=>{if(!g.on||e.code!==EKEY||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;if($('#menu').classList.contains('show'))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(R.open){close();return}open('key',g.M.in?g.M.x:VW/2,g.M.in?g.M.y:VH/2)},{capture:true});
 addEventListener('keyup',e=>{if(e.code!==EKEY||!R.open||R.src!=='key')return;e.stopImmediatePropagation();if(R.ignoreUp){R.ignoreUp=false;return}if(R.sel>=0)confirm();else close()},{capture:true});
 addEventListener('keydown',e=>{if(R.open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}},{capture:true});
 function ptr(e){const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 addEventListener('pointerdown',e=>{if(!R.open||R.src==='cam'||e.button>0)return;e.stopImmediatePropagation();e.preventDefault();const p=ptr(e);R.px=p.x;R.py=p.y;R.sel=pick();if(R.sel>=0)confirm();else close()},{capture:true});
 for(const ev of['mousedown','click','touchstart'])addEventListener(ev,e=>{if(R.open&&R.src!=='cam'&&e.target&&(e.target===cv||e.target.id==='gIn'||e.target.id==='ringcv')){e.stopImmediatePropagation();e.preventDefault()}},{capture:true});
 addEventListener('pointermove',e=>{if(!R.open||R.src==='cam')return;const p=ptr(e);R.px=p.x;R.py=p.y},{capture:true});
 // ---- 輸入：鏡頭。比 ３（食指＋中指＋無名指）0.35 秒叫出；食指尖指方向；握拳確認（或停 0.8 秒）；手張開或放下 0.8 秒＝關閉 ----
 function camHands(){if(R.camSrc)return R.camSrc();return g.mode==='cam'?g.cam.hands:[]}
 function isThree(h){if(h.three!=null)return h.three;const lm=h.lm;if(!lm)return false;const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),w=lm[0],e=(t,p)=>d(w,lm[t])>d(w,lm[p])*1.12;return e(8,6)&&e(12,10)&&e(16,14)&&!e(20,18)}
 function tipOf(h){if(h.tx!=null)return{x:h.tx*VW,y:h.ty*VH};const t=h.lm[8];return{x:Math.max(0,Math.min(1,.5+((1-t.x)-.5)*1.3))*VW,y:Math.max(0,Math.min(1,.5+(t.y-.5)*1.3))*VH}}
 function camTick(rd){const H=camHands(),T=H.find(isThree);
  if(!R.open){if(T){R.three+=rd;if(R.three>=HOLD_OPEN){const p=tipOf(T);R.three=0;open('cam',p.x,p.y)}}else R.three=0;return}
  if(R.src!=='cam')return;
  const fist=H.some(h=>h.shape==='fist');R.fistNow=fist;R.grace=Math.max(0,R.grace-rd);
  const pt=T||H.find(h=>h.shape==='point')||H[0];
  // 握拳時指尖會往掌心縮，指標先凍結（確認的是握拳前停穩的那一格）；其他時候做低通平滑，抖動不會跳格
  if(pt&&!fist){const p=tipOf(pt),a=1-Math.exp(-rd/.07);R.tx=p.x;R.ty=p.y;R.px+=(p.x-R.px)*a;R.py+=(p.y-R.py)*a;R.noHand=0}else if(!pt)R.noHand+=rd;else R.noHand=0;
  if(R.noHand>.8){close();return}
  // 張開手掌要穩穩 0.18 秒（約 5 個畫面）才取消，單格誤判不會關掉選單
  if(H.some(h=>h.shape==='open')&&!fist){R.openT+=rd;if(R.openT>=.18&&R.grace<=0){close();return}}else R.openT=0;
  if(fist){if(!R.needRel){R.fistT+=rd;if(R.fistT>=.2){const k=R.lock>=0?R.lock:R.sel;if(k>=0){R.fistT=0;R.sel=k;const l0=R.lvl;confirm();R.needRel=true;R.openT=0;R.lock=-1}}}}else{R.fistT=0;R.needRel=false}}
 // ---- 起手式輔助 ----
 // 握拳（收攏）保持 OPEN_HOLD 秒＝起手「收網」，比 V（圍獵）保持＝起手「絞殺」。起手後系統每 0.2 秒看一次蜂群到位了沒（ready()），到了就用目前手的位置接第二式。
 function keysOf(i){const h=g.hands[i];if(g.mode==='cam'&&g.hands[0].present&&g.hands[1].present&&!g.hands.some(x=>x.pinch))return[i?'B':'A'];return g.sel==='all'?['A','B']:[g.sel]}
 function opener(i,dt){const h=g.hands[i],o=R.ops[i];const s=h.present&&h.raw===h.shape&&(h.shape==='fist'||h.shape==='v')?h.shape:'none';
  if(s!==o.s){o.s=s;o.t=0}else if(s!=='none')o.t+=dt;
  if(R.on&&s!=='none'&&o.t>=OPEN_HOLD&&!o.arm){const c=GEST.COMBOS.find(c=>c.seq[0]===s);if(c){const ks=keysOf(i).filter(K=>GEST.stats(K));
    o.arm=ks.map(K=>({K,c,t0:time,why:'',next:0,done:false}));for(const a of o.arm)R.arms.push(a);o.t=-99}}   // -99：同一次比劃只起手一次
  if(s==='none'&&o.t<0)o.t=0}
 function armTick(){const h=g.hands.find(x=>x.present),last=R.lastP;for(const a of R.arms.slice()){const S=g.sw[a.K],prev=S.hist[S.hist.length-1];
   if(!prev||prev.s!==a.c.seq[0]||time-prev.t>a.c.win){if(!a.done&&time-a.t0>=a.c.win-.01){a.why='時間到了：'+(a.why||'沒接上');say(`${a.K} 群・起手式「${a.c.n}」${a.why}`,1)}R.arms.splice(R.arms.indexOf(a),1);continue}
   if(time<a.next)continue;a.next=time+.2;const rr=GEST.ready(a.K,a.c);a.why=rr.ok?'':rr.why;
   if(rr.ok){const p=h?toW(h.sx,h.sy):(R.lastP||{x:GEST.stats(a.K).x,y:GEST.stats(a.K).y});GEST.cast([a.K],a.c.seq[1],p,false);a.done=true;R.arms.splice(R.arms.indexOf(a),1)}}
  const h2=g.hands.find(x=>x.present);if(h2)R.lastP=toW(h2.sx,h2.sy)}
 // ---- 每個畫面 ----
 function tick(dt){if(!g.on){if(R.open)close();R.arms.length=0;return}
  const now=performance.now(),rd=R.fakeDt!=null?R.fakeDt:Math.min(.1,(now-R.last)/1000);R.last=now;ensureHud();
  if(g.mode==='cam'||R.camSrc)camTick(rd);
  if(R.open){const s=pick();if(s!==R.sel){R.sel=s;R.dw=0;R.stT=0}else{R.stT+=rd;if(s>=0&&!R.fistNow&&!MENU[R.lvl].it[s].back){R.dw+=rd;if(R.dw>=DWELL)confirm()}}
   if(!R.fistNow){if(R.sel>=0&&R.stT>=.2)R.lock=R.sel;else if(R.sel<0&&R.stT>=.3)R.lock=-1}}
  if(R.on){for(let i=0;i<2;i++)opener(i,dt)}else for(const o of R.ops)o.arm=null;
  if(R.arms.length||R.on)armTick()}
 function ensureHud(){const P=$('#gHud');if(!P||$('#gRing'))return;const d=document.createElement('div');d.id='gRing';d.className='row';
  d.innerHTML=`<button id="rgBtn" title="手勢叫出：比 ３（食指＋中指＋無名指）；滑鼠：按住 M 移動、放開確認">環形選單 (M)</button><button id="rgAs" class="${R.on?'on':''}" title="握拳或比 V 保持 0.7 秒＝起手式，系統接上整套組合技">起手式輔助：${R.on?'開':'關'}</button>`;
  const a=$('#gSel');if(a&&a.parentNode===P)a.after(d);else P.appendChild(d);
  $('#rgBtn').addEventListener('click',e=>{e.stopPropagation();R.open?close():open('btn',VW/2,VH/2)});
  $('#rgAs').addEventListener('click',e=>{e.stopPropagation();setOn(!R.on)})}
 function setOn(v){R.on=v;try{localStorage.setItem('drone.opener',v?'1':'0')}catch(e){}const b=$('#rgAs');if(b){b.classList.toggle('on',v);b.textContent='起手式輔助：'+(v?'開':'關')}}
 // ---- 畫面 ----
 function canvas(){let c=$('#ringcv');if(!c){if(typeof stage==='undefined')return null;c=document.createElement('canvas');c.id='ringcv';stage.appendChild(c)}
  const k=DPR;if(c.width!==Math.round(VW*k)||c.height!==Math.round(VH*k)){c.width=Math.round(VW*k);c.height=Math.round(VH*k)}return c}
 function draw(){const c=canvas();if(!c)return;const x=c.getContext('2d'),k=DPR;x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,VW,VH);if(!g.on)return;x.textBaseline='middle';x.textAlign='center';
  // 起手式：手上的蓄力圈、等待中的提示
  for(let i=0;i<2;i++){const h=g.hands[i],o=R.ops[i];if(!R.on||!h.present||o.s==='none'||o.t<0||R.open)continue;
   x.strokeStyle='#ffd36a';x.lineWidth=4;x.beginPath();x.arc(h.sx,h.sy,26,-Math.PI/2,-Math.PI/2+Math.min(1,o.t/OPEN_HOLD)*Math.PI*2);x.stroke()}
  x.font='700 13px "Noto Sans TC",sans-serif';
  for(const a of R.arms){const st=GEST.stats(a.K);if(!st)continue;const s=toScr(st.x,st.y);if(!s)continue;const t=`起手式「${a.c.n}」${a.why?'：'+a.why:'：準備接第二式…'}`,w=x.measureText(t).width+14;
   x.fillStyle='rgba(60,40,0,.88)';x.fillRect(s.x-w/2,s.y-(st.rms*1.4+14)*scale(st.x,st.y)-28,w,20);x.fillStyle='#ffd36a';x.fillText(t,s.x,s.y-(st.rms*1.4+14)*scale(st.x,st.y)-18)}
  if(!R.open)return;
  const M=MENU[R.lvl],it=M.it,n=it.length,r1=rad(),da=2*Math.PI/n;
  x.fillStyle='rgba(2,8,14,.38)';x.fillRect(0,0,VW,VH);
  for(let i=0;i<n;i++){const am=-Math.PI/2+i*da,a0=am-da/2+.02,a1=am+da/2-.02,on=i===R.sel;
   x.beginPath();x.arc(R.cx,R.cy,r1,a0,a1);x.arc(R.cx,R.cy,R0,a1,a0,true);x.closePath();x.fillStyle=on?'rgba(57,230,255,.42)':'rgba(5,16,26,.86)';x.fill();x.strokeStyle=on?'#9af3ff':'rgba(57,230,255,.5)';x.lineWidth=on?2.5:1;x.stroke();
   const rm=(R0+r1)/2,lx=R.cx+Math.cos(am)*rm,ly=R.cy+Math.sin(am)*rm,d=typeof it[i].d==='function'?it[i].d():it[i].d;
   x.fillStyle=on?'#fff':'#cfeaf3';x.font=`700 ${n>6?13:15}px "Noto Sans TC",sans-serif`;x.fillText(it[i].n+(it[i].sub?' ›':''),lx,ly-(d?7:0));
   if(d){x.font='11px "Noto Sans TC",sans-serif';x.fillStyle=on?'#dff':'#86a9b6';x.fillText(d,lx,ly+9)}
   if(on&&R.dw>0&&!it[i].back){x.strokeStyle='#7fe0a0';x.lineWidth=4;x.beginPath();x.arc(R.cx,R.cy,r1+6,a0,a0+(a1-a0)*Math.min(1,R.dw/DWELL));x.stroke()}}
  x.beginPath();x.arc(R.cx,R.cy,R0-6,0,7);x.fillStyle='rgba(3,12,20,.9)';x.fill();x.strokeStyle=COLR;x.lineWidth=1.5;x.stroke();x.fillStyle=COLR;x.font='700 13px "Noto Sans TC",sans-serif';x.fillText(M.t,R.cx,R.cy-(R.src==='cam'?0:0));
  // 指標：從圓心拉到手指
  x.strokeStyle='#f3eddc';x.lineWidth=2;x.setLineDash([3,4]);x.beginPath();x.moveTo(R.cx,R.cy);x.lineTo(R.px,R.py);x.stroke();x.setLineDash([]);x.fillStyle='#f3eddc';x.beginPath();x.arc(R.px,R.py,6,0,7);x.fill();
  const hint=R.src==='cam'?'手指指向格子・握拳確認・停 0.8 秒也會確認・手張開＝取消':R.src==='key'?'移動滑鼠選格，放開 M 確認（有 › 的進下一層）・Esc 取消':'點一格確認・停 0.8 秒也會確認・Esc 取消';
  x.font='12px "Noto Sans TC",sans-serif';const w=x.measureText(hint).width+16;x.fillStyle='rgba(3,12,20,.85)';x.fillRect(R.cx-w/2,R.cy+r1+16,w,20);x.fillStyle='#9cc7d6';x.fillText(hint,R.cx,R.cy+r1+26)}
 // 掛進原本每個畫面的 tick／draw（不動 GEST 內部）
 {const t0=GEST.tick,d0=GEST.draw;GEST.tick=function(dt){t0(dt);tick(dt)};GEST.draw=function(){d0();draw()}}

// ---- 鏡頭測試加 5 步（v0.49）：比３叫出、往一個方向移動（選格）、握拳確認、張開取消、起手式蓄力。插在「放下」前面 ----
{const T=GEST.TSTEPS,th=H=>H.find(isThree);let anc=null,seen=0;
 const mv=H=>{const h=th(H),now=performance.now();if(!h||now-seen>400){anc=null}seen=now;if(!h)return false;const p=tipOf(h);if(!anc)anc={x:p.x,y:p.y};return Math.hypot(p.x-anc.x,p.y-anc.y)>Math.min(VW,VH)*.1};
 T.splice(T.length-1,0,
  {k:'three',n:'比「３」叫出選單',d:'伸出食指、中指、無名指，拇指和小指收起來，手掌朝向鏡頭，保持不動。',ok:H=>!!th(H),need:.6,act:'環形選單：遊戲裡浮出一圈選單（建造、生產、採礦、編隊、回防）'},
  {k:'aim',n:'比著「３」往一個方向移動',d:'繼續比３，手往上、下、左、右任一方向移動一段（約半個手掌寬）。',ok:mv,need:.3,act:'選格：指尖往哪邊，那一格就亮起來'},
  {k:'rfist',n:'握拳確認選單',d:'在選單裡握拳（現在只要握拳就算）。',ok:H=>H.some(h=>h.shape==='fist'),act:'確認：執行亮起來的那一格，有 › 的進下一層'},
  {k:'ropen',n:'張開手掌取消選單',d:'五指全部張開。',ok:H=>H.some(h=>h.shape==='open'),act:'取消：選單關閉'},
  {k:'opener',n:'起手式：握拳不放',d:'握拳並保持約 1 秒，遊戲裡手上會跑一圈黃色蓄力。',ok:H=>H.some(h=>h.shape==='fist'),need:1,act:'起手式：握拳 0.7 秒後，蜂群自己等收緊再接上收網，你只管手往哪指'})}
 return{isThree,tipOf,R,MENU,open,close,pick,confirm,tick,draw,setOn,build,make,mine,formation,recall,camTick,opener,armTick}})();

window.RING=RING;
