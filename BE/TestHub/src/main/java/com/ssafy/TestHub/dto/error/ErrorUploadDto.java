package com.ssafy.TestHub.dto.error;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@Data
@AllArgsConstructor
@Builder
public class ErrorUploadDto {
    private String comment; // 코멘트
    private LocalDateTime createAt;
    private List<MultipartFile> media;
    private List<Integer> duration;
}
