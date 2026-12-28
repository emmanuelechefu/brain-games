import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import WebSocket from '../vendor/ws/wrapper.mjs'
import {makeServer} from '../server.mjs'
import {version} from '../page.mjs'
import {startRound,answerStage,tickRound,publicQuestion,publicRun,publicTaps,roundResult} from '../low-round.mjs'
import {solution,questionFor,endlessQuestion} from '../public/game.mjs'
import {raceLength,raceLimit,extendRace,makeTimes,sumText,makeSums,sumAnswer,beginRace,stepRace,racePlace,ordinal,raceTime} from '../public/race.mjs'
import {about,result} from '../public/views.mjs'

const race=count=>{
  const players=Array.from({length:count},()=>({}))
  return {players,q:startRound(players,'math',0)}
}
// Answer the next n questions, ending at the given time after the start.
function answer(p,q,n,at){
  let status
  for(let i=0;i<n;i++)status=answerStage(p,q,{id:q.id,value:sumAnswer(q.data.sums[p.run.done])},q.answer+at)
  return status
}

test('a race has 40 different simple sums, half of each kind',()=>{
  assert.equal(raceLength,40)
  for(let i=0;i<200;i++){
    const sums=makeSums()
    assert.equal(new Set(sums).size,40)
    assert.equal(sums.filter(s=>/^\d+\+\d+$/.test(s)).length,20)
    assert.equal(sums.filter(s=>/^\d+-\d+$/.test(s)).length,20)
    for(const s of sums){
      const [a,b]=s.split(/[+-]/).map(Number),v=sumAnswer(s)
      assert.equal(v,s.includes('+')?a+b:a-b)
      assert.ok(a>=1&&b>=1&&a<=20&&b<=10&&v>=1&&v<=20,s)
    }
  }
  const q=questionFor('math',0,1000)
  assert.deepEqual([q.answer-1000,q.watch,q.end-q.answer],[5000,q.answer,raceLimit])
  assert.equal(solution(q).length,40)
})

test('Times Tables asks 40 different products from 2 × 2 to 12 × 12',()=>{
  const seen=new Set()
  for(let i=0;i<200;i++){
    const sums=makeTimes(),pairs=sums.map(s=>s.split('*').map(Number))
    assert.equal(sums.length,raceLength)
    // 7 × 8 and 8 × 7 count as the same question.
    assert.equal(new Set(pairs.map(p=>[...p].sort((a,b)=>a-b).join())).size,40)
    for(const [n,[a,b]] of pairs.entries()){
      assert.ok([a,b].every(v=>Number.isInteger(v)&&v>=2&&v<=12),sums[n])
      assert.equal(sumAnswer(sums[n]),a*b)
      seen.add(sums[n])
    }
  }
  assert.equal(seen.size,121)
  assert.deepEqual([sumText('12*12'),sumAnswer('12*12')],['12 × 12',144])
  const q=questionFor('times',0,1000)
  assert.deepEqual([q.answer-1000,q.end-q.answer,q.data.sums.length],[5000,raceLimit,40])
  const endless=endlessQuestion('times',0)
  extendRace(endless,35)
  assert.ok(endless.data.sums.length===80&&endless.data.sums.every(s=>s.includes('*')))
  assert.ok(about('times').includes('first to finish wins')&&about('times',undefined,false).includes('as fast as you can'))
})

test('only the right answer moves a player on, and the sums stay hidden until the start',()=>{
  const {players:[a,b],q}=race(2)
  assert.deepEqual(publicQuestion(q,q.watch-201).data,{})
  assert.deepEqual(publicQuestion(q,q.watch-200).data.sums,q.data.sums)
  const right=sumAnswer(q.data.sums[0]),say=(value,now)=>answerStage(a,q,{id:q.id,value},now)
  assert.equal(say(right,q.answer-1),'invalid')
  for(const value of [right+1,String(right),null,[right],-1])assert.equal(say(value,q.answer+500),'invalid')
  assert.equal(a.run.done,0)
  assert.equal(say(right,q.answer+900),'moved')
  assert.deepEqual(publicRun(a,q),{done:1,at:900,time:null})
  assert.deepEqual([b.run.done,publicTaps(a,q)],[0,[]])
  assert.equal(answerStage(a,q,{id:'old',value:1},q.answer+1000),'stale')
  assert.equal(answer(a,q,38,2000),'moved')
  assert.equal(answer(a,q,1,3000),'accepted')
  assert.deepEqual([a.run.done,a.run.time,!!a.entry],[40,3000,true])
  assert.equal(say(1,q.answer+3100),'stale')
})

test('places follow progress, then who got there first',()=>{
  const runs=[{done:12,at:900},{done:12,at:800},{done:20,at:5000},{done:0,at:null},{done:0,at:null},{done:12,at:900}]
  assert.deepEqual(runs.map(r=>racePlace(r,runs)),[3,2,1,5,5,3])
  assert.deepEqual([1,2,3,4,11,12,13,21,22].map(ordinal),['1st','2nd','3rd','4th','11th','12th','13th','21st','22nd'])
  assert.deepEqual([83456,5000,600000].map(raceTime),['1:23.4','0:05.0','10:00.0'])
})

test('the first to finish wins, and the race goes on until everyone has a place',()=>{
  const room=race(4),{players,q}=room,[a,b,c,d]=players
  assert.equal(tickRound(room,q.answer),q.end)
  answer(b,q,40,50000)
  assert.equal(tickRound(room,q.answer+50000),q.end)
  assert.equal(q.closedAt,undefined)
  answer(a,q,40,61000)
  answer(d,q,40,72000)
  assert.equal(tickRound(room,q.answer+72000),q.end)
  answer(c,q,40,80000)
  const now=q.answer+80000
  assert.equal(tickRound(room,now),now+3000)
  assert.equal(tickRound(room,now+2999),now+3000)
  assert.equal(tickRound(room,now+3000),null)
  const results=players.map(p=>roundResult(p,players,q))
  assert.deepEqual(results.map(r=>[r.place,r.points,r.time,r.winner]),[[2,750,61000,false],[1,1000,50000,true],[4,250,80000,false],[3,500,72000,false]])
})

test('a player who leaves or never finishes cannot hold up the round for good',()=>{
  const room=race(3),{q}=room
  answer(room.players[0],q,40,50000)
  answer(room.players[1],q,40,60000)
  room.players.pop()
  assert.equal(tickRound(room,q.answer+61000),q.answer+64000)

  const slow=race(3)
  answer(slow.players[0],slow.q,40,50000)
  answer(slow.players[1],slow.q,7,40000)
  assert.equal(tickRound(slow,slow.q.end-1),slow.q.end)
  assert.equal(tickRound(slow,slow.q.end),slow.q.end+3000)
  assert.equal(answerStage(slow.players[1],slow.q,{id:slow.q.id,value:1},slow.q.end+1),'stale')
  assert.deepEqual(slow.players.map(p=>{const r=roundResult(p,slow.players,slow.q);return [r.place,r.done,r.time,r.points]}),[[1,40,50000,1000],[2,7,null,750],[3,0,null,500]])

  const idle=race(2)
  assert.ok(idle.players.every(p=>{const r=roundResult(p,idle.players,idle.q);return r.points===0&&!r.winner}))
  const single=race(1)
  answer(single.players[0],single.q,20,9000)
  assert.equal(roundResult(single.players[0],single.players,single.q).points,500)
})

test('solo practice ends after 40 questions and endless practice never does',()=>{
  const run=(q,n)=>{let p=beginRace();for(let i=0;i<n;i++)p=stepRace(p,q,sumAnswer(q.data.sums[i]),i*1000);return p}
  assert.equal(run(questionFor('math'),39).time,null)
  assert.equal(run(questionFor('math'),40).time,39000)
  const endless=endlessQuestion('math',0)
  endless.data.sums.push(...makeSums())
  assert.deepEqual(run(endless,75),{done:75,at:74000,time:null})
  // There are no levels to pick.
  assert.ok(about('math').includes('data-do="rules:math"')&&about('math').includes('data-do="endless:math:0"'))
})

test('results name the first to finish and each player’s own place',()=>{
  const room=race(3),{players,q}=room
  players.forEach((p,i)=>{Object.assign(p,{id:'p'+i,name:'Player '+i,avatar:i,score:0});answer(p,q,i===2?31:40,[62000,51500,60000][i])})
  for(const p of players)p.result=roundResult(p,players,q)
  const html=me=>result({me,index:0,total:3,players,question:q})
  assert.match(html('host'),/Race results[^]*First to finish[^]*Player 1[^]*0:51\.5/)
  assert.match(html('p0'),/You came 2nd · 1:02\.0 · \+750 points/)
  assert.match(html('p2'),/You came 3rd · 31 of 40 done · \+500 points/)
  for(const text of ['1st · 0:51.5','2nd · 1:02.0','3rd · 31 of 40 done'])assert.ok(html('host').includes(text))
})

for(const [mode,field,target] of [['math','sums',40],['times','sums',40],['colour','cards',30]])
test(mode+' shares live progress and places, and lets a player rejoin where they were',{timeout:20000},async t=>{
  const server=makeServer(),clients=[]
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{for(const c of clients)c.terminate();server.close()})
  const host='127.0.0.1:'+server.address().port
  async function peer(first){
    const socket=new WebSocket('ws://'+host+'/play',{origin:'http://'+host}),seen=[]
    clients.push(socket)
    socket.on('message',raw=>seen.push(JSON.parse(raw)))
    await once(socket,'open')
    const send=(type,params={})=>socket.send(JSON.stringify({type,version,...params}))
    send(first.type,first)
    return {send,async get(filter){for(;;){const found=seen.find(filter);if(found)return found;await once(socket,'message')}}}
  }
  const tab=await peer({type:'create'}),{code}=await tab.get(m=>m.type==='seat')
  tab.send('settings',{modes:[mode],repeat:1,rules:{stun:2,colourInput:'choice'}})
  const names=['Ana','Ben','Cleo'],players=[],tokens=[]
  for(const name of names){
    const p=await peer({type:'join',code,name,avatar:0})
    tokens.push((await p.get(m=>m.type==='seat')).token)
    players.push(p)
  }
  tab.send('start')
  tab.send('begin',{id:(await tab.get(m=>m.question?.held)).question.id})
  const early=await players[0].get(m=>m.phase==='round')
  assert.deepEqual(early.question.data,{})
  assert.equal(early.question.rules.stun,2)
  assert.equal(early.question.rules.colourInput,'choice')
  const {question:q}=await players[0].get(m=>m.question?.data?.[field])
  await new Promise(done=>setTimeout(done,q.answer-Date.now()+60))
  const values=solution(q),go=(p,from,to)=>{for(const value of values.slice(from,to))p.send('answer',{id:q.id,value})}
  go(players[1],0,3)
  await tab.get(m=>m.players?.[1]?.done===3)
  go(players[0],0,5)
  const mid=await players[2].get(m=>m.players?.[0]?.done===5)
  assert.deepEqual(mid.players.map(p=>racePlace(p,mid.players)),[1,2,3])
  const again=await peer({type:'resume',code,token:tokens[0]})
  const back=await again.get(m=>m.type==='state')
  assert.equal(back.players[0].done,5)
  assert.deepEqual(back.question.data[field],q.data[field])
  assert.equal(values.length,target)
  // Phones are cut off above 40 messages a second, so pause between bursts.
  go(again,5,target-10)
  await new Promise(done=>setTimeout(done,1050))
  go(again,target-10,target)
  const first=await tab.get(m=>m.players?.[0]?.time!=null)
  assert.deepEqual([first.phase,first.question.closedAt,first.players[0].locked],['round',undefined,true])
  go(players[1],3,target-10)
  await new Promise(done=>setTimeout(done,1050))
  go(players[1],target-10,target)
  await tab.get(m=>m.players?.[1]?.time!=null)
  tab.send('stop',{id:q.id})
  const {players:end}=await tab.get(m=>m.phase==='result')
  assert.deepEqual(end.map(p=>[p.result.place,p.score]),[[1,1000],[2,750],[3,500]])
})
