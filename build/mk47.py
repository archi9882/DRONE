import sys
src,out=sys.argv[1:3]
s=open(src,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a);assert n==cnt,(a[:70],n);s=s.replace(a,b)
rep('<title>DRONE 原型 v0.46・鏡頭測試</title>','<title>DRONE 原型 v0.47・雙手分群示範</title>')
rep('class="brand">DRONE<small>原型 v0.46','class="brand">DRONE<small>原型 v0.47')
rep('<p class="tag">原型 v0.46</p>','<p class="tag">原型 v0.47</p>')
rep('<summary>版本更新紀錄</summary>','<summary>版本更新紀錄</summary><p>原型 v0.47・雙手分群示範：鏡頭測試裡的小蜂群改成照「現在比的手印」動，不再只演目前那一步。一隻手時整群跟那隻手；兩隻手時左手管 A 群、右手管 B 群，各自照自己的手印（例如左手比 V＝A 群圍住左邊的紅點，右手握拳＝B 群收成一團），和遊戲裡兩手分群的規則一樣；手放下就照最後的手印繼續。模擬結果與 v0.46 相同。</p>')
open(out,'w',encoding='utf-8').write(s);print('ok')
