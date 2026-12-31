
package com.example.backend.security;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final CustomUserDetailsService userDetailsService;

    public SecurityConfig(CustomUserDetailsService userDetailsService) {
        this.userDetailsService = userDetailsService;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            DaoAuthenticationProvider authenticationProvider,
            JwtAuthenticationFilter jwtAuthenticationFilter,
            CorsConfigurationSource corsConfigurationSource)
            throws Exception {

        // Store the CSRF token in a cookie that React can read.
        CookieCsrfTokenRepository csrfRepository =
                CookieCsrfTokenRepository.withHttpOnlyFalse();

        // React sends the raw cookie token in the X-XSRF-TOKEN header.
        CsrfTokenRequestAttributeHandler csrfHandler =
                new CsrfTokenRequestAttributeHandler();

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource))

            .csrf(csrf -> csrf
                    .csrfTokenRepository(csrfRepository)
                    .csrfTokenRequestHandler(csrfHandler)
            )

            .sessionManagement(session -> session
                    .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .authenticationProvider(authenticationProvider)

            .addFilterBefore(
                    jwtAuthenticationFilter,
                    UsernamePasswordAuthenticationFilter.class
            )

            .authorizeHttpRequests(auth -> auth

                    // Authentication endpoints are publicly accessible,
                    // but POST requests still require a valid CSRF token.
                    .requestMatchers("/api/auth/**").permitAll()

                    .requestMatchers("/api/test/fo/**").hasRole("FO")

                    .requestMatchers("/api/test/ops/**").hasRole("OPS")

                    .requestMatchers("/api/test/ops/**").hasRole("OPS")

                    .anyRequest().authenticated()
            )

            .exceptionHandling(exception -> exception

                    .authenticationEntryPoint((request, response, ex) -> {
                        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                        response.getWriter().write(
                                "{\"error\":\"Unauthorized\","
                                + "\"message\":\"Authentication required or token is invalid\"}"
                        );
                    })

                .accessDeniedHandler((request, response, ex) -> {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);

                // TEMPORARY DEBUG: show which exception caused the 403.
                // MissingCsrfTokenException  -> the XSRF-TOKEN cookie was NOT sent with the request
                // InvalidCsrfTokenException  -> cookie was sent, but it differs from the header
                // AccessDeniedException      -> a role/authorization rule, not CSRF
                response.getWriter().write(
                        "{\"error\":\"Forbidden\",\"message\":\""
                        + ex.getClass().getSimpleName() + "\"}"
                );
                })
            )

            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable());

        return http.build();
    }

    @Bean
public CorsConfigurationSource corsConfigurationSource(
        // FIX: ":" ke baad space hata diya. Pehle ": http://..." tha,
        // jisse origin ke aage space aa raha tha aur match fail ho raha tha.
        @Value("${app.cors.allowed-origin:http://localhost:5173}")
        String allowedOrigin) {

    CorsConfiguration configuration = new CorsConfiguration();

    // .trim() extra safety: agar application.properties mein bhi
    // galti se space reh jaye to hat jaye.
    // "*" use nahi kar sakte kyunki allowCredentials(true) hai.
    configuration.setAllowedOrigins(List.of(allowedOrigin.trim()));

    configuration.setAllowedMethods(
            List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
    );

    // Frontend jo headers bhejega, wahi allow karne hain.
    configuration.setAllowedHeaders(
            List.of("Authorization", "Content-Type", "X-XSRF-TOKEN")
    );

    // Cookies (refresh token + XSRF-TOKEN) bhejne ke liye zaroori.
    configuration.setAllowCredentials(true);

    UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

    // Sabhi URLs par yeh CORS rules lagao.
    source.registerCorsConfiguration("/**", configuration);

    return source;
}

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder());

        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration)
            throws Exception {

        return configuration.getAuthenticationManager();
    }
}
