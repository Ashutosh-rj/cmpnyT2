package com.sterlingpay.transaction.feign;

import com.sterlingpay.common.dto.ApiResponse;
import com.sterlingpay.common.dto.WalletDto;
import com.sterlingpay.common.dto.WalletOperationRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "wallet-service", fallback = WalletServiceFallback.class)
public interface WalletServiceClient {

    @GetMapping("/wallet/balance/{userId}")
    ApiResponse<WalletDto> getWalletByUserId(@PathVariable("userId") Long userId);

    @PostMapping("/wallet/deduct")
    ApiResponse<WalletDto> deductMoney(@RequestBody WalletOperationRequest request);

    @PostMapping("/wallet/internal/credit")
    ApiResponse<WalletDto> addMoney(@RequestBody WalletOperationRequest request);

    @PostMapping("/wallet/create/{userId}")
    ApiResponse<WalletDto> createWallet(@PathVariable("userId") Long userId);
}
