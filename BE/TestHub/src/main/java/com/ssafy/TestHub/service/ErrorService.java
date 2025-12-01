package com.ssafy.TestHub.service;

import com.ssafy.TestHub.domain.Error;
import com.ssafy.TestHub.domain.Report;
import com.ssafy.TestHub.dto.error.ErrorResponseDto;
import com.ssafy.TestHub.repository.*;
import com.ssafy.TestHub.util.ErrorUtil;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.extern.slf4j.Slf4j;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class ErrorService {

    private final ReportRepository reportRepository;
    private final ErrorRepository errorRepository;
    private final AnnouncementAISummaryItemRepository aiSummaryItemRepository;
    private final AnnouncementAISummaryRepository aiSummaryRepository;
    private final ReportAiSummaryRepository reportAiSummaryRepository;
    private final ErrorUtil errorUtil;

    public ErrorResponseDto findErrorByPage(int page, Long reportId) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new NoSuchElementException("해당 유저의 보고서가 존재하지 않습니다."));

        Pageable pageable = PageRequest.of(page, 1, Sort.by(Sort.Direction.DESC, "createAt")
                .and(Sort.by(Sort.Direction.DESC, "errorId")));

        Page<Long> idPage = errorRepository.findPageIds(report.getReportId(), pageable);

        if (idPage.isEmpty()){
            throw new EntityNotFoundException("요청한 페이지의 Error이 존재하지 않습니다.");
        }

        Long targetId = idPage.getContent().get(0);

        Error error = errorRepository.findWithMediaById(targetId).orElse(null);

        ErrorResponseDto responseDto =  errorUtil.getErrorResponseDto(error);
        if(responseDto ==null){
            throw new EntityNotFoundException("요청한 페이지의 Error이 존재하지 않습니다.");
        }
        return responseDto;
    }

    public ErrorResponseDto findErrorByError(Long errorId) {
        var Error = errorRepository.findById(errorId)
                .orElseThrow(()->new NoSuchElementException("해당하는 에러가 없습니다."));

        return  errorUtil.getErrorResponseDto(Error);
    }

    @Transactional
    public void deleteError(Long errorId) {
        Error error = errorRepository.findById(errorId)
                .orElseThrow(() -> new NoSuchElementException("해당하는 에러가 없습니다."));
        Report report = error.getReport();
        if (report != null) {
            int current = report.getErrorCount() == null ? 0 : report.getErrorCount();
            int updated = current - 1;
            if (updated < 0) updated = 0;   // 방어 코드
            report.setErrorCount(updated);
        }
        //announcementAiSummary에 해당 errorId 삭제
        // 1) 영향을 받는 요소 조사 (고아 부모 삭제를 위함)
        List<Long> affectedSummaryIds = aiSummaryItemRepository.findSummaryIdsByErrorId(errorId);
        // 2) 자식 삭제
        aiSummaryItemRepository.deleteByErrorId(errorId);
        // 3) 영향받은 부모 중 고아(자식 0)만 삭제
        if (!affectedSummaryIds.isEmpty()) {
            aiSummaryRepository.deleteEmptyByIds(affectedSummaryIds);
        }

        //reportAiSummary에 해당 errorId 삭제
        reportAiSummaryRepository.deleteByErrorId(errorId);
        //error 삭제
        errorRepository.deleteById(errorId);
    }

    @Transactional
    public void deleteErrors(List<Long> errorIds) {
        if (errorIds == null || errorIds.isEmpty()) return;

        List<Error> errors = errorRepository.findAllById(errorIds);
        if (errors.isEmpty()) return;

        Map<Long, Long> deleteCountByReportId = errors.stream()
                .filter(e -> e.getReport() != null)
                .collect(Collectors.groupingBy(
                        e -> e.getReport().getReportId(),
                        Collectors.counting()
                ));
        // 1) announcementAiSummary 쪽: 영향받는 부모 Summary ID 수집
        List<Long> affectedSummaryIds = aiSummaryItemRepository.findSummaryIdsByErrorIds(errorIds);

        // 2) 자식 먼저 삭제 (요약 아이템들)
        aiSummaryItemRepository.deleteByErrorIdIn(errorIds);

        // 3) 자식이 0개가 된 부모 요약만 정리
        if (!affectedSummaryIds.isEmpty()) {
            aiSummaryRepository.deleteEmptyByIds(affectedSummaryIds);
        }
        
        // [서머리만 날리고 report에서는 지우지 않도록 수정]
        /*

        // 4) reportAiSummary(리포트 요약)에서 해당 error 연관 항목 제거
        reportAiSummaryRepository.deleteByErrorIdIn(errorIds);

        // 5) 마지막으로 error 자체 삭제 (일괄)
        errorRepository.deleteAllByIdInBatch(errorIds);

        if (!deleteCountByReportId.isEmpty())
        {
            List<Long> reportIds = List.copyOf(deleteCountByReportId.keySet());
            List<Report> reports = reportRepository.findAllById(reportIds);

            Map<Long, Report> reportMap = reports.stream()
                    .collect(Collectors.toMap(Report::getReportId, r -> r));

            deleteCountByReportId.forEach((reportId, deleteCount) -> {
                Report report = reportMap.get(reportId);
                if (report == null) return; // 혹시 삭제됐으면 패스

                int current = report.getErrorCount() == null ? 0 : report.getErrorCount();
                int updated = current - deleteCount.intValue();
                if (updated < 0) updated = 0;
                report.setErrorCount(updated);
            });
            // @Transactional 이라 여기서 끝날 때 flush 되면서 Report 업데이트됨
        }

        */
    }
}
