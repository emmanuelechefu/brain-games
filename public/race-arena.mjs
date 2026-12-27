import {games} from './game.mjs'
import {raceLength,sumAnswer,sumText,racePlace,ordinal,clockText,raceTime} from './race.mjs'
import {art,avatar} from './art.mjs'
import {label,esc,numberPad} from './views.mjs'
import {icon} from './icons.mjs'

const lastCall=30000

export function createRace(root,r,{clock,sound,submit}){
  const host=r.me==='host',solo=r.me==='solo'
  let q=r.question,players=r.players,me=players.find(p=>p.id===r.me)
  // This phone's own count runs ahead of the server's while answers are on their way.
  let done=me?.done||0,typed='',missed=false,stage='',frame,missTimer,lastCount,dirty=true,stopped=false
  const racing=players.length>1||!solo&&q.competitive
  const name=host?'Round '+(r.index+1)+' / '+r.total+' · ':solo?q.endless?'Endless · ':'Practice · ':''
  root.innerHTML=`<section class="race ${host?'race-host':''}">
    <div class="low-heading">${label(name+games.math.name)}<span class="race-clock" hidden></span></div>
    <div class="race-stage"></div>
    ${host?`<button class="plain" data-do="stop">${icon('skip-forward',16)} End round</button>`:''}
  </section>`
  const area=root.querySelector('.race-stage'),timer=root.querySelector('.race-clock')
  const finished=()=>!q.endless&&done>=raceLength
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
    if(stage==='race')showSums()
  }
  function badge(el,p){
    const place=racePlace(p,players)
    el.textContent=started()?ordinal(place):'–'
    el.className='place-badge '+(started()&&place<4?'place-'+place:'')
  }

  // The sum just answered, the current one, and a preview of the next two.
  function showSums(){
    const row=(i,cls,answer='')=>{
      const sum=q.data.sums[i]
      return `<div class="sum ${cls}">${sum?`<span>${sumText(sum)} =</span><b>${answer}</b>`:cls!=='past'&&i===q.data.sums.length?'<em>Finish!</em>':''}</div>`
    }
    area.querySelector('.sums').innerHTML=`<div>
      ${row(done-1,'past',done?sumAnswer(q.data.sums[done-1])+icon('check',20):'')}
      ${row(done,'now')}${row(done+1,'next')}${row(done+2,'next later')}
    </div>`
    showTyped()
  }
  function showTyped(){
    const now=area.querySelector('.sum.now')
    if(!now||!q.data.sums[done])return
    now.querySelector('b').textContent=typed
    now.classList.toggle('nope',missed)
  }
  function lanes(){
    const box=area.querySelector('.lanes'),key=players.map(p=>p.id).join()
    if(box.dataset.key!==key){
      box.dataset.key=key
      box.style.setProperty('--n',players.length)
      box.innerHTML=players.map(p=>`<article class="lane ${p===me?'mine':''}">
        <b class="place-badge"></b>${avatar(p.avatar)}
        <div><p><b>${esc(p.name)}</b><span></span></p><div class="lane-bar"><i></i></div></div>
      </article>`).join('')
    }
    const order=[...players].sort((a,b)=>racePlace(a,players)-racePlace(b,players))
    players.forEach((p,i)=>{
      const lane=box.children[i]
      lane.style.setProperty('--row',order.indexOf(p))
      lane.style.setProperty('--done',p.done/raceLength)
      lane.classList.toggle('home-dry',p.time!=null)
      badge(lane.querySelector('.place-badge'),p)
      lane.querySelector('p span').textContent=(p.online===false?'Offline · ':'')+(p.time!=null?raceTime(p.time):p.done+' / '+raceLength)
    })
  }
  function refresh(){
    dirty=false
    if(area.querySelector('.lanes'))lanes()
    const heading=area.querySelector('.race-heading')
    if(heading&&me)heading.textContent=me.time!=null?racing?'You finished '+ordinal(racePlace(me,players))+'!':'Finished!':stage==='over'?'Time’s up!':'Finished!'
    if(stage!=='race')return
    area.querySelector('.race-count').textContent=q.endless?done+' correct':done+' / '+raceLength
    if(racing)badge(area.querySelector('.place-badge'),me)
    area.querySelector('.race-track')?.style.setProperty('--done',done/raceLength)
    for(const p of players){
      const runner=[...area.querySelectorAll('.runner')].find(el=>el.dataset.id===p.id)
      runner?.style.setProperty('--at',(p===me?done:p.done)/raceLength)
    }
  }
  function enter(next){
    stage=next
    dirty=true
    lastCount=null
    timer.hidden=['intro','loading'].includes(stage)||!!q.endless
    if(stage==='intro')area.innerHTML=`<div class="intro"><div class="swatch math">${art('math')}</div><h1>${games.math.name}</h1>
      <p>${q.endless?'Keep answering for as long as you like.':racing?games.math.rules:'Race through '+raceLength+' quick additions and subtractions.'}</p>
      <p class="low-tip">Answers are checked as you type. A wrong one stuns you for ${q.rules.stun}s.</p><div class="countdown"></div></div>`
    else if(stage==='loading')area.innerHTML='<h1>Get ready</h1>'
    else if(stage==='race'){
      sound('go')
      area.innerHTML=`<div class="race-top">${racing?'<b class="place-badge"></b>':''}<strong class="race-count"></strong></div>
        ${q.endless?'':`<div class="race-track"><i></i>${racing?players.map(p=>`<span class="runner ${p===me?'mine':''}" data-id="${p.id}">${avatar(p.avatar)}</span>`).join(''):''}</div>`}
        <div class="race-play"><div class="sums"></div>${numberPad()}</div>`
      showSums()
    }else{
      if(stage==='over'?host:!host)sound('right')
      area.innerHTML=`${host?`<h1>${stage==='over'?'Round complete':'First to '+raceLength+' wins'}</h1>`:'<h1 class="race-heading"></h1>'}
        ${racing||host?'<div class="lanes"></div>':''}
        ${host||!racing?'':`<p class="next-hint">${stage==='over'?'Round complete':'Waiting for everyone to finish…'}</p>`}`
    }
  }
  function tick(){
    if(stopped)return
    const now=clock()
    const next=q.closedAt!=null?'over':now<q.watch?'intro':!q.data.sums?'loading':host||finished()?'lanes':'race'
    if(next!==stage)enter(next)
    if(dirty)refresh()
    if(stage==='intro'){
      const n=Math.ceil((q.watch-now)/1000)
      if(n!==lastCount){
        lastCount=n
        area.querySelector('.countdown').textContent=n>3?'Get ready':n
        if(n<=3)sound('tick')
      }
    }else if(!timer.hidden){
      // The clock stops on your own finish. It only counts down when the round is nearly over.
      const left=q.end-now,late=!solo&&q.closedAt==null&&left<lastCall
      const text=late?Math.max(0,Math.ceil(left/1000))+'s left':me?.time!=null?raceTime(me.time):clockText(Math.max(0,(q.closedAt??now)-q.answer))
      if(timer.textContent!==text)timer.textContent=text
      timer.classList.toggle('late',late)
    }
    frame=requestAnimationFrame(tick)
  }
  function input(act,arg){
    if(stage!=='race'||missed||q.closedAt!=null)return
    if(act==='erase')typed=typed.slice(0,-1)
    else if(act==='key')typed+=arg
    else return
    const answer=String(sumAnswer(q.data.sums[done]))
    if(typed.length<answer.length)return showTyped()
    if(typed===answer){
      done++
      typed=''
      dirty=true
      if(!finished()){sound('lock');showSums()}
      return submit(+answer)
    }
    // The wrong answer stays up for the length of the stun, so guessing doesn't pay.
    missed=true
    sound('wrong')
    showTyped()
    missTimer=setTimeout(()=>{missed=false;typed='';if(stage==='race')showTyped()},q.rules.stun*1000)
  }
  tick()
  return {update,input,unlock(){if(me)resync()},destroy(){stopped=true;clearTimeout(missTimer);cancelAnimationFrame(frame)}}
}
