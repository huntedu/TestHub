package com.ssafy.TestHub.dto.report;

// Getter, Constructor, equals, hashCode, toString
public record ErrorBundleDto(
        Long errorId,          // 오류 식별자
        String comment
) {

}
