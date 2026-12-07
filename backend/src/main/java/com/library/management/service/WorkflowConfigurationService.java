package com.library.management.service;

import com.library.management.dto.WorkflowDefinitionRequestDTO;
import com.library.management.dto.WorkflowStepRequestDTO;
import com.library.management.dto.WorkflowStepsRequestDTO;
import com.library.management.entity.Role;
import com.library.management.entity.WorkflowDefinition;
import com.library.management.entity.WorkflowStep;
import com.library.management.entity.WorkflowVersion;
import com.library.management.entity.WorkflowVersionStatus;
import com.library.management.repository.WorkflowDefinitionRepository;
import com.library.management.repository.WorkflowStepRepository;
import com.library.management.repository.WorkflowVersionRepository;

import org.springframework.transaction.annotation.Transactional;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class WorkflowConfigurationService {

    private final WorkflowVersionRepository workflowVersionRepository;
    private final WorkflowDefinitionRepository workflowDefinitionRepository;
    private final WorkflowStepRepository workflowStepRepository;

    public WorkflowConfigurationService(
            WorkflowDefinitionRepository workflowDefinitionRepository,
            WorkflowVersionRepository workflowVersionRepository,
            WorkflowStepRepository workflowStepRepository) {

        this.workflowDefinitionRepository = workflowDefinitionRepository;
        this.workflowVersionRepository = workflowVersionRepository;
        this.workflowStepRepository = workflowStepRepository;
    }

    public void validateWorkflowSteps(List<WorkflowStepRequestDTO> steps) {

        Set<Role> usedRoles = new HashSet<>();

        for (WorkflowStepRequestDTO step : steps) {

            validateApproverRole(step.approverRole());

            if (!usedRoles.add(step.approverRole())) {
                throw new IllegalArgumentException(
                        "Duplicate approver role: " + step.approverRole());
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

            WorkflowStep step = new WorkflowStep();

            step.setWorkflowVersion(version);
            step.setStepOrder(i + 1);
            step.setApproverRole(stepRequest.approverRole());
            step.setStepName(
                    stepRequest.stepName() != null
                            && !stepRequest.stepName().isBlank()
                                    ? stepRequest.stepName()
                                    : stepRequest.approverRole() + " Approval");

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

        Set<Role> usedRoles = new HashSet<>();

        for (int i = 0; i < steps.size(); i++) {

            WorkflowStep step = steps.get(i);

            if (step.getStepOrder() != i + 1) {
                throw new IllegalArgumentException(
                        "Workflow step order is invalid");
            }

            validateApproverRole(step.getApproverRole());

            if (!usedRoles.add(step.getApproverRole())) {
                throw new IllegalArgumentException(
                        "Duplicate approver role: " + step.getApproverRole());
            }
        }
    }

    private static final Set<Role> ALLOWED_APPROVER_ROLES = Set.of(
            Role.ADMIN,
            Role.MANAGER,
            Role.LIBRARIAN);

    public void validateApproverRole(Role role) {

        if (!ALLOWED_APPROVER_ROLES.contains(role)) {
            throw new IllegalArgumentException(
                    "Invalid approver role: " + role);
        }
    }
}