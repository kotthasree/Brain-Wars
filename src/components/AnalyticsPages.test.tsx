// @vitest-environment jsdom
import React from 'react';
import {it,expect,afterEach,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import Statistics from './Statistics';
import BrainProfile from './BrainProfile';
import {today,type Result} from '../storage';
vi.mock('../auth/Auth',()=>({useAuth:()=>({user:null,ready:true,login:vi.fn(),logout:vi.fn()}),cloudConfigured:false,AccountControl:()=>null}));
import App from '../App';
const results:Result[]=[{id:'chain',game:'chain',difficulty:'easy',mode:'daily',date:today(),won:true,seconds:20,moves:4,totalMoves:4,optimalMoves:4,hints:0,puzzleVersion:3},{id:'gravity',game:'gravity',difficulty:'hard',mode:'practice',date:today(),won:false,seconds:90,moves:10,totalMoves:10,optimalMoves:10,hints:2,puzzleVersion:3}];
afterEach(()=>{cleanup();localStorage.clear();window.history.replaceState(null,'','/');vi.restoreAllMocks();});
it('keeps history and activity in Statistics and skill guidance in Brain Profile',()=>{
 localStorage.setItem('brain-wars:v1',JSON.stringify(results));render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Statistics'}));
 expect(screen.getByRole('heading',{name:'Daily activity'})).toBeTruthy();expect(screen.getByRole('heading',{name:'Challenge history'})).toBeTruthy();expect(screen.queryByText('Your next practice focus')).toBeNull();expect(screen.queryByText('Logical reasoning')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Brain Profile'}));expect(screen.getByText('Your next practice focus')).toBeTruthy();expect(screen.getByText('Logical reasoning')).toBeTruthy();expect(screen.queryByText('Challenge history')).toBeNull();expect(screen.queryByText('Daily activity')).toBeNull();
});
it('launches the recommended game in practice at the recommended difficulty',()=>{
 localStorage.setItem('brain-wars:v1',JSON.stringify(results));render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Brain Profile'}));fireEvent.click(screen.getByRole('button',{name:'Practise Gravity Shift · easy'}));expect(screen.getByRole('dialog',{name:'Gravity Shift'})).toBeTruthy();expect(screen.getByText('practice challenge · easy')).toBeTruthy();
});
it('filters the visible history and shows an honest empty state',()=>{
 render(<Statistics results={results} onPlay={()=>{}}/>);fireEvent.change(screen.getByLabelText('Mode'),{target:{value:'practice'}});expect(screen.getByRole('heading',{name:'Challenge history'})).toBeTruthy();fireEvent.change(screen.getByLabelText('Game'),{target:{value:'rule'}});expect(screen.getByText('No results in this view yet.')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Show all results'}));expect(screen.getByRole('heading',{name:'Challenge history'})).toBeTruthy();
});
it('labels early evidence and calls practice with the actual target',()=>{
 const practice=vi.fn();render(<BrainProfile results={results} onPractice={practice}/>);expect(screen.getByText(/Early signal/)).toBeTruthy();expect(screen.getByText('0 of 1 saved runs solved.')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Practise Gravity Shift · easy'}));expect(practice).toHaveBeenCalledWith('gravity','easy');
});
it('starts with empty skill bars rather than sample performance',()=>{
 render(<BrainProfile results={[]} onPractice={()=>{}}/>);expect(screen.queryByRole('progressbar')).toBeNull();expect(screen.getByText('Your strengths are still taking shape.')).toBeTruthy();expect(screen.getAllByText('MORE EVIDENCE NEEDED')).toHaveLength(3);
});

it('allows older results beyond the first history page to be viewed',()=>{
 const many=Array.from({length:51},(_,i)=>({...results[0],id:`run-${i}`}));render(<Statistics results={many} onPlay={()=>{}}/>);
 expect(screen.getByText('Newest challenge dates first · showing 50 of 51 runs.')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Show more results'}));expect(screen.getByText('Newest challenge dates first · showing 51 of 51 runs.')).toBeTruthy();
});
