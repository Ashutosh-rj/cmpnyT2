package com.sterlingpay.common.exception;

import com.sterlingpay.common.constants.ErrorCodes;

public class DuplicateResourceException extends SterlingPayException {
    public DuplicateResourceException(String message) {
        super(message, ErrorCodes.USER_ALREADY_EXISTS, 409);
    }
    public DuplicateResourceException(String message, String errorCode) {
        super(message, errorCode, 409);
    }
}
