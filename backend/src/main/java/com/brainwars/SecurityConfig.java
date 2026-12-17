package com.brainwars;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;
@Configuration
public class SecurityConfig {
 static OAuth2TokenValidator<Jwt> cognitoClaims(String clientId){return jwt->{boolean valid="access".equals(jwt.getClaimAsString("token_use"))&&clientId.equals(jwt.getClaimAsString("client_id"))&&jwt.getSubject()!=null&&!jwt.getSubject().isBlank();return valid?OAuth2TokenValidatorResult.success():OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token","Expected this app's Cognito access token",null));};}
 @Bean JwtDecoder jwtDecoder(@Value("${app.cognito-issuer}") String issuer,@Value("${app.cognito-client-id}") String client){NimbusJwtDecoder decoder=NimbusJwtDecoder.withJwkSetUri(issuer+"/.well-known/jwks.json").build();decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer(issuer),cognitoClaims(client)));return decoder;}
 @Bean SecurityFilterChain apiSecurity(HttpSecurity http) throws Exception{return http.cors(c->{}).csrf(c->c.disable()).sessionManagement(c->c.sessionCreationPolicy(SessionCreationPolicy.STATELESS)).authorizeHttpRequests(c->c.requestMatchers("/actuator/health/liveness","/actuator/health/readiness").permitAll().anyRequest().authenticated()).oauth2ResourceServer(c->c.jwt(j->{})).build();}
 @Bean CorsConfigurationSource corsConfigurationSource(@Value("${app.allowed-origins}") List<String> origins){CorsConfiguration c=new CorsConfiguration();c.setAllowedOrigins(origins);c.setAllowedMethods(List.of("GET","POST","PATCH","OPTIONS"));c.setAllowedHeaders(List.of("Authorization","Content-Type"));c.setMaxAge(3600L);UrlBasedCorsConfigurationSource s=new UrlBasedCorsConfigurationSource();s.registerCorsConfiguration("/**",c);return s;}
}
