package com.sterlingpay.wallet.controller;

import com.sterlingpay.common.dto.ApiResponse;
import com.sterlingpay.common.dto.WalletDto;
import com.sterlingpay.common.dto.WalletOperationRequest;
import com.sterlingpay.common.exception.SterlingPayException;
import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.constants.ErrorCodes;
import com.sterlingpay.wallet.dto.AddMoneyRequest;
import com.sterlingpay.wallet.service.WalletService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/wallet")
@RequiredArgsConstructor
@Tag(name = "Wallet", description = "Wallet management APIs")
@SecurityRequirement(name = "Bearer Authentication")
public class WalletController {

    private final WalletService walletService;

    /**
     * Creates a wallet for the authenticated user.
     * userId path variable must match the trusted X-User-Id header injected by the gateway.
     */
    @PostMapping("/create/{userId}")
    @Operation(summary = "Create wallet for authenticated user")
    public ResponseEntity<ApiResponse<WalletDto>> createWallet(
            @PathVariable Long userId,
            @RequestHeader(AppConstants.USER_ID_HEADER) String userIdHeader) {
        Long authenticatedUserId = parseUserId(userIdHeader);
        if (!authenticatedUserId.equals(userId)) {
            throw new SterlingPayException(
                    "Cannot create wallet for another user",
                    ErrorCodes.ACCESS_DENIED, 403);
        }
        WalletDto wallet = walletService.createWallet(userId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(wallet, "Wallet created successfully"));
    }

    @PostMapping("/add-money")
    @Operation(summary = "Add money to wallet")
    public ResponseEntity<ApiResponse<WalletDto>> addMoney(
            @Valid @RequestBody AddMoneyRequest request,
            @RequestHeader(AppConstants.USER_ID_HEADER) String userIdHeader) {
        Long userId = parseUserId(userIdHeader);
        WalletOperationRequest opRequest = WalletOperationRequest.builder()
                .userId(userId)
                .amount(request.getAmount())
                .description(request.getDescription())
                .build();
        WalletDto wallet = walletService.addMoney(opRequest);
        return ResponseEntity.ok(ApiResponse.success(wallet, "Money added successfully"));
    }

    @PostMapping("/deduct")
    @Operation(summary = "Deduct money from wallet (internal use by transaction-service)")
    public ResponseEntity<ApiResponse<WalletDto>> deductMoney(
            @Valid @RequestBody WalletOperationRequest request,
            @RequestHeader(AppConstants.INTERNAL_SERVICE_NAME_HEADER) String serviceName) {
        requireTransactionService(serviceName);
        WalletDto wallet = walletService.deductMoney(request);
        return ResponseEntity.ok(ApiResponse.success(wallet, "Money deducted successfully"));
    }

    @PostMapping("/internal/credit")
    @Operation(summary = "Credit money to wallet (internal use by transaction-service)")
    public ResponseEntity<ApiResponse<WalletDto>> creditMoneyInternal(
            @Valid @RequestBody WalletOperationRequest request,
            @RequestHeader(AppConstants.INTERNAL_SERVICE_NAME_HEADER) String serviceName) {
        requireTransactionService(serviceName);
        WalletDto wallet = walletService.addMoney(request);
        return ResponseEntity.ok(ApiResponse.success(wallet, "Money credited successfully"));
    }

    @GetMapping("/balance/{userId}")
    @Operation(summary = "Get wallet balance by userId")
    public ResponseEntity<ApiResponse<WalletDto>> getBalance(
            @PathVariable Long userId,
            @RequestHeader(AppConstants.USER_ID_HEADER) String userIdHeader,
            @RequestHeader(value = AppConstants.ROLE_HEADER, required = false) String role) {
        requireSameUserOrAdmin(userId, parseUserId(userIdHeader), role);
        WalletDto wallet = walletService.getWalletByUserId(userId);
        return ResponseEntity.ok(ApiResponse.success(wallet, "Balance retrieved successfully"));
    }

    @GetMapping("/my-wallet")
    @Operation(summary = "Get current user's wallet")
    public ResponseEntity<ApiResponse<WalletDto>> getMyWallet(
            @RequestHeader(AppConstants.USER_ID_HEADER) String userIdHeader) {
        Long userId = parseUserId(userIdHeader);
        WalletDto wallet = walletService.getWalletByUserId(userId);
        return ResponseEntity.ok(ApiResponse.success(wallet, "Wallet retrieved successfully"));
    }

    private Long parseUserId(String userIdHeader) {
        try {
            return Long.parseLong(userIdHeader);
        } catch (NumberFormatException ex) {
            throw new SterlingPayException("Invalid authenticated user header",
                    ErrorCodes.ACCESS_DENIED, 403);
        }
    }

    private void requireSameUserOrAdmin(Long targetUserId, Long authenticatedUserId, String role) {
        if (!targetUserId.equals(authenticatedUserId) && !"ADMIN".equals(role)) {
            throw new SterlingPayException("Cannot access another user's wallet",
                    ErrorCodes.ACCESS_DENIED, 403);
        }
    }

    private void requireTransactionService(String serviceName) {
        if (!AppConstants.TRANSACTION_SERVICE.equals(serviceName)) {
            throw new SterlingPayException("Wallet operation is restricted to transaction-service",
                    ErrorCodes.ACCESS_DENIED, 403);
        }
    }
}
