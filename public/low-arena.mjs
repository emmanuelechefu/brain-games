import {games,regularStages,stagesPerLevel,solution,nextStageText,livesText} from './game.mjs'
import {avatar,art} from './art.mjs'
import {placeText} from './bible.mjs'
import {optionLetters,board,label,lowTrack,esc,many,hearts,stageLabel,tally,endlessTip} from './views.mjs'
import {icon} from './icons.mjs'
import {introFoot} from './intro.mjs'
import {nearMiss} from './limit.mjs'
import {tapsRight} from './training.mjs'

const seconds=ms=>Math.max(0,Math.ceil(ms/1000))
function intro(q){
  const {competitive,rules,endless,brief}=q
  return `<div class="intro">
    <div class="swatch low">${art('low')}</div>
    <h1>Low to High</h1>
    <p>${brief?brief.text:`Memorize the grid for ${rules.reveal} ${rules.reveal===1?'second':'seconds'}. Tap the hidden numbers from lowest to highest. One wrong tap ${endless?'ends that grid':'costs a life'}.`}</p>
    <p class="low-tip">${brief?brief.tip:endless?endlessTip(q):`${livesText(rules.lives)} · ${stagesPerLevel('low')} stages per size · ${rules.answer}s to answer<br>${competitive?'Last player standing wins.':'How many stages can you survive?'}`}</p>
    <div class="intro-foot"></div>
  </div>`
}
function phase(q,now){
  if(q.held)return 'intro'
  if(q.closedAt!=null)return 'reveal'
  if(now<q.watch)return q.turn?'loading':'intro'
  if(now<q.answer)return q.data.tiles?'watch':'loading'
  return now<q.end?'answer':'expired'
}

function status(p,state,mode){
  if(!p.lives)return 'Out'
  if(state==='reveal'){
    if(p.verdict==='clear')return 'Correct!'
    if(p.verdict==='fast')return 'Fastest · '+(p.gained?'+1 life':'lives full')
    if(p.verdict==='slow')return 'Slowest · −1 life'
    return p.verdict==='miss'?'Missed · −1 life':'Time’s up · −1 life'
  }
  if(p.verdict==='miss')return 'Missed · −1 life'
  if(!p.online)return 'Reconnecting…'
  if(p.locked)return 'Locked in'
  return state==='watch'?mode==='read'?'Reading':'Memorizing':state==='answer'?'Choosing…':'Get ready'
}
export const tookText=ms=>(ms/1000).toFixed(2)+'s'
export function roster(players,state,q){
  return players.map(p=>`<article class="survivor ${!p.lives?'out':p.verdict|| (p.locked?'ready':'')}">
    ${avatar(p.avatar)}
    <div><b>${esc(p.name)}</b><span>${state==='reveal'&&!['low','word','pattern'].includes(q.mode)&&p.answer!=null?(q.mode==='read'?optionLetters[p.answer]:q.mode==='verse'?placeText([p.answer]):p.answer)+' · ':''}${status(p,state,q.mode)}${state==='reveal'&&q.mode==='word'&&p.took!=null?' · '+tookText(p.took):''}</span></div>
    ${hearts(p.lives,q.sudden,q.rules.lives)}
  </article>`).join('')
}

export function createLowArena(root,r,{clock,sound,submit,expired}){
  const host=r.me==='host',solo=r.me==='solo'
  let q=r.question,players=r.players,me=players.find(p=>p.id===r.me)
  const observer=host||!me.lives
  const size=q.data.size,missed=()=>!observer&&me.verdict==='miss'
  let taps=r.taps||[],state='',frame,lastCount,redraw=true,stopped=false,missHeard=missed()
  const name=solo?q.training?'Training':q.endless?'Endless':'Practice':host?'Round '+(r.index+1)+' / '+r.total:observer?'You’re out · Spectating':'Low to High'
  root.innerHTML=`<section class="${observer?'low-host':'low-play'} ${q.sudden?'sudden':''}">
    <div class="low-heading">${label(name+(host||solo?' · Low to High':''))}
      <div class="life-slot"></div>
    </div>
    <div class="low-stage"></div>
    ${host?`<button class="plain" data-do="stop">${icon('skip-forward',16)} End round</button>`:''}
  </section>`
  const area=root.querySelector('.low-stage')
  const lifeSlot=root.querySelector('.life-slot')
  function update(room){
    q=room.question
    players=room.players
    me=players.find(p=>p.id===room.me)
    taps=room.taps||[]
    if(missed()&&!missHeard){
      missHeard=true
      sound('wrong')
    }
    redraw=true
  }
  function enter(next){
    state=next
    redraw=true
    lastCount=null
    if(state==='intro'){
      area.innerHTML=intro(q)
      return
    }
    const watch=state==='watch',answer=state==='answer',reveal=state==='reveal'
    if(watch)sound('go')
    if(answer)sound('answer')
    if(reveal&&(!observer||host)&&!missHeard)sound(host||me.verdict==='clear'?'right':'wrong')
    let heading=watch?'Memorize '+size+' numbers':answer?observer?'Waiting for answers':games.low.prompt:state==='expired'?'Time’s up!':'Get ready'
    if(reveal){
      heading=observer?q.last?'Round complete':'Stage results':!me.lives?'Out of lives':me.verdict==='clear'?'Correct!':
        q.training&&nearMiss(size,tapsRight(q,taps.map(([i])=>i)))?'So close!':(me.verdict==='timeout'?'Time’s up!':'Missed!')+(q.endless?'':' −1 life')
    }
    const shown=watch||reveal
    const active=answer&&!observer&&!me.locked
    const picks=observer?[]:taps.map(([i])=>i)
    const tiles=shown?q.data.tiles:Array(size).fill('?')
    if(!shown&&!observer)for(const [i,number] of taps)tiles[i]=number
    const order=reveal?solution(q):picks
    const wrong=missed()?picks.at(-1):-1
    const footer=watch?(q.end-q.answer)/1000+' seconds to answer':
      reveal?!observer&&!me.lives?solo?'Practice over':'You’re out'+(q.last?'':' · Watch who’s left'):nextStageText(q):
      active?`<b id="progress">${picks.length} / ${size}</b><b class="answer-seconds"></b>`:''
    area.innerHTML=`<div class="low-grid ${reveal?'review':state} ${reveal&&!observer&&me.verdict!=='clear'?'lost':''}">
      <div class="stage-strip"><b>${size} numbers</b><strong>${q.sudden?icon('zap',16):''}${stageLabel(q)}</strong></div>
      ${q.endless?'':lowTrack(q.level)}
      <h1>${reveal&&!observer?icon(me.verdict==='clear'?'circle-check':'circle-x',24)+' ':''}${heading}</h1>
      <div class="timer"><div></div></div>
      <div class="board" ${active?'':'inert'}>${board(tiles,order,!active,reveal,wrong)}</div>
      <div class="sub">${footer}</div>
    </div>${observer?`<div class="survivors ${many(players)}"></div>`:''}`
    if(reveal&&!q.training&&!q.endless&&!q.last&&q.turn===regularStages(q.mode)-1&&(observer||me.lives))
      area.querySelector('.sub').classList.add('death-next')
    if(state==='expired')expired()
  }
  function refresh(){
    redraw=false
    const alive=players.filter(p=>p.lives)
    const count=alive.filter(p=>p.locked).length
    lifeSlot.innerHTML=observer?`<span class="still-in">${alive.length} / ${players.length} left</span>`:q.endless?tally(me):hearts(me.lives,q.sudden,q.rules.lives)
    if(state==='intro')return
    if(observer)area.querySelector('.survivors').innerHTML=roster(players,state,q)
    if(state!=='answer')return
    if(!observer){
      showTaps()
      if(!me.locked){
        area.querySelector('#progress').textContent=`${taps.length} / ${size}`
        return
      }
      area.querySelector('h1').textContent=!missed()?'Locked in!':me.lives?'Wrong number! −1 life':'Out of lives'
      area.querySelector('.low-grid').classList.toggle('lost',missed())
      area.querySelector('.board').inert=true
    }
    area.querySelector('.sub').innerHTML=`<b>${count} of ${alive.length} locked in</b><b class="answer-seconds"></b>`
  }
  // Change tiles in place. Replacing a button mid-press would drop that tap.
  function showTaps(){
    const tiles=area.querySelectorAll('.tile')
    for(const [n,[i,number]] of taps.entries()){
      const tile=tiles[i]
      if(tile.classList.contains('picked'))continue
      tile.textContent=number
      tile.setAttribute('aria-label',tile.getAttribute('aria-label').replace('?',number))
      tile.classList.add('picked')
      if(missed()&&n===taps.length-1)tile.classList.add('miss')
      tile.disabled=true
    }
  }
  function tick(){
    if(stopped)return
    const now=clock()
    const next=phase(q,now)
    if(next!==state)enter(next)
    if(redraw)refresh()
    if(state==='intro')introFoot(area.querySelector('.intro-foot'),q,host,now,sound)
    else{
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
          if(lastCount!==num&&!me?.locked)sound('tick')
        }
        lastCount=num
      }
    }
    frame=requestAnimationFrame(tick)
  }
  function input(act,arg){
    if(act!=='tile'||observer||me.locked||state!=='answer'||q.closedAt!=null||clock()>=q.end)return
    submit(+arg)
  }
  tick()
  // Taps live on the server, so a rejected one leaves nothing to undo here.
  return {update,input,unlock(){},destroy(){stopped=true;cancelAnimationFrame(frame)}}
}
