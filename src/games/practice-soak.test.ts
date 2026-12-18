// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import {chainMove,generateChain,generateGravity,gravityMove,type Difficulty,type GameId} from './engine';
import {generateRuleChallenge,sequenceKey} from './ruleHunter';
import {freshPracticeSeed,puzzleFingerprint} from './practice';
import {practiceMoveLimit,practiceProgress} from './practicePolicy';
import {loadResults,saveResult,type Result} from '../storage';
import {scoreResult} from '../scoring';

afterEach(()=>localStorage.clear());
const duration=2*60*60;
function replay(game:GameId,d:Difficulty,seed:string){
 if(game==='chain'){
  const p=generateChain(seed,d),initial=[...p.board];let board=initial;
  for(const move of p.solution){expect(board[move]).toBeGreaterThan(0);board=chainMove(board,p.n,move);}
  expect(board.every(v=>v===0)).toBe(true);expect(p.board).toEqual(initial);
  expect(practiceMoveLimit(game,p.limit)).toBeGreaterThan(p.limit);
  return p.solution.length;
 }
 if(game==='gravity'){
  const p=generateGravity(seed,d),initial=[...p.balls];let balls=initial;
  for(const move of p.solution){const next=gravityMove(p,balls,move);expect(next).not.toEqual(balls);balls=next;}
  expect(balls.every(v=>v===-1)).toBe(true);expect(p.balls).toEqual(initial);
  expect(practiceMoveLimit(game,p.limit)).toBeGreaterThan(p.limit);
  return p.solution.length;
 }
 const rounds=generateRuleChallenge(seed,d);
 for(const round of rounds){
  const accepted=round.options.filter(p=>round.rule.test(p));
  expect(accepted).toHaveLength(1);expect(sequenceKey(accepted[0])).toBe(round.solution);
  expect(practiceMoveLimit(game,round.limit)).toBe(4);
  expect(new Set(round.options.map(sequenceKey)).size).toBe(4);
 }
 return rounds.length;
}
for(const game of ['chain','gravity','rule'] as const){
 for(const scenario of ['accurate','mixed','recovery'] as const){
  it(`${game}: two simulated hours of ${scenario} continuous practice`,()=>{
   let elapsed=0,index=0,collisions=0;const layouts=new Set<string>(),lastSeed:Partial<Record<Difficulty,string>>={},counts={easy:0,medium:0,hard:0};
   while(elapsed<duration){
    const history=loadResults(),d=practiceProgress(history,game,'easy').difficulty;
    if(scenario==='accurate')expect(d).toBe(index<6?'easy':index<12?'medium':'hard');
    if(scenario==='mixed')expect(d).toBe('easy');
    const prior=lastSeed[d];let attempts=0;
    const seed=freshPracticeSeed(game,d,()=>{
     if(index%10===0&&prior&&attempts++===0)return prior;
     return `soak:${game}:${scenario}:${index}:${attempts++}`;
    });
    if(index%10===0&&prior){expect(seed).not.toBe(prior);collisions++;}
    lastSeed[d]=seed;
    const layout=puzzleFingerprint(game,d,seed);expect(layouts.has(layout)).toBe(false);layouts.add(layout);
    const optimal=replay(game,d,seed),strong=scenario==='accurate'||(scenario==='mixed'?index%3!==0:index>=8);
    const seconds=30+(index*37)%61;
    const result:Result={id:`${game}:${scenario}:${index}`,game,difficulty:d,mode:'practice',date:'2026-12-18',won:true,seconds,moves:strong?optimal:optimal*2,totalMoves:strong?optimal:optimal*2,optimalMoves:optimal,hints:strong?0:2,puzzleVersion:3,practicePuzzleId:`${game}:${d}:${seed}`};
    saveResult(result);
    expect(loadResults()).toHaveLength(index+1);
    expect(scoreResult(result).points).toBeGreaterThan(0);
    expect(scoreResult({...result,totalMoves:optimal*3,hints:4}).points).toBeLessThan(scoreResult({...result,totalMoves:optimal,hints:0}).points);
    counts[d]++;elapsed+=seconds;index++;
   }
   expect(elapsed).toBeGreaterThanOrEqual(duration);expect(index).toBeGreaterThan(100);
   expect(collisions).toBeGreaterThan(5);expect(layouts.size).toBe(index);
   expect(practiceProgress(loadResults(),game,'easy').difficulty).toBe(scenario==='mixed'?'easy':'hard');
   expect(practiceProgress(loadResults(),game==='chain'?'gravity':'chain','easy').difficulty).toBe('easy');
   console.info(JSON.stringify({game,scenario,simulatedSeconds:elapsed,puzzles:index,distinctLayouts:layouts.size,deliberateRepeatedSeedsRejected:collisions,tiers:counts}));
  },120000);
 }
}
