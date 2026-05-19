package com.sterlingpay.gateway.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Base64;
import java.util.Date;

@Slf4j
@Component
public class JwtUtil {

    private static final int MINIMUM_HMAC_KEY_BYTES = 32;

    private final Key signingKey;

    public JwtUtil(@Value("${jwt.secret}") String secret) {
        byte[] keyBytes = requireBase64EncodedSecret(secret, "jwt.secret", MINIMUM_HMAC_KEY_BYTES);
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
    }

    public Claims extractAllClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(signingKey)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    public Long extractUserId(String token) {
        Claims claims = extractAllClaims(token);
        return claims.get("userId", Long.class);
    }

    public String extractRole(String token) {
        Claims claims = extractAllClaims(token);
        return claims.get("role", String.class);
    }

    public boolean isTokenExpired(String token) {
        return extractAllClaims(token).getExpiration().before(new Date());
    }

    public boolean validateToken(String token) {
        try {
            extractAllClaims(token);
            return !isTokenExpired(token);
        } catch (Exception e) {
            log.error("JWT validation failed: {}", e.getMessage());
            return false;
        }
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
}
