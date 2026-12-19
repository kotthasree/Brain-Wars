export const width=6, height=9;
export const palette={Red:'#ff2a4b',Green:'#2dff4b'};
export type Color=keyof typeof palette;
export type Side=1|-1;
export type Difficulty='Easy'|'Medium'|'Hard';
export interface Wave {board:number[]; sources:number[]}
export interface Duel {board:number[];turn:Side;moves:number;winner:Side|null;waves:Wave[]}
export function newDuel():Duel {
 return {board:Array<number>(width*height).fill(0),turn:1,moves:0,winner:null,waves:[]};
}
export function adjacent(i:number){
 return [i%width?i-1:-1,i%width<width-1?i+1:-1,i-width,i+width].filter(j=>j>=0&&j<width*height);
}
const neighbors=Array.from({length:width*height},(_,i)=>adjacent(i));
export function legal(d:Duel,i:number){
 return !d.winner&&Number.isInteger(i)&&i>=0&&i<d.board.length&&d.board[i]*d.turn>=0;
}
export function place(d:Duel,i:number,record=true):Duel{
 if(!legal(d,i))return d;
 const board=[...d.board],waves:Wave[]=[];
 board[i]+=d.turn;
 const opponent=-d.turn as Side;
 const eliminated=()=>d.moves>=1&&!board.some(v=>v*opponent>0);
 while(!eliminated()){
  const sources=board.flatMap((v,j)=>Math.abs(v)>=neighbors[j].length?[j]:[]);
  if(!sources.length)break;
  if(record)waves.push({board:[...board],sources});
  for(const j of sources)board[j]-=d.turn*neighbors[j].length;
  for(const j of sources)for(const target of neighbors[j])board[target]=d.turn*(Math.abs(board[target])+1);
 }
 return {board,turn:opponent,moves:d.moves+1,winner:eliminated()?d.turn:null,waves};
}
export function campaignPar(level:number){
 return Math.round(65-5*Math.log2(level));
}
export function campaignStars(moves:number,par:number){
 return moves<=par?3:moves<=par+Math.ceil(par*.25)?2:1;
}
function advantage(d:Duel,side:Side,strategy:number){
 if(d.winner)return d.winner*side*100000;
 return d.board.reduce((sum,v,i)=>{
  if(!v)return sum;
  const charge=Math.abs(v),near=neighbors[i],armed=charge>=near.length-1;
  const threats=near.filter(j=>d.board[j]*v<0&&Math.abs(d.board[j])===neighbors[j].length-1).length;
  const boundary=4-near.length;
  // An armed pair can detonate together and take neighboring enemy stacks.
  const support=armed?near.filter(j=>d.board[j]*v>0&&Math.abs(d.board[j])===neighbors[j].length-1).length:0;
  const exposed=threats*(.8+charge*.45);
  const position=boundary*.7+support*1.5-exposed;
  return sum+Math.sign(v)*side*(charge+1+(armed?1.5:0)+position*strategy);
 },0);
}
export function computerMove(d:Duel,difficulty:Difficulty|number='Medium'){
 const options=d.board.flatMap((_,i)=>legal(d,i)?[i]:[]);
 if(!options.length)return -1;
 const level=typeof difficulty==='number'?Math.max(1,Math.min(100,difficulty)):({Easy:1,Medium:8,Hard:100})[difficulty];
 const strategy=Math.log2(level)/Math.log2(100);
 const noise=5/(1+level*.55);
 const ranked=options.map(i=>{
  const next=place(d,i,false);
  return {i,next,score:advantage(next,d.turn,strategy)+Math.random()*noise};
 }).sort((a,b)=>b.score-a.score);
 if(level<6)return ranked[0].i;
 const shortlist=ranked.slice(0,Math.min(8,2+Math.floor(Math.sqrt(level))));
 for(const option of shortlist){
  if(option.next.winner)continue;
  for(const [j] of option.next.board.entries())if(legal(option.next,j))
   option.score=Math.min(option.score,advantage(place(option.next,j,false),d.turn,strategy));
 }
 return shortlist.sort((a,b)=>b.score-a.score)[0].i;
}
