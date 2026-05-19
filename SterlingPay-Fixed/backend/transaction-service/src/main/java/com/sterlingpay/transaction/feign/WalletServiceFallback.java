package com.sterlingpay.transaction.feign;

import com.sterlingpay.common.dto.ApiResponse;
import com.sterlingpay.common.dto.WalletDto;
import com.sterlingpay.common.dto.WalletOperationRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class WalletServiceFallback implements WalletServiceClient {

    @Override
    public ApiResponse<WalletDto> getWalletByUserId(Long userId) {
        log.warn("WalletService fallback: getWalletByUserId for userId={}", userId);
        return ApiResponse.error("Wallet service is currently unavailable", "SYS_002");
    }

    @Override
    public ApiResponse<WalletDto> deductMoney(WalletOperationRequest request) {
        log.warn("WalletService fallback: deductMoney for userId={}", request.getUserId());
        return ApiResponse.error("Wallet service is currently unavailable", "SYS_002");
    }

    @Override
    public ApiResponse<WalletDto> addMoney(WalletOperationRequest request) {
        log.warn("WalletService fallback: addMoney for userId={}", request.getUserId());
        return ApiResponse.error("Wallet service is currently unavailable", "SYS_002");
    }

    @Override
    public ApiResponse<WalletDto> createWallet(Long userId) {
        log.warn("WalletService fallback: createWallet for userId={}", userId);
        return ApiResponse.error("Wallet service is currently unavailable", "SYS_002");
    }
}
