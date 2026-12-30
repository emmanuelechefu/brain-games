import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {buildSite} from '../build-site.mjs'
import {fillPage,release,version} from '../page.mjs'
import {createCounter,visit,gameStarted,scoreRange,trainingFinished} from '../public/count.mjs'
import {home,help,about} from '../public/views.mjs'
import {modes,games} from '../public/game.mjs'
import {dayNumber,lineup} from '../public/training.mjs'
import {training,progress,records} from '../public/training-views.mjs'

test('the solo website is complete and works from any folder',t=>{
  const temp=mkdtempSync(join(tmpdir(),'brain-site-')),folder=pathToFileURL(join(temp,'site')+'/')
  t.after(()=>rmSync(temp,{recursive:true,force:true}))
  buildSite(folder)
  buildSite(folder)
  const read=name=>readFileSync(new URL(name,folder),'utf8')
  const index=read('index.html')
  assert.ok(index.includes(`<meta name="version" content="${version}">`)&&index.includes(`<meta name="release" content="${release}">`))
  assert.ok(index.includes('<meta name="matches" content="">'))
  // Follow every reference. One that starts with a slash would leave the site's folder.
  let checked=0
  for(const name of readdirSync(folder).filter(name=>/\.(html|css|mjs)$/.test(name))){
    const links=[...read(name).matchAll(/(?:\b(?:href|src)="|\burl\(|\bfrom ')([^"')$]+)["')]/g)].map(m=>m[1]).filter(link=>!/^(data:|https?:|#)/.test(link))
    for(const link of links){
      assert.ok(!link.startsWith('/'),`${name} uses ${link}`)
      assert.ok(existsSync(new URL(link,new URL(name,folder))),`${name} is missing ${link}`)
      checked++
    }
  }
  assert.ok(checked>50,String(checked))
  for(const license of readdirSync(new URL('../licenses/',import.meta.url)))assert.ok(existsSync(new URL('licenses/'+license,folder)))
})

test('only the website counts, and only once it has a GoatCounter code',t=>{
  const temp=mkdtempSync(join(tmpdir(),'brain-count-')),folder=pathToFileURL(join(temp,'site')+'/')
  t.after(()=>rmSync(temp,{recursive:true,force:true}))
  const built=()=>readFileSync(new URL('index.html',folder),'utf8').match(/<meta name="counter" content="([^"]*)">/)[1]
  buildSite(folder,'')
  assert.equal(built(),'')
  buildSite(folder,'my-code')
  assert.equal(built(),'my-code')
  assert.throws(()=>buildSite(folder,'https://my-code.goatcounter.com'),/first part/)
  // The game server never fills it in.
  assert.ok(fillPage('<meta name="counter" content="">',{matches:true}).includes('content=""'))
  assert.ok(!/fillPage\([^\n]*counter/.test(readFileSync(new URL('../server.mjs',import.meta.url),'utf8')))
  assert.ok(help(false,true).includes('counts visits')&&!help(false).includes('counts visits')&&!help().includes('counts visits'))
  assert.ok(progress([],undefined,undefined,true)===progress([]))
})

test('the counter sends names and score ranges, no faster than GoatCounter allows',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  assert.deepEqual([10,19,20,64,69,70,89,90,99,100].map(scoreRange),['10-19%','10-19%','20-29%','60-69%','60-69%','70-79%','80-89%','90-100%','90-100%','90-100%'])
  const sent=[],count=createCounter('my-code',url=>sent.push(new URL(url))),names=()=>sent.map(url=>url.searchParams.get('p'))
  count(visit('/brain-games/','https://example.com/'))
  assert.equal(sent[0].origin+sent[0].pathname,'https://my-code.goatcounter.com/count')
  assert.deepEqual(['p','t','r','e','ns'].map(k=>sent[0].searchParams.get(k)),['/brain-games/','Brain Rush','https://example.com/',null,null])
  t.mock.timers.tick(1000)
  for(const mode of modes)assert.equal(gameStarted('Practice solo',mode).p,'Practice solo: '+games[mode].name)
  const date='2026-12-28',day={date,games:lineup(date).map((mode,i)=>({mode,score:45+i*10,right:3,asked:6,best:1,pace:2000}))}
  count(...trainingFinished(day))
  for(let i=1;i<=7;i++){
    assert.equal(sent.length,1+i)
    t.mock.timers.tick(299)
    assert.equal(sent.length,1+i)
    t.mock.timers.tick(1)
  }
  assert.deepEqual(names().slice(1,3),['Training finished','Brain strength: 60-69%'])
  assert.deepEqual(names().slice(3).map(name=>name.split(': ')[0]).sort(),['Focus','Literacy','Maths','Memory','Self-control'])
  assert.ok(sent.slice(1).every(url=>url.searchParams.get('e')==='true'&&url.searchParams.get('ns')==='true'&&!url.searchParams.get('p').startsWith('/')))
  // Nothing else goes with them, and a blocked counter doesn't break the game.
  assert.ok(sent.every(url=>[...url.searchParams.keys()].every(k=>['p','t','r','e','ns','rnd'].includes(k))))
  createCounter('my-code',()=>{throw Error('blocked')})(visit('/'))
  createCounter('',()=>assert.fail('counted without a code'))(visit('/'))
})

test('without a game server the page offers every solo game and nothing about matches',()=>{
  const page='<meta name="version" content=""><meta name="release" content=""><meta name="matches" content="">'
  assert.ok(fillPage(page,{matches:true}).endsWith('<meta name="matches" content="on">'))
  assert.ok(fillPage(page,{matches:false}).endsWith('<meta name="matches" content="">'))
  const solo=home(release,version,false)
  for(const mode of modes)assert.ok(solo.includes(`data-do="about:${mode}"`))
  assert.ok(solo.includes('Version '+release))
  // Four days cover every line-up of the daily training.
  const days=[0,1,2,3].map(n=>new Date((dayNumber('2026-12-28')+n)*86400000).toISOString().slice(0,10))
  const trainings=days.flatMap(date=>lineup(date).map((_,done)=>training({date,games:lineup(date).slice(0,done).map(mode=>({mode,score:50,right:3,asked:6,best:1,pace:2000}))})))
  assert.equal(trainings.length,20)
  const text=[solo,help(false),...modes.map(mode=>about(mode,undefined,false)),...trainings,progress([]),records({})].join('\n')
  assert.ok(!/data-do="(create|join)"|\bhost|\bjoin\b|\bin a match|wi-?fi|first to finish/i.test(text))
  // The local game still has all of it.
  assert.ok(/data-do="create"/.test(home(release,version))&&/data-do="join"/.test(home(release,version)))
  assert.ok(help().includes('Join on your phones')&&about('word').includes('In a match, level 3 is a speed round'))
})
