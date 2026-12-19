import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Activity,ArrowRight,BookOpen,ChevronLeft,Flag,Globe,Lightbulb,Menu,Radio,Settings,Shield,Users,Volume2,VolumeX,Zap} from 'lucide-react';
import {adjacent,campaignPar,campaignStars,computerMove,legal,newDuel,palette,place,width,type Color,type Duel} from '../games/duel';
import './chainDuel.css';

type Mode='Campaign'|'Pass & Play'|'Online Multiplayer'|'Nearby Multiplayer';
type Panel='Settings'|'Stats'|'Achievements'|'How to play'|'Room'|'Pause'|'Levels'|null;
interface Seat {code:string;token:string;seat:number;colors:Color[];game:Duel}
interface Progress {played:number;wins:number;best:number;stars:Record<number,number>;last:string}
const modes=[{name:'Campaign',icon:Flag},{name:'Pass & Play',icon:Users},{name:'Online Multiplayer',icon:Globe},{name:'Nearby Multiplayer',icon:Radio}] as const;
const tools=[{name:'Settings',icon:Settings},{name:'Stats',icon:Activity},{name:'Achievements',icon:Shield},{name:'How to play',icon:BookOpen}] as const;
const rivals=['Ember','Pulse','Vector','Helix','Nova','Quasar'];
const rules='Place an orb on any empty square or one of your own. Corners burst at 2, edges at 3, and interior squares at 4. Each burst sends one orb to every orthogonal neighbor and captures it. Once both sides have moved, eliminate every opposing orb to win.';
function load<T,>(key:string,initial:T):T{
 try{return JSON.parse(localStorage.getItem('reaction-'+key)??'null')??initial;}catch{return initial;}
}
function save(key:string,value:unknown){try{localStorage.setItem('reaction-'+key,JSON.stringify(value));}catch{/* Storage may be unavailable. */}}
async function request(action:string,params:Record<string,string>,token=''):Promise<Seat>{
 const res=await fetch('/api/duel?'+new URLSearchParams({...params,action}),{method:'POST',headers:{'x-duel-client':'1','x-seat':token}});
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Connect both players to the same room server.');
 const data=await res.json();if(!res.ok)throw Error(data.error);return data;
}
export default function ChainDuel({onClose}:{onClose?:()=>void}){
 const [mode,setMode]=useState<Mode>('Pass & Play'),[active,setActive]=useState(false),[panel,setPanel]=useState<Panel>(null);
 const [local,setLocal]=useState(newDuel),[seat,setSeat]=useState<Seat|null>(null);
 const [roomAvailable,setRoomAvailable]=useState<boolean|null>(null);
 const [code,setCode]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [prefs,setPrefs]=useState(()=>{const saved=load('settings',{muted:false,speed:250});return {muted:saved.muted,speed:saved.speed===105?105:250};});
 const [stats,setStats]=useState<Progress>(()=>load('progress',{played:0,wins:0,best:0,stars:{},last:''}));
 const [level,setLevel]=useState(1),[hint,setHint]=useState(-1);
 const [match,setMatch]=useState(''),[share,setShare]=useState(false);
 const audio=useRef<AudioContext|null>(null),settings=useRef(prefs),dialog=useRef<HTMLDialogElement>(null);
 settings.current=prefs;
 const game=seat?.game??local,waves=game.waves;
 const [playback,setPlayback]=useState({match:'',move:-1,step:0,duration:250});
 const sameMove=playback.match===match&&playback.move===game.moves;
 const step=sameMove?playback.step:0,duration=sameMove?playback.duration:prefs.speed;
 const frame=waves[step],board=frame?.board??game.board;
 const combo=waves.slice(0,step+1).reduce((s,w)=>s+w.sources.length,0);
 const cpu=mode==='Campaign',mySide=seat?.seat===1?-1:1;
 const waiting=!!seat&&seat.colors.length===1;
 const ready=active&&!panel&&!busy&&!frame&&!waiting&&!game.winner&&(seat?game.turn===mySide:!cpu||game.turn===1);
 const who=(s:number)=>seat?(s===mySide?'You':'Rival'):cpu?(s===1?'You':rival):(s===1?'Player 1':'Player 2');
 const unlocked=Math.min(100,Math.max(1,...Object.keys(stats.stars).map(k=>Number(k)+1)));
 const par=campaignPar(level),stars=campaignStars(game.moves,par);
 const rival=rivals[(level-1)%rivals.length];
 const activeSide=frame?-game.turn:(game.winner??game.turn);
 const hue=activeSide===1?palette.Red:palette.Green;
 function enable(){try{audio.current??=new AudioContext();void audio.current.resume().catch(()=>{});}catch{/* Optional audio. */}}
 function pop(n:number){
  const ctx=audio.current;if(settings.current.muted||ctx?.state!=='running')return;
  const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime,f=290+Math.log2(n+1)*115;
  osc.frequency.setValueAtTime(f*.65,now);osc.frequency.exponentialRampToValueAtTime(f*1.8,now+.018);
  osc.frequency.exponentialRampToValueAtTime(f*.7,now+.1);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.09,now+.009);gain.gain.exponentialRampToValueAtTime(.0001,now+.115);
  osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(now+.12);
 }
 useEffect(()=>{
  let live=true;
  fetch('/api/duel?action=availability',{headers:{'x-duel-client':'1'}}).then(async res=>res.ok&&(await res.json()).available===true).then(value=>{if(live)setRoomAvailable(value);}).catch(()=>{if(live)setRoomAvailable(false);});
  return ()=>{live=false;};
 },[]);
 useEffect(()=>{save('settings',prefs);},[prefs]);
 useEffect(()=>{save('progress',stats);},[stats]);
 useEffect(()=>{if(panel){if(dialog.current?.showModal)dialog.current.showModal();else dialog.current?.setAttribute('open','');}else dialog.current?.close?.();},[panel]);
 function accept(s:Seat){setSeat(s);setMatch(s.code);setActive(true);}
 useEffect(()=>{
  let live=true;
  try{const saved=JSON.parse(sessionStorage.getItem('reaction-seat')??'null');
   if(saved)void request('state',{code:saved.code},saved.token).then(s=>{if(live){accept(s);setMode(saved.mode);}}).catch(()=>{if(live)sessionStorage.removeItem('reaction-seat');});
  }catch{/* Missing seat. */}
  return ()=>{live=false;void audio.current?.close();audio.current=null;};
 },[]);
 useEffect(()=>{
  if(!seat)return;
  let live=true,running=false;
  const timer=setInterval(async()=>{if(running)return;running=true;
   try{const s=await request('state',{code:seat.code},seat.token);if(live){setSeat(old=>old&&s.game.moves>=old.game.moves?s:old);setError('');}}
   catch(e){if(live)setError((e as Error).message);}finally{running=false;}
  },450);return ()=>{live=false;clearInterval(timer);};
 },[seat?.token]);
 useEffect(()=>{
  setHint(-1);
  if(!active||!game.moves)return;
  pop(0);
  let timer:ReturnType<typeof setTimeout>,chain=0;
  function playWave(index:number){
   const duration=settings.current.speed;
   setPlayback({match,move:game.moves,step:index,duration});
   if(index>=waves.length)return;
   chain+=waves[index].sources.length;
   pop(chain);
   timer=setTimeout(()=>playWave(index+1),duration);
  }
  playWave(0);
  return ()=>clearTimeout(timer);
 },[active,match,game.moves]);
 useEffect(()=>{
  if(!active||frame||!cpu||panel||local.turn!==-1||local.winner)return;
  const timer=setTimeout(()=>setLocal(d=>place(d,computerMove(d,level))),520);return ()=>clearTimeout(timer);
 },[active,frame,cpu,panel,local,level]);
 useEffect(()=>{
  if(!active||!match)return;
  const best=waves.reduce((s,w)=>s+w.sources.length,0);
  setStats(prev=>{
   if(!game.winner||prev.last===match)return best>prev.best?{...prev,best}:prev;
   const won=game.winner===mySide,stars={...prev.stars};
   if(won&&mode==='Campaign')stars[level]=Math.max(stars[level]??0,campaignStars(game.moves,par));
   return {played:prev.played+1,wins:prev.wins+Number(won),best:Math.max(best,prev.best),stars,last:match};
  });
 },[active,match,game.moves,game.winner]);
 function start(m:Mode,l=level){enable();setMode(m);setLevel(l);setPanel(null);setLocal(newDuel());setMatch(String(Date.now()));setHint(-1);setActive(true);}
 async function connect(join:boolean){
  enable();setBusy(true);setError('');
  try{const s=await request(join?'join':'create',{code:code.trim().toUpperCase(),color:join?'Green':'Red'});accept(s);setPanel(null);sessionStorage.setItem('reaction-seat',JSON.stringify({code:s.code,token:s.token,mode}));}
  catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 async function home(){
  if(seat){setBusy(true);try{await request('leave',{code:seat.code},seat.token);}catch(e){setError((e as Error).message);setBusy(false);return;}sessionStorage.removeItem('reaction-seat');}
  setBusy(false);setActive(false);setSeat(null);setLocal(newDuel());setPanel(null);setShare(false);setError('');
 }
 async function move(i:number){
  if(!ready||!legal(game,i))return;enable();setHint(-1);
  if(!seat){setLocal(d=>place(d,i));return;}
  setBusy(true);try{setSeat(await request('move',{code:seat.code,index:String(i),moves:String(game.moves)},seat.token));}catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 function choose(m:Mode){setError('');if(m==='Campaign'){setLevel(unlocked);setMode(m);setPanel('Levels');}else if(m==='Online Multiplayer'||m==='Nearby Multiplayer'){setMode(m);setPanel('Room');}else start(m);}
 const sound=<button className="duel-secondary" aria-label={prefs.muted?'Enable sound':'Mute sound'} onClick={()=>{enable();setPrefs({...prefs,muted:!prefs.muted});}}>{prefs.muted?<VolumeX/>:<Volume2/>} Sound {prefs.muted?'off':'on'}</button>;
 return <main className="reactor"><div className={'deck '+(active?'playing':'lobby')}>
 {!active?<>{onClose&&<button className="duel-secondary duel-back" onClick={onClose}><ChevronLeft/>Back to Brain Wars</button>}
 <header className="deck-title"><div className="atom" aria-hidden="true"><i/><i/><i/></div><h1>Chain Reaction</h1></header>
 <div className="modes">{modes.map(({name,icon:Icon},i)=><button className="game-card mode-card" key={name} onClick={()=>choose(name)}><span className="mode-icon"><Icon/></span><span><strong>{name}</strong><small>{[Object.values(stats.stars).reduce((a,b)=>a+b,0)+' / 300 stars · 100 levels','Two players, one screen','Join with a six-character code','Connect on the same Wi-Fi'][i]}</small></span><ArrowRight/></button>)}</div>
 <nav aria-label="Chain Reaction tools">{tools.map(({name,icon:Icon})=><button className="duel-secondary" key={name} onClick={()=>setPanel(name)}><Icon/>{name}</button>)}</nav>
 </>:<>
 <header className="hud"><button className="duel-secondary" aria-label="Game menu" onClick={()=>setPanel('Pause')}><Menu/></button><div><h1>{mode==='Campaign'?'Level '+level+' · '+rival:mode}</h1><small>Moves {game.moves}{mode==='Campaign'?' · par '+par+' · '+('★'.repeat(stars)+'☆'.repeat(3-stars)):''}</small></div><button className="primary advice" disabled={!ready} onClick={()=>setHint(computerMove(game,'Hard'))}><Lightbulb/> Hint</button></header>
 <div className="scores" style={{'--turn':hue} as CSSProperties}><strong role="status">{waiting?'Awaiting rival':frame?'Cascade':game.winner?who(game.winner)+' won':who(game.turn)==='You'?'Your turn':who(game.turn)+' to move'}</strong>{[1,-1].map(s=><span key={s} style={{'--turn':s===1?palette.Red:palette.Green} as CSSProperties}><i style={{background:s===1?palette.Red:palette.Green}}/>{who(s)} <b>{board.reduce((a,v)=>a+(v*s>0?Math.abs(v):0),0)}</b></span>)}</div>
 {seat&&<button className="duel-secondary room-code" onClick={async()=>{try{await navigator.clipboard.writeText(seat.code);setShare(true);}catch{setShare(false);}}}>{share?'Copied':'Room code'} · {seat.code}</button>}
 <div className="arena" style={{'--turn':hue} as CSSProperties}>{frame&&combo>=2&&<output key={combo}>Chain ×{combo}</output>}
 <div className="duel-grid">{board.map((v,i)=><button key={i} disabled={!ready||!legal(game,i)} className={hint===i?'suggested':''} aria-label={`Row ${Math.floor(i/width)+1}, column ${i%width+1}: ${v?who(Math.sign(v))+' '+Math.abs(v):'empty'}`} onClick={()=>void move(i)} style={{'--piece':v<0?palette.Green:palette.Red} as CSSProperties}>
 <span className={'cluster n'+Math.min(Math.abs(v),3)} hidden={frame?.sources.includes(i)}>{Array.from({length:Math.min(Math.abs(v),3)},(_,j)=><i key={j}/>)}</span>
 {frame?.sources.includes(i)&&<span key={game.moves+'-'+step} className="blast" style={{'--duration':duration+'ms','--piece':game.turn===-1?palette.Red:palette.Green} as CSSProperties}><b/>{adjacent(i).map(j=><i key={j} style={{'--dx':(j%width-i%width)*100+'%','--dy':(Math.floor(j/width)-Math.floor(i/width))*100+'%'} as CSSProperties}/>)}</span>}
 </button>)}</div></div><footer>{sound}{game.winner&&!frame&&<button className="primary" onClick={()=>seat?void home():start(mode,mode==='Campaign'&&game.winner===1?Math.min(100,level+1):level)}>{seat?'Main menu':mode==='Campaign'&&game.winner===1?'Next circuit':'Play again'} <ArrowRight/></button>}</footer></>}
 {panel&&<dialog className="duel-panel" ref={dialog} onCancel={()=>setPanel(null)}><header><h2>{panel==='Room'?mode:panel==='Levels'?'Campaign':panel==='Pause'?'Game menu':panel}</h2><button className="duel-secondary" aria-label="Back" onClick={()=>setPanel(null)}><ChevronLeft/></button></header>
 {panel==='Settings'&&<>{sound}<label>Chain Speed<select value={prefs.speed} onChange={e=>setPrefs({...prefs,speed:Number(e.target.value)})}><option value={250}>Normal</option><option value={105}>Fast</option></select></label></>}
 {panel==='How to play'&&<p>{rules}</p>}
 {panel==='Stats'&&<dl>{[['Completed matches',stats.played],['First player / personal wins',stats.wins],['Longest chain',stats.best]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
 {panel==='Achievements'&&<dl>{[3,6,10,21,28].map(n=><div key={n}><dt>Chain ×{n}</dt><dd>{stats.best>=n?'Unlocked':'Locked'}</dd></div>)}</dl>}
 {panel==='Levels'&&<><label>Circuit<select value={level} onChange={e=>setLevel(Number(e.target.value))}>{Array.from({length:100},(_,k)=><option key={k} value={k+1} disabled={k+1>unlocked}>{k+1} · {k+1>unlocked?'Locked':'★'.repeat(stats.stars[k+1]??0)||'Open'}</option>)}</select></label><button className="primary" onClick={()=>start('Campaign',level)}>Launch circuit <Zap/></button></>}
 {panel==='Room'&&<><p role="status">{roomAvailable===null?'Checking room service…':roomAvailable?'Room service available.':'Room service unavailable on this deployment.'}</p><p>{mode==='Nearby Multiplayer'?'Open the same server address on both devices over Wi-Fi.':'Both players need the same reachable server. Share the code with your friend.'}</p><button className="primary" disabled={busy||roomAvailable!==true} onClick={()=>void connect(false)}>Create room</button><form onSubmit={e=>{e.preventDefault();void connect(true);}}><label>Room code<input value={code} maxLength={6} onChange={e=>setCode(e.target.value.toUpperCase())}/></label><button className="duel-secondary" disabled={busy||roomAvailable!==true||code.trim().length!==6}>Join room</button></form></>}
 {panel==='Pause'&&<><button className="duel-secondary" onClick={()=>setPanel('Settings')}>Settings</button>{!seat&&<button className="duel-secondary" onClick={()=>start(mode)}>Restart match</button>}<button className="duel-secondary" disabled={busy} onClick={()=>void home()}>{seat?'Leave room':'Main menu'}</button></>}
 {error&&<p role="alert">{error}</p>}</dialog>}{error&&!panel&&<p role="alert">{error}</p>}</div></main>;
}
