package com.ssafy.TestHub.filter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.*;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.IOException;

@Component
@Slf4j
public class StaticResourceLoggingFilter extends OncePerRequestFilter {

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String uri = request.getRequestURI();

        // ❌ /users/null 일 때는 필터를 건너뛴다
        if ("/users/null".equals(uri)) {
            return true;
        }

        // 원래 필터 적용 대상인지 확인
        boolean isStatic = uri.startsWith("/images/")
                || uri.startsWith("/media/")
                || uri.startsWith("/users/");

        // isStatic == true → 필터 적용
        // shouldNotFilter 는 "필터를 적용하지 않을 때 true" 이므로 반대값 리턴
        return !isStatic;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {

        long start = System.nanoTime();
        ContentCachingResponseWrapper wrapper = new ContentCachingResponseWrapper(res);
        try {
            chain.doFilter(req, wrapper);
        } finally {
            long tookMs = (System.nanoTime() - start) / 1_000_000;
            String ua = defaultString(req.getHeader("User-Agent"));
            String ref = defaultString(req.getHeader("Referer"));
            String ip = defaultString(req.getRemoteAddr());
            int status = wrapper.getStatus();
            int bytes = wrapper.getContentSize(); // 실제 전송 바이트 수(헤더 제외)

            log.info("📥 STATIC {} {} -> {} {}B {}ms UA='{}' REF='{}' IP={}",
                    req.getMethod(), req.getRequestURI(), status, bytes, tookMs, ua, ref, ip);

            wrapper.copyBodyToResponse(); // 응답 본문 재전송
        }
    }

    private String defaultString(String s) { return (s == null) ? "" : s; }
}

