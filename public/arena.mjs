import {art,grid,street,drawStreet} from './art.mjs'
import {games,solution,nextStageText,levelCount,houseDrop,livesText} from './game.mjs'
import {keypad,label,hearts,many,stageLabel,tally,endlessTip} from './views.mjs'
import {icon} from './icons.mjs'
import {createLowArena,roster} from './low-arena.mjs'

export function createArena(root,r,controls) {
  if(r.question.mode==='low')return createLowArena(root,r,controls)
  const {clock,submit,expired,sound}=controls
  const host=r.me==='host',solo=r.me==='solo'
  let q=r.question,players=r.players,me=players.find(p=>p.id===r.me)
  const observer=host||!me.lives,head=q.mode==='head',game=games[q.mode]
  let digits='',stage='',locked=!!me?.locked,frame,lastCount,lastDraw=0,done=false,dirty=true
  const name=host?'Round '+(r.index+1)+' / '+r.total+' · ':solo?(q.endless?'Endless · ':'Practice · '):observer?'Spectating · ':''
  root.innerHTML=`<section class="arena count-run ${observer?'low-host':''} ${q.sudden?'sudden':''}">
    <div class="low-heading">${label(name+game.name)}<div class="life-slot"></div></div>
    <div class="low-stage">
      <div class="count-play">
        <div class="stage-strip"><b>Level ${q.level+1} of ${levelCount(q.mode)}</b><strong>${stageLabel(q)}</strong><span id="seconds" hidden></span></div>
        <div class="timer"><div></div></div>
        <div id="stage"></div>
      </div>
      ${observer?`<div class="survivors ${many(players)}"></div>`:''}
    </div>
    ${host?`<button class="plain" data-do="stop">${icon('skip-forward',16)} End round</button>`:''}
  </section>`
  const area=root.querySelector('#stage'),counter=root.querySelector('#seconds')
  const meter=root.querySelector('.timer div')
  function update(room,reconnected=false){
    q=room.question
    players=room.players
    me=players.find(p=>p.id===r.me)
    if(me?.locked)locked=true
    else if(reconnected)locked=false
    dirty=true
  }
  function refresh(){
    dirty=false
    const active=players.filter(p=>p.lives)
    root.querySelector('.life-slot').innerHTML=observer?`<span class="still-in">${active.length} / ${players.length} left</span>`:q.endless?tally(me):hearts(me.lives,q.sudden,q.rules.lives)
    if(observer)root.querySelector('.survivors').innerHTML=roster(players,stage,q)
    const waiting=area.querySelector('.lock-count')
    if(waiting)waiting.textContent=active.filter(p=>p.locked).length+' of '+active.length+' locked in'
  }
  function picture(reveal){
    if(!head)return `<div class="stage-grid">${grid(reveal?q.data.boxes:[],reveal)}</div>`
    return `<div class="scene">${reveal?street({initial:solution(q)},0):street({waves:[],step:1},3000)}</div>`
  }
  function review(){
    const answer=solution(q)
    const result=head?answer+' inside':answer+' boxes'
    const outcome=observer?'':!me.lives?'Out of lives':me.verdict==='clear'?'Correct!':(me.verdict==='timeout'?'Time’s up!':'Missed!')+(q.endless?'':' −1 life')
    const detail=observer?'':`<p class="verdict ${me.verdict}">${outcome}${me.answer!=null?' · You chose '+me.answer:''}</p>`
    return `<h1>${result}</h1>${picture(true)}${detail}<p class="next-hint">${!observer&&!me.lives?(solo?'Practice over':q.last?'Round complete':'You’re out · Watch who’s left'):nextStageText(q)}</p>`
  }
  function enter(next){
    stage=next
    dirty=true
    lastCount=null
    area.dataset.step=stage
    counter.hidden=!['answer','locked'].includes(stage)
    if(next==='intro'){
      area.innerHTML=`<div class="intro"><div class="swatch ${q.mode}">${art(q.mode)}</div><h1>${game.name}</h1><p>${game.rules}</p><p class="low-tip">${q.endless?endlessTip(q):`${livesText(q.rules.lives)} · 3 stages per level · ${q.rules.answer}s to answer`}</p><div class="countdown"></div></div>`
    }else if(next==='watch'){
      sound('go')
      area.innerHTML=head?'<h1>Count the people</h1><div class="scene"></div>':`<h1>Count the boxes</h1><div class="stage-grid">${grid(q.data.boxes)}</div>`
    }else if(next==='answer'){
      sound('answer')
      area.innerHTML=`<h1>${game.prompt}</h1>`+(observer?picture(false)+'<p class="lock-count"></p>':`<output class="number" aria-live="polite">${digits||'–'}</output>${keypad()}`)
      const button=area.querySelector('[data-do=submit]')
      if(button)button.disabled=!digits
    }else if(next==='locked'){
      area.innerHTML=`<div class="locked">${icon('circle-check',74)}<h1>Locked in!${digits?' · '+digits:''}</h1><p class="lock-count"></p></div>`
    }else if(next==='reveal'){
      if(host||!observer)sound(host||me.verdict==='clear'?'right':'wrong')
      area.innerHTML=review()
    }else if(next==='loading'){
      area.innerHTML='<h1>Get ready</h1>'
    }else{
      area.innerHTML='<h1>Time’s up!</h1>'
      expired()
    }
  }
  function tick(){
    if(done)return
    const now=clock(),ready=q.data.boxes||q.data.waves
    const next=q.closedAt!=null?'reveal':now<q.watch?q.turn?'loading':'intro':now<q.answer?ready?'watch':'loading':now>=q.end?'end':locked?'locked':'answer'
    if(next!==stage)enter(next)
    if(dirty)refresh()
    const [end,total]=stage==='reveal'?[q.until,q.until-q.closedAt]:now<q.watch?[q.watch,q.intro]:now<q.answer?[q.answer,q.answer-q.watch]:[q.end,q.end-q.answer]
    const left=Math.max(0,end-now)
    meter.style.transform=`scaleX(${Math.min(1,left/total)})`
    meter.style.background=stage==='reveal'?'#49d6a7':stage==='answer'&&left<3000?'#ff7258':stage==='watch'?'#ffdb41':'#8662ff'
    if(stage==='intro'||!counter.hidden){
      const t=Math.ceil(left/1000)
      if(lastCount!==t){
        lastCount=t
        if(stage==='intro')area.querySelector('.countdown').textContent=t>3?'Get ready':t
        else counter.textContent=t+'s'
        if(t<=3&&!locked)sound('tick')
      }
    }else if(stage==='watch'&&head&&now-lastDraw>=14){
      const elapsed=now-q.watch
      drawStreet(area.querySelector('.scene'),q.data,elapsed)
      if(elapsed>=houseDrop&&lastDraw<q.watch+houseDrop)area.querySelector('h1').textContent=q.level>=2?'Watch both sides':'Watch who enters and leaves'
      lastDraw=now
    }
    frame=requestAnimationFrame(tick)
  }
  function input(act,arg){
    if(observer||stage!=='answer'||locked||q.closedAt!=null||clock()>=q.end)return
    if(act==='submit'&&digits!==''){
      locked=true
      sound('lock')
      return submit(+digits)
    }
    if(act==='erase')digits=digits.slice(0,-1)
    if(act==='key'&&digits.length<2)digits=digits==='0'?arg:digits+arg
    area.querySelector('output').textContent=digits||'–'
    area.querySelector('[data-do=submit]').disabled=digits===''
  }
  tick()
  return {update,input,unlock(){if(!me?.locked)locked=false},destroy(){done=true;cancelAnimationFrame(frame)}}
}
