// The page's version details, shared by the game server and the solo website.
import { createHash } from 'node:crypto'
import { readFileSync,readdirSync } from 'node:fs'

const folder=new URL('./public/',import.meta.url)
// The number on the main menu. Changing it counts as an update too.
export const release=JSON.parse(readFileSync(new URL('./package.json',import.meta.url))).version

// Phones often keep a page open while the game is updated and restarted. This changes
// whenever the page's files do, so an open page can tell that it is out of date. Windows
// line endings are ignored, so the website and a local copy of it agree.
const hash=createHash('sha256').update(release)
for(const file of readdirSync(folder).filter(name=>/\.\w+$/.test(name)).sort()){
  hash.update(file).update(readFileSync(new URL(file,folder),'latin1').replaceAll('\r\n','\n'))
}
export const version=hash.digest('hex').slice(0,12)

// Only the game server can run matches. Without it, the page offers solo play alone. Only the
// website has a counter.
export function fillPage(html,{matches,counter=''}){
  for(const [name,value] of Object.entries({version,release,matches:matches?'on':'',counter})){
    html=html.replace(`<meta name="${name}" content="">`,()=>`<meta name="${name}" content="${value}">`)
  }
  return html
}
