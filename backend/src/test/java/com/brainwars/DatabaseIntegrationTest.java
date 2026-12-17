package com.brainwars;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.assertj.core.api.Assertions.*;
@SpringBootTest
@EnabledIfEnvironmentVariable(named="RUN_DATABASE_TESTS",matches="true")
class DatabaseIntegrationTest {
 @Autowired GameService games;@Autowired Leaderboard leaderboard;@Autowired JdbcTemplate db;
 @Test void sessionsPersistenceIdempotencyDailyCreditsAndOwnership(){String sub="integration-"+UUID.randomUUID();var request=new GameService.Start("chain","easy","daily","UTC",null);var first=games.start(sub,request);var p=Puzzles.generate("chain",(String)first.get("seed"),"easy",((Number)first.get("version")).intValue());var actions=p.solution().stream().map(v->new Puzzles.Action("move",v)).toList();UUID id=(UUID)first.get("id");var result=games.finish(sub,id,actions);assertThat(result.get("won")).isEqualTo(true);assertThat(games.finish(sub,id,actions)).isEqualTo(result);assertThat(games.results(sub)).hasSize(1);var second=games.start(sub,request);games.finish(sub,(UUID)second.get("id"),actions);assertThat(db.queryForObject("SELECT count(*) FROM results WHERE subject=? AND daily_credit>0",Integer.class,sub)).isEqualTo(1);assertThatThrownBy(()->games.finish("another-user",id,actions)).isInstanceOf(org.springframework.web.server.ResponseStatusException.class);assertThat(games.results("another-user")).isEmpty();assertThat(leaderboard.standings()).isNotEmpty();}
 @Test void battlesClaimOnlyOneOpponentAndSharePersistedResults(){String host="host-"+UUID.randomUUID(),friend="friend-"+UUID.randomUUID();UUID battle=(UUID)games.createBattle(host,"rule","easy").get("id");var hostStart=games.start(host,new GameService.Start(null,null,null,"UTC",battle));var guestStart=games.start(friend,new GameService.Start(null,null,null,"UTC",battle));assertThat(hostStart.get("seed")).isEqualTo(guestStart.get("seed"));assertThatThrownBy(()->games.start("stranger-"+UUID.randomUUID(),new GameService.Start(null,null,null,"UTC",battle))).isInstanceOf(org.springframework.web.server.ResponseStatusException.class);Puzzles.Puzzle p=Puzzles.generate("rule",(String)hostStart.get("seed"),"easy",((Number)hostStart.get("version")).intValue());var proof=p.solution().stream().map(v->new Puzzles.Action("guess",v)).toList();games.finish(host,(UUID)hostStart.get("id"),proof);games.finish(friend,(UUID)guestStart.get("id"),proof);assertThat((List<?>)games.battle(host,battle).get("entries")).hasSize(2);assertThat(games.results(host)).isEmpty();assertThat(games.battles(friend)).hasSize(1);}
 @Test void retriesKeepTheBoardAndVersionButUseANewOwnedLease(){String sub="retry-"+UUID.randomUUID();var first=games.start(sub,new GameService.Start("gravity","medium","practice","UTC",null));UUID id=(UUID)first.get("id");var retried=games.retry(sub,id);assertThat(retried.get("id")).isNotEqualTo(id);assertThat(retried.get("seed")).isEqualTo(first.get("seed"));assertThat(retried.get("version")).isEqualTo(3);assertThatThrownBy(()->games.retry("not-owner",id)).isInstanceOf(org.springframework.web.server.ResponseStatusException.class);db.update("UPDATE game_sessions SET started_at=now()-interval '2 days' WHERE id=?",id);assertThatThrownBy(()->games.retry(sub,id)).isInstanceOf(org.springframework.web.server.ResponseStatusException.class);}
 @Test void existingVersionOneBattlesKeepTheirOriginalRules(){String host="legacy-"+UUID.randomUUID();UUID battle=(UUID)games.createBattle(host,"chain","easy").get("id");db.update("UPDATE battles SET protocol_version=1 WHERE id=?",battle);var session=games.start(host,new GameService.Start(null,null,null,"UTC",battle));assertThat(session.get("version")).isEqualTo(1);var puzzle=Puzzles.generate("chain",(String)session.get("seed"),"easy",1);var result=games.finish(host,(UUID)session.get("id"),puzzle.solution().stream().map(v->new Puzzles.Action("move",v)).toList());assertThat(result.get("puzzleVersion")).isEqualTo(1);assertThat(result.get("won")).isEqualTo(true);}


 @Test void practiceSessionsAvoidRecentLayoutsAndUseNewScoring(){
  String sub="fresh-"+UUID.randomUUID();Set<String> seen=new HashSet<>();
  for(int i=0;i<5;i++){
   var session=games.start(sub,new GameService.Start("rule","medium","practice","UTC",null));assertThat(session.get("version")).isEqualTo(3);
   String seed=(String)session.get("seed");assertThat(seen.add(Puzzles.fingerprint("rule","medium",seed,3))).isTrue();
   var p=Puzzles.generate("rule",seed,"medium",3);var actions=new ArrayList<Puzzles.Action>();
   String wrong=p.options().subList(0,4).stream().filter(v->!v.equals(p.solution().get(0))).findFirst().orElseThrow();actions.add(new Puzzles.Action("guess",wrong));
   for(String answer:p.solution())actions.add(new Puzzles.Action("guess",answer));
   var result=games.finish(sub,(UUID)session.get("id"),actions);assertThat(result.get("won")).isEqualTo(true);assertThat(result.get("optimalMoves")).isEqualTo(4);assertThat(result.get("totalMoves")).isEqualTo(5);assertThat((Integer)result.get("points")).isLessThan(1000);
  }
 }

 @Test void aFinishedDailyRunInvalidatesAnAlreadyCachedLeaderboard(){
  String sub="live-score-"+UUID.randomUUID(),name="Live-"+UUID.randomUUID().toString().substring(0,8);games.rename(sub,name);
  leaderboard.standings();var session=games.start(sub,new GameService.Start("chain","easy","daily","UTC",null));
  var puzzle=Puzzles.generate("chain",(String)session.get("seed"),"easy",3);var result=games.finish(sub,(UUID)session.get("id"),puzzle.solution().stream().map(v->new Puzzles.Action("move",v)).toList());
  assertThat(leaderboard.standings()).anySatisfy(row->{assertThat(row.get("name")).isEqualTo(name);assertThat(((Number)row.get("points")).intValue()).isEqualTo(result.get("dailyCredit"));});
 }
}
