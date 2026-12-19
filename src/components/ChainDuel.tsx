import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Activity,ArrowRight,BookOpen,ChevronLeft,Flag,Lightbulb,Menu,Settings,Shield,Users,Volume2,VolumeX,Zap} from 'lucide-react';
import {adjacent,campaignPar,campaignStars,computerMove,legal,newDuel,palette,place,width} from '../games/duel';
import './chainDuel.css';

type Mode='Campaign'|'Pass & Play';
type Panel='Settings'|'Stats'|'Achievements'|'How to play'|'Pause'|'Levels'|null;
interface Progress {played:number;wins:number;best:number;stars:Record<number,number>;last:string}
const modes=[{name:'Campaign',icon:Flag},{name:'Pass & Play',icon:Users}] as const;
const tools=[{name:'Settings',icon:Settings},{name:'Stats',icon:Activity},{name:'Achievements',icon:Shield},{name:'How to play',icon:BookOpen}] as const;
const rivals=['Ember','Pulse','Vector','Helix','Nova','Quasar'];
const rules='Place an orb on any empty square or one of your own. Corners burst at 2, edges at 3, and interior squares at 4. Each burst sends one orb to every orthogonal neighbor and captures it. Once both sides have moved, eliminate every opposing orb to win.';
function load<T,>(key:string,initial:T):T{
 try{return JSON.parse(localStorage.getItem('reaction-'+key)??'null')??initial;}catch{return initial;}
}
function save(key:string,value:unknown){try{localStorage.setItem('reaction-'+key,JSON.stringify(value));}catch{/* Storage may be unavailable. */}}
export default function ChainDuel({onClose}:{onClose?:()=>void}){
 const [mode,setMode]=useState<Mode>('Pass & Play'),[active,setActive]=useState(false),[panel,setPanel]=useState<Panel>(null);
 const [game,setGame]=useState(newDuel);
 const [prefs,setPrefs]=useState(()=>{const saved=load('settings',{muted:false,speed:250});return {muted:saved.muted,speed:saved.speed===105?105:250};});
 const [stats,setStats]=useState<Progress>(()=>load('progress',{played:0,wins:0,best:0,stars:{},last:''}));
 const [level,setLevel]=useState(1),[hint,setHint]=useState(-1);
 const [match,setMatch]=useState('');
 const audio=useRef<AudioContext|null>(null),settings=useRef(prefs),dialog=useRef<HTMLDialogElement>(null);
 settings.current=prefs;
 const waves=game.waves;
 const [playback,setPlayback]=useState({match:'',move:-1,step:0,duration:250});
 const sameMove=playback.match===match&&playback.move===game.moves;
 const step=sameMove?playback.step:0,duration=sameMove?playback.duration:prefs.speed;
 const frame=waves[step],board=frame?.board??game.board;
 const combo=waves.slice(0,step+1).reduce((s,w)=>s+w.sources.length,0);
 const cpu=mode==='Campaign';

 const ready=active&&!panel&&!frame&&!game.winner&&(!cpu||game.turn===1);
 const who=(s:number)=>cpu?(s===1?'You':rival):(s===1?'Player 1':'Player 2');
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
 useEffect(()=>{save('settings',prefs);},[prefs]);
 useEffect(()=>{save('progress',stats);},[stats]);
 useEffect(()=>{if(panel){if(dialog.current?.showModal)dialog.current.showModal();else dialog.current?.setAttribute('open','');}else dialog.current?.close?.();},[panel]);
 useEffect(()=>{
  // Rooms from the previous version are retired; do not reconnect to them.
  sessionStorage.removeItem('reaction-seat');
  return ()=>{void audio.current?.close();audio.current=null;};
 },[]);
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
  if(!active||frame||!cpu||panel||game.turn!==-1||game.winner)return;
  const timer=setTimeout(()=>setGame(d=>place(d,computerMove(d,level))),520);return ()=>clearTimeout(timer);
 },[active,frame,cpu,panel,game,level]);
 useEffect(()=>{
  if(!active||!match)return;
  const best=waves.reduce((s,w)=>s+w.sources.length,0);
  setStats(prev=>{
   if(!game.winner||prev.last===match)return best>prev.best?{...prev,best}:prev;
   const won=game.winner===1,stars={...prev.stars};
   if(won&&mode==='Campaign')stars[level]=Math.max(stars[level]??0,campaignStars(game.moves,par));
   return {played:prev.played+1,wins:prev.wins+Number(won),best:Math.max(best,prev.best),stars,last:match};
  });
 },[active,match,game.moves,game.winner]);
 function start(m:Mode,l=level){enable();setMode(m);setLevel(l);setPanel(null);setGame(newDuel());setMatch(String(Date.now()));setHint(-1);setActive(true);}
 function home(){setActive(false);setGame(newDuel());setPanel(null);}
 function move(i:number){
  if(!ready||!legal(game,i))return;
  enable();setHint(-1);setGame(d=>place(d,i));
 }
 function choose(m:Mode){if(m==='Campaign'){setLevel(unlocked);setMode(m);setPanel('Levels');}else start(m);}
 const sound=<button className="duel-secondary" aria-label={prefs.muted?'Enable sound':'Mute sound'} onClick={()=>{enable();setPrefs({...prefs,muted:!prefs.muted});}}>{prefs.muted?<VolumeX/>:<Volume2/>} Sound {prefs.muted?'off':'on'}</button>;
 return <main className="reactor"><div className={'deck '+(active?'playing':'lobby')}>
 {!active?<>{onClose&&<button className="duel-secondary duel-back" onClick={onClose}><ChevronLeft/>Back to Brain Wars</button>}
 <header className="deck-title"><div className="atom" aria-hidden="true"><i/><i/><i/></div><h1>Chain Reaction</h1></header>
 <div className="modes">{modes.map(({name,icon:Icon},i)=><button className="game-card mode-card" key={name} onClick={()=>choose(name)}><span className="mode-icon"><Icon/></span><span><strong>{name}</strong><small>{[Object.values(stats.stars).reduce((a,b)=>a+b,0)+' / 300 stars · 100 levels','Two players, one screen'][i]}</small></span><ArrowRight/></button>)}</div>
 <p className="duel-availability">Online and nearby multiplayer are temporarily unavailable while backend integration is planned.</p><nav aria-label="Chain Reaction tools">{tools.map(({name,icon:Icon})=><button className="duel-secondary" key={name} onClick={()=>setPanel(name)}><Icon/>{name}</button>)}</nav>
 </>:<>
 <header className="hud"><button className="duel-secondary" aria-label="Game menu" onClick={()=>setPanel('Pause')}><Menu/></button><div><h1>{mode==='Campaign'?'Level '+level+' · '+rival:mode}</h1><small>Moves {game.moves}{mode==='Campaign'?' · par '+par+' · '+('★'.repeat(stars)+'☆'.repeat(3-stars)):''}</small></div><button className="primary advice" disabled={!ready} onClick={()=>setHint(computerMove(game,'Hard'))}><Lightbulb/> Hint</button></header>
 <div className="scores" style={{'--turn':hue} as CSSProperties}><strong role="status">{frame?'Cascade':game.winner?who(game.winner)+' won':who(game.turn)==='You'?'Your turn':who(game.turn)+' to move'}</strong>{[1,-1].map(s=><span key={s} style={{'--turn':s===1?palette.Red:palette.Green} as CSSProperties}><i style={{background:s===1?palette.Red:palette.Green}}/>{who(s)} <b>{board.reduce((a,v)=>a+(v*s>0?Math.abs(v):0),0)}</b></span>)}</div>
 <div className="arena" style={{'--turn':hue} as CSSProperties}>{frame&&combo>=2&&<output key={combo}>Chain ×{combo}</output>}
 <div className="duel-grid">{board.map((v,i)=><button key={i} disabled={!ready||!legal(game,i)} className={hint===i?'suggested':''} aria-label={`Row ${Math.floor(i/width)+1}, column ${i%width+1}: ${v?who(Math.sign(v))+' '+Math.abs(v):'empty'}`} onClick={()=>void move(i)} style={{'--piece':v<0?palette.Green:palette.Red} as CSSProperties}>
 <span className={'cluster n'+Math.min(Math.abs(v),3)} hidden={frame?.sources.includes(i)}>{Array.from({length:Math.min(Math.abs(v),3)},(_,j)=><i key={j}/>)}</span>
 {frame?.sources.includes(i)&&<span key={game.moves+'-'+step} className="blast" style={{'--duration':duration+'ms','--piece':game.turn===-1?palette.Red:palette.Green} as CSSProperties}><b/>{adjacent(i).map(j=><i key={j} style={{'--dx':(j%width-i%width)*100+'%','--dy':(Math.floor(j/width)-Math.floor(i/width))*100+'%'} as CSSProperties}/>)}</span>}
 </button>)}</div></div><footer>{sound}{game.winner&&!frame&&<button className="primary" onClick={()=>start(mode,mode==='Campaign'&&game.winner===1?Math.min(100,level+1):level)}>{mode==='Campaign'&&game.winner===1?'Next circuit':'Play again'} <ArrowRight/></button>}</footer></>}
 {panel&&<dialog className="duel-panel" ref={dialog} onCancel={()=>setPanel(null)}><header><h2>{panel==='Levels'?'Campaign':panel==='Pause'?'Game menu':panel}</h2><button className="duel-secondary" aria-label="Back" onClick={()=>setPanel(null)}><ChevronLeft/></button></header>
 {panel==='Settings'&&<>{sound}<label>Chain Speed<select value={prefs.speed} onChange={e=>setPrefs({...prefs,speed:Number(e.target.value)})}><option value={250}>Normal</option><option value={105}>Fast</option></select></label></>}
 {panel==='How to play'&&<p>{rules}</p>}
 {panel==='Stats'&&<dl>{[['Completed matches',stats.played],['First player / personal wins',stats.wins],['Longest chain',stats.best]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
 {panel==='Achievements'&&<dl>{[3,6,10,21,28].map(n=><div key={n}><dt>Chain ×{n}</dt><dd>{stats.best>=n?'Unlocked':'Locked'}</dd></div>)}</dl>}
 {panel==='Levels'&&<><label>Circuit<select value={level} onChange={e=>setLevel(Number(e.target.value))}>{Array.from({length:100},(_,k)=><option key={k} value={k+1} disabled={k+1>unlocked}>{k+1} · {k+1>unlocked?'Locked':'★'.repeat(stats.stars[k+1]??0)||'Open'}</option>)}</select></label><button className="primary" onClick={()=>start('Campaign',level)}>Launch circuit <Zap/></button></>}
 {panel==='Pause'&&<><button className="duel-secondary" onClick={()=>setPanel('Settings')}>Settings</button><button className="duel-secondary" onClick={()=>start(mode)}>Restart match</button><button className="duel-secondary" onClick={home}>Main menu</button></>}
 </dialog>}</div></main>;
}
