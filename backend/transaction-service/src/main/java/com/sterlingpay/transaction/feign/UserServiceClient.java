package com.sterlingpay.transaction.feign;

import com.sterlingpay.common.dto.ApiResponse;
import com.sterlingpay.common.dto.UserDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "user-service", fallback = UserServiceFallback.class)
public interface UserServiceClient {

    @GetMapping("/users/{id}")
    ApiResponse<UserDto> getUserById(@PathVariable("id") Long id);
}
