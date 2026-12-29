// High scores: the best Practice solo run of each game on its default settings.
import {defaultRules,rulesFor,modes,levelCount,levelShort,regularStages,stagesPerLevel} from './game.mjs'
import {isRace,raceTime} from './race.mjs'

// Only the settings that change this game matter. Quick Math ignores lives, for example.
export const onDefaults=(mode,rules)=>rulesFor(mode).every(key=>rules[key]===defaultRules[key])
// Races keep the fastest time. The other games keep the most stages survived.
export const beats=(mode,run,record)=>isRace(mode)?!record||run.time<record.time:run.stages>(record?.stages??0)
export const recordText=(mode,{time,stages})=>isRace(mode)?raceTime(time):stages+(stages===1?' stage':' stages')
// How far a run got. Surviving a stage always leads to the next one, so the count says where.
export function reached(mode,{stages}){
  if(isRace(mode))return ''
  if(stages>=regularStages(mode))return 'Sudden death'
  return levelShort(mode,Math.min(levelCount(mode)-1,Math.floor(stages/stagesPerLevel(mode))))
}
// Leave out anything damaged, so it can't break the page.
export function cleanRecords(saved){
  const sound=(mode,record)=>/^\d{4}-\d\d-\d\d$/.test(record?.date)&&(isRace(mode)?record.time>0&&Number.isFinite(record.time):Number.isInteger(record.stages)&&record.stages>0)
  return Object.fromEntries(modes.filter(mode=>sound(mode,saved?.[mode])).map(mode=>[mode,saved[mode]]))
}
