package com.ssafy.TestHub.controller;

import com.ssafy.TestHub.Enum.ErrorCode;
import com.ssafy.TestHub.Enum.UserProvider;
import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.dto.user.*;
import com.ssafy.TestHub.jwt.JWTUtil;
import com.ssafy.TestHub.service.MailVerifyService;
import com.ssafy.TestHub.service.RedisService;
import com.ssafy.TestHub.service.user.UserService;
import com.ssafy.TestHub.util.CookieUtil;
import com.ssafy.TestHub.util.CustomApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.net.URI;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
@Slf4j
public class PublicUserController {
    private final UserService userService;
    private final MailVerifyService mailVerifyService;
    private final JWTUtil jwtUtil;
    private final CookieUtil cookieUtil;
    private final EnvironmentVariableConfig evConf;
    private final RedisService redisService;

    @PostMapping("/login") // 404 USER_NOT_FOUND, 401 AUTH_INVALID_CREDENTIALS
    public ResponseEntity<?> login(@RequestBody LoginDto loginDto){
        userService.login(loginDto);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/login/oauth2/callback/google")
    public ResponseEntity<?> loginOAuth2(HttpServletRequest request, HttpServletResponse response, @RequestBody ExtensionOAuthLoginDto dto){
        String clientSource = request.getHeader("X-Client-Source");
        String extensionId = request.getHeader("Chrome-Extension-Id");

        try {
            User user = userService.exchangeCodeAndAuthenticate(response, dto.getCode(), clientSource, extensionId);

            UserProvider userType = user.getUserType();
            String role = userType == null ? "ROLE_USER" : "ROLE_" + userType;
            String userId = user.getUserId();
            if (!"chromeExtension".equals(clientSource) || !evConf.chromeExtensionId.equals(extensionId)) {
                clientSource = "web";
            }
            String accessToken = jwtUtil.createJwt("accessToken", userId, role, clientSource, evConf.accessExpiration * 60 * 1000L); // 예시: 1시간 유효
            String refreshToken = jwtUtil.createJwt("refreshToken", userId, role, clientSource, evConf.refreshExpiration * 60 * 1000L); // 예시: 24시간 유효

            response.setHeader("Authorization", "Bearer " + accessToken);
            // refressToken을 쿠키와 헤더에 저장했음
            response.addCookie(cookieUtil.createCookie("refreshToken", refreshToken, (int) evConf.refreshExpiration));

            // Redis에 refreshToken 저장 (필요 시)
            redisService.storeRefresh(userId, refreshToken);

            return ResponseEntity.ok().build();
        }
        catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody SignupDto dto) {
        log.info("signup | "+dto.getLoginId()+" Code: "+dto.getCode());
        User saved = userService.signup(dto.getLoginId(), dto.getPassword(), dto.getNickname(), dto.getUserType(), dto.getCode());
        URI location = URI.create("/api/auth/users/" + saved.getUserId());
        return ResponseEntity.created(location).build();
    }

    @GetMapping("/check-id")
    public ResponseEntity<?> checkDuplicate(@RequestParam String loginId) {
        try {
            userService.checkDuplicateLoginId(loginId);
        }
        catch (CustomApiException e) {
            ErrorCode errorCode = e.getErrorCode();
            ResponseEntity.status(errorCode.getStatus()).body(errorCode.getMessage());
        }
        return ResponseEntity.ok().build();
    }

    @PostMapping("/emailSend")
    public ResponseEntity<?> emailSend(@RequestBody MailSendDto dto) {
        mailVerifyService.emailSend(dto.getEmail());
        return ResponseEntity.ok().build();
//        return ResponseEntity.ok().body("해당 이메일로 가입된 계정이 없을 경우, 인증 메일을 발송합니다.");
    }

    @PostMapping("/emailVerify")
    public ResponseEntity<String> emailVerify(@RequestBody MailVerifyDto dto) {
        String successCode = mailVerifyService.emailVerify(dto.getEmail(), dto.getCode());
        log.info(dto.getEmail()+" SuccessCode: "+successCode);
        return ResponseEntity.ok(successCode);
    }

    @PostMapping("/recoverEmailSend")
    public ResponseEntity<?> recoverEmailSend(@RequestBody MailSendDto dto) {
        mailVerifyService.recoverEmailSend(dto.getEmail());
        return ResponseEntity.ok().build();
//        return ResponseEntity.ok().body("해당 이메일로 가입된 계정이 있을 경우, 인증 메일을 발송합니다.");
    }

    @PostMapping("/recoverEmailVerify")
    public ResponseEntity<String> recoverEmailVerify(@RequestBody MailVerifyDto dto) {
        String successCode = mailVerifyService.recoverEmailVerify(dto.getEmail(), dto.getCode());
        log.info(dto.getEmail()+" SuccessCode: "+successCode);
        return ResponseEntity.ok(successCode);
    }

    @PostMapping("/recover")
    public ResponseEntity<?> recover(@RequestBody RecoverDto dto) {
        log.info("recover | "+dto.getLoginId()+" Code: "+dto.getCode());
        userService.recover(dto.getLoginId(), dto.getPassword(), dto.getCode());
        return ResponseEntity.ok().build();
    }
}
