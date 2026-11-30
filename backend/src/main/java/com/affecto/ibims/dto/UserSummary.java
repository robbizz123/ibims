package com.affecto.ibims.dto;

import java.time.LocalDateTime;

public record UserSummary(
        Long userId,
        String fullName,
        String email,
        String role,
        String status,
        LocalDateTime createdAt,
        LocalDateTime lastLoginAt) {
}