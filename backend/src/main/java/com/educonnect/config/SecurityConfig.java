package com.educonnect.config;

import com.educonnect.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;

    @Value("${educonnect.cors.allowed-origins}")
    private String allowedOrigins;

    public SecurityConfig(JwtAuthenticationFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(
                Arrays.stream(allowedOrigins.split(","))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .toList()
        );
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"));
        config.setExposedHeaders(List.of("Content-Disposition"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((req, res, authEx) -> {
                    res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    res.getWriter().write("{\"status\":401,\"message\":\"Authentication required.\"}");
                })
                .accessDeniedHandler((req, res, accessEx) -> {
                    res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    res.getWriter().write("{\"status\":403,\"message\":\"Access denied: insufficient role permissions.\"}");
                })
            )
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(
                    "/api/auth/login",
                    "/api/auth/login/student",
                    "/api/auth/login/admin",
                    "/api/auth/register",
                    "/api/auth/register/admin",
                    "/api/auth/admin/setup-status",
                    "/api/auth/admin/setup",
                    "/api/auth/health"
                ).permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/admin/**", "/api/students/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/materials/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/materials/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/materials/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/assignments").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/assignments/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/assignments/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/assignments/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/assignments/*/submit").hasRole("STUDENT")
                .requestMatchers("/api/submissions/my").hasRole("STUDENT")
                .requestMatchers(HttpMethod.GET, "/api/submissions").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/submissions/*/grade").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/quizzes").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/quizzes/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/quizzes/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/quizzes/**").hasRole("ADMIN")
                .requestMatchers("/api/quizzes/results", "/api/results").hasRole("ADMIN")
                .requestMatchers(
                    "/api/quizzes/*/start",
                    "/api/quizzes/*/submit",
                    "/api/quizzes/my-results",
                    "/api/results/my"
                ).hasRole("STUDENT")
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
