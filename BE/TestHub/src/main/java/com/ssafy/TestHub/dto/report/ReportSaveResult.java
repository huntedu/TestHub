package com.ssafy.TestHub.dto.report;

import com.ssafy.TestHub.domain.Error;
import com.ssafy.TestHub.domain.Report;

import java.util.List;

/**
 * 트랜잭션 안에서 DB 저장한 결과를, 트랜잭션 밖(AI)에서 쓰기 위한 DTO
 */
public record ReportSaveResult(
        Report report,
        Long announcementId,
        boolean shouldCreateReportAi,     // 개별 리포트 요약 필요 여부
        List<Error> errorsForAi,          // 개별 요약에 쓸 에러 목록
        boolean shouldCreateAllReportAi   // 전체 리포트 요약 필요 여부
) {}