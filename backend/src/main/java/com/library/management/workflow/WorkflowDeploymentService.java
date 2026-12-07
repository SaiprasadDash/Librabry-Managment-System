package com.library.management.workflow;

import org.flowable.engine.RepositoryService;
import org.flowable.engine.repository.ProcessDefinition;
import org.springframework.stereotype.Service;

@Service
public class WorkflowDeploymentService {

    private final RepositoryService repositoryService;

    public WorkflowDeploymentService(RepositoryService repositoryService) {
        this.repositoryService = repositoryService;
    }

    public String getBookDeletionProcessStatus() {

        ProcessDefinition processDefinition = repositoryService
                .createProcessDefinitionQuery()
                .processDefinitionKey("bookDeletionProcess")
                .latestVersion()
                .singleResult();

        if (processDefinition == null) {
            return "Book deletion workflow is not deployed";
        }

        return "Book deletion workflow deployed successfully. Version: "
                + processDefinition.getVersion()
                + ", ID: "
                + processDefinition.getId();
    }
}