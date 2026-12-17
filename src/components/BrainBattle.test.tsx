// @vitest-environment jsdom
import React from 'react';
import {it,expect,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import BrainBattle from './BrainBattle';
import {createBattle,battleLink,persistBattle} from '../battles';
afterEach(()=>{cleanup();localStorage.clear();window.history.replaceState(null,'','/');});
it('opens the game directly from a QR invitation and retains the same puzzle',()=>{
 localStorage.setItem('brain-wars:battle-player','friend');const battle=createBattle('rule','easy','host','Host');
 const url=new URL(battleLink(battle,window.location.href));url.hash+='&play=1';window.history.replaceState(null,'',url.href);
 render(<BrainBattle/>);expect(screen.getByRole('dialog',{name:'Rule Hunter'})).toBeTruthy();expect(screen.getByLabelText('Round 1 of 3')).toBeTruthy();
});
it('shows a completed QR challenge without restarting an existing attempt',()=>{
 localStorage.setItem('brain-wars:battle-player','host');const battle=createBattle('rule','easy','host','Host');battle.entries=[{playerId:'host',name:'Host',won:true,seconds:50,moves:3,totalMoves:3,hints:0}];
 const url=new URL(battleLink(battle,window.location.href));url.hash+='&play=1';window.history.replaceState(null,'',url.href);
 render(<BrainBattle/>);expect(screen.queryByRole('dialog')).toBeNull();expect(screen.getByText(/Your first completed attempt is saved/)).toBeTruthy();
});
it('refreshes a battle comparison immediately when another tab saves a result',()=>{
 localStorage.setItem('brain-wars:battle-player','host');const battle=createBattle('chain','easy','host','Host');persistBattle(battle);window.history.replaceState(null,'',new URL(battleLink(battle,window.location.href)).href);
 render(<BrainBattle/>);expect(screen.getByText('The board is set. Make your move.')).toBeTruthy();
 persistBattle({...battle,entries:[{playerId:'friend',name:'Friend',won:true,seconds:45,moves:5,totalMoves:5,hints:0}]});
 fireEvent(window,new StorageEvent('storage',{key:'brain-wars:battles:v1'}));
 expect(screen.getByText('One result in. Waiting for the other player.')).toBeTruthy();expect(screen.getByText('0:45')).toBeTruthy();
});
