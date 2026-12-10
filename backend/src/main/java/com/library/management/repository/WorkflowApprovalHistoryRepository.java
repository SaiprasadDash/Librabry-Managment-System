
package com.library.management.repository;

import com.library.management.entity.WorkflowApprovalHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WorkflowApprovalHistoryRepository
        extends JpaRepository<WorkflowApprovalHistory, Long> {

    // Get the complete approval history of a deletion request
    List<WorkflowApprovalHistory> findByRequest_IdOrderByReviewedAtAsc(
            Long requestId);

    // Get all decisions belonging to a workflow execution
    List<WorkflowApprovalHistory> findByWorkflowInstance_IdOrderByReviewedAtAsc(
            Long workflowInstanceId);
}
