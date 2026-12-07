package com.library.management.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record WorkflowDefinitionRequestDTO(

        @NotBlank(message = "Workflow key is required") @Pattern(regexp = "^[A-Z][A-Z0-9_]*$", message = "Workflow key must contain uppercase letters, numbers, and underscores") @Size(max = 100) String workflowKey,

        @NotBlank(message = "Workflow name is required") @Size(max = 150) String name

) {
}