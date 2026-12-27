export function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}
// Deal from a shuffled deck, so an item only returns after every other one.
export function dealer(source){
  const items=[...source]
  let deck=[],last
  return ()=>{
    if(!deck.length){
      deck=shuffle([...items])
      if(deck.length>1&&deck.at(-1)===last)deck.unshift(deck.pop())
    }
    return last=deck.pop()
  }
}
