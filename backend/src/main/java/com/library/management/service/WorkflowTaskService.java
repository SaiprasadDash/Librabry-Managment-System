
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
    private final BookService bookService;

    public WorkflowTaskService(
            TaskService taskService,
            UserRepository userRepository,
            WorkflowInstanceRepository workflowInstanceRepository,
            BookDeleteRequestRepository bookDeleteRequestRepository,
            BookService bookService) {

        this.taskService = taskService;
        this.userRepository = userRepository;
        this.workflowInstanceRepository = workflowInstanceRepository;
        this.bookDeleteRequestRepository = bookDeleteRequestRepository;
        this.bookService = bookService;
    }

    // Response structure for pending approval tasks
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

    // Get the currently authenticated user from the database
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

    // Retrieve pending tasks assigned to the current user's role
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
                .map(task -> convertToPendingTask(task, user.getId()))
                .filter(task -> task != null)
                .toList();
    }

    // Convert Flowable task into application response
    private PendingWorkflowTask convertToPendingTask(Task task, Long currentUserId) {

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

        // Do not show a request to the person who submitted it
        // if (request.getRequestedBy().getId().equals(currentUserId)) {
        // return null;
        // }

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

    // Approve a workflow task
    @Transactional
    public void approveTask(String taskId) {

        completeTask(taskId, true);
    }

    // Reject a workflow task
    @Transactional
    public void rejectTask(String taskId) {

        completeTask(taskId, false);
    }

    // Common approval and rejection logic
    private void completeTask(String taskId, boolean approved) {

        User user = getCurrentUser();

        String roleName = user.getRole().getName();

        // Verify that this task belongs to the user's candidate group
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

        // Find the application workflow instance
        WorkflowInstance workflowInstance = workflowInstanceRepository
                .findByProcessInstanceIdForUpdate(task.getProcessInstanceId())
                .orElseThrow(() -> new IllegalStateException(
                        "Workflow instance not found"));

        if (workflowInstance.getStatus() != WorkflowInstanceStatus.RUNNING) {
            throw new IllegalStateException(
                    "This workflow is no longer running");
        }

        // Lock the related deletion request
        BookDeleteRequest request = bookDeleteRequestRepository
                .findByIdForUpdate(workflowInstance.getBusinessReferenceId())
                .orElseThrow(() -> new IllegalStateException(
                        "Book deletion request not found"));

        if (request.getStatus() != DeleteRequestStatus.PENDING) {
            throw new IllegalStateException(
                    "This deletion request has already been reviewed");
        }

        // Prevent the requester from approving or rejecting their own request
        // if (request.getRequestedBy().getId().equals(user.getId())) {
        // throw new IllegalStateException(
        // "You cannot review your own deletion request");
        // }

        // Complete the Flowable task with the approval decision
        taskService.complete(
                task.getId(),
                Map.of("approved", approved));

        // Handle rejection immediately
        if (!approved) {

            workflowInstance.setStatus(WorkflowInstanceStatus.REJECTED);

            request.setStatus(DeleteRequestStatus.REJECTED);
            request.setReviewedBy(user);
            request.setReviewedAt(LocalDateTime.now());

            workflowInstance.setCompletedAt(LocalDateTime.now());

            workflowInstanceRepository.save(workflowInstance);
            bookDeleteRequestRepository.save(request);

            return;
        }

        // Check whether another approval task is still pending
        long remainingTasks = taskService.createTaskQuery()
                .processInstanceId(task.getProcessInstanceId())
                .count();

        // No remaining tasks means all approval steps are completed
        if (remainingTasks == 0) {

            Long bookId = request.getRequestedBookId();

            // Remove the book relationship from deletion request history
            bookDeleteRequestRepository.detachBookReferences(bookId);
            request.setBook(null);

            // Delete the book using existing safety checks
            bookService.deleteBook(bookId);

            // Mark workflow as approved
            workflowInstance.setStatus(WorkflowInstanceStatus.APPROVED);
            workflowInstance.setCompletedAt(LocalDateTime.now());

            // Update deletion request
            request.setStatus(DeleteRequestStatus.APPROVED);
            request.setReviewedBy(user);
            request.setReviewedAt(LocalDateTime.now());

            workflowInstanceRepository.save(workflowInstance);
            bookDeleteRequestRepository.save(request);
        }
    }
}
