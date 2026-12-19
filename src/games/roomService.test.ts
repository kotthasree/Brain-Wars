import {expect,it} from 'vitest';
import {handleRoom,memoryStore} from '../../server/roomService';
const store=memoryStore();
const call=(action:string,params:Record<string,string>={},token='',db:Parameters<typeof handleRoom>[1]=store)=>{
 const url='http://localhost/api/duel?'+new URLSearchParams({action,...params});
 return handleRoom(new Request(url,{method:action==='availability'?'GET':'POST',headers:{'x-duel-client':'1','x-seat':token}}),db);
};
it('returns an explicit unavailable response without production storage',async()=>{
 expect(await (await call('availability',{},'',null)).json()).toEqual({available:false});
 expect((await call('create',{color:'Red'},'',null)).status).toBe(503);
});
it('shares one room across requests and prevents concurrent joins and stale moves',async()=>{
 const host=await(await call('create',{color:'Red'})).json();
 const joins=await Promise.all([call('join',{code:host.code,color:'Green'}),call('join',{code:host.code,color:'Green'})]);
 expect(joins.map(r=>r.status).sort()).toEqual([200,409]);
 const guest=await joins.find(r=>r.ok)!.json();
 expect((await call('state',{code:host.code},'invalid')).status).toBe(403);
 const moves=await Promise.all([call('move',{code:host.code,moves:'0',index:'0'},host.token),call('move',{code:host.code,moves:'0',index:'2'},host.token)]);
 expect(moves.map(r=>r.status).sort()).toEqual([200,409]);
 const current=await(await call('state',{code:host.code},guest.token)).json();
 expect(current.game.moves).toBe(1);
 expect(current.token).toBe(guest.token);expect(current.tokens).toBeUndefined();
 expect((await call('leave',{code:host.code},guest.token)).status).toBe(200);
 const final=await(await call('state',{code:host.code},host.token)).json();
 expect(final.game.winner).toBe(1);
});

