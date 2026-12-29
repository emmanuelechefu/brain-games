import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startRound,answerStage,tickRound,publicQuestion} from '../low-round.mjs'
import {questionFor,endlessQuestion,solution,judge,validInput,nextStageText,defaultRules} from '../public/game.mjs'
import {pickedOption} from '../public/keys.mjs'
import {verseLists,verseNotice} from '../public/verses.mjs'
import {books,verseLevels,verseQuestion,placeText,findBook} from '../public/bible.mjs'
import {about,help,levels,verseForm,verseOptions,scripture,practiceSettings,result} from '../public/views.mjs'

const all=Object.values(verseLists).flat()
test('verses are unique, come from real books and cover the whole Bible',()=>{
  assert.equal(books.length,66)
  assert.equal(verseLists.famous.length,200)
  assert.equal(verseLists.niche.length,100)
  for(const v of all){
    assert.ok(books.includes(v.book),v.book)
    assert.ok(v.chapter>0&&v.verse>0&&v.text.length>8&&v.text.length<260,placeText([books.indexOf(v.book),v.chapter,v.verse]))
  }
  assert.equal(new Set(all.map(v=>v.text)).size,all.length)
  assert.equal(new Set(all.map(v=>[v.book,v.chapter,v.verse].join())).size,all.length)
  assert.equal(new Set(all.map(v=>v.book)).size,66)
  assert.equal(all.find(v=>v.book==='John'&&v.chapter===3&&v.verse===16).text,'"For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.')
})

const matthew=books.indexOf('Matthew')
test('three choices, then four, then typing the book, then typing it in less time',()=>{
  assert.deepEqual(verseLevels,[{options:3,seconds:25},{options:4,seconds:25},{seconds:25},{seconds:15}])
  let q=null
  const hints=[]
  for(let turn=0;turn<25;turn++){
    q=questionFor('verse',turn,0,q,{...defaultRules,answer:5})
    const level=Math.min(3,Math.floor(turn/3)),{options,seconds}=verseLevels[level],[book,chapter,verse]=q.data.place
    assert.deepEqual([q.level,q.sudden,q.data.options?.length],[level,Math.max(0,turn-11),options])
    // The levels use famous verses, and sudden death the lesser-known ones.
    assert.ok(verseLists[q.sudden?'niche':'famous'].some(v=>v.text===q.data.text&&v.book===books[book]&&v.chapter===chapter&&v.verse===verse))
    assert.equal(solution(q),book)
    // The time to answer setting doesn't change it, and sudden death leaves time to type.
    assert.equal(q.end-q.answer,Math.max(8,seconds-q.sudden)*1000)
    if(turn%3===2&&turn<11)hints.push(nextStageText(q))
  }
  assert.deepEqual(hints,['4 choices','Type the book yourself','Only 15 seconds'].map((hint,i)=>`Level ${i+2} next · ${hint} · Back to 2 lives`))
  // Every verse comes up before any returns, and never twice in a row.
  const count=verseLists.famous.length,seen=Array.from({length:count*3},()=>verseQuestion(1).text)
  assert.equal(new Set(seen).size,count)
  assert.ok(seen.every((text,i)=>text!==seen[i+1]))
})

test('choices always include the right book, in any spot, with others from the same Testament',()=>{
  const spots=[new Set(),new Set()]
  for(let i=0;i<800;i++)for(const level of [0,1]){
    const {place:[book],options}=verseQuestion(level)
    assert.equal(options.length,level+3)
    assert.equal(new Set(options).size,options.length)
    assert.ok(options.every(n=>books[n]&&n>=matthew===book>=matthew))
    spots[level].add(options.indexOf(book))
  }
  assert.deepEqual(spots.map(s=>[...s].sort()),[[0,1,2],[0,1,2,3]])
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
})

test('phones see the verse and choices but not the answer, and a wrong book costs a life',()=>{
  const players=[{},{}],[a,b]=players,room={players,q:startRound(players,'verse',0)},{q}=room
  const {text,options,place}=q.data,[book]=place,wrong=options.find(n=>n!==book)
  assert.deepEqual(publicQuestion(q,q.watch-201).data,{})
  for(const now of [q.watch-200,q.answer,q.end-1])assert.deepEqual(publicQuestion(q,now).data,{text,options})
  const say=(p,value,at=4000)=>answerStage(p,room.q,{id:room.q.id,value},room.q.answer+at)
  // A book that isn't one of the choices can't be sent, and neither can a chapter or verse.
  for(const value of [books.findIndex((_,i)=>!options.includes(i)),-1,66,1.5,'John',[book],place,null])assert.equal(say(a,value),'invalid')
  assert.equal(say(a,book),'accepted')
  assert.equal(say(a,book),'stale')
  assert.equal(say(b,wrong),'accepted')
  tickRound(room,q.answer+4100)
  assert.deepEqual(players.map(p=>[p.run.lives,p.run.verdict]),[[2,'clear'],[1,'miss']])
  assert.deepEqual(publicQuestion(q,q.closedAt).data.place,place)

  // Typed levels take any book, and still only the book.
  const typed=questionFor('verse',6),[right]=typed.data.place,time=typed.answer+1
  assert.deepEqual(publicQuestion(typed,typed.answer).data,{text:typed.data.text})
  assert.ok(judge(typed,{value:right,time}).correct)
  assert.ok(validInput(typed,(right+1)%66)&&!judge(typed,{value:(right+1)%66,time}).correct)
  for(const value of [66,-1,typed.data.place,'Ruth'])assert.ok(!validInput(typed,value))
})

test('nothing asks for a chapter or verse, and only lives can be set',()=>{
  const inputs=[...verseForm().matchAll(/<input name="(\w+)"/g)].map(m=>m[1])
  assert.deepEqual(inputs,['book'])
  assert.ok(!/chapter/i.test(verseForm()+about('verse')+levels('verse')))
  const picks=verseOptions([0,18,65],true)
  assert.deepEqual([...picks.matchAll(/data-do="option:(\d)"[^]*?<span>([^<]+)</g)].map(m=>m[2]),['Genesis','Psalms','Revelation'])
  assert.match(scripture('Ends with a colon:'),/>Ends with a colon: .*NIV<\/small>/)
  assert.deepEqual([placeText([18,23,1]),placeText([18]),placeText([61,4,8])],['Psalm 23:1','Psalms','1 John 4:8'])
  assert.ok(about('verse').includes('<span>2 lives</span>'))
  assert.deepEqual([...new Set([...practiceSettings('verse',defaultRules).matchAll(/type="radio" name="(\w+)"/g)].map(m=>m[1]))],['lives'])
  assert.equal((levels('verse').match(/data-do="endless:verse:\d"/g)||[]).length,4)
  assert.equal(endlessQuestion('verse',1).data.options.length,4)
  const q=questionFor('verse',9),html=result({me:'solo',players:[{id:'solo',result:{...judge(q,{value:7,time:q.answer+3000}),survived:8}}],question:q},true)
  assert.ok(html.includes(`<h2>${placeText(q.data.place)}</h2>`)&&html.includes('Your answer · Ruth (3.00s)'))
})

test('the copyright notice shows wherever players can look up the game',()=>{
  assert.match(verseNotice,/NEW INTERNATIONAL VERSION.*Copyright © 1973, 1978, 1984 by Biblica/)
  for(const matches of [true,false]){
    assert.ok(help(matches).includes(verseNotice))
    assert.ok(about('verse',undefined,matches).includes(verseNotice))
  }
  assert.ok(!about('low').includes(verseNotice))
  assert.ok(readFileSync(new URL('../README.md',import.meta.url),'utf8').includes(verseNotice))
})

test('shortcut keys pick an answer, but never get in the way of typing a book',()=>{
  const every=[...'abcdefghijklmnopqrstuvwxyzABCDEF0123456789 '],picks=(q,keys)=>[...keys].map(key=>pickedOption(q,key))
  const choices=level=>endlessQuestion('verse',level)
  assert.deepEqual(picks(choices(0),'abcd1234'),[0,1,2,null,0,1,2,null])
  assert.deepEqual(picks(choices(1),'abcde4B'),[0,1,2,3,null,3,1])
  // From level 3 there is a text box, so every key has to reach it.
  for(const q of [choices(2),choices(3),questionFor('verse',12)]){
    assert.equal(q.data.options,undefined)
    assert.ok(every.every(key=>pickedOption(q,key)===null))
  }
  const read=endlessQuestion('read',0),colour=questionFor('colour')
  assert.deepEqual(picks(read,'aF16g'),[0,5,0,5,null])
  assert.deepEqual(picks({...colour,rules:{...colour.rules,colourInput:'choice'}},'ad4e5'),[0,3,3,null,null])
  assert.ok(every.every(key=>pickedOption(colour,key)===null&&pickedOption(questionFor('low'),key)===null))
  for(const key of ['Enter','Backspace','Tab','ArrowLeft','F1',''])assert.equal(pickedOption(read,key),null)
})
