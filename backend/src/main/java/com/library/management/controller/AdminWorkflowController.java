
package com.library.management.controller;

import com.library.management.dto.WorkflowDefinitionRequestDTO;
import com.library.management.dto.WorkflowStepsRequestDTO;
import com.library.management.entity.WorkflowDefinition;
import com.library.management.entity.WorkflowVersion;
import com.library.management.entity.WorkflowStep;
import com.library.management.service.WorkflowConfigurationService;
import com.library.management.repository.WorkflowDefinitionRepository;
import com.library.management.repository.WorkflowVersionRepository;
import com.library.management.repository.WorkflowStepRepository;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/workflows")
@PreAuthorize("hasRole('ADMIN')")
public class AdminWorkflowController {

        private final WorkflowConfigurationService workflowConfigurationService;
        private final WorkflowDefinitionRepository workflowDefinitionRepository;
        private final WorkflowVersionRepository workflowVersionRepository;
        private final WorkflowStepRepository workflowStepRepository;

        public AdminWorkflowController(
                        WorkflowConfigurationService workflowConfigurationService,
                        WorkflowDefinitionRepository workflowDefinitionRepository,
                        WorkflowVersionRepository workflowVersionRepository,
                        WorkflowStepRepository workflowStepRepository) {

                this.workflowConfigurationService = workflowConfigurationService;
                this.workflowDefinitionRepository = workflowDefinitionRepository;
                this.workflowVersionRepository = workflowVersionRepository;
                this.workflowStepRepository = workflowStepRepository;
        }

        // 1. Create workflow definition
        @PostMapping
        public ResponseEntity<WorkflowDefinition> createWorkflow(
                        @Valid @RequestBody WorkflowDefinitionRequestDTO request) {

                WorkflowDefinition definition = workflowConfigurationService.createWorkflow(request);

                return ResponseEntity.status(HttpStatus.CREATED).body(definition);
        }

        // 2. Create a new draft version
        @PostMapping("/{workflowId}/versions")
        public ResponseEntity<WorkflowVersion> createDraftVersion(
                        @PathVariable Long workflowId) {

                WorkflowVersion version = workflowConfigurationService.createDraftVersion(workflowId);

                return ResponseEntity.status(HttpStatus.CREATED).body(version);
        }

        // 3. Configure approval steps
        @PutMapping("/versions/{versionId}/steps")
        public ResponseEntity<List<WorkflowStep>> configureDraftSteps(
                        @PathVariable Long versionId,
                        @Valid @RequestBody WorkflowStepsRequestDTO request) {

                List<WorkflowStep> steps = workflowConfigurationService.configureDraftSteps(versionId, request);

                return ResponseEntity.ok(steps);
        }

        // 4. Publish workflow version
        @PostMapping("/versions/{versionId}/publish")
        public ResponseEntity<WorkflowVersion> publishWorkflow(
                        @PathVariable Long versionId) {

                WorkflowVersion version = workflowConfigurationService.publishWorkflow(versionId);

                return ResponseEntity.ok(version);
        }

        // 5. Delete an unpublished draft version
        @DeleteMapping("/versions/{versionId}")
        public ResponseEntity<Void> deleteDraftVersion(
                        @PathVariable Long versionId) {

                workflowConfigurationService.deleteDraftVersion(versionId);

                return ResponseEntity.noContent().build();
        }

        // 6. Deactivate a workflow
        @PatchMapping("/{workflowId}/deactivate")
        public ResponseEntity<Void> deactivateWorkflow(
                        @PathVariable Long workflowId) {

                workflowConfigurationService.deactivateWorkflow(workflowId);

                return ResponseEntity.noContent().build();
        }

        // 7. Reactivate a workflow
        @PatchMapping("/{workflowId}/activate")
        public ResponseEntity<Void> activateWorkflow(
                        @PathVariable Long workflowId) {

                workflowConfigurationService.activateWorkflow(workflowId);

                return ResponseEntity.noContent().build();
        }

        // 8. List all workflow definitions
        @GetMapping
        public ResponseEntity<List<WorkflowDefinition>> getAllWorkflows() {

                return ResponseEntity.ok(workflowDefinitionRepository.findAll());
        }

        // 9. Get versions of a workflow
        @GetMapping("/{workflowId}/versions")
        public ResponseEntity<List<WorkflowVersion>> getWorkflowVersions(
                        @PathVariable Long workflowId) {

                List<WorkflowVersion> versions = workflowVersionRepository
                                .findByWorkflowDefinitionIdOrderByVersionNumberDesc(
                                                workflowId);

                return ResponseEntity.ok(versions);
        }

        // 10. Get approval steps of a version
        @GetMapping("/versions/{versionId}/steps")
        public ResponseEntity<List<WorkflowStep>> getWorkflowSteps(
                        @PathVariable Long versionId) {

                List<WorkflowStep> steps = workflowStepRepository.findByWorkflowVersionIdOrderByStepOrderAsc(versionId);

                return ResponseEntity.ok(steps);
        }
}
