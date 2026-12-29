import {isRace} from './race.mjs'
import {art,grid,street,drawStreet} from './art.mjs'
import {games,regularStages,stagesPerLevel,solution,nextStageText,levelCount,houseDrop,livesText,speedRound,speedText} from './game.mjs'
import {offByOne,nearMiss} from './limit.mjs'
import {tapsRight} from './training.mjs'
import {keypad,label,hearts,many,stageLabel,tally,endlessTip,letterTiles,wordBar,wordSlots,optionList,cubes,dots,patternSteps,scripture,verseForm,verseOptions} from './views.mjs'
import {icon} from './icons.mjs'
import {introFoot} from './intro.mjs'
import {readSpeeds,readLead,wordGap,storyWords,focusIndex} from './reading.mjs'
import {litStep} from './pattern.mjs'
import {findBook,placeText} from './bible.mjs'
import {createRace} from './race-arena.mjs'
import {createLowArena,roster,tookText} from './low-arena.mjs'

export function createArena(root,r,controls) {
  if(r.question.mode==='low')return createLowArena(root,r,controls)
  if(isRace(r.question.mode))return createRace(root,r,controls)
  const {clock,submit,expired,sound}=controls
  const host=r.me==='host',solo=r.me==='solo'
  let q=r.question,players=r.players,me=players.find(p=>p.id===r.me)
  const observer=host||!me.lives,head=q.mode==='head',word=q.mode==='word',read=q.mode==='read',pattern=q.mode==='pattern',verse=q.mode==='verse',game=games[q.mode]
  // Training has its own reading speeds.
  const speed=q.speed??readSpeeds[q.level]
  // The rule needs someone to race, so it stops applying to the last player standing.
  const speedy=speedRound(q)&&players.filter(p=>p.lives).length>1
  // Word Scramble keeps the picked tiles in order, and counts the wrong guesses seen so far.
  let chosen=null,story,shownWord,book=null
  let picks=[],misses=r.taps?.length||0,sent=false,hinted=false
  // Cubes light on the tap itself. The server then says whether it was right.
  let tapped=r.taps?.length||0,litNow=-1,cubeTimers=[]
  const wrongTap=()=>pattern&&!observer&&me.verdict==='miss'&&q.closedAt==null
  let missHeard=wrongTap()
  let digits='',stage='',locked=!!me?.locked,frame,lastCount,lastDraw=0,done=false,dirty=true
  const name=host?'Round '+(r.index+1)+' / '+r.total+' · ':solo?q.training?'Training · ':q.endless?'Endless · ':'Practice · ':observer?'Spectating · ':''
  root.innerHTML=`<section data-game="${q.mode}" class="arena count-run ${verse?'verse-run':''} ${observer?'low-host':''} ${q.sudden?'sudden':''}">
    <div class="low-heading">${label(name+game.name)}<div class="life-slot"></div></div>
    <div class="low-stage">
      <div class="count-play">
        <div class="stage-strip">${q.hideLevel?'':`<b>Level ${q.level+1}${speedy?' · Speed round':read?' · '+speed+' WPM':pattern?' · '+q.data.size+' steps':' of '+(q.levels??levelCount(q.mode))}</b>`}<strong>${q.sudden?icon('zap',16):''}${stageLabel(q)}</strong><span id="seconds" hidden></span></div>
        <div class="timer"><div></div></div>
        <div id="stage"></div>
      </div>
      ${observer?`<div class="survivors ${many(players)}"></div>`:''}
    </div>
    ${host?`<button class="plain" data-do="stop">${icon('skip-forward',16)} End round</button>`:''}
  </section>`
  const area=root.querySelector('#stage'),counter=root.querySelector('#seconds')
  const meter=root.querySelector('.timer div')
  function update(room,reconnected=false){
    q=room.question
    players=room.players
    me=players.find(p=>p.id===r.me)
    if(me?.locked)locked=true
    else if(reconnected)locked=sent=false
    if(word&&!observer&&(room.taps?.length||0)>misses){
      misses=room.taps.length
      picks=[]
      sent=false
      sound('wrong')
      showWord()
      const bar=area.querySelector('button.word-bar')
      bar?.classList.remove('nope')
      void bar?.offsetWidth
      bar?.classList.add('nope')
      if(bar)bar.innerHTML='<strong role="status">Try again</strong>'
    }
    if(pattern&&!observer){
      if(reconnected||(room.taps?.length||0)>tapped)tapped=room.taps?.length||0
      if(wrongTap()&&!missHeard){
        missHeard=true
        sound('wrong')
      }
    }
    dirty=true
  }
  function refresh(){
    dirty=false
    const active=players.filter(p=>p.lives)
    root.querySelector('.life-slot').innerHTML=observer?`<span class="still-in">${active.length} / ${players.length} left</span>`:q.endless?tally(me):hearts(me.lives,q.sudden,q.rules.lives)
    if(observer)root.querySelector('.survivors').innerHTML=roster(players,stage,q)
    const waiting=area.querySelector('.lock-count')
    if(waiting)waiting.textContent=active.filter(p=>p.locked).length+' of '+active.length+' locked in'
    const row=area.querySelector('.dots')
    if(row&&row.querySelectorAll('.on').length!==tapped)row.outerHTML=dots(tapped,q.data.size)
  }
  function lightCube(i){
    const el=area.querySelectorAll('.cube')[i]
    el.classList.remove('lit')
    void el.offsetWidth
    el.classList.add('lit')
    clearTimeout(cubeTimers[i])
    cubeTimers[i]=setTimeout(()=>el.classList.remove('lit'),230)
    sound('cube'+i)
  }
  // Every screen lights the same step at the same moment, straight from the clock.
  function showPattern(elapsed){
    const step=litStep(q.data.size,elapsed)
    if(step===litNow)return
    litNow=step
    area.querySelectorAll('.cube').forEach((el,i)=>el.classList.toggle('lit',step>=0&&i===q.data.steps[step]))
    if(step>=0)sound('cube'+q.data.steps[step])
  }
  const spelled=()=>picks.map(i=>q.data.letters[i]).join('')
  // Change tiles in place. Replacing a button mid-press would drop that tap.
  function showWord(){
    const bar=area.querySelector('button.word-bar')
    if(!bar)return
    bar.innerHTML=wordSlots(spelled(),q.data.size)
    bar.children[picks.length-1]?.classList.add('placed')
    area.querySelectorAll('.letter').forEach((tile,i)=>tile.classList.toggle('used',picks.includes(i)))
  }
  // Training shows the first letter to anyone who hasn't solved the word yet.
  function showHint(){
    hinted=true
    const [first]=solution(q)
    area.querySelector('h1').textContent='It starts with '+first.toUpperCase()
    area.querySelectorAll('.letter')[q.data.letters.indexOf(first)].classList.add('hint')
    sound('join')
  }
  // Slide each word so its red letter sits on the center line, shrinking any that won't fit.
  function showStoryWord(elapsed){
    const i=elapsed<readLead?-1:Math.min(story.length-1,Math.floor((elapsed-readLead)/wordGap(speed)))
    if(i===shownWord)return
    shownWord=i
    const text=i<0?'Ready':story[i],at=focusIndex(text)
    const el=area.querySelector('.rsvp'),[before,focus,after]=el.children
    before.textContent=text.slice(0,at)
    focus.textContent=text[at]
    after.textContent=text.slice(at+1)
    const center=focus.offsetLeft+focus.offsetWidth/2
    const fit=Math.min(1,(el.parentElement.clientWidth/2-14)/Math.max(center,el.offsetWidth-center))
    el.style.transform=`translate(${-center*fit}px,-50%) scale(${fit})`
  }
  function sendBook(choice){
    book=choice
    locked=true
    sound('lock')
    submit(book)
  }
  // Anything unclear is asked again, so a spelling slip never costs a life.
  function sendTyped(){
    const form=area.querySelector('#verseAnswer'),field=form.querySelector('input'),typed=findBook(field.value)
    if(typed>=0)return sendBook(typed)
    const blank=!field.value.trim()
    if(!blank)sound('wrong')
    form.querySelector('[role=alert]').textContent=blank?'Type a book of the Bible.':'Which book is that? Check the name and try again.'
    field.focus()
    field.select()
  }
  function picture(reveal){
    if(verse){
      const {text,options}=q.data
      return scripture(text)+(options?reveal?verseOptions(options,false,options.indexOf(solution(q)),options.indexOf(me?.answer)):verseOptions(options):'')
    }
    if(pattern)return reveal?patternSteps(solution(q),!observer&&me.verdict==='miss'?me.answer:null):cubes()
    if(read)return reveal?optionList(q.data.options,false,solution(q),me?.answer):optionList(q.data.options)
    if(word)return reveal?wordBar(solution(q),q.data.size,true):letterTiles(q.data.letters)
    if(!head)return `<div class="stage-grid">${grid(reveal?q.data.boxes:[],reveal)}</div>`
    return `<div class="scene">${reveal?street({initial:solution(q)},0):street({waves:[],step:1},3000)}</div>`
  }
  function review(){
    const answer=solution(q)
    const result=verse?placeText(q.data.place):pattern?'The pattern was':read?q.data.ask:word?'The word was':head?answer+' inside':answer+' boxes'
    const outcome=observer?'':!me.lives?(me.verdict==='slow'?'Slowest! ':'')+'Out of lives':me.verdict==='fast'?'Fastest! '+(me.gained?'+1 life':'Lives already full'):me.verdict==='slow'?'Slowest! −1 life':me.verdict==='clear'?me.took>=q.hintAfter?'Solved with the hint!':'Correct!':(me.verdict==='timeout'?'Time’s up!':q.training&&(head||q.mode==='box')&&offByOne(me.answer,answer)?'One off!':q.training&&pattern&&nearMiss(q.data.size,tapsRight(q,me.answer))?'So close!':'Missed!')+(q.training&&pattern?' · '+(me.answer?tapsRight(q,me.answer):tapped)+' of '+q.data.size+' steps right':'')+(q.endless?'':' −1 life')
    const detail=observer?'':`<p class="verdict ${me.verdict}">${icon(['clear','fast'].includes(me.verdict)?'circle-check':'circle-x',20)} ${outcome}${me.answer==null||read||pattern||verse&&(q.data.options||me.verdict==='clear')?'':verse?' · You said '+placeText([me.answer]):!word?' · You chose '+me.answer:(me.answer===answer?'':' · You found '+me.answer.toUpperCase())+' · '+tookText(me.took)}</p>`
    return `<h1>${result}</h1>${picture(true)}${detail}<p class="next-hint">${!observer&&!me.lives?(solo?'Practice over':q.last?'Round complete':'You’re out · Watch who’s left'):nextStageText(q,players.filter(p=>p.lives).length)}</p>`
  }
  function enter(next){
    stage=next
    dirty=true
    lastCount=null
    area.dataset.step=stage
    counter.hidden=!['answer','locked'].includes(stage)
    if(next==='intro'){
      area.innerHTML=`<div class="intro"><div class="swatch ${q.mode}">${art(q.mode)}</div><h1>${game.name}</h1><p>${q.brief?.text||game.rules}</p><p class="low-tip">${q.brief?q.brief.tip:q.endless?endlessTip(q):`${livesText(q.rules.lives)} · ${stagesPerLevel(q.mode)} ${read?'questions per story':'stages per level'} · ${(q.end-q.answer)/1000}s to answer${word&&q.competitive?'<br>Level 3 is a speed round: '+speedText(q.rules):''}`}</p><div class="intro-foot"></div></div>`
    }else if(next==='watch'){
      sound('go')
      if(read){
        story=storyWords(q.data.text)
        shownWord=null
        area.innerHTML=`<h1>Read the story</h1><div class="reader"><div class="rsvp"><span></span><b></b><span></span></div></div><p class="next-hint">${speed} words a minute · Keep your eyes on the red letter</p>`
      }else if(pattern){
        litNow=-1
        area.innerHTML='<h1>Watch the pattern</h1>'+cubes()
      }else area.innerHTML=head?'<h1>Count the people</h1><div class="scene"></div>':`<h1>Count the boxes</h1><div class="stage-grid">${grid(q.data.boxes)}</div>`
    }else if(next==='answer'){
      sound('answer')
      area.innerHTML=`<h1>${speedy?'Be quick! The slowest loses a life':read?q.data.ask:game.prompt}</h1>`+(observer?picture(false)+'<p class="lock-count"></p>':read?optionList(q.data.options,true):verse?scripture(q.data.text)+(q.data.options?verseOptions(q.data.options,true):verseForm()):pattern?cubes(true)+dots(tapped,q.data.size):word?letterTiles(q.data.letters,true)+wordBar('',q.data.size):`<output class="number" aria-live="polite">${digits||'–'}</output>${keypad()}`)
      const button=area.querySelector('[data-do=submit]')
      if(button)button.disabled=!digits
      area.querySelector('#verseAnswer input')?.focus({preventScroll:true})
    }else if(next==='locked'&&wrongTap()){
      area.innerHTML=`<div class="locked wrong">${icon('circle-x',74)}<h1>${me.lives?'Wrong cube! −1 life':'Wrong cube! Out of lives'}</h1><p class="lock-count"></p></div>`
    }else if(next==='locked'){
      area.innerHTML=`<div class="locked">${icon('circle-check',74)}<h1>${word?'Solved!':'Locked in!'}${digits?' · '+digits:word&&picks.length?' · '+spelled().toUpperCase():chosen!==null?' · '+q.data.options[chosen]:book!==null?' · '+placeText([book]):''}</h1><p class="lock-count"></p></div>`
    }else if(next==='reveal'){
      if((host||!observer)&&!missHeard)sound(host||['clear','fast'].includes(me.verdict)?'right':'wrong')
      area.innerHTML=review()
      if(!q.training&&!q.endless&&!q.last&&q.turn===regularStages(q.mode)-1&&(observer||me.lives))
        area.querySelector('.next-hint').classList.add('death-next')
    }else if(next==='loading'){
      area.innerHTML='<h1>Get ready</h1>'
    }else{
      area.innerHTML='<h1>Time’s up!</h1>'
      expired()
    }
  }
  function tick(){
    if(done)return
    const now=clock(),ready=q.data.boxes||q.data.waves||q.data.letters||q.data.options||q.data.steps||q.data.text
    const next=q.held?'intro':q.closedAt!=null?'reveal':now<q.watch?q.turn?'loading':'intro':now<q.answer?ready?'watch':'loading':now>=q.end?'end':locked?'locked':(word||read||verse)&&!ready?'loading':'answer'
    if(next!==stage)enter(next)
    if(dirty)refresh()
    const [end,total]=stage==='reveal'?[q.until,q.until-q.closedAt]:now<q.watch?[q.watch,q.intro]:now<q.answer?[q.answer,q.answer-q.watch]:[q.end,q.end-q.answer]
    const left=q.held?total:Math.max(0,end-now)
    meter.style.transform=`scaleX(${Math.min(1,left/total)})`
    meter.style.background=stage==='reveal'?'#49d6a7':stage==='answer'&&left<3000?'#ff7258':stage==='watch'?'#ffdb41':'#8662ff'
    if(stage==='answer'&&q.hintAfter&&!hinted&&now>=q.answer+q.hintAfter)showHint()
    if(stage==='intro')introFoot(area.querySelector('.intro-foot'),q,host,now,sound)
    else if(!counter.hidden){
      const t=Math.ceil(left/1000)
      if(lastCount!==t){
        lastCount=t
        counter.textContent=t+'s'
        if(t<=3&&!locked)sound('tick')
      }
    }else if(stage==='watch'&&read)showStoryWord(now-q.watch)
    else if(stage==='watch'&&pattern)showPattern(now-q.watch)
    else if(stage==='watch'&&head&&now-lastDraw>=14){
      const elapsed=now-q.watch
      drawStreet(area.querySelector('.scene'),q.data,elapsed)
      if(elapsed>=houseDrop&&lastDraw<q.watch+houseDrop)area.querySelector('h1').textContent=q.level>=2?'Watch both sides':'Watch who enters and leaves'
      lastDraw=now
    }
    frame=requestAnimationFrame(tick)
  }
  function input(act,arg){
    if(observer||stage!=='answer'||locked||q.closedAt!=null||clock()>=q.end)return
    if(verse){
      const {options}=q.data
      if(options&&act==='option'&&options[arg]!=null)sendBook(options[arg])
      if(!options&&act==='submit')sendTyped()
      return
    }
    if(read){
      if(act!=='option')return
      chosen=+arg
      locked=true
      sound('lock')
      return submit(chosen)
    }
    if(pattern){
      if(act!=='cube'||tapped>=q.data.size)return
      tapped++
      dirty=true
      lightCube(+arg)
      return submit(+arg)
    }
    if(word){
      if(sent)return
      const i=act==='letter'?+arg:act==='type'?[...q.data.letters].findIndex((l,i)=>l===arg&&!picks.includes(i)):-1
      if(act==='erase')picks.pop()
      else if(i<0)return
      else if(picks.includes(i))picks=picks.filter(n=>n!==i)
      else picks.push(i)
      area.querySelector('.word-bar').classList.remove('nope')
      showWord()
      if(picks.length===q.data.size){
        sent=true
        submit(spelled())
      }
      return
    }
    if(act==='submit'&&digits!==''){
      locked=true
      sound('lock')
      return submit(+digits)
    }
    if(act==='erase')digits=digits.slice(0,-1)
    if(act==='key'&&digits.length<2)digits=digits==='0'?arg:digits+arg
    area.querySelector('output').textContent=digits||'–'
    area.querySelector('[data-do=submit]').disabled=digits===''
  }
  tick()
  return {update,input,unlock(){if(!me?.locked)locked=sent=false},destroy(){done=true;cubeTimers.forEach(clearTimeout);cancelAnimationFrame(frame)}}
}
