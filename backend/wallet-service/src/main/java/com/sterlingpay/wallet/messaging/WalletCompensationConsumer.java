package com.sterlingpay.wallet.messaging;

import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.dto.CompensationEvent;
import com.sterlingpay.wallet.service.WalletService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Slf4j
@Component
@RequiredArgsConstructor
public class WalletCompensationConsumer {

    private final WalletService walletService;

    @RabbitListener(queues = AppConstants.TRANSACTION_COMPENSATION_QUEUE)
    public void handleCompensationEvent(CompensationEvent event) {
        log.info("Received compensation event for txnId={}: amount={}, reason={}", 
                event.getTransactionId(), event.getAmount(), event.getReason());

        try {
            // Re-credit the original sender's wallet
            com.sterlingpay.common.dto.WalletOperationRequest request = com.sterlingpay.common.dto.WalletOperationRequest.builder()
                    .userId(event.getOriginalSenderUserId())
                    .amount(event.getAmount())
                    .description("Compensation: " + event.getReason())
                    .transactionId(event.getTransactionId() + "-COMPENSATION")
                    .build();
            walletService.addMoney(request);
            log.info("Successfully compensated txnId={}", event.getTransactionId());
        } catch (Exception e) {
            log.error("Failed to process compensation for txnId={}. Manual intervention required. Error: {}", 
                    event.getTransactionId(), e.getMessage(), e);
        }
    }
}
