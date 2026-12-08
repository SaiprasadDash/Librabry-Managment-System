package com.library.management.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record UserCreateRequestDTO(

        @NotBlank(message = "Name is required") @Size(max = 100) String name,

        @NotBlank(message = "Email is required") @Email(message = "Invalid email address") String email,

        @NotBlank(message = "Password is required") @Size(min = 8, max = 72) String password,

        @NotNull(message = "Role ID is required") @Positive(message = "Role ID must be positive") Long roleId

) {
}