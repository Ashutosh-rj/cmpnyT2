package com.sterlingpay.transaction.scheduler;

import com.sterlingpay.common.dto.CompensationEvent;
import com.sterlingpay.transaction.entity.Transaction;
import com.sterlingpay.transaction.messaging.TransactionEventPublisher;
import com.sterlingpay.transaction.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class TransactionReconciliationScheduler {

    private final TransactionRepository transactionRepository;
    private final TransactionEventPublisher eventPublisher;

    @Scheduled(fixedRateString = "${sterlingpay.reconciliation.interval:300000}")
    public void reconcileOrphanTransactions() {
        log.info("Starting scheduled reconciliation of orphan transactions");
        
        // Find pending transactions older than 5 minutes
        LocalDateTime cutoff = LocalDateTime.now().minusMinutes(5);
        List<Transaction> orphans = transactionRepository.findByStatusAndCreatedAtBefore(
                Transaction.TransactionStatus.PENDING, cutoff);

        if (orphans.isEmpty()) {
            log.info("No orphan transactions found");
            return;
        }

        log.warn("Found {} orphan transactions in PENDING state", orphans.size());

        for (Transaction txn : orphans) {
            try {
                // Mark as COMPENSATING to prevent duplicate processing
                txn.setStatus(Transaction.TransactionStatus.COMPENSATING);
                txn.setFailureReason("Orphan pending transaction - triggered compensation");
                transactionRepository.save(txn);

                // Publish compensation event
                CompensationEvent event = CompensationEvent.builder()
                        .transactionId(txn.getTransactionId())
                        .originalSenderUserId(txn.getSenderUserId())
                        .amount(txn.getAmount())
                        .reason("Reconciliation - Orphan pending transaction")
                        .build();
                
                eventPublisher.publishCompensationEvent(event);

                // Mark as failed
                txn.setStatus(Transaction.TransactionStatus.FAILED);
                transactionRepository.save(txn);
                
                log.info("Successfully initiated compensation for orphan txnId={}", txn.getTransactionId());
            } catch (Exception e) {
                log.error("Failed to reconcile orphan txnId={}: {}", txn.getTransactionId(), e.getMessage(), e);
            }
        }
    }
}
