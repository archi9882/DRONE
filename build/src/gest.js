// ======== v0.41 手勢層：手印施放群體戰術（w.tactic 同一條任務路徑）、遠端觸控分群、組合技 ========
// 原則：手勢層只在畫面這一端，送出的都是一般的 'task' 指令（進指令佇列、跟滑鼠下的命令一樣），模擬本身照舊。
// 新增兩種戰術：收攏 gather（緊密球形、集火、不追）與收網 pincer（組合技：兩翼包抄）。
const TAC_GSP=9;   // 收攏時每架機的間距（球形螺旋排列）
TACS.gather={n:'收攏',d:'緊密球形編隊守在目標點（或貼住指定的敵機），射程內一起集火同一架敵機；不追出去',
 run(d,t,G,dt){const P=tacAnchor(G)||{x:G.cx,y:G.cy},r=wRange(d),n=G.mem.length,i=Math.max(0,G.mem.indexOf(d));
  const E=P.o&&!P.o.kind&&!P.o.dead?P.o:null;let sx,sy;
  if(E){const a=st0(G,E)+2*Math.PI*i/n,R=Math.max(16,r*.7);sx=E.x+Math.cos(a)*R;sy=E.y+Math.sin(a)*R;d.focus=E}   // 絞殺：從四面八方一起貼上去
  else{const a=i*2.39996,R=TAC_GSP*Math.sqrt(i+.5);sx=P.x+Math.cos(a)*R;sy=P.y+Math.sin(a)*R;
   const e=tacFoe(G,G.cx,G.cy,r+50,d);if(e&&Math.hypot(e.x-d.x,e.y-d.y)<=r)d.focus=e;if(!e&&!P.o)tacRest(d,sx,sy)}
  if(Math.hypot(sx-d.x,sy-d.y)>3)seek(d,sx,sy,dt);else brake(d,dt)}};
function st0(G,E){const st=G.st;if(st.gk!==E.id){st.gk=E.id;st.ga=Math.atan2(G.cy-E.y,G.cx-E.x)}return st.ga}
TACS.pincer={n:'收網',d:'組合技（握拳→比 V）：收緊的蜂群分成兩翼，從左右兩側繞到獵物背後再一起集火；起手越緊，兩翼越整齊',
 run(d,t,G,dt){const P=tacAnchor(G),st=G.st,r=wRange(d);
  let C=P&&P.o&&!P.o.kind?P.o:null;if(!C)C=tacPrey(G,d);if(!C&&P&&P.o)C=P.o;
  if(!C){const A=P||{x:G.cx,y:G.cy};tacBoid(d,A.x,A.y,1,dt);return}
  const id=(C.kind?'b':'u')+C.id;if(st.pk!==id){st.pk=id;st.t0=time;st.a0=Math.atan2(G.cy-C.y,G.cx-C.x);st.R=Math.max(r*1.2,Math.min(170,Math.hypot(G.cx-C.x,G.cy-C.y)))}
  const rk=tacRank(G,C,st.a0),n=G.mem.length,i=rk.get(d)??0,h=n/2,side=i<h?-1:1,j=i<h?i:i-h,m=Math.max(1,i<h?h:n-h),
   p=Math.min(1,(time-st.t0)/2.4),q=Math.hypot(C.x-d.x,C.y-d.y);
  if(q<=r)d.focus=C;
  if(p>=1){d.focus=C;if(q>r*.8+(C.kind?14:0))seek(d,C.x,C.y,dt);else brake(d,dt);return}   // 兩翼合上：一起集火
  const a=st.a0+side*(p*Math.PI*.85+(j/m-.5)*.5),R=st.R*(1-p)+Math.max(30,r*.85)*p;
  seek(d,C.x+Math.cos(a)*R,C.y+Math.sin(a)*R,dt)}};
TACO.push(['gather','收攏'],['pincer','收網']);

const GEST=(()=>{
 const SIGN={point:{n:'食指指向',tn:'單指拖曳',t:'前進',tac:'flock'},fist:{n:'握拳',tn:'兩指捏合',t:'收攏',tac:'gather'},open:{n:'張開手掌',tn:'兩指撐開',t:'散開',tac:'evade'},v:{n:'比 V',tn:'單指畫圈',t:'圍獵',tac:'encircle'}};
 const COMBOS=[
  {id:'net',n:'收網',seq:['fist','v'],win:6,d:'握拳收緊後比 V：分兩翼包抄獵物',need:'compact'},
  {id:'garrote',n:'絞殺',seq:['v','fist'],win:6,d:'圍住之後握拳：從四面一起貼上去',need:'ring'}];
 const COL={A:'#39e6ff',B:'#c3a6ff'},HOLD=.25,PINCH_HOLD=.12,LAT0=.12,LATH=.08;
 const G={on:false,mode:'mouse',sel:'all',sw:{A:mkSw('A'),B:mkSw('B')},q:new Map(),hands:[mkHand(0),mkHand(1)],fx:[],cap:20,lastT:0,
  M:{x:0,y:0,in:false,key:null,down:null},T:{pts:new Map(),path:[],circle:false,two:null,shape:'none',sx:0,sy:0,d0:1,m0:null,cam0:null,started:null},
  cam:{lmk:null,vid:null,last:-1,hands:[],err:''},log:[]};
 function mkSw(k){return{k,ids:new Set(),tac:null,spec:null,x:null,y:null,hist:[],flash:0,label:'',rec:{A:-1,L:0,M:0,S:0,C:0,H:0},esc:new Map()}}
 function mkHand(i){return{i,present:false,raw:'none',cand:'none',candT:0,shape:'none',sx:0,sy:0,lost:9,grab:null,cabG:null,pinch:false,pinchT:0,lastIss:0,lx:null,ly:null}}
 const owns=id=>G.sw.A.ids.has(id)||G.sw.B.ids.has(id);
 const swOf=id=>G.sw.A.ids.has(id)?'A':G.sw.B.ids.has(id)?'B':null;
 const allOf=K=>[...G.sw[K].ids].map(unitById).filter(d=>d&&!d.dead);
 const members=K=>allOf(K).filter(d=>d.t==='A');   // 手印戰術只給攻擊機；其他機種是隨行（v0.48）
 // ---- 分群（v0.48 混編）：每群有一份配方（每種機要幾架）。攻擊機「均分」＝沒被固定數量的攻擊機平均分到均分的群；
 //      其他機種照配方從還沒編隊的機裡挑（先挑閒著的），多的放回去給演算法用。手動把選取的機編進來也會改配方。
 const TYO=['A','L','M','S','C','H'],TYN={A:'攻擊',L:'中繼',M:'測繪',S:'噴灑',C:'回收',H:'採集'};
 const isIdle=d=>!d.task||d.task.k==='park'||d.task.k==='move'&&!d.moving;
 function release(K,d){G.sw[K].ids.delete(d.id);G.sw[K].esc.delete(d.id);G.q.delete(d.id);const h=SD[0].hq;if(h&&!h.dead)issue(0,d.id,{k:'task',t:{k:'move',x:Math.round(h.x+(d.id%7-3)*12),y:Math.round(h.y+40)}})}
 function syncSwarms(){for(const K of'AB'){const S=G.sw[K];for(const id of[...S.ids]){const d=unitById(id);if(!d||d.dead||d.side!==0){S.ids.delete(id);S.esc.delete(id)}}}
  const H=SD[0].hq,far=(a,b)=>H?Math.hypot(b.x-H.x,b.y-H.y)-Math.hypot(a.x-H.x,a.y-H.y):0;
  for(const K of'AB'){const S=G.sw[K];for(const t of TYO){const want=S.rec[t];if(want<0)continue;const L=allOf(K).filter(d=>d.t===t);
    if(L.length>want){L.sort(far).reverse();for(const d of L.slice(0,L.length-want))release(K,d)}}}
  const free=drones.filter(d=>d.side===0&&!d.dead&&d!==ctrl&&!owns(d.id)&&(d.t!=='A'||wRange(d)));
  // 固定數量先補
  for(const K of'AB'){const S=G.sw[K];for(const t of TYO){const want=S.rec[t];if(want<=0)continue;let have=allOf(K).filter(d=>d.t===t).length;if(have>=want)continue;
    const C=free.filter(d=>d.t===t&&!owns(d.id)).sort((a,b)=>(isIdle(b)?1:0)-(isIdle(a)?1:0));for(const d of C){if(have>=want)break;S.ids.add(d.id);have++;if(t==='A'&&S.spec)send(d,S.spec)}}}
  // 剩下的攻擊機平均分給「均分」的群
  const auto=[...'AB'].filter(K=>G.sw[K].rec.A<0);if(auto.length)for(const d of free){if(d.t!=='A'||owns(d.id))continue;const K=auto.reduce((a,b)=>members(a).length<=members(b).length?a:b);G.sw[K].ids.add(d.id);if(G.sw[K].spec)send(d,G.sw[K].spec)}}
 // 選取的機手動編進一群（配方跟著改，不會被下一輪同步踢掉）
 function enlist(K,L){const O=K==='A'?'B':'A',S=G.sw[K];let n=0;for(const d of L){if(!d||d.dead||d.side!==0||d.t==='A'&&!wRange(d))continue;if(G.sw[O].ids.has(d.id)){G.sw[O].ids.delete(d.id);G.sw[O].esc.delete(d.id);if(G.sw[O].rec[d.t]>0)G.sw[O].rec[d.t]--}
   if(!S.ids.has(d.id)){S.ids.add(d.id);n++;if(d.t==='A'&&S.spec)send(d,S.spec)}}
  for(const t of TYO){const c=allOf(K).filter(d=>d.t===t).length;if(t==='A'&&S.rec.A<0)continue;S.rec[t]=Math.max(S.rec[t],c)}
  fx(n?`${n} 架編進 ${K} 群`:'選取的機已經在這群（或不能編隊）',K,COL[K]);select(K);return n}
 // 隨行機（v0.48）：中繼機在指揮中心和主體之間排成一條鏈（訊號跳數少＝手印延遲短）、測繪機飛在主體前面開視野、
 //   回收機撿主體附近的殘骸、採集機挖主體附近的礦（前進採礦）、其他機跟在主體後面。每 0.5 秒看一次，目標變了才重送。
 function escTick(){const H=SD[0].hq;if(!H||H.dead)return;
  for(const K of'AB'){const S=G.sw[K],E=allOf(K).filter(d=>d.t!=='A');if(!E.length)continue;const st=stats(K);
   const cx=st?st.x:S.x!=null?S.x:H.x,cy=st?st.y:S.y!=null?S.y:H.y,tx=S.x!=null?S.x:cx,ty=S.y!=null?S.y:cy;
   let dx=tx-cx,dy=ty-cy,dl=Math.hypot(dx,dy);if(dl<20){dx=cx-H.x;dy=cy-H.y;dl=Math.hypot(dx,dy)}if(dl<1){dx=1;dy=0;dl=1}dx/=dl;dy/=dl;
   const Ls=E.filter(d=>d.t==='L'),foe=foeNear(cx,cy,220);
   E.forEach((d,i)=>{let sp=null;const back=(r)=>({k:'move',x:Math.round(cx-dx*r+(-dy)*((i%5)-2)*14),y:Math.round(cy-dy*r+dx*((i%5)-2)*14)});
    if(d.jamR&&foe)sp={k:'jam',x:Math.round(cx),y:Math.round(cy)};
    else if(d.t==='L'){const f=(Ls.indexOf(d)+1)/(Ls.length+1);sp={k:'move',x:Math.round(H.x+(cx-H.x)*f),y:Math.round(H.y+(cy-H.y)*f)}}
    else if(d.t==='M')sp={k:'move',x:Math.round(cx+dx*110+(-dy)*((i%3)-1)*40),y:Math.round(cy+dy*110+dx*((i%3)-1)*40)};
    else if(d.t==='C'){let w=null,bd=220;for(const o of wrecks){if(o.side===1)continue;if(o.claim&&o.claim!==d.id)continue;const q=Math.hypot(o.x-cx,o.y-cy);if(q<bd){bd=q;w=o}}sp=w?{k:'rec',w:w.id}:back(50)}
    else if(d.t==='H'){if(d.task&&d.task.k==='mine'&&d.task.m&&d.task.m.a>0&&Math.hypot(d.task.m.x-cx,d.task.m.y-cy)<300)return;let m=null,bd=260;for(const o of minerals){if(!(o.a>0))continue;const q=Math.hypot(o.x-cx,o.y-cy);if(q<bd){bd=q;m=o}}sp=m?{k:'mine',m:minerals.indexOf(m)}:back(60)}
    else sp=back(45);
    const last=S.esc.get(d.id),cur=d.task;
    if(last&&last.k===sp.k&&(sp.k==='move'||sp.k==='jam'?Math.hypot(last.x-sp.x,last.y-sp.y)<28:sp.k==='rec'?last.w===sp.w:last.m===sp.m)&&cur)return;
    S.esc.set(d.id,sp);send(d,sp)})}}
 // 群的位置用中位數，光圈只畫主體（掉隊、回去充電、剛出廠的機另外算）
 function stats(K){const L=members(K);if(!L.length)return null;const md=a=>{const b=a.slice().sort((p,q)=>p-q),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
  const mx=md(L.map(d=>d.x)),my=md(L.map(d=>d.y)),dd=L.map(d=>Math.hypot(d.x-mx,d.y-my)),cut=Math.max(90,md(dd)*2.5),C=L.filter((d,i)=>dd[i]<=cut);
  let x=0,y=0;for(const d of C){x+=d.x;y+=d.y}x/=C.length;y/=C.length;let s=0;for(const d of C)s+=(d.x-x)**2+(d.y-y)**2;return{n:L.length,core:C.length,x,y,rms:Math.sqrt(s/C.length),L,C}}
 // ---- 送出：每架機收到命令要 0.12 秒＋每跳中繼 0.08 秒（失聯的機由 v0.40 照舊預約，連上才送達） ----
 function lat(d){const h=unitHops(d);return h>=99?0:LAT0+LATH*Math.min(12,h)}
 function send(d,spec){G.q.set(d.id,{due:time+lat(d),spec})}
 function flush(){for(const[id,o]of G.q){if(o.due>time)continue;G.q.delete(id);const d=unitById(id);if(d&&!d.dead)issue(0,id,{k:'task',t:Object.assign({},o.spec)})}}
 // ---- 施放 ----
 const foeNear=(x,y,R)=>{let b=null,bd=R*R;for(const o of drones){if(o.side===0||o.dead||!seen(o,0))continue;const q=(o.x-x)**2+(o.y-y)**2;if(q<bd){bd=q;b=o}}return b};
 function specFor(K,sign,p){const g=`手勢${K}·`,T=SIGN[sign].tac;
  if(T==='encircle'){const e=foeNear(p.x,p.y,170);return e?{k:'tactic',tac:T,g:g+T,u:e.id}:{k:'tactic',tac:T,g:g+T,x:Math.round(p.x),y:Math.round(p.y)}}
  return{k:'tactic',tac:T,g:g+T,x:Math.round(p.x),y:Math.round(p.y)}}
 // 組合技的前置條件看蜂群「現在真的」是什麼樣子：收到上一個命令的比例、陣形
 function ready(K,c){const st=stats(K);if(!st)return{ok:false,why:'這群沒有機'};const prev=G.sw[K].spec&&G.sw[K].spec.tac,got=st.C.filter(d=>d.task&&d.task.k==='tactic'&&d.task.tac===prev).length/st.n;
  if(got<.6)return{ok:false,why:`只有 ${Math.round(got*100)}% 的機在主體裡、而且收到上一個命令（訊號延遲、失聯或掉隊）`};
  if(c.need==='compact'){const thr=TAC_GSP*Math.sqrt(st.n/2)*1.35+8;return st.rms<=thr?{ok:true}:{ok:false,why:`還沒收緊（散佈 ${Math.round(st.rms)}，要 ≤ ${Math.round(thr)}）`}}
  if(c.need==='ring'){const e=preyOf(K);if(!e)return{ok:false,why:'還沒圍住任何敵機'};
   const A=st.C.map(d=>Math.atan2(d.y-e.y,d.x-e.x)).sort((a,b)=>a-b);let gap=0;for(let i=0;i<A.length;i++){const nx=i+1<A.length?A[i+1]:A[0]+2*Math.PI;gap=Math.max(gap,nx-A[i])}
   const cov=360-gap*180/Math.PI;return cov>=160?{ok:true,e}:{ok:false,why:`圍得不夠（只圍住 ${Math.round(cov)}°，要 160°）`}}
  return{ok:true}}
 // 這群現在咬著的獵物：命令指定的敵機，或戰術自己挑的（圍獵 st.prey、收網 st.pk）
 function preyOf(K){const S=G.sw[K];if(!S.spec)return null;const ok=e=>e&&!e.dead&&e.side!==0?e:null;let e=S.spec.u!=null?ok(unitById(S.spec.u)):null;if(!e){const st=SD[0].tac&&SD[0].tac.get(S.spec.g),k=st&&(st.prey||st.pk);if(k&&k[0]==='u')e=ok(unitById(+k.slice(1)))}return e}
 function cast(keys,sign,p,live){if(!live){G.log.push(keys.join('')+':'+sign+'@'+time.toFixed(1));if(G.log.length>20)G.log.shift()}for(const K of keys){const S=G.sw[K];if(!S.ids.size&&!live){fx(`${K} 群還沒有攻擊機`,K,'#ff9d7a');continue}
   let spec=specFor(K,sign,p),label=SIGN[sign].t;
   if(!live){const prev=S.hist[S.hist.length-1];
    for(const c of COMBOS){if(!prev||prev.s!==c.seq[0]||sign!==c.seq[1]||time-prev.t>c.win)continue;const R=ready(K,c);
     if(R.ok){label=c.n;if(c.id==='net'){spec={k:'tactic',tac:'pincer',g:`手勢${K}·收網`};const e=spec&&foeNear(p.x,p.y,220);if(e)spec.u=e.id;else{spec.x=Math.round(p.x);spec.y=Math.round(p.y)}}
      else if(c.id==='garrote'){spec={k:'tactic',tac:'gather',g:`手勢${K}·絞殺`,u:R.e.id}}fx(`${K} 群・組合技「${c.n}」`,K,COL[K],1)}
     else fx(`${K} 群・「${c.n}」沒接上：${R.why}`,K,'#ff9d7a')}
    S.hist.push({s:sign,t:time});if(S.hist.length>6)S.hist.shift();S.flash=1}
   S.tac=spec.tac;S.spec=spec;S.label=label;S.x=p.x;S.y=p.y;for(const d of members(K))send(d,spec)}}
 // 按住手印移動＝持續引導：只更新目標點（不算新的一招，不進組合技紀錄）
 function steer(keys,p){for(const K of keys){const S=G.sw[K];if(!S.spec||S.spec.u!=null&&S.tac!=='encircle')continue;if(S.x!=null&&Math.hypot(p.x-S.x,p.y-S.y)<22)continue;
  const sp=Object.assign({},S.spec);if(S.tac==='encircle'){const e=foeNear(p.x,p.y,170);delete sp.x;delete sp.y;delete sp.u;if(e)sp.u=e.id;else{sp.x=Math.round(p.x);sp.y=Math.round(p.y)}}else if(sp.u==null){sp.x=Math.round(p.x);sp.y=Math.round(p.y)}
  S.spec=sp;S.x=p.x;S.y=p.y;for(const d of members(K))send(d,sp)}}
 // 拖曳一群＝只換地點、不換戰術（沒有戰術時用前進）
 function drag(K,p){const S=G.sw[K];if(!S.spec){cast([K],'point',p,false);return}steer([K],p)}
 const fx=(t,K,c,big)=>{G.fx.push({t,c:c||'#fff',until:performance.now()+(big?2600:2200),big:!!big});if(G.fx.length>3)G.fx.shift()};
 const keysFor=h=>h&&h.grabK?[h.grabK]:G.sel==='all'?['A','B']:[G.sel];
 // ---- 螢幕 ⇄ 世界 ----
 const toScr=(x,y)=>{if(R3.on){try{return S3(x,y,r3Ground(x,y))}catch(e){return null}}return toS(x,y)};
 function scale(x,y){if(!R3.on)return cam.z;try{return pxScale(x,y,r3Ground(x,y))||1}catch(e){return 1}}
 function hitSwarm(sx,sy){let best=null,bd=1e9;for(const K of'AB'){const st=stats(K);if(!st)continue;const s=toScr(st.x,st.y);if(!s)continue;const R=Math.max(34,(st.rms*1.4+14)*scale(st.x,st.y)+14),q=Math.hypot(s.x-sx,s.y-sy);if(q<R&&q<bd){bd=q;best=K}}return best}
 function select(K,why){G.sel=K;if(K!=='all')G.sw[K].flash=1;hud()}
 // ---- 每個畫面更新 ----
 function tick(dt){if(!G.on)return;syncSwarms();G.escT=(G.escT||0)+dt;if(G.escT>.5){G.escT=0;escTick()}flush();
  if(G.mode==='cam')camTick(dt);else if(G.mode==='mouse')mouseTick(dt);else touchTick(dt);
  for(const K of'AB')G.sw[K].flash=Math.max(0,G.sw[K].flash-dt*1.5);
  G.lastT+=dt;if(G.lastT>.25){G.lastT=0;hud()}}
 // 手印要保持 HOLD 秒才算（鏡頭）；滑鼠、觸控是明確的輸入，立刻生效
 function feedHand(h,inp,dt,keys,instant){if(!inp){if(h.present&&h.grabK){h.grabK=null}if(h.cabG){if(h.pinch)linkTo(h.cabG,h.sx,h.sy);h.cabG=null}h.present=false;h.lost+=dt;h.shape='none';h.cand='none';h.pinch=false;h.pinchT=0;return}
  h.present=true;h.lost=0;const k=G.mode==='cam'?1-Math.pow(.0005,dt):1;h.sx=h.lx==null?inp.sx:h.sx+(inp.sx-h.sx)*k;h.sy=h.ly==null?inp.sy:h.sy+(inp.sy-h.sy)*k;h.lx=h.sx;h.ly=h.sy;h.raw=inp.shape;
  const p=toW(h.sx,h.sy);
  // 捏合＝抓取（遠端觸控）
  if(inp.shape==='pinch'){h.pinchT+=dt;h.cand='none';h.candT=0;h.shape='none';
   if(!h.pinch&&(instant||h.pinchT>=PINCH_HOLD)){h.pinch=true;const K=hitSwarm(h.sx,h.sy);if(K){h.grabK=K;select(K)}else{h.grabK=null;const g=genAt(h.sx,h.sy);if(g)h.cabG=g;else select('all')}}
   if(h.pinch&&h.grabK&&performance.now()-h.lastIss>300){const S=stats(h.grabK);if(S&&Math.hypot(p.x-S.x,p.y-S.y)>30){h.lastIss=performance.now();drag(h.grabK,p)}}
   return}
  if(h.pinch){h.pinch=false;h.pinchT=0;h.grabK=null;if(h.cabG){linkTo(h.cabG,h.sx,h.sy);h.cabG=null}}
  if(instant){if(inp.shape!==h.shape){h.shape=inp.shape;if(h.shape!=='none')cast(keys,h.shape,p,false)}h.cand=h.shape;h.candT=HOLD}
  else{if(inp.shape!==h.cand){h.cand=inp.shape;h.candT=0}else h.candT+=dt;if(h.cand!=='none'&&h.candT>=HOLD&&h.shape!==h.cand){h.shape=h.cand;cast(keys,h.shape,p,false)}if(h.cand==='none')h.shape='none'}
  if(h.shape!=='none'&&h.raw===h.shape&&performance.now()-h.lastIss>350){h.lastIss=performance.now();steer(keys,p)}}
 // ---- 滑鼠＋鍵盤（沒有鏡頭時）：按住 1～4＝舉起手印、移動滑鼠＝引導、放開＝手放下；在一群上按住左鍵＝捏住拖曳 ----
 function mouseTick(dt){const M=G.M,h=G.hands[0];if(!M.in&&!M.down&&!M.key){feedHand(h,null,dt,keysFor(null));return}
  const shape=M.down?'pinch':M.key||'none';feedHand(h,{sx:M.x,sy:M.y,shape},dt,keysFor(h.grabK?h:null),true);G.hands[1].present=false}
 const KEYS={Digit1:'point',Digit2:'fist',Digit3:'open',Digit4:'v'};
 addEventListener('keydown',e=>{if(!G.on||G.mode==='touch')return;if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable)return;if($('#menu').classList.contains('show'))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;   // Ctrl／Alt＋數字仍是存編隊
  if(KEYS[e.code]&&G.mode==='mouse'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)G.M.key=KEYS[e.code];return}
  if(e.code==='Digit0'||e.code==='Backquote'){e.preventDefault();e.stopImmediatePropagation();G.M.key=null;return}
  if(e.code==='Tab'){e.preventDefault();e.stopImmediatePropagation();select(G.sel==='all'?'A':G.sel==='A'?'B':'all');return}},{capture:true});
 addEventListener('keyup',e=>{if(!G.on)return;if(KEYS[e.code]&&G.M.key===KEYS[e.code])G.M.key=null},{capture:true});
 addEventListener('blur',()=>{G.M.key=null;G.M.down=null});
 stage.addEventListener('mousemove',e=>{const l=local(e);G.M.x=l.sx;G.M.y=l.sy;G.M.in=l.sx>=0&&l.sy>=0&&l.sx<=VW&&l.sy<=VH},{capture:true});
 stage.addEventListener('mouseleave',()=>{G.M.in=false});
 stage.addEventListener('mousedown',e=>{if(!G.on||CAB.on||G.mode!=='mouse'||e.button!==0||e.target!==cv)return;const l=local(e),K=hitSwarm(l.sx,l.sy)||(genAt(l.sx,l.sy)?'gen':null);if(!K)return;e.stopImmediatePropagation();e.preventDefault();G.M.down=K;G.M.x=l.sx;G.M.y=l.sy},{capture:true});
 addEventListener('mouseup',e=>{if(e.button===0&&G.M.down){G.M.down=null}},{capture:true});
 // ---- 觸控：手指先按在哪一群上就指揮哪一群（不用切換鈕）；之後的手勢同 v0.40 原型 ----
 function tPos(e){const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 function tDown(e){if(!G.on||G.mode!=='touch')return;e.preventDefault();e.stopPropagation();try{e.target.setPointerCapture(e.pointerId)}catch(x){}const T=G.T,p=tPos(e);T.pts.set(e.pointerId,{x:p.x,y:p.y,x0:p.x,y0:p.y});
  if(T.pts.size===1){T.sx=p.x;T.sy=p.y;const K=hitSwarm(p.x,p.y);T.cabG=null;if(K){select(K);T.started=K}else{T.started=null;const g=genAt(p.x,p.y);if(g)T.cabG=g}T.path=[{x:p.x,y:p.y,t:performance.now()}];T.circle=false;T.two=null;T.shape='none';T.sx=p.x;T.sy=p.y;T.hold=false}
  else if(T.pts.size===2){const[a,b]=[...T.pts.values()];T.d0=Math.hypot(a.x-b.x,a.y-b.y)||1;T.m0={x:(a.x+b.x)/2,y:(a.y+b.y)/2};T.cam0={x:cam.tx,y:cam.ty};T.two=null;T.shape='none';T.hold=true}}
 function tMove(e){const T=G.T;if(!G.on||G.mode!=='touch'||!T.pts.has(e.pointerId))return;e.preventDefault();e.stopPropagation();const p=T.pts.get(e.pointerId),q=tPos(e);p.x=q.x;p.y=q.y;
  if(T.pts.size===1&&T.cabG){T.sx=p.x;T.sy=p.y;return}
  if(T.pts.size===1&&!T.hold){const now=performance.now();T.path.push({x:p.x,y:p.y,t:now});while(T.path.length&&now-T.path[0].t>1400)T.path.shift();if(T.circle)return;
   const c=isCircle(T.path);if(c){T.circle=true;T.shape='v';T.sx=c.x;T.sy=c.y;return}
   if(Math.hypot(p.x-p.x0,p.y-p.y0)>8){T.shape='point';T.sx=p.x;T.sy=p.y}}
  else if(T.pts.size>=2){const[a,b]=[...T.pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2},r=d/T.d0,mv=Math.hypot(m.x-T.m0.x,m.y-T.m0.y);
   if(!T.two){if(mv>26&&Math.abs(d-T.d0)<T.d0*.15+12)T.two='pan';else if(Math.abs(r-1)>.15)T.two='pinch'}
   if(T.two==='pan'){const s=scale(cam.x,cam.y);cam.tx=Math.max(0,Math.min(W,T.cam0.x-(m.x-T.m0.x)/s));cam.ty=Math.max(0,Math.min(H,T.cam0.y-(m.y-T.m0.y)/s));T.shape='none'}   // 兩指一起平移＝移動鏡頭（高度手勢延後）
   else if(T.two==='pinch'){if(r<.9)T.shape='fist';else if(r>1.1)T.shape='open';T.sx=m.x;T.sy=m.y}}}
 function tUp(e){const T=G.T;if(!G.on||G.mode!=='touch'||!T.pts.has(e.pointerId))return;e.stopPropagation();T.pts.delete(e.pointerId);if(T.cabG){if(!T.pts.size)linkTo(T.cabG,T.sx,T.sy);T.cabG=null}if(!T.pts.size){T.shape='none';T.path=[];T.circle=false;T.two=null;T.hold=false}}
 function isCircle(path){if(path.length<12)return null;let len=0;for(let i=1;i<path.length;i++)len+=Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y);if(len<140)return null;
  const cx=path.reduce((s,q)=>s+q.x,0)/path.length,cy=path.reduce((s,q)=>s+q.y,0)/path.length,rs=path.map(q=>Math.hypot(q.x-cx,q.y-cy)),R=rs.reduce((s,v)=>s+v,0)/rs.length;if(R<22)return null;
  const sd=Math.sqrt(rs.reduce((s,v)=>s+(v-R)**2,0)/rs.length);if(sd/R>.38)return null;let sw=0;
  for(let i=1;i<path.length;i++){let da=Math.atan2(path[i].y-cy,path[i].x-cx)-Math.atan2(path[i-1].y-cy,path[i-1].x-cx);if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;sw+=da}
  return Math.abs(sw)>5.2?{x:cx,y:cy,r:R}:null}
 function touchTick(dt){const T=G.T,h=G.hands[0];if(!T.pts.size){feedHand(h,null,dt,[]);return}
  feedHand(h,{sx:T.sx,sy:T.sy,shape:T.shape},dt,keysFor(null),true)}
 // ---- 鏡頭（MediaPipe）：兩手＝左手 A 群、右手 B 群；一手捏住一群時，另一手的手印只給那一群 ----
 function classify(lm){const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),w=lm[0],palm=d(w,lm[9])||1e-3,ext=(t,p)=>d(w,lm[t])>d(w,lm[p])*1.12;
  const i=ext(8,6),m=ext(12,10),r=ext(16,14),p=ext(20,18);let shape='none';
  if(d(lm[4],lm[8])<palm*.33&&d(w,lm[8])>d(w,lm[6])*.9)shape='pinch';
  else if(!i&&!m&&!r&&!p)shape='fist';else if(i&&!m&&!r&&!p)shape='point';else if(i&&m&&!r&&!p)shape='v';else if(i&&m&&r&&p)shape='open';
  const cx=[0,5,9,13,17].reduce((s,k)=>s+lm[k].x,0)/5,cy=[0,5,9,13,17].reduce((s,k)=>s+lm[k].y,0)/5;
  const tip=shape==='point'?lm[8]:shape==='pinch'?{x:(lm[4].x+lm[8].x)/2,y:(lm[4].y+lm[8].y)/2}:{x:cx,y:cy};
  const g=1.3,nx=Math.max(0,Math.min(1,.5+((1-tip.x)-.5)*g)),ny=Math.max(0,Math.min(1,.5+(tip.y-.5)*g));return{nx,ny,shape}}
 async function startCam(){const C=G.cam;C.err='';const say=t=>{C.status=t;hud(t)};say('鏡頭開啟中…');
  try{if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(new Error('nomedia'),{name:'SecurityError'});
   const st=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:false});
   const v=C.vid||(C.vid=Object.assign(document.createElement('video'),{playsInline:true,muted:true}));v.srcObject=st;await v.play();say('載入手部模型（約 8 MB，第一次比較久）…');
   const V='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21',vis=await import(V+'/vision_bundle.mjs'),fs=await vis.FilesetResolver.forVisionTasks(V+'/wasm');
   const o=d=>({baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:d},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.6,minHandPresenceConfidence:.5,minTrackingConfidence:.5});
   try{C.lmk=await vis.HandLandmarker.createFromOptions(fs,o('GPU'))}catch(e){C.lmk=await vis.HandLandmarker.createFromOptions(fs,o('CPU'))}
   C.status='';if(G.on)G.mode='cam';hud();if(!testDone())openTest();return true}
  catch(e){const blocked=e&&(e.name==='NotAllowedError'||e.name==='SecurityError');
   C.err=e&&e.name==='NotFoundError'?'找不到鏡頭，先用滑鼠或觸控。':blocked?'這個頁面不能開鏡頭（claude.ai 裡的頁面會擋，或權限被拒）。請照「怎麼用鏡頭」下載成本機檔案再開；現在先用滑鼠或觸控。':'鏡頭或手部模型載入失敗：'+(e&&e.message||e);
   C.status='';if(G.mode==='cam')G.mode='mouse';hud();return false}}
 const BONES=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
 function camDetect(){const C=G.cam;if(!C.lmk||!C.vid||C.vid.readyState<2)return false;
  if(C.vid.currentTime!==C.last){C.last=C.vid.currentTime;try{const r=C.lmk.detectForVideo(C.vid,performance.now());C.hands=(r.landmarks||[]).map(lm=>Object.assign(classify(lm),{lm}))}catch(e){C.hands=[]}}return true}
 function camTick(dt){const C=G.cam;if(TW.open||!camDetect())return;
  const L=C.hands.slice(0,2).map(h=>({sx:h.nx*VW,sy:h.ny*VH,shape:h.shape})).sort((a,b)=>a.sx-b.sx),two=L.length===2;
  // 一手捏著一群：另一手的手印給那一群。兩手都在比手印：左 A、右 B。一手：給目前選的群
  const grabber=G.hands.find(h=>h.present&&h.pinch&&h.grabK);
  G.hands.forEach((h,i)=>{const inp=two?L[i]:i===0?L[0]:null;let keys;
   if(grabber&&grabber!==h)keys=[grabber.grabK];else if(two&&!G.hands.some(x=>x.pinch))keys=[i?'B':'A'];else keys=keysFor(null);
   feedHand(h,inp,dt,keys,false)});
  const pv=$('#gPrev');if(pv&&pv.offsetParent){const pc=pv.getContext('2d');pc.save();pc.translate(pv.width,0);pc.scale(-1,1);pc.globalAlpha=.6;pc.drawImage(C.vid,0,0,pv.width,pv.height);pc.restore();pc.globalAlpha=1;
   for(const h of C.hands){pc.strokeStyle='#39e6ff';pc.lineWidth=2;pc.beginPath();for(const[a,b]of BONES){pc.moveTo((1-h.lm[a].x)*pv.width,h.lm[a].y*pv.height);pc.lineTo((1-h.lm[b].x)*pv.width,h.lm[b].y*pv.height)}pc.stroke();
    pc.fillStyle='#fff';pc.font='14px sans-serif';pc.fillText(h.shape==='pinch'?'捏合':SIGN[h.shape]?SIGN[h.shape].n:'—',(1-h.lm[0].x)*pv.width-16,h.lm[0].y*pv.height+16)}}}
 // ---- v0.46 鏡頭測試：第一次開鏡頭時（或按「鏡頭測試」）一步一步確認每個手勢都認得到，旁邊的小蜂群照遊戲裡的行為動給你看 ----
 const TSTEPS=[
  {k:'hand',n:'舉起一隻手',d:'手掌朝向鏡頭，整隻手都在畫面裡，離鏡頭約 40～70 公分。',ok:H=>H.length>=1,need:.6,act:'偵測到手：遊戲裡會出現手的游標'},
  {k:'point',n:'食指指向',d:'只伸出食指，其他手指收起來。',ok:H=>H.some(h=>h.shape==='point'),act:'前進：蜂群飛向你指的位置'},
  {k:'fist',n:'握拳',d:'五指都收起來。',ok:H=>H.some(h=>h.shape==='fist'),act:'收攏：蜂群收成一團，集中火力'},
  {k:'open',n:'張開手掌',d:'五指全部張開。',ok:H=>H.some(h=>h.shape==='open'),act:'散開：蜂群往外散，躲範圍攻擊'},
  {k:'v',n:'比 V',d:'伸出食指和中指，其他收起來。',ok:H=>H.some(h=>h.shape==='v'),act:'圍獵：蜂群繞著紅色目標圍一圈'},
  {k:'pinch',n:'捏合',d:'拇指指尖碰食指指尖，捏住後慢慢移動手。',ok:H=>H.some(h=>h.shape==='pinch'),act:'抓住一群：蜂群跟著你捏住的位置走（遠端觸控）'},
  {k:'two',n:'兩隻手一起舉起',d:'左右手都放進畫面。',ok:H=>H.length>=2,need:.6,act:'分群：左手管 A 群、右手管 B 群'},
  {k:'down',n:'把手放下',d:'兩隻手都移出畫面。',ok:H=>H.length===0,need:.8,act:'交給蜂群：照最後的戰術自己繼續'}];
 const TW={open:false,i:0,t:0,st:0,res:{},raf:0,last:0,pass:0,spd:null,dots:[],mode:'idle',hx:.5,hy:.5,hx2:.7,hy2:.5};
 const testDone=()=>{try{return!!localStorage.getItem('drone.camTest')}catch(e){return false}};
 const SNAME={point:'食指指向',fist:'握拳',open:'張開手掌',v:'比 V',pinch:'捏合',none:'認不出手形'};
 function buildTest(){if($('#gTest'))return;const o=document.createElement('div');o.id='gTest';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-label','鏡頭測試');
  o.innerHTML=`<div class="tw"><div class="th"><b>鏡頭測試</b><span id="tStat"></span><button id="tClose" aria-label="關閉鏡頭測試">關閉</button></div>
  <div class="tb"><div class="tl"><canvas id="tCam" width="320" height="240"></canvas><div id="tNow"></div><canvas id="tDemo" width="320" height="170"></canvas><div id="tAct"></div></div>
  <div class="tr"><div id="tStep"></div><div class="tbar"><i id="tBar"></i></div><div id="tTip"></div><ol id="tList"></ol><div class="tbtn"><button id="tSkip">跳過這步</button><button id="tRe">重新測試</button><button id="tDone" class="pri" hidden>完成，開始玩</button></div></div></div></div>`;
  document.body.appendChild(o);for(const ev of['mousedown','pointerdown','touchstart','wheel','keydown'])o.addEventListener(ev,e=>e.stopPropagation());
  $('#tClose').onclick=()=>closeTest();$('#tDone').onclick=()=>closeTest();$('#tRe').onclick=()=>{TW.i=0;TW.t=0;TW.res={};TW.st=performance.now();TW.pass=0;tList()};
  $('#tSkip').onclick=()=>{const s=TSTEPS[TW.i];if(!s)return;TW.res[s.k]=false;next()}}
 function tList(){$('#tList').innerHTML=TSTEPS.map((s,i)=>`<li class="${i===TW.i?'cur':''}">${TW.res[s.k]===true?'✓':TW.res[s.k]===false?'✗':i===TW.i?'▸':'·'} ${s.n}</li>`).join('');
  const s=TSTEPS[TW.i],end=!s;$('#tStep').innerHTML=end?`<b>測試完成</b><p>${Object.values(TW.res).filter(Boolean).length}／${TSTEPS.length} 項通過。${Object.values(TW.res).some(v=>v===false)?'打 ✗ 的手勢可以再測一次；通常是光線太暗、背景太亂，或手離鏡頭太遠。':'每個基本手勢都認得到，可以開始用手指揮蜂群了。'}</p>`:`<small>第 ${TW.i+1}／${TSTEPS.length} 步</small><b>${s.n}</b><p>${s.d}</p>`;
  $('#tSkip').hidden=end;$('#tDone').hidden=!end;if(end)try{localStorage.setItem('drone.camTest',JSON.stringify({t:Date.now(),res:TW.res}))}catch(e){}}
 function next(){TW.i++;TW.t=0;TW.st=performance.now();tList()}
 async function openTest(){buildTest();const o=$('#gTest');o.hidden=false;TW.open=true;TW.i=0;TW.t=0;TW.res={};TW.st=performance.now();TW.pass=0;TW.mode='idle';
  if(!TW.dots.length)for(let i=0;i<24;i++)TW.dots.push({x:160+Math.cos(i)*30,y:85+Math.sin(i*1.7)*25,vx:0,vy:0,b:i%2});
  if(!$('#menu').classList.contains('show')&&speed){TW.spd=speed;setSpeed(0)}tList();cancelAnimationFrame(TW.raf);TW.last=performance.now();TW.raf=requestAnimationFrame(tLoop);
  if(!G.cam.lmk&&!G.cam.status){$('#tStat').textContent='';const ok=await startCam();if(!ok&&TW.open){$('#tTip').textContent=G.cam.err;}}}
 function closeTest(){TW.open=false;cancelAnimationFrame(TW.raf);const o=$('#gTest');if(o)o.hidden=true;if(TW.spd){setSpeed(TW.spd);TW.spd=null}if(G.cam.lmk&&!testDone())try{localStorage.setItem('drone.camTest',JSON.stringify({t:Date.now(),res:TW.res,skip:true}))}catch(e){}hud()}
 function tLoop(now){if(!TW.open)return;const dt=Math.min(.1,(now-TW.last)/1000);TW.last=now;TW.raf=requestAnimationFrame(tLoop);const C=G.cam;
  $('#tStat').textContent=C.status||(C.lmk?'鏡頭運作中':C.err?'鏡頭沒開':'');
  const live=camDetect(),H=live?C.hands:[];
  // 鏡頭畫面＋骨架
  const cv2=$('#tCam'),c=cv2.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,cv2.width,cv2.height);
  if(live){c.save();c.translate(cv2.width,0);c.scale(-1,1);c.globalAlpha=.7;c.drawImage(C.vid,0,0,cv2.width,cv2.height);c.restore();c.globalAlpha=1;
   for(const h of H){c.strokeStyle='#39e6ff';c.lineWidth=2;c.beginPath();for(const[a,b]of BONES){c.moveTo((1-h.lm[a].x)*cv2.width,h.lm[a].y*cv2.height);c.lineTo((1-h.lm[b].x)*cv2.width,h.lm[b].y*cv2.height)}c.stroke()}}
  else{c.fillStyle='#86a9b6';c.font='14px "Noto Sans TC",sans-serif';c.fillText(C.err?'鏡頭沒開：看黃色說明':'等待鏡頭…',16,124)}
  $('#tNow').textContent=live?(H.length?'現在看到：'+H.map(h=>SNAME[h.shape]).join('、'):'現在看到：沒有手'):'';
  // 判定：同一個手勢保持 HOLD（0.25 秒，和遊戲相同）再多 0.6 秒才算通過
  const s=TSTEPS[TW.i];if(s&&live){const need=s.need||HOLD+.6;if(s.ok(H))TW.t+=dt;else TW.t=Math.max(0,TW.t-dt*2);$('#tBar').style.width=Math.min(100,TW.t/need*100)+'%';
   if(TW.t>=need&&!TW.pass){TW.pass=now;TW.res[s.k]=true;tList();TW.mode=s.k}if(TW.pass&&now-TW.pass>900){TW.pass=0;next()}
   $('#tTip').textContent=now-TW.st>9000&&!TW.res[s.k]?'一直認不到？試試：開燈、手掌正對鏡頭、手離遠一點讓整隻手入鏡、背景不要太亂。也可以按「跳過這步」。':''}
  else if(!s)$('#tBar').style.width='100%';
  // 小蜂群：跟遊戲一樣，看得到手就照「現在的手印」動；一手＝整群，兩手＝左手 A 群、右手 B 群，各自照自己那隻手；手放下＝照最後的手印繼續
  const hs=H.slice(0,2).map(h=>({x:h.nx,y:h.ny,m:h.shape==='none'?'hand':h.shape})).sort((a,b)=>a.x-b.x);
  if(hs.length===2){TW.g=[hs[0],hs[1]];TW.split=true}else if(hs.length===1){TW.g=[hs[0],hs[0]];TW.split=false}
  else if(!TW.g)TW.g=[{x:.5,y:.5,m:'idle'},{x:.5,y:.5,m:'idle'}];
  demo(dt,TW.g,TW.split);
  const lab=g=>(TSTEPS.find(q=>q.k===g.m)||{}).act;
  $('#tAct').textContent=!hs.length&&!Object.keys(TW.res).length?'比出手勢，下面的小蜂群就會照遊戲裡的戰術動':TW.split?`A 群（左手）→ ${lab(TW.g[0])||'待命'}　B 群（右手）→ ${lab(TW.g[1])||'待命'}`:lab(TW.g[0])?'遊戲行為 → '+lab(TW.g[0]):'';}
 function demo(dt,G2,split){const cv3=$('#tDemo'),c=cv3.getContext('2d'),W2=cv3.width,H2=cv3.height,now=performance.now();
  c.fillStyle='#071211';c.fillRect(0,0,W2,H2);c.strokeStyle='rgba(127,224,160,.12)';for(let x=0;x<W2;x+=20){c.beginPath();c.moveTo(x,0);c.lineTo(x,H2);c.stroke()}
  // 圍獵目標：手指的位置附近的紅點（每群一個）
  const tg=G2.map(g=>({x:g.x*W2,y:g.y*H2}));
  G2.forEach((g,k)=>{if(g.m==='v'&&(split||!k)){c.fillStyle='#ff5d4d';c.beginPath();c.arc(tg[k].x,tg[k].y,5,0,7);c.fill()}});
  const n=TW.dots.length,cnt=[0,0],tot=split?[n/2,n/2]:[n,n];
  TW.dots.forEach((d,i)=>{const k=split?d.b:0,g=G2[k],m=g.m,px=g.x*W2,py=g.y*H2,j=split?cnt[k]++:i,N=tot[k];
   let gx=W2/2+Math.cos(i*2.4+now/900)*30,gy=H2/2+Math.sin(i*1.7+now/1100)*22;
   if(m==='point'||m==='hand'){gx=px+Math.cos(j*2.4)*14*Math.sqrt(j/N*3);gy=py+Math.sin(j*2.4)*14*Math.sqrt(j/N*3)}
   else if(m==='fist'||m==='pinch'){const r=3.2*Math.sqrt(j+.5);gx=px+Math.cos(j*2.4)*r;gy=py+Math.sin(j*2.4)*r}
   else if(m==='open'){gx=px+Math.cos(j*2.4)*(split?40:55);gy=py+Math.sin(j*2.4)*(split?30:40)}
   else if(m==='v'){const a=j/N*6.283+now/1500,R=split?26:34;gx=tg[k].x+Math.cos(a)*R;gy=tg[k].y+Math.sin(a)*R}
   const kk=Math.min(1,dt*3);d.vx+=((gx-d.x)*4-d.vx)*kk;d.vy+=((gy-d.y)*4-d.vy)*kk;const sp=Math.hypot(d.vx,d.vy),mx=160;if(sp>mx){d.vx*=mx/sp;d.vy*=mx/sp}d.x+=d.vx*dt;d.y+=d.vy*dt;
   c.fillStyle=split?(d.b?COL.B:COL.A):COL.A;c.fillRect(d.x-2,d.y-2,4,4)});
  G2.forEach((g,k)=>{if(g.m==='pinch'&&(split||!k)){c.strokeStyle='#f3eddc';c.beginPath();c.arc(g.x*W2,g.y*H2,8,0,7);c.stroke()}});
  if(split){c.font='12px sans-serif';c.fillStyle=COL.A;c.fillText('A',6,14);c.fillStyle=COL.B;c.fillText('B',W2-14,14)}}
 // ---- v0.45 接光纖：光纖機飛到自己的中繼塔／充電站／卸貨站／指揮中心，把線接上，線軸從那裡重新算（指令卡、隔空捏住建築拖到一群、觸控按住拖） ----
 const CAB={on:false};
 const anchorAt=(sx,sy)=>{const S=SD[0];let b=null,bd=34;for(const o of[S.hq,...S.towers,...S.chargers,...S.depots]){if(!o||o.dead)continue;const s=toScr(o.x,o.y);if(!s)continue;const q=Math.hypot(s.x-sx,s.y-sy);if(q<bd){bd=q;b=o}}return b};
 const fibOf=L=>L.filter(d=>d&&!d.dead&&d.side===0&&d.ct==='fiber');
 function spliceAt(L,b,quiet){ensureBld();const F=fibOf(L);if(!F.length){if(!quiet)toast('沒有選到光纖機','warn');return 0}let n=0,cut=0;
  for(const d of F){if(d.fbr){cut++;continue}const then=d.task&&d.task.k!=='splice'?taskSpec(d.task):null;issue(0,d.id,{k:'task',t:then?{k:'splice',bd:b.id,then}:{k:'splice',bd:b.id}});n++}
  toast(n?`${n} 架光纖機去接線（每架 ${FIB_SPLICE} 合金）${cut?`；${cut} 架線已斷，要先回充電站換線軸`:''}`:'選到的光纖機線都斷了，要先回充電站換線軸',n?'':'warn');return n}
 function cabArm(on){if(on)buildHud();CAB.on=on;cmdHi();if(on)toast('接光纖：點自己的中繼塔、充電站、卸貨站或指揮中心（右鍵或 Esc 取消）');layer()}
 function cmdHi(){const b=$('#cnav [data-nv="fib"]');if(b)b.classList.toggle('arm',CAB.on)}
 stage.addEventListener('pointerdown',e=>{if(!CAB.on||e.target!==cv&&e.target.id!=='gIn')return;const l=local(e);e.stopImmediatePropagation();e.preventDefault();
  if(e.button===2){cabArm(false);return}const b=anchorAt(l.sx,l.sy);if(!b){toast('要點自己的中繼塔、充電站、卸貨站或指揮中心');return}if(spliceAt(sel,b))cabArm(false)},{capture:true});
 for(const ev of['mousedown','contextmenu'])stage.addEventListener(ev,e=>{if(CAB.on&&e.target===cv){e.stopImmediatePropagation();e.preventDefault()}},{capture:true});
 addEventListener('keydown',e=>{if(CAB.on&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cabArm(false)}},{capture:true});
 document.getElementById('cnav').addEventListener('click',e=>{const b=e.target.closest('[data-nv="fib"]');if(!b)return;e.stopImmediatePropagation();cabArm(!CAB.on)},{capture:true});
 // 手勢：捏住建築拖到一群上放開＝那群的光纖機去那裡接線，接好照原本的戰術繼續
 function linkTo(b,sx,sy){const K=hitSwarm(sx,sy);if(!K){toast('拖到 A 群或 B 群上放開','warn');return false}const n=spliceAt(members(K),b,false);return n>0}
 const genAt=anchorAt,dockAt=(sx,sy)=>hitSwarm(sx,sy);
 function cabLine(x,from,sx,sy,ok){const a=toScr(from.x,from.y);if(!a)return;x.strokeStyle=ok?'#f3eddc':'rgba(243,237,220,.5)';x.lineWidth=2;x.setLineDash([2,5]);x.beginPath();x.moveTo(a.x,a.y);x.lineTo(sx,sy);x.stroke();x.setLineDash([]);x.beginPath();x.arc(a.x,a.y,12,0,7);x.stroke()}
 // ---- 畫面：群的光圈、手、組合技提示 ----
 // ---- v0.48 敵我標示：我方攻擊機（本身也是紅色）外面一圈青色細環；看得到的敵機頭上紅色 ▼，三架以上靠在一起的敵機畫紅色虛線圈、標「敵群 ×n」；
 //      沒開手勢層時，我方的攻擊機群畫青色細圈、標「我方 ×n」（開手勢層時用 A／B 群的圈）。只畫在畫面上，不影響模擬。
 const IFF={on:(()=>{try{return localStorage.getItem('drone.iff')!=='0'}catch(e){return true}})(),t:0,cl:[]};
 function clusters(L,R){const n=L.length,p=L.map((_,i)=>i),f=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i};
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=L[i],b=L[j];if(Math.abs(a.x-b.x)<R&&Math.abs(a.y-b.y)<R&&Math.hypot(a.x-b.x,a.y-b.y)<R)p[f(i)]=f(j)}
  const m=new Map();L.forEach((d,i)=>{const r=f(i);if(!m.has(r))m.set(r,[]);m.get(r).push(d)});return[...m.values()]}
 function iffDraw(){let c=$('#iffcv');if(!c){if(typeof stage==='undefined')return;c=document.createElement('canvas');c.id='iffcv';stage.insertBefore(c,cv.nextSibling)}
  const k=DPR;if(c.width!==Math.round(VW*k)||c.height!==Math.round(VH*k)){c.width=Math.round(VW*k);c.height=Math.round(VH*k)}
  const x=c.getContext('2d');x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,VW,VH);c.style.display=IFF.on?'block':'none';if(!IFF.on||$('#menu').classList.contains('show'))return;
  const own=POV|0,E=drones.filter(d=>!d.dead&&d.side!==own&&CMDV.sh.has(d));
  const now=performance.now();if(now-IFF.t>250){IFF.t=now;IFF.cl=clusters(E,85).filter(g=>g.length>=3).map(g=>({g,f:false}));
   if(!G.on)IFF.cl.push(...clusters(drones.filter(d=>!d.dead&&d.side===own&&d.t==='A'),85).filter(g=>g.length>=3).map(g=>({g,f:true})))}
  x.font='700 12px "Noto Sans TC",sans-serif';x.textBaseline='middle';
  for(const{g,f}of IFF.cl){const L=g.filter(d=>!d.dead);if(!L.length)continue;let cx=0,cy=0;for(const d of L){cx+=d.x;cy+=d.y}cx/=L.length;cy/=L.length;let r=0;for(const d of L)r=Math.max(r,Math.hypot(d.x-cx,d.y-cy));
   const s=toScr(cx,cy);if(!s)continue;const R=(r+16)*scale(cx,cy),col=f?'#39e6ff':'#ff3b30';
   x.strokeStyle=col;x.globalAlpha=f?.55:.85;x.lineWidth=f?1.5:2.5;x.setLineDash(f?[]:[7,5]);x.beginPath();x.arc(s.x,s.y,R,0,7);x.stroke();x.setLineDash([]);
   if(!f){x.globalAlpha=.10;x.fillStyle=col;x.fill()}x.globalAlpha=1;
   const t=f?`我方 ×${L.length}`:`敵群 ×${L.length}`,tw=x.measureText(t).width+12;x.fillStyle=f?'rgba(3,12,20,.8)':'rgba(70,6,4,.9)';x.fillRect(s.x-tw/2,s.y+R+4,tw,18);x.fillStyle=f?col:'#ffd9d5';x.fillText(t,s.x-tw/2+6,s.y+R+13)}
  x.strokeStyle='#39e6ff';x.lineWidth=1.5;x.globalAlpha=.8;for(const d of drones){if(d.dead||d.side!==own||d.t!=='A')continue;const s=toScr(d.x,d.y);if(!s)continue;x.beginPath();x.arc(s.x,s.y,7*Math.max(.8,Math.min(1.6,scale(d.x,d.y))),0,7);x.stroke()}x.globalAlpha=1;
  x.fillStyle='#ff3b30';x.strokeStyle='#2a0503';x.lineWidth=1;
  for(const d of E){const s=toScr(d.x,d.y);if(!s)continue;const y=s.y-10-4*Math.min(2,scale(d.x,d.y));x.beginPath();x.moveTo(s.x-5,y-5);x.lineTo(s.x+5,y-5);x.lineTo(s.x,y+1);x.closePath();x.fill();x.stroke()}}
 function iffSet(on){IFF.on=on;try{localStorage.setItem('drone.iff',on?'1':'0')}catch(e){}const b=$('#btnIFF');if(b)b.classList.toggle('on',on)}
 // ---- v0.48 全螢幕：瀏覽器全螢幕（Alt+Enter 或按鈕）；被擋的時候（claude.ai 內嵌、iPhone）告訴玩家怎麼辦 ----
 async function fsToggle(){const el=document.documentElement;try{if(document.fullscreenElement||document.webkitFullscreenElement){await(document.exitFullscreen||document.webkitExitFullscreen).call(document)}
   else{const rq=el.requestFullscreen||el.webkitRequestFullscreen;if(!rq)throw new Error('nofs');await rq.call(el,{navigationUI:'hide'})}}
  catch(e){toast(/iPhone|iPod/.test(navigator.userAgent)?'iPhone 的瀏覽器不支援網頁全螢幕：用 Safari「分享→加入主畫面」再從主畫面打開，就會是全螢幕。':'這個頁面不能切全螢幕（claude.ai 裡的頁面會擋）。下載成本機檔案、或用 start.bat／start.sh 開，就可以全螢幕。','warn')}}
 function fsSync(){const on=!!(document.fullscreenElement||document.webkitFullscreenElement);document.body.classList.toggle('fs',on);const b=$('#btnFS');if(b){b.classList.toggle('on',on);b.textContent=on?'離開全螢幕':'全螢幕'}dispatchEvent(new Event('resize'))}
 document.addEventListener('fullscreenchange',fsSync);document.addEventListener('webkitfullscreenchange',fsSync);
 addEventListener('keydown',e=>{if(e.key==='Enter'&&e.altKey){e.preventDefault();fsToggle()}});
 setTimeout(()=>{const f=$('#btnFS'),i=$('#btnIFF');if(f)f.addEventListener('click',fsToggle);if(i){i.classList.toggle('on',IFF.on);i.addEventListener('click',()=>iffSet(!IFF.on))}},0);
 function draw(){iffDraw();if(!G.on&&!CAB.on)return;const c=$('#gcv');if(!c)return;const k=DPR;if(c.width!==Math.round(VW*k)||c.height!==Math.round(VH*k)){c.width=Math.round(VW*k);c.height=Math.round(VH*k)}
  const x=c.getContext('2d');x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,VW,VH);x.font='600 13px "Noto Sans TC",sans-serif';x.textBaseline='middle';
  if(CAB.on){const S=SD[0];for(const o of[S.hq,...S.towers,...S.chargers,...S.depots]){if(!o||o.dead)continue;const a=toScr(o.x,o.y);if(a){x.strokeStyle='#f3eddc';x.lineWidth=1.5;x.setLineDash([3,4]);x.beginPath();x.arc(a.x,a.y,18,0,7);x.stroke();x.setLineDash([])}}}
  for(const h of G.hands)if(h.present&&h.cabG)cabLine(x,h.cabG,h.sx,h.sy,!!dockAt(h.sx,h.sy));
  if(G.T.cabG)cabLine(x,G.T.cabG,G.T.sx,G.T.sy,!!dockAt(G.T.sx,G.T.sy));
  if(!G.on)return;
  for(const K of'AB'){const st=stats(K);if(!st)continue;const s=toScr(st.x,st.y);if(!s)continue;const S=G.sw[K],R=(st.rms*1.4+14)*scale(st.x,st.y),on=G.sel===K||G.sel==='all',grab=G.hands.some(h=>h.grabK===K);
   x.strokeStyle=COL[K];x.globalAlpha=on?.95:.45;x.lineWidth=grab?4:G.sel===K?3:1.5;x.setLineDash(G.sel==='all'||G.sel===K?[]:[6,6]);x.beginPath();x.arc(s.x,s.y,R+S.flash*10,0,7);x.stroke();x.setLineDash([]);
   if(S.flash>0){x.globalAlpha=S.flash*.25;x.fillStyle=COL[K];x.fill()}
   x.globalAlpha=1;const nf=st.L.filter(d=>d.ct==='fiber').length,ne=S.ids.size-st.n,t=`${K} 群 ${st.n}${nf?`（光纖 ${nf}）`:''}${ne>0?`＋隨行 ${ne}`:''}${st.n>st.core?`・${st.n-st.core} 架在外`:''}・${S.label||'待命'}`,tw=x.measureText(t).width+12;x.fillStyle='rgba(3,12,20,.85)';x.fillRect(s.x-tw/2,s.y-R-26,tw,20);x.fillStyle=COL[K];x.fillText(t,s.x-tw/2+6,s.y-R-16);
   let pend=0;for(const d of st.L)if(G.q.has(d.id)||d.pending)pend++;if(pend){x.fillStyle='#ffd36a';x.fillText(`訊號傳送中 ${pend}`,s.x-tw/2+6,s.y+R+14)}
   if(S.x!=null&&S.spec&&S.spec.u==null){const a=toScr(S.x,S.y);if(a){x.strokeStyle=COL[K];x.globalAlpha=.6;x.beginPath();x.moveTo(a.x-7,a.y);x.lineTo(a.x+7,a.y);x.moveTo(a.x,a.y-7);x.lineTo(a.x,a.y+7);x.stroke();x.globalAlpha=1}}}
  for(const h of G.hands){if(!h.present)continue;const col=h.grabK?COL[h.grabK]:'#f3eddc';x.strokeStyle=col;x.lineWidth=2;x.beginPath();x.arc(h.sx,h.sy,h.pinch?9:15,0,7);x.stroke();if(h.pinch){x.fillStyle=col;x.fill()}
   if(G.mode==='cam'&&h.cand!=='none'&&h.cand!==h.shape){x.strokeStyle='#7fe0a0';x.lineWidth=3;x.beginPath();x.arc(h.sx,h.sy,19,-Math.PI/2,-Math.PI/2+Math.min(1,h.candT/HOLD)*Math.PI*2);x.stroke()}
   if(h.grabK){const st=stats(h.grabK),s=st&&toScr(st.x,st.y);if(s){x.setLineDash([4,5]);x.beginPath();x.moveTo(s.x,s.y);x.lineTo(h.sx,h.sy);x.stroke();x.setLineDash([])}}
   const lab=h.pinch?(h.grabK?`捏住 ${h.grabK} 群`:'捏合'):SIGN[h.shape]?`${G.mode==='touch'?SIGN[h.shape].tn:SIGN[h.shape].n}・${SIGN[h.shape].t}`:'';if(lab){const tw=x.measureText(lab).width+12;x.fillStyle='rgba(3,12,20,.85)';x.fillRect(h.sx+20,h.sy-10,tw,20);x.fillStyle=col;x.fillText(lab,h.sx+26,h.sy)}}
  const now=performance.now();G.fx=G.fx.filter(f=>f.until>now);G.fx.forEach((f,i)=>{x.font=f.big?'700 20px "Noto Sans TC",sans-serif':'600 14px "Noto Sans TC",sans-serif';const tw=x.measureText(f.t).width+20,y=VH*.18+i*30;x.globalAlpha=Math.min(1,(f.until-now)/400);x.fillStyle='rgba(3,12,20,.88)';x.fillRect(VW/2-tw/2,y-13,tw,26);x.fillStyle=f.c;x.fillText(f.t,VW/2-tw/2+10,y);x.globalAlpha=1})}
 // ---- 面板（內容沒變就不重畫，避免按鈕在點擊中途被換掉） ----
 const setH=(el,h)=>{if(el&&el._h!==h){el._h=h;el.innerHTML=h}};
 function hud(msg){const P=$('#gHud');if(!P)return;P.hidden=!G.on;if(!G.on)return;
  const chip=K=>{const n=K==='all'?G.sw.A.ids.size+G.sw.B.ids.size:G.sw[K].ids.size;return`<button data-gs="${K}" class="${G.sel===K?'on':''}" style="${K!=='all'?`border-color:${COL[K]};color:${COL[K]}`:''}">${K==='all'?'全部':K+' 群'} ${n}</button>`};
  const hist=K=>G.sw[K].hist.slice(-3).map(o=>SIGN[o.s][G.mode==='touch'?'tn':'n']).join(' → ')||'—';
  setH($('#gSel'),chip('A')+chip('B')+chip('all'));
  setH($('#gMode'),[['mouse','滑鼠'],['touch','觸控'],['cam','鏡頭']].map(([k,n])=>`<button data-gm="${k}" class="${G.mode===k?'on':''}">${n}</button>`).join('')+`<button data-gt="1" title="一步一步確認鏡頭認得到每個手勢">鏡頭測試</button>`);
  compHud();
  setH($('#gHist'),`<span style="color:${COL.A}">A：${hist('A')}</span><br><span style="color:${COL.B}">B：${hist('B')}</span>`);
  $('#gTip').textContent=msg||G.cam.err||(G.mode==='mouse'?'按住 1 指向・2 握拳・3 張掌・4 比 V，移動滑鼠引導，放開＝交給蜂群。左鍵按住一群＝捏住拖曳。Tab 換群。':G.mode==='touch'?'手指先按在哪群上就指揮哪群：拖曳＝前進、捏合＝收攏、撐開＝散開、畫圈＝圍獵；兩指一起移動＝鏡頭。':'捏合（拇指碰食指）在一群上方＝抓住它、移動手拖曳。兩手都比手印：左手 A、右手 B。手放下＝交給蜂群。');
  const pv=$('#gPrev');if(pv)pv.hidden=G.mode!=='cam'}
 const PRESET=[['突擊','只帶攻擊機',{A:-1,L:0,M:0,S:0,C:0,H:0}],['遠征','攻擊＋中繼 2＋測繪 1＋回收 1',{A:-1,L:2,M:1,S:0,C:1,H:0}],['前進採礦','攻擊 4＋採集 4＋中繼 1',{A:4,L:1,M:0,S:0,C:0,H:4}]];
 function compHud(){const B=$('#gCompB');if(!B)return;const cnt=(K,t)=>allOf(K).filter(d=>d.t===t).length,fr=t=>drones.filter(d=>d.side===0&&!d.dead&&d.t===t&&!owns(d.id)).length;
  const cell=(K,t)=>{const w=G.sw[K].rec[t],h=cnt(K,t);return`<td><button data-cr="${K}${t}-" aria-label="${K} 群少一架${TYN[t]}">−</button>${t==='A'?`<button class="cv" data-cr="${K}A=" title="點一下切換：均分剩下的攻擊機／固定數量">${h}/${w<0?'均分':w}</button>`:`<span title="現有／配方">${h}/${w}</span>`}<button data-cr="${K}${t}+" aria-label="${K} 群多一架${TYN[t]}">＋</button></td>`};
  const tgt=G.sel==='all'?'A':G.sel,ns=(typeof sel!=='undefined'?sel:[]).filter(d=>d&&!d.dead&&d.side===0).length;
  setH(B,`<table><tr><th></th><th style="color:${COL.A}">A 群</th><th style="color:${COL.B}">B 群</th><th>未編</th></tr>${TYO.map(t=>`<tr><th>${TYN[t]}</th>${cell('A',t)}${cell('B',t)}<td>${fr(t)}</td></tr>`).join('')}</table>
  <div class="row">${PRESET.map(([n,d],i)=>`<button data-cp="${i}" title="${d}">${n}→${tgt}</button>`).join('')}</div>
  <div class="row"><button data-ce="A" ${ns?'':'disabled'}>選取的 ${ns} 架→A</button><button data-ce="B" ${ns?'':'disabled'}>→B</button></div>
  <p>攻擊機照手印打；中繼機在指揮中心到主體之間排成鏈（延遲變短）、測繪機飛在前面開視野、回收機撿附近殘骸、採集機挖附近的礦。缺的機要自己生產，配方只從還沒編隊的機裡挑。</p>`)}
 function compClick(b){if(b.dataset.cr){const[K,t,o]=[b.dataset.cr[0],b.dataset.cr[1],b.dataset.cr[2]],S=G.sw[K];let w=S.rec[t];
   if(o==='=')w=w<0?members(K).length:-1;else if(t==='A'&&w<0)w=o==='+'?members(K).length+1:Math.max(0,members(K).length-1);else w=Math.max(0,w+(o==='+'?1:-1));
   S.rec[t]=w;syncSwarms();compHud();return true}
  if(b.dataset.cp){const K=G.sel==='all'?'A':G.sel;G.sw[K].rec=Object.assign({},PRESET[+b.dataset.cp][2]);syncSwarms();fx(`${K} 群換成「${PRESET[+b.dataset.cp][0]}」配方`,K,COL[K]);compHud();return true}
  if(b.dataset.ce){enlist(b.dataset.ce,typeof sel!=='undefined'?sel:[]);compHud();return true}return false}
 function buildHud(){if($('#gHud'))return;const P=document.createElement('div');P.id='gHud';P.hidden=true;
  P.innerHTML=`<div class="gh"><b>手勢層</b><span>v0.41</span><button id="gHelpB" aria-label="手印表">手印表</button><button id="gMin" aria-label="收合面板">－</button><button id="gOff">關閉</button></div><div class="row" id="gMode"></div><div class="row" id="gSel"></div><div id="gHist"></div><details id="gComp"><summary>編隊（混編遠征隊）</summary><div id="gCompB"></div></details><div id="gTip"></div><canvas id="gPrev" width="200" height="150" hidden></canvas>
  <div id="gHelp" hidden><table><tr><th>手印</th><th>鏡頭</th><th>觸控</th><th>滑鼠</th></tr>${Object.entries(SIGN).map(([k,s],i)=>`<tr><td><b>${s.t}</b></td><td>${s.n}</td><td>${s.tn}</td><td>${i+1}</td></tr>`).join('')}<tr><td><b>抓一群</b></td><td>捏合在群上</td><td>按在群上</td><td>左鍵按在群上</td></tr><tr><td><b>接光纖</b></td><td>捏住自己的建築拖到一群上</td><td>按住建築拖到一群上</td><td>左鍵按住建築拖到一群上</td></tr></table>
  <p><b>組合技</b>（同一群、6 秒內依序）：${COMBOS.map(c=>`${c.seq.map(s=>SIGN[s].t).join('→')}＝<b>${c.n}</b>（${c.d}）`).join('；')}。沒有冷卻；蜂群跟不上（訊號還沒到、陣形還沒成形）就接不起來。</p>
  <p><b>怎麼用鏡頭</b>：claude.ai 裡的頁面不能開鏡頭。下載這個頁面存成 .html，用電腦的 Chrome 直接打開（或在檔案所在資料夾跑 <code>python3 -m http.server</code>，開 http://localhost:8000/檔名），再按「鏡頭」。</p></div>`;
  stage.appendChild(P);const gc=document.createElement('canvas');gc.id='gcv';stage.insertBefore(gc,cv.nextSibling);
  const inL=document.createElement('div');inL.id='gIn';stage.insertBefore(inL,gc.nextSibling);
  for(const[ev,f]of[['pointerdown',tDown],['pointermove',tMove],['pointerup',tUp],['pointercancel',tUp]])inL.addEventListener(ev,f);
  for(const ev of['mousedown','pointerdown','touchstart','wheel'])P.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
  P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.gt){openTest();return}if(compClick(b))return;if(b.dataset.gs)select(b.dataset.gs);else if(b.dataset.gm){const m=b.dataset.gm;if(m==='cam'){if(G.cam.lmk){G.mode='cam';hud()}else startCam()}else{G.mode=m;G.T.pts.clear();hud();layer()}}
   else if(b.id==='gOff')enable(false);else if(b.id==='gMin'){P.classList.toggle('min');b.textContent=P.classList.contains('min')?'＋':'－'}else if(b.id==='gHelpB'){const h=$('#gHelp');h.hidden=!h.hidden}layer()})}
 function layer(){const L=$('#gIn');if(L)L.style.display=G.on&&G.mode==='touch'?'block':'none';const c=$('#gcv');if(c)c.style.display=G.on||CAB.on?'block':'none'}
 const isTouch=()=>/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 function enable(on,mode){buildHud();G.on=on!==false;{const P=$('#gHud'),m=innerWidth<700;P.classList.toggle('min',m);$('#gMin').textContent=m?'＋':'－'}if(G.on){G.mode=mode||(isTouch()?'touch':'mouse');G.sel='all';G.q.clear();for(const K of'AB'){G.sw[K]=mkSw(K);if(hq&&!hq.dead){const x=Math.round(hq.x+(K==='A'?-50:50)),y=Math.round(hq.y);G.sw[K].spec={k:'tactic',tac:'flock',g:`手勢${K}·守家`,x,y};G.sw[K].tac='flock';G.sw[K].label='守家';G.sw[K].x=x;G.sw[K].y=y}}}else{G.M.key=null}layer();hud();if(!G.on){const c=$('#gcv');if(c)c.getContext('2d').clearRect(0,0,c.width,c.height)}}
 // 手勢對戰用的我方演算法：只管採集、建設、生產攻擊機；攻擊機完全交給手勢
 function ecoFn(){const E=mkFn(genA(Object.assign({},BR.A,{alg:'auction',H:8,S:0,C:1,F:0,fm:'defend',pb:false,ad:false,ub:'',sq:0,sc:'',sm:false,ph:null}))).fn;return w=>{E(w);const nf=w.drones.filter(d=>d.t==='A'&&d.ctl==='fiber').length,na=w.drones.filter(d=>d.t==='A').length;const m=w.mem;if(nf<FIB_N&&na>=4){if(w.time-(m.gFib||-99)>12&&w.produce('A',1,undefined,{ctl:'fiber'}))m.gFib=w.time}else w.keep('A',G.cap)}}
 const FIB_N=6;
 function startDuel(sd){hideMenu();setupDuel('normal',Object.assign({fn0:ecoFn(),name1:'NPC 普通',label:'手勢對戰'},sd||{}));for(const S of SD)if(S.hq)S.R.alloy+=240;enable(true);toast('手勢對戰：攻擊機會自動分成 A、B 兩群。先摧毀對方指揮中心者勝。')}
 return{IFF,iffSet,fsToggle,clusters,enlist,escTick,allOf,compHud,PRESET,G,TW,openTest,closeTest,TSTEPS,CAB,cabArm,linkTo,spliceAt,anchorAt,genAt,dockAt,tick,draw,enable,startDuel,owns,cast,stats,ready,SIGN,COMBOS,ecoFn,syncSwarms,flush,feedHand,select,hitSwarm}})();
// 我方演算法不能搶手勢層手上的攻擊機（只擋演算法的任務指令，手動命令照舊）
{const _issue=issue;issue=function(side,unit,cmd){if(GEST.G.on&&side===0&&INBRAIN&&unit!=null&&cmd&&cmd.k==='task'&&GEST.owns(unit))return;return _issue(side,unit,cmd)}}
$('#gTestM')&&$('#gTestM').addEventListener('click',()=>GEST.openTest());
$('#gDuel')&&$('#gDuel').addEventListener('click',()=>{hideMenu();const v=($('#duelSeed').value||'').trim();GEST.startDuel({lay:duelLay(),a:v?seedOf(v):undefined})});
window.GEST=GEST;
