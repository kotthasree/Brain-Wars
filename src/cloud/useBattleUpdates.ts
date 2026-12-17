import {useEffect,useRef} from 'react';
import {api} from './api';
export function useLiveUpdates<T>(path:string|undefined,finished:boolean,onUpdate:(value:T)=>void,onError:(message:string)=>void){
 const callbacks=useRef({onUpdate,onError});callbacks.current={onUpdate,onError};
 useEffect(()=>{
  if(!path||finished)return;
  let disposed=false,busy=false,timer:ReturnType<typeof setTimeout>|undefined;const controller=new AbortController();
  const tick=async()=>{
   if(disposed||busy||document.hidden)return;busy=true;
   if(timer)clearTimeout(timer);
   try{const value=await api<T>(path,{signal:controller.signal});if(!disposed)callbacks.current.onUpdate(value);}
   catch(e){if(!disposed&&!controller.signal.aborted)callbacks.current.onError((e as Error).message);}
   finally{busy=false;if(!disposed)timer=setTimeout(()=>void tick(),3000);}
  };
  const resume=()=>{if(!document.hidden)void tick();};
  timer=setTimeout(()=>void tick(),3000);window.addEventListener('focus',resume);document.addEventListener('visibilitychange',resume);
  return()=>{disposed=true;controller.abort();if(timer)clearTimeout(timer);window.removeEventListener('focus',resume);document.removeEventListener('visibilitychange',resume);};
 },[path,finished]);
}

export function useBattleUpdates<T>(id:string|undefined,finished:boolean,onUpdate:(value:T)=>void,onError:(message:string)=>void){useLiveUpdates(id?`/battles/${id}`:undefined,finished,onUpdate,onError);}
