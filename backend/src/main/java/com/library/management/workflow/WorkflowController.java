package com.library.management.workflow;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/workflows")
public class WorkflowController {

    private final WorkflowDeploymentService workflowDeploymentService;

    public WorkflowController(WorkflowDeploymentService workflowDeploymentService) {
        this.workflowDeploymentService = workflowDeploymentService;
    }

    @GetMapping("/book-deletion/status")
    public String getBookDeletionWorkflowStatus() {
        return workflowDeploymentService.getBookDeletionProcessStatus();
    }
}