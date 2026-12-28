import {optionList} from './views.mjs'
import {colours} from './colour.mjs'

export function swipeDirection(dx,dy){
  if(Math.max(Math.abs(dx),Math.abs(dy))<24)return null
  return Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0
}

export function colourPad(area,choose,choice){
  const hint=choice?'What colour is the ink?':'Swipe towards the ink colour'
  const board=area.querySelector('.colour-pad')
  board.classList.toggle('multiple',choice)
  board.innerHTML=`<p class="ink-hint" role="status">${hint}</p>`+(choice
    ? '<div class="ink-card"></div>'+optionList(colours,true)
    : `<div class="ink-wheel">
      ${colours.map((name,i)=>`<button class="ink-key" data-do="direction:${i}" data-ink="${i}">
        <svg viewBox="0 0 32 32" aria-hidden="true" style="transform:rotate(${90*i}deg)">
          <path d="M16 27V5M6 15L16 5L26 15" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>${name}</button>`).join('')}
      <div class="ink-card"></div>
    </div>`)
  const tile=board.querySelector('.ink-card'),status=board.querySelector('.ink-hint')
  const clearSwipe=choice?null:bindSwipes(board,choose)
  return (card,missed,stun)=>{
    clearSwipe?.()
    board.classList.toggle('stunned',missed)
    status.textContent=missed?`Try again in ${stun}s`:hint
    tile.dataset.ink=card.ink
    tile.textContent=card.word.toUpperCase()
  }
}

function bindSwipes(board,choose){
  let start=null
  board.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||board.classList.contains('stunned'))return
    start={x:e.clientX,y:e.clientY,id:e.pointerId}
    board.setPointerCapture(e.pointerId)
    start.button=e.target.closest('button')
  }
  // Touch browsers may synthesize a click on the button after pointerup.
  // Handle each gesture once, while leaving keyboard clicks to data-do.
  board.onclick=e=>{if(e.detail>0)e.stopPropagation()}
  board.onpointercancel=()=>{start=null}
  board.onpointerup=e=>{
    if(!start||start.id!==e.pointerId)return
    const direction=swipeDirection(e.clientX-start.x,e.clientY-start.y)
    const button=start.button
    start=null
    if(direction!==null)choose(direction)
    else if(button)choose(+button.dataset.ink)
  }
  return ()=>{start=null}
}
