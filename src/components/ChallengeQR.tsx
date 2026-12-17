import {QRCodeSVG} from 'qrcode.react';
export default function ChallengeQR({url,requiresSignIn=false}:{url:string;requiresSignIn?:boolean}){
 const link=new URL(url);const params=new URLSearchParams(link.hash.slice(1));params.set('play','1');link.hash=params.toString();
 const playUrl=link.href,tooLarge=new TextEncoder().encode(playUrl).length>2200;
 return <div className="challenge-qr"><div>{tooLarge?<p>This result link is too long for a QR code. Use Copy link.</p>:<QRCodeSVG value={playUrl} size={224} level="M" marginSize={4} title="Scan to play this Brain Battle"/>}</div><div><h3>Scan. Play. Compare.</h3><p>Scan with your phone’s camera to open this exact challenge.{requiresSignIn?' Sign in to join; your game opens after sign-in.':' The game opens automatically. Both players get the same puzzle.'}</p><a className="battle-secondary" href={playUrl}>Open challenge</a><small>{requiresSignIn?'Results refresh automatically after either player finishes.':'On separate devices, exchange the updated result link or scan the updated QR to compare.'}</small></div></div>;
}
