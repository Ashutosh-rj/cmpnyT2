package com.sterlingpay.common.exception;

import lombok.Getter;

@Getter
public class SterlingPayException extends RuntimeException {
    private final String errorCode;
    private final int httpStatus;

    public SterlingPayException(String message, String errorCode, int httpStatus) {
        super(message);
        this.errorCode = errorCode;
        this.httpStatus = httpStatus;
    }
}
