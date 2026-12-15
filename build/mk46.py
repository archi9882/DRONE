import sys
src,out=sys.argv[1:3]
s=open(src,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a);assert n==cnt,(a[:70],n);s=s.replace(a,b)
rep('<title>DRONE 原型 v0.45・光纖機</title>','<title>DRONE 原型 v0.46・鏡頭測試</title>')
rep('class="brand">DRONE<small>原型 v0.45','class="brand">DRONE<small>原型 v0.46')
rep('<p class="tag">原型 v0.45</p>','<p class="tag">原型 v0.46</p>')
rep('<summary>版本更新紀錄</summary>','<summary>版本更新紀錄</summary><p>原型 v0.46・鏡頭測試：第一次開鏡頭會自動跳出「鏡頭測試」，之後可以從首頁「手勢對戰」或手勢面板的「鏡頭測試」再開。照順序做 8 步：舉手、食指指向、握拳、張開手掌、比 V、捏合、兩手、放下；每個手勢保持約 0.85 秒算通過，左邊有鏡頭畫面和手部骨架、即時顯示認到的手形，下面的小蜂群照遊戲裡對應的行為動（前進、收攏、散開、圍獵、抓住、分群、交給蜂群）。9 秒認不到會給調整建議，也可以跳過；結束時列出通過幾項。對戰中打開會先暫停，關掉再繼續。模擬結果與 v0.45 相同。</p>')
css='''#gTest{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(2,8,14,.78);backdrop-filter:blur(3px);padding:12px;color:#dcf5ff;font:14px/1.5 "Noto Sans TC",sans-serif}
#gTest[hidden]{display:none}
#gTest .tw{width:min(760px,100%);max-height:100%;overflow:auto;background:rgba(3,12,20,.97);border:1px solid rgba(57,230,255,.5);border-radius:12px;padding:12px 14px;box-shadow:0 10px 40px rgba(0,0,0,.6)}
#gTest .th{display:flex;align-items:center;gap:10px;margin-bottom:10px}#gTest .th b{font:700 18px "Chakra Petch","Noto Sans TC",sans-serif;color:#39e6ff}#gTest #tStat{color:#86a9b6;font-size:12px;margin-right:auto}
#gTest .tb{display:grid;grid-template-columns:320px 1fr;gap:14px}
#gTest canvas{display:block;width:100%;max-width:320px;border-radius:8px;border:1px solid rgba(57,230,255,.25);background:#000}
#gTest #tNow{min-height:21px;margin:4px 0 8px;color:#39e6ff;font-size:13px}#gTest #tAct{min-height:42px;margin-top:6px;color:#f3eddc;font-size:13px}
#gTest #tStep small{color:#86a9b6}#gTest #tStep b{display:block;font-size:22px;color:#fff;margin:2px 0}#gTest #tStep p{margin:4px 0 8px;color:#bcd6df}
#gTest .tbar{height:8px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}#gTest .tbar i{display:block;height:100%;width:0;background:#39e6ff;transition:width .08s linear}
#gTest #tTip{min-height:20px;margin:8px 0;color:#ffcf5d;font-size:13px}
#gTest ol{list-style:none;padding:0;margin:0 0 10px;display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;font-size:13px;color:#86a9b6}#gTest li.cur{color:#fff;font-weight:700}
#gTest .tbtn{display:flex;gap:8px;flex-wrap:wrap}#gTest button{min-height:36px;padding:4px 12px}#gTest button.pri{background:#39e6ff;color:#021018;border-color:#39e6ff;font-weight:700}
@media (max-width:700px){#gTest .tb{grid-template-columns:1fr}#gTest canvas{margin:0 auto}#gTest #tStep b{font-size:19px}}
'''
rep('#gHud{position:absolute;',css+'#gHud{position:absolute;')
rep('<small>普通 NPC・用手印指揮 A、B 兩群攻擊機</small></button>','<small>普通 NPC・用手印指揮 A、B 兩群攻擊機</small></button><button class="lvb" id="gTestM" style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left"><b>鏡頭測試</b><small>第一次用鏡頭先跑一次，確認每個手勢都認得到</small></button>')
open(out,'w',encoding='utf-8').write(s);print('ok')
