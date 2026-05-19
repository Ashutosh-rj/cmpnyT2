package com.sterlingpay.wallet.messaging;

import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.dto.WalletUpdatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class WalletEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    public void publishWalletUpdatedEvent(WalletUpdatedEvent event) {
        try {
            rabbitTemplate.convertAndSend(
                    AppConstants.WALLET_EXCHANGE,
                    AppConstants.WALLET_UPDATED_ROUTING_KEY,
                    event);
            log.info("Published WalletUpdatedEvent for walletId: {}, operation: {}",
                    event.getWalletId(), event.getOperationType());
        } catch (Exception e) {
            log.error("Failed to publish WalletUpdatedEvent: {}", e.getMessage(), e);
        }
    }
}
