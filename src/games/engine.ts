export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameId = 'chain' | 'gravity' | 'rule';
export const level = (d: Difficulty) => ['easy','medium','hard'].indexOf(d);
export function random(seed: string) { let h=2166136261; for(const c of seed) h=Math.imul(h^c.charCodeAt(0),16777619); return () => {h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;}; }
export function neighbors(i:number,n:number){return [i%n>0?i-1:-1,i%n<n-1?i+1:-1,i>=n?i-n:-1,i<n*(n-1)?i+n:-1].filter(x=>x>=0);}
export interface ChainImpact {
 index:number;
 wave:number;
 before:number;
 targets:number[];
}
export function chainMove(board:number[],n:number,index:number,trace?:ChainImpact[]){
 const next=[...board];
 if(!Number.isInteger(index)||!next[index])return next;
 let wave=0, pending=[index];
 while(pending.length){
  const following:number[]=[];
  for(const cell of pending){
   const before=next[cell];
   if(!before)continue;
   next[cell]++;
   const targets:number[]=[];
   if(next[cell]>=4){
    next[cell]=0;
    targets.push(...neighbors(cell,n).filter(i=>next[i]>0));
    following.push(...targets);
   }
   trace?.push({index:cell,wave,before,targets});
  }
  pending=following;
  wave++;
 }
 return next;
}
export {solveChain as chainSolution} from './chain';
export {chainSolution as legacyChainSolution} from './legacy';
import {generateChainV2} from './chain';
import {generateChain as generateLegacyChain,generateGravity as generateLegacyGravity} from './legacy';
export type PuzzleVersion=1|2|3;
export function generateChain(seed:string,d:Difficulty,version:PuzzleVersion=2){return version===1?generateLegacyChain(seed,d):generateChainV2(seed,d);}
export type Direction='up'|'right'|'down'|'left';
export const directions:Direction[]=['up','right','down','left'];
export interface Gravity {n:number;walls:number[];targets:number[];balls:number[];solution:Direction[];limit:number}
export function gravityMove(p:Pick<Gravity,'n'|'walls'|'targets'>,balls:number[],dir:Direction){if(!directions.includes(dir))return [...balls];const b=[...balls],n=p.n;const order=b.map((v,i)=>({v,i})).filter(x=>x.v>=0).sort((a,c)=>dir==='up'?a.v-c.v:dir==='down'?c.v-a.v:dir==='left'?a.v%n-c.v%n:c.v%n-a.v%n);for(const {i} of order){while(b[i]>=0){const pos=b[i],next=pos+(dir==='up'?-n:dir==='down'?n:dir==='left'?-1:1);if(next<0||next>=n*n||((dir==='left'||dir==='right')&&Math.floor(pos/n)!==Math.floor(next/n))||p.walls.includes(next)||b.includes(next))break;b[i]=next;if(next===p.targets[i]){b[i]=-1;break;}}}return b;}
export {solveGravityV2 as solveGravity} from './gravity';
import {generateGravityV2} from './gravity';
export function generateGravity(seed:string,d:Difficulty,version:PuzzleVersion=2):Gravity{return version===1?generateLegacyGravity(seed,d):generateGravityV2(seed,d);}
export interface Pattern{color:number;shape:number;count:number}
export {generateRule,ruleOptions} from './ruleHunter';
export const games=[{id:'chain' as const,name:'Chain Reaction',category:'STRATEGY · CASCADE',description:'One spark. Endless possibilities. Set off a cascade and clear the board.',color:'lime',icon:'✳',time:'2–4 min',skill:'Strategic thinking'},{id:'gravity' as const,name:'Gravity Shift',category:'SPATIAL · PHYSICS',description:'A fresh perspective changes everything. Tilt your way to perfect alignment.',color:'purple',icon:'↗',time:'3–5 min',skill:'Spatial reasoning'},{id:'rule' as const,name:'Rule Hunter',category:'LOGIC · DEDUCTION',description:'Look closer. Connect the clues and uncover the rule hiding in plain sight.',color:'orange',icon:'⌘',time:'2–3 min',skill:'Logical deduction'}];
