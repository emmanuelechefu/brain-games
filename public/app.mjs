import * as ui from './views.mjs'
import { icon } from './icons.mjs'
import { judge,beginRun,gradeStage,prepareStage,questionFor,endlessQuestion,stageBreak,tapTile,shownTaps,byTap,isWord,ruleOptions,defaultRules,defaultSettings,changeRules } from './game.mjs'
import { beginRace,stepRace,extendRace,isRace } from './race.mjs'
import { createArena } from './arena.mjs'

const $=s=>document.querySelector(s)
const root=$('main'),dialog=$('dialog'),connection=$('#connection')
$('#decoration').innerHTML=ui.decoration()

let seat=JSON.parse(sessionStorage.getItem('seat')||'null')
let muted=localStorage.getItem('muted')==='yes', audio
let page='home',room=null,arena=null,solo=false,netIndex=0
let practiceTimer
let ws,pending,connecting=false,offset=0,lag=Infinity,retry,toastTimer,timeout
const version=$('meta[name=version]').content,release=$('meta[name=release]').content
// The solo website has no game server, so it leaves out everything about matches.
const matches=$('meta[name=matches]').content==='on'
const query=matches&&new URLSearchParams(location.search).get('join')
if(query&&seat?.code!==query) seat=null
let practiceRules=defaultRules
try{practiceRules=changeRules(defaultRules,JSON.parse(localStorage.getItem('practiceRules')))||defaultRules}catch{}
const clock=()=>Date.now()+(solo?0:offset)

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
    back=solo?'Exit practice':room.me==='host'?room.phase==='lobby'||room.phase==='final'?'Close room':'End game':'Leave'
  }
  const full=document.fullscreenElement
  $('header').innerHTML=`<button class="nav-btn" data-do="${home?'help':act}">${icon(home?'circle-help':img,21)}${home?'How to play':back}</button>
    <div class="tools">${ui.small('sound',muted?'Turn sound on':'Mute sound',muted?'volume-x':'volume-2')}
    ${document.fullscreenEnabled?ui.small('screen',full?'Exit fullscreen':'Fullscreen',full?'minimize':'maximize'):''}</div>`
}
document.addEventListener('fullscreenchange',header)

function screen(){
  dialog.close()
  arena?.destroy()
  arena=null
  header()
  document.body.dataset.page=page
  document.body.dataset.phase=room?.phase||''
  if(page==='home') root.innerHTML=ui.home(release,version,matches)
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
        expired(){if(solo)finishPractice(null)}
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
// Endless practice supplies a level, using zero for races.
function practice(mode,level){
  clearTimeout(practiceTimer)
  solo=true
  page='match'
  room={me:'solo',phase:'round',taps:[],players:[{id:'solo',...(isRace(mode)?beginRace():beginRun(practiceRules))}],
    question:level===undefined?questionFor(mode,0,clock(),null,practiceRules):endlessQuestion(mode,level,clock(),null,practiceRules)}
  screen()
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
    practiceTimer=setTimeout(()=>{
      if(!solo||room?.question!==q)return
      room.phase='result'
      screen()
    },1500)
  }
  arena.update(room)
}
function finishPractice(entry){
  const q=room.question,player=room.players[0]
  if(q.closedAt!=null)return
  const progress=gradeStage(player,q,entry)
  Object.assign(player,progress,{answer:entry?.value,took:entry?entry.time-q.answer:undefined})
  q.closedAt=clock()
  q.last=!progress.lives
  q.until=q.closedAt+stageBreak(q,q.last)
  if(q.last)player.result={...judge(q,entry),...progress}
  arena?.update(room)
  practiceTimer=setTimeout(()=>{
    if(!solo||room?.question!==q)return
    if(q.last)room.phase='result'
    else{
      const next=q.endless?endlessQuestion(q.mode,q.level,clock(),q):questionFor(q.mode,q.turn+1,clock(),q)
      room.question=next
      room.taps=[]
      Object.assign(player,prepareStage(progress,next),{answer:null})
    }
    screen()
  },Math.max(0,q.until-clock()))
}
function home(message){
  clearTimeout(practiceTimer)
  sessionStorage.removeItem('seat')
  seat=room=pending=null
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
      if(same&&msg.phase==='lobby'&&msg.players.length>room.players.length)sound('join')
      room=msg
      page='match'
      if(same&&arena) arena.update(msg,reconnected)
      else if(same&&msg.phase==='lobby') root.innerHTML=msg.me==='host'?ui.hostLobby(msg,netIndex):ui.waiting(msg)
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
    case 'help':return modal(ui.help(matches))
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
      if(solo)return home()
      if(room.me!=='host')return confirmAction('Leave the game?','Your seat and points will be lost.','exit','Leave game')
      if(['lobby','final'].includes(room.phase))return confirmAction('Close this room?','This disconnects all players.','exit','Close room')
      return confirmAction('End the game?','Scores will reset and everyone will return to the lobby.','lobby','End game')
    case 'exit':send({type:'leave'});return home()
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
    const option='abcdef'.indexOf(e.key.toLowerCase()),pick=option>=0?option:'123456'.indexOf(e.key)
    if(pick>=0&&(!colourChoice||pick<4)){e.preventDefault();arena.input('option',pick)}
    return
  }
  // A book is typed into a real text box, unless there are choices to pick from.
  if(room.question.mode==='verse'&&!room.question.data.options)return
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
