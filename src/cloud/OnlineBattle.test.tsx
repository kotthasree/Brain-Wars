// @vitest-environment jsdom
import React from 'react';
import {it,expect,afterEach,vi} from 'vitest';
import {render,screen,cleanup,waitFor,act} from '@testing-library/react';
import OnlineBattle from './OnlineBattle';
import {api,startSession} from './api';
vi.mock('./api',()=>({api:vi.fn(),startSession:vi.fn()}));
const id='12345678-1234-1234-1234-123456789abc';
const arena={id,game:'rule',difficulty:'easy',hostName:'Host',entries:[],canJoin:true,completed:false};
afterEach(()=>{cleanup();vi.useRealTimers();vi.resetAllMocks();window.history.replaceState(null,'','/');});
it('starts the signed-in challenge exactly once when opened from its QR',async()=>{
 window.history.replaceState(null,'',`/#arena=${id}&play=1`);vi.mocked(api).mockImplementation(async path=>path==='/battles'?[]:arena as never);
 vi.mocked(startSession).mockResolvedValue({id:'session',seed:'qr-arena',game:'rule',difficulty:'easy',mode:'battle',version:3});
 render(<OnlineBattle/>);await screen.findByRole('dialog',{name:'Rule Hunter'});expect(startSession).toHaveBeenCalledWith('rule','easy','battle',id);expect(startSession).toHaveBeenCalledOnce();
});
it('shows a completed QR invitation without opening a second attempt',async()=>{
 window.history.replaceState(null,'',`/#arena=${id}&play=1`);vi.mocked(api).mockImplementation(async path=>path==='/battles'?[]:{...arena,completed:true} as never);
 render(<OnlineBattle/>);await screen.findByText('0 of 2 results received');expect(startSession).not.toHaveBeenCalled();expect(screen.queryByRole('dialog')).toBeNull();
});
it('updates the comparison after an opponent finishes without a manual refresh',async()=>{
 vi.useFakeTimers();Object.defineProperty(document,'hidden',{configurable:true,value:false});window.history.replaceState(null,'',`/#arena=${id}`);let reads=0;
 vi.mocked(api).mockImplementation(async path=>path==='/battles'?[]:{...arena,entries:++reads>1?[{id:'result',name:'Friend',isYou:false,won:true,seconds:42,moves:3,totalMoves:3,hints:0,points:870}]:[]} as never);
 render(<OnlineBattle/>);await act(async()=>{await Promise.resolve();});expect(screen.getByText('0 of 2 results received')).toBeTruthy();
 await act(async()=>{await vi.advanceTimersByTimeAsync(3000);});expect(screen.getByText('1 of 2 results received')).toBeTruthy();expect(screen.getByText('870')).toBeTruthy();expect(screen.getByText('0:42')).toBeTruthy();
});
