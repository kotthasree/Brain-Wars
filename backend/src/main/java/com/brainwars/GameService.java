package com.brainwars;
import java.sql.*;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
public class GameService {
 private final JdbcTemplate db;private final Leaderboard leaderboard;
 public GameService(JdbcTemplate db,Leaderboard leaderboard){this.db=db;this.leaderboard=leaderboard;}
 static ResponseStatusException problem(org.springframework.http.HttpStatus status,String text){return new ResponseStatusException(status,text);}
 public void player(String sub){db.update("INSERT INTO players(subject) VALUES (?) ON CONFLICT DO NOTHING",sub);}
 public Map<String,Object> me(String sub){player(sub);return db.queryForMap("SELECT display_name AS name FROM players WHERE subject=?",sub);}
 public void rename(String sub,String name){player(sub);db.update("UPDATE players SET display_name=? WHERE subject=?",name.trim(),sub);leaderboard.invalidate();}
 public List<Map<String,Object>> results(String sub){return db.query("SELECT * FROM results WHERE subject=? AND mode<>'battle' ORDER BY created_at,id",(rs,n)->result(rs),sub);}
 static Map<String,Object> result(ResultSet rs) throws SQLException{Map<String,Object> r=new LinkedHashMap<>();r.put("id",rs.getString("id"));r.put("game",rs.getString("game"));r.put("difficulty",rs.getString("difficulty"));r.put("mode",rs.getString("mode"));r.put("date",rs.getDate("challenge_date").toString());r.put("won",rs.getBoolean("won"));r.put("seconds",rs.getInt("seconds"));r.put("moves",rs.getInt("moves"));r.put("totalMoves",rs.getInt("total_moves"));r.put("hints",rs.getInt("hints"));r.put("optimalMoves",rs.getInt("optimal_moves"));r.put("points",rs.getInt("points"));r.put("dailyCredit",rs.getInt("daily_credit"));r.put("puzzleVersion",rs.getInt("protocol_version"));return r;}
 public record Start(String game,String difficulty,String mode,String zone,UUID battleId){}
 @Transactional public Map<String,Object> start(String sub,Start request){player(sub);leaderboard.limit(sub);String game=request.game,difficulty=request.difficulty,mode=request.mode,seed;UUID battleId=request.battleId;int version=3;LocalDate date;
  try{date=LocalDate.now(ZoneId.of(request.zone==null?"UTC":request.zone));}catch(DateTimeException e){throw problem(BAD_REQUEST,"Invalid timezone");}
  if(battleId!=null){Map<String,Object> b=lockedBattle(battleId);String host=(String)b.get("host_subject"),guest=(String)b.get("guest_subject");if(!sub.equals(host)){if(guest!=null&&!sub.equals(guest))throw problem(CONFLICT,"This battle already has two players");db.update("UPDATE battles SET guest_subject=? WHERE id=?",sub,battleId);}game=(String)b.get("game");difficulty=(String)b.get("difficulty");mode="battle";version=((Number)b.get("protocol_version")).intValue();seed=(String)b.get("seed");List<Map<String,Object>> existing=db.queryForList("SELECT id,seed,game,difficulty,mode,protocol_version FROM game_sessions WHERE battle_id=? AND subject=?",battleId,sub);if(!existing.isEmpty()){UUID id=(UUID)existing.get(0).get("id");if(db.queryForObject("SELECT count(*) FROM results WHERE id=?",Integer.class,id)>0)throw problem(CONFLICT,"Your first battle attempt is already complete");Map<String,Object> resumed=new LinkedHashMap<>(existing.get(0));resumed.remove("protocol_version");resumed.put("version",version);return resumed;}}
  else{if(mode==null||!List.of("daily","practice").contains(mode))throw problem(BAD_REQUEST,"Invalid mode");seed=mode.equals("daily")?date+":"+game+":"+difficulty:UUID.randomUUID().toString();}
  if(game==null||difficulty==null||!List.of("chain","gravity","rule").contains(game)||!List.of("easy","medium","hard").contains(difficulty))throw problem(BAD_REQUEST,"Invalid game or difficulty");
  if(mode.equals("practice")){
   List<Map<String,Object>> recent=db.queryForList("SELECT seed,protocol_version FROM game_sessions WHERE subject=? AND game=? AND difficulty=? ORDER BY started_at DESC LIMIT 30",sub,game,difficulty);
   Set<String> seen=new HashSet<>();for(Map<String,Object> previous:recent)seen.add(Puzzles.fingerprint(game,difficulty,(String)previous.get("seed"),((Number)previous.get("protocol_version")).intValue()));
   for(int attempt=0;seen.contains(Puzzles.fingerprint(game,difficulty,seed,version));attempt++){
    if(attempt>=80)throw problem(CONFLICT,"Unable to find a fresh puzzle. Try again.");seed=UUID.randomUUID().toString();
   }
  }
  UUID id=UUID.randomUUID();db.update("INSERT INTO game_sessions(id,subject,game,difficulty,mode,seed,challenge_date,battle_id,protocol_version) VALUES (?,?,?,?,?,?,?,?,?)",id,sub,game,difficulty,mode,seed,date,battleId,version);
  return Map.of("id",id,"seed",seed,"game",game,"difficulty",difficulty,"mode",mode,"version",version);
 }
 @Transactional public Map<String,Object> retry(String sub,UUID original){
  List<Map<String,Object>> rows=db.queryForList("SELECT * FROM game_sessions WHERE id=? AND subject=?",original,sub);
  if(rows.isEmpty())throw problem(NOT_FOUND,"Session not found");Map<String,Object>s=rows.get(0);
  if(Duration.between(((Timestamp)s.get("started_at")).toInstant(),Instant.now()).getSeconds()>86400)throw problem(GONE,"Session expired; start a new puzzle");
  if("battle".equals(s.get("mode")))throw problem(CONFLICT,"Battle attempts cannot be restarted");leaderboard.limit(sub);UUID id=UUID.randomUUID();
  db.update("INSERT INTO game_sessions(id,subject,game,difficulty,mode,seed,challenge_date,protocol_version) VALUES (?,?,?,?,?,?,?,?)",id,sub,s.get("game"),s.get("difficulty"),s.get("mode"),s.get("seed"),s.get("challenge_date"),s.get("protocol_version"));
  return Map.of("id",id,"game",s.get("game"),"difficulty",s.get("difficulty"),"mode",s.get("mode"),"seed",s.get("seed"),"version",s.get("protocol_version"));
 }
 @Transactional public Map<String,Object> finish(String sub,UUID id,List<Puzzles.Action> actions){
  // Serializes all completions for this subject, including simultaneous daily wins.
  player(sub);
  db.queryForObject("SELECT subject FROM players WHERE subject=? FOR UPDATE",String.class,sub);
  List<Map<String,Object>> sessions=db.queryForList("SELECT * FROM game_sessions WHERE id=? AND subject=? FOR UPDATE",id,sub);if(sessions.isEmpty())throw problem(NOT_FOUND,"Session not found");
  List<Map<String,Object>> prior=db.query("SELECT * FROM results WHERE id=?",(rs,n)->result(rs),id);if(!prior.isEmpty())return prior.get(0);
  Map<String,Object> s=sessions.get(0);Instant started=((Timestamp)s.get("started_at")).toInstant();long elapsed=Duration.between(started,Instant.now()).getSeconds();if(elapsed<0||elapsed>86400)throw problem(GONE,"Session expired; start another puzzle");
  String game=(String)s.get("game"),difficulty=(String)s.get("difficulty"),mode=(String)s.get("mode");Puzzles.Puzzle p=Puzzles.generate(game,(String)s.get("seed"),difficulty,((Number)s.get("protocol_version")).intValue());Puzzles.Outcome outcome=Puzzles.replay(p,actions);int seconds=(int)elapsed,points=Puzzles.score(game,difficulty,outcome,seconds,((Number)s.get("protocol_version")).intValue()),credit=0;
  if(mode.equals("daily")&&outcome.won()&&db.queryForObject("SELECT count(*) FROM results WHERE subject=? AND game=? AND difficulty=? AND challenge_date=? AND daily_credit>0",Integer.class,sub,game,difficulty,s.get("challenge_date"))==0)credit=points;
  db.update("INSERT INTO results(id,subject,game,difficulty,mode,challenge_date,won,seconds,moves,total_moves,hints,optimal_moves,points,daily_credit,battle_id,protocol_version) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",id,sub,game,difficulty,mode,s.get("challenge_date"),outcome.won(),seconds,outcome.moves(),outcome.totalMoves(),outcome.hints(),outcome.optimalMoves(),points,credit,s.get("battle_id"),s.get("protocol_version"));
  // Invalidate only after the result is visible to other transactions.
  if(TransactionSynchronizationManager.isSynchronizationActive())TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization(){@Override public void afterCommit(){leaderboard.invalidate();}});else leaderboard.invalidate();return db.query("SELECT * FROM results WHERE id=?",(rs,n)->result(rs),id).get(0);
 }
 @Transactional public Map<String,Object> createBattle(String sub,String game,String difficulty){player(sub);leaderboard.limit(sub);Puzzles.tier(difficulty);if(!List.of("chain","gravity","rule").contains(game))throw problem(BAD_REQUEST,"Invalid game");UUID id=UUID.randomUUID();db.update("INSERT INTO battles(id,host_subject,game,difficulty,seed,protocol_version) VALUES (?,?,?,?,?,3)",id,sub,game,difficulty,UUID.randomUUID().toString());return battle(sub,id);}
 private Map<String,Object> lockedBattle(UUID id){List<Map<String,Object>> rows=db.queryForList("SELECT * FROM battles WHERE id=? FOR UPDATE",id);if(rows.isEmpty())throw problem(NOT_FOUND,"Battle not found");return rows.get(0);}
 public List<Map<String,Object>> battles(String sub){return db.queryForList("SELECT id,game,difficulty,created_at FROM battles WHERE host_subject=? OR guest_subject=? ORDER BY created_at DESC LIMIT 50",sub,sub);}
 public Map<String,Object> battle(String sub,UUID id){List<Map<String,Object>> rows=db.queryForList("SELECT b.*,p.display_name AS host_name FROM battles b JOIN players p ON p.subject=b.host_subject WHERE b.id=?",id);if(rows.isEmpty())throw problem(NOT_FOUND,"Battle not found");Map<String,Object>b=rows.get(0);boolean participant=sub.equals(b.get("host_subject"))||sub.equals(b.get("guest_subject"));List<Map<String,Object>> entries=db.query("SELECT r.*,p.display_name FROM results r JOIN players p ON p.subject=r.subject WHERE battle_id=? ORDER BY r.created_at",(rs,n)->{Map<String,Object> r=result(rs);r.put("name",rs.getString("display_name"));r.put("isYou",sub.equals(rs.getString("subject")));return r;},id);
  // An unguessable invitation ID allows joining; no emails or Cognito subjects are exposed.
  Map<String,Object> out=new LinkedHashMap<>();out.put("id",id);out.put("game",b.get("game"));out.put("difficulty",b.get("difficulty"));out.put("hostName",b.get("host_name"));out.put("entries",entries);out.put("canJoin",participant||b.get("guest_subject")==null);out.put("completed",entries.stream().anyMatch(e->Boolean.TRUE.equals(e.get("isYou"))));return out;
 }
}
