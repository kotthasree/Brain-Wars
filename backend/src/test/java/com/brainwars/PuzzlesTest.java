package com.brainwars;
import com.fasterxml.jackson.databind.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
class PuzzlesTest {
 @Test void typescriptParityAndReplay() throws Exception{JsonNode fixtures=new ObjectMapper().readTree(getClass().getResourceAsStream("/puzzle-parity.json"));for(JsonNode f:fixtures){String game=f.get("game").asText(),difficulty=f.get("difficulty").asText();Puzzles.Puzzle p=Puzzles.generate(game,f.get("seed").asText(),difficulty);assertThat(p.limit()).isEqualTo(f.get("limit").asInt());assertThat(p.solution()).isEqualTo(new ObjectMapper().convertValue(f.get("solution"),new com.fasterxml.jackson.core.type.TypeReference<List<String>>(){}));if(game.equals("rule")){assertThat(new ObjectMapper().<JsonNode>valueToTree(p.examples())).isEqualTo(f.get("examples"));assertThat(new ObjectMapper().<JsonNode>valueToTree(p.accepted())).isEqualTo(f.get("accepted"));assertThat(new ObjectMapper().<JsonNode>valueToTree(p.options())).isEqualTo(f.get("options"));}else{assertThat(new ObjectMapper().<JsonNode>valueToTree(p.board())).isEqualTo(f.get("board"));assertThat(new ObjectMapper().<JsonNode>valueToTree(p.walls())).isEqualTo(f.get("walls"));assertThat(new ObjectMapper().<JsonNode>valueToTree(p.targets())).isEqualTo(f.get("targets"));}List<Puzzles.Action> actions=new ArrayList<>();actions.add(new Puzzles.Action("hint",null));for(String value:p.solution())actions.add(new Puzzles.Action(game.equals("rule")?"guess":"move",value));Puzzles.Outcome outcome=Puzzles.replay(p,actions);assertThat(outcome.won()).isTrue();assertThat(Puzzles.score(game,difficulty,outcome,200)).isEqualTo(f.get("points").asInt());}}
 @Test void qualityProtocolParityAndReplay() throws Exception{JsonNode fixtures=new ObjectMapper().readTree(getClass().getResourceAsStream("/puzzle-quality-parity.json"));for(JsonNode f:fixtures){String game=f.get("game").asText(),difficulty=f.get("difficulty").asText();Puzzles.Puzzle p=f.has("kind")?QualityPuzzles.fallback(f.get("seed").asText(),difficulty):Puzzles.generate(game,f.get("seed").asText(),difficulty,2);assertThat(p.limit()).isEqualTo(f.get("limit").asInt());assertThat(p.solution()).isEqualTo(new ObjectMapper().convertValue(f.get("solution"),new com.fasterxml.jackson.core.type.TypeReference<List<String>>(){}));if(game.equals("rule")){assertThat(new ObjectMapper().<JsonNode>valueToTree(p.examples())).isEqualTo(f.get("examples"));assertThat(new ObjectMapper().<JsonNode>valueToTree(p.accepted())).isEqualTo(f.get("accepted"));assertThat(new ObjectMapper().<JsonNode>valueToTree(p.options())).isEqualTo(f.get("options"));}else{assertThat(new ObjectMapper().<JsonNode>valueToTree(p.board())).isEqualTo(f.get("board"));assertThat(new ObjectMapper().<JsonNode>valueToTree(p.walls())).isEqualTo(f.get("walls"));assertThat(new ObjectMapper().<JsonNode>valueToTree(p.targets())).isEqualTo(f.get("targets"));}List<Puzzles.Action> actions=new ArrayList<>();actions.add(new Puzzles.Action("hint",null));for(String value:p.solution())actions.add(new Puzzles.Action(game.equals("rule")?"guess":"move",value));Puzzles.Outcome outcome=Puzzles.replay(p,actions);assertThat(outcome.won()).isTrue();assertThat(Puzzles.score(game,difficulty,outcome,200)).isEqualTo(f.get("points").asInt());}}
 @Test void rejectsIncompleteAndForgedMoves(){Puzzles.Puzzle p=Puzzles.generate("chain","proof","easy");assertThatThrownBy(()->Puzzles.replay(p,List.of())).isInstanceOf(IllegalArgumentException.class);assertThatThrownBy(()->Puzzles.replay(p,List.of(new Puzzles.Action("move","999")))).isInstanceOf(IllegalArgumentException.class);assertThatThrownBy(()->Puzzles.replay(p,List.of(new Puzzles.Action("score","1500")))).isInstanceOf(IllegalArgumentException.class);}
 @Test void undoDoesNotEraseMoveCost(){Puzzles.Puzzle p=Puzzles.generate("chain","parity-0","hard");List<Puzzles.Action>a=new ArrayList<>();a.add(new Puzzles.Action("move",p.solution().get(0)));assertThat(p.solution().size()).isGreaterThan(1);a.add(new Puzzles.Action("undo",null));for(String move:p.solution())a.add(new Puzzles.Action("move",move));assertThat(Puzzles.replay(p,a).totalMoves()).isEqualTo(p.solution().size()+1);}
 @Test void rejectsActionsAfterWinning(){Puzzles.Puzzle p=Puzzles.generate("rule","proof","easy");assertThatThrownBy(()->Puzzles.replay(p,List.of(new Puzzles.Action("guess",p.solution().get(0)),new Puzzles.Action("hint",null)))).isInstanceOf(IllegalArgumentException.class);}

 @Test void progressiveRoundsAndScoresMatchTypescript() throws Exception{
  ObjectMapper mapper=new ObjectMapper();JsonNode data=mapper.readTree(getClass().getResourceAsStream("/puzzle-progressive-parity.json"));
  for(JsonNode f:data.get("fixtures")){
   Puzzles.Puzzle p=Puzzles.generate("rule",f.get("seed").asText(),f.get("difficulty").asText(),3);
   assertThat(mapper.<JsonNode>valueToTree(p.board())).isEqualTo(f.get("limits"));
   assertThat(mapper.<JsonNode>valueToTree(p.solution())).isEqualTo(f.get("solution"));
   assertThat(mapper.<JsonNode>valueToTree(p.options())).isEqualTo(f.get("options"));
   List<Puzzles.Action> actions=new ArrayList<>();for(String answer:p.solution())actions.add(new Puzzles.Action("guess",answer));
   Puzzles.Outcome o=Puzzles.replay(p,actions);assertThat(o.won()).isTrue();assertThat(o.totalMoves()).isEqualTo(p.optimal());
   actions.add(new Puzzles.Action("hint",null));assertThatThrownBy(()->Puzzles.replay(p,actions)).isInstanceOf(IllegalArgumentException.class);
  }
  for(JsonNode f:data.get("scores")){
   Puzzles.Outcome o=new Puzzles.Outcome(true,f.get("moves").asInt(),f.get("totalMoves").asInt(),f.get("hints").asInt(),f.get("optimalMoves").asInt());
   assertThat(Puzzles.score(f.get("game").asText(),f.get("difficulty").asText(),o,f.get("seconds").asInt(),3)).isEqualTo(f.get("points").asInt());
  }
 }
 @Test void roundBudgetsUndoAndLossAreValidated(){
  Puzzles.Puzzle p=Puzzles.generate("rule","round-budget","medium",3);List<Puzzles.Action> a=new ArrayList<>();
  String wrong=p.options().subList(0,4).stream().filter(v->!v.equals(p.solution().get(0))).findFirst().orElseThrow();
  a.add(new Puzzles.Action("guess",wrong));a.add(new Puzzles.Action("undo",null));a.add(new Puzzles.Action("guess",p.solution().get(0)));
  List<Puzzles.Action> crossRoundUndo=new ArrayList<>(a);crossRoundUndo.add(new Puzzles.Action("undo",null));
  assertThatThrownBy(()->Puzzles.replay(p,crossRoundUndo)).isInstanceOf(IllegalArgumentException.class);
  for(String v:p.options().subList(4,8).stream().filter(v->!v.equals(p.solution().get(1))).limit(p.board()[1]).toList())a.add(new Puzzles.Action("guess",v));
  Puzzles.Outcome o=Puzzles.replay(p,a);assertThat(o.won()).isFalse();assertThat(o.totalMoves()).isEqualTo(4);assertThat(o.moves()).isEqualTo(3);
  assertThat(Puzzles.score("rule","medium",o,30,3)).isZero();
 }
}
