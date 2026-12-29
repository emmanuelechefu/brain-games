import {games} from './game.mjs'
import {colourTip,growingStun} from './colour.mjs'
import {colourPad} from './colour-pad.mjs'
import {raceGoal,raceItems,raceAnswer,sumAnswer,sumText,racePlace,ordinal,clockText,raceTime} from './race.mjs'
import {art,avatar} from './art.mjs'
import {label,esc,numberPad} from './views.mjs'
import {icon} from './icons.mjs'
import {introFoot} from './intro.mjs'

const lastCall=30000

export function createRace(root,r,{clock,sound,submit,slipped}){
  const host=r.me==='host',solo=r.me==='solo'
  let q=r.question,players=r.players,me=players.find(p=>p.id===r.me)
  // This phone's own count runs ahead of the server's while answers are on their way.
  let done=me?.done||0,typed='',missed=false,stage='',frame,missTimer,dirty=true,stopped=false
  let misses=0,stun=q.rules.stun
  const target=raceGoal(q),colour=q.mode==='colour'
  const choice=colour&&q.rules.colourInput==='choice'
  let showColour
  const racing=players.length>1||!solo&&q.competitive
  function introText(){
    if(q.brief)return q.brief.text
    if(colour)return q.endless?'Keep matching the ink colour for as long as you like.':games.colour.rules
    if(q.endless)return 'Keep answering for as long as you like.'
    return racing?games[q.mode].rules:games[q.mode].solo
  }
  const name=host?'Round '+(r.index+1)+' / '+r.total+' · ':solo?q.training?'Training · ':q.endless?'Endless · ':'Practice · ':''
  root.innerHTML=`<section data-game="${q.mode}" class="race ${host?'race-host':''}">
    <div class="low-heading">${label(name+games[q.mode].name)}<span class="race-clock" hidden></span></div>
    <div class="race-stage"></div>
    ${host?`<button class="plain" data-do="stop">${icon('skip-forward',16)} End round</button>`:''}
  </section>`
  const area=root.querySelector('.race-stage'),timer=root.querySelector('.race-clock')
  const finished=()=>!q.endless&&done>=target
  const started=()=>players.some(p=>p.done)

  function update(room,reconnected=false){
    q=room.question
    players=room.players
    me=players.find(p=>p.id===room.me)
    if(me&&(reconnected||me.done>done))resync()
    dirty=true
  }
  function resync(){
    if(done===me.done)return
    done=me.done
    typed=''
    if(stage==='race')showQuestion()
  }
  function badge(el,p){
    const place=racePlace(p,players)
    el.textContent=started()?ordinal(place):'–'
    el.className='place-badge '+(started()&&place<4?'place-'+place:'')
  }

  // The sum just answered, the current one, and a preview of the next two.
  function showQuestion(){
    if(colour)return showEntry()
    const row=(i,cls,answer='')=>{
      const sum=q.data.sums[i]
      return `<div class="sum ${cls}">${sum?`<span>${sumText(sum)} =</span><b>${answer}</b>`:cls!=='past'&&i===q.data.sums.length?'<em>Finish!</em>':''}</div>`
    }
    area.querySelector('.sums').innerHTML=`<div>
      ${row(done-1,'past',done?sumAnswer(q.data.sums[done-1])+icon('check',20):'')}
      ${row(done,'now')}${row(done+1,'next')}${row(done+2,'next later')}
    </div>`
    showEntry()
  }
  function showEntry(){
    if(colour)return showColour(q.data.cards[done],missed,stun)
    const now=area.querySelector('.sum.now')
    if(!now||!q.data.sums[done])return
    now.querySelector('b').textContent=typed
    area.querySelector('.retry-note').textContent=missed?'Retry in '+stun+'s':''
    now.classList.toggle('nope',missed)
  }
  function lanes(){
    const box=area.querySelector('.lanes'),key=players.map(p=>p.id).join()
    if(box.dataset.key!==key){
      box.dataset.key=key
      box.style.setProperty('--n',players.length)
      box.innerHTML=players.map(p=>`<article class="lane ${p===me?'mine':''}">
        <b class="place-badge"></b>${avatar(p.avatar)}
        <div><p><b>${esc(p.name)}</b><span></span></p><div class="lane-bar"><i></i><span class="pacemaker"></span></div></div>
      </article>`).join('')
    }
    const order=[...players].sort((a,b)=>racePlace(a,players)-racePlace(b,players))
    players.forEach((p,i)=>{
      const lane=box.children[i]
      lane.style.setProperty('--row',order.indexOf(p))
      lane.style.setProperty('--done',p.done/target)
      lane.classList.toggle('home-dry',p.time!=null)
      lane.classList.toggle('disconnected',p.online===false&&p.time==null)
      badge(lane.querySelector('.place-badge'),p)
      lane.querySelector('p span').textContent=(p.online===false&&p.time==null?q.closedAt==null?'Reconnecting… · ':'Offline · ':'')+(p.time!=null?raceTime(p.time):p.done+' / '+target)
    })
  }
  function refresh(){
    dirty=false
    if(area.querySelector('.lanes'))lanes()
    const heading=area.querySelector('.race-heading')
    if(heading&&me)heading.textContent=me.time!=null?racing?'You finished '+ordinal(racePlace(me,players))+'!':'Finished!':stage==='over'?'Time’s up!':'Finished!'
    if(stage!=='race')return
    area.querySelector('.race-count span').textContent=q.endless?done+' correct':done+' / '+target
    if(racing)badge(area.querySelector('.place-badge'),me)
    area.querySelector('.race-track')?.style.setProperty('--done',done/target)
    for(const p of players){
      const runner=[...area.querySelectorAll('.runner')].find(el=>el.dataset.id===p.id)
      runner?.style.setProperty('--at',(p===me?done:p.done)/target)
    }
  }
  function enter(next){
    stage=next
    dirty=true
    timer.hidden=['intro','loading'].includes(stage)||!!q.endless
    if(stage==='intro')area.innerHTML=`<div class="intro"><div class="swatch ${q.mode}">${art(q.mode)}</div><h1>${games[q.mode].name}</h1>
      <p>${introText()}</p>
      <p class="low-tip">${q.brief?q.brief.tip:`${colour?colourTip(q.rules):'Answers are checked as you type.'} A wrong answer stuns you for ${q.rules.stun}s.`}</p><div class="intro-foot"></div></div>`
    else if(stage==='loading')area.innerHTML='<h1>Get ready</h1>'
    else if(stage==='race'){
      sound('go')
      area.innerHTML=`<div class="race-top">${racing?'<b class="place-badge"></b>':''}<strong class="race-count"><span></span></strong></div>
        ${q.endless?'':`<div class="race-track"><i></i>${racing?players.map(p=>`<span class="runner ${p===me?'mine':''}" data-id="${p.id}">${avatar(p.avatar)}</span>`).join(''):''}</div>`}
        ${colour?'<div class="colour-pad"></div>':`<div class="race-play"><div class="sums"></div><span class="retry-note" role="status"></span>${numberPad()}</div>`}`
      if(colour)showColour=colourPad(area,direction=>input('direction',direction),choice)
      showQuestion()
    }else{
      if(stage==='over'?host:!host)sound('right')
      area.innerHTML=`${host?`<h1>${stage==='over'?'Round complete':'First to '+target+' wins'}</h1>`:'<h1 class="race-heading"></h1>'}
        ${racing||host?'<div class="lanes"></div>':''}
        ${host||!racing?'':`<p class="next-hint">${stage==='over'?'Round complete':'Waiting for everyone to finish…'}</p>`}`
    }
  }
  function tick(){
    if(stopped)return
    const now=clock()
    const next=q.held?'intro':q.closedAt!=null?'over':now<q.watch?'intro':!raceItems(q)?'loading':host||finished()?'lanes':'race'
    if(next!==stage)enter(next)
    if(dirty)refresh()
    if(stage==='intro')introFoot(area.querySelector('.intro-foot'),q,host,now,sound)
    else if(!timer.hidden){
      // The clock stops on your own finish. It only counts down when the round is nearly over.
      const left=q.end-now,late=!solo&&q.closedAt==null&&left<lastCall
      const text=late?Math.max(0,Math.ceil(left/1000))+'s left':me?.time!=null?raceTime(me.time):clockText(Math.max(0,(q.closedAt??now)-q.answer))
      if(timer.textContent!==text)timer.textContent=text
      timer.classList.toggle('late',late)
    }
    frame=requestAnimationFrame(tick)
  }
  function markAnswer(right){
    const count=area.querySelector('.race-count')
    if(right&&colour&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const tile=area.querySelector('.ink-card')
      tile.getAnimations().forEach(a=>{if(a.id==='matched')a.cancel()})
      tile.animate([{outline:'4px solid #21b387',outlineOffset:'1px'},{outline:'0 solid transparent',outlineOffset:'9px'}],{id:'matched',duration:240})
    }
    count.querySelector('.race-mark')?.remove()
    count.insertAdjacentHTML('beforeend',`<i class="race-mark${right?'':' retry'}" aria-hidden="true">${icon(right?'check':'x',20)}</i>`)
  }
  function input(act,arg){
    if(stage!=='race'||missed||finished()||q.closedAt!=null)return
    const answer=raceAnswer(q,done)
    if(colour){
      if(act!==(choice?'option':'direction'))return
    }else{
      if(act==='erase')typed=typed.slice(0,-1)
      else if(act==='key')typed+=arg
      else return
      if(typed.length<String(answer).length)return showEntry()
    }
    if(colour?+arg===answer:typed===String(answer)){
      done++
      typed=''
      dirty=true
      if(!finished()){markAnswer(true);sound('lock');showQuestion()}
      return submit(answer)
    }
    // Keep the same prompt during the stun and retry it afterwards.
    missed=true
    misses++
    if(q.stunGrows)stun=growingStun(misses,q.rules.stun)
    area.style.setProperty('--retry',stun+'s')
    markAnswer(false)
    slipped?.()
    sound('wrong')
    showEntry()
    missTimer=setTimeout(()=>{
      missed=false
      typed=''
      if(stage==='race'){
        area.querySelector('.race-mark')?.remove()
        showEntry()
      }
    },stun*1000)
  }
  tick()
  return {update,input,unlock(){if(me)resync()},destroy(){stopped=true;clearTimeout(missTimer);cancelAnimationFrame(frame)}}
}
