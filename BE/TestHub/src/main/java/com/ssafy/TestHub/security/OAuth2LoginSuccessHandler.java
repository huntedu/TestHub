package com.ssafy.TestHub.security;

import com.ssafy.TestHub.Enum.AuthProvider;
import com.ssafy.TestHub.Enum.UserProvider;
import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.jwt.JWTUtil;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.service.RedisService;
import com.ssafy.TestHub.util.CookieUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
@Slf4j
public class OAuth2LoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {
    private final JWTUtil jwtUtil;
    private final EnvironmentVariableConfig evConf;
    private final UserRepository userRepository;
    private final RedisService redisService; // 필요하다면 RedisService도 주입
    private final CookieUtil cookieUtil;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication) throws IOException, ServletException {

        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();

        // OAuth2User에서 필요한 사용자 정보 추출 (예: email)
        // provider마다 attributes 구조가 다를 수 있으므로 확인 필요
        String email = oAuth2User.getAttribute("email");

        log.info("principal class = {}", authentication.getPrincipal().getClass());
        log.info(String.format("OAuth2LoginSuccessHandler onAuthenticationSuccess %s",email));
        User user = userRepository.findByLoginIdAndAuthType(email, AuthProvider.GOOGLE)
                .orElseThrow(() -> new IllegalArgumentException("OAuth2 success reached but user not found: loginId=" + email + ", authType=GOOGLE"));
        // JWT 생성
        UserProvider userType = user.getUserType();
        String role = userType==null ? "ROLE_USER" : "ROLE_"+userType;
        String userId = user.getUserId();
        String clientSource = "web";

        String accessToken = jwtUtil.createJwt("accessToken", userId, role, clientSource, evConf.accessExpiration * 60 * 1000L); // 예시: 1시간 유효
        String refreshToken = jwtUtil.createJwt("refreshToken", userId, role, clientSource, evConf.refreshExpiration * 60 * 1000L); // 예시: 24시간 유효

        response.setHeader("Authorization", "Bearer " + accessToken);
        // refressToken을 쿠키와 헤더에 저장했음
        response.addCookie(cookieUtil.createCookie("refreshToken",refreshToken, (int) evConf.refreshExpiration));

        // Redis에 refreshToken 저장 (필요 시)
        redisService.storeRefresh(userId, refreshToken);

        // 프론트엔드로 리디렉션할 URL 생성. JWT를 쿼리 파라미터로 전달
        String targetUrl = UriComponentsBuilder.fromUriString(evConf.oAuthRedirectURL) // 프론트엔드의 콜백 URL
                .queryParam("token", accessToken)
                .build()
                .encode(StandardCharsets.UTF_8)
                .toUriString();

        // 생성된 URL로 리디렉션
        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}
