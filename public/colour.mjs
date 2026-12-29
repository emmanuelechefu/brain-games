import {shuffle} from './shuffle.mjs'

// Clockwise from the top. The same directions apply on all devices.
export const colours=['Red','Blue','Yellow','Green']
export const colourLength=30
export const colourInputs={swipe:'Swipe',choice:'Multiple choice'}
export const colourTip=rules=>rules.colourInput==='choice'
  ? 'Tap a colour name or press A–D or 1–4.'
  : 'Swipe towards the colour, tap a direction or use the arrow keys.'

// In Daily training, each mistake stuns you for a second longer than the last, so it pays to
// hold back and look. "misses" counts this one.
export const longestStun=5
export const growingStun=(misses,first)=>Math.min(longestStun,first+misses-1)

export function makeColours(previous){
  const cards=[]
  // Deal every pairing once before reshuffling. Avoid a repeat across decks.
  const pairs=colours.flatMap((_,ink)=>colours.filter(word=>word!==colours[ink]).map(word=>({ink,word})))
  while(cards.length<colourLength){
    shuffle(pairs)
    const last=cards.at(-1)||previous
    if(last&&pairs[0].ink===last.ink&&pairs[0].word===last.word)pairs.push(pairs.shift())
    cards.push(...pairs.slice(0,colourLength-cards.length))
  }
  return cards
}
