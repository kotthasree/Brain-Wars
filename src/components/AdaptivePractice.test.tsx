// @vitest-environment jsdom
import React from 'react';
import {it,expect,afterEach,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import App from '../App';
import type {Result} from '../storage';
vi.mock('../auth/Auth',()=>({useAuth:()=>({user:null,ready:true,login:vi.fn(),logout:vi.fn()}),cloudConfigured:false,AccountControl:()=>null}));
afterEach(()=>{cleanup();localStorage.clear();window.history.replaceState(null,'','/');});
for(const [index,game] of (['chain','gravity','rule'] as const).entries()){
 if(game==='chain')continue; // Chain launches a head-to-head duel.
 for(const scenario of ['insufficient','promote','hard','disabled','daily'] as const){
  it(`${game}: application respects ${scenario} practice progression`,()=>{
   const records:Result[]=[];
   const add=(difficulty:'easy'|'medium',count:number)=>{for(let i=0;i<count;i++)records.push({id:`${difficulty}-${i}`,game,difficulty,mode:'practice',date:'2026-12-18',won:true,moves:10,totalMoves:10,optimalMoves:10,hints:0,seconds:20,practicePuzzleId:`${difficulty}-${i}`});};
   add('easy',scenario==='insufficient'?5:6);if(scenario==='hard')add('medium',6);
   localStorage.setItem('brain-wars:v1',JSON.stringify(records));render(<App/>);
   fireEvent.change(screen.getByRole('combobox',{name:'Difficulty'}),{target:{value:'easy'}});
   if(scenario!=='daily')fireEvent.click(screen.getByRole('button',{name:/^Practice$/}));
   if(scenario==='disabled')fireEvent.click(screen.getByRole('checkbox',{name:'Adaptive difficulty'}));
   fireEvent.click(document.querySelectorAll<HTMLButtonElement>('.play-button')[index]);
   const expected=scenario==='hard'?'hard':scenario==='promote'?'medium':'easy';
   expect(document.querySelector('.modal-header .eyebrow')?.textContent).toContain(expected);
   expect(document.querySelector('.modal-header .eyebrow')?.textContent).toContain(scenario==='daily'?'daily':'practice');
  });
 }
}
