import {writeFileSync} from 'node:fs';
import {findGravityPuzzle} from '../src/games/gravity';
import type {Difficulty,Gravity} from '../src/games/engine';
const banks:Record<Difficulty,Gravity[]>={easy:[],medium:[],hard:[]};
for(const difficulty of ['easy','medium','hard'] as Difficulty[]){const start=Date.now();for(let i=0;banks[difficulty].length<16&&i<1000;i++){const p=findGravityPuzzle('certified-bank-'+i,difficulty,24);if(p)banks[difficulty].push(p);}console.log(difficulty,banks[difficulty].length,Date.now()-start+'ms');}
if(Object.values(banks).some(a=>a.length!==16))throw new Error('Incomplete bank');
writeFileSync('src/games/gravity-bank.json',JSON.stringify(banks,null,2)+'\n');
