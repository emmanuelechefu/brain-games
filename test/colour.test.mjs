import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startRound,answerStage,tickRound,publicQuestion,roundResult} from '../low-round.mjs'
import {questionFor,endlessQuestion,solution,defaultRules,changeRules} from '../public/game.mjs'
import {beginRace,stepRace,extendRace,raceLimit} from '../public/race.mjs'
import {colours} from '../public/colour.mjs'
import {swipeDirection} from '../public/colour-pad.mjs'
import {about,practiceSettings,result,settings} from '../public/views.mjs'

test('the 30 inks always conflict with their words and cover every pairing',()=>{
  for(let i=0;i<100;i++){
    const q=questionFor('colour'),{cards}=q.data
    assert.equal(cards.length,30)
    assert.equal(q.watch,q.answer)
    assert.equal(q.end-q.answer,raceLimit)
    assert.deepEqual(solution(q),cards.map(c=>c.ink))
    assert.equal(new Set(cards.slice(0,12).map(c=>c.ink+c.word)).size,12)
    cards.forEach(({word,ink},i)=>{
      assert.ok(colours.includes(word)&&colours[ink])
      assert.notEqual(word,colours[ink])
      if(i)assert.notDeepEqual(cards[i-1],cards[i])
    })
  }
})

test('swipes use the dominant axis and ignore small movements',()=>{
  assert.deepEqual([[4,-50],[40,-3],[-10,50],[-50,4],[12,-4]].map(([x,y])=>swipeDirection(x,y)),[0,1,2,3,null])
  assert.deepEqual(colours,['Red','Blue','Yellow','Green'])
})

test('hosted races rank on 30 and wait for other players',()=>{
  const players=[{id:'a',name:'Ana',avatar:0,score:0},{id:'b',name:'Ben',avatar:1,score:0}]
  const room={players,q:startRound(players,'colour',0)},{q}=room
  assert.deepEqual(publicQuestion(q,q.watch-201).data,{})
  assert.deepEqual(publicQuestion(q,q.watch-200).data,q.data)
  const answers=solution(q),send=(p,value,t)=>answerStage(p,q,{id:q.id,value},q.answer+t)
  for(const bad of [-1,4,null,String(answers[0]),(answers[0]+1)%4])assert.equal(send(players[0],bad,1),'invalid')
  for(const p of players)for(let i=0;i<29;i++)assert.equal(send(p,answers[i],1000*(i+1)),'moved')
  assert.equal(send(players[0],answers[29],30000),'accepted')
  assert.equal(send(players[0],answers[29],30001),'stale')
  assert.equal(tickRound(room,q.answer+30001),q.end)
  for(const p of players)p.result=roundResult(p,players,q)
  const html=result({question:q,me:'host',index:0,total:1,players})
  assert.match(html,/29 of 30 done/)
  assert.equal(send(players[1],answers[29],31000),'accepted')
  tickRound(room,q.answer+31000)
  assert.ok(q.last)
  assert.deepEqual(players.map(p=>roundResult(p,players,q).points),[1000,750])
})

test('solo race targets 30 and endless continues',()=>{
  const q=questionFor('colour'),endless=endlessQuestion('colour',0)
  const run=(question,n)=>{
    let p=beginRace()
    for(let i=0;i<n;i++){
      p=stepRace(p,question,question.data.cards[i].ink,1000*(i+1))
      extendRace(question,p.done)
    }
    return p
  }
  assert.equal(run(q,29).time,null)
  const finish=run(q,30)
  assert.equal(finish.time,30000)
  assert.deepEqual(run(endless,90),{done:90,at:90000,time:null})
  const html=result({question:q,me:'solo',players:[{id:'solo',result:finish}]},true)
  assert.match(html,/1.0s per word/)
  assert.match(html,/30 words/)
  assert.match(about('colour'),/endless:colour:0/)
  const settings=practiceSettings('colour',defaultRules)
  assert.match(settings,/name="stun"/)
  assert.doesNotMatch(settings,/name="(answer|lives)"/)
  const single=[{}],one=startRound(single,'colour',0)
  for(const value of solution(one).slice(0,15))answerStage(single[0],one,{id:one.id,value},one.answer+500)
  assert.equal(roundResult(single[0],single,one).points,500)
})

test('answer method defaults to swipe and can be changed for both practice and matches',()=>{
  assert.equal(changeRules(defaultRules,{stun:2}).colourInput,'swipe')
  assert.equal(changeRules(defaultRules,{colourInput:'unknown'}),null)
  const rules=changeRules(defaultRules,{colourInput:'choice'})
  for(const html of [practiceSettings('colour',rules),settings({settings:{rules,modes:['colour'],repeat:1}})]){
    assert.match(html,/name="colourInput" value="choice" checked/)
    assert.match(html,/Multiple choice/)
  }
  assert.doesNotMatch(practiceSettings('math',rules),/colourInput/)
  assert.match(about('colour',rules),/Tap a colour name/)
  assert.equal(questionFor('colour',0,0,null,rules).rules.colourInput,'choice')
  assert.equal(endlessQuestion('colour',0,0,null,rules).rules.colourInput,'choice')
})
