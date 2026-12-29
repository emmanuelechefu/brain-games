import test from 'node:test'
import assert from 'node:assert/strict'
import {podium,final,waiting,lineupRow,endText} from '../public/views.mjs'
import {defaultSettings,games,modes} from '../public/game.mjs'

const players=scores=>scores.map((score,i)=>({
  id:String(i),name:'Player <'+i+'>',avatar:i%6,score,online:true,wins:0,result:{survived:1}
}))
const ranks=group=>Array.from(podium(group).matchAll(/class="podium-step rank-(\d)"/g),m=>Number(m[1]))

test('podium positions agree with competition ranks, including ties',()=>{
  assert.deepEqual(ranks(players([5,3,7,1])),[1,2,3])
  assert.deepEqual(ranks(players([5,5,3,2])),[1,3])
  assert.deepEqual(ranks(players([7,3,3,2])),[1,2])
  assert.deepEqual(ranks(players([2])),[1])
  assert.deepEqual(ranks(players([0,0])),[])
  const tied=players(Array(12).fill(10))
  const html=final({players:tied,me:'host',total:2})
  assert.match(html,/12 tied/)
  assert.equal((html.match(/class="score-row/g)||[]).length,12)
  assert.doesNotMatch(html,/Player </)
  assert.match(html,/Player &lt;11&gt;/)
})

test('a match ended early says how many rounds were played',()=>{
  const group=players([1750,1000,500]).map(p=>({...p,wins:2,result:null}))
  const html=final({players:group,me:'host',total:2,planned:10})
  assert.match(html,/Ended early · 2 of 10 rounds/)
  assert.match(html,/Scored in 2 \/ 2 rounds/)
  assert.deepEqual(ranks(group),[1,2,3])
  assert.doesNotMatch(final({players:group,me:'host',total:10}),/Ended early/)
  // The host is told what will happen to the round on screen.
  assert.match(endText({phase:'round',index:0,question:{held:true}}),/back to the lobby/)
  assert.match(endText({phase:'round',index:3,question:{held:true}}),/won’t count/)
  assert.match(endText({phase:'round',index:0,question:{held:false}}),/counts as it stands.*final scores/)
  assert.equal(endText({phase:'result',index:0,question:{}}),'Everyone will see the final scores so far.')
})

test('the host lobby lists the games as named pictures, so Start stays on screen',()=>{
  const row=lineupRow(modes)
  for(const mode of modes)assert.ok(row.includes(`class="${mode}" role="img" aria-label="${games[mode].name}" title="${games[mode].name}"`))
  // The names are there for screen readers and on hover, not as text that takes up space.
  assert.equal(row.replace(/<[^>]+>/g,'').replace(/[\sA-Z0-9+=−×–?]/g,''),'')
})

test('waiting room marks arrivals, offline players and random round counts',()=>{
  const group=players([0,0,0])
  group[2].online=false
  const html=waiting({players:group,me:'0',code:'123456',settings:{...defaultSettings,modes:['math','low'],order:'random',repeat:3}},['1'])
  assert.equal((html.match(/online joined/g)||[]).length,1)
  assert.match(html,/Offline/)
  assert.match(html,/Random order · 6 rounds/)
  assert.doesNotMatch(html,/Player </)
})
