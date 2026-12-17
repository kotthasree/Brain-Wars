// @vitest-environment jsdom
import React from 'react';
import {afterEach,it,expect,vi} from 'vitest';
import {render,screen,cleanup,waitFor} from '@testing-library/react';
const state=vi.hoisted(()=>({user:null as null|{profile:{sub:string}}}));
vi.mock('../auth/Auth',()=>({useAuth:()=>({...state,ready:true,login:vi.fn(),logout:vi.fn()}),cloudConfigured:true,AccountControl:()=>null}));
vi.mock('./OnlineBattle',()=>({default:()=> <p>Account battle loaded</p>}));
vi.mock('./api',()=>({api:vi.fn(async(path:string)=>path==='/me'?{name:'Player'}:[]),startSession:vi.fn()}));
import App from '../App';
afterEach(()=>{cleanup();state.user=null;window.history.replaceState(null,'','/');localStorage.clear();});
it('restores a battle invitation after the Cognito callback replaces browser history',async()=>{const view=render(<App/>);window.history.replaceState(null,'','/#arena=12345678-1234-1234-1234-123456789abc');state.user={profile:{sub:'account'}};view.rerender(<App/>);await screen.findByText('Account battle loaded');});
it('does not upload or display local guest scores as account results',async()=>{localStorage.setItem('brain-wars:v1',JSON.stringify([{id:'guest',game:'chain',difficulty:'easy',mode:'daily',date:'2026-12-17',won:true,seconds:3,moves:1,hints:0}]));state.user={profile:{sub:'account'}};render(<App/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Brain Score: 0 points. View Brain Profile'})).toBeTruthy());expect(localStorage.getItem('brain-wars:v1')).toContain('guest');});
