// Speed Read shows a story one word at a time (RSVP), then asks a few questions about it.
import {passages} from './passages.mjs'
import {shuffle,dealer} from './shuffle.mjs'

// Words a minute at each level.
export const readSpeeds=[100,200,300,400,500,600,700,800,900,1000]
// "Ready" holds the reader's eye in place before the first word, and the last word gets a beat.
export const readLead=1200
const readTail=300
export const wordGap=speed=>60000/speed
// Daily training goes from a slow read to a very fast one.
export const trainingSpeeds=[100,200,300,400,500,600]
export const storyWords=text=>text.match(/\S+/g)
// A word before a comma stays up for one word longer, and the end of a sentence for two, so
// there's time to take it in. The limits stop slow stories from dragging. "Mr." isn't an ending.
export function pauseAfter(word,speed){
  if(/^(Mr|Mrs|Ms|Dr|St)\.$/.test(word))return 0
  if(/[.!?…]["'”’)]*$/.test(word))return Math.min(600,2*wordGap(speed))
  return /[,;:]["'”’)]*$/.test(word)?Math.min(300,wordGap(speed)):0
}
// When each word appears, counted from the start of the story, and when the story is over.
export function storyPlan(text,speed){
  const words=storyWords(text)
  let end=readLead
  const starts=words.map((word,i)=>{
    const start=end
    end+=wordGap(speed)+(i<words.length-1?pauseAfter(word,speed):readTail)
    return start
  })
  return {words,starts,end}
}
export const storyTime=(text,speed)=>Math.round(storyPlan(text,speed).end)
export const readTime=(text,level)=>storyTime(text,readSpeeds[level])

export const drawStory=dealer(passages.keys())
// Each story has more questions than a level asks, so it can play differently next time.
export function newStory(count){
  const story=drawStory(),all=[...passages[story].questions.keys()]
  return {story,asks:shuffle(all).slice(0,count).sort(),step:0}
}
export function storyQuestion({story,asks,step}){
  const {text,questions}=passages[story],[ask,...options]=questions[asks[step]]
  const order=shuffle([...options.keys()])
  return {story,asks,step,text,ask,options:order.map(i=>options[i]),right:order.indexOf(0)}
}

// The red focus letter sits a little left of the middle, further in for longer words.
export function focusIndex(word){
  const letters=[...word.matchAll(/[\p{L}\p{N}]/gu)].map(m=>m.index),n=letters.length
  return letters[n<2?0:n<6?1:n<10?2:n<14?3:4]??0
}
