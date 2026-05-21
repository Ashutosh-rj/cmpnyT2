package com.sterlingpay.user.security;

import com.sterlingpay.common.constants.AppConstants;
import com.sterlingpay.common.security.SecretValidator;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.security.MessageDigest;
import java.util.List;

@Slf4j
@Component
public class InternalServiceAuthenticationFilter extends OncePerRequestFilter {

    private static final int MINIMUM_INTERNAL_TOKEN_BYTES = 32;
    private final String internalServiceToken;

    public InternalServiceAuthenticationFilter(
            @Value("${internal.service-token}") String internalServiceToken) {
        // Validate at startup but we don't store the decoded bytes for comparison,
        // we'll just compare the encoded strings securely
        if (internalServiceToken != null && !internalServiceToken.isBlank()) {
            SecretValidator.requireBase64EncodedSecret(
                    internalServiceToken, "internal.service-token", MINIMUM_INTERNAL_TOKEN_BYTES);
        }
        this.internalServiceToken = internalServiceToken;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return path.startsWith("/actuator/") || 
               path.startsWith("/auth/") ||
               path.startsWith("/v3/api-docs") ||
               path.startsWith("/swagger-ui");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        if (internalServiceToken == null || internalServiceToken.isBlank()) {
            filterChain.doFilter(request, response);
            return;
        }

        String requestToken = request.getHeader(AppConstants.INTERNAL_SERVICE_TOKEN_HEADER);
        String serviceName = request.getHeader(AppConstants.INTERNAL_SERVICE_NAME_HEADER);

        if (requestToken != null) {
            if (MessageDigest.isEqual(internalServiceToken.getBytes(), requestToken.getBytes())) {
                log.debug("Authenticating internal service request from: {}", serviceName);

                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        serviceName != null ? serviceName : "internal-service",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_INTERNAL_SERVICE")));
                
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authentication);
            } else {
                log.warn("Invalid internal service token received from: {}", serviceName);
            }
        }

        filterChain.doFilter(request, response);
    }
}
