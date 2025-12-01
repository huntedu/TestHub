package com.ssafy.TestHub.security;

import com.ssafy.TestHub.Enum.AuthProvider;
import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.service.RedisService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.security.authentication.event.AuthenticationFailureBadCredentialsEvent;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class AuthenticationEventListener {

    private final RedisService redisService;
    private final UserRepository userRepository;
    private final EnvironmentVariableConfig evConf;

    @EventListener
    public void onAuthenticationFailure(AuthenticationFailureBadCredentialsEvent event) {
        String loginId = event.getAuthentication().getName();

        long loginFailCount = redisService.incrementLoginFailureCount(loginId);

        if (loginFailCount >= evConf.loginFailLimit) {
            User user = userRepository.findByLoginIdAndAuthType(loginId, AuthProvider.LOCAL).orElse(null);

            if (user != null && !user.isLock()) {
                user.changeIsLock(true);
                userRepository.save(user);
                log.warn("User {} has been locked.", loginId);
            }
        }
    }
}