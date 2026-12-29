// Head Count in Daily training has seven levels with more and more people. Nothing else changes,
// so every group takes the same time. In "both" of a level's groups, people arrive and leave
// at once, and "people" is how many cross in total.
import {trafficStart} from './game.mjs'
import {shuffle} from './shuffle.mjs'

export const crowdStep=1500
export const crowdLevels=[
  {groups:3,both:0,people:5},
  {groups:4,both:0,people:6},
  {groups:4,both:2,people:11},
  {groups:5,both:3,people:15},
  {groups:5,both:5,people:20},
  {groups:6,both:6,people:23},
  {groups:7,both:7,people:27}
]
const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1))
export const crossing=waves=>waves.reduce((n,w)=>n+w.enter+w.leave,0)

function walk({groups,both}){
  const initial=rand(3,6),waves=[]
  let inside=initial
  for(const double of shuffle(Array.from({length:groups},(_,i)=>i<both))){
    const arriving=Math.random()<.5,most=double?3:2
    const enter=double||arriving?rand(1,most):0,leave=double||!arriving?rand(1,most):0
    waves.push({enter,leave,right:Math.random()<.5})
    // People leave before the new ones are inside, so there must be enough of them.
    if(leave>inside)return null
    inside+=enter-leave
    if(inside<1||inside>10)return null
  }
  return {initial,waves}
}
// Groups that cancel out are too easy to follow at the start or twice running.
const lively=waves=>waves.some(w=>w.enter)&&waves.some(w=>w.leave)&&waves.every((w,i)=>w.enter!==w.leave||i>0&&waves[i-1].enter!==waves[i-1].leave)
// Puzzles on the same level differ by one person at most, so none is much harder than another.
export function makeCrowd(level){
  const {people,groups}=crowdLevels[level]
  for(;;){
    const crowd=walk(crowdLevels[level])
    if(crowd&&lively(crowd.waves)&&Math.abs(crossing(crowd.waves)-people)<=1)return {data:{...crowd,step:crowdStep},duration:trafficStart+groups*crowdStep+350}
  }
}
