
package com.library.management.service;

import com.library.management.dto.WorkflowDefinitionRequestDTO;
import com.library.management.dto.WorkflowStepRequestDTO;
import com.library.management.dto.WorkflowStepsRequestDTO;

import com.library.management.entity.Role;
import com.library.management.entity.WorkflowDefinition;
import com.library.management.entity.WorkflowStep;
import com.library.management.entity.WorkflowVersion;
import com.library.management.entity.WorkflowVersionStatus;

import com.library.management.repository.RoleRepository;
import com.library.management.repository.WorkflowDefinitionRepository;
import com.library.management.repository.WorkflowStepRepository;
import com.library.management.repository.WorkflowVersionRepository;

import com.library.management.workflow.WorkflowDeploymentService;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class WorkflowConfigurationService {

    private final WorkflowVersionRepository workflowVersionRepository;
    private final WorkflowDefinitionRepository workflowDefinitionRepository;
    private final WorkflowStepRepository workflowStepRepository;
    private final WorkflowDeploymentService workflowDeploymentService;
    private final RoleRepository roleRepository;

    public WorkflowConfigurationService(
            WorkflowDefinitionRepository workflowDefinitionRepository,
            WorkflowVersionRepository workflowVersionRepository,
            WorkflowStepRepository workflowStepRepository,
            WorkflowDeploymentService workflowDeploymentService,
            RoleRepository roleRepository) {

        this.workflowDefinitionRepository = workflowDefinitionRepository;
        this.workflowVersionRepository = workflowVersionRepository;
        this.workflowStepRepository = workflowStepRepository;
        this.workflowDeploymentService = workflowDeploymentService;
        this.roleRepository = roleRepository;
    }

    public void validateWorkflowSteps(List<WorkflowStepRequestDTO> steps) {

        Set<Long> usedRoleIds = new HashSet<>();

        for (WorkflowStepRequestDTO step : steps) {

            Role role = getEligibleApproverRole(step.approverRoleId());

            if (!usedRoleIds.add(role.getId())) {
                throw new IllegalArgumentException(
                        "Duplicate approver role: " + role.getName());
            }
        }
    }

    @Transactional
    public WorkflowDefinition createWorkflow(
            WorkflowDefinitionRequestDTO request) {

        if (workflowDefinitionRepository.existsByWorkflowKey(
                request.workflowKey())) {

            throw new IllegalArgumentException(
                    "Workflow key already exists");
        }

        WorkflowDefinition definition = new WorkflowDefinition();

        definition.setWorkflowKey(request.workflowKey());
        definition.setName(request.name());
        definition.setActive(true);

        return workflowDefinitionRepository.save(definition);
    }

    @Transactional
    public WorkflowVersion createDraftVersion(Long workflowDefinitionId) {

        WorkflowDefinition definition = workflowDefinitionRepository
                .findById(workflowDefinitionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Workflow definition not found"));

        if (!definition.isActive()) {
            throw new IllegalArgumentException(
                    "Cannot create a version for an inactive workflow");
        }

        List<WorkflowVersion> versions = workflowVersionRepository
                .findByWorkflowDefinitionIdOrderByVersionNumberDesc(
                        workflowDefinitionId);

        int nextVersionNumber = versions.isEmpty()
                ? 1
                : versions.get(0).getVersionNumber() + 1;

        WorkflowVersion version = new WorkflowVersion();

        version.setWorkflowDefinition(definition);
        version.setVersionNumber(nextVersionNumber);
        version.setStatus(WorkflowVersionStatus.DRAFT);

        return workflowVersionRepository.save(version);
    }

    @Transactional
    public List<WorkflowStep> configureDraftSteps(
            Long versionId,
            WorkflowStepsRequestDTO request) {

        WorkflowVersion version = workflowVersionRepository
                .findById(versionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Workflow version not found"));

        if (version.getStatus() != WorkflowVersionStatus.DRAFT) {
            throw new IllegalArgumentException(
                    "Only draft versions can be modified");
        }

        validateWorkflowSteps(request.steps());

        workflowStepRepository.deleteByWorkflowVersionId(versionId);

        List<WorkflowStep> steps = new ArrayList<>();

        for (int i = 0; i < request.steps().size(); i++) {

            WorkflowStepRequestDTO stepRequest = request.steps().get(i);

            Role approverRole = getEligibleApproverRole(
                    stepRequest.approverRoleId());

            WorkflowStep step = new WorkflowStep();

            step.setWorkflowVersion(version);
            step.setStepOrder(i + 1);
            step.setApproverRole(approverRole);

            step.setStepName(
                    stepRequest.stepName() != null
                            && !stepRequest.stepName().isBlank()
                                    ? stepRequest.stepName()
                                    : approverRole.getName() + " Approval");

            steps.add(step);
        }

        return workflowStepRepository.saveAll(steps);
    }

    public void validateDraftForPublishing(Long versionId) {

        WorkflowVersion version = workflowVersionRepository
                .findById(versionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Workflow version not found"));

        if (version.getStatus() != WorkflowVersionStatus.DRAFT) {
            throw new IllegalArgumentException(
                    "Only draft versions can be published");
        }

        List<WorkflowStep> steps = workflowStepRepository
                .findByWorkflowVersionIdOrderByStepOrderAsc(versionId);

        if (steps.isEmpty()) {
            throw new IllegalArgumentException(
                    "Cannot publish a workflow without approval steps");
        }

        Set<Long> usedRoleIds = new HashSet<>();

        for (int i = 0; i < steps.size(); i++) {

            WorkflowStep step = steps.get(i);

            if (step.getStepOrder() != i + 1) {
                throw new IllegalArgumentException(
                        "Workflow step order is invalid");
            }

            Role role = step.getApproverRole();

            validateApproverRole(role);

            if (!usedRoleIds.add(role.getId())) {
                throw new IllegalArgumentException(
                        "Duplicate approver role: " + role.getName());
            }
        }
    }

    @Transactional
    public WorkflowVersion publishWorkflow(Long versionId) {

        // Step 1: Validate the draft and its approval steps
        validateDraftForPublishing(versionId);

        // Step 2: Retrieve the workflow version
        WorkflowVersion version = workflowVersionRepository
                .findById(versionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Workflow version not found"));

        // Step 3: Mark the version as published
        version.setStatus(WorkflowVersionStatus.PUBLISHED);
        version.setPublishedAt(LocalDateTime.now());

        workflowVersionRepository.save(version);

        // Step 4: Deploy the generated BPMN process to Flowable
        workflowDeploymentService.deployWorkflow(versionId);

        // Step 5: Return the published version
        return version;
    }

    // 8. Delete an unpublished draft version
    @Transactional
    public void deleteDraftVersion(Long versionId) {

        WorkflowVersion version = workflowVersionRepository
                .findById(versionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Workflow version not found"));

        if (version.getStatus() != WorkflowVersionStatus.DRAFT) {
            throw new IllegalArgumentException(
                    "Only unpublished draft versions can be deleted");
        }

        // Delete the draft's approval steps first
        workflowStepRepository.deleteByWorkflowVersionId(versionId);

        // Then delete the draft version
        workflowVersionRepository.delete(version);
    }

    // 9. Deactivate a workflow
    @Transactional
    public void deactivateWorkflow(Long workflowId) {

        WorkflowDefinition definition = workflowDefinitionRepository
                .findById(workflowId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Workflow definition not found"));

        if (!definition.isActive()) {
            throw new IllegalArgumentException(
                    "Workflow is already inactive");
        }

        definition.setActive(false);

        workflowDefinitionRepository.save(definition);
    }

    // 10. Reactivate a workflow
    @Transactional
    public void activateWorkflow(Long workflowId) {

        WorkflowDefinition definition = workflowDefinitionRepository
                .findById(workflowId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Workflow definition not found"));

        if (definition.isActive()) {
            throw new IllegalArgumentException(
                    "Workflow is already active");
        }

        definition.setActive(true);

        workflowDefinitionRepository.save(definition);
    }

    private Role getEligibleApproverRole(Long roleId) {

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Approver role not found: " + roleId));

        validateApproverRole(role);

        return role;
    }

    public void validateApproverRole(Role role) {

        if (role == null) {
            throw new IllegalArgumentException(
                    "Approver role is required");
        }

        if (!role.isActive()) {
            throw new IllegalArgumentException(
                    "Inactive role cannot be used as an approver: "
                            + role.getName());
        }

        if ("MEMBER".equalsIgnoreCase(role.getName())) {
            throw new IllegalArgumentException(
                    "MEMBER role cannot be used as an approver");
        }
    }
}
