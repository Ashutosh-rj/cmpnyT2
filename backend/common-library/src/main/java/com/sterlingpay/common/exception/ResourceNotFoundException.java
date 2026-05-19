package com.sterlingpay.common.exception;

import com.sterlingpay.common.constants.ErrorCodes;

public class ResourceNotFoundException extends SterlingPayException {
    public ResourceNotFoundException(String message) {
        super(message, ErrorCodes.USER_NOT_FOUND, 404);
    }
    public ResourceNotFoundException(String message, String errorCode) {
        super(message, errorCode, 404);
    }
}
