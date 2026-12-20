
package com.example.backend.controller;

import com.example.backend.dto.request.LoginRequest;
import com.example.backend.dto.response.LoginResponse;
import com.example.backend.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String REFRESH_COOKIE = "refreshToken";

    private final AuthService authService;
    private final boolean cookieSecure;
    private final String cookieSameSite;

    public AuthController(
            AuthService authService,
            @Value("${app.cookie.secure:false}") boolean cookieSecure,
            @Value("${app.cookie.same-site:Strict}") String cookieSameSite) {

        this.authService = authService;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
    }

    // GET: Obtain a CSRF token before making POST requests.
    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf(CsrfToken csrfToken) {

        // Calling getToken() causes the deferred CSRF token to be generated.
        csrfToken.getToken();

        return ResponseEntity.noContent().build();
    }

    // LOGIN
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request) {

        try {
            AuthService.AuthResult result = authService.login(request);

            ResponseCookie cookie =
                    createRefreshCookie(result.refreshToken());

            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, cookie.toString())
                    .body(result.response());

        } catch (AuthenticationException exception) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ApiError(
                            "Unauthorized",
                            "Invalid login ID or password"
                    ));
        }
    }

    // REFRESH
    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(
            @CookieValue(
                    name = REFRESH_COOKIE,
                    required = false
            ) String refreshToken) {

        AuthService.AuthResult result =
                authService.refresh(refreshToken);

        ResponseCookie cookie =
                createRefreshCookie(result.refreshToken());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.response());
    }

    // LOGOUT
    @PostMapping("/logout")
    public ResponseEntity<?> logout(
            @CookieValue(
                    name = REFRESH_COOKIE,
                    required = false
            ) String refreshToken) {

        authService.logout(refreshToken);

        ResponseCookie clearCookie = clearRefreshCookie();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                .body(new ApiMessage("Logged out successfully"));
    }

    // Create a refresh cookie.
    private ResponseCookie createRefreshCookie(String token) {

        return ResponseCookie.from(REFRESH_COOKIE, token)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/api/auth")
                .maxAge(Duration.ofDays(7))
                .build();
    }

    // Expire the cookie during logout.
    private ResponseCookie clearRefreshCookie() {

        return ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/api/auth")
                .maxAge(Duration.ZERO)
                .build();
    }

    public record ApiError(String error, String message) {
    }

    public record ApiMessage(String message) {
    }
}
