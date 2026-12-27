import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startRound,answerStage,tickRound,publicQuestion,publicRun,publicTaps,roundResult} from '../low-round.mjs'
import {lowSizes,lowLayouts,solution,puzzle,beginRun,gradeStage,prepareStage,questionFor,endlessQuestion,stageBreak,nextStageText,levelCount,modes,wordLevels,isWord,speedRound,stagesPerLevel,refillLevels,refillsAt,refills,regularStages,answerLimit,defaultRules,changeRules} from '../public/game.mjs'
import {wordLists,drawWord} from '../public/words.mjs'
import {board,about,levels,practiceSettings,settings,stageLabel,tally} from '../public/views.mjs'

// Quick Math, Speed Read, Pattern Memory and Bible Verses have their own test files.
const levelled=modes.filter(m=>!['math','read','pattern','verse'].includes(m))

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
  // Misses on turns 0 and 3 leave one life, until the refill after five levels.
  for(let i=0;i<22;i++){
    const {q}=room
    assert.equal(q.answer-q.watch,4000)
    assert.equal(q.end-q.answer,Math.max(2000,5000-q.sudden*1000))
    assert.equal(players[0].run.lives,q.sudden?1:i===0||i>=10?3:i<4?2:1)
    turn(room,[i!==0&&i!==3,true])
  }
  const single=[{},{}]
  const short={players:single,q:startRound(single,'box',0,{...defaultRules,lives:1})}
  assert.equal(tickRound(short,short.q.end),short.q.until)
  assert.ok(single.every(p=>p.run.lives===0))
})

test('rule changes keep other values and reject anything off the list',()=>{
  assert.equal(defaultRules.reveal,2)
  assert.deepEqual(changeRules(defaultRules,undefined),defaultRules)
  // Rules saved before the stun existed pick up its default.
  assert.deepEqual(changeRules(defaultRules,{reveal:3,answer:15,lives:1}),{reveal:3,answer:15,lives:1,stun:1})
  assert.deepEqual(changeRules(defaultRules,{reveal:5,extra:1}),{...defaultRules,reveal:5})
  for(const bad of [{reveal:0},{reveal:'2'},{answer:1e9},{lives:-1},{lives:[2]},{stun:0},{stun:60}])assert.equal(changeRules(defaultRules,bad),null)
})

test('points spread over every place in rooms of up to 12',()=>{
  const points=count=>{
    const q={mode:'low',competitive:true}
    const players=Array.from({length:count},(_,i)=>({run:{lives:i?0:1,survived:20-i,cleared:1}}))
    return players.map(p=>roundResult(p,players,q).points)
  }
  assert.deepEqual(points(2),[1000,750])
  assert.deepEqual(points(4),[1000,750,500,250])
  assert.deepEqual(points(12),[1000,920,830,750,670,580,500,420,330,250,170,80])
})

test('12 players share one stage and all lock in before it closes',()=>{
  const room=game(12)
  turn(room,Array.from({length:12},(_,i)=>i%2===0))
  assert.deepEqual(room.players.map(p=>p.run.lives),Array.from({length:12},(_,i)=>i%2===0?2:1))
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
  assert.equal(q.last,false)
  assert.equal(roundResult(b,room.players,q).winner,true)
})

test('the last player standing keeps going until they are out too',()=>{
  const room=game(2)
  turn(room,[false,true])
  assert.ok(turn(room,[false,true]))
  const {players:[a,b]}=room
  assert.deepEqual([a,b].map(p=>p.run.lives),[0,2])
  // Alone, they still move up a level and lose a life per miss. New levels don't give any back.
  assert.equal(room.q.data.size,5)
  assert.ok(turn(room,[true,false]))
  assert.deepEqual([a,b].map(p=>p.run.lives),[0,1])
  assert.ok(turn(room,[true,true]))
  assert.equal(room.q.data.size,6)
  assert.deepEqual([a,b].map(p=>p.run.lives),[0,1])
  assert.equal(room.q.last,undefined)
  assert.equal(turn(room,[true,'timeout']),null)
  assert.equal(room.q.last,true)
  assert.deepEqual([a,b].map(p=>p.run.lives),[0,0])
  assert.deepEqual([a,b].map(p=>roundResult(p,room.players,room.q)).map(r=>[r.place,r.survived,r.points]),[[2,1,750],[1,4,1000]])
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

test('timeout costs one life, spectators never block or revive, and lives carry over to the next level',()=>{
  const room=game()
  const {players}=room
  const first=room.q
  turn(room,[false,'timeout',true,true])
  assert.equal(first.closedAt,first.end)
  assert.deepEqual(players.map(p=>p.run.lives),[1,1,2,2])
  assert.equal(room.q.stage,2)
  assert.equal(answerStage(players[0],room.q,{id:room.q.id,value:solution(room.q)[0]},room.q.end),'invalid')
  turn(room,[false,true,true,true])
  assert.equal(players[0].run.outAt,2)
  assert.deepEqual([room.q.data.size,room.q.stage],[5,1])
  assert.deepEqual(players.map(p=>p.run.lives),[0,1,2,2])
  const q=room.q
  assert.equal(answerStage(players[0],q,{id:q.id,value:solution(q)[0]},q.answer+1),'stale')
  turn(room,[true,true,false,true])
  assert.ok(q.closedAt<q.end)
  assert.deepEqual(players.map(p=>p.run.lives),[0,1,1,2])
  assert.ok(turn(room,[true,false,false,false]))
  assert.deepEqual([room.q.data.size,room.q.stage],[6,1])
  assert.deepEqual(players.map(p=>p.run.lives),[0,0,0,1])
  assert.equal(turn(room,[true,true,true,false]),null)
  assert.deepEqual(players.map(p=>roundResult(p,players,room.q).place),[4,2,2,1])
  assert.deepEqual(players.map(p=>roundResult(p,players,room.q).points),[250,750,750,1000])
  assert.equal(room.q.last,true)
})

test('levels have two stages, and lives only come back after every five levels',()=>{
  assert.deepEqual([stagesPerLevel,refillLevels],[2,5])
  assert.deepEqual(Array.from({length:12},(_,level)=>level).filter(refillsAt),[5,10])
  // Games with five levels reach sudden death before a refill.
  const refillTurns={low:[10],read:[10],pattern:[10,20,30]}
  assert.deepEqual(modes.filter(refills),Object.keys(refillTurns))
  assert.deepEqual(modes.map(levelCount),[9,5,5,5,1,10,20,5])
  for(const mode of modes.filter(m=>m!=='math')){
    assert.equal(regularStages(mode),levelCount(mode)*2)
    for(let turn=0;turn<regularStages(mode)+3;turn++){
      const q=questionFor(mode,turn),level=Math.floor(turn/2)
      assert.equal(q.level,Math.min(levelCount(mode)-1,level))
      assert.equal(q.sudden,Math.max(0,turn-regularStages(mode)+1))
      const kept=prepareStage({...beginRun(),lives:1},q).lives
      const refill=!!refillTurns[mode]?.includes(turn)
      assert.equal(kept,refill?2:1,mode+' turn '+turn)
      assert.equal(prepareStage({...beginRun(),lives:0},q).lives,0)
      if(turn)assert.equal(/Back to 2 lives/.test(nextStageText(questionFor(mode,turn-1))),refill)
    }
  }
  assert.ok(about('low').includes('your lives refill after five sizes'))
  assert.ok(about('read').includes('your lives refill after five levels'))
  assert.ok(about('pattern').includes('your lives refill every five levels. After 20 levels, sudden death'))
  assert.ok(settings({settings:{modes,repeat:3,rules:defaultRules}}).includes('every five levels in Low to High, Speed Read and Pattern Memory.'))
  for(const mode of ['head','box','word','verse'])assert.ok(about(mode).includes('lives don’t refill'),mode)
  for(const mode of modes)assert.ok(!/three stages/.test(about(mode)))
})

test('18 regular stages, steady memorization and progressively shorter 12-tile sudden death',()=>{
  const room=game()
  // The first player misses at the start, and again right after the refill.
  for(let i=0;i<18;i++){
    const {q}=room
    assert.equal(q.turn,i)
    assert.equal(q.data.size,4+Math.floor(i/2))
    assert.equal(q.stage,i%2+1)
    assert.equal(q.sudden,0)
    assert.equal(q.answer-q.watch,2000)
    assert.equal(q.end-q.answer,10000)
    assert.deepEqual(room.players.map(p=>p.run.lives),[i===0||i===10?2:1,2,2,2])
    assert.ok(turn(room,[i!==0&&i!==10,true,true,true]))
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
  assert.ok(turn(room,[false,true,false,'timeout']))
  assert.deepEqual(room.players.map(p=>p.run.lives),[0,1,0,0])
  assert.equal(turn(room,[true,false]),null)
  assert.deepEqual(room.players.map(p=>p.run.lives),[0,0,0,0])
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
  // One miss at the start, one after the refill, and one in sudden death.
  for(let i=0;i<19;i++){
    const q=questionFor('low',i),miss=[0,10,18].includes(i)
    const entry=miss?null:{value:solution(q),time:q.answer+500}
    const next=gradeStage(practice,q,entry)
    const wake=turn(room,[miss?'timeout':true])
    practice=prepareStage(next,room.q)
    assert.equal(room.players[0].run.lives,practice.lives)
    assert.equal(practice.survived,Math.min(18,i+1))
    assert.equal(wake===null,i===18)
  }
  assert.equal(practice.lives,0)
})

test('endless practice repeats the chosen level and misses never cost a life',()=>{
  for(const mode of levelled)for(let level=0;level<levelCount(mode);level++){
    let q=null,run=beginRun(),right=0
    const breaks=new Set()
    // Run well past the point where a survival run reaches sudden death.
    for(let i=0;i<40;i++){
      const next=endlessQuestion(mode,level,i*60000,q)
      if(q)assert.notDeepEqual(next.data,q.data)
      q=next
      assert.deepEqual([q.mode,q.level,q.turn,q.stage,q.sudden],[mode,level,i,0,0])
      assert.deepEqual(q.rules,defaultRules)
      assert.equal(q.end-q.answer,mode==='word'?wordLevels[level].seconds*1000:10000)
      if(mode==='low')assert.equal(q.data.size,lowSizes[level])
      assert.equal(stageLabel(q),'Puzzle '+(i+1))
      const correct=i%3===0
      const wrong=mode==='low'?[solution(q).at(-1)]:mode==='word'?q.data.letters:solution(q)+1
      const entry=i%3===2?null:{value:correct?solution(q):wrong,time:q.answer+500}
      run=gradeStage(run,q,entry)
      right+=Number(correct)
      assert.equal(run.verdict,correct?'clear':entry?'miss':'timeout')
      assert.deepEqual([run.lives,run.survived,run.cleared,run.outAt],[2,i+1,right,null])
      assert.ok(tally(run).includes(right+' of '+(i+1)+' correct'))
      breaks.add(stageBreak(q,!run.lives))
      assert.equal(nextStageText(q),'Next puzzle coming up')
      run=prepareStage(run,q)
      assert.equal(run.verdict,null)
    }
    assert.equal(breaks.size,1)
  }
})

test('solo practice settings offer the host options and apply to both kinds of practice',()=>{
  const rules={reveal:4,answer:5,lives:3,stun:.5}
  const options=html=>[...html.matchAll(/type="radio" name="(\w+)" value="([\d.]+)" (checked)?/g)].map(m=>m.slice(1).join(' ')).filter(s=>!s.startsWith('repeat'))
  const form=order=>settings({settings:{modes,repeat:3,order,rules}})
  for(const order of ['fixed','random'])assert.deepEqual([...form(order).matchAll(/name="order" value="(\w+)" checked><span>([^<]+)</g)].map(m=>m.slice(1)),[order==='fixed'?['fixed','In order']:['random','Random']])
  assert.ok(!practiceSettings('low',rules).includes('Game order'))
  const host=options(settings({settings:{modes,repeat:3,rules}}))
  assert.equal(host.length,16)
  assert.deepEqual(host.filter(s=>s.endsWith('checked')),['reveal 4 checked','answer 5 checked','lives 3 checked','stun 0.5 checked'])
  assert.deepEqual(options(practiceSettings('low',rules)),host.filter(s=>!s.startsWith('stun')))
  assert.deepEqual(options(practiceSettings('math',rules)),['stun 0.5 checked','stun 1 ','stun 2 ','stun 3 '])
  assert.ok(about('math',rules).includes('<span>0.5s stun</span>'))
  for(const mode of ['head','box','read','pattern'])assert.deepEqual(options(practiceSettings(mode,rules)),host.filter(s=>/^(answer|lives)/.test(s)))
  for(const form of [settings({settings:{modes,repeat:3,rules}}),...modes.map(m=>practiceSettings(m,rules))]){
    assert.match(form,/<button class="btn primary">Save settings<\/button>\s*<button type="button" class="plain" data-do="defaults">/)
  }
  assert.ok(about('low',rules).includes('4s reveal · 5s to answer · 3 lives'))
  assert.ok(about('box',rules).includes('>5s to answer · 3 lives'))
  // Word Scramble has fixed countdowns, so only the lives apply.
  assert.deepEqual(options(practiceSettings('word',rules)),host.filter(s=>s.startsWith('lives')))
  assert.ok(about('word',rules).includes('<span>3 lives</span>'))

  let q=endlessQuestion('low',2,0,null,rules)
  for(let i=0;i<5;i++){
    assert.deepEqual([q.answer-q.watch,q.end-q.answer],[4000,5000])
    q=endlessQuestion('low',2,q.end,q)
  }
  let run=beginRun(rules)
  q=questionFor('low',0,0,null,rules)
  for(let lives=2;lives>=0;lives--){
    assert.deepEqual([q.answer-q.watch,q.end-q.answer],[4000,5000])
    run=gradeStage(run,q,null)
    assert.equal(run.lives,lives)
    if(lives){q=questionFor('low',q.turn+1,q.end,q);run=prepareStage(run,q)}
  }
})

test('every level of every game can be picked for endless practice',()=>{
  for(const mode of levelled){
    const picks=[...levels(mode).matchAll(/data-do="endless:(\w+):(\d+)"[^>]*>(\d+)</g)]
    assert.deepEqual(picks.map(m=>m[1]),Array(levelCount(mode)).fill(mode))
    assert.deepEqual(picks.map(m=>+m[2]),picks.map((_,i)=>i))
    assert.deepEqual(picks.map(m=>+m[3]),mode==='low'?lowSizes:[1,2,3,4,5])
    for(const act of ['practice','endless'])assert.ok(about(mode).includes(`data-do="${act}:${mode}"`))
  }
})

test('removing a player ends the round only when nobody left is still in',()=>{
  const room=game(2)
  room.players.pop()
  assert.equal(tickRound(room,room.q.watch),room.q.end)
  const other=game(2)
  turn(other,[false,true])
  turn(other,[false,true])
  other.players.pop()
  assert.equal(tickRound(other,other.q.watch),null)
})

for(const mode of ['head','box']){
  test(mode+' increases every two stages, keeps lives between levels and reaches sudden death',()=>{
    const players=[{},{},{},{}]
    const room={players,q:startRound(players,mode,0)}
    let lastDuration
    for(let i=0;i<14;i++){
      const q=room.q,level=Math.min(4,Math.floor(i/2))
      assert.equal(q.level,level)
      assert.equal(q.stage,i<10?i%2+1:0)
      assert.equal(q.sudden,Math.max(0,i-9))
      assert.equal(q.end-q.answer,10000-Math.max(0,i-9)*1000)
      assert.deepEqual(publicQuestion(q,q.watch).data,q.data)
      assert.equal(publicQuestion(q,q.answer).data.boxes,undefined)
      assert.equal(publicQuestion(q,q.answer).data.waves,undefined)
      if(mode==='head'){
        assert.equal(q.data.waves.length,3+level)
        if(i&&i%2===0&&i<10)assert.ok(q.data.step<lastDuration)
        lastDuration=q.data.step
      }else{
        assert.ok(q.data.boxes.length>=4+2*level&&q.data.boxes.length<=7+2*level)
        if(i&&i%2===0&&i<10)assert.ok(q.answer-q.watch<lastDuration)
        lastDuration=q.answer-q.watch
      }
      if(i>=2)assert.equal(players[3].run.lives,0)
      if(i<10)assert.equal(players[0].run.lives,i<2?2:1)
      if(i>=10)assert.deepEqual(players.map(p=>p.run.lives),[i<13?1:0,1,0,0])
      for(const [idx,p] of players.entries()){
        if(i===0&&idx===3)continue
        const miss=idx===3||idx===2&&(i===7||i===9)||idx===0&&(i===1||i===12)||idx===1&&i===13
        const value=solution(q)+Number(miss)
        assert.equal(answerStage(p,q,{id:q.id,value},q.answer+600),p.run.lives?'accepted':'stale')
      }
      const at=i===0?q.end:q.answer+600
      if(!i)assert.equal(tickRound(room,q.end-1),q.end)
      assert.equal(tickRound(room,at),q.until)
      assert.equal(q.closedAt,at)
      assert.equal(tickRound(room,q.until)===null,i===13)
    }
    assert.deepEqual(players.map(p=>roundResult(p,players,room.q).place),[2,1,3,4])
  })
}

test('word lists hold unique everyday words with every accepted anagram',()=>{
  const key=w=>[...w].sort().join('')
  assert.deepEqual(Object.keys(wordLists),['3','4','5','6'])
  for(const [size,groups] of Object.entries(wordLists)){
    assert.ok(groups.length>=120)
    assert.equal(new Set(groups.map(g=>key(g[0]))).size,groups.length)
    for(const group of groups){
      assert.equal(new Set(group).size,group.length)
      for(const w of group)assert.ok(w.length===+size&&/^[a-z]+$/.test(w)&&key(w)===key(group[0]),w)
    }
    // No word comes back until every other one has been dealt.
    const count=groups.length
    const dealt=Array.from({length:count*3},()=>drawWord(size)[0])
    dealt.forEach((w,i)=>assert.notEqual(w,dealt[i+1]))
    assert.equal(new Set(dealt).size,count)
  }
})

const wordRoom=(count,turn=0,rules=defaultRules,lives=[])=>{
  const players=Array.from({length:count},()=>({}))
  const room={players,q:startRound(players,'word',0,rules)}
  if(turn)room.q={...questionFor('word',turn,0,room.q),id:'test',competitive:room.q.competitive}
  lives.forEach((n,i)=>players[i].run.lives=n)
  return room
}
const guess=(p,q,value,delay)=>answerStage(p,q,{id:q.id,value},q.answer+delay)
// Times are in milliseconds, or null for a player who runs out of time.
function race(room,times){
  const {q,players}=room
  for(const [i,ms] of times.entries())if(ms!=null)assert.equal(guess(players[i],q,q.data.words[0],ms),'accepted')
  assert.equal(tickRound(room,q.end),q.until)
  return players.map(p=>p.run.lives)
}

test('word scramble shows the letters but not the word, and wrong guesses only cost time',()=>{
  const room=wordRoom(2),{q,players:[a,b]}=room
  assert.deepEqual(publicQuestion(q,q.watch-201).data,{size:3})
  for(const now of [q.watch-200,q.answer,q.end-1])assert.deepEqual(publicQuestion(q,now).data,{letters:q.data.letters,size:3})
  assert.equal(guess(a,q,q.data.words[0],-1),'invalid')
  assert.equal(guess(a,q,'zzz',10),'invalid')
  assert.ok(!isWord(q,q.data.letters))
  for(let i=1;i<=3;i++){
    assert.equal(guess(a,q,q.data.letters,i*100),'tapped')
    assert.equal(publicTaps(a,q).length,i)
    assert.deepEqual(publicTaps(b,q),[])
  }
  assert.equal(a.entry,null)
  assert.equal(guess(a,q,q.data.words.at(-1),500),'accepted')
  assert.equal(guess(a,q,q.data.words[0],600),'stale')
  assert.equal(tickRound(room,q.answer+700),q.end)
  assert.equal(tickRound(room,q.end),q.until)
  assert.deepEqual([a,b].map(p=>[p.run.lives,p.run.verdict]),[[2,'clear'],[1,'timeout']])
  assert.deepEqual(publicQuestion(q,q.closedAt).data,q.data)
  tickRound(room,q.until)
  assert.deepEqual(publicTaps(a,room.q),[])
})

test('word scramble follows its own countdowns whatever the time to answer',()=>{
  for(const answer of [5,20]){
    const seen=[]
    for(let turn=0;turn<12;turn++){
      const q=questionFor('word',turn,0,null,{...defaultRules,answer})
      seen.push([q.data.size,(q.end-q.answer)/1000].join(' '))
      assert.equal(q.sudden,Math.max(0,turn-9))
    }
    assert.deepEqual(seen.filter((s,i)=>i%2===0),['3 8','4 6','5 5','6 3','6 2','6 2'])
    assert.ok(seen.every((s,i)=>s===seen[i-i%2]))
  }
  const level2=questionFor('word',3)
  assert.match(nextStageText({...level2,competitive:true}),/^Level 3 next · 5 letters in 5s · Speed round: fastest wins back a life, slowest loses one$/)
  assert.match(nextStageText({...level2,rules:{...defaultRules,lives:1},competitive:true}),/Speed round: slowest loses a life$/)
  assert.equal(nextStageText({...level2,competitive:true},1),'Level 3 next · 5 letters in 5s')
  assert.equal(nextStageText(level2),'Level 3 next · 5 letters in 5s')
})

test('level 3 of a word scramble match wins the fastest player back a life and costs the slowest',()=>{
  const three={...defaultRules,lives:3},twos=Array(6).fill(2)
  // Up to four players, one is slowest. Running out of time counts as slowest.
  assert.deepEqual(race(wordRoom(2,4,three,[2,2]),[900,400]),[1,3])
  assert.deepEqual(race(wordRoom(4,5,three,[2,2,2,2]),[900,400,2000,1500]),[2,3,1,2])
  assert.deepEqual(race(wordRoom(4,5,three,[2,2,2,2]),[900,400,null,1500]),[2,3,1,2])
  assert.deepEqual(race(wordRoom(4,4,three,[2,2,2,2]),[null,400,null,1500]),[1,3,1,2])
  // With five or more, two are.
  assert.deepEqual(race(wordRoom(5,4,three,twos.slice(1)),[900,400,2000,1500,3000]),[2,3,1,2,1])
  assert.deepEqual(race(wordRoom(5,4,three,twos.slice(1)),[900,400,2000,1500,null]),[2,3,1,2,1])
  assert.deepEqual(race(wordRoom(6,4,three,twos),[900,400,null,1500,null,3000]),[2,3,1,2,1,2])
  assert.deepEqual(race(wordRoom(5,4),[null,null,null,null,null]),[1,1,1,1,1])
  // The rule belongs to that level, and to matches.
  for(const turn of [0,3,6,9,10])assert.deepEqual(race(wordRoom(5,turn,three,twos.slice(1)),[900,400,2000,1500,2000].map(ms=>ms/2)),[2,2,2,2,2])
  assert.deepEqual(race(wordRoom(1,4),[4000]),[2])
  assert.equal(speedRound(endlessQuestion('word',2)),false)

  // Being fastest never takes anyone above the lives they started with.
  for(const lives of [1,2,3]){
    const room=wordRoom(3,4,{...defaultRules,lives})
    for(let i=0;i<stagesPerLevel;i++){
      assert.equal(race(room,[400,900,room.players[2].run.lives?2000:null])[0],lives)
      assert.deepEqual([room.players[0].run.verdict,room.players[0].run.gained],['fast',false])
      if(tickRound(room,room.q.until)===null||room.players.filter(p=>p.run.lives).length<3)break
    }
  }

  const room=wordRoom(5,4)
  assert.deepEqual(race(room,[900,400,2000,1500,3000]),[2,2,1,2,1])
  assert.deepEqual(room.players.map(p=>p.run.verdict),['clear','fast','slow','clear','slow'])
  tickRound(room,room.q.until)
  assert.deepEqual(race(room,[900,1200,400,1500,3000]),[2,2,2,1,0])
  assert.deepEqual(room.players.map(p=>p.run.gained),[false,false,true,false,false])
  // Nobody gets lives back for reaching level 4.
  tickRound(room,room.q.until)
  assert.deepEqual([room.q.level,room.q.stage],[3,1])
  assert.deepEqual(room.players.map(p=>p.run.lives),[2,2,2,1,0])
  // Five started here but four are left, so only one is slowest.
  assert.deepEqual(race(wordRoom(5,5,defaultRules,[2,2,2,2,0]),[900,1200,1500,400]),[2,2,1,2,0])

  const alone=wordRoom(2,4)
  alone.players[0].run.lives=0
  assert.deepEqual(race(alone,[null,4000]),[0,2])
})
