
package com.example.backend.security;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.JwtException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService) {

        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        System.out.println("========== JWT DEBUG ==========");
        System.out.println("Request URI: " + request.getRequestURI());
        System.out.println("Authorization header present: " + (authHeader != null));
        System.out.println("Bearer token present: " +
                (authHeader != null && authHeader.startsWith("Bearer ")));

        // No Bearer token: continue as unauthenticated.
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String jwtToken = authHeader.substring(7);

        try {
            String loginId = jwtService.extractUsername(jwtToken);

            System.out.println("JWT DEBUG: Username extracted: " + loginId);

            if (loginId != null &&
                    SecurityContextHolder.getContext().getAuthentication() == null) {

                // Load the latest user details from Oracle.
                UserDetails userDetails = userDetailsService.loadUserByUsername(loginId);

                System.out.println("JWT DEBUG: User loaded successfully");
                System.out.println("JWT DEBUG: Account enabled: " +
                        userDetails.isEnabled());
                System.out.println("JWT DEBUG: Token valid: " +
                        jwtService.isTokenValid(jwtToken, userDetails));

                if (jwtService.isTokenValid(jwtToken, userDetails)) {

                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities());

                    authentication.setDetails(
                            new WebAuthenticationDetailsSource()
                                    .buildDetails(request));

                    // Store the authenticated user for this request.
                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);

                    System.out.println("JWT DEBUG: Authentication successful");
                }
            }

        } catch (JwtException | IllegalArgumentException | UsernameNotFoundException e) {

            System.out.println("JWT DEBUG: Authentication failed: " +
                    e.getClass().getSimpleName());
            e.printStackTrace();
            // Invalid token or unknown user: leave request unauthenticated.
            SecurityContextHolder.clearContext();
        }

        System.out.println("========== JWT DEBUG END ==========");
        // Spring Security will return 401 if this protected request is unauthenticated.
        filterChain.doFilter(request, response);
    }

}
