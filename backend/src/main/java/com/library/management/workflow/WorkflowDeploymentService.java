package com.library.management.workflow;

import org.flowable.engine.RepositoryService;
import org.flowable.engine.repository.ProcessDefinition;
import org.springframework.stereotype.Service;
import com.library.management.entity.WorkflowVersion;
import com.library.management.service.BpmnGeneratorService;
import org.flowable.engine.repository.Deployment;

@Service
public class WorkflowDeploymentService {

        private final RepositoryService repositoryService;
        private final BpmnGeneratorService bpmnGeneratorService;

        public WorkflowDeploymentService(RepositoryService repositoryService,
                        BpmnGeneratorService bpmnGeneratorService) {
                this.repositoryService = repositoryService;
                this.bpmnGeneratorService = bpmnGeneratorService;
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

        public String deployWorkflow(Long versionId) {

                // Retrieve and validate the published version
                WorkflowVersion version = bpmnGeneratorService.getPublishedVersion(versionId);

                // Generate the unique process key
                String processKey = version.getWorkflowDefinition().getWorkflowKey()
                                + "_V" + version.getVersionNumber();

                // Prevent deploying the same workflow version twice
                ProcessDefinition existingDefinition = repositoryService
                                .createProcessDefinitionQuery()
                                .processDefinitionKey(processKey)
                                .singleResult();

                if (existingDefinition != null) {
                        return "Workflow version is already deployed. Process ID: "
                                        + existingDefinition.getId();
                }

                // Generate BPMN XML
                byte[] bpmnXml = bpmnGeneratorService.generateBpmnXml(versionId);

                // Generate a deployment filename
                String fileName = processKey + ".bpmn20.xml";

                // Deploy the generated BPMN XML
                Deployment deployment = repositoryService
                                .createDeployment()
                                .name(processKey)
                                .addBytes(fileName, bpmnXml)
                                .deploy();

                return "Workflow deployed successfully. Deployment ID: "
                                + deployment.getId();
        }
}