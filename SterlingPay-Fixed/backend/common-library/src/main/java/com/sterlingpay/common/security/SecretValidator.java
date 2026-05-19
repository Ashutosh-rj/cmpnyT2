package com.sterlingpay.common.security;

import java.util.Base64;

public final class SecretValidator {

    private SecretValidator() {
    }

    public static byte[] requireBase64EncodedSecret(String value, String propertyName, int minimumBytes) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(propertyName + " must be configured");
        }

        byte[] decoded = decode(value, propertyName);
        if (decoded.length < minimumBytes) {
            throw new IllegalStateException(propertyName + " must decode to at least " + minimumBytes + " bytes");
        }
        return decoded;
    }

    private static byte[] decode(String value, String propertyName) {
        try {
            return Base64.getDecoder().decode(value);
        } catch (IllegalArgumentException ignored) {
            try {
                return Base64.getUrlDecoder().decode(value);
            } catch (IllegalArgumentException ex) {
                throw new IllegalStateException(propertyName + " must be Base64 encoded", ex);
            }
        }
    }
}
