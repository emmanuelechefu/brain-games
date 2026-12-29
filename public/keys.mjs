// Which answer a key picks: A to F or 1 to 6, for as many choices as there are. It returns
// null when there is nothing to pick from, so the key can be typed as normal. Bible Verses
// has a text box in place of choices from level 3.
import {colours} from './colour.mjs'

export function pickedOption(q,key){
  const choices=q.mode==='colour'?q.rules.colourInput==='choice'?colours.length:0:['read','verse'].includes(q.mode)?q.data.options?.length??0:0
  const letter='abcdef'.indexOf(key.toLowerCase()),pick=letter>=0&&key.length===1?letter:'123456'.indexOf(key)
  return key.length===1&&pick>=0&&pick<choices?pick:null
}
