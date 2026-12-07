package com.library.management.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record WorkflowStepsRequestDTO(

        @NotEmpty(message = "At least one approval step is required") List<@Valid WorkflowStepRequestDTO> steps

) {
}