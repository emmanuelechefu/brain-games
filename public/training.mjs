// Daily training: five short games a day, one for each brain skill. Every game adapts to the
// player and gives a score from 10% to 100%. The day's brain functionality is their average.
import {endlessQuestion,questionFor,solution,lowSizes,levelCount,levelShort,stagesPerLevel,numberWord,defaultRules} from './game.mjs'
import {nearMiss,findLimit} from './limit.mjs'
import {crowdLevels,makeCrowd} from './crowd.mjs'
import {fairScramble} from './words.mjs'
import {trainingPatterns,fairPattern,patternTime,extraTime} from './pattern.mjs'
import {trainingSpeeds,storyTime} from './reading.mjs'
import {shuffle} from './shuffle.mjs'
import {colourTip,longestStun} from './colour.mjs'
import {isRace} from './race.mjs'

export const skills={
  memory:{name:'Memory',about:'holding things in mind'},
  focus:{name:'Focus',about:'keeping track of what you see'},
  maths:{name:'Maths',about:'doing sums quickly and accurately'},
  control:{name:'Self-control',about:'ignoring your first impulse'},
  literacy:{name:'Literacy',about:'finding and understanding words'}
}
// Bible Verses tests what you know, not how you think, so it isn't part of the training.
//
// "start" is a game's first level, counting from 0. A right answer moves up a level and a wrong
// one moves down. A first game takes "least" to "most" tries and later ones take "least",
// starting "below" the player's usual limit. The score comes from that limit: "none" earns 10%,
// "full" earns 100% and every step between is worth the same, except in Speed Read, where every
// doubling is. All but Low to High stay on their last level, so 100% means getting that right
// nearly every time. Races have a "goal" instead, with the seconds per question that earn 100%
// ("fast") and 10% ("slow").
// All of these are estimates. Change them here if scores feel too high or too low.
export const drills={
  low:{skill:'memory',start:0,least:8,most:10,below:2,none:3,full:11,
    brief:'Memorize the numbers, then tap their hidden spots from lowest to highest. One wrong tap ends that grid.',
    advice:'Say the numbers in your head and picture the path your finger will take.'},
  pattern:{skill:'memory',start:2,least:6,most:6,below:1,none:3,full:11,
    brief:'Watch the cubes light up, then tap them back in the same order. One wrong tap ends that pattern.',
    advice:'Turn the sound on. Each cube has its own note, so you can remember the pattern as a tune.'},
  head:{skill:'focus',start:2,least:6,most:6,below:1,none:0,full:8,
    brief:'Count the people, then track who walks in and out. How many stay inside?',
    advice:'Keep one running total and update it the moment each group moves.'},
  box:{skill:'focus',start:2,least:8,most:8,below:1,none:3,full:15,
    brief:'Count the boxes in a quick flash, then enter the total.',
    advice:'Look for small groups of two or three and add them up, instead of counting one by one.'},
  math:{skill:'maths',goal:20,fast:1,slow:6,
    brief:'Answer 20 quick additions and subtractions as fast as you can.',
    advice:'Glance at the next question while you type, so its answer is ready.'},
  times:{skill:'maths',goal:20,fast:1.3,slow:8,
    brief:'Answer 20 questions from the times tables, up to 12 × 12, as fast as you can.',
    advice:'Build on the facts you know. If 7 × 7 is 49, then 7 × 8 is just 7 more.'},
  colour:{skill:'control',goal:20,fast:.6,slow:4,
    brief:'Match the ink colour of 20 words and ignore what they say. If RED appears in blue, choose Blue.',
    advice:'Look at the ink before you read the word. A short pause costs less than a mistake.'},
  word:{skill:'literacy',start:1,least:9,most:9,below:1,none:2,full:7,
    brief:'Tap the letters in order to spell a word. A wrong guess clears, so keep trying until time runs out.',
    advice:'Try letters that often go together, such as TH, CH or ER, then fit the rest around them.'},
  read:{skill:'literacy',start:1,least:4,most:4,below:100,none:80,full:750,
    brief:`Read a short story as it flashes by one word at a time. Then answer ${numberWord(stagesPerLevel('read'))} questions about it.`,
    advice:'Keep your eyes still on the red letter and picture the story as it plays.'}
}
// These line-ups take turns, so every game comes back within a few days. Colour Conflict is
// the only one that tests self-control, so it is in all of them.
const lineups=[
  ['low','head','math','colour','word'],
  ['pattern','head','times','colour','read'],
  ['low','box','times','colour','word'],
  ['pattern','box','math','colour','read']
]
export const gamesPerDay=lineups[0].length

// Days follow the device's own calendar and are kept as "2026-12-28", which also sorts by date.
export const dayKey=(date=new Date())=>[date.getFullYear(),date.getMonth()+1,date.getDate()].map((n,i)=>String(n).padStart(i?2:4,'0')).join('-')
export function dayNumber(key){
  const [year,month,day]=key.split('-').map(Number)
  return Date.UTC(year,month-1,day)/86400000
}
// The same games all day, on every device. The order moves on too, so no game is always first.
export function lineup(key){
  const n=dayNumber(key),list=lineups[n%lineups.length],first=n%list.length
  return [...list.slice(first),...list.slice(0,first)]
}

// Everything but the races is scored on a limit. Results from before that don't have one.
const byLimit=mode=>!isRace(mode)
// Box Count shows between this many boxes at each level. Every level shows them for the same
// time, except the first, which is there for players who find the rest too quick.
export const boxLevels=[[4,6],[6,8],[8,10],[10,12],[10,14]]
export const boxLook=level=>level?1000:2000
const mostBoxes=Math.max(...boxLevels.flat())
// Word Scramble only gets longer words. Everyone has the same time, and the first letter is
// shown part of the way through.
export const wordSizes=[3,4,5,6]
export const wordTime={answer:8000,hint:5000}
// Slow readers need time for the question and its options too, so only the story gets faster.
export const readAnswer=15000
const storyQuestions=stagesPerLevel('read')
// What a limit counts: numbers in Low to High, steps in Pattern Memory, letters in Word
// Scramble, words a minute in Speed Read, levels in Head Count and boxes in Box Count, which
// goes by the middle of each level to pick where to start.
const sizes={low:lowSizes,word:wordSizes,read:trainingSpeeds,pattern:trainingPatterns,head:crowdLevels.map((_,level)=>level+1),box:boxLevels.map(([a,b])=>(a+b)/2)}
const outdated=g=>byLimit(g.mode)&&g.limit==null
const limitsSoFar=(mode,days)=>days.flatMap(day=>day.games).filter(g=>g.mode===mode&&g.limit!=null).map(g=>g.limit)
export const isFirst=(mode,days)=>byLimit(mode)&&!limitsSoFar(mode,days).length

function howItWorks(mode,first){
  const {least}=drills[mode]
  if(mode==='head')return `${least} puzzles. They get harder when you’re right, up to level ${crowdLevels.length}. Being one off counts as half right.`
  if(mode==='pattern')return `${least} patterns. A right answer adds a step, up to ${trainingPatterns.at(-1)}. If you slip, you still score for the steps you got right.`
  if(mode==='word')return `${least} words, ${wordTime.answer/1000} seconds each. A right answer adds a letter, up to ${wordSizes.at(-1)}. You see the first letter after ${wordTime.hint/1000} seconds, and solving it then counts as half right.`
  if(mode==='box')return `${least} puzzles. A right answer brings more boxes, up to ${mostBoxes}. You get ${boxLook(1)/1000} second to look, or ${boxLook(0)/1000} when there are only a few. Being one off counts as half right.`
  if(mode==='low')return first?'Up to 10 grids the first time, to find your limit. It gets harder until you miss, so missing is part of it.'
    :least+' grids, starting just below your limit. It’s normal to miss some.'
  if(mode==='colour')return colourTip(defaultRules)+` A wrong answer stuns you for ${defaultRules.stun}s, and each one after that for 1s longer, up to ${longestStun}s.`
  if(isRace(mode))return `Answers are checked as you type. A wrong one stuns you for ${defaultRules.stun}s.`
  return `${least} stories, up to ${trainingSpeeds.at(-1)} words a minute. Get both questions right to speed up. You have ${readAnswer/1000} seconds for each one.`
}
export const briefing=(mode,first=false)=>({text:drills[mode].brief,tip:howItWorks(mode,first)})

// The rules are on the page before each game, so it opens with a short countdown.
const countdown=3000
// Pass the earlier days, so games scored on a limit can start just below the player's usual one.
export function beginDrill(mode,days=[]){
  const run={mode,level:drills[mode].start,right:0,asked:0,hits:0,best:-1}
  if(!byLimit(mode))return run
  if(isFirst(mode,days))return {...run,first:true,tries:[]}
  const usual=Math.round(average(limitsSoFar(mode,days).slice(-3))),list=sizes[mode]
  return {...run,first:false,tries:[],level:Math.min(list.length-2,Math.max(0,list.findLastIndex(size=>size<=usual-drills[mode].below)))}
}
// Bigger grids get more time to look and to answer, so they test memory and not speed. They
// also skip some numbers, as small ones do, so players can't guess what comes next.
function fairGrid(q){
  const {size,tiles}=q.data,look=Math.max(0,size-8)*250,think=Math.max(0,size-6)*2000
  const numbers=size<9?null:shuffle(Array.from({length:size+3},(_,i)=>i+1)).slice(0,size).sort((a,b)=>a-b)
  return {...q,answer:q.answer+look,end:q.end+look+think,data:numbers?{...q.data,tiles:tiles.map(n=>numbers[n-1])}:q.data}
}
// The normal game has five levels, so this one takes its timing from there and its people from here.
function fairCrowd(level,now,previous){
  const q=endlessQuestion('head',Math.min(level,levelCount('head')-1),now,previous),{data,duration}=makeCrowd(level),answer=q.watch+duration
  return {...q,level,levels:crowdLevels.length,answer,end:answer+q.end-q.answer,data}
}
function fairSteps(level,now,previous){
  const q=endlessQuestion('pattern',level,now,previous),size=trainingPatterns[level],answer=q.watch+patternTime(size)
  return {...q,answer,end:answer+defaultRules.answer*1000+extraTime(size),data:{steps:fairPattern(size),size}}
}
function fairWord(level,now,previous){
  const q=endlessQuestion('word',level,now,previous)
  return {...q,levels:wordSizes.length,hintAfter:wordTime.hint,end:q.answer+wordTime.answer,data:{...q.data,letters:fairScramble(q.data.words)}}
}
// A number only comes back on the same level once the others there have been used, so nobody
// gets a much easier or harder set than anyone else.
function fairBoxes({level,tries},now,previous){
  const q=endlessQuestion('box',level,now,previous),[a,b]=boxLevels[level],all=Array.from({length:b-a+1},(_,i)=>a+i)
  const used=tries.filter(t=>t.level===level).map(t=>t.size),times=n=>used.filter(size=>size===n).length,fewest=Math.min(...all.map(times))
  const [size]=shuffle(all.filter(n=>times(n)===fewest)),answer=q.watch+boxLook(level)
  // Boxes at the back are drawn first.
  const boxes=shuffle(Array.from({length:25},(_,i)=>i)).slice(0,size).sort((x,y)=>(x%5+Math.floor(x/5))-(y%5+Math.floor(y/5)))
  return {...q,hideLevel:true,answer,end:answer+q.end-q.answer,data:{boxes}}
}
// Only the first question about a story has the story in front of it.
function fairStory(level,now,previous){
  const q=endlessQuestion('read',level,now,previous),speed=trainingSpeeds[level],answer=q.data.step?q.watch:q.watch+storyTime(q.data.text,speed)
  return {...q,speed,answer,end:answer+readAnswer}
}
const makers={
  low:({level},now,previous)=>fairGrid(endlessQuestion('low',level,now,previous)),
  pattern:({level},now,previous)=>fairSteps(level,now,previous),
  head:({level},now,previous)=>fairCrowd(level,now,previous),
  box:fairBoxes,
  word:({level},now,previous)=>fairWord(level,now,previous),
  read:({level},now,previous)=>fairStory(level,now,previous)
}
// Training always uses the default settings, so every day is measured the same way.
export function drillQuestion(run,now=Date.now(),previous=null){
  const {mode}=run,{goal,least,most}=drills[mode]
  let q
  if(isRace(mode)){
    q=questionFor(mode,0,now)
    q={...q,goal,stunGrows:mode==='colour',data:Object.fromEntries(Object.entries(q.data).map(([key,items])=>[key,items.slice(0,goal)]))}
  }else{
    q=makers[mode](run,now,previous)
    if(!run.first||least===most)q.of=mode==='read'?least*storyQuestions:least
  }
  q={...q,training:true,brief:briefing(mode,run.first)}
  if(previous)return q
  const early=q.intro-countdown
  return {...q,intro:countdown,watch:q.watch-early,answer:q.answer-early,end:q.end-early}
}
// Every try is kept. The two games played by tapping need to know how many taps were "right" and
// how long they "took", the counting ones whether the answer was "near", Box Count the "shown"
// number of boxes, and Word Scramble whether the player had been "hinted".
export const stepDrill=(run,correct,extra={})=>run.mode==='read'?stepStory(run,correct):stepLimit(run,correct,extra)
// Speed Read keeps one speed for all the questions about a story, so each story is one try.
function stepStory(run,correct){
  const {level}=run,next={...run,asked:run.asked+1,right:run.right+Number(correct),hits:run.hits+Number(correct)}
  if(next.asked%storyQuestions)return next
  const all=next.hits===storyQuestions
  return {...next,hits:0,best:all?Math.max(run.best,level):run.best,tries:[...run.tries,{size:trainingSpeeds[level],level,right:next.hits}],
    level:Math.min(trainingSpeeds.length-1,Math.max(0,level+(all?1:next.hits?0:-1)))}
}
// This only picks the next level. The score comes from looking back over all of them.
function stepLimit(run,correct,{right,near=false,took,shown,hinted=false}){
  const {mode,level}=run,list=sizes[mode],size=shown??list[level]
  const clean=correct&&!hinted,close=!clean&&(hinted||near||right!=null&&nearMiss(size,right))
  const done={size,level,near:close,credit:clean?1:close?.5:0,took}
  // A slip in Pattern Memory is worth more the further they got.
  if(mode==='pattern'){
    done.share=clean?1:(right??0)/size
    if(!clean)done.credit=.9*done.share
  }
  return {...run,asked:run.asked+1,right:run.right+Number(correct),best:correct?Math.max(run.best,level):run.best,
    tries:[...run.tries,done],level:Math.min(list.length-1,Math.max(0,level+(clean?1:close?0:-1)))}
}
// The limit is somewhere from "can't do the smallest one" to "never misses the biggest".
function limitOf({mode,tries}){
  const list=sizes[mode],open=staysOnTop(mode)&&tries.some(t=>t.level===list.length-1&&t.credit===1)
  if(mode==='box'){
    // The top level has a range of numbers, so only a clean game shows there's no limit in it.
    const counted=forgive(tries)
    return findLimit(counted,{from:drills.box.none-1,to:mostBoxes+3,open:open&&counted.every(t=>t.credit===1),spread:1.2,past:.4})
  }
  return findLimit(tries,{from:list[0]-2,to:list.at(-1)+(staysOnTop(mode)?2:1),open})
}
const staysOnTop=mode=>byLimit(mode)&&mode!=='low'
// The fastest story a player got fully right, and halfway to a faster one they got partly right.
// At the top speed, it depends on how often they were right.
function readingLimit(tries){
  const {none}=drills.read,fastest=test=>Math.max(0,...tries.filter(test).map(t=>t.size))
  const full=fastest(t=>t.right===storyQuestions),part=fastest(t=>t.right&&t.right<storyQuestions)
  const answers=tries.flatMap(t=>Array.from({length:storyQuestions},(_,i)=>({size:Math.log(t.size),credit:+(i<t.right)})))
  const found=Math.exp(findLimit(answers,{from:Math.log(60),to:Math.log(900),step:.05,spread:.2,luck:1/6,open:true}).limit)
  if(full===trainingSpeeds.at(-1))return found
  return Math.min(found,full?part>full?full+50:full:part?part-50:none)
}
// Right answers earn 30% of the score and the speed they read at earns the rest. One wrong answer
// is forgiven, so all but one right earns the full 30%. A story with nothing right costs 3%.
const answersWorth=.3
function readingResult({mode,right,asked,best,tries}){
  const {none,full}=drills.read,limit=Math.round(readingLimit(tries)),speed=Math.min(1,Math.max(0,Math.log(limit/none)/Math.log(full/none)))
  const answers=Math.min(1,right/(asked-1)),lost=tries.filter(t=>!t.right).length
  return {mode,score:Math.max(10,percent((1-answersWorth)*speed+answersWorth*answers)-3*lost),right,asked,best,limit}
}
// A first game goes on until it has met a size the player can't do yet, or they have done the
// biggest one twice, and there isn't much doubt left.
function settled(run){
  const {tries}=run,{limit,range}=limitOf(run),biggest=sizes[run.mode].at(-1)
  return tries.filter(t=>t.size===biggest&&t.credit===1).length>1||range<=.6&&tries.some(t=>t.credit<1&&t.size>=limit)
}
export function drillOver(run){
  const {least,most}=drills[run.mode]
  const {length}=run.tries
  return length>=(run.first?most:least)||length>=least&&settled(run)
}
// How many of a player's taps were right before the first wrong one.
export function tapsRight(q,taps){
  const wrong=solution(q).findIndex((tile,i)=>tile!==taps[i])
  return wrong<0?taps.length:wrong
}
// Long enough to see what the answer was, without slowing down a good run.
export const drillPause=(last,correct)=>last?2200:correct?1500:2600

const average=list=>list.reduce((sum,n)=>sum+n,0)/list.length
const percent=share=>Math.round(10+90*Math.min(1,Math.max(0,share)))
// One near miss is forgiven. After that, each one or each clear miss takes 5% off the most a
// game can score, or in Pattern Memory 3% to 7%, depending on how much of it was right. Low to
// High goes past 100%, so it doesn't need this.
const nearly=tries=>tries.filter(t=>t.near).length,missed=tries=>tries.filter(t=>!t.near&&t.credit<1).length
const cost=({share})=>share==null?5:3+4*(1-share)
function ceiling(tries){
  const slips=tries.filter(t=>t.credit<1),forgiven=Math.max(0,...slips.filter(t=>t.near).map(cost))
  return Math.round(100-slips.reduce((sum,t)=>sum+cost(t),0)+forgiven)
}
const forgive=tries=>missed(tries)||nearly(tries)>1?tries:tries.map(t=>({...t,credit:1}))
// Getting everything right is 100% and getting everything wrong is 10%.
export function drillResult(run){
  const {mode,right,asked,best}=run
  if(mode==='read')return readingResult(run)
  const {none,full}=drills[mode],limit=Math.round(limitOf(run).limit*10)/10,score=percent((limit-none)/(full-none))
  if(staysOnTop(mode))return {mode,score:Math.min(score,ceiling(run.tries)),right,asked,best,limit:Math.max(.1,limit),...(mode==='word'?{hints:nearly(run.tries)}:{})}
  const timed=run.tries.filter(t=>t.credit===1&&t.took>0)
  return {mode,score,right,asked,best,limit,speed:timed.length?Math.round(average(timed.map(t=>t.took/t.size))):null}
}
// Halving your time is worth the same whether you start out slow or quick.
// The time includes any stuns. Colour Conflict also shows how many mistakes there were.
export function raceDrillResult(mode,time,slips=0){
  const {goal,fast,slow}=drills[mode],pace=time/goal
  return {mode,score:percent(Math.log(slow*1000/pace)/Math.log(slow/fast)),pace:Math.round(pace),...(mode==='colour'?{slips}:{})}
}
// The hardest level they solved, such as "8 steps", and how many answers were right. Low to
// High says how many numbers they can hold, Head Count how many people they can follow, Box Count
// how many boxes they can take in, Word Scramble how many letters they can untangle and Speed
// Read how fast they can read. The speed in Low to High is only there to look at.
const about=(limit,{fewest,most},unit)=>limit<fewest?'Fewer than '+fewest+' '+unit:'About '+Math.min(most,limit)+' '+unit
export function drillDetail(result){
  const {mode,right,asked,best,pace,limit,speed,hints,slips}=result
  if(mode==='head'&&limit!=null){
    const level=Math.min(crowdLevels.length,Math.round(limit))
    return (level<1?'Fewer than '+crowdLevels[0].people:'About '+crowdLevels[level-1].people)+' people · '+right+' of '+asked+' right'
  }
  if(mode==='box'&&limit!=null)return about(Math.round(limit),{fewest:boxLevels[0][0],most:mostBoxes},'boxes')+' · '+right+' of '+asked+' right'
  if(mode==='read'&&limit!=null)return about(Math.round(limit/50)*50,{fewest:trainingSpeeds[0],most:trainingSpeeds.at(-1)},'WPM').replace('Fewer than','Under')+' · '+right+' of '+asked+' right'
  if(mode==='word'&&limit!=null)return about(Math.round(limit),{fewest:wordSizes[0],most:wordSizes.at(-1)},'letters')+' · '+right+' of '+asked+' right'+(hints?', '+hints+' with a hint':'')
  if(mode==='pattern'&&limit!=null)return about(Math.round(limit),{fewest:trainingPatterns[0],most:trainingPatterns.at(-1)},'steps')+' · '+right+' of '+asked+' right'
  if(byLimit(mode)&&limit!=null){
    const hold=Math.round(limit)
    return [hold<lowSizes[0]?'Fewer than '+lowSizes[0]+' numbers':'About '+hold+' numbers',best<0?'':'biggest '+lowSizes[best],speed?(speed/1000).toFixed(1)+'s each':''].filter(Boolean).join(' · ')
  }
  if(isRace(mode))return (pace/1000).toFixed(1)+'s per '+(mode==='colour'?'word':'question')+(slips==null?'':' · '+(slips||'no')+(slips===1?' mistake':' mistakes'))
  // Speed Read started at 300 words a minute back when it used the old scoring.
  const hardest=mode==='read'?300+100*best+' WPM':levelShort(mode,best)
  return (best<0?'':hardest+' · ')+right+' of '+asked+' right'+(outdated(result)?' · old scoring':'')
}

// What the device keeps: every finished day, and today's games so far. Anything damaged, or
// from an older line-up, is left out so it can't break the page.
const keepDays=400
const whole=(...list)=>list.every(Number.isInteger)
const soundLimit=({mode,limit,speed,hints=0})=>limit===undefined||Number.isFinite(limit)&&limit>0&&limit<(mode==='read'?1000:20)&&(speed==null||whole(speed)&&speed>0)&&whole(hints)&&hints>=0
// A game may have had more levels when an old result was saved.
const mostLevels=mode=>Math.max(sizes[mode]?.length??0,levelCount(mode))
const soundGame=g=>!!drills[g?.mode]&&(!byLimit(g.mode)||soundLimit(g))&&whole(g.score)&&g.score>=10&&g.score<=100&&(isRace(g.mode)?whole(g.pace)&&whole(g.slips??0)&&(g.slips??0)>=0:whole(g.right,g.asked,g.best)&&g.best<mostLevels(g.mode))
const soundDay=day=>/^\d{4}-\d\d-\d\d$/.test(day?.date)&&Array.isArray(day.games)&&day.games.every(soundGame)
export function cleanTraining(saved){
  const days=(Array.isArray(saved?.days)?saved.days:[])
    .filter(day=>soundDay(day)&&Object.keys(skills).every(id=>day.games.some(g=>drills[g.mode].skill===id)))
    .sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0)
  const current=soundDay(saved?.current)?saved.current:null,plan=current?lineup(current.date):[]
  return {days,current:current?.games.length<plan.length&&current.games.every((g,i)=>g.mode===plan[i])?current:null}
}
// The first training finished each day is the one that counts.
export function addDay({days},{date,games}){
  if(days.some(day=>day.date===date))return {days,current:null}
  return {days:[...days,{date,games}].sort((a,b)=>a.date<b.date?-1:1).slice(-keepDays),current:null}
}

export const dayScore=day=>Math.round(average(day.games.map(g=>g.score)))
// Days in a row, up to today. Today only breaks the run once it has passed.
export function streak(days,today=dayKey()){
  const done=new Set(days.map(day=>dayNumber(day.date)))
  let n=dayNumber(today),count=0
  if(!done.has(n))n--
  while(done.has(n--))count++
  return count
}
// Skills are averaged over the latest trainings, so one good or bad day doesn't decide them.
export const recentDays=7
// Scores from the old way of marking a game don't compare with the new ones, so they are left
// out as soon as there is something else to go on.
function recentGames(days,id){
  const recent=days.slice(-recentDays).flatMap(day=>day.games).filter(g=>drills[g.mode].skill===id),current=recent.filter(g=>!outdated(g))
  return current.length?current:recent
}
export const skillScores=days=>Object.entries(skills).map(([id,{name}])=>({id,name,score:Math.round(average(recentGames(days,id).map(g=>g.score)))}))
// Suggest the two weakest skills, each with whichever of its games has gone worse lately.
const strong=85
export function suggestions(days){
  return skillScores(days).sort((a,b)=>a.score-b.score).slice(0,2).filter(({score})=>score<strong).map(({id,name,score})=>{
    const recent=recentGames(days,id),played=[...new Set(recent.map(g=>g.mode))]
    const [weakest]=played.map(mode=>({mode,score:average(recent.filter(g=>g.mode===mode).map(g=>g.score))})).sort((a,b)=>a.score-b.score)
    return {id,name,score,mode:weakest.mode,advice:drills[weakest.mode].advice}
  })
}
export const verdict=score=>score>=90?'Outstanding!':score>=75?'Very sharp!':score>=60?'Sharp!':score>=45?'Warming up nicely.':score>=25?'Getting going.':'Just waking up.'
