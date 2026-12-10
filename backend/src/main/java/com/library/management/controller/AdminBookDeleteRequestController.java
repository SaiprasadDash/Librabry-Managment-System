
package com.library.management.controller;

import com.library.management.dto.BookDeleteRequestResponseDTO;
import com.library.management.entity.DeleteRequestStatus;
import com.library.management.repository.BookDeleteRequestRepository;
import com.library.management.repository.WorkflowApprovalHistoryRepository;
import com.library.management.entity.WorkflowApprovalHistory;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/book-delete-requests")
@RequiredArgsConstructor
public class AdminBookDeleteRequestController {

        private final BookDeleteRequestRepository requestRepository;
        private final WorkflowApprovalHistoryRepository approvalHistoryRepository;

        @GetMapping
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<List<BookDeleteRequestResponseDTO>> getPendingRequests() {

                List<BookDeleteRequestResponseDTO> requests = requestRepository.findByStatusOrderByRequestedAtDesc(
                                DeleteRequestStatus.PENDING)
                                .stream()
                                .map(request -> new BookDeleteRequestResponseDTO(
                                                request.getId(),
                                                request.getRequestedBookId(),
                                                request.getBookTitle(),
                                                request.getIsbn(),
                                                request.getRequestedBy().getName(),
                                                request.getRequestedBy().getEmail(),
                                                request.getReason(),
                                                request.getStatus(),
                                                request.getRequestedAt(),
                                                request.getReviewedBy() != null
                                                                ? request.getReviewedBy().getName()
                                                                : null,
                                                request.getReviewedAt()))
                                .toList();

                return ResponseEntity.ok(requests);
        }

        @GetMapping("/all")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<List<BookDeleteRequestResponseDTO>> getAllRequests() {

                List<BookDeleteRequestResponseDTO> requests = requestRepository.findAll()
                                .stream()
                                .map(request -> new BookDeleteRequestResponseDTO(
                                                request.getId(),
                                                request.getRequestedBookId(),
                                                request.getBookTitle(),
                                                request.getIsbn(),
                                                request.getRequestedBy().getName(),
                                                request.getRequestedBy().getEmail(),
                                                request.getReason(),
                                                request.getStatus(),
                                                request.getRequestedAt(),
                                                request.getReviewedBy() != null
                                                                ? request.getReviewedBy().getName()
                                                                : null,
                                                request.getReviewedAt()))
                                .toList();

                return ResponseEntity.ok(requests);
        }

        @GetMapping("/{requestId}/history")
        @PreAuthorize("hasRole('ADMIN')")
        public ResponseEntity<List<Map<String, Object>>> getApprovalHistory(
                        @PathVariable Long requestId) {

                if (!requestRepository.existsById(requestId)) {
                        return ResponseEntity.notFound().build();
                }

                List<Map<String, Object>> history = approvalHistoryRepository
                                .findByRequest_IdOrderByReviewedAtAsc(requestId)
                                .stream()
                                .map(record -> Map.<String, Object>of(
                                                "stepOrder", record.getStepOrder(),
                                                "roleName", record.getRoleName(),
                                                "reviewedBy", record.getReviewedBy().getName(),
                                                "decision", record.getDecision().name(),
                                                "comments", record.getComments() != null
                                                                ? record.getComments()
                                                                : "",
                                                "reviewedAt", record.getReviewedAt()))
                                .toList();

                return ResponseEntity.ok(history);
        }
}
