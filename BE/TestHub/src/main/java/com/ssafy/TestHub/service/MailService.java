package com.ssafy.TestHub.service;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.util.Random;

@Service
@RequiredArgsConstructor
@Slf4j
public class MailService {

    private final JavaMailSender sender;

    @Value("${spring.mail.username}")
    private String address;

    public void sendVerificationMail(String to, String code) {
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(address, "TestHub");
            helper.setTo(to);
            helper.setSubject("[TestHub] Your Email Verification Code");
            helper.setText("""
            Hello,

            Your verification code for TestHub is:

            %s

            This code is valid for 5 minutes.

            If you did not request this email, you can safely ignore it.

            Best regards,
            TestHub
            """.formatted(code), false);
            sender.send(message);

        } catch (Exception e) {
            throw new RuntimeException("메일 발송 실패", e);
        }
    }

    public void sendPasswordResetMail(String to, String code) {
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(address, "TestHub");
            helper.setTo(to);
            helper.setSubject("[TestHub] Password Reset Verification Code");
            helper.setText("""
        Hello,

        We received a request to reset your TestHub account password.

        Your password reset verification code is:

        %s

        This code will expire in 5 minutes.

        If you did not request a password reset, please ignore this email.

        Stay secure,
        TestHub
        """.formatted(code), false);

            sender.send(message);

        } catch (Exception e) {
            throw new RuntimeException("비밀번호 재설정 메일 발송 실패", e);
        }
    }
}
