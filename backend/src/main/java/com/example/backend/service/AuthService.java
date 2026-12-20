
package com.example.backend.service;

import com.example.backend.dto.request.LoginRequest;
import com.example.backend.dto.response.LoginResponse;
import com.example.backend.entity.AppUser;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.security.JwtService;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final AppUserRepository appUserRepository;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final UserDetailsService userDetailsService;

    public AuthService(
            AuthenticationManager authenticationManager,
            AppUserRepository appUserRepository,
            JwtService jwtService,
            RefreshTokenService refreshTokenService,
            UserDetailsService userDetailsService) {

        this.authenticationManager = authenticationManager;
        this.appUserRepository = appUserRepository;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.userDetailsService = userDetailsService;
    }

    // LOGIN: Verify credentials and issue both tokens.
    @Transactional
    public AuthResult login(LoginRequest request) {

        // Spring Security checks the login ID and BCrypt password.
        var authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getLoginId(),
                        request.getPassword()
                )
        );

        AppUser user = appUserRepository.findByLoginId(request.getLoginId())
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        UserDetails userDetails = (UserDetails) authentication.getPrincipal();

        // Short-lived access JWT.
        String accessToken = jwtService.generateAccessToken(
                userDetails,
                user.getUserId(),
                user.getRole().name()
        );

        // Long-lived refresh token. Only its hash is saved in Oracle.
        String refreshToken = refreshTokenService.createRefreshToken(user);

        LoginResponse response = buildLoginResponse(user, accessToken);

        // Controller uses refreshToken to set the HttpOnly cookie.
        return new AuthResult(response, refreshToken);
    }

    // REFRESH: Validate old refresh token and issue new tokens.
    @Transactional
    public AuthResult refresh(String oldRefreshToken) {

        // This validates, revokes the old token and creates a new one.
        RefreshTokenService.RotatedToken rotatedToken =
                refreshTokenService.rotateRefreshToken(oldRefreshToken);

        AppUser user = rotatedToken.user();

        // Load current user authorities from the database.
        UserDetails userDetails =
                userDetailsService.loadUserByUsername(user.getLoginId());

        // Generate a fresh access JWT.
        String accessToken = jwtService.generateAccessToken(
                userDetails,
                user.getUserId(),
                user.getRole().name()
        );

        LoginResponse response = buildLoginResponse(user, accessToken);

        return new AuthResult(response, rotatedToken.rawToken());
    }

    // LOGOUT: Revoke the refresh token.
    @Transactional
    public void logout(String refreshToken) {
        refreshTokenService.revokeRefreshToken(refreshToken);
    }

    // Common response builder for login and refresh.
    private LoginResponse buildLoginResponse(
            AppUser user,
            String accessToken) {

        return new LoginResponse(
                accessToken,
                "Bearer",
                jwtService.getAccessTokenExpiration(),
                user.getUserId(),
                user.getLoginId(),
                user.getRole().name()
        );
    }

    // Internal result. The controller must not expose refreshToken in JSON.
    public record AuthResult(
            LoginResponse response,
            String refreshToken) {
    }
}
