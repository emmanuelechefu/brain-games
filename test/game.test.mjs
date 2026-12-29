import test from 'node:test'
import {grid,headWalkers,avatar} from '../public/art.mjs'
import {home} from '../public/views.mjs'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import WebSocket from '../vendor/ws/wrapper.mjs'
import { makeServer } from '../server.mjs'
import { version,release } from '../page.mjs'
import { sumAnswer } from '../public/race.mjs'
import { modes,maxPlayers,avatarNames,puzzle,solution,judge,validInput,lowSizes,wordLevels,defaultSettings,matchRounds } from '../public/game.mjs'

// Quick Math, Speed Read, Pattern Memory, Bible Verses and Colour Conflict have their own test files.
const levelled=modes.filter(m=>!['math','times','read','pattern','verse','colour'].includes(m))

test('puzzles at every difficulty have a usable, consistent solution',()=>{
  for(const mode of levelled) for(let level=0;level<(mode==='low'?lowSizes.length:5);level++) for(let n=0;n<150;n++){
    const q=puzzle(mode,level,1000),v=solution(q)
    const limit=mode==='word'?wordLevels[level].seconds*1000:10000
    assert.ok(q.watch>1000 && (mode==='word'?q.answer===q.watch:q.answer>q.watch))
    assert.equal(q.end-q.answer,limit)
    assert.ok((mode==='low'?v:[v]).every(n=>validInput(q,n)))
    assert.equal(judge(q,{time:q.answer,value:v}).points,1000)
    assert.equal(judge(q,{time:q.answer+limit/2,value:v}).points,850)
    assert.equal(judge(q,{time:q.end,value:v}).points,700)
    assert.equal(judge(q,null).points,0)
    if(mode==='low'){
      const sorted=v.map(i=>q.data.tiles[i])
      assert.ok(sorted.every((x,i)=>i===0||x>sorted[i-1]))
      assert.equal(judge(q,{time:q.answer,value:v.reverse()}).points,0)
      assert.ok(!validInput(q,v)&&!validInput(q,-1)&&!validInput(q,q.data.size))
    } else if(mode==='head'){
      let inside=q.data.initial
      const waves=q.data.waves
      assert.ok(waves.some(w=>w.enter)&&waves.some(w=>w.leave))
      for(const wave of waves) {
        assert.equal(!!(wave.enter&&wave.leave),level>=2)
        assert.ok(wave.leave<=inside)
        assert.ok(wave.enter+wave.leave>0)
        inside+=wave.enter-wave.leave
        assert.ok(inside>=0)
      }
      assert.equal(v,inside)
    } else if(mode==='word'){
      const {letters,size,words}=q.data
      assert.equal(size,wordLevels[level].size)
      assert.ok(words.includes(v)&&!words.includes(letters))
      assert.ok(words.every(w=>validInput(q,w)))
      assert.ok(!validInput(q,v+v[0])&&!validInput(q,v.slice(1))&&!validInput(q,'?'.repeat(size))&&!validInput(q,4)&&!validInput(q,[...v]))
    } else {
      assert.equal(new Set(q.data.boxes).size,v)
      assert.ok(q.data.boxes.every(i=>i>=0&&i<25))
      assert.ok(!validInput(q,-1)&&!validInput(q,1.1)&&!validInput(q,'4'))
    }
  }
})

test('four seats, independent host, private entries, resumption and replay',{timeout:22000},async t=>{
  const server=makeServer(),clients=[]
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{
    for(const client of clients) client.terminate()
    server.close()
  })
  const host='127.0.0.1:'+server.address().port
  async function peer(){
    const socket=new WebSocket('ws://'+host+'/play',{origin:'http://'+host})
    clients.push(socket)
    await once(socket,'open')
    const queue=[]
    socket.on('message',raw=>queue.push(JSON.parse(raw)))
    return {
      send(type,params={}){socket.send(JSON.stringify({type,version,...params}))},
      async get(filter){
        for(;;){
          const i=queue.findIndex(typeof filter==='string'?m=>m.type===filter:filter)
          if(i>=0)return queue.splice(i,1)[0]
          await once(socket,'message')
        }
      }
    }
  }
  const hostTab=await peer()
  hostTab.send('create')
  const {code}=await hostTab.get('seat')
  assert.match(code,/^\d{6}$/)
  const players=[],tokens=[]
  for(let i=0;i<4;i++){
    const p=await peer()
    p.send('join',{code,name:'Player '+i,avatar:i})
    players.push(p)
    tokens.push((await p.get('seat')).token)
  }
  const fifth=await peer()
  fifth.send('resume',{code,token:tokens[0]})
  assert.equal((await fifth.get('seat')).token,tokens[0])
  assert.ok(await players[0].get('left'))
  players[0]=fifth
  const state=await fifth.get('state')
  assert.equal(state.players.length,4)
  assert.ok(!JSON.stringify(state).includes(tokens[1]))
  players[1].send('start')
  players[1].send('settings',{modes:['head'],repeat:5})
  players[1].send('ping')
  await players[1].get('pong')
  hostTab.send('settings',{modes:['box'],repeat:1,rules:{reveal:99}})
  assert.match((await hostTab.get('error')).message,/listed/)
  hostTab.send('settings',{modes:['box'],repeat:1,order:'backwards'})
  assert.match((await hostTab.get('error')).message,/listed/)
  hostTab.send('settings',{modes:['box'],repeat:1,order:'random'})
  assert.equal((await hostTab.get(m=>m.settings?.order==='random')).settings.repeat,1)
  // Leaving the order out keeps the one already picked.
  hostTab.send('settings',{modes:['box'],repeat:1,rules:{answer:15}})
  hostTab.send('start')
  // The explanation page waits for the host, not for a timer or a player.
  const opening=await hostTab.get(m=>m.phase==='round')
  assert.deepEqual([opening.question.held,opening.question.data.boxes],[true,undefined])
  players[1].send('begin',{id:opening.question.id})
  hostTab.send('begin',{id:'another round'})
  players[1].send('answer',{id:opening.question.id,value:4})
  await new Promise(done=>setTimeout(done,1200))
  const asked=Date.now()
  hostTab.send('begin',{id:opening.question.id})
  const round=await hostTab.get(m=>m.question?.held===false)
  assert.ok(round.now>=asked)
  assert.ok(Math.abs(round.question.watch-round.now-3000)<50)
  assert.equal(round.total,1)
  assert.equal(round.question.mode,'box')
  assert.equal(round.settings.order,'random')
  assert.deepEqual(round.settings.rules,{reveal:2,answer:15,lives:2,stun:1,colourInput:'swipe'})
  assert.equal(round.question.end-round.question.answer,15000)
  assert.equal(round.question.data.boxes,undefined)
  const {id}=round.question
  players[2].send('answer',{id,value:4})
  assert.ok(await players[2].get('error'))
  const preview=await hostTab.get(m=>!!m.question?.data?.boxes)
  const q=preview.question
  await new Promise(done=>setTimeout(done,q.answer-Date.now()+70))
  const correct=solution(q)
  players[0].send('answer',{id,value:correct})
  players[0].send('answer',{id,value:correct+1})
  const hidden=await players[2].get(m=>m.players?.[0].locked)
  assert.equal(hidden.players[0].result,undefined)
  assert.equal(hidden.players[0].score,0)
  assert.equal(hidden.question.data.boxes,undefined)
  players[1].send('answer',{id,value:correct+1})
  await hostTab.get(m=>m.players?.[1]?.locked)
  assert.equal(hidden.players[0].answer,undefined)
  assert.equal(hidden.players[0].lives,2)
  players[2].send('answer',{id,value:correct})
  players[3].send('answer',{id,value:correct})
  const reveal=await hostTab.get(m=>m.question?.closedAt!=null)
  assert.deepEqual(reveal.players.map(p=>p.lives),[2,1,2,2])
  assert.equal(reveal.players[1].answer,correct+1)
  const second=await hostTab.get(m=>m.question?.turn===1)
  assert.equal(second.question.stage,2)
  hostTab.send('stop',{id:second.question.id})
  const result=await hostTab.get(m=>m.phase==='result')
  assert.equal(result.players[0].score,1000)
  assert.equal(result.players[1].lives,1)
  assert.equal(result.players[2].result.survived,1)
  hostTab.send('next',{id:second.question.id})
  const final=await hostTab.get(m=>m.phase==='final')
  assert.equal(final.players[0].wins,1)
  hostTab.send('lobby')
  const reset=await players[1].get(m=>m.phase==='lobby'&&m.players.length===4&&m.index===-1&&m.settings.repeat===1&&m.now>=final.now)
  assert.equal(reset.players[0].score,0)
})

test('ending a match early still shows everyone the final scores',{timeout:15000},async t=>{
  const server=makeServer(),clients=[]
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{
    for(const client of clients)client.terminate()
    server.close()
  })
  const address='127.0.0.1:'+server.address().port
  async function peer(){
    const socket=new WebSocket('ws://'+address+'/play',{origin:'http://'+address}),states=[]
    clients.push(socket)
    socket.on('message',data=>states.push(JSON.parse(data)))
    await once(socket,'open')
    return {send:(type,more={})=>socket.send(JSON.stringify({type,version,...more})),
      async get(test){
        for(;;){
          const i=states.findIndex(test)
          if(i>=0)return states.splice(0,i+1).at(-1)
          await once(socket,'message')
        }
      }}
  }
  const host=await peer()
  host.send('create')
  const {code}=await host.get(m=>m.type==='seat'),phones=[]
  for(const name of ['Ann','Bob']){
    const phone=await peer()
    phone.send('join',{code,name,avatar:0})
    await phone.get(m=>m.type==='seat')
    phones.push(phone)
  }
  const [ann,bob]=phones,held=index=>m=>m.phase==='round'&&m.index===index&&m.question.held
  const start=async()=>{host.send('start');return host.get(held(0))}
  host.send('settings',{modes:['math'],repeat:3})
  await host.get(m=>m.settings?.repeat===3)

  // Before anything has been played there are no scores to show.
  await start()
  host.send('end')
  assert.equal((await host.get(m=>m.phase!=='round')).phase,'lobby')

  // Only the host can end it, and a round being played counts as it stands.
  let q=(await start()).question
  host.send('begin',{id:q.id})
  q=(await ann.get(m=>m.question?.held===false&&m.question.data.sums)).question
  await new Promise(done=>setTimeout(done,q.answer-Date.now()+40))
  bob.send('end')
  for(let i=0;i<3;i++)ann.send('answer',{id:q.id,value:sumAnswer(q.data.sums[i])})
  bob.send('answer',{id:q.id,value:sumAnswer(q.data.sums[0])})
  const racing=await host.get(m=>m.players?.[0].done===3&&m.players[1].done===1)
  assert.equal(racing.phase,'round')
  host.send('end')
  for(const tab of [host,ann,bob]){
    const final=await tab.get(m=>m.phase==='final')
    assert.deepEqual([final.phase,final.total,final.planned,final.index],['final',1,3,1])
    assert.deepEqual(final.players.map(p=>[p.score,p.wins]),[[1000,1],[750,1]])
  }
  // Pressing it twice changes nothing, and playing again starts afresh.
  host.send('end')
  host.send('lobby')
  const lobby=await host.get(m=>m.phase==='lobby')
  assert.deepEqual([lobby.players[0].score,lobby.planned,lobby.total],[0,undefined,0])

  // A round that is only being explained doesn't count.
  q=(await start()).question
  host.send('begin',{id:q.id})
  await host.get(m=>m.question?.held===false)
  host.send('stop',{id:q.id})
  await host.get(m=>m.phase==='result')
  host.send('next',{id:q.id})
  await host.get(held(1))
  host.send('end')
  const early=await host.get(m=>m.phase==='final')
  assert.deepEqual([early.total,early.planned,early.players[0].result],[1,3,null])
})

test('a room seats 12 players with their own avatars and turns away the next one',{timeout:15000},async t=>{
  assert.equal(maxPlayers,12)
  assert.equal(new Set(avatarNames.map((_,i)=>avatar(i))).size,12)
  const server=makeServer(),clients=[]
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{
    for(const client of clients)client.terminate()
    server.close()
  })
  const host='127.0.0.1:'+server.address().port
  async function peer(first){
    const socket=new WebSocket('ws://'+host+'/play',{origin:'http://'+host})
    clients.push(socket)
    const seen=[]
    socket.on('message',raw=>seen.push(JSON.parse(raw)))
    await once(socket,'open')
    socket.send(JSON.stringify({version,...first}))
    return {socket,async get(filter){
      for(;;){
        const found=seen.find(filter)
        if(found)return found
        await once(socket,'message')
      }
    }}
  }
  const hostTab=await peer({type:'create'})
  const {code}=await hostTab.get(m=>m.type==='seat')
  for(let i=0;i<12;i++){
    const p=await peer({type:'join',code,name:'Player '+i,avatar:i})
    await p.get(m=>m.type==='seat')
  }
  const extra=await peer({type:'join',code,name:'Extra',avatar:0})
  assert.match((await extra.get(m=>m.type==='error')).message,/All 12 seats/)
  const lobby=await hostTab.get(m=>m.players?.length===12)
  assert.deepEqual(lobby.players.map(p=>p.avatar),Array.from({length:12},(_,i)=>i))
  assert.deepEqual(lobby.settings,defaultSettings)
  assert.deepEqual(defaultSettings,{modes,repeat:1,order:'fixed',rules:{reveal:2,answer:10,lives:2,stun:1,colourInput:'swipe'}})
  hostTab.socket.send(JSON.stringify({type:'start'}))
  const round=await hostTab.get(m=>m.phase==='round')
  assert.equal(round.players.filter(p=>p.lives===2).length,12)
})

test('open pages find out when the game has been updated',async t=>{
  const server=makeServer(),clients=[]
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{for(const client of clients)client.terminate();server.close()})
  const host='127.0.0.1:'+server.address().port
  async function ask(message){
    const socket=new WebSocket('ws://'+host+'/play',{origin:'http://'+host})
    clients.push(socket)
    await once(socket,'open')
    const reply=once(socket,'message')
    socket.send(JSON.stringify(message))
    return JSON.parse((await reply)[0])
  }
  // The page carries the same version as the server, and isn't kept in a cache.
  const page=await fetch('http://'+host+'/')
  assert.equal(page.headers.get('cache-control'),'no-store')
  assert.match(version,/^[0-9a-f]{12}$/)
  const html=await page.text()
  assert.ok(html.includes(`<meta name="version" content="${version}">`))
  // The main menu shows the number from package.json, then the start of that version.
  assert.match(release,/^\d+\.\d+\.\d+$/)
  assert.ok(html.includes(`<meta name="release" content="${release}">`))
  assert.ok(html.includes('<meta name="matches" content="on">'))
  assert.ok(home(release,version).includes(`Version ${release} · ${version.slice(0,4)}<`))
  const {code}=await ask({type:'create',version})
  // An older page is given its seat along with the new version, and reloads into it.
  const seat=await ask({type:'join',code,name:'Ana',avatar:0,version:'older'})
  assert.deepEqual([seat.type,seat.version],['seat',version])
  assert.equal((await ask({type:'resume',code,token:seat.token,version})).type,'seat')
  // Pages from before there were versions are asked to refresh, and take no seat.
  for(const message of [{type:'join',code,name:'Ben',avatar:0},{type:'create'}]){
    const reply=await ask(message)
    assert.deepEqual([reply.type,/Refresh/.test(reply.message)],['error',true])
  }
  assert.equal((await ask({type:'resume',code,token:seat.token})).type,'left')
  assert.equal((await ask({type:'join',code,name:'Ben',avatar:0,version})).type,'seat')
})

test('a random match shuffles the games but plays each one equally, never twice in a row',()=>{
  assert.deepEqual(matchRounds(defaultSettings),modes)
  assert.deepEqual(matchRounds({...defaultSettings,repeat:3}),[...modes,...modes,...modes])
  assert.deepEqual(matchRounds({modes:['box'],repeat:3,order:'random'}),['box','box','box'])
  const openers=new Set(),orders=new Set()
  for(let i=0;i<600;i++){
    const chosen=i%3?modes:modes.slice(0,2),rounds=matchRounds({modes:chosen,repeat:5,order:'random'})
    assert.equal(rounds.length,chosen.length*5)
    // Every game comes up once before any comes up again.
    for(let n=0;n<rounds.length;n+=chosen.length)assert.equal(new Set(rounds.slice(n,n+chosen.length)).size,chosen.length)
    assert.ok(rounds.every((mode,n)=>mode!==rounds[n+1]))
    if(chosen===modes){openers.add(rounds[0]);orders.add(rounds.slice(0,modes.length).join())}
  }
  assert.equal(openers.size,modes.length)
  assert.ok(orders.size>300)
  // The settings themselves stay as the host picked them.
  assert.equal(modes[0],'low')
})

test('Box Count draws shared edges only once and leaves every lid unobstructed',()=>{
  const all=Array.from({length:25},(_,i)=>i)
  // Both reported layouts, the limiting cases, and every pair of cells.
  const layouts=[[],all,[0,1,12,8,14,23,24],[6,10,7,4,8,12,18,23,24]]
  for(const i of all)for(const j of all)if(i<j)layouts.push([i,j])
  for(const cells of layouts){
    const svg=grid(cells,true)
    assert.equal((svg.match(/<text /g)||[]).length,cells.length)
    const lines=new Set()
    for(const [,line] of svg.matchAll(/<path stroke[^>]* d="([^"]*)"/g)){
      for(const [key,...coords] of line.matchAll(/M(\d+),(\d+)L(\d+),(\d+)/g)){
        const [x,y,u,v]=coords.map(Number)
        assert.equal(lines.has(key),false)
        lines.add(key)
        assert.ok((u-x===27&&Math.abs(v-y)===14)||(x===u&&v-y===28))
        assert.equal((y-40)%14===0,true)
      }
    }
    if(!cells.length)assert.equal(lines.size,60)
    if(cells.length===25)assert.equal(lines.size,81)
    for(const cell of cells){
      const col=cell%5,row=Math.floor(cell/5)
      const x=150+27*(col-row),y=12+14*(col+row)
      assert.ok(!lines.has(`M${x},${y}L${x},${y+28}`))
      for(const dx of [-27,27]){
        const left=Math.min(x,x+dx),right=left+27
        for(const dy of [0,28]){
          assert.ok(lines.has(dx<0?`M${left},${y+14}L${right},${y+dy}`:`M${left},${y+dy}L${right},${y+14}`))
        }
      }
    }
  }
})

test('Head Count traffic crosses both sides continuously and disappears beyond the frame',()=>{
  for(const right of [true,false])for(let enter=0;enter<=3;enter++)for(let leave=0;leave<=3;leave++){
    const wave={enter,leave,right}
    const middle=headWalkers(wave,.5)
    assert.equal(middle.filter(p=>p.entering).length,enter)
    assert.equal(middle.filter(p=>!p.entering).length,leave)
    assert.ok(middle.every(p=>p.x>18&&p.x<402&&Math.abs(p.x-210)>87))
    const paths=new Map()
    for(let frame=0;frame<=1000;frame++){
      for(const p of headWalkers(wave,frame/1000)){
        const key=String(p.entering)+p.i
        assert.equal(p.x>210,p.entering===right)
        const last=paths.get(key)
        if(last)assert.ok((p.x-last.x)*p.direction>0)
        else assert.ok(Math.abs(p.x-210)>(p.entering?240:34))
        paths.set(key,p)
      }
    }
    assert.equal(paths.size,enter+leave)
    for(const p of paths.values()){
      const d=Math.abs(p.x-210)
      assert.ok(p.entering?d<36:d>240)
    }
    assert.equal(headWalkers(wave,1).length,0)
  }
})
