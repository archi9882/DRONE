import sys
src,mj,out=sys.argv[1:4]
s=open(src,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a);assert n==cnt,(a[:60],n);s=s.replace(a,b)
rep('<title>DRONE 原型 v0.41・手勢層與組合技</title>','<title>DRONE 原型 v0.42・首頁分類</title>')
rep('class="brand">DRONE<small>原型 v0.41','class="brand">DRONE<small>原型 v0.42')
rep('<p class="tag">原型 v0.41</p>','<p class="tag">原型 v0.42</p>')
rep('<summary>版本更新紀錄</summary>','<summary>版本更新紀錄</summary><p>原型 v0.42・首頁分類：首頁改成左邊一欄功能分類（手勢對戰、教學與關卡、對戰 NPC、朋友對戰、沙盒、回放、設定），右邊只顯示選到的那一類；會記住上次選的分類。挑戰模式、造型與更新紀錄收進「設定」。遊戲規則與模擬和 v0.41 相同。</p>')
css='''<style>
#menu{place-items:start center}
#menu .wrap{width:min(940px,100%);padding-top:8px}
#menu .mHead{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:16px}
#menu .mHead h1{font-size:clamp(34px,6vw,48px)}#menu .mHead .tag{margin:0}#menu .mHead #btnResume{order:9;margin-left:auto}
#menu .mBody{display:grid;grid-template-columns:210px minmax(0,1fr);gap:18px;align-items:start}
#menu .mRail{display:flex;flex-direction:column;gap:4px;position:sticky;top:0}
#menu .mRail button{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;min-height:52px;padding:8px 12px;border-radius:8px;background:transparent;border:1px solid transparent;color:var(--mute);cursor:pointer}
#menu .mRail button b{font-size:15px;color:var(--ink)}#menu .mRail button small{font-size:12px}
#menu .mRail button:hover{border-color:var(--line)}#menu .mRail button.on{background:rgba(17,28,25,.95);border-color:var(--ok)}#menu .mRail button.on b{color:var(--ok)}
#menu .mPan h2{font:700 22px "Chakra Petch","Noto Sans TC",sans-serif;margin:4px 0 6px}#menu .mLead{color:var(--mute);margin:0 0 14px;font-size:14px}
#menu .mPan .vlog{margin-top:16px}#menu .mPan .fac{margin-top:14px}
@media(max-width:640px){#menu{padding:10px}#menu .mBody{grid-template-columns:92px minmax(0,1fr);gap:10px}#menu .mRail button{padding:8px;min-height:48px}#menu .mRail button small{display:none}#menu .mRail button b{font-size:13px}#menu .mPan h2{font-size:18px}}
</style>
</head>'''
rep('</head>',css)
m=open(mj,encoding='utf-8').read()
rep('\nui();requestAnimationFrame(frame);r3Start();','\n'+m+'\nui();requestAnimationFrame(frame);r3Start();')
open(out,'w',encoding='utf-8').write(s);print('ok')
