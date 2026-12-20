
package com.example.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "REFRESH_TOKENS",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "UK_REFRESH_TOKEN_HASH",
            columnNames = "TOKEN_HASH"
        )
    }
)
public class RefreshToken {

    // Primary key of the refresh token record.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "TOKEN_ID")
    private Long tokenId;

    // Many refresh tokens can belong to one application user.
    // USER_ID is the foreign key referencing APP_USERS.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "USER_ID", nullable = false)
    private AppUser user;

    // SHA-256 hash of the original refresh token.
    @Column(name = "TOKEN_HASH", nullable = false, unique = true, length = 64)
    private String tokenHash;

    // Expiry date and time of this refresh token.
    @Column(name = "EXPIRES_AT", nullable = false)
    private LocalDateTime expiresAt;

    // NULL means the refresh token has not been revoked.
    @Column(name = "REVOKED_AT")
    private LocalDateTime revokedAt;

    // Record creation date and time.
    @Column(name = "CREATED_AT", nullable = false)
    private LocalDateTime createdAt;

    // Set creation time automatically before inserting.
    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    // Getters and setters

    public Long getTokenId() {
        return tokenId;
    }

    public void setTokenId(Long tokenId) {
        this.tokenId = tokenId;
    }

    public AppUser getUser() {
        return user;
    }

    public void setUser(AppUser user) {
        this.user = user;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public void setTokenHash(String tokenHash) {
        this.tokenHash = tokenHash;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public LocalDateTime getRevokedAt() {
        return revokedAt;
    }

    public void setRevokedAt(LocalDateTime revokedAt) {
        this.revokedAt = revokedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
