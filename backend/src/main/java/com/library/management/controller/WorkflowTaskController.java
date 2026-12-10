
package com.library.management.controller;

import com.library.management.dto.WorkflowTaskDecisionRequestDTO;
import com.library.management.service.WorkflowTaskService;
import com.library.management.service.WorkflowTaskService.PendingWorkflowTask;

import jakarta.validation.Valid;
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

    @GetMapping("/my-tasks")
    public ResponseEntity<List<PendingWorkflowTask>> getMyPendingTasks() {

        return ResponseEntity.ok(
                workflowTaskService.getMyPendingTasks());
    }

    // Approve a workflow task
    @PostMapping("/{taskId}/approve")
    public ResponseEntity<Map<String, String>> approveTask(
            @PathVariable String taskId,
            @Valid @RequestBody WorkflowTaskDecisionRequestDTO request) {

        workflowTaskService.approveTask(taskId, request.comments());

        return ResponseEntity.ok(
                Map.of("message", "Workflow task approved successfully"));
    }

    // Reject a workflow task
    @PostMapping("/{taskId}/reject")
    public ResponseEntity<Map<String, String>> rejectTask(
            @PathVariable String taskId,
            @Valid @RequestBody WorkflowTaskDecisionRequestDTO request) {

        workflowTaskService.rejectTask(taskId, request.comments());

        return ResponseEntity.ok(
                Map.of("message", "Workflow task rejected successfully"));
    }
}
