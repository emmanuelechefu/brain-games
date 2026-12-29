// Keep the shelf still during play, in background tabs and behind dialogs.
export function animateShelf(root,dialog){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let active,stop,index=0
  function preview(card){
    if(reduce.matches||dialog.open||document.hidden||!card||card===active)return
    clearTimeout(stop)
    active?.classList.remove('preview')
    active=card
    card.classList.add('preview')
    stop=setTimeout(()=>{card.classList.remove('preview');active=null},1450)
  }
  for(const event of ['pointerover','focusin']){
    root.addEventListener(event,e=>{
      const card=e.target.closest('.cards .card')
      if(card&&!card.contains(e.relatedTarget))preview(card)
    })
  }
  setInterval(()=>{
    if(active||dialog.open||document.hidden||reduce.matches)return
    const cards=[...root.querySelectorAll('.cards .card')].filter(card=>{
      const {top,bottom}=card.getBoundingClientRect()
      return top>=0&&bottom<=innerHeight
    })
    if(cards.length)preview(cards[index++%cards.length])
  },4300)
}
