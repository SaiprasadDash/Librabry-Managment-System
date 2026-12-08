
package com.library.management.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record WorkflowStepRequestDTO(

                @NotNull(message = "Approver role is required") @Positive(message = "Approver role ID must be positive") Long approverRoleId,

                @Size(max = 150) String stepName

) {
}
