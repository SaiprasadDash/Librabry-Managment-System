
package com.library.management.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "workflow_approval_history", indexes = {
        @Index(name = "idx_approval_history_request", columnList = "request_id"),
        @Index(name = "idx_approval_history_instance", columnList = "workflow_instance_id")
})
public class WorkflowApprovalHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // The book deletion request being reviewed
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private BookDeleteRequest request;

    // The workflow execution associated with this decision
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workflow_instance_id", nullable = false)
    private WorkflowInstance workflowInstance;

    // Approval step number, e.g. 1, 2, 3
    @Column(name = "step_order", nullable = false)
    private Integer stepOrder;

    // Snapshot of the role name at the time of review
    @Column(name = "role_name", nullable = false, length = 100)
    private String roleName;

    // User who approved or rejected
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by", nullable = false)
    private User reviewedBy;

    // APPROVED or REJECTED
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApprovalDecision decision;

    // Optional approval or rejection explanation
    @Column(length = 1000)
    private String comments;

    // Flowable task ID for tracing the decision
    @Column(name = "flowable_task_id", nullable = false, unique = true)
    private String flowableTaskId;

    @Column(name = "reviewed_at", nullable = false)
    private LocalDateTime reviewedAt;

    @PrePersist
    protected void onCreate() {
        reviewedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public BookDeleteRequest getRequest() {
        return request;
    }

    public void setRequest(BookDeleteRequest request) {
        this.request = request;
    }

    public WorkflowInstance getWorkflowInstance() {
        return workflowInstance;
    }

    public void setWorkflowInstance(WorkflowInstance workflowInstance) {
        this.workflowInstance = workflowInstance;
    }

    public Integer getStepOrder() {
        return stepOrder;
    }

    public void setStepOrder(Integer stepOrder) {
        this.stepOrder = stepOrder;
    }

    public String getRoleName() {
        return roleName;
    }

    public void setRoleName(String roleName) {
        this.roleName = roleName;
    }

    public User getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(User reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public ApprovalDecision getDecision() {
        return decision;
    }

    public void setDecision(ApprovalDecision decision) {
        this.decision = decision;
    }

    public String getComments() {
        return comments;
    }

    public void setComments(String comments) {
        this.comments = comments;
    }

    public String getFlowableTaskId() {
        return flowableTaskId;
    }

    public void setFlowableTaskId(String flowableTaskId) {
        this.flowableTaskId = flowableTaskId;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }
}
