package com.sterlingpay.transaction.config;

import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.security.SecretValidator;
import feign.RequestInterceptor;
import feign.codec.ErrorDecoder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FeignConfig {

    private static final int MINIMUM_INTERNAL_TOKEN_BYTES = 32;

    @Bean
    public ErrorDecoder errorDecoder() {
        return new ErrorDecoder.Default();
    }

    @Bean
    public RequestInterceptor internalServiceRequestInterceptor(
            @Value("${internal.service-token}") String internalServiceToken) {
        SecretValidator.requireBase64EncodedSecret(
                internalServiceToken, "internal.service-token", MINIMUM_INTERNAL_TOKEN_BYTES);
        return template -> {
            template.header(AppConstants.INTERNAL_SERVICE_TOKEN_HEADER, internalServiceToken);
            template.header(AppConstants.INTERNAL_SERVICE_NAME_HEADER, AppConstants.TRANSACTION_SERVICE);
        };
    }
}
