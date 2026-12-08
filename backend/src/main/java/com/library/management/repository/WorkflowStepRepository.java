package com.library.management.repository;

import com.library.management.entity.WorkflowStep;
import com.library.management.entity.WorkflowVersionStatus;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WorkflowStepRepository
                extends JpaRepository<WorkflowStep, Long> {

        List<WorkflowStep> findByWorkflowVersionIdOrderByStepOrderAsc(
                        Long workflowVersionId);

        void deleteByWorkflowVersionId(Long workflowVersionId);

        // boolean existsByApproverRoleIdAndWorkflowVersionStatus(
        // Long roleId,
        // WorkflowVersionStatus status);

        boolean existsByApproverRole_IdAndWorkflowVersion_Status(
                        Long roleId,
                        WorkflowVersionStatus status);
}