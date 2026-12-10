
package com.library.management.service;

import com.library.management.entity.*;
import com.library.management.repository.*;

import org.flowable.engine.TaskService;
import org.flowable.task.api.Task;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class WorkflowTaskService {

        private final TaskService taskService;
        private final UserRepository userRepository;
        private final WorkflowInstanceRepository workflowInstanceRepository;
        private final BookDeleteRequestRepository bookDeleteRequestRepository;
        private final WorkflowApprovalHistoryRepository approvalHistoryRepository;
        private final BookService bookService;

        public WorkflowTaskService(
                        TaskService taskService,
                        UserRepository userRepository,
                        WorkflowInstanceRepository workflowInstanceRepository,
                        BookDeleteRequestRepository bookDeleteRequestRepository,
                        WorkflowApprovalHistoryRepository approvalHistoryRepository,
                        BookService bookService) {

                this.taskService = taskService;
                this.userRepository = userRepository;
                this.workflowInstanceRepository = workflowInstanceRepository;
                this.bookDeleteRequestRepository = bookDeleteRequestRepository;
                this.approvalHistoryRepository = approvalHistoryRepository;
                this.bookService = bookService;
        }

        public record PendingWorkflowTask(
                        String taskId,
                        String taskName,
                        String processInstanceId,
                        Long requestId,
                        String bookTitle,
                        String isbn,
                        String reason,
                        String requestedBy,
                        LocalDateTime requestedAt) {
        }

        private User getCurrentUser() {

                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

                if (authentication == null
                                || !authentication.isAuthenticated()
                                || "anonymousUser".equals(authentication.getName())) {

                        throw new IllegalStateException("User is not authenticated");
                }

                User user = userRepository.findByEmail(authentication.getName())
                                .orElseThrow(() -> new IllegalStateException(
                                                "Authenticated user not found"));

                if (!user.isEnabled()) {
                        throw new IllegalStateException("User account is disabled");
                }

                if (!user.getRole().isActive()) {
                        throw new IllegalStateException("User role is inactive");
                }

                return user;
        }

        @Transactional(readOnly = true)
        public List<PendingWorkflowTask> getMyPendingTasks() {

                User user = getCurrentUser();

                String roleName = user.getRole().getName();

                List<Task> tasks = taskService.createTaskQuery()
                                .taskCandidateGroup(roleName)
                                .list();

                return tasks.stream()
                                .filter(task -> task.getTaskDefinitionKey()
                                                .startsWith("approvalTask_"))
                                .map(this::convertToPendingTask)
                                .filter(task -> task != null)
                                .toList();
        }

        @Transactional
        public void approveTask(String taskId, String comments) {

                completeTask(taskId, true, comments);
        }

        @Transactional
        public void rejectTask(String taskId, String comments) {

                if (comments == null || comments.isBlank()) {
                        throw new IllegalArgumentException(
                                        "Rejection reason is required");
                }

                completeTask(taskId, false, comments);
        }

        private void completeTask(
                        String taskId,
                        boolean approved,
                        String comments) {

                User user = getCurrentUser();

                String roleName = user.getRole().getName();

                // Verify that this task belongs to the user's role.
                Task task = taskService.createTaskQuery()
                                .taskId(taskId)
                                .taskCandidateGroup(roleName)
                                .singleResult();

                if (task == null) {
                        throw new IllegalStateException(
                                        "Task not found or you are not authorized to complete it");
                }

                if (!task.getTaskDefinitionKey().startsWith("approvalTask_")) {
                        throw new IllegalStateException(
                                        "This is not a valid approval task");
                }

                // Extract the workflow step number from the BPMN task ID.
                String taskDefinitionKey = task.getTaskDefinitionKey();

                int stepOrder;

                try {
                        stepOrder = Integer.parseInt(
                                        taskDefinitionKey.substring("approvalTask_".length()));
                } catch (NumberFormatException exception) {
                        throw new IllegalStateException(
                                        "Invalid workflow approval step");
                }

                WorkflowInstance workflowInstance = workflowInstanceRepository
                                .findByProcessInstanceIdForUpdate(task.getProcessInstanceId())
                                .orElseThrow(() -> new IllegalStateException(
                                                "Workflow instance not found"));

                if (workflowInstance.getStatus() != WorkflowInstanceStatus.RUNNING) {
                        throw new IllegalStateException(
                                        "This workflow is no longer running");
                }

                BookDeleteRequest request = bookDeleteRequestRepository
                                .findByIdForUpdate(workflowInstance.getBusinessReferenceId())
                                .orElseThrow(() -> new IllegalStateException(
                                                "Book deletion request not found"));

                if (request.getStatus() != DeleteRequestStatus.PENDING) {
                        throw new IllegalStateException(
                                        "This deletion request has already been reviewed");
                }

                // Create a permanent history record for this decision.
                WorkflowApprovalHistory history = new WorkflowApprovalHistory();

                history.setRequest(request);
                history.setWorkflowInstance(workflowInstance);
                history.setStepOrder(stepOrder);
                history.setRoleName(roleName);
                history.setReviewedBy(user);
                history.setDecision(
                                approved
                                                ? ApprovalDecision.APPROVED
                                                : ApprovalDecision.REJECTED);
                history.setComments(comments);
                history.setFlowableTaskId(task.getId());

                approvalHistoryRepository.save(history);

                // Complete the Flowable task.
                // BPMN decides whether to move forward, roll back or terminate.
                taskService.complete(
                                task.getId(),
                                Map.of("approved", approved));

                long remainingTasks = taskService.createTaskQuery()
                                .processInstanceId(task.getProcessInstanceId())
                                .count();

                // REJECTION
                if (!approved) {

                        // Intermediate rejection: rollback task is waiting.
                        if (remainingTasks > 0) {
                                return;
                        }

                        // First approval node rejected.
                        workflowInstance.setStatus(
                                        WorkflowInstanceStatus.REJECTED);

                        workflowInstance.setCompletedAt(LocalDateTime.now());

                        request.setStatus(DeleteRequestStatus.REJECTED);
                        request.setReviewedBy(user);
                        request.setReviewedAt(LocalDateTime.now());

                        workflowInstanceRepository.save(workflowInstance);
                        bookDeleteRequestRepository.save(request);

                        return;
                }

                // APPROVAL
                // Another approval task is waiting.
                if (remainingTasks > 0) {
                        return;
                }

                // All approval steps completed successfully.
                Long bookId = request.getRequestedBookId();

                bookDeleteRequestRepository.detachBookReferences(bookId);

                request.setBook(null);

                bookService.deleteBook(bookId);

                workflowInstance.setStatus(
                                WorkflowInstanceStatus.APPROVED);

                workflowInstance.setCompletedAt(LocalDateTime.now());

                request.setStatus(DeleteRequestStatus.APPROVED);
                request.setReviewedBy(user);
                request.setReviewedAt(LocalDateTime.now());

                workflowInstanceRepository.save(workflowInstance);
                bookDeleteRequestRepository.save(request);
        }

        private PendingWorkflowTask convertToPendingTask(Task task) {

                WorkflowInstance workflowInstance = workflowInstanceRepository
                                .findByProcessInstanceId(task.getProcessInstanceId())
                                .orElse(null);

                if (workflowInstance == null
                                || workflowInstance.getStatus() != WorkflowInstanceStatus.RUNNING) {
                        return null;
                }

                BookDeleteRequest request = bookDeleteRequestRepository
                                .findById(workflowInstance.getBusinessReferenceId())
                                .orElse(null);

                if (request == null
                                || request.getStatus() != DeleteRequestStatus.PENDING) {
                        return null;
                }

                return new PendingWorkflowTask(
                                task.getId(),
                                task.getName(),
                                task.getProcessInstanceId(),
                                request.getId(),
                                request.getBookTitle(),
                                request.getIsbn(),
                                request.getReason(),
                                request.getRequestedBy().getName(),
                                request.getRequestedAt());
        }
}
