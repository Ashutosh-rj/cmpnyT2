package com.sterlingpay.wallet.service;

import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.constants.ErrorCodes;
import com.sterlingpay.common.dto.WalletDto;
import com.sterlingpay.common.dto.WalletOperationRequest;
import com.sterlingpay.common.dto.WalletUpdatedEvent;
import com.sterlingpay.common.exception.DuplicateResourceException;
import com.sterlingpay.common.exception.InsufficientBalanceException;
import com.sterlingpay.common.exception.ResourceNotFoundException;
import com.sterlingpay.common.exception.SterlingPayException;
import com.sterlingpay.wallet.entity.Wallet;
import com.sterlingpay.wallet.messaging.WalletEventPublisher;
import com.sterlingpay.wallet.repository.WalletRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class WalletService {

    private final WalletRepository walletRepository;
    private final WalletEventPublisher eventPublisher;

    @Transactional
    public WalletDto createWallet(Long userId) {
        log.info("Creating wallet for userId: {}", userId);

        if (walletRepository.existsByUserId(userId)) {
            throw new DuplicateResourceException(
                    "Wallet already exists for userId: " + userId,
                    ErrorCodes.WALLET_ALREADY_EXISTS);
        }

        Wallet wallet = Wallet.builder()
                .userId(userId)
                .walletNumber(generateWalletNumber())
                .balance(BigDecimal.ZERO)
                .currency(AppConstants.DEFAULT_CURRENCY)
                .active(true)
                .build();

        Wallet saved = walletRepository.save(wallet);
        log.info("Wallet created: {} for userId: {}", saved.getWalletNumber(), userId);
        return mapToDto(saved);
    }

    @Transactional
    @CacheEvict(value = "wallet-balance", key = "#request.userId")
    public WalletDto addMoney(WalletOperationRequest request) {
        log.info("Adding {} to wallet for userId: {}", request.getAmount(), request.getUserId());

        Wallet wallet = walletRepository.findByUserIdWithLock(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Wallet not found for userId: " + request.getUserId(),
                        ErrorCodes.WALLET_NOT_FOUND));

        if (!wallet.isActive()) {
            throw new SterlingPayException("Wallet is inactive",
                    ErrorCodes.WALLET_INACTIVE, 400);
        }

        BigDecimal previousBalance = wallet.getBalance();
        wallet.setBalance(wallet.getBalance().add(request.getAmount()));
        Wallet updated = walletRepository.save(wallet);

        WalletUpdatedEvent event = WalletUpdatedEvent.builder()
                .walletId(updated.getId())
                .userId(updated.getUserId())
                .previousBalance(previousBalance)
                .newBalance(updated.getBalance())
                .operationType("CREDIT")
                .transactionId(request.getTransactionId())
                .eventTime(LocalDateTime.now())
                .build();
        eventPublisher.publishWalletUpdatedEvent(event);

        log.info("Money added successfully. New balance: {}", updated.getBalance());
        return mapToDto(updated);
    }

    @Transactional
    @CacheEvict(value = "wallet-balance", key = "#request.userId")
    public WalletDto deductMoney(WalletOperationRequest request) {
        log.info("Deducting {} from wallet for userId: {}", request.getAmount(), request.getUserId());

        Wallet wallet = walletRepository.findByUserIdWithLock(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Wallet not found for userId: " + request.getUserId(),
                        ErrorCodes.WALLET_NOT_FOUND));

        if (!wallet.isActive()) {
            throw new SterlingPayException("Wallet is inactive",
                    ErrorCodes.WALLET_INACTIVE, 400);
        }

        if (wallet.getBalance().compareTo(request.getAmount()) < 0) {
            throw new InsufficientBalanceException(
                    "Insufficient balance. Available: " + wallet.getBalance()
                            + ", Required: " + request.getAmount());
        }

        BigDecimal previousBalance = wallet.getBalance();
        wallet.setBalance(wallet.getBalance().subtract(request.getAmount()));
        Wallet updated = walletRepository.save(wallet);

        WalletUpdatedEvent event = WalletUpdatedEvent.builder()
                .walletId(updated.getId())
                .userId(updated.getUserId())
                .previousBalance(previousBalance)
                .newBalance(updated.getBalance())
                .operationType("DEBIT")
                .transactionId(request.getTransactionId())
                .eventTime(LocalDateTime.now())
                .build();
        eventPublisher.publishWalletUpdatedEvent(event);

        log.info("Money deducted successfully. New balance: {}", updated.getBalance());
        return mapToDto(updated);
    }

    @Cacheable(value = "wallet-balance", key = "#userId")
    @Transactional(readOnly = true)
    public WalletDto getWalletByUserId(Long userId) {
        log.info("Fetching wallet balance for userId: {}", userId);
        Wallet wallet = walletRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Wallet not found for userId: " + userId,
                        ErrorCodes.WALLET_NOT_FOUND));
        return mapToDto(wallet);
    }

    @Transactional(readOnly = true)
    public BigDecimal getBalance(Long userId) {
        Wallet wallet = walletRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Wallet not found for userId: " + userId,
                        ErrorCodes.WALLET_NOT_FOUND));
        return wallet.getBalance();
    }

    private String generateWalletNumber() {
        // Use UUID-based approach to avoid collision risk
        return "SPW" + UUID.randomUUID().toString().replace("-", "").substring(0, 13).toUpperCase();
    }

    private WalletDto mapToDto(Wallet wallet) {
        return WalletDto.builder()
                .id(wallet.getId())
                .userId(wallet.getUserId())
                .walletNumber(wallet.getWalletNumber())
                .balance(wallet.getBalance())
                .currency(wallet.getCurrency())
                .active(wallet.isActive())
                .createdAt(wallet.getCreatedAt())
                .updatedAt(wallet.getUpdatedAt())
                .build();
    }
}
