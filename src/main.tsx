import ChainDuel from './components/ChainDuel';
import React from 'react';
import ReactDOM from 'react-dom/client';
import {AuthProvider} from './auth/Auth';
import App from './App';
import './index.css';
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode>{location.pathname.startsWith('/brain-wars')||/^#(battle|arena)=/.test(location.hash)?<AuthProvider><App/></AuthProvider>:<ChainDuel/>}</React.StrictMode>);
