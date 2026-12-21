import {games,solution,nextStageText} from './game.mjs'
import {avatar,art} from './art.mjs'
import {board,label,lowTrack,action,esc,hearts,stageLabel} from './views.mjs'
import {icon} from './icons.mjs'

const seconds=ms=>Math.max(0,Math.ceil(ms/1000))
function intro(competitive){
  return `<div class="intro">
    <div class="swatch low">${art('low')}</div>
    <h1>Low to High</h1>
    <p>Memorize the grid for 3 seconds. Tap the hidden numbers from lowest to highest.</p>
    <p class="low-tip">2 lives · 3 stages per size · 10s to answer<br>${competitive?'Last player standing wins.':'How many stages can you survive?'}</p>
    <div class="countdown"></div>
  </div>`
}
function phase(q,now){
  if(q.closedAt!=null)return 'reveal'
  if(now<q.watch)return q.turn?'loading':'intro'
  if(now<q.answer)return q.data.tiles?'watch':'loading'
  return now<q.end?'answer':'expired'
}

function status(p,state){
  if(!p.lives)return 'Out'
  if(state==='reveal'){
    if(p.verdict==='clear')return 'Correct!'
    return p.verdict==='miss'?'Missed · −1 life':'Time’s up · −1 life'
  }
  if(!p.online)return 'Offline'
  if(p.locked)return 'Locked in'
  return state==='watch'?'Memorizing':state==='answer'?'Choosing…':'Get ready'
}
export function roster(players,state,q){
  return players.map(p=>`<article class="survivor ${!p.lives?'out':p.verdict|| (p.locked?'ready':'')}">
    ${avatar(p.avatar)}
    <div><b>${esc(p.name)}</b><span>${state==='reveal'&&q.mode!=='low'&&p.answer!=null?p.answer+' · ':''}${status(p,state)}</span></div>
    ${hearts(p.lives,q.sudden)}
  </article>`).join('')
}

export function createLowArena(root,r,{clock,sound,submit,expired}){
  const host=r.me==='host',solo=r.me==='solo'
  let q=r.question,players=r.players,me=players.find(p=>p.id===r.me)
  const observer=host||!me.lives
  const size=q.data.size,hidden=Array(size).fill('?'),picks=[]
  let state='',frame,lastCount,locked=!!me?.locked,redraw=true,stopped=false
  const name=solo?'Practice':host?'Round '+(r.index+1)+' / '+r.total:observer?'You’re out · Spectating':'Low to High'
  root.innerHTML=`<section class="${observer?'low-host':'low-play'} ${q.sudden?'sudden':''}">
    <div class="low-heading">${label(name+(host||solo?' · Low to High':''))}
      <div class="life-slot"></div>
    </div>
    <div class="low-stage"></div>
    ${host?`<button class="plain" data-do="stop">${icon('skip-forward',16)} End round</button>`:''}
  </section>`
  const area=root.querySelector('.low-stage')
  const lifeSlot=root.querySelector('.life-slot')
  function update(room,reconnected=false){
    q=room.question
    players=room.players
    me=players.find(p=>p.id===room.me)
    if(me?.locked)locked=true
    else if(reconnected&&locked&&q.closedAt==null)unlock()
    redraw=true
  }
  function enter(next){
    state=next
    redraw=true
    lastCount=null
    if(state==='intro'){
      area.innerHTML=intro(q.competitive)
      return
    }
    const watch=state==='watch',answer=state==='answer',reveal=state==='reveal'
    if(watch)sound('go')
    if(answer)sound('answer')
    if(reveal&&(!observer||host))sound(host||me.verdict==='clear'?'right':'wrong')
    let heading=watch?'Memorize '+size+' numbers':answer?observer?'Waiting for answers':games.low.prompt:state==='expired'?'Time’s up!':'Get ready'
    if(reveal){
      heading=observer?q.last?'Round complete':'Stage results':!me.lives?'Out of lives':me.verdict==='clear'?'Correct!':
        me.verdict==='timeout'?'Time’s up! −1 life':'Missed! −1 life'
    }
    const shown=watch||reveal
    const active=answer&&!observer&&!locked
    const tiles=shown?q.data.tiles:hidden
    const order=reveal?solution(q):active?picks:[]
    const footer=watch?(q.end-q.answer)/1000+' seconds to answer':
      reveal?!observer&&!me.lives?solo?'Practice over':'You’re out'+(q.last?'':' · Watch the survivors'):nextStageText(q):
      active?`<b id="progress">${picks.length} / ${size}</b>${action('undo','Undo','undo-2','white',!picks.length)}<b class="answer-seconds"></b>`:''
    area.innerHTML=`<div class="low-grid ${reveal?'review':state} ${reveal&&!observer&&me.verdict!=='clear'?'lost':''}">
      <div class="stage-strip"><b>${size} numbers</b><strong>${stageLabel(q)}</strong></div>
      ${lowTrack(q.level)}
      <h1>${heading}</h1>
      <div class="timer"><div></div></div>
      <div class="board" ${active?'':'inert'}>${board(tiles,order,!active,reveal)}</div>
      <div class="sub">${footer}</div>
    </div>${observer?'<div class="survivors"></div>':''}`
    if(state==='expired')expired()
  }
  function refresh(){
    redraw=false
    const alive=players.filter(p=>p.lives)
    const count=alive.filter(p=>p.locked).length
    lifeSlot.innerHTML=observer?`<span class="still-in">${alive.length} / ${players.length} left</span>`:hearts(me.lives,q.sudden)
    if(state==='intro')return
    if(observer)area.querySelector('.survivors').innerHTML=roster(players,state,q)
    if(state!=='answer'||(!locked&&!observer))return
    if(!observer){
      area.querySelector('h1').textContent='Locked in!'
      const deck=area.querySelector('.board')
      deck.inert=true
      deck.innerHTML=board(hidden,picks)
    }
    area.querySelector('.sub').innerHTML=`<b>${count} of ${alive.length} locked in</b><b class="answer-seconds"></b>`
  }
  function tick(){
    if(stopped)return
    const now=clock()
    const next=phase(q,now)
    if(next!==state)enter(next)
    if(redraw)refresh()
    if(state==='intro'){
      const num=seconds(q.watch-now)
      if(lastCount!==num){
        area.querySelector('.countdown').textContent=num>3?'Get ready':num
        if(num<=3)sound('tick')
        lastCount=num
      }
    }else{
      const answer=state==='answer',reveal=state==='reveal'
      const end=answer?q.end:reveal?q.until:q.answer
      const start=answer?q.answer:reveal?q.closedAt:q.watch
      const meter=area.querySelector('.timer div')
      meter.style.transform=`scaleX(${Math.max(0,Math.min(1,(end-now)/(end-start)))})`
      if(answer){
        const num=seconds(q.end-now)
        const counter=area.querySelector('.answer-seconds')
        if(counter&&counter.textContent!==num+'s')counter.textContent=num+'s'
        if(num<=3){
          meter.style.background='#ff7258'
          if(lastCount!==num&&!locked)sound('tick')
        }
        lastCount=num
      }
    }
    frame=requestAnimationFrame(tick)
  }
  function unlock(){
    if(me?.locked)return
    locked=false
    picks.length=0
    state=''
  }
  function input(act,arg){
    if(observer||locked||state!=='answer'||q.closedAt!=null||clock()>=q.end)return
    if(act==='undo')picks.pop()
    else if(act==='tile'&&!picks.includes(+arg))picks.push(+arg)
    else return
    area.querySelector('.board').innerHTML=board(hidden,picks)
    area.querySelector('#progress').textContent=`${picks.length} / ${size}`
    area.querySelector('[data-do=undo]').disabled=!picks.length
    if(picks.length===size){
      locked=true
      redraw=true
      submit([...picks])
    }
  }
  tick()
  return {update,input,unlock,destroy(){stopped=true;cancelAnimationFrame(frame)}}
}
