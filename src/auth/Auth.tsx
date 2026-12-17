import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {UserManager,WebStorageStateStore,type User} from 'oidc-client-ts';
const issuer=import.meta.env.VITE_COGNITO_ISSUER as string|undefined;
const clientId=import.meta.env.VITE_COGNITO_CLIENT_ID as string|undefined;
const domain=import.meta.env.VITE_COGNITO_DOMAIN as string|undefined;
export const cloudConfigured=Boolean(issuer&&clientId&&domain&&import.meta.env.VITE_API_URL);
const manager=cloudConfigured?new UserManager({authority:issuer!,client_id:clientId!,redirect_uri:window.location.origin+'/auth/callback',response_type:'code',scope:'openid email profile',automaticSilentRenew:true,userStore:new WebStorageStateStore({store:window.sessionStorage}),stateStore:new WebStorageStateStore({store:window.sessionStorage})}):null;
export async function accessToken(){if(!manager)throw new Error('Cloud services are not configured.');let user=await manager.getUser();if(user?.expired)user=await manager.signinSilent();if(!user?.access_token)throw new Error('Please sign in again.');return user.access_token;}
interface AuthState {user:User|null;ready:boolean;error:string;login:()=>Promise<void>;logout:()=>Promise<void>}
const AuthContext=createContext<AuthState>({user:null,ready:false,error:'',login:async()=>{},logout:async()=>{}});
let initialization:Promise<User|null>|undefined;
export function AuthProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null),[ready,setReady]=useState(false),[error,setError]=useState('');
 useEffect(()=>{if(!manager){setReady(true);return;}const loaded=(u:User)=>setUser(u),unloaded=()=>setUser(null);manager.events.addUserLoaded(loaded);manager.events.addUserUnloaded(unloaded);manager.events.addAccessTokenExpired(unloaded);manager.events.addSilentRenewError(unloaded);
 initialization??=(async()=>{if(window.location.pathname==='/auth/callback'){const u=await manager.signinRedirectCallback();const state=u.state as {returnTo?:string}|undefined;const path=state?.returnTo;window.history.replaceState(null,'',path?.startsWith('/')&&!path.startsWith('//')?path:'/');return u;}const u=await manager.getUser();return u?.expired?manager.signinSilent():u;})();
 initialization.then(setUser).catch(()=>{if(window.location.pathname==='/auth/callback')window.history.replaceState(null,'','/');setError('Sign-in could not be completed. Please try again.');}).finally(()=>setReady(true));
 return()=>{manager.events.removeUserLoaded(loaded);manager.events.removeUserUnloaded(unloaded);manager.events.removeAccessTokenExpired(unloaded);manager.events.removeSilentRenewError(unloaded);};},[]);
 const login=async()=>{setError('');try{await manager?.signinRedirect({state:{returnTo:window.location.pathname+window.location.hash}});}catch{setError('Unable to open Cognito sign-in. Check the authentication configuration.');}};
 const logout=async()=>{if(!manager)return;await manager.removeUser();setUser(null);initialization=undefined;const url=new URL('/logout',domain!.startsWith('https://')?domain!:'https://'+domain);url.searchParams.set('client_id',clientId!);url.searchParams.set('logout_uri',window.location.origin);window.location.assign(url.href);};
 return <AuthContext.Provider value={{user,ready,error,login,logout}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
export function AccountControl(){const auth=useAuth();const [explain,setExplain]=useState(false);return <div className="account-control">{auth.error&&<span role="alert">{auth.error}</span>}{cloudConfigured?<button disabled={!auth.ready} onClick={()=>void(auth.user?auth.logout():auth.login())}>{!auth.ready?'Loading account…':auth.user?'Sign out':'Sign in / Sign up'}</button>:<><span>Guest · saved on this device</span><button onClick={()=>setExplain(true)}>About sign-in</button>{explain&&<div className="modal-backdrop"><section className="about-modal" role="dialog" aria-modal="true" aria-label="Account availability"><h2>Keep your progress.</h2><p>Your completed games and battles are saved in this browser. Use the same browser to return to them. Clearing browser data removes guest progress.</p><p>Cloud sign-in is not configured on this site yet. Once the owner connects an account service and game server, signing in will save account progress across devices and refresh friend results automatically.</p><p>You can keep playing and sharing QR challenges as a guest.</p><button autoFocus className="primary" onClick={()=>setExplain(false)}>Continue as guest</button></section></div>}</>}</div>;}
