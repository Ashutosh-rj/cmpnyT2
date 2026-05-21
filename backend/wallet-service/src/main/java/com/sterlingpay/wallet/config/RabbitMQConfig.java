package com.sterlingpay.wallet.config;

import com.sterlingpay.common.constants.AppConstants;
import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    // Wallet exchange
    @Bean
    public TopicExchange walletExchange() {
        return new TopicExchange(AppConstants.WALLET_EXCHANGE);
    }

    // Transaction exchange (to listen for events)
    @Bean
    public TopicExchange transactionExchange() {
        return new TopicExchange(AppConstants.TRANSACTION_EXCHANGE);
    }

    // Queue for wallet updates
    @Bean
    public Queue walletUpdatedQueue() {
        return QueueBuilder.durable(AppConstants.WALLET_UPDATED_QUEUE).build();
    }

    // Queue for completed transactions (wallet listens to debit/credit events)
    @Bean
    public Queue transactionCompletedQueue() {
        return QueueBuilder.durable(AppConstants.TRANSACTION_COMPLETED_QUEUE).build();
    }

    @Bean
    public Binding walletUpdatedBinding(Queue walletUpdatedQueue, TopicExchange walletExchange) {
        return BindingBuilder.bind(walletUpdatedQueue)
                .to(walletExchange)
                .with(AppConstants.WALLET_UPDATED_ROUTING_KEY);
    }

    @Bean
    public Binding transactionCompletedBinding(Queue transactionCompletedQueue,
                                                TopicExchange transactionExchange) {
        return BindingBuilder.bind(transactionCompletedQueue)
                .to(transactionExchange)
                .with(AppConstants.TRANSACTION_COMPLETED_ROUTING_KEY);
    }

    @Bean
    public Queue transactionCompensationQueue() {
        return QueueBuilder.durable(AppConstants.TRANSACTION_COMPENSATION_QUEUE).build();
    }

    @Bean
    public Binding transactionCompensationBinding(Queue transactionCompensationQueue,
                                                TopicExchange transactionExchange) {
        return BindingBuilder.bind(transactionCompensationQueue)
                .to(transactionExchange)
                .with(AppConstants.TRANSACTION_COMPENSATION_ROUTING_KEY);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(jsonMessageConverter());
        return template;
    }
}
