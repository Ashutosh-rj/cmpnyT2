package com.sterlingpay.common.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WalletUpdatedEvent {
    private Long walletId;
    private Long userId;
    private BigDecimal previousBalance;
    private BigDecimal newBalance;
    private String operationType;  // CREDIT or DEBIT
    private String transactionId;
    private LocalDateTime eventTime;
}
