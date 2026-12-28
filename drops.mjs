// How long a round waits for a phone that disconnects before carrying on without it.
export const dropGrace=5000

// The server sets "away" to when a player's phone dropped, and clears it when they return.
const gone=(p,now)=>p.away!=null&&now-p.away>=dropGrace

// Nobody left to wait for: everyone still connected has answered. If every phone has
// dropped, the normal timer runs instead, so a short Wi-Fi problem doesn't end the round.
export function allIn(players,now){
  if(players.every(p=>p.entry))return true
  const here=players.filter(p=>!gone(p,now))
  return here.length>0&&here.every(p=>p.entry)
}
// The next moment a dropped player runs out of time to reconnect.
export const nextDrop=(players,now)=>Math.min(...players
  .filter(p=>!p.entry&&p.away!=null&&!gone(p,now)).map(p=>p.away+dropGrace))
