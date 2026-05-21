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
public class TransactionDto {
    private Long id;
    private String transactionId;
    private Long senderUserId;
    private Long receiverUserId;
    private BigDecimal amount;
    private String currency;
    private String type;
    private String status;
    private String failureReason;
    private String description;
    private LocalDateTime createdAt;
    private LocalDateTime completedAt;
}
