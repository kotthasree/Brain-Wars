package com.brainwars;
import java.util.*;
import com.fasterxml.jackson.databind.*;
import static com.brainwars.Puzzles.*;

/** Protocol-2 generation with exact component/shortest-path quality checks. */
final class QualityPuzzles {
 private QualityPuzzles(){}
 record Node(int[] board,int parent,int move){}
 static List<String> solveChain(int[] board,int n){
  List<String> solution=new ArrayList<>();Set<Integer> remaining=new LinkedHashSet<>();for(int i=0;i<board.length;i++)if(board[i]>0)remaining.add(i);
  while(!remaining.isEmpty()){
   int first=remaining.iterator().next();remaining.remove(first);List<Integer> cells=new ArrayList<>();cells.add(first);
   for(int head=0;head<cells.size();head++)for(int next:neighbors(cells.get(head),n))if(remaining.remove(next))cells.add(next);
   Collections.sort(cells);if(cells.size()>8)throw new IllegalArgumentException("Cluster is too large");
   List<int[]> adjacency=new ArrayList<>();for(int cell:cells)adjacency.add(neighbors(cell,n).stream().mapToInt(cells::indexOf).filter(i->i>=0).toArray());
   List<Node> nodes=new ArrayList<>();int[] initial=cells.stream().mapToInt(i->board[i]).toArray();nodes.add(new Node(initial,-1,-1));Set<Integer> seen=new HashSet<>();seen.add(encode(initial,4));
   for(int head=0;head<nodes.size();head++){
    Node node=nodes.get(head);if(clear(node.board,0)){List<String> path=new ArrayList<>();for(int at=head;nodes.get(at).parent>=0;at=nodes.get(at).parent)path.add(Integer.toString(cells.get(nodes.get(at).move)));Collections.reverse(path);solution.addAll(path);break;}
    for(int i=0;i<cells.size();i++)if(node.board[i]>0){int[] next=node.board.clone();List<Integer> queue=new ArrayList<>();queue.add(i);for(int j=0;j<queue.size();j++){int index=queue.get(j);if(next[index]==0)continue;if(++next[index]==4){next[index]=0;for(int k:adjacency.get(index))if(next[k]>0)queue.add(k);}}if(seen.add(encode(next,4)))nodes.add(new Node(next,head,i));}
   }
  }return solution;
 }
 static int encode(int[] state,int base){int value=0;for(int v:state)value=value*base+v;return value;}
 static Puzzle chain(String seed,String difficulty){
  Puzzles.Random rng=new Puzzles.Random(seed+":chain:v2");int tier=tier(difficulty),n=5+tier,width=tier==2?3:2,count=2+tier;List<Integer> anchors=new ArrayList<>(List.of(0,n-width,(n-width)*n,(n-width)*n+n-width));shuffle(anchors,rng);int[] board=new int[n*n];int minimum=new int[]{2,3,4}[tier],maximum=new int[]{3,4,7}[tier];
  for(int anchor:anchors.subList(0,count)){
   int size=tier==2?5+(int)(rng.next()*2):3+(int)(rng.next()*2);List<Integer> local=new ArrayList<>();local.add((int)(rng.next()*width*width));
   while(local.size()<size){Set<Integer> frontier=new LinkedHashSet<>();for(int i:local)for(int v:neighbors(i,width))if(!local.contains(v))frontier.add(v);List<Integer> f=new ArrayList<>(frontier);local.add(f.get((int)(rng.next()*f.size())));}
   List<Integer> cells=local.stream().map(i->anchor+(i/width)*n+i%width).sorted().toList();boolean accepted=false;
   for(int attempt=0;attempt<48;attempt++){int[] candidate=new int[n*n];for(int i:cells)candidate[i]=1+(int)(rng.next()*3);int cost=solveChain(candidate,n).size();if(cost>=minimum&&cost<=maximum){for(int i:cells)board[i]=candidate[i];accepted=true;break;}}
   if(!accepted){for(int i:cells)board[i]=2;if(tier==0)board[cells.get(0)]=3;}
  }
  int turns=(int)(rng.next()*4);boolean mirror=rng.next()<.5;int[] transformed=new int[n*n];for(int i=0;i<board.length;i++)transformed[transform(i,n,turns,mirror)]=board[i];List<String> s=solveChain(transformed,n);if(s.size()<count*minimum)throw new IllegalStateException("Puzzle below quality floor");return new Puzzle("chain",n,transformed,new int[0],new int[0],s.size()+new int[]{3,2,1}[tier],s.size(),s,List.of(),List.of(),List.of());
 }
 record GravityNode(int[] board,int parent,String move,int depth){}
 static List<String> solveGravity(Puzzle p,int maxDepth){
  int base=p.n()*p.n()+1;List<GravityNode> nodes=new ArrayList<>();nodes.add(new GravityNode(p.board(),-1,"up",0));Set<Integer> seen=new HashSet<>();seen.add(gravityKey(p.board(),base));
  for(int head=0;head<nodes.size();head++){GravityNode node=nodes.get(head);if(clear(node.board,-1)){List<String>s=new ArrayList<>();for(int at=head;nodes.get(at).parent>=0;at=nodes.get(at).parent)s.add(nodes.get(at).move);Collections.reverse(s);return s;}if(node.depth>=maxDepth)continue;for(String move:DIRECTIONS){int[] next=gravityMove(p,node.board,move);if(seen.add(gravityKey(next,base)))nodes.add(new GravityNode(next,head,move,node.depth+1));}}
  return null;
 }
 static int gravityKey(int[] board,int base){int key=0;for(int v:board)key=key*base+v+1;return key;}
 static Puzzle gravity(String seed,String difficulty){
  Puzzles.Random rng=new Puzzles.Random(seed+":gravity:v2");int tier=tier(difficulty),n=4+tier,count=tier==0?2:3,min=new int[]{4,7,10}[tier],max=new int[]{7,11,15}[tier];
  for(int attempt=0;attempt<28;attempt++){List<Integer> cells=new ArrayList<>();for(int i=0;i<n*n;i++)cells.add(i);shuffle(cells,rng);Puzzle p=new Puzzle("gravity",n,cells.subList(0,count).stream().mapToInt(i->i).toArray(),cells.subList(count*2,count*2+new int[]{3,5,8}[tier]).stream().mapToInt(i->i).toArray(),cells.subList(count,count*2).stream().mapToInt(i->i).toArray(),0,0,List.of(),List.of(),List.of(),List.of());List<String>s=solveGravity(p,max);if(s!=null&&s.size()>=min)return new Puzzle("gravity",n,p.board(),p.walls(),p.targets(),s.size()+new int[]{3,2,1}[tier],s.size(),s,List.of(),List.of(),List.of());}
  return fallback(seed,difficulty);
 }
 static int transform(int i,int n,int turns,boolean mirror){int row=i/n,col=i%n;if(mirror)col=n-1-col;for(int t=0;t<turns;t++){int old=row;row=col;col=n-1-old;}return row*n+col;}
 static Puzzle fallback(String seed,String difficulty){try{
  JsonNode bank=new ObjectMapper().readTree(QualityPuzzles.class.getResourceAsStream("/gravity-bank-v2.json")).get(difficulty);Puzzles.Random rng=new Puzzles.Random(seed+":gravity:certified:v2");JsonNode p=bank.get((int)(rng.next()*bank.size()));int n=p.get("n").asInt(),turns=(int)(rng.next()*4);boolean mirror=rng.next()<.5;ObjectMapper json=new ObjectMapper();int[] balls=json.convertValue(p.get("balls"),int[].class),targets=json.convertValue(p.get("targets"),int[].class),walls=json.convertValue(p.get("walls"),int[].class);List<Integer> order=new ArrayList<>();for(int i=0;i<balls.length;i++)order.add(i);shuffle(order,rng);int[] b=order.stream().mapToInt(i->transform(balls[i],n,turns,mirror)).toArray(),t=order.stream().mapToInt(i->transform(targets[i],n,turns,mirror)).toArray(),w=Arrays.stream(walls).map(i->transform(i,n,turns,mirror)).toArray();List<String>s=new ArrayList<>();for(JsonNode move:p.get("solution")){String d=move.asText();if(mirror){if(d.equals("left"))d="right";else if(d.equals("right"))d="left";}s.add(DIRECTIONS.get((DIRECTIONS.indexOf(d)+turns)%4));}return new Puzzle("gravity",n,b,w,t,p.get("limit").asInt(),s.size(),s,List.of(),List.of(),List.of());
 }catch(Exception e){throw new IllegalStateException("Missing certified puzzle bank",e);}}
}
