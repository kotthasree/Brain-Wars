import {describe,it,expect} from 'vitest';
import {generateRule,ruleOptions,sequenceKey,generateRuleChallenge,deductionHint} from './ruleHunter';
import type {Difficulty} from './engine';
describe('Rule Hunter sequence deduction',()=>{
 it('recognizes the screenshot example: matching ends with a different center',()=>{const rule=ruleOptions('easy').find(r=>r.id==='matching-ends')!;expect(rule.test([0,1,0])).toBe(true);expect(rule.test([2,3,2])).toBe(true);expect(rule.test([0,0,1])).toBe(false);expect(rule.test([1,2,3])).toBe(false);expect(rule.test([3,0,3])).toBe(true);});
 for(const difficulty of ['easy','medium','hard'] as Difficulty[])it(`generates fair deterministic ${difficulty} challenges`,()=>{for(let i=0;i<150;i++){
 const puzzle=generateRule('sequence'+i,difficulty),again=generateRule('sequence'+i,difficulty);
 expect(puzzle.examples).toEqual(again.examples);expect(puzzle.options).toEqual(again.options);expect(puzzle.solution).toEqual(again.solution);
 expect(puzzle.examples.filter(puzzle.rule.test).length).toBeGreaterThanOrEqual(2);
 expect(puzzle.examples.filter(p=>!puzzle.rule.test(p)).length).toBeGreaterThanOrEqual(2);
 expect(puzzle.candidates.filter(r=>puzzle.examples.every(p=>r.test(p)===puzzle.rule.test(p))).map(r=>r.id)).toEqual([puzzle.rule.id]);
 expect(puzzle.options).toHaveLength(4);expect(new Set(puzzle.options.map(sequenceKey)).size).toBe(4);
 expect(puzzle.options.filter(puzzle.rule.test).map(sequenceKey)).toEqual([puzzle.solution]);
 expect(puzzle.options.every(p=>!puzzle.examples.some(e=>sequenceKey(e)===sequenceKey(p)))).toBe(true);
 expect(puzzle.rule.test(puzzle.hint)).toBe(true);
 expect(puzzle.options[0]).toHaveLength(difficulty==='easy'?3:difficulty==='medium'?4:5);
 }});
});

for(const d of ['easy','medium','hard'] as Difficulty[])it(`builds fair, distinct, progressively longer ${d} rounds`,()=>{
 for(let seed=0;seed<40;seed++){
  const rounds=generateRuleChallenge('ladder-'+seed,d);
  expect(rounds.length).toBe(d==='easy'?3:d==='medium'?4:5);
  expect(new Set(rounds.map(p=>p.rule.id)).size).toBe(rounds.length);
  expect(rounds.map(p=>p.solution)).toEqual(generateRuleChallenge('ladder-'+seed,d).map(p=>p.solution));
  rounds.forEach((p,i)=>{
   expect(p.options.filter(p.rule.test).map(sequenceKey)).toEqual([p.solution]);
   expect(p.candidates.filter(r=>p.examples.every(e=>r.test(e)===p.rule.test(e))).map(r=>r.id)).toEqual([p.rule.id]);
   if(i)expect(p.options[0].length).toBeGreaterThanOrEqual(rounds[i-1].options[0].length);
   expect(deductionHint(p,0)).not.toContain(p.solution);expect(deductionHint(p,1)).not.toContain(p.solution);
  });
 }
});
