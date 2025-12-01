package com.ssafy.TestHub.dto.landing;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@Builder
public class LandingOverviewResponseDto {
    @Builder.Default
    private Integer announcementCount=0;
    @Builder.Default
    private Integer reportCount=0;
    @Builder.Default
    private Integer testUserCount=0;
}
