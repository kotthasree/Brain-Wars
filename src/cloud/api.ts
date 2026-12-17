import {accessToken} from '../auth/Auth';
import type {Difficulty,GameId} from '../games/engine';
import type {Result} from '../storage';
export interface GameAction {type:'move'|'guess'|'undo'|'hint';value?:string}
export interface CloudSession {id:string;seed:string;game:GameId;difficulty:Difficulty;mode:Result['mode'];version:1|2|3}
export async function api<T>(path:string,options:RequestInit={}):Promise<T>{
 const token=await accessToken();const response=await fetch(`${String(import.meta.env.VITE_API_URL).replace(/\/$/,'')}/api${path}`,{...options,headers:{'Content-Type':'application/json',...options.headers,Authorization:`Bearer ${token}`}});
 if(!response.ok){const body=await response.json().catch(()=>({}));throw new Error(body.message??`Request failed (${response.status}). Please try again.`);}return response.json() as Promise<T>;
}
export const startSession=async(game:GameId,difficulty:Difficulty,mode:Result['mode'],battleId?:string)=>{const session=await api<CloudSession>('/sessions',{method:'POST',body:JSON.stringify({game,difficulty,mode,zone:Intl.DateTimeFormat().resolvedOptions().timeZone,battleId:battleId??null})});if(![1,2,3].includes(session.version))throw new Error('This puzzle version requires an app update. Reload and try again.');return session;};
