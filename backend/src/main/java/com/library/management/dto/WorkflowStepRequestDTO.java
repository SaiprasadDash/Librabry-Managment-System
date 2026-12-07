package com.library.management.dto;

import com.library.management.entity.Role;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record WorkflowStepRequestDTO(

        @NotNull(message = "Approver role is required") Role approverRole,

        @Size(max = 150) String stepName

) {
}