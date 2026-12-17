package com.brainwars;
import java.util.*;
import java.util.function.Predicate;

/** Protocol v1: preserve JS 32-bit arithmetic and traversal order for seed parity. */
public final class Puzzles {
 private Puzzles(){}
 static final List<String> DIRECTIONS=List.of("up","right","down","left");
 static int tier(String d){return switch(d){case "easy"->0;case "medium"->1;case "hard"->2;default->throw new IllegalArgumentException("Invalid difficulty");};}
 static final class Random {int h=0x811c9dc5;Random(String seed){for(int i=0;i<seed.length();i++)h=(h^seed.charAt(i))*16777619;}double next(){h+=0x6D2B79F5;int t=h;t=(t^(t>>>15))*(t|1);t^=t+(t^(t>>>7))*(t|61);return Integer.toUnsignedLong(t^(t>>>14))/4294967296.0;}}
 public record Puzzle(String game,int n,int[] board,int[] walls,int[] targets,int limit,int optimal,List<String> solution,List<int[]> examples,List<Boolean> accepted,List<String> options){}
 static String key(int[] a){StringJoiner j=new StringJoiner(",");for(int x:a)j.add(Integer.toString(x));return j.toString();}
 static String sequence(int[] a){return key(a).replace(',','-');}
 static boolean clear(int[] b,int value){return Arrays.stream(b).allMatch(v->v==value);}
 static List<Integer> neighbors(int i,int n){List<Integer> out=new ArrayList<>();if(i%n>0)out.add(i-1);if(i%n<n-1)out.add(i+1);if(i>=n)out.add(i-n);if(i<n*(n-1))out.add(i+n);return out;}
 static int[] chainMove(int[] board,int n,int index){int[] b=board.clone();if(index<0||index>=b.length||b[index]==0)throw new IllegalArgumentException("Select an occupied tile");Deque<Integer> q=new ArrayDeque<>();q.add(index);while(!q.isEmpty()){int i=q.remove();if(b[i]==0)continue;if(++b[i]>=4){b[i]=0;for(int j:neighbors(i,n))if(b[j]>0)q.add(j);}}return b;}
 static List<String> chainSearch(int[] board,int n,int depth,Set<String> seen){if(clear(board,0))return List.of();if(depth==0||seen.size()>30000)return null;String k=key(board)+":"+depth;if(!seen.add(k))return null;for(int i=0;i<board.length;i++)if(board[i]>0){List<String> next=chainSearch(chainMove(board,n,i),n,depth-1,seen);if(next!=null){List<String> s=new ArrayList<>();s.add(Integer.toString(i));s.addAll(next);return s;}}return null;}
 static Puzzle chain(String seed,String difficulty){Random r=new Random(seed);int tier=tier(difficulty),n=3+tier;int[] board=new int[n*n];for(int i=0;i<board.length;i++)board[i]=r.next()<.25?0:3;board[0]=3;for(int j=0;j<=tier;j++){int i=(int)(r.next()*board.length);if(board[i]>0)board[i]=2;}List<String> solution=chainSearch(board,n,6,new HashSet<>());if(solution==null||solution.isEmpty()){Arrays.fill(board,3);solution=List.of("0");}return new Puzzle("chain",n,board,new int[0],new int[0],solution.size()+2-tier,solution.size(),solution,List.of(),List.of(),List.of());}
 static boolean contains(int[] values,int target){return Arrays.stream(values).anyMatch(v->v==target);}
 static int[] gravityMove(Puzzle p,int[] balls,String direction){if(direction==null||!DIRECTIONS.contains(direction))throw new IllegalArgumentException("Invalid direction");int[] b=balls.clone();int n=p.n;List<Integer> order=new ArrayList<>();for(int i=0;i<b.length;i++)if(b[i]>=0)order.add(i);order.sort((a,c)->switch(direction){case "up"->Integer.compare(b[a],b[c]);case "down"->Integer.compare(b[c],b[a]);case "left"->Integer.compare(b[a]%n,b[c]%n);default->Integer.compare(b[c]%n,b[a]%n);});for(int i:order){while(b[i]>=0){int pos=b[i],next=pos+switch(direction){case "up"->-n;case "down"->n;case "left"->-1;default->1;};if(next<0||next>=n*n||((direction.equals("left")||direction.equals("right"))&&pos/n!=next/n)||contains(p.walls,next)||contains(b,next))break;b[i]=next;if(next==p.targets[i]){b[i]=-1;break;}}}return b;}
 record Search(int[] board,List<String> path){}
 static List<String> solveGravity(Puzzle p){List<Search> q=new ArrayList<>();q.add(new Search(p.board,List.of()));Set<String> seen=new HashSet<>();seen.add(key(p.board));for(int j=0;j<q.size()&&j<20000;j++){Search current=q.get(j);if(clear(current.board,-1))return current.path;if(current.path.size()>=10)continue;for(String d:DIRECTIONS){int[] next=gravityMove(p,current.board,d);if(seen.add(key(next))){List<String> path=new ArrayList<>(current.path);path.add(d);q.add(new Search(next,path));}}}return null;}
 static <T> void shuffle(List<T> a,Random r){for(int i=a.size()-1;i>0;i--){int j=(int)(r.next()*(i+1));Collections.swap(a,i,j);}}
 static Puzzle gravity(String seed,String difficulty){Random r=new Random(seed);int tier=tier(difficulty),n=4+tier,count=tier==2?3:2;for(int attempt=0;attempt<100;attempt++){List<Integer> cells=new ArrayList<>();for(int i=0;i<n*n;i++)cells.add(i);shuffle(cells,r);int[] balls=cells.subList(0,count).stream().mapToInt(i->i).toArray(),targets=cells.subList(count,2*count).stream().mapToInt(i->i).toArray(),walls=cells.subList(2*count,2*count+n-2).stream().mapToInt(i->i).toArray();Puzzle p=new Puzzle("gravity",n,balls,walls,targets,0,0,List.of(),List.of(),List.of(),List.of());List<String> s=solveGravity(p);if(s!=null&&s.size()>=2+tier)return new Puzzle("gravity",n,balls,walls,targets,s.size()+5-tier,s.size(),s,List.of(),List.of(),List.of());}Puzzle p=new Puzzle("gravity",n,new int[]{n+1,n+2},new int[0],new int[]{0,n-1},0,0,List.of(),List.of(),List.of(),List.of());List<String> s=solveGravity(p);return new Puzzle("gravity",n,p.board,p.walls,p.targets,s.size()+5,s.size(),s,List.of(),List.of(),List.of());}
 static long distinct(int[] a){return Arrays.stream(a).distinct().count();}
 static List<Predicate<int[]>> rules(String d){List<Predicate<int[]>> all=new ArrayList<>();all.add(s->s[0]==s[s.length-1]&&s[1]!=s[0]);all.add(s->s[0]==s[1]&&s[0]!=s[s.length-1]);all.add(s->s[s.length-2]==s[s.length-1]&&s[0]!=s[s.length-1]);if(d.equals("easy"))all.add(s->distinct(s)==s.length);all.add(s->distinct(s)==1);all.add(s->distinct(s)==2);if(!d.equals("easy")){all.add(s->{if(s[0]==s[1])return false;for(int i=0;i<s.length;i++)if(s[i]!=s[i%2])return false;return true;});all.add(s->{if(distinct(s)<=1)return false;for(int i=0;i<s.length;i++)if(s[i]!=s[s.length-1-i])return false;return true;});all.add(s->{if(s[0]==s[2])return false;for(int i=0;i<s.length;i++)if(s[i]!=s[i/2*2])return false;return true;});all.add(s->distinct(s)==s.length-1);all.add(s->Arrays.stream(s).filter(v->v==s[s.length/2]).count()==1);}return all;}
 static Puzzle rule(String seed,String difficulty){return rule(seed,difficulty,1);}
 static Puzzle rule(String seed,String difficulty,int version){return rule(seed,difficulty,version,3+tier(difficulty));}
 static Puzzle rule(String seed,String difficulty,int version,int n){Random r=new Random(seed+":sequences:v2");List<int[]> pool=new ArrayList<>();for(int i=0;i<(int)Math.pow(4,n);i++){int[] a=new int[n];for(int j=0;j<n;j++)a[j]=i/(int)Math.pow(4,j)%4;pool.add(a);}List<Predicate<int[]>> candidates=new ArrayList<>(rules(difficulty));if(version==2&&!difficulty.equals("easy")){if(difficulty.equals("hard"))candidates=new ArrayList<>(candidates.subList(candidates.size()-5,candidates.size()));else candidates.remove(3);}Predicate<int[]> rule=candidates.get((int)(r.next()*candidates.size()));shuffle(pool,r);List<int[]> examples=new ArrayList<>();for(boolean accepted:List.of(true,false))examples.addAll(pool.stream().filter(p->rule.test(p)==accepted).limit(2).toList());for(Predicate<int[]> other:candidates)if(other!=rule&&examples.stream().noneMatch(p->other.test(p)!=rule.test(p)))pool.stream().filter(p->other.test(p)!=rule.test(p)).findFirst().ifPresent(examples::add);List<int[]> unseen=pool.stream().filter(p->!examples.contains(p)).toList();int[] correct=unseen.stream().filter(rule).findFirst().orElseThrow();List<int[]> options=new ArrayList<>();options.add(correct);options.addAll(unseen.stream().filter(rule.negate()).limit(3).toList());shuffle(options,r);return new Puzzle("rule",n,new int[0],new int[0],new int[0],difficulty.equals("easy")?3:2,1,List.of(sequence(correct)),examples,examples.stream().map(rule::test).toList(),options.stream().map(Puzzles::sequence).toList());}
 public static Puzzle generate(String game,String seed,String difficulty){tier(difficulty);return switch(game){case "chain"->chain(seed,difficulty);case "gravity"->gravity(seed,difficulty);case "rule"->rule(seed,difficulty);default->throw new IllegalArgumentException("Invalid game");};}
 public static Puzzle generate(String game,String seed,String difficulty,int version){
  if(version==1)return generate(game,seed,difficulty);
  if(version!=2&&version!=3)throw new IllegalArgumentException("Unsupported puzzle version");
  return switch(game){case "chain"->QualityPuzzles.chain(seed,difficulty);case "gravity"->QualityPuzzles.gravity(seed,difficulty);case "rule"->version==3?ruleChallenge(seed,difficulty):rule(seed,difficulty,2);default->throw new IllegalArgumentException("Invalid game");};
 }
 public record Action(String type,String value){}
 public record Outcome(boolean won,int moves,int totalMoves,int hints,int optimalMoves){}
 public static Outcome replay(Puzzle p,List<Action> actions){if(p.game.equals("rule")&&p.optimal>1)return replayRounds(p,actions);if(actions==null||actions.size()>1000)throw new IllegalArgumentException("At most 1000 actions allowed");List<int[]> history=new ArrayList<>();history.add(p.board.clone());List<String> guesses=new ArrayList<>();int total=0,hints=0;boolean won=false;int moves=0;
  for(Action action:actions){if(won||moves>=p.limit)throw new IllegalArgumentException("Actions after game ended");if(action==null||action.type==null)throw new IllegalArgumentException("Invalid action");switch(action.type){case "hint"->hints++;case "undo"->{if(p.game.equals("rule")){if(guesses.isEmpty())throw new IllegalArgumentException("Nothing to undo");guesses.remove(guesses.size()-1);}else{if(history.size()==1)throw new IllegalArgumentException("Nothing to undo");history.remove(history.size()-1);}}case "move"->{int[] board=history.get(history.size()-1);int[] next;if(p.game.equals("chain")){try{next=chainMove(board,p.n,Integer.parseInt(action.value));}catch(NumberFormatException e){throw new IllegalArgumentException("Invalid cell");}}else if(p.game.equals("gravity"))next=gravityMove(p,board,action.value);else throw new IllegalArgumentException("Use guess actions");if(Arrays.equals(board,next))throw new IllegalArgumentException("Move has no effect");history.add(next);total++;}case "guess"->{if(!p.game.equals("rule")||!p.options.contains(action.value)||guesses.contains(action.value))throw new IllegalArgumentException("Invalid guess");guesses.add(action.value);total++;}default->throw new IllegalArgumentException("Invalid action type");}
   moves=p.game.equals("rule")?guesses.size():history.size()-1;won=p.game.equals("rule")?guesses.contains(p.solution.get(0)):clear(history.get(history.size()-1),p.game.equals("chain")?0:-1);
  }if(!won&&moves<p.limit)throw new IllegalArgumentException("Puzzle is not finished");return new Outcome(won,moves,total,hints,p.optimal);
 }

 static Puzzle ruleChallenge(String seed,String difficulty){
  List<String> stages=switch(difficulty){case "easy"->List.of("easy","medium","hard");case "medium"->List.of("easy","medium","hard","hard");case "hard"->List.of("medium","hard","hard","hard","hard");default->throw new IllegalArgumentException("Invalid difficulty");};
  Set<Integer> used=new HashSet<>();List<String> solutions=new ArrayList<>(),options=new ArrayList<>();int[] limits=new int[stages.size()];
  for(int i=0;i<stages.size();i++)for(int attempt=0;attempt<100;attempt++){
   String roundSeed=seed+":round:"+i+":"+attempt,stage=stages.get(i);Random r=new Random(roundSeed+":sequences:v2");int count=stage.equals("easy")?6:stage.equals("medium")?9:5;
   int selected=(int)(r.next()*count),identity=stage.equals("hard")?selected+6:stage.equals("medium")?(selected>=4?selected+2:selected==3?5:selected):selected;
   if(!used.add(identity))continue;
   Puzzle round=rule(roundSeed,stage,2,Math.min(5,(difficulty.equals("hard")?4:3)+i));solutions.add(round.solution.get(0));options.addAll(round.options);limits[i]=round.limit;break;
  }
  if(solutions.size()!=stages.size())throw new IllegalStateException("Cannot generate distinct rules");
  return new Puzzle("rule",0,limits,new int[0],new int[0],Arrays.stream(limits).sum(),stages.size(),solutions,List.of(),List.of(),options);
 }
 static Outcome replayRounds(Puzzle p,List<Action> actions){
  if(actions==null||actions.size()>1000)throw new IllegalArgumentException("At most 1000 actions allowed");
  int round=0,total=0,hints=0,completed=0;List<String> guesses=new ArrayList<>();boolean lost=false;
  for(Action action:actions){
   if(round==p.optimal||lost)throw new IllegalArgumentException("Actions after game ended");
   if(action==null||action.type==null)throw new IllegalArgumentException("Invalid action");
   switch(action.type){
    case "hint"->hints++;
    case "undo"->{if(guesses.isEmpty())throw new IllegalArgumentException("Nothing to undo");guesses.remove(guesses.size()-1);}
    case "guess"->{if(!p.options.subList(round*4,round*4+4).contains(action.value)||guesses.contains(action.value))throw new IllegalArgumentException("Invalid guess");guesses.add(action.value);total++;
     if(action.value.equals(p.solution.get(round))){completed+=guesses.size();guesses.clear();round++;}else if(guesses.size()>=p.board[round])lost=true;
    }
    default->throw new IllegalArgumentException("Invalid action type");
   }
  }
  if(round<p.optimal&&!lost)throw new IllegalArgumentException("Puzzle is not finished");
  return new Outcome(round==p.optimal,completed+guesses.size(),total,hints,p.optimal);
 }

 static String fingerprint(String game,String difficulty,String seed,int version){
  Puzzle p=generate(game,seed,difficulty,version);int[] walls=p.walls.clone();Arrays.sort(walls);
  return p.n+":"+key(p.board)+":"+key(walls)+":"+key(p.targets)+":"+(game.equals("rule")?p.options.toString():"");
 }
 public static int score(String game,String difficulty,Outcome o,int seconds,int version){
  if(version<3)return score(game,difficulty,o,seconds);
  if(!o.won)return 0;int tier=tier(difficulty);int[] times=game.equals("gravity")?new int[]{90,180,300}:new int[]{60,120,180};
  double efficiency=Math.min(1,Math.max(1,o.optimalMoves)/(double)Math.max(1,o.totalMoves));double speed=1/(1+Math.max(0,seconds)/(double)times[tier]);
  long quality=Math.round(1000*Math.pow(efficiency,1.5)*(.75+.25*speed)/(1+.12*o.hints));
  return (int)Math.round(quality*new double[]{1,1.25,1.5}[tier]);
 }
 public static int score(String game,String difficulty,Outcome o,int seconds){if(!o.won)return 0;int tier=tier(difficulty);int[] times=game.equals("gravity")?new int[]{90,180,300}:new int[]{60,120,180};double attempts=Math.max(1,o.totalMoves);long quality=Math.round(400+200*(game.equals("rule")?1/attempts:1)+200*Math.min(1,o.optimalMoves/attempts)+150*Math.min(1,times[tier]/(double)Math.max(1,seconds))+50/(1.0+o.hints));return (int)Math.round(quality*new double[]{1,1.25,1.5}[tier]);}
}
