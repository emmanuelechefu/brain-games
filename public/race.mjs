// Phones and the server follow the same sequence and finish line.
import {colourLength,makeColours} from './colour.mjs'
import {shuffle} from './shuffle.mjs'

export const raceLength=40
export const isRace=mode=>['math','times','colour'].includes(mode)
export const raceTarget=mode=>mode==='colour'?colourLength:raceLength
// Daily training runs shorter races.
export const raceGoal=q=>q.goal??raceTarget(q.mode)
export const raceItems=q=>q.mode==='colour'?q.data.cards:q.data.sums
export const raceAnswer=(q,i)=>q.mode==='colour'?q.data.cards[i].ink:sumAnswer(q.data.sums[i])
export function extendRace(q,done){
  const items=raceItems(q)
  if(q.endless&&items.length-done<10)items.push(...(q.mode==='colour'?makeColours(items.at(-1)):q.mode==='times'?makeTimes():makeSums()))
}
// Everyone gets to finish. This only stops an abandoned phone from holding up the match.
export const raceLimit=5*60*1000

const range=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i)
// Whole numbers from 1 to 20 only, with no zeros or negative answers.
const additions=range(1,10).flatMap(a=>range(1,10).map(b=>a+'+'+b))
const subtractions=range(2,20).flatMap(a=>range(1,10).filter(b=>a-b>=1&&a-b<=10).map(b=>a+'-'+b))
// Half of each kind in a random order, without repeats.
export const makeSums=()=>shuffle([additions,subtractions].flatMap(list=>shuffle([...list]).slice(0,raceLength/2)))
// The times tables up to 12 × 12, leaving out the 1s. Each pair comes up once per race,
// either way round, so 7 × 8 and 8 × 7 never both appear.
const products=range(2,12).flatMap(a=>range(a,12).map(b=>[a,b]))
export const makeTimes=()=>shuffle([...products]).slice(0,raceLength).map(pair=>shuffle([...pair]).join('*'))
export function sumAnswer(sum){
  const [a,b]=sum.split(/[+*-]/).map(Number)
  return sum.includes('*')?a*b:sum.includes('+')?a+b:a-b
}
export const sumText=sum=>sum.replace('+',' + ').replace('-',' − ').replace('*',' × ')

// Times are milliseconds since the first question appeared.
export const beginRace=()=>({done:0,at:null,time:null})
export function stepRace(run,q,value,at){
  if(run.time!=null||value!==raceAnswer(q,run.done))return run
  const done=run.done+1
  return {done,at,time:!q.endless&&done===raceGoal(q)?at:null}
}

// More answers puts you ahead. On equal answers, whoever got there first is ahead.
const ahead=(a,b)=>a.done!==b.done?a.done>b.done:a.done>0&&a.at<b.at
export const racePlace=(run,runs)=>1+runs.filter(other=>ahead(other,run)).length
export const ordinal=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')
const pad=n=>String(n).padStart(2,'0')
export const clockText=ms=>Math.floor(ms/60000)+':'+pad(Math.floor(ms/1000)%60)
export const raceTime=ms=>clockText(ms)+'.'+Math.floor(ms/100)%10
