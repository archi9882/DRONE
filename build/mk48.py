import sys
src,out=sys.argv[1:3]
s=open(src,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a);assert n==cnt,(a[:70],n);s=s.replace(a,b)
rep('<title>DRONE 原型 v0.47・雙手分群示範</title>','<title>DRONE 原型 v0.48・混編與敵我標示</title>')
rep('class="brand">DRONE<small>原型 v0.47','class="brand">DRONE<small>原型 v0.48')
rep('<p class="tag">原型 v0.47</p>','<p class="tag">原型 v0.48</p>')
rep('<summary>版本更新紀錄</summary>','<summary>版本更新紀錄</summary><p>原型 v0.48・混編與敵我標示：(1) 右上多了「全螢幕」按鈕（也可以按 Alt+Enter）；claude.ai 裡的頁面會擋，要用本機檔案開。(2) 敵我標示：看得到的敵機頭上有紅色 ▼，三架以上靠在一起的敵機畫紅色虛線圈並標「敵群 ×n」；我方攻擊機（本身也是紅色）外面多一圈青色細環；沒開手勢層時，我方攻擊機群畫青色圈標「我方 ×n」。右上「敵我標示」可以關。(3) 混編遠征隊：手勢面板多了「編隊」，A、B 兩群各有一份配方，六種機都能編（攻擊機可以「均分」或固定數量），也能把框選的機直接編進 A 或 B，或套用「突擊／遠征／前進採礦」配方。攻擊機照手印打；隨行機各做各的事：中繼機在指揮中心到主體之間排成鏈（手印延遲變短）、測繪機飛在主體前面開視野、回收機撿主體附近的殘骸、採集機挖主體附近的礦、有干擾能力的機遇敵就在主體上干擾。缺的機要自己生產，配方只從還沒編隊的機裡挑。手勢對戰的經濟演算法沒有改。隨行機的命令跟手印一樣走正常的指令佇列，重播照樣重現。</p>')
rep('<button id="btnMenu" title="回到關卡選單">選單</button>','<button id="btnIFF" title="敵機頭上紅色 ▼、敵群紅圈；我方攻擊機群青色圈">敵我標示</button><button id="btnFS" title="全螢幕 (Alt+Enter)">全螢幕</button><button id="btnMenu" title="回到關卡選單">選單</button>')
css='''#iffcv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}
@media (max-width:700px){#btnIFF,#btnFS{font-size:0;padding:4px 8px;white-space:nowrap}#btnIFF::after{content:'敵我';font-size:13px}#btnFS::after{content:'⛶';font-size:16px}#btnMenu{white-space:nowrap}#gHud #gComp td button{min-width:20px;padding:0 2px}#gComp td span{min-width:26px}#gHud #gComp td .cv{min-width:40px}}
#gComp{margin-top:6px}#gComp summary{cursor:pointer;color:#39e6ff;font-weight:700}#gComp table{width:100%;border-collapse:collapse;font-size:12px;margin-top:4px;table-layout:auto}#gComp th{text-align:left;font-weight:400;color:#86a9b6;padding:1px 2px;white-space:nowrap}#gComp td{white-space:nowrap;padding:1px 0;text-align:center}
#gHud #gComp td button{min-height:24px;min-width:22px;padding:0 3px;font-size:12px;flex:none}#gComp td span{display:inline-block;min-width:30px;text-align:center}#gHud #gComp td .cv{min-width:44px;padding:0 2px}#gHud #gComp .row button{font-size:12px;padding:2px 6px}#gComp p{margin:4px 0 0;font-size:11px;color:#86a9b6}
'''
rep('#gHud{position:absolute;',css+'#gHud{position:absolute;')
open(out,'w',encoding='utf-8').write(s);print('ok')
