package com.sterlingpay.transaction.messaging;

import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.dto.WalletUpdatedEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class WalletEventConsumer {

    @RabbitListener(queues = AppConstants.WALLET_UPDATED_QUEUE)
    public void consumeWalletUpdatedEvent(WalletUpdatedEvent event) {
        try {
            log.info("Received WalletUpdatedEvent: walletId={}, operation={}, newBalance={}",
                    event.getWalletId(), event.getOperationType(), event.getNewBalance());
            // Additional processing if needed (e.g., notifications, audit logging)
        } catch (Exception e) {
            log.error("Error processing WalletUpdatedEvent: {}", e.getMessage(), e);
        }
    }
}
