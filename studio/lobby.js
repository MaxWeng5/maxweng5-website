{
const modal=document.createElement('dialog')
modal.id='lobby'
modal.innerHTML=`<style>
#lobby{width:min(570px,93vw);max-height:90dvh;background:#f8f6ef;color:#201f1c;padding:clamp(18px,4vw,34px);border:0;border-radius:22px;text-align:left}
#lobby::backdrop{background:#151413af;backdrop-filter:blur(6px)}
#lobby button{float:right;border:1px solid #bbb;border-radius:50%;width:40px;height:40px;font:24px Arial;background:transparent;cursor:pointer;color:inherit}
#lobby h2{font:bold 32px/1.3 system-ui;margin:12px 0 24px}
#lobby .game{display:flex;align-items:center;gap:16px;padding:18px 0;border-top:1px solid #ccc9bf;font:600 18px system-ui}
#lobby .pip{font:32px Georgia;width:42px;text-align:center}
#lobby .game:nth-of-type(even) .pip{color:#d63a24}
#lobby .meta{margin-left:auto;font:14px system-ui;color:#5d5850}
#lobby .launch{display:block;background:#1b1b19;color:white;text-align:center;font:bold 16px system-ui;padding:16px;border-radius:12px;margin:8px 0 22px;text-decoration:none}
#lobby .future{font:14px/1.6 system-ui;color:#615e57;border:1px dashed #aaa79d;border-radius:12px;padding:14px}
</style><button aria-label="关闭 / Close">×</button><small>MAX W.　/　ARCADE</small><h2 data-en="Game lobby">游戏大厅</h2>
<div class="game"><span class="pip">♠</span><span data-en="Gan Deng Yan">干瞪眼</span><span class="meta" data-en="Multiplayer">多人对局</span></div>
<div class="game"><span class="pip">♥</span><span data-en="Dou Dizhu">斗地主</span><span class="meta" data-en="3 players">3 人</span></div>
<div class="game"><span class="pip">♣</span><span data-en="Shuang Kou">双扣</span><span class="meta" data-en="4 players">4 人</span></div>
<a class="launch" href="https://play.maxweng5.com/" data-en="Open card room and choose a game ↗">进入牌桌，选择玩法 ↗</a>
<div class="future" data-en="Coming soon · New games will appear here.">筹备中　·　新游戏上线后会出现在这里。</div>`
document.body.append(modal)
modal.querySelector('button').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}}
document.querySelectorAll('main a[href="https://play.maxweng5.com/"]').forEach(a=>a.onclick=e=>{if(modal.showModal&&!e.metaKey&&!e.ctrlKey){e.preventDefault();modal.showModal()}})
}
