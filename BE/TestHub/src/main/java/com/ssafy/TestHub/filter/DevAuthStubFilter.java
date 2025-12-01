package com.ssafy.TestHub.filter;

import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.security.CustomUserDetails;
import com.ssafy.TestHub.test.DataInitializer;
import jakarta.servlet.*;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Profile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.*;

import java.io.IOException;

//@Profile({"local"})
@Component
@Slf4j
@RequiredArgsConstructor
public class DevAuthStubFilter extends OncePerRequestFilter {

    private final UserRepository userRepository;
    private final DataInitializer dataInitializer;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        // 1. DataInitializer.user 가 세팅 안 되어 있으면 그냥 패스
        if (dataInitializer.user == null) {
//            log.warn("DevAuthStubFilter: dataInitializer.user 가 null 입니다. dev stub 인증을 스킵합니다.");
            filterChain.doFilter(request, response);
            return;
        }

        String userId = dataInitializer.user.getUserId();
        log.info("user 등록 dev 필터 - {}", userId);

        userRepository.findByUserId(userId).ifPresent(user -> {
            CustomUserDetails principal = new CustomUserDetails(user);
            UsernamePasswordAuthenticationToken auth =
                    new UsernamePasswordAuthenticationToken(
                            principal,
                            null,
                            principal.getAuthorities()
                    );
            SecurityContextHolder.getContext().setAuthentication(auth);
        });

        filterChain.doFilter(request, response);
    }
}
