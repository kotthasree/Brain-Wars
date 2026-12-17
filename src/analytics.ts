import {brainScore,scoreResult} from './scoring';
import {games,type GameId,type Difficulty} from './games/engine';
import {localDate,type Result} from './storage';
export interface StatsFilters {period:'7'|'30'|'all';game:GameId|'all';mode:'daily'|'practice'|'all';difficulty:Difficulty|'all'}
export const defaultFilters:StatsFilters={period:'30',game:'all',mode:'all',difficulty:'all'};
export function personalResults(results:Result[]){return [...new Map(results.filter(r=>r.mode!=='battle').map(r=>[r.id,r])).values()].sort((a,b)=>a.date.localeCompare(b.date));}
const average=(values:number[])=>values.length?values.reduce((sum,n)=>sum+n,0)/values.length:null;
function daysBefore(now:Date,days:number){const date=new Date(now);date.setDate(date.getDate()-days);return localDate(date);}
function summarize(runs:Result[]){const wins=runs.filter(r=>r.won);return {runs:runs.length,wins:wins.length,winRate:runs.length?Math.round(wins.length/runs.length*100):null,averageScore:average(runs.map(r=>scoreResult(r).points)),averagePerformance:average(runs.map(r=>scoreResult(r).performance)),solveSeconds:average(wins.map(r=>r.seconds)),bestSeconds:wins.length?Math.min(...wins.map(r=>r.seconds)):null};}
export function statistics(results:Result[],filters:StatsFilters=defaultFilters,now=new Date()){
 const today=localDate(now),start=filters.period==='all'?null:daysBefore(now,Number(filters.period)-1);
 const runs=personalResults(results).filter(r=>r.date<=today&&(!start||r.date>=start)&&(filters.game==='all'||r.game===filters.game)&&(filters.mode==='all'||r.mode===filters.mode)&&(filters.difficulty==='all'||r.difficulty===filters.difficulty));
 const days=filters.period==='7'?7:30;
 const activity=Array.from({length:days},(_,i)=>{const date=daysBefore(now,days-1-i);return {date,...summarize(runs.filter(r=>r.date===date))};});
 return {...summarize(runs),credits:brainScore(runs),history:[...runs].reverse(),activity,byGame:games.map(game=>({...game,...summarize(runs.filter(r=>r.game===game.id))}))};
}
export function skillInsights(results:Result[]){
 const runs=personalResults(results);
 const areas=games.map(game=>{
  const samples=runs.filter(r=>r.game===game.id),wins=samples.filter(r=>r.won),measured=wins.filter(r=>(r.optimalMoves??0)>0&&(r.totalMoves??r.moves)>0);
  const efficiency=average(measured.map(r=>Math.min(1,r.optimalMoves!/(r.totalMoves??r.moves))*100));
  return {...game,samples:samples.length,solved:wins.length,value:average(samples.map(r=>scoreResult(r).performance)),efficiency,efficiencySamples:measured.length,hints:average(samples.map(r=>r.hints)),solveSeconds:average(wins.map(r=>r.seconds)),speed:average(samples.map(r=>scoreResult(r).speed)),latestDifficulty:samples.at(-1)?.difficulty??'easy' as Difficulty};
 });
 const played=areas.filter(a=>a.samples>0),unplayed=areas.filter(a=>!a.samples),highest=Math.max(0,...played.map(a=>a.value!)),lowest=Math.min(...played.map(a=>a.value!));
 const strengths=highest>0?played.filter(a=>a.value===highest):[];
 const focus=played.length>1&&lowest<highest?played.find(a=>a.value===lowest):played.find(a=>a.solved<a.samples||(a.efficiency!==null&&a.efficiency<90)||(a.hints??0)>0)??null;
 const recommendations: {game:GameId;difficulty:Difficulty;title:string;evidence:string;advice:string}[]=[];
 if(focus){
  const difficulty:Difficulty=focus.solved/focus.samples<.75?'easy':focus.latestDifficulty;
  if(focus.solved/focus.samples<.75)recommendations.push({game:focus.id,difficulty,title:`Build consistency in ${focus.name}`,evidence:`${focus.solved} of ${focus.samples} saved runs solved.`,advice:'Practise on easy and aim for a complete solve before chasing a faster time.'});
  else if(focus.efficiency!==null&&focus.efficiency<95)recommendations.push({game:focus.id,difficulty,title:`Use fewer moves in ${focus.name}`,evidence:`${Math.round(focus.efficiency)}% average move efficiency across ${focus.efficiencySamples} solved runs with recorded solver targets.`,advice:focus.id==='rule'?'Compare every option with a rejected example before guessing. Undone guesses still count.':'Plan the next few moves before acting. Undo helps you explore, but its move cost remains.'});
  else if((focus.hints??0)>0)recommendations.push({game:focus.id,difficulty,title:`Try more independent ${focus.name} solves`,evidence:`${focus.hints!.toFixed(1)} hints per saved run on average.`,advice:'Try one practice puzzle without hints, then compare your reasoning with a hint if you get stuck.'});
  else if((focus.speed??100)<80&&focus.solveSeconds!==null)recommendations.push({game:focus.id,difficulty,title:`Build fluency in ${focus.name}`,evidence:`${Math.round(focus.solveSeconds)} seconds per successful solve on average.`,advice:'Repeat the same difficulty to make your approach more familiar. Keep accuracy and move efficiency ahead of speed.'});
  else recommendations.push({game:focus.id,difficulty,title:`Keep practising ${focus.name}`,evidence:`${Math.round(focus.value!)} / 100 average performance across ${focus.samples} saved runs.`,advice:'Repeat this difficulty and focus on a reliable solve with fewer moves before increasing the challenge.'});
 }
 for(const area of unplayed)recommendations.push({game:area.id,difficulty:'easy',title:`Explore ${area.skill.toLowerCase()}`,evidence:`No ${area.name} results yet.`,advice:`Play ${area.name} to build a baseline. An unplayed game is not a measured weakness.`});
 if(!recommendations.length&&played.length)recommendations.push({game:played.reduce((a,b)=>a.samples<=b.samples?a:b).id,difficulty:'medium',title:'Keep your skills balanced',evidence:played.length>1&&lowest===highest?'Your measured game averages are tied.':`${runs.length} completed runs recorded across ${played.length} games.`,advice:'Try another practice challenge to build a more reliable picture of your performance.'});
 return {samples:runs.length,areas,strengths,recommendations,played:played.length};
}
