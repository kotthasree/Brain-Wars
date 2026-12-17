import {writeFileSync} from 'node:fs';
import {generateRuleChallenge,sequenceKey} from '../src/games/ruleHunter';
import {scoreResult} from '../src/scoring';
import type {Difficulty,GameId} from '../src/games/engine';
const fixtures=[];
for(const difficulty of ['easy','medium','hard'] as Difficulty[])for(let i=0;i<12;i++){
 const seed='progressive-'+i,rounds=generateRuleChallenge(seed,difficulty);
 fixtures.push({seed,difficulty,limits:rounds.map(r=>r.limit),solution:rounds.map(r=>r.solution),options:rounds.flatMap(r=>r.options.map(sequenceKey))});
}
const scores=[];
for(const game of ['chain','gravity','rule'] as GameId[])for(const difficulty of ['easy','medium','hard'] as Difficulty[])for(const extra of [0,1,3,10]){
 const result={id:'score',date:'2026-12-17',mode:'practice' as const,game,difficulty,won:true,seconds:37+extra,hints:extra%3,moves:4,totalMoves:4+extra,optimalMoves:4,puzzleVersion:3 as const};
 scores.push({...result,points:scoreResult(result).points});
}
writeFileSync('backend/src/test/resources/puzzle-progressive-parity.json',JSON.stringify({fixtures,scores},null,2)+'\n');
