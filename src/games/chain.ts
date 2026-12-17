import {random,neighbors,chainMove,type Difficulty,level} from './engine';

function components(board:number[],n:number){const remaining=new Set(board.flatMap((v,i)=>v?[i]:[])),out:number[][]=[];while(remaining.size){const first=remaining.values().next().value!;remaining.delete(first);const group=[first];for(let j=0;j<group.length;j++)for(const next of neighbors(group[j],n))if(remaining.delete(next))group.push(next);out.push(group.sort((a,b)=>a-b));}return out;}

/** Exact BFS on each independent cluster. Generated clusters contain at most six tiles. */
export function solveChain(board:number[],n:number):number[]{
 const solution:number[]=[];
 for(const cells of components(board,n)){
  if(cells.length>8)throw new Error('Chain cluster exceeds the protocol-2 solver limit');
  const adjacency=cells.map(c=>neighbors(c,n).map(v=>cells.indexOf(v)).filter(i=>i>=0));
  const move=(state:number[],index:number)=>{const next=[...state],queue=[index];for(let j=0;j<queue.length;j++){const i=queue[j];if(!next[i])continue;if(++next[i]===4){next[i]=0;queue.push(...adjacency[i].filter(k=>next[k]>0));}}return next;};
  const key=(state:number[])=>state.reduce((acc,v)=>acc*4+v,0);
  const nodes:{state:number[];parent:number;move:number}[]=[{state:cells.map(i=>board[i]),parent:-1,move:-1}],seen=new Set([key(nodes[0].state)]);
  for(let head=0;head<nodes.length;head++){
   const node=nodes[head];if(node.state.every(v=>v===0)){const path:number[]=[];for(let at=head;nodes[at].parent>=0;at=nodes[at].parent)path.push(cells[nodes[at].move]);solution.push(...path.reverse());break;}
   for(let i=0;i<cells.length;i++)if(node.state[i]){const next=move(node.state,i),encoded=key(next);if(!seen.has(encoded)){seen.add(encoded);nodes.push({state:next,parent:head,move:i});}}
  }
 }
 return solution;
}

export function generateChainV2(seed:string,difficulty:Difficulty){
 const rng=random(seed+':chain:v2'),tier=level(difficulty),n=5+tier,width=tier===2?3:2,count=2+tier;
 const anchors=[0,n-width,(n-width)*n,(n-width)*n+n-width];for(let i=anchors.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[anchors[i],anchors[j]]=[anchors[j],anchors[i]];}
 const board=Array<number>(n*n).fill(0),minimum=[2,3,4][tier],maximum=[3,4,7][tier];
 for(const anchor of anchors.slice(0,count)){
  const size=tier===2?5+Math.floor(rng()*2):3+Math.floor(rng()*2),local=[Math.floor(rng()*width*width)];
  while(local.length<size){const frontier=[...new Set(local.flatMap(i=>neighbors(i,width)).filter(i=>!local.includes(i)))];local.push(frontier[Math.floor(rng()*frontier.length)]);}
  const cells=local.map(i=>anchor+Math.floor(i/width)*n+i%width).sort((a,b)=>a-b);
  let accepted=false;
  for(let attempt=0;attempt<48;attempt++){
   const candidate=Array<number>(n*n).fill(0);for(const i of cells)candidate[i]=1+Math.floor(rng()*3);
   const cost=solveChain(candidate,n).length;
   if(cost>=minimum&&cost<=maximum){for(const i of cells)board[i]=candidate[i];accepted=true;break;}
  }
  if(!accepted){for(const i of cells)board[i]=2;if(tier===0)board[cells[0]]=3;}
 }
 // Seeded rotations/reflections vary spatial arrangements without changing difficulty.
 const turns=Math.floor(rng()*4),mirror=rng()<.5;
 const transformed=Array<number>(n*n).fill(0);
 for(let i=0;i<board.length;i++){let row=Math.floor(i/n),col=i%n;if(mirror)col=n-1-col;for(let t=0;t<turns;t++)[row,col]=[col,n-1-row];transformed[row*n+col]=board[i];}
 const solution=solveChain(transformed,n);
 if(solution.length<count*minimum)throw new Error('Generated Chain puzzle is below the difficulty floor');
 return {n,board:transformed,solution,limit:solution.length+[3,2,1][tier]};
}
