// The Daily training, progress and high score pages.
import {icon} from './icons.mjs'
import {art,mascot} from './art.mjs'
import {games,modes} from './game.mjs'
import {action,label,confetti} from './views.mjs'
import {skills,drills,lineup,briefing,isFirst,drillDetail,gamesPerDay,dayKey,dayNumber,dayScore,streak,skillScores,suggestions,recentDays,verdict} from './training.mjs'
import {recordText,reached} from './records.mjs'

const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const weekday=key=>weekdays[new Date(dayNumber(key)*86400000).getUTCDay()]
// "28 Dec", with the year once it isn't this one.
function shortDate(key,today=dayKey()){
  const [year,month,day]=key.split('-').map(Number)
  return day+' '+months[month-1]+(key.slice(0,4)===today.slice(0,4)?'':' '+year)
}
export const dateText=(key,today)=>weekday(key)+' '+shortDate(key,today)
export function dayName(key,today=dayKey(),name=dateText){
  const ago=dayNumber(today)-dayNumber(key)
  return ago===0?'Today':ago===1?'Yesterday':name(key,today)
}
const skillOf=mode=>skills[drills[mode].skill].name
const chip=mode=>`<i class="chip ${mode}">${art(mode)}</i>`
const bar=score=>`<span class="score-bar" style="--score:${score}"><i></i></span>`
const deviceNote=(what,button,more='')=>`<p class="device-note">${what} on this device only.${more}</p>${button}`
const clearButton=(what,text)=>`<button class="plain" data-do="clear:${what}">${icon('trash-2',16)} ${text}</button>`

// Today's games in order, with a score under each finished one.
const drillSteps=(plan,played)=>`<ol class="drill-steps">${plan.map((mode,i)=>{
  const done=played[i],now=i===played.length
  return `<li class="${done?'done':now?'now':''} ${i===played.length-1?'latest':''}" ${now?'aria-current="step"':''}><div class="stop">${chip(mode)}${done?icon('check',16):''}</div><b>${done?done.score+'%':now?'Next':'–'}</b><small>${skillOf(mode)}</small></li>`
}).join('')}</ol>`
// The page before each game. It explains the next one and waits for the player.
const heading=(date,again)=>label((again?'Extra':'Daily')+' training · '+dateText(date))
export function training({date,games:played,again=false},days=[]){
  const plan=lineup(date),next=plan[played.length],last=played.at(-1),{text,tip}=briefing(next,isFirst(next,days))
  return `<section class="training">
    ${heading(date,again)}
    ${last?`<div class="skill-result">
      <h1>${skillOf(last.mode)} <span>${last.score}%</span></h1>
      <p class="training-lead">${games[last.mode].name} · ${drillDetail(last)}</p>
      ${bar(last.score)}
    </div>`:`<h1>Train your brain</h1>
    <p class="training-lead">Five quick games, one for each brain skill. It takes about five minutes.</p>`}
    ${drillSteps(plan,played)}
    <div class="panel drill">
      <div class="swatch ${next}">${art(next)}</div>
      <div class="drill-text">
        ${label('Game '+(played.length+1)+' of '+plan.length+' · '+skillOf(next))}
        <h2>${games[next].name}</h2>
        <p>${text}</p>
        <p class="muted">${tip}</p>
      </div>
      ${action('train','Start','play')}
    </div>
  </section>`
}

function comparison(score,earlier){
  if(!earlier.length)return 'This is your first training. Come back tomorrow to see how you change.'
  if(score>Math.max(...earlier.map(dayScore)))return 'That’s your best yet!'
  const change=score-dayScore(earlier.at(-1))
  return change?`${change>0?'Up':'Down'} ${Math.abs(change)}% since last time.`:'The same as last time.'
}
// These are goals within Brain Rush, independent of how the five games are scored.
function brainScore(score,note){
  const goal=score<50?50:score<70?70:80
  const reached=score>=goal
  const gap=goal-score
  const left=gap+(gap===1?' point':' points')
  const message=reached?'You’ve reached Brain Rush’s top tier!':
    goal===80?`Just ${left} to Brain Rush’s top tier!`:
    goal===70?`You’ve hit 50%! Keep going for 70%.`:
    gap<=5?`So close! Just ${left} to 50%.`:'Keep practising! Aim for 50% next.'
  return `<h2>Brain strength</h2>
    <strong class="brain-score">${score}<small>%</small></strong>
    <div class="strength-meter" style="--goal:${goal}%">
      ${bar(score)}
      <span class="strength-marker${reached?' achieved':''}">${icon(reached?'trophy':'star',16)}${goal}%${reached?'+':''}</span>
    </div>
    <p class="strength-tip">${message}</p>
    <p class="strength-note"><b>${verdict(score)}</b> ${note}</p>`
}
// Always in the same order as the chart, so days are easy to compare.
const bySkill=games=>Object.keys(skills).map(id=>games.find(g=>drills[g.mode].skill===id))
const breakdown=day=>`<ul class="breakdown">${bySkill(day.games).map(g=>`<li>${chip(g.mode)}
  <div><b>${skillOf(g.mode)}</b><small>${games[g.mode].name}<br>${drillDetail(g)}</small>${bar(g.score)}</div>
  <strong>${g.score}%</strong></li>`).join('')}</ul>`
// The end of a training, or today's result when it is already done.
function awards(day,earlier,best){
  const run=streak([...earlier,day],day.date)
  const badges=[]
  if(!earlier.length)badges.push(['star','First training'])
  if(best)badges.push(['trophy','New personal best'])
  if(run===3||run%7===0)badges.push(['zap',run+' days in a row'])
  const perfect=day.games.filter(g=>g.score===100)
  if(perfect.length)badges.push(['crown',perfect.length===1?'Perfect '+skillOf(perfect[0].mode):perfect.length+' perfect skills'])
  return badges.length?`<div class="awards">${badges.map(([img,text])=>`<span>${icon(img,20)}${text}</span>`).join('')}</div>`:''
}

export function trained(day,days,again=false){
  const score=dayScore(day),earlier=days.filter(d=>d.date<day.date),kept=days.find(d=>d.date===day.date)
  const best=!again&&earlier.length>0&&score>Math.max(...earlier.map(dayScore))
  return `<section class="training trained">
    ${best?confetti():''}
    ${heading(day.date,again)}
    <h1>${again?'Extra training done!':'Training complete!'}</h1>
    ${again?'':awards(day,earlier,best)}
    <div class="training-grid">
      <div class="panel brain">${mascot}${brainScore(score,again&&kept?`This one was for practice, so today’s score stays at ${dayScore(kept)}%.`:comparison(score,earlier))}</div>
      <div class="panel skill-results"><h2>Skill results</h2>${breakdown(day)}</div>
    </div>
    <div class="actions training-actions">${action('progress','See your progress','chart-column')}${action('home','Back home','house','white')}</div>
    <button class="plain" data-do="again">${icon('rotate-ccw',17)} Train again</button>
    <p class="device-note">Only your first training each day counts. The next one opens tomorrow.</p>
  </section>`
}

// One spoke for each skill, from 0% in the middle to 100% at the edge. "Usual" is filled in,
// and one day can be drawn over it to compare.
export function radar(usual,day=null){
  const cx=180,cy=146,reach=100
  const point=(i,score)=>{
    const angle=(2*i/usual.length-.5)*Math.PI,d=reach*score/100
    return [cx+d*Math.cos(angle),cy+d*Math.sin(angle)].map(n=>+n.toFixed(1))
  }
  const shape=scores=>scores.map((score,i)=>point(i,score).join()).join(' ')
  const dots=(scores,cls)=>scores.map((score,i)=>{const [x,y]=point(i,score);return `<circle class="${cls}" cx="${x}" cy="${y}" r="5"/>`}).join('')
  const list=scores=>scores.map(({name,score})=>name+' '+score+'%').join(', ')
  const names=usual.map(({name,score},i)=>{
    const [x,y]=point(i,100),side=Math.sign(Math.round((x-cx)/60)),low=y>cy+40
    const tx=x+(low?side*6:side*12),ty=i===0?y-27:low?y+23:y-3
    return `<text class="spoke" x="${tx}" y="${ty}" text-anchor="${low||!side?'middle':side>0?'start':'end'}">${name}<tspan class="spoke-score${day?' selected':''}" x="${tx}" dy="18">${day?day[i].score:score}%</tspan></text>`
  }).join('')
  return `<svg class="radar" viewBox="0 0 360 296" role="img" aria-label="${day?'Usual scores: ':'Scores: '}${list(usual)}.${day?' Chosen day: '+list(day)+'.':''}">
    <g class="radar-grid">${[25,50,75,100].map(n=>`<polygon points="${shape(usual.map(()=>n))}"/>`).join('')}${usual.map((_,i)=>`<path d="M${cx} ${cy}L${point(i,100).join(' ')}"/>`).join('')}</g>
    <g class="radar-layer"><polygon class="radar-usual" points="${shape(usual.map(s=>s.score))}"/>${dots(usual.map(s=>s.score),'radar-usual-dot')}</g>
    ${day?`<g class="radar-layer chosen"><polygon class="radar-day" points="${shape(day.map(s=>s.score))}"/>${dots(day.map(s=>s.score),'radar-day-dot')}</g>`:''}
    ${names}
  </svg>`
}
// The chart and its key, for the chosen day.
export function skillChart(days,date){
  const usual=skillScores(days),day=days.find(d=>d.date===date),count=Math.min(recentDays,days.length)
  if(days.length<2)return radar(usual)+'<p class="chart-key"><span><i class="key-usual"></i>Your first training</span></p>'
  return radar(usual,skillScores([day]))+`<p class="chart-key"><span><i class="key-usual"></i>Average of your last ${count}</span><span><i class="key-day"></i>${dayName(date)}</span></p>`
}
export const dayDetail=day=>`<h3>${dateText(day.date)}<span>${dayScore(day)}%</span></h3>${breakdown(day)}`
// Each point represents a completed session. Missed days are blank in the calendar.
function dayStrip(days,date){
  const points=days.map((day,i)=>[i*44+22,100-dayScore(day)].join()).join(' ')
  const width=days.length*44
  return `<div class="day-chart">
    <div class="day-scale" aria-hidden="true"><span>100</span><span>50</span><span>0</span></div>
    <div class="day-strip"><div class="history" style="width:${width}px">
      <svg viewBox="0 0 ${width} 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="22,100 ${points} ${width-22},100" fill="#efeaff"/>
        <polyline points="${points}" fill="none" stroke="#7651f6" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      </svg>
      ${days.map(day=>{
        const score=dayScore(day)
        return `<button class="day" data-do="day:${day.date}" aria-pressed="${day.date===date}" aria-label="${dateText(day.date)}, ${score}%" style="--score:${score}">
          <b>${score}%</b><i></i><span>${+day.date.slice(8)}<small>${months[+day.date.slice(5,7)-1]}</small></span>
        </button>`
      }).join('')}
    </div></div>
  </div>`
}

export function calendar(days,date,month=date.slice(0,7),today=dayKey()){
  const [year,m]=month.split('-').map(Number)
  const key=offset=>new Date(Date.UTC(year,m-1+offset,1)).toISOString().slice(0,7)
  const first=new Date(Date.UTC(year,m-1,1)).getUTCDay()
  const length=new Date(Date.UTC(year,m,0)).getUTCDate()
  const sessions=new Map(days.map(d=>[d.date,dayScore(d)]))
  const earliest=days[0].date.slice(0,7),latest=(days.at(-1).date>today?days.at(-1).date:today).slice(0,7)
  const nav=(offset,name,arrow)=>`<button data-do="month:${key(offset)}:${offset}" aria-label="${name} month" ${key(offset)<earliest||key(offset)>latest?'disabled':''}>${icon(arrow,18)}</button>`
  const cells=Array.from({length},(_,i)=>{
    const day=month+'-'+String(i+1).padStart(2,'0')
    const current=day===today?'aria-current="date"':''
    if(!sessions.has(day))return `<span ${current}>${i+1}</span>`
    return `<button data-do="calendar:${day}" aria-pressed="${day===date}" ${current} aria-label="${dateText(day,today)}, ${sessions.get(day)}%">${i+1}</button>`
  }).join('')
  return `<div class="month-nav">${nav(-1,'Previous','arrow-left')}<h3 aria-live="polite">${months[m-1]} ${year}</h3>${nav(1,'Next','arrow-right')}</div>
    <div class="month-days">${weekdays.map(w=>`<small>${w}</small>`).join('')}${'<span></span>'.repeat(first)}${cells}</div>
    <p class="month-key">Trained <span>Selected</span></p>`
}
function workOn(days){
  const list=suggestions(days),strongest=skillScores(days).sort((a,b)=>b.score-a.score)[0]
  return `<h2>What to work on</h2>
    ${list.length?`<div class="advice-list">${list.map(({name,score,mode,advice},i)=>`<article class="advice">${chip(mode)}
      <div><b>${name} · ${score}%</b><p>${i?'':'Your weakest skill right now. '}${advice}</p>
      <button class="plain" data-do="about:${mode}">Practice ${games[mode].name} ${icon('arrow-right',17)}</button></div>
    </article>`).join('')}</div>`:'<p class="advice-none">Every skill is strong right now. Keep training to stay sharp.</p>'}
    <p class="strongest">${icon('star',19)}<span>Your strongest skill is <b>${strongest.name}</b> at ${strongest.score}%.</span></p>`
}
export function progress(days,date=days.at(-1)?.date,today=dayKey(),counted=false){
  if(!days.length)return `<section class="training">
    <h1>Your progress</h1>
    <div class="panel empty">${mascot}<h2>Nothing here yet</h2>
      <p>Finish your first Daily training to see your brain strength, a chart of your five brain skills and what to work on.</p>
      ${action('training','Go to Daily training','play')}</div>
  </section>`
  const latest=days.at(-1),scores=days.map(dayScore),run=streak(days,today)
  const stats=[['Average',Math.round(scores.reduce((a,b)=>a+b)/scores.length)+'%'],['Best',Math.max(...scores)+'%'],['Day streak',run],['Trainings',days.length]]
  return `<section class="training progress-page">
    <h1>Your progress</h1>
    <div class="training-grid">
      <div class="panel brain">${label(dayName(latest.date,today))}${brainScore(scores.at(-1),comparison(scores.at(-1),days.slice(0,-1)))}
        <dl class="stats">${stats.map(([text,value])=>`<div><dt>${text}</dt><dd>${value}</dd></div>`).join('')}</dl></div>
      <div class="panel skills"><h2>Your brain skills</h2><div class="skill-chart">${skillChart(days,date)}</div></div>
      <div class="panel previous"><h2>Training history</h2>
        <p class="history-tip">Each point is one completed training. Select a score or a date to see your results.</p>
        ${dayStrip(days,date)}
        <div class="previous-days">
          <div class="calendar">${calendar(days,date,date.slice(0,7),today)}</div>
          <div class="day-detail" aria-live="polite">${dayDetail(days.find(d=>d.date===date))}</div>
        </div>
      </div>
      <div class="panel work-on">${workOn(days)}</div>
    </div>
    ${deviceNote('Just for fun, not a medical test. Your progress is saved',clearButton('training','Clear progress'),counted?' This website only counts score ranges, anonymously.':'')}
  </section>`
}

export function records(saved,today=dayKey()){
  const played=modes.filter(mode=>saved[mode]).length
  return `<section class="training records-page">
    <h1>High scores</h1>
    <p class="training-lead">Your best <b>Practice solo</b> runs on the default settings. Tap a game to play it.</p>
    <ul class="panel records">${modes.map(mode=>{
      const record=saved[mode],far=record&&reached(mode,record)
      return `<li><button class="record" data-do="about:${mode}">${chip(mode)}
        <span><b>${games[mode].name}</b><small>${record?(far?far+' · ':'')+dayName(record.date,today,shortDate):'Not played yet'}</small></span>
        <strong class="${record?'':'none'}">${record?recordText(mode,record):'–'}</strong></button></li>`
    }).join('')}</ul>
    ${deviceNote('High scores are saved',played?clearButton('records','Clear high scores'):'')}
  </section>`
}
// The row on the main menu, between the title and the list of games.
export function menuNote({days,current},today=dayKey()){
  const done=days.find(day=>day.date===today)
  if(done)return 'Today: '+dayScore(done)+'%'
  return current?.date===today&&current.games.length?current.games.length+' of '+gamesPerDay+' done today':gamesPerDay+' quick games'
}
