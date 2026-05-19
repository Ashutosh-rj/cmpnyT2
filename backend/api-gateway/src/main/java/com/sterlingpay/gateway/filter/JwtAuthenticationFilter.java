package com.sterlingpay.gateway.filter;

import com.sterlingpay.gateway.util.JwtUtil;
import io.jsonwebtoken.Claims;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.cloud.gateway.filter.factory.AbstractGatewayFilterFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.Base64;
import java.util.List;

@Slf4j
@Component
public class JwtAuthenticationFilter extends AbstractGatewayFilterFactory<JwtAuthenticationFilter.Config> {

    private static final String USER_ID_HEADER = "X-User-Id";
    private static final String USERNAME_HEADER = "X-Username";
    private static final String ROLE_HEADER = "X-Role";
    private static final String INTERNAL_SERVICE_TOKEN_HEADER = "X-Internal-Service-Token";
    private static final String INTERNAL_SERVICE_NAME_HEADER = "X-Internal-Service-Name";
    private static final String API_GATEWAY_SERVICE = "api-gateway";
    private static final int MINIMUM_INTERNAL_TOKEN_BYTES = 32;

    private final JwtUtil jwtUtil;
    private final String internalServiceToken;

    private static final List<String> OPEN_ENDPOINTS = List.of(
            "/auth/register",
            "/auth/login",
            "/actuator",
            "/v3/api-docs",
            "/swagger-ui",
            "/webjars"
    );

    private static final List<String> INTERNAL_ONLY_ENDPOINTS = List.of(
            "/wallet/deduct",
            "/wallet/internal/"
    );

    public JwtAuthenticationFilter(
            JwtUtil jwtUtil,
            @Value("${internal.service-token}") String internalServiceToken) {
        super(Config.class);
        this.jwtUtil = jwtUtil;
        requireBase64EncodedSecret(internalServiceToken, "internal.service-token", MINIMUM_INTERNAL_TOKEN_BYTES);
        this.internalServiceToken = internalServiceToken;
    }

    @Override
    public GatewayFilter apply(Config config) {
        return (exchange, chain) -> {
            ServerHttpRequest request = exchange.getRequest();
            String path = request.getURI().getPath();

            if (isOpenEndpoint(path)) {
                return chain.filter(exchange);
            }

            if (isInternalOnlyEndpoint(path)) {
                return onError(exchange, "Endpoint is internal only", HttpStatus.FORBIDDEN);
            }

            if (!request.getHeaders().containsKey(HttpHeaders.AUTHORIZATION)) {
                return onError(exchange, "Missing Authorization header", HttpStatus.UNAUTHORIZED);
            }

            String authHeader = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                return onError(exchange, "Invalid Authorization header format", HttpStatus.UNAUTHORIZED);
            }

            String token = authHeader.substring(7);

            try {
                if (!jwtUtil.validateToken(token)) {
                    return onError(exchange, "Invalid or expired token", HttpStatus.UNAUTHORIZED);
                }

                Claims claims = jwtUtil.extractAllClaims(token);
                String username = claims.getSubject();
                Long userId = claims.get("userId", Long.class);
                String role = claims.get("role", String.class);

                ServerHttpRequest modifiedRequest = request.mutate()
                        .headers(headers -> {
                            headers.remove(USER_ID_HEADER);
                            headers.remove(USERNAME_HEADER);
                            headers.remove(ROLE_HEADER);
                            headers.remove(INTERNAL_SERVICE_TOKEN_HEADER);
                            headers.remove(INTERNAL_SERVICE_NAME_HEADER);
                        })
                        .header(USER_ID_HEADER, userId != null ? userId.toString() : "")
                        .header(USERNAME_HEADER, username)
                        .header(ROLE_HEADER, role != null ? role : "")
                        .header(INTERNAL_SERVICE_TOKEN_HEADER, internalServiceToken)
                        .header(INTERNAL_SERVICE_NAME_HEADER, API_GATEWAY_SERVICE)
                        .build();

                log.debug("JWT validated for user: {}, path: {}", username, path);
                return chain.filter(exchange.mutate().request(modifiedRequest).build());

            } catch (Exception e) {
                log.error("JWT processing error: {}", e.getMessage());
                return onError(exchange, "Token validation failed", HttpStatus.UNAUTHORIZED);
            }
        };
    }

    private boolean isOpenEndpoint(String path) {
        return OPEN_ENDPOINTS.stream().anyMatch(path::startsWith);
    }

    private boolean isInternalOnlyEndpoint(String path) {
        return INTERNAL_ONLY_ENDPOINTS.stream().anyMatch(path::startsWith);
    }

    private Mono<Void> onError(ServerWebExchange exchange, String message, HttpStatus status) {
        log.error("Gateway auth error: {} - {}", status, message);
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(status);
        response.getHeaders().add("Content-Type", "application/json");
        String body = String.format("{\"success\":false,\"message\":\"%s\",\"errorCode\":\"AUTH_001\"}", message);
        return response.writeWith(Mono.just(response.bufferFactory().wrap(body.getBytes())));
    }

    private static byte[] requireBase64EncodedSecret(String value, String propertyName, int minimumBytes) {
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

    public static class Config {
    }
}
