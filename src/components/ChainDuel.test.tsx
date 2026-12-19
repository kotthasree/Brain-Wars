// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react';
import ChainDuel from './ChainDuel';
afterEach(()=>{cleanup();localStorage.clear();});
it('plays a corner capture and records its winner',async()=>{
 render(<ChainDuel/>);fireEvent.click(screen.getByText('Pass & Play'));
 const cell=(r:number,c:number)=>screen.getByRole('button',{name:new RegExp('^Row '+r+', column '+c+':')});
 fireEvent.click(cell(1,1));fireEvent.click(cell(1,2));fireEvent.click(cell(1,1));
 await screen.findByText('Player 1 won');expect(screen.getByText('Play again')).toBeTruthy();
});
it('runs the computer and offers a legal hint',async()=>{
 render(<ChainDuel/>);expect(screen.queryByText('Play vs CPU')).toBeNull();fireEvent.click(screen.getByText('Campaign'));fireEvent.click(screen.getByText('Launch circuit'));
 fireEvent.click(screen.getByText('Hint'));expect(document.querySelector('button.suggested:enabled')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Row 1, column 1: empty'}));
 await waitFor(()=>expect(screen.getByText(/^Moves 2 · par/)).toBeTruthy());
});
it('starts new campaigns at level one and saves chain speed from the game menu',()=>{
 render(<ChainDuel/>);fireEvent.click(screen.getByText('Campaign'));fireEvent.click(screen.getByText('Launch circuit'));
 expect(screen.getByText('Level 1 · Ember')).toBeTruthy();
 fireEvent.click(screen.getByLabelText('Game menu'));fireEvent.click(screen.getByText('Settings'));
 const speed=screen.getByLabelText('Chain Speed') as HTMLSelectElement;
 expect(speed.value).toBe('250');
 fireEvent.change(speed,{target:{value:'105'}});
 expect(JSON.parse(localStorage.getItem('reaction-settings')!).speed).toBe(105);
});
it('offers offline modes and never reconnects to retired rooms',()=>{
 sessionStorage.setItem('reaction-seat',JSON.stringify({code:'ABC234',token:'old',mode:'Online Multiplayer'}));
 render(<ChainDuel/>);
 expect(screen.getByText('Campaign')).toBeTruthy();
 expect(screen.getByText('Pass & Play')).toBeTruthy();
 expect(screen.queryByRole('button',{name:/Online Multiplayer|Nearby Multiplayer|Create room|Join room/})).toBeNull();
 expect(screen.getByText(/Online and nearby multiplayer are temporarily unavailable/)).toBeTruthy();
 expect(sessionStorage.getItem('reaction-seat')).toBeNull();
});
