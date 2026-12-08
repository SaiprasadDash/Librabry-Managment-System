
package com.library.management.controller;

import com.library.management.service.WorkflowTaskService;
import com.library.management.service.WorkflowTaskService.PendingWorkflowTask;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/workflow-tasks")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class WorkflowTaskController {

    private final WorkflowTaskService workflowTaskService;

    // Get pending tasks for the logged-in user's role
    @GetMapping("/my-tasks")
    public ResponseEntity<List<PendingWorkflowTask>> getMyPendingTasks() {

        return ResponseEntity.ok(
                workflowTaskService.getMyPendingTasks());
    }

    // Approve a workflow task
    @PostMapping("/{taskId}/approve")
    public ResponseEntity<Map<String, String>> approveTask(
            @PathVariable String taskId) {

        workflowTaskService.approveTask(taskId);

        return ResponseEntity.ok(
                Map.of("message", "Workflow task approved successfully"));
    }

    // Reject a workflow task
    @PostMapping("/{taskId}/reject")
    public ResponseEntity<Map<String, String>> rejectTask(
            @PathVariable String taskId) {

        workflowTaskService.rejectTask(taskId);

        return ResponseEntity.ok(
                Map.of("message", "Workflow task rejected successfully"));
    }
}
