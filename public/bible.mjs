// Bible Verses shows a verse and asks where it is from.
import {verseLists} from './verses.mjs'
import {dealer} from './shuffle.mjs'

export const books=['Genesis','Exodus','Leviticus','Numbers','Deuteronomy','Joshua','Judges','Ruth','1 Samuel','2 Samuel','1 Kings','2 Kings','1 Chronicles','2 Chronicles','Ezra','Nehemiah','Esther','Job','Psalms','Proverbs','Ecclesiastes','Song of Solomon','Isaiah','Jeremiah','Lamentations','Ezekiel','Daniel','Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi',
  'Matthew','Mark','Luke','John','Acts','Romans','1 Corinthians','2 Corinthians','Galatians','Ephesians','Philippians','Colossians','1 Thessalonians','2 Thessalonians','1 Timothy','2 Timothy','Titus','Philemon','Hebrews','James','1 Peter','2 Peter','1 John','2 John','3 John','Jude','Revelation']

// How much of the reference to give at each level: the book, then the chapter, then the
// verse. The last level asks for all three in less time.
export const verseLevels=[
  {list:'famous',parts:1,seconds:25},
  {list:'niche',parts:1,seconds:25},
  {list:'niche',parts:2,seconds:25},
  {list:'niche',parts:3,seconds:25},
  {list:'niche',parts:3,seconds:15}
]
// Sudden death takes a second off each time. Typing needs longer than a tap, so it stops at eight.
export const verseTime=(level,sudden)=>Math.max(8,verseLevels[level].seconds-sudden)*1000
export const verseAsks=['Which book is this from?','Which book and chapter?','Which book, chapter and verse?']
export const verseHints=['Famous verses','Lesser-known verses','Name the chapter too','Name the verse too','Only 15 seconds']

const decks=Object.fromEntries(Object.entries(verseLists).map(([name,list])=>[name,dealer(list)]))
export function verseQuestion(level){
  const {list,parts}=verseLevels[level],{book,chapter,verse,text}=decks[list]()
  return {parts,text,place:[books.indexOf(book),chapter,verse]}
}
// A reference as far as it goes: "Psalm 23:1", "Psalm 23" or "Psalms".
export function placeText([book,chapter,verse]){
  const name=books[book]
  if(chapter==null)return name
  return (name==='Psalms'?'Psalm':name)+' '+chapter+(verse==null?'':':'+verse)
}
export const validPlace=(v,parts)=>Array.isArray(v)&&v.length===parts&&v.every(Number.isInteger)&&
  v[0]>=0&&v[0]<books.length&&v.slice(1).every(n=>n>0&&n<=176)

// Spoken or shortened forms that simple matching wouldn't reach.
const nicknames={psalm:'Psalms',ps:'Psalms',songofsongs:'Song of Solomon',songs:'Song of Solomon',canticles:'Song of Solomon',
  revelations:'Revelation',apocalypse:'Revelation',phil:'Philippians',phlm:'Philemon',mt:'Matthew',mk:'Mark',mr:'Mark',lk:'Luke',jn:'John',
  jas:'James','1jn':'1 John','2jn':'2 John','3jn':'3 John','1sm':'1 Samuel','2sm':'2 Samuel','1kgs':'1 Kings','2kgs':'2 Kings','1pt':'1 Peter','2pt':'2 Peter',jude:'Jude',judg:'Judges',gn:'Genesis',ex:'Exodus',lv:'Leviticus',nm:'Numbers',dt:'Deuteronomy',ac:'Acts',rm:'Romans',
  jb:'Job',pr:'Proverbs',is:'Isaiah',ezr:'Ezra',ezk:'Ezekiel',dn:'Daniel',hb:'Hebrews',qoheleth:'Ecclesiastes',actsoftheapostles:'Acts'}
const ordinals=[[/^(1st|first|one|iii?(?=[a-z ])|i(?= ))/,m=>({ii:2,iii:3})[m]||1],[/^(2nd|second|two)/,()=>2],[/^(3rd|third|three)/,()=>3]]
function plain(text){
  let s=text.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g,'').trim().replace(/^(the )?((book|gospel|letter|epistle) (of|to|according to) )?(the )?(st |saint )?/,'')
  for(const [pattern,number] of ordinals){
    const m=s.match(pattern)
    if(m){s=number(m[0])+s.slice(m[0].length);break}
  }
  return s.replaceAll(' ','')
}
const plainBooks=books.map(plain)
// Typing slips: a missing, extra, wrong or swapped letter each count as one.
function slips(a,b){
  const rows=[Array.from({length:b.length+1},(_,j)=>j)]
  for(let i=1;i<=a.length;i++){
    rows[i]=[i]
    for(let j=1;j<=b.length;j++){
      const same=a[i-1]===b[j-1]
      rows[i][j]=Math.min(rows[i-1][j]+1,rows[i][j-1]+1,rows[i-1][j-1]+Number(!same))
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])rows[i][j]=Math.min(rows[i][j],rows[i-2][j-2]+1)
    }
  }
  return rows[a.length][b.length]
}
// Someone may type the whole reference in one go, like "john 3:16".
export function splitPlace(text){
  const m=text.match(/^(.*?[a-z.])[\s,]*(\d+)(?:[\s:.,v]+(\d+))?\s*$/i)
  return m?[m[1],m[2],m[3]||'']:[text,'','']
}
// Returns the index of the one book this could mean, or -1 when it's unknown or could be
// several. Players are asked to try again, so spelling never costs a life.
export function findBook(text){
  const s=plain(text.replace(/[\s\d:.,-]+$/,''))
  if(!s)return -1
  const exact=plainBooks.indexOf(s)
  if(exact>=0)return exact
  if(nicknames[s])return books.indexOf(nicknames[s])
  const letters=s.replace(/^\d/,'')
  const starts=plainBooks.flatMap((b,i)=>b.startsWith(s)?[i]:[])
  if(letters.length>=2&&starts.length)return starts.length===1?starts[0]:-1
  const allowed=s.length>=9?2:s.length>=4?1:0
  const near=plainBooks.map((b,i)=>[slips(s,b),i]).filter(([n,i])=>n<=allowed&&/^\d?/.exec(s)[0]===/^\d?/.exec(plainBooks[i])[0]).sort((a,b)=>a[0]-b[0])
  return near.length&&near[0][0]!==near[1]?.[0]?near[0][1]:-1
}
