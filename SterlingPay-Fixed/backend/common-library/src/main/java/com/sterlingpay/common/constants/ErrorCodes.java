package com.sterlingpay.common.constants;

public final class ErrorCodes {
    private ErrorCodes() {}

    // User errors
    public static final String USER_NOT_FOUND = "USER_001";
    public static final String USER_ALREADY_EXISTS = "USER_002";
    public static final String INVALID_CREDENTIALS = "USER_003";
    public static final String USER_INACTIVE = "USER_004";

    // Wallet errors
    public static final String WALLET_NOT_FOUND = "WALLET_001";
    public static final String INSUFFICIENT_BALANCE = "WALLET_002";
    public static final String WALLET_INACTIVE = "WALLET_003";
    public static final String WALLET_ALREADY_EXISTS = "WALLET_004";

    // Transaction errors
    public static final String TRANSACTION_NOT_FOUND = "TXN_001";
    public static final String TRANSACTION_FAILED = "TXN_002";
    public static final String INVALID_AMOUNT = "TXN_003";
    public static final String SELF_TRANSFER = "TXN_004";

    // Auth errors
    public static final String UNAUTHORIZED = "AUTH_001";
    public static final String TOKEN_EXPIRED = "AUTH_002";
    public static final String TOKEN_INVALID = "AUTH_003";
    public static final String ACCESS_DENIED = "AUTH_004";

    // System errors
    public static final String INTERNAL_ERROR = "SYS_001";
    public static final String SERVICE_UNAVAILABLE = "SYS_002";
    public static final String VALIDATION_ERROR = "SYS_003";
}
