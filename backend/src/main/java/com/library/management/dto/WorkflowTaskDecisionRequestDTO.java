
package com.library.management.dto;

import jakarta.validation.constraints.Size;

public record WorkflowTaskDecisionRequestDTO(

        @Size(max = 1000, message = "Comments cannot exceed 1000 characters") String comments

) {
}
