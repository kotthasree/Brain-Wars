package com.brainwars;
import java.time.Duration;
import java.util.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.TOO_MANY_REQUESTS;
@Service
public class Leaderboard {
 private final JdbcTemplate db;private final StringRedisTemplate redis;private final ObjectMapper json;
 public Leaderboard(JdbcTemplate db,StringRedisTemplate redis,ObjectMapper json){this.db=db;this.redis=redis;this.json=json;}
 public void limit(String subject){try{String key="brainwars:start:"+subject+":"+(System.currentTimeMillis()/60000);Long count=redis.opsForValue().increment(key);if(count!=null&&count==1)redis.expire(key,Duration.ofMinutes(2));if(count!=null&&count>30)throw new ResponseStatusException(TOO_MANY_REQUESTS,"Too many starts; try in a minute");}catch(org.springframework.data.redis.RedisConnectionFailureException e){throw new ResponseStatusException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"Session service temporarily unavailable");}}
 public void invalidate(){try{redis.opsForValue().increment("brainwars:leaderboard:revision");}catch(org.springframework.data.redis.RedisConnectionFailureException ignored){}}
 public List<Map<String,Object>> standings(){String cacheKey=null;try{String revision=redis.opsForValue().get("brainwars:leaderboard:revision");cacheKey="brainwars:leaderboard:v2:"+(revision==null?"0":revision);String cached=redis.opsForValue().get(cacheKey);if(cached!=null)return json.readValue(cached,new TypeReference<>(){});}catch(Exception ignored){}
  List<Map<String,Object>> rows=db.queryForList("SELECT p.display_name AS name,SUM(r.daily_credit) AS points FROM results r JOIN players p ON p.subject=r.subject WHERE r.daily_credit>0 GROUP BY p.subject,p.display_name ORDER BY points DESC,p.subject LIMIT 50");try{if(cacheKey!=null)redis.opsForValue().set(cacheKey,json.writeValueAsString(rows),Duration.ofSeconds(30));}catch(Exception ignored){}return rows;
 }
}
