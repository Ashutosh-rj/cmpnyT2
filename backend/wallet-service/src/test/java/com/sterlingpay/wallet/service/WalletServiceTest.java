package com.sterlingpay.wallet.service;

import com.sterlingpay.common.dto.WalletDto;
import com.sterlingpay.common.dto.WalletOperationRequest;
import com.sterlingpay.common.exception.InsufficientBalanceException;
import com.sterlingpay.common.exception.ResourceNotFoundException;
import com.sterlingpay.wallet.entity.Wallet;
import com.sterlingpay.wallet.messaging.WalletEventPublisher;
import com.sterlingpay.wallet.repository.WalletRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("WalletService Unit Tests")
class WalletServiceTest {

    @Mock private WalletRepository walletRepository;
    @Mock private WalletEventPublisher eventPublisher;

    @InjectMocks
    private WalletService walletService;

    private Wallet wallet;

    @BeforeEach
    void setUp() {
        wallet = Wallet.builder()
                .id(1L)
                .userId(1L)
                .walletNumber("SPW0012345678901")
                .balance(new BigDecimal("500.00"))
                .currency("USD")
                .active(true)
                .build();
    }

    @Test
    @DisplayName("Should add money to wallet successfully")
    void shouldAddMoneySuccessfully() {
        // Arrange
        WalletOperationRequest request = WalletOperationRequest.builder()
                .userId(1L)
                .amount(new BigDecimal("200.00"))
                .description("Deposit")
                .build();

        Wallet updatedWallet = Wallet.builder()
                .id(1L).userId(1L).walletNumber("SPW0012345678901")
                .balance(new BigDecimal("700.00")).currency("USD").active(true).build();

        when(walletRepository.findByUserIdWithLock(1L)).thenReturn(Optional.of(wallet));
        when(walletRepository.save(any(Wallet.class))).thenReturn(updatedWallet);
        doNothing().when(eventPublisher).publishWalletUpdatedEvent(any());

        // Act
        WalletDto result = walletService.addMoney(request);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getBalance()).isEqualByComparingTo(new BigDecimal("700.00"));
        verify(walletRepository).save(any(Wallet.class));
        verify(eventPublisher).publishWalletUpdatedEvent(any());
    }

    @Test
    @DisplayName("Should deduct money from wallet successfully")
    void shouldDeductMoneySuccessfully() {
        // Arrange
        WalletOperationRequest request = WalletOperationRequest.builder()
                .userId(1L)
                .amount(new BigDecimal("100.00"))
                .description("Transfer")
                .build();

        Wallet updatedWallet = Wallet.builder()
                .id(1L).userId(1L).walletNumber("SPW0012345678901")
                .balance(new BigDecimal("400.00")).currency("USD").active(true).build();

        when(walletRepository.findByUserIdWithLock(1L)).thenReturn(Optional.of(wallet));
        when(walletRepository.save(any(Wallet.class))).thenReturn(updatedWallet);
        doNothing().when(eventPublisher).publishWalletUpdatedEvent(any());

        // Act
        WalletDto result = walletService.deductMoney(request);

        // Assert
        assertThat(result.getBalance()).isEqualByComparingTo(new BigDecimal("400.00"));
        verify(walletRepository).save(any(Wallet.class));
    }

    @Test
    @DisplayName("Should throw InsufficientBalanceException when balance is low")
    void shouldThrowInsufficientBalanceException() {
        // Arrange
        WalletOperationRequest request = WalletOperationRequest.builder()
                .userId(1L)
                .amount(new BigDecimal("1000.00"))  // more than balance
                .description("Overdraft attempt")
                .build();

        when(walletRepository.findByUserIdWithLock(1L)).thenReturn(Optional.of(wallet));

        // Act & Assert
        assertThatThrownBy(() -> walletService.deductMoney(request))
                .isInstanceOf(InsufficientBalanceException.class)
                .hasMessageContaining("Insufficient balance");

        verify(walletRepository, never()).save(any());
        verify(eventPublisher, never()).publishWalletUpdatedEvent(any());
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when wallet not found")
    void shouldThrowResourceNotFoundExceptionWhenWalletMissing() {
        // Arrange
        when(walletRepository.findByUserIdWithLock(99L)).thenReturn(Optional.empty());

        WalletOperationRequest request = WalletOperationRequest.builder()
                .userId(99L)
                .amount(new BigDecimal("50.00"))
                .build();

        // Act & Assert
        assertThatThrownBy(() -> walletService.deductMoney(request))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("Should create wallet successfully")
    void shouldCreateWalletSuccessfully() {
        // Arrange
        Wallet newWallet = Wallet.builder()
                .id(1L).userId(2L).walletNumber("SPW0098765432100")
                .balance(BigDecimal.ZERO).currency("USD").active(true).build();

        when(walletRepository.existsByUserId(2L)).thenReturn(false);
        when(walletRepository.save(any(Wallet.class))).thenReturn(newWallet);

        // Act
        WalletDto result = walletService.createWallet(2L);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getUserId()).isEqualTo(2L);
        assertThat(result.getBalance()).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @Test
    @DisplayName("Should get wallet balance for user")
    void shouldGetWalletBalance() {
        // Arrange
        when(walletRepository.findByUserId(1L)).thenReturn(Optional.of(wallet));

        // Act
        WalletDto result = walletService.getWalletByUserId(1L);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getBalance()).isEqualByComparingTo(new BigDecimal("500.00"));
        assertThat(result.getWalletNumber()).isEqualTo("SPW0012345678901");
    }
}
