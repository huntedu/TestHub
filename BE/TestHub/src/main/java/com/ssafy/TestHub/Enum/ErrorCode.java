package com.ssafy.TestHub.Enum;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {
    // 400 BAD_REQUEST
    USER_PASSWORD_MISMATCH(HttpStatus.BAD_REQUEST, "USER_PASSWORD_MISMATCH", "비밀번호가 일치하지 않습니다."),
    USER_PASSWORD_INVALID(HttpStatus.BAD_REQUEST, "USER_PASSWORD_INVALID", "비밀번호 형식이 올바르지 않습니다."),
    CODE_INVALID(HttpStatus.BAD_REQUEST, "CODE_INVALID", "이메일 혹은 코드가 올바르지 않습니다."),
    CODE_EXPIRED(HttpStatus.BAD_REQUEST, "CODE_EXPIRED", "코드가 만료되었습니다."),
    INVALID_TEST_URL(HttpStatus.BAD_REQUEST, "INVALID_TEST_URL", "URL이 일치하지 않습니다."),
    NOT_A_PARTICIPANT(HttpStatus.BAD_REQUEST, "NOT_A_PARTICIPANT", "해당 공고의 참여자가 아닙니다."),
    INVALID_REQUEST(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "유효하지 않은 요청입니다."),

    // 401 UNAUTHORIZED
    AUTH_INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "AUTH_INVALID_CREDENTIALS", "이메일" +
            " 혹은 비밀번호가 올바르지 않습니다."),
    AUTH_INVALID_GOOGLE_TOKEN(HttpStatus.UNAUTHORIZED, "AUTH_INVALID_GOOGLE_TOKEN", "유효하지 않은 구글 토큰입니다."),

    // 403 FORBIDDEN
    INSUFFICIENT_PERMISSIONS(HttpStatus.FORBIDDEN, "INSUFFICIENT_PERMISSIONS", "요청을 수행할 권한이 없습니다."),
    ACCOUNT_LOCKED(HttpStatus.FORBIDDEN, "ACCOUNT_LOCKED", "계정이 잠겼습니다. 비밀번호를 변경해주세요."),

    // 404 NOT_FOUND
    EMAIL_NOT_EXIST(HttpStatus.NOT_FOUND, "LOGIN_ID_NOT_EXIST", "이메일이 존재하지 않습니다."),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "유저가 존재하지 않습니다."),

    // 409
    EMAIL_ALREADY_EXISTS(HttpStatus.CONFLICT, "EMAIL_ALREADY_EXISTS", "이메일이 존재합니다."),
    INVALID_REQUEST_STATE(HttpStatus.CONFLICT, "INVALID_REQUEST_STATE", "유효하지 않은 상태에서의 요청입니다."),
    TEST_ALREADY_COMPLETED(HttpStatus.CONFLICT, "TEST_ALREADY_COMPLETED", "이미 테스트에 참여했습니다."),
    TEST_PERIOD_EXPIRED(HttpStatus.CONFLICT, "TEST_PERIOD_EXPIRED", "테스트 기간이 이미 종료되었습니다."),

    // 500
    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_SERVER_ERROR", "서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해주세요."),
    IMAGE_SAVE_FAIL(HttpStatus.INTERNAL_SERVER_ERROR, "IMAGE_SAVE_FAIL", "이미지 저장 중 오류가 발생했습니다."),
    MAIL_SEND_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "MAIL_SEND_FAILED", "메일 발송에 실패했습니다.");

    private final HttpStatus status;
    private final String code;
    private final String message;
}
