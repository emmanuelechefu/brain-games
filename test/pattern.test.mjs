import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startRound,answerStage,tickRound,publicQuestion,publicRun,publicTaps} from '../low-round.mjs'
import {questionFor,endlessQuestion,solution,judge,validInput,nextStageText,defaultRules} from '../public/game.mjs'
import {patternSizes,makePattern,patternTime,extraTime,litStep,cubeNames} from '../public/pattern.mjs'
import {about,levels,cubes,patternSteps,result} from '../public/views.mjs'

test('patterns use all four cubes over time and never repeat one three times running',()=>{
  const first=[0,0,0,0]
  for(let i=0;i<2000;i++){
    const size=patternSizes[i%10],steps=makePattern(size)
    assert.equal(steps.length,size)
    assert.ok(steps.every(s=>Number.isInteger(s)&&s>=0&&s<4))
    assert.ok(steps.every((s,n)=>n<2||s!==steps[n-1]||s!==steps[n-2]))
    first[steps[0]]++
  }
  assert.ok(first.every(n=>n>350),first.join())
})

test('every step lights once, in order, with a gap before the next',()=>{
  for(const size of patternSizes){
    const seen=[]
    for(let t=0,last;t<=patternTime(size);t+=5){
      const step=litStep(size,t)
      if(step!==last)seen.push(step)
      last=step
    }
    assert.deepEqual(seen,[-1,...Array.from({length:size},(_,i)=>[i,-1]).flat()])
    assert.equal(litStep(size,-1),-1)
    assert.equal(litStep(size,patternTime(size)+500),-1)
  }
})

test('level 1 has four steps and each of the 10 levels adds two',()=>{
  assert.equal(patternSizes.length,10)
  assert.deepEqual([patternSizes[0],patternSizes.at(-1)],[4,22])
  // Up to eight steps use the normal time. Longer ones get a second more for each.
  assert.deepEqual([4,8,10,16,22].map(extraTime),[0,0,2000,8000,14000])
  let q=null
  for(let turn=0;turn<26;turn++){
    q=questionFor('pattern',turn,0,q)
    const level=Math.min(9,Math.floor(turn/2)),size=4+level*2
    assert.deepEqual([q.level,q.data.size,q.data.steps.length],[level,size,size])
    assert.equal(q.answer-q.watch,patternTime(size))
    assert.equal(q.end-q.answer,Math.max(2000,10000-Math.max(0,turn-19)*1000)+Math.max(0,size-8)*1000)
  }
  assert.equal(nextStageText(questionFor('pattern',1)),'6 steps next')
  const endless=endlessQuestion('pattern',3,0,null,{...defaultRules,answer:20})
  assert.deepEqual([endless.data.size,endless.end-endless.answer,nextStageText(endless)],[10,22000,'Next puzzle coming up'])
  assert.deepEqual([...levels('pattern').matchAll(/data-do="endless:pattern:\d+"[^>]*>(\d+)</g)].map(m=>+m[1]),patternSizes)
  assert.ok(about('pattern').includes('10s to answer · 2 lives'))
  assert.ok(about('pattern').includes('have 4 steps and each level adds two, up to 22'))
})

test('players tap the pattern back, and a wrong tap costs a life at once',()=>{
  const players=[{},{}],[a,b]=players,room={players,q:startRound(players,'pattern',0)},{q}=room
  // A pattern that uses the same cube more than once.
  q.data.steps=[2,2,0,2]
  const tap=(p,value,at=500)=>answerStage(p,room.q,{id:room.q.id,value},room.q.answer+at)
  assert.deepEqual(publicQuestion(q,q.watch-201).data,{size:4})
  assert.deepEqual(publicQuestion(q,q.watch-200).data.steps,[2,2,0,2])
  assert.deepEqual(publicQuestion(q,q.answer).data,{size:4})
  assert.equal(tap(a,2,-1),'invalid')
  for(const value of [-1,4,1.5,'2',null])assert.equal(tap(a,value),'invalid')

  assert.deepEqual([tap(a,2),tap(a,2),tap(a,0)],['tapped','tapped','tapped'])
  assert.deepEqual(publicTaps(a,q),[2,2,0])
  assert.deepEqual(publicTaps(b,q),[])
  assert.equal(tap(b,2),'tapped')
  assert.equal(tap(b,1),'accepted')
  assert.deepEqual([publicRun(b,q).lives,publicRun(b,q).verdict],[1,'miss'])
  assert.equal(tap(b,0),'stale')
  // One player's mistake doesn't end the stage for the other.
  assert.equal(tickRound(room,q.answer+600),q.end)
  assert.equal(tap(a,2),'accepted')
  assert.equal(publicRun(a,q).lives,2)
  assert.equal(tickRound(room,q.answer+900),q.until)
  assert.deepEqual(players.map(p=>[p.run.lives,p.run.verdict]),[[2,'clear'],[1,'miss']])
  assert.deepEqual(b.entry.value,[2,1])
  tickRound(room,q.until)
  assert.deepEqual(players.map(p=>publicTaps(p,room.q)),[[],[]])

  // Stopping partway is a timeout.
  tap(a,room.q.data.steps[0])
  tickRound(room,room.q.end)
  assert.deepEqual(players.map(p=>[p.run.lives,p.run.verdict]),[[1,'timeout'],[0,'timeout']])
})

test('the cubes start gray, and the reveal marks a wrong tap',()=>{
  assert.equal((cubes(true).match(/<button class="cube cube-\d"/g)||[]).length,4)
  assert.ok(!cubes(true).includes('disabled')&&!cubes(true).includes('lit'))
  assert.equal(cubes().match(/disabled/g).length,4)
  assert.deepEqual(cubeNames,['Red','Blue','Green','Yellow'])
  assert.deepEqual([...patternSteps([3,0,0,1]).matchAll(/class="cube-(\d) "[^>]*>(\d)</g)].map(m=>[+m[1],+m[2]]),[[3,1],[0,2],[0,3],[1,4]])
  assert.ok(!patternSteps([3,0,0,1]).includes('You tapped'))
  assert.match(patternSteps([3,0,0,1],[3,2]),/You tapped[^]*class="cube-3 "[^]*class="cube-2 off"/)

  const q=questionFor('pattern')
  q.data.steps=[0,1,2,3]
  assert.ok(judge(q,{value:solution(q),time:q.answer}).correct)
  assert.ok(validInput(q,3)&&!validInput(q,4))
  const me={id:'solo',result:{...judge(q,{value:[0,3],time:q.answer+1500}),survived:2}}
  assert.ok(result({me:'solo',players:[me],question:q},true).includes('Your taps · Red → Yellow (1.50s)'))
})
