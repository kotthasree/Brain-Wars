import {describe,it,expect} from 'vitest';
import {generateChain,chainMove,chainSolution,generateGravity,gravityMove,solveGravity,type Difficulty} from './engine';
import banks from './gravity-bank.json';
import {generateGravityV2} from './gravity';
for(const d of ['easy','medium','hard'] as Difficulty[]){
 describe(`${d} protocol-2 quality`,()=>{
  it('proves a real Chain move minimum and always provides a valid solution',()=>{const floor={easy:4,medium:9,hard:16}[d];for(let i=0;i<100;i++){const p=generateChain('quality-'+i,d);expect(p.solution.length).toBeGreaterThanOrEqual(floor);expect(chainSolution(p.board,p.n).length).toBe(p.solution.length);let b=p.board;for(const m of p.solution)b=chainMove(b,p.n,m);expect(b.every(v=>v===0)).toBe(true);expect(p.limit).toBeGreaterThanOrEqual(p.solution.length);}});
  it('cannot be cleared by any two taps',()=>{for(let seed=0;seed<12;seed++){const p=generateChain('two-moves-'+seed,d);for(let i=0;i<p.board.length;i++)if(p.board[i]){const first=chainMove(p.board,p.n,i);expect(first.some(Boolean)).toBe(true);for(let j=0;j<first.length;j++)if(first[j])expect(chainMove(first,p.n,j).some(Boolean)).toBe(true);}}});
  it('requires longer, shortest-path-verified Gravity solutions',()=>{for(let i=0;i<80;i++){const p=generateGravity('depth-'+i,d),min={easy:4,medium:7,hard:10}[d];expect(p.solution.length).toBeGreaterThanOrEqual(min);expect(solveGravity(p,p.solution.length-1)).toBeNull();let b=p.balls;for(const m of p.solution)b=gravityMove(p,b,m);expect(b.every(v=>v===-1)).toBe(true);}});
  it('has certified fallback layouts that meet the same quality floor',()=>{for(const p of banks[d]){const min={easy:4,medium:7,hard:10}[d];expect(p.solution.length).toBeGreaterThanOrEqual(min);expect(solveGravity(p as Parameters<typeof solveGravity>[0],p.solution.length-1)).toBeNull();}});
  it('produces varied boards for fresh seeds',()=>{const chain=new Set(),gravity=new Set();for(let i=0;i<50;i++){chain.add(JSON.stringify(generateChain('fresh-'+i,d).board));const p=generateGravityV2('fresh-'+i,d);gravity.add(JSON.stringify([p.walls,p.balls,p.targets]));}expect(chain.size).toBeGreaterThan(45);expect(gravity.size).toBeGreaterThan(45);});
 });
}
it('handles invalid moves without mutating the board',()=>{expect(chainMove([1,2,3,0],2,-1)).toEqual([1,2,3,0]);expect(gravityMove({n:2,walls:[],targets:[0]},[1],'bad' as never)).toEqual([1]);});
