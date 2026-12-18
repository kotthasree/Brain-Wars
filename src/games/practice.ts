import {generateChain,generateGravity,type GameId,type Difficulty} from './engine';
import {generateRuleChallenge,sequenceKey} from './ruleHunter';
export const practiceHistorySize=2048;
// Two independent 32-bit hashes keep long-session history compact in local storage.
function compact(value:string){let a=2166136261,b=5381;for(let i=0;i<value.length;i++){a=Math.imul(a^value.charCodeAt(i),16777619);b=Math.imul(b,33)^value.charCodeAt(i);}return `${a>>>0}:${b>>>0}`;}
const key='brain-wars:recent-puzzles:v3';
export function puzzleFingerprint(game:GameId,d:Difficulty,seed:string){
 if(game==='chain'){const p=generateChain(seed,d);return JSON.stringify([p.n,p.board]);}
 if(game==='gravity'){const p=generateGravity(seed,d);return JSON.stringify([p.n,[...p.walls].sort((a,b)=>a-b),p.targets,p.balls]);}
 return JSON.stringify(generateRuleChallenge(seed,d).map(p=>[p.rule.id,p.examples.map(sequenceKey),p.options.map(sequenceKey)]));
}
export function freshPracticeSeed(game:GameId,d:Difficulty,makeSeed=()=>crypto.randomUUID() as string){
 let recent:Record<string,string[]>={};try{const value=JSON.parse(localStorage.getItem(key)??'{}');if(value&&typeof value==='object'&&!Array.isArray(value))recent=value;}catch{/* Storage can be unavailable. */}
 const group=`${game}:${d}`,history=Array.isArray(recent[group])?recent[group].filter(v=>typeof v==='string').map(v=>/^\d+:\d+$/.test(v)?v:compact(v)).slice(-practiceHistorySize):[];
 for(let attempt=0;attempt<80;attempt++){
  const seed=makeSeed(),fingerprint=compact(puzzleFingerprint(game,d,seed));
  if(history.includes(fingerprint))continue;
  recent[group]=[...history,fingerprint].slice(-practiceHistorySize);try{localStorage.setItem(key,JSON.stringify(recent));}catch{/* A fresh puzzle still works without persistence. */}
  return seed;
 }
 throw new Error('Unable to find a fresh puzzle. Try again.');
}
