package com.brainwars;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api")
public class ApiController {
 private final GameService games;private final Leaderboard leaderboard;
 public ApiController(GameService games,Leaderboard leaderboard){this.games=games;this.leaderboard=leaderboard;}
 record Name(@NotBlank @Size(max=30) String name){}
 record BattleRequest(@NotBlank String game,@NotBlank String difficulty){}
 record Finish(@NotNull @Size(max=1000) List<Puzzles.Action> actions){}
 @GetMapping("/me") Map<String,Object> me(@AuthenticationPrincipal Jwt jwt){return games.me(jwt.getSubject());}
 @PatchMapping("/me") Map<String,Object> rename(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody Name request){games.rename(jwt.getSubject(),request.name);return games.me(jwt.getSubject());}
 @GetMapping("/results") List<Map<String,Object>> results(@AuthenticationPrincipal Jwt jwt){return games.results(jwt.getSubject());}
 @PostMapping("/sessions") Map<String,Object> start(@AuthenticationPrincipal Jwt jwt,@RequestBody GameService.Start request){return games.start(jwt.getSubject(),request);}
 @PostMapping("/sessions/{id}/retry") Map<String,Object> retry(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id){return games.retry(jwt.getSubject(),id);}
 @PostMapping("/sessions/{id}/finish") Map<String,Object> finish(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id,@Valid @RequestBody Finish request){return games.finish(jwt.getSubject(),id,request.actions);}
 @GetMapping("/leaderboard") List<Map<String,Object>> leaderboard(){return leaderboard.standings();}
 @PostMapping("/battles") Map<String,Object> battle(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody BattleRequest request){return games.createBattle(jwt.getSubject(),request.game,request.difficulty);}
 @GetMapping("/battles") List<Map<String,Object>> battles(@AuthenticationPrincipal Jwt jwt){return games.battles(jwt.getSubject());}
 @GetMapping("/battles/{id}") Map<String,Object> battle(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id){return games.battle(jwt.getSubject(),id);}
}
