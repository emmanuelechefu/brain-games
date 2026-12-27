import {action} from './views.mjs'

// The foot of a game's explanation page. In a match it waits for the host to start the
// round, then every screen counts down together. Practice goes straight to the countdown.
export function introFoot(el,q,host,now,sound){
  const left=Math.max(1,Math.ceil((q.watch-now)/1000)),step=q.held?'held':left>3?'ready':String(left)
  if(el.dataset.step===step)return
  el.dataset.step=step
  if(q.held){
    el.innerHTML=host?action('begin','Start round','play'):'<p class="intro-wait">Waiting for the host to start…</p>'
    return
  }
  el.innerHTML=`<div class="countdown">${left>3?'Get ready':left}</div>`
  if(left<=3)sound('tick')
}
