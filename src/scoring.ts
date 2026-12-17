import type {GameId} from './games/engine';
import type {Result} from './storage';

// Fixed comparison targets are product scoring benchmarks, not population norms.
const benchmarks:Record<GameId,{seconds:number[];moves:number[]}>= {
  chain:{seconds:[60,120,180],moves:[2,3,4]},
  gravity:{seconds:[90,180,300],moves:[3,4,5]},
  rule:{seconds:[60,120,180],moves:[1,1,1]},
};
const tiers={easy:0,medium:1,hard:2};
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export function scoreResult(result:Result){
 const tier=tiers[result.difficulty],benchmark=benchmarks[result.game];
 if(result.puzzleVersion===3){
  const efficiency=result.won?clamp(Math.max(1,result.optimalMoves??1)/Math.max(1,result.totalMoves??result.moves)):0;
  const speed=result.won?1/(1+Math.max(0,result.seconds)/benchmark.seconds[tier]):0;
  const quality=result.won?Math.round(1000*efficiency**1.5*(0.75+0.25*speed)/(1+0.12*result.hints)):0;
  return {points:Math.round(quality*[1,1.25,1.5][tier]),performance:Math.round(quality/10),speed:Math.round(speed*100)};
 }

 const attempts=Math.max(1,result.totalMoves??result.moves);
 const optimal=Math.max(1,result.optimalMoves??benchmark.moves[tier]);
 const accuracy=result.won?(result.game==='rule'?1/attempts:1):0;
 const efficiency=result.won?clamp(optimal/attempts):0;
 const speed=result.won?clamp(benchmark.seconds[tier]/Math.max(1,result.seconds)):0;
 const independence=result.won?1/(1+result.hints):0;
 const quality=result.won?Math.round(400+200*accuracy+200*efficiency+150*speed+50*independence):0;
 return {points:Math.round(quality*[1,1.25,1.5][tier]),performance:Math.round(quality/10),speed:Math.round(speed*100)};
}
export function brainScore(results:Result[]){
 const credited=new Set<string>();let total=0;
 for(const r of results){if(!r.won||r.mode!=='daily')continue;const key=`${r.date}:${r.game}:${r.difficulty}`;if(credited.has(key))continue;const points=r.dailyCredit??scoreResult(r).points;if(points<=0)continue;credited.add(key);total+=points;}
 return total;
}
const categories=[
 {id:'logic',name:'Logical reasoning',games:['rule'],color:'#b89af7',source:'Rule Hunter'},
 {id:'patterns',name:'Pattern recognition',games:['rule'],color:'#85b5ff',source:'Rule Hunter'},
 {id:'strategy',name:'Strategic thinking',games:['chain'],color:'#74d7c0',source:'Chain Reaction'},
 {id:'spatial',name:'Spatial reasoning',games:['gravity'],color:'#efbe79',source:'Gravity Shift'},
 {id:'speed',name:'Problem-solving speed',games:['chain','gravity','rule'],color:'#ed9ecb',source:'All games'},
] as const;
export function brainProfile(results:Result[]){
 // IDs guard against repeated results supplied by callers or older storage versions.
 const unique=[...new Map(results.filter(r=>r.mode!=='battle').map(r=>[r.id,r])).values()];
 const rows=categories.map(category=>{const runs=unique.filter(r=>(category.games as readonly string[]).includes(r.game));return {...category,samples:runs.length,value:runs.length?Math.round(runs.reduce((sum,r)=>sum+(category.id==='speed'?scoreResult(r).speed:scoreResult(r).performance),0)/runs.length):null};});
 const primary=rows.filter(r=>['logic','strategy','spatial'].includes(r.id)&&r.value!==null&&r.value>0);
 const highest=Math.max(0,...primary.map(r=>r.value!));
 const leaders=primary.filter(r=>r.value===highest);
 const types:Record<string,string>={logic:'The Detective',strategy:'The Strategist',spatial:'The Navigator'};
 return {rows,type:leaders.length>1?'The All-Rounder':leaders.length===1?types[leaders[0].id]:null};
}
