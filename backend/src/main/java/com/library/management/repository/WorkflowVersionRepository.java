package com.library.management.repository;

import com.library.management.entity.WorkflowVersion;
import com.library.management.entity.WorkflowVersionStatus;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WorkflowVersionRepository
        extends JpaRepository<WorkflowVersion, Long> {

    List<WorkflowVersion> findByWorkflowDefinitionIdOrderByVersionNumberDesc(
            Long workflowDefinitionId);

    Optional<WorkflowVersion> findFirstByWorkflowDefinitionIdAndStatusOrderByVersionNumberDesc(
            Long workflowDefinitionId,
            WorkflowVersionStatus status);

    boolean existsByWorkflowDefinitionIdAndVersionNumber(
            Long workflowDefinitionId,
            Integer versionNumber);

    Optional<WorkflowVersion> findFirstByWorkflowDefinition_WorkflowKeyAndStatusOrderByVersionNumberDesc(
            String workflowKey,
            WorkflowVersionStatus status);
}