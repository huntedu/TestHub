package com.ssafy.TestHub.util;

import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import jakarta.servlet.http.Cookie;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class CookieUtil {
    private final EnvironmentVariableConfig evConf;

    public Cookie createCookie(String key, String refreshToken, int expirationInMinutes) {
        Cookie cookie = new Cookie(key, refreshToken);
        cookie.setMaxAge(expirationInMinutes*60);
        //cookie.setSecure(true);
        //cookie.setPath("/");
        cookie.setHttpOnly(true);
        return cookie;
    }
}
