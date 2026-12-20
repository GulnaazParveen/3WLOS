
package com.example.backend.service;

import com.example.backend.entity.AppUser;
import com.example.backend.entity.RefreshToken;
import com.example.backend.repository.RefreshTokenRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;

import java.time.LocalDateTime;

import java.util.Base64;
import java.util.HexFormat;

@Service
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;

    // Used to generate unpredictable random tokens.
    private final SecureRandom secureRandom = new SecureRandom();

    // Refresh token validity in milliseconds.
    private final long refreshTokenExpirationMs;

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            @Value("${app.jwt.refresh-token-expiration-ms}")
            long refreshTokenExpirationMs) {

        this.refreshTokenRepository = refreshTokenRepository;
        this.refreshTokenExpirationMs = refreshTokenExpirationMs;
    }

    // STEP 1: Generate a new refresh token and save its hash in Oracle.
    @Transactional
    public String createRefreshToken(AppUser user) {

        // Generate the original token.
        String rawToken = generateSecureToken();

        // Store only its SHA-256 hash in the database.
        String tokenHash = hashToken(rawToken);

        RefreshToken refreshToken = new RefreshToken();

        refreshToken.setUser(user);
        refreshToken.setTokenHash(tokenHash);

        // Token expires after the configured duration (7 days).
        refreshToken.setExpiresAt(
                LocalDateTime.now().plusNanos(
                        refreshTokenExpirationMs * 1_000_000
                )
        );

        refreshTokenRepository.save(refreshToken);

        // Return the original token.
        // We will send it to the browser using an HttpOnly cookie.
        return rawToken;
    }

    // STEP 2: Validate the old token and rotate it.
    @Transactional
    public RotatedToken rotateRefreshToken(String rawToken) {

        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token is missing"
            );
        }

        // Hash the token received from the browser.
        String tokenHash = hashToken(rawToken);

        // Find the matching hash in Oracle.
        RefreshToken oldToken = refreshTokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid refresh token"
                ));

        // Do not allow an already revoked token.
        if (oldToken.getRevokedAt() != null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token has been revoked"
            );
        }

        // Do not allow an expired token.
        if (!oldToken.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token has expired"
            );
        }

        AppUser user = oldToken.getUser();

        // Do not allow inactive users to refresh their session.
        if (!"Y".equalsIgnoreCase(user.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User account is inactive"
            );
        }

        // Revoke the old token.
        oldToken.setRevokedAt(LocalDateTime.now());
        refreshTokenRepository.save(oldToken);

        // Generate and save a completely new refresh token.
        String newRawToken = createRefreshToken(user);

        // Return both the user and new raw token.
        // AuthService will use the user to generate a new access JWT.
        return new RotatedToken(user, newRawToken);
    }

    // STEP 3: Revoke a refresh token during logout.
    @Transactional
    public void revokeRefreshToken(String rawToken) {

        // Logout should still work if the cookie is missing.
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }

        String tokenHash = hashToken(rawToken);

        refreshTokenRepository.findByTokenHash(tokenHash)
                .ifPresent(token -> {

                    // Revoke only if it has not already been revoked.
                    if (token.getRevokedAt() == null) {
                        token.setRevokedAt(LocalDateTime.now());
                        refreshTokenRepository.save(token);
                    }
                });
    }

    // Generate 32 cryptographically secure random bytes.
    private String generateSecureToken() {

        byte[] randomBytes = new byte[32];

        secureRandom.nextBytes(randomBytes);

        // URL-safe Base64 without padding.
        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);
    }

    // Convert the raw token into a SHA-256 hexadecimal hash.
    private String hashToken(String rawToken) {

        try {
            MessageDigest messageDigest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hashBytes = messageDigest.digest(
                    rawToken.getBytes(java.nio.charset.StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hashBytes);

        } catch (NoSuchAlgorithmException exception) {

            // SHA-256 is supported by standard Java runtimes.
            throw new IllegalStateException(
                    "SHA-256 algorithm is not available",
                    exception
            );
        }
    }

    // Holds the user and newly generated token after rotation.
    public record RotatedToken(AppUser user, String rawToken) {
    }
}
