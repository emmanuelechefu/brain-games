import {match} from './demo-match.mjs'
import {logo,avatar,grid,street,drawStreet,art} from './art.mjs'
import {games,solution,levelCount,levelName,houseDrop} from './game.mjs'
import {board,lowTrack,points,hearts} from './views.mjs'
import {icon} from './icons.mjs'

// A recorded four-player simulation scored with the multiplayer rules.
// The saved actions and scores are independent of any live room.
const $=selector=>document.querySelector(selector)
const {players,rounds,final}=match
const first=rounds[0].watch
const last=final+6500
const suddenStarts=rounds.map(r=>r.grids.find(g=>g.sudden).watch)
const starts=[first,rounds[1].start,rounds[2].start,final]
const descriptions=[
  'Memorize the numbers, then tap their spots from lowest to highest.',
  'Count the people, then watch who goes in and out.',
  'Count the boxes before they disappear.'
]
// The recording has three stages per level, with lives back after each one.
const recordedStages=3
const stageLabel=g=>g.sudden?'Sudden death · '+g.sudden:'Stage '+g.stage+' of '+recordedStages
function nextStageText(g,mode){
  const time=sudden=>Math.max(2,10-sudden)+'s to answer'
  if(g.last)return 'Round complete'
  if(g.sudden)return 'Next stage · '+time(g.sudden+1)
  if(g.turn===levelCount(mode)*recordedStages-1)return 'Sudden death next · 1 life · '+time(1)
  return g.stage===recordedStages?levelName(mode,g.level+1)+' next · Back to 2 lives':'Next up · Stage '+(g.stage+1)+' of '+recordedStages
}
const fmtTime=t=>{
  const seconds=Math.floor(Math.max(t,0)/1000)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
const names=['Low to High','Head Count','Box Count','Final scores']
const qs=new URLSearchParams(location.search)
const film=qs.has('film')
let t=first, playing=!film&&!qs.has('paused'),speed=1,prev=performance.now(),scene='',chapter=-1
let muted=true,ctx
const playIcon=icon('play',20)
const pauseIcon='<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="3" width="5" height="18" rx="2"/><rect x="14" y="3" width="5" height="18" rx="2"/></svg>'
const timer=icon('timer',21)
const stage=$('#screen')
const play=$('#play')
const seek=$('#seek')
const sound=(pitch,volume=.045,delay=0,duration=.13)=>{
  if(muted||!ctx||!playing)return
  const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+delay
  osc.frequency.value=pitch
  gain.gain.setValueAtTime(.001,at)
  gain.gain.exponentialRampToValueAtTime(volume,at+.012)
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start(at);osc.stop(at+duration+.015)
}
// The recorded taps run to the end of each grid. A wrong tap now ends the attempt.
for(const g of rounds[0].grids){
  const order=solution({mode:'low',data:g.data})
  for(const a of g.actions){
    const wrong=a?a.taps.findIndex(([,id],n)=>id!==order[n]):-1
    if(wrong<0)continue
    a.missedAt=a.taps[wrong][0]
    a.taps=a.taps.slice(0,wrong+1)
  }
}
const events=[]
for(const g of rounds[0].grids){
  for(const [i,a] of g.actions.entries()){
    if(!a)continue
    for(const [ts] of a.taps)events.push({ts,tone:370+i*105,vol:.024})
  }
  const wrong=g.actions.some(a=>a&&a.verdict!=='clear')
  events.push({ts:g.closedAt,tone:wrong?330:784,vol:.04},{ts:g.closedAt+120,tone:wrong?247:1047,vol:.04})
}
for(const r of rounds){
  events.push({ts:r.result,tone:523,vol:.07},{ts:r.result+115,tone:660,vol:.07},{ts:r.result+230,tone:784,vol:.07})
  if(r.mode!=='low')for(const g of r.grids){
    for(const [i,a] of g.actions.entries())if(a)events.push({ts:g.answer+a.ms,tone:500+i*100,vol:.04})
    events.push({ts:g.closedAt,tone:784,vol:.05})
  }
}
;[523,659,784,1047,784,1047,1319].forEach((tone,i)=>events.push({ts:final+150*i,tone,vol:.07}))
events.sort((a,b)=>a.ts-b.ts)

function smallButton(id,title,img){
  return `<button id="${id}" class="round-btn" title="${title}" aria-label="${title}">${icon(img,20)}</button>`
}
$('#brand').innerHTML=logo()
$('#tools').innerHTML=smallButton('audio','Enable sound','volume-x')+(document.fullscreenEnabled?smallButton('full','Fullscreen','maximize'):'')
$('#chapters').innerHTML=names.map((name,i)=>`<button data-chapter="${i}">${i===3?icon('trophy',22):art(rounds[i].mode)}<span>${name}</span></button>`).join('')
$('[data-chapter="3"]').insertAdjacentHTML('beforebegin','<button id="death"><span>Sudden death</span></button>')
$('#death').onclick=()=>jump(suddenStarts[chapter]??suddenStarts[0],true)
$('#duration').textContent=fmtTime(Math.ceil((last-first)/1000)*1000)
$('#restart').innerHTML=icon('rotate-ccw',21)
seek.max=last-first
if(film)document.body.classList.add('film')

function playerName(p,info){
  return `<div class="person">${avatar(p.avatar)}<b>${p.name}</b><span>${info}</span></div>`
}

function makeBoards(){
  stage.innerHTML=`<div class="phone-row">${players.map((p,i)=>`<article class="demo-phone p${i}">
    ${playerName(p,'')}
    <div class="phone-detail">
      <strong class="action"></strong>
      <div class="time-line"><span></span></div>
      <div class="show-grid" inert></div>
      <div class="steps-line"></div>
    </div>
  </article>`).join('')}</div>`
}
function renderBoard(el,index,g,now) {
  const a=g.actions[index],{tiles,size}=g.data
  const taps=a?.taps.filter(([t])=>t<=now)||[]
  const ids=taps.map(([,id])=>id)
  const show=now<g.answer,missed=a?.missedAt<=now,reveal=now>=g.closedAt||missed,locked=ids.length===size
  const step=!a?'out':missed?'wrong':reveal?a.verdict==='clear'?'right':'wrong':show?'memorize':locked?'locked':'tap'
  const key=[g.turn,step,ids.length].join('-')
  if(el.dataset.frame!==key){
    el.dataset.frame=key
    el.dataset.action=step
    const lives=!a?0:reveal?a.after:a.lives
    el.querySelector('.person>span').innerHTML=hearts(lives,g.sudden)
    const result=rounds[0].scores[index]
    el.querySelector('.steps-line').innerHTML=lowTrack(a?g.level:Math.floor(result.survived/recordedStages),!a)
    const action=el.querySelector('.action')
    const deck=el.querySelector('.show-grid')
    if(!a){
      action.textContent='Eliminated'
      deck.innerHTML=`<div class="all-clear">${avatar(players[index].avatar)}<b>${result.survived} stages survived</b></div>`
    }else{
      const message={memorize:'Memorizing '+size,tap:'Tapping '+ids.length+' / '+size,locked:'Locked in!',right:g.last?'Winner!':'Correct!',wrong:!a.after?'Eliminated':a.timeout?'Time’s up! −1 life':'Missed! −1 life'}
      action.textContent=message[step]
      deck.innerHTML=board(tiles.map((n,i)=>show||ids.includes(i)?n:'?'),ids,show,false,missed?ids.at(-1):-1)
      if(ids.length&&step==='tap')deck.querySelectorAll('.tile')[ids.at(-1)].classList.add('just-tapped')
    }
  }
  const progress=!a?0:show?(g.answer-now)/(g.answer-g.watch):reveal?1:ids.length/size
  el.querySelector('.time-line span').style.transform=`scaleX(${Math.max(0,Math.min(1,progress))})`
  const current=el.querySelector('.just-tapped')
  if(current)current.style.setProperty('--pulse',Math.max(0,1-(now-taps.at(-1)[0])/265))
}

function rowForCount(index){
  stage.innerHTML=`<div class="share"></div><div class="answers">${players.map((p,i)=>`<article class="answer-card p${i}">${playerName(p,'')}<div class="entry"></div></article>`).join('')}</div>`
}
function renderCount(index,round,now){
  const g=round.grids.findLast(g=>g.watch<=now)||round.grids[0]
  const {mode,data,watch,answer,closedAt,correct}=g
  const elapsed=now-watch
  const ready=now<watch,hidden=now>=answer,reveal=now>=closedAt,head=mode==='head'
  const label=g.sudden?stageLabel(g):'Level '+(g.level+1)+' · '+stageLabel(g)
  const prompt=reveal?correct+(head?' inside':' boxes')+' · '+nextStageText(g,mode):
    ready?descriptions[index]:label+' · '+(hidden?games[mode].prompt:head&&elapsed>=houseDrop?(g.level>=2?'Watch both sides':'Watch who enters and leaves'):head?'Count the people':'Count the boxes')
  if($('#prompt').textContent!==prompt)$('#prompt').textContent=prompt
  const time=ready?'Get ready':reveal?'Results':!hidden?'Watch':Math.ceil((g.end-now)/1000)+'s'
  if($('#remaining').textContent!==time)$('#remaining').innerHTML=timer+time
  const shared=stage.querySelector('.share')
  const key=g.turn+'-'+(ready?'start'+Math.ceil(-elapsed/1000):reveal?'reveal':hidden?'answer':head?'scene':'box')
  if(shared.dataset.frame!==key){
    shared.dataset.frame=key
    if(ready)shared.innerHTML=`<div class="intro-art">${art(mode)}<span>${elapsed< -3000?'Get ready':Math.ceil(-elapsed/1000)}</span></div>`
    else if(head){
      shared.innerHTML=`<div class="house-scene">${reveal?street({initial:correct},0):hidden?street(data,answer-watch):''}</div>`
    }else shared.innerHTML=grid(!reveal&&hidden?[]:data.boxes,reveal)
  }
  if(head&&!ready&&!hidden)drawStreet(shared.firstElementChild,data,elapsed)
  stage.querySelectorAll('.answer-card').forEach((el,i)=>{
    const a=g.actions[i],time=now-answer,locked=a&&time>=a.ms
    const writing=a&&time>a.ms-505
    const state=!a?'out':reveal?a.verdict==='clear'?'right':'wrong':locked?'locked':writing?'writing':hidden?'thinking':ready?'ready':'watch'
    let number=String(a?.value)
    if(state==='writing'&&time<a.ms-280)number=number[0]
    const key=g.turn+'-'+state+number+(head&&elapsed>houseDrop?'moving':'')
    if(el.dataset.frame===key)return
    el.dataset.frame=key
    el.dataset.action=state
    const output=el.querySelector('.entry')
    el.querySelector('.person>span').innerHTML=hearts(!a?0:reveal?a.after:a.lives,g.sudden)
    if(!a)output.textContent='Eliminated'
    else if(reveal) {
      const good=a.verdict==='clear'
      output.innerHTML=`<b>${number}</b>${icon(good?'circle-check':'circle-x',23)}${good?g.last?'Winner!':'Correct':a.after?'−1 life':'Out'}`
    }else if(locked||writing)output.innerHTML=`<b>${number}</b>${locked?icon('lock-keyhole',18)+' Locked in':'Typing…'}`
    else output.textContent=ready?'Ready':hidden?'Thinking…':head&&elapsed>houseDrop?'Watching…':'Counting…'
  })
}

function scores(index,finale) {
  const r=rounds[index]
  const order=players.map((p,i)=>({...p,...r.scores[i],index:i})).sort((a,b)=>finale?b.score-a.score:a.place-b.place)
  const top=order[0]
  if(finale){
    $('h1').innerHTML=`${icon('crown',40)} ${top.name} wins!`
    $('#prompt').textContent='Final scores after all three games'
  }
  stage.innerHTML=`<div class="standings ${finale?'end':''}">
    <div class="score-head"><span>Player</span>${finale?'<span>Low to High</span><span>Head Count</span><span>Box Count</span>':'<span>Stages survived</span>'}<span>Points</span></div>
    ${order.map((p,i)=>`<div class="rank-row p${p.index}">
      <div><span class="rank">${i+1}</span>${avatar(p.avatar)}<b>${p.name}</b></div>
      ${finale?rounds.map(r=>`<span>${points(r.scores[p.index].points)}</span>`).join(''):`<span>${p.survived}</span>`}
      <strong>${points(finale?p.score:p.points)}</strong>
    </div>`).join('')}
  </div>`
}
function render(now) {
  const i=starts.findLastIndex(s=>s<=now)
  const round=rounds[i]
  const nextScene=i===3?'final':now>=round.result?'round-end':round.mode
  if(i!==chapter){
    scene=''
    chapter=i
    document.querySelectorAll('[data-chapter]').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    $('#film-footer').innerHTML=i===3?'Final scores':'Round '+(i+1)+' of 3'
  }
  if(scene!==nextScene){
    scene=nextScene
    stage.dataset.scene=scene
    $('#remaining').hidden=i===3||scene==='round-end'
    $('h1').textContent=names[i]
    $('#prompt').textContent=descriptions[i]||''
    if(scene==='final')scores(2,true)
    else if(scene==='round-end'){
      $('h1').textContent=names[i]+' results'
      $('#prompt').textContent='The last player standing wins. Players eliminated together share a place.'
      scores(i,false)
    } else if(i===0)makeBoards()
    else rowForCount(i)
  }
  if(scene==='low'){
    const g=round.grids.findLast(g=>g.watch<=now)
    const reveal=now>=g.closedAt,watch=now<g.answer
    const time=reveal?'Results':Math.ceil(((watch?g.answer:g.end)-now)/1000)+'s'
    const title=g.sudden?'Sudden death':'Low to High'
    const locked=g.actions.filter(a=>a&&(a.missedAt||a.taps.length===g.data.size)&&a.taps.at(-1)[0]<=now).length
    const phase=reveal?nextStageText(g,'low'):watch?g.sudden?'One miss and you’re out':'Memorize the grid':locked+' of '+g.actions.filter(Boolean).length+' locked in'
    const prompt=`${g.data.size} numbers · ${g.sudden?'Grid '+g.sudden:stageLabel(g)} · ${phase}`
    if($('#prompt').textContent!==prompt)$('#prompt').textContent=prompt
    if($('h1').textContent!==title)$('h1').textContent=title
    if($('#remaining').textContent!==time)$('#remaining').innerHTML=timer+time
    stage.querySelectorAll('.demo-phone').forEach((el,k)=>renderBoard(el,k,g,now))
  }else if(scene==='head'||scene==='box')renderCount(i,round,now)
  const sudden=i<3&&now>=suddenStarts[i]&&scene!=='round-end'
  if($('#death').getAttribute('aria-pressed')!==String(sudden)){
    $('#death').setAttribute('aria-pressed',sudden)
    $('[data-chapter="0"]').setAttribute('aria-pressed',i===0&&!sudden)
  }
  seek.value=now-first
  seek.style.setProperty('--fraction',((now-first)/(last-first)*100)+'%')
  $('#elapsed').textContent=now===last?$('#duration').textContent:fmtTime(now-first)
}
function updatePlay(){
  play.innerHTML=playing?pauseIcon:t>=last?icon('rotate-ccw'):playIcon
  play.setAttribute('aria-label',playing?'Pause':t>=last?'Replay':'Play')
}
function jump(time,start=false){
  t=Math.min(last,Math.max(first,time))
  if(start)playing=true
  if(t===last)playing=false
  prev=performance.now()
  render(t)
  updatePlay()
}
function tick(clock){
  if(playing&&!document.hidden){
    const next=Math.min(last,t+Math.max(0,clock-prev)*speed)
    for(const e of events)if(e.ts>t&&e.ts<=next)sound(e.tone,e.vol)
    t=next
    render(t)
    if(t===last){playing=false;updatePlay()}
  }
  prev=clock
  requestAnimationFrame(tick)
}
play.onclick=()=>{playing=!playing;jump(t===last?first:t)}
$('#restart').onclick=()=>jump(first,true)
$('#rate').onclick=()=>{
  speed=({1:1.5,1.5:2,2:4,4:.5,.5:1})[speed]
  $('#rate').textContent=speed+'×'
}
seek.oninput=()=>jump(first+Number(seek.value))
document.querySelectorAll('[data-chapter]').forEach((b,i)=>b.onclick=()=>jump(starts[i],true))
$('#audio').onclick=()=>{
  if(!ctx)ctx=new AudioContext()
  ctx.resume()
  muted=!muted
  $('#audio').innerHTML=icon(muted?'volume-x':'volume-2',20)
  $('#audio').title=muted?'Enable sound':'Mute sound'
  $('#audio').setAttribute('aria-label',$('#audio').title)
  sound(610)
}
if($('#full')){
  $('#full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  document.onfullscreenchange=()=>$('#full').innerHTML=icon(document.fullscreenElement?'minimize':'maximize',20)
}
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON'||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Space'){e.preventDefault();play.click()}
  if(e.code==='ArrowRight')jump(t+5000)
  if(e.code==='ArrowLeft')jump(t-5000)
})
document.addEventListener('visibilitychange',()=>{prev=performance.now()})
const requested=rounds.findIndex(r=>r.mode===qs.get('game'))
const preview=rounds[requested]?.grids.find(g=>g.level+1===Number(qs.get('level')))
jump(preview?.watch??starts[requested]??first)
if(film){
  window.replayAt=ms=>jump(ms)
  window.replayCues=events
}
else requestAnimationFrame(tick)
