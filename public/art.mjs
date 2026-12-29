import {houseDrop,trafficStart} from './game.mjs'
// All of the characters, scenes and game illustrations are drawn here.
const ink='#201d37'
const wrap=(box,content,cls='')=>`<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="${box}" fill="none" stroke="${ink}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`
const shine=(x,y,s=1,c='#ffea62')=>`<path transform="translate(${x} ${y}) scale(${s})" stroke-width="2.4" fill="${c}" d="M0 -14Q1.7 -2.6 11 0Q1.7 2 0 14Q-1.7 2 -11 0Q-1.7 -2.6 0 -14Z"/>`
const speed=`<path d="M15 75H46M4 91H32M24 107H39M10 124H27" stroke-width="5"/>`

const runner=`
<g stroke-width="4.7">
  ${speed}
  <g fill="${ink}"><ellipse opacity=".14" cx="124" cy="201" rx="83" ry="6" stroke="none"/>
    <path stroke-width="10" d="M98 136Q83 185 52 154M119 135Q156 123 164 169"/>
  </g>
  <g transform="rotate(28 46 157)">
    <path fill="#fff" d="M28 125C40 115 53 121 57 140L59 158Q50 165 40 175L28 166Z"/>
    <path fill="#ff6355" d="M28 125Q44 119 46 145L56 143L63 154L43 171L29 167Z"/>
    <path fill="#fff" d="M26 121Q18 121 18 134L18 163Q18 171 30 173L35 173L36 131Q34 119 26 121Z"/>
    <path d="M44 137L51 134M46 147L53 144" stroke="#fff" stroke-width="3.6"/>
  </g>
  <g transform="rotate(-24 177 172)">
    <path fill="#ff6355" d="M151 181V157L166 151Q171 150 177 158Q201 148 204 179Z"/>
    <path fill="#fff" d="M183 181Q179 151 197 152Q211 153 212 180ZM147 174L211 174Q219 187 207 188H152Q144 187 147 174Z"/>
    <path stroke="#fff" stroke-width="3.4" d="M168 163L164 156M177 164L173 157"/>
  </g>
  <path stroke-width="10" d="M165 116Q198 131 207 103"/>
  <path fill="white" d="M193 106Q182 94 191 87L194 79Q197 71 205 76Q210 68 218 78Q229 76 228 89Q237 103 216 111Q198 117 193 106Z"/>
  <path d="M192 87Q198 83 208 90Q213 99 203 101L198 100M205 77L204 81M218 78L217 83" stroke-width="3.5"/>
  <path fill="white" d="M190 106Q201 102 211 114L206 122Q197 116 187 115Z"/>
  <path fill="#ff8bb0" d="M54 115C32 99 39 76 57 64Q56 35 84 33C93 11 119 10 131 23C149 10 177 26 175 45C197 52 197 78 188 87C201 109 182 128 166 128Q155 146 125 140C112 152 88 149 80 137Q55 142 54 115Z"/>
  <path fill="#eb5382" stroke="none" d="M48 82Q56 121 84 114Q87 141 128 131Q158 141 165 120Q181 121 190 98Q191 119 165 126Q153 144 124 137Q102 155 81 134Q56 139 56 114Q36 99 48 82Z"/>
  <path d="M83 34Q94 31 101 42M130 24Q117 35 126 46M175 45Q163 42 157 52M54 115Q64 107 72 115M81 136Q76 128 83 121M125 140L123 135"/>
  <path stroke="#ffc3d7" stroke-width="6" d="M98 31Q104 24 114 26M140 31Q150 25 160 34M68 52L74 46"/>
  <path fill="#65ebcc" d="M52 57Q112 64 183 44Q194 47 192 65Q124 86 49 77Q41 66 52 57Z"/>
  <path d="M50 67Q125 74 189 54" stroke="white" stroke-width="4.5"/>
  <g transform="rotate(-6 135 100)">
    <g fill="${ink}" stroke="none">
      <ellipse cx="113" cy="92" rx="6.2" ry="10"/><ellipse cx="162" cy="92" rx="6.2" ry="10"/>
      <ellipse cx="96" cy="104" rx="8" ry="4.7" fill="#fb597f"/><ellipse cx="177" cy="105" rx="8" ry="4.7" fill="#fb597f"/>
    </g>
    <path fill="${ink}" d="M121 106Q136 111 153 103C151 132 126 132 121 106Z" stroke-width="3.5"/>
    <path fill="#ff6477" stroke="none" d="M128 117Q138 110 147 116Q138 129 128 117"/>
  </g>
  <path stroke-width="10" d="M72 95Q47 90 45 106"/>
  <path fill="#fff" d="M34 105Q41 98 60 107L58 116L36 117Z"/>
  <path fill="white" d="M33 113Q46 107 60 114Q78 121 66 132Q66 141 54 141Q42 149 35 138Q20 136 28 124Q23 116 33 113Z"/>
  <path d="M59 114Q45 114 48 124Q49 129 58 127M28 124L34 122M35 138L39 132M54 141L54 136" stroke-width="3.5"/>
</g>`
export const mascot = wrap('0 0 240 212',runner,'mascot')
export function logo(){
  const word=(stroke,width,dy=0)=>`<g transform="translate(0 ${dy})" stroke="${stroke}" stroke-width="${width}" font-family="Fredoka, sans-serif" font-weight="700" font-size="144" letter-spacing="-5">
    <text x="0" y="149" textLength="321" lengthAdjust="spacingAndGlyphs" fill="#fffefa">Brain</text>
    <text x="336" y="149" textLength="301" lengthAdjust="spacingAndGlyphs" fill="#ffdf34">Rush</text>
  </g>`
  return wrap('-22 -16 986 252',`
    <g transform="translate(-16 6)">${runner}</g>
    <g transform="translate(244 34) rotate(-4) skewX(-9)">
      ${word(ink,18,11)}${word(ink,18,5)}${word(ink,17)}${word('none',0)}
    </g>
    <g transform="translate(42 -8) rotate(8 843 42)">
      <path fill="#ffdf34" stroke-width="5" d="M843 42L864 5L893 8L870 31L894 32L842 72L855 44Z"/>
      <path stroke-width="6" d="M817 31L809 12M878 69L903 57"/>
    </g>
    ${shine(243,63,1.27)}${shine(876,174,1.38,'#ff92b7')}${shine(849,190,.67,'#ffdf34')}
  `,'mainlogo')
}

function tile(x,y,r,n,fill) {
  return `<g transform="translate(${x} ${y}) rotate(${r})">
    <rect x="-27" y="-29" width="54" height="64" rx="10" fill="${ink}"/>
    <rect x="-27" y="-33" width="54" height="63" rx="10" fill="${fill}"/>
    <path d="M-20 -19Q-20 -26 -13 -26H4" stroke="#fff" stroke-opacity=".65" stroke-width="3.5"/>
    <text y="16" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="49" stroke="none" fill="${ink}">${n}</text>
  </g>`
}
const house=`
  <path d="M19 44V97H101V45L60 10Z" fill="#fff3cf"/>
  <path d="M22 50L60 20L97 51V60L60 31L22 60Z" fill="#ffd29d" stroke="none"/>
  <path d="M82 31V9H99V45Z" fill="#ff8563"/><rect x="80" y="4" width="21" height="9" rx="2" fill="#fff"/>
  <path d="M5 44L55 4Q60 0 65 4L115 44Q119 48 113 54Q108 60 103 55L60 20L17 55Q10 60 6 54Q0 49 5 44Z" fill="#ff654f"/>
  <path d="M16 43L57 11" stroke="#ffb894" stroke-width="3.2"/>
  <circle cx="60" cy="44" r="8" fill="#93e3ff"/>
  <rect x="32" y="62" width="22" height="35" rx="4" fill="#b97bff"/>
  <circle cx="47" cy="80" r="2.4" fill="${ink}" stroke="none"/>
  <rect x="65" y="62" width="25" height="22" rx="2" fill="#7fdcff"/>
  <path d="M77.5 63V83M66 73H89" stroke-width="2.6"/>
  <path d="M13 98H106" stroke-width="4"/>`
function person(x,y,s,c,walk=0) {
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke-width="3.1">
    <path d="M-5 -17L${-5+walk} -4M5 -17L${5-walk} -4" stroke-width="6"/>
    <path d="M-10 -26L-16 -15M10 -24L16 -18" stroke-width="5"/>
    <path d="M-11 -12L-10 -26Q0 -35 10 -26L11 -12Q0 -9 -11 -12Z" fill="${c}"/>
    <circle cy="-40" r="15.5" fill="${c}"/>
    <path d="M-5 -42v3M5 -42v3" stroke-width="3.6"/>
    <path d="M-2 -35Q0 -33 2 -35" stroke-width="1.8"/>
  </g>`
}
function parcel(x,y) {
  return `<g transform="translate(${x} ${y})" stroke-width="3.2">
    <path d="M0 -32L32 -16V17L0 34L-32 17V-16Z" fill="#ffc448"/>
    <path d="M0 1L32 -16V17L0 34Z" fill="#ef8c32"/>
    <path d="M0 1L-32 -16L0 -32L32 -16Z" fill="#ffe47c"/>
    <path d="M-22 -10L10 -26L21 -21L-11 -4V9L-22 3Z" fill="#fff2c8" stroke-width="2.4"/>
    <path d="M18 15L24 12M20 9L24 7" stroke-width="2.7"/>
  </g>`
}
function letter(x,y,r,l) {
  return `<g transform="translate(${x} ${y}) rotate(${r})">
    <rect x="-17" y="-15" width="34" height="37" rx="8" fill="${ink}"/>
    <rect x="-17" y="-18" width="34" height="35" rx="8" fill="#8b3fc7"/>
    <text y="9" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="26" stroke="none" fill="#fff">${l}</text>
  </g>`
}
const cube=(x,y,fill)=>`<g class="pad-light"><rect x="${x}" y="${y+4}" width="46" height="44" rx="11" fill="${ink}"/><rect x="${x}" y="${y}" width="46" height="44" rx="11" fill="${fill}"/><path d="M${x+9} ${y+13}Q${x+9} ${y+8} ${x+14} ${y+8}H${x+25}" stroke="#fff" stroke-opacity=".7" stroke-width="3.5"/></g>`
const holyBook=`
  <path d="M68 12H146Q156 12 156 22V96Q156 106 146 106H68Q56 106 56 94V24Q56 12 68 12Z" fill="#a8432f"/>
  <path d="M69 88H156V104H69Q61 104 61 96Q61 88 69 88Z" fill="#fff6df"/><path d="M74 96H154" stroke-width="2.2"/>
  <path d="M69 13V87" stroke-width="3"/>
  <g class="cross"><path d="M111 24V74M95 41H127" stroke-width="15"/><path d="M111 24V74M95 41H127" stroke="#ffdf44" stroke-width="8"/></g>
  <path d="M136 92V119L143 112L150 119V92Z" fill="#2aa9f5" stroke-width="3"/>`
export function art(mode){
  let body
  if(mode==='low') body=`
    <g>${tile(62,73,-19,1,'#fffefa')}</g><g>${tile(158,73,18,3,'#fc91b1')}</g><g>${tile(110,55,-3,2,'#ffdf44')}</g>
    <path d="M83 14L75 6M65 26L52 21M143 18L151 8" stroke-width="3.6"/>
    ${shine(18,57,.7)}${shine(199,90,.9,'#fff')}`
  else if(mode==='head') body=`
    <path d="M19 109H202" stroke-width="3"/>
    <path d="M44 108Q37 97 47 90Q45 74 57 75L164 76Q179 78 173 93Q186 97 178 108Z" fill="#76cc6d"/>
    <g transform="translate(50,10)">${house}</g>
    <g class="visitor">${person(42,109,1.1,'#ffce3f',-3)}</g>${person(177,109,1.06,'#89b9ff',-2)}
    ${shine(28,37,.74,'#fff')}${shine(192,40,.86)}`
  else if(mode==='word') body=`
    ${letter(110,17,4,'R')}${letter(77,49,-8,'A')}${letter(143,49,7,'B')}
    <rect x="50" y="76" width="120" height="33" rx="9" fill="${ink}"/>
    <text x="110" y="101" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="25" letter-spacing="3" stroke="none" fill="#fff">BAR</text>
    <circle cx="170" cy="92" r="13" fill="#7be08f"/><path d="M164 92L168.5 97L176.5 87.5" stroke-width="3.6"/>
    ${shine(33,40,.8)}${shine(190,27,.7,'#fff')}`
  else if(mode==='math') body=`
    <rect x="44" y="11" width="132" height="43" rx="10" fill="${ink}"/><rect x="44" y="6" width="132" height="43" rx="10" fill="#fffefa"/>
    <rect x="44" y="65" width="132" height="43" rx="10" fill="${ink}"/><rect x="44" y="60" width="132" height="43" rx="10" fill="#ffdf44"/>
    <g font-family="Fredoka, sans-serif" font-weight="700" font-size="30" stroke="none" fill="${ink}" text-anchor="middle">
      <text x="106" y="38">6+7=13</text><text x="106" y="92">9−4=</text>
    </g>
    <path class="cursor" d="M147 71V92" stroke-width="4"/>
    <text class="answer" opacity="0" x="139" y="92" stroke="none" fill="#008649" font-family="Fredoka" font-size="30" font-weight="700">5</text>
    <circle cx="176" cy="27" r="14" fill="#7be08f"/><path d="M169.5 27L174.5 32.5L183 22" stroke-width="3.8"/>
    ${shine(25,44,.85)}${shine(198,83,.7,'#fff')}`
  else if(mode==='times') body=`
    <rect x="38" y="24" width="60" height="66" rx="13" fill="${ink}"/><rect x="38" y="18" width="60" height="66" rx="13" fill="#fffefa"/>
    <rect x="122" y="24" width="60" height="66" rx="13" fill="${ink}"/><rect x="122" y="18" width="60" height="66" rx="13" fill="#ffdf44"/>
    <g font-family="Fredoka, sans-serif" font-weight="700" font-size="46" stroke="none" fill="${ink}" text-anchor="middle">
      <text x="68" y="67">7</text><text x="152" y="67">8</text>
    </g>
    <circle cx="110" cy="54" r="20" fill="#7a5cff"/><path d="M103 47L117 61M117 47L103 61" stroke="#fff" stroke-width="5.5"/>
    <g class="answer" opacity="0">
      <rect x="77" y="77" width="66" height="37" rx="13" fill="#85edca"/>
      <text x="110" y="105" text-anchor="middle" stroke="none" fill="${ink}" font-family="Fredoka" font-size="28" font-weight="700">56</text>
    </g>
    ${shine(20,40,.85,'#fff')}${shine(200,82,.75)}${shine(196,16,.55,'#fff')}`
  else if(mode==='read') body=`
    <path d="M110 103Q83 87 41 93V34Q83 28 110 43Q137 28 179 34V93Q137 87 110 103Z" fill="#fffefa"/>
    <path d="M110 43V103M55 81Q77 78 96 85M165 81Q143 78 124 85" stroke-width="3"/>
    <rect x="42" y="20" width="136" height="51" rx="12" fill="${ink}"/><rect x="42" y="15" width="136" height="51" rx="12" fill="#3b3560"/>
    <path d="M93 19V25M93 56V62" stroke="#ffdf44" stroke-width="4"/>
    <g text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="31" stroke="none" fill="#fff">
      <text class="cursor" x="110" y="51">R<tspan fill="#ff6b6b">E</tspan>AD</text>
      <text class="answer" opacity="0" x="110" y="51">F<tspan fill="#ff6b6b">A</tspan>ST</text>
    </g>
    ${shine(23,55,.8,'#fff')}${shine(197,75,.75,'#fff')}`
  else if(mode==='pattern') body=`
    ${cube(60,3,'#ff4d57')}${cube(114,3,'#2aa9f5')}${cube(60,57,'#4cc458')}${cube(114,57,'#ffcb1f')}
    ${shine(35,38,.9,'#fff')}${shine(188,76,.9)}${shine(186,20,.55,'#fff')}`
  else if(mode==='colour') body=`
    <g transform="rotate(-7 110 52)">
      <rect x="37" y="19" width="146" height="66" rx="15" fill="${ink}"/>
      <rect x="37" y="14" width="146" height="66" rx="15" fill="#fff"/>
      <text x="110" y="64" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="50" stroke="none" fill="#135dea">RED</text>
    </g>
    <circle cx="68" cy="98" r="13" fill="#ff514e"/><circle cx="110" cy="95" r="19" fill="#135dea"/>
    <path d="M101 95l6 6 12-13" stroke="#fff" stroke-width="5"/>
    <circle cx="152" cy="98" r="13" fill="#36ce7a"/>
    ${shine(19,46,.9)}${shine(198,74,.8,'#fff')}`
  else if(mode==='verse') body=`
    <g class="book">${holyBook}</g>${shine(32,46,.9,'#fff')}${shine(184,31,.75)}${shine(187,80,.55,'#fff')}`
  else body=`
    <g>${parcel(77,83)}</g><g>${parcel(143,83)}</g><g>${parcel(110,34)}</g>
    ${shine(34,51,1,'#fff')}${shine(182,42,.8)}${shine(195,89,.54,'#fff')}
    <path d="M57 31L47 23M69 24L65 12M156 26L165 16" stroke-width="3.5"/>`
  return wrap('0 -3 220 125',`<ellipse cx="110" cy="109" rx="81" ry="8" fill="${ink}" opacity=".12" stroke="none"/>${body}`,'game-art')
}

export const colors=['#ffae7f','#71e6bb','#c6afff','#ffe069','#99d7ff','#ff9abe']
// Six animals in two colors each, in the order of avatarNames.
const avatarColors=[...colors,'#ff9abe','#ffe069','#99d7ff','#ffae7f','#d3a27f','#c6afff']
export function avatar(id){
  const col=avatarColors[id],i=id%6
  const ears=[
    'M9 30L8 9Q8 6 13 8L28 17H39L52 8Q56 6 56 11L55 32',
    'M10 30C0 8 24 1 29 19H35C41 0 65 10 54 31',
    'M17 30C-2 -1 26 -11 29 22H35C38 -11 66 -1 47 30',
    'M32 22Q13 7 23 6Q30 6 32 14Q38 0 43 6Q47 11 32 22',
    'M9 31C-9 14 15 -1 24 17H40C49 -1 73 14 55 31',
    'M10 32Q-7 12 11 10Q20 9 24 18H40Q44 9 53 10Q71 12 54 32'
  ]
  return wrap('0 0 64 64',`<g stroke-width="3">
    <path d="${ears[i]}" fill="${col}"/>
    <path d="M8 29Q4 36 6 45Q9 58 32 58Q55 58 58 45Q60 37 56 29Q47 15 32 16Q17 15 8 29Z" fill="${col}" stroke="none"/>
    <path d="M9 29Q4 36 6 45Q9 58 32 58Q55 58 58 45Q60 37 55 29"/>
    ${i===1?'<path d="M18 18v4M46 18v4" stroke-width="5"/>':'<path d="M21 33v4M43 33v4" stroke-width="5"/>'}
    ${i===5?'<ellipse cx="32" cy="43" rx="10" ry="7" fill="#ff7e96"/><path d="M29 42v2M35 42v2"/>':
      i===3?'<path d="M25 41L32 37L39 41L32 47Z" fill="#ff8a32"/>':
      '<path d="M26 41Q32 48 38 41" stroke-width="2.7"/>'}
    <path d="M14 43h4M46 43h4" stroke="#ff7587" stroke-width="4"/>
  </g>`,'avatar')
}

// A box is exactly one tile diagonal tall. Its lid projects onto the
// same lattice as the floor, so even distant edges line up exactly.
const vertex=(x,y,z=0)=>[150+27*(x-y),40+14*(x+y-2*z)]
export function grid(cells=[],reveal=false) {
  const occupied=new Set(cells)
  const has=(x,y)=>x>=0&&x<5&&y>=0&&y<5&&occupied.has(y*5+x)
  const seams=new Set(),outlines=new Set()
  const segment=(a,b)=>a[0]<b[0]||a[0]===b[0]&&a[1]<b[1]?`M${a}L${b}`:`M${b}L${a}`
  function edge(a,b,bold=true){
    const lines=bold?outlines:seams
    lines.add(segment(a,b))
  }
  function face(points,color){
    points.forEach((a,i)=>edge(a,points[(i+1)%points.length]))
    return `<path fill="${color}" d="M${points.join('L')}Z"/>`
  }

  // Only empty neighbours share a floor line. A box covers the line
  // under its side, and the front lip is shared with the bottom boxes.
  let tiles=''
  for(let i=0;i<5;i++){
    edge(vertex(i,5),vertex(i+1,5))
    edge(vertex(5,i),vertex(5,i+1))
    for(let j=0;j<5;j++){
      if(has(i,j))continue
      const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1)
      if(!has(i,j-1))edge(a,b,j===0)
      if(!has(i-1,j))edge(a,d,i===0)
      if((i+j)%2)tiles+=`<path fill="#e9e6fb" d="M${a}L${b}L${c}L${d}Z"/>`
      if(has(i-1,j))tiles+=`<path fill="#cbc5eb" d="M${a}L${d}l8 4 27-14Z"/>`
      if(has(i,j-1))tiles+=`<path fill="#d9d4f2" d="M${a}L${b}l-5 3 -27-14Z"/>`
    }
  }
  // Paint sides before lids so a near lid covers the lower half of
  // the box behind it, regardless of the question's numbering order.
  let sides='',lids=''
  cells.forEach((cell,i)=>{
    const x=cell%5,y=Math.floor(cell/5)
    const back=vertex(x,y,1),left=vertex(x,y+1,1),right=vertex(x+1,y,1)
    const front=vertex(x+1,y+1,1),base=vertex(x+1,y+1)
    const showLeft=!has(x,y+1),showRight=!has(x+1,y)
    if(showLeft)sides+=face([left,front,base,vertex(x,y+1)],reveal?'#48d8b1':'#ffb52e')
    if(showRight)sides+=face([front,right,vertex(x+1,y),base],reveal?'#21ac91':'#f77836')
    lids+=face([back,right,front,left],reveal?'#9bffdb':'#ffdf60')
    if(reveal)lids+=`<text x="${front[0]}" y="${front[1]-9}" style="animation-delay:${i*.095+.25}s" text-anchor="middle" font-size="14" font-weight="900" fill="${ink}">${i+1}</text>`
  })
  // A lid hides the vertical corner directly behind it.
  for(const cell of cells){
    const x=cell%5,y=Math.floor(cell/5)
    outlines.delete(segment(vertex(x,y),vertex(x,y,1)))
  }
  // A lid can coincide with a seam or the back rim. Ink each segment
  // once, after all fills, so shared borders stay uniform at any zoom.
  for(const line of outlines)seams.delete(line)
  return wrap('0 0 300 200',`
    <g stroke="none">
      <path fill="#47366e" opacity=".14" d="M15 124L150 54L285 124L150 194Z"/>
      <path fill="#b4a3ff" d="M15 110L150 180V189L15 119Z"/>
      <path fill="#876ee7" d="M285 110L150 180V189L285 119Z"/>
      <path fill="#fbfaff" d="M15 110L150 40L285 110L150 180Z"/>
      ${tiles}${sides}${lids}
    </g>
    <path stroke="#b9b3d4" stroke-width="1" d="${[...seams].join('')}"/>
    <path stroke-width="2" d="M15 110V119L150 189L285 119V110M150 180V189${[...outlines].join('')}"/>`,'grid-art')
}
// The moving scene shares the same 420 × 218 coordinates on every screen.
const backdrop=`<g stroke="none">
  <path fill="#afe5ff" d="M0 0H420V218H0Z"/>
  <circle cx="60" cy="49" r="30" fill="#fff0aa" opacity=".34"/>
  <circle cx="60" cy="49" r="21" fill="#ffdf60"/>
  <path d="M307 56C293 56 295 39 306 39Q313 19 332 29Q355 10 368 38C388 35 393 56 380 56Z" fill="#fff"/>
  <path d="M-12 88C-15 76 0 73 11 74C15 58 43 57 48 74Q65 72 66 87Z" fill="#fff" opacity=".9"/>
  <path d="M0 123Q53 78 148 125T302 112Q362 84 420 111V198H0Z" fill="#82cdb0"/>
  <path d="M0 104Q88 152 171 125T282 131Q364 143 420 120V194H0Z" fill="#a5df90"/>
  <path d="M0 148Q92 142 146 121Q208 101 272 121Q328 142 420 148V218H0Z" fill="#88d487"/>
  <path d="M0 169Q200 165 420 169V203Q218 210 0 203Z" fill="#ebc17f"/>
  <path d="M0 168Q200 164 420 168V199Q218 206 0 199Z" fill="#ffe9b8"/>
  <path d="M20 190h9m69-15h11m-61 9h5m326 7h13m-60-11h8m-32 13h8" stroke="#edc788" stroke-width="3"/>
  ${[0,420].map((x,i)=>`<g transform="translate(${x} 0) scale(${i?-1:1} 1)">
    <path d="M0 127H102M0 137H102" stroke="#ffefc5" stroke-width="5"/>
    ${[9,32,55,78,101].map(a=>`<path fill="#fff5d8" d="M${a} 144v-24l3-4 3 4v24Z"/>`).join('')}
    <path d="M0 134q11-15 22 0 15-1 17 13H0Z" fill="#60bd79"/>
    <path d="M86 144q1-13 12-13 2-16 16-15 12 1 14 14 8 0 12 14Z" fill="#61b878"/>
    <path d="M43 153l-3-4m3 4 3-5m28 65-2-3m2 3 3-4m36-55 2-3" stroke="#4cb071" stroke-width="2.5"/>
    <circle cx="54" cy="151" r="2.7" fill="#fff4bf"/><circle cx="19" cy="211" r="3" fill="#fff4bf"/>
  </g>`).join('')}
</g>`

function crowd(count){
  // Keep all six heads and shoulders inside the walls (x=142..278).
  const rows=count<=4?[count]:[Math.ceil(count/2),Math.floor(count/2)]
  const scale=count===4?.84:count>4?.86:.95
  let index=0
  return rows.map((n,row)=>{
    const gap=count===4?33:n===2&&rows.length===2?44:Math.min(40,350/Math.max(1,n-1))
    const y=rows.length===2&&row===0?128:179
    return Array.from({length:n},(_,i)=>{
      const x=210+(i-(n-1)/2)*gap
      return `<ellipse cx="${x}" cy="${y-1}" rx="14" ry="3.2" fill="#734832" opacity=".16" stroke="none"/>`+person(x,y,scale,colors[index++%colors.length])
    }).join('')
  }).join('')
}

// Drop from above the frame, then compress and settle around the foundation.
// The base stays on the ground during the rebound, covering every foot.
function landing(time){
  const fall=Math.min(1,Math.max(0,(time-houseDrop)/435))
  const impact=Math.min(1,Math.max(0,(time-houseDrop-435)/160))
  const squash=.035*Math.sin(Math.PI*impact)
  const sy=1.66*(1-squash),sx=1.66*(1+squash*.6)
  const base=183-198*(1-fall*fall)
  return {transform:`translate(${210-60*sx} ${base-98*sy}) scale(${sx} ${sy})`,opacity:fall*.17}
}

export function headWalkers(wave,stepTime){
  const people=[]
  // The figure is under 22 units wide on each side. Both endpoints
  // completely conceal it, either behind the wall or beyond the viewport.
  const inside=35,outside=244
  const distance=outside-inside
  const spacing=46
  const fullPath=distance+2*spacing
  for(const entering of [true,false]){
    const count=entering?wave.enter:wave.leave
    const side=(wave.right?1:-1)*(entering?1:-1)
    const delay=(3-count)*spacing/2
    for(let i=0;i<count;i++){
      const travelled=stepTime*fullPath-delay-i*spacing
      if(travelled<=0||travelled>=distance)continue
      const offset=entering?outside-travelled:inside+travelled
      people.push({x:210+side*offset,direction:entering?-side:side,entering,i,travelled})
    }
  }
  return people
}

function walkingFigure({x,direction,entering,i,travelled},waveIndex){
  const angle=travelled*Math.PI/23+i*.6
  const stride=Math.sin(angle)
  const lift=Math.cos(angle)
  const bob=2.1*stride*stride
  const color=colors[(waveIndex+i+(entering?0:3))%colors.length]
  const legs=[-1,1].map(side=>{
    const heel=side*stride*9.5
    const height=-3.5-Math.max(0,-side*lift)*5
    return `<path d="M${side*2} -15 Q${3+heel*.5} -9 ${heel} ${height}h2" stroke-width="5.5"/>`
  }).join('')
  return `<g transform="translate(${x} 181) scale(${direction} 1)" stroke-width="3">
    <ellipse cy="-.5" rx="15" ry="3" fill="#744836" stroke="none" opacity=".17"/>
    ${legs}
    <g transform="translate(0 ${-bob}) rotate(4)">
      <path d="M-8 -25l${-5+stride*6} 9M8 -25l${5-stride*6} 9" stroke-width="5.4"/>
      <path d="M-10 -13L-9 -25Q0 -33 9 -25L10 -13Q0 -9 -10 -13Z" fill="${color}"/>
      <circle cy="-40" r="15.5" fill="${color}"/>
      <path d="M-3 -42v3M8 -42v3" stroke-width="3.4"/>
      <path d="M1 -35q2 2 4 0" stroke-width="1.8"/>
      <path d="M-11 -37h3" stroke="#ff847f" stroke-width="2.7"/>
    </g>
  </g>`
}

function movingPeople(data,time){
  if(!data.waves||time<trafficStart)return ''
  const phase=(time-trafficStart)/data.step
  const n=Math.floor(phase),wave=data.waves[n]
  if(!wave)return ''
  return headWalkers(wave,phase-n).map(p=>walkingFigure(p,n)).join('')
}

export function street(data,time){
  const drop=landing(time)
  return wrap('0 0 420 218',`${backdrop}
    <ellipse class="house-shadow" cx="210" cy="184" rx="90" ry="7" fill="#804f3e" opacity="${drop.opacity}" stroke="none"/>
    <g class="crowd" visibility="${time<trafficStart?'visible':'hidden'}">${crowd(data.initial||0)}</g>
    <g class="walkers">${movingPeople(data,time)}</g>
    <g class="cottage"><g transform="${drop.transform}">${house}</g></g>`,'street')
}

// Keep the background, starting crowd and cottage mounted between frames.
const streets=new WeakMap()
export function drawStreet(container,data,time){
  let scene=streets.get(container)
  if(!scene||scene.data!==data){
    container.innerHTML=street(data,time)
    scene={data,house:container.querySelector('.cottage g'),shadow:container.querySelector('.house-shadow'),
      people:container.querySelector('.walkers'),crowd:container.querySelector('.crowd')}
    streets.set(container,scene)
  }
  const drop=landing(time)
  if(scene.transform!==drop.transform){
    scene.house.setAttribute('transform',drop.transform)
    scene.shadow.setAttribute('opacity',drop.opacity)
    scene.transform=drop.transform
  }
  const covered=time>=trafficStart
  if(covered!==scene.covered){
    scene.crowd.setAttribute('visibility',covered?'hidden':'visible')
    scene.covered=covered
  }
  if(covered||scene.people.childElementCount)scene.people.innerHTML=movingPeople(data,time)
}
