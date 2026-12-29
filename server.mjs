import http from 'node:http'
import { networkInterfaces } from 'node:os'
import { randomBytes,randomInt } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFile } from 'node:child_process'
import { fillPage,version } from './page.mjs'
import { WebSocketServer } from './vendor/ws/wrapper.mjs'
import { modes, avatarNames, maxPlayers, defaultSettings, gameOrders, matchRounds, changeRules } from './public/game.mjs'
import { startRound, beginRound, answerStage, tickRound, publicQuestion, publicRun, publicTaps, roundResult } from './low-round.mjs'

export function addresses(){
  const list = Object.entries(networkInterfaces()).flatMap(([name, entries])=>entries
    .filter(i=>i.family==='IPv4'&&!i.internal&&!i.address.startsWith('169.254.'))
    .map(i=>({ip:i.address, order:/virtual|vmware|wsl|vpn|tailscale|docker|vethernet/i.test(name)?2:/wi-?fi|wlan/i.test(name)?0:1})))
  return list.sort((a,b)=>a.order-b.order).map(i=>i.ip)
}
const mime = {'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.svg':'image/svg+xml','.woff2':'font/woff2'}
const token=()=>randomBytes(24).toString('base64url')
const send=(socket,obj)=>{if(socket?.readyState===1) socket.send(JSON.stringify(obj))}
const error=(ws,message)=>send(ws,{type:'error',message})
const id=()=>randomBytes(6).toString('hex')

async function serve(req,res) {
  const path=req.url.split('?')[0]
  const file = path==='/' ? '/index.html' : path
  const type = mime[extname(file)]
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'")
  try {
    if(!type || !/^\/(fonts\/)?[\w-]+\.\w+$/.test(file)) throw Error()
    let data = await readFile(new URL('./public'+file,import.meta.url))
    if(file==='/index.html')data=fillPage(String(data),{matches:true})
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(data)
  } catch {res.writeHead(404).end('Not found')}
}

export function makeServer(){
  const rooms=new Map()
  const server=http.createServer(serve)
  const sockets=new WebSocketServer({server,maxPayload:2048,perMessageDeflate:false,
    verifyClient:({origin,req})=>origin==='http://'+req.headers.host || origin==='https://'+req.headers.host})
  function broadcast(room,only) {
    const {code,players,host,phase,settings,index,rounds,planned,q}=room
    const revealed=phase==='result'||phase==='final'
    const now=Date.now()
    const question=q?publicQuestion(q,now):null
    const snapshot={type:'state',code,phase,settings,index,total:rounds.length,planned,now,
      hostOnline:!!host.socket,
      players:players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,online:!!p.socket,
        score:p.score,wins:p.wins,locked:!!p.entry,
        ...(q?publicRun(p,q):{}),answer:q?.closedAt!=null?p.entry?.value:undefined,
        took:q?.closedAt!=null&&p.entry?p.entry.time-q.answer:undefined,result:revealed?p.result:undefined}))}
    for(const member of [host,...players]) {
      if(!member.socket||only&&member!==only) continue
      const isHost=member===host
      const state={...snapshot,question,me:member.id,ips:isHost?room.ips:undefined,
        taps:q&&!isHost?publicTaps(member,q):undefined}
      send(member.socket,state)
    }
  }
  function bind(room,member,ws) {
    if(member.socket && member.socket!==ws) {
      send(member.socket,{type:'left',message:'This seat was opened in another tab.'})
      member.socket.member=null
    }
    member.socket=ws
    member.away=null
    ws.member=member
    ws.room=room
    send(ws,{type:'seat',code:room.code,token:member.token,version})
    broadcast(room)
  }
  function unbind(member,message) {
    if(member.socket) {
      member.socket.member=null
      member.socket.room=null
      send(member.socket,{type:'left',message})
      member.socket=null
    }
  }
  function clear(room) {
    clearTimeout(room.endTimer)
  }
  function closeRoom(room) {
    clear(room)
    unbind(room.host)
    for(const p of room.players) unbind(p,'The host closed the room.')
    rooms.delete(room.code)
  }
  function remove(room,p,reason) {
    unbind(p,reason)
    room.players=room.players.filter(m=>m!==p)
    if(!room.players.length) lobby(room)
    else if(room.phase==='round') updateRound(room)
    else broadcast(room)
  }
  function lobby(room) {
    clear(room)
    room.phase='lobby'
    room.q=null
    room.index=-1
    room.rounds=[]
    room.planned=undefined
    for(const p of room.players) Object.assign(p,{score:0,wins:0,result:null,entry:null,run:null})
    broadcast(room)
  }
  function updateRound(room) {
    clear(room)
    const wake=tickRound(room)
    if(wake===null)return finish(room)
    if(wake<Infinity)room.endTimer=setTimeout(()=>updateRound(room),Math.max(1,wake-Date.now()))
    broadcast(room)
  }
  function next(room) {
    room.index++
    if(room.index===room.rounds.length) {
      room.phase='final'
      broadcast(room)
      return
    }
    room.phase='round'
    const mode=room.rounds[room.index]
    for(const p of room.players)p.result=null
    room.q={...startRound(room.players,mode,Date.now(),room.settings.rules),held:true}
    updateRound(room)
  }
  function score(room) {
    for(const p of room.players) {
      p.result=roundResult(p,room.players,room.q)
      p.score+=p.result.points
      p.wins+=Number(p.result.points>0)
    }
  }
  function finish(room) {
    if(room.phase!=='round') return
    clear(room)
    room.phase='result'
    score(room)
    broadcast(room)
  }
  // The host can stop a match partway and still see the final scores. A round being played
  // counts as it stands. One that is still being explained doesn't.
  function endMatch(room) {
    if(!['round','result'].includes(room.phase)) return
    const playing=room.phase==='round'&&!room.q.held
    const played=room.index+Number(playing||room.phase==='result')
    if(!played) return lobby(room)
    clear(room)
    if(playing) score(room)
    if(played<room.rounds.length) room.planned=room.rounds.length
    room.rounds=room.rounds.slice(0,played)
    room.index=played
    room.phase='final'
    broadcast(room)
  }
  function receive(ws,msg) {
    const now=Date.now()
    if(!msg||typeof msg!=='object') return
    const {type}=msg
    if(type==='ping') return send(ws,{type:'pong',sent:msg.sent,now})
    if(!ws.member) {
      // Pages from before versions were added can't refresh themselves.
      if(typeof msg.version!=='string') {
        const message='This page is out of date. Refresh it, then try again.'
        if(type==='resume') return send(ws,{type:'left',message})
        if(type==='create'||type==='join') return error(ws,message)
        return
      }
      if(type==='create') {
        if(rooms.size>=64) return error(ws,'Too many open rooms. Close an unused room first.')
        let code
        do code=String(randomInt(100000,1000000)); while(rooms.has(code))
        const host={id:'host',token:token()}
        const room={code,host,players:[],phase:'lobby',index:-1,rounds:[],ips:addresses(),settings:defaultSettings}
        rooms.set(code,room)
        return bind(room,host,ws)
      }
      const room=rooms.get(msg.code)
      if(type==='resume') {
        const seat=room&&[room.host,...room.players].find(p=>p.token===msg.token)
        if(!seat) return send(ws,{type:'left',message:'This seat has expired. Join a new game.'})
        return bind(room,seat,ws)
      }
      if(type!=='join') return
      if(!room) return error(ws,'Room not found. Check the six-digit game code.')
      if(room.phase!=='lobby') return error(ws,'The match is underway. Wait for the next lobby.')
      if(room.players.length>=maxPlayers) return error(ws,`Room full. All ${maxPlayers} seats are taken.`)
      const name=typeof msg.name==='string'?msg.name.trim().replace(/\s+/g,' '):''
      if(!name||name.length>14||/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(name)) return error(ws,'Enter a name up to 14 characters.')
      if(room.players.some(p=>p.name.toLowerCase()===name.toLowerCase())) return error(ws,'That name is taken. Pick another one.')
      const avatar=Number.isInteger(msg.avatar)&&avatarNames[msg.avatar]?msg.avatar:0
      const player={id:id(),token:token(),name,avatar,score:0,wins:0}
      room.players.push(player)
      return bind(room,player,ws)
    }
    const {room,member}=ws
    if(type==='leave') return member===room.host?closeRoom(room):remove(room,member)
    if(member!==room.host) {
      if(type!=='answer'||room.phase!=='round'||member.entry) return
      const {q}=room
      const status=answerStage(member,q,msg,now)
      if(status==='invalid')return error(ws,'That answer could not be accepted.')
      if(status==='tapped')broadcast(room,member)
      if(status==='moved')broadcast(room)
      if(status==='accepted')updateRound(room)
      return
    }
    if(type==='lobby') return lobby(room)
    if(type==='end') return endMatch(room)
    if(type==='next'&&room.phase==='result'&&room.q.id===msg.id) return next(room)
    if(type==='begin'&&room.phase==='round'&&room.q.held&&room.q.id===msg.id) {
      beginRound(room.q,now)
      return updateRound(room)
    }
    if(type==='stop'&&room.phase==='round'&&room.q.id===msg.id) return finish(room)
    if(room.phase!=='lobby') return
    if(type==='kick'){
      const player=room.players.find(p=>p.id===msg.id)
      if(player) remove(room,player,'The host removed you from the room.')
    } else if(type==='settings') {
      const selected=modes.filter(m=>Array.isArray(msg.modes)&&msg.modes.includes(m))
      if(!selected.length||![1,3,5].includes(msg.repeat)) return error(ws,'Select at least one game.')
      const rules=changeRules(room.settings.rules,msg.rules)
      if(!rules) return error(ws,'Pick one of the listed settings.')
      const order=msg.order??room.settings.order
      if(!gameOrders.includes(order)) return error(ws,'Pick one of the listed settings.')
      room.settings={modes:selected,repeat:msg.repeat,order,rules}
      broadcast(room)
    } else if(type==='start') {
      if(!room.players.some(p=>p.socket)) return error(ws,'Wait for a player to join.')
      room.rounds=matchRounds(room.settings)
      next(room)
    }
  }
  sockets.on('connection',ws=>{
    ws.alive=true
    let count=0,last=Date.now()
    ws.on('pong',()=>ws.alive=true)
    ws.on('error',()=>ws.terminate())
    ws.on('message',data=>{
      if(Date.now()-last>=1000) {last=Date.now();count=0}
      if(++count>40) return ws.terminate()
      let msg
      try {msg=JSON.parse(data.toString())} catch{return}
      receive(ws,msg)
    })
    ws.on('close',()=>{
      if(!ws.member) return
      ws.member.socket=null
      ws.member.away=Date.now()
      if(ws.room.phase==='round')updateRound(ws.room)
      else broadcast(ws.room)
    })
  })
  const heartbeat=setInterval(()=>{
    for(const ws of sockets.clients) {
      if(!ws.alive) {ws.terminate();continue}
      ws.alive=false
      ws.ping()
    }
    for(const room of rooms.values()){
      if(!room.host.socket && Date.now()-room.host.away>300000) closeRoom(room)
      else if(room.phase==='lobby') {
        for(const p of room.players) if(!p.socket&&Date.now()-p.away>60000) remove(room,p)
      }
    }
  },10000)
  server.on('close',()=>{clearInterval(heartbeat);for(const room of rooms.values()) closeRoom(room)})
  return server
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  let port=Number(process.env.PORT||3210)
  const server=makeServer()
  server.on('error',e=>{
    if(e.code==='EADDRINUSE' && !process.env.PORT && port<3230) server.listen(++port,'0.0.0.0')
    else throw e
  })
  server.on('listening',()=>{
    port=server.address().port
    const url=`http://localhost:${port}`
    console.log('\n  BRAIN RUSH\n\n  Open on this computer   '+url)
    for(const ip of addresses()) console.log(`  Join on the same Wi-Fi  http://${ip}:${port}`)
    console.log('\n  Keep this window open while playing. Press Ctrl+C to stop.\n')
    if(process.argv.includes('--open')&&process.platform==='win32') execFile('explorer.exe',[url])
  })
  server.listen(port,'0.0.0.0')
}
