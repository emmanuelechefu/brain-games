// Counts visits, games started and training scores on the solo website, using GoatCounter. It
// only sends the name of what happened. The local game has no counter, so it sends nothing.
import {skills,drills,dayScore} from './training.mjs'
import {games} from './game.mjs'

export const visit=(path,from='')=>({p:path,t:'Brain Rush',r:from})
// Every game counts, even if the same person plays it again straight away ("ns").
const event=name=>({p:name,t:name,e:true,ns:true})
export const gameStarted=(way,mode)=>event(way+': '+games[mode].name)
// Scores go in as a range, such as 60-69%, never the exact number.
export function scoreRange(score){
  const from=Math.min(90,Math.floor(score/10)*10)
  return from+'-'+(from===90?100:from+9)+'%'
}
export const trainingFinished=day=>[event('Training finished'),event('Brain strength: '+scoreRange(dayScore(day))),
  ...day.games.map(g=>event(skills[drills[g.mode].skill].name+': '+scoreRange(g.score)))]

// GoatCounter takes four a second at most, so a few at once wait their turn.
const gap=300
export function createCounter(code,send=url=>navigator.sendBeacon?.(url)){
  if(!code)return ()=>{}
  const waiting=[]
  let timer=null
  const next=()=>{
    timer=waiting.length?setTimeout(next,gap):null
    // Counting must never get in the way of the game.
    if(waiting.length)try{send(waiting.shift())}catch{}
  }
  return (...hits)=>{
    for(const hit of hits){
      const query=Object.entries({...hit,rnd:Math.random().toString(36).slice(2,7)}).filter(([,value])=>value)
      waiting.push(`https://${code}.goatcounter.com/count?${new URLSearchParams(query)}`)
    }
    if(!timer)next()
  }
}
