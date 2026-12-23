"use client"
import {useState,useEffect,useRef} from 'react'
import {games,size,rank,order,move,suggest,beats,hand} from '../game.mjs'
function Card({x,onClick,up}){
 x=x%54;let s='♠♥♣♦'[x%4],v=x>=52?x===52?'小':'大':'3 4 5 6 7 8 9 10 J Q K A 2'.split(' ')[x>>2]
 return <button onClick={onClick} className={'card '+(up?'up':'')} style={{color:x%2?'#d44633':'#142e29'}}><small>{v}<br/>{x>=52?'★':s}</small>{x>=52?'★':s}<small>{v}<br/>{x>=52?'★':s}</small></button>
}
export default function Page({local:offline=false}){
 const [solo,setSolo]=useState(false)
 const local=offline||solo
 const [mode,setMode]=useState('g'),[count,F]=useState(3),[hot,H]=useState(false),[cover,B]=useState(false)
 const [r,R]=useState(),[name,N]=useState(''),[id,I]=useState(''),[cards,C]=useState([]),[msg,M]=useState(''),busy=useRef(false),timer=useRef(),rules=useRef()
 function say(t){M(t);clearTimeout(timer.current);timer.current=setTimeout(()=>M(''),3000)}
 const m=r?(r.mode||'g'):mode,n=m==='g'?count:size[m]
 const me=local?(hot&&r?.live?r.turn:0):r?.me
 function localAct(q,b){
 try{move(q,b);R(q);C([]);M('');B(hot&&q.live)}catch(e){say(String(e))}
 }
 async function send(a,room=r?.id||id,bid){
 if(local){
 busy.current=false
 if(a==='leave'){R(null);B(false);C([]);return}
 let q=a==='create'?{mode,ps:Array.from({length:n},(_,key)=>({key,h:[],wins:0,name:hot?'玩家 '+(key+1):['我','小满','阿栗','橘子','大熊','可乐'][key]}))}:structuredClone(r)
 localAct(q,{key:a==='start'||a==='create'?0:me,a:a==='create'?'start':a,cards,bid});return
 }
 if(busy.current&&a==='sync')return
 let seq=busy.current={}
 try{
 let key=localStorage.player ||= Array.from(crypto.getRandomValues(new Uint8Array(18)),v=>v.toString(16).padStart(2,'0')).join('')
 let b=await (await fetch('/table',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,key,mode,bid,id:room,name,cards,rev:r?.rev}),signal:AbortSignal.timeout(7000)})).json()
 if(seq!==busy.current)return
 if(b.error){
 if(/重新加入|关闭|不存在/.test(b.error)){localStorage.removeItem('room');R(null)}
 return say(b.error)}
 if(a==='leave'){localStorage.removeItem('room');history.replaceState(null,'','/');I('');R(null);C([]);return}
 localStorage.room=b.id;localStorage.nick=b.ps[b.me].name
 if(a!=='sync')C([])
 R(b)
 }catch{say('网络异常，请检查连接')}finally{if(seq===busy.current)busy.current=false}
 }
 useEffect(()=>{if(local)return;N(localStorage.nick||'');let q=location.hash.slice(1);I(q);if(localStorage.room&&(!q||q===localStorage.room))send('sync',localStorage.room)},[])
 useEffect(()=>{if(local||!r)return;let t=setInterval(()=>send('sync'),1200);return()=>clearInterval(t)},[local,r?.id])
 let mine=r?.live&&r.turn===me
 useEffect(()=>{
 if(!local||hot||!r?.live||mine)return
 let t=setTimeout(()=>{
 const q=structuredClone(r),key=q.turn,h=q.ps[key].h
 if(q.bidding){
 const strength=h.filter(x=>rank(x)>=12).length
 return localAct(q,{a:'bid',key,bid:Math.min(3,q.high+1)<=strength?q.high+1:0})
 }
 let c=suggest(h,q.last,m)
 if(q.last&&c&&c.length<h.length&&(m==='s'&&q.last.i%2===key%2||m==='d'&&key!==q.boss&&q.last.i!==q.boss))c=null
 localAct(q,{key,a:c?'play':'pass',cards:c})
 },920);return()=>clearTimeout(t)
 },[r])
 const h=r?.ps[me]?.h||[],p=hand(cards,m,r?.last)
 const cap=size[m],min=m==='g'?2:cap
 const labels={g:'2–6 人 · 摸完只打手牌',d:'3 人 · 叫分抢地主',s:'4 人 · 对家组队'}
 const role=i=>m==='s'?(i%2?'蓝队':'金队'):m==='d'?(r.bidding?(r.bids[i]==null?'待叫':r.bids[i]?r.bids[i]+' 分':'不叫'):r.boss==null?'':i===r.boss?'地主':'农民'):''
 const show=c=><div className="hand">{c?.map(x=><Card key={x} x={x}/>)}</div>
 return <><header><strong>♠　{offline?'离线':solo?'人机':'好友'}牌桌{r?' · '+games[m]:''}</strong><button onClick={()=>rules.current.showModal()}>ⓘ 玩法规则</button></header>
 {!r?<main><div className="fan"><Card x={45}/><Card x={44}/><Card x={47}/><span>✦</span><span>✦</span></div>
 <h1>{games[m]}</h1><p>{labels[m]}</p>
 <section><div className="choices">{Object.keys(games).map(k=><button key={k} className={m===k?'chosen':''} onClick={()=>setMode(k)}>{games[k]}</button>)}</div>
 {!offline&&<div className="choices modeTabs">{['真人联机','人机对战'].map((v,j)=><button key={v} aria-pressed={solo===!!j} className={solo===!!j?'chosen':''} onClick={()=>{busy.current=false;setSolo(!!j);M('')}}>{v}</button>)}</div>}
 {local?<>{offline&&<div className="choices">{['人机对战','同机轮流'].map((v,j)=><button key={j} className={hot===!!j?'chosen':''} onClick={()=>H(!!j)}> {v}</button>)}</div>}
 {!hot&&<p className="soloNote">{m==='s'?'阿栗是你的搭档，合力对战另外两位电脑玩家。':m==='d'?'与两位电脑玩家轮流叫分，争当地主。':'选择总人数，包含你和 '+(n-1)+' 位电脑玩家。'}</p>}
 {m==='g' &&<div className="choices">{[2,3,4,5,6].map(k=><button key={k} className={k===count?'chosen':''} onClick={()=>F(k)}>{k}人</button>)}</div>}
 <button className="gold" onClick={()=>send('create')}>{hot?'开始游戏':'开始人机对战'}</button></>:<>
 <label>你的昵称</label><input placeholder="输入昵称" value={name} maxLength={10} onChange={e=>N(e.target.value)}/>
 <button className="gold" onClick={()=>send('create')}>＋ 创建{games[m]}房间</button>
 <aside>有房间码？直接加入，自动识别游戏</aside><div className="row"><input inputMode="numeric" placeholder="6 位房间码" value={id} onChange={e=>I(e.target.value.replace(/\D/g,'').slice(0,6))}/><button onClick={()=>send('join')}>加入 →</button></div></>}</section></main>:
 <article><div className="row">{local?<b>{hot?'同机轮流':'人机对战'}</b>:<button onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+'/#'+r.id);say('邀请链接已复制')}catch{say('请分享房间码 '+r.id)}}}>房间 {r.id}　⧉ 邀请</button>}<button onClick={()=>{if(!r.live||confirm('退出会结束当前对局，确定退出？'))send('leave')}}>退出</button></div>
 <div className="players">{r.ps.map((x,i)=><div key={i} className={r.live&&i===r.turn?'active':''}><b className={m==='s'&&i%2?'blue':'yellow'}>{role(i)}</b> {i===0&&!local?'♛ ':''}{x.name}{!hot&&!local&&i===me?'（我）':''}<br/>{r.finish?.includes(i)?'第 '+(r.finish.indexOf(i)+1)+' 名 · ':r.live?(local?x.h.length:x.n)+' 张 · ':''}{x.wins} 胜</div>)}</div>
 {!r.live?<><h2>{r.result||(r.win!=null?r.ps[r.win].name+' 获胜！':r.log||'等待好友加入')}</h2>{r.win!=null&&show(r.last.c)}
 {!local&&<p>{r.ps.length} / {cap} 人 · {r.ps.length<min?'还差 '+(min-r.ps.length)+' 人':'可以开始'} </p>}{!me?<button className="gold" disabled={r.ps.length<min} onClick={()=>send('start')}>{r.win!=null?'再来一局':'开始游戏'}</button>:'等待房主开局'}</>:
 cover?<><h2>请交给 {r.ps[me].name}</h2><button className="gold" onClick={()=>B(false)}>查看我的手牌</button></>:<>
 {m==='d'&&!r.bidding&&<div className="kitty">底牌 · {r.high} 分 {(local?r.d:r.bottom)?.map(x=><Card key={x} x={x}/>)}</div>}
 <p>{m==='g'?'牌堆 '+(local?r.d.length:r.d)+' 张 · ':''}{r.log}</p>
 {r.last?<><b>{r.ps[r.last.i].name} · {r.last.t}</b>{show(r.last.c)}</>:<b>{r.bidding?'叫分决定地主':'自由出牌'}</b>}
 <h3>{mine?(hot?r.ps[me].name:'你')+'的回合':'等待 '+r.ps[r.turn].name+(r.bidding?' 叫分':' 出牌')}</h3>
 <div className="hand">{[...h].sort(order).map(x=><Card key={x} x={x} up={cards.includes(x)} onClick={()=>{if(mine&&!r.bidding)C(cards.includes(x)?cards.filter(y=>y!==x):[...cards,x])}}/>)}</div>
 {r.bidding?<div className="actions">{[0,1,2,3].map(v=><button key={v} disabled={!mine||v>0&&v<=r.high} onClick={()=>send('bid',r.id,v)}>{v?v+' 分':'不叫'}</button>)}</div>:
 <><div className="actions"><button disabled={!mine||!r.last} onClick={()=>send('pass')}>过牌</button><button disabled={!mine} onClick={()=>{let c=suggest(h,r.last,m);C(c||[]);if(!c)say('没有找到可出的牌')}}>提示</button><button disabled={!cards.length} onClick={()=>C([])}>重选</button><button className="gold" disabled={!mine||!cards.length} onClick={()=>send('play')}>出牌</button></div>
 <p>{cards.length?beats(p,r.last,m)?p.t:'牌型不符或点数不够大':''}</p></>}</>}</article>}
 <dialog ref={rules}><h2>{games[m]}玩法</h2>
 {m==='g'?<>先手 6 张，其余 5 张。单张和对子只大一级，2 可跨级。顺子至少三张，不含 2。王可替牌，不能单出。三张、四张同点数为炸弹，双王最大。<p>其余人都过后，从最后出牌的人开始每人补一张，按顺序摸完为止。牌堆空后只打手牌，不洗回弃牌。</p></>:<>
 {m==='d'?<>每人 17 张，轮流叫 1–3 分或不叫，必须高于前次。最高分拿 3 张底牌并先出，3 分即定，全不叫重发。地主单独对战两名农民，一人出完本方获胜。<p>支持三带单、三带对、飞机带等量单牌或对子、四带两张或两对。四张炸弹，大小王火箭最大。</p></>:<>两副牌每人 27 张，按入座顺序第 1、3 位为金队，第 2、4 位为蓝队。有人出完且无人压牌，由对家接风。头游的队友第二出完为双扣，第三为单扣，最后为平扣。<p>四到八张同点数为炸弹，张数优先。三王压六张炸，四王最大。三张不带牌。</p></>}
 单张、对子、三张、五张起顺子、三组起连对、两组起连三。3 最小，大王最大。连续牌型不含 2 和王。同型同长度比点数，炸弹可压普通牌。只记胜场。</>}
 <button className="gold" onClick={()=>rules.current.close()}>知道了</button></dialog>{msg&&<output>{msg}</output>}</>
}
