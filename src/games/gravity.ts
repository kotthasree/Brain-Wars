import {random,level,directions,gravityMove,type Difficulty,type Gravity,type Direction} from './engine';
import banks from './gravity-bank.json';
export const gravityMinimum={easy:4,medium:7,hard:10};
/** Exact shortest path with compact visited keys and parent pointers. */
export function solveGravityV2(p:Pick<Gravity,'n'|'walls'|'targets'|'balls'>,maxDepth=18):Direction[]|null{
 const base=p.n*p.n+1,key=(b:number[])=>b.reduce((acc,v)=>acc*base+v+1,0);
 const nodes:{balls:number[];parent:number;move:Direction;depth:number}[]=[{balls:p.balls,parent:-1,move:'up',depth:0}],seen=new Set([key(p.balls)]);
 for(let head=0;head<nodes.length;head++){
  const current=nodes[head];
  if(current.balls.every(x=>x===-1)){const path:Direction[]=[];for(let at=head;nodes[at].parent>=0;at=nodes[at].parent)path.push(nodes[at].move);return path.reverse();}
  if(current.depth>=maxDepth)continue;
  for(const move of directions){const balls=gravityMove(p,current.balls,move),encoded=key(balls);if(!seen.has(encoded)){seen.add(encoded);nodes.push({balls,parent:head,move,depth:current.depth+1});}}
 }
 return null;
}
export function findGravityPuzzle(seed:string,difficulty:Difficulty,attempts=28):Gravity|null{
 const rng=random(seed+':gravity:v2'),tier=level(difficulty),n=4+tier,count=tier===0?2:3,min=gravityMinimum[difficulty],max=[7,11,15][tier];
 for(let attempt=0;attempt<attempts;attempt++){
  const cells=Array.from({length:n*n},(_,i)=>i);for(let i=cells.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}
  const p={n,balls:cells.slice(0,count),targets:cells.slice(count,count*2),walls:cells.slice(count*2,count*2+[3,5,8][tier])};
  const solution=solveGravityV2(p,max);
  if(solution&&solution.length>=min)return {...p,solution,limit:solution.length+[3,2,1][tier]};
 }
 return null;
}
export function generateGravityV2(seed:string,difficulty:Difficulty):Gravity{
 const found=findGravityPuzzle(seed,difficulty);return found??certifiedGravityPuzzle(seed,difficulty);
}
export function certifiedGravityPuzzle(seed:string,difficulty:Difficulty):Gravity{
 const bank=(banks as unknown as Record<Difficulty,Gravity[]>)[difficulty],rng=random(seed+':gravity:certified:v2');
 if(!bank.length)throw new Error('Missing certified gravity fallback');
 const p=bank[Math.floor(rng()*bank.length)],turns=Math.floor(rng()*4),mirror=rng()<.5;
 const transform=(i:number)=>{let row=Math.floor(i/p.n),col=i%p.n;if(mirror)col=p.n-1-col;for(let t=0;t<turns;t++)[row,col]=[col,p.n-1-row];return row*p.n+col;};
 const transformMove=(d:Direction)=>{let direction=d;if(mirror){if(direction==='left')direction='right';else if(direction==='right')direction='left';}return directions[(directions.indexOf(direction)+turns)%4];};
 const order=p.balls.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 return {n:p.n,balls:order.map(i=>transform(p.balls[i])),targets:order.map(i=>transform(p.targets[i])),walls:p.walls.map(transform),solution:p.solution.map(transformMove),limit:p.limit};
}
