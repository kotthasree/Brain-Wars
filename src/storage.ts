import type {Difficulty,GameId} from './games/engine';
export const today=()=>localDate(new Date());
export function localDate(d:Date){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export interface Result{id:string;game:GameId;difficulty:Difficulty;mode:'daily'|'practice'|'battle';date:string;won:boolean;seconds:number;moves:number;hints:number;totalMoves?:number;optimalMoves?:number;dailyCredit?:number;puzzleVersion?:1|2|3;practicePuzzleId?:string}
export function isResult(value:unknown):value is Result {
 if(!value||typeof value!=='object')return false;
 const r=value as Record<string,unknown>;
 const nonnegative=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
 return typeof r.id==='string'&&['chain','gravity','rule'].includes(r.game as string)&&['easy','medium','hard'].includes(r.difficulty as string)&&['daily','practice','battle'].includes(r.mode as string)&&typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&(r.practicePuzzleId===undefined||typeof r.practicePuzzleId==='string')&&typeof r.won==='boolean'&&nonnegative(r.seconds)&&nonnegative(r.moves)&&nonnegative(r.hints)&&(r.totalMoves===undefined||nonnegative(r.totalMoves))&&(r.puzzleVersion===undefined||[1,2,3].includes(r.puzzleVersion as number))&&(r.optimalMoves===undefined||nonnegative(r.optimalMoves))&&(r.dailyCredit===undefined||(nonnegative(r.dailyCredit)&&(r.dailyCredit as number)<=1500));
}
export function loadResults():Result[]{try{const data:unknown=JSON.parse(localStorage.getItem('brain-wars:v1')??'[]');return Array.isArray(data)?data.filter(isResult):[];}catch{return [];}}
export function saveResult(result:Result){const results=loadResults();if(result.mode==='daily'&&result.won&&results.some(r=>r.won&&r.mode==='daily'&&r.date===result.date&&r.game===result.game&&r.difficulty===result.difficulty))result={...result,dailyCredit:0};if(!results.some(r=>r.id===result.id))results.push(result);try{localStorage.setItem('brain-wars:v1',JSON.stringify(results));}catch{/* Keep current session usable when storage is unavailable. */}return results;}
export function streak(results:Result[],now=new Date()){const dates=new Set(results.filter(r=>r.mode==='daily'&&r.won).map(r=>r.date));const cursor=new Date(now);if(!dates.has(localDate(cursor)))cursor.setDate(cursor.getDate()-1);let count=0;while(dates.has(localDate(cursor))){count++;cursor.setDate(cursor.getDate()-1);}return count;}
export const formatTime=(s:number)=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
