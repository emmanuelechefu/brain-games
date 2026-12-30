import {animateShelf} from './illustrations.mjs'
import * as ui from './views.mjs'
import { icon } from './icons.mjs'
import { solution,judge,beginRun,gradeStage,prepareStage,questionFor,endlessQuestion,countAnswer,stageBreak,tapTile,shownTaps,byTap,isWord,ruleOptions,defaultRules,defaultSettings,changeRules } from './game.mjs'
import { beginRace,stepRace,extendRace,isRace } from './race.mjs'
import { createArena } from './arena.mjs'
import { pickedOption } from './keys.mjs'
import * as pages from './training-views.mjs'
import { load,save } from './store.mjs'
import { lineup,beginDrill,drillQuestion,stepDrill,tapsRight,drillOver,drillPause,drillResult,raceDrillResult,cleanTraining,addDay,dayKey,gamesPerDay } from './training.mjs'
import { offByOne } from './limit.mjs'
import { createCounter,visit,gameStarted,trainingFinished } from './count.mjs'
import { onDefaults,beats,recordText,cleanRecords } from './records.mjs'

const $=s=>document.querySelector(s)
const root=$('main'),dialog=$('dialog'),connection=$('#connection')
$('#decoration').innerHTML=ui.decoration()
animateShelf(root,dialog)

let seat=JSON.parse(sessionStorage.getItem('seat')||'null')
let muted=localStorage.getItem('muted')==='yes', audio
let page='home',room=null,arena=null,solo=false,netIndex=0
let practiceTimer
let ws,pending,connecting=false,offset=0,lag=Infinity,retry,toastTimer,timeout
const version=$('meta[name=version]').content,release=$('meta[name=release]').content
// The solo website has no game server, so it leaves out everything about matches.
const matches=$('meta[name=matches]').content==='on'
// Only the published website is counted, not a copy of it running on this computer.
const counter=location.protocol==='https:'?$('meta[name=counter]').content:''
const count=createCounter(counter)
count(visit(location.pathname,document.referrer))
const query=matches&&new URLSearchParams(location.search).get('join')
if(query&&seat?.code!==query) seat=null
let practiceRules=defaultRules
try{practiceRules=changeRules(defaultRules,JSON.parse(localStorage.getItem('practiceRules')))||defaultRules}catch{}
const clock=()=>Date.now()+(solo?0:offset)
// Both are read from the device each time, in case another tab has changed them.
const savedTraining=()=>cleanTraining(load('training')),savedRecords=()=>cleanRecords(load('records'))
const keep=(key,value)=>{if(!save(key,value))toast('This browser won’t let the game save. Your scores will be lost when you close it.')}
// The training being played: its date, the games finished so far and whether it is an extra one.
let session=null

const tunes={cube0:[330],cube1:[415],cube2:[523],cube3:[659],tap:[520],tick:[400],go:[530,790],answer:[660,880],lock:[720,980],join:[554,740,831],right:[523,659,784,1046],wrong:[330,247],win:[523,659,784,1046,784,1046,1319]}
function sound(name){
  if(muted||!audio)return
  tunes[name].forEach((f,i)=>{
    const at=audio.currentTime+i*.09,osc=audio.createOscillator(),gain=audio.createGain()
    osc.type='sine'
    osc.frequency.value=f
    gain.gain.setValueAtTime(.0001,at)
    gain.gain.exponentialRampToValueAtTime(name==='tap'?.035:.1,at+.01)
    gain.gain.exponentialRampToValueAtTime(.0001,at+(name==='tap'?.08:.27))
    osc.connect(gain).connect(audio.destination)
    osc.start(at);osc.stop(at+.3)
  })
}
function wakeAudio(){
  try {
    audio ||= new (window.AudioContext||window.webkitAudioContext)()
    if(audio.state==='suspended') audio.resume().catch(()=>{})
  }catch{}
}
function toast(msg){
  clearTimeout(toastTimer)
  $('#toast').textContent=msg
  toastTimer=setTimeout(()=>$('#toast').textContent='',3200)
}
function modal(html){
  dialog.innerHTML=ui.small('close','Close','x')+html
  if(!dialog.open) dialog.showModal()
  dialog.scrollTop=0
}
function header(){
  const home=page==='home'
  let back='Back',act='home',img='arrow-left'
  if(page==='match'){
    act='leave';img='log-out'
    back=solo?room.question.training?'Exit training':'Exit practice':room.me==='host'?room.phase==='lobby'||room.phase==='final'?'Close room':'End game':'Leave'
  }
  const full=document.fullscreenElement
  $('header').innerHTML=`<button class="nav-btn" data-do="${home?'help':act}">${icon(home?'circle-help':img,21)}${home?'How to play':back}</button>
    <div class="tools">${ui.small('sound',muted?'Turn sound on':'Mute sound',muted?'volume-x':'volume-2')}
    ${document.fullscreenEnabled?ui.small('screen',full?'Exit fullscreen':'Fullscreen',full?'minimize':'maximize'):''}</div>`
}
document.addEventListener('fullscreenchange',header)

function revealScore(){
  const score=root.querySelector('.trained .brain-score')
  if(!score||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const text=score.firstChild,target=Number(text.data),start=performance.now()
  score.setAttribute('aria-label',target+'%')
  const update=now=>{
    if(!score.isConnected)return
    const t=Math.min(1,Math.max(0,(now-start)/900))
    text.data=String(Math.round(target*(1-(1-t)**3)))
    if(t<1)requestAnimationFrame(update)
  }
  update(start)
}

function screen(){
  dialog.close()
  arena?.destroy()
  arena=null
  header()
  document.body.dataset.page=page
  document.body.dataset.phase=room?.phase||''
  if(page==='home') root.innerHTML=ui.home(release,version,matches,pages.menuNote(savedTraining()))
  else if(page==='training') {
    root.innerHTML=session.games.length<gamesPerDay?pages.training(session,savedTraining().days):pages.trained(session,savedTraining().days,session.again)
    revealScore()
  } else if(page==='progress') {
    root.innerHTML=pages.progress(savedTraining().days,undefined,undefined,!!counter)
    const strip=$('.day-strip')
    if(strip)strip.scrollLeft=strip.scrollWidth
  } else if(page==='records') root.innerHTML=pages.records(savedRecords())
  else if(page==='join') {
    root.innerHTML=ui.join(query&&/^\d{6}$/.test(query)?query:'',localStorage.getItem('name')||'',localStorage.getItem('avatar')||0)
  } else if(page==='match') {
    if(room.phase==='lobby') root.innerHTML=room.me==='host'?ui.hostLobby(room,netIndex):ui.waiting(room)
    if(room.phase==='round'){
      arena=createArena(root,room,{clock,sound,
        submit(value) {
          if(solo) practiceAnswer(value)
          else send({type:'answer',id:room.question.id,value})
        },
        expired(){if(solo)finishPractice(null)},
        slipped(){room.slips=(room.slips||0)+1}
      })
    }
    if(room.phase==='result') {
      root.innerHTML=ui.result(room,solo)
      sound(room.me==='host'||room.players.find(p=>p.id===room.me).result.correct?'right':'wrong')
    }
    if(room.phase==='final') {
      root.innerHTML=ui.final(room)
      sound('win')
    }
  }
  window.scrollTo(0,0)
}
// Practice and training play the same way. A training game also keeps its own running result.
function play(question,drill=null){
  clearTimeout(practiceTimer)
  solo=true
  page='match'
  room={me:'solo',phase:'round',taps:[],question,drill,players:[{id:'solo',...(isRace(question.mode)?beginRace():beginRun(question.rules))}]}
  screen()
}
// Endless practice supplies a level, using zero for races.
function practice(mode,level){
  count(gameStarted(level===undefined?'Practice solo':'Endless practice',mode))
  play(level===undefined?questionFor(mode,0,Date.now(),null,practiceRules):endlessQuestion(mode,level,Date.now(),null,practiceRules))
}
// Only Practice solo sets high scores. They are kept as the run goes, so leaving early still counts.
function keepRecord(run){
  const {mode,rules,endless}=room.question
  if(endless)return
  const saved=savedRecords(),counts=onDefaults(mode,rules)
  const beaten=room.record?.beaten||counts&&beats(mode,run,saved[mode])
  if(counts&&beats(mode,run,saved[mode]))keep('records',{...saved,[mode]:{...run,date:dayKey()}})
  const best=savedRecords()[mode]
  room.record={counts,beaten,text:best?recordText(mode,best):''}
}
// Today's training picks up where it was left. Once it is done, this shows the result, or
// starts an extra one that doesn't count. After midnight there is a new one to do first.
function openTraining(extra=false){
  const date=dayKey(),{days,current}=savedTraining(),finished=days.find(day=>day.date===date)
  session=finished?extra?{date,games:[],again:true}:finished:{date,games:current?.date===date?current.games:[]}
  page='training'
  screen()
}
function train(){
  const drill=beginDrill(lineup(session.date)[session.games.length],savedTraining().days)
  count(gameStarted('Daily training',drill.mode))
  play(drillQuestion(drill),drill)
}
// Saved as soon as a game ends, so closing the page straight away doesn't lose it.
function saveDrill(result){
  const {date,again}=session,games=[...session.games,result]
  session={date,games,again}
  if(again)return
  const saved=savedTraining(),finished=games.length===gamesPerDay
  keep('training',finished?addDay(saved,session):{...saved,current:{date,games}})
  if(finished)count(...trainingFinished(session))
}
function afterDrill(){
  room=null
  solo=false
  page='training'
  screen()
  sound(session.games.length===gamesPerDay?'win':'right')
}
function practiceAnswer(value){
  const q=room.question,time=clock()
  if(isRace(q.mode))return practiceRace(value,time)
  if(q.mode==='word'&&!isWord(q,value)){
    room.taps=[...room.taps,value]
    return arena.update(room)
  }
  if(!byTap(q))return finishPractice({value,time})
  const {taps,done}=tapTile(q,q.mode==='low'?room.taps.map(([i])=>i):room.taps,value)
  room.taps=shownTaps(q,taps)
  if(done)finishPractice({value:taps,time})
  else arena.update(room)
}
function practiceRace(value,now){
  const q=room.question,player=room.players[0]
  Object.assign(player,stepRace(player,q,value,now-q.answer))
  // Endless practice always has more questions waiting.
  extendRace(q,player.done)
  if(player.time!=null){
    Object.assign(q,{closedAt:now,last:true,until:now+1500})
    player.result={done:player.done,time:player.time,correct:true}
    if(q.training)saveDrill(raceDrillResult(q.mode,player.time,room.slips))
    else keepRecord({time:player.time})
    practiceTimer=setTimeout(()=>{
      if(!solo||room?.question!==q)return
      if(q.training)return afterDrill()
      room.phase='result'
      screen()
    },1500)
  }
  arena.update(room)
}
function finishPractice(entry){
  const q=room.question,player=room.players[0]
  if(q.closedAt!=null)return
  const progress=gradeStage(player,q,entry),correct=progress.verdict==='clear'
  Object.assign(player,progress,{answer:entry?.value,took:entry?entry.time-q.answer:undefined})
  if(q.training)room.drill=stepDrill(room.drill,correct,byTap(q)?{right:tapsRight(q,q.mode==='low'?room.taps.map(([i])=>i):room.taps),took:player.took}:{near:!!entry&&offByOne(entry.value,solution(q)),shown:q.data.boxes?.length,hinted:!!entry&&entry.time>=q.answer+q.hintAfter})
  if(q.endless)Object.assign(player,countAnswer(player,correct,player.took))
  q.closedAt=clock()
  q.last=q.training?drillOver(room.drill):!progress.lives
  q.until=q.closedAt+(q.training?drillPause(q.last,correct):stageBreak(q,q.last))
  if(!q.training)keepRecord({stages:progress.survived})
  else if(q.last)saveDrill(drillResult(room.drill))
  if(q.last)player.result={...judge(q,entry),...progress}
  arena?.update(room)
  practiceTimer=setTimeout(()=>{
    if(!solo||room?.question!==q)return
    if(q.last&&q.training)return afterDrill()
    if(q.last)room.phase='result'
    else{
      const next=q.training?drillQuestion(room.drill,clock(),q):q.endless?endlessQuestion(q.mode,q.level,clock(),q):questionFor(q.mode,q.turn+1,clock(),q)
      room.question=next
      room.taps=[]
      Object.assign(player,prepareStage(progress,next),{answer:null})
    }
    screen()
  },Math.max(0,q.until-clock()))
}
// Endless practice only stops when the player does. A puzzle they were still on doesn't count.
// Training repeats levels in the same way, but its results come at the end.
function exitPractice(){
  const [player]=room.players,{endless,training}=room.question,answered=player.done||player.survived
  if(!endless||training||room.phase!=='round'||!answered)return home()
  clearTimeout(practiceTimer)
  player.result={correct:!!(player.done||player.cleared)}
  room.phase='result'
  screen()
}
function home(message){
  clearTimeout(practiceTimer)
  sessionStorage.removeItem('seat')
  seat=room=pending=session=null
  solo=false;page='home';netIndex=0
  clearTimeout(retry);clearTimeout(timeout)
  connection.hidden=true
  connecting=false
  const old=ws
  ws=null
  old?.close()
  history.replaceState({},'',location.pathname)
  screen()
  if(message) toast(message)
}
function showConnection(msg,exit=false) {
  if(!msg) {connection.hidden=true;return}
  connection.innerHTML=`<div>${msg}${exit?'<button data-do="home">Back home</button>':''}</div>`
  connection.hidden=false
}
function showError(msg) {
  if($('#joinError')) $('#joinError').textContent=msg
  else toast(msg)
}
function send(msg) {
  if(ws?.readyState===WebSocket.OPEN) ws.send(JSON.stringify(msg))
  else if(seat) showConnection('Reconnecting…',true)
}
function ping(){send({type:'ping',sent:Date.now()})}
function connect(request){
  if(connecting)return
  clearTimeout(retry)
  pending=request
  connecting=true
  let reconnected=request.type==='resume'
  const current=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play')
  current.onopen=()=>{
    if(current!==ws)return current.close()
    lag=Infinity
    ping()
    send({...request,version})
    setTimeout(()=>{if(current===ws)ping()},300)
  }
  timeout=setTimeout(()=>{if(current===ws&&connecting)current.close()},6500)
  current.onmessage=e=>{
    if(current!==ws)return
    const msg=JSON.parse(e.data)
    if(msg.type==='pong') {
      const rtt=Date.now()-msg.sent
      if(rtt<=lag) {offset=msg.now+rtt/2-Date.now();lag=rtt}
      return
    }
    connecting=false
    clearTimeout(timeout)
    if(msg.type==='error'){
      pending=null
      arena?.unlock()
      showError(msg.message)
      if(!seat) {ws=null;current.close()}
    } else if(msg.type==='left') home(msg.message)
    else if(msg.type==='seat') {
      seat={code:msg.code,token:msg.token}
      sessionStorage.setItem('seat',JSON.stringify(seat))
      if(pending?.type==='join'){
        localStorage.setItem('name',pending.name)
        localStorage.setItem('avatar',pending.avatar)
      }
      pending=null
      history.replaceState({},'',location.pathname)
      // The game was updated after this page loaded. The seat is saved, so reloading comes
      // straight back to it. Only try once per version, in case an old copy is served again.
      if(msg.version!==version&&sessionStorage.getItem('updated')!==msg.version){
        sessionStorage.setItem('updated',msg.version)
        location.reload()
      }
    } else if(msg.type==='state'){
      if(lag===Infinity)offset=msg.now-Date.now()
      const same=room?.phase===msg.phase&&room?.question?.id===msg.question?.id
      const arrivals=same&&msg.phase==='lobby'
        ?msg.players.filter(p=>p.online&&!room.players.some(old=>old.id===p.id&&old.online)).map(p=>p.id):[]
      if(arrivals.length)sound('join')
      room=msg
      page='match'
      if(same&&arena) arena.update(msg,reconnected)
      else if(same&&msg.phase==='lobby') root.innerHTML=msg.me==='host'?ui.hostLobby(msg,netIndex,arrivals):ui.waiting(msg,arrivals)
      else screen()
      reconnected=false
      showConnection(msg.hostOnline?'':'Waiting for the host to reconnect…',true)
    }
  }
  current.onclose=()=>{
    if(current!==ws)return
    clearTimeout(timeout)
    connecting=false
    if(seat){
      showConnection('Reconnecting…',true)
      retry=setTimeout(()=>connect({type:'resume',...seat}),1000)
    }else showError('Can’t reach the game server. Check your connection and try again.')
  }
}
setInterval(()=>{if(seat&&ws?.readyState===1)ping()},12000)
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&seat){
    lag=Infinity
    if(ws?.readyState===1)ping()
    else if(!connecting)connect({type:'resume',...seat})
  }
})

function confirmAction(title,text,act,btn){
  modal(`<h2 id="dialogTitle">${title}</h2><p>${text}</p>${ui.action(act,btn,'','danger')}${ui.action('close','Cancel','','white')}`)
}
async function copy(){
  const url=ui.link(room,netIndex)
  try{await navigator.clipboard.writeText(url);toast('Invite link copied!')}
  catch {
    modal(`<h2 id="dialogTitle">Invite link</h2><p>Copy this address to share it.</p><input readonly value="${ui.esc(url)}">`)
    dialog.querySelector('input').select()
  }
}
async function handle(act,arg,level){
  switch(act){
    case 'home':return home()
    case 'help':return modal(ui.help(matches,!!counter))
    case 'about':return modal(ui.about(arg,practiceRules,matches))
    case 'close':return dialog.close()
    case 'sound':
      muted=!muted;localStorage.setItem('muted',muted?'yes':'no')
      header()
      if(!muted)sound('go')
      return
    case 'screen':
      try{await (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}
      catch{toast('Fullscreen is unavailable here.')}
      return
    case 'practice':return practice(arg)
    case 'endless':return level===undefined?modal(ui.levels(arg)):practice(arg,+level)
    case 'training':return openTraining()
    case 'train':return train()
    case 'again':return openTraining(true)
    case 'progress':case 'records':
      session=null
      page=act
      return screen()
    case 'month':{
      const {days}=savedTraining()
      const selected=$('.day[aria-pressed=true]').dataset.do.split(':')[1]
      if(!days.some(d=>d.date===selected))return screen()
      $('.calendar').innerHTML=pages.calendar(days,selected,arg)
      const nav=$(`.month-nav button:enabled[data-do$=":${level}"]`)||$('.month-nav button:enabled')
      nav?.focus({preventScroll:true})
      return
    }
    case 'calendar':case 'day':{
      const {days}=savedTraining(),day=days.find(d=>d.date===arg)
      if(!day||!root.querySelector(`.day[data-do="day:${arg}"]`))return screen()
      for(const button of root.querySelectorAll('.day'))button.setAttribute('aria-pressed',button.dataset.do==='day:'+arg)
      const point=$('.day[aria-pressed=true]'),strip=$('.day-strip')
      strip.scrollLeft+=point.getBoundingClientRect().left-strip.getBoundingClientRect().left+(point.offsetWidth-strip.clientWidth)/2
      $('.calendar').innerHTML=pages.calendar(days,arg)
      if(act==='calendar')$('.month-days [aria-pressed=true]').focus({preventScroll:true})
      $('.day-detail').innerHTML=pages.dayDetail(day)
      $('.skill-chart').innerHTML=pages.skillChart(days,arg)
      return
    }
    case 'clear':
      return arg==='training'?confirmAction('Clear your progress?','This deletes every Daily training saved on this device, including today’s. It can’t be undone.','forget:training','Clear progress')
        :confirmAction('Clear your high scores?','This deletes the high scores saved on this device. It can’t be undone.','forget:records','Clear high scores')
    case 'forget':
      keep(arg,null)
      return screen()
    case 'create':return connect({type:'create'})
    case 'join':page='join';return screen()
    case 'settings':return modal(ui.settings(room))
    case 'rules':return modal(ui.practiceSettings(arg,practiceRules))
    case 'defaults':{
      const {modes,repeat,order,rules}=defaultSettings,values={repeat,order,...rules}
      for(const input of dialog.querySelectorAll('form input'))input.checked=input.name==='modes'?modes.includes(input.value):input.value===String(values[input.name])
      dialog.querySelector('form .primary').disabled=false
      return
    }
    case 'copy':return copy()
    case 'switchIP':netIndex++;return screen()
    case 'kick':{
      const p=room.players.find(p=>p.id===arg)
      return confirmAction('Remove '+ui.esc(p.name)+'?','This will free up a seat.','remove:'+arg,'Remove player')
    }
    case 'remove':dialog.close();return send({type:'kick',id:arg})
    case 'leave':
      if(solo)return exitPractice()
      if(room.me!=='host')return confirmAction('Leave the game?','Your seat and points will be lost.','exit','Leave game')
      if(['lobby','final'].includes(room.phase))return confirmAction('Close this room?','This disconnects all players.','exit','Close room')
      return confirmAction('End the game?',ui.endText(room),'end','End game')
    case 'exit':send({type:'leave'});return home()
    case 'end':dialog.close();return send({type:'end'})
    case 'stop':return confirmAction('End this round?',isRace(room.question.mode)?'Finish now with everyone in their current place.':'Finish now using the last completed stage. Players still in share first place.','finish','End round')
    case 'begin':return send({type:'begin',id:room.question.id})
    case 'finish':return send({type:'stop',id:room.question.id})
    case 'next':return send({type:'next',id:room.question.id})
    case 'start':case 'lobby':return send({type:act})
    default:return arena?.input(act,arg)
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button||button.disabled)return
  wakeAudio()
  const [act,arg,level]=button.dataset.do?.split(':')||[]
  // Cubes play their own note.
  if(act!=='sound'&&act!=='cube') sound('tap')
  if(act)handle(act,arg,level)
})
document.addEventListener('keydown',e=>{
  if(!arena||dialog.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey||room.question.mode==='low')return
  const colourChoice=room.question.mode==='colour'&&room.question.rules.colourInput==='choice'
  if(room.question.mode==='colour'&&!colourChoice){
    const direction=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key)
    if(direction>=0){e.preventDefault();arena.input('direction',direction)}
    return
  }
  if(colourChoice||['read','verse'].includes(room.question.mode)){
    const pick=pickedOption(room.question,e.key)
    if(pick!==null){e.preventDefault();arena.input('option',pick)}
    return
  }
  if(room.question.mode==='pattern'){
    const pick='1234'.indexOf(e.key)
    if(pick>=0){e.preventDefault();arena.input('cube',pick)}
    return
  }
  const word=room.question.mode==='word'
  const key=(word?/^[a-z]$/i:/^\d$/).test(e.key)?word?'type':'key':e.key==='Backspace'?'erase':e.key==='Enter'&&!word?'submit':null
  if(key){e.preventDefault();arena.input(key,e.key.toLowerCase())}
})
// A form may leave out rules that don't affect the chosen game.
const pickedRules=data=>Object.fromEntries(Object.keys(ruleOptions).filter(key=>data.has(key)).map(key=>[key,typeof ruleOptions[key][0]==='number'?+data.get(key):data.get(key)]))
document.addEventListener('submit',e=>{
  e.preventDefault()
  wakeAudio()
  const data=new FormData(e.target)
  if(e.target.id==='join'){
    $('#joinError').textContent=''
    connect({type:'join',code:data.get('code'),name:data.get('nickname').trim(),avatar:+data.get('avatar')})
  }
  if(e.target.id==='settings'){
    const modes=data.getAll('modes')
    if(!modes.length)return
    send({type:'settings',modes,repeat:+data.get('repeat'),order:data.get('order'),rules:pickedRules(data)})
    dialog.close()
  }
  if(e.target.id==='verseAnswer')arena?.input('submit')
  if(e.target.id==='practiceSettings'){
    practiceRules=changeRules(practiceRules,pickedRules(data))||practiceRules
    localStorage.setItem('practiceRules',JSON.stringify(practiceRules))
    modal(ui.about(e.target.dataset.mode,practiceRules,matches))
  }
})
document.addEventListener('change',e=>{
  if(e.target.closest('#settings'))$('#settings .primary').disabled=!$('#settings input[type=checkbox]:checked')
})
document.addEventListener('input',e=>{
  if(e.target.name==='code')e.target.value=e.target.value.replace(/\D/g,'')
})
if(seat){
  showConnection('Rejoining your game…',true)
  connect({type:'resume',...seat})
}else{
  if(query)page='join'
  screen()
}
