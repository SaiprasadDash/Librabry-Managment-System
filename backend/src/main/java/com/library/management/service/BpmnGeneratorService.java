package com.library.management.service;

import com.library.management.repository.WorkflowVersionRepository;
import com.library.management.entity.WorkflowStep;
import com.library.management.entity.WorkflowVersion;
import com.library.management.entity.WorkflowVersionStatus;
import com.library.management.repository.WorkflowStepRepository;
import org.flowable.bpmn.model.Process;
import org.flowable.bpmn.model.SequenceFlow;
import org.flowable.bpmn.model.StartEvent;
import org.flowable.bpmn.model.UserTask;
import org.flowable.bpmn.model.EndEvent;
import org.flowable.bpmn.model.ExclusiveGateway;
import org.flowable.bpmn.converter.BpmnXMLConverter;

import org.flowable.bpmn.model.BpmnModel;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class BpmnGeneratorService {

    private final WorkflowVersionRepository workflowVersionRepository;
    private final WorkflowStepRepository workflowStepRepository;

    public BpmnGeneratorService(
            WorkflowVersionRepository workflowVersionRepository,
            WorkflowStepRepository workflowStepRepository) {

        this.workflowVersionRepository = workflowVersionRepository;
        this.workflowStepRepository = workflowStepRepository;
    }

    public WorkflowVersion getPublishedVersion(Long versionId) {

        WorkflowVersion version = workflowVersionRepository
                .findById(versionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Workflow version not found"));

        if (version.getStatus() != WorkflowVersionStatus.PUBLISHED) {
            throw new IllegalArgumentException(
                    "Cannot generate BPMN for an unpublished workflow version");
        }

        return version;
    }

    public List<WorkflowStep> getPublishedSteps(Long versionId) {

        // First verify that the version is published
        getPublishedVersion(versionId);

        // Retrieve steps in ascending order
        List<WorkflowStep> steps = workflowStepRepository
                .findByWorkflowVersionIdOrderByStepOrderAsc(versionId);

        if (steps.isEmpty()) {
            throw new IllegalArgumentException(
                    "Published workflow has no approval steps");
        }

        return steps;
    }

    public BpmnModel createBaseProcess(WorkflowVersion version) {

        BpmnModel model = new BpmnModel();

        Process process = new Process();

        process.setId(
                version.getWorkflowDefinition().getWorkflowKey()
                        + "_V" + version.getVersionNumber());

        process.setName(
                version.getWorkflowDefinition().getName()
                        + " - Version " + version.getVersionNumber());

        process.setExecutable(true);

        StartEvent startEvent = new StartEvent();
        startEvent.setId("startEvent");
        startEvent.setName("Workflow Started");

        process.addFlowElement(startEvent);

        model.addProcess(process);

        return model;
    }

    public void addApprovalTasks(
            BpmnModel model,
            List<WorkflowStep> steps) {

        Process process = model.getMainProcess();

        for (WorkflowStep step : steps) {

            UserTask userTask = new UserTask();

            userTask.setId("approvalTask_" + step.getStepOrder());

            userTask.setName(step.getStepName());

            userTask.setCandidateGroups(
                    List.of(step.getApproverRole().getName()));

            process.addFlowElement(userTask);
        }
    }

    public void connectApprovalTasks(
            BpmnModel model,
            List<WorkflowStep> steps) {

        Process process = model.getMainProcess();

        if (steps.isEmpty()) {
            throw new IllegalArgumentException(
                    "Workflow must contain at least one approval step");
        }

        String firstTaskId = "approvalTask_" + steps.get(0).getStepOrder();

        SequenceFlow sequenceFlow = new SequenceFlow();

        sequenceFlow.setId("flow_start_to_first_task");
        sequenceFlow.setSourceRef("startEvent");
        sequenceFlow.setTargetRef(firstTaskId);

        process.addFlowElement(sequenceFlow);
    }

    public void addEndEvent(BpmnModel model) {

        Process process = model.getMainProcess();

        EndEvent endEvent = new EndEvent();

        endEvent.setId("endEvent");
        endEvent.setName("Workflow Completed");

        process.addFlowElement(endEvent);
    }

    public void addApprovalGateways(
            BpmnModel model,
            List<WorkflowStep> steps) {

        Process process = model.getMainProcess();

        for (WorkflowStep step : steps) {

            ExclusiveGateway gateway = new ExclusiveGateway();

            gateway.setId("approvalGateway_" + step.getStepOrder());

            gateway.setName("Approval Decision - " + step.getApproverRole().getName());

            process.addFlowElement(gateway);
        }
    }

    public void addRejectedEndEvent(BpmnModel model) {

        Process process = model.getMainProcess();

        EndEvent rejectedEndEvent = new EndEvent();

        rejectedEndEvent.setId("rejectedEndEvent");

        rejectedEndEvent.setName("Workflow Rejected");

        process.addFlowElement(rejectedEndEvent);
    }

    public void connectTasksToGateways(
            BpmnModel model,
            List<WorkflowStep> steps) {

        Process process = model.getMainProcess();

        for (WorkflowStep step : steps) {

            String taskId = "approvalTask_" + step.getStepOrder();

            String gatewayId = "approvalGateway_" + step.getStepOrder();

            SequenceFlow sequenceFlow = new SequenceFlow();

            sequenceFlow.setId(
                    "flow_" + taskId + "_to_" + gatewayId);

            sequenceFlow.setSourceRef(taskId);
            sequenceFlow.setTargetRef(gatewayId);

            process.addFlowElement(sequenceFlow);
        }
    }

    public void connectGatewayToNextStep(
            BpmnModel model,
            List<WorkflowStep> steps) {

        Process process = model.getMainProcess();

        for (int i = 0; i < steps.size(); i++) {

            WorkflowStep currentStep = steps.get(i);

            String gatewayId = "approvalGateway_" + currentStep.getStepOrder();

            String targetId;

            if (i < steps.size() - 1) {

                WorkflowStep nextStep = steps.get(i + 1);

                targetId = "approvalTask_" + nextStep.getStepOrder();

            } else {

                targetId = "endEvent";
            }

            SequenceFlow approvedFlow = new SequenceFlow();

            approvedFlow.setId(
                    "flow_" + gatewayId + "_to_" + targetId);

            approvedFlow.setSourceRef(gatewayId);
            approvedFlow.setTargetRef(targetId);

            approvedFlow.setName("Approved");

            approvedFlow.setConditionExpression(
                    "${approved == true}");

            process.addFlowElement(approvedFlow);
        }
    }

    public void connectGatewayToRejectedEnd(
            BpmnModel model,
            List<WorkflowStep> steps) {

        Process process = model.getMainProcess();

        for (int i = 0; i < steps.size(); i++) {

            WorkflowStep currentStep = steps.get(i);

            String gatewayId = "approvalGateway_" + currentStep.getStepOrder();

            String targetId;

            if (i > 0) {
                // Roll back to the previous approval task
                WorkflowStep previousStep = steps.get(i - 1);

                targetId = "approvalTask_" + previousStep.getStepOrder();

            } else {
                // First node rejection permanently terminates workflow
                targetId = "rejectedEndEvent";
            }

            SequenceFlow rejectedFlow = new SequenceFlow();

            rejectedFlow.setId(
                    "flow_" + gatewayId + "_to_" + targetId);

            rejectedFlow.setSourceRef(gatewayId);
            rejectedFlow.setTargetRef(targetId);

            rejectedFlow.setName("Rejected - Rollback");

            rejectedFlow.setConditionExpression(
                    "${approved == false}");

            process.addFlowElement(rejectedFlow);
        }
    }

    public BpmnModel generateBpmnModel(Long versionId) {

        // 1. Retrieve the published workflow version
        WorkflowVersion version = getPublishedVersion(versionId);

        // 2. Retrieve its approval steps in order
        List<WorkflowStep> steps = getPublishedSteps(versionId);

        // 3. Create the basic process with Start Event
        BpmnModel model = createBaseProcess(version);

        // 4. Create all approval tasks
        addApprovalTasks(model, steps);

        // 5. Create an approval gateway after every task
        addApprovalGateways(model, steps);

        // 6. Create successful and rejected End Events
        addEndEvent(model);
        addRejectedEndEvent(model);

        // 7. Connect Start Event to the first approval task
        connectApprovalTasks(model, steps);

        // 8. Connect every approval task to its gateway
        connectTasksToGateways(model, steps);

        // 9. Connect gateways to the next task or successful End Event
        connectGatewayToNextStep(model, steps);

        // 10. Connect gateways to the rejected End Event
        connectGatewayToRejectedEnd(model, steps);

        return model;
    }

    public byte[] generateBpmnXml(Long versionId) {

        // Generate the BPMN Java model
        BpmnModel model = generateBpmnModel(versionId);

        // Create the XML converter
        BpmnXMLConverter converter = new BpmnXMLConverter();

        // Convert the model into BPMN XML bytes
        return converter.convertToXML(model);
    }
}