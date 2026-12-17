package com.example.backend.repository;

import com.example.backend.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    // Find an employee account using FO ID or OPS ID
    Optional<AppUser> findByLoginId(String loginId);

    // Find an employee account using email
    Optional<AppUser> findByEmail(String email);
}