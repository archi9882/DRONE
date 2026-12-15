import sys
src,out=sys.argv[1:3]
s=open(src,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a);assert n==cnt,(a[:70],n);s=s.replace(a,b)
rep('<title>DRONE 原型 v0.43・首頁遮罩</title>','<title>DRONE 原型 v0.45・光纖機</title>')
rep('class="brand">DRONE<small>原型 v0.43','class="brand">DRONE<small>原型 v0.45')
rep('<p class="tag">原型 v0.43</p>','<p class="tag">原型 v0.45</p>')
rep('<summary>版本更新紀錄</summary>','<summary>版本更新紀錄</summary><p>原型 v0.45・光纖機：v0.44 的「接電纜」拿掉，改做光纖機的「接光纖」。選到光纖機時指令卡多一格「接光纖」：再點自己的中繼塔、充電站、卸貨站或指揮中心，光纖機飛過去把線接上（停 1.2 秒、每架 5 合金），線軸起點改成那裡，接好照原本的任務繼續；中繼塔因此變成光纖的前進接點，可以一站一站推進。線已經斷的機收不到命令，要先回充電站換線軸。光纖線拉過樹林會被勾斷（線上一半以上在樹林、又在飛的時候，每 0.5 秒約 2% 機率）。手勢對戰的我方演算法會先湊 6 架光纖攻擊機（不怕干擾區），手勢層裡捏住自己的建築拖到一群上放開＝那群的光纖機去接線。演算法：w.splice(機, 建築)。有光纖機穿過樹林的局，模擬結果與 v0.43 不同。</p>')
rep('FIBER_L=520','FIBER_L=520,FIB_SPLICE=5,FIB_SPLICE_T=1.2')
# snag in fibLink
rep("function fibLink(d){if(!d.fo)d.fo={x:d.x,y:d.y};if(d.fbr)return false;if(Math.hypot(d.x-d.fo.x,d.y-d.fo.y)>FIBER_L){d.fbr=true;if(!d.side&&!BRX.hl)toast(`${TY[d.t].n} #${d.id} 光纖拉到底，斷線`,'warn');return false}",
 "function fibLink(d){if(!d.fo)d.fo={x:d.x,y:d.y};if(d.fbr)return false;if(Math.hypot(d.x-d.fo.x,d.y-d.fo.y)>FIBER_L){d.fbr=true;if(!d.side&&!BRX.hl)toast(`${TY[d.t].n} #${d.id} 光纖拉到底，斷線`,'warn');return false}\n if((tick+d.id)%15===0&&!d.landed&&Math.hypot(d.vx||0,d.vy||0)>15){let f=0;for(let k=1;k<=5;k++)if(forestAt(d.fo.x+(d.x-d.fo.x)*k/6,d.fo.y+(d.y-d.fo.y)*k/6))f++;if(f>=3&&SR()<.02){d.fbr=true;if(!d.side&&!BRX.hl)toast(`${TY[d.t].n} #${d.id} 光纖被樹林勾斷`,'warn');return false}}   // v0.45 光纖會被樹林勾斷\n ")
# task spec/resolve
rep("function taskSpec0(t){if(t.k==='tactic')return tacSpec(t);","function taskSpec0(t){if(t.k==='tactic')return tacSpec(t);if(t.k==='splice'){const o={k:'splice',bd:t.bd};if(t.then)o.then=taskSpec0(t.then);return o}")
rep(" if(sp.k==='tactic')return tacRes(sp);\n"," if(sp.k==='tactic')return tacRes(sp);\n if(sp.k==='splice'&&Number.isInteger(sp.bd)){const o={k:'splice',bd:sp.bd};if(sp.then&&sp.then.k!=='splice'){const n=resolveTask0(sp.then);if(n)o.then=n}return o}\n")
rep("||t.k==='tactic'&&(d.t!=='A'||!wRange(d))","||t.k==='tactic'&&(d.t!=='A'||!wRange(d))||t.k==='splice'&&d.ct!=='fiber'")
# run
rep(" else if(t.k==='tactic')tacRun(d,t,dt);\n"," else if(t.k==='tactic')tacRun(d,t,dt);\n else if(t.k==='splice'){const b=bldById(t.bd),S=SD[d.side];if(!b||!(b===S.hq||S.towers.includes(b)||S.chargers.includes(b)||S.depots.includes(b))){d.task=null;brake(d,dt);return}   // v0.45 接光纖：飛到自己的建築，停一下把線接上，線軸起點改成那裡\n  if(seek(d,b.x,b.y,dt)<22){brake(d,dt);t.tm=(t.tm||0)+dt;if(t.tm>=FIB_SPLICE_T){if(S.R.alloy<FIB_SPLICE){if(!d.side&&!BRX.hl&&time-(t.wt||-9)>4){t.wt=time;toast(`接光纖要 ${FIB_SPLICE} 合金`,'warn')}return}S.R.alloy-=FIB_SPLICE;d.fo={x:b.x,y:b.y};d.fbr=false;if(!d.side&&!BRX.hl)toast(`${TY[d.t].n} #${d.id} 光纖接到這裡了`);const n=t.then||null;if(n)assign(d,n);else d.task=null}}}\n")
# command card
rep("+b('stop','停止','','■','原地待命')","+(sel.some(d=>d.ct==='fiber')?b('fib','接光纖',window.GEST&&GEST.CAB.on?'arm':'','⌇','接光纖：再點自己的中繼塔、充電站、卸貨站或指揮中心；光纖機飛過去把線接上，線軸從那裡重新算（每架 5 合金）'):'')+b('stop','停止','','■','原地待命')")
# API
rep("  attack(d,e,o){if(!e)return false;","  splice(d,b,o){const B=b&&typeof b==='object'?b.id:b;return Number.isInteger(B)?order(d,{k:'splice',bd:B},o):false},\n  attack(d,e,o){if(!e)return false;")
rep("w.attack(機, 敵)               追擊並攻擊（敵機離開視野就到最後位置找，找不到就停）","w.attack(機, 敵)               追擊並攻擊（敵機離開視野就到最後位置找，找不到就停）\nw.splice(機, 建築)             光纖機飛到自己的中繼塔／充電站／卸貨站／指揮中心接線，線軸起點改到那裡（5 合金，v0.45）")
open(out,'w',encoding='utf-8').write(s);print('ok')
