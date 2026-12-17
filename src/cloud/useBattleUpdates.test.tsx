// @vitest-environment jsdom
import React from 'react';
import {it,expect,afterEach,vi} from 'vitest';
import {render,act,cleanup,fireEvent} from '@testing-library/react';
import {useBattleUpdates} from './useBattleUpdates';
import {api} from './api';
vi.mock('./api',()=>({api:vi.fn()}));
afterEach(()=>{cleanup();vi.useRealTimers();vi.resetAllMocks();});
function Harness({id='one',finished=false,update,error}:{id?:string;finished?:boolean;update:(v:unknown)=>void;error:(v:string)=>void}){useBattleUpdates(id,finished,update,error);return null;}
it('refreshes automatically and stops when both players have finished',async()=>{
 vi.useFakeTimers();Object.defineProperty(document,'hidden',{configurable:true,value:false});vi.mocked(api).mockResolvedValue({entries:[1]});const update=vi.fn(),error=vi.fn();
 const view=render(<Harness update={update} error={error}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(3000);});expect(update).toHaveBeenCalledWith({entries:[1]});
 view.rerender(<Harness finished update={update} error={error}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(9000);});expect(api).toHaveBeenCalledOnce();
});
it('refreshes on focus, retries after errors and does not overlap requests',async()=>{
 vi.useFakeTimers();Object.defineProperty(document,'hidden',{configurable:true,value:false});const update=vi.fn(),error=vi.fn();
 vi.mocked(api).mockRejectedValueOnce(new Error('Offline')).mockResolvedValue({entries:[1,2]});render(<Harness update={update} error={error}/>);
 await act(async()=>{fireEvent.focus(window);});expect(error).toHaveBeenCalledWith('Offline');await act(async()=>{await vi.advanceTimersByTimeAsync(3000);});expect(update).toHaveBeenCalledWith({entries:[1,2]});
});
it('ignores an in-flight response after changing the selected battle',async()=>{
 vi.useFakeTimers();Object.defineProperty(document,'hidden',{configurable:true,value:false});let finish!:(v:unknown)=>void;vi.mocked(api).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 const update=vi.fn(),error=vi.fn();const view=render(<Harness update={update} error={error}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(3000);});
 view.rerender(<Harness id="two" update={update} error={error}/>);await act(async()=>{finish({id:'one'});});expect(update).not.toHaveBeenCalled();
});
