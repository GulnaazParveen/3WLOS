
package com.example.backend.security;

import com.example.backend.entity.AppUser;
import com.example.backend.repository.AppUserRepository;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final AppUserRepository appUserRepository;

    // Constructor injection
    public CustomUserDetailsService(AppUserRepository appUserRepository) {
        this.appUserRepository = appUserRepository;
    }

    // Spring Security calls this method during authentication.
    // The parameter contains the FO ID or OPS ID.
    @Override
    public UserDetails loadUserByUsername(String loginId)
            throws UsernameNotFoundException {

        // Find the account in Oracle using LOGIN_ID.
        AppUser appUser = appUserRepository.findByLoginId(loginId)
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "User not found with Login ID: " + loginId
                        )
                );

        // Convert our AppUser entity into Spring Security UserDetails.
        return User.withUsername(appUser.getLoginId())

                // Stored BCrypt hash, not the original password.
                .password(appUser.getPasswordHash())

                // Converts FO to ROLE_FO and OPS to ROLE_OPS.
                .roles(appUser.getRole().name())

                // Prevent inactive accounts from logging in.
                .disabled(!"Y".equalsIgnoreCase(appUser.getIsActive()))

                .build();
    }
}
