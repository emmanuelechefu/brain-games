import {randomBytes} from 'node:crypto'
import {beginRun,gradeStage,questionFor,prepareStage,stageBreak,regularStages,validInput,tapTile,tapNumbers} from './public/game.mjs'

const makeId=()=>randomBytes(6).toString('hex')
export function startRound(players,mode,now=Date.now(),rules){
  for(const p of players){
    p.run=beginRun(rules)
    p.entry=null
    p.taps=[]
  }
  return {...questionFor(mode,0,now,null,rules),id:makeId(),competitive:players.length>1}
}

export function answerStage(p,q,msg,now=Date.now()){
  if(q.closedAt!=null||msg.id!==q.id||!p.run.lives||p.entry)return 'stale'
  if(now<q.answer||now>=q.end||!validInput(q,msg.value))return 'invalid'
  if(q.mode!=='low'){
    p.entry={time:now,value:msg.value}
    return 'accepted'
  }
  if(p.taps.includes(msg.value))return 'stale'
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
// Only the player who tapped receives these numbers.
export const publicTaps=(p,q)=>q.mode==='low'?tapNumbers(q,p.taps):[]

// Apart from a wrong tap, the host and phones only see who locked in until this settlement.
// An eliminated seat stays in the room as a spectator.
function settle(players,q,now){
  for(const p of players)p.run=gradeStage(p.run,q,p.entry)
  q.closedAt=now
  q.last=players.every(p=>!p.run.lives)
  q.until=now+stageBreak(q,q.last)
}

// Return the next wake-up time. The room owns a single question and deadline.
// The last player standing keeps going, so a round only ends once everyone is out.
export function tickRound(room,now=Date.now()){
  const {q,players}=room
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
  if(now>=q.end||active.every(p=>p.entry)){
    settle(players,q,now)
    return q.until
  }
  return now<q.watch-200?q.watch-200:q.end
}

export function publicQuestion(q,now){
  const visible=q.closedAt!=null||(now>=q.watch-200&&now<q.answer)
  return {...q,data:visible?q.data:{size:q.data.size}}
}

export function roundResult(p,players,q){
  const {lives,survived,cleared,outAt,verdict}=p.run
  // The order is defined by survival alone. Simultaneous exits share a place.
  const ahead=players.filter(other=>other.run.survived>survived||
    (other.run.survived===survived&&other.run.lives&&!lives)).length
  const place=ahead+1
  const winner=q.competitive&&place===1
  // Everyone's place is worth something. Up to four players this is 1000, 750, 500, 250.
  const share=1-ahead/Math.max(4,players.length)
  const points=!players.some(p=>p.run.cleared)?0:q.competitive?Math.round(share*100)*10:Math.round(Math.min(1,survived/regularStages(q.mode))*1000)
  return {lives,survived,cleared,outAt,verdict,place,winner,correct:winner||!q.competitive&&cleared>0,points}
}
