// @vitest-environment jsdom
import React from 'react';
import {afterEach,it,expect,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,act,waitFor,within} from '@testing-library/react';
import GameSession from './GameSession';
import {generateChain,chainMove,generateGravity,gravityMove,directions,generateRule} from '../games/engine';
import {describeSequence,sequenceKey,generateRuleChallenge} from '../games/ruleHunter';
vi.mock('../auth/Auth',()=>({useAuth:()=>({user:null,ready:true,login:vi.fn(),logout:vi.fn()}),cloudConfigured:false,AccountControl:()=>null}));
import App from '../App';
afterEach(()=>{cleanup();vi.restoreAllMocks();localStorage.clear();window.history.replaceState(null,'','/');});
const sequenceButton=(sequence:number[])=>screen.getByRole('button',{name:new RegExp('^Option \\d: '+describeSequence(sequence)+'$')});
it('marks the suggested Chain tile and reports cascades and undo accurately',()=>{
 const p=generateChain('feedback','easy');
 const view=render(<GameSession game="chain" difficulty="easy" mode="practice" seed="feedback" onResult={()=>{}} onClose={()=>{}}/>);
 const tiles=()=>Array.from(view.container.querySelectorAll<HTMLButtonElement>('.chain-board button'));
 fireEvent.click(screen.getByRole('button',{name:'Hint'}));
 expect(tiles()[p.solution[0]].classList.contains('chain-hinted')).toBe(true);
 const index=p.board.findIndex(v=>v===3);
 expect(index).toBeGreaterThanOrEqual(0);
 const next=chainMove(p.board,p.n,index),cleared=p.board.filter((v,i)=>v>0&&next[i]===0).length;
 fireEvent.click(tiles()[index]);
 expect(view.container.querySelectorAll('.chain-cleared')).toHaveLength(cleared);
 expect((screen.getByRole('progressbar',{name:'Tiles cleared'}) as HTMLProgressElement).value).toBe(cleared);
 expect(view.container.querySelector('.chain-hinted')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Undo'}));
 expect(view.container.querySelectorAll('.chain-cleared')).toHaveLength(0);
 expect((screen.getByRole('progressbar',{name:'Tiles cleared'}) as HTMLProgressElement).value).toBe(0);
});
it('fresh practice changes the actual board, while Retry board resets the same puzzle',async()=>{const view=render(<App/>);fireEvent.click(screen.getByRole('button',{name:'Practice'}));fireEvent.click(screen.getAllByRole('button',{name:'Start practice'})[0]);const layout=()=>Array.from(view.container.querySelectorAll('.gravity-cell')).map(e=>e.getAttribute('aria-label')).join('|');const first=layout();expect(first).not.toBe('');fireEvent.click(screen.getByRole('button',{name:'Retry board'}));expect(layout()).toBe(first);fireEvent.click(screen.getByRole('button',{name:'New puzzle'}));await waitFor(()=>expect(layout()).not.toBe(first));expect(screen.getByText(/Retry board resets this puzzle/)).toBeTruthy();});
it('offers a fresh practice board from the fixed daily challenge',()=>{const fresh=vi.fn();render(<GameSession game="gravity" difficulty="easy" mode="daily" seed="daily" onResult={()=>{}} onClose={()=>{}} onNewPuzzle={fresh}/>);fireEvent.click(screen.getByRole('button',{name:'New practice puzzle'}));expect(fresh).toHaveBeenCalledOnce();expect(screen.getByText(/Daily challenges stay the same/)).toBeTruthy();});
it('applies rapid taps to the latest board instead of a stale render',()=>{const p=generateChain('rapid','easy'),index=p.board.findIndex(v=>v>0&&v<3),row=Math.floor(index/p.n)+1,col=index%p.n+1;expect(index).toBeGreaterThanOrEqual(0);const view=render(<GameSession game="chain" difficulty="easy" mode="practice" seed="rapid" onResult={()=>{}} onClose={()=>{}}/>);const tile=screen.getByRole('button',{name:new RegExp(`^Row ${row}, column ${col}:`)});act(()=>{tile.click();tile.click();});const expected=chainMove(chainMove(p.board,p.n,index),p.n,index);const labels=Array.from(view.container.querySelectorAll('.chain-board button')).map(e=>Number(e.getAttribute('aria-label')?.match(/: (\d) energy/)?.[1]));expect(labels).toEqual(expected);expect(view.container.querySelectorAll('.session-stats strong')[1].textContent).toContain('2');});
it('ignores duplicate guesses before a rerender and submits only legal actions',async()=>{const p=generateRule('double','medium'),wrong=p.options.find(s=>sequenceKey(s)!==p.solution)!,correct=p.options.find(s=>sequenceKey(s)===p.solution)!,result=vi.fn();render(<GameSession version={2} game="rule" difficulty="medium" mode="practice" seed="double" onResult={result} onClose={()=>{}}/>);const button=sequenceButton(wrong);act(()=>{button.click();button.click();});expect(result).not.toHaveBeenCalled();fireEvent.click(sequenceButton(correct));await waitFor(()=>expect(result).toHaveBeenCalledOnce());expect(result.mock.calls[0][0].totalMoves).toBe(2);expect(result.mock.calls[0][1]).toEqual([{type:'guess',value:sequenceKey(wrong)},{type:'guess',value:sequenceKey(correct)}]);});
it('respects focus while keeping arrow controls usable on the board and tilt buttons',()=>{const p=generateGravity('keyboard','easy'),direction=directions.find(d=>gravityMove(p,p.balls,d).join()!==p.balls.join())!;const view=render(<GameSession game="gravity" difficulty="easy" mode="practice" seed="keyboard" onResult={()=>{}} onClose={()=>{}}/>);const key='Arrow'+direction[0].toUpperCase()+direction.slice(1);const moves=()=>view.container.querySelectorAll('.session-stats strong')[1].textContent;fireEvent.keyDown(screen.getByRole('button',{name:'Hint'}),{key});expect(moves()).toContain('0');fireEvent.keyDown(screen.getByRole('button',{name:'Tilt '+direction}),{key});expect(moves()).toContain('1');});
it('shows copyable result text if clipboard access fails',async()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:vi.fn().mockRejectedValue(new Error('Denied'))}});const p=generateRule('share','easy');render(<GameSession version={2} game="rule" difficulty="easy" mode="practice" seed="share" onResult={()=>{}} onClose={()=>{}}/>);fireEvent.click(sequenceButton(p.options.find(s=>sequenceKey(s)===p.solution)!));fireEvent.click(screen.getByRole('button',{name:'Share result'}));await screen.findByRole('status');
 await waitFor(()=>expect(screen.getByRole('status').textContent).toContain('Brain Wars · Rule Hunter'));});

it('plays every progressive round and counts wrong and undone guesses in the final result',async()=>{
 const rounds=generateRuleChallenge('ladder','medium'),result=vi.fn();
 render(<GameSession game="rule" difficulty="medium" mode="practice" seed="ladder" onResult={result} onClose={()=>{}}/>);
 const wrong=rounds[0].options.find(s=>sequenceKey(s)!==rounds[0].solution)!;
 fireEvent.click(sequenceButton(wrong));fireEvent.click(screen.getByRole('button',{name:'Undo'}));
 for(let i=0;i<rounds.length;i++){
  expect(screen.getByLabelText(`Round ${i+1} of ${rounds.length}`)).toBeTruthy();
  if(i>0)expect((screen.getByRole('button',{name:'Undo'}) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(sequenceButton(rounds[i].options.find(s=>sequenceKey(s)===rounds[i].solution)!));
  if(i<rounds.length-1)expect(result).not.toHaveBeenCalled();
 }
 await waitFor(()=>expect(result).toHaveBeenCalledOnce());
 expect(result.mock.calls[0][0]).toMatchObject({won:true,totalMoves:5,moves:4,optimalMoves:4,puzzleVersion:3});
});
it('ends a multi-round run when the current round budget is exhausted and Retry resets the whole ladder',async()=>{
 const rounds=generateRuleChallenge('loss','easy'),result=vi.fn();
 render(<GameSession game="rule" difficulty="easy" mode="daily" seed="loss" onResult={result} onClose={()=>{}}/>);
 fireEvent.click(sequenceButton(rounds[0].options.find(s=>sequenceKey(s)===rounds[0].solution)!));
 for(const wrong of rounds[1].options.filter(s=>sequenceKey(s)!==rounds[1].solution).slice(0,rounds[1].limit))fireEvent.click(sequenceButton(wrong));
 await waitFor(()=>expect(result).toHaveBeenCalledOnce());expect(result.mock.calls[0][0]).toMatchObject({won:false,totalMoves:3,moves:3});
 fireEvent.click(screen.getByRole('button',{name:'Retry board'}));expect(screen.getByLabelText('Round 1 of 3')).toBeTruthy();expect(screen.getByText('0 total guesses',{exact:false})).toBeTruthy();
});
it('gives a non-answer hint in the active round',()=>{
 render(<GameSession game="rule" difficulty="easy" mode="practice" seed="hints" onResult={()=>{}} onClose={()=>{}}/>);
 fireEvent.click(screen.getByRole('button',{name:'Hint'}));expect(document.querySelector('.feedback')?.textContent).toMatch(/Compare|Count|Look|Group|Read/);
 expect(screen.queryByText(/Another accepted combination/)).toBeNull();
});

it('updates potential score immediately for mistakes and hints, then uses the final result',()=>{
 const rounds=generateRuleChallenge('live-score','easy');render(<GameSession game="rule" difficulty="easy" mode="practice" seed="live-score" onResult={()=>{}} onClose={()=>{}}/>);
 const points=()=>Number(screen.getByTestId('live-score').textContent?.replace(/[^0-9]/g,''));
 const initial=points();expect(initial).toBe(1000);
 fireEvent.click(sequenceButton(rounds[0].options.find(s=>sequenceKey(s)!==rounds[0].solution)!));expect(points()).toBeLessThan(initial);
 const beforeHint=points();fireEvent.click(screen.getByRole('button',{name:'Hint'}));expect(points()).toBeLessThan(beforeHint);
 const beforeUndo=points();fireEvent.click(screen.getByRole('button',{name:'Undo'}));expect(points()).toBe(beforeUndo);
 for(const p of rounds)fireEvent.click(sequenceButton(p.options.find(s=>sequenceKey(s)===p.solution)!));
 expect(screen.getByText('Final run score')).toBeTruthy();expect(points()).toBeGreaterThan(0);
});
it('updates potential score as time passes in every game',()=>{
 vi.useFakeTimers();Object.defineProperty(document,'hidden',{configurable:true,value:false});
 try{for(const game of ['chain','gravity','rule'] as const){const view=render(<GameSession game={game} difficulty="easy" mode="practice" seed="clock" onResult={()=>{}} onClose={()=>{}}/>);const points=()=>Number(screen.getByTestId('live-score').textContent?.replace(/[^0-9]/g,''));const first=points();act(()=>vi.advanceTimersByTime(1000));expect(points()).toBeLessThan(first);view.unmount();}}finally{vi.useRealTimers();}
});

it('practice permits every deduction option while daily keeps its original budget',()=>{
 const rounds=generateRuleChallenge('practice-room','easy'),result=vi.fn();
 render(<GameSession game="rule" difficulty="easy" mode="practice" seed="practice-room" onResult={result} onClose={()=>{}}/>);
 for(const p of rounds){for(const wrong of p.options.filter(s=>sequenceKey(s)!==p.solution))fireEvent.click(sequenceButton(wrong));fireEvent.click(sequenceButton(p.options.find(s=>sequenceKey(s)===p.solution)!));}
 expect(result).toHaveBeenCalledOnce();expect(result.mock.calls[0][0]).toMatchObject({won:true,totalMoves:12});
});

it('opens a playable Chain Reaction match above the Brain Wars dashboard',async()=>{
 render(<App/>);
 fireEvent.click(screen.getByRole('button',{name:'Play duel'}));
 const duel=within(screen.getByRole('dialog',{name:'Chain Reaction'}));
 fireEvent.click(duel.getByRole('button',{name:/Pass & Play/}));
 for(const [column,side] of [[1,'empty'],[2,'empty'],[1,'Player 1']] as const){
  fireEvent.click(duel.getByRole('button',{name:new RegExp('^Row 1, column '+column+': '+side)}));
 }
 expect(await duel.findByText('Player 1 won')).toBeTruthy();
})
