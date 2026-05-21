package com.sterlingpay.common.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompensationEvent {
    private String transactionId;
    private Long originalSenderUserId;
    private BigDecimal amount;
    private String reason;
}
