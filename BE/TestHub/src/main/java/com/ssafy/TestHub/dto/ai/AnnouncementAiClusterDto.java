package com.ssafy.TestHub.dto.ai;

import java.util.List;

/** 응답: 클러스터 한 묶음 */
public record AnnouncementAiClusterDto(
        Long summaryId,
        String title,
        List<AnnouncementAiItemDto> items
) {}


