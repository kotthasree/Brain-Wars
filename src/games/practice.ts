import {generateChain,generateGravity,type GameId,type Difficulty} from './engine';
import {generateRuleChallenge,sequenceKey} from './ruleHunter';
const key='brain-wars:recent-puzzles:v3';
export function puzzleFingerprint(game:GameId,d:Difficulty,seed:string){
 if(game==='chain'){const p=generateChain(seed,d);return JSON.stringify([p.n,p.board]);}
 if(game==='gravity'){const p=generateGravity(seed,d);return JSON.stringify([p.n,[...p.walls].sort((a,b)=>a-b),p.targets,p.balls]);}
 return JSON.stringify(generateRuleChallenge(seed,d).map(p=>[p.rule.id,p.examples.map(sequenceKey),p.options.map(sequenceKey)]));
}
export function freshPracticeSeed(game:GameId,d:Difficulty,makeSeed=()=>crypto.randomUUID() as string){
 let recent:Record<string,string[]>={};try{const value=JSON.parse(localStorage.getItem(key)??'{}');if(value&&typeof value==='object'&&!Array.isArray(value))recent=value;}catch{/* Storage can be unavailable. */}
 const group=`${game}:${d}`,history=Array.isArray(recent[group])?recent[group].filter(v=>typeof v==='string').slice(-30):[];
 for(let attempt=0;attempt<80;attempt++){
  const seed=makeSeed(),fingerprint=puzzleFingerprint(game,d,seed);
  if(history.includes(fingerprint))continue;
  recent[group]=[...history,fingerprint].slice(-30);try{localStorage.setItem(key,JSON.stringify(recent));}catch{/* A fresh puzzle still works without persistence. */}
  return seed;
 }
 throw new Error('Unable to find a fresh puzzle. Try again.');
}
