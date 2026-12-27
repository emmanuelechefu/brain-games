export const games = {
  low: {
    name: "Low to High",
    rules: "Memorize the numbers, then tap their hidden spots from lowest to highest. Each tap shows its number, and one wrong tap costs a life. Survive three stages at each size to earn your lives back.",
    prompt: "Tap from lowest to highest",
  },
  head: {
    name: "Head Count",
    rules: "Count the people, then track who walks in and out. How many stay inside?",
    prompt: "How many are inside?",
  },
  box: {
    name: "Box Count",
    rules: "Count the boxes in a quick flash. Enter the total after they disappear.",
    prompt: "How many boxes did you see?",
  }
}
export const modes = Object.keys(games)
export const maxPlayers = 12
export const avatarNames = ['Cat','Frog','Bunny','Chick','Bear','Pig','Pink cat','Yellow frog','Blue bunny','Orange chick','Brown bear','Purple pig']
// Read in row order, with dots marking actual gaps in the playing field.
// Indices always refer to the occupied squares, including during a replay.
export const lowLayouts = {
  4:  ['XX',  'XX'],
  5:  ['X.X', '.X.', 'X.X'],
  6:  ['..X', '.XX', 'XXX'],
  7:  ['.XX', 'XXX', 'XX.'],
  8:  ['XX',  'XX',  'XX',  'XX'],
  9:  ['XXX', 'XXX', 'XXX'],
  10: ['.XX', 'XXX', 'XXX', '.XX'],
  11: ['.XX', 'XXX', 'XXX', 'XXX'],
  12: ['XXX', 'XXX', 'XXX', 'XXX']
}
export const lowSizes=Object.keys(lowLayouts).map(Number)
// The host picks from these in the lobby, and solo players before they practice.
// Times are in seconds.
export const ruleOptions={reveal:[1,2,3,4,5],answer:[5,10,15,20],lives:[1,2,3]}
export const defaultRules={reveal:2,answer:10,lives:2}
// Return a complete set of rules, or null if a change isn't on the list.
export function changeRules(current,changes){
  const rules={}
  for(const [key,options] of Object.entries(ruleOptions)){
    rules[key]=changes?.[key]??current[key]
    if(!options.includes(rules[key]))return null
  }
  return rules
}
export const livesText=n=>n+(n===1?' life':' lives')
export const stagesPerLevel=3
export const levelCount=mode=>mode==='low'?lowSizes.length:5
export const levelName=(mode,level)=>mode==='low'?lowSizes[level]+' numbers':'Level '+(level+1)
export const regularStages=mode=>levelCount(mode)*stagesPerLevel
export const answerLimit=(sudden,rules=defaultRules)=>Math.max(2000,(rules.answer-sudden)*1000)
const rand = (a,b) => a + Math.floor(Math.random()*(b-a+1))
const sample = (n,m) => {
  const pool = Array.from({length:n},(_,i)=>i)
  return Array.from({length:m},()=>pool.splice(rand(0,pool.length-1),1)[0])
}

export const houseDrop=2300
export const trafficStart=2900

// "right" is the side arrivals start on. Departures use the opposite
// side, so both groups remain readable even when the net change is zero.
function traffic(initial,level){
  let inside=initial
  const waves=[]
  for(let i=0;i<level+3;i++){
    let enter=0,leave=0
    if(level<2){
      const last=i===level+2
      const arriving=last&&waves.every(w=>!w.enter)?true:
        last&&waves.every(w=>!w.leave)?false:inside<=1||(inside<10&&Math.random()<.5)
      if(arriving)enter=rand(1,2)
      else leave=rand(1,Math.min(2,inside))
    }else{
      // Only people already inside can leave. Keep at least one person
      // for the next wave and vary the totals to avoid trivial sequences.
      const pairs=[]
      for(let out=1;out<=Math.min(3,inside);out++){
        for(let incoming=1;incoming<=3;incoming++){
          if(inside-out+incoming>10)continue
          if(out===incoming&&(i===0||waves.at(-1).enter===waves.at(-1).leave))continue
          pairs.push([incoming,out])
        }
      }
      ;[enter,leave]=pairs[rand(0,pairs.length-1)]
    }
    waves.push({enter,leave,right:Math.random()<.5})
    inside+=enter-leave
  }
  return waves
}

// Each client animates from the same timestamps. Only the server judges entries.
export function puzzle(mode,level=0,now=Date.now(),rules=defaultRules) {
  const intro = level===0?5000:3300
  const watch = now + intro
  let duration, data
  if (mode==='low') {
    const size = lowSizes[level]
    if (!size) throw new RangeError('Invalid Low to High level')
    let tiles
    do tiles = sample(Math.max(9,size),size).map(i=>i+1)
    while(tiles.every((n,i)=>!i||n>tiles[i-1]))
    data = {tiles,size}
    duration = rules.reveal*1000
  } else if (mode==='head') {
    const initial = rand(3,6)
    const waves=traffic(initial,level)
    const step = 1860-level*115
    duration = trafficStart + waves.length*step + 350
    data = {initial,waves,step}
  } else {
    const size = rand(4+level*2,7+level*2)
    const boxes = sample(25,size).sort((a,b)=>(a%5+Math.floor(a/5))-(b%5+Math.floor(b/5)))
    data = {boxes}
    duration = [1500,1200,1000,850,700][level]
  }
  const answer = watch + duration
  return {mode,level,intro,watch,answer,end:answer+answerLimit(0,rules),data}
}
export function solution(q) {
  const {tiles,initial,waves,boxes} = q.data
  if(q.mode==='low') return tiles.map((_,i)=>i).sort((a,b)=>tiles[a]-tiles[b])
  if(q.mode==='box') return boxes.length
  return waves.reduce((total,w)=>total+w.enter-w.leave,initial)
}
// Low to High sends one tile index per tap. The other games send a total.
export function validInput(q,v) {
  return Number.isInteger(v)&&v>=0&&(q.mode==='low'?v<q.data.size:v<=99)
}
// The first wrong tile ends the attempt, as does the final correct one.
export function tapTile(q,taps,tile){
  const order=solution(q)
  const right=order[taps.length]===tile
  const next=[...taps,tile]
  return {taps:next,right,done:!right||next.length===order.length}
}
export const tapNumbers=(q,taps)=>taps.map(i=>[i,q.data.tiles[i]])
export function judge(q,entry) {
  const correct = !!entry && JSON.stringify(entry.value)===JSON.stringify(solution(q))
  const ms = entry ? Math.max(0,entry.time-q.answer) : null
  const bonus = Math.round(300*Math.max(0,1-ms/(q.end-q.answer)))
  return {correct,ms,points:correct ? 700+bonus : 0,value:entry?.value??null}
}

// Every surviving seat moves together. Hosted and practice runs use the same stages.
// Later stages keep the rules of the stage before them.
export function questionFor(mode,turn=0,now=Date.now(),previous=null,rules=previous?.rules||defaultRules) {
  const level=Math.min(levelCount(mode)-1,Math.floor(turn/stagesPerLevel))
  const sudden=Math.max(0,turn-regularStages(mode)+1)
  const stage=sudden?0:turn%stagesPerLevel+1
  return {...stageQuestion(mode,level,turn,sudden,now,previous,rules),stage}
}
// Endless practice repeats one level. It has no stages, lost lives or sudden death.
export function endlessQuestion(mode,level,now=Date.now(),previous=null,rules=previous?.rules||defaultRules){
  const turn=previous?previous.turn+1:0
  return {...stageQuestion(mode,level,turn,0,now,previous,rules),stage:0,endless:true}
}
function stageQuestion(mode,level,turn,sudden,now,previous,rules){
  let q
  do q=puzzle(mode,level,now,rules)
  while(previous&&JSON.stringify(q.data)===JSON.stringify(previous.data))
  const intro=turn===0?5000:200
  const watch=now+intro,answer=watch+(q.answer-q.watch)
  return {...q,rules,turn,sudden,intro,watch,answer,end:answer+answerLimit(sudden,rules)}
}

export function beginRun(rules=defaultRules){
  return {lives:rules.lives,survived:0,cleared:0,outAt:null,verdict:null}
}

export function gradeStage(progress,q,entry){
  if(!progress.lives)return progress
  const {correct}=judge(q,entry)
  const lives=progress.lives-Number(!correct&&!q.endless)
  return {
    lives,survived:progress.survived+Number(lives>0),
    cleared:progress.cleared+Number(correct),
    outAt:lives?null:q.turn+1,
    verdict:correct?'clear':entry?'miss':'timeout'
  }
}
export function prepareStage(run,q){
  if(!run.lives)return {...run,verdict:null}
  const lives=q.sudden?1:q.stage===1?q.rules.lives:run.lives
  return {...run,lives,verdict:null}
}

export function stageBreak(q,last){
  if(q.mode!=='low')return last?3000:q.stage===3?3500:2600
  if(last)return 2100
  if(!q.endless&&q.turn===regularStages(q.mode)-1)return 3200
  return q.stage===stagesPerLevel?2500:1750
}
export function nextStageText(q){
  if(q.endless)return 'Next puzzle coming up'
  if(q.last)return 'Round complete'
  const rules=q.rules||defaultRules
  if(q.turn===regularStages(q.mode)-1)return 'Sudden death next · 1 life · '+answerLimit(1,rules)/1000+'s to answer'
  if(q.sudden)return 'Next stage · '+answerLimit(q.sudden+1,rules)/1000+'s to answer'
  if(q.stage===stagesPerLevel)return (q.mode==='low'?(q.data.size+1)+' numbers':'Level '+(q.level+2))+' next'+(rules.lives>1?' · Back to '+livesText(rules.lives):'')
  return 'Next up · Stage '+(q.stage+1)+' of '+stagesPerLevel
}
