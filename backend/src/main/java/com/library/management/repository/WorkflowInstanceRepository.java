package com.library.management.repository;

import com.library.management.entity.WorkflowInstance;
import com.library.management.entity.WorkflowInstanceStatus;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.List;

public interface WorkflowInstanceRepository
                extends JpaRepository<WorkflowInstance, Long> {

        Optional<WorkflowInstance> findByProcessInstanceId(String processInstanceId);

        Optional<WorkflowInstance> findByBusinessTypeAndBusinessReferenceId(
                        String businessType,
                        Long businessReferenceId);

        List<WorkflowInstance> findByStatus(WorkflowInstanceStatus status);

        boolean existsByBusinessTypeAndBusinessReferenceId(
                        String businessType,
                        Long businessReferenceId);
}