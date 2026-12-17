// @vitest-environment jsdom
import React from 'react';
import {it,expect,afterEach} from 'vitest';
import {render,screen,cleanup} from '@testing-library/react';
import ChallengeQR from './ChallengeQR';
import {createBattle,battleLink,parseBattleLink} from '../battles';
afterEach(cleanup);
it('renders a local QR and an autoplay link containing the exact seeded challenge',()=>{
 const battle=createBattle('rule','medium','host','Host');const url=battleLink(battle,'https://brain.example/');
 const view=render(<ChallengeQR url={url}/>);expect(view.container.querySelector('svg path')).toBeTruthy();
 const href=screen.getByRole('link',{name:'Open challenge'}).getAttribute('href')!;
 expect(parseBattleLink(href)).toEqual(battle);expect(new URLSearchParams(new URL(href).hash.slice(1)).get('play')).toBe('1');
 expect(view.container.querySelector('svg title')?.textContent).toBe('Scan to play this Brain Battle');
});
it('preserves account invitations and sign-in requirements',()=>{
 render(<ChallengeQR url="https://brain.example/#arena=1234" requiresSignIn/>);
 expect(screen.getByRole('link',{name:'Open challenge'}).getAttribute('href')).toBe('https://brain.example/#arena=1234&play=1');
 expect(screen.getByText(/Sign in to join/)).toBeTruthy();
});
it('keeps a copy-link fallback for oversized imported packets',()=>{
 const view=render(<ChallengeQR url={'https://brain.example/#battle='+ 'a'.repeat(3000)}/>);
 expect(view.container.querySelector('svg')).toBeNull();expect(screen.getByText(/too long for a QR code/)).toBeTruthy();
});
