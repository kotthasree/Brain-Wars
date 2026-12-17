import {useRef,useState} from 'react';
import GameSession from '../components/GameSession';
import {api,startSession,type CloudSession,type GameAction} from './api';
import type {Result} from '../storage';
export default function CloudGame({session:initial,onClose,onSaved}:{session:CloudSession;onClose:()=>void;onSaved:(result:Result)=>void}){
 const [session,setSession]=useState(initial),[status,setStatus]=useState(''),[failed,setFailed]=useState(false),[saving,setSaving]=useState(false),[saved,setSaved]=useState<Result|undefined>();
 const pending=useRef<GameAction[]>([]);
 const submit=async(actions:GameAction[])=>{pending.current=actions;setSaving(true);setFailed(false);setStatus('Verifying your moves and saving to your account…');try{const result=await api<Result>(`/sessions/${session.id}/finish`,{method:'POST',body:JSON.stringify({actions})});setSaved(result);setStatus('Verified and saved to your account. Time includes the full server session.');onSaved(result);}catch(e){setFailed(true);setStatus((e as Error).message+' Keep this game open and retry to save.');}finally{setSaving(false);}};
 const restart=async(fresh=false)=>{if(saving)return;setSaving(true);try{setSession(fresh?await startSession(session.game,session.difficulty,'practice'):await api<CloudSession>(`/sessions/${session.id}/retry`,{method:'POST'}));setSaved(undefined);setStatus('');setFailed(false);}catch(e){setStatus((e as Error).message);}finally{setSaving(false);}};
 return <><GameSession key={session.id} {...session} onClose={()=>{if(!saving)onClose();}} onResult={(_r,actions)=>void submit(actions??[])} savedResult={saved} cloudSession onRestart={()=>void restart()} onNewPuzzle={()=>void restart(true)}/>{status&&<div className="cloud-save-status" role="status"><span>{status}</span>{failed&&<button onClick={()=>void submit(pending.current)}>Retry save</button>}</div>}</>;
}
