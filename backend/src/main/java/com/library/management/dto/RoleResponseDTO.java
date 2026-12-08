package com.library.management.dto;

import java.time.LocalDateTime;

public record RoleResponseDTO(
        Long id,
        String name,
        String description,
        boolean active,
        LocalDateTime createdAt) {
}