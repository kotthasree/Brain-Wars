package com.brainwars;
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.*;
import com.nimbusds.jose.jwk.*;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.*;
import java.time.Instant;
import java.util.Date;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.*;
import static org.assertj.core.api.Assertions.*;
class JwtVerificationTest {
 private String sign(RSAKey key,String issuer,String client,long expires) throws Exception{var claims=new JWTClaimsSet.Builder().subject("player").issuer(issuer).issueTime(Date.from(Instant.now().minusSeconds(3600))).expirationTime(Date.from(Instant.now().plusSeconds(expires))).claim("token_use","access").claim("client_id",client).build();var token=new SignedJWT(new JWSHeader(JWSAlgorithm.RS256),claims);token.sign(new RSASSASigner(key));return token.serialize();}
 @Test void checksSignatureIssuerExpiryAndClientTogether() throws Exception{RSAKey key=new RSAKeyGenerator(2048).generate();NimbusJwtDecoder decoder=NimbusJwtDecoder.withPublicKey(key.toRSAPublicKey()).build();decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer("https://issuer.example"),SecurityConfig.cognitoClaims("client")));assertThat(decoder.decode(sign(key,"https://issuer.example","client",600)).getSubject()).isEqualTo("player");assertThatThrownBy(()->decoder.decode(sign(key,"https://other.example","client",600))).isInstanceOf(JwtValidationException.class);assertThatThrownBy(()->decoder.decode(sign(key,"https://issuer.example","client",-600))).isInstanceOf(JwtValidationException.class);assertThatThrownBy(()->decoder.decode(sign(key,"https://issuer.example","other",600))).isInstanceOf(JwtValidationException.class);assertThatThrownBy(()->decoder.decode(sign(new RSAKeyGenerator(2048).generate(),"https://issuer.example","client",600))).isInstanceOf(JwtException.class);}
}
