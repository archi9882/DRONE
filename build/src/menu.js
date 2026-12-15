// ======== v0.42 首頁：左邊一欄功能分類，右邊只顯示選到的那一類（原本的按鈕與設定原封不動搬進去） ========
{const W0=$('#menu .wrap');if(W0&&!W0.dataset.cat){W0.dataset.cat=1;
 const CATS=[['gest','手勢對戰','用手印指揮蜂群'],['learn','教學與關卡','示範、教學、三章關卡'],['npc','對戰 NPC','演算法 1v1'],['pvp','朋友對戰','非同步，用代碼'],['free','沙盒','自由模式'],['replay','回放','看上一局'],['set','設定','挑戰模式、造型、更新紀錄']];
 const P={};const head=document.createElement('div');head.className='mHead';const body=document.createElement('div');body.className='mBody';
 const rail=document.createElement('nav');rail.className='mRail';rail.setAttribute('aria-label','功能分類');const pan=document.createElement('div');pan.className='mPans';
 for(const[k,n,d]of CATS){const b=document.createElement('button');b.type='button';b.dataset.cat=k;b.innerHTML=`<b>${n}</b><small>${d}</small>`;rail.appendChild(b);
  const s=document.createElement('section');s.className='mPan';s.dataset.cat=k;s.hidden=true;s.innerHTML=`<h2>${n}</h2>`;pan.appendChild(s);P[k]=s}
 const LEAD={gest:'用鏡頭、觸控或滑鼠鍵盤比手印，施放蜂群戰術；捏住一群就能分開指揮。採集與生產交給演算法。',learn:'第一次玩先看示範，再照順序過教學關。',npc:'雙方種子產生地圖，你的演算法對上 NPC。',pvp:'把演算法打包成代碼，和朋友輪流貼來貼去完成一場對戰。'};
 for(const k in LEAD){const p=document.createElement('p');p.className='mLead';p.textContent=LEAD[k];P[k].appendChild(p)}
 // 依原本的小標題分段搬進對應分類
 const kids=[...W0.children];let cur=null,vl=null;
 for(const el of kids){
  if(el.id==='btnResume'||el.tagName==='H1'||el.classList.contains('tag')){head.appendChild(el);continue}
  if(el.classList.contains('vlog')){cur=null;vl=el;continue}
  if(el.id==='facM'){P.set.appendChild(el);continue}
  if(el.querySelector&&el.querySelector('#chal')){P.set.appendChild(el);continue}
  if(el.id==='lvList'){P.learn.appendChild(el);continue}
  if(el.classList.contains('ch')){const t=el.textContent;cur=t.startsWith('沙盒')?'free':t.startsWith('對戰')?'npc':t.startsWith('手勢')?'gest':t.startsWith('朋友')?'pvp':t.startsWith('回放')?'replay':null;
   const q=el.querySelector('.q');if(q&&cur)P[cur].querySelector('h2').appendChild(q);el.remove();continue}
  (cur?P[cur]:P.set).appendChild(el)}
 if(vl)P.set.appendChild(vl);
 W0.appendChild(head);body.appendChild(rail);body.appendChild(pan);W0.appendChild(body);
 const gb=$('#gDuel small');if(gb)gb.textContent='普通 NPC・攻擊機分成 A、B 兩群交給手勢';
 let cat='gest';try{const s=localStorage.getItem('drone.menuCat');if(s&&P[s])cat=s}catch(e){}
 const pick=k=>{cat=k;for(const b of rail.children){const on=b.dataset.cat===k;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')}for(const s of pan.children)s.hidden=s.dataset.cat!==k;try{localStorage.setItem('drone.menuCat',k)}catch(e){}
  if(k==='npc')setTimeout(()=>{try{mapPreview()}catch(e){}},30)};
 rail.addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(b)pick(b.dataset.cat)});
 rail.addEventListener('keydown',e=>{if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();const L=[...rail.children],i=L.findIndex(b=>b.dataset.cat===cat),n=L[(i+(e.key==='ArrowDown'?1:L.length-1))%L.length];pick(n.dataset.cat);n.focus()});
 pick(cat);window.__menuCat=pick}}
