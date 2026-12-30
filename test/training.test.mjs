import {test} from 'node:test'
import assert from 'node:assert/strict'
import {modes,games,defaultRules,levelCount,solution,nextStageText,stagesPerLevel,rulesFor,ruleOptions,questionFor,judge,regularStages} from '../public/game.mjs'
import {isRace,raceItems,raceAnswer,beginRace,stepRace} from '../public/race.mjs'
import {skills,drills,gamesPerDay,dayKey,dayNumber,lineup,briefing,beginDrill,drillQuestion,stepDrill,drillOver,drillPause,drillResult,raceDrillResult,drillDetail,readAnswer,wordSizes,wordTime,boxLevels,boxLook,tapsRight,isFirst,cleanTraining,addDay,dayScore,streak,skillScores,suggestions,recentDays,verdict} from '../public/training.mjs'
import {findLimit,nearMiss,offByOne} from '../public/limit.mjs'
import {trainingPatterns,fairPattern,patternTime} from '../public/pattern.mjs'
import {growingStun} from '../public/colour.mjs'
import {trainingSpeeds,storyTime,storyWords,pauseAfter} from '../public/reading.mjs'
import {wordLists,fairScramble} from '../public/words.mjs'
import {crowdLevels,crowdStep,makeCrowd,crossing} from '../public/crowd.mjs'
import {onDefaults,beats,recordText,reached,cleanRecords} from '../public/records.mjs'
import {training,trained,progress,calendar,records,radar,skillChart,dayDetail,menuNote,dateText,dayName} from '../public/training-views.mjs'
import {stageLabel,home,result} from '../public/views.mjs'
import {load,save} from '../public/store.mjs'

// Every game but the races adapts to the player and is scored on a limit.
const adaptive=Object.keys(drills).filter(mode=>!isRace(mode)),races=Object.keys(drills).filter(isRace)
const dayAfter=(key,n)=>new Date((dayNumber(key)+n)*86400000).toISOString().slice(0,10)
// A finished day where each skill gets the score given for it.
const dayWith=(date,scores)=>({date,games:lineup(date).map(mode=>{
  const score=scores[drills[mode].skill]
  return isRace(mode)?{mode,score,pace:2000}:{mode,score,right:3,asked:6,best:1,...(mode==='low'?{limit:8,speed:1000}:mode==='head'?{limit:5}:mode==='box'?{limit:11}:mode==='pattern'?{limit:7}:mode==='word'?{limit:5,hints:0}:mode==='read'?{limit:300}:{})}
})})
const even=score=>Object.fromEntries(Object.keys(skills).map(id=>[id,score]))
const plain=html=>html.replace(/<svg[^]*?<\/svg>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')

test('every day has five games, one for each skill, and no game is always first',()=>{
  assert.equal(gamesPerDay,5)
  const seen={},first=new Set()
  for(let i=0;i<20;i++){
    const date=dayAfter('2026-12-20',i),plan=lineup(date)
    assert.deepEqual(plan,lineup(date))
    assert.equal(new Set(plan).size,5)
    assert.deepEqual(new Set(plan.map(mode=>drills[mode].skill)),new Set(Object.keys(skills)))
    assert.notDeepEqual(plan,lineup(dayAfter(date,1)))
    for(const mode of plan)seen[mode]=(seen[mode]||0)+1
    first.add(drills[plan[0]].skill)
  }
  // Bible Verses tests knowledge, so it is the only game left out.
  assert.deepEqual(new Set(Object.keys(seen)),new Set(modes.filter(mode=>mode!=='verse')))
  assert.equal(seen.colour,20)
  for(const [mode,count] of Object.entries(seen))if(mode!=='colour')assert.equal(count,10,mode)
  assert.equal(first.size,5)
})

test('days follow the local calendar across months, years and clock changes',()=>{
  assert.equal(dayKey(new Date(2026,0,5,23,59)),'2026-01-05')
  assert.equal(dayKey(new Date(2026,0,6,0,1)),'2026-01-06')
  for(const [a,b] of [['2026-12-31','2027-01-01'],['2028-02-28','2028-02-29'],['2028-02-29','2028-03-01'],['2026-03-28','2026-03-29'],['2026-10-25','2026-10-26']])assert.equal(dayNumber(b)-dayNumber(a),1)
  assert.equal(dateText('2026-12-28','2026-12-30'),'Mon 28 Dec')
  assert.equal(dateText('2026-12-28','2027-01-02'),'Mon 28 Dec 2026')
  assert.deepEqual(['2027-01-02','2027-01-01','2026-12-31'].map(date=>dayName(date,'2027-01-02')),['Today','Yesterday','Thu 31 Dec 2026'])
})

test('every game gets harder and easier, stays within its levels and runs from 10% to 100%',()=>{
  for(const mode of adaptive){
    // Someone who has done well before, so every game can reach its top level.
    const usual={low:12,pattern:11,head:8,box:15,word:7,read:700}[mode],days=[{date:'2026-12-01',games:[{mode,limit:usual}]}]
    const play=(right,days)=>{
      let run=beginDrill(mode,days),q=null
      const levels=[run.level]
      while(!drillOver(run)){
        q=drillQuestion(run,0,q)
        const answer=solution(q),size=answer.length
        run=stepDrill(run,right,{right:mode==='low'||mode==='pattern'?right?size:0:undefined,shown:q.data.boxes?.length,took:3000})
        levels.push(run.level)
        assert.ok(run.asked<=20)
      }
      return {levels,...drillResult(run)}
    }
    const best=play(true,days),worst=play(false,[])
    assert.deepEqual([best.score,best.right,worst.score<=11,worst.right,worst.best],[100,best.asked,true,0,-1],mode+' '+worst.score)
    assert.ok(best.levels.every((l,i)=>!i||l>=best.levels[i-1])&&best.levels.at(-1)>best.levels[0],mode)
    assert.ok(worst.levels.every((l,i)=>!i||l<=worst.levels[i-1])&&worst.levels.at(-1)===0,mode)
  }
  assert.ok(drillPause(false,true)<drillPause(false,false))
})

// Plays Low to High from a list// Plays Low to High from a list of 1 (right), .5 (near miss) and 0 (wrong), until it ends.
const usualLimit=limit=>[{date:'2026-12-01',games:[{mode:'low',score:50,right:4,asked:8,best:4,limit,speed:1000}]}]
function playLow(list,days=[],took=n=>n*1000){
  const sizes=[]
  let run=beginDrill('low',days)
  for(const worth of list){
    if(drillOver(run))break
    const size=run.level+4
    sizes.push(size)
    run=stepDrill(run,worth===1,{right:worth===.5?size-2:worth===1?size:0,took:took(size)})
  }
  return {run,sizes,over:drillOver(run),...drillResult(run)}
}

test('Low to High goes up after a right answer, down after a miss and stays put after a near one',()=>{
  assert.deepEqual([[9,9],[9,8],[9,7],[9,6],[9,0],[4,2],[4,1]].map(([size,right])=>nearMiss(size,right)),[false,true,true,false,false,true,false])
  assert.deepEqual(playLow([1,1,.5,1,0,0,1,.5]).sizes,[4,5,6,6,7,6,5,6])
  // It never leaves the sizes the game has.
  assert.deepEqual(playLow([0,0,.5,0,0,0,0,0]).sizes,Array(8).fill(4))
  // Later games start two numbers below the usual limit, averaged over the last three.
  assert.deepEqual([4.2,6,7.4,9,12].map(limit=>beginDrill('low',usualLimit(limit)).level+4),[4,4,5,7,10])
  const several=[5,12,12,6,6,9].flatMap(usualLimit)
  assert.equal(beginDrill('low',several).level+4,5)
  const q=drillQuestion(beginDrill('low'),0),order=solution(q)
  assert.deepEqual([tapsRight(q,order),tapsRight(q,[]),tapsRight(q,[order[0],order[2]]),tapsRight(q,[order[1]])],[4,0,1,0])
})

test('the first game of Low to High takes 8 to 10 grids, and later ones always take 8',()=>{
  assert.ok(isFirst('low',[])&&!isFirst('low',usualLimit(8))&&isFirst('pattern',usualLimit(8))&&!isFirst('math',[]))
  // Results from before the new scoring don't count as a first game.
  assert.ok(isFirst('low',[{date:'2026-12-01',games:[{mode:'low',score:100,right:6,asked:6,best:5}]}]))
  // A flawless run only ends after two grids of the biggest size.
  assert.deepEqual(playLow(Array(20).fill(1)).sizes,[4,5,6,7,8,9,10,11,12,12])
  assert.equal(playLow(Array(20).fill(0)).sizes.length,8)
  const lengths=new Set()
  for(let i=0;i<3000;i++){
    const limit=4+i%8,game=playLow(Array.from({length:20},()=>0).map(()=>Math.random()<.5?1:Math.random()<.3?.5:0))
    assert.ok(game.over&&game.sizes.length>=8&&game.sizes.length<=10,limit)
    lengths.add(game.sizes.length)
    // Later games are always 8.
    assert.equal(playLow(Array.from({length:20},()=>[0,.5,1][i%3]),usualLimit(limit)).sizes.length,8)
  }
  assert.deepEqual([...lengths].sort((a,b)=>a-b),[8,9,10])
})

test('the Low to High score is the most numbers a player can hold',()=>{
  const score=limit=>Math.round(10+90*(limit-3)/8)
  assert.deepEqual([5,6,7,8,9,10,11].map(score),[33,44,55,66,78,89,100])
  assert.deepEqual([playLow(Array(8).fill(0)).score,playLow(Array(20).fill(1)).score],[10,100])
  // Look at every possible later game, for a weak, a middling and a strong player.
  for(const usual of [5,8,10]){
    const days=usualLimit(usual),memo={}
    const play=list=>memo[list]??=playLow(list,days)
    for(let k=0;k<3**8;k++){
      const list=Array.from({length:8},(_,i)=>[0,.5,1][Math.floor(k/3**i)%3]),game=play(list)
      const solved=game.run.tries.filter(t=>t.credit===1).map(t=>t.size)
      assert.equal(game.score,Math.min(100,Math.max(10,score(game.limit))))
      // The limit is barely past the biggest size they got right, and 100% takes a few big ones.
      assert.ok(game.limit<=Math.max(Math.min(...game.sizes),...solved)+.2)
      if(game.score===100)assert.ok(solved.filter(size=>size>=10).length>=2&&solved.includes(11),list.join())
      // A better answer never costs more than a sliver.
      for(let i=0;i<8;i++)if(list[i]<1)assert.ok(play(list.with(i,list[i]+.5)).limit>=game.limit-.3,list.join()+' '+i)
    }
  }
  // Going slowly, or slipping once on an easy grid, costs next to nothing.
  const steady=playLow([1,1,1,0,1,0,1,0],usualLimit(9)),slow=playLow([1,1,1,0,1,0,1,0],usualLimit(9),n=>n*1900)
  assert.ok(slow.score===steady.score&&slow.speed>steady.speed)
  const tries=(...list)=>list.map(([size,credit])=>({size,credit})),range={from:2,to:13}
  const clean=tries([7,1],[8,1],[9,1],[10,0],[9,1],[10,0],[9,0],[8,1])
  assert.ok(findLimit(clean,range).limit-findLimit([...clean,...tries([6,0])],range).limit<.25)
  // The order of the grids makes no difference to the score.
  assert.ok(Math.abs(findLimit(clean,range).limit-findLimit([...clean].reverse(),range).limit)<1e-9)
})

test('bigger Low to High grids get more time in training and skip some numbers',()=>{
  for(let level=0;level<9;level++)for(let i=0;i<40;i++){
    const size=level+4,q=drillQuestion({...beginDrill('low'),level},1000),{tiles}=q.data
    assert.deepEqual([(q.answer-q.watch)/1000,(q.end-q.answer)/1000],[2+Math.max(0,size-8)/4,10+Math.max(0,size-6)*2])
    assert.ok(tiles.length===size&&new Set(tiles).size===size&&tiles.every(n=>n>=1&&n<=(size<9?9:size+3)))
    assert.ok(tiles.some((n,i)=>i&&n<tiles[i-1]))
    assert.ok(judge(q,{value:solution(q),time:q.answer}).correct)
  }
  // Normal games keep their own timing and numbers.
  const usual=questionFor('low',21,0)
  assert.deepEqual([usual.data.size,usual.answer-usual.watch,usual.end-usual.answer,Math.max(...usual.data.tiles)],[11,2000,10000,11])
  const first=drillQuestion(beginDrill('low'),0),later=drillQuestion(beginDrill('low',usualLimit(8)),0)
  assert.deepEqual([stageLabel(first),stageLabel(later)],['Puzzle 1','Puzzle 1 of 8'])
  assert.ok(first.brief.tip.includes('Up to 10 grids the first time')&&later.brief.tip.includes('8 grids'))
  assert.equal(nextStageText({...first,last:true}),'Game complete')
})

test('Low to High results say what you can hold, and old ones are kept apart',()=>{
  assert.equal(drillDetail(playLow([1,1,1,0,1,0,0,1],usualLimit(9))),'About 9 numbers · biggest 9 · 1.0s each')
  assert.equal(drillDetail(playLow(Array(8).fill(0))),'Fewer than 4 numbers')
  const old={mode:'low',score:100,right:6,asked:6,best:5},swapLow=(day,low)=>({...day,games:day.games.map(g=>g.mode==='low'?low:g)})
  assert.equal(drillDetail(old),'9 numbers · 6 of 6 right · old scoring')
  const date=dayAfter('2026-12-01',[0,1,2,3].find(n=>lineup(dayAfter('2026-12-01',n)).includes('low')))
  const before=swapLow(dayWith(date,even(60)),old),fresh=dayWith(dayAfter(date,4),even(60))
  // The old score still counts until there is something newer to go on.
  assert.equal(skillScores([before])[0].score,100)
  assert.equal(skillScores([before,fresh])[0].score,60)
  assert.equal(dayScore(before),68)
  assert.deepEqual(cleanTraining({days:[before,fresh]}).days,[before,fresh])
  for(const wrong of [{limit:'9'},{limit:-2},{limit:99},{speed:-1},{speed:'x'}])assert.deepEqual(cleanTraining({days:[swapLow(fresh,{...fresh.games.find(g=>g.mode==='low'),...wrong})]}).days,[])
  // The page before the game says which kind it will be.
  const page=days=>plain(training({date,games:before.games.slice(0,before.games.findIndex(g=>g.mode==='low'))},days))
  assert.ok(page([before]).includes('Up to 10 grids the first time')&&page([before,fresh]).includes('starting just below your limit'))
})

// Plays Head Count from a list of 1 (right), .5 (one off) and 0 (wrong).
const usualLevel=limit=>[{date:'2026-12-01',games:[{mode:'head',score:50,right:3,asked:6,best:3,limit}]}]
function playHead(list,days=[]){
  const levels=[]
  let run=beginDrill('head',days)
  for(const worth of list){
    assert.ok(!drillOver(run))
    levels.push(run.level+1)
    run=stepDrill(run,worth===1,{near:worth===.5})
  }
  return {run,levels,over:drillOver(run),...drillResult(run)}
}

test('Head Count climbs seven even levels and then stays at the top',()=>{
  // The top level has as many groups as the normal game ever does, and only the people change.
  assert.equal(crowdLevels.length,7)
  assert.equal(crowdLevels.at(-1).groups,questionFor('head',4*stagesPerLevel('head'),0).data.waves.length)
  assert.ok(crowdLevels.every((l,i)=>!i||l.people>crowdLevels[i-1].people&&l.people-crowdLevels[i-1].people<=5))
  const step=crowdStep
  for(const [level,{groups,both,people}] of crowdLevels.entries())for(let i=0;i<150;i++){
    const {data,duration}=makeCrowd(level),{initial,waves}=data
    let inside=initial
    for(const {enter,leave} of waves){
      assert.ok(leave<=inside&&enter<=3&&leave<=3&&enter+leave>0)
      inside+=enter-leave
      assert.ok(inside>=1&&inside<=10)
    }
    // Every puzzle on a level is about as hard as the others.
    assert.ok(Math.abs(crossing(waves)-people)<=1)
    assert.deepEqual([waves.length,waves.filter(w=>w.enter&&w.leave).length,data.step,duration],[groups,both,step,3250+groups*step])
    assert.equal(solution({mode:'head',data}),inside)
  }
  assert.deepEqual(playHead([1,1,1,1,1,1]).levels,[3,4,5,6,7,7])
  assert.deepEqual(playHead([0,0,0,0,.5,0]).levels,[3,2,1,1,1,1])
  // Later games start one level below the usual limit, and never at the top.
  assert.deepEqual([.4,2,3.4,5.2,7,8.4].map(limit=>beginDrill('head',usualLevel(limit)).level+1),[1,1,2,4,6,6])
  let q=null
  for(let level=0;level<7;level++){
    q=drillQuestion({...beginDrill('head'),level},1000,q)
    assert.deepEqual([q.level,q.levels,q.of,q.end-q.answer,q.answer-q.watch],[level,7,6,10000,3250+crowdLevels[level].groups*crowdStep])
    assert.ok(judge(q,{value:solution(q),time:q.answer}).correct)
  }
  assert.ok(briefing('head').tip.includes('6 puzzles')&&briefing('head').tip.includes('up to level 7'))
})

test('Head Count forgives one answer that is one off, and only one',()=>{
  const top=usualLevel(8),score=(list,days=top)=>playHead(list,days).score
  assert.deepEqual([[1,1,1,1,1,1],[1,1,1,.5,1,1]].map(list=>score(list)),[100,100])
  assert.deepEqual([[1,1,.5,1,.5,1],[1,1,0,1,1,1],[1,.5,.5,1,.5,1],[1,1,0,1,0,1]].map(list=>score(list)),[95,95,90,90])
  assert.equal(score([0,0,0,0,0,0],[]),10)
  // One early miss doesn't hold back the rest of the game.
  assert.equal(score([1,0,1,1,1,1],[]),80)
  for(const days of [[],usualLevel(3),usualLevel(5),top]){
    const memo={},play=list=>memo[list]??=playHead(list,days)
    for(let k=0;k<3**6;k++){
      const list=Array.from({length:6},(_,i)=>[0,.5,1][Math.floor(k/3**i)%3]),game=play(list)
      const near=list.filter(w=>w===.5).length,missed=list.filter(w=>!w).length
      assert.ok(game.over&&game.score>=10&&game.score<=100)
      // Full marks take the top level at least twice, with one near miss at most.
      if(game.score===100)assert.ok(!missed&&near<=1&&game.levels.filter((l,i)=>l===7&&list[i]===1).length>=2,list.join())
      for(let i=0;i<6;i++)if(list[i]<1)assert.ok(play(list.with(i,list[i]+.5)).score>=game.score-3,list.join()+' '+i)
    }
  }
  assert.deepEqual([offByOne(6,7),offByOne(7,6),offByOne(6,6),offByOne(4,6)],[true,true,false,false])
})

test('Head Count results say how many people you can follow, and are saved',()=>{
  assert.equal(drillDetail(playHead([1,1,0,1,0,1],usualLevel(5))),'About 20 people · 4 of 6 right')
  assert.equal(drillDetail(playHead([1,1,1,1,1,1],usualLevel(8))),'About 27 people · 6 of 6 right')
  assert.equal(drillDetail(playHead([0,0,0,0,0,0])),'Fewer than 5 people · 0 of 6 right')
  assert.equal(drillDetail({mode:'head',score:68,right:3,asked:4,best:2}),'Level 3 · 3 of 4 right · old scoring')
  // Even the best and worst results survive being saved and loaded.
  const date=dayAfter('2026-12-01',[0,1,2,3].find(n=>lineup(dayAfter('2026-12-01',n)).includes('head')))
  for(const list of [[1,1,1,1,1,1],[0,0,0,0,0,0]]){
    const {mode,score,right,asked,best,limit}=playHead(list,usualLevel(8)),day=dayWith(date,even(60))
    day.games=day.games.map(g=>g.mode==='head'?{mode,score,right,asked,best,limit}:g)
    assert.deepEqual(cleanTraining(JSON.parse(JSON.stringify({days:[day]}))).days,[day])
  }
})

// Plays Box Count. "worth" gets the boxes shown and how many puzzles came before.
const usualBoxes=limit=>[{date:'2026-12-01',games:[{mode:'box',score:50,right:3,asked:6,best:3,limit}]}]
function playBoxes(worth,days=[]){
  const shown=[]
  let run=beginDrill('box',days),q=null
  while(!drillOver(run)){
    q=drillQuestion(run,0,q)
    const boxes=solution(q),credit=worth(boxes,shown.length)
    shown.push({boxes,level:run.level+1,credit})
    run=stepDrill(run,credit===1,{near:credit===.5,shown:boxes})
  }
  return {run,shown,levels:shown.map(s=>s.level),...drillResult(run)}
}
const listed=list=>(_,i)=>list[i]

test('Box Count only changes the number of boxes, up to 14',()=>{
  assert.deepEqual(boxLevels,[[4,6],[6,8],[8,10],[10,12],[10,14]])
  for(let level=0;level<5;level++){
    const seen=new Set()
    for(let i=0;i<150;i++){
      const q=drillQuestion({...beginDrill('box'),level},1000),{boxes}=q.data
      assert.deepEqual([q.answer-q.watch,q.end-q.answer,q.of,q.hideLevel],[level?1000:2000,10000,8,true])
      assert.ok(new Set(boxes).size===boxes.length&&boxes.every(n=>n>=0&&n<25))
      assert.ok(judge(q,{value:solution(q),time:q.answer}).correct)
      seen.add(boxes.length)
    }
    const [from,to]=boxLevels[level]
    assert.deepEqual([...seen].sort((a,b)=>a-b),Array.from({length:to-from+1},(_,i)=>from+i))
  }
  // The normal game still changes both.
  assert.deepEqual([0,4].map(level=>{const q=questionFor('box',level*stagesPerLevel('box'),0);return q.answer-q.watch}),[1500,700])
  assert.deepEqual([0,1,2,3,4].map(boxLook),[2000,1000,1000,1000,1000])
  assert.deepEqual(playBoxes(()=>1).levels,[3,4,5,5,5,5,5,5])
  assert.deepEqual(playBoxes(listed([0,0,0,.5,0,1,1,0])).levels,[3,2,1,1,1,1,2,3])
  // Later games start just below the usual limit, and never at the top.
  assert.deepEqual([2,6,8,10,12,13,15.8].map(limit=>beginDrill('box',usualBoxes(limit)).level+1),[1,1,2,3,4,4,4])
  // At the top, every number comes up once before any comes back.
  for(let i=0;i<50;i++)assert.deepEqual(playBoxes(()=>1,usualBoxes(14)).shown.slice(1,6).map(s=>s.boxes).sort((a,b)=>a-b),[10,11,12,13,14])
})

test('Box Count forgives one answer that is one off, and scores what you can count',()=>{
  // Eight puzzles, all right except for the ones given.
  const top=usualBoxes(14),but=changes=>Array.from({length:8},(_,i)=>changes[i]??1),scores=(list,days=top)=>Array.from({length:80},()=>playBoxes(listed(list),days).score)
  for(const list of [but({}),but({3:.5}),but({7:.5})])assert.ok(scores(list).every(s=>s===100),list.join())
  assert.ok(scores(but({}),[]).every(s=>s===100))
  for(const [list,most] of [[but({2:.5,4:.5}),95],[but({2:0}),95],[but({1:.5,2:.5,4:.5}),90],[but({2:0,4:0}),90]]){
    const all=scores(list)
    assert.ok(all.every(s=>s<=most&&s>=most-20)&&all.includes(most),list.join()+' '+Math.min(...all)+'-'+Math.max(...all))
  }
  assert.ok(scores(Array(8).fill(0),[]).every(s=>s<=12))
  // Someone who is right up to a number is told that number, and a higher one scores more.
  let last=0
  for(const most of [6,8,10,12]){
    const games=Array.from({length:60},()=>playBoxes(boxes=>boxes<=most?1:boxes===most+1?.5:0,usualBoxes(most))),average=games.reduce((n,g)=>n+g.score,0)/60
    for(const g of games)assert.ok(Math.abs(g.limit-most)<=1.3,most+' '+g.limit)
    assert.ok(average>last+8)
    last=average
  }
  for(let i=0;i<2000;i++){
    const game=playBoxes(()=>[0,.5,1,1][Math.floor(Math.random()*4)],[[],usualBoxes(7),top][i%3]),near=game.shown.filter(s=>s.credit===.5).length,missed=game.shown.filter(s=>!s.credit).length
    assert.ok(game.score>=10&&game.score<=100&&game.limit>0)
    if(game.score===100)assert.ok(!missed&&near<=1)
  }
})

test('Box Count hides its level in training and says how many boxes you can count',()=>{
  assert.match(drillDetail(playBoxes(()=>1,usualBoxes(14))),/^About 14 boxes · 8 of 8 right$/)
  assert.equal(drillDetail(playBoxes(()=>0)),'Fewer than 4 boxes · 0 of 8 right')
  assert.equal(drillDetail({mode:'box',score:69,right:5,asked:6,best:3}),'Level 4 · 5 of 6 right · old scoring')
  const {tip}=briefing('box')
  assert.ok(tip.includes('8 puzzles')&&tip.includes('up to 14')&&tip.includes('1 second to look, or 2 when there are only a few'))
  const date=dayAfter('2026-12-01',[0,1,2,3].find(n=>lineup(dayAfter('2026-12-01',n)).includes('box')))
  for(const worth of [()=>1,()=>0]){
    const {mode,score,right,asked,best,limit}=playBoxes(worth,usualBoxes(14)),day=dayWith(date,even(60))
    day.games=day.games.map(g=>g.mode==='box'?{mode,score,right,asked,best,limit}:g)
    assert.deepEqual(cleanTraining(JSON.parse(JSON.stringify({days:[day]}))).days,[day])
  }
})

// Plays Pattern Memory from a list of 1 (right) and the share of the steps they got right first.
const usualSteps=limit=>[{date:'2026-12-01',games:[{mode:'pattern',score:50,right:3,asked:6,best:3,limit}]}]
function playPatterns(list,days=[]){
  const steps=[]
  let run=beginDrill('pattern',days)
  for(const worth of list){
    assert.ok(!drillOver(run))
    const size=trainingPatterns[run.level]
    steps.push(size)
    run=stepDrill(run,worth===1,{right:worth===1?size:Math.min(size-1,Math.round(worth*size)),took:5000})
  }
  return {run,steps,over:drillOver(run),...drillResult(run)}
}

test('Pattern Memory grows one step at a time in training, up to 10',()=>{
  assert.deepEqual(trainingPatterns,[4,5,6,7,8,9,10])
  assert.deepEqual(playPatterns([1,1,1,1,1,1]).steps,[6,7,8,9,10,10])
  assert.deepEqual(playPatterns([0,.4,0,.9,.2,1]).steps,[6,5,4,4,4,4])
  assert.deepEqual([3,5,6.6,8,10,11.9].map(limit=>trainingPatterns[beginDrill('pattern',usualSteps(limit)).level]),[4,4,6,7,9,9])
  let q=null
  for(const [level,size] of trainingPatterns.entries())for(let i=0;i<120;i++){
    q=drillQuestion({...beginDrill('pattern'),level},1000,q)
    const {steps}=q.data
    // The lights keep one speed, and longer patterns get longer to answer, as in the normal game.
    assert.deepEqual([steps.length,q.data.size,q.of,q.answer-q.watch,q.end-q.answer],[size,size,6,600+size*650,10000+Math.max(0,size-8)*1000])
    if(size>=6)assert.equal(new Set(steps).size,4)
    assert.ok(!steps.some((c,n)=>n>2&&c===steps[n-2]&&steps[n-1]===steps[n-3]&&c!==steps[n-1]))
    assert.ok(!steps.some((c,n)=>n>1&&c===steps[n-1]&&c===steps[n-2]))
    assert.ok(judge(q,{value:solution(q),time:q.answer}).correct)
    assert.deepEqual([tapsRight(q,steps),tapsRight(q,[...steps.slice(0,-1),(steps.at(-1)+1)%4]),tapsRight(q,[])],[size,size-1,0])
  }
  assert.equal(fairPattern(10).length,10)
  // The normal game still goes up in twos.
  assert.equal(questionFor('pattern',stagesPerLevel('pattern'),0).data.size,6)
  const {tip}=briefing('pattern')
  assert.ok(tip.includes('6 patterns')&&tip.includes('up to 10'))
})

test('Pattern Memory forgives one near miss, and part of a pattern counts',()=>{
  const top=usualSteps(10),score=(list,days=top)=>playPatterns(list,days).score
  assert.deepEqual([[1,1,1,1,1,1],[1,1,1,.9,1,1]].map(list=>score(list)),[100,100])
  // A second near miss always rules out 100%.
  assert.deepEqual([.8,.9].map(near=>score([1,1,near,1,near,1])),[96,97])
  assert.equal(score([0,0,0,0,0,0],[]),10)
  // The same game scores more the further each slip came, at any level.
  for(const [usual,least] of [[8,20],[10,8],[6,20]]){
    const scores=[0,.25,.4,.5,.65,.75,.9].map(share=>score([1,1,share,1,share,1],usualSteps(usual)))
    for(let i=1;i<scores.length;i++)assert.ok(scores[i]>=scores[i-1],usual+': '+scores)
    assert.ok(scores.at(-1)-scores[0]>=least,usual+': '+scores)
  }
  // Someone who never finishes one still gets something, but no more than they showed.
  const never=playPatterns(Array(6).fill(.6))
  assert.ok(never.score>=20&&never.limit<=Math.max(...never.steps),JSON.stringify(never))
  for(const days of [[],usualSteps(6),top]){
    const memo={},play=list=>memo[list]??=playPatterns(list,days)
    for(let k=0;k<3**6;k++){
      const list=Array.from({length:6},(_,i)=>[.3,.9,1][Math.floor(k/3**i)%3]),game=play(list)
      assert.ok(game.over&&game.score>=10&&game.score<=100)
      if(game.score===100)assert.ok(list.every(w=>w>=.9)&&list.filter(w=>w<1).length<=1&&game.steps.filter(n=>n===10).length>=2&&game.steps.some((n,i)=>n===10&&list[i]===1),list.join())
      for(let i=0;i<6;i++)if(list[i]<1)assert.ok(play(list.with(i,list[i]===.3?.9:1)).score>=game.score-4,list.join()+' '+i)
    }
  }
  assert.equal(drillDetail(playPatterns([1,1,0,1,0,1],usualSteps(8))),'About 8 steps · 4 of 6 right')
  assert.ok(briefing('pattern').tip.includes('you still score for the steps you got right'))
  assert.equal(drillDetail(playPatterns([1,1,1,1,1,1],top)),'About 10 steps · 6 of 6 right')
  assert.equal(drillDetail(playPatterns([0,0,0,0,0,0])),'Fewer than 4 steps · 0 of 6 right')
  assert.equal(drillDetail({mode:'pattern',score:73,right:4,asked:5,best:2}),'8 steps · 4 of 5 right · old scoring')
  const date=dayAfter('2026-12-01',[0,1,2,3].find(n=>lineup(dayAfter('2026-12-01',n)).includes('pattern')))
  for(const list of [[1,1,1,1,1,1],[0,0,0,0,0,0]]){
    const {mode,score,right,asked,best,limit}=playPatterns(list,top),day=dayWith(date,even(60))
    day.games=day.games.map(g=>g.mode==='pattern'?{mode,score,right,asked,best,limit}:g)
    assert.deepEqual(cleanTraining(JSON.parse(JSON.stringify({days:[day]}))).days,[day])
  }
})

// Plays Word Scramble from a list of 1 (right), .5 (solved after the hint) and 0 (out of time).
const usualLetters=limit=>[{date:'2026-12-01',games:[{mode:'word',score:50,right:3,asked:6,best:2,limit,hints:0}]}]
function playWords(list,days=[]){
  const letters=[]
  let run=beginDrill('word',days)
  for(const worth of list){
    assert.ok(!drillOver(run))
    letters.push(wordSizes[run.level])
    run=stepDrill(run,worth>0,{hinted:worth===.5})
  }
  return {run,letters,over:drillOver(run),...drillResult(run)}
}

test('Word Scramble only adds letters in training, and starts none in the right place',()=>{
  assert.deepEqual([wordSizes,wordTime],[[3,4,5,6],{answer:8000,hint:5000}])
  assert.deepEqual(playWords([1,1,1,1,1,1,1,1,1]).letters,[4,5,6,6,6,6,6,6,6])
  assert.deepEqual(playWords([0,0,.5,0,1,0,1,1,1]).letters,[4,3,3,3,3,4,3,4,5])
  assert.deepEqual([2,3,4.4,5,6,7.4].map(limit=>wordSizes[beginDrill('word',usualLetters(limit)).level]),[3,3,3,4,5,5])
  let q=null
  for(const [level,size] of wordSizes.entries())for(let i=0;i<60;i++){
    q=drillQuestion({...beginDrill('word'),level},1000,q)
    assert.deepEqual([q.data.size,q.data.letters.length,q.levels,q.of,q.answer-q.watch,q.end-q.answer,q.hintAfter],[size,size,4,9,0,8000,5000])
    assert.ok(q.data.words.every(word=>judge(q,{value:word,time:q.answer}).correct)&&!q.data.words.includes(q.data.letters))
  }
  // Every word in the game, not just the ones drawn above.
  for(const [size,list] of Object.entries(wordLists))for(const words of list){
    const mixed=fairScramble(words),[word]=words,most=Math.max(...[...word].map(a=>word.split(a).length-1))
    assert.equal([...mixed].sort().join(''),[...word].sort().join(''))
    assert.ok(!words.includes(mixed),word)
    const placed=[...mixed].filter((l,i)=>l===word[i]).length
    if(most*2<=size&&size>3)assert.equal(placed,0,word+' '+mixed)
    else assert.ok(placed<=1,word+' '+mixed)
  }
  // The normal game keeps its own times and has no hint.
  assert.deepEqual([0,3,6,9,12].map(turn=>{const q=questionFor('word',turn,0);return [q.data.size,(q.end-q.answer)/1000,q.hintAfter]}),[[3,8],[4,6],[5,5],[6,5],[6,4]].map(l=>[...l,undefined]))
  const {tip}=briefing('word')
  assert.ok(tip.includes('9 words, 8 seconds each')&&tip.includes('up to 6')&&tip.includes('after 5 seconds'))
})

test('Word Scramble forgives one hint, and scores the letters you can untangle',()=>{
  const top=usualLetters(7),score=(list,days=top)=>playWords(list,days).score
  // Nine words, all solved except for the ones given.
  const but=changes=>Array.from({length:9},(_,i)=>changes[i]??1)
  assert.deepEqual([{},{4:.5},{2:.5,5:.5},{3:0}].map(changes=>score(but(changes))),[100,100,95,95])
  assert.equal(score(Array(9).fill(0),[]),10)
  // Missing any two words is 90%, wherever they come and whatever level the game started on.
  for(const days of [[],usualLetters(5),top])for(let a=0;a<9;a++)for(let b=0;b<a;b++)assert.equal(score(but({[a]:0,[b]:0}),days),90,a+' '+b)
  for(const days of [[],usualLetters(4),top]){
    const memo={},play=list=>memo[list]??=playWords(list,days)
    for(let k=0;k<700;k++){
      const list=Array.from({length:9},()=>[0,.5,1,1][Math.floor(Math.random()*4)]),game=play(list)
      assert.ok(game.over&&game.score>=10&&game.score<=100)
      if(game.score===100)assert.ok(list.every(w=>w)&&list.filter(w=>w===.5).length<=1&&game.letters.filter((n,i)=>n===6&&list[i]===1).length>=2,list.join())
      // A better answer leads to longer words, so once in a while it costs a little. At most 7%.
      for(let i=0;i<9;i++)if(list[i]<1)assert.ok(play(list.with(i,list[i]+.5)).score>=game.score-7,list.join()+' '+i)
    }
  }
  assert.equal(drillDetail(playWords([1,1,0,1,0,1,0,1,0],usualLetters(5))),'About 5 letters · 5 of 9 right')
  assert.equal(drillDetail(playWords(but({2:.5,5:.5}),top)),'About 6 letters · 9 of 9 right, 2 with a hint')
  assert.equal(drillDetail(playWords(Array(9).fill(0))),'Fewer than 3 letters · 0 of 9 right')
  // Old results had a fifth level, and must not be mistaken for damaged ones.
  const old={mode:'word',score:100,right:6,asked:6,best:4},date=dayAfter('2026-12-01',[0,1,2,3].find(n=>lineup(dayAfter('2026-12-01',n)).includes('word')))
  assert.equal(drillDetail(old),'Level 5 · 6 of 6 right · old scoring')
  for(const list of [null,but({}),but({1:.5,2:.5,4:.5}),Array(9).fill(0)]){
    const {run,letters,over,...result}=list?playWords(list,top):old,day=dayWith(date,even(60))
    day.games=day.games.map(g=>g.mode==='word'?result:g)
    assert.deepEqual(cleanTraining(JSON.parse(JSON.stringify({days:[day]}))).days,[day])
  }
})

// Plays Speed Read from a list of how many of each story's two questions were right.
const usualSpeed=limit=>[{date:'2026-12-01',games:[{mode:'read',score:50,right:3,asked:8,best:2,limit}]}]
function playStories(list,days=[]){
  const speeds=[]
  let run=beginDrill('read',days)
  for(const right of list){
    assert.ok(!drillOver(run))
    speeds.push(trainingSpeeds[run.level])
    for(let i=0;i<2;i++)run=stepDrill(run,i<right)
  }
  return {run,speeds,over:drillOver(run),...drillResult(run)}
}

test('Speed Read goes from 100 to 600 words a minute in training',()=>{
  assert.deepEqual([trainingSpeeds,readAnswer],[[100,200,300,400,500,600],15000])
  assert.deepEqual(playStories([2,2,2,2]).speeds,[200,300,400,500])
  assert.deepEqual(playStories([1,0,0,2]).speeds,[200,200,100,100])
  assert.deepEqual([60,150,300,410,600,800].map(limit=>trainingSpeeds[beginDrill('read',usualSpeed(limit)).level]),[100,100,200,300,500,500])
  let q=null
  for(const [level,speed] of trainingSpeeds.entries()){
    const run={...beginDrill('read'),level},first=drillQuestion(run,1000),second=drillQuestion(stepDrill(run,true),90000,first)
    assert.deepEqual([first.speed,first.of,first.answer-first.watch,first.end-first.answer],[speed,8,storyTime(first.data.text,speed),15000])
    // The second question is about the same story, without showing it again.
    assert.ok(second.data.story===first.data.story&&second.data.ask!==first.data.ask)
    assert.deepEqual([second.speed,second.answer-second.watch,second.end-second.answer],[speed,0,15000])
    const words=storyWords(first.data.text),paused=words.slice(0,-1).reduce((sum,w)=>sum+pauseAfter(w,speed),0)
    assert.ok(Math.abs(words.length*60000/(first.answer-first.watch-1500-paused)-speed)<1)
    q=first
  }
  assert.ok(judge(q,{value:solution(q),time:q.answer}).correct)
  // The normal game keeps its own speeds and time to answer.
  const usual=questionFor('read',0,0)
  assert.deepEqual([usual.speed,usual.end-usual.answer,levelCount('read')],[undefined,10000,10])
  const {tip}=briefing('read')
  assert.ok(tip.includes('4 stories, up to 600 words a minute')&&tip.includes('15 seconds'))
})

test('Speed Read scores the fastest story you understood, and every right answer counts',()=>{
  const top=usualSpeed(700),score=(list,days=[])=>playStories(list,days).score
  assert.deepEqual([[2,2,2,2],[2,2,1,2],[2,1,2,1],[2,2,0,2]].map(list=>score(list,top)),[100,100,94,90])
  assert.deepEqual([[2,2,2,2],[2,2,1,2],[2,2,1,1],[2,2,0,2],[2,0,2,0],[1,1,1,1],[0,2,1,1],[0,2,0,2],[0,0,0,0]].map(list=>score(list)),[89,82,75,67,45,43,40,26,10])
  for(const days of [[],usualSpeed(400),top])for(let k=0;k<81;k++){
    const list=Array.from({length:4},(_,i)=>Math.floor(k/3**i)%3),game=playStories(list,days),wrong=8-list.reduce((a,b)=>a+b)
    assert.ok(game.over&&game.score>=10&&game.score<=100&&game.limit>0)
    if(game.score===100)assert.ok(wrong<=1&&game.speeds.some((s,i)=>s===600&&list[i]===2),list.join())
    // Below the top speed, nobody gets past the fastest story they had something right in.
    if(!game.speeds.some((s,i)=>s===600&&list[i]===2))assert.ok(game.limit<=Math.max(80,...game.speeds.filter((_,i)=>list[i])),list.join())
    // One more right answer never scores less, whatever it does to the speeds after it.
    for(const [i,n] of list.entries())if(n<2)assert.ok(score(list.with(i,n+1),days)>=game.score,list.join())
  }
  assert.equal(drillDetail(playStories([2,2,0,2])),'About 300 WPM · 6 of 8 right')
  assert.equal(drillDetail(playStories([2,2,1,1])),'About 350 WPM · 6 of 8 right')
  assert.equal(drillDetail(playStories([2,2,2,2],top)),'About 600 WPM · 8 of 8 right')
  assert.equal(drillDetail(playStories([0,0,0,0])),'Under 100 WPM · 0 of 8 right')
  const old={mode:'read',score:91,right:5,asked:6,best:5},date=dayAfter('2026-12-01',[0,1,2,3].find(n=>lineup(dayAfter('2026-12-01',n)).includes('read')))
  assert.equal(drillDetail(old),'800 WPM · 5 of 6 right · old scoring')
  for(const list of [null,[2,2,2,2],[0,0,0,0]]){
    const {run,speeds,over,...result}=list?playStories(list,top):old,day=dayWith(date,even(60))
    day.games=day.games.map(g=>g.mode==='read'?result:g)
    assert.deepEqual(cleanTraining(JSON.parse(JSON.stringify({days:[day]}))).days,[day])
  }
})

test('both Memory games give the same score for the same limit',()=>{
  // Nine numbers and nine steps are each worth 78%, so the score doesn't depend on the day's game.
  for(const mode of ['low','pattern'])assert.deepEqual([drills[mode].none,drills[mode].full,drills[mode].skill],[3,11,'memory'])
})

test('race games score the seconds per question',()=>{
  for(const mode of races){
    const {goal,fast,slow}=drills[mode],score=seconds=>raceDrillResult(mode,seconds*1000*goal).score
    assert.deepEqual([score(fast),score(slow),score(fast/2),score(slow*3)],[100,10,100,10])
    assert.equal(score(Math.sqrt(fast*slow)),55)
    let last=101
    for(let s=fast;s<=slow;s+=.05){assert.ok(score(s)<=last);last=score(s)}
  }
  assert.equal(drillDetail(raceDrillResult('math',38000)),'1.9s per question')
  assert.equal(drillDetail(raceDrillResult('colour',24000)),'1.2s per word · no mistakes')
  assert.deepEqual([1,3].map(slips=>drillDetail(raceDrillResult('colour',24000,slips))),['1.2s per word · 1 mistake','1.2s per word · 3 mistakes'])
  assert.equal(raceDrillResult('math',24000,2).slips,undefined)
  // Results from before mistakes were counted still show.
  assert.equal(drillDetail({mode:'colour',score:60,pace:1300}),'1.3s per word')
})

test('each mistake in Colour Conflict stuns for longer, only in training',()=>{
  assert.deepEqual([1,2,3,4,5,6,20].map(misses=>growingStun(misses,1)),[1,2,3,4,5,5,5])
  for(const mode of races)assert.equal(!!drillQuestion(beginDrill(mode),0).stunGrows,mode==='colour')
  assert.equal(questionFor('colour',0,0).stunGrows,undefined)
  assert.ok(briefing('colour').tip.includes('stuns you for 1s, and each one after that for 1s longer, up to 5s'))
  // At one second a word, every mistake costs more than the one before.
  const score=misses=>raceDrillResult('colour',20000+Array.from({length:misses},(_,i)=>1000+growingStun(i+1,1)*1000).reduce((a,b)=>a+b,0),misses).score
  assert.deepEqual([0,1,2,3,4,5].map(score),[76,71,65,58,51,43])
  const day=dayWith('2026-12-28',even(60))
  for(const slips of [undefined,0,4])assert.equal(cleanTraining({days:[{...day,games:day.games.map(g=>g.mode==='colour'?{...g,slips}:g)}]}).days.length,1)
  assert.equal(cleanTraining({days:[{...day,games:day.games.map(g=>g.mode==='colour'?{...g,slips:-1}:g)}]}).days.length,0)
})

test('training questions use the default settings, a short countdown and shorter races',()=>{
  for(const mode of Object.keys(drills)){
    const run=beginDrill(mode),q=drillQuestion(run,1000)
    assert.deepEqual([q.mode,q.training,q.intro,q.watch,q.rules],[mode,true,3000,4000,defaultRules])
    assert.deepEqual(q.brief,briefing(mode,mode==='low'))
    assert.ok(!/\bhost|\bin a match|\bwins?\b|\blife\b|\blives\b/i.test(q.brief.text+q.brief.tip),mode)
    if(isRace(mode)){
      assert.equal(raceItems(q).length,20)
      assert.ok(q.brief.text.includes('20'))
      let race=beginRace()
      for(let i=0;i<20;i++){
        assert.equal(race.time,null)
        race=stepRace(race,q,raceAnswer(q,i),(i+1)*1000)
      }
      assert.equal(race.time,20000)
      continue
    }
    assert.equal(stageLabel(q),{low:'Puzzle 1',read:'Question 1 of 8',word:'Puzzle 1 of 9',box:'Puzzle 1 of 8'}[mode]||'Puzzle 1 of 6')
    const next=stepDrill(run,true,{right:9}),q2=drillQuestion(next,90000,q)
    assert.deepEqual([q2.level,q2.turn,q2.watch-90000],[next.level,1,200])
    assert.equal(nextStageText({...q,last:true}),'Game complete')
    assert.ok(judge(q,{value:solution(q),time:q.answer}).correct)
  }
})

test('the first training of a day is kept, and a half-finished one can be picked up',()=>{
  const today=dayWith('2026-12-28',even(60)),plan=lineup(today.date)
  let saved=cleanTraining(null)
  assert.deepEqual(saved,{days:[],current:null})
  const current={date:today.date,games:today.games.slice(0,2)}
  assert.deepEqual(cleanTraining(JSON.parse(JSON.stringify({days:[],current}))).current,current)
  assert.equal(menuNote({days:[],current},today.date),'2 of 5 done today')
  assert.equal(menuNote({days:[],current},'2026-12-29'),'5 quick games')

  saved=addDay({days:[],current},today)
  assert.deepEqual(saved,{days:[today],current:null})
  assert.equal(menuNote(saved,today.date),'Today: 60%')
  // A second go on the same day changes nothing.
  assert.deepEqual(addDay(saved,dayWith(today.date,even(95))),saved)
  // Days stay in order even if the device's clock was wrong for a while.
  saved=addDay(addDay(saved,dayWith('2027-01-03',even(70))),dayWith('2026-12-30',even(65)))
  assert.deepEqual(saved.days.map(d=>d.date),['2026-12-28','2026-12-30','2027-01-03'])
  let long={days:[]}
  for(let i=0;i<410;i++)long=addDay(long,dayWith(dayAfter('2025-01-01',i),even(50)))
  assert.deepEqual([long.days.length,long.days.at(-1).date],[400,dayAfter('2025-01-01',409)])

  // Damaged or outdated data is dropped, and the rest survives.
  const [game,...others]=today.games
  const bad=[null,7,'x',{},{date:'today',games:today.games},{date:'2026-12-01',games:'x'},{date:'2026-12-01',games:others},{date:'2026-12-01',games:[{...game,score:140},...others]},
    {date:'2026-12-01',games:[{...game,score:'<b>'},...others]},{date:'2026-12-01',games:[{...game,mode:'verse'},...others]},{date:'2026-12-01',games:[null,...others]}]
  assert.deepEqual(cleanTraining({days:[...bad,today]}).days,[today])
  for(const wrong of [[],'x',5,{days:'x',current:'y'},{current:{date:today.date,games:[...current.games].reverse()}},{current:{date:today.date,games:today.games}}])assert.deepEqual(cleanTraining(wrong),{days:[],current:null})
  assert.equal(plan.length,5)
})

test('streaks, averages and suggestions follow the latest trainings',()=>{
  const days=['2026-12-24','2026-12-26','2026-12-27','2026-12-28'].map(date=>dayWith(date,even(50)))
  assert.deepEqual(['2026-12-28','2026-12-29','2026-12-30'].map(today=>streak(days,today)),[3,3,0])
  assert.equal(streak([],'2026-12-28'),0)
  assert.equal(dayScore(dayWith('2026-12-28',{memory:50,focus:60,maths:70,control:80,literacy:91})),70)

  // Only the last seven trainings count towards the skills.
  const low={memory:20,focus:20,maths:20,control:20,literacy:20},now={memory:80,focus:50,maths:90,control:41,literacy:70}
  const history=[...Array.from({length:5},(_,i)=>dayWith(dayAfter('2026-12-01',i),low)),...Array.from({length:recentDays},(_,i)=>dayWith(dayAfter('2026-12-10',i),now))]
  assert.deepEqual(Object.fromEntries(skillScores(history).map(s=>[s.id,s.score])),now)
  assert.deepEqual(skillScores(history).map(s=>s.name),['Memory','Focus','Maths','Self-control','Literacy'])
  const tips=suggestions(history)
  assert.deepEqual(tips.map(t=>[t.id,t.score]),[['control',41],['focus',50]])
  assert.equal(tips[0].mode,'colour')
  assert.equal(tips[0].advice,drills.colour.advice)
  // Within a skill, it suggests the game that has gone worse.
  const mixed=history.slice(-recentDays).map(day=>({...day,games:day.games.map(g=>g.mode==='head'?{...g,score:62}:g.mode==='box'?{...g,score:38}:g)}))
  assert.equal(suggestions(mixed).find(t=>t.id==='focus').mode,'box')
  assert.deepEqual(suggestions([dayWith('2026-12-28',even(92))]),[])
  assert.equal(suggestions([dayWith('2026-12-28',{...even(92),maths:60})]).length,1)
  let last=''
  for(const score of [10,30,50,65,80,95]){assert.notEqual(verdict(score),last);last=verdict(score)}
})

test('the training page explains the next game and shows the scores so far',()=>{
  const date='2026-12-28',plan=lineup(date),day=dayWith(date,{memory:51,focus:62,maths:73,control:84,literacy:95})
  for(let done=0;done<5;done++){
    const html=training({date,games:day.games.slice(0,done)}),text=plain(html),next=plan[done]
    assert.ok(html.includes(`Game ${done+1} of 5 · ${skills[drills[next].skill].name}`)&&html.includes('data-do="train"'))
    assert.ok(text.includes(games[next].name)&&text.includes(drills[next].brief)&&text.includes(briefing(next).tip))
    assert.equal((html.match(/aria-current="step"/g)||[]).length,1)
    assert.deepEqual([...html.matchAll(/<b>(\d+)%<\/b>/g)].map(m=>+m[1]),day.games.slice(0,done).map(g=>g.score))
    assert.ok(!/undefined|NaN|null/.test(html))
  }
  const finished=trained(day,[day])
  assert.match(finished,/Brain strength<\/h2>\s*<strong class="brain-score">73<small>%/)
  assert.ok(plain(finished).includes('This is your first training'))
  const before=dayWith('2026-12-27',even(60)),better=dayWith('2026-12-26',even(80))
  assert.ok(trained(day,[before,day]).includes('confetti')&&plain(trained(day,[before,day])).includes('That’s your best yet!'))
  assert.ok(!trained(day,[better,before,day]).includes('confetti')&&plain(trained(day,[better,before,day])).includes('Up 13% since last time.'))
  // An extra training leaves the day's score alone.
  const extra=plain(trained({...day,again:true},[before,dayWith(date,even(66))],true))
  assert.ok(extra.includes('today’s score stays at 66%')&&extra.includes('73'))
  for(const [again,name] of [[true,'Extra training · Mon 28 Dec'],[false,'Daily training · Mon 28 Dec']]){
    assert.ok(training({date:'2026-12-28',games:[],again}).includes(name)&&trained({...day,again},[day],again).includes(name))
  }
})

test('brain strength marks the next goal on both screens and celebrates 80% and above',()=>{
  for(const [score,goal] of [[10,50],[49,50],[50,70],[69,70],[70,80],[79,80],[80,80],[82,80],[100,80]]){
    const day=dayWith('2026-12-28',even(score))
    for(const html of [trained(day,[day]),progress([day])]){
      assert.equal(html.match(/class="strength-marker/g)?.length,1)
      assert.ok(html.includes(`--goal:${goal}%`))
      assert.equal(html.includes('strength-marker achieved'),score>=80)
      assert.ok(html.includes(`class="brain-score">${score}<small>%`))
      if(score===79)assert.match(plain(html),/1 point to Brain Rush/)
      if(score===10)assert.match(plain(html),/Keep practising/)
      if(score>=80)assert.match(plain(html),/80%\+/)
    }
  }
})

test('the progress page charts the skills, suggests what to work on and opens any day',()=>{
  assert.ok(plain(progress([])).includes('Nothing here yet')&&progress([]).includes('data-do="training"'))
  const days=['2026-12-25','2026-12-27','2026-12-28'].map((date,i)=>dayWith(date,{memory:60+i,focus:50,maths:70,control:40,literacy:90}))
  const html=progress(days,'2026-12-27','2026-12-28'),text=plain(html)
  assert.ok(text.includes('Today Brain strength 62 %'),text.slice(0,120))
  for(const part of ['Average 62%','Best 62%','Day streak 2','Trainings 3','Self-control · 40%','Focus · 50%','Your strongest skill is Literacy at 90%'])assert.ok(text.includes(part),part)
  assert.deepEqual([...html.matchAll(/data-do="day:([\d-]+)" aria-pressed="(\w+)"/g)].map(m=>m.slice(1)),[['2026-12-25','false'],['2026-12-27','true'],['2026-12-28','false']])
  assert.ok(html.includes('data-do="about:colour"')&&text.includes('Sun 27 Dec')&&html.includes('data-do="clear:training"'))
  assert.ok(html.includes('not a medical test')&&html.includes('on this device only'))
  assert.ok(!/undefined|NaN/.test(html))
  // The chart says its values in words too. A single training has nothing to compare with.
  assert.match(html,/aria-label="Usual scores: Memory 61%, Focus 50%, Maths 70%, Self-control 40%, Literacy 90%\. Chosen day: Memory 61%,/)
  assert.ok(!skillChart(days.slice(0,1),'2026-12-25').includes('radar-day'))
  // Always in the same order, whatever order that day's games were played in.
  for(const day of days)assert.deepEqual([...dayDetail(day).matchAll(/<b>([\w-]+)<\/b>/g)].map(m=>m[1]),['Memory','Focus','Maths','Self-control','Literacy'])
})

test('the chart puts 0% in the middle and 100% at the edge',()=>{
  const shape=score=>radar(Object.values(skills).map(({name})=>({name,score}))).match(/class="radar-usual" points="([^"]+)"/)[1].split(' ').map(p=>p.split(',').map(Number))
  assert.ok(shape(0).every(([x,y])=>x===180&&y===146))
  for(const [score,reach] of [[100,100],[50,50],[10,10]])for(const [x,y] of shape(score))assert.ok(Math.abs(Math.hypot(x-180,y-146)-reach)<.2)
  assert.deepEqual(shape(100)[0],[180,46])
})

test('only a better run on the default settings sets a high score',()=>{
  assert.ok(modes.every(mode=>onDefaults(mode,defaultRules)))
  for(const mode of modes)for(const [key,options] of Object.entries(ruleOptions)){
    const changed={...defaultRules,[key]:options.find(value=>value!==defaultRules[key])}
    assert.equal(onDefaults(mode,changed),!rulesFor(mode).includes(key),mode+' '+key)
  }
  assert.ok(beats('low',{stages:1})&&!beats('low',{stages:0})&&beats('low',{stages:8},{stages:7})&&!beats('low',{stages:7},{stages:7}))
  assert.ok(beats('math',{time:9000})&&beats('math',{time:8000},{time:9000})&&!beats('math',{time:9000},{time:9000}))
  assert.deepEqual([recordText('low',{stages:1}),recordText('low',{stages:14}),recordText('times',{time:63500})],['1 stage','14 stages','1:03.5'])
  assert.deepEqual([reached('low',{stages:2}),reached('low',{stages:3}),reached('read',{stages:4}),reached('pattern',{stages:3}),reached('math',{time:1})],['4 numbers','5 numbers','300 WPM','6 steps',''])
  for(const mode of modes.filter(m=>!isRace(m)))assert.equal(reached(mode,{stages:regularStages(mode)}),'Sudden death')
})

test('the high scores page lists every game, and damaged records are left out',()=>{
  const date='2026-12-20',saved={low:{stages:14,date},math:{time:63500,date},head:{stages:-2,date},box:{stages:'9',date},word:{stages:4},times:{time:0,date},colour:'x',nope:{stages:5,date}}
  const clean=cleanRecords(saved)
  assert.deepEqual(clean,{low:saved.low,math:saved.math})
  for(const nothing of [null,[],'x',4])assert.deepEqual(cleanRecords(nothing),{})
  const html=records(clean,'2026-12-28'),text=plain(html)
  assert.deepEqual([...html.matchAll(/class="record" data-do="about:(\w+)"/g)].map(m=>m[1]),modes)
  assert.equal((text.match(/Not played yet/g)||[]).length,modes.length-2)
  assert.ok(text.includes('Low to High 8 numbers · 20 Dec 14 stages')&&text.includes('Quick Math 20 Dec 1:03.5'),text)
  assert.ok(html.includes('data-do="clear:records"')&&!records({}).includes('data-do="clear:records"'))

  // A solo result says how it compares. Matches never mention it.
  const q=questionFor('low'),me={id:'solo',result:{...judge(q,null),survived:3}}
  const shown=record=>plain(result({me:'solo',players:[me],question:q,record},true))
  assert.ok(shown({counts:true,beaten:true,text:'3 stages'}).includes('New high score!'))
  assert.ok(shown({counts:true,beaten:false,text:'9 stages'}).includes('High score: 9 stages'))
  assert.ok(shown({counts:false,beaten:false,text:''}).includes('High scores only count on the default settings.'))
  assert.ok(!/high score/i.test(shown(undefined)))
})

test('the menu puts training between the title and the games, with a button on each side',()=>{
  for(const matches of [true,false]){
    const html=home('1.0.0','abcd',matches,'Today: 72%'),order=[...html.matchAll(/data-do="(\w+)(?::\w+)?"/g)].map(m=>m[1])
    const at=order.indexOf('progress')
    assert.deepEqual(order.slice(at,at+4),['progress','training','records','about'])
    assert.equal(at,matches?2:0)
    assert.ok(html.includes('Today: 72%'))
  }
})

test('scores are held in memory if the browser refuses to save them',()=>{
  const kept={}
  let full=false
  globalThis.localStorage={getItem:key=>kept[key]??null,setItem(key,value){if(full)throw Error('full');kept[key]=value}}
  try{
    assert.equal(load('x'),null)
    assert.ok(save('x',{a:1}))
    assert.deepEqual([load('x'),kept.x],[{a:1},'{"a":1}'])
    full=true
    assert.equal(save('x',{a:2}),false)
    assert.deepEqual([load('x'),kept.x],[{a:2},'{"a":1}'])
    full=false
    assert.ok(save('x',{a:3}))
    assert.deepEqual(load('x'),{a:3})
    kept.x='{broken'
    assert.equal(load('x'),null)
  }finally{delete globalThis.localStorage}
})

test('the training calendar handles leap years and selects completed dates only',()=>{
  const days=['2024-01-31','2024-02-01','2024-02-29'].map(date=>dayWith(date,even(75)))
  const html=calendar(days,'2024-02-29','2024-02','2024-02-29')
  assert.match(html,/month:2024-01:-1/)
  assert.match(html,/month:2024-03:1" aria-label="Next month" disabled/)
  assert.match(html,/calendar:2024-02-29" aria-pressed="true" aria-current="date"/)
  assert.equal((html.match(/data-do="calendar:/g)||[]).length,2)
  assert.doesNotMatch(html,/2024-02-30|calendar:2024-02-02/)
  assert.match(calendar(days,'2024-02-29','2024-01'),/month:2023-12:-1" aria-label="Previous month" disabled/)
})

test('daily achievements reflect the saved run, never extra practice',()=>{
  const days=['2026-12-26','2026-12-27','2026-12-28'].map(date=>dayWith(date,even(60)))
  const last=days.at(-1)
  last.games[0].score=100
  assert.match(trained(days[0],days),/First training/)
  const html=trained(last,days)
  for(const label of ['3 days in a row','New personal best','Perfect '])assert.ok(html.includes(label))
  assert.doesNotMatch(trained(last,days,true),/class="awards"|confetti/)
  assert.doesNotMatch(trained(last,[days[0],last]),/3 days in a row/)
})
