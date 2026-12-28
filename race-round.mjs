import {allIn,nextDrop} from './drops.mjs'
import {beginRace,stepRace,racePlace,raceTarget} from './public/race.mjs'

export function startRace(players){
  for(const p of players)Object.assign(p,{run:beginRace(),entry:null,taps:[]})
}
// Phones check answers themselves so they can move on at once, and only send correct ones.
export function answerRace(p,q,msg,now){
  if(q.closedAt!=null||msg.id!==q.id||p.entry)return 'stale'
  if(now<q.answer||now>=q.end)return 'invalid'
  const run=stepRace(p.run,q,msg.value,now-q.answer)
  if(run===p.run)return 'invalid'
  p.run=run
  if(run.time==null)return 'moved'
  p.entry={time:now,value:null}
  return 'accepted'
}
// The race goes on after the winner, so everyone still connected gets to finish.
export function tickRace({q,players},now){
  if(q.closedAt!=null)return now<q.until?q.until:null
  if(now>=q.end||allIn(players,now)){
    Object.assign(q,{closedAt:now,last:true,until:now+3000})
    return q.until
  }
  return now<q.watch-200?q.watch-200:Math.min(q.end,nextDrop(players,now))
}
export function raceResult(p,players,q,share){
  const runs=players.map(p=>p.run),{done,time}=p.run
  const place=racePlace(p.run,runs)
  const winner=q.competitive&&done>0&&place===1
  const points=!runs.some(run=>run.done)?0:q.competitive?share(place-1):Math.round(done/raceTarget(q.mode)*1000)
  return {done,time,place,winner,correct:winner||!q.competitive&&time!=null,points}
}
