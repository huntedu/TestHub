package com.ssafy.TestHub.dto.user;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class CheckParticipationResponseDto {
    private String announcementTitle;
    private boolean check;
}
