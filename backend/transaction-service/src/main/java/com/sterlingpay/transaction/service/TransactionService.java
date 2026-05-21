package com.sterlingpay.transaction.service;

import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.constants.ErrorCodes;
import com.sterlingpay.common.dto.ApiResponse;
import com.sterlingpay.common.dto.TransactionCompletedEvent;
import com.sterlingpay.common.dto.TransactionDto;
import com.sterlingpay.common.dto.WalletDto;
import com.sterlingpay.common.dto.WalletOperationRequest;
import com.sterlingpay.common.exception.ResourceNotFoundException;
import com.sterlingpay.common.exception.SterlingPayException;
import com.sterlingpay.common.dto.CompensationEvent;
import com.sterlingpay.transaction.dto.PaymentRequest;
import com.sterlingpay.transaction.dto.TransferRequest;
import com.sterlingpay.transaction.entity.Transaction;
import com.sterlingpay.transaction.feign.WalletServiceClient;
import com.sterlingpay.transaction.messaging.TransactionEventPublisher;
import com.sterlingpay.transaction.repository.TransactionRepository;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final WalletServiceClient walletServiceClient;
    private final TransactionEventPublisher eventPublisher;

    @Transactional
    @CircuitBreaker(name = "wallet-service", fallbackMethod = "transferFallback")
    public TransactionDto transfer(Long senderUserId, TransferRequest request) {
        log.info("Processing transfer: sender={}, receiver={}, amount={}",
                senderUserId, request.getReceiverUserId(), request.getAmount());

        if (senderUserId.equals(request.getReceiverUserId())) {
            throw new SterlingPayException("Cannot transfer to your own wallet",
                    ErrorCodes.SELF_TRANSFER, 400);
        }

        String txnId = UUID.randomUUID().toString();

        // Create pending transaction
        Transaction transaction = Transaction.builder()
                .transactionId(txnId)
                .senderUserId(senderUserId)
                .receiverUserId(request.getReceiverUserId())
                .amount(request.getAmount())
                .currency(AppConstants.DEFAULT_CURRENCY)
                .type(Transaction.TransactionType.TRANSFER)
                .status(Transaction.TransactionStatus.PENDING)
                .description(request.getDescription() != null ? request.getDescription() : "Fund Transfer")
                .build();

        transactionRepository.save(transaction);

        try {
            // Deduct from sender
            WalletOperationRequest deductRequest = WalletOperationRequest.builder()
                    .userId(senderUserId)
                    .amount(request.getAmount())
                    .description("Transfer to user: " + request.getReceiverUserId())
                    .transactionId(txnId)
                    .build();

            ApiResponse<WalletDto> deductResponse = walletServiceClient.deductMoney(deductRequest);
            if (!deductResponse.isSuccess()) {
                throw new SterlingPayException(deductResponse.getMessage(),
                        ErrorCodes.TRANSACTION_FAILED, 400);
            }

            WalletOperationRequest creditRequest = WalletOperationRequest.builder()
                    .userId(request.getReceiverUserId())
                    .amount(request.getAmount())
                    .description("Transfer from user: " + senderUserId)
                    .transactionId(txnId)
                    .build();

            ApiResponse<WalletDto> creditResponse = walletServiceClient.addMoney(creditRequest);
            if (!creditResponse.isSuccess()) {
                // Async Saga Rollback
                transaction.setStatus(Transaction.TransactionStatus.COMPENSATING);
                transaction.setFailureReason("Failed to credit receiver: " + creditResponse.getMessage());
                transactionRepository.save(transaction);
                
                publishCompensationEvent(transaction, "Transfer failed: " + creditResponse.getMessage());

                transaction.setStatus(Transaction.TransactionStatus.FAILED);
                transactionRepository.save(transaction);
                
                throw new SterlingPayException("Transfer failed: " + creditResponse.getMessage(),
                        ErrorCodes.TRANSACTION_FAILED, 400);
            }

            // Mark success
            transaction.setStatus(Transaction.TransactionStatus.SUCCESS);
            transaction.setCompletedAt(LocalDateTime.now());
            Transaction saved = transactionRepository.save(transaction);

            publishCompletedEvent(saved);
            log.info("Transfer completed successfully: txnId={}", txnId);
            return mapToDto(saved);

        } catch (SterlingPayException e) {
            throw e;
        } catch (Exception e) {
            transaction.setStatus(Transaction.TransactionStatus.FAILED);
            transaction.setFailureReason(e.getMessage());
            transactionRepository.save(transaction);
            log.error("Transfer failed: {}", e.getMessage(), e);
            throw new SterlingPayException("Transfer failed due to system error",
                    ErrorCodes.TRANSACTION_FAILED, 500);
        }
    }

    public TransactionDto transferFallback(Long senderUserId, TransferRequest request, Exception e) {
        log.error("Transfer circuit breaker open for sender={}: {}", senderUserId, e.getMessage());
        throw new SterlingPayException("Wallet service is temporarily unavailable. Please try again later.",
                ErrorCodes.SERVICE_UNAVAILABLE, 503);
    }

    @Transactional
    @CircuitBreaker(name = "wallet-service", fallbackMethod = "paymentFallback")
    public TransactionDto payment(Long senderUserId, PaymentRequest request) {
        log.info("Processing payment: payer={}, merchant={}, amount={}",
                senderUserId, request.getMerchantUserId(), request.getAmount());

        if (senderUserId.equals(request.getMerchantUserId())) {
            throw new SterlingPayException("Cannot pay yourself",
                    ErrorCodes.SELF_TRANSFER, 400);
        }

        String txnId = UUID.randomUUID().toString();

        Transaction transaction = Transaction.builder()
                .transactionId(txnId)
                .senderUserId(senderUserId)
                .receiverUserId(request.getMerchantUserId())
                .amount(request.getAmount())
                .currency(AppConstants.DEFAULT_CURRENCY)
                .type(Transaction.TransactionType.PAYMENT)
                .status(Transaction.TransactionStatus.PENDING)
                .description(request.getDescription())
                .build();

        transactionRepository.save(transaction);

        try {
            WalletOperationRequest deductRequest = WalletOperationRequest.builder()
                    .userId(senderUserId)
                    .amount(request.getAmount())
                    .description("Payment: " + request.getDescription())
                    .transactionId(txnId)
                    .build();

            ApiResponse<WalletDto> deductResponse = walletServiceClient.deductMoney(deductRequest);
            if (!deductResponse.isSuccess()) {
                transaction.setStatus(Transaction.TransactionStatus.FAILED);
                transaction.setFailureReason(deductResponse.getMessage());
                transactionRepository.save(transaction);
                throw new SterlingPayException(deductResponse.getMessage(),
                        ErrorCodes.TRANSACTION_FAILED, 400);
            }

            WalletOperationRequest creditRequest = WalletOperationRequest.builder()
                    .userId(request.getMerchantUserId())
                    .amount(request.getAmount())
                    .description("Payment from user: " + senderUserId)
                    .transactionId(txnId)
                    .build();

            ApiResponse<WalletDto> creditResponse = walletServiceClient.addMoney(creditRequest);
            if (!creditResponse.isSuccess()) {
                // Async Saga Rollback
                transaction.setStatus(Transaction.TransactionStatus.COMPENSATING);
                transaction.setFailureReason("Merchant credit failed: " + creditResponse.getMessage());
                transactionRepository.save(transaction);
                
                publishCompensationEvent(transaction, "Payment failed: " + creditResponse.getMessage());

                transaction.setStatus(Transaction.TransactionStatus.FAILED);
                transactionRepository.save(transaction);
                
                throw new SterlingPayException("Payment failed", ErrorCodes.TRANSACTION_FAILED, 400);
            }

            transaction.setStatus(Transaction.TransactionStatus.SUCCESS);
            transaction.setCompletedAt(LocalDateTime.now());
            Transaction saved = transactionRepository.save(transaction);

            publishCompletedEvent(saved);
            log.info("Payment completed: txnId={}", txnId);
            return mapToDto(saved);

        } catch (SterlingPayException e) {
            throw e;
        } catch (Exception e) {
            transaction.setStatus(Transaction.TransactionStatus.FAILED);
            transaction.setFailureReason(e.getMessage());
            transactionRepository.save(transaction);
            throw new SterlingPayException("Payment failed due to system error",
                    ErrorCodes.TRANSACTION_FAILED, 500);
        }
    }

    public TransactionDto paymentFallback(Long senderUserId, PaymentRequest request, Exception e) {
        log.error("Payment circuit breaker open for payer={}: {}", senderUserId, e.getMessage());
        throw new SterlingPayException("Payment service temporarily unavailable. Please try again later.",
                ErrorCodes.SERVICE_UNAVAILABLE, 503);
    }

    @Transactional(readOnly = true)
    public Page<TransactionDto> getTransactionHistory(Long userId, int page, int size) {
        int safePage = Math.max(page, AppConstants.DEFAULT_PAGE_NUMBER);
        int safeSize = Math.min(Math.max(size, 1), AppConstants.MAX_PAGE_SIZE);
        log.info("Fetching transaction history for userId={}, page={}, size={}", userId, safePage, safeSize);
        Pageable pageable = PageRequest.of(safePage, safeSize);
        return transactionRepository.findByUserId(userId, pageable)
                .map(this::mapToDto);
    }

    @Transactional(readOnly = true)
    public TransactionDto getTransactionById(String transactionId) {
        Transaction transaction = transactionRepository.findByTransactionId(transactionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Transaction not found: " + transactionId, ErrorCodes.TRANSACTION_NOT_FOUND));
        return mapToDto(transaction);
    }

    private void publishCompletedEvent(Transaction transaction) {
        TransactionCompletedEvent event = TransactionCompletedEvent.builder()
                .transactionId(transaction.getTransactionId())
                .senderUserId(transaction.getSenderUserId())
                .receiverUserId(transaction.getReceiverUserId())
                .amount(transaction.getAmount())
                .currency(transaction.getCurrency())
                .type(transaction.getType().name())
                .status(transaction.getStatus().name())
                .description(transaction.getDescription())
                .completedAt(transaction.getCompletedAt())
                .build();
        eventPublisher.publishTransactionCompletedEvent(event);
    }

    private void publishCompensationEvent(Transaction transaction, String reason) {
        CompensationEvent event = CompensationEvent.builder()
                .transactionId(transaction.getTransactionId())
                .originalSenderUserId(transaction.getSenderUserId())
                .amount(transaction.getAmount())
                .reason(reason)
                .build();
        eventPublisher.publishCompensationEvent(event);
    }

    private TransactionDto mapToDto(Transaction t) {
        return TransactionDto.builder()
                .id(t.getId())
                .transactionId(t.getTransactionId())
                .senderUserId(t.getSenderUserId())
                .receiverUserId(t.getReceiverUserId())
                .amount(t.getAmount())
                .currency(t.getCurrency())
                .type(t.getType().name())
                .status(t.getStatus().name())
                .description(t.getDescription())
                .createdAt(t.getCreatedAt())
                .completedAt(t.getCompletedAt())
                .build();
    }
}
