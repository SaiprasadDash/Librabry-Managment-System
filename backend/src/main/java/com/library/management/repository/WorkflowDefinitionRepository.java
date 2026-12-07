package com.library.management.repository;

import com.library.management.entity.WorkflowDefinition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WorkflowDefinitionRepository
        extends JpaRepository<WorkflowDefinition, Long> {

    Optional<WorkflowDefinition> findByWorkflowKey(String workflowKey);

    boolean existsByWorkflowKey(String workflowKey);
}