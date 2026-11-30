package com.affecto.ibims.security;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * SecurityConfig is the rule book for who may reach which address (URL).
 * It also sets up password scrambling (BCrypt) and the permission for our React page
 * (running on another address) to talk to this server (CORS).
 */
@Configuration
public class SecurityConfig {

    // The address of the React app, read from application.properties (app.cors.allowed-origin).
    @Value("${app.cors.allowed-origin}")
    private String allowedOrigin;

    // BCrypt turns a password into an unreadable scrambled string. We never store real passwords.
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // The component that checks an email and password during login.
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    // Remembers who is signed in by keeping them in the server-side session.
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    // The main rules, read top to bottom; the first matching rule wins.
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults()) // apply the CORS settings further down
                .csrf(csrf -> csrf.disable()) // we use a separate React app, so we switch this off
                .authorizeHttpRequests(auth -> auth
                        // Spring's built-in error page must stay reachable.
                        .requestMatchers("/error").permitAll()
                        // Anyone may sign up or log in.
                        .requestMatchers("/api/auth/signup", "/api/auth/login").permitAll()
                        // Only administrators may use the admin addresses (Manage Users).
                        .requestMatchers("/api/admin/**").hasRole("ADMINISTRATOR")
                        // Only administrators and programme officers may REGISTER a beneficiary.
                        // (Management may only view; that comes with the search module.)
                        .requestMatchers(HttpMethod.POST, "/api/beneficiaries")
                        .hasAnyRole("ADMINISTRATOR", "PROGRAMME_OFFICER")
                        // Only administrators and programme officers may create or change programmes,
                        // enrol beneficiaries and record participation. Reading is open to every signed-in role.
                        .requestMatchers(HttpMethod.POST, "/api/programmes", "/api/programmes/**") // creating programmes and enrolling people
                        .hasAnyRole("ADMINISTRATOR", "PROGRAMME_OFFICER") // only these two roles
                        .requestMatchers(HttpMethod.PUT, "/api/programmes/**", "/api/enrolments/**") // updating programmes and enrolment statuses
                        .hasAnyRole("ADMINISTRATOR", "PROGRAMME_OFFICER") // only these two roles
                        // Everything else needs a signed-in user.
                        // Reports may be generated and exported by the three staff roles only.
                        .requestMatchers("/api/reports/**") // every report address
                        .hasAnyRole("ADMINISTRATOR", "PROGRAMME_OFFICER", "MANAGEMENT") // the three staff roles
                        .anyRequest().authenticated())
                // A visitor who is not signed in gets a plain "401 Unauthorized" answer
                // instead of a login page.
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                // POST /api/auth/logout ends the session and answers "200 OK".
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler((request, response, authentication) ->
                                response.setStatus(HttpServletResponse.SC_OK)));
        return http.build();
    }

    // CORS: the browser only lets our React page (localhost:5173) talk to this server
    // (localhost:8081) if the server says so. allowCredentials lets the login cookie travel.
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(allowedOrigin));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}