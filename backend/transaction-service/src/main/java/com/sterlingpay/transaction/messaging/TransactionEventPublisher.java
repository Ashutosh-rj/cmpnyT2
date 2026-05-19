package com.sterlingpay.transaction.messaging;

import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.dto.TransactionCompletedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class TransactionEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    public void publishTransactionCompletedEvent(TransactionCompletedEvent event) {
        try {
            rabbitTemplate.convertAndSend(
                    AppConstants.TRANSACTION_EXCHANGE,
                    AppConstants.TRANSACTION_COMPLETED_ROUTING_KEY,
                    event);
            log.info("Published TransactionCompletedEvent: txnId={}, status={}",
                    event.getTransactionId(), event.getStatus());
        } catch (Exception e) {
            log.error("Failed to publish TransactionCompletedEvent: {}", e.getMessage(), e);
        }
    }
}
