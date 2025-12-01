package com.ssafy.TestHub.dto.project;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@Builder
public class ProjectByUserResponseDto {
    private String title;
    private Long projectId;
}


