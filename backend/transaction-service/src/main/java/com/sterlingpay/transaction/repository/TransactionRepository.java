package com.sterlingpay.transaction.repository;

import com.sterlingpay.transaction.entity.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    Optional<Transaction> findByTransactionId(String transactionId);

    @Query("SELECT t FROM Transaction t WHERE t.senderUserId = :userId OR t.receiverUserId = :userId ORDER BY t.createdAt DESC")
    Page<Transaction> findByUserId(Long userId, Pageable pageable);

    List<Transaction> findBySenderUserIdOrderByCreatedAtDesc(Long senderUserId);
    List<Transaction> findByReceiverUserIdOrderByCreatedAtDesc(Long receiverUserId);

    List<Transaction> findByStatusAndCreatedAtBefore(Transaction.TransactionStatus status, java.time.LocalDateTime cutoff);
}
