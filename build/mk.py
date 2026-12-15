import sys
src,gj,out=sys.argv[1:4]
s=open(src,encoding='utf-8').read()
first_nl=s.index('\n');assert s[:first_nl].startswith('<!doctype html><html><head>');s=s[first_nl+1:]
assert s.rstrip().endswith('</body></html>\n\n</body></html>') or s.rstrip().endswith('</body></html>')
s=s.rstrip()
assert s.endswith('</body></html>');s=s[:-len('</body></html>')].rstrip()+'\n'
assert s.rstrip().endswith('</body></html>')
def rep(a,b,cnt=1):
    global s
    n=s.count(a);assert n==cnt,(a[:60],n);s=s.replace(a,b)
rep('<title>DRONE 原型 v0.40・失聯處理與編隊</title>','<title>DRONE 原型 v0.41・手勢層與組合技</title>')
rep('class="brand">DRONE<small>原型 v0.40','class="brand">DRONE<small>原型 v0.41')
rep('<p class="tag">原型 v0.40</p>','<p class="tag">原型 v0.41</p>')
rep('<summary>版本更新紀錄</summary>','<summary>版本更新紀錄</summary><p>原型 v0.41・手勢層與組合技：選單多了「1v1・手勢」：對普通 NPC，我方演算法只管採集、建設與生產攻擊機，攻擊機自動分成 A、B 兩群交給手勢。手印施放群體戰術（指向＝前進、握拳＝收攏、張掌＝散開、比 V＝圍獵），走的是和 w.tactic 相同的任務指令；按住手印移動＝持續引導，手放下＝照最後戰術繼續。遠端觸控分群：鏡頭捏合在群上、觸控按在群上、滑鼠左鍵按在群上，就抓住那一群並可拖曳。第一批組合技：握拳→比 V＝收網（兩翼包抄）、比 V→握拳＝絞殺（四面貼上）；沒有冷卻，前置條件看蜂群當下的陣形與收到命令的比例，命令照訊號跳數延遲送達。新戰術「收攏」「收網」也能在演算法裡用。沒有鏡頭時用滑鼠鍵盤或觸控。</p>')
rep('原型：指揮成群無人機','原型：指揮成群無人機',0) if False else None
rep('<div class="ch">朋友對戰（非同步，用代碼來回）','<div class="ch">手勢對戰（v0.41）</div>\n  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px"><button class="lvb" id="gDuel" style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left"><b>1v1・手勢</b><small>普通 NPC・用手印指揮 A、B 兩群攻擊機</small></button></div>\n  <div class="ch">朋友對戰（非同步，用代碼來回）')
css='''<style>
#gcv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;display:none}
#gIn{position:absolute;inset:0;z-index:3;touch-action:none;display:none}
#gHud{position:absolute;left:10px;top:10px;z-index:6;width:270px;max-height:calc(100% - 20px);overflow:auto;background:rgba(3,12,20,.92);border:1px solid rgba(57,230,255,.45);border-radius:10px;padding:8px 10px;color:#dcf5ff;font:13px/1.45 "Noto Sans TC",sans-serif}
#gHud .gh{display:flex;gap:6px;align-items:center}#gHud .gh b{font:700 15px "Chakra Petch","Noto Sans TC",sans-serif;color:#39e6ff}#gHud .gh span{color:#86a9b6;font-size:12px;margin-right:auto}
#gHud .row{display:flex;gap:4px;margin-top:6px;flex-wrap:wrap}#gHud button{min-height:32px;padding:3px 9px;font-size:13px}#gHud .row button{flex:1 1 auto}
#gHist{margin-top:6px;font-size:12px}#gTip{margin-top:6px;font-size:12px;color:#9cc7d6}#gPrev{display:block;margin-top:6px;width:100%;border-radius:6px;background:#000}#gPrev[hidden]{display:none}
#gHelp table{border-collapse:collapse;width:100%;margin-top:6px;font-size:12px}#gHelp td,#gHelp th{border-bottom:1px solid #1d3a44;padding:3px 4px;text-align:left}#gHelp p{font-size:12px;margin:6px 0 0}#gHelp code{font-size:11px}
#gHud.min #gMode,#gHud.min #gHist,#gHud.min #gTip,#gHud.min #gHelp,#gHud.min #gPrev{display:none}
#gHud .gh b,#gHud .gh button{white-space:nowrap}
@media(max-width:700px){#gHud .gh span{display:none}#gHud .gh b{margin-right:auto}#gHud{width:min(240px,calc(100% - 20px));font-size:12px}#gHud .gh b{font-size:14px}}
</style>
</head>'''
rep('</head>',css)
rep("addEventListener('keydown',e=>{if(!/^Digit[0-9]$/.test(e.code)||hkBlocked(e)||ctrl)return;","addEventListener('keydown',e=>{if(!/^Digit[0-9]$/.test(e.code)||hkBlocked(e)||ctrl)return;if(window.GEST&&GEST.G.on&&GEST.G.mode!=='touch'&&/^Digit[0-4]$/.test(e.code)&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey)return;   // v0.41：手勢層開著時 1～4、0 讓給手印")
rep('<meta name="claude:search" content="','<meta name="claude:search" content="v0.41 加入手勢層：用手印（鏡頭、觸控或滑鼠鍵盤）施放蜂群戰術，隔空捏住分群指揮，還有組合技。')
g=open(gj,encoding='utf-8').read()
rep('\nui();requestAnimationFrame(frame);r3Start();','\n'+g+'\nui();requestAnimationFrame(frame);r3Start();')
rep(' render(dt);\n for(const d of drones)if(d._x!=null){d.x=d._x;d.y=d._y;d._x=null}\n',' render(dt);GEST.draw();\n for(const d of drones)if(d._x!=null){d.x=d._x;d.y=d._y;d._x=null}\n GEST.tick(dt);\n')
open(out,'w',encoding='utf-8').write(s)
print('ok',len(s))
