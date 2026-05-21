package com.sterlingpay.common.constants;

public final class AppConstants {
    private AppConstants() {}

    public static final String ROLE_USER = "ROLE_USER";
    public static final String ROLE_ADMIN = "ROLE_ADMIN";
    public static final String DEFAULT_CURRENCY = "USD";
    public static final String BEARER_PREFIX = "Bearer ";
    public static final String AUTH_HEADER = "Authorization";
    public static final String USER_ID_HEADER = "X-User-Id";
    public static final String USERNAME_HEADER = "X-Username";
    public static final String ROLE_HEADER = "X-Role";
    public static final String INTERNAL_SERVICE_TOKEN_HEADER = "X-Internal-Service-Token";
    public static final String INTERNAL_SERVICE_NAME_HEADER = "X-Internal-Service-Name";
    public static final String API_GATEWAY_SERVICE = "api-gateway";
    public static final String TRANSACTION_SERVICE = "transaction-service";

    // RabbitMQ
    public static final String WALLET_EXCHANGE = "wallet.exchange";
    public static final String TRANSACTION_EXCHANGE = "transaction.exchange";
    public static final String WALLET_UPDATED_QUEUE = "wallet.updated.queue";
    public static final String TRANSACTION_COMPLETED_QUEUE = "transaction.completed.queue";
    public static final String TRANSACTION_COMPENSATION_QUEUE = "transaction.compensation.queue";
    public static final String WALLET_UPDATED_ROUTING_KEY = "wallet.updated";
    public static final String TRANSACTION_COMPLETED_ROUTING_KEY = "transaction.completed";
    public static final String TRANSACTION_COMPENSATION_ROUTING_KEY = "transaction.compensation";

    // Pagination
    public static final int DEFAULT_PAGE_SIZE = 10;
    public static final int DEFAULT_PAGE_NUMBER = 0;
    public static final int MAX_PAGE_SIZE = 100;

    // Transaction types
    public static final String TRANSFER = "TRANSFER";
    public static final String PAYMENT = "PAYMENT";
    public static final String ADD_MONEY = "ADD_MONEY";

    // Transaction statuses
    public static final String STATUS_SUCCESS = "SUCCESS";
    public static final String STATUS_FAILED = "FAILED";
    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_COMPENSATING = "COMPENSATING";
}
