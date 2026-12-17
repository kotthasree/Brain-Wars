package com.brainwars;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import static org.assertj.core.api.Assertions.*;
class SecurityConfigTest {
 Jwt token(String use,String client){return Jwt.withTokenValue("test").header("alg","RS256").subject("user").claim("token_use",use).claim("client_id",client).build();}
 @Test void acceptsOnlyThisClientsAccessTokens(){var check=SecurityConfig.cognitoClaims("client");assertThat(check.validate(token("access","client")).hasErrors()).isFalse();assertThat(check.validate(token("id","client")).hasErrors()).isTrue();assertThat(check.validate(token("access","other")).hasErrors()).isTrue();}
}
