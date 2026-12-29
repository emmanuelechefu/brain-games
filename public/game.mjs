import {makeColours} from './colour.mjs'
import {shuffle} from './shuffle.mjs'
import {drawWord} from './words.mjs'
import {makeSums,makeTimes,raceAnswer,raceItems,isRace,raceLimit} from './race.mjs'
import {makePattern,patternSizes,patternTime,extraTime} from './pattern.mjs'
import {verseLevels,verseTime,verseHints,verseQuestion,validBook} from './bible.mjs'
import {newStory,storyQuestion,readTime,readSpeeds} from './reading.mjs'

// The stages in each level, and how many levels to clear before lives come back.
const pacing={
  low:{stages:3,refill:1},
  head:{stages:3,refill:1},
  box:{stages:3,refill:1},
  word:{stages:3,refill:1},
  read:{stages:2,refill:2},
  pattern:{stages:2,refill:3},
  verse:{stages:3,refill:1},
  colour:{stages:1,refill:1},
  math:{stages:1,refill:1},
  times:{stages:1,refill:1}
}
export const stagesPerLevel=mode=>pacing[mode].stages
export const refillEvery=mode=>pacing[mode].refill
export const refillsAt=(mode,level)=>level>0&&level%refillEvery(mode)===0
export const numberWord=n=>['zero','one','two','three','four','five','six'][n]??String(n)

export const games = {
  low: {
    name: "Low to High",
    rules: "Memorize the numbers, then tap their hidden spots from lowest to highest. Each tap shows its number, and one wrong tap costs a life.",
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
  },
  word: {
    name: "Word Scramble",
    rules: "Tap the letters in order to spell a word. A wrong guess clears, so keep trying until time runs out.",
    prompt: "Unscramble the word",
  },
  math: {
    name: "Quick Math",
    rules: "Race through 40 quick additions and subtractions. The first to finish wins.",
    solo: "Race through 40 quick additions and subtractions as fast as you can.",
    prompt: "Type the answer",
  },
  times: {
    name: "Times Tables",
    rules: "Race through 40 multiplications from the times tables, up to 12 × 12. The first to finish wins.",
    solo: "Race through 40 multiplications from the times tables, up to 12 × 12, as fast as you can.",
    prompt: "Type the answer",
  },
  read: {
    name: "Speed Read",
    rules: `Read a short story as it flashes by one word at a time. Then answer ${numberWord(stagesPerLevel('read'))} questions about it.`,
    prompt: "Pick the right answer",
  },
  pattern: {
    name: "Pattern Memory",
    rules: "Watch the cubes light up, then tap them back in the same order. One wrong tap ends that pattern.",
    prompt: "Tap the pattern back",
  },
  colour: {
    name: "Colour Conflict",
    rules: "Race through 30 words. Match the ink colour. If RED appears in blue, choose Blue.",
    prompt: "What colour is the ink?",
  },
  verse: {
    name: "Bible Verses",
    rules: "Read the verse from the New International Version (NIV) and work out which book it comes from. Pick from a few books at first, then type the name yourself.",
    prompt: "Which book is this from?",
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
export const ruleOptions={reveal:[1,2,3,4,5],answer:[5,10,15,20],lives:[1,2,3],stun:[.5,1,2,3],colourInput:['swipe','choice']}
export const defaultRules={reveal:2,answer:10,lives:2,stun:1,colourInput:'swipe'}
// These games set their own countdown at each level.
export const ownClock=['word','verse']
// The settings that change each game.
export const rulesFor=mode=>isRace(mode)?mode==='colour'?['colourInput','stun']:['stun']:[...(mode==='low'?['reveal']:[]),...(ownClock.includes(mode)?[]:['answer']),'lives']
export const gameOrders=['fixed','random']
export const defaultSettings={modes,repeat:1,order:'fixed',rules:defaultRules}
// In a random match, each pass through the games is shuffled on its own. Every game still
// gets the same number of rounds, and none comes up twice in a row unless it's the only one.
export function matchRounds({modes,repeat,order}){
  const rounds=[]
  for(let i=0;i<repeat;i++){
    const pass=order==='random'?shuffle([...modes]):[...modes]
    if(pass.length>1&&pass[0]===rounds.at(-1))pass.push(pass.shift())
    rounds.push(...pass)
  }
  return rounds
}
// Return a complete set of rules, or null if a change isn't on the list.
export function changeRules(current,changes){
  const rules={}
  for(const [key,options] of Object.entries(ruleOptions)){
    rules[key]=changes?.[key]??current[key]
    if(!options.includes(rules[key]))return null
  }
  return rules
}
// Word Scramble sets its own countdown, so the time to answer doesn't change it.
export const wordLevels=[{size:3,seconds:8},{size:4,seconds:6},{size:5,seconds:5},{size:6,seconds:5},{size:6,seconds:4}]
const wordSuddenSeconds=3
// In a match, its third level also wins the fastest player back a life and costs the slowest one.
const speedLevel=2
export const speedRound=q=>q.mode==='word'&&!!q.competitive&&q.level===speedLevel
export const speedText=rules=>rules.lives>1?'fastest wins back a life, slowest loses one':'slowest loses a life'
export const livesText=n=>n+(n===1?' life':' lives')
export const levelCount=mode=>({low:lowSizes,read:readSpeeds,pattern:patternSizes,word:wordLevels,verse:verseLevels})[mode]?.length??(isRace(mode)?1:5)
export const levelName=(mode,level)=>mode==='low'?lowSizes[level]+' numbers':mode==='read'?readSpeeds[level]+' words a minute':mode==='pattern'?patternSizes[level]+' steps':'Level '+(level+1)
// For tight spaces, such as "8 steps" or "600 WPM".
export const levelShort=(mode,level)=>mode==='read'?readSpeeds[level]+' WPM':levelName(mode,level)
export const refills=mode=>levelCount(mode)>refillEvery(mode)
export const regularStages=mode=>levelCount(mode)*stagesPerLevel(mode)
export const answerLimit=(sudden,rules=defaultRules,mode,level)=>
  isRace(mode)?raceLimit:mode==='verse'?verseTime(level,sudden):mode==='word'?(sudden?wordSuddenSeconds:wordLevels[level].seconds)*1000:Math.max(2000,(rules.answer-sudden)*1000)+(mode==='pattern'?extraTime(patternSizes[level]):0)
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
// Pass a story and step to ask the next question about a story players have already read,
// or sudden for the verses saved for sudden death.
export function puzzle(mode,level=0,now=Date.now(),rules=defaultRules,follow=null) {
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
  } else if (mode==='word') {
    // The letters appear as the countdown starts, so there is nothing to watch first.
    const {size} = wordLevels[level]
    const words = drawWord(size)
    let letters
    do letters = sample(size,size).map(i=>words[0][i]).join('')
    while(words.includes(letters))
    data = {letters,size,words}
    duration = 0
  } else if (mode==='math') {
    data = {sums:makeSums()}
    duration = 0
  } else if (mode==='times') {
    data = {sums:makeTimes()}
    duration = 0
  } else if (mode==='read') {
    data = storyQuestion(follow||newStory(stagesPerLevel(mode)))
    duration = follow?0:readTime(data.text,level)
  } else if (mode==='pattern') {
    const size = patternSizes[level]
    data = {steps:makePattern(size),size}
    duration = patternTime(size)
  } else if (mode==='colour') {
    data = {cards:makeColours()}
    duration = 0
  } else if (mode==='verse') {
    data = verseQuestion(level,follow?.sudden)
    duration = 0
  } else {
    const size = rand(4+level*2,7+level*2)
    const boxes = sample(25,size).sort((a,b)=>(a%5+Math.floor(a/5))-(b%5+Math.floor(b/5)))
    data = {boxes}
    duration = [1500,1200,1000,850,700][level]
  }
  const answer = watch + duration
  return {mode,level,intro,watch,answer,end:answer+answerLimit(0,rules,mode,level),data}
}
export function solution(q) {
  const {tiles,initial,waves,boxes} = q.data
  if(q.mode==='low') return tiles.map((_,i)=>i).sort((a,b)=>tiles[a]-tiles[b])
  if(q.mode==='box') return boxes.length
  if(q.mode==='word') return q.data.words[0]
  if(isRace(q.mode)) return raceItems(q).map((_,i)=>raceAnswer(q,i))
  if(q.mode==='read') return q.data.right
  if(q.mode==='pattern') return q.data.steps
  if(q.mode==='verse') return q.data.place[0]
  return waves.reduce((total,w)=>total+w.enter-w.leave,initial)
}
const sorted=letters=>[...letters].sort().join('')
// Low to High and Pattern Memory send one tile index per tap, and Word Scramble a
// guess that uses every letter. Speed Read sends the option picked, and Bible Verses the
// number of the book. The other games send a total.
export function validInput(q,v) {
  if(q.mode==='word')return typeof v==='string'&&v.length===q.data.size&&sorted(v)===sorted(q.data.letters)
  if(q.mode==='verse')return validBook(v,q.data.options)
  return Number.isInteger(v)&&v>=0&&(q.mode==='low'?v<q.data.size:q.mode==='read'?v<q.data.options.length:q.mode==='colour'?v<4:q.mode==='pattern'?v<4:v<=99)
}
// These games are answered one tap at a time.
export const byTap=q=>q.mode==='low'||q.mode==='pattern'
// The first wrong tile ends the attempt, as does the final correct one.
export function tapTile(q,taps,tile){
  const order=solution(q)
  const right=order[taps.length]===tile
  const next=[...taps,tile]
  return {taps:next,right,done:!right||next.length===order.length}
}
// What a player sees of their own taps. Low to High adds the number under each one.
export const shownTaps=(q,taps)=>q.mode==='low'?taps.map(i=>[i,q.data.tiles[i]]):taps
// Any real word made from all the letters counts.
export const isWord=(q,guess)=>q.data.words.includes(guess)
export function judge(q,entry) {
  const correct = !!entry && (q.mode==='word'?isWord(q,entry.value):JSON.stringify(entry.value)===JSON.stringify(solution(q)))
  const ms = entry ? Math.max(0,entry.time-q.answer) : null
  const bonus = Math.round(300*Math.max(0,1-ms/(q.end-q.answer)))
  return {correct,ms,points:correct ? 700+bonus : 0,value:entry?.value??null}
}

// Every surviving seat moves together. Hosted and practice runs use the same stages.
// Later stages keep the rules of the stage before them.
export function questionFor(mode,turn=0,now=Date.now(),previous=null,rules=previous?.rules||defaultRules) {
  const level=Math.min(levelCount(mode)-1,Math.floor(turn/stagesPerLevel(mode)))
  const sudden=Math.max(0,turn-regularStages(mode)+1)
  const stage=sudden?0:turn%stagesPerLevel(mode)+1
  return {...stageQuestion(mode,level,turn,sudden,now,previous,rules),stage}
}
// Endless practice repeats one level. It has no stages, lost lives or sudden death.
export function endlessQuestion(mode,level,now=Date.now(),previous=null,rules=previous?.rules||defaultRules){
  const turn=previous?previous.turn+1:0
  return {...stageQuestion(mode,level,turn,0,now,previous,rules),stage:0,endless:true}
}
function stageQuestion(mode,level,turn,sudden,now,previous,rules){
  // A story lasts for every stage of its level.
  const step=turn%stagesPerLevel(mode)
  const follow=mode==='read'&&step&&previous?{...previous.data,step}:mode==='verse'&&sudden?{sudden}:null
  let q
  do q=puzzle(mode,level,now,rules,follow)
  while(previous&&JSON.stringify(q.data)===JSON.stringify(previous.data))
  const intro=turn===0?5000:200
  const watch=now+intro,answer=watch+(q.answer-q.watch)
  return {...q,rules,turn,sudden,intro,watch,answer,end:answer+answerLimit(sudden,rules,mode,level)}
}

export function beginRun(rules=defaultRules){
  return {lives:rules.lives,survived:0,cleared:0,outAt:null,verdict:null}
}

// A speed round passes +1 for the fastest player and -1 for the slowest. Winning a
// life back never takes anyone above the number they started with.
export function gradeStage(progress,q,entry,speed=0){
  if(!progress.lives)return progress
  const {correct}=judge(q,entry)
  const lives=Math.min(q.rules.lives,progress.lives-Number(!correct&&!q.endless)+speed)
  return {
    lives,survived:progress.survived+Number(lives>0),
    cleared:progress.cleared+Number(correct),
    outAt:lives?null:q.turn+1,
    gained:lives>progress.lives,
    verdict:speed>0?'fast':speed<0?'slow':correct?'clear':entry?'miss':'timeout'
  }
}
// Endless practice has no lives, so its results show the best streak and time per right answer.
export function countAnswer({streak=0,best=0,rightTime=0},correct,took){
  if(!correct)return {streak:0,best,rightTime}
  return {streak:streak+1,best:Math.max(best,streak+1),rightTime:rightTime+took}
}
// Lives carry over from level to level, until the game's next refill.
export function prepareStage(run,q){
  if(!run.lives)return {...run,verdict:null}
  const lives=q.sudden?1:q.stage===1&&refillsAt(q.mode,q.level)?q.rules.lives:run.lives
  return {...run,lives,verdict:null}
}

export function stageBreak(q,last){
  const levelDone=q.stage===stagesPerLevel(q.mode)
  if(q.mode!=='low')return last?3000:levelDone?3500:2600
  if(last)return 2100
  if(!q.endless&&q.turn===regularStages(q.mode)-1)return 3200
  return levelDone?2500:1750
}
// Pass how many players are still in. A speed round needs at least two.
export function nextStageText(q,active=2){
  const stages=stagesPerLevel(q.mode),step=q.turn%stages+1,story=q.mode==='read'&&step<stages
  if(q.training&&q.last)return 'Game complete'
  if(q.endless)return story?'Next question coming up':q.mode==='read'?'New story coming up':'Next puzzle coming up'
  if(q.last)return 'Round complete'
  const rules=q.rules||defaultRules
  if(story)return 'Next up · Question '+(step+1)+' of '+stages
  if(q.turn===regularStages(q.mode)-1)return 'Sudden death next · 1 life · '+answerLimit(1,rules,q.mode,q.level)/1000+'s to answer'
  if(q.sudden)return 'Next stage · '+answerLimit(q.sudden+1,rules,q.mode,q.level)/1000+'s to answer'
  if(q.stage!==stages)return 'Next up · Stage '+(q.stage+1)+' of '+stages
  const refill=rules.lives>1&&refillsAt(q.mode,q.level+1)?' · Back to '+livesText(rules.lives):''
  if(q.mode==='word'){
    const level=q.level+1,{size,seconds}=wordLevels[level]
    return `Level ${level+1} next · ${size} letters in ${seconds}s`+(active>1&&speedRound({...q,level})?' · Speed round: '+speedText(rules):refill)
  }
  if(q.mode==='verse')return 'Level '+(q.level+2)+' next · '+verseHints[q.level+1]+refill
  return levelName(q.mode,q.level+1)+' next'+refill
}
