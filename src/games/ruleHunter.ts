import {random,type Difficulty} from './engine';
export type Sequence = number[];
export const colorNames = ['red','blue','green','yellow'];
export interface SequenceRule {id:string;test:(sequence:Sequence)=>boolean}
export function ruleOptions(d:Difficulty,version:1|2=2):SequenceRule[]{
 const basic:SequenceRule[]=[
  {id:'matching-ends',test:s=>s[0]===s[s.length-1]&&s[1]!==s[0]},
  {id:'matching-start',test:s=>s[0]===s[1]&&s[0]!==s[s.length-1]},
  {id:'matching-finish',test:s=>s[s.length-2]===s[s.length-1]&&s[0]!==s[s.length-1]},
  {id:'all-different',test:s=>new Set(s).size===s.length},
  {id:'all-same',test:s=>new Set(s).size===1},
  {id:'two-colors',test:s=>new Set(s).size===2},
 ];
 if(d==='easy')return basic;
 const advanced:SequenceRule[]=[
  {id:'alternating',test:s=>s[0]!==s[1]&&s.every((v,i)=>v===s[i%2])},
  {id:'palindrome',test:s=>new Set(s).size>1&&s.every((v,i)=>v===s[s.length-1-i])},
  {id:'pairs',test:s=>s[0]!==s[2]&&s.every((v,i)=>v===s[Math.floor(i/2)*2])},
  {id:'one-pair',test:s=>new Set(s).size===s.length-1},
  {id:'unique-middle',test:s=>s.filter(v=>v===s[Math.floor(s.length/2)]).length===1},
 ];
 if(version===2&&d==='hard')return advanced;
 return [...basic.filter(r=>r.id!=='all-different'&&(version===1||r.id!=='all-same')),...advanced];
}
export function sequenceKey(s:Sequence){return s.join('-');}
export function describeSequence(s:Sequence){return s.map(c=>colorNames[c]).join(', ');}
export function generateRule(seed:string,d:Difficulty,version:1|2=2,lengthOverride?:number){
 const rng=random(seed+':sequences:v2'),length=lengthOverride??(d==='easy'?3:d==='medium'?4:5);
 const patterns:Sequence[]=Array.from({length:4**length},(_,i)=>Array.from({length},(_,j)=>Math.floor(i/4**j)%4));
 const shuffle=<T,>(items:T[])=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const candidates=ruleOptions(d,version),rule=candidates[Math.floor(rng()*candidates.length)],pool=shuffle(patterns);
 const examples:Sequence[]=[];
 for(const accepted of [true,false])examples.push(...pool.filter(p=>rule.test(p)===accepted).slice(0,2));
 // Every alternative in the generator's rule family must be contradicted by evidence.
 for(const alternative of candidates){if(alternative.id!==rule.id&&!examples.some(p=>alternative.test(p)!==rule.test(p))){const p=pool.find(p=>alternative.test(p)!==rule.test(p));if(p)examples.push(p);}}
 const unseen=pool.filter(p=>!examples.includes(p));
 const correct=unseen.find(p=>rule.test(p));
 if(!correct)throw new Error('Rule requires an unseen accepted sequence');
 const options=shuffle([correct,...unseen.filter(p=>!rule.test(p)).slice(0,3)]);
 const solution=sequenceKey(correct);
 const hint=pool.find(p=>rule.test(p)&&!examples.includes(p)&&!options.includes(p))??examples.find(p=>rule.test(p))!;
 return {rule,candidates,examples,options,solution,hint,limit:d==='easy'?3:2};
}

// A challenge is a ladder of independent deductions; old links retain their single round.
export function generateRuleChallenge(seed:string,d:Difficulty,version:1|2|3=3){
 if(version<3)return [generateRule(seed,d,version as 1|2)];
 const stages:Difficulty[]=d==='easy'?['easy','medium','hard']:d==='medium'?['easy','medium','hard','hard']:['medium','hard','hard','hard','hard'];
 const used=new Set<string>();
 return stages.map((stage,index)=>{
  for(let attempt=0;attempt<100;attempt++){
   const round=generateRule(`${seed}:round:${index}:${attempt}`,stage,2,Math.min(5,(d==='hard'?4:3)+index));
   if(used.has(round.rule.id))continue;
   used.add(round.rule.id);
   return {...round,stage,limit:stage==='easy'?3:2};
  }
  throw new Error('Unable to generate distinct rules');
 });
}
export function deductionHint(round:ReturnType<typeof generateRule>,step:number){
 // Direct attention to evidence, without identifying a rule or selecting an option.
 const focus:Record<string,string>={
  'matching-ends':'Compare the first and last positions in both accepted and rejected examples.',
  'matching-start':'Look at the first two positions. Test your idea against a rejected example.',
  'matching-finish':'Compare the final two positions, then check the beginning.',
  'all-different':'Count distinct colors rather than focusing on the names of the colors.',
  'all-same':'Count how many distinct colors occur in each example.',
  'two-colors':'Group examples by their number of distinct colors. Order may be a distraction.',
  alternating:'Compare positions two places apart. Check whether the same structure continues.',
  palindrome:'Read an accepted example from both ends toward the center.',
  pairs:'Group neighboring positions into blocks of two, starting at the left.',
  'one-pair':'Count how often each color appears; compare repeated colors with unique colors.',
  'unique-middle':'Locate the middle position and count other occurrences of its color.',
 };
 return step%2===1?'Form a hypothesis from the accepted examples, then try to disprove it using a rejected example. Color names are interchangeable.':focus[round.rule.id];
}
