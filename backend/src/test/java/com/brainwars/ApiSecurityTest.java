package com.brainwars;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.mockito.Mockito.*;
@WebMvcTest(controllers=ApiController.class,properties={"app.allowed-origins=https://brain.example","app.cognito-issuer=https://issuer.example","app.cognito-client-id=client"})
@Import(SecurityConfig.class)
class ApiSecurityTest {
 @Autowired MockMvc mvc;@MockitoBean GameService service;@MockitoBean Leaderboard leaderboard;@MockitoBean JwtDecoder decoder;
 @Test void requiresAuthentication() throws Exception{mvc.perform(get("/api/results")).andExpect(status().isUnauthorized());}
 @Test void scopesHistoryToTheJwtSubject() throws Exception{mvc.perform(get("/api/results").with(jwt().jwt(j->j.subject("actual-user")))).andExpect(status().isOk());verify(service).results("actual-user");}
 @Test void rejectsForeignOrigins() throws Exception{mvc.perform(options("/api/results").header("Origin","https://evil.example").header("Access-Control-Request-Method","GET")).andExpect(status().isForbidden());}
 @Test void allowsConfiguredOrigin() throws Exception{mvc.perform(options("/api/results").header("Origin","https://brain.example").header("Access-Control-Request-Method","GET")).andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin","https://brain.example"));}
}
