
package com.example.backend.dto.response;

public class LoginResponse {

    private String accessToken;

    private String tokenType;

    private long expiresIn;

    private Long userId;

    private String loginId;

    private String role;

    public LoginResponse(
            String accessToken,
            String tokenType,
            long expiresIn,
            Long userId,
            String loginId,
            String role) {

        this.accessToken = accessToken;
        this.tokenType = tokenType;
        this.expiresIn = expiresIn;
        this.userId = userId;
        this.loginId = loginId;
        this.role = role;
    }

    // Getters

    public String getAccessToken() {
        return accessToken;
    }

    public String getTokenType() {
        return tokenType;
    }

    public long getExpiresIn() {
        return expiresIn;
    }

    public Long getUserId() {
        return userId;
    }

    public String getLoginId() {
        return loginId;
    }

    public String getRole() {
        return role;
    }
}

