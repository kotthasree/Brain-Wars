import type { Plugin, Connect } from 'vite';
import {handleRoom,memoryStore} from './roomService';
export function duelRooms():Plugin {
 const store=memoryStore();
 const middleware:Connect.NextHandleFunction=async(req,res,next)=>{
  const url=new URL(req.url??'/', 'http://localhost');
  if(url.pathname!=='/api/duel'&&!url.pathname.startsWith('/api/duel/'))return next();
  const headers=new Headers();
  for(const [key,value] of Object.entries(req.headers))if(typeof value==='string')headers.set(key,value);
  const response=await handleRoom(new Request(url,{method:req.method,headers}),store);
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());
 };
 return {name:'chain-duel-rooms',configureServer(server){server.middlewares.use(middleware);},configurePreviewServer(server){server.middlewares.use(middleware);}};
}
