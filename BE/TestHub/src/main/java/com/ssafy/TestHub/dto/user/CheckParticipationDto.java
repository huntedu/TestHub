package com.ssafy.TestHub.dto.user;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CheckParticipationDto {
    private String url;
    private String secretKey;
}
