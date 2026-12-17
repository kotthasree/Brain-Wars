import {generateRuleChallenge} from './games/ruleHunter';
import {generateChain,generateGravity,type Difficulty,type GameId} from './games/engine';
import {scoreResult} from './scoring';
import {today,type Result} from './storage';
export interface BattleChallenge {version:1|2|3;id:string;seed:string;game:GameId;difficulty:Difficulty;hostId:string;hostName:string}
export interface BattleEntry {playerId:string;name:string;won:boolean;seconds:number;moves:number;totalMoves:number;hints:number}
export interface Battle {challenge:BattleChallenge;entries:BattleEntry[]}
const token=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v);
const name=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=30;
const integer=(v:unknown,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=max;
export function isBattle(value:unknown):value is Battle {
 if(!value||typeof value!=='object')return false;const b=value as Battle,c=b.challenge;
 if(!c||![1,2,3].includes(c.version)||!token(c.id)||!token(c.seed)||!token(c.hostId)||!name(c.hostName)||!['chain','gravity','rule'].includes(c.game)||!['easy','medium','hard'].includes(c.difficulty)||!Array.isArray(b.entries)||b.entries.length>2)return false;
 const ids=new Set<string>();for(const e of b.entries){if(!e||!token(e.playerId)||ids.has(e.playerId)||!name(e.name)||typeof e.won!=='boolean'||!integer(e.seconds,86400)||!integer(e.moves,10000)||e.moves<1||!integer(e.totalMoves,10000)||e.totalMoves<e.moves||!integer(e.hints,10000))return false;ids.add(e.playerId);}
 return b.entries.filter(e=>e.playerId!==c.hostId).length<=1;
}
// Persist only the supported protocol fields from untrusted invitation packets.
function cleanBattle(b:Battle):Battle {
 const {version,id,seed,game,difficulty,hostId,hostName}=b.challenge;
 return {challenge:{version,id,seed,game,difficulty,hostId,hostName},entries:b.entries.map(({playerId,name,won,seconds,moves,totalMoves,hints})=>({playerId,name,won,seconds,moves,totalMoves,hints}))};
}
export function createBattle(game:GameId,difficulty:Difficulty,hostId:string,hostName:string):Battle {return {challenge:{version:3,id:crypto.randomUUID(),seed:crypto.randomUUID(),game,difficulty,hostId,hostName:hostName.trim().slice(0,30)||'Challenger'},entries:[]};}
export function battleLink(battle:Battle,base:string){const url=new URL(base);url.search='';url.hash='battle='+btoa(unescape(encodeURIComponent(JSON.stringify(battle)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');return url.href;}
export function parseBattleLink(input:string):Battle {
 try{if(input.length>12000)throw new Error();const hash=input.startsWith('#')?input:new URL(input).hash;const encoded=new URLSearchParams(hash.slice(1)).get('battle');if(!encoded)throw new Error();const data:unknown=JSON.parse(decodeURIComponent(escape(atob(encoded.replaceAll('-','+').replaceAll('_','/')))));if(!isBattle(data))throw new Error();return cleanBattle(data);}catch{throw new Error('This battle link is invalid or uses an unsupported puzzle version. Ask your friend for a new link.');}
}
export function mergeBattle(existing:Battle|undefined,incoming:Battle):Battle {
 if(!isBattle(incoming))throw new Error('Invalid battle data.');if(!existing)return cleanBattle(incoming);
 if((Object.keys(existing.challenge) as (keyof BattleChallenge)[]).some(key=>existing.challenge[key]!==incoming.challenge[key]))throw new Error('This result belongs to a different challenge.');
 const entries=[...existing.entries];for(const e of incoming.entries)if(!entries.some(p=>p.playerId===e.playerId))entries.push(e);
 const merged={challenge:existing.challenge,entries};if(!isBattle(merged))throw new Error('This two-player battle already has an opponent.');return merged;
}
export function asResult(b:Battle,e:BattleEntry):Result {
 const c=b.challenge;const optimalMoves=c.game==='chain'?generateChain(c.seed,c.difficulty,c.version).solution.length:c.game==='gravity'?generateGravity(c.seed,c.difficulty,c.version).solution.length:generateRuleChallenge(c.seed,c.difficulty,c.version).length;
 return {id:`${c.id}:${e.playerId}`,game:c.game,difficulty:c.difficulty,mode:'battle',date:today(),won:e.won,seconds:e.seconds,moves:e.moves,totalMoves:e.totalMoves,hints:e.hints,optimalMoves,puzzleVersion:c.version};
}
export function compareBattle(b:Battle):string|null {
 if(b.entries.length!==2)return null;const [a,z]=b.entries;
 if(a.won!==z.won)return a.won?a.playerId:z.playerId;
 if(!a.won&&!z.won)return 'tie';
 const scoreA=scoreResult(asResult(b,a)).points,scoreZ=scoreResult(asResult(b,z)).points;
 if(scoreA!==scoreZ)return scoreA>scoreZ?a.playerId:z.playerId;
 if(a.seconds!==z.seconds)return a.seconds<z.seconds?a.playerId:z.playerId;
 if(a.totalMoves!==z.totalMoves)return a.totalMoves<z.totalMoves?a.playerId:z.playerId;
 return 'tie';
}
export function loadBattles():Battle[]{try{const data:unknown=JSON.parse(localStorage.getItem('brain-wars:battles:v1')??'[]');return Array.isArray(data)?data.filter(isBattle).map(cleanBattle):[];}catch{return [];}}
export function persistBattle(b:Battle){if(!isBattle(b))throw new Error('Invalid battle data.');b=cleanBattle(b);const all=loadBattles(),index=all.findIndex(x=>x.challenge.id===b.challenge.id);if(index<0)all.push(b);else all[index]=b;try{localStorage.setItem('brain-wars:battles:v1',JSON.stringify(all));}catch{/* Session remains usable without persistence. */}return all;}
export function getBattlePlayer(){try{const id=localStorage.getItem('brain-wars:battle-player');if(token(id))return id;const next=crypto.randomUUID();localStorage.setItem('brain-wars:battle-player',next);return next;}catch{return crypto.randomUUID();}}
