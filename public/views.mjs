import { icon } from './icons.mjs'
import { games,modes,avatarNames,maxPlayers,solution,lowLayouts,lowSizes,levelCount,levelName,livesText,wordLevels,stagesPerLevel,refillEvery,refills,numberWord,ruleOptions,defaultRules,gameOrders,ownClock,rulesFor } from './game.mjs'
import {colourInputs,colourTip} from './colour.mjs'
import { isRace,raceTarget,ordinal,raceTime } from './race.mjs'
import { readSpeeds } from './reading.mjs'
import { patternSizes,cubeNames } from './pattern.mjs'
import { verseNotice } from './verses.mjs'
import { verseLevels,placeText,books } from './bible.mjs'
import { art,avatar,logo,mascot,grid,street,colors } from './art.mjs'
import qrcode from './qrcode.mjs'

export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const points=n=>n.toLocaleString('en-US')
export const codeText=code=>code.slice(0,3)+' '+code.slice(3)
// Longer player lists switch to a compact layout.
export const many=list=>list.length>4?'many':''
export const small=(act,label,img)=>`<button class="round-btn" data-do="${act}" aria-label="${label}" title="${label}">${icon(img)}</button>`
export const action=(act,text,img='',cls='primary',disabled=false)=>`<button data-do="${act}" class="btn ${cls}" ${disabled?'disabled':''}>${img?icon(img,26):''}${text}</button>`
export const label=(text,img)=>`<div class="eyebrow">${img?icon(img,18):''}${text}</div>`

export function decoration(){
  const doodles=[
    '<path d="M31 3L8 36H26L19 62L52 24H32L44 3Z" fill="#ffda35"/>',
    '<path d="M7 48L16 18L32 43L44 15L59 38" stroke="#201d37" stroke-width="11"/><path d="M7 48L16 18L32 43L44 15L59 38" stroke="#ad95ff" stroke-width="5"/>',
    '<path d="M32 4Q35 28 56 32Q35 35 32 60Q29 35 8 32Q29 28 32 4Z" fill="#ffde47"/>',
    '<circle cx="32" cy="32" r="23" fill="#ff93b8"/><circle cx="32" cy="32" r="11" fill="#fff9e9"/>',
    '<path d="M14 7L56 30L12 55Z" fill="#66e4c3"/>',
    '<path d="M8 30H56M32 6V54" stroke-width="16"/><path d="M8 30H56M32 6V54" stroke-width="10" stroke="#ff91b9"/>'
  ]
  return [0,3,1,4,2,5,2,1,4,0].map(i=>`<svg viewBox="0 0 64 66" fill="none" stroke="#201d37" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${doodles[i]}</svg>`).join('')
}

// The short code after the number changes with every update, even if the number doesn't.
export function home(release='',version='',matches=true,trainingNote='5 quick games') {
  return `<section class="home">
    <h1 aria-label="Brain Rush">${logo()}</h1>
    <p class="tagline">${matches?`A brain training party for <strong>1–${maxPlayers} players</strong>`:'Quick games to <strong>train your brain</strong>'}</p>
    ${matches?`<div class="actions home-actions">
      ${action('create','Host a game','monitor-play')}
      ${action('join','Join a game','smartphone','white')}
    </div>`:''}
    <div class="daily">
      <button class="btn white daily-side" data-do="progress">${icon('chart-column',25)}<span>Progress</span></button>
      <button class="btn daily-main" data-do="training">${mascot}<span>Daily training<small>${trainingNote}</small></span></button>
      <button class="btn white daily-side" data-do="records">${icon('trophy',25)}<span>High scores</span></button>
    </div>
    <div class="shelf">
      <h2>${matches?'Mini-games':'Pick a game'}</h2>
      <div class="cards">${modes.map(m=>`<button class="card ${m}" data-do="about:${m}">
        ${art(m)}<span>${games[m].name}</span><i>${icon('arrow-up-right',18)}</i>
      </button>`).join('')}</div>
    </div>
    ${release?`<p class="version">Version ${esc(release)} · ${esc(version.slice(0,4))}</p>`:''}
  </section>`
}
const notice=`<p class="notice">${verseNotice}</p>`
const countNote=`<p class="notice">This website counts visits, games played and Daily training scores (in ranges, such as 60–69%), using GoatCounter. It’s anonymous, with no names and no cookies.</p>`
export function help(matches=true,counted=false){
  if(!matches)return `<h2 id="dialogTitle">How to play</h2>
  <div class="steps">
    <div>${icon('chart-column',28)}<p><b>Daily training</b>Five quick games a day measure your brain strength. See how you’re doing in Progress.</p></div>
    <div>${icon('play',28)}<p><b>Practice solo</b>See how far you can get before you run out of lives. Most games give them back as you clear levels. ${raceNames()} are races against the clock.</p></div>
    <div>${icon('rotate-ccw',28)}<p><b>Endless practice</b>Pick a level and stay on it for as long as you like, with no lives to lose.</p></div>
    <div>${icon('settings-2',28)}<p><b>Settings</b>Change the time to answer and your lives. Your choices are remembered on this device.</p></div>
  </div>${action('close','Got it')}${counted?countNote:''}${notice}`
  return `<h2 id="dialogTitle">How to play</h2>
  <div class="steps">
    <div>${icon('monitor-play',28)}<p><b>Host a game</b>Open a room on the big screen. Pick the games and number of rounds.</p></div>
    <div>${icon('smartphone',28)}<p><b>Join on your phones</b>Connect to the same Wi-Fi. Scan the QR code or use the address and game code in the lobby. Up to ${maxPlayers} people can play.</p></div>
    <div>${icon('trophy',28)}<p><b>Play to win</b>Each round is worth up to 1,000 points. You start with two lives unless the host changes that. A miss or timeout costs one. Most games give them back as you clear levels. Last player standing wins. ${raceNames()} are races with no lives, so the first to finish wins.</p></div>
  </div>
  <p class="muted">On your own? Try <b>Daily training</b>, or tap any mini-game on the home screen to practice.</p>${action('close','Got it')}${notice}`
}
const nameList=names=>names.length>1?names.slice(0,-1).join(', ')+' and '+names.at(-1):names[0]
const raceNames=()=>nameList(modes.filter(isRace).map(m=>games[m].name))
const refillText=(n,level='level')=>n===1?'at every new '+level:'every '+numberWord(n)+' '+level+'s'
// Group the games that refill equally often, for the host's settings.
function refillSummary(){
  const lived=modes.filter(m=>!isRace(m)),names=list=>nameList(list.map(m=>games[m].name)),lasting=lived.filter(m=>!refills(m))
  const groups=[...new Set(lived.filter(refills).map(refillEvery))].sort((a,b)=>a-b)
  return 'Lives refill '+nameList(groups.map(n=>refillText(n)+' in '+names(lived.filter(m=>refills(m)&&refillEvery(m)===n))))+'.'+
    (lasting.length?' They don’t refill in '+names(lasting)+'.':'')
}
const livesNote=m=>refills(m)?'and your lives refill '+refillText(refillEvery(m),m==='low'?'size':'level'):'and lives don’t refill, so make them last'
export function about(m,rules=defaultRules,matches=true){
  const stages=numberWord(stagesPerLevel(m))
  return `<div class="swatch ${m}">${art(m)}</div><h2 id="dialogTitle">${games[m].name}</h2>
   <p>${!matches&&games[m].solo||games[m].rules}</p>
   ${m==='low'?lowTrack(0):''}
   <p class="muted">${m==='math'||m==='times'?'Answers are checked as you type. A wrong one stuns you for a moment, then you try again. The next questions show below, so you can think ahead.':m==='low'?'Running out of time costs a life too. Each size has '+stages+' stages, '+livesNote(m)+'. After '+lowSizes.at(-1)+' numbers, sudden death gives you one life and less time to answer.':m==='word'?`You start with ${wordLevels[0].size} letters and ${wordLevels[0].seconds} seconds. By level 5 it’s ${wordLevels[4].size} letters in ${wordLevels[4].seconds}. Running out of time costs a life. Each level has ${stages} stages, ${livesNote(m)}.${matches?' In a match, level 3 is a speed round: the fastest player wins back a lost life and the slowest loses one.':''}`:m==='read'?`The words start at ${readSpeeds[0]} a minute and speed up each level, to ${readSpeeds.at(-1)}. Keep your eyes on the red letter. Every question has six options. A wrong answer or running out of time costs a life. Each level has a new story, ${livesNote(m)}.`:m==='pattern'?`The first patterns have ${patternSizes[0]} steps and each level adds two, up to ${patternSizes.at(-1)}. Long ones give you extra time. A wrong tap or running out of time costs a life. Each level has ${stages} stages, ${livesNote(m)}. After ${levelCount(m)} levels, sudden death starts with one life and a shorter timer.`:m==='colour'?colourTip(rules)+' A mistake briefly stuns you, then you retry the same word. First to 30 correct wins.':m==='verse'?`Regular play draws from 200 famous verses. Sudden death draws from 100 lesser-known verses. Level 1 gives you ${verseLevels[0].options} books to pick from and level 2 gives you ${verseLevels[1].options}. From level 3 you type the book yourself, and level 4 cuts the time from ${verseLevels[2].seconds} seconds to ${verseLevels[3].seconds}. Spelling slips are fine. A wrong answer or running out of time costs a life. Each level has ${stages} stages, ${livesNote(m)}.`:`Tap Lock in before time runs out. A miss or timeout costs a life. Each level has ${stages} stages, ${livesNote(m)}. After five levels, sudden death starts with one life and a shorter timer.`}</p>
   ${m==='head'?'<p class="muted">From level 3, watch both sides. People arrive and leave at the same time.</p>':''}
   <button class="settings" data-do="rules:${m}">
     <span>${isRace(m)?(m==='colour'?colourInputs[rules.colourInput]+' · ':'')+rules.stun+'s stun':(m==='low'?rules.reveal+'s reveal · ':'')+(ownClock.includes(m)?'':rules.answer+'s to answer · ')+livesText(rules.lives)}</span>
     <span>${icon('settings-2',19)} Settings</span>
   </button>
   ${action('practice:'+m,'Practice solo','play')}
   ${action('endless:'+m+(isRace(m)?':0':''),'Endless practice','rotate-ccw','white')}${m==='verse'?notice:''}`
}
export function levels(m){
  return `<h2 id="dialogTitle">Endless practice</h2>
   <p><b>${games[m].name}</b></p>
   <p>${m==='low'?'How many numbers?':m==='read'?'How many words a minute?':m==='pattern'?'How many steps?':'Which level?'}</p>
   <div class="levels">${Array.from({length:levelCount(m)},(_,i)=>`<button class="round-btn" data-do="endless:${m}:${i}" aria-label="${levelName(m,i)}">${m==='low'?lowSizes[i]:m==='read'?readSpeeds[i]:m==='pattern'?patternSizes[i]:i+1}</button>`).join('')}</div>
   <p class="muted">${m==='verse'?'Level 1 has 3 books to pick from and level 2 has 4. In level 3 you type the book, and level 4 cuts the time.':m==='read'?'You get a new story at this speed after every '+numberWord(stagesPerLevel(m))+' questions.':'You get a new puzzle at this level every time.'} No lives to lose. Keep going until you exit.</p>`
}
export function join(code,name,choice){
  return `<form id="join" class="panel">
    <h1>Join a game</h1>
    <label>Game code<input name="code" inputmode="numeric" pattern="[0-9]{6}" required placeholder="6-digit code" value="${esc(code)}" autocomplete="off" maxlength="6"></label>
    <label>Nickname<input name="nickname" placeholder="Your name" maxlength="14" required autocomplete="off" value="${esc(name)}"></label>
    <fieldset><legend>Pick an avatar</legend><div class="avatars">${avatarNames.map((n,i)=>`<label class="choice">
      <input type="radio" name="avatar" value="${i}" ${i==choice?'checked':''} aria-label="${n}"><span>${avatar(i)}</span>
    </label>`).join('')}</div></fieldset>
    <div id="joinError" role="alert"></div>
    <button type="submit" class="btn primary">Join game ${icon('arrow-right',25)}</button>
  </form>`
}
export function baseURL(r,n=0){
  if(['localhost','127.0.0.1','[::1]','0.0.0.0'].includes(location.hostname)&&r.ips?.length) {
    return location.protocol+'//'+r.ips[n%r.ips.length]+(location.port?':'+location.port:'')
  }
  return location.origin
}
export const link=(r,n=0)=>baseURL(r,n)+'/?join='+r.code
// The host needs the Start button on screen, so their list is one row of pictures.
export const lineupRow=modes=>`<div class="lineup-row">${modes.map(m=>`<span class="${m}" role="img" aria-label="${games[m].name}" title="${games[m].name}">${art(m)}</span>`).join('')}</div>`
function lineup(r){
  const {modes,repeat,order}=r.settings
  return `<div class="lobby-lineup">
    ${label((order==='random'?'Random order':'Game order')+' · '+modes.length*repeat+(modes.length*repeat===1?' round':' rounds'))}
    <div class="lineup">${modes.map(m=>`<span class="${m}">${art(m)}${games[m].name}</span>`).join('')}</div>
  </div>`
}
export function hostLobby(r,n,arrivals=[]) {
  const {repeat,modes,order}=r.settings
  const code=qrcode(0,'M')
  code.addData(link(r,n))
  code.make()
  const addr=baseURL(r,n).split('//')[1]
  const online=r.players.filter(p=>p.online).length
  return `<section class="lobby">
    <h1>Game lobby</h1>
    <div class="lobby-grid">
      <section class="panel invite">
        <h2>Scan to join</h2>
        <div class="qr">${code.createSvgTag({cellSize:6,margin:24,scalable:true})}</div>
        <div class="muted net">${icon('wifi',17)} Join the same Wi-Fi</div>
        <p class="address">${esc(addr)}${r.ips.length>1 && baseURL(r,n)!==location.origin?small('switchIP','Switch network address','rotate-ccw'):''}</p>
        <div class="rule"></div>
        ${label('Game code')}<div class="pin">${codeText(r.code)}</div>
        <button data-do="copy" class="plain">${icon('copy',18)} Copy invite link</button>
      </section>
      <div class="host-panel">
        <section class="panel">
          <div class="row"><h2>Players</h2><span class="pill online-total">${online} / ${maxPlayers} online</span></div>
          <div class="slots ${slotCount(r)>4?'many':''}">${slots(r,true,arrivals)}</div>
          ${lineupRow(modes)}
          <button class="settings" data-do="settings">
            <span>${modes.length} ${modes.length===1?'game':'games'} · ${repeat*modes.length} round${repeat*modes.length===1?'':'s'}${order==='random'?' · Random order':''}</span>
            <span>${icon('settings-2',19)} Settings</span>
          </button>
        </section>
        ${action('start',online?'Start game':'Waiting for players…',online?'play':'users-round','primary',!online)}
      </div>
    </div>
  </section>`
}
const choices=(title,name,options,current,unit='',names={})=>`<fieldset><legend>${title}</legend><div class="choices" style="grid-template-columns:repeat(${options.length},1fr)">${options.map(n=>`<label class="choice"><input type="radio" name="${name}" value="${n}" ${n===current?'checked':''}><span>${names[n]??n+unit}</span></label>`).join('')}</div></fieldset>`
// Resetting only fills in the form. Nothing changes until it is saved.
const saveButtons=`<button class="btn primary">Save settings</button>
    <button type="button" class="plain" data-do="defaults">${icon('rotate-ccw',17)} Reset to default</button>`
const ruleChoices=(rules,lives,mode,shows=key=>!mode||rulesFor(mode).includes(key))=>[
  shows('reveal')&&choices('Card reveal time (Low to High)','reveal',ruleOptions.reveal,rules.reveal,'s'),
  shows('answer')&&choices('Time to answer','answer',ruleOptions.answer,rules.answer,'s'),
  shows('lives')&&choices(lives,'lives',ruleOptions.lives,rules.lives),
  shows('colourInput')&&choices(mode?'Answer method':'Answer method (Colour Conflict)','colourInput',ruleOptions.colourInput,rules.colourInput,'',colourInputs),
  shows('stun')&&choices(mode?'Wrong answer stun':'Wrong answer stun ('+raceNames()+')','stun',ruleOptions.stun,rules.stun,'s')
].filter(Boolean).join('')
// The game is already chosen here, so only the settings that affect it are listed.
export function practiceSettings(m,rules){
  return `<h2 id="dialogTitle">Practice settings</h2><form id="practiceSettings" data-mode="${m}">
    ${ruleChoices(rules,'Lives',m)}
    <p class="muted">${isRace(m)?'A wrong answer pauses the race for you. Your settings are remembered on this device.':`Used in every game with lives that you practice, and remembered on this device.${ownClock.includes(m)?' '+games[m].name+' has its own countdown for each level.':''} Endless practice has no lives. Sudden death always has one life and less time to answer.`}</p>
    ${saveButtons}
  </form>`
}
export function settings(r) {
  const {modes:selected,repeat,order,rules}=r.settings
  return `<h2 id="dialogTitle">Game settings</h2><form id="settings">
    <fieldset><legend>Choose mini-games</legend>${modes.map(m=>`
    <label class="mode-check"><input type="checkbox" name="modes" value="${m}" ${selected.includes(m)?'checked':''}><i class="${m}">${art(m)}</i>${games[m].name}<span>${icon('check',19)}</span></label>`).join('')}</fieldset>
    ${choices('Rounds per game','repeat',[1,3,5],repeat)}
    ${choices('Game order','order',gameOrders,order,'',{fixed:'In order',random:'Random'})}
    ${ruleChoices(rules,'Lives per player')}
    <p class="muted">${raceNames()} are races with no lives. A wrong answer stuns you instead, and none of the other times apply. ${nameList(ownClock.map(m=>games[m].name))} have their own countdowns. The other rounds last until everyone is out. ${refillSummary()} Sudden death always has one life and less time to answer.</p>
    ${saveButtons}
  </form>`
}
// Always leave a visible gap for the next player, in full rows of two.
const slotCount=({players:{length}})=>length<4?4:Math.min(maxPlayers,2*Math.floor(length/2)+2)
function slots(r,host,arrivals){
  return Array.from({length:slotCount(r)},(_,i)=>{
    const p=r.players[i]
    if(!p) return `<div class="slot vacant">${icon('user-round',23)}Waiting…</div>`
    return `<div class="slot ${p.online?'online':'offline'} ${arrivals.includes(p.id)?'joined':''}"><span class="slot-face">${avatar(p.avatar)}</span><b title="${esc(p.name)}">${esc(p.name)}</b>
      ${p.id===r.me?'<small>You</small>':''}
      ${p.online?'':'<small>Offline</small>'}
      ${host?`<button data-do="kick:${p.id}" aria-label="Remove ${esc(p.name)}">${icon('x',18)}</button>`:''}
    </div>`
  }).join('')
}
export function waiting(r,arrivals=[]){
  const me=r.players.find(p=>p.id===r.me)
  return `<section class="panel waiting">
    ${label('Game '+codeText(r.code))}${avatar(me.avatar)}
    <h1>You’re in!</h1><p>Waiting for the host to start…</p>
    <div class="slots ${slotCount(r)>4?'many':''}">${slots(r,false,arrivals)}</div>
    ${lineup(r)}
  </section>`
}

// Pass '?' for any tile whose number should stay hidden.
export function board(tiles,picks=[],show=false,order=false,wrong=-1){
  const rows=lowLayouts[tiles.length]
  const columns=rows[0].length
  let i=0
  const squares=[]
  for(const [row,mask] of rows.entries()){
    for(let col=0; col<columns; col++){
      if(mask[col]==='.')continue
      const nth=picks.indexOf(i)
      const value=tiles[i]
      squares.push(`<button class="tile ${nth>=0?'picked':''} ${i===wrong?'miss':''}" data-do="tile:${i}" style="grid-row:${row+1};grid-column:${col+1}" aria-label="Row ${row+1}, column ${col+1}, ${value}" ${show||nth>=0?'disabled':''}>
        ${value}${order?`<small>${nth+1}</small>`:''}
      </button>`)
      i++
    }
  }
  return `<div class="tiles" data-size="${tiles.length}" style="--cols:${columns};--rows:${rows.length}">${squares.join('')}</div>`
}
export function lowTrack(cleared,ended=false){
  return `<div class="low-track" aria-label="${cleared} of ${lowSizes.length} sizes cleared">
    ${lowSizes.map((size,i)=>`<span class="${i<cleared?'passed':i===cleared&&!ended?'current':''}">${i<cleared?icon('check',16):size}</span>`).join('')}
  </div>`
}
export function hearts(lives,sudden=false,full=defaultRules.lives){
  const max=sudden?1:full
  return `<span class="hearts" aria-label="${lives} ${lives===1?'life':'lives'} left">${Array.from({length:max},(_,i)=>`<svg viewBox="0 0 28 26" aria-hidden="true" class="${i<lives?'full':'empty'}"><path d="M14 23.5 4 14C-4 6.4 6-3.7 14 4.8 22-3.7 32 6.4 24 14Z" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 8.5Q6.5 6 9.4 6" stroke="white" fill="none" stroke-width="2.2" stroke-linecap="round"/></svg>`).join('')}</span>`
}
// Endless practice counts answers in place of lives.
export const tally=me=>me.survived?`<span class="still-in">${me.cleared} of ${me.survived} correct</span>`:''
export const endlessTip=q=>`${levelName(q.mode,q.level)} every time · ${(q.end-q.answer)/1000}s to answer<br>No lives. Keep going until you exit.`
export function stageLabel(q){
  if(q.of)return (q.mode==='read'?'Question ':'Puzzle ')+(q.turn+1)+' of '+q.of
  if(q.mode==='read'&&!q.sudden)return 'Question '+(q.turn%stagesPerLevel(q.mode)+1)+' of '+stagesPerLevel(q.mode)
  if(q.endless)return 'Puzzle '+(q.turn+1)
  return q.sudden?'Sudden death · '+q.sudden:'Stage '+q.stage+' of '+stagesPerLevel(q.mode)
}
export const optionLetters='ABCDEF'
// Pass the right option to mark the answers, along with this player's choice.
export const optionList=(options,live=false,right=null,chosen=null)=>`<div class="options ${right===null?'':'marked'}">${options.map((text,i)=>`
  <button class="option ${i===right?'right':''} ${i===chosen?'chosen':''}" data-do="option:${i}" ${live?'':'disabled'}><i>${optionLetters[i]}</i><span>${esc(text)}</span>${i===right?icon('check',22):right!==null&&i===chosen?icon('x',22):''}</button>`).join('')}</div>`
export const cubes=(live=false)=>`<div class="cubes">${cubeNames.map((name,i)=>`<button class="cube cube-${i}" data-do="cube:${i}" aria-label="${name} cube" ${live?'':'disabled'}></button>`).join('')}</div>`
export const dots=(on,size)=>`<div class="dots ${size>12?'long':''}" aria-label="${on} of ${size} tapped">${Array.from({length:size},(_,i)=>`<i class="${i<on?'on':''}"></i>`).join('')}</div>`
// The sequence in order. A player's wrong tap is always their last one.
export function patternSteps(steps,taps=null){
  const row=(list,cls,mark)=>`<div class="steps-row ${cls} ${steps.length>8?'long':''}">${list.map((c,i)=>`<i class="cube-${c} ${mark&&i===list.length-1?'off':''}" aria-label="${cubeNames[c]}">${mark&&i===list.length-1?icon('x',20):cls?'':i+1}</i>`).join('')}</div>`
  return row(steps,'')+(taps?.length?'<p class="steps-label">You tapped</p>'+row(taps,'yours',true):'')
}
// Preserve the source punctuation and label the translation on every card.
export const scripture=text=>`<blockquote class="scripture ${text.length>170?'long':''}">${esc(text)} <small class="translation">NIV</small></blockquote>`
export const verseOptions=(options,live,right,chosen)=>optionList(options.map(i=>books[i]),live,right,chosen)
export const verseForm=()=>`<form id="verseAnswer" novalidate>
  <label>Book<input name="book" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" maxlength="40" enterkeyhint="go"></label>
  <div role="alert"></div>
  <button class="btn primary">Lock in</button>
</form>`
const letterRows={3:[1,2],4:[2,2],5:[2,3],6:[3,3]}
export function letterTiles(letters,live=false){
  let i=0
  return `<div class="letters">${letterRows[letters.length].map(n=>`<div>${Array.from({length:n},()=>{
    const l=letters[i].toUpperCase()
    return `<button class="letter" data-do="letter:${i++}" aria-label="Letter ${l}" ${live?'':'disabled'}>${l}</button>`
  }).join('')}</div>`).join('')}</div>`
}
// Tapping the bar takes back the last letter.
export const wordBar=(word,size,done=false)=>done
  ?`<div class="word-bar done"><b>${word.toUpperCase()}</b><i>${icon('check',22)}</i></div>`
  :`<button class="word-bar" data-do="erase" aria-label="Your word. Tap to remove the last letter.">${wordSlots(word,size)}</button>`
export const wordSlots=(word,size)=>Array.from({length:size},(_,i)=>`<span>${word[i]?.toUpperCase()||''}</span>`).join('')
// Answers are checked as they are typed, so there is no key to submit them.
export const numberPad=()=>`<div class="pad number-pad">
  ${[1,2,3,4,5,6,7,8,9,0].map(k=>`<button data-do="key:${k}" class="key">${k}</button>`).join('')}
  <button data-do="erase" class="key erase" aria-label="Backspace">${icon('delete',25)}</button>
</div>`
export function keypad(){
  return `<div class="pad">
    ${[1,2,3,4,5,6,7,8,9,'erase',0,'submit'].map(k=>`<button data-do="${Number.isInteger(k)?'key:'+k:k}" class="key ${k}" ${k==='erase'?'aria-label="Backspace"':''} ${k==='submit'?'disabled':''}>${k==='erase'?icon('delete',25):k==='submit'?'Lock in':k}</button>`).join('')}
  </div>`
}

// What happens to the round on screen if the host ends the match now.
export function endText({phase,index,question}){
  if(phase==='round'&&question.held)return index?'This round won’t count. Everyone will see the final scores so far.':'Nothing has been played yet, so everyone will go back to the lobby.'
  return (phase==='round'?'This round counts as it stands. ':'')+'Everyone will see the final scores so far.'
}
function scoreboard(r,final=false) {
  const sorted=[...r.players].sort((a,b)=>b.score-a.score)
  return `<div class="scores ${many(sorted)}" style="--rows:${Math.ceil(sorted.length/2)}">${sorted.map(p=>{
    const place=sorted.findIndex(s=>s.score===p.score)+1
    const info=p.result
    // The final scores don't mention a single round, and may come before one has a result.
    const detail=final?'':info.done!==undefined
      ? ordinal(info.place)+' · '+(info.time!=null?raceTime(info.time):info.done+' of '+raceTarget(r.question?.mode)+' done')
      : info.survived!==undefined
      ? (info.winner?'1st · ':'')+info.survived+' '+(info.survived===1?'stage':'stages')+' survived'
      : info.ms===null?'No answer':`Answered ${info.value} · ${(info.ms/1000).toFixed(2)}s`
    return `<div class="score-row ${p.id===r.me?'my-score':''}">
      <span class="place">${place}</span>${avatar(p.avatar)}
      <div class="who"><b>${esc(p.name)}${p.id===r.me?' (you)':''}</b>
      <small>${final?`Scored in ${p.wins} / ${r.total} ${r.total===1?'round':'rounds'}`:detail}</small></div>
      ${final?'':`<span class="gain ${info.points>0?'won':''}">+${info.points}</span>`}
      <b>${points(p.score)}</b>
    </div>`
  }).join('')}</div>`
}
function reveal(q) {
  const answer=solution(q)
  if(q.mode==='low') return `<h2>Correct order</h2>${board(q.data.tiles,answer,true,true)}
    <b>${answer.map(i=>q.data.tiles[i]).join(' → ')}</b>`
  if(q.mode==='word') return `<h2>The word was</h2>${wordBar(answer,q.data.size,true)}`
  if(q.mode==='verse') return `<h2>${placeText(q.data.place)}</h2>${scripture(q.data.text)}`
  if(q.mode==='pattern') return `<h2>The pattern was</h2>${patternSteps(answer)}`
  if(q.mode==='read') return `<h2>${esc(q.data.ask)}</h2><strong>${esc(q.data.options[answer])}</strong>`
  if(q.mode==='box') return `<h2>${answer} boxes</h2>${grid(q.data.boxes,true)}`
  const entered=q.data.waves.reduce((n,w)=>n+w.enter,0)
  const left=q.data.waves.reduce((n,w)=>n+w.leave,0)
  return `<h2>${answer} inside</h2><div class="head-reveal">${street({initial:answer},0)}</div><p class="equation">${q.data.initial} + ${entered} in − ${left} out = ${answer}</p>`
}
function survivalSummary(r,me) {
  const winners=r.players.filter(p=>p.result.place===1)
  const survived=(me||winners[0]).result.survived
  const title=!r.question.competitive?'Survival run':winners.length>1?'Shared first place':'Last player standing'
  return `<h2>${title}</h2>
    <div class="low-leaders ${many(winners)}">${winners.map(p=>avatar(p.avatar)).join('')}</div>
    <strong>${winners.length>4?winners.length+' players':winners.map(p=>esc(p.name)).join(' · ')}</strong>
    <p>${me?'You survived ': 'Survived '}${survived} ${survived===1?'stage':'stages'}</p>
    ${me?`<b>+${me.result.points} points</b>`:''}`
}
function raceSummary(r,me) {
  const [first]=[...r.players].sort((a,b)=>a.result.place-b.result.place)
  const score=({time,done})=>time!=null?raceTime(time):done+' of '+raceTarget(r.question?.mode)+' done'
  if(!first.result.done)return '<h2>No answers this time</h2>'
  return `<h2>${!r.question.competitive?'Race run':first.result.time!=null?'First to finish':'Furthest ahead'}</h2>
    <div class="low-leaders">${avatar(first.avatar)}</div>
    <strong>${esc(first.name)}</strong>
    <p>${score(first.result)}</p>
    ${me?`<b>${me===first||!r.question.competitive?'':'You came '+ordinal(me.result.place)+' · '+score(me.result)+' · '}+${me.result.points} points</b>`:''}`
}
function raceRun({time},mode) {
  return `<h2>Your time</h2><strong>${raceTime(time)}</strong><p>${(time/raceTarget(mode)/1000).toFixed(1)}s per ${mode==='colour'?'word':'question'}</p>`
}
function endlessResult(q,me){
  const {mode,level}=q,race=isRace(mode),right=race?me.done:me.cleared
  const score=Math.round(100*me.cleared/me.survived),unit=mode==='colour'?'word':'question'
  return `<section class="results">
    ${label('Endless practice · '+games[mode].name)}
    <h1>${race?right:right+' of '+me.survived} correct${right?'!':''}</h1>
    <div class="results-grid solo">
      <div class="panel reveal endless-run ${mode}">${race?`<h2>Your pace</h2><strong>${(me.at/me.done/1000).toFixed(1)}s</strong><p>per ${unit}</p>`:`
        <h2>Accuracy</h2><strong>${score}%</strong><span class="score-bar" style="--score:${score}"><i></i></span>
        <dl class="stats">
          <div><dt>Best streak</dt><dd>${me.best}</dd></div>
          <div><dt>Time per right answer</dt><dd>${right?(me.rightTime/right/1000).toFixed(1)+'s':'–'}</dd></div>
        </dl>`}</div>
      <div class="solo-actions">
        <b>${race?right+' '+unit+(right===1?'':'s')+' in '+raceTime(me.at):levelName(mode,level)}</b>
        ${action('endless:'+mode+':'+level,'Play again','rotate-ccw')}
        ${race?'':action('endless:'+mode,'Change level','settings-2','white')}
        ${action('home','Back home','house','white')}</div>
    </div>
  </section>`
}
// Pass the run's high score details. Matches and older results don't have any.
function recordNote(record){
  if(!record)return ''
  if(!record.counts)return '<p class="record-note">High scores only count on the default settings.</p>'
  return record.beaten?`<p class="record-note new">${icon('trophy',20)} New high score!</p>`:`<p class="record-note">High score: ${record.text}</p>`
}
export function result(r,solo=false) {
  const q=r.question, host=r.me==='host',me=r.players.find(p=>p.id===r.me)
  if(q.endless)return endlessResult(q,me)
  const last=r.index===r.total-1
  const low=q.mode==='low',race=isRace(q.mode)
  const headline=race?solo?'You finished!':'Race results':solo?`You survived ${me.result.survived} ${me.result.survived===1?'stage':'stages'}!`:
    q.sudden?'Sudden death results':'Survival results'
  return `<section class="results">
    ${label((solo?'Practice':'Round '+(r.index+1)+' / '+r.total)+' · '+games[q.mode].name)}
    <h1>${headline}</h1>
    <div class="results-grid ${solo?'solo':''}">
      <div class="panel reveal ${solo?q.mode:'low'}">${race?solo?raceRun(me.result,q.mode):raceSummary(r,me):!solo?survivalSummary(r,me):reveal(q)}</div>
      ${solo?`<div class="solo-actions">
      ${race?`<b>${raceTarget(q.mode)} ${q.mode==='colour'?'words':'questions'}</b>`:`<b>${low?q.data.size+' numbers':'Level '+(q.level+1)} · ${stageLabel(q)}</b>
      <p>${me.result.ms===null?'No answer locked in':`${q.mode==='verse'?'Your answer · '+placeText([me.result.value]):Array.isArray(me.result.value)?'Your taps · '+me.result.value.map(i=>q.mode==='pattern'?cubeNames[i]:q.data.tiles[i]).join(' → '):'Your answer · '+(q.mode==='read'?esc(q.data.options[me.result.value]):String(me.result.value).toUpperCase())} (${(me.result.ms/1000).toFixed(2)}s)`}</p>`}
      ${recordNote(r.record)}
      ${action('practice:'+q.mode,'Play again','rotate-ccw')}${action('home','Back home','house','white')}</div>`:`
      <div class="ranking"><div class="panel"><h2>Leaderboard</h2>${scoreboard(r)}</div>
        ${host?action('next',last?'Final scores':'Next round',last?'trophy':'arrow-right'):'<p class="muted">Waiting for the host…</p>'}
      </div>`}
    </div>
  </section>`
}
export const confetti=()=>`<div class="confetti" aria-hidden="true">${Array.from({length:58},(_,i)=>`<i style="left:${(i*43)%100}%;background:${colors[i%6]};animation-delay:${(i%17)*.09}s;animation-duration:${2+(i%7)*.24}s"></i>`).join('')}</div>`
// Match the scoreboard's competition ranks. A tie shares one step, skipping the next rank.
export function podium(players){
  const sorted=[...players].sort((a,b)=>b.score-a.score)
  if(!sorted[0]?.score)return ''
  const steps=[]
  for(let i=0;i<Math.min(3,sorted.length);){
    const rank=i+1,score=sorted[i].score,group=sorted.filter(p=>p.score===score)
    const names=group.map(p=>esc(p.name)).join(' &amp; ')
    const title=group.length>1?group.length+' tied':names
    steps.push(`<div class="podium-step rank-${rank}" aria-label="${ordinal(rank)} · ${names} · ${points(score)}">
      <div class="medallists">${rank===1?icon('crown',28):''}${group.slice(0,3).map(p=>avatar(p.avatar)).join('')}</div>
      <b title="${names}">${title}</b>
      <div class="plinth"><strong>${ordinal(rank)}</strong><span>${points(score)} pts</span></div>
    </div>`)
    i+=group.length
  }
  return `<div class="podium">${steps.join('')}</div>`
}
export function final(r){
  const top=Math.max(...r.players.map(p=>p.score))
  const winners=r.players.filter(p=>p.score===top)
  const title=top===0?'Game over!':winners.length>1?'It’s a tie!':esc(winners[0].name)+' wins!'
  return `<section class="final">
    ${top?confetti():''}
    ${r.planned?label('Ended early · '+r.total+' of '+r.planned+' rounds'):''}
    <h1>${title}</h1>${podium(r.players)}<div class="panel"><h2>Final scores</h2>${scoreboard(r,true)}</div>
    ${r.me==='host'?action('lobby','Play again','rotate-ccw'):'<p>Waiting for the host…</p>'}
  </section>`
}
