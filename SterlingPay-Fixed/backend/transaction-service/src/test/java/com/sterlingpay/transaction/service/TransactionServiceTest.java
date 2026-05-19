package com.sterlingpay.transaction.service;

import com.sterlingpay.common.dto.ApiResponse;
import com.sterlingpay.common.dto.TransactionDto;
import com.sterlingpay.common.dto.WalletDto;
import com.sterlingpay.common.dto.WalletOperationRequest;
import com.sterlingpay.common.exception.SterlingPayException;
import com.sterlingpay.transaction.dto.TransferRequest;
import com.sterlingpay.transaction.entity.Transaction;
import com.sterlingpay.transaction.feign.WalletServiceClient;
import com.sterlingpay.transaction.messaging.TransactionEventPublisher;
import com.sterlingpay.transaction.repository.TransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("TransactionService Unit Tests")
class TransactionServiceTest {

    @Mock private TransactionRepository transactionRepository;
    @Mock private WalletServiceClient walletServiceClient;
    @Mock private TransactionEventPublisher eventPublisher;

    @InjectMocks
    private TransactionService transactionService;

    private TransferRequest transferRequest;
    private Transaction pendingTransaction;
    private Transaction successTransaction;
    private WalletDto walletDto;

    @BeforeEach
    void setUp() {
        transferRequest = TransferRequest.builder()
                .receiverUserId(2L)
                .amount(new BigDecimal("100.00"))
                .description("Test transfer")
                .build();

        pendingTransaction = Transaction.builder()
                .id(1L)
                .transactionId("test-txn-id")
                .senderUserId(1L)
                .receiverUserId(2L)
                .amount(new BigDecimal("100.00"))
                .currency("USD")
                .type(Transaction.TransactionType.TRANSFER)
                .status(Transaction.TransactionStatus.PENDING)
                .description("Test transfer")
                .build();

        successTransaction = Transaction.builder()
                .id(1L)
                .transactionId("test-txn-id")
                .senderUserId(1L)
                .receiverUserId(2L)
                .amount(new BigDecimal("100.00"))
                .currency("USD")
                .type(Transaction.TransactionType.TRANSFER)
                .status(Transaction.TransactionStatus.SUCCESS)
                .description("Test transfer")
                .completedAt(LocalDateTime.now())
                .build();

        walletDto = WalletDto.builder()
                .id(1L).userId(1L)
                .walletNumber("SPW001")
                .balance(new BigDecimal("400.00"))
                .currency("USD").active(true)
                .build();
    }

    @Test
    @DisplayName("Should complete transfer successfully")
    void shouldCompleteTransferSuccessfully() {
        // Arrange
        ApiResponse<WalletDto> successResponse = ApiResponse.success(walletDto, "OK");

        when(transactionRepository.save(any(Transaction.class)))
                .thenReturn(pendingTransaction)
                .thenReturn(successTransaction);
        when(walletServiceClient.deductMoney(any(WalletOperationRequest.class)))
                .thenReturn(successResponse);
        when(walletServiceClient.addMoney(any(WalletOperationRequest.class)))
                .thenReturn(successResponse);
        doNothing().when(eventPublisher).publishTransactionCompletedEvent(any());

        // Act
        TransactionDto result = transactionService.transfer(1L, transferRequest);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getStatus()).isEqualTo("SUCCESS");
        assertThat(result.getSenderUserId()).isEqualTo(1L);
        assertThat(result.getReceiverUserId()).isEqualTo(2L);

        verify(walletServiceClient).deductMoney(any());
        verify(walletServiceClient).addMoney(any());
        verify(eventPublisher).publishTransactionCompletedEvent(any());
    }

    @Test
    @DisplayName("Should throw SterlingPayException for self-transfer")
    void shouldThrowExceptionForSelfTransfer() {
        // Arrange
        TransferRequest selfTransfer = TransferRequest.builder()
                .receiverUserId(1L)  // same as sender
                .amount(new BigDecimal("100.00"))
                .build();

        // Act & Assert
        assertThatThrownBy(() -> transactionService.transfer(1L, selfTransfer))
                .isInstanceOf(SterlingPayException.class)
                .hasMessageContaining("Cannot transfer to your own wallet");

        verify(transactionRepository, never()).save(any());
        verify(walletServiceClient, never()).deductMoney(any());
    }

    @Test
    @DisplayName("Should mark transaction FAILED when deduct fails")
    void shouldMarkTransactionFailedWhenDeductFails() {
        // Arrange
        ApiResponse<WalletDto> failResponse = ApiResponse.error("Insufficient balance", "WALLET_002");
        failResponse = new ApiResponse<>(false, "Insufficient balance", null, "WALLET_002", null);

        when(transactionRepository.save(any(Transaction.class))).thenReturn(pendingTransaction);
        when(walletServiceClient.deductMoney(any(WalletOperationRequest.class)))
                .thenReturn(failResponse);

        // Act & Assert
        assertThatThrownBy(() -> transactionService.transfer(1L, transferRequest))
                .isInstanceOf(SterlingPayException.class);

        // Verify transaction was saved (at least once for pending)
        verify(transactionRepository, atLeastOnce()).save(any());
        verify(walletServiceClient, never()).addMoney(any());
    }
}
