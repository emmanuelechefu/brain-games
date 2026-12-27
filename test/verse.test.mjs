import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startRound,answerStage,tickRound,publicQuestion} from '../low-round.mjs'
import {questionFor,endlessQuestion,solution,judge,validInput,nextStageText,defaultRules} from '../public/game.mjs'
import {verseLists} from '../public/verses.mjs'
import {books,verseLevels,verseQuestion,placeText,findBook,splitPlace} from '../public/bible.mjs'
import {about,levels,verseForm,scripture,practiceSettings,result} from '../public/views.mjs'

const all=Object.values(verseLists).flat()
test('verses are unique, come from real books and cover the whole Bible',()=>{
  assert.equal(books.length,66)
  assert.ok(verseLists.famous.length>=40&&verseLists.niche.length>=80)
  for(const v of all){
    assert.ok(books.includes(v.book),v.book)
    assert.ok(v.chapter>0&&v.verse>0&&v.text.length>8&&v.text.length<260,placeText([books.indexOf(v.book),v.chapter,v.verse]))
  }
  assert.equal(new Set(all.map(v=>v.text)).size,all.length)
  assert.equal(new Set(all.map(v=>[v.book,v.chapter,v.verse].join())).size,all.length)
  assert.equal(new Set(all.map(v=>v.book)).size,66)
  assert.equal(all.find(v=>v.book==='John'&&v.chapter===3).text,'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.')
})

test('each level is harder: lesser-known verses, then the chapter, then the verse, then less time',()=>{
  assert.deepEqual(verseLevels.map(l=>[l.list,l.parts,l.seconds]),[['famous',1,25],['niche',1,25],['niche',2,25],['niche',3,25],['niche',3,15]])
  let q=null
  const hints=[]
  for(let turn=0;turn<20;turn++){
    q=questionFor('verse',turn,0,q,{...defaultRules,answer:5})
    const level=Math.min(4,Math.floor(turn/2)),{list,parts,seconds}=verseLevels[level],[book,chapter,verse]=q.data.place
    assert.deepEqual([q.level,q.sudden,q.data.parts],[level,Math.max(0,turn-9),parts])
    assert.ok(verseLists[list].some(v=>v.text===q.data.text&&v.book===books[book]&&v.chapter===chapter&&v.verse===verse))
    assert.deepEqual(solution(q),q.data.place.slice(0,parts))
    // The time to answer setting doesn't change it, and sudden death leaves time to type.
    assert.equal(q.end-q.answer,Math.max(8,seconds-q.sudden)*1000)
    if(turn%2&&turn<9)hints.push(nextStageText(q))
  }
  assert.deepEqual(hints,['Level 2 next · Lesser-known verses','Level 3 next · Name the chapter too','Level 4 next · Name the verse too','Level 5 next · Only 15 seconds'])
  // Every verse comes up before any returns, and never twice in a row.
  const count=verseLists.niche.length,seen=Array.from({length:count*3},()=>verseQuestion(1).text)
  assert.equal(new Set(seen).size,count)
  assert.ok(seen.every((text,i)=>text!==seen[i+1]))
  assert.equal(endlessQuestion('verse',4).end-endlessQuestion('verse',4).answer>14000,true)
})

test('book names are matched generously, and anything unclear is never guessed',()=>{
  for(const [i,name] of books.entries())for(const typed of [name,name.toUpperCase(),' '+name.toLowerCase()+' ',name.replaceAll(' ','')])assert.equal(findBook(typed),i,typed)
  const reads=pairs=>{for(const [typed,name] of Object.entries(pairs))assert.equal(books[findBook(typed)],name,typed)}
  reads({'1 cor':'1 Corinthians','First Corinthians':'1 Corinthians','1st corinthians':'1 Corinthians','II Kings':'2 Kings','iii john':'3 John','2nd tim':'2 Timothy','1 jn':'1 John',
    psalm:'Psalms','psalm 23':'Psalms','john 3:16':'John',revelations:'Revelation','song of songs':'Song of Solomon','The Book of Ruth':'Ruth','Gospel of St. Mark':'Mark',gen:'Genesis',isa:'Isaiah',phil:'Philippians'})
  // Slips
  reads({mathew:'Matthew',jhon:'John',phillipians:'Philippians',deuteronmy:'Deuteronomy',habakuk:'Habakkuk',galations:'Galatians',collosians:'Colossians',lamentation:'Lamentations'})
  for(const typed of ['','  ','1','jo','jud','ma','corinthians','samuel','kings','zzz','hesitations','the bible'])assert.equal(findBook(typed),-1,typed)
  // The number matters: John is not 1 John.
  assert.notEqual(findBook('john'),findBook('1 john'))
  assert.deepEqual(splitPlace('John 3:16'),['John','3','16'])
  assert.deepEqual(splitPlace('1 john 4'),['1 john','4',''])
  assert.deepEqual(splitPlace('2 kings'),['2 kings','',''])
})

test('references read naturally at every length',()=>{
  const i=name=>books.indexOf(name)
  assert.deepEqual([[i('Psalms')],[i('Psalms'),23],[i('Psalms'),23,1],[i('1 John'),4,8],[i('Song of Solomon'),2]].map(placeText),['Psalms','Psalm 23','Psalm 23:1','1 John 4:8','Song of Solomon 2'])
})

test('phones see the verse but not where it is from, and a wrong place costs a life',()=>{
  const players=[{},{}],[a,b]=players,room={players,q:startRound(players,'verse',0)},{q}=room
  assert.deepEqual(publicQuestion(q,q.watch-201).data,{parts:1})
  for(const now of [q.watch-200,q.answer,q.end-1])assert.deepEqual(publicQuestion(q,now).data,{parts:1,text:q.data.text})
  const say=(p,value,at=4000)=>answerStage(p,room.q,{id:room.q.id,value},room.q.answer+at)
  const [book]=q.data.place
  for(const value of [book,[],[66],[-1],[1.5],['John'],[book,3],null])assert.equal(say(a,value),'invalid')
  assert.equal(say(a,[book]),'accepted')
  assert.equal(say(a,[book]),'stale')
  assert.equal(say(b,[(book+1)%66]),'accepted')
  tickRound(room,q.answer+4100)
  assert.deepEqual(players.map(p=>[p.run.lives,p.run.verdict]),[[2,'clear'],[1,'miss']])
  assert.deepEqual(publicQuestion(q,q.closedAt).data.place,q.data.place)

  // From level 4 on, the book, chapter and verse all have to be right.
  const hard=questionFor('verse',6),[bk,ch,vs]=hard.data.place,time=hard.answer+1
  assert.ok(judge(hard,{value:[bk,ch,vs],time}).correct)
  for(const value of [[bk,ch,vs+1],[bk,ch+1,vs],[(bk+1)%66,ch,vs]])assert.ok(validInput(hard,value)&&!judge(hard,{value,time}).correct)
  for(const value of [[bk],[bk,ch],[bk,ch,0],[bk,177,vs]])assert.ok(!validInput(hard,value))
})

test('the form asks for as much as the level needs, and only lives can be set',()=>{
  const names=html=>[...html.matchAll(/<input name="(\w+)"/g)].map(m=>m[1])
  assert.deepEqual([1,2,3].map(n=>names(verseForm(n))),[['book'],['book','chapter'],['book','chapter','verse']])
  assert.match(scripture('Ends with a colon:'),/>Ends with a colon</)
  assert.ok(about('verse').includes('<span>2 lives</span>'))
  assert.deepEqual([...new Set([...practiceSettings('verse',defaultRules).matchAll(/type="radio" name="(\w+)"/g)].map(m=>m[1]))],['lives'])
  assert.equal((levels('verse').match(/data-do="endless:verse:\d"/g)||[]).length,5)
  const q=questionFor('verse',8),wrong=[0,1,1]
  const html=result({me:'solo',players:[{id:'solo',result:{...judge(q,{value:wrong,time:q.answer+3000}),survived:8}}],question:q},true)
  assert.ok(html.includes(`<h2>${placeText(q.data.place)}</h2>`)&&html.includes('Your answer · '+placeText(wrong)+' (3.00s)'))
})
