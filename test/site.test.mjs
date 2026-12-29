import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {buildSite} from '../build-site.mjs'
import {fillPage,release,version} from '../page.mjs'
import {home,help,about} from '../public/views.mjs'
import {modes} from '../public/game.mjs'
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
