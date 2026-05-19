package com.sterlingpay.common.exception;

import com.sterlingpay.common.constants.ErrorCodes;

public class InsufficientBalanceException extends SterlingPayException {
    public InsufficientBalanceException(String message) {
        super(message, ErrorCodes.INSUFFICIENT_BALANCE, 400);
    }
}
