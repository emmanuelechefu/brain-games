import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startRound,answerStage,tickRound,publicQuestion,publicRun,publicTaps,roundResult} from '../low-round.mjs'
import {lowSizes,lowLayouts,solution,puzzle,beginRun,gradeStage,prepareStage,questionFor,answerLimit,defaultRules,changeRules} from '../public/game.mjs'
import {board} from '../public/views.mjs'

test('grid positions match the sketch during preview, input and review',()=>{
  const masks=[
    'XX/XX',
    'X.X/.X./X.X',
    '..X/.XX/XXX',
    '.XX/XXX/XX.',
    'XX/XX/XX/XX',
    'XXX/XXX/XXX',
    '.XX/XXX/XXX/.XX',
    '.XX/XXX/XXX/XXX',
    'XXX/XXX/XXX/XXX'
  ]
  assert.deepEqual(lowSizes,[4,5,6,7,8,9,10,11,12])
  for(const [level,mask] of masks.entries()){
    const q=puzzle('low',level,0)
    const {size,tiles}=q.data
    assert.equal(size,level+4)
    assert.equal(lowLayouts[size].join('/'),mask)
    assert.equal(new Set(tiles).size,size)
    const order=solution(q)
    const coords=html=>[...html.matchAll(/data-do="tile:(\d+)" style="grid-row:(\d+);grid-column:(\d+)"/g)]
    const positions=coords(board(tiles,[],true))
    assert.equal(positions.length,size)
    const rendered=mask.split('/').map(row=>Array(row.length).fill('.'))
    positions.forEach(([,i,y,x],n)=>{
      assert.equal(Number(i),n)
      rendered[y-1][x-1]='X'
    })
    assert.equal(rendered.map(row=>row.join('')).join('/'),mask)
    assert.deepEqual(coords(board(Array(size).fill('?'),order.slice(0,2))).map(m=>m[0]),positions.map(m=>m[0]))
    assert.deepEqual(coords(board(tiles,order,true,true)).map(m=>m[0]),positions.map(m=>m[0]))
  }
})


function game(count=4){
  const players=Array.from({length:count},()=>({}))
  return {players,q:startRound(players,'low',1000)}
}
function submit(p,q,correct=true,delay=1000){
  const order=solution(q)
  const picks=correct?order:[order.at(-1)]
  for(const [n,value] of picks.entries()){
    assert.equal(answerStage(p,q,{id:q.id,value},q.answer+delay),n<picks.length-1?'tapped':'accepted')
  }
}
function turn(room,outcomes=[]){
  const {q,players}=room
  for(const [i,p] of players.entries()){
    if(!p.run.lives||outcomes[i]==='timeout')continue
    submit(p,q,outcomes[i]!==false,1000+i*100)
  }
  const at=players.some(p=>p.run.lives&&!p.entry)?q.end:q.answer+1300
  const wake=tickRound(room,at)
  assert.equal(q.closedAt,at)
  assert.equal(wake,q.until)
  assert.equal(tickRound(room,wake-1),wake)
  return tickRound(room,wake)
}

test('each tap reveals its own number and the first wrong one costs a life immediately',()=>{
  const room=game(2)
  const {players:[a,b],q}=room
  const order=solution(q),{tiles}=q.data
  const tap=(p,value)=>answerStage(p,q,{id:q.id,value},q.answer+500)
  assert.deepEqual(publicTaps(a,q),[])
  assert.equal(tap(a,order[0]),'tapped')
  assert.deepEqual(publicTaps(a,q),[[order[0],tiles[order[0]]]])
  assert.deepEqual(publicTaps(b,q),[])
  assert.equal(tap(a,order[0]),'stale')
  assert.equal(publicRun(a,q).lives,2)
  assert.equal(tap(a,order[2]),'accepted')
  assert.deepEqual(publicTaps(a,q),[order[0],order[2]].map(i=>[i,tiles[i]]))
  assert.equal(publicRun(a,q).lives,1)
  assert.equal(publicRun(a,q).verdict,'miss')
  assert.equal(tap(a,order[1]),'stale')
  // The other player keeps playing, and settling doesn't charge the life twice.
  assert.equal(tickRound(room,q.answer+600),q.end)
  submit(b,q)
  tickRound(room,q.answer+1000)
  assert.deepEqual([a,b].map(p=>publicRun(p,q).lives),[1,2])
  tickRound(room,q.until)
  assert.deepEqual(publicTaps(a,room.q),[])
})

test('host rules set the reveal, answer time and lives for the whole round',()=>{
  const rules={reveal:4,answer:5,lives:3}
  const players=[{},{}]
  const room={players,q:startRound(players,'low',1000,rules)}
  for(let i=0;i<30;i++){
    const {q}=room
    assert.equal(q.answer-q.watch,4000)
    assert.equal(q.end-q.answer,Math.max(2000,5000-q.sudden*1000))
    if(i<27&&i%3===0)assert.equal(players[0].run.lives,3)
    if(q.sudden)assert.equal(players[0].run.lives,1)
    turn(room,[i%3===2||q.sudden>0,true])
    if(i<27&&i%3===1)assert.equal(players[0].run.lives,1)
  }
  const single=[{},{}]
  const short={players:single,q:startRound(single,'box',0,{...defaultRules,lives:1})}
  assert.equal(tickRound(short,short.q.end),short.q.until)
  assert.ok(single.every(p=>p.run.lives===0))
})

test('rule changes keep other values and reject anything off the list',()=>{
  assert.equal(defaultRules.reveal,2)
  assert.deepEqual(changeRules(defaultRules,undefined),defaultRules)
  assert.deepEqual(changeRules(defaultRules,{reveal:5,extra:1}),{...defaultRules,reveal:5})
  for(const bad of [{reveal:0},{reveal:'2'},{answer:1e9},{lives:-1},{lives:[2]}])assert.equal(changeRules(defaultRules,bad),null)
})

test('a last-life miss lets the remaining players finish the stage',()=>{
  const room=game(2)
  turn(room,[false,true])
  const {players:[a,b],q}=room
  submit(a,q,false)
  assert.equal(publicRun(a,q).lives,0)
  assert.equal(tickRound(room,q.answer+1100),q.end)
  submit(b,q,true,1200)
  assert.equal(tickRound(room,q.answer+1200),q.until)
  assert.equal(q.last,true)
  assert.equal(roundResult(b,room.players,q).winner,true)
})

test('a shared question waits for every active phone and hides the grid until then',()=>{
  const room=game()
  const {players,q}=room
  assert.equal(publicQuestion(q,1000).data.tiles,undefined)
  const preview=tickRound(room,1000)
  assert.equal(preview,q.watch-200)
  assert.deepEqual(publicQuestion(q,preview).data.tiles,q.data.tiles)
  assert.equal(publicQuestion(q,q.answer).data.tiles,undefined)
  const msg={id:q.id,value:solution(q)[0]}
  assert.equal(answerStage(players[0],q,msg,q.answer-1),'invalid')
  for(const value of [-1,4,.5,'1',null,[0,1,2,3]])assert.equal(answerStage(players[0],q,{id:q.id,value},q.answer),'invalid')
  for(let i=0;i<3;i++){
    submit(players[i],q,i>0)
    assert.equal(tickRound(room,q.answer+1200),q.end)
    assert.equal(players[i].run.lives,2)
    assert.equal(players[i].run.verdict,null)
    assert.equal(answerStage(players[i],q,msg,q.answer+1201),'stale')
    assert.equal(room.q,q)
  }
  submit(players[3],q,true,1300)
  assert.equal(tickRound(room,q.answer+1300),q.until)
  assert.equal(q.closedAt,q.answer+1300)
  assert.deepEqual(players.map(p=>p.run.lives),[1,2,2,2])
  assert.deepEqual(publicQuestion(q,q.closedAt).data,q.data)
  tickRound(room,q.until)
  assert.equal(room.q.stage,2)
  assert.notDeepEqual(room.q.data.tiles,q.data.tiles)
  assert.equal(answerStage(players[0],room.q,msg,room.q.answer+100),'stale')
  assert.ok(players.every(p=>!p.entry&&!p.run.verdict))
})

test('timeout costs one life, spectators never block or revive, and a third-stage miss can still earn a refill',()=>{
  const room=game()
  const {players}=room
  const first=room.q
  turn(room,[false,'timeout',true,true])
  assert.equal(first.closedAt,first.end)
  assert.deepEqual(players.map(p=>p.run.lives),[1,1,2,2])
  assert.equal(answerStage(players[0],room.q,{id:room.q.id,value:solution(room.q)[0]},room.q.end),'invalid')
  turn(room,[false,true,true,true])
  assert.equal(players[0].run.outAt,2)
  assert.equal(room.q.stage,3)
  const q=room.q
  assert.equal(answerStage(players[0],q,{id:q.id,value:solution(q)[0]},q.answer+1),'stale')
  turn(room,[true,true,false,true])
  assert.ok(q.closedAt<q.end)
  assert.equal(room.q.data.size,5)
  assert.equal(room.q.stage,1)
  assert.deepEqual(players.map(p=>p.run.lives),[0,2,2,2])
  turn(room,[true,false,false,false])
  assert.equal(turn(room,[true,false,false,true]),null)
  assert.deepEqual(players.map(p=>roundResult(p,players,room.q).place),[4,2,2,1])
  assert.deepEqual(players.map(p=>roundResult(p,players,room.q).points),[250,750,750,1000])
  assert.equal(room.q.last,true)
})

test('27 regular stages, steady memorization and progressively shorter 12-tile sudden death',()=>{
  const room=game()
  for(let i=0;i<27;i++){
    const {q}=room
    assert.equal(q.turn,i)
    assert.equal(q.data.size,4+Math.floor(i/3))
    assert.equal(q.stage,i%3+1)
    assert.equal(q.sudden,0)
    assert.equal(q.answer-q.watch,2000)
    assert.equal(q.end-q.answer,10000)
    assert.equal(room.players[0].run.lives,i%3===0?2:1)
    assert.ok(turn(room,[i%3!==0,true,true,true]))
  }
  for(let i=1;i<=10;i++){
    const {q}=room
    assert.equal(q.data.size,12)
    assert.equal(q.sudden,i)
    assert.equal(q.answer-q.watch,2000)
    assert.equal(q.end-q.answer,Math.max(2000,10000-i*1000))
    assert.ok(room.players.every(p=>p.run.lives===1))
    if(i<10)turn(room)
  }
  assert.equal(turn(room,[false,true,false,'timeout']),null)
  assert.deepEqual(room.players.map(p=>p.run.lives),[0,1,0,0])
  assert.equal(roundResult(room.players[1],room.players,room.q).winner,true)
  assert.equal(answerLimit(100),2000)
})

test('last players eliminated together tie, new games reset all progress',()=>{
  const room=game(2)
  turn(room,[false,'timeout'])
  assert.equal(turn(room,['timeout',false]),null)
  assert.ok(room.players.every(p=>roundResult(p,room.players,room.q).place===1))
  assert.ok(room.players.every(p=>roundResult(p,room.players,room.q).points===0))
  room.q=startRound(room.players,'low',room.q.until)
  assert.ok(room.players.every(p=>p.run.lives===2&&p.run.survived===0&&!p.entry))
  assert.equal(room.q.stage,1)
  assert.equal(room.q.data.size,4)
})

test('one phone or practice plays until eliminated under the same rules',()=>{
  const room=game(1)
  let practice=beginRun()
  for(let i=0;i<28;i++){
    const q=questionFor('low',i)
    const entry=i%3===0?null:{value:solution(q),time:q.answer+500}
    const next=gradeStage(practice,q,entry)
    const wake=turn(room,[i%3===0?'timeout':true])
    practice=prepareStage(next,room.q)
    assert.equal(room.players[0].run.lives,practice.lives)
    assert.equal(practice.survived,Math.min(27,i+1))
    assert.equal(wake===null,i===27)
  }
  assert.equal(practice.lives,0)
})

test('removing a player ends a multiplayer round when only one remains',()=>{
  const room=game(2)
  room.players.pop()
  assert.equal(tickRound(room,room.q.watch),null)
})

for(const mode of ['head','box']){
  test(mode+' increases every three stages, refills survivors and reaches sudden death',()=>{
    const players=[{},{},{},{}]
    const room={players,q:startRound(players,mode,0)}
    let lastDuration
    for(let i=0;i<18;i++){
      const q=room.q,level=Math.min(4,Math.floor(i/3))
      assert.equal(q.level,level)
      assert.equal(q.stage,i<15?i%3+1:0)
      assert.equal(q.sudden,Math.max(0,i-14))
      assert.equal(q.end-q.answer,10000-Math.max(0,i-14)*1000)
      assert.deepEqual(publicQuestion(q,q.watch).data,q.data)
      assert.equal(publicQuestion(q,q.answer).data.boxes,undefined)
      assert.equal(publicQuestion(q,q.answer).data.waves,undefined)
      if(mode==='head'){
        assert.equal(q.data.waves.length,3+level)
        if(i&&i%3===0&&i<15)assert.ok(q.data.step<lastDuration)
        lastDuration=q.data.step
      }else{
        assert.ok(q.data.boxes.length>=4+2*level&&q.data.boxes.length<=7+2*level)
        if(i&&i%3===0&&i<15)assert.ok(q.answer-q.watch<lastDuration)
        lastDuration=q.answer-q.watch
      }
      if(i>=2)assert.equal(players[3].run.lives,0)
      if(i<15&&i%3===0)assert.equal(players[0].run.lives,2)
      if(i>=15)assert.deepEqual(players.map(p=>p.run.lives),[1,1,0,0])
      for(const [idx,p] of players.entries()){
        if(i===0&&idx===3)continue
        const miss=idx===3||idx===2&&(i===12||i===14)||idx===0&&(i<15&&i%3===1||i===17)
        const value=solution(q)+Number(miss)
        assert.equal(answerStage(p,q,{id:q.id,value},q.answer+600),p.run.lives?'accepted':'stale')
      }
      const at=i===0?q.end:q.answer+600
      if(!i)assert.equal(tickRound(room,q.end-1),q.end)
      assert.equal(tickRound(room,at),q.until)
      assert.equal(q.closedAt,at)
      assert.equal(tickRound(room,q.until)===null,i===17)
    }
    assert.deepEqual(players.map(p=>roundResult(p,players,room.q).place),[2,1,3,4])
  })
}
