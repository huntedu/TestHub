package com.ssafy.TestHub.service;

import com.ssafy.TestHub.Enum.AuthProvider;
import com.ssafy.TestHub.Enum.ErrorCode;
import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.util.CustomApiException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class MailVerifyService {
    private final UserRepository userRepo;
    private final MailService mailService;
    private final RedisService redisService;
    private final EnvironmentVariableConfig evConf;

    public void emailSend(String email) {
        if (userRepo.existsByLoginIdAndAuthType(email, AuthProvider.LOCAL)) {
            throw new CustomApiException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }
        try {
            String code = codeGenerate();
            redisService.storeCode("auth:", email, code, evConf.authExpiration);
            mailService.sendVerificationMail(email, code);
        }
        catch (Exception e) {
            redisService.removeEmailCode("auth:", email);
            throw new CustomApiException(ErrorCode.MAIL_SEND_FAILED);
        }
    }

    public String emailVerify(String email, String authCode) {
        redisService.verifyCode("auth:", email, authCode);

        try {
            String code = codeGenerate();
            redisService.storeCode("aSuccess:", email, code, evConf.aSuccessExpiration);
            return code;
        }
        catch (Exception e) {
            redisService.removeEmailCode("aSuccess:", email);
            throw new CustomApiException(ErrorCode.INTERNAL_SERVER_ERROR);
        }
        finally {
            redisService.removeEmailCode("auth:", email);
        }
    }

    public void recoverEmailSend(String email) {
        if (!userRepo.existsByLoginIdAndAuthType(email, AuthProvider.LOCAL)) {
            throw new CustomApiException(ErrorCode.EMAIL_NOT_EXIST);
        }
        try {
            String code = codeGenerate();
            redisService.storeCode("recover:", email, code, evConf.recoverExpiration);
            mailService.sendPasswordResetMail(email, code);
        }
        catch (Exception e) {
            redisService.removeEmailCode("recover:", email);
            throw new CustomApiException(ErrorCode.MAIL_SEND_FAILED);
        }
    }

    public String recoverEmailVerify(String email, String recoverCode) {
        redisService.verifyCode("recover:", email, recoverCode);

        try {
            String code = codeGenerate();
            redisService.storeCode("rSuccess:", email, code, evConf.rSuccessExpiration);
            return code;
        }
        catch (Exception e) {
            redisService.removeEmailCode("rSuccess:", email);
            throw new CustomApiException(ErrorCode.INTERNAL_SERVER_ERROR);
        }
        finally {
            redisService.removeEmailCode("recover:", email);
        }
    }

    private String codeGenerate() {
        int code = java.util.concurrent.ThreadLocalRandom.current().nextInt(1_000_000);
        return String.format("%06d", code);
    }
}
