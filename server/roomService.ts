import { randomInt,randomUUID } from 'node:crypto';
import { legal,newDuel,palette,place,type Color,type Duel } from '../src/games/duel';
interface Room {game:Duel;colors:Color[];tokens:string[]}
interface RoomStore {
 read(code:string):Promise<string|null>;
 compareAndSet(code:string,previous:string|null,next:string|null):Promise<boolean>;
}
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ttl=3600;
export function memoryStore():RoomStore {
 const rooms=new Map<string,{value:string;expires:number}>();
 function read(code:string){
  const r=rooms.get(code);
  if(r&&r.expires>Date.now())return r.value;
  rooms.delete(code);return null;
 }
 return {
  async read(code){return read(code);},
  async compareAndSet(code,previous,next){
   for(const key of rooms.keys())read(key);
   if(read(code)!==previous||previous===null&&rooms.size>=1000)return false;
   if(next===null)rooms.delete(code);else rooms.set(code,{value:next,expires:Date.now()+ttl*1000});
   return true;
  }
 };
}
export function redisStore(url:string,token:string):RoomStore {
 async function command(args:(string|number)[]){
  const response=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(5000)});
  const data=await response.json();
  if(!response.ok||data.error)throw Error('Room storage unavailable');
  return data.result;
 }
 const prefix='brain-wars:duel:v1:';
 return {
  async read(code){return await command(['GET',prefix+code]) as string|null;},
  async compareAndSet(code,previous,next){
   if(previous===null)return await command(['SET',prefix+code,next!, 'NX','EX',ttl])==='OK';
   const lua="if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end if ARGV[2] == 'delete' then redis.call('DEL', KEYS[1]) else redis.call('SET', KEYS[1], ARGV[3], 'EX', ARGV[4]) end return 1";
   return await command(['EVAL',lua,1,prefix+code,previous,next===null?'delete':'update',next??'',ttl])===1;
  }
 };
}
export function productionStore(){
 const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
 return url&&token?redisStore(url,token):null;
}
export async function handleRoom(request:Request,store:RoomStore|null):Promise<Response>{
 const url=new URL(request.url),action=url.searchParams.get('action')??url.pathname.split('/').pop();
 const reply=(status:number,data:unknown)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(request.headers.get('x-duel-client')!=='1')return reply(403,{error:'Use the game to access rooms.'});
 if(action==='availability'&&request.method==='GET')return reply(200,{available:!!store});
 if(request.method!=='POST')return reply(405,{error:'Use POST for room actions.'});
 if(!store)return reply(503,{error:'Online rooms are unavailable on this deployment. Campaign and Pass & Play are available.'});
 if(!['create','join','move','state','leave'].includes(action??''))return reply(404,{error:'Unknown room action.'});
 const color=url.searchParams.get('color') as Color;
 if((action==='create'||action==='join')&&!Object.hasOwn(palette,color))return reply(400,{error:'Choose a piece color.'});
 let code=url.searchParams.get('code')??'',token=request.headers.get('x-seat')??'';
 try{
  if(action==='create'){
   token=randomUUID();
   const room:Room={game:newDuel(),colors:[color],tokens:[token]};
   for(let attempt=0;attempt<8;attempt++){
    code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');
    if(await store.compareAndSet(code,null,JSON.stringify(room)))return reply(200,{code,token,seat:0,colors:room.colors,game:room.game});
   }
   return reply(503,{error:'Could not create a room. Try again later.'});
  }
  if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code))return reply(400,{error:'Enter a valid room code.'});
  if(action==='join')token=randomUUID();
  for(let attempt=0;attempt<5;attempt++){
   const previous=await store.read(code);
   if(previous===null)return reply(404,{error:'Room not found or expired.'});
   const room=JSON.parse(previous) as Room;
   if(action==='join'){
    if(room.tokens.length===2)return reply(409,{error:'Both seats are taken.'});
    if(room.colors.includes(color))return reply(409,{error:'The host chose '+color+'. Choose another color.'});
    room.tokens.push(token);room.colors.push(color);
   }
   const seat=room.tokens.indexOf(token);
   if(seat<0)return reply(403,{error:'This seat belongs to another player.'});
   if(action==='move'){
    const index=Number(url.searchParams.get('index'));
    if(!url.searchParams.has('index')||room.tokens.length!==2||String(room.game.moves)!==url.searchParams.get('moves')||room.game.turn!==(seat===0?1:-1)||!legal(room.game,index))return reply(409,{error:'Board changed or move unavailable.'});
    room.game=place(room.game,index);
   }
   if(action==='leave'&&!room.game.winner)room.game={...room.game,winner:seat===0?-1:1};
   const next=action==='leave'&&room.tokens.length===1?null:JSON.stringify(room);
   // Compare the complete prior state so simultaneous requests cannot overwrite a move or a seat.
   if(await store.compareAndSet(code,previous,next)){
    return reply(200,action==='leave'?{left:true}:{code,token,seat,colors:room.colors,game:room.game});
   }
  }
  return reply(409,{error:'Room changed. Try again.'});
 }catch{return reply(503,{error:'Room storage unavailable. Try again later.'});}
}
