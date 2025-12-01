package com.ssafy.TestHub.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.TestHub.Enum.TestAnnounceState;
import com.ssafy.TestHub.domain.*;
import com.ssafy.TestHub.domain.Error;
import com.ssafy.TestHub.dto.ai.ReportAiSummaryResponseDto;
import com.ssafy.TestHub.dto.error.ErrorResponseDto;
import com.ssafy.TestHub.dto.error.ErrorUploadDto;
import com.ssafy.TestHub.dto.error.ErrorUploadRequestDto;
import com.ssafy.TestHub.dto.report.*;
import com.ssafy.TestHub.repository.*;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.util.ErrorUtil;
import com.ssafy.TestHub.util.ImageUtil;
import com.ssafy.TestHub.util.SecretkeyUtil;
import com.ssafy.TestHub.util.VideoUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class ReportService {

    private final ReportRepository reportRepository;
    private final AnnouncementRepositoy announcementRepositoy;
    private final UserAndAnnouncementRepository userAndAnnouncementRepository;
    private final UserRepository userRepository;
    private final ErrorRepository errorRepository;
    private final ReportAiSummaryRepository reportAiSummaryRepository;
    private final ImageUtil imageUtil;
    private final VideoUtil videoUtil;
    private final ErrorUtil errorUtil;
    private final AiService aiService;
    private final SecretkeyUtil secretkeyUtil;

    // ===========================
    //  리포트 저장 + AI 요약 트리거
    // ===========================
    @Transactional // 클래스 readOnly=true 보다 우선 → 쓰기 트랜잭션
    public Report saveFromRequest(ReportUploadRequestDto reqDto,
                                  String userId,
                                  List<MultipartFile> files,
                                  boolean isDummy) {

        // 1) 요청 DTO → 내부 DTO 변환
        ReportUploadDto mapped = mapToReportUploadDto(reqDto, userId, files);

        // 2) 트랜잭션 안에서 DB 저장/업데이트만 처리
        ReportSaveResult result = saveCore(mapped, isDummy);

        // 3) 트랜잭션 커밋 "후"에 AI 실행 (락 다 풀린 뒤)
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                log.info("[afterCommit] reportId={}, shouldCreateReportAi={}, shouldCreateAllReportAi={}",
                        result.reportId(), result.shouldCreateReportAi(), result.shouldCreateAllReportAi());

                // 개별 리포트 AI 요약
                aiService.reportAiCreate(
                        result.shouldCreateReportAi(),
                        result.errorIdsForAi(),
                        result.reportId()
                );

                // 전체 리포트 AI 요약
                aiService.reportAllAiCreate(
                        result.shouldCreateAllReportAi(),
                        result.announcementId()
                );
            }
        });

        // 트랜잭션 안에서 영속 상태였던 Report 를 반환
        return result.report();
    }

    // ---------------------------
    //  매핑 헬퍼
    // ---------------------------
    private ReportUploadDto mapToReportUploadDto(ReportUploadRequestDto dto,
                                                 String userId,
                                                 List<MultipartFile> files) {
        Long announcementId = secretkeyUtil.verifyToken(dto.getSecretKey());
        if (announcementId == null) {
            throw new IllegalArgumentException("해당 시크릿 키는 유효하지 않습니다.");
        }
        if (files == null) files = List.of();

        List<ErrorUploadDto> errorDtos = new ArrayList<>();
        if (dto.getErrors() != null) {
            for (ErrorUploadRequestDto eDto : dto.getErrors()) {
                List<MultipartFile> matchedFiles = new ArrayList<>();
                if (eDto.getMediaIdx() != null) {
                    for (Integer idx : eDto.getMediaIdx()) {
                        if (idx == null) continue;
                        if (idx < 0 || idx >= files.size()) {
                            log.warn("무시: mediaIdx={} 가 files 크기({}) 범위를 벗어남", idx, files.size());
                            continue;
                        }
                        matchedFiles.add(files.get(idx));
                    }
                }
                if (matchedFiles.isEmpty()) {
                    log.warn("에러에 매핑된 파일이 없습니다. comment={}", eDto.getComment());
                }

                errorDtos.add(ErrorUploadDto.builder()
                        .comment(eDto.getComment())
                        .createAt(eDto.getCreateAt())
                        .media(matchedFiles)
                        .duration(eDto.getDurations())
                        .build());
            }
        }

        return ReportUploadDto.builder()
                .announcementId(announcementId)
                .userId(userId)
                .overallReview(dto.getOverallReview())
                .evaluationScore(dto.getEvaluationScore())
                .errors(errorDtos)
                .build();
    }

    // ===========================
    //  리포트 전체 저장 (Report, Error, Media)
    //  🔥 이 메서드는 saveFromRequest의 트랜잭션 안에서 호출됨.
    // ===========================
    private ReportSaveResult saveCore(ReportUploadDto dto, boolean isDummy) {

        Announcement announcement = announcementRepositoy.findById(dto.getAnnouncementId())
                .orElseThrow(() -> new NoSuchElementException("해당 공고를 찾을 수 없습니다."));

        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new NoSuchElementException("해당 유저를 찾을 수 없습니다."));

        LocalDateTime now = LocalDateTime.now();

        Report report = Report.builder()
                .announcement(announcement)
                .overallReview(dto.getOverallReview())
                .evaluationScore(dto.getEvaluationScore())
                .user(user)
                .build();

        List<Error> errorList = new ArrayList<>();

        // Report 먼저 저장(영속화)
        Report savedReport = reportRepository.save(report);

        // === Error + Media 저장 ===
        if (dto.getErrors() != null) {
            for (ErrorUploadDto eDto : dto.getErrors()) {
                try {
                    Error error = Error.builder()
                            .createAt(eDto.getCreateAt())
                            .comment(eDto.getComment())
                            .media(new ArrayList<>())
                            .build();

                    // 양방향 연관관계 + errorCount 증가
                    error.setReport(savedReport);

                    // 파일들 저장 & Media 생성
                    if (eDto.getMedia() != null) {
                        List<Media> medias = new ArrayList<>();
                        List<MultipartFile> mfList = eDto.getMedia();
                        List<Integer> dList = eDto.getDuration();

                        for (int i = 0; i < mfList.size(); i++) {
                            MultipartFile mf = mfList.get(i);
                            int duration = dList.get(i);
                            if (mf == null || mf.isEmpty()) {
                                throw new NoSuchElementException("Error에 대한 Media가 없습니다.");
                            }
                            String contentType = (mf.getContentType() == null)
                                    ? null
                                    : mf.getContentType().toLowerCase();
                            if (contentType == null) {
                                throw new NoSuchElementException("Media에 대한 contentType이 없습니다.");
                            }

                            boolean isImage = contentType.startsWith("image/");
                            boolean isVideo = contentType.startsWith("video/");
                            Media media;
                            if (isImage) {
                                media = imageUtil.imageSave(
                                        mf,
                                        announcement.getRelativeDirectory() + savedReport.getReportId() + "/"
                                );
                            } else if (isVideo) {
                                media = videoUtil.videoSave(
                                        mf,
                                        announcement.getRelativeDirectory() + savedReport.getReportId() + "/",
                                        duration
                                );
                            } else {
                                throw new NoSuchElementException("Media에 대한 지원하는 형식이 없습니다.");
                            }
                            medias.add(media);
                        }

                        // Error에 Media 연결
                        error.getMedia().addAll(medias);

                        // Report.errors 컬렉션과 연관관계는 setReport에서 이미 처리됨
                        errorList.add(error);
                    } else {
                        throw new NoSuchElementException("Error에 대한 Media가 없습니다.");
                    }
                } catch (Exception e) {
                    log.error("에러 저장 중 에러 발생 : {}", e.getMessage(), e);
                }
            }
        }

        log.info("saveCore - announcementId={}, userId={}, errorCountForAi={}",
                dto.getAnnouncementId(), dto.getUserId(), errorList.size());

        // UserAndAnnounce 테스트 완료 날짜 등록
        UserAndAnnouncement userAndAnnouncement =
                userAndAnnouncementRepository.findByUser_UserIdAndAnnouncement_AnnouncementId(
                                dto.getUserId(), dto.getAnnouncementId())
                        .orElseThrow(() -> new NoSuchElementException("해당하는 유저관련공고 테이블이 없습니다."));

        userAndAnnouncement.setTestCompleteDate(now);

        // 🔹 개별 리포트 요약 필요 여부 (트랜잭션 안에서는 AI 호출 X, 플래그만 세팅)
        boolean shouldCreateReportAi = !isDummy && !errorList.isEmpty();

        // 🔹 공고 ReportCount update
        announcement.setReportCount(announcement.getReportCount() + 1);

        // 🔹 전체 리포트 요약이 필요한 마지막 리포트인지 판별
        boolean shouldCreateAllReportAi =
                announcement.getTestMaxApplicant() != null &&
                        announcement.getTestMaxApplicant().equals(announcement.getReportCount());

        // 🔹 전체 요약 필요하면, 상태/완료일은 여기서 DB에만 반영
        if (shouldCreateAllReportAi) {
            announcement.setReportAiSummaryCompleteDate(now);
            announcement.setTestAnnounceState(TestAnnounceState.COMPLETED);
        }

        // Report 다시 저장 (원래 로직 유지)
        Report finalReport = reportRepository.save(savedReport);

        // AI용으로 사용할 ErrorId 목록만 따로 뽑기 (afterCommit에서 새 트랜잭션으로 재조회용)
        List<Long> errorIdsForAi = errorList.stream()
                .map(Error::getErrorId)
                .filter(Objects::nonNull)
                .toList();

        return new ReportSaveResult(
                finalReport,
                finalReport.getReportId(),
                announcement.getAnnouncementId(),
                shouldCreateReportAi,
                errorIdsForAi,
                shouldCreateAllReportAi
        );
    }







    // ===========================
    //  리포트 조회
    // ===========================
    public ReportResponseDto getReport(Long reportId) {
        Report report = reportRepository.findWithErrorsById(reportId)
                .orElseThrow(() -> new NoSuchElementException("해당 유저의 보고서가 존재하지 않습니다."));

        // ✅ 1) DB → JSON 문자열 변환
        List<ReportAiSummary> summaries =
                reportAiSummaryRepository.findByReport_ReportIdOrderByOrderIndexAsc(reportId);

        // 순서 유지
        List<ReportAiSummary> sorted = summaries.stream()
                .sorted(Comparator.comparingInt(ReportAiSummary::getOrderIndex))
                .toList();

        Map<String, ReportAiSummaryResponseDto.ResponseAiSummaryItem> byIndex = new LinkedHashMap<>();
        int newIdx = 0;

        for (ReportAiSummary s : sorted) {
            String severityLower = (s.getSeverity() == null)
                    ? "low"
                    : s.getSeverity().name().toLowerCase();

            byIndex.put(String.valueOf(newIdx++),
                    new ReportAiSummaryResponseDto.ResponseAiSummaryItem(
                            s.getSummary(),
                            severityLower
                    ));
        }

        // JSON 형태로 감싸기
        ReportAiSummaryResponseDto dto = new ReportAiSummaryResponseDto();
        dto.setByIndex(byIndex);

        // 직렬화
        String aiSummaryJson;
        try {
            ObjectMapper objectMapper = new ObjectMapper();
            aiSummaryJson = objectMapper.writeValueAsString(dto);
        } catch (Exception e) {
            throw new IllegalStateException("AI 요약 JSON 직렬화 실패", e);
        }

        // ✅ 2) 기본 정보 조합
        var responseDto = ReportResponseDto.builder()
                .overallReview(report.getOverallReview())
                .nickname(report.getUser().getNickname())
                .aiSummary(aiSummaryJson)
                .evaluationScore(report.getEvaluationScore())
                .build();

        // ✅ 3) 에러 + 미디어 DTO 변환
        List<ErrorResponseDto> errorDto = new ArrayList<>();
        var errorList = errorRepository.findAllWithMediaByErrors(report.getErrors());
        for (Error e : errorList) {
            errorDto.add(errorUtil.getErrorResponseDto(e));
        }

        responseDto.setErrors(errorDto);
        return responseDto;
    }

    // ===========================
    //  내부용 결과 DTO (트랜잭션 안 → afterCommit 전달용)
    // ===========================
    private record ReportSaveResult(
            Report report,
            Long reportId,
            Long announcementId,
            boolean shouldCreateReportAi,
            List<Long> errorIdsForAi,
            boolean shouldCreateAllReportAi
    ) {
    }
}
