import sys
src,out=sys.argv[1:3]
s=open(src,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a);assert n==cnt,(a[:60],n);s=s.replace(a,b)
rep('<title>DRONE 原型 v0.42・首頁分類</title>','<title>DRONE 原型 v0.43・首頁遮罩</title>')
rep('class="brand">DRONE<small>原型 v0.42','class="brand">DRONE<small>原型 v0.43')
rep('<p class="tag">原型 v0.42</p>','<p class="tag">原型 v0.43</p>')
rep('<summary>版本更新紀錄</summary>','<summary>版本更新紀錄</summary><p>原型 v0.43・首頁遮罩：首頁背後加一層半透明遮罩，遊戲畫面變暗、變模糊；遮罩上有慢慢轉的雷達掃描、往前飄的網格和閃爍的光點。系統設定「減少動態效果」時只留靜態遮罩。遊戲本身和 v0.42 相同。</p>')
css='''<style>
#menu{background:radial-gradient(ellipse at 30% 20%,rgba(14,34,30,.80),rgba(3,7,6,.90));-webkit-backdrop-filter:blur(6px) saturate(.6);backdrop-filter:blur(6px) saturate(.6)}
#menu::before,#menu::after,#menu .mFx{content:"";position:fixed;inset:0;pointer-events:none;z-index:0}
#menu::before{background:conic-gradient(from 0deg at 50% 50%,transparent 0deg 290deg,rgba(127,224,160,.03) 320deg,rgba(127,224,160,.11) 359deg,transparent 360deg);inset:-50vmax;animation:mSweep 9s linear infinite;mix-blend-mode:screen}
#menu::after{background-image:linear-gradient(rgba(127,224,160,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(127,224,160,.07) 1px,transparent 1px);background-size:56px 56px;animation:mGrid 14s linear infinite;-webkit-mask-image:radial-gradient(ellipse at 50% 45%,#000 20%,transparent 75%);mask-image:radial-gradient(ellipse at 50% 45%,#000 20%,transparent 75%)}
#menu .mFx{background-image:radial-gradient(circle,rgba(57,230,255,.9) 0 1.5px,transparent 2.5px),radial-gradient(circle,rgba(234,111,174,.8) 0 1.5px,transparent 2.5px);background-size:230px 170px,310px 260px;background-position:0 0,120px 80px;animation:mDots 22s linear infinite,mBlink 3.2s ease-in-out infinite;opacity:.5}
#menu .wrap{position:relative;z-index:1}
@keyframes mSweep{to{transform:rotate(360deg)}}
@keyframes mGrid{to{background-position:0 56px,56px 0}}
@keyframes mDots{to{background-position:230px 170px,-190px 340px}}
@keyframes mBlink{50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){#menu::before,#menu::after,#menu .mFx{animation:none}#menu::before{opacity:.5}}
</style>
</head>'''
rep('</head>',css)
rep('<div id="menu" class="show"><div class="wrap">','<div id="menu" class="show"><div class="mFx" aria-hidden="true"></div><div class="wrap">')
open(out,'w',encoding='utf-8').write(s);print('ok')
