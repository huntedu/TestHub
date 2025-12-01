package com.ssafy.TestHub.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResponseVideoUploadDto {
    private String name;         // 원본 파일 이름
    private String staticUrl;    // 정적 URL (/media/...)
    private String streamUrl;    // 스트리밍 URL (/api/videos/...)
}
