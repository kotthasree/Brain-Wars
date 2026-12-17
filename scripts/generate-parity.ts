import {writeFileSync} from 'node:fs';
import {generateChain,generateGravity,generateRule,type Difficulty,type GameId} from '../src/games/engine';
import {scoreResult} from '../src/scoring';
const fixtures=[];
for(const game of ['chain','gravity','rule'] as GameId[])for(const difficulty of ['easy','medium','hard'] as Difficulty[])for(let i=0;i<6;i++){
 const seed=`parity-${i}`,p=game==='chain'?generateChain(seed,difficulty,1):game==='gravity'?generateGravity(seed,difficulty,1):generateRule(seed,difficulty,1);
 const shape=game==='rule'?{examples:(p as ReturnType<typeof generateRule>).examples,accepted:(p as ReturnType<typeof generateRule>).examples.map((p as ReturnType<typeof generateRule>).rule.test),options:(p as ReturnType<typeof generateRule>).options.map(s=>s.join('-'))}:{board:game==='chain'?(p as ReturnType<typeof generateChain>).board:(p as ReturnType<typeof generateGravity>).balls,walls:game==='gravity'?(p as ReturnType<typeof generateGravity>).walls:[],targets:game==='gravity'?(p as ReturnType<typeof generateGravity>).targets:[]};
 const solution=game==='rule'?[(p as ReturnType<typeof generateRule>).solution]:(p as ReturnType<typeof generateChain>).solution.map(String);
 const outcome={id:seed,game,difficulty,mode:'practice' as const,date:'2026-12-17',won:true,seconds:200,moves:solution.length,totalMoves:solution.length,hints:1,optimalMoves:solution.length};
 fixtures.push({seed,game,difficulty,...shape,solution,limit:p.limit,points:scoreResult(outcome).points});
}
writeFileSync('backend/src/test/resources/puzzle-parity.json',JSON.stringify(fixtures,null,2)+'\n');
