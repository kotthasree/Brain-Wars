import {it,expect} from 'vitest';
import {practiceMoveLimit,practiceProgress} from './practicePolicy';
import type {Result} from '../storage';
const run=(i:number,changes:Partial<Result>={}):Result=>({id:String(i),game:'chain',difficulty:'easy',mode:'practice',date:'2026-12-18',won:true,moves:8,totalMoves:8,optimalMoves:8,hints:0,seconds:30,...changes});
it('gives board games more experimentation and four choices per deduction round',()=>{expect(practiceMoveLimit('chain',9)).toBe(27);expect(practiceMoveLimit('gravity',7)).toBe(21);expect(practiceMoveLimit('rule',2)).toBe(4);});
it('requires enough evidence and advances each tier independently',()=>{
 const easy=Array.from({length:6},(_,i)=>run(i));
 expect(practiceProgress(easy.slice(0,5),'chain','easy').difficulty).toBe('easy');
 expect(practiceProgress(easy,'chain','easy').difficulty).toBe('medium');
 const medium=Array.from({length:6},(_,i)=>run(i+10,{difficulty:'medium'}));
 expect(practiceProgress([...easy,...medium],'chain','easy').difficulty).toBe('hard');
 expect(practiceProgress([...easy,...medium],'gravity','easy').difficulty).toBe('easy');
});
it('counts mistakes, inefficient wins and hints, ignores duplicates and non-practice results',()=>{
 const good=Array.from({length:8},(_,i)=>run(i));
 for(const changes of [{won:false},{totalMoves:30},{hints:4}])expect(practiceProgress([...good.slice(0,6),run(6,changes),run(7,changes)],'chain','easy').difficulty).toBe('easy');
 expect(practiceProgress(Array(8).fill(run(0)),'chain','easy').difficulty).toBe('easy');
 expect(practiceProgress(good.map(r=>({...r,mode:'daily'})),'chain','easy').difficulty).toBe('easy');
 expect(practiceProgress([...good,...Array.from({length:8},(_,i)=>run(i+20,{won:false}))],'chain','easy').difficulty).toBe('easy');
});

it('retries of the same puzzle cannot manufacture promotion evidence',()=>{
 expect(practiceProgress(Array.from({length:8},(_,i)=>run(i,{practicePuzzleId:'same-board'})),'chain','easy').difficulty).toBe('easy');
});
