import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import WebSocket from '../vendor/ws/wrapper.mjs'
import {makeServer} from '../server.mjs'
import {version} from '../page.mjs'
import {dropGrace} from '../drops.mjs'
import {startRound,answerStage,tickRound,roundResult} from '../low-round.mjs'
import {solution} from '../public/game.mjs'

const round=(mode,count)=>{
  const players=Array.from({length:count},()=>({}))
  return {players,q:startRound(players,mode,0)}
}
const reply=(p,q,at)=>answerStage(p,q,{id:q.id,value:solution(q)},q.answer+at)

test('a stage waits five seconds for a dropped phone, then ends without it',()=>{
  const room=round('box',3),{q,players:[a,b,c]}=room
  c.away=q.answer+1000
  reply(a,q,500)
  // Someone connected still has to answer.
  assert.equal(tickRound(room,q.answer+1000),c.away+dropGrace)
  assert.equal(tickRound(room,c.away+dropGrace),q.end)
  assert.equal(q.closedAt,undefined)
  reply(b,q,7000)
  assert.equal(tickRound(room,q.answer+7000),q.until)
  assert.deepEqual(room.players.map(p=>[p.run.lives,p.run.verdict]),[[2,'clear'],[2,'clear'],[1,'timeout']])

  // Coming back in time means the stage waits for them again.
  const back=round('box',2)
  back.players[1].away=back.q.answer
  reply(back.players[0],back.q,500)
  assert.equal(tickRound(back,back.q.answer+500),back.q.answer+dropGrace)
  back.players[1].away=null
  assert.equal(tickRound(back,back.q.answer+dropGrace),back.q.end)
})

test('a phone that dropped before the question holds nobody up',()=>{
  const room=round('box',2),{q,players:[a,b]}=room
  b.away=q.watch-dropGrace
  assert.equal(tickRound(room,q.watch),q.end)
  reply(a,q,800)
  assert.equal(tickRound(room,q.answer+800),q.until)
})

test('the normal timer runs when every phone still in has dropped',()=>{
  const room=round('box',3),{q,players}=room
  for(const p of players)p.away=q.watch-dropGrace
  assert.equal(tickRound(room,q.answer+100),q.end)
  assert.equal(q.closedAt,undefined)
  tickRound(room,q.end)
  assert.deepEqual(players.map(p=>p.run.lives),[1,1,1])
  // A connected spectator doesn't end the stage for the last player in.
  const last=round('box',2)
  last.players[0].run.lives=0
  last.players[1].away=0
  assert.equal(tickRound(last,last.q.answer+100),last.q.end)
})

test('a race ends once every connected player has finished',()=>{
  for(const mode of ['math','times','colour']){
    const room=round(mode,3),{q,players:[a,b,c]}=room,values=solution(q)
    const go=(p,n,at)=>{for(const value of values.slice(0,n))answerStage(p,q,{id:q.id,value},q.answer+at)}
    go(c,5,2000)
    c.away=q.answer+3000
    go(a,values.length,30000)
    assert.equal(tickRound(room,q.answer+30000),q.end)
    go(b,values.length,40000)
    assert.equal(tickRound(room,q.answer+40000),q.answer+43000)
    assert.deepEqual(room.players.map(p=>roundResult(p,room.players,q).place),[1,2,3])
    assert.equal(c.run.done,5)
  }
})

test('the server carries on without a dropped phone, which can still rejoin',{timeout:25000},async t=>{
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
    return {socket,send,async get(filter){for(;;){const found=seen.find(filter);if(found)return found;await once(socket,'message')}}}
  }
  const tab=await peer({type:'create'}),{code}=await tab.get(m=>m.type==='seat')
  tab.send('settings',{modes:['box'],repeat:1,rules:{answer:20}})
  const a=await peer({type:'join',code,name:'Ana',avatar:0})
  await a.get(m=>m.type==='seat')
  const b=await peer({type:'join',code,name:'Ben',avatar:1}),{token}=await b.get(m=>m.type==='seat')
  tab.send('start')
  tab.send('begin',{id:(await tab.get(m=>m.question?.held)).question.id})
  const {question:q}=await a.get(m=>m.question?.data?.boxes)
  await new Promise(done=>setTimeout(done,q.answer-Date.now()+60))
  a.send('answer',{id:q.id,value:solution(q)})
  await tab.get(m=>m.players?.[0]?.locked)
  const dropped=Date.now()
  b.socket.terminate()
  assert.equal((await tab.get(m=>m.players?.[1]?.online===false)).question.closedAt,undefined)
  const closed=await tab.get(m=>m.question?.closedAt!=null)
  const waited=closed.question.closedAt-dropped
  assert.ok(waited>=dropGrace-50&&waited<dropGrace+1500,String(waited))
  assert.deepEqual(closed.players.map(p=>p.lives),[2,1])
  const again=await peer({type:'resume',code,token})
  const state=await again.get(m=>m.type==='state')
  assert.deepEqual([state.phase,state.players[1].online,state.players[1].lives],['round',true,1])
})
