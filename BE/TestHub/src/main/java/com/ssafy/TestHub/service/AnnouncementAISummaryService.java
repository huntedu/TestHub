package com.ssafy.TestHub.service;

import com.ssafy.TestHub.Enum.AiSeverity;
import com.ssafy.TestHub.Enum.JiraIssueStatus;
import com.ssafy.TestHub.domain.AnnouncementAISummary;
import com.ssafy.TestHub.domain.AnnouncementAISummaryItem;
import com.ssafy.TestHub.domain.Report;
import com.ssafy.TestHub.dto.ai.AnnouncementAiClusterDto;
import com.ssafy.TestHub.dto.ai.AnnouncementAiItemDto;
import com.ssafy.TestHub.repository.AnnouncementAISummaryItemRepository;
import com.ssafy.TestHub.repository.AnnouncementAISummaryRepository;
import com.ssafy.TestHub.repository.ErrorRepository;
import com.ssafy.TestHub.repository.ReportAiSummaryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.extern.slf4j.Slf4j;
import com.ssafy.TestHub.domain.Error;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AnnouncementAISummaryService {
    private final AnnouncementAISummaryRepository summaryRepository;
    private final AnnouncementAISummaryItemRepository summaryItemRepository;
    private final ErrorRepository errorRepository;
    private final ReportAiSummaryRepository reportAiSummaryRepository;

    @Transactional(readOnly = true)
    public List<AnnouncementAiClusterDto> getClusters(Long announcementId) {
        var parents = summaryRepository
                .findAllByAnnouncement_AnnouncementIdOrderByOrderIndexAsc(announcementId);

        // 1) 모든 SummaryItem에서 errorId 모아서 상태 한 번에 조회
        List<Long> errorIds = parents.stream()
                .flatMap(parent -> parent.getItems().stream())
                .map(AnnouncementAISummaryItem::getErrorId)
                .filter(id -> id != null)
                .distinct()
                .toList();

        // errorId -> JiraIssueStatus 맵 생성
        Map<Long, JiraIssueStatus> statusMap = errorRepository.findAllById(errorIds).stream()
                .collect(Collectors.toMap(
                        Error::getErrorId,
                        Error::getStatus,
                        (a, b) -> a
                ));

        Map<Long, AiSeverity> severityMap = reportAiSummaryRepository
                .findSeverityByErrorIds(errorIds).stream()
                .collect(Collectors.toMap(
                        row -> (Long) row[0],      // errorId
                        row -> (AiSeverity) row[1] // severity
                ));

        // orderIndex 순서 보장 + 아이템은 orderIndex, itemId 기준 정렬
        List<AnnouncementAiClusterDto> out = new ArrayList<>(parents.size());
        for (var parent : parents) {
            var itemsSorted = parent.getItems().stream()
                    .sorted(Comparator
                            .comparing(AnnouncementAISummaryItem::getOrderIndex)
                            .thenComparing(AnnouncementAISummaryItem::getItemId))
                    .map(it -> {
                        Long errorId = it.getErrorId();
                        JiraIssueStatus status = null;
                        AiSeverity severity = null;

                        if (errorId != null) {
                            status = statusMap.getOrDefault(errorId, JiraIssueStatus.NONE);
                            severity = severityMap.get(errorId);
                        }

                        return new AnnouncementAiItemDto(
                                it.getNickName(),
                                it.getIndexInReport(),
                                errorId,
                                status,
                                severity
                        );
                    })
                    .toList();

            out.add(new AnnouncementAiClusterDto(
                    parent.getSummaryId(),
                    parent.getTitle(),
                    itemsSorted
            ));
        }
        return out;
    }

    @Transactional
    public void deleteSummarys(List<Long> summaryIds) {
        if (summaryIds == null || summaryIds.isEmpty()) {
            return;
        }
        // 1) 자식 먼저 삭제
        summaryItemRepository.deleteBySummaryIdIn(summaryIds);

        // 2) 부모 벌크 삭제
        summaryRepository.deleteAllByIdInBatch(summaryIds);

    }
}

