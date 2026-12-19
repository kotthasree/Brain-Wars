import {expect,it} from 'vitest';
import {adjacent,newDuel,place,legal,computerMove} from './duel';
it('opens all 54 empty cells and protects opposing pieces',()=>{
 const d=newDuel();expect(d.board).toHaveLength(54);expect(d.board.every((_,i)=>legal(d,i))).toBe(true);
 const next=place(d,0);expect(next.winner).toBeNull();expect(legal(next,0)).toBe(false);
 for(const tier of ['Easy','Medium','Hard'] as const)expect(legal(next,computerMove(next,tier))).toBe(true);
});
it.each([[0,2],[3,3],[14,4]])('bursts cell %i at its degree', (i,mass)=>{
 const d=newDuel();d.moves=4;d.board[i]=mass-1;d.board[53]=-1;
 const next=place(d,i);expect(next.waves[0].sources).toEqual([i]);expect(next.board[i]).toBe(0);
 expect(adjacent(i).map(j=>next.board[j])).toEqual(Array(mass).fill(1));
});
it('converts an edge and propagates to the next wave',()=>{
 const d=newDuel();d.moves=4;d.board[0]=1;d.board[1]=-2;d.board[2]=-1;
 const next=place(d,0);expect(next.waves.map(w=>w.sources)).toEqual([[0],[1]]);
 expect(next.board[2]).toBe(2);expect(next.winner).toBe(1);
 expect(next.board.reduce((s,v)=>s+Math.abs(v),0)).toBe(5);
});
