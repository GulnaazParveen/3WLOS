
package com.example.backend.repository;

import com.example.backend.entity.RefreshToken;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RefreshTokenRepository
        extends JpaRepository<RefreshToken, Long> {

    // Find a refresh token using its SHA-256 hash.
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    // Find all active (not revoked) refresh tokens of a user.
    List<RefreshToken> findAllByUser_UserIdAndRevokedAtIsNull(
            Long userId
    );
}
