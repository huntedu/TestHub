package com.ssafy.TestHub.dto.project;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

    /*
        집계함수는 Long 반환이 SQL 규격이기 때문에 Hibernate도 Long으로 반환
     */

@Data
@AllArgsConstructor
@Builder
public class  ProjectOverviewResponseDto{
    private Long totalAnnounceCount;
    private Long totalUserReportCount;
    private Double testCompletePercent;
}

