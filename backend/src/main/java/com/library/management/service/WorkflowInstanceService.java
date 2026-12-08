package com.library.management.service;

import com.library.management.entity.*;
import com.library.management.repository.WorkflowVersionRepository;
import com.library.management.repository.WorkflowInstanceRepository;
import com.library.management.repository.BookDeleteRequestRepository;

import org.flowable.engine.runtime.ProcessInstance;
import org.springframework.transaction.annotation.Transactional;

import org.flowable.engine.RuntimeService;
import org.springframework.stereotype.Service;

@Service
public class WorkflowInstanceService {
        private final WorkflowVersionRepository workflowVersionRepository;
        private final WorkflowInstanceRepository workflowInstanceRepository;
        private final BookDeleteRequestRepository bookDeleteRequestRepository;
        private final RuntimeService runtimeService;

        public WorkflowInstanceService(
                        WorkflowVersionRepository workflowVersionRepository,
                        WorkflowInstanceRepository workflowInstanceRepository,
                        BookDeleteRequestRepository bookDeleteRequestRepository,
                        RuntimeService runtimeService) {

                this.workflowVersionRepository = workflowVersionRepository;
                this.workflowInstanceRepository = workflowInstanceRepository;
                this.bookDeleteRequestRepository = bookDeleteRequestRepository;
                this.runtimeService = runtimeService;
        }

        public WorkflowVersion getLatestPublishedWorkflow(String workflowKey) {

                return workflowVersionRepository
                                .findFirstByWorkflowDefinition_WorkflowKeyAndStatusOrderByVersionNumberDesc(
                                                workflowKey,
                                                WorkflowVersionStatus.PUBLISHED)
                                .orElseThrow(() -> new IllegalStateException(
                                                "No published workflow found for: " + workflowKey));
        }

        @Transactional
        public WorkflowInstance startBookDeletionWorkflow(Long requestId) {

                // 1. Find the book deletion request
                BookDeleteRequest request = bookDeleteRequestRepository.findByIdForUpdate(requestId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Delete request not found: " + requestId));

                // 2. Ensure the request is still pending
                if (request.getStatus() != DeleteRequestStatus.PENDING) {
                        throw new IllegalStateException(
                                        "Only pending deletion requests can start a workflow");
                }

                // 3. Prevent starting the same request twice
                if (workflowInstanceRepository.existsByBusinessTypeAndBusinessReferenceId(
                                "BOOK_DELETION", request.getId())) {
                        throw new IllegalStateException(
                                        "A workflow instance already exists for this deletion request");
                }

                // 4. Retrieve the latest published workflow version
                WorkflowVersion version = getLatestPublishedWorkflow("BOOK_DELETION");

                // 5. Generate the Flowable process key
                String processKey = version.getWorkflowDefinition().getWorkflowKey()
                                + "_V" + version.getVersionNumber();

                // 6. Create a unique business key
                String businessKey = "BOOK_DELETION:" + request.getId();

                // 7. Start the Flowable process
                ProcessInstance processInstance = runtimeService.startProcessInstanceByKey(
                                processKey,
                                businessKey);

                // 8. Create our application workflow instance
                WorkflowInstance workflowInstance = new WorkflowInstance();

                workflowInstance.setWorkflowVersion(version);
                workflowInstance.setProcessInstanceId(processInstance.getId());
                workflowInstance.setBusinessType("BOOK_DELETION");
                workflowInstance.setBusinessReferenceId(request.getId());
                workflowInstance.setStatus(WorkflowInstanceStatus.RUNNING);

                workflowInstanceRepository.save(workflowInstance);

                // 9. Link the Flowable process to the deletion request
                request.setProcessInstanceId(processInstance.getId());

                bookDeleteRequestRepository.save(request);

                return workflowInstance;
        }
}
