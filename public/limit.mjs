// Finds the hardest size a player can manage: the one they get right about half the time.
// The game picks each size as it goes. This looks back over all of them afterwards, so the
// order they came in doesn't matter.

// Only went wrong on one of the last two taps.
export const nearMiss=(size,right)=>right<size&&right>=size-2

// In games that ask for a total, being one out is the near miss.
export const offByOne=(answer,right)=>Math.abs(answer-right)===1

// How often anyone slips on an easy one.
const slips=.05
const chance=(limit,size,spread,luck)=>luck+(1-luck-slips)/(1+Math.exp((size-limit)/spread))
// Each try is {size,credit}, where credit is 1 for right and a half for a near miss. A miss is
// worth nothing, unless the game gives some for the "share" they got right. "range" is how far
// out the limit could still be. The limit is held close to the biggest size they got right, or
// the smallest they tried if none were (one less, if part of it counts).
// That doesn't hold back players who have done the hardest level there is, so pass "open" then.
// "spread" is how quickly sizes past the limit get too hard, and "past" is how far beyond their
// biggest right answer the limit may be. "luck" is the chance of getting a hard one right anyway.
export function findLimit(tries,{from,to,open=false,spread=.6,past=.2,luck=.01,step=.1}){
  const limits=Array.from({length:Math.round((to-from)/step)+1},(_,i)=>from+i*step)
  const weights=limits.map(limit=>tries.reduce((w,{size,credit})=>{
    const p=chance(limit,size,spread,luck)
    return w*p**credit*(1-p)**(1-credit)
  },1))
  const total=weights.reduce((a,b)=>a+b,0)
  const limit=limits.reduce((sum,l,i)=>sum+l*weights[i],0)/total
  // Getting part of a bigger size right takes them towards it, and most of it takes them there.
  const proven=Math.max(...tries.filter(t=>t.credit===1).map(t=>t.size),Math.min(...tries.map(t=>t.size))-(tries[0].share==null?0:1))
  return {limit:open?limit:Math.min(limit,Math.max(proven+past,...tries.filter(t=>t.share<1&&t.size>proven).map(t=>proven+1.4*t.share))),range:Math.sqrt(limits.reduce((sum,l,i)=>sum+(l-limit)**2*weights[i],0)/total)}
}
