package com.library.management.repository;

import com.library.management.entity.BookDeleteRequest;
import com.library.management.entity.DeleteRequestStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import java.util.Optional;

import java.util.List;

public interface BookDeleteRequestRepository
                extends JpaRepository<BookDeleteRequest, Long> {

        List<BookDeleteRequest> findByStatusOrderByRequestedAtDesc(
                        DeleteRequestStatus status);

        @Modifying(flushAutomatically = true)
        @Query("UPDATE BookDeleteRequest r SET r.book = null WHERE r.book.id = :bookId")
        void detachBookReferences(@Param("bookId") Long bookId);

        boolean existsByBookIdAndStatus(
                        Long bookId,
                        DeleteRequestStatus status);

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("SELECT r FROM BookDeleteRequest r WHERE r.id = :id")
        Optional<BookDeleteRequest> findByIdForUpdate(@Param("id") Long id);
}