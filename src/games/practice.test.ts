// @vitest-environment jsdom
import {it,expect,afterEach,vi} from 'vitest';
import * as engine from './engine';
import {freshPracticeSeed,puzzleFingerprint} from './practice';
afterEach(()=>{localStorage.clear();vi.restoreAllMocks();});
it('skips repeated actual layouts, even when random seed selection repeats',()=>{
 const first=freshPracticeSeed('rule','easy',()=> 'same');let call=0;
 const next=freshPracticeSeed('rule','easy',()=>++call===1?'same':'different');
 expect(first).toBe('same');expect(next).toBe('different');expect(call).toBe(2);
 expect(puzzleFingerprint('rule','easy',first)).not.toBe(puzzleFingerprint('rule','easy',next));
});
it('remembers recent puzzles across calls and keeps difficulty pools separate',()=>{
 freshPracticeSeed('chain','easy',()=> 'used');let i=0;
 expect(freshPracticeSeed('chain','easy',()=>++i===1?'used':'new')).toBe('new');
 expect(freshPracticeSeed('chain','hard',()=> 'used')).toBe('used');
});
it('recovers from malformed storage and does not depend on storage being writable',()=>{
 localStorage.setItem('brain-wars:recent-puzzles:v3','null');expect(freshPracticeSeed('rule','medium',()=> 'safe')).toBe('safe');
 vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('Full');});expect(freshPracticeSeed('rule','hard',()=> 'safe')).toBe('safe');
});

it('rejects a different seed that generates an identical board',()=>{
 const board={n:2,board:[1,0,0,0],solution:[0],limit:4};
 vi.spyOn(engine,'generateChain').mockImplementation(seed=>seed==='third'?{...board,board:[0,1,0,0]}:board);
 freshPracticeSeed('chain','easy',()=> 'first');let i=0;
 expect(freshPracticeSeed('chain','easy',()=>++i===1?'second':'third')).toBe('third');
 expect(i).toBe(2);
});
