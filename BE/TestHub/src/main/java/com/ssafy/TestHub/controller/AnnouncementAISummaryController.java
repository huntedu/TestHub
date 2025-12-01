package com.ssafy.TestHub.controller;
import com.ssafy.TestHub.dto.ai.AnnouncementAiClusterDto;
import com.ssafy.TestHub.service.AnnouncementAISummaryService;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth/announcementAISummary")
@RequiredArgsConstructor
@Slf4j
public class AnnouncementAISummaryController {
    private final AnnouncementAISummaryService queryService;

    /** ✅ 예: GET /api/auth/announcement-ai-summary/1 */
    @GetMapping("/{announcementId}")
    public ResponseEntity<?> getSummaryAsMap(
            @PathVariable Long announcementId
    ) {
        var list = queryService.getClusters(announcementId);
        Map<String, AnnouncementAiClusterDto> map = new LinkedHashMap<>();
        for (int i = 0; i < list.size(); i++) {
            map.put(String.valueOf(i), list.get(i));
        }
        return ResponseEntity.ok(map);
    }

    /** ✅ delete로 여러개의 서머리 삭제*/
    @DeleteMapping("/summarys")
    public ResponseEntity<?> deleteSummarys(
            @RequestBody List<Long> summaryIds
    ) {
        queryService.deleteSummarys(summaryIds);
        return ResponseEntity.ok().build();
    }
}

