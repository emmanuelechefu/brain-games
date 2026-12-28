import {isRace} from './public/race.mjs'
import {randomBytes} from 'node:crypto'
import {allIn,nextDrop} from './drops.mjs'
import {startRace,answerRace,tickRace,raceResult} from './race-round.mjs'
import {beginRun,gradeStage,questionFor,prepareStage,stageBreak,regularStages,validInput,tapTile,shownTaps,byTap,isWord,speedRound} from './public/game.mjs'

const makeId=()=>randomBytes(6).toString('hex')
export function startRound(players,mode,now=Date.now(),rules){
  if(isRace(mode))startRace(players)
  else for(const p of players){
    p.run=beginRun(rules)
    p.entry=null
    p.taps=[]
  }
  return {...questionFor(mode,0,now,null,rules),id:makeId(),competitive:players.length>1}
}

// A match round opens on its explanation page, held until the host starts it. The clock
// set by startRound is ignored until then, and moved so everyone gets the same countdown.
const startCount=3000
export function beginRound(q,now=Date.now()){
  const shift=now+startCount-q.watch
  for(const time of ['watch','answer','end'])q[time]+=shift
  q.intro=startCount
  q.held=false
}

export function answerStage(p,q,msg,now=Date.now()){
  if(q.held)return 'stale'
  if(isRace(q.mode))return answerRace(p,q,msg,now)
  if(q.closedAt!=null||msg.id!==q.id||!p.run.lives||p.entry)return 'stale'
  if(now<q.answer||now>=q.end||!validInput(q,msg.value))return 'invalid'
  // A wrong guess only costs time.
  if(q.mode==='word'&&!isWord(q,msg.value)){
    p.taps=[...p.taps,msg.value]
    return 'tapped'
  }
  if(!byTap(q)){
    p.entry={time:now,value:msg.value}
    return 'accepted'
  }
  // A pattern can use the same cube again. A number is only tapped once.
  if(q.mode==='low'&&p.taps.includes(msg.value))return 'stale'
  const {taps,right,done}=tapTile(q,p.taps,msg.value)
  p.taps=taps
  if(!done)return 'tapped'
  p.entry={time:now,value:taps,missed:!right}
  return 'accepted'
}

// A wrong tap shows its lost life at once. The run itself changes in settle(),
// so an early miss can't end the stage for players who are still tapping.
export function publicRun(p,q){
  if(q.closedAt!=null||!p.entry?.missed)return p.run
  return {...p.run,lives:p.run.lives-1,verdict:'miss'}
}
// Only the player who made them receives these tapped numbers or wrong guesses.
export const publicTaps=(p,q)=>shownTaps(q,p.taps)

// In a speed round the fastest player wins back a life. The slowest loses one, or the two
// slowest while five or more are still in. Anyone who ran out of time is slowest of all,
// and already loses a life for that.
function speedChanges(active,q){
  const changes=new Map()
  if(!speedRound(q)||active.length<2)return changes
  const solved=active.filter(p=>p.entry).sort((a,b)=>a.entry.time-b.entry.time)
  const slowest=(active.length>=5?2:1)-(active.length-solved.length)
  if(slowest>0)for(const p of solved.slice(-slowest))changes.set(p,-1)
  if(solved.length)changes.set(solved[0],1)
  return changes
}

// Apart from a wrong tap, the host and phones only see who locked in until this settlement.
// An eliminated seat stays in the room as a spectator.
function settle(players,q,now){
  const speed=speedChanges(players.filter(p=>p.run.lives),q)
  for(const p of players)p.run=gradeStage(p.run,q,p.entry,speed.get(p))
  q.closedAt=now
  q.last=players.every(p=>!p.run.lives)
  q.until=now+stageBreak(q,q.last)
}

// Return the next wake-up time. The room owns a single question and deadline.
// The last player standing keeps going, so a round only ends once everyone is out.
export function tickRound(room,now=Date.now()){
  const {q,players}=room
  if(q.held)return Infinity
  if(isRace(q.mode))return tickRace(room,now)
  const active=players.filter(p=>p.run.lives)
  const over=!active.length
  if(q.closedAt!=null){
    if(now<q.until)return q.until
    if(q.last||over)return null
    const next=questionFor(q.mode,q.turn+1,now,q)
    room.q={...next,id:makeId(),competitive:q.competitive}
    for(const p of players){
      p.run=prepareStage(p.run,next)
      p.entry=null
      p.taps=[]
    }
    return next.end
  }
  if(over)return null
  if(now>=q.end||allIn(active,now)){
    settle(players,q,now)
    return q.until
  }
  return now<q.watch-200?q.watch-200:Math.min(q.end,nextDrop(active,now))
}

export function publicQuestion(q,now){
  // Nothing about the first question goes out while the round is held. Its times are moved
  // a day off as well, so a page that doesn't know about waiting can't start by itself.
  if(q.held){
    const shift=now+24*60*60*1000-q.watch
    q={...q,watch:q.watch+shift,answer:q.answer+shift,end:q.end+shift}
  }
  // The story goes out once, while it plays. The right answer waits for the reveal.
  if(q.mode==='read'){
    const {step,text,ask,options,right}=q.data
    if(q.closedAt!=null)return {...q,data:{step,ask,options,right}}
    if(now<q.watch-200)return {...q,data:{}}
    return {...q,data:{step,ask,options,...(step===0&&now<q.answer?{text}:{})}}
  }
  if(isRace(q.mode))return now>=q.watch-200?q:{...q,data:{}}
  // The verse stays up while players answer. Its reference waits for the reveal.
  if(q.mode==='verse'&&q.closedAt==null){
    const {text,options}=q.data
    return {...q,data:now>=q.watch-200?{text,...(options&&{options})}:{}}
  }
  // The letters stay up while players answer. The words wait for the reveal.
  if(q.mode==='word'&&q.closedAt==null){
    const {letters,size}=q.data
    return {...q,data:now>=q.watch-200?{letters,size}:{size}}
  }
  const visible=q.closedAt!=null||(now>=q.watch-200&&now<q.answer)
  return {...q,data:visible?q.data:{size:q.data.size}}
}

// Everyone's place is worth something. Up to four players this is 1000, 750, 500, 250.
const placePoints=(ahead,count)=>Math.round((1-ahead/Math.max(4,count))*100)*10
export function roundResult(p,players,q){
  if(isRace(q.mode))return raceResult(p,players,q,ahead=>placePoints(ahead,players.length))
  const {lives,survived,cleared,outAt,verdict}=p.run
  // The order is defined by survival alone. Simultaneous exits share a place.
  const ahead=players.filter(other=>other.run.survived>survived||
    (other.run.survived===survived&&other.run.lives&&!lives)).length
  const place=ahead+1
  const winner=q.competitive&&place===1
  const points=!players.some(p=>p.run.cleared)?0:q.competitive?placePoints(ahead,players.length):Math.round(Math.min(1,survived/regularStages(q.mode))*1000)
  return {lives,survived,cleared,outAt,verdict,place,winner,correct:winner||!q.competitive&&cleared>0,points}
}
