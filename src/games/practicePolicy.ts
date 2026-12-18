import type {Difficulty,GameId} from './engine';
import type {Result} from '../storage';
const tiers:Difficulty[]=['easy','medium','hard'];
/** Practice grants room to experiment; daily and battle budgets are untouched. */
export function practiceMoveLimit(game:GameId,normal:number){
 return game==='rule'?4:Math.max(normal*3,normal+12);
}
export function practiceProgress(results:Result[],game:GameId,base:Difficulty){
 let index=tiers.indexOf(base);
 // Evaluate each tier independently, never counting daily/battle or duplicate runs.
 const unique=[...new Map(results.filter(r=>r.mode==='practice'&&r.game===game).map(r=>[r.practicePuzzleId??r.id,r])).values()];
 while(index<2){
  const recent=unique.filter(r=>r.difficulty===tiers[index]).slice(-8);
  const accurate=recent.filter(r=>r.won&&r.hints<=1&&(r.optimalMoves??0)/Math.max(1,r.totalMoves??r.moves)>=0.75).length;
  if(recent.length<6||accurate/recent.length<0.85)break;
  index++;
 }
 const difficulty=tiers[index],recent=unique.filter(r=>r.difficulty===difficulty).slice(-8);
 return {difficulty,samples:recent.length,accuracy:recent.length?Math.round(100*recent.filter(r=>r.won&&r.hints<=1&&(r.optimalMoves??0)/Math.max(1,r.totalMoves??r.moves)>=0.75).length/recent.length):null};
}
