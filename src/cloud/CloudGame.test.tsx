// @vitest-environment jsdom
import React from 'react';
import {afterEach,describe,it,expect,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';
import CloudGame from './CloudGame';
import {api,startSession,type CloudSession} from './api';
import {generateRule} from '../games/engine';
import {describeSequence,sequenceKey} from '../games/ruleHunter';
vi.mock('./api',()=>({api:vi.fn(),startSession:vi.fn()}));
afterEach(()=>{cleanup();vi.resetAllMocks();});
const session:CloudSession={id:'server-session',seed:'cloud-test',game:'rule',difficulty:'medium',mode:'practice',version:1};
const verified={id:session.id,game:'rule',difficulty:'medium',mode:'practice',date:'2026-12-17',won:true,moves:1,totalMoves:2,hints:1,optimalMoves:1,seconds:123,points:875};
function solve(){const puzzle=generateRule(session.seed,session.difficulty,session.version as 1|2),wrong=puzzle.options.find(s=>sequenceKey(s)!==puzzle.solution)!,correct=puzzle.options.find(s=>sequenceKey(s)===puzzle.solution)!;const label=(s:number[])=>new RegExp('Option \\d: '+describeSequence(s));fireEvent.click(screen.getByRole('button',{name:label(wrong)}));fireEvent.click(screen.getByRole('button',{name:'Undo'}));fireEvent.click(screen.getByRole('button',{name:'Hint'}));fireEvent.click(screen.getByRole('button',{name:label(correct)}));return {wrong,correct};}
describe('account session integration',()=>{
 it('submits move proof once, including undone guesses and hints, then shows the server time',async()=>{vi.mocked(api).mockResolvedValue(verified);const saved=vi.fn();render(<React.StrictMode><CloudGame session={session} onSaved={saved} onClose={()=>{}}/></React.StrictMode>);const {wrong,correct}=solve();await waitFor(()=>expect(saved).toHaveBeenCalledOnce());expect(api).toHaveBeenCalledWith('/sessions/server-session/finish',{method:'POST',body:JSON.stringify({actions:[{type:'guess',value:sequenceKey(wrong)},{type:'undo'},{type:'hint'},{type:'guess',value:sequenceKey(correct)}]})});expect(api).toHaveBeenCalledOnce();expect(screen.getByText('2:03')).toBeTruthy();expect(screen.getByText('Verified result saved to your account.')).toBeTruthy();});
 it('preserves proof for retry after a failed save',async()=>{vi.mocked(api).mockRejectedValueOnce(new Error('Network unavailable')).mockResolvedValueOnce(verified);render(<CloudGame session={session} onSaved={()=>{}} onClose={()=>{}}/>);solve();const retry=await screen.findByRole('button',{name:'Retry save'});fireEvent.click(retry);await screen.findByText('Verified result saved to your account.');expect(vi.mocked(api).mock.calls[0]).toEqual(vi.mocked(api).mock.calls[1]);});
 it('gets a fresh server lease on restart',async()=>{vi.mocked(api).mockResolvedValue({...session,id:'new-session'});render(<CloudGame session={session} onSaved={()=>{}} onClose={()=>{}}/>);fireEvent.click(screen.getByRole('button',{name:'Retry board'}));await waitFor(()=>expect(api).toHaveBeenCalledWith('/sessions/server-session/retry',{method:'POST'}));});
});
