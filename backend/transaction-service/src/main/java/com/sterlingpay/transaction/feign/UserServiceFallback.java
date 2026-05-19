package com.sterlingpay.transaction.feign;

import com.sterlingpay.common.dto.ApiResponse;
import com.sterlingpay.common.dto.UserDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class UserServiceFallback implements UserServiceClient {

    @Override
    public ApiResponse<UserDto> getUserById(Long id) {
        log.warn("UserService fallback triggered for userId: {}", id);
        return ApiResponse.error("User service is currently unavailable", "SYS_002");
    }
}
