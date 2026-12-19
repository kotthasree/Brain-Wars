import { randomInt, randomUUID } from 'node:crypto';
import type { Plugin, Connect } from 'vite';
import { legal,newDuel,palette,place,type Color,type Duel } from '../src/games/duel';

interface Room { game:Duel; colors:Color[]; tokens:string[]; touched:number }
export function duelRooms():Plugin {
 const rooms=new Map<string,Room>();
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const middleware:Connect.NextHandleFunction=(req,res,next)=>{
  const url=new URL(req.url??'/', 'http://localhost');
  if(!url.pathname.startsWith('/api/duel/'))return next();
  const reply=(status:number,data:unknown)=>{
   res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
   res.end(JSON.stringify(data));
  };
  if(req.method!=='POST'||req.headers['x-duel-client']!=='1')return reply(403,{error:'Use the game to access rooms.'});
  const action=url.pathname.slice('/api/duel/'.length),now=Date.now();
  for(const [key,r] of rooms)if(now-r.touched>3600000)rooms.delete(key);
  let code=url.searchParams.get('code')??'';
  const color=url.searchParams.get('color') as Color;
  if((action==='create'||action==='join')&&!Object.hasOwn(palette,color))return reply(400,{error:'Choose a piece color.'});
  let token=req.headers['x-seat'];
  if(action==='create'){
   if(rooms.size>=1000)return reply(503,{error:'Rooms are full. Try again later.'});
   do{code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');}while(rooms.has(code));
   token=randomUUID();
   rooms.set(code,{game:newDuel(),colors:[color],tokens:[token],touched:now});
  }
  const room=rooms.get(code);
  if(!room)return reply(404,{error:'Room not found or expired.'});
  if(action==='join'){
   if(room.tokens.length===2)return reply(409,{error:'Both seats are taken.'});
   if(room.colors.includes(color))return reply(409,{error:'The host chose '+color+'. Choose another color.'});
   token=randomUUID();room.tokens.push(token);room.colors.push(color);
  }
  const seat=room.tokens.indexOf(typeof token==='string'?token:'');
  if(seat<0)return reply(403,{error:'This seat belongs to another player.'});
  if(action==='leave'){
   if(room.tokens.length===1)rooms.delete(code);
   else if(!room.game.winner)room.game={...room.game,winner:seat===0?-1:1};
   return reply(200,{left:true});
  }
  if(action==='move'){
   const index=Number(url.searchParams.get('index'));
   if(!url.searchParams.has('index')||room.tokens.length!==2||String(room.game.moves)!==url.searchParams.get('moves')||room.game.turn!==(seat===0?1:-1)||!legal(room.game,index))return reply(409,{error:'Board changed or move unavailable.'});
   room.game=place(room.game,index);
  }else if(!['state','create','join'].includes(action))return reply(404,{error:'Unknown room action.'});
  room.touched=now;
  reply(200,{code,token,seat,colors:room.colors,game:room.game});
 };
 return {name:'chain-duel-rooms',configureServer(server){server.middlewares.use(middleware);},configurePreviewServer(server){server.middlewares.use(middleware);}};
}
