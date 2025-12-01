package com.ssafy.TestHub.config;

import com.ssafy.TestHub.Enum.ErrorCode;
import com.ssafy.TestHub.dto.ProcessErrorDto;
import com.ssafy.TestHub.util.CustomApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(CustomApiException.class)
    public ResponseEntity<?> handleCustomApiException(CustomApiException e) {
        ErrorCode errorCode = e.getErrorCode();
        ProcessErrorDto response = ProcessErrorDto.builder()
                .errorCode(errorCode.getCode())
                .errorMessage(errorCode.getMessage())
                .build();

        log.warn("CustomApiException occurred: {}, cause: {}",
                errorCode.getMessage(),
                e.getCause() != null ? e.getCause().getMessage() : "None");

        return ResponseEntity.status(errorCode.getStatus()).body(e.getMessage());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleException(Exception e) {
        log.error("[Unhandled Exception]", e);
        return ResponseEntity.status(500).body(e.getMessage());
    }
}
