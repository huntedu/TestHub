package com.ssafy.TestHub.util;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import lombok.extern.slf4j.Slf4j;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Slf4j
@Component
public class SecretkeyUtil {

    private static final String HMAC_ALGO = "HmacSHA256";
    private final byte[] masterKey;

    // application.yml 에서 master-key 주입
    // 예시:
    // app:
    //   master-key: YeradinSuperSecretKey2025!
    public SecretkeyUtil(@Value("${app.master-key}") String masterKey) {
        if (masterKey == null || masterKey.isBlank()) {
            throw new IllegalStateException("masterKey가 설정되지 않았습니다. application.yml 또는 환경변수를 확인하세요.");
        }
        this.masterKey = masterKey.getBytes(StandardCharsets.UTF_8);
    }

    /**
     * 🔸 공고 ID 기반 시크릿 토큰 생성 (만료 없음)
     * 형태: base64url(announcementId) + "." + base64url(hmac(announcementId))
     */
    public String generateToken(Long announcementId) {
        try {
            String idStr = String.valueOf(announcementId);
            log.info("토큰 생성 요청: 공고 ID = {}", idStr);

            String payloadB64 = base64UrlEncode(idStr.getBytes(StandardCharsets.UTF_8));
            String sig = base64UrlEncode(hmac(idStr));
            return payloadB64 + "." + sig;
        } catch (Exception e) {
            throw new RuntimeException("Token generation failed", e);
        }
    }

    /**
     * 🔹 토큰 검증 (유효하면 공고 ID 반환, 실패 시 null)
     */
    public Long verifyToken(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 2) {
                log.warn("잘못된 토큰 형식입니다: {}", token);
                return null;
            }

            String payloadB64 = parts[0];
            String sigB64 = parts[1];

            String idStr = new String(Base64.getUrlDecoder().decode(payloadB64), StandardCharsets.UTF_8);
            String expectedSig = base64UrlEncode(hmac(idStr));

            if (!constantTimeEquals(expectedSig, sigB64)) {
                log.warn("서명 불일치 (토큰 위조 가능): {}", token);
                return null;
            }

            return Long.parseLong(idStr);

        } catch (Exception e) {
            log.error("토큰 검증 실패: {}", e.getMessage());
            return null;
        }
    }

    // ✅ 내부 유틸 (HMAC 계산)
    private byte[] hmac(String data) throws Exception {
        Mac mac = Mac.getInstance(HMAC_ALGO);
        SecretKeySpec keySpec = new SecretKeySpec(masterKey, HMAC_ALGO);
        mac.init(keySpec);
        return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
    }

    // ✅ Base64 URL-safe 인코딩
    private static String base64UrlEncode(byte[] b) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    // ✅ 타이밍 공격 방지 비교
    private static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null || a.length() != b.length()) return false;
        int result = 0;
        for (int i = 0; i < a.length(); i++) {
            result |= a.charAt(i) ^ b.charAt(i);
        }
        return result == 0;
    }
}
