package com.co.gymnacio.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * Protege /api/** con una clave compartida (cabecera X-Access-Key) cuando la app está en internet.
 * Si app.access-key está vacía (desarrollo local) no pide nada.
 */
@Component
public class AccessKeyFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-Access-Key";

    private final byte[] accessKey;

    public AccessKeyFilter(@Value("${app.access-key:}") String accessKey) {
        this.accessKey = accessKey == null ? new byte[0] : accessKey.trim().getBytes(StandardCharsets.UTF_8);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return accessKey.length == 0
                || !request.getRequestURI().startsWith("/api/")
                || "OPTIONS".equalsIgnoreCase(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String provided = request.getHeader(HEADER);
        byte[] providedBytes = provided == null ? new byte[0] : provided.trim().getBytes(StandardCharsets.UTF_8);
        if (MessageDigest.isEqual(accessKey, providedBytes)) {
            chain.doFilter(request, response);
            return;
        }
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"status\":401,\"detail\":\"Clave de acceso incorrecta\"}");
    }
}
