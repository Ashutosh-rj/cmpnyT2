package com.sterlingpay.transaction.controller;

import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.constants.ErrorCodes;
import com.sterlingpay.common.dto.ApiResponse;
import com.sterlingpay.common.dto.TransactionDto;
import com.sterlingpay.common.exception.SterlingPayException;
import com.sterlingpay.transaction.dto.PaymentRequest;
import com.sterlingpay.transaction.dto.TransferRequest;
import com.sterlingpay.transaction.service.TransactionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/transactions")
@RequiredArgsConstructor
@Tag(name = "Transactions", description = "Fund transfer and payment APIs")
@SecurityRequirement(name = "Bearer Authentication")
public class TransactionController {

    private final TransactionService transactionService;

    @PostMapping("/transfer")
    @Operation(summary = "Transfer funds to another user")
    public ResponseEntity<ApiResponse<TransactionDto>> transfer(
            @Valid @RequestBody TransferRequest request,
            @RequestHeader(AppConstants.USER_ID_HEADER) String userIdHeader) {
        Long senderUserId = parseUserId(userIdHeader);
        TransactionDto result = transactionService.transfer(senderUserId, request);
        return ResponseEntity.ok(ApiResponse.success(result, "Transfer successful"));
    }

    @PostMapping("/payment")
    @Operation(summary = "Make a merchant payment")
    public ResponseEntity<ApiResponse<TransactionDto>> payment(
            @Valid @RequestBody PaymentRequest request,
            @RequestHeader(AppConstants.USER_ID_HEADER) String userIdHeader) {
        Long senderUserId = parseUserId(userIdHeader);
        TransactionDto result = transactionService.payment(senderUserId, request);
        return ResponseEntity.ok(ApiResponse.success(result, "Payment successful"));
    }

    @GetMapping("/history/{userId}")
    @Operation(summary = "Get transaction history for a user")
    public ResponseEntity<ApiResponse<Page<TransactionDto>>> getHistory(
            @PathVariable Long userId,
            @RequestHeader(AppConstants.USER_ID_HEADER) String userIdHeader,
            @RequestHeader(value = AppConstants.ROLE_HEADER, required = false) String role,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        requireSameUserOrAdmin(userId, parseUserId(userIdHeader), role);
        Page<TransactionDto> history = transactionService.getTransactionHistory(userId, page, size);
        return ResponseEntity.ok(ApiResponse.success(history, "Transaction history retrieved"));
    }

    @GetMapping("/my-history")
    @Operation(summary = "Get current user's transaction history")
    public ResponseEntity<ApiResponse<Page<TransactionDto>>> getMyHistory(
            @RequestHeader(AppConstants.USER_ID_HEADER) String userIdHeader,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Long userId = parseUserId(userIdHeader);
        Page<TransactionDto> history = transactionService.getTransactionHistory(userId, page, size);
        return ResponseEntity.ok(ApiResponse.success(history, "Transaction history retrieved"));
    }

    @GetMapping("/{transactionId}")
    @Operation(summary = "Get transaction by ID")
    public ResponseEntity<ApiResponse<TransactionDto>> getTransaction(
            @PathVariable String transactionId,
            @RequestHeader(AppConstants.USER_ID_HEADER) String userIdHeader,
            @RequestHeader(value = AppConstants.ROLE_HEADER, required = false) String role) {
        TransactionDto txn = transactionService.getTransactionById(transactionId);
        requireTransactionParticipantOrAdmin(txn, parseUserId(userIdHeader), role);
        return ResponseEntity.ok(ApiResponse.success(txn, "Transaction retrieved"));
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
            throw new SterlingPayException("Cannot access another user's transactions",
                    ErrorCodes.ACCESS_DENIED, 403);
        }
    }

    private void requireTransactionParticipantOrAdmin(TransactionDto transaction, Long authenticatedUserId, String role) {
        boolean participant = authenticatedUserId.equals(transaction.getSenderUserId())
                || authenticatedUserId.equals(transaction.getReceiverUserId());
        if (!participant && !"ADMIN".equals(role)) {
            throw new SterlingPayException("Cannot access another user's transaction",
                    ErrorCodes.ACCESS_DENIED, 403);
        }
    }
}
