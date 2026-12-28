// Pattern Memory lights four cubes in a sequence, which players tap back.
// Steps in the sequence at each of the 10 levels: 4 at first, then two more every time.
export const patternSizes=Array.from({length:10},(_,level)=>level*2+4)
// Long patterns take a while just to tap, so each step past the eighth adds a second.
export const extraTime=size=>Math.max(0,size-8)*1000
// In reading order: top left, top right, bottom left, bottom right.
export const cubeNames=['Red','Blue','Green','Yellow']

const lead=600,stepTime=650,litTime=430
export const patternTime=size=>lead+size*stepTime
// Any cube can follow any other, but never the same one three times in a row.
export function makePattern(size){
  const steps=[]
  while(steps.length<size){
    const cube=Math.floor(Math.random()*4)
    if(steps.at(-1)!==cube||steps.at(-2)!==cube)steps.push(cube)
  }
  return steps
}
// The step that is lit this long after the sequence began, or -1 in the gaps between.
export function litStep(size,elapsed){
  const at=elapsed-lead,step=Math.floor(at/stepTime)
  return at>=0&&step<size&&at%stepTime<litTime?step:-1
}
