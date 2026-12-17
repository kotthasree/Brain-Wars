import {it,expect} from 'vitest';
import data from '../../backend/src/test/resources/puzzle-progressive-parity.json';
import {generateRuleChallenge,sequenceKey} from './ruleHunter';
import {scoreResult} from '../scoring';
import type {Difficulty} from './engine';
import type {Result} from '../storage';
it('freezes progressive ladders and every game’s efficiency scoring for Java parity',()=>{
 for(const f of data.fixtures){const rounds=generateRuleChallenge(f.seed,f.difficulty as Difficulty);expect(rounds.map(r=>r.limit)).toEqual(f.limits);expect(rounds.map(r=>r.solution)).toEqual(f.solution);expect(rounds.flatMap(r=>r.options.map(sequenceKey))).toEqual(f.options);}
 for(const f of data.scores)expect(scoreResult(f as Result).points).toBe(f.points);
});
