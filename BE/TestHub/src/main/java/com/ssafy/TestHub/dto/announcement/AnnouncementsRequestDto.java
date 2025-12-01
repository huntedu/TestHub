package com.ssafy.TestHub.dto.announcement;

import com.ssafy.TestHub.Enum.AnnouncementFilter;
import com.ssafy.TestHub.Enum.SortBy;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class AnnouncementsRequestDto {
    private SortBy sortBy = SortBy.LATEST;           // 최신순 / 오래된순
    private AnnouncementFilter filter = AnnouncementFilter.ALL; // 모집 / 마감 / 전체
    private int page = 0;                            // 0-base
    private int size = 9;                           // 페이지당 개수
}


