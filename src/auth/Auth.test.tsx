// @vitest-environment jsdom
import React from 'react';
import {it,expect,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {AuthProvider,AccountControl} from './Auth';
afterEach(cleanup);
it('explains guest persistence and unavailable cloud accounts instead of offering a broken login',()=>{
 render(<AuthProvider><AccountControl/></AuthProvider>);fireEvent.click(screen.getByRole('button',{name:'About sign-in'}));
 expect(screen.getByRole('dialog',{name:'Account availability'})).toBeTruthy();expect(screen.getByText(/Cloud sign-in is not configured/)).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Continue as guest'}));expect(screen.queryByRole('dialog')).toBeNull();
});
