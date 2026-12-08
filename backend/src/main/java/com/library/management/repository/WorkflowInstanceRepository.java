package com.library.management.repository;

import com.library.management.entity.WorkflowInstance;
import com.library.management.entity.WorkflowInstanceStatus;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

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

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT w FROM WorkflowInstance w
                        WHERE w.processInstanceId = :processInstanceId
                        """)
        Optional<WorkflowInstance> findByProcessInstanceIdForUpdate(
                        @Param("processInstanceId") String processInstanceId);
}