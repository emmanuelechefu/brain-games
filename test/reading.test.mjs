import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startRound,answerStage,tickRound,publicQuestion,roundResult} from '../low-round.mjs'
import {questionFor,endlessQuestion,solution,judge,validInput,nextStageText,defaultRules} from '../public/game.mjs'
import {passages} from '../public/passages.mjs'
import {readSpeeds,trainingSpeeds,readLead,readTime,storyWords,storyPlan,pauseAfter,storyQuestion,newStory,drawStory,focusIndex} from '../public/reading.mjs'
import {about,levels,stageLabel,result} from '../public/views.mjs'

test('every story is short and has three questions with six different options',()=>{
  assert.equal(passages.length,100)
  assert.equal(new Set(passages.map(p=>p.text)).size,passages.length)
  for(const {text,questions} of passages){
    const count=storyWords(text).length
    assert.ok(count>=50&&count<=75,text)
    assert.equal(questions.length,3)
    for(const [ask,...options] of questions){
      assert.ok(ask.endsWith('?')&&ask.length<=50,ask)
      assert.equal(options.length,6)
      assert.equal(new Set(options.map(o=>o.toLowerCase())).size,6,ask)
      assert.ok(options.every(o=>o.length<=30),ask)
    }
  }
})

test('options are shuffled without losing track of the right one',()=>{
  const spots=new Set()
  for(let story=0;story<passages.length;story++)for(let n=0;n<3;n++){
    const qSource=passages[story],q=storyQuestion({story,asks:[n],step:0}),[ask,right,...rest]=qSource.questions[n]
    assert.equal(q.ask,ask)
    assert.equal(q.options[q.right],right)
    assert.deepEqual([...q.options].sort(),[right,...rest].sort())
    spots.add(q.right)
  }
  assert.equal(spots.size,6)
  // A level asks two of a story's three questions, always in the order they were written.
  const pairs=new Set(Array.from({length:300},()=>newStory(2).asks.join()))
  assert.deepEqual([...pairs].sort(),['0,1','0,2','1,2'])
  const drawn=Array.from({length:passages.length*3},drawStory)
  assert.equal(new Set(drawn.slice(0,passages.length)).size,passages.length)
  assert.ok(drawn.every((s,i)=>s!==drawn[i+1]))
})

test('reading starts at 100 words a minute and speeds up at every level',()=>{
  assert.deepEqual([readSpeeds.length,readSpeeds[0],readSpeeds.at(-1)],[10,100,1000])
  assert.ok(readSpeeds.every((s,i)=>!i||s>readSpeeds[i-1]))
  let q=null
  const stories=[]
  for(let turn=0;turn<24;turn++){
    const previous=q
    q=questionFor('read',turn,turn*100000,previous)
    const {story,step,text}=q.data,level=Math.min(9,Math.floor(turn/2))
    assert.deepEqual([q.level,step,q.sudden],[level,turn%2,Math.max(0,turn-19)])
    assert.equal(q.end-q.answer,Math.max(2000,10000-q.sudden*1000))
    if(step){
      // The story isn't repeated for its second question.
      assert.equal(story,previous.data.story)
      assert.notEqual(q.data.ask,previous.data.ask)
      assert.equal(q.answer,q.watch)
    }else{
      stories.push(story)
      assert.equal(q.answer-q.watch,readTime(text,level))
      const words=storyWords(text),paused=words.slice(0,-1).reduce((sum,w)=>sum+pauseAfter(w,readSpeeds[level]),0)
      assert.ok(paused>0&&Math.abs(words.length*60000/(q.answer-q.watch-readLead-300-paused)-readSpeeds[level])<1)
    }
    assert.equal(stageLabel(q),q.sudden?'Sudden death · '+q.sudden:'Question '+(turn%2+1)+' of 2')
  }
  assert.equal(new Set(stories).size,12)
  assert.equal(nextStageText(questionFor('read',0)),'Next up · Question 2 of 2')
  assert.equal(nextStageText(questionFor('read',1)),'200 words a minute next')
  assert.match(nextStageText(questionFor('read',19)),/^Sudden death next/)
})

test('the story pauses at commas and full stops',()=>{
  const both=speed=>[pauseAfter('kite,',speed),pauseAfter('hill.',speed)]
  assert.deepEqual([100,200,300,600,1000].map(both),[[300,600],[300,600],[200,400],[100,200],[60,120]])
  assert.deepEqual(['kite','Mr.','Mrs.','it’s','crew:','“Please','why?','down.”'].map(w=>pauseAfter(w,300)),[0,0,0,0,200,0,400,400])
  // Each word appears once the one before it has had its time and its pause. The last word
  // already has a beat of its own.
  assert.deepEqual(storyPlan('Sam, look up. Mr. Lee ran.',300),{words:['Sam,','look','up.','Mr.','Lee','ran.'],starts:[1200,1600,1800,2400,2600,2800],end:3300})
  for(const {text} of passages)for(const speed of [...readSpeeds,...trainingSpeeds]){
    const {words,starts,end}=storyPlan(text,speed),plain=readLead+300+words.length*60000/speed
    assert.ok(starts.length===words.length&&starts[0]===readLead&&starts.every((s,i)=>!i||s>starts[i-1])&&end>starts.at(-1))
    assert.ok(end>plain&&end<plain*1.35,text)
  }
})

test('phones get the story once and never the right answer before the reveal',()=>{
  const players=[{},{}],room={players,q:startRound(players,'read',0)},{q}=room
  const see=now=>publicQuestion(q,now).data
  assert.deepEqual(see(q.watch-201),{})
  assert.deepEqual(Object.keys(see(q.watch-200)).sort(),['ask','options','step','text'])
  assert.deepEqual(Object.keys(see(q.answer)).sort(),['ask','options','step'])
  assert.equal(tickRound(room,0),q.watch-200)
  const say=(p,value,at=500)=>answerStage(p,room.q,{id:room.q.id,value},room.q.answer+at)
  assert.equal(say(players[0],q.data.right,-1),'invalid')
  for(const value of [-1,6,1.5,'1',null])assert.equal(say(players[0],value),'invalid')
  assert.equal(say(players[0],q.data.right),'accepted')
  assert.equal(say(players[0],0),'stale')
  assert.equal(say(players[1],(q.data.right+1)%6),'accepted')
  tickRound(room,q.answer+600)
  assert.deepEqual(players.map(p=>[p.run.lives,p.run.verdict]),[[2,'clear'],[1,'miss']])
  assert.deepEqual(see(q.closedAt),{step:0,ask:q.data.ask,options:q.data.options,right:q.data.right})
  tickRound(room,q.until)
  assert.deepEqual([room.q.data.story,room.q.data.step],[q.data.story,1])
  assert.equal(publicQuestion(room.q,room.q.watch-200).data.text,undefined)
  say(players[0],room.q.data.right);say(players[1],(room.q.data.right+1)%6)
  tickRound(room,room.q.answer+600)
  assert.deepEqual(players.map(p=>p.run.lives),[2,0])
  // The last player standing carries on, like the other games with lives.
  assert.equal(room.q.last,false)
  assert.deepEqual(players.map(p=>roundResult(p,players,room.q).place),[1,2])
})

test('endless practice keeps one speed and moves to a new story every two questions',()=>{
  let q=null
  for(let i=0;i<12;i++){
    const previous=q
    q=endlessQuestion('read',3,i*100000,previous)
    assert.deepEqual([q.level,q.sudden,q.data.step],[3,0,i%2])
    assert.equal(q.data.story===previous?.data.story,i%2>0)
    assert.equal(nextStageText(q),i%2<1?'Next question coming up':'New story coming up')
  }
  const picks=[...levels('read').matchAll(/data-do="endless:read:(\d)"[^>]*>(\d+)</g)].map(m=>+m[2])
  assert.deepEqual(picks,readSpeeds)
  assert.ok(about('read',{...defaultRules,answer:15}).includes('15s to answer · 2 lives'))
})

test('the red letter follows the reading tool, and solo results show the answer in words',()=>{
  const at={a:0,it:1,kite:1,umbrella:2,lighthouse:3,firefighters:3,understandably:4,'"Hill,"':2,'1931':1,'—':0}
  for(const [word,i] of Object.entries(at))assert.equal(focusIndex(word),i,word)
  const q=questionFor('read'),right=solution(q)
  assert.ok(validInput(q,right)&&judge(q,{value:right,time:q.answer}).correct)
  const wrong=(right+1)%6,entry={value:wrong,time:q.answer+2000}
  const me={id:'solo',result:{...judge(q,entry),survived:4}}
  const html=result({me:'solo',players:[me],question:q},true)
  assert.ok(html.includes(`<strong>${q.data.options[right]}</strong>`))
  assert.ok(html.includes(`Your answer · ${q.data.options[wrong]} (2.00s)`))
})
