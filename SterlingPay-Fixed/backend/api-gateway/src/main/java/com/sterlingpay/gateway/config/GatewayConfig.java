package com.sterlingpay.gateway.config;

import com.sterlingpay.gateway.filter.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@RequiredArgsConstructor
public class GatewayConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;

    @Bean
    public RouteLocator customRouteLocator(RouteLocatorBuilder builder) {
        return builder.routes()

                // User Service - Public Auth endpoints (no JWT needed)
                .route("user-service-auth", r -> r
                        .path("/auth/**")
                        .uri("lb://user-service"))

                // User Service - Protected endpoints
                .route("user-service-protected", r -> r
                        .path("/users/**")
                        .filters(f -> f.filter(jwtAuthFilter.apply(new JwtAuthenticationFilter.Config())))
                        .uri("lb://user-service"))

                // Wallet Service
                .route("wallet-service", r -> r
                        .path("/wallet/**")
                        .filters(f -> f.filter(jwtAuthFilter.apply(new JwtAuthenticationFilter.Config())))
                        .uri("lb://wallet-service"))

                // Transaction Service
                .route("transaction-service", r -> r
                        .path("/transactions/**")
                        .filters(f -> f.filter(jwtAuthFilter.apply(new JwtAuthenticationFilter.Config())))
                        .uri("lb://transaction-service"))

                // Swagger aggregation for services
                .route("user-service-docs", r -> r
                        .path("/user-service/v3/api-docs")
                        .filters(f -> f.rewritePath("/user-service/v3/api-docs", "/v3/api-docs"))
                        .uri("lb://user-service"))
                .route("wallet-service-docs", r -> r
                        .path("/wallet-service/v3/api-docs")
                        .filters(f -> f.rewritePath("/wallet-service/v3/api-docs", "/v3/api-docs"))
                        .uri("lb://wallet-service"))
                .route("transaction-service-docs", r -> r
                        .path("/transaction-service/v3/api-docs")
                        .filters(f -> f.rewritePath("/transaction-service/v3/api-docs", "/v3/api-docs"))
                        .uri("lb://transaction-service"))

                .build();
    }
}
