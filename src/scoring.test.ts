import {describe,it,expect,vi,afterEach} from 'vitest';
import {scoreResult,brainScore,brainProfile} from './scoring';
import {isResult,loadResults,saveResult,type Result} from './storage';
const run=(overrides:Partial<Result>={}):Result=>({id:'a',game:'rule',difficulty:'easy',mode:'daily',date:'2026-12-17',won:true,seconds:30,moves:1,hints:0,totalMoves:1,optimalMoves:1,...overrides});
afterEach(()=>vi.unstubAllGlobals());
describe('run scoring',()=>{
 it('awards the documented maximum and difficulty multipliers',()=>{expect(scoreResult(run()).points).toBe(1000);expect(scoreResult(run({difficulty:'medium'})).points).toBe(1250);expect(scoreResult(run({difficulty:'hard'})).points).toBe(1500);});
 it('uses actual guesses, moves, time and hints',()=>{const score=scoreResult(run({moves:2,totalMoves:2,seconds:120,hints:1}));expect(score).toEqual({points:700,performance:70,speed:50});});
 it('counts undone moves in efficiency and Rule Hunter accuracy',()=>{expect(scoreResult(run({moves:1,totalMoves:2})).points).toBe(800);});
 it('uses solver targets for spatial and strategy efficiency',()=>{expect(scoreResult(run({game:'gravity',optimalMoves:3,totalMoves:6,moves:6})).points).toBe(900);});
 it('gives losses zero and keeps extreme runs bounded',()=>{expect(scoreResult(run({won:false}))).toEqual({points:0,performance:0,speed:0});expect(scoreResult(run({seconds:0,totalMoves:0})).points).toBe(1000);expect(scoreResult(run({totalMoves:10000,hints:10000,seconds:100000})).points).toBeGreaterThanOrEqual(400);});
 it('supports historical records without solver or attempt fields',()=>{const old=run({game:'chain',moves:4,totalMoves:undefined,optimalMoves:undefined});expect(scoreResult(old).points).toBe(900);});
});
describe('Brain Score and Profile',()=>{
 it('credits first daily wins once, excludes losses and practice',()=>{expect(brainScore([run({won:false}),run(),run({id:'b',seconds:500}),run({id:'p',mode:'practice'}),run({id:'c',game:'chain'}),run({id:'d',date:'2026-12-18'}),run({id:'e',difficulty:'hard'})])).toBe(4500);});
 it('uses authoritative daily credits even if cloud history arrives out of completion order',()=>{expect(brainScore([run({dailyCredit:0}),run({id:'credited',seconds:500,dailyCredit:777})])).toBe(777);});
 it('has no fabricated profile data for a new player',()=>{const p=brainProfile([]);expect(p.type).toBeNull();expect(p.rows.every(r=>r.value===null&&r.samples===0)).toBe(true);expect(brainScore([])).toBe(0);});
 it('averages actual wins and losses, includes practice, and leaves unplayed categories empty',()=>{const p=brainProfile([run(),run({id:'b',won:false,mode:'practice'})]);expect(p.rows.find(r=>r.id==='logic')).toMatchObject({value:50,samples:2});expect(p.rows.find(r=>r.id==='patterns')?.value).toBe(50);expect(p.rows.find(r=>r.id==='speed')?.value).toBe(50);expect(p.rows.find(r=>r.id==='spatial')?.value).toBeNull();expect(p.type).toBe('The Detective');});
 it('assigns brain types from strongest measured game categories and handles ties',()=>{expect(brainProfile([run({game:'chain'})]).type).toBe('The Strategist');expect(brainProfile([run({game:'gravity'})]).type).toBe('The Navigator');expect(brainProfile([run(),run({id:'b',game:'chain'})]).type).toBe('The All-Rounder');expect(brainProfile([run({won:false})]).type).toBeNull();});
 it('deduplicates result IDs in profile averages',()=>{expect(brainProfile([run(),run()]).rows[0].samples).toBe(1);});
});
describe('persisted scoring data',()=>{
 it('accepts legacy records and rejects malformed numerical or mode fields',()=>{expect(isResult(run({totalMoves:undefined,optimalMoves:undefined}))).toBe(true);for(const bad of [{hints:undefined},{seconds:NaN},{moves:-1},{difficulty:'unknown'},{mode:'other'},{totalMoves:Infinity}])expect(isResult({...run(),...bad})).toBe(false);});
 it('preserves results and scoring after a local storage round trip',()=>{const memory=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>memory.set(key,value)});saveResult(run());saveResult(run({id:'duplicate'}));saveResult(run({id:'practice',mode:'practice'}));const stored=loadResults();expect(stored).toHaveLength(3);expect(stored.find(r=>r.id==='duplicate')?.dailyCredit).toBe(0);expect(brainScore(stored)).toBe(1000);expect(brainProfile(stored).rows[0].samples).toBe(3);});
 it('recovers from corrupt storage and filters invalid records',()=>{vi.stubGlobal('localStorage',{getItem:()=>'{'});expect(loadResults()).toEqual([]);vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify([run(),{id:'bad',game:'rule',seconds:2}])});expect(loadResults()).toEqual([run()]);});
});

describe('efficiency scoring for every new game',()=>{
 for(const game of ['chain','gravity','rule'] as const)it(`${game}: each extra move, undone move, second and hint costs points`,()=>{
  const base=run({game,puzzleVersion:3,optimalMoves:4,totalMoves:4,moves:4,seconds:30});
  const score=(change:Partial<Result>={})=>scoreResult({...base,...change}).points;
  expect(score({totalMoves:5})).toBeLessThan(score()-150);
  expect(score({totalMoves:6})).toBeLessThan(score({totalMoves:5}));
  expect(score({seconds:31})).toBeLessThan(score());
  expect(score({seconds:90})).toBeLessThan(score({seconds:31}));
  expect(score({hints:1})).toBeLessThan(score());
  expect(score({moves:3,totalMoves:5})).toBe(score({moves:4,totalMoves:5}));
  expect(score({won:false})).toBe(0);
  expect(score({seconds:0})).toBe(1000);
 });
 it('preserves scores earned under previous rules',()=>{expect(scoreResult(run({puzzleVersion:2})).points).toBe(1000);expect(scoreResult(run({puzzleVersion:3})).points).toBeLessThan(1000);});
});
