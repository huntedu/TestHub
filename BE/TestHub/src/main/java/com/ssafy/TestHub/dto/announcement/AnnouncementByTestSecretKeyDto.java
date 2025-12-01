package com.ssafy.TestHub.dto.announcement;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AnnouncementByTestSecretKeyDto {
    private String secretKey;
}
