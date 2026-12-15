import sys
src,rj,out=sys.argv[1:4]
s=open(src,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a);assert n==cnt,(a[:70],n);s=s.replace(a,b)
rep('<title>DRONE 原型 v0.48・混編與敵我標示</title>','<title>DRONE 原型 v0.49・環形選單與起手式</title>')
rep('class="brand">DRONE<small>原型 v0.48','class="brand">DRONE<small>原型 v0.49')
rep('<p class="tag">原型 v0.48</p>','<p class="tag">原型 v0.49</p>')
rep('<summary>版本更新紀錄</summary>','<summary>版本更新紀錄</summary><p>原型 v0.49・環形選單與起手式（快速原型，先測手感）：(1) 環形選單：手勢對戰中，鏡頭比「３」（食指＋中指＋無名指，小指收起）0.35 秒叫出浮空環形選單，食指指哪格就選哪格，握拳或停 0.8 秒確認，手張開或放下取消；滑鼠按住 M 移動、放開確認（點一下、停 0.8 秒也行）；面板上也有「環形選單」按鈕。選單有：建造（中繼塔、充電站、卸貨站、發電站，自動蓋在指揮中心和蜂群之間）、生產（每次 ×3）、採礦（閒的採集機去採）、編隊（突擊／遠征／前進採礦）、回防。(2) 鏡頭測試從 8 步加到 13 步：多了比「３」叫出選單、往一個方向移動（選格）、握拳確認、張開取消、起手式蓄力。(3) 起手式輔助：握拳或比 V 保持 0.7 秒＝起手，系統自己等蜂群收緊或圍住，到位就接上第二式（收網、絞殺），你只決定時機和手的方向。面板上可以關。經濟演算法 ecoFn、存檔、重播格式都沒改。</p>')
rep('</head>','<style>#ringcv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}#gRing{margin-top:6px}#gRing button.on{border-color:#ffd36a;color:#ffd36a}</style>\n</head>')
r=open(rj,encoding='utf-8').read()
rep('window.GEST=GEST;','window.GEST=GEST;\n'+r)
open(out,'w',encoding='utf-8').write(s);print('ok',len(s))
